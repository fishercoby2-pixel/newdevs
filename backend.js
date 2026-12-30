/* ==========================================================================
   NewDevs — Safe Backend Bridge (Supabase JS v2 + Auth + Maker Profiles)
   ========================================================================== */

(function () {
  const cfg = window.NEWDEVS_CONFIG || {};
  const url = String(cfg.supabaseUrl || "").trim();
  const anonKey = String(cfg.supabaseAnonKey || "").trim();

  function isConfigured() {
    return Boolean(
      url &&
        anonKey &&
        window.supabase &&
        typeof window.supabase.createClient === "function"
    );
  }

  let client = null;
  if (isConfigured()) {
    try {
      client = window.supabase.createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    } catch (_) {
      client = null;
    }
  }

  const mode = client ? "live" : "demo";

  function getRedirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  function formatJoined(iso) {
    if (!iso) return "Today";
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    } catch (_) {
      return "Today";
    }
  }

  function mapMakerRow(row) {
    if (!row) return null;
    return {
      id: row.id,
      handle: row.handle,
      online: true,
      openTo: row.open_to || "just vibing",
      joined: formatJoined(row.created_at),
      bio: row.bio || "",
      favoriteStack: row.favorite_stack || "",
      color: row.color || "#1d4b8f",
      pattern: Array.isArray(row.pattern) && row.pattern.length === 15
        ? row.pattern
        : [1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1],
      isAdmin: Boolean(row.is_admin),
      isReal: true,
      guestbook: []
    };
  }

  function friendlyError(err) {
    const msg = err && err.message ? String(err.message) : "Unexpected error";
    if (msg.includes("makers_handle_key") || msg.toLowerCase().includes("duplicate key")) {
      return "That handle is already taken — try another!";
    }
    if (msg.includes("makers_handle_check")) {
      return "Handle must be 2-24 letters, numbers, or underscores (_).";
    }
    return msg;
  }

  async function testConnection() {
    if (!client) {
      return {
        ok: false,
        mode: "demo",
        detail: "Add supabaseUrl & supabaseAnonKey in config.js to connect."
      };
    }
    try {
      const { error } = await client.from("makers").select("id").limit(1);
      if (error) {
        return { ok: false, mode: "live", detail: error.message || "Query error" };
      }
      return { ok: true, mode: "live", detail: "Connected" };
    } catch (err) {
      return {
        ok: false,
        mode: "live",
        detail: err && err.message ? err.message : "Network error"
      };
    }
  }

  async function getSession() {
    if (!client) return null;
    try {
      const { data, error } = await client.auth.getSession();
      if (error) return null;
      return data ? data.session : null;
    } catch (_) {
      return null;
    }
  }

  function onAuthStateChange(cb) {
    if (!client || typeof cb !== "function") return null;
    return client.auth.onAuthStateChange((event, session) => cb(event, session));
  }

  async function signInWithPassword(email, password) {
    if (!client) return { user: null, session: null, error: "Backend not configured." };
    try {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) return { user: null, session: null, error: friendlyError(error) };
      return { user: data.user, session: data.session, error: null };
    } catch (err) {
      return { user: null, session: null, error: friendlyError(err) };
    }
  }

  async function signUpWithPassword(email, password) {
    if (!client) return { user: null, session: null, needsEmailConfirm: false, error: "Backend not configured." };
    try {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: getRedirectUrl() }
      });
      if (error) return { user: null, session: null, needsEmailConfirm: false, error: friendlyError(error) };
      const needsEmailConfirm = Boolean(data.user && !data.session);
      return { user: data.user, session: data.session, needsEmailConfirm, error: null };
    } catch (err) {
      return { user: null, session: null, needsEmailConfirm: false, error: friendlyError(err) };
    }
  }

  async function signInWithMagicLink(email) {
    if (!client) return { error: "Backend not configured." };
    try {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: getRedirectUrl() }
      });
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function signOut() {
    if (!client) return { error: null };
    try {
      const { error } = await client.auth.signOut();
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function fetchMakers() {
    if (!client) return { makers: [], error: null };
    try {
      const { data, error } = await client
        .from("makers")
        .select("id, handle, bio, open_to, favorite_stack, color, pattern, is_admin, created_at")
        .order("created_at", { ascending: false });
      if (error) return { makers: [], error: friendlyError(error) };
      return { makers: (data || []).map(mapMakerRow), error: null };
    } catch (err) {
      return { makers: [], error: friendlyError(err) };
    }
  }

  async function fetchMakerById(userId) {
    if (!client || !userId) return { maker: null, error: null };
    try {
      const { data, error } = await client
        .from("makers")
        .select("id, handle, bio, open_to, favorite_stack, color, pattern, is_admin, created_at")
        .eq("id", userId)
        .maybeSingle();
      if (error) return { maker: null, error: friendlyError(error) };
      return { maker: mapMakerRow(data), error: null };
    } catch (err) {
      return { maker: null, error: friendlyError(err) };
    }
  }

  async function saveMyMaker(userId, profile) {
    if (!client || !userId) return { maker: null, error: "Please sign in first." };
    const cleanHandle = String(profile.handle || "").trim();
    if (!/^[a-zA-Z0-9_]{2,24}$/.test(cleanHandle)) {
      return { maker: null, error: "Handle must be 2-24 letters, numbers, or underscores (_)." };
    }
    const payload = {
      id: userId,
      handle: cleanHandle,
      bio: String(profile.bio || "").trim().slice(0, 400),
      open_to: profile.openTo || "just vibing",
      favorite_stack: String(profile.favoriteStack || "").trim().slice(0, 140),
      color: profile.color || "#1d4b8f",
      pattern: Array.isArray(profile.pattern) && profile.pattern.length === 15
        ? profile.pattern
        : [1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1]
    };
    try {
      const existing = await fetchMakerById(userId);
      let res;
      if (existing.maker) {
        res = await client
          .from("makers")
          .update({
            handle: payload.handle,
            bio: payload.bio,
            open_to: payload.open_to,
            favorite_stack: payload.favorite_stack,
            color: payload.color,
            pattern: payload.pattern
          })
          .eq("id", userId)
          .select("id, handle, bio, open_to, favorite_stack, color, pattern, is_admin, created_at")
          .single();
      } else {
        res = await client
          .from("makers")
          .insert(payload)
          .select("id, handle, bio, open_to, favorite_stack, color, pattern, is_admin, created_at")
          .single();
      }
      if (res.error) return { maker: null, error: friendlyError(res.error) };
      return { maker: mapMakerRow(res.data), error: null };
    } catch (err) {
      return { maker: null, error: friendlyError(err) };
    }
  }

  /* ---------- Piece 3: Live Realtime Shoutbox & Online Presence ---------- */

  function formatShoutTime(iso) {
    try {
      const d = iso ? new Date(iso) : new Date();
      return d.toTimeString().slice(0, 5);
    } catch (_) {
      return "";
    }
  }

  function mapShoutRow(row, fallbackMaker) {
    const m = row.makers || fallbackMaker || null;
    return {
      id: row.id,
      makerId: row.maker_id,
      author: m ? m.handle : "member",
      time: formatShoutTime(row.created_at),
      text: row.body || "",
      createdAt: row.created_at,
      isReal: true
    };
  }

  async function fetchShouts(limit) {
    if (!client) return { shouts: [], error: null };
    try {
      const { data, error } = await client
        .from("shouts")
        .select("id, maker_id, body, created_at, makers(id, handle, open_to, color, pattern)")
        .order("created_at", { ascending: false })
        .limit(limit || 50);
      if (error) return { shouts: [], error: friendlyError(error) };
      const rows = (data || []).slice().reverse().map((r) => mapShoutRow(r));
      return { shouts: rows, error: null };
    } catch (err) {
      return { shouts: [], error: friendlyError(err) };
    }
  }

  async function postShout(makerId, body) {
    if (!client || !makerId) return { shout: null, error: "Please sign in to shout." };
    const clean = String(body || "").trim().slice(0, 200);
    if (!clean) return { shout: null, error: "Write a short message first." };
    try {
      const { data, error } = await client
        .from("shouts")
        .insert({ maker_id: makerId, body: clean })
        .select("id, maker_id, body, created_at, makers(id, handle, open_to, color, pattern)")
        .single();
      if (error) return { shout: null, error: friendlyError(error) };
      return { shout: mapShoutRow(data), error: null };
    } catch (err) {
      return { shout: null, error: friendlyError(err) };
    }
  }

  async function deleteShout(shoutId) {
    if (!client || !shoutId) return { error: "Not connected." };
    try {
      const { error } = await client.from("shouts").delete().eq("id", shoutId);
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  let shoutsChannel = null;
  function subscribeShouts(onInsert, onDelete) {
    if (!client) return null;
    if (shoutsChannel) {
      try {
        client.removeChannel(shoutsChannel);
      } catch (_) {}
    }
    shoutsChannel = client
      .channel("newdevs-shouts-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "shouts" },
        async (payload) => {
          const row = payload && payload.new;
          if (!row) return;
          let maker = null;
          if (row.maker_id) {
            const res = await fetchMakerById(row.maker_id);
            maker = res.maker;
          }
          if (typeof onInsert === "function") onInsert(mapShoutRow(row, maker));
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "shouts" },
        (payload) => {
          const oldRow = payload && payload.old;
          if (oldRow && oldRow.id && typeof onDelete === "function") {
            onDelete(oldRow.id);
          }
        }
      )
      .subscribe();
    return shoutsChannel;
  }

  let presenceChannel = null;
  let presenceKey = null;
  let lastPresencePayload = null;

  function computePresence(channel) {
    const stateMap = channel ? channel.presenceState() : {};
    const onlineMakerIds = new Set();
    let guestCount = 0;
    Object.keys(stateMap).forEach((k) => {
      const entries = stateMap[k] || [];
      if (!entries.length) return;
      const latest = entries[entries.length - 1];
      if (latest && latest.makerId && !latest.isGuest) {
        onlineMakerIds.add(latest.makerId);
      } else {
        guestCount += 1;
      }
    });
    return {
      onlineMakerIds,
      guestCount,
      totalOnline: onlineMakerIds.size + guestCount
    };
  }

  function startPresence(initialPayload, onSync) {
    if (!client) return null;
    presenceKey = initialPayload.key || ("tab_" + Math.random().toString(36).slice(2, 10));
    lastPresencePayload = { ...initialPayload, key: presenceKey };
    if (presenceChannel) {
      try {
        client.removeChannel(presenceChannel);
      } catch (_) {}
    }
    presenceChannel = client.channel("newdevs-presence", {
      config: { presence: { key: presenceKey } }
    });
    presenceChannel
      .on("presence", { event: "sync" }, () => {
        if (typeof onSync === "function") onSync(computePresence(presenceChannel));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && lastPresencePayload) {
          try {
            await presenceChannel.track(lastPresencePayload);
          } catch (_) {}
        }
      });
    return presenceChannel;
  }

  async function updatePresence(payload) {
    lastPresencePayload = { ...payload, key: presenceKey || payload.key };
    if (!presenceChannel) return;
    try {
      await presenceChannel.track(lastPresencePayload);
    } catch (_) {}
  }

  window.NEWDEVS_BACKEND = {
    isConfigured,
    client,
    mode,
    testConnection,
    getSession,
    onAuthStateChange,
    signInWithPassword,
    signUpWithPassword,
    signInWithMagicLink,
    signOut,
    fetchMakers,
    fetchMakerById,
    saveMyMaker,
    fetchShouts,
    postShout,
    deleteShout,
    subscribeShouts,
    startPresence,
    updatePresence
  };
})();
