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
      currentStatus: row.current_status || "",
      color: row.color || "#1d4b8f",
      pattern: Array.isArray(row.pattern) && (row.pattern.length === 64 || row.pattern.length === 15)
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

  let hasCurrentStatusCol = true;
  const MAKER_SELECT_BASE = "id, handle, bio, open_to, favorite_stack, color, pattern, is_admin, created_at";
  const MAKER_SELECT_FULL = MAKER_SELECT_BASE + ", current_status";

  async function fetchMakers() {
    if (!client) return { makers: [], error: null };
    try {
      let res = await client
        .from("makers")
        .select(hasCurrentStatusCol ? MAKER_SELECT_FULL : MAKER_SELECT_BASE)
        .order("created_at", { ascending: false });
      if (res.error && hasCurrentStatusCol && (String(res.error.message || "").includes("current_status") || String(res.error.code || "") === "42703")) {
        hasCurrentStatusCol = false;
        res = await client.from("makers").select(MAKER_SELECT_BASE).order("created_at", { ascending: false });
      }
      if (res.error) return { makers: [], error: friendlyError(res.error) };
      return { makers: (res.data || []).map(mapMakerRow), error: null };
    } catch (err) {
      return { makers: [], error: friendlyError(err) };
    }
  }

  async function fetchMakerById(userId) {
    if (!client || !userId) return { maker: null, error: null };
    try {
      let res = await client
        .from("makers")
        .select(hasCurrentStatusCol ? MAKER_SELECT_FULL : MAKER_SELECT_BASE)
        .eq("id", userId)
        .maybeSingle();
      if (res.error && hasCurrentStatusCol && (String(res.error.message || "").includes("current_status") || String(res.error.code || "") === "42703")) {
        hasCurrentStatusCol = false;
        res = await client.from("makers").select(MAKER_SELECT_BASE).eq("id", userId).maybeSingle();
      }
      if (res.error) return { maker: null, error: friendlyError(res.error) };
      return { maker: mapMakerRow(res.data), error: null };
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
    const cleanStatus = String(profile.currentStatus || "").trim().slice(0, 90);
    const payload = {
      id: userId,
      handle: cleanHandle,
      bio: String(profile.bio || "").trim().slice(0, 400),
      open_to: profile.openTo || "just vibing",
      favorite_stack: String(profile.favoriteStack || "").trim().slice(0, 140),
      color: profile.color || "#1d4b8f",
      pattern: Array.isArray(profile.pattern) && (profile.pattern.length === 64 || profile.pattern.length === 15)
        ? profile.pattern
        : [1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1]
    };
    if (hasCurrentStatusCol && profile.currentStatus !== undefined) {
      payload.current_status = cleanStatus;
    }
    try {
      const existing = await fetchMakerById(userId);
      const sel = hasCurrentStatusCol ? MAKER_SELECT_FULL : MAKER_SELECT_BASE;
      let res;
      if (existing.maker) {
        const updateObj = {
          handle: payload.handle,
          bio: payload.bio,
          open_to: payload.open_to,
          favorite_stack: payload.favorite_stack,
          color: payload.color,
          pattern: payload.pattern
        };
        if (hasCurrentStatusCol && profile.currentStatus !== undefined) {
          updateObj.current_status = cleanStatus;
        }
        res = await client.from("makers").update(updateObj).eq("id", userId).select(sel).single();
      } else {
        res = await client.from("makers").insert(payload).select(sel).single();
      }
      if (res.error) return { maker: null, error: friendlyError(res.error) };
      return { maker: mapMakerRow(res.data), error: null };
    } catch (err) {
      return { maker: null, error: friendlyError(err) };
    }
  }

  async function updateMakerStatus(userId, statusText) {
    if (!client || !userId) return { error: "Please sign in first.", missingColumn: false };
    const clean = String(statusText || "").trim().slice(0, 90);
    if (!hasCurrentStatusCol) return { error: null, missingColumn: true };
    try {
      const { error } = await client.from("makers").update({ current_status: clean }).eq("id", userId);
      if (error && String(error.message || "").includes("current_status")) {
        hasCurrentStatusCol = false;
        return { error: null, missingColumn: true };
      }
      return { error: error ? friendlyError(error) : null, missingColumn: false };
    } catch (err) {
      return { error: friendlyError(err), missingColumn: false };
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

  /* ---------- Piece 4: Real Creations, Image Uploads, Reactions & Replies ---------- */

  const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

  function formatRelativeTime(iso) {
    if (!iso) return "just now";
    const then = new Date(iso).getTime();
    if (Number.isNaN(then)) return "just now";
    const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
    if (diffSec < 60) return "just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 14) return `${diffDay}d ago`;
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function safeHttpUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    try {
      const parsed = new URL(s);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function mapCommentRow(row) {
    const m = row.makers || null;
    return {
      id: row.id,
      creationId: row.creation_id,
      makerId: row.maker_id,
      author: m ? m.handle : "member",
      time: formatRelativeTime(row.created_at),
      text: row.body || "",
      isReal: true
    };
  }

  function mapCreationRow(row, reactionsMap, reactedSet, commentsMap) {
    const r = reactionsMap[row.id] || { upvote: 0, sparked: 0, greatFeel: 0, cleverTrick: 0, wouldUse: 0 };
    return {
      id: row.id,
      title: row.title,
      makerId: row.maker_id,
      makerHandle: row.makers ? row.makers.handle : "member",
      stage: row.stage || "wip",
      demoUrl: safeHttpUrl(row.demo_url),
      imageUrl: safeHttpUrl(row.image_url),
      playable: Boolean(row.playable),
      widgetType: null,
      remixable: row.remixable !== false,
      remixedFrom: row.remixed_from || null,
      table: row.table_slug || "tiny-games",
      vibeTags: Array.isArray(row.vibe_tags) ? row.vibe_tags : [],
      jamId: row.jam_id || null,
      featured: Boolean(row.featured),
      createdAt: formatRelativeTime(row.created_at),
      spark: row.spark || "",
      howVibed: {
        tools: row.tools || "HTML/CSS/JS",
        timeSpent: row.time_spent || "—",
        happyAccident: row.happy_accident || "—",
        lookingFor: row.looking_for || "Just vibes"
      },
      svgPreview: window.NEWDEVS_GENERIC_SVG,
      upvotes: r.upvote || 0,
      reactions: {
        sparked: r.sparked || 0,
        greatFeel: r.greatFeel || 0,
        cleverTrick: r.cleverTrick || 0,
        wouldUse: r.wouldUse || 0
      },
      comments: commentsMap[row.id] || [],
      isReal: true
    };
  }

  async function fetchCreations(currentUserId) {
    if (!client) return { creations: [], reactedKeys: {}, error: null };
    try {
      const [cRes, rRes, cmRes] = await Promise.all([
        client
          .from("creations")
          .select("id, maker_id, title, stage, demo_url, image_url, playable, remixable, remixed_from, table_slug, vibe_tags, jam_id, featured, spark, tools, time_spent, happy_accident, looking_for, created_at, makers!creations_maker_id_fkey(id, handle, open_to, color, pattern)")
          .order("created_at", { ascending: false })
          .limit(60),
        client
          .from("creation_reactions")
          .select("creation_id, maker_id, reaction_key"),
        client
          .from("creation_comments")
          .select("id, creation_id, maker_id, body, created_at, makers(id, handle, open_to, color, pattern)")
          .order("created_at", { ascending: true })
      ]);

      if (cRes.error) return { creations: [], reactedKeys: {}, error: friendlyError(cRes.error) };

      const reactionsMap = {};
      const reactedKeys = {};
      (rRes.data || []).forEach((row) => {
        if (!reactionsMap[row.creation_id]) {
          reactionsMap[row.creation_id] = { upvote: 0, sparked: 0, greatFeel: 0, cleverTrick: 0, wouldUse: 0 };
        }
        if (row.reaction_key in reactionsMap[row.creation_id]) {
          reactionsMap[row.creation_id][row.reaction_key] += 1;
        }
        if (currentUserId && row.maker_id === currentUserId) {
          reactedKeys[`${row.creation_id}:${row.reaction_key}`] = true;
        }
      });

      const commentsMap = {};
      (cmRes.data || []).forEach((row) => {
        if (!commentsMap[row.creation_id]) commentsMap[row.creation_id] = [];
        commentsMap[row.creation_id].push(mapCommentRow(row));
      });

      const list = (cRes.data || []).map((row) => mapCreationRow(row, reactionsMap, reactedKeys, commentsMap));
      return { creations: list, reactedKeys, error: null };
    } catch (err) {
      return { creations: [], reactedKeys: {}, error: friendlyError(err) };
    }
  }

  async function uploadCreationImage(userId, file) {
    if (!client || !userId) return { url: null, error: "Please sign in first." };
    if (!file) return { url: null, error: null };
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return { url: null, error: "Please choose a PNG, JPG, WebP, or GIF image." };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { url: null, error: "Image must be 5 MB or smaller." };
    }
    const safeName = String(file.name || "preview.png").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-48);
    const path = `${userId}/${Date.now()}_${safeName}`;
    try {
      const { error } = await client.storage
        .from("creation-previews")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) return { url: null, error: friendlyError(error) };
      const { data } = client.storage.from("creation-previews").getPublicUrl(path);
      return { url: data ? data.publicUrl : null, error: null };
    } catch (err) {
      return { url: null, error: friendlyError(err) };
    }
  }

  async function createCreation(makerId, payload) {
    if (!client || !makerId) return { creation: null, error: "Please sign in first." };
    const cleanUrl = safeHttpUrl(payload.demoUrl);
    if (payload.demoUrl && !cleanUrl) {
      return { creation: null, error: "Demo link must start with https:// or http://" };
    }
    const insertRow = {
      maker_id: makerId,
      title: String(payload.title || "").trim().slice(0, 80),
      stage: payload.stage === "shipped" ? "shipped" : "wip",
      demo_url: cleanUrl,
      image_url: safeHttpUrl(payload.imageUrl),
      playable: Boolean(cleanUrl),
      remixable: Boolean(payload.remixable),
      remixed_from: payload.remixedFrom || null,
      table_slug: payload.table || "tiny-games",
      vibe_tags: Array.isArray(payload.vibeTags) ? payload.vibeTags : [],
      jam_id: payload.jamId || null,
      spark: String(payload.spark || "").trim().slice(0, 600),
      tools: String(payload.tools || "").trim().slice(0, 140),
      time_spent: String(payload.timeSpent || "").trim().slice(0, 60),
      happy_accident: String(payload.happyAccident || "").trim().slice(0, 300),
      looking_for: String(payload.lookingFor || "Just vibes").trim().slice(0, 80)
    };
    try {
      const { data, error } = await client
        .from("creations")
        .insert(insertRow)
        .select("id, maker_id, title, stage, demo_url, image_url, playable, remixable, remixed_from, table_slug, vibe_tags, jam_id, featured, spark, tools, time_spent, happy_accident, looking_for, created_at, makers!creations_maker_id_fkey(id, handle, open_to, color, pattern)")
        .single();
      if (error) return { creation: null, error: friendlyError(error) };
      return { creation: mapCreationRow(data, {}, {}, {}), error: null };
    } catch (err) {
      return { creation: null, error: friendlyError(err) };
    }
  }

  async function updateCreation(creationId, payload) {
    if (!client || !creationId) return { creation: null, error: "Not connected." };
    const cleanUrl = safeHttpUrl(payload.demoUrl);
    if (payload.demoUrl && !cleanUrl) {
      return { creation: null, error: "Demo link must start with https:// or http://" };
    }
    const patch = {
      title: String(payload.title || "").trim().slice(0, 80),
      stage: payload.stage === "shipped" ? "shipped" : "wip",
      demo_url: cleanUrl,
      image_url: safeHttpUrl(payload.imageUrl),
      playable: Boolean(cleanUrl),
      remixable: Boolean(payload.remixable),
      table_slug: payload.table || "tiny-games",
      vibe_tags: Array.isArray(payload.vibeTags) ? payload.vibeTags : undefined,
      jam_id: payload.jamId || null,
      spark: String(payload.spark || "").trim().slice(0, 600),
      tools: String(payload.tools || "").trim().slice(0, 140),
      time_spent: String(payload.timeSpent || "").trim().slice(0, 60),
      happy_accident: String(payload.happyAccident || "").trim().slice(0, 300),
      looking_for: String(payload.lookingFor || "Just vibes").trim().slice(0, 80)
    };
    try {
      const { data, error } = await client
        .from("creations")
        .update(patch)
        .eq("id", creationId)
        .select("id, maker_id, title, stage, demo_url, image_url, playable, remixable, remixed_from, table_slug, vibe_tags, jam_id, featured, spark, tools, time_spent, happy_accident, looking_for, created_at, makers!creations_maker_id_fkey(id, handle, open_to, color, pattern)")
        .single();
      if (error) return { creation: null, error: friendlyError(error) };
      return { creation: mapCreationRow(data, {}, {}, {}), error: null };
    } catch (err) {
      return { creation: null, error: friendlyError(err) };
    }
  }

  async function deleteCreation(creationId) {
    if (!client || !creationId) return { error: "Not connected." };
    try {
      const { error } = await client.from("creations").delete().eq("id", creationId);
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function toggleReaction(creationId, makerId, reactionKey, currentlyReacted) {
    if (!client || !makerId) return { error: "Please sign in first." };
    try {
      if (currentlyReacted) {
        const { error } = await client
          .from("creation_reactions")
          .delete()
          .eq("creation_id", creationId)
          .eq("maker_id", makerId)
          .eq("reaction_key", reactionKey);
        return { error: error ? friendlyError(error) : null };
      }
      const { error } = await client
        .from("creation_reactions")
        .insert({ creation_id: creationId, maker_id: makerId, reaction_key: reactionKey });
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function postCreationComment(creationId, makerId, body) {
    if (!client || !makerId) return { comment: null, error: "Please sign in first." };
    const clean = String(body || "").trim().slice(0, 1200);
    if (!clean) return { comment: null, error: "Write a reply first." };
    try {
      const { data, error } = await client
        .from("creation_comments")
        .insert({ creation_id: creationId, maker_id: makerId, body: clean })
        .select("id, creation_id, maker_id, body, created_at, makers(id, handle, open_to, color, pattern)")
        .single();
      if (error) return { comment: null, error: friendlyError(error) };
      return { comment: mapCommentRow(data), error: null };
    } catch (err) {
      return { comment: null, error: friendlyError(err) };
    }
  }

  async function deleteCreationComment(commentId) {
    if (!client || !commentId) return { error: "Not connected." };
    try {
      const { error } = await client.from("creation_comments").delete().eq("id", commentId);
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  /* ---------- Piece 5: Real Think Tank Threads, Guestbooks & Admin Controls ---------- */

  function mapThreadPostRow(row) {
    const m = row.makers || null;
    return {
      id: row.id,
      threadId: row.thread_id,
      authorId: row.maker_id,
      authorHandle: m ? m.handle : "member",
      time: formatRelativeTime(row.created_at),
      text: row.body || "",
      isReal: true
    };
  }

  function mapThreadRow(row, postsMap, upvotesMap) {
    const m = row.makers || null;
    return {
      id: row.id,
      title: row.title,
      authorId: row.maker_id,
      authorHandle: m ? m.handle : "member",
      table: row.table_slug || "prompt-notes",
      pinned: Boolean(row.pinned),
      views: Number(row.views || 0),
      upvotes: (upvotesMap && upvotesMap[row.id]) || 0,
      lastActive: formatRelativeTime(row.last_active_at || row.created_at),
      posts: postsMap[row.id] || [],
      isReal: true
    };
  }

  async function fetchThreads(currentUserId) {
    if (!client) return { threads: [], upvotedThreadIds: {}, error: null };
    try {
      const [tRes, pRes, uRes] = await Promise.all([
        client
          .from("threads")
          .select("id, maker_id, title, table_slug, pinned, views, last_active_at, created_at, makers!threads_maker_id_fkey(id, handle, open_to, color, pattern)")
          .order("pinned", { ascending: false })
          .order("last_active_at", { ascending: false })
          .limit(60),
        client
          .from("thread_posts")
          .select("id, thread_id, maker_id, body, created_at, makers!thread_posts_maker_id_fkey(id, handle, open_to, color, pattern)")
          .order("created_at", { ascending: true }),
        client
          .from("thread_upvotes")
          .select("thread_id, maker_id")
      ]);
      if (tRes.error) return { threads: [], upvotedThreadIds: {}, error: friendlyError(tRes.error) };
      const postsMap = {};
      (pRes.data || []).forEach((row) => {
        if (!postsMap[row.thread_id]) postsMap[row.thread_id] = [];
        postsMap[row.thread_id].push(mapThreadPostRow(row));
      });
      const upvotesMap = {};
      const upvotedThreadIds = {};
      if (!uRes.error && Array.isArray(uRes.data)) {
        uRes.data.forEach((row) => {
          upvotesMap[row.thread_id] = (upvotesMap[row.thread_id] || 0) + 1;
          if (currentUserId && row.maker_id === currentUserId) {
            upvotedThreadIds[row.thread_id] = true;
          }
        });
      }
      return {
        threads: (tRes.data || []).map((row) => mapThreadRow(row, postsMap, upvotesMap)),
        upvotedThreadIds,
        error: null
      };
    } catch (err) {
      return { threads: [], upvotedThreadIds: {}, error: friendlyError(err) };
    }
  }

  async function updateThread(threadId, payload) {
    if (!client || !threadId) return { error: "Not connected." };
    const cleanTitle = String(payload.title || "").trim().slice(0, 120);
    if (!cleanTitle) return { error: "Title is required." };
    try {
      const tRes = await client
        .from("threads")
        .update({ title: cleanTitle, table_slug: payload.table || "prompt-notes" })
        .eq("id", threadId);
      if (tRes.error) return { error: friendlyError(tRes.error) };
      if (payload.openingPostId && payload.openingBody) {
        const cleanBody = String(payload.openingBody).trim().slice(0, 4000);
        const pRes = await client
          .from("thread_posts")
          .update({ body: cleanBody })
          .eq("id", payload.openingPostId);
        if (pRes.error) return { error: friendlyError(pRes.error) };
      }
      return { error: null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function toggleThreadUpvote(threadId, makerId, currentlyUpvoted) {
    if (!client || !makerId) return { error: "Please sign in first." };
    try {
      if (currentlyUpvoted) {
        const { error } = await client
          .from("thread_upvotes")
          .delete()
          .eq("thread_id", threadId)
          .eq("maker_id", makerId);
        return { error: error ? friendlyError(error) : null };
      }
      const { error } = await client
        .from("thread_upvotes")
        .insert({ thread_id: threadId, maker_id: makerId });
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function createThread(makerId, title, tableSlug, openingBody) {
    if (!client || !makerId) return { thread: null, error: "Please sign in first." };
    const cleanTitle = String(title || "").trim().slice(0, 120);
    const cleanBody = String(openingBody || "").trim().slice(0, 4000);
    if (!cleanTitle || !cleanBody) return { thread: null, error: "Title and opening post are required." };
    try {
      const tRes = await client
        .from("threads")
        .insert({ maker_id: makerId, title: cleanTitle, table_slug: tableSlug || "prompt-notes" })
        .select("id, maker_id, title, table_slug, pinned, views, last_active_at, created_at, makers!threads_maker_id_fkey(id, handle, open_to, color, pattern)")
        .single();
      if (tRes.error) return { thread: null, error: friendlyError(tRes.error) };
      const pRes = await client
        .from("thread_posts")
        .insert({ thread_id: tRes.data.id, maker_id: makerId, body: cleanBody })
        .select("id, thread_id, maker_id, body, created_at, makers!thread_posts_maker_id_fkey(id, handle, open_to, color, pattern)")
        .single();
      if (pRes.error) return { thread: null, error: friendlyError(pRes.error) };
      const postsMap = { [tRes.data.id]: [mapThreadPostRow(pRes.data)] };
      return { thread: mapThreadRow(tRes.data, postsMap), error: null };
    } catch (err) {
      return { thread: null, error: friendlyError(err) };
    }
  }

  async function postThreadReply(threadId, makerId, body) {
    if (!client || !makerId) return { post: null, error: "Please sign in first." };
    const clean = String(body || "").trim().slice(0, 4000);
    if (!clean) return { post: null, error: "Write a reply first." };
    try {
      const { data, error } = await client
        .from("thread_posts")
        .insert({ thread_id: threadId, maker_id: makerId, body: clean })
        .select("id, thread_id, maker_id, body, created_at, makers!thread_posts_maker_id_fkey(id, handle, open_to, color, pattern)")
        .single();
      if (error) return { post: null, error: friendlyError(error) };
      return { post: mapThreadPostRow(data), error: null };
    } catch (err) {
      return { post: null, error: friendlyError(err) };
    }
  }

  async function deleteThread(threadId) {
    if (!client || !threadId) return { error: "Not connected." };
    try {
      const { error } = await client.from("threads").delete().eq("id", threadId);
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function deleteThreadPost(postId) {
    if (!client || !postId) return { error: "Not connected." };
    try {
      const { error } = await client.from("thread_posts").delete().eq("id", postId);
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function setThreadPinned(threadId, pinned) {
    if (!client || !threadId) return { error: "Not connected." };
    try {
      const { error } = await client.from("threads").update({ pinned: Boolean(pinned) }).eq("id", threadId);
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  async function setCreationFeatured(creationId, featured) {
    if (!client || !creationId) return { error: "Not connected." };
    try {
      if (featured) {
        await client.from("creations").update({ featured: false }).neq("id", creationId).eq("featured", true);
      }
      const { error } = await client.from("creations").update({ featured: Boolean(featured) }).eq("id", creationId);
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  function mapGuestbookRow(row) {
    const a = row.author || null;
    return {
      id: row.id,
      targetMakerId: row.target_maker_id,
      authorMakerId: row.author_maker_id,
      author: a ? a.handle : "member",
      time: formatRelativeTime(row.created_at),
      text: row.body || "",
      isReal: true
    };
  }

  async function fetchGuestbookNotes() {
    if (!client) return { byTarget: {}, error: null };
    try {
      const { data, error } = await client
        .from("guestbook_notes")
        .select("id, target_maker_id, author_maker_id, body, created_at, author:makers!guestbook_notes_author_maker_id_fkey(id, handle, open_to, color, pattern)")
        .order("created_at", { ascending: false });
      if (error) return { byTarget: {}, error: friendlyError(error) };
      const byTarget = {};
      (data || []).forEach((row) => {
        if (!byTarget[row.target_maker_id]) byTarget[row.target_maker_id] = [];
        byTarget[row.target_maker_id].push(mapGuestbookRow(row));
      });
      return { byTarget, error: null };
    } catch (err) {
      return { byTarget: {}, error: friendlyError(err) };
    }
  }

  async function postGuestbookNote(targetMakerId, authorMakerId, body) {
    if (!client || !authorMakerId) return { note: null, error: "Please sign in first." };
    const clean = String(body || "").trim().slice(0, 300);
    if (!clean) return { note: null, error: "Write a short note first." };
    try {
      const { data, error } = await client
        .from("guestbook_notes")
        .insert({ target_maker_id: targetMakerId, author_maker_id: authorMakerId, body: clean })
        .select("id, target_maker_id, author_maker_id, body, created_at, author:makers!guestbook_notes_author_maker_id_fkey(id, handle, open_to, color, pattern)")
        .single();
      if (error) return { note: null, error: friendlyError(error) };
      return { note: mapGuestbookRow(data), error: null };
    } catch (err) {
      return { note: null, error: friendlyError(err) };
    }
  }

  async function deleteGuestbookNote(noteId) {
    if (!client || !noteId) return { error: "Not connected." };
    try {
      const { error } = await client.from("guestbook_notes").delete().eq("id", noteId);
      return { error: error ? friendlyError(error) : null };
    } catch (err) {
      return { error: friendlyError(err) };
    }
  }

  /* ---------- Club Settings (Admin-Editable Bulletin & Weekend Jam) ---------- */

  async function fetchClubSettings() {
    if (!client) return { settings: {}, missingTable: false, error: null };
    try {
      const { data, error } = await client.from("club_settings").select("key, value, updated_at");
      if (error) {
        const msg = String(error.message || "");
        const missing = error.code === "PGRST205" || msg.includes("club_settings") || msg.includes("does not exist");
        return { settings: {}, missingTable: missing, error: missing ? null : friendlyError(error) };
      }
      const settings = {};
      (data || []).forEach((row) => {
        if (row && row.key) settings[row.key] = row.value;
      });
      return { settings, missingTable: false, error: null };
    } catch (err) {
      return { settings: {}, missingTable: false, error: friendlyError(err) };
    }
  }

  async function saveClubSetting(key, value, userId) {
    if (!client || !userId) return { error: "Please sign in as admin first.", missingTable: false };
    try {
      const { error } = await client
        .from("club_settings")
        .upsert({
          key,
          value,
          updated_at: new Date().toISOString(),
          updated_by: userId
        }, { onConflict: "key" });
      if (error) {
        const msg = String(error.message || "");
        const missing = error.code === "PGRST205" || msg.includes("club_settings") || msg.includes("does not exist");
        return { error: missing ? null : friendlyError(error), missingTable: missing };
      }
      return { error: null, missingTable: false };
    } catch (err) {
      return { error: friendlyError(err), missingTable: false };
    }
  }

  window.NEWDEVS_BACKEND = {
    isConfigured,
    client,
    mode,
    safeHttpUrl,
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
    updateMakerStatus,
    fetchClubSettings,
    saveClubSetting,
    fetchShouts,
    postShout,
    deleteShout,
    subscribeShouts,
    startPresence,
    updatePresence,
    fetchCreations,
    uploadCreationImage,
    createCreation,
    updateCreation,
    deleteCreation,
    toggleReaction,
    postCreationComment,
    deleteCreationComment,
    fetchThreads,
    createThread,
    updateThread,
    postThreadReply,
    deleteThread,
    deleteThreadPost,
    setThreadPinned,
    toggleThreadUpvote,
    setCreationFeatured,
    fetchGuestbookNotes,
    postGuestbookNote,
    deleteGuestbookNote
  };
})();
