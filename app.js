/* ==========================================================================
   NewDevs — Interactive Baseline Portal Logic (Pure Vanilla JS)
   ========================================================================== */

(function () {
  const STORAGE_KEY = "newdevs_state_v2";

  const REACTION_DEFS = [
    { key: "sparked", label: "Sparked Idea" },
    { key: "greatFeel", label: "Great Feel" },
    { key: "cleverTrick", label: "Clever Trick" },
    { key: "wouldUse", label: "Would Use" }
  ];

  const urlParams = new URLSearchParams(window.location.search);
  const isStandalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
  const initialPwaMode = urlParams.get("mode") === "app" || isStandalone;
  const initialPwaTab = ["lobby", "builds", "shout", "forum", "makers"].includes(urlParams.get("tab"))
    ? urlParams.get("tab")
    : "lobby";
  const initialBuildsFilter = ["all", "wip", "jam14"].includes(urlParams.get("filter"))
    ? urlParams.get("filter")
    : "all";

  let state = loadState();
  let ui = {
    tab: "lobby",
    viewMode: "grid", // "grid" | "list"
    tableFilter: null,
    searchQuery: "",
    openToFilter: "all",
    webringIndex: 0,
    pwaMode: initialPwaMode,
    pwaFrame: isStandalone ? "full" : "phone", // "phone" | "full"
    pwaTab: initialPwaTab,
    pwaBuildsFilter: initialBuildsFilter,
    pwaSearchOpen: false,
    online: navigator.onLine !== false,
    toolTab: "btn88",
    unreadShouts: 0
  };

  const CLUB_SETTINGS_KEY = "newdevs_club_settings_v1";
  const STATUS_MAP_KEY = "newdevs_status_map_v1";
  const BOOKMARKS_KEY = "newdevs_bookmarks_v1";
  const DEVLOGS_KEY = "newdevs_devlogs_v1";
  const VAULT_KEY = "newdevs_vault_v1";
  const DEFAULT_VAULT = [
    {
      id: "v_scanlines",
      title: "CRT Scanlines Overlay",
      cat: "CSS",
      author: "Coby_Dev",
      votes: 3,
      code: ".crt::after {\n  content: \"\";\n  position: fixed;\n  inset: 0;\n  pointer-events: none;\n  background: repeating-linear-gradient(0deg, rgba(0,0,0,.06) 0 1px, transparent 1px 3px);\n}"
    },
    {
      id: "v_antizoom",
      title: "iOS Safari Anti-Zoom Fix",
      cat: "CSS",
      author: "Coby_Dev",
      votes: 2,
      code: "@media (max-width: 680px), (pointer: coarse) {\n  input, select, textarea {\n    font-size: 16px;\n    touch-action: manipulation;\n  }\n}"
    },
    {
      id: "v_ls",
      title: "Safe localStorage JSON Helper",
      cat: "JS",
      author: "Coby_Dev",
      votes: 2,
      code: "const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };\nconst save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };"
    },
    {
      id: "v_beep",
      title: "Zero-Asset Web Audio Beep",
      cat: "JS",
      author: "Coby_Dev",
      votes: 4,
      code: "function beep(freq = 440, ms = 120) {\n  const ctx = new (window.AudioContext || window.webkitAudioContext)();\n  const o = ctx.createOscillator(), g = ctx.createGain();\n  o.type = \"square\"; o.frequency.value = freq;\n  g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination);\n  o.start(); o.stop(ctx.currentTime + ms / 1000);\n}"
    },
    {
      id: "v_jam_prompt",
      title: "1-Shot Single-File Game Prompt",
      cat: "Prompt",
      author: "Coby_Dev",
      votes: 3,
      code: "Build a crisp 1-button HTML5 Canvas arcade game in ONE standalone HTML file.\nStyle: warm paper retro palette, rounded 2px borders, zero external assets.\nInclude: score, localStorage high score, instant restart, touch controls, and Web Audio beeps."
    }
  ];

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) || fallback : fallback;
    } catch (_) {
      return fallback;
    }
  }
  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  let bookmarks = loadJson(BOOKMARKS_KEY, { creations: [] });
  if (!Array.isArray(bookmarks.creations)) bookmarks = { creations: [] };
  let devlogsMap = loadJson(DEVLOGS_KEY, {});
  let vaultItems = loadJson(VAULT_KEY, DEFAULT_VAULT);
  if (!Array.isArray(vaultItems) || !vaultItems.length) vaultItems = DEFAULT_VAULT.slice();
  let vaultCatFilter = "All";

  function isCreationBookmarked(id) {
    return bookmarks.creations.includes(id);
  }
  function toggleCreationBookmark(id) {
    if (!id) return false;
    if (isCreationBookmarked(id)) {
      bookmarks.creations = bookmarks.creations.filter((x) => x !== id);
      saveJson(BOOKMARKS_KEY, bookmarks);
      return false;
    }
    bookmarks.creations.unshift(id);
    saveJson(BOOKMARKS_KEY, bookmarks);
    return true;
  }
  function renderBookmarkBtn(id) {
    const saved = isCreationBookmarked(id);
    return `<button type="button" class="bevel-btn bevel-btn-sm bookmark-btn ${saved ? "saved" : ""}" data-toggle-bookmark="${esc(id)}">${saved ? "[Saved]" : "[Save]"}</button>`;
  }
  const DEFAULT_CLUB_SETTINGS = {
    bulletin: {
      title: "CLUB BULLETIN",
      body: "Welcome to NewDevs! Use the Tools tab to grab an 88×31 button, build prompts, or check contrast. Try /roll, /coin, /jam, or /status in the Shoutbox.",
      updatedBy: "Coby_Dev",
      updatedAt: "Pinned"
    },
    jam: {
      number: "14",
      theme: "Tiny Daily Utilities",
      desc: "Build a calm, weird, or cozy 1-page utility you would actually leave open in a browser tab. Rough prototypes and remixes are 100% fair game.",
      endsAt: ""
    }
  };
  const JAM_PROMPTS = [
    "a tiny Pomodoro timer that draws a growing pixel plant",
    "a 1-button ambient rain + vinyl crackle mixer",
    "a nostalgic Windows 98 sticky-note board in one HTML file",
    "a keyboard-only synth pad with 8 crunchy chiptune voices",
    "a dice & oracle roller for solo tabletop sessions",
    "a CSS color palette thief that exports retro CSS variables",
    "a calm habit tracker shaped like a punched subway ticket",
    "a pocket 8-bit character portrait generator"
  ];

  function loadClubSettings() {
    try {
      const raw = localStorage.getItem(CLUB_SETTINGS_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_CLUB_SETTINGS));
      const parsed = JSON.parse(raw);
      return {
        bulletin: Object.assign({}, DEFAULT_CLUB_SETTINGS.bulletin, parsed.bulletin || {}),
        jam: Object.assign({}, DEFAULT_CLUB_SETTINGS.jam, parsed.jam || {})
      };
    } catch (_) {
      return JSON.parse(JSON.stringify(DEFAULT_CLUB_SETTINGS));
    }
  }

  function saveClubSettingsLocal() {
    try {
      localStorage.setItem(CLUB_SETTINGS_KEY, JSON.stringify(clubSettings));
    } catch (_) {}
  }

  function loadStatusMap() {
    try {
      const raw = localStorage.getItem(STATUS_MAP_KEY);
      return raw ? JSON.parse(raw) || {} : {};
    } catch (_) {
      return {};
    }
  }

  function saveStatusLocal(makerId, text) {
    if (!makerId) return;
    statusMap[makerId] = String(text || "").slice(0, 120);
    try {
      localStorage.setItem(STATUS_MAP_KEY, JSON.stringify(statusMap));
    } catch (_) {}
  }

  let clubSettings = loadClubSettings();
  let statusMap = loadStatusMap();

  let deferredInstallPrompt = null;
  let swStatus = "serviceWorker" in navigator ? "Registering..." : "Unavailable";
  let isInstalled = isStandalone;

  // Live Supabase auth & makers state (Piece 2)
  const BACKEND = window.NEWDEVS_BACKEND || { mode: "demo", testConnection: async () => ({ ok: false, mode: "demo", detail: "Demo" }) };
  const isLiveBackend = BACKEND.mode === "live";
  const showDemoExamples = !window.NEWDEVS_CONFIG || window.NEWDEVS_CONFIG.showDemoExamples !== false;
  let authUser = null;
  let myMaker = null;
  let liveMakers = [];
  let liveShouts = [];
  let liveCreations = [];
  let liveThreads = [];
  let liveGuestbooks = {};
  let liveReacted = {};
  let liveUpvotedThreads = {};
  let livePresence = { onlineMakerIds: new Set(), guestCount: 0, totalOnline: 0 };
  const presenceTabKey = "tab_" + Math.random().toString(36).slice(2, 10);
  let dbStatus = isLiveBackend ? { ok: null, mode: "live", detail: "Checking..." } : { ok: false, mode: "demo", detail: "Local Demo" };
  let onboardingPromptShown = false;
  let authSyncSeq = 0;

  const AVATAR_COLORS = ["#1d4b8f", "#2b2e34", "#3b5e43", "#4c3a75", "#8c3b3b", "#5c4a38", "#2f6f73", "#a66321"];

  // 8x8 Pixel Avatar Presets (0=paper, 1=primary color, 2=charcoal ink, 3=warm gold)
  const AVATAR_PRESETS = {
    robot: [
      0,0,0,3,3,0,0,0,
      0,0,0,2,2,0,0,0,
      0,1,1,1,1,1,1,0,
      0,1,2,1,1,2,1,0,
      2,1,1,1,1,1,1,2,
      0,1,2,3,3,2,1,0,
      0,1,1,1,1,1,1,0,
      0,0,2,0,0,2,0,0
    ],
    cat: [
      0,2,0,0,0,0,2,0,
      0,1,2,0,0,2,1,0,
      0,1,1,1,1,1,1,0,
      0,1,2,1,1,2,1,0,
      0,1,1,3,3,1,1,0,
      2,1,1,2,2,1,1,2,
      0,0,1,1,1,1,0,0,
      0,0,1,0,0,1,0,0
    ],
    ghost: [
      0,0,1,1,1,1,0,0,
      0,1,1,1,1,1,1,0,
      0,1,2,1,1,2,1,0,
      0,1,2,1,1,2,1,0,
      0,1,1,3,3,1,1,0,
      0,1,1,1,1,1,1,0,
      0,1,1,1,1,1,1,0,
      0,1,0,1,0,1,0,1
    ],
    wizard: [
      0,0,0,3,1,0,0,0,
      0,0,1,1,1,1,0,0,
      0,1,1,3,3,1,1,0,
      2,2,2,2,2,2,2,2,
      0,0,2,1,1,2,0,0,
      0,0,2,3,3,2,0,0,
      0,0,1,1,1,1,0,0,
      0,1,1,0,0,1,1,0
    ],
    crt: [
      0,2,2,2,2,2,2,0,
      2,1,1,1,1,1,1,2,
      2,1,3,1,1,3,1,2,
      2,1,1,1,1,1,1,2,
      2,1,1,3,3,1,1,2,
      0,2,2,2,2,2,2,0,
      0,0,0,2,2,0,0,0,
      0,0,2,2,2,2,0,0
    ]
  };

  let activeRainLoops = [];
  let activeTimerInterval = null;
  let toastTimeout = null;

  /* ---------- Storage & Utility Helpers ---------- */

  function cloneSeed() {
    return JSON.parse(JSON.stringify(window.NEWDEVS_SEED));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneSeed();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.creations) || !Array.isArray(parsed.makers)) {
        return cloneSeed();
      }
      if (!parsed.reacted) parsed.reacted = {};
      return parsed;
    } catch (_) {
      return cloneSeed();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota / privacy mode errors gracefully.
    }
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function plural(n, one, many) {
    return `${n} ${n === 1 ? one : many}`;
  }

  function isAdminUser() {
    return Boolean(isLiveBackend && myMaker && myMaker.isAdmin);
  }

  function getAllMakers() {
    if (!isLiveBackend) return state.makers;
    const syncedReal = liveMakers.map((m) => ({
      ...m,
      online: livePresence.onlineMakerIds.has(m.id) || Boolean(authUser && m.id === authUser.id),
      guestbook: liveGuestbooks[m.id] || []
    }));
    if (!showDemoExamples) return syncedReal;
    const realIds = new Set(syncedReal.map((m) => m.id));
    const realHandles = new Set(syncedReal.map((m) => String(m.handle).toLowerCase()));
    const demoFallback = state.makers.filter(
      (m) => !realIds.has(m.id) && !realHandles.has(String(m.handle).toLowerCase())
    );
    return [...syncedReal, ...demoFallback];
  }

  function getActiveShouts() {
    return isLiveBackend ? liveShouts : state.shouts;
  }

  function getAllCreations() {
    if (!isLiveBackend) return state.creations;
    if (!showDemoExamples) return liveCreations;
    if (!liveCreations.length) return state.creations;
    return [...liveCreations, ...state.creations];
  }

  function getAllThreads() {
    if (!isLiveBackend) return state.threads;
    if (!showDemoExamples) return liveThreads;
    if (!liveThreads.length) return state.threads;
    return [...liveThreads, ...state.threads];
  }

  function formatDemoHost(rawUrl) {
    try {
      const u = new URL(rawUrl);
      const path = u.pathname && u.pathname !== "/" ? u.pathname.replace(/\/+$/, "") : "";
      const label = (u.hostname + path).replace(/^www\./, "");
      return label.length > 36 ? label.slice(0, 35) + "…" : label;
    } catch (_) {
      return "live-demo";
    }
  }

  function isDirectMediaUrl(rawUrl) {
    if (!rawUrl) return false;
    try {
      const u = new URL(rawUrl);
      return /\.(gif|webp|png|jpe?g|apng)$/i.test(u.pathname);
    } catch (_) {
      return /\.(gif|webp|png|jpe?g|apng)(\?.*)?$/i.test(String(rawUrl));
    }
  }

  function detectHeavyEmbed(c) {
    const rawUrl = (c && c.demoUrl) ? String(c.demoUrl) : "";
    const tools = (c && c.howVibed && c.howVibed.tools) ? String(c.howVibed.tools) : "";
    const title = (c && c.title) ? String(c.title) : "";
    const hay = (rawUrl + " " + title + " " + tools).toLowerCase();

    if (/play\.unity\.com|unity\.com|unity3d\.com|unityweb/i.test(rawUrl)) {
      return { isHeavy: true, label: "UNITY WEBGL" };
    }
    if (/itch\.io|simmer\.io|newgrounds\.com|gamejolt\.com|crazygames\.com|poki\.com|kongregate\.com|construct\.net/i.test(rawUrl)) {
      return { isHeavy: true, label: "WEB GAME" };
    }
    if (/\b(unity|webgl|godot|unreal|wasm)\b/i.test(hay)) {
      return { isHeavy: true, label: /unity/i.test(hay) ? "UNITY WEBGL" : /godot/i.test(hay) ? "GODOT WEB" : "WEBGL BUILD" };
    }
    return { isHeavy: false, label: "LIVE" };
  }

  function renderSafeGameCard(c, label) {
    const host = formatDemoHost(c.demoUrl);
    return `<div class="demo-thumb-frame demo-safe-card">
      <div class="demo-thumb-bar">
        <span class="demo-thumb-host">${esc(host)}</span>
        <span style="flex-shrink:0;color:#f5d08a;">[${esc(label)}]</span>
      </div>
      <div class="demo-safe-viewport">
        <div class="demo-safe-badge">[${esc(label)}]</div>
        <div class="demo-safe-title">${esc(c.title)}</div>
        <div class="demo-safe-note">Click to launch &middot; add a GIF preview via Edit</div>
      </div>
    </div>`;
  }

  function renderCreationPreviewMedia(c) {
    if (c && c.imageUrl) {
      return `<img class="creation-preview-img" src="${esc(c.imageUrl)}" alt="${esc(c.title)}" loading="lazy">`;
    }
    if (c && c.demoUrl) {
      if (isDirectMediaUrl(c.demoUrl)) {
        return `<img class="creation-preview-img" src="${esc(c.demoUrl)}" alt="${esc(c.title)}" loading="lazy">`;
      }
      const heavy = detectHeavyEmbed(c);
      if (heavy.isHeavy) {
        return renderSafeGameCard(c, heavy.label);
      }
      const host = formatDemoHost(c.demoUrl);
      return `<div class="demo-thumb-frame">
        <div class="demo-thumb-bar">
          <span class="demo-thumb-host">${esc(host)}</span>
          <span style="flex-shrink:0;color:#b9dfb9;">[LIVE]</span>
        </div>
        <div class="demo-thumb-viewport">
          <iframe class="demo-thumb-iframe" src="${esc(c.demoUrl)}" title="${esc(c.title)} live preview" sandbox="allow-scripts allow-same-origin" loading="lazy" tabindex="-1"></iframe>
        </div>
      </div>`;
    }
    return (c && c.svgPreview) || window.NEWDEVS_GENERIC_SVG;
  }

  function isCreationReacted(c, key) {
    const rkey = `${c.id}:${key}`;
    if (c.isReal) return Boolean(liveReacted[rkey]);
    return Boolean(state.reacted[rkey]);
  }

  function canDeleteCreation(c) {
    if (!isLiveBackend || !c || !c.isReal || !authUser) return false;
    return c.makerId === authUser.id || Boolean(myMaker && myMaker.isAdmin);
  }

  function canDeleteComment(cm) {
    if (!isLiveBackend || !cm || !cm.isReal || !authUser) return false;
    return cm.makerId === authUser.id || Boolean(myMaker && myMaker.isAdmin);
  }

  function canEditCreation(c) {
    return canDeleteCreation(c);
  }

  function canDeleteThread(t) {
    if (!isLiveBackend || !t || !t.isReal || !authUser) return false;
    return t.authorId === authUser.id || isAdminUser();
  }

  function canEditThread(t) {
    return canDeleteThread(t);
  }

  function getCreationUpvotes(c) {
    return Number(c && c.upvotes) || 0;
  }

  function isCreationUpvoted(c) {
    return isCreationReacted(c, "upvote");
  }

  function getThreadUpvotes(t) {
    return Number(t && t.upvotes) || 0;
  }

  function isThreadUpvoted(t) {
    if (!t) return false;
    if (t.isReal) return Boolean(liveUpvotedThreads[t.id]);
    return Boolean(state.reacted[`thread_up:${t.id}`]);
  }

  function renderCreationUpvoteBtn(c) {
    const up = isCreationUpvoted(c);
    return `<button type="button" class="upvote-btn ${up ? "upvoted" : ""}" data-upvote-creation="${esc(c.id)}" aria-label="Upvote ${esc(c.title)}">&#9650; ${getCreationUpvotes(c)}</button>`;
  }

  function renderThreadUpvoteBtn(t) {
    const up = isThreadUpvoted(t);
    return `<button type="button" class="upvote-btn ${up ? "upvoted" : ""}" data-upvote-thread="${esc(t.id)}" aria-label="Upvote ${esc(t.title)}">&#9650; ${getThreadUpvotes(t)}</button>`;
  }

  function renderCreationModInline(c) {
    if (!canDeleteCreation(c)) return "";
    return `<span class="mod-actions-inline"><button type="button" class="mod-inline-btn" data-edit-creation="${esc(c.id)}">[Edit]</button><button type="button" class="mod-inline-btn mod-del-btn" data-delete-creation="${esc(c.id)}">[Del]</button></span>`;
  }

  function renderThreadModInline(t) {
    if (!canDeleteThread(t)) return "";
    return `<span class="mod-actions-inline"><button type="button" class="mod-inline-btn" data-edit-thread="${esc(t.id)}">[Edit]</button><button type="button" class="mod-inline-btn mod-del-btn" data-delete-thread="${esc(t.id)}">[Del]</button></span>`;
  }

  function getOnlineMakers() {
    if (!isLiveBackend) return state.makers.filter((m) => m.online);
    const ids = livePresence.onlineMakerIds;
    return liveMakers
      .filter((m) => ids.has(m.id) || (authUser && m.id === authUser.id && myMaker))
      .map((m) => ({ ...m, online: true }));
  }

  function formatOnlineSummary() {
    if (!isLiveBackend) {
      const c = state.makers.filter((m) => m.online).length;
      return plural(c, "maker online", "makers online");
    }
    const onlineMembers = getOnlineMakers().length;
    const guests = Math.max(0, livePresence.guestCount || 0);
    if (onlineMembers > 0 && guests > 0) {
      return `${plural(onlineMembers, "maker", "makers")} + ${plural(guests, "guest", "guests")}`;
    }
    if (onlineMembers > 0) return plural(onlineMembers, "maker online", "makers online");
    if (guests > 0) return plural(guests, "guest online", "guests online");
    return "0 online";
  }

  function canDeleteShout(s) {
    if (!isLiveBackend || !s || !s.isReal || !authUser) return false;
    return s.makerId === authUser.id || Boolean(myMaker && myMaker.isAdmin);
  }

  function getMakerStatus(m) {
    if (!m) return "";
    if (m.currentStatus && String(m.currentStatus).trim()) return String(m.currentStatus).trim();
    if (m.id && statusMap[m.id] && String(statusMap[m.id]).trim()) return String(statusMap[m.id]).trim();
    return "";
  }

  function getMakerBadges(m) {
    if (!m) return [];
    const badges = [];
    const allC = getAllCreations();
    const myBuilds = allC.filter((c) => c.makerId === m.id);
    const liveBuilds = myBuilds.filter((c) => !isGraveyard(c));
    const buriedBuilds = myBuilds.filter(isGraveyard);
    const myShouts = getActiveShouts().filter((s) => s.makerId === m.id || s.author === m.handle);
    const myThreads = getAllThreads().filter((t) => t.makerId === m.id);
    const gbCount = (m.guestbook || []).length;

    if (liveBuilds.length >= 1) badges.push({ label: "FIRST BUILD", cls: "badge-accent" });
    if (liveBuilds.length >= 3) badges.push({ label: "PROLIFIC", cls: "badge-gold" });
    if (buriedBuilds.length >= 1) badges.push({ label: "GRAVEKEEPER", cls: "badge-rip" });
    if (myBuilds.some((c) => c.jamId === "jam14")) badges.push({ label: "JAM #14", cls: "badge-gold" });
    if (myThreads.length >= 1) badges.push({ label: "THINK TANK", cls: "badge-accent" });
    if (myShouts.length >= 5) badges.push({ label: "SHOUT REGULAR", cls: "" });
    if (gbCount >= 2) badges.push({ label: "WELCOMER", cls: "" });
    return badges;
  }

  function renderAutoBadgesHtml(m) {
    const badges = getMakerBadges(m);
    if (!badges.length) return "";
    return `<div class="club-badges-row">${badges
      .map((b) => `<span class="auto-badge ${b.cls}">[${esc(b.label)}]</span>`)
      .join("")}</div>`;
  }

  function formatJamCountdown(endsAtIso) {
    if (!endsAtIso) return "OPEN NOW";
    const target = Date.parse(endsAtIso);
    if (isNaN(target)) return "OPEN NOW";
    const diff = target - Date.now();
    if (diff <= 0) return "CLOSED";
    const hrs = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return `${hrs}H ${String(mins).padStart(2, "0")}M LEFT`;
  }

  function renderBulletinBox() {
    const b = clubSettings.bulletin || DEFAULT_CLUB_SETTINGS.bulletin;
    const editBtn = isAdminUser()
      ? `<button type="button" class="bevel-btn bevel-btn-sm" data-edit-bulletin="1">Edit Bulletin</button>`
      : "";
    return `
      <section class="bulletin-box">
        <div class="bulletin-head">
          <span class="bulletin-title">${esc(b.title || "CLUB BULLETIN")}</span>
          ${editBtn}
        </div>
        <p class="bulletin-body">${esc(b.body || "")}</p>
        <div class="bulletin-meta">Posted by @${esc(b.updatedBy || "admin")} &middot; ${esc(b.updatedAt || "Pinned")}</div>
      </section>`;
  }

  function buildActivityFeed() {
    const events = [];
    getAllCreations().slice(0, 6).forEach((c) => {
      const handle = getMaker(c.makerId).handle;
      events.push({
        type: "creation",
        id: c.id,
        handle,
        label: isGraveyard(c) ? `buried "${c.title}"` : `shared "${c.title}"`,
        time: c.createdAt || "recent"
      });
    });
    getAllThreads().slice(0, 4).forEach((t) => {
      const handle = getMaker(t.makerId).handle;
      events.push({
        type: "thread",
        id: t.id,
        handle,
        label: `started "${t.title}"`,
        time: t.lastActivity || "recent"
      });
    });
    getActiveShouts().slice(-4).reverse().forEach((s) => {
      events.push({
        type: "shout",
        id: s.makerId || s.author,
        handle: s.author,
        label: `shouted: ${String(s.text || "").slice(0, 36)}${String(s.text || "").length > 36 ? "..." : ""}`,
        time: s.time || ""
      });
    });
    return events.slice(0, 6);
  }

  function isMentioningMe(text) {
    const me = String(state.activeHandle || "").trim().toLowerCase();
    if (!me || me === "guest") return false;
    const re = new RegExp(`(^|[^a-z0-9_])@${me.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9_])`, "i");
    return re.test(String(text || ""));
  }

  function renderShoutBody(text) {
    const safe = esc(text);
    return safe.replace(/(^|[\s(])@([a-zA-Z0-9_]{2,24})/g, (match, prefix, handle) => {
      const m = getAllMakers().find((x) => String(x.handle || "").toLowerCase() === handle.toLowerCase());
      const target = m ? m.id : handle;
      return `${prefix}<button type="button" class="mention-chip" data-open-maker="${esc(target)}">@${handle}</button>`;
    });
  }

  async function copyToClipboard(str, okMsg) {
    try {
      await navigator.clipboard.writeText(str);
      showToast(okMsg || "Copied!");
    } catch (_) {
      showToast("Select & copy the text box manually.");
    }
  }

  function renderShoutItemsHtml(list) {
    if (!list.length) {
      return `<div class="shout-empty-note">${isLiveBackend ? "Lobby Shoutbox is live — be the first to say hello!" : "No shouts yet."}</div>`;
    }
    return list
      .map(
        (s) => `
      <div class="shout-item ${isMentioningMe(s.text) ? "is-mention" : ""}">
        <div class="shout-meta">
          <button type="button" class="shout-author" data-open-maker="${esc(s.makerId || s.author)}">${esc(s.author)}</button>
          <span>
            <span class="shout-time">${esc(s.time)}</span>
            ${canDeleteShout(s) ? `<button type="button" class="shout-del-btn" data-delete-shout="${esc(s.id)}" title="Delete shout">[Del]</button>` : ""}
          </span>
        </div>
        <div>${renderShoutBody(s.text)}</div>
      </div>`
      )
      .join("");
  }

  function buildPresencePayload() {
    if (authUser && myMaker) {
      return {
        key: presenceTabKey,
        makerId: myMaker.id,
        handle: myMaker.handle,
        openTo: myMaker.openTo,
        isGuest: false
      };
    }
    return {
      key: presenceTabKey,
      makerId: null,
      handle: "Guest",
      openTo: "browsing",
      isGuest: true
    };
  }

  function appendLiveShout(shout) {
    if (!shout || !shout.id) return;
    if (liveShouts.some((x) => x.id === shout.id)) return;
    liveShouts.push(shout);
    if (liveShouts.length > 60) liveShouts.shift();
  }

  function removeLiveShout(shoutId) {
    liveShouts = liveShouts.filter((x) => x.id !== shoutId);
  }

  function isGraveyard(c) {
    return Boolean(c && Array.isArray(c.vibeTags) && c.vibeTags.includes("graveyard"));
  }

  function randomAvatarPattern() {
    const out = Array(64).fill(0);
    for (let y = 1; y < 7; y++) {
      for (let x = 0; x < 4; x++) {
        const r = Math.random();
        const v = r > 0.88 ? 3 : r > 0.65 ? 2 : r > 0.35 ? 1 : 0;
        out[y * 8 + x] = v;
        out[y * 8 + (7 - x)] = v;
      }
    }
    return out;
  }

  function getMaker(id) {
    const all = getAllMakers();
    return all.find((m) => m.id === id) || all.find((m) => m.handle === id) || {
      id: "guest",
      handle: id || "Guest",
      online: true,
      openTo: "just vibing",
      joined: "Today",
      bio: "Visiting maker checking out NewDevs.",
      favoriteStack: "Curiosity + caffeine",
      color: "#52555d",
      pattern: [1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
      guestbook: []
    };
  }

  function getCreation(id) {
    return getAllCreations().find((c) => c.id === id) || null;
  }

  function getThread(id) {
    return getAllThreads().find((t) => t.id === id) || null;
  }

  function totalReactions(c) {
    return REACTION_DEFS.reduce((sum, r) => sum + (Number(c.reactions[r.key]) || 0), 0);
  }

  function formatNowHHMM() {
    const d = new Date();
    return d.toTimeString().slice(0, 5);
  }

  function renderIdenticon(maker, size) {
    const s = size || 20;
    const p = maker.pattern || [1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1];
    const color = maker.color || "#2b2e34";
    if (Array.isArray(p) && p.length === 64) {
      const palette = [null, color, "#1b1d21", "#d89a2b"];
      let rects = "";
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const val = p[row * 8 + col];
          const fill = palette[val];
          if (fill) {
            rects += `<rect x="${col + 1}" y="${row + 1}" width="1" height="1" fill="${fill}"/>`;
          }
        }
      }
      return `<svg class="identicon" width="${s}" height="${s}" viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true"><rect width="10" height="10" fill="#f9f8f4"/>${rects}</svg>`;
    }
    let rects = "";
    // Legacy 5x5 mirrored identicon from 15 bits
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (p[row * 3 + col]) {
          rects += `<rect x="${col + 1}" y="${row + 1}" width="1" height="1" fill="${color}"/>`;
          if (col < 2) {
            rects += `<rect x="${5 - col}" y="${row + 1}" width="1" height="1" fill="${color}"/>`;
          }
        }
      }
    }
    return `<svg class="identicon" width="${s}" height="${s}" viewBox="0 0 7 7" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true"><rect width="7" height="7" fill="#f9f8f4"/>${rects}</svg>`;
  }

  function showToast(msg) {
    const existing = document.querySelector(".toast-msg");
    if (existing) existing.remove();
    const el = document.createElement("div");
    el.className = "toast-msg";
    el.textContent = msg;
    document.body.appendChild(el);
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.remove(), 2200);
  }

  /* ---------- Interactive Widget Cleanup ---------- */

  function stopCanvasLoops(scope) {
    if (scope === "modal") {
      activeRainLoops = activeRainLoops.filter((item) => {
        if (item.inModal) {
          item.stop();
          return false;
        }
        return true;
      });
    } else {
      activeRainLoops.forEach((item) => item.stop());
      activeRainLoops = [];
    }
  }

  function stopTimerWidget() {
    if (activeTimerInterval) {
      clearInterval(activeTimerInterval);
      activeTimerInterval = null;
    }
  }

  /* ---------- Pixel Rain Pad Mini-Toy ---------- */

  function mountPixelRain(container, inModal) {
    const canvas = container.querySelector(".pixel-rain-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const clearBtn = container.querySelector("[data-rain-clear]");
    const pauseBtn = container.querySelector("[data-rain-pause]");

    let paused = false;
    let painting = false;
    let rafId = null;
    let alive = true;

    const drops = [];
    const palette = ["#6b91c9", "#88a4cc", "#d7e2f0", "#4f6d99"];

    function spawnDrop(x, y) {
      drops.push({
        x: x != null ? x : Math.floor(Math.random() * (w / 3)) * 3,
        y: y != null ? y : -Math.random() * h * 0.5,
        vy: 1.1 + Math.random() * 1.9,
        len: 6 + Math.floor(Math.random() * 8),
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }

    for (let i = 0; i < 34; i++) {
      spawnDrop(Math.floor(Math.random() * (w / 3)) * 3, Math.random() * h);
    }

    ctx.fillStyle = "#1b1d21";
    ctx.fillRect(0, 0, w, h);

    function drawFromPointer(evt) {
      const rect = canvas.getBoundingClientRect();
      const px = ((evt.clientX - rect.left) / rect.width) * w;
      const py = ((evt.clientY - rect.top) / rect.height) * h;
      const gx = Math.floor(px / 3) * 3;
      const gy = Math.floor(py / 3) * 3;
      for (let i = 0; i < 3; i++) {
        spawnDrop(gx + (i - 1) * 3, gy + Math.floor(Math.random() * 4 - 2));
      }
      if (drops.length > 140) drops.splice(0, drops.length - 140);
    }

    canvas.addEventListener("pointerdown", (e) => {
      painting = true;
      drawFromPointer(e);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (painting) drawFromPointer(e);
    });
    window.addEventListener("pointerup", () => {
      painting = false;
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        drops.length = 0;
        ctx.fillStyle = "#1b1d21";
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 16; i++) spawnDrop();
      });
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        paused = !paused;
        pauseBtn.textContent = paused ? "Resume" : "Pause";
      });
    }

    function tick() {
      if (!alive) return;
      if (!paused) {
        // Subtle trail fade for nostalgic CRT feel
        ctx.fillStyle = "rgba(27, 29, 33, 0.28)";
        ctx.fillRect(0, 0, w, h);

        // Ground ledge
        ctx.fillStyle = "#2b2e34";
        ctx.fillRect(0, h - 10, w, 10);
        ctx.fillStyle = "#52555d";
        ctx.fillRect(0, h - 10, w, 1);

        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          ctx.fillStyle = d.color;
          ctx.fillRect(d.x, Math.round(d.y), 2, d.len);
          d.y += d.vy;
          if (d.y + d.len >= h - 10) {
            // Tiny splash pixels
            ctx.fillStyle = "#88a4cc";
            ctx.fillRect(d.x - 3, h - 12, 2, 2);
            ctx.fillRect(d.x + 3, h - 12, 2, 2);
            d.y = -d.len;
            d.x = Math.floor(Math.random() * (w / 3)) * 3;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    activeRainLoops.push({
      inModal: Boolean(inModal),
      stop: () => {
        alive = false;
        if (rafId) cancelAnimationFrame(rafId);
      }
    });
  }

  /* ---------- CRT Desk Ticker Widget ---------- */

  function mountCrtTimer(container) {
    stopTimerWidget();
    const display = container.querySelector("[data-timer-display]");
    const modeEl = container.querySelector("[data-timer-mode]");
    const toggleBtn = container.querySelector("[data-timer-toggle]");
    const resetBtn = container.querySelector("[data-timer-reset]");
    const modeBtns = container.querySelectorAll("[data-timer-set]");
    if (!display) return;

    let totalSeconds = 25 * 60;
    let remaining = totalSeconds;
    let running = false;

    function paint() {
      const m = String(Math.floor(remaining / 60)).padStart(2, "0");
      const s = String(remaining % 60).padStart(2, "0");
      display.textContent = `${m}:${s}`;
    }

    function setRunning(next) {
      running = next;
      toggleBtn.textContent = running ? "Pause" : "Start";
      if (running) {
        activeTimerInterval = setInterval(() => {
          if (remaining > 0) {
            remaining--;
            paint();
          } else {
            setRunning(false);
            if (modeEl) modeEl.textContent = "SESSION COMPLETE";
          }
        }, 1000);
      } else {
        stopTimerWidget();
      }
    }

    toggleBtn.addEventListener("click", () => setRunning(!running));
    resetBtn.addEventListener("click", () => {
      setRunning(false);
      remaining = totalSeconds;
      paint();
    });
    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setRunning(false);
        const mins = Number(btn.getAttribute("data-timer-set")) || 25;
        totalSeconds = mins * 60;
        remaining = totalSeconds;
        if (modeEl) modeEl.textContent = mins === 25 ? "FOCUS SESSION (25M)" : "SHORT BREAK (5M)";
        paint();
      });
    });

    paint();
  }

  /* ---------- Filtering ---------- */

  function matchSearch(fields) {
    const q = ui.searchQuery.trim().toLowerCase();
    if (!q) return true;
    return fields.some((f) => String(f || "").toLowerCase().includes(q));
  }

  function getFilteredCreations(opts) {
    const o = opts || {};
    return getAllCreations().filter((c) => {
      if (o.graveyardOnly) {
        if (!isGraveyard(c)) return false;
      } else if (isGraveyard(c)) {
        return false;
      }
      if (o.stage && c.stage !== o.stage) return false;
      if (o.jamId && c.jamId !== o.jamId) return false;
      if (ui.tableFilter && c.table !== ui.tableFilter) return false;
      const maker = getMaker(c.makerId);
      return matchSearch([c.title, c.spark, c.table, maker.handle, (c.vibeTags || []).join(" ")]);
    });
  }

  function getFilteredThreads() {
    return getAllThreads().filter((t) => {
      if (ui.tableFilter && t.table !== ui.tableFilter) return false;
      const author = getMaker(t.authorId);
      return matchSearch([t.title, t.table, author.handle, t.posts.map((p) => p.text).join(" ")]);
    });
  }

  /* ---------- Top Utility & Sidebar Rendering ---------- */

  function renderAuthControls() {
    const wrap = document.getElementById("auth-controls");
    if (!wrap) return;
    if (!isLiveBackend) {
      wrap.innerHTML = `<span>Welcome, <strong id="active-user-label">${esc(state.activeHandle)}</strong>!</span> <button type="button" class="link-btn-light" id="change-handle-btn">[change handle]</button>`;
      return;
    }
    if (authUser && myMaker) {
      const adminPill = myMaker.isAdmin ? ` <span class="admin-badge">[ADMIN]</span>` : "";
      wrap.innerHTML = `<span>Signed in as <strong>@${esc(myMaker.handle)}</strong>${adminPill}</span> <button type="button" class="link-btn-light" data-edit-my-profile="1">[Edit Profile]</button> <button type="button" class="link-btn-light" data-sign-out="1">[Sign Out]</button>`;
    } else if (authUser && !myMaker) {
      wrap.innerHTML = `<span>Almost there!</span> <button type="button" class="link-btn-light" data-edit-my-profile="1">[Claim Handle]</button> <button type="button" class="link-btn-light" data-sign-out="1">[Sign Out]</button>`;
    } else {
      wrap.innerHTML = `<span>Welcome, <strong>Guest</strong>!</span> <button type="button" class="link-btn-light" data-open-auth="signin">[Sign In / Join]</button>`;
    }
  }

  function renderChrome() {
    const onlineMakers = getOnlineMakers();
    const onlineTotal = isLiveBackend
      ? Math.max(onlineMakers.length + livePresence.guestCount, onlineMakers.length)
      : onlineMakers.length;
    const activeShouts = getActiveShouts();

    renderAuthControls();
    document.getElementById("stat-online").textContent = formatOnlineSummary();
    document.getElementById("stat-creations").textContent = `${getAllCreations().length} creations`;
    document.getElementById("stat-threads").textContent = `${getAllThreads().length} threads`;
    document.getElementById("sidebar-online-count").textContent = `[${onlineTotal}]`;

    // Active tab highlight
    document.querySelectorAll(".folder-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === ui.tab);
    });

    // Online makers sidebar
    const onlineEl = document.getElementById("sidebar-online");
    if (onlineMakers.length) {
      const guestLine = isLiveBackend && livePresence.guestCount > 0
        ? `<li class="online-item"><span class="shout-presence-note">+ ${plural(livePresence.guestCount, "guest", "guests")} browsing</span></li>`
        : "";
      onlineEl.innerHTML = `<ul class="online-list">${onlineMakers
        .map(
          (m) => `
        <li class="online-item">
          <button type="button" class="online-maker-btn" data-open-maker="${esc(m.id)}">
            ${renderIdenticon(m, 16)}
            <span>${esc(m.handle)}</span>
          </button>
          <span class="intent-tag">${esc(m.openTo)}</span>
        </li>`
        )
        .join("")}${guestLine}</ul>`;
    } else if (isLiveBackend) {
      onlineEl.innerHTML = `<div class="shout-presence-note">${plural(Math.max(livePresence.guestCount, 1), "guest", "guests")} browsing live.<br><button type="button" class="link-btn" data-open-auth="signin">Sign in</button> to appear in the clubhouse!</div>`;
    } else {
      onlineEl.innerHTML = `<div class="shout-presence-note">No makers online.</div>`;
    }

    // Shoutbox
    const shoutEl = document.getElementById("shout-list");
    shoutEl.innerHTML = renderShoutItemsHtml(activeShouts);
    shoutEl.scrollTop = shoutEl.scrollHeight;

    const shoutInput = document.getElementById("shout-input");
    if (shoutInput) {
      shoutInput.placeholder = isLiveBackend && !authUser
        ? "sign in to shout live..."
        : "note or /roll /coin /jam /status...";
    }

    // Dynamic Weekend Jam sidebar box
    const jam = clubSettings.jam || DEFAULT_CLUB_SETTINGS.jam;
    const jamTitleEl = document.getElementById("sidebar-jam-title");
    const jamThemeEl = document.getElementById("sidebar-jam-theme");
    const jamDescEl = document.getElementById("sidebar-jam-desc");
    const jamCountdownEl = document.getElementById("jam-countdown");
    const jamAdminSlot = document.getElementById("sidebar-jam-admin-slot");
    if (jamTitleEl) jamTitleEl.textContent = `Weekend Jam #${jam.number || "14"}`;
    if (jamThemeEl) jamThemeEl.textContent = `\u201C${jam.theme || "Tiny Daily Utilities"}\u201D`;
    if (jamDescEl) jamDescEl.textContent = jam.desc || "";
    if (jamCountdownEl) jamCountdownEl.textContent = formatJamCountdown(jam.endsAt);
    if (jamAdminSlot) {
      jamAdminSlot.innerHTML = isAdminUser()
        ? `<button type="button" class="bevel-btn bevel-btn-sm" style="margin-top:6px;width:100%;" data-edit-jam="1">Edit Jam Banner</button>`
        : "";
    }

    // Recent Club Moves activity feed
    const activityEl = document.getElementById("sidebar-activity");
    if (activityEl) {
      const feed = buildActivityFeed();
      activityEl.innerHTML = feed.length
        ? `<ul class="activity-list">${feed
            .map((ev) => {
              const attr = ev.type === "creation"
                ? `data-open-creation="${esc(ev.id)}"`
                : ev.type === "thread"
                ? `data-open-thread="${esc(ev.id)}"`
                : `data-open-maker="${esc(ev.id)}"`;
              return `<li class="activity-item">
                <button type="button" class="maker-inline-btn" ${attr}>@${esc(ev.handle)}</button>
                ${esc(ev.label)}<span class="activity-time">${esc(ev.time)}</span>
              </li>`;
            })
            .join("")}</ul>`
        : `<div class="shout-presence-note">No club moves yet.</div>`;
    }

    // Think Tank Tables sidebar
    const clearTableBtn = document.getElementById("clear-table-btn");
    clearTableBtn.hidden = !ui.tableFilter;
    const tablesEl = document.getElementById("sidebar-tables");
    tablesEl.innerHTML = `<ul class="table-nav-list">${window.NEWDEVS_TABLES.map((tbl) => {
      const count =
        getAllCreations().filter((c) => c.table === tbl.id).length +
        getAllThreads().filter((t) => t.table === tbl.id).length;
      const active = ui.tableFilter === tbl.id ? "active" : "";
      return `
      <li class="table-nav-item">
        <button type="button" class="table-nav-btn ${active}" data-filter-table="${esc(tbl.id)}" title="${esc(tbl.desc)}">
          <span class="mono">${esc(tbl.label)}</span>
          <span class="mono">[${count}]</span>
        </button>
      </li>`;
    }).join("")}</ul>`;
  }

  /* ---------- Reusable View Partials ---------- */

  function renderFilterBanner() {
    if (!ui.tableFilter && !ui.searchQuery.trim()) return "";
    const parts = [];
    if (ui.tableFilter) parts.push(`table: <strong>#${esc(ui.tableFilter)}</strong>`);
    if (ui.searchQuery.trim()) parts.push(`search: <strong>&ldquo;${esc(ui.searchQuery.trim())}&rdquo;</strong>`);
    return `
      <div class="active-filter-bar">
        <span>Filtering by ${parts.join(" &amp; ")}</span>
        <button type="button" class="bevel-btn bevel-btn-sm" data-clear-filters="1">Clear Filters</button>
      </div>`;
  }

  function renderCreationTags(c) {
    const bits = [];
    if (isGraveyard(c)) bits.push(`<span class="tag-bracket rip">[R.I.P.]</span>`);
    if (c.playable) bits.push(`<span class="tag-bracket playable">[PLAYABLE]</span>`);
    if (c.stage === "wip" && !isGraveyard(c)) bits.push(`<span class="tag-bracket wip">[WIP]</span>`);
    if (c.remixable) bits.push(`<span class="tag-bracket remix">[REMIXABLE]</span>`);
    bits.push(`<span class="tag-bracket table">#${esc(c.table)}</span>`);
    return bits.join("");
  }

  function renderCreationsGrid(list) {
    if (!list.length) {
      return `<div class="empty-state">No creations match this filter yet. Try clearing filters or sharing something new!</div>`;
    }
    return `<div class="creation-grid">${list
      .map((c) => {
        const maker = getMaker(c.makerId);
        const remixLine = c.remixedFrom
          ? `<div class="mono" style="font-size:9.5px;color:var(--ink-muted);">remix of ${esc((getCreation(c.remixedFrom) || {}).title || "build")}</div>`
          : "";
        return `
        <article class="creation-card">
          <div class="creation-card-head">
            <div class="tag-row">${renderCreationTags(c)}</div>
            ${renderCreationModInline(c)}
          </div>
          <button type="button" class="creation-thumb-btn" data-open-creation="${esc(c.id)}" aria-label="Open ${esc(c.title)}">
            ${renderCreationPreviewMedia(c)}
          </button>
          <div class="creation-card-body">
            <h3 class="creation-card-title">
              <button type="button" class="card-title-btn" data-open-creation="${esc(c.id)}">${esc(c.title)}</button>
            </h3>
            ${remixLine}
            <p class="creation-card-desc">${esc(c.spark)}</p>
          </div>
          <div class="creation-card-foot">
            <span>by <button type="button" class="maker-inline-btn" data-open-maker="${esc(maker.id)}">${esc(maker.handle)}</button></span>
            <span style="display:inline-flex;align-items:center;gap:6px;">
              <span class="mono">${plural(totalReactions(c), "vibe", "vibes")} &middot; ${plural(c.comments.length, "reply", "replies")}</span>
              ${renderCreationUpvoteBtn(c)}
            </span>
          </div>
        </article>`;
      })
      .join("")}</div>`;
  }

  function renderCreationsList(list) {
    if (!list.length) {
      return `<div class="empty-state">No creations match this filter yet. Try clearing filters or sharing something new!</div>`;
    }
    return `
      <div class="forum-table-wrap">
        <table class="forum-table">
          <thead>
            <tr>
              <th>Up</th>
              <th>Creation</th>
              <th>Maker</th>
              <th>Tags</th>
              <th style="text-align:center;">Vibes</th>
              <th style="text-align:center;">Replies</th>
              <th>Posted</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((c) => {
                const maker = getMaker(c.makerId);
                return `
              <tr>
                <td class="table-num">${renderCreationUpvoteBtn(c)}</td>
                <td>
                  <button type="button" class="thread-title-btn" data-open-creation="${esc(c.id)}">${esc(c.title)}</button> ${renderCreationModInline(c)}
                  <div class="table-snippet">${esc(c.spark)}</div>
                </td>
                <td><button type="button" class="maker-inline-btn" data-open-maker="${esc(maker.id)}">${esc(maker.handle)}</button></td>
                <td><div class="tag-row">${renderCreationTags(c)}</div></td>
                <td class="table-num">${totalReactions(c)}</td>
                <td class="table-num">${c.comments.length}</td>
                <td class="mono" style="white-space:nowrap;">${esc(c.createdAt)}</td>
              </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;
  }

  function renderCreationsSection(list) {
    return ui.viewMode === "list" ? renderCreationsList(list) : renderCreationsGrid(list);
  }

  function renderThreadsTable(list) {
    if (!list.length) {
      return `<div class="empty-state">No Think Tank threads match this filter yet.</div>`;
    }
    return `
      <div class="forum-table-wrap">
        <table class="forum-table">
          <thead>
            <tr>
              <th>Up</th>
              <th>Thread</th>
              <th>Table</th>
              <th style="text-align:center;">Replies</th>
              <th style="text-align:center;">Views</th>
              <th>Last Active</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((t) => {
                const author = getMaker(t.authorId);
                const replyCount = Math.max(0, t.posts.length - 1);
                const pin = t.pinned ? `<span class="tag-bracket pinned-badge">[PIN]</span> ` : "";
                return `
              <tr>
                <td class="table-num">${renderThreadUpvoteBtn(t)}</td>
                <td>
                  ${pin}<button type="button" class="thread-title-btn" data-open-thread="${esc(t.id)}">${esc(t.title)}</button> ${renderThreadModInline(t)}
                  <div class="table-snippet">started by <button type="button" class="maker-inline-btn" data-open-maker="${esc(author.id)}">${esc(author.handle)}</button></div>
                </td>
                <td><span class="tag-bracket table">#${esc(t.table)}</span></td>
                <td class="table-num">${replyCount}</td>
                <td class="table-num">${t.views}</td>
                <td class="mono" style="white-space:nowrap;">${esc(t.lastActive)}</td>
              </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;
  }

  function renderViewToggle() {
    return `
      <div class="section-controls">
        <button type="button" class="bevel-btn bevel-btn-sm ${ui.viewMode === "grid" ? "active" : ""}" data-set-view="grid">[Grid View]</button>
        <button type="button" class="bevel-btn bevel-btn-sm ${ui.viewMode === "list" ? "active" : ""}" data-set-view="list">[Classic List View]</button>
      </div>`;
  }

  /* ---------- Main Tab Views ---------- */

  function renderSpotlight() {
    const allC = getAllCreations();
    const spot = allC.find((c) => c.isReal && c.featured) || allC.find((c) => c.featured) || allC[0];
    if (!spot) return "";
    const maker = getMaker(spot.makerId);
    const mediaHtml = spot.widgetType === "pixel-rain"
      ? `<div class="spotlight-canvas-wrap">
          <canvas class="pixel-rain-canvas" width="260" height="150" aria-label="Interactive Pixel Rain Pad canvas"></canvas>
          <div class="widget-toolbar">
            <span class="mono">drag to seed drops</span>
            <div class="widget-toolbar-btns">
              <button type="button" class="bevel-btn bevel-btn-sm" data-rain-pause>Pause</button>
              <button type="button" class="bevel-btn bevel-btn-sm" data-rain-clear>Clear</button>
            </div>
          </div>
        </div>`
      : `<div class="spotlight-canvas-wrap">${renderCreationPreviewMedia(spot)}</div>`;
    const badgeLabel = spot.widgetType === "pixel-rain"
      ? "[PLAYABLE &middot; CLICK/DRAG TO PAINT RAIN]"
      : spot.demoUrl
      ? "[FEATURED &middot; LIVE DEMO]"
      : "[FEATURED MEMBER BUILD]";
    return `
      <section class="spotlight-box" id="spotlight-widget">
        <div class="spotlight-header">
          <span>FEATURED CREATION SPOTLIGHT</span>
          <span class="mono">${badgeLabel}</span>
        </div>
        <div class="spotlight-body">
          ${mediaHtml}
          <div>
            <h2 class="spotlight-title">
              <button type="button" class="spotlight-title-btn" data-open-creation="${esc(spot.id)}">${esc(spot.title)}</button>
            </h2>
            <div class="spotlight-meta">
              by <button type="button" class="maker-inline-btn" data-open-maker="${esc(maker.id)}">${esc(maker.handle)}</button>
              &middot; <span class="mono">${esc(spot.createdAt)}</span>
              &middot; <span class="tag-bracket table">#${esc(spot.table)}</span>
            </div>
            <p class="spotlight-spark">${esc(spot.spark)}</p>
            <div class="spotlight-note">
              <strong>Happy accident:</strong> ${esc(spot.howVibed.happyAccident)}
            </div>
            <div class="tag-row" style="gap:6px;">
              <button type="button" class="bevel-btn bevel-btn-primary" data-open-creation="${esc(spot.id)}">Open Creation &amp; Vibes</button>
              <button type="button" class="bevel-btn" data-remix-creation="${esc(spot.id)}">Remix This</button>
            </div>
          </div>
        </div>
      </section>`;
  }

  function renderMainView() {
    stopCanvasLoops("main");
    const root = document.getElementById("main-view");
    let html = renderFilterBanner();

    if (ui.tab === "lobby") {
      const creations = getFilteredCreations();
      const threads = getFilteredThreads();
      html += `
        <div class="intro-strip">
          <span><strong>Welcome to NewDevs!</strong> A low-ego clubhouse for vibe coders to share builds, swap tricks, and riff together.</span>
          <span class="mono" style="color:var(--ink-muted);">v0.2 club</span>
        </div>
        ${renderBulletinBox()}`;

      if (!ui.tableFilter && !ui.searchQuery.trim()) {
        html += renderSpotlight();
      }

      html += `
        <div class="section-bar">
          <div>
            <h2 class="section-title">Latest Creations</h2>
            <div class="section-sub">Finished toys, 1-page tools, and fresh remixes (${creations.length})</div>
          </div>
          ${renderViewToggle()}
        </div>
        ${renderCreationsSection(creations)}

        <div class="section-bar">
          <div>
            <h2 class="section-title">Active Think Tank Threads</h2>
            <div class="section-sub">Show-and-tell notes, craft debates, and jam check-ins</div>
          </div>
          <div class="section-controls">
            <button type="button" class="bevel-btn bevel-btn-sm" data-new-thread="1">+ Start a Thread</button>
          </div>
        </div>
        ${renderThreadsTable(threads)}`;
    } else if (ui.tab === "creations") {
      const creations = getFilteredCreations();
      html += `
        <div class="section-bar">
          <div>
            <h2 class="section-title">Creations Gallery</h2>
            <div class="section-sub">Browse everything makers have shipped or forked (${creations.length})</div>
          </div>
          <div class="section-controls">
            ${renderViewToggle()}
            <button type="button" class="bevel-btn bevel-btn-primary bevel-btn-sm" id="view-share-btn">+ Share</button>
          </div>
        </div>
        ${renderCreationsSection(creations)}`;
    } else if (ui.tab === "kitchen") {
      const wips = getFilteredCreations({ stage: "wip" });
      html += `
        <div class="section-bar">
          <div>
            <h2 class="section-title">In the Kitchen (WIPs)</h2>
            <div class="section-sub">Half-baked experiments, honest feedback requests, and co-builder calls (${wips.length})</div>
          </div>
          ${renderViewToggle()}
        </div>
        ${renderCreationsSection(wips)}`;
    } else if (ui.tab === "graveyard") {
      const dead = getFilteredCreations({ graveyardOnly: true });
      html += `
        <section class="graveyard-banner">
          <div class="graveyard-banner-top">
            <h2>R.I.P. Idea Graveyard</h2>
            <button type="button" class="bevel-btn bevel-btn-primary bevel-btn-sm" id="view-bury-btn">+ Bury an Idea</button>
          </div>
          <p>Abandoned builds, wild half-baked concepts, and prototypes that hit a wall. Upvote ideas you wish existed or hit <strong>Revive This Idea</strong> to bring one back to life!</p>
        </section>
        <div class="section-bar">
          <div>
            <h2 class="section-title">Buried Ideas (${dead.length})</h2>
            <div class="section-sub">Nothing good ever truly dies in a maker clubhouse</div>
          </div>
          ${renderViewToggle()}
        </div>
        ${dead.length ? renderCreationsSection(dead) : `<div class="empty-state">No buried ideas yet! Got a stalled prototype or wild thought gathering dust? Hit <strong>+ Bury an Idea</strong> so someone else can revive it.</div>`}`;
    } else if (ui.tab === "think-tank") {
      const threads = getFilteredThreads();
      html += `
        <div class="section-bar">
          <div>
            <h2 class="section-title">Think Tank Forum</h2>
            <div class="section-sub">Slow, friendly conversations about taste, happy accidents, and building together (${threads.length})</div>
          </div>
          <div class="section-controls">
            <button type="button" class="bevel-btn bevel-btn-primary bevel-btn-sm" data-new-thread="1">+ Start a Thread</button>
          </div>
        </div>
        ${renderThreadsTable(threads)}`;
    } else if (ui.tab === "jams") {
      const entries = getFilteredCreations({ jamId: "jam14" });
      const jam = clubSettings.jam || DEFAULT_CLUB_SETTINGS.jam;
      html += `
        <section class="jam-banner">
          <div class="jam-banner-top">
            <div>
              <div class="mono" style="font-size:10px;color:var(--ink-muted);">WEEKEND VIBE JAM #${esc(jam.number || "14")} &middot; ${esc(formatJamCountdown(jam.endsAt))}</div>
              <h2>&ldquo;${esc(jam.theme || "Tiny Daily Utilities")}&rdquo;</h2>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${isAdminUser() ? `<button type="button" class="bevel-btn" data-edit-jam="1">Edit Jam</button>` : ""}
              <button type="button" class="bevel-btn bevel-btn-primary" id="jam-enter-inline">+ Submit Jam Entry</button>
            </div>
          </div>
          <p style="margin:0;font-size:12px;">${esc(jam.desc || "")}</p>
          <ul class="jam-rules">
            <li>Include a 1-sentence &ldquo;what sparked this&rdquo; note.</li>
            <li>Drop one honest comment on another jam entry.</li>
            <li>Bonus vibes if your build fits in a single HTML file.</li>
          </ul>
        </section>
        <div class="section-bar">
          <div>
            <h2 class="section-title">Jam #${esc(jam.number || "14")} Entries</h2>
            <div class="section-sub">${entries.length} builds in the ring so far</div>
          </div>
          ${renderViewToggle()}
        </div>
        ${renderCreationsSection(entries)}`;
    } else if (ui.tab === "tools") {
      html += renderToolsView();
    } else if (ui.tab === "members") {
      const intents = ["all", "down to jam", "swapping feedback", "co-building", "just vibing"];
      const filteredMakers = getAllMakers().filter((m) => {
        if (ui.openToFilter !== "all" && m.openTo !== ui.openToFilter) return false;
        return matchSearch([m.handle, m.bio, m.openTo, m.favoriteStack]);
      });
      html += `
        <div class="section-bar">
          <div>
            <h2 class="section-title">Members Directory</h2>
            <div class="section-sub">Click any handle to visit their Studio Page &amp; sign their guestbook</div>
          </div>
          <div class="section-controls">
            ${intents
              .map(
                (i) =>
                  `<button type="button" class="bevel-btn bevel-btn-sm ${ui.openToFilter === i ? "active" : ""}" data-intent-filter="${esc(i)}">${i === "all" ? "All" : esc(i)}</button>`
              )
              .join("")}
          </div>
        </div>
        <div class="member-grid">
          ${filteredMakers
            .map((m) => {
              const buildCount = getAllCreations().filter((c) => c.makerId === m.id).length;
              const badge = m.isAdmin
                ? ` <span class="admin-badge">[ADMIN]</span>`
                : m.isReal
                ? ` <span class="member-badge">[MEMBER]</span>`
                : "";
              return `
            <article class="member-card">
              ${renderIdenticon(m, 44)}
              <div class="member-card-body">
                <div class="member-card-head">
                  <span>
                    <span class="status-dot ${m.online ? "" : "offline"}" aria-hidden="true"></span>
                    <button type="button" class="thread-title-btn" data-open-maker="${esc(m.id)}">${esc(m.handle)}</button>${badge}
                  </span>
                  <span class="intent-tag">${esc(m.openTo)}</span>
                </div>
                <p class="member-card-bio">${esc(m.bio || "NewDevs maker — studio coming soon!")}</p>
                ${getMakerStatus(m) ? `<div class="maker-status-line">Now building: ${esc(getMakerStatus(m))}</div>` : ""}
                ${renderAutoBadgesHtml(m)}
                <div class="member-card-meta">${plural(buildCount, "build", "builds")} &middot; ${plural((m.guestbook || []).length, "guestbook note", "guestbook notes")} &middot; joined ${esc(m.joined)}</div>
              </div>
            </article>`;
            })
            .join("")}
        </div>`;
    }

    root.innerHTML = html;

    const spotWrap = root.querySelector("#spotlight-widget");
    if (spotWrap) mountPixelRain(spotWrap, false);

    const viewShareBtn = root.querySelector("#view-share-btn");
    if (viewShareBtn) viewShareBtn.addEventListener("click", () => openShareModal());

    const jamInlineBtn = root.querySelector("#jam-enter-inline");
    if (jamInlineBtn) jamInlineBtn.addEventListener("click", () => openShareModal({ jamId: "jam14" }));

    const buryBtn = root.querySelector("#view-bury-btn");
    if (buryBtn) buryBtn.addEventListener("click", () => openShareModal({ graveyard: true }));

    if (ui.tab === "tools") mountToolsView(root);
  }

  /* ---------- Modal Shell ---------- */

  function openModal(title, bodyHtml, onMount) {
    stopCanvasLoops("modal");
    stopTimerWidget();
    const modalRoot = document.getElementById("modal-root");
    modalRoot.innerHTML = `
      <div class="modal-window" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-titlebar">
          <span>${esc(title)}</span>
          <button type="button" class="modal-close-btn" data-close-modal="1" aria-label="Close window">X</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>`;
    modalRoot.hidden = false;
    if (typeof onMount === "function") onMount(modalRoot);
  }

  function closeModal() {
    stopCanvasLoops("modal");
    stopTimerWidget();
    const modalRoot = document.getElementById("modal-root");
    modalRoot.hidden = true;
    modalRoot.innerHTML = "";
  }

  /* ---------- Creation Detail Modal ---------- */

  function openCreationModal(creationId) {
    const c = getCreation(creationId);
    if (!c) return;
    const maker = getMaker(c.makerId);
    const parent = c.remixedFrom ? getCreation(c.remixedFrom) : null;
    const remixes = getAllCreations().filter((x) => x.remixedFrom === c.id);

    let previewHtml = "";
    if (c.widgetType === "pixel-rain") {
      previewHtml = `
        <div class="detail-preview-box" id="modal-rain-box">
          <canvas class="pixel-rain-canvas" width="276" height="160" aria-label="Interactive Pixel Rain Pad"></canvas>
          <div class="widget-toolbar">
            <span class="mono">playable canvas toy</span>
            <div class="widget-toolbar-btns">
              <button type="button" class="bevel-btn bevel-btn-sm" data-rain-pause>Pause</button>
              <button type="button" class="bevel-btn bevel-btn-sm" data-rain-clear>Clear</button>
            </div>
          </div>
        </div>`;
    } else if (c.widgetType === "crt-timer") {
      previewHtml = `
        <div class="detail-preview-box" id="modal-timer-box">
          <div class="crt-timer-widget">
            <div class="crt-timer-mode" data-timer-mode>FOCUS SESSION (25M)</div>
            <div class="crt-timer-display" data-timer-display>25:00</div>
            <div class="crt-timer-controls">
              <button type="button" class="bevel-btn bevel-btn-sm" data-timer-toggle>Start</button>
              <button type="button" class="bevel-btn bevel-btn-sm" data-timer-reset>Reset</button>
              <button type="button" class="bevel-btn bevel-btn-sm" data-timer-set="25">25m</button>
              <button type="button" class="bevel-btn bevel-btn-sm" data-timer-set="5">5m</button>
            </div>
          </div>
        </div>`;
    } else if (c.demoUrl && !c.imageUrl && !isDirectMediaUrl(c.demoUrl)) {
      const heavy = detectHeavyEmbed(c);
      if (heavy.isHeavy) {
        previewHtml = `
          <div class="detail-preview-box" id="modal-demo-box">
            ${renderSafeGameCard(c, heavy.label)}
            <div class="widget-toolbar">
              <span class="mono demo-thumb-host">Safe mode (prevents WebGL errors)</span>
              <div class="widget-toolbar-btns">
                <button type="button" class="bevel-btn bevel-btn-sm" data-load-heavy-embed="${esc(c.demoUrl)}">Load Embed</button>
                <a class="bevel-btn bevel-btn-sm bevel-btn-primary" style="text-decoration:none;white-space:nowrap;" href="${esc(c.demoUrl)}" target="_blank" rel="noopener noreferrer">Play &#8599;</a>
              </div>
            </div>
          </div>`;
      } else {
        previewHtml = `
          <div class="detail-preview-box" id="modal-demo-box">
            <iframe class="demo-live-iframe" src="${esc(c.demoUrl)}" title="${esc(c.title)} live demo" sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups" allow="camera; microphone; fullscreen" loading="lazy"></iframe>
            <div class="widget-toolbar">
              <span class="mono demo-thumb-host">${esc(formatDemoHost(c.demoUrl))}</span>
              <div class="widget-toolbar-btns">
                <button type="button" class="bevel-btn bevel-btn-sm" data-reload-demo>Reload</button>
                <a class="bevel-btn bevel-btn-sm" style="text-decoration:none;white-space:nowrap;" href="${esc(c.demoUrl)}" target="_blank" rel="noopener noreferrer">Full Tab &#8599;</a>
              </div>
            </div>
          </div>`;
      }
    } else {
      previewHtml = `<div class="detail-preview-box">${renderCreationPreviewMedia(c)}</div>`;
    }

    const lineageHtml =
      parent || remixes.length
        ? `<div class="lineage-note">
            ${parent ? `Remixed from <button type="button" class="maker-inline-btn" data-open-creation="${esc(parent.id)}">${esc(parent.title)}</button>. ` : ""}
            ${remixes.length ? `Remixes: ${remixes.map((r) => `<button type="button" class="maker-inline-btn" data-open-creation="${esc(r.id)}">${esc(r.title)}</button>`).join(", ")}` : ""}
          </div>`
        : "";

    const body = `
      ${lineageHtml}
      <div class="detail-top-grid">
        ${previewHtml}
        <div>
          <div class="tag-row" style="margin-bottom:6px;">${renderCreationTags(c)}</div>
          <h2 class="detail-title">${esc(c.title)}</h2>
          <div class="spotlight-meta">
            by <button type="button" class="maker-inline-btn" data-open-maker="${esc(maker.id)}">${esc(maker.handle)}</button>
            &middot; <span class="mono">${esc(c.createdAt)}</span>
            ${c.jamId === "jam14" ? `&middot; <span class="tag-bracket">JAM #14</span>` : ""}
          </div>
          <p style="margin:0 0 10px;font-size:12px;">${esc(c.spark)}</p>
          <div class="tag-row" style="gap:6px;">
            ${renderCreationUpvoteBtn(c)}
            ${renderBookmarkBtn(c.id)}
            ${c.demoUrl ? `<a class="bevel-btn bevel-btn-primary demo-link-btn" href="${esc(c.demoUrl)}" target="_blank" rel="noopener noreferrer">Open Live Demo &#8599;</a>` : ""}
            <button type="button" class="bevel-btn ${c.demoUrl ? "" : "bevel-btn-primary"}" data-remix-creation="${esc(c.id)}">${isGraveyard(c) ? "Revive This Idea" : "Remix This Build"}</button>
            <button type="button" class="bevel-btn" data-open-maker="${esc(maker.id)}">Visit ${esc(maker.handle)}'s Studio</button>
            ${canEditCreation(c) ? `<button type="button" class="bevel-btn" data-edit-creation="${esc(c.id)}">Edit Build</button>` : ""}
            ${c.isReal && isAdminUser() ? `<button type="button" class="bevel-btn" data-toggle-featured="${esc(c.id)}">${c.featured ? "Unfeature" : "Feature in Spotlight"}</button>` : ""}
            ${canDeleteCreation(c) ? `<button type="button" class="bevel-btn danger-btn" data-delete-creation="${esc(c.id)}">Delete Build</button>` : ""}
          </div>
        </div>
      </div>

      <div class="how-vibed-box">
        <h4>How I Vibed It</h4>
        <div class="kv-grid">
          <div class="kv-label">Tools / Stack:</div><div>${esc(c.howVibed.tools || "—")}</div>
          <div class="kv-label">Time Spent:</div><div>${esc(c.howVibed.timeSpent || "—")}</div>
          <div class="kv-label">Happy Accident:</div><div>${esc(c.howVibed.happyAccident || "—")}</div>
          <div class="kv-label">Input Wanted:</div><div>${esc(c.howVibed.lookingFor || "Just vibes")}</div>
        </div>
      </div>

      <div class="devlog-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="font-family:var(--font-meta);font-size:10.5px;">CHANGELOG / DEVLOG (${(devlogsMap[c.id] || []).length})</strong>
        </div>
        ${(devlogsMap[c.id] || []).length
          ? `<ul class="devlog-list">${(devlogsMap[c.id] || []).map((dv, idx) => `<li class="devlog-item"><span><span class="devlog-ver">${esc(dv.ver)}</span>${esc(dv.note)} <span class="mono" style="font-size:9px;color:var(--ink-muted);">&middot; ${esc(dv.date)}</span></span>${canEditCreation(c) ? `<button type="button" class="shout-del-btn" data-del-devlog="${idx}" data-devlog-creation="${esc(c.id)}">[Del]</button>` : ""}</li>`).join("")}</ul>`
          : `<div style="font-size:10.5px;color:var(--ink-muted);margin-top:3px;">No updates posted yet.</div>`}
        ${canEditCreation(c) ? `<form id="devlog-form" style="display:flex;gap:5px;margin-top:6px;flex-wrap:wrap;">
          <input type="text" id="dv-ver" class="bevel-input" maxlength="16" placeholder="v0.2" style="width:72px;padding:4px 6px;font-size:11px;" required>
          <input type="text" id="dv-note" class="bevel-input" maxlength="160" placeholder="What changed in this update?" style="flex:1;min-width:140px;padding:4px 6px;font-size:11px;" required>
          <button type="submit" class="bevel-btn bevel-btn-sm bevel-btn-primary">+ Log</button>
        </form>` : ""}
      </div>

      <div class="reaction-bar">
        <strong style="font-size:11px;margin-right:4px;">Leave a vibe:</strong>
        ${REACTION_DEFS.map((r) => {
          const isReacted = isCreationReacted(c, r.key);
          return `<button type="button" class="reaction-btn ${isReacted ? "reacted" : ""}" data-react-creation="${esc(c.id)}" data-react-key="${esc(r.key)}">
            <span>${esc(r.label)}</span>
            <span class="mono">[${c.reactions[r.key] || 0}]</span>
          </button>`;
        }).join("")}
      </div>

      <h4 class="sub-heading">Member Replies (${c.comments.length})</h4>
      ${
        c.comments.length
          ? c.comments
              .map((cm) => {
                const cmMaker = getMaker(cm.makerId || cm.author);
                return `
              <div class="forum-post">
                <div class="forum-post-author">
                  ${renderIdenticon(cmMaker, 28)}
                  <button type="button" class="maker-inline-btn" data-open-maker="${esc(cmMaker.id)}">${esc(cm.author)}</button>
                  <span class="intent-tag">${esc(cmMaker.openTo)}</span>
                </div>
                <div class="forum-post-body">
                  <div class="forum-post-meta" style="display:flex;justify-content:space-between;align-items:center;">
                    <span>posted ${esc(cm.time)}</span>
                    ${canDeleteComment(cm) ? `<button type="button" class="shout-del-btn" data-delete-comment="${esc(cm.id)}" data-parent-creation="${esc(c.id)}" title="Delete reply">[Del]</button>` : ""}
                  </div>
                  <p class="forum-post-text">${esc(cm.text)}</p>
                </div>
              </div>`;
              })
              .join("")
          : `<div class="empty-state" style="padding:10px;">No replies yet — be the first to say what you liked!</div>`
      }

      <form class="reply-form-box" id="creation-reply-form">
        <div class="form-row" style="margin-bottom:6px;">
          <label for="creation-reply-text">Post a reply as ${esc(state.activeHandle)}:</label>
          <textarea id="creation-reply-text" class="bevel-textarea" placeholder="share feedback, a remix idea, or a nice note..." required></textarea>
        </div>
        <div style="text-align:right;">
          <button type="submit" class="bevel-btn bevel-btn-primary">Post Reply</button>
        </div>
      </form>`;

    openModal(`Creation :: ${c.title}`, body, (root) => {
      if (c.widgetType === "pixel-rain") {
        const box = root.querySelector("#modal-rain-box");
        if (box) mountPixelRain(box, true);
      } else if (c.widgetType === "crt-timer") {
        const box = root.querySelector("#modal-timer-box");
        if (box) mountCrtTimer(box);
      }
      const reloadDemoBtn = root.querySelector("[data-reload-demo]");
      if (reloadDemoBtn) {
        reloadDemoBtn.addEventListener("click", () => {
          const frame = root.querySelector(".demo-live-iframe");
          if (frame) frame.src = frame.src;
        });
      }

      const replyForm = root.querySelector("#creation-reply-form");
      replyForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = root.querySelector("#creation-reply-text").value.trim();
        if (!text) return;
        if (c.isReal) {
          if (!authUser) {
            showToast("Sign in to post a reply!");
            openAuthModal("signin");
            return;
          }
          if (!myMaker) {
            showToast("Claim your @handle first!");
            openProfileEditorModal({ onboarding: true });
            return;
          }
          const res = await BACKEND.postCreationComment(c.id, myMaker.id, text);
          if (res.error) return showToast(res.error);
          c.comments.push(res.comment);
          renderAll();
          openCreationModal(c.id);
          showToast("Reply posted!");
          return;
        }
        c.comments.push({
          id: "cm_" + Date.now(),
          author: state.activeHandle,
          time: "just now",
          text
        });
        saveState();
        renderAll();
        openCreationModal(c.id);
        showToast("Reply posted!");
      });

      const dvForm = root.querySelector("#devlog-form");
      if (dvForm) {
        dvForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const ver = dvForm.querySelector("#dv-ver").value.trim() || "v0.2";
          const note = dvForm.querySelector("#dv-note").value.trim();
          if (!note) return;
          if (!Array.isArray(devlogsMap[c.id])) devlogsMap[c.id] = [];
          devlogsMap[c.id].unshift({
            ver,
            note,
            date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })
          });
          saveJson(DEVLOGS_KEY, devlogsMap);
          if (isLiveBackend && authUser && isAdminUser() && BACKEND.saveClubSetting) {
            await BACKEND.saveClubSetting("devlogs", devlogsMap, authUser.id);
          }
          openCreationModal(c.id);
          showToast("Devlog update added!");
        });
      }
    });
  }

  /* ---------- Thread Reader Modal ---------- */

  function openThreadModal(threadId) {
    const t = getThread(threadId);
    if (!t) return;
    t.views = (t.views || 0) + 1;
    if (!t.isReal) saveState();
    const canDeleteThread = Boolean(t.isReal && authUser && (t.authorId === authUser.id || isAdminUser()));

    const body = `
      <div style="margin-bottom:10px;">
        <div class="tag-row" style="margin-bottom:4px;">
          ${renderThreadUpvoteBtn(t)}
          ${t.pinned ? `<span class="tag-bracket pinned-badge">[PIN]</span>` : ""}
          <span class="tag-bracket table">#${esc(t.table)}</span>
          <span class="mono" style="font-size:10px;color:var(--ink-muted);">${plural(t.posts.length, "post", "posts")} &middot; ${t.views} views</span>
          ${canEditThread(t) ? `<button type="button" class="bevel-btn bevel-btn-sm" data-edit-thread="${esc(t.id)}">Edit Thread</button>` : ""}
          ${t.isReal && isAdminUser() ? `<button type="button" class="bevel-btn bevel-btn-sm" data-toggle-pin="${esc(t.id)}">${t.pinned ? "Unpin" : "Pin Thread"}</button>` : ""}
          ${canDeleteThread ? `<button type="button" class="bevel-btn bevel-btn-sm danger-btn" data-delete-thread="${esc(t.id)}">Delete Thread</button>` : ""}
        </div>
        <h2 class="detail-title">${esc(t.title)}</h2>
      </div>
      ${t.posts
        .map((p, idx) => {
          const m = getMaker(p.authorId);
          const canDelPost = Boolean(p.isReal && authUser && (p.authorId === authUser.id || isAdminUser()));
          return `
        <div class="forum-post">
          <div class="forum-post-author">
            ${renderIdenticon(m, 34)}
            <button type="button" class="maker-inline-btn" data-open-maker="${esc(m.id)}">${esc(m.handle)}</button>
            <span class="intent-tag">${esc(m.openTo)}</span>
            <span class="mono" style="font-size:9.5px;color:var(--ink-muted);">joined ${esc(m.joined)}</span>
          </div>
          <div class="forum-post-body">
            <div class="forum-post-meta" style="display:flex;justify-content:space-between;align-items:center;">
              <span>#${idx + 1} &middot; posted ${esc(p.time)}</span>
              ${canDelPost && idx > 0 ? `<button type="button" class="shout-del-btn" data-delete-thread-post="${esc(p.id)}" data-parent-thread="${esc(t.id)}" title="Delete reply">[Del]</button>` : ""}
            </div>
            <p class="forum-post-text">${esc(p.text)}</p>
          </div>
        </div>`;
        })
        .join("")}
      <form class="reply-form-box" id="thread-reply-form">
        <div class="form-row" style="margin-bottom:6px;">
          <label for="thread-reply-text">Add to the discussion as ${esc(state.activeHandle)}:</label>
          <textarea id="thread-reply-text" class="bevel-textarea" placeholder="write your reply..." required></textarea>
        </div>
        <div style="text-align:right;">
          <button type="submit" class="bevel-btn bevel-btn-primary">Post Reply</button>
        </div>
      </form>`;

    openModal(`Think Tank :: ${t.title}`, body, (root) => {
      root.querySelector("#thread-reply-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = root.querySelector("#thread-reply-text").value.trim();
        if (!text) return;
        if (t.isReal) {
          if (!authUser) {
            showToast("Sign in to reply to this thread!");
            openAuthModal("signin");
            return;
          }
          if (!myMaker) {
            showToast("Claim your @handle first!");
            openProfileEditorModal({ onboarding: true });
            return;
          }
          const res = await BACKEND.postThreadReply(t.id, myMaker.id, text);
          if (res.error) return showToast(res.error);
          t.posts.push(res.post);
          t.lastActive = "just now";
          renderAll();
          openThreadModal(t.id);
          showToast("Posted to thread!");
          return;
        }
        t.posts.push({ authorId: state.activeHandle, time: "just now", text });
        t.lastActive = "just now";
        saveState();
        renderAll();
        openThreadModal(t.id);
        showToast("Posted to thread!");
      });
    });
    renderAll();
  }

  /* ---------- Maker Studio & Guestbook Modal ---------- */

  function openMakerModal(makerId) {
    const m = getMaker(makerId);
    const idx = state.makers.findIndex((x) => x.id === m.id);
    if (idx >= 0) ui.webringIndex = idx;
    const builds = getAllCreations().filter((c) => c.makerId === m.id);
    const gb = m.guestbook || [];

    const body = `
      <div class="studio-header">
        ${renderIdenticon(m, 56)}
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
            <h2 class="detail-title" style="margin:0;">
              <span class="status-dot ${m.online ? "" : "offline"}" aria-hidden="true"></span>${esc(m.handle)}'s Studio${m.isAdmin ? ` <span class="admin-badge">[ADMIN]</span>` : m.isReal ? ` <span class="member-badge">[MEMBER]</span>` : ""}
            </h2>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="intent-tag">${esc(m.openTo)}</span>
              ${authUser && m.id === authUser.id ? `<button type="button" class="bevel-btn bevel-btn-sm" data-edit-my-profile="1">Edit My Studio</button>` : ""}
            </div>
          </div>
          <p style="margin:5px 0;font-size:12px;">${esc(m.bio)}</p>
          ${getMakerStatus(m) ? `<div class="maker-status-line">Now building: ${esc(getMakerStatus(m))}</div>` : ""}
          ${renderAutoBadgesHtml(m)}
          <div class="mono" style="font-size:10.5px;color:var(--ink-secondary);margin-top:4px;">
            Favorite stack: ${esc(m.favoriteStack)} &middot; Joined ${esc(m.joined)}
          </div>
        </div>
      </div>

      <h4 class="sub-heading">Creations Shelf (${builds.length})</h4>
      ${
        builds.length
          ? `<div class="forum-table-wrap"><table class="forum-table"><tbody>
              ${builds
                .map(
                  (b) => `
              <tr>
                <td><button type="button" class="thread-title-btn" data-open-creation="${esc(b.id)}">${esc(b.title)}</button></td>
                <td>${renderCreationTags(b)}</td>
                <td class="mono" style="white-space:nowrap;">${totalReactions(b)} vibes</td>
              </tr>`
                )
                .join("")}
            </tbody></table></div>`
          : `<div class="empty-state" style="padding:10px;">No creations posted yet.</div>`
      }

      ${authUser && m.id === authUser.id ? (() => {
        const savedBuilds = bookmarks.creations.map((id) => getCreation(id)).filter(Boolean);
        return `<h4 class="sub-heading">Saved Shelf (${savedBuilds.length})</h4>
          ${savedBuilds.length
            ? `<div class="forum-table-wrap"><table class="forum-table"><tbody>
                ${savedBuilds.map((b) => `<tr><td><button type="button" class="thread-title-btn" data-open-creation="${esc(b.id)}">${esc(b.title)}</button></td><td class="mono" style="white-space:nowrap;">${renderBookmarkBtn(b.id)}</td></tr>`).join("")}
              </tbody></table></div>`
            : `<div class="empty-state" style="padding:10px;">Tap <strong>[Save]</strong> on any build to collect it here.</div>`}`;
      })() : ""}

      <h4 class="sub-heading">Guestbook / Shoutouts (${gb.length})</h4>
      <div style="background:#ffffff;border:1px solid var(--border-mid);padding:6px 9px;margin-bottom:8px;">
        ${
          gb.length
            ? gb
                .map(
                  (g) => `
              <div class="guestbook-item" style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                <span>
                  <strong>${esc(g.author)}</strong>
                  <span class="mono" style="font-size:10px;color:var(--ink-muted);"> (${esc(g.time)})</span>:
                  ${esc(g.text)}
                </span>
                ${g.isReal && authUser && (g.authorMakerId === authUser.id || m.id === authUser.id || isAdminUser()) ? `<button type="button" class="shout-del-btn" data-delete-guestbook="${esc(g.id)}" data-target-maker="${esc(m.id)}" title="Delete note">[Del]</button>` : ""}
              </div>`
                )
                .join("")
            : `<div style="font-size:11px;color:var(--ink-muted);">No guestbook notes yet. Say hello!</div>`
        }
      </div>

      <form class="reply-form-box" id="guestbook-form">
        <div class="form-row" style="margin-bottom:6px;">
          <label for="guestbook-text">Sign ${esc(m.handle)}'s guestbook as ${esc(state.activeHandle)}:</label>
          <input type="text" id="guestbook-text" class="bevel-input" maxlength="200" placeholder="leave a friendly note or shoutout..." required>
        </div>
        <div style="text-align:right;">
          <button type="submit" class="bevel-btn bevel-btn-primary">Sign Guestbook</button>
        </div>
      </form>`;

    openModal(`Maker Studio :: ${m.handle}`, body, (root) => {
      root.querySelector("#guestbook-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = root.querySelector("#guestbook-text").value.trim();
        if (!text) return;
        if (m.isReal) {
          if (!authUser) {
            showToast("Sign in to sign a guestbook!");
            openAuthModal("signin");
            return;
          }
          if (!myMaker) {
            showToast("Claim your @handle first!");
            openProfileEditorModal({ onboarding: true });
            return;
          }
          const res = await BACKEND.postGuestbookNote(m.id, myMaker.id, text);
          if (res.error) return showToast(res.error);
          if (!liveGuestbooks[m.id]) liveGuestbooks[m.id] = [];
          liveGuestbooks[m.id].unshift(res.note);
          renderAll();
          openMakerModal(m.id);
          showToast("Signed guestbook!");
          return;
        }
        const real = state.makers.find((x) => x.id === m.id);
        if (real) {
          if (!real.guestbook) real.guestbook = [];
          real.guestbook.unshift({ author: state.activeHandle, time: "just now", text });
          saveState();
          renderAll();
          openMakerModal(real.id);
          showToast("Signed guestbook!");
        }
      });
    });
  }

  /* ---------- Share / Remix Creation Modal ---------- */

  function openShareModal(opts) {
    if (isLiveBackend && !authUser) {
      showToast("Sign in to share a creation!");
      openAuthModal("signin");
      return;
    }
    if (isLiveBackend && !myMaker) {
      showToast("Claim your @handle first!");
      openProfileEditorModal({ onboarding: true });
      return;
    }
    const o = opts || {};
    const editing = o.editCreation || null;
    const parent = !editing && o.remixOf ? getCreation(o.remixOf) : null;
    const defaultTitle = editing ? editing.title : parent ? `${parent.title} (Remix)` : "";
    const defaultTable = editing ? editing.table : parent ? parent.table : ui.tableFilter || "tiny-games";
    const defaultJam = editing ? editing.jamId === "jam14" : Boolean(o.jamId);
    const defaultSpark = editing ? editing.spark : "";
    const defaultDemoUrl = editing ? editing.demoUrl || "" : "";
    const defaultTools = editing && editing.howVibed ? editing.howVibed.tools || "" : "";
    const defaultTime = editing && editing.howVibed ? (editing.howVibed.timeSpent === "—" ? "" : editing.howVibed.timeSpent || "") : "";
    const defaultAccident = editing && editing.howVibed ? (editing.howVibed.happyAccident === "—" ? "" : editing.howVibed.happyAccident || "") : "";
    const defaultLooking = editing && editing.howVibed ? editing.howVibed.lookingFor || "Just vibes" : "Just vibes";
    const defaultStage = editing ? editing.stage : "wip";
    const defaultRemixable = editing ? Boolean(editing.remixable) : true;
    const defaultGraveyard = editing ? isGraveyard(editing) : Boolean(o.graveyard);
    const reviving = Boolean(parent && isGraveyard(parent));

    const body = `
      ${
        parent
          ? `<div class="lineage-note">Remixing <strong>${esc(parent.title)}</strong> by ${esc(getMaker(parent.makerId).handle)}${parent.isReal ? " — lineage will link automatically!" : ""}</div>`
          : ""
      }
      <div id="sc-msg"></div>
      <form id="share-creation-form">
        <div class="form-grid-2">
          <div class="form-row">
            <label for="sc-title">Creation Title *</label>
            <input type="text" id="sc-title" class="bevel-input" maxlength="80" value="${esc(defaultTitle)}" placeholder="e.g. Cozy Tab Notepad" required>
          </div>
          <div class="form-row">
            <label for="sc-table">Think Tank Table</label>
            <select id="sc-table" class="bevel-select">
              ${window.NEWDEVS_TABLES.map(
                (tbl) => `<option value="${esc(tbl.id)}" ${tbl.id === defaultTable ? "selected" : ""}>${esc(tbl.label)}</option>`
              ).join("")}
            </select>
          </div>
        </div>

        <div class="form-row">
          <label for="sc-spark">What sparked this? *</label>
          <textarea id="sc-spark" class="bevel-textarea" maxlength="600" placeholder="1-2 sentences about what it does and why you made it..." required>${esc(defaultSpark)}</textarea>
        </div>

        ${
          isLiveBackend
            ? `<div class="form-grid-2">
                <div class="form-row">
                  <label for="sc-demo-url">Live Demo / Project Link (optional)</label>
                  <input type="url" id="sc-demo-url" class="bevel-input" value="${esc(defaultDemoUrl)}" placeholder="https://...">
                  <div id="sc-demo-hint" class="shout-slash-hint" style="margin-top:3px;"></div>
                </div>
                <div class="form-row">
                  <label for="sc-image-file">Preview Image / GIF (optional, max 5 MB)</label>
                  <input type="file" id="sc-image-file" class="file-input-compact" accept="image/png,image/jpeg,image/webp,image/gif">
                  <div id="sc-image-preview">${editing && editing.imageUrl ? `<div class="upload-preview-box"><img src="${esc(editing.imageUrl)}" alt="Current preview"></div><label class="checkbox-inline" style="margin-top:4px;"><input type="checkbox" id="sc-remove-image"> Remove current image</label>` : ""}</div>
                </div>
              </div>`
            : ""
        }

        <div class="form-grid-2">
          <div class="form-row">
            <label for="sc-tools">Tools / Stack</label>
            <input type="text" id="sc-tools" class="bevel-input" maxlength="140" value="${esc(defaultTools)}" placeholder="e.g. Single HTML file + Canvas">
          </div>
          <div class="form-row">
            <label for="sc-time">Time Spent</label>
            <input type="text" id="sc-time" class="bevel-input" maxlength="60" value="${esc(defaultTime)}" placeholder="e.g. 45 mins">
          </div>
        </div>

        <div class="form-row">
          <label for="sc-accident">Happy Accident or Coolest Trick</label>
          <input type="text" id="sc-accident" class="bevel-input" maxlength="300" value="${esc(defaultAccident)}" placeholder="something unexpected that stayed in...">
        </div>

        <div class="form-grid-2">
          <div class="form-row">
            <label for="sc-looking">What kind of input do you want?</label>
            <select id="sc-looking" class="bevel-select">
              ${["Just vibes", "Roast my UX", "Ideas for v2", "Want a co-builder"]
                .map((v) => `<option value="${esc(v)}" ${v === defaultLooking ? "selected" : ""}>${esc(v)}</option>`)
                .join("")}
            </select>
          </div>
          <div class="form-row">
            <label for="sc-stage">Stage</label>
            <select id="sc-stage" class="bevel-select">
              <option value="wip" ${defaultStage === "wip" ? "selected" : ""}>In the Kitchen (WIP)</option>
              <option value="shipped" ${defaultStage === "shipped" ? "selected" : ""}>Shipped</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <label class="checkbox-inline"><input type="checkbox" id="sc-remixable" ${defaultRemixable ? "checked" : ""}> Open to Remix</label>
          <label class="checkbox-inline"><input type="checkbox" id="sc-jam" ${defaultJam ? "checked" : ""}> Submit to Weekend Jam #14</label>
          <label class="checkbox-inline"><input type="checkbox" id="sc-graveyard" ${defaultGraveyard ? "checked" : ""}> Bury in Idea Graveyard [R.I.P.]</label>
        </div>

        <div class="modal-actions">
          <button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>
          <button type="submit" class="bevel-btn bevel-btn-primary" id="sc-submit-btn">${editing ? "Save Changes" : defaultGraveyard ? "Bury Idea" : reviving ? "Revive Idea" : "Post Creation"}</button>
        </div>
      </form>`;

    const modalTitle = editing
      ? `Edit Creation :: ${editing.title}`
      : reviving
      ? `Revive Idea :: ${parent.title}`
      : defaultGraveyard
      ? "Bury an Idea :: Idea Graveyard"
      : parent
      ? `Remix Creation :: ${parent.title}`
      : "Share a Creation";

    openModal(modalTitle, body, (root) => {
      const fileInput = root.querySelector("#sc-image-file");
      const previewWrap = root.querySelector("#sc-image-preview");
      const msgEl = root.querySelector("#sc-msg");
      const submitBtn = root.querySelector("#sc-submit-btn");
      const demoUrlEl = root.querySelector("#sc-demo-url");
      const demoHintEl = root.querySelector("#sc-demo-hint");
      const toolsEl = root.querySelector("#sc-tools");
      let previewObjectUrl = null;

      function updateDemoHint() {
        if (!demoHintEl || !demoUrlEl) return;
        const val = demoUrlEl.value.trim();
        if (!val) {
          demoHintEl.textContent = "";
          return;
        }
        if (isDirectMediaUrl(val)) {
          demoHintEl.textContent = "Direct image/GIF link detected — will display as preview!";
          return;
        }
        const info = detectHeavyEmbed({ demoUrl: val, howVibed: { tools: toolsEl ? toolsEl.value : "" } });
        if (info.isHeavy) {
          demoHintEl.textContent = `${info.label} detected — auto-iframe disabled to prevent errors. Upload a GIF/image on the right!`;
        } else {
          demoHintEl.textContent = "Tip: Upload a GIF if this site blocks live previews.";
        }
      }
      if (demoUrlEl) demoUrlEl.addEventListener("input", updateDemoHint);
      if (toolsEl) toolsEl.addEventListener("input", updateDemoHint);
      updateDemoHint();

      if (fileInput && previewWrap) {
        fileInput.addEventListener("change", () => {
          if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = null;
          }
          const f = fileInput.files && fileInput.files[0];
          if (!f) {
            previewWrap.innerHTML = "";
            return;
          }
          previewObjectUrl = URL.createObjectURL(f);
          previewWrap.innerHTML = `<div class="upload-preview-box"><img src="${previewObjectUrl}" alt="Selected preview"></div>`;
        });
      }

      root.querySelector("#share-creation-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = root.querySelector("#sc-title").value.trim();
        const spark = root.querySelector("#sc-spark").value.trim();
        if (!title || !spark) return;

        if (isLiveBackend) {
          if (msgEl) msgEl.innerHTML = "";
          submitBtn.disabled = true;
          submitBtn.textContent = editing ? "Saving..." : "Posting...";
          const removeImgChk = root.querySelector("#sc-remove-image");
          let imageUrl = editing && !(removeImgChk && removeImgChk.checked) ? editing.imageUrl || null : null;
          const file = fileInput && fileInput.files && fileInput.files[0];
          if (file) {
            submitBtn.textContent = "Uploading image...";
            const up = await BACKEND.uploadCreationImage(authUser.id, file);
            if (up.error) {
              submitBtn.disabled = false;
              submitBtn.textContent = editing ? "Save Changes" : "Post Creation";
              if (msgEl) msgEl.innerHTML = `<div class="auth-msg error">${esc(up.error)}</div>`;
              return;
            }
            imageUrl = up.url;
          }

          const demoInput = root.querySelector("#sc-demo-url");
          const isBury = Boolean(root.querySelector("#sc-graveyard") && root.querySelector("#sc-graveyard").checked);
          const baseTags = editing && Array.isArray(editing.vibeTags)
            ? editing.vibeTags.filter((t) => t !== "graveyard")
            : parent
            ? [reviving ? "revived" : "remix", "fresh"]
            : ["fresh"];
          const finalTags = isBury ? [...baseTags, "graveyard"] : baseTags;
          const payload = {
            title,
            spark,
            demoUrl: demoInput ? demoInput.value.trim() : "",
            imageUrl,
            stage: root.querySelector("#sc-stage").value,
            remixable: root.querySelector("#sc-remixable").checked,
            remixedFrom: parent && parent.isReal ? parent.id : null,
            table: root.querySelector("#sc-table").value,
            vibeTags: finalTags,
            jamId: root.querySelector("#sc-jam").checked ? "jam14" : null,
            tools: root.querySelector("#sc-tools").value.trim(),
            timeSpent: root.querySelector("#sc-time").value.trim(),
            happyAccident: root.querySelector("#sc-accident").value.trim(),
            lookingFor: root.querySelector("#sc-looking").value
          };

          if (editing) {
            const res = await BACKEND.updateCreation(editing.id, payload);
            if (res.error) {
              submitBtn.disabled = false;
              submitBtn.textContent = "Save Changes";
              if (msgEl) msgEl.innerHTML = `<div class="auth-msg error">${esc(res.error)}</div>`;
              return;
            }
            if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
            await refreshLiveCreations();
            renderAll();
            openCreationModal(editing.id);
            showToast("Build updated!");
            return;
          }

          const res = await BACKEND.createCreation(myMaker.id, payload);
          if (res.error) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Post Creation";
            if (msgEl) msgEl.innerHTML = `<div class="auth-msg error">${esc(res.error)}</div>`;
            return;
          }
          if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
          liveCreations.unshift(res.creation);
          closeModal();
          if (ui.pwaMode) {
            ui.pwaTab = "builds";
            ui.pwaBuildsFilter = isBury ? "graveyard" : res.creation.jamId ? "jam14" : "all";
          } else {
            ui.tab = isBury ? "graveyard" : res.creation.jamId ? "jams" : "creations";
          }
          renderAll();
          showToast(isBury ? `Buried "${title}" in Idea Graveyard.` : `Posted "${title}" live!`);
          return;
        }

        const newCreation = {
          id: "c_" + Date.now(),
          title,
          makerId: state.activeHandle,
          stage: root.querySelector("#sc-stage").value,
          playable: false,
          widgetType: null,
          remixable: root.querySelector("#sc-remixable").checked,
          remixedFrom: parent ? parent.id : null,
          table: root.querySelector("#sc-table").value,
          vibeTags: parent ? ["remix", "fresh"] : ["fresh"],
          jamId: root.querySelector("#sc-jam").checked ? "jam14" : null,
          featured: false,
          createdAt: "just now",
          spark,
          howVibed: {
            tools: root.querySelector("#sc-tools").value.trim() || "HTML/CSS/JS",
            timeSpent: root.querySelector("#sc-time").value.trim() || "a fun afternoon",
            happyAccident: root.querySelector("#sc-accident").value.trim() || "Still discovering!",
            lookingFor: root.querySelector("#sc-looking").value
          },
          svgPreview: window.NEWDEVS_GENERIC_SVG,
          upvotes: 0,
          reactions: { sparked: 1, greatFeel: 0, cleverTrick: 0, wouldUse: 0 },
          comments: []
        };

        state.creations.unshift(newCreation);
        saveState();
        closeModal();
        ui.tab = newCreation.jamId ? "jams" : "creations";
        renderAll();
        showToast(`Posted "${title}"!`);
      });
    });
  }

  /* ---------- Start Thread Modal ---------- */

  function openNewThreadModal(opts) {
    if (isLiveBackend && !authUser) {
      showToast("Sign in to start a Think Tank thread!");
      openAuthModal("signin");
      return;
    }
    if (isLiveBackend && !myMaker) {
      showToast("Claim your @handle first!");
      openProfileEditorModal({ onboarding: true });
      return;
    }
    const o = opts || {};
    const editing = o.editThread || null;
    const openingPost = editing && editing.posts && editing.posts[0] ? editing.posts[0] : null;
    const body = `
      <form id="new-thread-form">
        <div class="form-grid-2">
          <div class="form-row">
            <label for="nt-title">Thread Title *</label>
            <input type="text" id="nt-title" class="bevel-input" maxlength="120" value="${esc(editing ? editing.title : "")}" placeholder="e.g. Favorite tiny CSS tricks?" required>
          </div>
          <div class="form-row">
            <label for="nt-table">Think Tank Table</label>
            <select id="nt-table" class="bevel-select">
              ${window.NEWDEVS_TABLES.map((tbl) => `<option value="${esc(tbl.id)}" ${editing && editing.table === tbl.id ? "selected" : ""}>${esc(tbl.label)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-row">
          <label for="nt-body">Opening Post *</label>
          <textarea id="nt-body" class="bevel-textarea" style="min-height:96px;" maxlength="4000" placeholder="kick off the conversation..." required>${esc(openingPost ? openingPost.text : "")}</textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>
          <button type="submit" class="bevel-btn bevel-btn-primary">${editing ? "Save Changes" : "Post Thread"}</button>
        </div>
      </form>`;

    openModal(editing ? `Edit Thread :: ${editing.title}` : "Start a Think Tank Thread", body, (root) => {
      root.querySelector("#new-thread-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = root.querySelector("#nt-title").value.trim();
        const text = root.querySelector("#nt-body").value.trim();
        const tableSlug = root.querySelector("#nt-table").value;
        if (!title || !text) return;
        if (isLiveBackend) {
          if (editing) {
            const res = await BACKEND.updateThread(editing.id, {
              title,
              table: tableSlug,
              openingPostId: openingPost ? openingPost.id : null,
              openingBody: text
            });
            if (res.error) return showToast(res.error);
            await refreshLiveThreads();
            renderAll();
            openThreadModal(editing.id);
            showToast("Thread updated!");
            return;
          }
          const res = await BACKEND.createThread(myMaker.id, title, tableSlug, text);
          if (res.error) return showToast(res.error);
          liveThreads.unshift(res.thread);
          if (ui.pwaMode) ui.pwaTab = "forum";
          else ui.tab = "think-tank";
          renderAll();
          openThreadModal(res.thread.id);
          showToast("Thread posted live!");
          return;
        }
        const t = {
          id: "t_" + Date.now(),
          title,
          authorId: state.activeHandle,
          table: tableSlug,
          pinned: false,
          views: 1,
          upvotes: 0,
          lastActive: "just now",
          posts: [{ authorId: state.activeHandle, time: "just now", text }]
        };
        state.threads.unshift(t);
        saveState();
        ui.tab = "think-tank";
        renderAll();
        openThreadModal(t.id);
        showToast("Thread started!");
      });
    });
  }

  /* ---------- Change Handle Modal ---------- */

  function openHandleModal() {
    const body = `
      <form id="handle-form">
        <div class="form-row">
          <label for="handle-input">Choose your local clubhouse handle:</label>
          <input type="text" id="handle-input" class="bevel-input" maxlength="20" value="${esc(state.activeHandle)}" required>
        </div>
        <p style="font-size:11px;color:var(--ink-secondary);margin:0;">Stored only in your browser for this baseline prototype.</p>
        <div class="modal-actions">
          <button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>
          <button type="submit" class="bevel-btn bevel-btn-primary">Save Handle</button>
        </div>
      </form>`;
    openModal("Set Your Handle", body, (root) => {
      root.querySelector("#handle-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const val = root.querySelector("#handle-input").value.trim().replace(/\s+/g, "_");
        if (!val) return;
        state.activeHandle = val;
        saveState();
        closeModal();
        renderChrome();
        showToast(`Now posting as ${val}`);
      });
    });
  }

  /* ---------- PWA App Icons (Crisp 16x16 Inline Pixel SVG) ---------- */

  const PWA_ICONS = {
    lobby: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" shape-rendering="crispEdges" aria-hidden="true"><path d="M8 2L2 7H4V14H7V10H9V14H12V7H14L8 2Z" fill="currentColor"/></svg>`,
    builds: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="2" width="5" height="5" fill="currentColor"/><rect x="9" y="2" width="5" height="5" fill="currentColor"/><rect x="2" y="9" width="5" height="5" fill="currentColor"/><rect x="9" y="9" width="5" height="5" fill="currentColor"/></svg>`,
    shout: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 3H14V11H7L4 14V11H2V3Z" fill="currentColor"/></svg>`,
    forum: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="3" width="12" height="2" fill="currentColor"/><rect x="2" y="7" width="12" height="2" fill="currentColor"/><rect x="2" y="11" width="8" height="2" fill="currentColor"/></svg>`,
    makers: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" shape-rendering="crispEdges" aria-hidden="true"><rect x="6" y="2" width="4" height="4" fill="currentColor"/><rect x="3" y="8" width="10" height="6" fill="currentColor"/></svg>`,
    search: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" shape-rendering="crispEdges" aria-hidden="true"><circle cx="7" cy="7" r="4" stroke="currentColor" stroke-width="2"/><rect x="10" y="10" width="4" height="2" transform="rotate(45 10 10)" fill="currentColor"/></svg>`
  };

  /* ---------- Dedicated Realistic PWA App Renderer ---------- */

  function renderPwaCreationCard(c) {
    const maker = getMaker(c.makerId);
    const remixLine = c.remixedFrom
      ? `<div class="mono" style="font-size:9.5px;color:var(--ink-muted);">remix of ${esc((getCreation(c.remixedFrom) || {}).title || "build")}</div>`
      : "";
    return `
      <article class="creation-card pwa-creation-card">
        <div class="creation-card-head">
          <div class="tag-row">${renderCreationTags(c)}</div>
          ${renderCreationModInline(c)}
        </div>
        <button type="button" class="creation-thumb-btn" data-open-creation="${esc(c.id)}" aria-label="Open ${esc(c.title)}">
          ${renderCreationPreviewMedia(c)}
        </button>
        <div class="creation-card-body">
          <h3 class="creation-card-title">
            <button type="button" class="card-title-btn" data-open-creation="${esc(c.id)}">${esc(c.title)}</button>
          </h3>
          ${remixLine}
          <p class="creation-card-desc">${esc(c.spark)}</p>
        </div>
        <div class="creation-card-foot">
          <span>by <button type="button" class="maker-inline-btn" data-open-maker="${esc(maker.id)}">${esc(maker.handle)}</button></span>
          <span style="display:inline-flex;align-items:center;gap:6px;">
            <span class="mono">${plural(c.comments.length, "reply", "replies")}</span>
            ${renderCreationUpvoteBtn(c)}
          </span>
        </div>
      </article>`;
  }

  function renderPwaThreadCard(t) {
    const author = getMaker(t.authorId);
    const replyCount = Math.max(0, t.posts.length - 1);
    return `
      <article class="pwa-thread-card">
        <div class="tag-row">
          ${t.pinned ? `<span class="tag-bracket pinned-badge">[PIN]</span>` : ""}
          <span class="tag-bracket table">#${esc(t.table)}</span>
          ${renderThreadModInline(t)}
        </div>
        <button type="button" class="pwa-thread-title" data-open-thread="${esc(t.id)}">${esc(t.title)}</button>
        <div class="pwa-thread-meta">
          <span>by <button type="button" class="maker-inline-btn" data-open-maker="${esc(author.id)}">${esc(author.handle)}</button></span>
          <span style="display:inline-flex;align-items:center;gap:6px;">
            <span>${plural(replyCount, "reply", "replies")} &middot; ${esc(t.lastActive)}</span>
            ${renderThreadUpvoteBtn(t)}
          </span>
        </div>
      </article>`;
  }

  function renderPwaApp() {
    const stage = document.getElementById("pwa-stage");
    const appRoot = document.getElementById("pwa-app-root");
    if (!stage || !appRoot) return;

    document.body.classList.toggle("pwa-mode", ui.pwaMode);
    document.body.classList.toggle("pwa-fullscreen", ui.pwaMode && ui.pwaFrame === "full");
    stage.hidden = !ui.pwaMode;

    const phoneBtn = document.getElementById("pwa-frame-phone-btn");
    const fullBtn = document.getElementById("pwa-frame-full-btn");
    if (phoneBtn) phoneBtn.classList.toggle("active", ui.pwaFrame === "phone");
    if (fullBtn) fullBtn.classList.toggle("active", ui.pwaFrame === "full");

    const netEl = document.getElementById("pwa-status-net");
    if (netEl) {
      netEl.textContent = ui.online ? "ONLINE" : "OFFLINE";
      netEl.classList.toggle("offline", !ui.online);
    }

    if (!ui.pwaMode) return;

    stopCanvasLoops("main");

    const onlineMakers = getOnlineMakers();
    const activeShouts = getActiveShouts();
    const offlineBanner = ui.online
      ? ""
      : `<div class="pwa-offline-banner">[OFFLINE MODE] Browsing cached NewDevs builds &amp; local data.</div>`;

    const searchDrawer = ui.pwaSearchOpen
      ? `<form class="pwa-search-drawer" id="pwa-search-form">
          <input type="text" id="pwa-search-input" class="bevel-input" value="${esc(ui.searchQuery)}" placeholder="search builds, notes, makers..." autocomplete="off">
          <button type="submit" class="bevel-btn bevel-btn-primary">Go</button>
        </form>`
      : "";

    const topBar = `
      <header class="pwa-topbar">
        <div class="pwa-topbar-row">
          <button type="button" class="pwa-brand-btn" data-pwa-tab="lobby" aria-label="NewDevs Home">
            <img src="icons/icon-192.png" class="pwa-brand-emblem" alt="">
            <span>
              <span class="pwa-brand-title" style="display:block;">NewDevs</span>
              <span class="pwa-brand-sub" style="display:block;">${esc(formatOnlineSummary())} &middot; @${esc(state.activeHandle)}${isAdminUser() ? " [ADMIN]" : ""}</span>
            </span>
          </button>
          <div class="pwa-topbar-actions">
            <button type="button" class="pwa-icon-btn ${ui.pwaSearchOpen ? "active" : ""}" data-pwa-toggle-search="1" aria-label="Toggle search">${PWA_ICONS.search}</button>
            <button type="button" class="bevel-btn bevel-btn-sm bevel-btn-primary" data-pwa-share="1">+ Share</button>
          </div>
        </div>
        ${searchDrawer}
      </header>`;

    let bodyHtml = "";

    if (ui.pwaTab === "lobby") {
      const creations = getFilteredCreations();
      const allC = getAllCreations();
      const spot = allC.find((c) => c.isReal && c.featured) || allC.find((c) => c.featured) || allC[0];
      const pills = `<div class="pwa-pill-row">
        <button type="button" class="pwa-pill ${!ui.tableFilter ? "active" : ""}" data-pwa-clear-table="1">All Tables</button>
        ${window.NEWDEVS_TABLES.map(
          (tbl) => `<button type="button" class="pwa-pill ${ui.tableFilter === tbl.id ? "active" : ""}" data-filter-table="${esc(tbl.id)}">${esc(tbl.label)}</button>`
        ).join("")}
      </div>`;

      const spotMediaHtml = spot && spot.widgetType === "pixel-rain"
        ? `<div class="spotlight-canvas-wrap">
            <canvas class="pixel-rain-canvas" width="260" height="140" aria-label="Interactive Pixel Rain Pad canvas"></canvas>
            <div class="widget-toolbar">
              <span class="mono">tap/drag rain</span>
              <div class="widget-toolbar-btns">
                <button type="button" class="bevel-btn bevel-btn-sm" data-rain-pause>Pause</button>
                <button type="button" class="bevel-btn bevel-btn-sm" data-rain-clear>Clear</button>
              </div>
            </div>
          </div>`
        : spot
        ? `<div class="spotlight-canvas-wrap">${renderCreationPreviewMedia(spot)}</div>`
        : "";
      const spotBadge = spot && spot.widgetType === "pixel-rain"
        ? "[PLAY]"
        : spot && spot.demoUrl
        ? "[LIVE]"
        : "[FEATURED]";

      const spotHtml = spot && !ui.tableFilter && !ui.searchQuery.trim()
        ? `<section class="pwa-spotlight" id="pwa-spotlight-widget">
            <div class="pwa-spotlight-bar">
              <span>FEATURED SPOTLIGHT</span>
              <span class="mono">${spotBadge}</span>
            </div>
            <div class="pwa-spotlight-inner">
              ${spotMediaHtml}
              <div style="margin-top:7px;">
                <button type="button" class="card-title-btn" style="font-size:17px;" data-open-creation="${esc(spot.id)}">${esc(spot.title)}</button>
                <div class="mono" style="font-size:10px;color:var(--ink-secondary);margin:2px 0 4px;">
                  by <button type="button" class="maker-inline-btn" data-open-maker="${esc(spot.makerId)}">${esc(getMaker(spot.makerId).handle)}</button> &middot; ${esc(spot.createdAt)}
                </div>
                <p style="margin:0;font-size:11px;color:var(--ink-secondary);">${esc(spot.spark)}</p>
              </div>
              <div class="pwa-spotlight-actions">
                <button type="button" class="bevel-btn bevel-btn-primary" data-open-creation="${esc(spot.id)}">Open &amp; Vibes</button>
                <button type="button" class="bevel-btn" data-remix-creation="${esc(spot.id)}">Remix</button>
              </div>
            </div>
          </section>`
        : "";

      const graveCount = getAllCreations().filter(isGraveyard).length;
      const jam = clubSettings.jam || DEFAULT_CLUB_SETTINGS.jam;
      bodyHtml = `
        <div class="pwa-scroll">
          ${offlineBanner}
          ${pills}
          ${renderBulletinBox()}
          <div class="pwa-jam-strip">
            <div>
              <div class="pwa-jam-strip-meta">WEEKEND JAM #${esc(jam.number || "14")} &middot; ${esc(formatJamCountdown(jam.endsAt))}</div>
              <div class="pwa-jam-strip-title">&ldquo;${esc(jam.theme || "Tiny Daily Utilities")}&rdquo;</div>
            </div>
            <div style="display:flex;gap:4px;">
              ${isAdminUser() ? `<button type="button" class="bevel-btn bevel-btn-sm" data-edit-jam="1">Edit</button>` : ""}
              <button type="button" class="bevel-btn bevel-btn-sm" data-pwa-jump-jam="1">Entries</button>
            </div>
          </div>
          <div class="pwa-jam-strip">
            <div>
              <div class="pwa-jam-strip-meta">IDEA GRAVEYARD &middot; ${graveCount} BURIED</div>
              <div class="pwa-jam-strip-title">Stalled builds &amp; wild ideas</div>
            </div>
            <button type="button" class="bevel-btn bevel-btn-sm" data-pwa-jump-graveyard="1">Visit</button>
          </div>
          <div class="pwa-sec-head" style="margin-top:4px;">
            <h3>Maker Toolbox</h3>
            <span class="mono" style="font-size:9px;color:var(--ink-muted);">OFFLINE READY</span>
          </div>
          <div class="pwa-tools-grid">
            <button type="button" class="pwa-tool-tile" data-open-tool="scratchpad">
              <strong>HTML Scratchpad</strong>
              <span>Live 1-file sandbox</span>
            </button>
            <button type="button" class="pwa-tool-tile" data-open-tool="shrinker">
              <strong>Image Shrinker</strong>
              <span>Resize &amp; compress</span>
            </button>
            <button type="button" class="pwa-tool-tile" data-open-tool="sprite">
              <strong>16&times;16 Sprite</strong>
              <span>PNG, SVG &amp; favicon</span>
            </button>
            <button type="button" class="pwa-tool-tile" data-open-tool="vault">
              <strong>Snippet Vault</strong>
              <span>Prompts &amp; recipes</span>
            </button>
            <button type="button" class="pwa-tool-tile" data-open-tool="btn88">
              <strong>88&times;31 Button</strong>
              <span>Badge PNG + HTML</span>
            </button>
            <button type="button" class="pwa-tool-tile" data-open-tool="prompt">
              <strong>Prompt Builder</strong>
              <span>Vibe coding brief</span>
            </button>
            <button type="button" class="pwa-tool-tile" data-open-tool="contrast">
              <strong>Palette &amp; WCAG</strong>
              <span>Contrast + :root CSS</span>
            </button>
            <button type="button" class="pwa-tool-tile" data-open-tool="bevel">
              <strong>Bevel &amp; Starter</strong>
              <span>1-file HTML kit</span>
            </button>
          </div>
          ${spotHtml}
          <div class="pwa-sec-head">
            <h3>Latest Creations (${creations.length})</h3>
            <button type="button" class="link-btn mono" data-pwa-tab="builds">See all &gt;</button>
          </div>
          <div class="pwa-card-stack">
            ${creations.length ? creations.slice(0, 4).map(renderPwaCreationCard).join("") : `<div class="empty-state">No builds match this filter.</div>`}
          </div>
          <div class="pwa-sec-head">
            <h3>Live Shoutbox</h3>
            <button type="button" class="link-btn mono" data-pwa-tab="shout">Open chat &gt;</button>
          </div>
          <div class="portal-box portal-box-shoutbox" style="margin-bottom:4px;">
            <div class="box-titlebar">
              <span>Lobby Shoutbox</span>
              <span class="mono" style="display:inline-flex;align-items:center;"><span class="status-dot" aria-hidden="true"></span>[LIVE]</span>
            </div>
            <div class="box-content shoutbox-box">
              <div class="shout-list" style="max-height:145px;">
                ${renderShoutItemsHtml(activeShouts.slice(-3))}
              </div>
              <button type="button" class="bevel-btn bevel-btn-primary" style="width:100%;" data-pwa-tab="shout">Jump into Shoutbox (${activeShouts.length})</button>
            </div>
          </div>
        </div>`;
    } else if (ui.pwaTab === "builds") {
      const opts = ui.pwaBuildsFilter === "wip"
        ? { stage: "wip" }
        : ui.pwaBuildsFilter === "graveyard"
        ? { graveyardOnly: true }
        : ui.pwaBuildsFilter === "jam14"
        ? { jamId: "jam14" }
        : {};
      const list = getFilteredCreations(opts);
      const graveIntro = ui.pwaBuildsFilter === "graveyard"
        ? `<section class="graveyard-banner" style="padding:8px 10px;margin-bottom:9px;">
            <div class="graveyard-banner-top" style="margin-bottom:4px;">
              <h2 style="font-size:10px;">R.I.P. Idea Graveyard</h2>
              <button type="button" class="bevel-btn bevel-btn-sm bevel-btn-primary" id="pwa-bury-btn">+ Bury</button>
            </div>
            <p style="font-size:10.5px;">Stalled builds &amp; wild concepts. Upvote or tap <strong>Revive This Idea</strong>!</p>
          </section>`
        : "";
      bodyHtml = `
        <div class="pwa-scroll">
          ${offlineBanner}
          <div class="pwa-segmented" role="tablist" aria-label="Filter creations">
            <button type="button" class="pwa-seg-btn ${ui.pwaBuildsFilter === "all" ? "active" : ""}" data-pwa-builds-filter="all">All</button>
            <button type="button" class="pwa-seg-btn ${ui.pwaBuildsFilter === "wip" ? "active" : ""}" data-pwa-builds-filter="wip">WIP</button>
            <button type="button" class="pwa-seg-btn ${ui.pwaBuildsFilter === "graveyard" ? "active" : ""}" data-pwa-builds-filter="graveyard">Graveyard</button>
            <button type="button" class="pwa-seg-btn ${ui.pwaBuildsFilter === "jam14" ? "active" : ""}" data-pwa-builds-filter="jam14">Jam #14</button>
          </div>
          ${graveIntro}
          <div class="pwa-pill-row">
            <button type="button" class="pwa-pill ${!ui.tableFilter ? "active" : ""}" data-pwa-clear-table="1">All Tables</button>
            ${window.NEWDEVS_TABLES.map(
              (tbl) => `<button type="button" class="pwa-pill ${ui.tableFilter === tbl.id ? "active" : ""}" data-filter-table="${esc(tbl.id)}">${esc(tbl.label)}</button>`
            ).join("")}
          </div>
          <div class="pwa-card-stack">
            ${list.length ? list.map(renderPwaCreationCard).join("") : `<div class="empty-state">${ui.pwaBuildsFilter === "graveyard" ? "No buried ideas yet! Tap <strong>+ Bury</strong> to drop one in." : "No builds match this filter yet."}</div>`}
          </div>
        </div>`;
    } else if (ui.pwaTab === "shout") {
      bodyHtml = `
        <div class="pwa-scroll is-shout">
          ${offlineBanner}
          <div class="pwa-online-strip">
            ${
              onlineMakers.length
                ? onlineMakers.map(
                    (m) => `<button type="button" class="pwa-online-chip" data-open-maker="${esc(m.id)}">
                      <span class="status-dot" aria-hidden="true"></span>${renderIdenticon(m, 16)}<span>${esc(m.handle)}</span>
                    </button>`
                  ).join("")
                : `<span class="shout-presence-note">${formatOnlineSummary()}</span>`
            }
          </div>
          <div class="pwa-shout-shell">
            <div class="box-titlebar">
              <span>Lobby Shoutbox</span>
              <span class="mono" style="display:inline-flex;align-items:center;"><span class="status-dot" aria-hidden="true"></span>[LIVE]</span>
            </div>
            <div class="pwa-shout-feed" id="pwa-shout-feed" aria-live="polite">
              ${renderShoutItemsHtml(activeShouts)}
            </div>
            <form class="pwa-shout-composer" id="pwa-shout-form">
              <input type="text" id="pwa-shout-input" class="bevel-input" maxlength="200" placeholder="${isLiveBackend && !authUser ? "sign in to shout live..." : "note or /roll /coin /jam /status..."}" autocomplete="off">
              <button type="submit" class="bevel-btn bevel-btn-primary">Post</button>
            </form>
            <div class="shout-slash-hint" style="padding:0 8px 6px;margin-top:0;">Commands: /roll &middot; /coin &middot; /shrug &middot; /jam &middot; /status &lt;text&gt; &middot; /help</div>
          </div>
        </div>`;
    } else if (ui.pwaTab === "forum") {
      const threads = getFilteredThreads();
      bodyHtml = `
        <div class="pwa-scroll">
          ${offlineBanner}
          <div class="pwa-sec-head" style="margin-top:0;">
            <h3>Think Tank (${threads.length})</h3>
            <button type="button" class="bevel-btn bevel-btn-sm bevel-btn-primary" data-new-thread="1">+ Thread</button>
          </div>
          <div class="pwa-pill-row">
            <button type="button" class="pwa-pill ${!ui.tableFilter ? "active" : ""}" data-pwa-clear-table="1">All Tables</button>
            ${window.NEWDEVS_TABLES.map(
              (tbl) => `<button type="button" class="pwa-pill ${ui.tableFilter === tbl.id ? "active" : ""}" data-filter-table="${esc(tbl.id)}">${esc(tbl.label)}</button>`
            ).join("")}
          </div>
          <div class="pwa-card-stack">
            ${threads.length ? threads.map(renderPwaThreadCard).join("") : `<div class="empty-state">No threads match this filter.</div>`}
          </div>
        </div>`;
    } else if (ui.pwaTab === "makers") {
      const intents = ["all", "down to jam", "swapping feedback", "co-building", "just vibing"];
      const filteredMakers = getAllMakers().filter((m) => {
        if (ui.openToFilter !== "all" && m.openTo !== ui.openToFilter) return false;
        return matchSearch([m.handle, m.bio, m.openTo, m.favoriteStack]);
      });
      const accountCard = isLiveBackend
        ? authUser && myMaker
          ? `<div class="pwa-jam-strip">
              <div>
                <div class="pwa-jam-strip-meta">SIGNED IN</div>
                <div class="pwa-jam-strip-title">@${esc(myMaker.handle)}${myMaker.isAdmin ? ` <span class="admin-badge">[ADMIN]</span>` : ""}</div>
              </div>
              <div style="display:flex;gap:5px;">
                <button type="button" class="bevel-btn bevel-btn-sm" data-edit-my-profile="1">Edit</button>
                <button type="button" class="bevel-btn bevel-btn-sm" data-sign-out="1">Out</button>
              </div>
            </div>`
          : `<div class="pwa-jam-strip">
              <div>
                <div class="pwa-jam-strip-meta">YOUR ACCOUNT</div>
                <div class="pwa-jam-strip-title">${authUser ? "Claim your handle" : "Guest mode"}</div>
              </div>
              <div style="display:flex;gap:5px;">
                <button type="button" class="bevel-btn bevel-btn-sm bevel-btn-primary" ${authUser ? 'data-edit-my-profile="1"' : 'data-open-auth="signin"'}>${authUser ? "Claim Handle" : "Sign In / Join"}</button>
                <button type="button" class="bevel-btn bevel-btn-sm" id="pwa-makers-install-btn">Install</button>
              </div>
            </div>`
        : `<div class="pwa-jam-strip">
            <div>
              <div class="pwa-jam-strip-meta">YOUR HANDLE</div>
              <div class="pwa-jam-strip-title">@${esc(state.activeHandle)}</div>
            </div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="bevel-btn bevel-btn-sm" id="pwa-change-handle-btn">Handle</button>
              <button type="button" class="bevel-btn bevel-btn-sm bevel-btn-primary" id="pwa-makers-install-btn">Install</button>
            </div>
          </div>`;
      bodyHtml = `
        <div class="pwa-scroll">
          ${offlineBanner}
          ${accountCard}
          <div class="pwa-pill-row">
            ${intents.map(
              (i) => `<button type="button" class="pwa-pill ${ui.openToFilter === i ? "active" : ""}" data-intent-filter="${esc(i)}">${i === "all" ? "All Makers" : esc(i)}</button>`
            ).join("")}
          </div>
          <div class="pwa-card-stack">
            ${filteredMakers.map((m) => {
              const buildCount = getAllCreations().filter((c) => c.makerId === m.id).length;
              const badge = m.isAdmin
                ? ` <span class="admin-badge">[ADMIN]</span>`
                : m.isReal
                ? ` <span class="member-badge">[MEMBER]</span>`
                : "";
              return `
                <article class="member-card">
                  ${renderIdenticon(m, 40)}
                  <div class="member-card-body">
                    <div class="member-card-head">
                      <span>
                        <span class="status-dot ${m.online ? "" : "offline"}" aria-hidden="true"></span>
                        <button type="button" class="thread-title-btn" data-open-maker="${esc(m.id)}">${esc(m.handle)}</button>${badge}
                      </span>
                      <span class="intent-tag">${esc(m.openTo)}</span>
                    </div>
                    <p class="member-card-bio">${esc(m.bio || "NewDevs maker — studio coming soon!")}</p>
                    ${getMakerStatus(m) ? `<div class="maker-status-line">Now building: ${esc(getMakerStatus(m))}</div>` : ""}
                    ${renderAutoBadgesHtml(m)}
                    <div class="member-card-meta">${plural(buildCount, "build", "builds")} &middot; ${plural((m.guestbook || []).length, "note", "notes")}</div>
                  </div>
                </article>`;
            }).join("")}
          </div>
        </div>`;
    }

    const tabBar = `
      <nav class="pwa-tabbar" aria-label="App navigation">
        <button type="button" class="pwa-tab-btn ${ui.pwaTab === "lobby" ? "active" : ""}" data-pwa-tab="lobby">${PWA_ICONS.lobby}<span>Lobby</span></button>
        <button type="button" class="pwa-tab-btn ${ui.pwaTab === "builds" ? "active" : ""}" data-pwa-tab="builds">${PWA_ICONS.builds}<span>Builds</span></button>
        <button type="button" class="pwa-tab-btn ${ui.pwaTab === "shout" ? "active" : ""}" data-pwa-tab="shout">${PWA_ICONS.shout}<span>Shout</span><span class="pwa-tab-badge">${activeShouts.length}</span>${ui.unreadShouts > 0 ? `<span class="pwa-tab-dot" aria-label="New shouts"></span>` : ""}</button>
        <button type="button" class="pwa-tab-btn ${ui.pwaTab === "forum" ? "active" : ""}" data-pwa-tab="forum">${PWA_ICONS.forum}<span>Forum</span></button>
        <button type="button" class="pwa-tab-btn ${ui.pwaTab === "makers" ? "active" : ""}" data-pwa-tab="makers">${PWA_ICONS.makers}<span>Makers</span></button>
      </nav>`;

    appRoot.innerHTML = topBar + bodyHtml + tabBar;

    const pwaSpot = appRoot.querySelector("#pwa-spotlight-widget");
    if (pwaSpot) mountPixelRain(pwaSpot, false);

    const feed = appRoot.querySelector("#pwa-shout-feed");
    if (feed) feed.scrollTop = feed.scrollHeight;

    const pwaSearchForm = appRoot.querySelector("#pwa-search-form");
    if (pwaSearchForm) {
      const inp = pwaSearchForm.querySelector("#pwa-search-input");
      pwaSearchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        ui.searchQuery = inp.value;
        renderPwaApp();
      });
    }

    const pwaShoutForm = appRoot.querySelector("#pwa-shout-form");
    if (pwaShoutForm) {
      pwaShoutForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const inp = pwaShoutForm.querySelector("#pwa-shout-input");
        const text = inp.value.trim();
        if (!text) return;
        await submitShoutMessage(text, inp);
      });
    }

    const chBtn = appRoot.querySelector("#pwa-change-handle-btn");
    if (chBtn) chBtn.addEventListener("click", () => openHandleModal());

    const insBtn = appRoot.querySelector("#pwa-makers-install-btn");
    if (insBtn) insBtn.addEventListener("click", () => openInstallModal());

    const pwaBuryBtn = appRoot.querySelector("#pwa-bury-btn");
    if (pwaBuryBtn) pwaBuryBtn.addEventListener("click", () => openShareModal({ graveyard: true }));
  }

  /* ---------- Piece 2: Real Auth & Maker Studio Editor Modals ---------- */

  function openAuthModal(initialTab) {
    let tab = ["signin", "signup", "magic"].includes(initialTab) ? initialTab : "signin";

    function render(msgText, msgType) {
      const msgHtml = msgText ? `<div class="auth-msg ${msgType || ""}">${esc(msgText)}</div>` : "";
      const formHtml = tab === "signin"
        ? `<form id="auth-signin-form">
            <div class="form-row">
              <label for="au-email">Email</label>
              <input type="text" id="au-email" class="bevel-input" inputmode="email" autocomplete="email" placeholder="you@example.com" required>
            </div>
            <div class="form-row">
              <label for="au-password">Password</label>
              <input type="password" id="au-password" class="bevel-input" autocomplete="current-password" placeholder="your password" required>
            </div>
            <div class="modal-actions">
              <button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>
              <button type="submit" class="bevel-btn bevel-btn-primary">Sign In</button>
            </div>
          </form>`
        : tab === "signup"
        ? `<form id="auth-signup-form">
            <div class="form-row">
              <label for="au-email">Email</label>
              <input type="text" id="au-email" class="bevel-input" inputmode="email" autocomplete="email" placeholder="you@example.com" required>
            </div>
            <div class="form-row">
              <label for="au-password">Password (min 6 characters)</label>
              <input type="password" id="au-password" class="bevel-input" minlength="6" autocomplete="new-password" placeholder="choose a password" required>
            </div>
            <p style="font-size:11px;color:var(--ink-secondary);margin:0;">After signing up you'll claim your @handle and pixel avatar.</p>
            <div class="modal-actions">
              <button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>
              <button type="submit" class="bevel-btn bevel-btn-primary">Create Account</button>
            </div>
          </form>`
        : `<form id="auth-magic-form">
            <div class="form-row">
              <label for="au-email">Email (passwordless login link)</label>
              <input type="text" id="au-email" class="bevel-input" inputmode="email" autocomplete="email" placeholder="you@example.com" required>
            </div>
            <p style="font-size:11px;color:var(--ink-secondary);margin:0;">We'll email you a one-click sign-in link back to NewDevs.</p>
            <div class="modal-actions">
              <button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>
              <button type="submit" class="bevel-btn bevel-btn-primary">Send Magic Link</button>
            </div>
          </form>`;

      const body = `
        <div class="auth-tabs" role="tablist" aria-label="Account options">
          <button type="button" class="auth-tab-btn ${tab === "signin" ? "active" : ""}" data-auth-tab="signin">Sign In</button>
          <button type="button" class="auth-tab-btn ${tab === "signup" ? "active" : ""}" data-auth-tab="signup">Create Account</button>
          <button type="button" class="auth-tab-btn ${tab === "magic" ? "active" : ""}" data-auth-tab="magic">Magic Link</button>
        </div>
        ${msgHtml}
        ${formHtml}`;

      openModal("NewDevs :: Maker Account", body, (root) => {
        root.querySelectorAll("[data-auth-tab]").forEach((btn) => {
          btn.addEventListener("click", () => {
            tab = btn.getAttribute("data-auth-tab");
            render("", "");
          });
        });

        const siForm = root.querySelector("#auth-signin-form");
        if (siForm) {
          siForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = root.querySelector("#au-email").value.trim();
            const password = root.querySelector("#au-password").value;
            const res = await BACKEND.signInWithPassword(email, password);
            if (res.error) return render(res.error, "error");
            closeModal();
            showToast("Signed in!");
          });
        }

        const suForm = root.querySelector("#auth-signup-form");
        if (suForm) {
          suForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = root.querySelector("#au-email").value.trim();
            const password = root.querySelector("#au-password").value;
            const res = await BACKEND.signUpWithPassword(email, password);
            if (res.error) return render(res.error, "error");
            if (res.needsEmailConfirm) {
              return render("Check your email to confirm your account, then come back to claim your @handle!", "ok");
            }
            closeModal();
            showToast("Account created!");
          });
        }

        const mlForm = root.querySelector("#auth-magic-form");
        if (mlForm) {
          mlForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = root.querySelector("#au-email").value.trim();
            const res = await BACKEND.signInWithMagicLink(email);
            if (res.error) return render(res.error, "error");
            render("Magic link sent! Open it from your email on this device.", "ok");
          });
        }
      });
    }

    render("", "");
  }

  function openProfileEditorModal(opts) {
    if (!authUser) {
      openAuthModal("signin");
      return;
    }
    const o = opts || {};
    const isOnboarding = Boolean(o.onboarding || !myMaker);
    let draftColor = (myMaker && myMaker.color) || AVATAR_COLORS[0];
    let draftPattern = (myMaker && Array.isArray(myMaker.pattern) && myMaker.pattern.length === 64)
      ? [...myMaker.pattern]
      : [...AVATAR_PRESETS.robot];
    let activeBrush = 1; // 0=erase, 1=primary, 2=ink, 3=gold
    let mirrorOn = true;

    function getBrushHex(val) {
      if (val === 1) return draftColor;
      if (val === 2) return "#1b1d21";
      if (val === 3) return "#d89a2b";
      return "#f9f8f4";
    }

    function renderEditor(msgText, msgType) {
      const msgHtml = msgText ? `<div class="auth-msg ${msgType || ""}">${esc(msgText)}</div>` : "";
      const previewMaker = { color: draftColor, pattern: draftPattern };
      const gridCells = draftPattern
        .map((v, i) => `<div class="pixel-cell" data-px="${i}" style="background:${getBrushHex(v)};"></div>`)
        .join("");

      const body = `
        ${isOnboarding ? `<p style="margin:0 0 8px;font-size:11.5px;">Welcome to <strong>NewDevs</strong>! Pick your handle and draw an 8&times;8 pixel avatar for your Maker Studio.</p>` : ""}
        ${msgHtml}
        <div class="pixel-maker-wrap">
          <div class="pixel-grid-col">
            <div class="pixel-editor-grid" id="pe-grid" aria-label="8x8 pixel avatar canvas">${gridCells}</div>
            <div style="font-size:10px;color:var(--ink-secondary);font-family:var(--font-meta);">tap or drag to paint</div>
          </div>
          <div class="pixel-maker-controls">
            <div class="pixel-preview-pair">
              <div id="pe-avatar-preview">${renderIdenticon(previewMaker, 56)}</div>
              <div id="pe-avatar-preview-sm">${renderIdenticon(previewMaker, 24)}</div>
              <button type="button" class="bevel-btn bevel-btn-sm ${mirrorOn ? "active" : ""}" id="pe-mirror-btn">Mirror: ${mirrorOn ? "ON" : "OFF"}</button>
            </div>
            <div>
              <div style="font-size:10.5px;font-weight:bold;margin-bottom:3px;">Brush</div>
              <div class="pixel-brush-row">
                <button type="button" class="pixel-brush-btn ${activeBrush === 1 ? "active" : ""}" data-pe-brush="1"><span class="brush-dot" id="pe-dot-primary" style="background:${draftColor};"></span>Color</button>
                <button type="button" class="pixel-brush-btn ${activeBrush === 2 ? "active" : ""}" data-pe-brush="2"><span class="brush-dot" style="background:#1b1d21;"></span>Ink</button>
                <button type="button" class="pixel-brush-btn ${activeBrush === 3 ? "active" : ""}" data-pe-brush="3"><span class="brush-dot" style="background:#d89a2b;"></span>Gold</button>
                <button type="button" class="pixel-brush-btn ${activeBrush === 0 ? "active" : ""}" data-pe-brush="0"><span class="brush-dot" style="background:#f9f8f4;"></span>Erase</button>
              </div>
            </div>
            <div>
              <div style="font-size:10.5px;font-weight:bold;margin-bottom:2px;">Primary Color</div>
              <div class="color-swatch-row">
                ${AVATAR_COLORS.map((hex) => `<button type="button" class="color-swatch-btn ${draftColor === hex ? "active" : ""}" data-pe-color="${hex}" style="background:${hex};" aria-label="Color ${hex}"></button>`).join("")}
              </div>
            </div>
            <div>
              <div style="font-size:10.5px;font-weight:bold;margin-bottom:3px;">Presets &amp; Tools</div>
              <div class="pixel-preset-row">
                ${Object.keys(AVATAR_PRESETS).map((k) => `<button type="button" class="bevel-btn bevel-btn-sm" data-pe-preset="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join("")}
                <button type="button" class="bevel-btn bevel-btn-sm" id="pe-rand-btn">Random</button>
                <button type="button" class="bevel-btn bevel-btn-sm" id="pe-clear-btn">Clear</button>
              </div>
            </div>
          </div>
        </div>
        <form id="profile-editor-form">
          <div class="form-grid-2">
            <div class="form-row">
              <label for="pe-handle">Handle (2-24 chars: letters, numbers, _)</label>
              <input type="text" id="pe-handle" class="bevel-input" maxlength="24" value="${esc(myMaker ? myMaker.handle : "")}" placeholder="e.g. coby_dev" required>
            </div>
            <div class="form-row">
              <label for="pe-opento">Open To...</label>
              <select id="pe-opento" class="bevel-select">
                ${["down to jam", "swapping feedback", "co-building", "just vibing"]
                  .map((v) => `<option value="${esc(v)}" ${(myMaker && myMaker.openTo === v) ? "selected" : ""}>${esc(v)}</option>`)
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <label for="pe-bio">Short Bio</label>
            <textarea id="pe-bio" class="bevel-textarea" maxlength="400" placeholder="what do you like building?">${esc(myMaker ? myMaker.bio : "")}</textarea>
          </div>
          <div class="form-row">
            <label for="pe-stack">Favorite Stack / Tools</label>
            <input type="text" id="pe-stack" class="bevel-input" maxlength="140" value="${esc(myMaker ? myMaker.favoriteStack : "")}" placeholder="e.g. Vanilla JS, Canvas, weird prompts">
          </div>
          <div class="form-row">
            <label for="pe-status">Currently Building (1-line status)</label>
            <input type="text" id="pe-status" class="bevel-input" maxlength="120" value="${esc(myMaker ? getMakerStatus(myMaker) : "")}" placeholder="e.g. refactoring my pixel synth...">
          </div>
          <div class="modal-actions">
            ${isOnboarding ? "" : `<button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>`}
            <button type="submit" class="bevel-btn bevel-btn-primary">${isOnboarding ? "Save & Enter Clubhouse" : "Save Profile"}</button>
          </div>
        </form>`;

      openModal(isOnboarding ? "NewDevs :: Claim Your Maker Handle" : "Edit My Maker Studio", body, (root) => {
        const previewEl = root.querySelector("#pe-avatar-preview");
        const previewSmEl = root.querySelector("#pe-avatar-preview-sm");
        const gridEl = root.querySelector("#pe-grid");
        const primaryDot = root.querySelector("#pe-dot-primary");
        let painting = false;

        function refreshPreviewsAndGrid() {
          previewEl.innerHTML = renderIdenticon({ color: draftColor, pattern: draftPattern }, 56);
          previewSmEl.innerHTML = renderIdenticon({ color: draftColor, pattern: draftPattern }, 24);
          if (primaryDot) primaryDot.style.background = draftColor;
          gridEl.querySelectorAll(".pixel-cell").forEach((cell) => {
            const idx = Number(cell.getAttribute("data-px"));
            cell.style.background = getBrushHex(draftPattern[idx]);
          });
        }

        function paintCell(idx) {
          if (idx < 0 || idx >= 64) return;
          draftPattern[idx] = activeBrush;
          if (mirrorOn) {
            const row = Math.floor(idx / 8);
            const col = idx % 8;
            draftPattern[row * 8 + (7 - col)] = activeBrush;
          }
          refreshPreviewsAndGrid();
        }

        function cellIndexFromEvent(e) {
          const el = document.elementFromPoint(e.clientX, e.clientY);
          if (!el || !el.classList.contains("pixel-cell")) return -1;
          return Number(el.getAttribute("data-px"));
        }

        gridEl.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          painting = true;
          paintCell(cellIndexFromEvent(e));
        });
        gridEl.addEventListener("pointermove", (e) => {
          if (!painting) return;
          e.preventDefault();
          paintCell(cellIndexFromEvent(e));
        });
        window.addEventListener("pointerup", () => {
          painting = false;
        });

        root.querySelectorAll("[data-pe-brush]").forEach((btn) => {
          btn.addEventListener("click", () => {
            activeBrush = Number(btn.getAttribute("data-pe-brush"));
            root.querySelectorAll("[data-pe-brush]").forEach((b) => b.classList.toggle("active", b === btn));
          });
        });

        const mirrorBtn = root.querySelector("#pe-mirror-btn");
        mirrorBtn.addEventListener("click", () => {
          mirrorOn = !mirrorOn;
          mirrorBtn.textContent = `Mirror: ${mirrorOn ? "ON" : "OFF"}`;
          mirrorBtn.classList.toggle("active", mirrorOn);
        });

        root.querySelectorAll("[data-pe-color]").forEach((btn) => {
          btn.addEventListener("click", () => {
            draftColor = btn.getAttribute("data-pe-color");
            activeBrush = 1;
            root.querySelectorAll("[data-pe-color]").forEach((b) => b.classList.toggle("active", b === btn));
            root.querySelectorAll("[data-pe-brush]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-pe-brush") === "1"));
            refreshPreviewsAndGrid();
          });
        });

        root.querySelectorAll("[data-pe-preset]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const p = AVATAR_PRESETS[btn.getAttribute("data-pe-preset")];
            if (p) {
              draftPattern = [...p];
              refreshPreviewsAndGrid();
            }
          });
        });

        root.querySelector("#pe-rand-btn").addEventListener("click", () => {
          draftPattern = randomAvatarPattern();
          refreshPreviewsAndGrid();
        });

        root.querySelector("#pe-clear-btn").addEventListener("click", () => {
          draftPattern = Array(64).fill(0);
          refreshPreviewsAndGrid();
        });

        root.querySelector("#profile-editor-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const statusVal = (root.querySelector("#pe-status") ? root.querySelector("#pe-status").value.trim() : "");
          const res = await BACKEND.saveMyMaker(authUser.id, {
            handle: root.querySelector("#pe-handle").value.trim(),
            openTo: root.querySelector("#pe-opento").value,
            bio: root.querySelector("#pe-bio").value.trim(),
            favoriteStack: root.querySelector("#pe-stack").value.trim(),
            currentStatus: statusVal,
            color: draftColor,
            pattern: draftPattern
          });
          if (res.error) return renderEditor(res.error, "error");
          myMaker = res.maker;
          saveStatusLocal(myMaker.id, statusVal);
          if (!myMaker.currentStatus) myMaker.currentStatus = statusVal;
          state.activeHandle = res.maker.handle;
          await refreshLiveMakers();
          closeModal();
          renderAll();
          showToast(isOnboarding ? `Welcome, @${myMaker.handle}!` : "Studio & avatar saved!");
        });
      });
    }

    renderEditor("", "");
  }

  async function refreshLiveMakers() {
    if (!isLiveBackend) return;
    const res = await BACKEND.fetchMakers();
    if (!res.error) liveMakers = res.makers || [];
  }

  async function refreshLiveCreations() {
    if (!isLiveBackend) return;
    const res = await BACKEND.fetchCreations(authUser ? authUser.id : null);
    if (!res.error) {
      liveCreations = res.creations || [];
      liveReacted = res.reactedKeys || {};
    }
  }

  async function refreshLiveThreads() {
    if (!isLiveBackend) return;
    const res = await BACKEND.fetchThreads(authUser ? authUser.id : null);
    if (!res.error) {
      liveThreads = res.threads || [];
      liveUpvotedThreads = res.upvotedThreadIds || {};
    }
  }

  async function refreshLiveGuestbooks() {
    if (!isLiveBackend) return;
    const res = await BACKEND.fetchGuestbookNotes();
    if (!res.error) liveGuestbooks = res.byTarget || {};
  }

  async function refreshLiveShouts() {
    if (!isLiveBackend) return;
    const res = await BACKEND.fetchShouts(50);
    if (!res.error) liveShouts = res.shouts || [];
  }

  async function submitShoutMessage(text, inputEl) {
    let outText = String(text || "").trim();
    if (!outText) return;

    // Slash commands
    if (outText.startsWith("/")) {
      const spaceIdx = outText.indexOf(" ");
      const cmd = (spaceIdx >= 0 ? outText.slice(0, spaceIdx) : outText).toLowerCase();
      const arg = spaceIdx >= 0 ? outText.slice(spaceIdx + 1).trim() : "";

      if (cmd === "/help") {
        if (inputEl) inputEl.value = "";
        showToast("/roll [N], /coin, /shrug, /jam, /status <text>");
        return;
      }
      if (cmd === "/roll") {
        const sides = Math.min(Math.max(parseInt(arg, 10) || 6, 2), 1000);
        const result = Math.floor(Math.random() * sides) + 1;
        outText = `[rolled d${sides}] -> ${result}`;
      } else if (cmd === "/coin") {
        outText = `[coin flip] -> ${Math.random() < 0.5 ? "HEADS" : "TAILS"}`;
      } else if (cmd === "/shrug") {
        outText = (arg ? arg + " " : "") + "\u00AF\\_(\u30C4)_/\u00AF";
      } else if (cmd === "/jam") {
        const p = JAM_PROMPTS[Math.floor(Math.random() * JAM_PROMPTS.length)];
        outText = `[jam prompt] Build ${p}!`;
      } else if (cmd === "/status") {
        if (!arg) {
          showToast("Usage: /status building a pixel synth");
          return;
        }
        if (isLiveBackend && authUser && myMaker) {
          saveStatusLocal(myMaker.id, arg);
          myMaker.currentStatus = arg;
          if (BACKEND.updateMakerStatus) {
            await BACKEND.updateMakerStatus(authUser.id, arg);
          }
          await refreshLiveMakers();
        } else if (myMaker) {
          saveStatusLocal(myMaker.id, arg);
        }
        outText = `[status] Now building: ${arg}`;
      }
    }

    if (!isLiveBackend) {
      state.shouts.push({
        id: "sh_" + Date.now(),
        author: state.activeHandle,
        time: formatNowHHMM(),
        text: outText
      });
      if (state.shouts.length > 40) state.shouts.shift();
      if (inputEl) inputEl.value = "";
      saveState();
      renderAll();
      return;
    }
    if (!authUser) {
      showToast("Sign in to post in the Lobby Shoutbox!");
      openAuthModal("signin");
      return;
    }
    if (!myMaker) {
      showToast("Claim your @handle first!");
      openProfileEditorModal({ onboarding: true });
      return;
    }
    const res = await BACKEND.postShout(myMaker.id, outText);
    if (res.error) {
      showToast(res.error);
      return;
    }
    appendLiveShout(res.shout);
    if (inputEl) inputEl.value = "";
    renderAll();
  }

  async function syncAuthSession(session) {
    const seq = ++authSyncSeq;
    const nextUser = session ? session.user : null;
    authUser = nextUser;
    if (authUser && isLiveBackend) {
      let res = await BACKEND.fetchMakerById(authUser.id);
      if (seq !== authSyncSeq) return;

      // Transient network/token-refresh error: never wipe a loaded profile or pop up Claim Handle
      if (res.error) {
        if (!myMaker || myMaker.id !== authUser.id) {
          const cached = liveMakers.find((m) => m.id === authUser.id);
          if (cached) {
            myMaker = cached;
            state.activeHandle = myMaker.handle;
          }
        }
        renderAll();
        return;
      }

      // If no row returned, retry once briefly in case auth session was still hydrating
      if (!res.maker) {
        const cached = liveMakers.find((m) => m.id === authUser.id);
        if (cached) {
          res = { maker: cached, error: null };
        } else {
          await new Promise((r) => setTimeout(r, 350));
          if (seq !== authSyncSeq) return;
          const retry = await BACKEND.fetchMakerById(authUser.id);
          if (seq !== authSyncSeq) return;
          if (retry.error) {
            renderAll();
            return;
          }
          res = retry;
        }
      }

      if (res.maker) {
        myMaker = res.maker;
        state.activeHandle = myMaker.handle;
        onboardingPromptShown = false;
      } else if (myMaker && myMaker.id === authUser.id) {
        // Keep already-loaded profile for this same user
        state.activeHandle = myMaker.handle;
      } else {
        myMaker = null;
        if (!onboardingPromptShown) {
          onboardingPromptShown = true;
          openProfileEditorModal({ onboarding: true });
        }
      }
      await refreshLiveMakers();
      await refreshLiveCreations();
      if (seq !== authSyncSeq) return;
    } else {
      myMaker = null;
      liveReacted = {};
      onboardingPromptShown = false;
    }
    if (isLiveBackend) BACKEND.updatePresence(buildPresencePayload());
    renderAll();
  }

  /* ---------- PWA Install & Readiness Modal ---------- */

  function openInstallModal() {
    const canNativeInstall = Boolean(deferredInstallPrompt) && !isInstalled;
    const backendLabel = !isLiveBackend
      ? "LOCAL DEMO"
      : dbStatus.ok === true
      ? "LIVE · CONNECTED"
      : dbStatus.ok === false
      ? "LIVE · NEEDS GRANTS"
      : "LIVE · CHECKING";
    const backendCls = isLiveBackend && dbStatus.ok === false ? "pwa-check-warn" : "pwa-check-ok";
    const accountLabel = !isLiveBackend
      ? `@${state.activeHandle} (LOCAL)`
      : authUser && myMaker
      ? `@${myMaker.handle}`
      : authUser
      ? "NEEDS HANDLE"
      : "SIGNED OUT";
    const body = `
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:10px;">
        <img src="icons/icon-192.png" width="48" height="48" style="border:1px solid var(--border-outer);border-radius:8px;" alt="NewDevs app icon">
        <div>
          <h2 class="detail-title" style="margin:0;">Install NewDevs App</h2>
          <div class="mono" style="font-size:10px;color:var(--ink-secondary);">Standalone PWA &middot; Offline App Shell &middot; Zero Trackers</div>
        </div>
      </div>

      <div class="pwa-check-list">
        <div class="pwa-check-row"><span>Web App Manifest</span><span class="pwa-check-ok">[READY]</span></div>
        <div class="pwa-check-row"><span>Service Worker (Offline Cache)</span><span class="pwa-check-ok">[${esc(swStatus.toUpperCase())}]</span></div>
        <div class="pwa-check-row"><span>PNG &amp; Maskable App Icons</span><span class="pwa-check-ok">[192 / 512 / iOS]</span></div>
        <div class="pwa-check-row"><span>Network Status</span><span class="pwa-check-ok">[${ui.online ? "ONLINE" : "OFFLINE"}]</span></div>
        <div class="pwa-check-row"><span>Backend Mode</span><span class="${backendCls}" id="install-db-status">[${esc(backendLabel)}]</span></div>
        <div class="pwa-check-row"><span>Account</span><span class="pwa-check-ok">[${esc(accountLabel)}]</span></div>
        <div class="pwa-check-row"><span>Installed Mode</span><span class="pwa-check-ok">[${isInstalled ? "STANDALONE" : "BROWSER"}]</span></div>
      </div>

      ${
        canNativeInstall
          ? `<button type="button" class="bevel-btn bevel-btn-primary" id="trigger-native-install-btn" style="width:100%;padding:8px;margin-bottom:10px;">Install NewDevs Now</button>`
          : `<div class="how-vibed-box" style="margin-bottom:8px;">
              <h4>How to Install on Your Device</h4>
              <div style="font-size:11px;line-height:1.5;">
                <strong>Chrome / Edge (Desktop):</strong> Click the install icon in the address bar (or Menu &rarr; Save and share &rarr; Install NewDevs).<br>
                <strong>iPhone / iPad (Safari):</strong> Tap Share &rarr; <em>Add to Home Screen</em>.<br>
                <strong>Android (Chrome):</strong> Tap Menu &rarr; <em>Install app</em>.
              </div>
            </div>`
      }

      <div class="modal-actions">
        <button type="button" class="bevel-btn" data-toggle-pwa-from-modal="1">${ui.pwaMode ? "Back to Classic Web" : "Open PWA App View"}</button>
        <button type="button" class="bevel-btn bevel-btn-primary" data-close-modal="1">Close</button>
      </div>`;

    openModal("NewDevs :: Install PWA App", body, (root) => {
      if (isLiveBackend) {
        BACKEND.testConnection().then((res) => {
          dbStatus = res;
          const el = root.querySelector("#install-db-status");
          if (el) {
            el.textContent = res.ok ? "[LIVE · CONNECTED]" : "[LIVE · NEEDS GRANTS]";
            el.className = res.ok ? "pwa-check-ok" : "pwa-check-warn";
          }
        });
      }
      const nativeBtn = root.querySelector("#trigger-native-install-btn");
      if (nativeBtn) {
        nativeBtn.addEventListener("click", async () => {
          if (!deferredInstallPrompt) return;
          deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice;
          if (choice && choice.outcome === "accepted") {
            isInstalled = true;
            showToast("NewDevs installed!");
          }
          deferredInstallPrompt = null;
          closeModal();
        });
      }
      const toggleBtn = root.querySelector("[data-toggle-pwa-from-modal]");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
          ui.pwaMode = !ui.pwaMode;
          closeModal();
          renderAll();
        });
      }
    });
  }

  /* ---------- Admin Bulletin & Jam Modals ---------- */

  function openEditBulletinModal() {
    if (!isAdminUser()) return showToast("Admin only.");
    const b = clubSettings.bulletin || DEFAULT_CLUB_SETTINGS.bulletin;
    const body = `
      <form id="bulletin-edit-form">
        <div class="form-row">
          <label for="bul-title">Bulletin Title</label>
          <input type="text" id="bul-title" class="bevel-input" maxlength="60" value="${esc(b.title)}" required>
        </div>
        <div class="form-row">
          <label for="bul-body">Message</label>
          <textarea id="bul-body" class="bevel-textarea" maxlength="400" required>${esc(b.body)}</textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>
          <button type="submit" class="bevel-btn bevel-btn-primary">Save Bulletin</button>
        </div>
      </form>`;
    openModal("Admin :: Edit Club Bulletin", body, (root) => {
      root.querySelector("#bulletin-edit-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const next = {
          title: root.querySelector("#bul-title").value.trim() || "CLUB BULLETIN",
          body: root.querySelector("#bul-body").value.trim(),
          updatedBy: state.activeHandle,
          updatedAt: "Just now"
        };
        clubSettings.bulletin = next;
        saveClubSettingsLocal();
        if (isLiveBackend && authUser && BACKEND.saveClubSetting) {
          const res = await BACKEND.saveClubSetting("bulletin", next, authUser.id);
          if (res.error) showToast(res.error);
          else if (res.missingTable) showToast("Saved locally (run SQL to sync globally).");
          else showToast("Bulletin updated live!");
        } else {
          showToast("Bulletin saved!");
        }
        closeModal();
        renderAll();
      });
    });
  }

  function openEditJamModal() {
    if (!isAdminUser()) return showToast("Admin only.");
    const j = clubSettings.jam || DEFAULT_CLUB_SETTINGS.jam;
    const body = `
      <form id="jam-edit-form">
        <div class="form-grid-2">
          <div class="form-row">
            <label for="jam-num">Jam Number</label>
            <input type="text" id="jam-num" class="bevel-input" maxlength="8" value="${esc(j.number)}" required>
          </div>
          <div class="form-row">
            <label for="jam-ends">Ends At (optional ISO date)</label>
            <input type="text" id="jam-ends" class="bevel-input" maxlength="40" value="${esc(j.endsAt || "")}" placeholder="e.g. 2027-01-03T23:59Z">
          </div>
        </div>
        <div class="form-row">
          <label for="jam-theme">Jam Theme</label>
          <input type="text" id="jam-theme" class="bevel-input" maxlength="80" value="${esc(j.theme)}" required>
        </div>
        <div class="form-row">
          <label for="jam-desc">Description</label>
          <textarea id="jam-desc" class="bevel-textarea" maxlength="320" required>${esc(j.desc)}</textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="bevel-btn" data-close-modal="1">Cancel</button>
          <button type="submit" class="bevel-btn bevel-btn-primary">Save Jam Banner</button>
        </div>
      </form>`;
    openModal("Admin :: Edit Weekend Jam", body, (root) => {
      root.querySelector("#jam-edit-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const next = {
          number: root.querySelector("#jam-num").value.trim() || "14",
          theme: root.querySelector("#jam-theme").value.trim(),
          desc: root.querySelector("#jam-desc").value.trim(),
          endsAt: root.querySelector("#jam-ends").value.trim()
        };
        clubSettings.jam = next;
        saveClubSettingsLocal();
        if (isLiveBackend && authUser && BACKEND.saveClubSetting) {
          const res = await BACKEND.saveClubSetting("jam", next, authUser.id);
          if (res.error) showToast(res.error);
          else if (res.missingTable) showToast("Saved locally (run SQL to sync globally).");
          else showToast("Jam banner updated live!");
        } else {
          showToast("Jam banner saved!");
        }
        closeModal();
        renderAll();
      });
    });
  }

  /* ---------- Maker Toolbox (4 Real Offline-Ready Tools) ---------- */

  const TOOL_TABS = [
    { id: "scratchpad", label: "Scratchpad" },
    { id: "shrinker", label: "Image Shrinker" },
    { id: "sprite", label: "16\u00D716 Sprite" },
    { id: "vault", label: "Snippet Vault" },
    { id: "btn88", label: "88\u00D731 Button" },
    { id: "prompt", label: "Prompt Builder" },
    { id: "contrast", label: "Palette & WCAG" },
    { id: "bevel", label: "Bevel & Starter" }
  ];

  const DEFAULT_SCRATCHPAD = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { margin: 0; font-family: monospace; background: #f9f8f4; color: #1b1d21; display: grid; place-items: center; min-height: 100vh; }
  .box { border: 2px solid #2b2e34; border-radius: 8px; padding: 18px 24px; background: #ecebe4; box-shadow: 3px 3px 0 #2b2e34; text-align: center; }
  button { margin-top: 10px; padding: 6px 14px; font-weight: 700; border: 2px solid #2b2e34; border-radius: 5px; background: #1d4b8f; color: #fff; cursor: pointer; }
</style>
</head>
<body>
  <div class="box">
    <h3>NewDevs Scratchpad</h3>
    <p>Edit code on the left and hit Run!</p>
    <button onclick="this.textContent='Clicks: '+(++n)">Clicks: 0</button>
  </div>
  <script>let n = 0;</script>
</body>
</html>`;

  function renderToolsView(activeId) {
    const tool = activeId || ui.toolTab || "btn88";
    const tabsHtml = `<div class="tool-tabs">${TOOL_TABS.map(
      (t) => `<button type="button" class="bevel-btn bevel-btn-sm ${tool === t.id ? "active" : ""}" data-tool-tab="${t.id}">${esc(t.label)}</button>`
    ).join("")}</div>`;

    let cardHtml = "";
    if (tool === "scratchpad") {
      cardHtml = `
        <div class="tool-card" data-tool-panel="scratchpad">
          <h3>1-File HTML/CSS/JS Scratchpad</h3>
          <p class="tool-sub">Prototype a tiny toy or Jam utility right here. Live sandboxed preview, zero build step.</p>
          <div class="tool-preset-row">
            <button type="button" class="bevel-btn bevel-btn-primary bevel-btn-sm" id="t-sp-run">Run &#9654;</button>
            <button type="button" class="bevel-btn bevel-btn-sm" id="t-sp-reset">Reset Starter</button>
            <button type="button" class="bevel-btn bevel-btn-sm" id="t-sp-download">Download .html</button>
            <button type="button" class="bevel-btn bevel-btn-sm" id="t-sp-copy">Copy Code</button>
          </div>
          <div class="scratchpad-grid">
            <textarea id="t-sp-code" class="scratchpad-editor" spellcheck="false">${esc(localStorage.getItem("newdevs_scratchpad_v1") || DEFAULT_SCRATCHPAD)}</textarea>
            <iframe id="t-sp-preview" class="scratchpad-frame" title="Scratchpad live preview" sandbox="allow-scripts"></iframe>
          </div>
        </div>`;
    } else if (tool === "shrinker") {
      cardHtml = `
        <div class="tool-card" data-tool-panel="shrinker">
          <h3>In-Browser Image / Screenshot Shrinker</h3>
          <p class="tool-sub">Resize and compress screenshots or frame grabs right in your browser (zero uploads) so they stay well under NewDevs' 5 MB limit.</p>
          <div class="shrink-dropzone">
            <input type="file" id="t-sh-file" accept="image/png,image/jpeg,image/webp,image/gif" class="file-input-compact">
            <div class="mono" style="font-size:10px;color:var(--ink-secondary);margin-top:4px;">Pick a PNG, JPG, WebP, or GIF frame (exports crisp compressed WebP/PNG).</div>
          </div>
          <div class="form-grid-2">
            <div class="form-row">
              <label for="t-sh-maxw">Max Width: <span id="t-sh-maxw-val">640px</span></label>
              <input type="range" id="t-sh-maxw" min="240" max="1280" step="80" value="640">
            </div>
            <div class="form-row">
              <label for="t-sh-qual">Quality: <span id="t-sh-qual-val">82%</span></label>
              <input type="range" id="t-sh-qual" min="30" max="100" step="2" value="82">
            </div>
          </div>
          <div class="form-row">
            <label for="t-sh-fmt">Output Format</label>
            <select id="t-sh-fmt" class="bevel-select">
              <option value="image/webp">WebP (smallest, great for web previews)</option>
              <option value="image/jpeg">JPEG (tiny photo/3D screenshots)</option>
              <option value="image/png">PNG (crisp pixel art)</option>
            </select>
          </div>
          <div id="t-sh-out-area" style="display:none;text-align:center;">
            <img id="t-sh-preview" class="shrink-preview-img" alt="Compressed preview">
            <div class="shrink-stats" id="t-sh-stats" style="justify-content:center;"></div>
            <button type="button" class="bevel-btn bevel-btn-primary" id="t-sh-download">Download Compressed Image</button>
          </div>
        </div>`;
    } else if (tool === "sprite") {
      cardHtml = `
        <div class="tool-card" data-tool-panel="sprite">
          <h3>16&times;16 Pixel Sprite &amp; Favicon Maker</h3>
          <p class="tool-sub">Draw retro icons, game sprites, or favicons. Tap/drag to paint and export PNG, SVG, or a favicon HTML tag.</p>
          <div class="sprite-wrap">
            <div class="sprite-grid" id="t-spr-grid" aria-label="16x16 sprite canvas"></div>
            <div class="sprite-controls">
              <div class="sprite-preview-row">
                <canvas id="t-spr-p16" class="sprite-preview-canvas" width="16" height="16" style="width:16px;height:16px;"></canvas>
                <canvas id="t-spr-p32" class="sprite-preview-canvas" width="16" height="16" style="width:32px;height:32px;"></canvas>
                <canvas id="t-spr-p64" class="sprite-preview-canvas" width="16" height="16" style="width:64px;height:64px;"></canvas>
                <button type="button" class="bevel-btn bevel-btn-sm active" id="t-spr-mirror">Mirror: ON</button>
              </div>
              <div class="color-swatch-row" id="t-spr-palette">
                ${["#1b1d21", "#1d4b8f", "#3b5e43", "#a83232", "#d89a2b", "#4c3a75", "#2f6f73", "#f9f8f4"].map(
                  (hex, idx) => `<button type="button" class="color-swatch-btn ${idx === 1 ? "active" : ""}" data-spr-color="${hex}" style="background:${hex};" title="${hex}"></button>`
                ).join("")}
                <button type="button" class="bevel-btn bevel-btn-sm" data-spr-color="erase">Erase</button>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="bevel-btn bevel-btn-sm" id="t-spr-rand">Random</button>
                <button type="button" class="bevel-btn bevel-btn-sm" id="t-spr-clear">Clear</button>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="bevel-btn bevel-btn-primary bevel-btn-sm" id="t-spr-png">Export PNG</button>
                <button type="button" class="bevel-btn bevel-btn-sm" id="t-spr-svg">Copy SVG</button>
                <button type="button" class="bevel-btn bevel-btn-sm" id="t-spr-fav">Copy Favicon Tag</button>
              </div>
            </div>
          </div>
        </div>`;
    } else if (tool === "vault") {
      const cats = ["All", "CSS", "JS", "Prompt", "Other"];
      const filtered = vaultItems
        .filter((v) => vaultCatFilter === "All" || v.cat === vaultCatFilter)
        .slice()
        .sort((a, b) => (b.votes || 0) - (a.votes || 0));
      cardHtml = `
        <div class="tool-card" data-tool-panel="vault">
          <h3>Snippet &amp; Prompt Vault</h3>
          <p class="tool-sub">Reusable 1-liners, retro CSS recipes, and vibe-coding prompts. 1-click Copy or add your own!</p>
          <div class="tool-preset-row">
            ${cats.map((ct) => `<button type="button" class="bevel-btn bevel-btn-sm ${vaultCatFilter === ct ? "active" : ""}" data-vault-cat="${ct}">${ct}</button>`).join("")}
          </div>
          ${filtered.map((v) => `
            <div class="vault-card">
              <div class="vault-card-head">
                <div>
                  <div class="vault-card-title">${esc(v.title)} <span class="tag-bracket">${esc(v.cat)}</span></div>
                  <div class="mono" style="font-size:9.5px;color:var(--ink-muted);">by @${esc(v.author || "maker")}</div>
                </div>
                <div style="display:flex;gap:4px;flex-shrink:0;">
                  <button type="button" class="bevel-btn bevel-btn-sm" data-vault-vote="${esc(v.id)}">&#9650; ${v.votes || 0}</button>
                  <button type="button" class="bevel-btn bevel-btn-primary bevel-btn-sm" data-vault-copy="${esc(v.id)}">Copy</button>
                </div>
              </div>
              <pre class="vault-code">${esc(v.code)}</pre>
            </div>`).join("")}
          <form id="t-vault-form" class="reply-form-box" style="margin-top:10px;">
            <strong style="display:block;font-size:11.5px;margin-bottom:6px;">+ Add Snippet or Prompt</strong>
            <div class="form-grid-2">
              <div class="form-row">
                <label for="tv-title">Title</label>
                <input type="text" id="tv-title" class="bevel-input" maxlength="60" placeholder="e.g. Pixel border helper" required>
              </div>
              <div class="form-row">
                <label for="tv-cat">Category</label>
                <select id="tv-cat" class="bevel-select">
                  <option>CSS</option><option>JS</option><option>Prompt</option><option>Other</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <label for="tv-code">Snippet / Prompt</label>
              <textarea id="tv-code" class="bevel-textarea" maxlength="1200" placeholder="Paste your snippet or prompt..." required></textarea>
            </div>
            <div style="text-align:right;">
              <button type="submit" class="bevel-btn bevel-btn-primary bevel-btn-sm">Save to Vault</button>
            </div>
          </form>
        </div>`;
    } else if (tool === "btn88") {
      cardHtml = `
        <div class="tool-card" data-tool-panel="btn88">
          <h3>88&times;31 Club Button Generator</h3>
          <p class="tool-sub">Make a classic web-ring badge for your README, site, or NewDevs profile. Export crisp PNG or copy HTML.</p>
          <div class="btn88-preview-stage">
            <canvas id="t-btn88-canvas" class="btn88-canvas" width="88" height="31" style="width:176px;height:62px;"></canvas>
            <div>
              <div class="mono" style="font-size:10px;color:var(--ink-secondary);margin-bottom:4px;">Shown at 2&times; (actual 88&times;31px)</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="bevel-btn bevel-btn-primary bevel-btn-sm" id="t-btn88-download">Download PNG</button>
                <button type="button" class="bevel-btn bevel-btn-sm" id="t-btn88-copy-html">Copy HTML</button>
              </div>
            </div>
          </div>
          <div class="tool-preset-row">
            <button type="button" class="bevel-btn bevel-btn-sm" data-btn88-preset="club">Club Blue</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-btn88-preset="crt">CRT Amber</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-btn88-preset="gb">GameBoy</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-btn88-preset="paper">Paper Zine</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-btn88-preset="ink">Dark Ink</button>
          </div>
          <div class="form-grid-2">
            <div class="form-row">
              <label for="t-btn88-top">Top Text</label>
              <input type="text" id="t-btn88-top" class="bevel-input" maxlength="12" value="NEWDEVS">
            </div>
            <div class="form-row">
              <label for="t-btn88-bot">Bottom Text</label>
              <input type="text" id="t-btn88-bot" class="bevel-input" maxlength="14" value="${esc((state.activeHandle || "MAKER").toUpperCase())}">
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-row">
              <label for="t-btn88-bg">Background Color</label>
              <div class="tool-inline-color">
                <input type="color" id="t-btn88-bg" class="tool-color-input" value="#1d4b8f">
                <span class="mono" style="font-size:10px;" id="t-btn88-bg-hex">#1d4b8f</span>
              </div>
            </div>
            <div class="form-row">
              <label for="t-btn88-fg">Text Color</label>
              <div class="tool-inline-color">
                <input type="color" id="t-btn88-fg" class="tool-color-input" value="#f9f8f4">
                <span class="mono" style="font-size:10px;" id="t-btn88-fg-hex">#f9f8f4</span>
              </div>
            </div>
          </div>
        </div>`;
    } else if (tool === "prompt") {
      cardHtml = `
        <div class="tool-card" data-tool-panel="prompt">
          <h3>Vibe Prompt Builder</h3>
          <p class="tool-sub">Turn a loose idea into a tight, zero-fluff build brief you can paste straight into your favorite coding AI.</p>
          <div class="tool-preset-row">
            <button type="button" class="bevel-btn bevel-btn-sm" data-pr-preset="game">Tiny Game</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-pr-preset="util">1-Page Utility</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-pr-preset="portal">Retro Portal</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-pr-preset="toy">3D Toy</button>
          </div>
          <div class="form-row">
            <label for="t-pr-goal">What are we building?</label>
            <input type="text" id="t-pr-goal" class="bevel-input" value="A cozy browser-based Pomodoro timer with a growing pixel plant">
          </div>
          <div class="form-grid-2">
            <div class="form-row">
              <label for="t-pr-era">Aesthetic / Era</label>
              <input type="text" id="t-pr-era" class="bevel-input" value="Web 2.0 rounded bevels + warm paper palette">
            </div>
            <div class="form-row">
              <label for="t-pr-stack">Stack</label>
              <input type="text" id="t-pr-stack" class="bevel-input" value="Single HTML file (Vanilla JS + CSS + Canvas)">
            </div>
          </div>
          <div class="form-row">
            <label for="t-pr-must">Must-Have Features (comma separated)</label>
            <input type="text" id="t-pr-must" class="bevel-input" value="25/5 timer, sound chime, localStorage streak, mobile-friendly">
          </div>
          <div class="form-row">
            <label for="t-pr-no">Constraints / Avoid</label>
            <input type="text" id="t-pr-no" class="bevel-input" value="No build step, no external frameworks, no generic neon AI dark mode">
          </div>
          <textarea id="t-pr-out" class="code-output" readonly style="min-height:140px;"></textarea>
          <div style="margin-top:8px;text-align:right;">
            <button type="button" class="bevel-btn bevel-btn-primary" id="t-pr-copy">Copy Prompt</button>
          </div>
        </div>`;
    } else if (tool === "contrast") {
      cardHtml = `
        <div class="tool-card" data-tool-panel="contrast">
          <h3>Retro Palette &amp; Contrast Checker</h3>
          <p class="tool-sub">Test foreground, background, and accent colors for real WCAG readability and export CSS <code>:root</code> variables.</p>
          <div class="tool-preset-row">
            <button type="button" class="bevel-btn bevel-btn-sm" data-pal-preset="newdevs">NewDevs Paper</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-pal-preset="gb">GameBoy</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-pal-preset="crt">CRT Amber</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-pal-preset="blueprint">Blueprint</button>
            <button type="button" class="bevel-btn bevel-btn-sm" data-pal-preset="sepia">Sepia Zine</button>
          </div>
          <div id="t-pal-preview" class="contrast-preview-box">
            <div style="font-family:var(--font-web20);font-size:18px;font-weight:600;">Sample Clubhouse Heading</div>
            <p style="margin:4px 0 8px;font-size:12px;">Readable body copy makes nostalgic web tools feel sharp and effortless to use on phone and desktop.</p>
            <button type="button" id="t-pal-accent-btn" class="bevel-btn bevel-btn-sm" style="border:1px solid #000;">Accent Action</button>
            <div class="contrast-badges" id="t-pal-badges"></div>
          </div>
          <div class="form-grid-2">
            <div class="form-row">
              <label for="t-pal-bg">Background</label>
              <div class="tool-inline-color">
                <input type="color" id="t-pal-bg" class="tool-color-input" value="#f9f8f4">
                <span class="mono" style="font-size:10px;" id="t-pal-bg-hex">#f9f8f4</span>
              </div>
            </div>
            <div class="form-row">
              <label for="t-pal-fg">Text (Foreground)</label>
              <div class="tool-inline-color">
                <input type="color" id="t-pal-fg" class="tool-color-input" value="#1b1d21">
                <span class="mono" style="font-size:10px;" id="t-pal-fg-hex">#1b1d21</span>
              </div>
            </div>
          </div>
          <div class="form-row">
            <label for="t-pal-acc">Accent Color</label>
            <div class="tool-inline-color">
              <input type="color" id="t-pal-acc" class="tool-color-input" value="#1d4b8f">
              <span class="mono" style="font-size:10px;" id="t-pal-acc-hex">#1d4b8f</span>
            </div>
          </div>
          <textarea id="t-pal-out" class="code-output" readonly></textarea>
          <div style="margin-top:8px;text-align:right;">
            <button type="button" class="bevel-btn bevel-btn-primary" id="t-pal-copy">Copy CSS :root</button>
          </div>
        </div>`;
    } else {
      cardHtml = `
        <div class="tool-card" data-tool-panel="bevel">
          <h3>CSS Bevel &amp; Single-File HTML Starter</h3>
          <p class="tool-sub">Dial in tactile Web 2.0 borders, copy the CSS, or grab a ready-to-edit 1-file HTML template for Jam builds.</p>
          <div class="bevel-lab-preview">
            <div id="t-bev-sample" class="bevel-lab-sample">Retro Button</div>
          </div>
          <div class="form-grid-2">
            <div class="form-row">
              <label for="t-bev-border">Border Width: <span id="t-bev-border-val">2px</span></label>
              <input type="range" id="t-bev-border" min="1" max="4" value="2">
            </div>
            <div class="form-row">
              <label for="t-bev-radius">Border Radius: <span id="t-bev-radius-val">6px</span></label>
              <input type="range" id="t-bev-radius" min="0" max="14" value="6">
            </div>
          </div>
          <div class="form-row" style="display:flex;align-items:center;gap:8px;">
            <input type="checkbox" id="t-bev-inset" checked>
            <label for="t-bev-inset" style="margin:0;">Include Web 2.0 inner highlight bevel</label>
          </div>
          <textarea id="t-bev-out" class="code-output" readonly></textarea>
          <div style="margin-top:8px;display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;">
            <button type="button" class="bevel-btn" id="t-bev-copy-css">Copy CSS</button>
            <button type="button" class="bevel-btn bevel-btn-primary" id="t-bev-copy-html">Copy 1-File HTML Starter</button>
          </div>
        </div>`;
    }

    return `
      <div class="section-bar">
        <div>
          <h2 class="section-title">Maker Toolbox</h2>
          <div class="section-sub">8 tiny, zero-dependency utilities built for vibe coders &amp; Jam weekends</div>
        </div>
      </div>
      ${tabsHtml}
      ${cardHtml}`;
  }

  function hexToRgb(hex) {
    const clean = String(hex || "").replace("#", "");
    const n = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
    if (isNaN(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function relativeLum(hex) {
    const rgb = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function contrastRatio(hexA, hexB) {
    const l1 = relativeLum(hexA);
    const l2 = relativeLum(hexB);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function mountToolsView(container, isModal) {
    // 88x31 Button Generator
    const canvas = container.querySelector("#t-btn88-canvas");
    if (canvas) {
      const ctx = canvas.getContext("2d");
      const topEl = container.querySelector("#t-btn88-top");
      const botEl = container.querySelector("#t-btn88-bot");
      const bgEl = container.querySelector("#t-btn88-bg");
      const fgEl = container.querySelector("#t-btn88-fg");
      const bgHex = container.querySelector("#t-btn88-bg-hex");
      const fgHex = container.querySelector("#t-btn88-fg-hex");
      const BTN_PRESETS = {
        club: ["#1d4b8f", "#f9f8f4"],
        crt: ["#1b160c", "#f5b041"],
        gb: ["#0f380f", "#9bbc0f"],
        paper: ["#f9f8f4", "#1b1d21"],
        ink: ["#2b2e34", "#e6e4dc"]
      };
      function drawBtn88() {
        const bg = bgEl.value;
        const fg = fgEl.value;
        bgHex.textContent = bg;
        fgHex.textContent = fg;
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 88, 31);
        // Classic 1px outer bevel
        ctx.strokeStyle = "#16181c";
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, 87, 30);
        // Top highlight bar
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(1, 1, 86, 1);
        ctx.fillRect(1, 1, 1, 29);
        // Divider strip
        ctx.fillStyle = fg;
        ctx.fillRect(3, 15, 82, 1);
        // Text
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 9px monospace";
        ctx.fillText((topEl.value || "NEWDEVS").toUpperCase(), 44, 8.5);
        ctx.font = "bold 8px monospace";
        ctx.fillText((botEl.value || "MAKER").toUpperCase(), 44, 23);
      }
      [topEl, botEl, bgEl, fgEl].forEach((el) => el.addEventListener("input", drawBtn88));
      container.querySelectorAll("[data-btn88-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = BTN_PRESETS[btn.getAttribute("data-btn88-preset")];
          if (p) {
            bgEl.value = p[0];
            fgEl.value = p[1];
            drawBtn88();
          }
        });
      });
      container.querySelector("#t-btn88-download").addEventListener("click", () => {
        const a = document.createElement("a");
        a.download = `newdevs-${(botEl.value || "badge").toLowerCase().replace(/[^a-z0-9_-]/g, "")}.png`;
        a.href = canvas.toDataURL("image/png");
        a.click();
        showToast("88x31 PNG downloaded!");
      });
      container.querySelector("#t-btn88-copy-html").addEventListener("click", () => {
        const url = window.location.origin + window.location.pathname;
        const snippet = `<a href="${url}" title="NewDevs Maker"><img src="${canvas.toDataURL("image/png")}" width="88" height="31" alt="${topEl.value} - ${botEl.value}" style="image-rendering:pixelated;border:0;"></a>`;
        copyToClipboard(snippet, "HTML button snippet copied!");
      });
      drawBtn88();
    }

    // Vibe Prompt Builder
    const prOut = container.querySelector("#t-pr-out");
    if (prOut) {
      const gEl = container.querySelector("#t-pr-goal");
      const eEl = container.querySelector("#t-pr-era");
      const sEl = container.querySelector("#t-pr-stack");
      const mEl = container.querySelector("#t-pr-must");
      const nEl = container.querySelector("#t-pr-no");
      const PR_PRESETS = {
        game: [
          "A crisp one-button arcade endless dodger with crunchy pixel sound effects",
          "Classic GameBoy / 8-bit pocket handheld",
          "Single HTML file (HTML5 Canvas + Web Audio API)",
          "score counter, high score in localStorage, instant restart, touch controls",
          "No external sprites or libraries, mobile safe without zooming"
        ],
        util: [
          "A calm browser-based Pomodoro timer with a growing pixel plant",
          "Web 2.0 rounded bevels + warm paper palette",
          "Single HTML file (Vanilla JS + CSS + Canvas)",
          "25/5 timer, sound chime, localStorage streak, mobile-friendly",
          "No build step, no external frameworks, no generic neon AI dark mode"
        ],
        portal: [
          "A personal maker homepage with a project shelf, webring bar, and guestbook notes",
          "Early-2000s cozy web portal with crisp 1px borders",
          "HTML + CSS + tiny Vanilla JS (GitHub Pages ready)",
          "88x31 button section, responsive grid, fast load, accessible contrast",
          "No corporate hero gradients or bloated JS bundles"
        ],
        toy: [
          "An interactive desktop toy you can click, drag, and remix in 10 seconds",
          "Playful tactile studio desk with muted ink colors",
          "Vanilla JS + Canvas (or minimal WebGL)",
          "live controls, reset button, screenshot export, smooth 60fps loop",
          "No login walls, no tutorials longer than 1 sentence"
        ]
      };
      function updatePrompt() {
        prOut.value = [
          `Build: ${gEl.value.trim()}`,
          `Visual vibe: ${eEl.value.trim()}`,
          `Stack: ${sEl.value.trim()}`,
          `Must include: ${mEl.value.trim()}`,
          `Constraints: ${nEl.value.trim()}`,
          ``,
          `Keep the code clean, readable, and easy to remix in a single pass.`
        ].join("\n");
      }
      [gEl, eEl, sEl, mEl, nEl].forEach((el) => el.addEventListener("input", updatePrompt));
      container.querySelectorAll("[data-pr-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = PR_PRESETS[btn.getAttribute("data-pr-preset")];
          if (p) {
            [gEl.value, eEl.value, sEl.value, mEl.value, nEl.value] = p;
            updatePrompt();
          }
        });
      });
      container.querySelector("#t-pr-copy").addEventListener("click", () => copyToClipboard(prOut.value, "Prompt copied!"));
      updatePrompt();
    }

    // Palette & WCAG Contrast Checker
    const palOut = container.querySelector("#t-pal-out");
    if (palOut) {
      const bgEl = container.querySelector("#t-pal-bg");
      const fgEl = container.querySelector("#t-pal-fg");
      const accEl = container.querySelector("#t-pal-acc");
      const bgHex = container.querySelector("#t-pal-bg-hex");
      const fgHex = container.querySelector("#t-pal-fg-hex");
      const accHex = container.querySelector("#t-pal-acc-hex");
      const preview = container.querySelector("#t-pal-preview");
      const accBtn = container.querySelector("#t-pal-accent-btn");
      const badges = container.querySelector("#t-pal-badges");
      const PAL_PRESETS = {
        newdevs: ["#f9f8f4", "#1b1d21", "#1d4b8f"],
        gb: ["#cadc9f", "#0f380f", "#306230"],
        crt: ["#1b160c", "#f5b041", "#d68910"],
        blueprint: ["#122e56", "#eef4ff", "#4d8be6"],
        sepia: ["#f4ecd8", "#3b2f2f", "#8c3b3b"]
      };
      function rating(r) {
        if (r >= 7) return ["AAA", "badge-accent"];
        if (r >= 4.5) return ["AA", "badge-gold"];
        return ["FAIL", "badge-rip"];
      }
      function updatePal() {
        const bg = bgEl.value;
        const fg = fgEl.value;
        const acc = accEl.value;
        bgHex.textContent = bg;
        fgHex.textContent = fg;
        accHex.textContent = acc;
        preview.style.background = bg;
        preview.style.color = fg;
        accBtn.style.background = acc;
        accBtn.style.color = contrastRatio(acc, "#ffffff") >= contrastRatio(acc, "#111111") ? "#ffffff" : "#111111";
        const rText = contrastRatio(bg, fg);
        const rAcc = contrastRatio(bg, acc);
        const [tLbl, tCls] = rating(rText);
        const [aLbl, aCls] = rating(rAcc);
        badges.innerHTML = `<span class="auto-badge ${tCls}">[TEXT ${rText.toFixed(2)}:1 ${tLbl}]</span><span class="auto-badge ${aCls}">[ACCENT ${rAcc.toFixed(2)}:1 ${aLbl}]</span>`;
        palOut.value = `:root {\n  --bg: ${bg};\n  --ink: ${fg};\n  --accent: ${acc};\n}`;
      }
      [bgEl, fgEl, accEl].forEach((el) => el.addEventListener("input", updatePal));
      container.querySelectorAll("[data-pal-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = PAL_PRESETS[btn.getAttribute("data-pal-preset")];
          if (p) {
            [bgEl.value, fgEl.value, accEl.value] = p;
            updatePal();
          }
        });
      });
      container.querySelector("#t-pal-copy").addEventListener("click", () => copyToClipboard(palOut.value, "CSS :root copied!"));
      updatePal();
    }

    // Bevel Lab & 1-File HTML Starter
    const bevOut = container.querySelector("#t-bev-out");
    if (bevOut) {
      const bEl = container.querySelector("#t-bev-border");
      const rEl = container.querySelector("#t-bev-radius");
      const iEl = container.querySelector("#t-bev-inset");
      const bVal = container.querySelector("#t-bev-border-val");
      const rVal = container.querySelector("#t-bev-radius-val");
      const sample = container.querySelector("#t-bev-sample");
      function updateBev() {
        const bw = Number(bEl.value);
        const br = Number(rEl.value);
        const inset = iEl.checked;
        bVal.textContent = bw + "px";
        rVal.textContent = br + "px";
        sample.style.border = `${bw}px solid #2b2e34`;
        sample.style.borderRadius = `${br}px`;
        sample.style.boxShadow = inset ? "inset 1px 1px 0 #ffffff, 2px 2px 0 rgba(27,29,33,0.2)" : "none";
        bevOut.value = `.retro-btn {\n  background: #ecebe4;\n  color: #1b1d21;\n  border: ${bw}px solid #2b2e34;\n  border-radius: ${br}px;${inset ? "\n  box-shadow: inset 1px 1px 0 #ffffff, 2px 2px 0 rgba(27,29,33,0.2);" : ""}\n  padding: 6px 12px;\n  font-weight: 600;\n}`;
      }
      [bEl, rEl, iEl].forEach((el) => el.addEventListener("input", updateBev));
      container.querySelector("#t-bev-copy-css").addEventListener("click", () => copyToClipboard(bevOut.value, "Bevel CSS copied!"));
      container.querySelector("#t-bev-copy-html").addEventListener("click", () => {
        const starter = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>My NewDevs Jam Build</title>
<style>
  body { margin: 0; font-family: ui-monospace, monospace; background: #d8d6ce; color: #1b1d21; padding: 20px; }
  .panel { max-width: 640px; margin: 0 auto; background: #f9f8f4; border: 2px solid #2b2e34; border-radius: 8px; padding: 16px; box-shadow: inset 1px 1px 0 #fff, 3px 3px 0 rgba(27,29,33,.2); }
  button { background: #ecebe4; border: 2px solid #2b2e34; border-radius: 6px; padding: 7px 14px; font-weight: 700; cursor: pointer; }
</style>
</head>
<body>
  <div class="panel">
    <h1>Hello NewDevs!</h1>
    <p>Edit this single HTML file and share it in the clubhouse.</p>
    <button id="go">Click me: 0</button>
  </div>
  <script>
    let n = 0;
    document.getElementById("go").onclick = (e) => { e.target.textContent = "Click me: " + (++n); };
  </script>
</body>
</html>`;
        copyToClipboard(starter, "1-file HTML starter copied!");
      });
      updateBev();
    }

    // 1-File HTML/CSS/JS Scratchpad
    const spCode = container.querySelector("#t-sp-code");
    if (spCode) {
      const spFrame = container.querySelector("#t-sp-preview");
      function runScratchpad() {
        localStorage.setItem("newdevs_scratchpad_v1", spCode.value);
        spFrame.srcdoc = spCode.value;
      }
      container.querySelector("#t-sp-run").addEventListener("click", runScratchpad);
      container.querySelector("#t-sp-reset").addEventListener("click", () => {
        spCode.value = DEFAULT_SCRATCHPAD;
        runScratchpad();
      });
      container.querySelector("#t-sp-copy").addEventListener("click", () => copyToClipboard(spCode.value, "Scratchpad code copied!"));
      container.querySelector("#t-sp-download").addEventListener("click", () => {
        const blob = new Blob([spCode.value], { type: "text/html" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "newdevs-scratchpad.html";
        a.click();
        showToast("Downloaded newdevs-scratchpad.html!");
      });
      runScratchpad();
    }

    // In-Browser Image Shrinker
    const shFile = container.querySelector("#t-sh-file");
    if (shFile) {
      const maxWEl = container.querySelector("#t-sh-maxw");
      const qualEl = container.querySelector("#t-sh-qual");
      const fmtEl = container.querySelector("#t-sh-fmt");
      const maxWVal = container.querySelector("#t-sh-maxw-val");
      const qualVal = container.querySelector("#t-sh-qual-val");
      const outArea = container.querySelector("#t-sh-out-area");
      const prevImg = container.querySelector("#t-sh-preview");
      const statsEl = container.querySelector("#t-sh-stats");
      const dlBtn = container.querySelector("#t-sh-download");
      let loadedImg = null;
      let origBytes = 0;
      let lastBlob = null;

      function fmtKb(b) {
        return b >= 1024 * 1024 ? (b / (1024 * 1024)).toFixed(2) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
      }

      function processImage() {
        const maxW = Number(maxWEl.value);
        const qual = Number(qualEl.value) / 100;
        const fmt = fmtEl.value;
        maxWVal.textContent = maxW + "px";
        qualVal.textContent = qualEl.value + "%";
        if (!loadedImg) return;
        const scale = Math.min(1, maxW / loadedImg.width);
        const w = Math.max(1, Math.round(loadedImg.width * scale));
        const h = Math.max(1, Math.round(loadedImg.height * scale));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.getContext("2d").drawImage(loadedImg, 0, 0, w, h);
        c.toBlob((blob) => {
          if (!blob) return;
          lastBlob = blob;
          if (prevImg.dataset.url) URL.revokeObjectURL(prevImg.dataset.url);
          const u = URL.createObjectURL(blob);
          prevImg.dataset.url = u;
          prevImg.src = u;
          outArea.style.display = "block";
          const savedPct = origBytes ? Math.max(0, Math.round((1 - blob.size / origBytes) * 100)) : 0;
          statsEl.innerHTML = `<span class="auto-badge">[${loadedImg.width}&times;${loadedImg.height} &rarr; ${w}&times;${h}]</span><span class="auto-badge badge-accent">[${fmtKb(origBytes)} &rarr; ${fmtKb(blob.size)}]</span><span class="auto-badge badge-gold">[-${savedPct}%]</span>`;
        }, fmt, qual);
      }

      shFile.addEventListener("change", () => {
        const f = shFile.files && shFile.files[0];
        if (!f) return;
        origBytes = f.size;
        const img = new Image();
        img.onload = () => {
          loadedImg = img;
          processImage();
        };
        img.src = URL.createObjectURL(f);
      });
      [maxWEl, qualEl, fmtEl].forEach((el) => el.addEventListener("input", processImage));
      dlBtn.addEventListener("click", () => {
        if (!lastBlob) return;
        const ext = fmtEl.value === "image/png" ? "png" : fmtEl.value === "image/jpeg" ? "jpg" : "webp";
        const a = document.createElement("a");
        a.href = URL.createObjectURL(lastBlob);
        a.download = `newdevs-preview.${ext}`;
        a.click();
        showToast("Compressed image downloaded!");
      });
    }

    // 16x16 Pixel Sprite & Favicon Maker
    const sprGrid = container.querySelector("#t-spr-grid");
    if (sprGrid) {
      let sprPixels = loadJson("newdevs_sprite16_v1", Array(256).fill(null));
      if (!Array.isArray(sprPixels) || sprPixels.length !== 256) sprPixels = Array(256).fill(null);
      let sprColor = "#1d4b8f";
      let sprMirror = true;
      let sprPainting = false;
      const p16 = container.querySelector("#t-spr-p16");
      const p32 = container.querySelector("#t-spr-p32");
      const p64 = container.querySelector("#t-spr-p64");

      sprGrid.innerHTML = sprPixels
        .map((c, i) => `<div class="sprite-cell" data-spx="${i}" style="background:${c || "transparent"};"></div>`)
        .join("");

      function drawSpritePreviews() {
        [p16, p32, p64].forEach((cv) => {
          const ctx = cv.getContext("2d");
          ctx.clearRect(0, 0, 16, 16);
          for (let i = 0; i < 256; i++) {
            const col = sprPixels[i];
            if (!col) continue;
            ctx.fillStyle = col;
            ctx.fillRect(i % 16, Math.floor(i / 16), 1, 1);
          }
        });
        saveJson("newdevs_sprite16_v1", sprPixels);
      }

      function paintSprCell(idx) {
        if (idx < 0 || idx >= 256) return;
        const val = sprColor === "erase" ? null : sprColor;
        sprPixels[idx] = val;
        const c1 = sprGrid.querySelector(`[data-spx="${idx}"]`);
        if (c1) c1.style.background = val || "transparent";
        if (sprMirror) {
          const r = Math.floor(idx / 16);
          const col = idx % 16;
          const mIdx = r * 16 + (15 - col);
          sprPixels[mIdx] = val;
          const c2 = sprGrid.querySelector(`[data-spx="${mIdx}"]`);
          if (c2) c2.style.background = val || "transparent";
        }
        drawSpritePreviews();
      }

      function sprIdxFromEvent(e) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (!el || !el.classList.contains("sprite-cell")) return -1;
        return Number(el.getAttribute("data-spx"));
      }

      sprGrid.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        sprPainting = true;
        paintSprCell(sprIdxFromEvent(e));
      });
      sprGrid.addEventListener("pointermove", (e) => {
        if (!sprPainting) return;
        e.preventDefault();
        paintSprCell(sprIdxFromEvent(e));
      });
      window.addEventListener("pointerup", () => { sprPainting = false; });

      container.querySelectorAll("[data-spr-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sprColor = btn.getAttribute("data-spr-color");
          container.querySelectorAll("[data-spr-color]").forEach((b) => b.classList.toggle("active", b === btn));
        });
      });
      const mirBtn = container.querySelector("#t-spr-mirror");
      mirBtn.addEventListener("click", () => {
        sprMirror = !sprMirror;
        mirBtn.textContent = `Mirror: ${sprMirror ? "ON" : "OFF"}`;
        mirBtn.classList.toggle("active", sprMirror);
      });
      container.querySelector("#t-spr-clear").addEventListener("click", () => {
        sprPixels = Array(256).fill(null);
        sprGrid.querySelectorAll(".sprite-cell").forEach((c) => (c.style.background = "transparent"));
        drawSpritePreviews();
      });
      container.querySelector("#t-spr-rand").addEventListener("click", () => {
        const pal = ["#1b1d21", "#1d4b8f", "#3b5e43", "#a83232", "#d89a2b", "#4c3a75"];
        const fg = pal[Math.floor(Math.random() * pal.length)];
        sprPixels = Array(256).fill(null);
        for (let r = 2; r < 14; r++) {
          for (let col = 2; col < 8; col++) {
            const v = Math.random() > 0.5 ? (Math.random() > 0.8 ? "#d89a2b" : fg) : null;
            sprPixels[r * 16 + col] = v;
            sprPixels[r * 16 + (15 - col)] = v;
          }
        }
        sprGrid.querySelectorAll(".sprite-cell").forEach((c, i) => (c.style.background = sprPixels[i] || "transparent"));
        drawSpritePreviews();
      });
      container.querySelector("#t-spr-png").addEventListener("click", () => {
        const a = document.createElement("a");
        a.download = "newdevs-sprite-16x16.png";
        a.href = p16.toDataURL("image/png");
        a.click();
        showToast("16x16 PNG downloaded!");
      });
      container.querySelector("#t-spr-svg").addEventListener("click", () => {
        const rects = [];
        for (let i = 0; i < 256; i++) {
          if (sprPixels[i]) rects.push(`<rect x="${i % 16}" y="${Math.floor(i / 16)}" width="1" height="1" fill="${sprPixels[i]}"/>`);
        }
        copyToClipboard(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects.join("")}</svg>`, "SVG copied!");
      });
      container.querySelector("#t-spr-fav").addEventListener("click", () => {
        copyToClipboard(`<link rel="icon" type="image/png" href="${p16.toDataURL("image/png")}">`, "Favicon tag copied!");
      });
      drawSpritePreviews();
    }

    // Snippet & Prompt Vault
    const vForm = container.querySelector("#t-vault-form");
    if (vForm) {
      container.querySelectorAll("[data-vault-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          vaultCatFilter = btn.getAttribute("data-vault-cat");
          if (isModal) openToolModal("vault");
          else renderMainView();
        });
      });
      container.querySelectorAll("[data-vault-copy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = vaultItems.find((x) => x.id === btn.getAttribute("data-vault-copy"));
          if (item) copyToClipboard(item.code, `Copied "${item.title}"!`);
        });
      });
      container.querySelectorAll("[data-vault-vote]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = vaultItems.find((x) => x.id === btn.getAttribute("data-vault-vote"));
          if (item) {
            item.votes = (item.votes || 0) + 1;
            saveJson(VAULT_KEY, vaultItems);
            if (isModal) openToolModal("vault");
            else renderMainView();
          }
        });
      });
      vForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = vForm.querySelector("#tv-title").value.trim();
        const cat = vForm.querySelector("#tv-cat").value;
        const code = vForm.querySelector("#tv-code").value.trim();
        if (!title || !code) return;
        vaultItems.unshift({
          id: "v_" + Date.now(),
          title,
          cat,
          code,
          author: state.activeHandle || "maker",
          votes: 1
        });
        saveJson(VAULT_KEY, vaultItems);
        if (isLiveBackend && authUser && isAdminUser() && BACKEND.saveClubSetting) {
          await BACKEND.saveClubSetting("vault", vaultItems, authUser.id);
        }
        showToast("Saved to Snippet Vault!");
        if (isModal) openToolModal("vault");
        else renderMainView();
      });
    }

    if (isModal) {
      container.querySelectorAll("[data-tool-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          openToolModal(btn.getAttribute("data-tool-tab"));
        });
      });
    }
  }

  function openToolModal(toolId) {
    ui.toolTab = toolId || "btn88";
    openModal("NewDevs :: Maker Toolbox", renderToolsView(ui.toolTab), (root) => {
      mountToolsView(root, true);
    });
  }

  /* ---------- Global Render & Event Delegation ---------- */

  function renderAll() {
    if (ui.pwaMode) {
      document.body.classList.add("pwa-mode");
      renderChrome();
      renderPwaApp();
    } else {
      document.body.classList.remove("pwa-mode", "pwa-fullscreen");
      const stage = document.getElementById("pwa-stage");
      if (stage) stage.hidden = true;
      renderChrome();
      renderMainView();
    }
  }

  function bindEvents() {
    // Top tabs
    document.querySelector(".tab-bar").addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-tab]");
      if (!tabBtn) return;
      ui.tab = tabBtn.getAttribute("data-tab");
      renderAll();
    });

    // Brand home link
    document.getElementById("brand-home").addEventListener("click", (e) => {
      e.preventDefault();
      ui.tab = "lobby";
      ui.tableFilter = null;
      ui.searchQuery = "";
      document.getElementById("global-search").value = "";
      renderAll();
    });

    // Search
    const searchInput = document.getElementById("global-search");
    document.getElementById("search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      ui.searchQuery = searchInput.value;
      renderAll();
    });
    searchInput.addEventListener("input", () => {
      ui.searchQuery = searchInput.value;
      renderMainView();
    });

    // Masthead buttons
    document.getElementById("share-creation-btn").addEventListener("click", () => openShareModal());

    // PWA Mode & Install buttons
    document.getElementById("open-pwa-mode-btn").addEventListener("click", () => {
      ui.pwaMode = true;
      renderAll();
    });
    document.getElementById("install-pwa-btn").addEventListener("click", () => openInstallModal());
    document.getElementById("pwa-toolbar-install-btn").addEventListener("click", () => openInstallModal());
    document.getElementById("exit-pwa-mode-btn").addEventListener("click", () => {
      ui.pwaMode = false;
      renderAll();
    });
    document.getElementById("pwa-frame-phone-btn").addEventListener("click", () => {
      ui.pwaFrame = "phone";
      renderPwaApp();
    });
    document.getElementById("pwa-frame-full-btn").addEventListener("click", () => {
      ui.pwaFrame = "full";
      renderPwaApp();
    });

    // Sidebar Jam buttons
    document.getElementById("browse-jam-btn").addEventListener("click", () => {
      ui.tab = "jams";
      renderAll();
    });
    document.getElementById("submit-jam-btn").addEventListener("click", () => openShareModal({ jamId: "jam14" }));

    // Sidebar Clear Table Filter
    document.getElementById("clear-table-btn").addEventListener("click", () => {
      ui.tableFilter = null;
      renderAll();
    });

    // Shoutbox submit
    document.getElementById("shout-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("shout-input");
      const text = input.value.trim();
      if (!text) return;
      await submitShoutMessage(text, input);
    });

    // Webring Footer
    document.getElementById("webring-prev").addEventListener("click", () => {
      const list = getAllMakers();
      if (!list.length) return;
      ui.webringIndex = (ui.webringIndex - 1 + list.length) % list.length;
      openMakerModal(list[ui.webringIndex].id);
    });
    document.getElementById("webring-next").addEventListener("click", () => {
      const list = getAllMakers();
      if (!list.length) return;
      ui.webringIndex = (ui.webringIndex + 1) % list.length;
      openMakerModal(list[ui.webringIndex].id);
    });
    document.getElementById("webring-random").addEventListener("click", () => {
      const list = getAllCreations();
      if (!list.length) return;
      const pick = list[Math.floor(Math.random() * list.length)];
      openCreationModal(pick.id);
    });
    document.getElementById("reset-data-btn").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state = cloneSeed();
      ui.tableFilter = null;
      ui.searchQuery = "";
      document.getElementById("global-search").value = "";
      closeModal();
      renderAll();
      showToast("Demo data reset.");
    });

    // Delegated click handler across page & modal
    document.addEventListener("click", (e) => {
      const target = e.target;

      if (target.id === "modal-root" || target.closest("[data-close-modal]")) {
        closeModal();
        return;
      }

      const openCr = target.closest("[data-open-creation]");
      if (openCr) {
        openCreationModal(openCr.getAttribute("data-open-creation"));
        return;
      }

      const openTh = target.closest("[data-open-thread]");
      if (openTh) {
        openThreadModal(openTh.getAttribute("data-open-thread"));
        return;
      }

      const openMk = target.closest("[data-open-maker]");
      if (openMk) {
        openMakerModal(openMk.getAttribute("data-open-maker"));
        return;
      }

      const remixBtn = target.closest("[data-remix-creation]");
      if (remixBtn) {
        openShareModal({ remixOf: remixBtn.getAttribute("data-remix-creation") });
        return;
      }

      const reactBtn = target.closest("[data-react-creation]");
      if (reactBtn) {
        const cid = reactBtn.getAttribute("data-react-creation");
        const key = reactBtn.getAttribute("data-react-key");
        const c = getCreation(cid);
        if (!c) return;
        const rkey = `${cid}:${key}`;
        if (c.isReal) {
          if (!authUser) {
            showToast("Sign in to leave a vibe!");
            openAuthModal("signin");
            return;
          }
          if (!myMaker) {
            showToast("Claim your @handle first!");
            openProfileEditorModal({ onboarding: true });
            return;
          }
          const already = Boolean(liveReacted[rkey]);
          BACKEND.toggleReaction(cid, myMaker.id, key, already).then((res) => {
            if (res.error) return showToast(res.error);
            if (already) {
              delete liveReacted[rkey];
              c.reactions[key] = Math.max(0, (c.reactions[key] || 0) - 1);
            } else {
              liveReacted[rkey] = true;
              c.reactions[key] = (c.reactions[key] || 0) + 1;
            }
            renderAll();
            openCreationModal(cid);
          });
          return;
        }
        if (state.reacted[rkey]) {
          delete state.reacted[rkey];
          c.reactions[key] = Math.max(0, (c.reactions[key] || 0) - 1);
        } else {
          state.reacted[rkey] = true;
          c.reactions[key] = (c.reactions[key] || 0) + 1;
        }
        saveState();
        renderAll();
        openCreationModal(cid);
        return;
      }

      const editCrBtn = target.closest("[data-edit-creation]");
      if (editCrBtn) {
        const c = getCreation(editCrBtn.getAttribute("data-edit-creation"));
        if (c) openShareModal({ editCreation: c });
        return;
      }

      const editThBtn = target.closest("[data-edit-thread]");
      if (editThBtn) {
        const t = getThread(editThBtn.getAttribute("data-edit-thread"));
        if (t) openNewThreadModal({ editThread: t });
        return;
      }

      const upCrBtn = target.closest("[data-upvote-creation]");
      if (upCrBtn) {
        const cid = upCrBtn.getAttribute("data-upvote-creation");
        const c = getCreation(cid);
        if (!c) return;
        const rkey = `${cid}:upvote`;
        const modalOpen = !document.getElementById("modal-root").hidden;
        if (c.isReal) {
          if (!authUser) {
            showToast("Sign in to upvote builds!");
            openAuthModal("signin");
            return;
          }
          if (!myMaker) {
            showToast("Claim your @handle first!");
            openProfileEditorModal({ onboarding: true });
            return;
          }
          const already = Boolean(liveReacted[rkey]);
          BACKEND.toggleReaction(cid, myMaker.id, "upvote", already).then((res) => {
            if (res.error) return showToast(res.error);
            if (already) {
              delete liveReacted[rkey];
              c.upvotes = Math.max(0, getCreationUpvotes(c) - 1);
            } else {
              liveReacted[rkey] = true;
              c.upvotes = getCreationUpvotes(c) + 1;
            }
            renderAll();
            if (modalOpen) openCreationModal(cid);
          });
          return;
        }
        if (state.reacted[rkey]) {
          delete state.reacted[rkey];
          c.upvotes = Math.max(0, getCreationUpvotes(c) - 1);
        } else {
          state.reacted[rkey] = true;
          c.upvotes = getCreationUpvotes(c) + 1;
        }
        saveState();
        renderAll();
        if (modalOpen) openCreationModal(cid);
        return;
      }

      const upThBtn = target.closest("[data-upvote-thread]");
      if (upThBtn) {
        const tid = upThBtn.getAttribute("data-upvote-thread");
        const t = getThread(tid);
        if (!t) return;
        const modalOpen = !document.getElementById("modal-root").hidden;
        if (t.isReal) {
          if (!authUser) {
            showToast("Sign in to upvote threads!");
            openAuthModal("signin");
            return;
          }
          if (!myMaker) {
            showToast("Claim your @handle first!");
            openProfileEditorModal({ onboarding: true });
            return;
          }
          const already = Boolean(liveUpvotedThreads[tid]);
          BACKEND.toggleThreadUpvote(tid, myMaker.id, already).then((res) => {
            if (res.error) return showToast(res.error);
            if (already) {
              delete liveUpvotedThreads[tid];
              t.upvotes = Math.max(0, getThreadUpvotes(t) - 1);
            } else {
              liveUpvotedThreads[tid] = true;
              t.upvotes = getThreadUpvotes(t) + 1;
            }
            renderAll();
            if (modalOpen) openThreadModal(tid);
          });
          return;
        }
        const key = `thread_up:${tid}`;
        if (state.reacted[key]) {
          delete state.reacted[key];
          t.upvotes = Math.max(0, getThreadUpvotes(t) - 1);
        } else {
          state.reacted[key] = true;
          t.upvotes = getThreadUpvotes(t) + 1;
        }
        saveState();
        renderAll();
        if (modalOpen) openThreadModal(tid);
        return;
      }

      const delCreationBtn = target.closest("[data-delete-creation]");
      if (delCreationBtn) {
        const cid = delCreationBtn.getAttribute("data-delete-creation");
        if (!window.confirm("Delete this creation permanently?")) return;
        BACKEND.deleteCreation(cid).then((res) => {
          if (res.error) return showToast(res.error);
          liveCreations = liveCreations.filter((x) => x.id !== cid);
          closeModal();
          renderAll();
          showToast("Creation deleted.");
        });
        return;
      }

      const delCommentBtn = target.closest("[data-delete-comment]");
      if (delCommentBtn) {
        const cmid = delCommentBtn.getAttribute("data-delete-comment");
        const pid = delCommentBtn.getAttribute("data-parent-creation");
        BACKEND.deleteCreationComment(cmid).then((res) => {
          if (res.error) return showToast(res.error);
          const parentC = getCreation(pid);
          if (parentC) parentC.comments = parentC.comments.filter((x) => x.id !== cmid);
          renderAll();
          openCreationModal(pid);
          showToast("Reply deleted.");
        });
        return;
      }

      const viewBtn = target.closest("[data-set-view]");
      if (viewBtn) {
        ui.viewMode = viewBtn.getAttribute("data-set-view");
        renderMainView();
        return;
      }

      const tblBtn = target.closest("[data-filter-table]");
      if (tblBtn) {
        const id = tblBtn.getAttribute("data-filter-table");
        ui.tableFilter = ui.tableFilter === id ? null : id;
        renderAll();
        return;
      }

      if (target.closest("[data-clear-filters]")) {
        ui.tableFilter = null;
        ui.searchQuery = "";
        document.getElementById("global-search").value = "";
        renderAll();
        return;
      }

      const intentBtn = target.closest("[data-intent-filter]");
      if (intentBtn) {
        ui.openToFilter = intentBtn.getAttribute("data-intent-filter");
        renderAll();
        return;
      }

      const pwaTabBtn = target.closest("[data-pwa-tab]");
      if (pwaTabBtn) {
        ui.pwaTab = pwaTabBtn.getAttribute("data-pwa-tab");
        if (ui.pwaTab === "shout") ui.unreadShouts = 0;
        renderPwaApp();
        return;
      }

      if (target.closest("[data-edit-bulletin]")) {
        openEditBulletinModal();
        return;
      }

      if (target.closest("[data-edit-jam]")) {
        openEditJamModal();
        return;
      }

      const openToolBtn = target.closest("[data-open-tool]");
      if (openToolBtn) {
        openToolModal(openToolBtn.getAttribute("data-open-tool"));
        return;
      }

      const loadHeavyBtn = target.closest("[data-load-heavy-embed]");
      if (loadHeavyBtn) {
        const url = loadHeavyBtn.getAttribute("data-load-heavy-embed");
        const box = document.getElementById("modal-demo-box");
        if (box && url) {
          box.innerHTML = `<iframe class="demo-live-iframe" src="${esc(url)}" title="Live game embed" sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups" allow="camera; microphone; fullscreen"></iframe>
            <div class="widget-toolbar">
              <span class="mono demo-thumb-host">${esc(formatDemoHost(url))}</span>
              <div class="widget-toolbar-btns">
                <a class="bevel-btn bevel-btn-sm bevel-btn-primary" style="text-decoration:none;white-space:nowrap;" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Full Tab &#8599;</a>
              </div>
            </div>`;
        }
        return;
      }

      const toolTabBtn = target.closest("[data-tool-tab]");
      if (toolTabBtn && !target.closest("#modal-root")) {
        ui.toolTab = toolTabBtn.getAttribute("data-tool-tab");
        renderMainView();
        return;
      }

      const bmBtn = target.closest("[data-toggle-bookmark]");
      if (bmBtn) {
        const cid = bmBtn.getAttribute("data-toggle-bookmark");
        const saved = toggleCreationBookmark(cid);
        bmBtn.textContent = saved ? "[Saved]" : "[Save]";
        bmBtn.classList.toggle("saved", saved);
        showToast(saved ? "Saved to your Studio Shelf!" : "Removed from Saved Shelf.");
        return;
      }

      const delDvBtn = target.closest("[data-del-devlog]");
      if (delDvBtn) {
        const cid = delDvBtn.getAttribute("data-devlog-creation");
        const idx = Number(delDvBtn.getAttribute("data-del-devlog"));
        if (Array.isArray(devlogsMap[cid])) {
          devlogsMap[cid].splice(idx, 1);
          saveJson(DEVLOGS_KEY, devlogsMap);
          openCreationModal(cid);
          showToast("Devlog entry deleted.");
        }
        return;
      }

      const pwaBuildsBtn = target.closest("[data-pwa-builds-filter]");
      if (pwaBuildsBtn) {
        ui.pwaBuildsFilter = pwaBuildsBtn.getAttribute("data-pwa-builds-filter");
        renderPwaApp();
        return;
      }

      if (target.closest("[data-pwa-clear-table]")) {
        ui.tableFilter = null;
        renderAll();
        return;
      }

      if (target.closest("[data-pwa-toggle-search]")) {
        ui.pwaSearchOpen = !ui.pwaSearchOpen;
        renderPwaApp();
        if (ui.pwaSearchOpen) {
          const inp = document.getElementById("pwa-search-input");
          if (inp) inp.focus();
        }
        return;
      }

      if (target.closest("[data-pwa-share]")) {
        openShareModal();
        return;
      }

      if (target.closest("[data-pwa-jump-jam]")) {
        ui.pwaTab = "builds";
        ui.pwaBuildsFilter = "jam14";
        renderPwaApp();
        return;
      }

      if (target.closest("[data-pwa-jump-graveyard]")) {
        ui.pwaTab = "builds";
        ui.pwaBuildsFilter = "graveyard";
        renderPwaApp();
        return;
      }

      if (target.id === "change-handle-btn") {
        openHandleModal();
        return;
      }

      const openAuthBtn = target.closest("[data-open-auth]");
      if (openAuthBtn) {
        openAuthModal(openAuthBtn.getAttribute("data-open-auth"));
        return;
      }

      if (target.closest("[data-edit-my-profile]")) {
        openProfileEditorModal();
        return;
      }

      if (target.closest("[data-sign-out]")) {
        BACKEND.signOut().then(() => {
          authUser = null;
          myMaker = null;
          state.activeHandle = "Guest";
          onboardingPromptShown = false;
          renderAll();
          showToast("Signed out.");
        });
        return;
      }

      const delShoutBtn = target.closest("[data-delete-shout]");
      if (delShoutBtn) {
        const sid = delShoutBtn.getAttribute("data-delete-shout");
        BACKEND.deleteShout(sid).then((res) => {
          if (res.error) return showToast(res.error);
          removeLiveShout(sid);
          renderAll();
          showToast("Shout deleted.");
        });
        return;
      }

      const toggleFeaturedBtn = target.closest("[data-toggle-featured]");
      if (toggleFeaturedBtn) {
        const cid = toggleFeaturedBtn.getAttribute("data-toggle-featured");
        const c = getCreation(cid);
        if (!c) return;
        const nextVal = !c.featured;
        BACKEND.setCreationFeatured(cid, nextVal).then((res) => {
          if (res.error) return showToast(res.error);
          if (nextVal) liveCreations.forEach((x) => { x.featured = x.id === cid; });
          else c.featured = false;
          renderAll();
          openCreationModal(cid);
          showToast(nextVal ? "Featured in Spotlight!" : "Removed from Spotlight.");
        });
        return;
      }

      const togglePinBtn = target.closest("[data-toggle-pin]");
      if (togglePinBtn) {
        const tid = togglePinBtn.getAttribute("data-toggle-pin");
        const t = getThread(tid);
        if (!t) return;
        const nextVal = !t.pinned;
        BACKEND.setThreadPinned(tid, nextVal).then((res) => {
          if (res.error) return showToast(res.error);
          t.pinned = nextVal;
          liveThreads.sort((a, b) => Number(b.pinned) - Number(a.pinned));
          renderAll();
          openThreadModal(tid);
          showToast(nextVal ? "Thread pinned!" : "Thread unpinned.");
        });
        return;
      }

      const delThreadBtn = target.closest("[data-delete-thread]");
      if (delThreadBtn) {
        const tid = delThreadBtn.getAttribute("data-delete-thread");
        if (!window.confirm("Delete this thread permanently?")) return;
        BACKEND.deleteThread(tid).then((res) => {
          if (res.error) return showToast(res.error);
          liveThreads = liveThreads.filter((x) => x.id !== tid);
          closeModal();
          renderAll();
          showToast("Thread deleted.");
        });
        return;
      }

      const delPostBtn = target.closest("[data-delete-thread-post]");
      if (delPostBtn) {
        const pid = delPostBtn.getAttribute("data-delete-thread-post");
        const tid = delPostBtn.getAttribute("data-parent-thread");
        BACKEND.deleteThreadPost(pid).then((res) => {
          if (res.error) return showToast(res.error);
          const t = getThread(tid);
          if (t) t.posts = t.posts.filter((x) => x.id !== pid);
          renderAll();
          openThreadModal(tid);
          showToast("Post deleted.");
        });
        return;
      }

      const delGbBtn = target.closest("[data-delete-guestbook]");
      if (delGbBtn) {
        const gid = delGbBtn.getAttribute("data-delete-guestbook");
        const mid = delGbBtn.getAttribute("data-target-maker");
        BACKEND.deleteGuestbookNote(gid).then((res) => {
          if (res.error) return showToast(res.error);
          if (liveGuestbooks[mid]) {
            liveGuestbooks[mid] = liveGuestbooks[mid].filter((x) => x.id !== gid);
          }
          renderAll();
          openMakerModal(mid);
          showToast("Guestbook note deleted.");
        });
        return;
      }

      if (target.closest("[data-new-thread]")) {
        openNewThreadModal();
      }
    });

    // Escape closes modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !document.getElementById("modal-root").hidden) {
        closeModal();
      }
    });
  }

  function startClock() {
    const el = document.getElementById("live-clock");
    const pwaClock = document.getElementById("pwa-status-clock");
    function tick() {
      const now = new Date().toTimeString();
      if (el) el.textContent = now.slice(0, 8);
      if (pwaClock) pwaClock.textContent = now.slice(0, 5);
    }
    tick();
    setInterval(tick, 1000);
  }

  function registerPwaHooks() {
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
    });
    window.addEventListener("appinstalled", () => {
      isInstalled = true;
      deferredInstallPrompt = null;
      showToast("NewDevs installed as app!");
    });
    window.addEventListener("online", () => {
      ui.online = true;
      if (ui.pwaMode) renderPwaApp();
    });
    window.addEventListener("offline", () => {
      ui.online = false;
      if (ui.pwaMode) renderPwaApp();
    });
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("./sw.js")
          .then((reg) => {
            swStatus = reg.active ? "Active" : "Installing";
            navigator.serviceWorker.ready.then(() => {
              swStatus = "Active";
            });
          })
          .catch(() => {
            swStatus = "Unavailable";
          });
      });
    }
  }

  /* ---------- Init ---------- */
  bindEvents();
  startClock();
  registerPwaHooks();
  renderAll();
  if (isLiveBackend) {
    BACKEND.testConnection().then(async (res) => {
      dbStatus = res;
      if (res.ok) {
        await Promise.all([
          refreshLiveMakers(),
          refreshLiveShouts(),
          refreshLiveCreations(),
          refreshLiveThreads(),
          refreshLiveGuestbooks(),
          (BACKEND.fetchClubSettings
            ? BACKEND.fetchClubSettings().then((sRes) => {
                if (sRes && sRes.settings) {
                  if (sRes.settings.bulletin) clubSettings.bulletin = Object.assign({}, DEFAULT_CLUB_SETTINGS.bulletin, sRes.settings.bulletin);
                  if (sRes.settings.jam) clubSettings.jam = Object.assign({}, DEFAULT_CLUB_SETTINGS.jam, sRes.settings.jam);
                  saveClubSettingsLocal();
                }
              })
            : Promise.resolve())
        ]);
        renderAll();
        BACKEND.subscribeShouts(
          (newShout) => {
            appendLiveShout(newShout);
            if (ui.pwaMode && ui.pwaTab !== "shout" && (!authUser || newShout.makerId !== authUser.id)) {
              ui.unreadShouts = (ui.unreadShouts || 0) + 1;
            }
            renderAll();
          },
          (deletedId) => {
            removeLiveShout(deletedId);
            renderAll();
          }
        );
        BACKEND.startPresence(buildPresencePayload(), (p) => {
          livePresence = p;
          renderChrome();
          if (ui.pwaMode && (ui.pwaTab === "shout" || ui.pwaTab === "lobby" || ui.pwaTab === "makers")) {
            renderPwaApp();
          }
        });
      }
    });
    BACKEND.getSession().then((session) => syncAuthSession(session));
    BACKEND.onAuthStateChange((_event, session) => {
      syncAuthSession(session);
    });
  }
  if (urlParams.get("action") === "share") {
    openShareModal();
  }
})();
