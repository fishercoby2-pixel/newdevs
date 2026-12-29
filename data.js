/* ==========================================================================
   NewDevs — Seed Data (Classic Monochrome + Steel Blue Indie Previews)
   ========================================================================== */

(function () {
  const svgWrap = (inner) =>
    `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">${inner}</svg>`;

  const PREVIEWS = {
    pixelRain: svgWrap(`
      <rect width="280" height="150" fill="#1b1d21"/>
      <rect x="0" y="132" width="280" height="18" fill="#2b2e34"/>
      <line x1="0" y1="132" x2="280" y2="132" stroke="#52555d" stroke-width="1"/>
      <rect x="18" y="14" width="3" height="14" fill="#6b91c9"/>
      <rect x="34" y="42" width="3" height="18" fill="#88a4cc"/>
      <rect x="58" y="8" width="3" height="16" fill="#4f6d99"/>
      <rect x="74" y="64" width="3" height="22" fill="#d7e2f0"/>
      <rect x="96" y="28" width="3" height="16" fill="#6b91c9"/>
      <rect x="122" y="52" width="3" height="20" fill="#88a4cc"/>
      <rect x="148" y="18" width="3" height="14" fill="#4f6d99"/>
      <rect x="166" y="72" width="3" height="24" fill="#d7e2f0"/>
      <rect x="190" y="34" width="3" height="18" fill="#6b91c9"/>
      <rect x="214" y="10" width="3" height="14" fill="#88a4cc"/>
      <rect x="236" y="54" width="3" height="20" fill="#6b91c9"/>
      <rect x="256" y="26" width="3" height="16" fill="#4f6d99"/>
      <rect x="70" y="128" width="12" height="4" fill="#88a4cc"/>
      <rect x="162" y="128" width="14" height="4" fill="#6b91c9"/>
      <rect x="86" y="96" width="108" height="28" fill="#2b2e34" stroke="#8a887f"/>
      <text x="140" y="114" fill="#f2f1ec" font-family="Courier New, monospace" font-size="11" text-anchor="middle">PIXEL RAIN PAD</text>
    `),

    crtTimer: svgWrap(`
      <rect width="280" height="150" fill="#eeece4"/>
      <rect x="34" y="18" width="212" height="114" fill="#2b2e34" stroke="#1b1d21" stroke-width="2"/>
      <rect x="48" y="30" width="184" height="82" fill="#1b1d21" stroke="#52555d"/>
      <line x1="48" y1="42" x2="232" y2="42" stroke="#262930"/>
      <line x1="48" y1="54" x2="232" y2="54" stroke="#262930"/>
      <line x1="48" y1="66" x2="232" y2="66" stroke="#262930"/>
      <line x1="48" y1="78" x2="232" y2="78" stroke="#262930"/>
      <line x1="48" y1="90" x2="232" y2="90" stroke="#262930"/>
      <line x1="48" y1="102" x2="232" y2="102" stroke="#262930"/>
      <text x="140" y="52" fill="#88a4cc" font-family="Courier New, monospace" font-size="10" text-anchor="middle">FOCUS SESSION</text>
      <text x="140" y="88" fill="#f2f1ec" font-family="Courier New, monospace" font-size="34" font-weight="bold" text-anchor="middle">25:00</text>
      <rect x="198" y="118" width="16" height="6" fill="#6b91c9"/>
      <rect x="218" y="118" width="12" height="6" fill="#8a887f"/>
      <rect x="48" y="119" width="60" height="4" fill="#52555d"/>
    `),

    cassette: svgWrap(`
      <rect width="280" height="150" fill="#e3e0d6"/>
      <rect x="40" y="24" width="200" height="102" fill="#f9f8f4" stroke="#1b1d21" stroke-width="2"/>
      <rect x="50" y="34" width="180" height="46" fill="#eeece4" stroke="#8a887f"/>
      <rect x="50" y="34" width="180" height="11" fill="#1d4b8f"/>
      <text x="58" y="43" fill="#ffffff" font-family="Courier New, monospace" font-size="8">SIDE A // LATE NIGHT VIBE</text>
      <rect x="74" y="56" width="132" height="18" fill="#2b2e34"/>
      <circle cx="96" cy="65" r="7" fill="#f9f8f4" stroke="#52555d"/>
      <circle cx="184" cy="65" r="7" fill="#f9f8f4" stroke="#52555d"/>
      <rect x="116" y="61" width="48" height="8" fill="#52555d"/>
      <rect x="64" y="92" width="152" height="24" fill="#d8d6ce" stroke="#8a887f"/>
      <rect x="86" y="102" width="8" height="8" fill="#2b2e34"/>
      <rect x="186" y="102" width="8" height="8" fill="#2b2e34"/>
      <line x1="112" y1="106" x2="168" y2="106" stroke="#52555d" stroke-width="2"/>
    `),

    asciiDungeon: svgWrap(`
      <rect width="280" height="150" fill="#1b1d21"/>
      <rect x="12" y="10" width="256" height="130" fill="#1b1d21" stroke="#8a887f"/>
      <text x="24" y="30" fill="#9ea2ab" font-family="Courier New, monospace" font-size="11">############..########</text>
      <text x="24" y="45" fill="#9ea2ab" font-family="Courier New, monospace" font-size="11">#..........#..#......#</text>
      <text x="24" y="60" fill="#d7e2f0" font-family="Courier New, monospace" font-size="11">#...<tspan fill="#6b91c9">@</tspan>......####..g...#</text>
      <text x="24" y="75" fill="#9ea2ab" font-family="Courier New, monospace" font-size="11">#..........+..+......#</text>
      <text x="24" y="90" fill="#9ea2ab" font-family="Courier New, monospace" font-size="11">#####+######..#...*..#</text>
      <text x="24" y="105" fill="#9ea2ab" font-family="Courier New, monospace" font-size="11">    #.........#......#</text>
      <text x="24" y="120" fill="#9ea2ab" font-family="Courier New, monospace" font-size="11">    ##################</text>
    `),

    noiseMixer: svgWrap(`
      <rect width="280" height="150" fill="#eeece4"/>
      <rect x="18" y="16" width="244" height="118" fill="#f9f8f4" stroke="#2b2e34" stroke-width="2"/>
      <rect x="18" y="16" width="244" height="18" fill="#2b2e34"/>
      <text x="26" y="28" fill="#f2f1ec" font-family="Courier New, monospace" font-size="9">NOISE_MIXER.HTML</text>
      <g font-family="Courier New, monospace" font-size="9" fill="#52555d" text-anchor="middle">
        <line x1="60" y1="48" x2="60" y2="108" stroke="#8a887f" stroke-width="2"/>
        <rect x="48" y="62" width="24" height="10" fill="#1d4b8f" stroke="#1b1d21"/>
        <text x="60" y="124">RAIN</text>

        <line x1="112" y1="48" x2="112" y2="108" stroke="#8a887f" stroke-width="2"/>
        <rect x="100" y="84" width="24" height="10" fill="#2b2e34" stroke="#1b1d21"/>
        <text x="112" y="124">FAN</text>

        <line x1="164" y1="48" x2="164" y2="108" stroke="#8a887f" stroke-width="2"/>
        <rect x="152" y="54" width="24" height="10" fill="#1d4b8f" stroke="#1b1d21"/>
        <text x="164" y="124">VINYL</text>

        <line x1="216" y1="48" x2="216" y2="108" stroke="#8a887f" stroke-width="2"/>
        <rect x="204" y="74" width="24" height="10" fill="#52555d" stroke="#1b1d21"/>
        <text x="216" y="124">CAFE</text>
      </g>
    `),

    zinePrinter: svgWrap(`
      <rect width="280" height="150" fill="#d8d6ce"/>
      <rect x="34" y="20" width="212" height="110" fill="#ffffff" stroke="#1b1d21" stroke-width="1.5"/>
      <line x1="34" y1="75" x2="246" y2="75" stroke="#8a887f" stroke-dasharray="4 3"/>
      <line x1="87" y1="20" x2="87" y2="130" stroke="#8a887f" stroke-dasharray="4 3"/>
      <line x1="140" y1="20" x2="140" y2="130" stroke="#8a887f" stroke-dasharray="4 3"/>
      <line x1="193" y1="20" x2="193" y2="130" stroke="#8a887f" stroke-dasharray="4 3"/>
      <line x1="87" y1="75" x2="193" y2="75" stroke="#1d4b8f" stroke-width="2"/>
      <g font-family="Courier New, monospace" font-size="10" fill="#52555d" text-anchor="middle">
        <text x="60" y="51">p.5</text><text x="113" y="51">p.4</text><text x="166" y="51">p.3</text><text x="219" y="51">p.2</text>
        <text x="60" y="106">p.6</text><text x="113" y="106">p.7</text><text x="166" y="106">p.8</text><text x="219" y="106" fill="#1d4b8f" font-weight="bold">COVER</text>
      </g>
    `),

    rainClockRemix: svgWrap(`
      <rect width="280" height="150" fill="#1b1d21"/>
      <rect x="24" y="14" width="3" height="18" fill="#4f6d99"/>
      <rect x="64" y="34" width="3" height="16" fill="#6b91c9"/>
      <rect x="210" y="18" width="3" height="20" fill="#6b91c9"/>
      <rect x="248" y="42" width="3" height="14" fill="#4f6d99"/>
      <rect x="68" y="46" width="144" height="58" fill="#2b2e34" stroke="#88a4cc"/>
      <text x="140" y="66" fill="#88a4cc" font-family="Courier New, monospace" font-size="9" text-anchor="middle">REMIX // RAIN + CLOCK</text>
      <text x="140" y="92" fill="#f2f1ec" font-family="Courier New, monospace" font-size="24" font-weight="bold" text-anchor="middle">08:42</text>
      <line x1="0" y1="130" x2="280" y2="130" stroke="#52555d"/>
    `),

    genericSketch: svgWrap(`
      <rect width="280" height="150" fill="#eeece4"/>
      <rect x="18" y="18" width="244" height="114" fill="#f9f8f4" stroke="#8a887f"/>
      <rect x="30" y="30" width="90" height="56" fill="#d8d6ce" stroke="#52555d"/>
      <line x1="136" y1="36" x2="246" y2="36" stroke="#2b2e34" stroke-width="3"/>
      <line x1="136" y1="52" x2="230" y2="52" stroke="#8a887f" stroke-width="2"/>
      <line x1="136" y1="64" x2="210" y2="64" stroke="#8a887f" stroke-width="2"/>
      <line x1="136" y1="76" x2="238" y2="76" stroke="#8a887f" stroke-width="2"/>
      <rect x="30" y="98" width="220" height="20" fill="#e3e0d6" stroke="#8a887f"/>
      <text x="140" y="112" fill="#1d4b8f" font-family="Courier New, monospace" font-size="10" text-anchor="middle">[ NEWDEVS MEMBER BUILD ]</text>
    `)
  };

  window.NEWDEVS_GENERIC_SVG = PREVIEWS.genericSketch;

  window.NEWDEVS_TABLES = [
    { id: "tiny-games", label: "#tiny-games", desc: "Micro-games, toys, and playful canvas experiments." },
    { id: "weird-tools", label: "#weird-tools", desc: "1-page daily utilities and oddly specific helpers." },
    { id: "ui-craft", label: "#ui-craft", desc: "Nostalgic web styling, layout notes, and feel tweaks." },
    { id: "wip-kitchen", label: "#wip-kitchen", desc: "Half-baked builds looking for honest ideas or pairing." },
    { id: "prompt-notes", label: "#prompt-notes", desc: "Happy accidents, steering tricks, and vibe breakdowns." }
  ];

  window.NEWDEVS_SEED = {
    activeHandle: "Guest",
    makers: [
      {
        id: "maya_k",
        handle: "maya_k",
        online: true,
        openTo: "down to jam",
        joined: "Jan 2026",
        bio: "Building tiny rainy-day toys and cozy browser utilities. Huge fan of 1-file HTML tools that still feel warm.",
        favoriteStack: "Vanilla JS, Canvas2D, tiny CSS bevels",
        color: "#1d4b8f",
        pattern: [1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1],
        guestbook: [
          { author: "pixel_d", time: "2d ago", text: "Pixel Rain Pad literally lives open on my second monitor while I sketch. Nice touch!" },
          { author: "suki_lab", time: "5d ago", text: "Welcome to the ring! Your minimal color palettes always hit." }
        ]
      },
      {
        id: "pixel_d",
        handle: "pixel_d",
        online: true,
        openTo: "swapping feedback",
        joined: "Jan 2026",
        bio: "Obsessed with classic desk clocks, ASCII dungeons, and interfaces that look like real hardware.",
        favoriteStack: "Single-file HTML, SVG, WebAudio",
        color: "#2b2e34",
        pattern: [0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1],
        guestbook: [
          { author: "maya_k", time: "1d ago", text: "The CRT Desk Ticker actually got me through three hours of cleaning up CSS yesterday." }
        ]
      },
      {
        id: "ren_v",
        handle: "ren_v",
        online: true,
        openTo: "co-building",
        joined: "Feb 2026",
        bio: "Zine maker learning to vibe-code printable tools and playful music sorters. Always down to pair on weird ideas.",
        favoriteStack: "HTML print CSS, JS, Markdown",
        color: "#3b5e43",
        pattern: [1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 0],
        guestbook: [
          { author: "tomas_b", time: "3d ago", text: "Printed a 4-page coffee zine with your tool and handed it to my neighbor. 10/10." }
        ]
      },
      {
        id: "tomas_b",
        handle: "tomas_b",
        online: true,
        openTo: "just vibing",
        joined: "Feb 2026",
        bio: "Late-night tinkerer remixing other folks' prototypes until they accidentally turn into desktop widgets.",
        favoriteStack: "Canvas2D, LocalStorage, CSS Grid",
        color: "#4c3a75",
        pattern: [1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0],
        guestbook: []
      },
      {
        id: "suki_lab",
        handle: "suki_lab",
        online: false,
        openTo: "swapping feedback",
        joined: "Mar 2026",
        bio: "Ambient sound nerds welcome. Making calm zero-bloat focus tools for tired brains.",
        favoriteStack: "WebAudio API, minimal DOM",
        color: "#5c4a38",
        pattern: [0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1],
        guestbook: [
          { author: "ren_v", time: "4d ago", text: "Please finish the Pocket Noise Mixer vinyl crackle slider, I need it!" }
        ]
      },
      {
        id: "dev_ghost",
        handle: "dev_ghost",
        online: false,
        openTo: "down to jam",
        joined: "Mar 2026",
        bio: "Lurking in the Think Tank tables, posting ASCII maps, and cheering on everyone's messy first drafts.",
        favoriteStack: "Plain JS, monospace grids",
        color: "#3f4f63",
        pattern: [1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0],
        guestbook: []
      }
    ],

    creations: [
      {
        id: "c_pixel_rain",
        title: "Pixel Rain Pad",
        makerId: "maya_k",
        stage: "shipped",
        playable: true,
        widgetType: "pixel-rain",
        remixable: true,
        remixedFrom: null,
        table: "tiny-games",
        vibeTags: ["cozy", "eye-candy", "canvas"],
        jamId: null,
        featured: true,
        createdAt: "2h ago",
        spark: "I wanted a quiet little canvas to drag my cursor across between builds—click or drag anywhere on the pad to seed falling monochrome rain.",
        howVibed: {
          tools: "Vanilla JS + Canvas2D + 2 quick steering passes",
          timeSpent: "40 mins",
          happyAccident: "Forgot to clear the old trails cleanly on pass #1 and realized the faint ghost streaks felt way more nostalgic than sharp pixels.",
          lookingFor: "Just vibes (or remix it with thunder/clocks!)"
        },
        svgPreview: PREVIEWS.pixelRain,
        reactions: { sparked: 6, greatFeel: 9, cleverTrick: 3, wouldUse: 5 },
        comments: [
          { id: "cm1", author: "pixel_d", time: "1h ago", text: "The faint pixel bounce at the bottom edge is so good. Gonna keep this open." },
          { id: "cm2", author: "tomas_b", time: "42m ago", text: "Mind if I remix this into a tiny window clock? Toggle said remixable so I took it as a yes!" }
        ]
      },
      {
        id: "c_crt_timer",
        title: "CRT Desk Ticker",
        makerId: "pixel_d",
        stage: "shipped",
        playable: true,
        widgetType: "crt-timer",
        remixable: true,
        remixedFrom: null,
        table: "weird-tools",
        vibeTags: ["utility", "retro", "focus"],
        jamId: "jam14",
        featured: false,
        createdAt: "6h ago",
        spark: "Every Pomodoro app I tried had popups, streaks, and accounts. I just wanted a chunky CRT countdown box sitting calmly in a tab.",
        howVibed: {
          tools: "HTML/CSS/JS + 3 iterations on scanline spacing",
          timeSpent: "55 mins",
          happyAccident: "Muted the glow completely and went flat cream-on-charcoal—way easier on the eyes for 2 hours straight.",
          lookingFor: "Ideas for v2 (tiny beep sound?)"
        },
        svgPreview: PREVIEWS.crtTimer,
        reactions: { sparked: 4, greatFeel: 7, cleverTrick: 2, wouldUse: 11 },
        comments: [
          { id: "cm3", author: "suki_lab", time: "4h ago", text: "A super soft 1980s wrist-watch chirp when it hits 00:00 would be chef's kiss." }
        ]
      },
      {
        id: "c_rain_clock",
        title: "Rainy Corner Clock",
        makerId: "tomas_b",
        stage: "wip",
        playable: false,
        widgetType: null,
        remixable: true,
        remixedFrom: "c_pixel_rain",
        table: "ui-craft",
        vibeTags: ["remix", "cozy", "widget"],
        jamId: "jam14",
        featured: false,
        createdAt: "9h ago",
        spark: "Remixed maya_k's Pixel Rain Pad into a low-contrast desk clock overlay so I stop checking my phone while coding.",
        howVibed: {
          tools: "Forked Pixel Rain Pad + monospace clock layer",
          timeSpent: "30 mins",
          happyAccident: "Making the rain run behind the clock border made it feel like staring out a bus window.",
          lookingFor: "Roast my UX / spacing"
        },
        svgPreview: PREVIEWS.rainClockRemix,
        reactions: { sparked: 5, greatFeel: 4, cleverTrick: 4, wouldUse: 6 },
        comments: [
          { id: "cm4", author: "maya_k", time: "7h ago", text: "Love seeing this lineage! Maybe let the user dim the digits at night?" }
        ]
      },
      {
        id: "c_cassette_sorter",
        title: "Cassette Mixtape Sorter",
        makerId: "ren_v",
        stage: "wip",
        playable: false,
        widgetType: null,
        remixable: true,
        remixedFrom: null,
        table: "wip-kitchen",
        vibeTags: ["music", "zine", "wip"],
        jamId: null,
        featured: false,
        createdAt: "1d ago",
        spark: "Paste a pile of song titles and split them into Side A / Side B 45-minute cassette tracklists with printable J-card text.",
        howVibed: {
          tools: "Plain JS + CSS print stylesheet",
          timeSpent: "1h 20m",
          happyAccident: "Started as a plain table, then accidentally styled it like a TDK label and now I can't go back.",
          lookingFor: "Want a co-builder for drag-and-drop"
        },
        svgPreview: PREVIEWS.cassette,
        reactions: { sparked: 8, greatFeel: 6, cleverTrick: 5, wouldUse: 4 },
        comments: [
          { id: "cm5", author: "tomas_b", time: "18h ago", text: "I'm down to help wire up the drag-and-drop reordering this weekend." }
        ]
      },
      {
        id: "c_ascii_dungeon",
        title: "ASCII Dungeon Sketcher",
        makerId: "dev_ghost",
        stage: "shipped",
        playable: false,
        widgetType: null,
        remixable: true,
        remixedFrom: null,
        table: "tiny-games",
        vibeTags: ["ascii", "roguelike", "tool"],
        jamId: null,
        featured: false,
        createdAt: "2d ago",
        spark: "Paint rooms, corridors, doors (+), and goblins (g) with a click, then copy the clean text block straight into your notes or game.",
        howVibed: {
          tools: "Zero dependencies, 22x14 array grid",
          timeSpent: "1h 10m",
          happyAccident: "Added a one-click 'auto-wall' brush that makes sketching caves feel absurdly satisfying.",
          lookingFor: "Ideas for v2"
        },
        svgPreview: PREVIEWS.asciiDungeon,
        reactions: { sparked: 7, greatFeel: 5, cleverTrick: 9, wouldUse: 6 },
        comments: []
      },
      {
        id: "c_noise_mixer",
        title: "Pocket Noise Mixer",
        makerId: "suki_lab",
        stage: "wip",
        playable: false,
        widgetType: null,
        remixable: false,
        remixedFrom: null,
        table: "weird-tools",
        vibeTags: ["audio", "calm", "jam14"],
        jamId: "jam14",
        featured: false,
        createdAt: "2d ago",
        spark: "Four vertical faders—rain, box fan, vinyl hiss, distant cafe—generated purely with WebAudio noise buffers. Zero MP3s.",
        howVibed: {
          tools: "WebAudio API + vanilla range sliders",
          timeSpent: "1h 45m",
          happyAccident: "A slightly sloppy low-pass filter on the fan channel ended up sounding like an old window AC unit.",
          lookingFor: "Roast my slider feel / mobile taps"
        },
        svgPreview: PREVIEWS.noiseMixer,
        reactions: { sparked: 6, greatFeel: 8, cleverTrick: 7, wouldUse: 12 },
        comments: [
          { id: "cm6", author: "pixel_d", time: "1d ago", text: "Need to pair this with CRT Desk Ticker in one tab." }
        ]
      },
      {
        id: "c_zine_printer",
        title: "Zine Fold Printer",
        makerId: "ren_v",
        stage: "shipped",
        playable: false,
        widgetType: null,
        remixable: true,
        remixedFrom: null,
        table: "prompt-notes",
        vibeTags: ["print", "markdown", "indie-web"],
        jamId: null,
        featured: false,
        createdAt: "4d ago",
        spark: "Type 8 tiny markdown cards and print them rotated onto one US Letter sheet—one scissor cut folds into a pocket zine.",
        howVibed: {
          tools: "HTML print CSS + rotation transforms",
          timeSpent: "2h",
          happyAccident: "Printed pages 2-5 upside down twice before finally writing a tiny visual fold map right on the screen.",
          lookingFor: "Show me what you printed!"
        },
        svgPreview: PREVIEWS.zinePrinter,
        reactions: { sparked: 10, greatFeel: 5, cleverTrick: 8, wouldUse: 7 },
        comments: []
      }
    ],

    threads: [
      {
        id: "t1",
        title: "How do you keep a project feeling 'yours' when prototyping fast?",
        authorId: "maya_k",
        table: "prompt-notes",
        pinned: true,
        views: 142,
        lastActive: "35m ago",
        posts: [
          {
            authorId: "maya_k",
            time: "1d ago",
            text: "When you can spin up a working v1 in 20 minutes, it's super easy to end up with something that works fine but has zero soul.\n\nWhat small habits keep your builds feeling handmade? For me it's always picking 2-3 strict colors early and naming every button like a human."
          },
          {
            authorId: "pixel_d",
            time: "21h ago",
            text: "Throwing away the first layout helps a ton. Once the logic works, I strip all the card shadows and build it like a piece of physical hardware or a 2003 forum."
          },
          {
            authorId: "ren_v",
            time: "35m ago",
            text: "For me it's tiny imperfections—leaving a little note about why I made the thing, or drawing one crude SVG icon myself instead of letting everything look uniformly glossy."
          }
        ]
      },
      {
        id: "t2",
        title: "Weekend Jam #14 Check-In: What tiny utility are you building?",
        authorId: "pixel_d",
        table: "wip-kitchen",
        pinned: true,
        views: 118,
        lastActive: "1h ago",
        posts: [
          {
            authorId: "pixel_d",
            time: "2d ago",
            text: "Theme is 'Tiny Daily Utilities' — anything 1-page you'd honestly keep pinned in a browser tab. Drop your half-baked idea below even if it's still just a sketch!"
          },
          {
            authorId: "suki_lab",
            time: "1d ago",
            text: "I'm working on Pocket Noise Mixer! Zero audio files, just 4 noise generators so my laptop fan stops annoying me."
          },
          {
            authorId: "tomas_b",
            time: "1h ago",
            text: "Remixing maya_k's rain canvas into a calm corner clock. Might add a tiny note pad line at the bottom."
          }
        ]
      },
      {
        id: "t3",
        title: "Best ways to break out of generic-looking web templates?",
        authorId: "ren_v",
        table: "ui-craft",
        pinned: false,
        views: 96,
        lastActive: "3h ago",
        posts: [
          {
            authorId: "ren_v",
            time: "3d ago",
            text: "I'm tired of seeing the exact same rounded white cards and giant empty hero sections everywhere. What classic web patterns do you still love using?"
          },
          {
            authorId: "maya_k",
            time: "2d ago",
            text: "Folder tabs, real 1px borders, dense sidebars with a shoutbox, and monospace bracket tags like [WIP]. It instantly feels like a clubhouse instead of a landing page."
          },
          {
            authorId: "dev_ghost",
            time: "3h ago",
            text: "Tables! Seriously, a well-aligned zebra-striped forum table lets your eyes scan 10 threads in one second."
          }
        ]
      },
      {
        id: "t4",
        title: "Share a happy accident that became your favorite feature",
        authorId: "tomas_b",
        table: "prompt-notes",
        pinned: false,
        views: 84,
        lastActive: "6h ago",
        posts: [
          {
            authorId: "tomas_b",
            time: "4d ago",
            text: "Sometimes a tiny bug or weird default looks better than the original plan. What's a happy accident from one of your recent builds?"
          },
          {
            authorId: "suki_lab",
            time: "6h ago",
            text: "My WebAudio box-fan filter had the wrong cutoff math and wound up sounding like a warm rainy-night AC unit. Kept it untouched."
          }
        ]
      },
      {
        id: "t5",
        title: "Tiny 1-page games worth remixing this month",
        authorId: "dev_ghost",
        table: "tiny-games",
        pinned: false,
        views: 71,
        lastActive: "1d ago",
        posts: [
          {
            authorId: "dev_ghost",
            time: "5d ago",
            text: "Drop links or ideas for small single-screen toys—falling sand, pixel pads, text mazes, weird clocks—that make great remix starters."
          },
          {
            authorId: "maya_k",
            time: "1d ago",
            text: "Pixel Rain Pad is tagged [REMIXABLE] — would love to see someone add tiny umbrella blocks the raindrops bounce off!"
          }
        ]
      }
    ],

    shouts: [
      { id: "sh1", author: "maya_k", time: "08:12", text: "good morning NewDevs! testing the baseline layout today." },
      { id: "sh2", author: "pixel_d", time: "08:15", text: "that boxed container + bevel button feel hits right." },
      { id: "sh3", author: "ren_v", time: "08:21", text: "anyone wanna co-build drag/drop for the cassette sorter?" },
      { id: "sh4", author: "tomas_b", time: "08:30", text: "just dropped a rainy clock remix of Pixel Rain Pad!" },
      { id: "sh5", author: "suki_lab", time: "08:39", text: "coffee poured. entering Weekend Jam #14 tonight." }
    ],

    reacted: {}
  };
})();
