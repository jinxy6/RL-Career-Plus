(function () {
  'use strict';
  if (window.__cpPlayerLifeUI) return;
  window.__cpPlayerLifeUI = true;

  let subTab = 'grind'; // 'shop' | 'grind' | 'chem' | 'path' | 'press' | 'legacy'
  let shopCat = 'all';
  let pathRegion = 'ALL';
  let pathSearch = '';
  let pathChanging = false;
  let pathPreviewId = null;
  let feerOppId = '';
  let feerBestOf = 5;
  let show2v2OppId = '';
  let show2v2PartnerId = '';
  let showTop25Goat = false;
  let launchingLive = false;

  const RL6MANS_SVG = `<svg viewBox="0 0 64 72" width="44" height="50" style="flex:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.55))">
    <defs>
      <linearGradient id="plf6g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#090f1a"/>
      </linearGradient>
    </defs>
    <path d="M32 3 L58 11 L58 38 C58 54 45 64 32 69 C19 64 6 54 6 38 L6 11 Z" fill="url(#plf6g)" stroke="#e2e8f0" stroke-width="3"/>
    <path d="M32 7 L54 14 L54 37 C54 50 43 59 32 64 C21 59 10 50 10 37 L10 14 Z" fill="none" stroke="#38bdf8" stroke-width="1.2" opacity=".6"/>
    <text x="32" y="29" text-anchor="middle" fill="#ffffff" font-family="Impact,Segoe UI,sans-serif" font-size="22" font-weight="900">6</text>
    <text x="32" y="38" text-anchor="middle" fill="#cbd5e1" font-family="Segoe UI,sans-serif" font-size="8.5" font-weight="900" letter-spacing="1">MANS</text>
    <path d="M4 41 L60 41 L56 50 L8 50 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1"/>
    <text x="32" y="47.5" text-anchor="middle" fill="#ffffff" font-family="Segoe UI,sans-serif" font-size="6.4" font-weight="900" letter-spacing=".7">ROCKET LEAGUE</text>
    <circle cx="32" cy="57" r="6" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4"/>
    <path d="M28 57 L36 57 M32 53 L32 61" stroke="#0f172a" stroke-width="1.2"/>
  </svg>`;

  function rl6mansSideSvg(side, w = 56, h = 64) {
    const isBlue = side !== 'orange';
    const gid = isBlue ? 'plf6b' : 'plf6o';
    const topCol = isBlue ? '#1d4ed8' : '#f97316';
    const botCol = isBlue ? '#0a1633' : '#7c2d12';
    const accent = isBlue ? '#38bdf8' : '#fdba74';
    const ribbon = isBlue ? '#1e40af' : '#ea580c';
    const rTxt = isBlue ? 'BLUE TEAM' : 'ORANGE TEAM';
    return `<svg viewBox="0 0 64 72" width="${w}" height="${h}" style="flex:none;filter:drop-shadow(0 4px 12px rgba(0,0,0,.6))">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${topCol}"/><stop offset="100%" stop-color="${botCol}"/></linearGradient></defs>
      <path d="M32 3 L58 11 L58 38 C58 54 45 64 32 69 C19 64 6 54 6 38 L6 11 Z" fill="url(#${gid})" stroke="#f8fafc" stroke-width="3"/>
      <path d="M32 7 L54 14 L54 37 C54 50 43 59 32 64 C21 59 10 50 10 37 L10 14 Z" fill="none" stroke="${accent}" stroke-width="1.3" opacity=".85"/>
      <text x="32" y="29" text-anchor="middle" fill="#ffffff" font-family="Impact,Segoe UI,sans-serif" font-size="22" font-weight="900">6</text>
      <text x="32" y="38" text-anchor="middle" fill="#e2e8f0" font-family="Segoe UI,sans-serif" font-size="8" font-weight="900" letter-spacing="1">MANS</text>
      <path d="M4 41 L60 41 L56 50 L8 50 Z" fill="${ribbon}" stroke="#0f172a" stroke-width="1"/>
      <text x="32" y="47.5" text-anchor="middle" fill="#ffffff" font-family="Segoe UI,sans-serif" font-size="5.8" font-weight="900" letter-spacing=".6">${rTxt}</text>
      <circle cx="32" cy="57" r="5.6" fill="#f8fafc" stroke="#0f172a" stroke-width="1.3"/>
      <path d="M28 57 L36 57 M32 53 L32 61" stroke="#0f172a" stroke-width="1.1"/>
    </svg>`;
  }

  const st = document.createElement('style');
  st.textContent = `
    .plf-scroll{
      width:100%;height:calc(100vh - 64px);max-height:100%;overflow-y:auto;overflow-x:hidden;
      padding:16px 22px 64px;box-sizing:border-box;
      scrollbar-width:thin;scrollbar-color:rgba(56,226,255,.55) rgba(8,14,24,.45)}
    .plf-scroll::-webkit-scrollbar{width:8px}
    .plf-scroll::-webkit-scrollbar-track{background:rgba(8,14,24,.45);border-radius:6px}
    .plf-scroll::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#00d4ff,#a855f7);border-radius:6px}
    .plf-wrap{display:flex;flex-direction:column;gap:16px;color:#eef4fc;max-width:1320px;margin:0 auto}

    /* Hero header */
    .plf-hero{
      display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;
      padding:16px 20px;border-radius:14px;
      background:linear-gradient(125deg,rgba(14,24,42,.95) 0%,rgba(19,16,38,.94) 55%,rgba(10,28,44,.95) 100%);
      border:1px solid rgba(56,226,255,.32);
      box-shadow:inset 0 3px 0 #38e2ff,0 14px 32px rgba(0,0,0,.45)}
    .plf-hero-title{font-size:21px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#fff;display:flex;align-items:center;gap:10px}
    .plf-hero-sub{font-size:12px;color:#9ab6d4;margin-top:4px}
    .plf-stats{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .plf-stat{
      display:flex;flex-direction:column;padding:6px 12px;border-radius:8px;min-width:86px;
      background:rgba(8,14,24,.88);border:1px solid rgba(56,226,255,.25)}
    .plf-stat-k{font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#809bb8}
    .plf-stat-v{font-size:14.5px;font-weight:900;color:#fff;margin-top:1px}
    .plf-stat.green{border-color:rgba(74,222,128,.45)}.plf-stat.green .plf-stat-v{color:#7ee787}
    .plf-stat.gold{border-color:rgba(251,191,36,.45)}.plf-stat.gold .plf-stat-v{color:#ffd166}
    .plf-stat.purple{border-color:rgba(192,132,252,.45)}.plf-stat.purple .plf-stat-v{color:#e9d5ff}

    /* Navigation tabs */
    .plf-tabs{display:flex;flex-wrap:wrap;gap:8px;padding:6px;border-radius:11px;background:rgba(10,16,28,.86);border:1px solid #22354e}
    .plf-tab{
      flex:1 1 150px;justify-content:center;padding:10px 14px;border-radius:8px;
      background:transparent;border:1px solid transparent;color:#9eb7d2;
      font:800 12px/1 inherit;letter-spacing:.04em;cursor:pointer;transition:all .15s;
      display:inline-flex;align-items:center;gap:7px}
    .plf-tab:hover{background:rgba(28,44,68,.7);color:#fff}
    .plf-tab.on{
      background:linear-gradient(135deg,rgba(0,212,255,.22),rgba(168,85,247,.22));
      border-color:rgba(56,226,255,.65);color:#fff;box-shadow:0 4px 16px rgba(0,212,255,.16)}
    .plf-dot{display:inline-block;padding:2px 6px;border-radius:999px;background:#f59e0b;color:#111827;font-size:9.5px;font-weight:900;animation:plfPulse 1.5s infinite}
    @keyframes plfPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.08);opacity:.82}}

    .plf-subbar{display:flex;flex-wrap:wrap;gap:6px}
    .plf-chip{padding:6px 12px;border-radius:999px;background:#101a2a;border:1px solid #263b56;color:#9eb5cf;font:800 11px/1 inherit;cursor:pointer;transition:all .13s}
    .plf-chip:hover{border-color:#38e2ff;color:#fff}
    .plf-chip.on{background:rgba(56,226,255,.2);border-color:#38e2ff;color:#fff}

    .plf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
    .plf-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(390px,1fr));gap:15px}
    .plf-card{
      display:flex;flex-direction:column;gap:10px;padding:16px 18px;border-radius:12px;overflow:hidden;min-width:0;
      background:linear-gradient(160deg,rgba(17,26,42,.95),rgba(11,18,30,.97));
      border:1px solid #253b56;box-shadow:0 8px 24px rgba(0,0,0,.35)}
    .plf-card.owned{border-color:rgba(74,222,128,.55);box-shadow:inset 0 3px 0 #4ade80,0 8px 24px rgba(0,0,0,.35)}
    .plf-card.luxury{border-color:rgba(251,191,36,.48);box-shadow:inset 0 3px 0 #f59e0b,0 8px 24px rgba(0,0,0,.35)}
    .plf-card.sixmans{border-color:rgba(220,38,38,.48);box-shadow:inset 0 3px 0 #ef4444,0 10px 26px rgba(0,0,0,.4)}
    .plf-card.feer{border-color:rgba(56,226,255,.52);box-shadow:inset 0 3px 0 #0ea5e9,0 10px 26px rgba(0,0,0,.4)}
    .plf-card-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
    .plf-ico{font-size:22px;line-height:1}
    .plf-name{font-size:15px;font-weight:900;color:#fff;letter-spacing:.02em}
    .plf-tag{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.06em;padding:3px 8px;border-radius:5px;border:1px solid rgba(56,226,255,.38);color:#7ee8fa;background:rgba(0,212,255,.1);white-space:nowrap}
    .plf-tag.own{border-color:rgba(74,222,128,.55);color:#7ee787;background:rgba(34,197,94,.16)}
    .plf-tag.lux{border-color:rgba(251,191,36,.55);color:#ffd166;background:rgba(245,158,11,.15)}
    .plf-tag.red{border-color:rgba(248,113,113,.55);color:#fca5a5;background:rgba(220,38,38,.18)}
    .plf-perk{font-size:12px;font-weight:800;color:#7ee787}
    .plf-desc{font-size:12px;color:#9db4cd;line-height:1.45;flex:1}
    .plf-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:10px;border-top:1px solid rgba(255,255,255,.07);flex-wrap:wrap}
    .plf-price{font-size:15px;font-weight:900;color:#ffd166}

    /* Buttons */
    .plf-btn{
      padding:8px 13px;border-radius:8px;border:1px solid #38e2ff;max-width:100%;box-sizing:border-box;
      background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#fff;overflow:hidden;text-overflow:ellipsis;
      font:800 11.5px/1.15 inherit;letter-spacing:.03em;cursor:pointer;transition:all .14s;
      display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}
    .plf-btn:hover:not(:disabled){filter:brightness(1.12);transform:translateY(-1px)}
    .plf-btn:disabled{opacity:.42;cursor:not-allowed;filter:grayscale(.45)}
    .plf-btn.play{border-color:#4ade80;background:linear-gradient(135deg,#15803d,#22c55e);color:#041a0c;font-weight:900}
    .plf-btn.purple{border-color:#c084fc;background:linear-gradient(135deg,#7e22ce,#a855f7)}
    .plf-btn.gold{border-color:#fbbf24;background:linear-gradient(135deg,#b45309,#f59e0b);color:#111827;font-weight:900}
    .plf-btn.danger{border-color:#f87171;background:rgba(185,28,28,.28);color:#fecaca}
    .plf-btn.ghost{border-color:#334966;background:#162235;color:#cfe0f5}
    .plf-btn-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

    /* Official-style RL6Mans Draft Lobby */
    .plf-6m-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .plf-6m-col{padding:10px 12px;border-radius:9px;background:rgba(7,12,22,.82);border:1px solid #22354d;display:flex;flex-direction:column;gap:6px}
    .plf-6m-col.blue{border-top:3px solid #2563eb}
    .plf-6m-col.orange{border-top:3px solid #f97316}
    .plf-6m-hdr{font-size:10.5px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;display:flex;justify-content:space-between}
    .plf-6m-pl{display:flex;justify-content:space-between;align-items:center;font-size:12px;padding:4px 7px;border-radius:6px;background:rgba(255,255,255,.04)}
    .plf-6m-pl.me{background:rgba(56,226,255,.16);border:1px solid rgba(56,226,255,.4);font-weight:900;color:#fff}

    /* Official-style Feer 1v1 Broadcast Scoreboard */
    .plf-feer-sb{
      border-radius:9px;overflow:hidden;border:1px solid rgba(255,255,255,.16);
      background:#0a0f18;box-shadow:0 8px 20px rgba(0,0,0,.5)}
    .plf-feer-main{display:grid;grid-template-columns:1fr auto 74px auto 1fr;align-items:stretch}
    .plf-feer-side{display:flex;align-items:center;gap:8px;padding:10px 12px;font-size:15px;font-weight:900;letter-spacing:.05em;text-transform:uppercase;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .plf-feer-side.blue{background:linear-gradient(90deg,#123766,#1d4ed8);justify-content:flex-end}
    .plf-feer-side.orange{background:linear-gradient(90deg,#ea580c,#7c2d12);justify-content:flex-start}
    .plf-feer-num{display:grid;place-items:center;width:36px;font-size:22px;font-weight:900;color:#fff}
    .plf-feer-num.blue{background:#1d4ed8}
    .plf-feer-num.orange{background:#f97316}
    .plf-feer-clk{display:grid;place-items:center;background:#111827;font-size:16px;font-weight:900;color:#fff;letter-spacing:.04em}
    .plf-feer-sub{display:flex;align-items:center;justify-content:center;gap:10px;padding:5px 10px;background:#090d16;border-top:1px solid rgba(255,255,255,.08);font-size:10.5px;font-weight:800;color:#cbd5e1}
    .plf-pips{display:flex;gap:4px}
    .plf-pip{width:14px;height:6px;border-radius:2px;border:1px solid #3b82f6;background:rgba(59,130,246,.15)}
    .plf-pip.org{border-color:#f97316;background:rgba(249,115,22,.15)}

    .plf-live-bar{
      display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;
      padding:13px 16px;border-radius:11px;
      background:linear-gradient(95deg,rgba(34,197,94,.2),rgba(14,24,42,.96));
      border:1px solid rgba(74,222,128,.6);box-shadow:0 8px 24px rgba(0,0,0,.4)}

    .plf-list{display:flex;flex-direction:column;gap:8px}
    .plf-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:9px;background:#0e1726;border:1px solid #22354e}
    .plf-bar-wrap{width:110px;height:7px;border-radius:999px;background:#1b2a40;overflow:hidden;border:1px solid #293f5e}
    .plf-bar{height:100%;background:linear-gradient(90deg,#00d4ff,#4ade80)}
    .plf-quote-btn{display:flex;flex-direction:column;gap:5px;text-align:left;padding:13px 15px;border-radius:10px;background:#111b2c;border:1px solid #2c4362;color:#e7f0fb;cursor:pointer;transition:all .14s}
    .plf-quote-btn:hover{background:#182740;border-color:#38e2ff;transform:translateY(-1px)}
    .plf-quote-btn.cocky:hover{border-color:#f97316}
    .plf-quote-btn.team:hover{border-color:#4ade80}
    .plf-table{width:100%;border-collapse:collapse;font-size:12px}
    .plf-table th{text-align:left;padding:9px 10px;color:#8ea6c2;border-bottom:1px solid #243750;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em}
    .plf-table td{padding:9px 10px;border-bottom:1px solid rgba(255,255,255,.06);color:#e2edf8}
    .plf-table tr.me{background:rgba(0,212,255,.15);font-weight:900}
    .plf-table tr.me td{color:#fff}
    .plf-press-banner{
      display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;margin:0 0 12px;border-radius:10px;
      background:linear-gradient(95deg,rgba(245,158,11,.22),rgba(18,26,42,.95));
      border:1px solid rgba(251,191,36,.58);color:#fff}
    .plf-select{padding:7px 10px;border-radius:8px;background:#0a1220;border:1px solid #2c4565;color:#eef4fc;font:700 12px/1.2 inherit;width:100%;box-sizing:border-box}
    .plf-seg{display:inline-flex;border-radius:7px;overflow:hidden;border:1px solid #2d4563;background:#0a1220}
    .plf-seg button{padding:6px 11px;border:none;background:transparent;color:#9ab2cc;font:800 11px/1 inherit;cursor:pointer}
    .plf-seg button.on{background:#0ea5e9;color:#fff}
    .plf-pill{padding:4px 9px;border-radius:6px;background:rgba(10,16,28,.88);border:1px solid rgba(56,226,255,.32);color:#7ee8fa;font-size:11px;font-weight:800}
    .plf-pill.green{border-color:rgba(74,222,128,.5);color:#7ee787}
    .plf-pill.gold{border-color:rgba(251,191,36,.5);color:#ffd166}
    .plf-pill.purple{border-color:rgba(192,132,252,.5);color:#e9d5ff}

    /* Custom Live Match-On Loading Screen (Player Names + National Flags) */
    .plf-ml{display:flex;align-items:center;justify-content:center;min-height:calc(100vh - 80px);padding:24px}
    .plf-ml-card{
      width:min(860px,94vw);padding:26px 30px;border-radius:16px;
      background:linear-gradient(160deg,rgba(14,22,38,.96),rgba(8,13,24,.98));
      border:1px solid rgba(56,226,255,.45);box-shadow:inset 0 3px 0 #00d4ff,0 24px 64px rgba(0,0,0,.72);
      display:flex;flex-direction:column;gap:18px;color:#eef4fc;text-align:center}
    .plf-ml-kicker{font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#38e2ff}
    .plf-ml-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:18px;padding:18px 20px;border-radius:12px;background:rgba(6,11,20,.78);border:1px solid #223650}
    .plf-ml-side{display:flex;flex-direction:column;align-items:center;gap:8px}
    .plf-ml-flag img.flag{width:64px!important;height:44px!important;object-fit:cover;border-radius:7px;border:2px solid rgba(255,255,255,.85);box-shadow:0 6px 16px rgba(0,0,0,.55)}
    .plf-split-flag{position:relative;display:inline-block;width:64px;height:44px;border-radius:7px;overflow:hidden;border:2px solid rgba(255,255,255,.88);box-shadow:0 6px 16px rgba(0,0,0,.55);background:#0a1220}
    .plf-split-half{position:absolute;top:0;height:100%;width:56%;overflow:hidden}
    .plf-split-half.l{left:0;clip-path:polygon(0 0,100% 0,80% 100%,0 100%)}
    .plf-split-half.r{right:0;clip-path:polygon(20% 0,100% 0,100% 100%,0 100%)}
    .plf-split-half img.flag{width:100%!important;height:100%!important;object-fit:fill!important;display:block;border:none!important;border-radius:0!important;box-shadow:none!important}
    .plf-split-line{position:absolute;inset:0;pointer-events:none}
    .plf-lock-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 16px;border-radius:11px;background:linear-gradient(95deg,rgba(245,158,11,.22),rgba(17,24,39,.95));border:1px solid rgba(251,191,36,.6);color:#fef3c7;font-size:12.5px;font-weight:800}
    .plf-ml-nm{font-size:22px;font-weight:900;letter-spacing:.04em;color:#fff}
    .plf-ml-sub{font-size:12px;color:#9bb2cc;font-weight:700}
    .plf-ml-score{font-size:38px;font-weight:900;color:#fff;letter-spacing:.06em;display:flex;align-items:center;gap:10px}
    .plf-ml-phase{display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:10px 18px;border-radius:999px;background:rgba(14,26,44,.9);border:1px solid rgba(74,222,128,.45);color:#e6f4ff;font-size:13px;font-weight:800;margin:0 auto}
    .plf-ml-dot{width:10px;height:10px;border-radius:999px;background:#4ade80;box-shadow:0 0 10px #4ade80;animation:plfPulse 1.2s infinite}

    /* Full-Time Series Box Score & Leaderboard Modal */
    .plf-ft-back{position:fixed;inset:0;z-index:99980;background:rgba(4,8,16,.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px}
    .plf-ft-modal{
      width:min(860px,94vw);max-height:88vh;overflow-y:auto;padding:22px 26px;border-radius:14px;
      background:linear-gradient(165deg,#10192b,#09101d);border:1px solid rgba(56,226,255,.45);
      box-shadow:inset 0 3px 0 #38e2ff,0 26px 70px rgba(0,0,0,.78);color:#eef4fc;display:flex;flex-direction:column;gap:14px}
  `;
  document.head.appendChild(st);

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmt$(n) {
    return '$' + Math.round(Number(n) || 0).toLocaleString();
  }
  function fmtN(n) {
    const v = Math.round(Number(n) || 0);
    if (v >= 1000000) return (v / 1000000).toFixed(2) + 'M';
    if (v >= 1000) return (v / 1000).toFixed(1) + 'K';
    return String(v);
  }
  function isPCMode() {
    return (typeof isPlayerMode === 'function' && isPlayerMode())
      || (typeof S !== 'undefined' && S && S.career && S.career.mode === 'player');
  }
  function getData() {
    return (typeof S !== 'undefined' && S && S.cpPlayer) ? S.cpPlayer : null;
  }

  function notify(opts) {
    if (typeof window.__cpNotify === 'function') {
      window.__cpNotify(opts);
    } else if (typeof showToast === 'function') {
      showToast(opts.sub || opts.head || '', opts.cls === 'loss' ? 'error' : 'ok');
    }
  }

  async function sendPc(cmd, silent) {
    if (!window.hub || typeof window.hub.placeBet !== 'function') return null;
    try {
      const res = await window.hub.placeBet({ kind: 'pc:' + JSON.stringify(cmd), ref: 0, teamId: 0, stake: 0 });
      if (res && res.ok === false) {
        notify({ cls: 'loss', head: 'PRO LIFE', amt: 'BLOCKED', sub: res.error || 'Action failed.', icon: '⚠️' });
        return res;
      }
      if (res && typeof S !== 'undefined' && res.career) S = res;
      else if (typeof window.hub.getState === 'function') {
        const fresh = await window.hub.getState();
        if (fresh && typeof S !== 'undefined') S = fresh;
      }
      if (!silent) {
        const ev = getData() && getData().lastEvent;
        if (ev && ev.msg) {
          const isWin = ev.won === true;
          const isLoss = ev.won === false;
          notify({
            cls: ev.kind === 'shop' ? 'gold' : ev.kind === 'stream' ? 'purple' : isLoss ? 'loss' : 'win',
            head: ev.kind === 'sixmans' ? 'RL6MANS RANK S'
              : ev.kind === 'feer1v1' ? 'FEER 1v1 SHOWMATCH'
              : ev.kind === 'showmatch' ? 'PRO 2v2 SHOWMATCH'
              : ev.kind === 'stream' ? 'LIVE STREAM'
              : ev.kind === 'shop' ? 'GEAR PURCHASED'
              : ev.kind === 'interview' ? 'PRESS CONFERENCE'
              : 'PRO LIFE UPDATE',
            amt: isWin ? 'VICTORY' : isLoss ? 'FINAL' : ev.kind === 'shop' ? 'OWNED' : 'DONE',
            sub: ev.msg,
            icon: ev.kind === 'sixmans' ? '⚔️' : ev.kind === 'feer1v1' ? '🔥' : ev.kind === 'stream' ? '📺' : ev.kind === 'shop' ? '🛍️' : '⚡',
          });
        }
      }
      if (typeof render === 'function') render();
      return res;
    } catch (e) {
      notify({ cls: 'loss', head: 'PRO LIFE ERROR', sub: e.message, icon: '⚠️' });
      return null;
    }
  }

  async function launchLiveMatch(kind, opts = {}) {
    if (launchingLive) return;
    if (!window.hub || typeof window.hub.playMatch !== 'function') {
      notify({ cls: 'loss', head: 'ROCKET LEAGUE LAUNCHER', sub: 'Live play API is unavailable in this build — use Simulate instead.', icon: '⚠️' });
      return;
    }
    launchingLive = true;
    try {
      const prep = await sendPc({ op: 'start-live-match', kind, ...opts }, true);
      if (!prep || prep.ok === false) return;
      const lm = (getData() && getData().activities && getData().activities.liveMatch) || prep.liveMatch;
      const fxId = Number(prep.fixtureId || (lm && lm.id));
      if (!fxId || !Number.isFinite(fxId)) {
        notify({ cls: 'loss', head: 'MATCH SETUP FAILED', sub: 'Could not prepare live Rocket League lobby.', icon: '⚠️' });
        return;
      }
      // Exact same launch sequence as vanilla Career Hub "launch-match" so the native RL loading screen & Rocket League boot cleanly!
      if (typeof lastPlayFixtureId !== 'undefined') lastPlayFixtureId = fxId;
      if (typeof bigList !== 'undefined') bigList = null;
      if (typeof closeModal === 'function') closeModal();
      await window.hub.playMatch(fxId, false);
      if (typeof setStatus === 'function') setStatus('launching', 'Getting your match ready...');
      if (typeof window.hub.getState === 'function') {
        const fresh = await window.hub.getState();
        if (fresh && typeof S !== 'undefined') S = fresh;
      }
      const oppListStr = (lm && lm.orangeNames && lm.orangeNames.length)
        ? lm.orangeNames.join(', ')
        : ((lm && lm.rightName) || 'Opponent');
      notify({
        cls: 'win',
        head: kind === 'sixmans' ? 'RL6MANS · RANK S' : kind === 'feer1v1' ? 'FEER 1v1 SHOWMATCH' : 'PRO 2v2 SHOWMATCH',
        amt: '+25% LIVE BONUS',
        sub: `Match on vs ${oppListStr}!`,
        icon: '🚀',
        duration: 5000,
      });
      if (typeof render === 'function') render();
    } catch (e) {
      notify({ cls: 'loss', head: 'LAUNCH FAILED', sub: e.message, icon: '⚠️' });
    } finally {
      launchingLive = false;
    }
  }

  function renderShop(d) {
    const cats = [
      ['all', 'All Gear'],
      ['peripherals', '🖥️ PC & Rig'],
      ['brand', '🎙️ Stream & Brand'],
      ['recovery', '🧠 Mental & Recovery'],
      ['luxury', '🏆 Luxury Milestones'],
    ];
    const items = (d.shop || []).filter((it) => shopCat === 'all' || it.cat === shopCat);
    const b = d.bonuses || {};
    return `
      <div class="plf-card" style="padding:12px 16px;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
        <div style="font-size:12px;color:#b8cde6">
          <b>Active Perks:</b>
          <span style="color:#7ee787">+${b.xpPct || 0}% XP</span> &middot;
          <span style="color:#38e2ff">+${fmtN(b.weeklyFollowers || 0)} followers/wk</span> &middot;
          <span style="color:#ffd166">+${fmt$(b.weeklyPay || 0)}/wk creator pay</span> &middot;
          <span style="color:#e9d5ff">${b.formShieldPct || 0}% Form Shield</span>
          ${b.rageShield ? ' &middot; <span style="color:#7ee787">Tilt Shield ON</span>' : ''}
        </div>
        <div class="plf-subbar">
          ${cats.map(([k, lbl]) => `<button type="button" class="plf-chip ${shopCat === k ? 'on' : ''}" data-plf-cat="${k}">${lbl}</button>`).join('')}
        </div>
      </div>
      <div class="plf-grid">
        ${items.map((it) => {
          const isLux = it.cat === 'luxury';
          const cls = it.owned ? 'owned' : (isLux ? 'luxury' : '');
          const badge = it.owned
            ? '<span class="plf-tag own">OWNED</span>'
            : (isLux ? '<span class="plf-tag lux">MILESTONE</span>' : `<span class="plf-tag">TIER ${it.tier}</span>`);
          const btnText = it.owned
            ? 'Owned ✓'
            : it.lockedBy
              ? `🔒 Tier ${Math.max(1, (it.tier || 2) - 1)} First`
              : (d.wallet >= it.price ? 'Buy Now' : 'Need Cash');
          const btnTitle = it.lockedBy ? `Requires ${it.lockedBy} first` : '';
          return `
            <div class="plf-card ${cls}">
              <div class="plf-card-top">
                <div style="display:flex;align-items:center;gap:9px;min-width:0">
                  <span class="plf-ico">${it.icon}</span>
                  <div class="plf-name">${esc(it.name)}</div>
                </div>
                ${badge}
              </div>
              <div class="plf-perk">${esc(it.perk)}</div>
              <div class="plf-desc">${esc(it.desc)}</div>
              <div class="plf-foot">
                <span class="plf-price">${fmt$(it.price)}</span>
                <button type="button" class="plf-btn ${isLux ? 'gold' : ''}" data-plf-buy="${esc(it.id)}" ${btnTitle ? `title="${esc(btnTitle)}"` : ''} ${it.canBuy ? '' : 'disabled'}>${esc(btnText)}</button>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  function renderGrind(d) {
    const act = d.activities || {};
    const left = Math.max(0, (act.weekMax || 2) - (act.weekUsed || 0));
    const canRun = !!act.canRun;
    const tourneyLock = act.tournamentLock || null;
    const canMatch = (act.canMatch !== undefined) ? !!act.canMatch : (canRun && !tourneyLock);
    const opps = act.proOpponents || [];
    const lobby = act.sixmansLobby;
    const live = act.liveMatch;
    const mates = (d.chemistry && d.chemistry.teammates) || [];
    const friends = (d.chemistry && d.chemistry.proFriends) || [];
    const partnerPool = [...mates, ...friends];

    const feerOpp = opps.find((o) => String(o.id) === String(feerOppId)) || opps[0] || { id: '', name: 'zen', rating: 92, teamName: 'RLCS' };
    const feerPips = feerBestOf === 7 ? 4 : 3;
    const disabledReason = tourneyLock
      ? `Locked during ${tourneyLock.eventName}`
      : act.doneToday
        ? 'Session done today — advance 1 day'
        : left <= 0
          ? 'Weekly cap reached (2/2) — resets Monday'
          : '';

    return `
      ${tourneyLock ? `
        <div class="plf-lock-bar">
          <span>🔒 Off-pitch matches (RL6Mans, Feer 1v1, 2v2 Showmatch) are locked during <b>${esc(tourneyLock.eventName)}</b> — finish your official 3v3 RLCS tournament first!</span>
          <span class="plf-pill gold">3v3 RLCS ACTIVE</span>
        </div>` : ''}
      ${live ? `
        <div class="plf-live-bar">
          <div>
            <div style="font-size:11px;font-weight:900;color:#7ee787;letter-spacing:.08em;text-transform:uppercase">🟢 LIVE ROCKET LEAGUE SERIES IN PROGRESS</div>
            <div style="font-size:15px;font-weight:900;color:#fff;margin-top:2px">${esc(live.modeLabel)}: ${esc(live.leftName)} <span style="color:#38e2ff">${live.homeWins} – ${live.awayWins}</span> ${esc(live.rightName)} (Bo${live.bestOf})</div>
          </div>
          <div class="plf-btn-row">
            <button type="button" class="plf-btn play" data-plf-resume="${esc(live.kind)}">▶ Resume in Rocket League</button>
            <button type="button" class="plf-btn danger" data-plf-cancel-live="1">✕ Cancel &amp; Refund</button>
          </div>
        </div>` : ''}

      <div class="plf-card" style="flex-direction:row;justify-content:space-between;align-items:center;flex-wrap:wrap;padding:11px 16px">
        <div style="font-size:13px">
          <b>Weekly Off-Pitch Sessions:</b>
          <span style="color:${left > 0 ? '#7ee787' : '#ffa198'};font-weight:900">${left} / ${act.weekMax || 2} left</span>
          <span style="color:#8ea6c2"> &middot; Playing live in Rocket League grants <b>+25% Bonus Rewards</b>!</span>
        </div>
        ${disabledReason ? `<span class="plf-pill gold">${esc(disabledReason)}</span>` : '<span class="plf-pill green">Play Live in RL or Simulate</span>'}
      </div>

      <div class="plf-grid-2">
        <!-- OFFICIAL-STYLE RL6MANS 3v3 CARD -->
        <div class="plf-card sixmans">
          <div class="plf-card-top">
            <div style="display:flex;align-items:center;gap:12px">
              ${RL6MANS_SVG}
              <div>
                <div class="plf-name" style="font-size:17px">RL6Mans &middot; Rank S</div>
                <div style="font-size:11.5px;color:#fca5a5;font-weight:800">3v3 Pro Lobby (Bo5) &middot; XP + Trust + Pro Chemistry</div>
              </div>
            </div>
            <button type="button" class="plf-btn ghost" data-plf-shuffle="1" title="Draft a new 6-player Rank S lobby">🔀 Shuffle</button>
          </div>
          ${lobby ? `
            <div class="plf-6m-grid">
              <div class="plf-6m-col blue">
                <div class="plf-6m-hdr" style="color:#60a5fa"><span>BLUE TEAM</span><span>3v3</span></div>
                ${lobby.blue.map((p) => `<div class="plf-6m-pl ${p.isUser ? 'me' : ''}"><span>${esc(p.name)}${p.isUser ? ' (You)' : ''}</span><span style="color:#7ee8fa;font-weight:800">${p.rating}</span></div>`).join('')}
              </div>
              <div class="plf-6m-col orange">
                <div class="plf-6m-hdr" style="color:#fb923c"><span>ORANGE TEAM</span><span>PRO BOTS</span></div>
                ${lobby.orange.map((p) => `<div class="plf-6m-pl"><span>${esc(p.name)}</span><span style="color:#ffd166;font-weight:800">${p.rating}</span></div>`).join('')}
              </div>
            </div>` : ''}
          <div class="plf-foot">
            <span style="font-size:11.5px;color:#9bb0c9">+${(d.bonuses && d.bonuses.xpPct) || 0}% Gear XP &middot; Real Pro Bots</span>
            <div class="plf-btn-row">
              <button type="button" class="plf-btn play" data-plf-play="sixmans" ${canMatch ? '' : 'disabled'}>▶ Play in RL (3v3)</button>
              <button type="button" class="plf-btn ghost" data-plf-sim="sixmans" ${canMatch ? '' : 'disabled'}>⚡ Sim</button>
            </div>
          </div>
        </div>

        <!-- OFFICIAL-STYLE FEER 1v1 BROADCAST CARD -->
        <div class="plf-card feer">
          <div class="plf-card-top">
            <div>
              <div class="plf-name" style="font-size:17px">🔥 Feer 1v1 Showmatch</div>
              <div style="font-size:11.5px;color:#7ee8fa;font-weight:800">Featured 1v1 Cash Purse &middot; Rival H2H &middot; Massive Followers</div>
            </div>
            <div class="plf-seg">
              <button type="button" class="${feerBestOf === 5 ? 'on' : ''}" data-plf-bo="5">Bo5</button>
              <button type="button" class="${feerBestOf === 7 ? 'on' : ''}" data-plf-bo="7">Bo7</button>
            </div>
          </div>
          <div class="plf-feer-sb">
            <div class="plf-feer-main">
              <div class="plf-feer-side blue">${esc(d.playerName || 'YOU')}</div>
              <div class="plf-feer-num blue">0</div>
              <div class="plf-feer-clk">5:00</div>
              <div class="plf-feer-num orange">0</div>
              <div class="plf-feer-side orange">${esc(feerOpp.name)}</div>
            </div>
            <div class="plf-feer-sub">
              <div class="plf-pips">${Array(feerPips).fill('<span class="plf-pip"></span>').join('')}</div>
              <span>Game 1 | Best of ${feerBestOf}</span>
              <div class="plf-pips">${Array(feerPips).fill('<span class="plf-pip org"></span>').join('')}</div>
            </div>
          </div>
          <div>
            <select class="plf-select" data-plf-feer-opp="1">
              ${opps.map((o) => `<option value="${o.id}" ${String(feerOpp.id) === String(o.id) ? 'selected' : ''}>${esc(o.name)} (${o.rating} OVR · ${esc(o.teamName)})${o.rivalHeat ? ' 🔥 Rival' : o.is1v1Star ? ' ⭐ 1v1 Star' : ''}</option>`).join('')}
            </select>
          </div>
          <div class="plf-foot">
            <span style="font-size:11.5px;color:#ffd166">Bo${feerBestOf} vs ${esc(feerOpp.name)} Bot</span>
            <div class="plf-btn-row">
              <button type="button" class="plf-btn play" data-plf-play="feer1v1" ${canMatch ? '' : 'disabled'}>▶ Play in RL (1v1)</button>
              <button type="button" class="plf-btn gold" data-plf-sim="feer1v1" ${canMatch ? '' : 'disabled'}>⚡ Sim</button>
            </div>
          </div>
        </div>

        <!-- PRO 2v2 SHOWMATCH CARD -->
        <div class="plf-card luxury">
          <div class="plf-card-top">
            <div style="display:flex;align-items:center;gap:8px"><span class="plf-ico">🤝</span><div><div class="plf-name">Pro 2v2 Showmatch (Bo5)</div><div style="font-size:11.5px;color:#ffd166;font-weight:800">Prize Purse + Up to +5 Duo Chemistry</div></div></div>
            <span class="plf-tag lux">2v2 DUO</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div>
              <div style="font-size:10.5px;color:#8ea6c2;margin-bottom:4px;font-weight:800">YOUR 2v2 PARTNER</div>
              <select class="plf-select" data-plf-duo-partner="1">
                <option value="">Best Chemistry Teammate</option>
                ${partnerPool.map((p) => `<option value="${p.id}" ${String(show2v2PartnerId) === String(p.id) ? 'selected' : ''}>${esc(p.name)} (${p.rating} OVR · Chem ${p.chemistry})</option>`).join('')}
              </select>
            </div>
            <div>
              <div style="font-size:10.5px;color:#8ea6c2;margin-bottom:4px;font-weight:800">OPPONENT DUO LEAD</div>
              <select class="plf-select" data-plf-duo-opp="1">
                <option value="">Auto-Pick Hottest Rival / Pro</option>
                ${opps.map((o) => `<option value="${o.id}" ${String(show2v2OppId) === String(o.id) ? 'selected' : ''}>${esc(o.name)} (${o.rating} OVR · ${esc(o.teamName)})</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="plf-foot">
            <span style="font-size:11.5px;color:#9bb0c9">Real 2v2 Pro Bots &middot; +Chem</span>
            <div class="plf-btn-row">
              <button type="button" class="plf-btn play" data-plf-play="showmatch" ${canMatch ? '' : 'disabled'}>▶ Play in RL (2v2)</button>
              <button type="button" class="plf-btn ghost" data-plf-sim="showmatch" ${canMatch ? '' : 'disabled'}>⚡ Sim</button>
            </div>
          </div>
        </div>

        <!-- GO LIVE STREAMING CARD -->
        <div class="plf-card">
          <div class="plf-card-top">
            <div style="display:flex;align-items:center;gap:8px"><span class="plf-ico">📺</span><div><div class="plf-name">Go Live (Twitch / YouTube)</div><div style="font-size:11.5px;color:#e9d5ff;font-weight:800">Stream Cash + Viral Followers + Clips</div></div></div>
            <span class="plf-tag" style="color:#e9d5ff;border-color:rgba(192,132,252,.5)">BRAND &times;${((d.bonuses && d.bonuses.streamMult) || 1).toFixed(2)}</span>
          </div>
          <div class="plf-desc">Stream ranked 2s &amp; replay reviews between matchdays. Scales with followers and Stream Setup gear. ${(d.bonuses && d.bonuses.rageShield) ? '<b style="color:#7ee787">Sports Psych protects you from ranked tilt penalties!</b>' : 'Small risk of a ranked tilt clip (-1 Trust).'}</div>
          <div class="plf-foot">
            <span style="font-size:11.5px;color:#c084fc">Instant Brand Growth</span>
            <button type="button" class="plf-btn purple" data-plf-sim="stream" ${canRun ? '' : 'disabled'}>🔴 Go Live Now</button>
          </div>
        </div>
      </div>

      ${(act.history && act.history.length) ? `
        <div class="plf-card">
          <div class="plf-name">Recent Off-Pitch Activity Log</div>
          <div class="plf-list">
            ${act.history.map((h) => `<div class="plf-row"><span style="color:#dbe7f5;font-size:12px">${esc(h.summary)}</span><span style="color:#7d95b0;font-size:11px;white-space:nowrap">${esc(h.date)}</span></div>`).join('')}
          </div>
        </div>` : ''}`;
  }

  function renderChem(d) {
    const ch = d.chemistry || {};
    const mates = ch.teammates || [];
    const friends = ch.proFriends || [];
    const avgDelta = Number(ch.avgOvrDelta || 0);
    const deltaSign = avgDelta > 0 ? '+' : '';
    const relayCnt = Number(ch.activeRelayCount || 0);
    const mateTags = (m) => {
      const tags = [];
      const od = Number(m.ovrDelta || 0);
      const col = od > 0 ? '#7ee787' : (od < 0 ? '#f87171' : '#9bb0c9');
      tags.push(`<span style="font-size:10px;font-weight:900;padding:2px 6px;border-radius:4px;background:rgba(255,255,255,.06);border:1px solid ${col}55;color:${col}">${od > 0 ? '+' : ''}${od} Match OVR</span>`);
      if (m.antiChase) tags.push('<span style="font-size:10px;font-weight:800;padding:2px 6px;border-radius:4px;background:rgba(56,226,255,.12);border:1px solid rgba(56,226,255,.35);color:#7dd3fc">Anti-Chase</span>');
      if (m.wingPass) tags.push(`<span style="font-size:10px;font-weight:800;padding:2px 6px;border-radius:4px;background:rgba(126,231,135,.12);border:1px solid rgba(126,231,135,.38);color:#7ee787">${m.elitePass ? 'Elite Wing Pass' : 'Wing Pass'}</span>`);
      if (m.boostShare) tags.push('<span style="font-size:10px;font-weight:800;padding:2px 6px;border-radius:4px;background:rgba(255,209,102,.14);border:1px solid rgba(255,209,102,.4);color:#ffd166">Boost Share</span>');
      return tags.join(' ');
    };
    return `
      <div class="plf-card" style="gap:10px;padding:13px 16px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <div>
            <div style="font-size:15px;font-weight:900;color:#fff">Squad Chemistry: <span style="color:${ch.duoSynergy ? '#7ee787' : '#38e2ff'}">${ch.avgTeamChem || 55} / 100</span> <span style="font-size:12px;color:${avgDelta > 0 ? '#7ee787' : (avgDelta < 0 ? '#f87171' : '#9bb0c9')}">(${deltaSign}${avgDelta} Match OVR)</span></div>
            <div style="font-size:11.5px;color:#9bb0c9;margin-top:2px">Live AI &amp; Sim Impact: higher chemistry sharpens teammate bots (-2 to +4 OVR) and unlocks real-time RLBot spacing, passing &amp; boost sharing.</div>
          </div>
          <div class="plf-btn-row">
            <span class="plf-pill ${relayCnt > 0 ? 'green' : ''}">${relayCnt > 0 ? `RLBot AI Relay ON (${relayCnt})` : 'RLBot Relay: 68+ Chem'}</span>
            <span class="plf-pill ${ch.duoSynergy ? 'green' : ''}">${ch.duoSynergy ? 'DUO SYNERGY ON' : 'Target: 75+ Chem'}</span>
            <span class="plf-pill ${ch.hangoutReady ? 'green' : 'gold'}">${ch.hangoutReady ? 'Weekly 2s Hangout Ready' : 'Hangout Used This Week'}</span>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.07);font-size:11px;color:#b8cbe0">
          <span style="padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.04)"><b style="color:#fff">60–100:</b> +1 to +4 Live Bot &amp; Sim OVR</span>
          <span style="padding:3px 8px;border-radius:6px;background:rgba(56,226,255,.08)"><b style="color:#7dd3fc">68+:</b> Anti-Chase &amp; Dribble Space</span>
          <span style="padding:3px 8px;border-radius:6px;background:rgba(126,231,135,.08)"><b style="color:#7ee787">78+:</b> Wing-to-Mid Passing Assist</span>
          <span style="padding:3px 8px;border-radius:6px;background:rgba(255,209,102,.08)"><b style="color:#ffd166">85+:</b> Big Boost Pad Sharing</span>
          <span style="padding:3px 8px;border-radius:6px;background:rgba(168,85,247,.1)"><b style="color:#d8b4fe">90+:</b> Telepathic Elite Passing</span>
        </div>
        ${ch.lastMatchLog && ch.lastMatchLog.msg ? `<div style="font-size:11.5px;color:#7ee787;background:rgba(126,231,135,.07);border:1px solid rgba(126,231,135,.22);border-radius:8px;padding:6px 10px">⚡ ${esc(ch.lastMatchLog.msg)}</div>` : ''}
      </div>
      <div class="plf-grid-2">
        <div class="plf-card">
          <div class="plf-name">Current Teammates</div>
          <div class="plf-desc" style="flex:none">Build chemistry by winning &amp; assisting in live matches (+1–2/series), or queue Ranked 2s once a week (+3–5 Chem, +2 Morale).</div>
          <div class="plf-list">
            ${mates.length ? mates.map((m) => `
              <div class="plf-row" style="align-items:flex-start">
                <div style="display:flex;flex-direction:column;gap:4px">
                  <div style="font-weight:800;color:#fff">${esc(m.name)} <span style="color:#38e2ff;font-size:11px">${m.rating} OVR</span> <span style="color:#9bb0c9;font-size:10.5px;font-weight:700">&middot; ${esc(m.tier || 'Neutral')}</span></div>
                  <div style="font-size:11px;color:#8fa8c2">Morale ${m.morale} &middot; Chem ${m.chemistry}/100</div>
                  <div style="display:flex;flex-wrap:wrap;gap:4px">${mateTags(m)}</div>
                </div>
                <div style="display:flex;align-items:center;gap:10px;flex-shrink:0">
                  <div class="plf-bar-wrap"><div class="plf-bar" style="width:${m.chemistry}%"></div></div>
                  <button type="button" class="plf-btn" data-plf-hangout="${m.id}" ${ch.hangoutReady ? '' : 'disabled'}>Queue 2s</button>
                </div>
              </div>`).join('') : '<div style="color:#8fa8c2;font-size:12px">No active teammates found on your club yet.</div>'}
          </div>
        </div>

        <div class="plf-card">
          <div class="plf-name">Pro Friends &amp; Package Deal Recruiting</div>
          <div class="plf-desc" style="flex:none">Build 65+ Chem with a pro on another org, hit 78+ OVR &amp; 60+ Trust, then pitch management! ${ch.recruitWaitDays > 0 ? `<b style="color:#ffd166">(${ch.recruitWaitDays}d cooldown)</b>` : ''}</div>
          <div class="plf-list">
            ${friends.map((f) => `
              <div class="plf-row">
                <div>
                  <div style="font-weight:800;color:#fff">${esc(f.name)} <span style="color:#ffd166;font-size:11px">${f.rating} OVR</span></div>
                  <div style="font-size:11px;color:#8fa8c2">${esc(f.teamName)} &middot; Chem ${f.chemistry}/100</div>
                </div>
                <div class="plf-btn-row">
                  <button type="button" class="plf-btn ghost" data-plf-hangout="${f.id}" ${ch.hangoutReady ? '' : 'disabled'}>Queue 2s</button>
                  <button type="button" class="plf-btn purple" data-plf-recruit="${f.id}" ${(f.canRecruit && !ch.recruitWaitDays) ? '' : 'disabled'}>Pitch Move</button>
                </div>
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderPress(d) {
    const iv = d.interview || {};
    const p = iv.pending;
    return `
      ${p ? `
        <div class="plf-card luxury">
          <div class="plf-card-top">
            <div>
              <div style="font-size:11px;font-weight:900;color:#ffd166;letter-spacing:.08em;text-transform:uppercase">🎙️ LIVE POST-MATCH PRESS CONFERENCE &middot; ${esc(p.eventName)}</div>
              <div class="plf-name" style="font-size:18px;margin-top:3px">${p.won ? 'Victory' : 'Defeat'} vs ${esc(p.oppName)} (${esc(p.score)})</div>
            </div>
            <button type="button" class="plf-btn ghost" data-plf-dismiss="1">Skip</button>
          </div>
          <div style="padding:12px 15px;border-radius:9px;background:rgba(0,0,0,.36);border-left:3px solid #38e2ff;font-size:13.5px;color:#fff">
            <b>Reporter:</b> "${esc(p.prompt)}"
          </div>
          <div class="plf-list">
            ${(p.options || []).map((o) => `
              <button type="button" class="plf-quote-btn ${esc(o.tone)}" data-plf-tone="${esc(o.tone)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <span style="font-weight:900;font-size:13px;color:${o.tone === 'cocky' ? '#fb923c' : o.tone === 'team' ? '#7ee787' : '#38e2ff'}">${esc(o.label)}</span>
                  <span style="font-size:11px;font-weight:800;color:#ffd166">${esc(o.effects)}</span>
                </div>
                <div style="font-size:12px;color:#d6e4f5;line-height:1.45">${esc(o.quote)}</div>
              </button>`).join('')}
          </div>
        </div>` : `
        <div class="plf-card" style="text-align:center;padding:28px">
          <div style="font-size:30px;margin-bottom:6px">🎙️</div>
          <div class="plf-name">No Press Conference Waiting Right Now</div>
          <div class="plf-desc" style="margin-top:4px">Play or simulate a Playoffs, Major, Worlds, FIFAe, or Player Rival series to trigger a live post-match interview!</div>
        </div>`}
      ${(iv.history && iv.history.length) ? `
        <div class="plf-card">
          <div class="plf-name">Past Press Conferences</div>
          <div class="plf-list">
            ${iv.history.map((h) => `
              <div class="plf-row">
                <div>
                  <div style="font-weight:800;color:#fff">${esc(h.eventName)} vs ${esc(h.oppName)} (${esc(h.score)}) <span class="plf-tag" style="margin-left:6px">${esc(h.tone)}</span></div>
                  <div style="font-size:11.5px;color:#9bb0c9;margin-top:2px">${esc(h.summary)}</div>
                </div>
                <span style="font-size:11px;color:#7d95b0">${esc(h.date)}</span>
              </div>`).join('')}
          </div>
        </div>` : ''}`;
  }

  function renderLegacy(d) {
    const leg = d.legacy || {};
    const c = leg.counts || {};
    const e = leg.earnings || {};
    const nxt = leg.nextLegend;
    const pct = nxt ? Math.min(99, Math.round(((leg.userScore || 0) / Math.max(1, nxt.score)) * 100)) : 100;
    return `
      <div class="plf-grid">
        <div class="plf-card luxury">
          <div class="plf-name">👑 Live RLCS GOAT Rank</div>
          <div style="font-size:32px;font-weight:900;color:#ffd166;line-height:1.1">#${leg.userRank || 11} <span style="font-size:14px;color:#9bb0c9">(${leg.userScore || 0} GOAT pts)</span></div>
          <div class="plf-bar-wrap" style="width:100%;height:9px"><div class="plf-bar" style="width:${pct}%;background:linear-gradient(90deg,#f59e0b,#fde047)"></div></div>
          <div class="plf-desc">${nxt ? `Need <b>+${nxt.ptsNeeded} pts</b> to pass <b>${esc(nxt.name)}</b> (${nxt.score} pts). Win LANs, earn MVPs, or unlock Luxury Milestones!` : 'YOU ARE THE #1 ROCKET LEAGUE GOAT OF ALL TIME!'}</div>
        </div>
        <div class="plf-card">
          <div class="plf-name">🏆 Trophy Room</div>
          <div class="plf-btn-row" style="margin-top:4px">
            <span class="plf-pill gold">Worlds: ${c.worlds || 0}</span>
            <span class="plf-pill">Majors: ${c.majors || 0}</span>
            <span class="plf-pill purple">FIFAe WC: ${c.worldcups || 0}</span>
            <span class="plf-pill green">Regionals: ${c.regionals || 0}</span>
            <span class="plf-pill">Duels: ${c.duels || 0}</span>
            <span class="plf-pill gold">MVPs: ${c.mvps || 0}</span>
          </div>
          <div class="plf-desc">Peak OVR: <b style="color:#38e2ff">${leg.peakRating || d.rating}</b> &middot; Seasons: <b>${leg.seasonsActive || 1}</b> &middot; Luxury Milestones: <b>${(d.bonuses && d.bonuses.luxuryCount) || 0}/${(d.bonuses && d.bonuses.luxuryTotal) || 5}</b></div>
        </div>
        <div class="plf-card">
          <div class="plf-name">💰 Career Earnings Ledger</div>
          <div style="font-size:26px;font-weight:900;color:#7ee787">${fmt$(e.total || 0)}</div>
          <div class="plf-desc">
            Salary &amp; Prizes: <b>${fmt$(e.salary || 0)}</b><br>
            Showmatches &amp; Streams: <b>${fmt$(e.activities || 0)}</b><br>
            Passive Creator Pay: <b>${fmt$(e.creator || 0)}</b> &middot; Shop Spent: <b style="color:#ffd166">${fmt$(e.spent || 0)}</b>
          </div>
        </div>
      </div>

      <div class="plf-card">
        <div class="plf-card-top" style="align-items:center">
          <div>
            <div class="plf-name">All-Time RLCS GOAT Leaderboard (${showTop25Goat ? 'Top 25' : 'Top 11'} of ${leg.totalRanked || 37} Pros &amp; Legends)</div>
            <div style="font-size:11.5px;color:#8fa8c2;margin-top:2px">Includes every active RLCS pro &amp; icon (Turbopolsa, M0nkey M00n, BeastMode, Daniel, Atomic, dralii, zen, Rw9 &amp; live career trophies).</div>
          </div>
          <button type="button" class="plf-btn ghost" data-plf-goat-toggle="1">${showTop25Goat ? 'Show Top 11' : 'Show Top 25'}</button>
        </div>
        <div style="overflow-x:auto">
          <table class="plf-table">
            <thead>
              <tr><th>#</th><th>Player</th><th>Reg</th><th>Worlds</th><th>Majors</th><th>Regionals</th><th>MVPs</th><th>Peak</th><th>GOAT</th><th>Legacy</th></tr>
            </thead>
            <tbody>
              ${((showTop25Goat && leg.leaderboard25) ? leg.leaderboard25 : (leg.leaderboard || [])).map((r) => `
                <tr class="${r.isUser ? 'me' : ''}">
                  <td>#${r.rank}</td>
                  <td>${esc(r.name)}${r.isUser ? ' ⭐' : ''}</td>
                  <td style="color:#7ee8fa;font-size:11px">${esc(r.region || 'RLCS')}</td>
                  <td>${r.worlds}</td>
                  <td>${r.majors}</td>
                  <td>${r.regionals}</td>
                  <td>${r.mvps}</td>
                  <td>${r.peak}</td>
                  <td style="color:#ffd166;font-weight:900">${r.score}</td>
                  <td style="color:#9bb0c9">${esc(r.note)}</td>
                </tr>`).join('')}
              ${(leg.userRow && !((showTop25Goat && leg.leaderboard25 ? leg.leaderboard25 : (leg.leaderboard || [])).some((r) => r.isUser))) ? `
                <tr><td colspan="10" style="text-align:center;color:#64748b;font-size:11px;padding:4px">&bull; &bull; &bull; YOUR CURRENT RANK &bull; &bull; &bull;</td></tr>
                <tr class="me">
                  <td>#${leg.userRow.rank}</td>
                  <td>${esc(leg.userRow.name)} ⭐</td>
                  <td style="color:#7ee8fa;font-size:11px">YOU</td>
                  <td>${leg.userRow.worlds}</td>
                  <td>${leg.userRow.majors}</td>
                  <td>${leg.userRow.regionals}</td>
                  <td>${leg.userRow.mvps}</td>
                  <td>${leg.userRow.peak}</td>
                  <td style="color:#ffd166;font-weight:900">${leg.userRow.score}</td>
                  <td style="color:#d6e6f7">${esc(leg.userRow.note)}</td>
                </tr>` : ''}
            </tbody>
          </table>
        </div>
      </div>

      <div class="plf-grid-2">
        <div class="plf-card">
          <div class="plf-name">Club &amp; Transfer Timeline</div>
          <div class="plf-list">
            ${(leg.clubs && leg.clubs.length) ? leg.clubs.map((cl) => `
              <div class="plf-row">
                <div>
                  <div style="font-weight:800;color:#fff">${esc(cl.teamName)}</div>
                  <div style="font-size:11px;color:#8fa8c2">Joined ${esc(cl.fromDate || 'Start')}${cl.toDate ? ' &rarr; ' + esc(cl.toDate) : ' &rarr; Present'}</div>
                </div>
                <span class="plf-pill">Peak ${cl.peakRating} OVR</span>
              </div>`).join('') : '<div style="color:#8fa8c2;font-size:12px">Your club history will appear here.</div>'}
          </div>
        </div>
        <div class="plf-card">
          <div class="plf-name">Player Rival Head-to-Head</div>
          <div class="plf-list">
            ${(leg.rivalH2H && leg.rivalH2H.length) ? leg.rivalH2H.map((h) => `
              <div class="plf-row">
                <div style="font-weight:800;color:#fff">vs ${esc(h.name)}</div>
                <span class="plf-pill ${h.wins >= h.losses ? 'green' : 'gold'}">${h.wins}W – ${h.losses}L</span>
              </div>`).join('') : '<div style="color:#8fa8c2;font-size:12px">Play rivals in RLCS matches, Feer 1v1s, or Showmatches to track your H2H record.</div>'}
          </div>
        </div>
      </div>`;
  }

  function renderCareerPath(d) {
    const cp = d.careerPath || {};
    const act = cp.active;
    const clubs = cp.availableClubs || [];
    const slLabel = (k) => k === 'quick' ? 'Quick (Bo1/Bo3)' : (k === 'authentic' ? 'Authentic (Bo5/Bo7)' : 'Shortened (Bo3/Bo5)');
    const tierBadge = (t) => t === 'superteam'
      ? '<span class="plf-pill gold">Superteam</span>'
      : t === 'contender'
        ? '<span class="plf-pill" style="color:#d8b4fe;border-color:rgba(192,132,252,.45);background:rgba(168,85,247,.14)">Contender</span>'
        : '<span class="plf-pill green">Accessible</span>';

    const regions = ['ALL', ...Array.from(new Set(clubs.map((c) => c.region).filter(Boolean))).sort()];
    const q = String(pathSearch || '').trim().toLowerCase();
    const filtered = clubs.filter((c) => {
      if (pathRegion !== 'ALL' && c.region !== pathRegion) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.region.toLowerCase().includes(q)) return false;
      return true;
    });

    const showPicker = !act || pathChanging;
    const activeHtml = act ? `
      <div class="plf-card" style="gap:12px;padding:15px 18px;border-color:${act.completed ? 'rgba(126,231,135,.48)' : 'rgba(56,226,255,.32)'}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <div>
            <div style="font-size:11px;font-weight:900;color:#38e2ff;letter-spacing:.08em;text-transform:uppercase">🎯 SEASON DREAM CLUB TARGET</div>
            <div style="font-size:19px;font-weight:900;color:#fff;margin-top:2px">${esc(act.clubName)} <span style="font-size:12px;color:#9bb0c9">(${esc(act.clubRegion)} &middot; ${act.clubAvgOvr} Avg OVR)</span></div>
          </div>
          <div class="plf-btn-row">
            ${tierBadge(act.tier)}
            <span class="plf-pill">${slLabel(act.seriesLength)}</span>
            <span class="plf-pill ${act.completed ? 'green' : ''}">${act.completedCount}/${act.totalCount || (act.objectives || []).length} Complete</span>
            ${act.canSwitch ? `<button type="button" class="plf-btn ghost" data-plf-path-change="1">${pathChanging ? 'Hide Picker' : 'Switch Club'}</button>` : ''}
            ${act.canSwitch ? '<button type="button" class="plf-btn ghost" data-plf-path-clear="1">Clear</button>' : ''}
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:11px;color:#9bb0c9">
          <span style="padding:3px 8px;border-radius:6px;background:rgba(56,226,255,.08);color:#7dd3fc"><b>Official RLCS Only:</b> 3v3 · 2v2 · 1v1 (Excludes 6Mans, Showmatches &amp; FIFAe)</span>
          <span style="padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.05)">Tracked Matches: 3v3 (${act.byMode?.['3v3'] || 0}) &middot; 2v2 (${act.byMode?.['2v2'] || 0}) &middot; 1v1 (${act.byMode?.['1v1'] || 0})</span>
          ${act.insideConn ? `<span style="padding:3px 8px;border-radius:6px;background:rgba(126,231,135,.12);color:#7ee787">🤝 Inside Connection (${esc(act.insideFriendName)} · ${act.insideFriendChem} Chem): -15% Stat Targets!</span>` : ''}
        </div>
        ${act.signed ? '<div style="padding:9px 12px;border-radius:8px;background:rgba(126,231,135,.14);border:1px solid rgba(126,231,135,.4);color:#7ee787;font-weight:800;font-size:12px">🎉 Dream Move Complete! You are now on this club.</div>' : ''}
        ${!act.signed && act.offerSent ? '<div style="padding:9px 12px;border-radius:8px;background:rgba(126,231,135,.14);border:1px solid rgba(126,231,135,.4);color:#7ee787;font-weight:800;font-size:12px">📩 All Objectives Complete! Guaranteed official contract offer sent — check Inbox or Agency → Offers to sign or counter!</div>' : ''}
        ${!act.signed && act.waitingWindow ? '<div style="padding:9px 12px;border-radius:8px;background:rgba(255,209,102,.12);border:1px solid rgba(255,209,102,.4);color:#ffd166;font-weight:800;font-size:12px">✅ All Objectives Complete! Guaranteed contract offer will arrive automatically on Day 1 of the next open transfer window!</div>' : ''}
        <div class="plf-grid-2">
          ${(act.objectives || []).map((o) => `
            <div class="plf-row" style="flex-direction:column;align-items:stretch;gap:6px;padding:10px 12px;${o.isSpecial ? 'grid-column:1 / -1;background:linear-gradient(90deg,rgba(255,209,102,.09),rgba(168,85,247,.08));' : ''}border-color:${o.done ? 'rgba(126,231,135,.45)' : (o.isSpecial ? 'rgba(255,209,102,.45)' : 'rgba(255,255,255,.08)')}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div style="font-weight:800;color:${o.done ? '#7ee787' : (o.isSpecial ? '#ffd166' : '#fff')};font-size:12.5px">${o.done ? '✅' : (o.isSpecial ? '🏆 SPECIAL MISSION:' : '🎯')} ${esc(o.label)}</div>
                <div style="font-weight:900;font-size:12.5px;color:${o.done ? '#7ee787' : (o.isSpecial ? '#ffd166' : '#38e2ff')}">${o.current} / ${o.target}</div>
              </div>
              <div class="plf-bar-wrap" style="width:100%;height:7px"><div class="plf-bar" style="width:${o.pct}%;background:${o.done ? '#7ee787' : (o.isSpecial ? 'linear-gradient(90deg,#f59e0b,#ffd166)' : 'linear-gradient(90deg,#38e2ff,#a855f7)')}"></div></div>
            </div>`).join('')}
        </div>
      </div>` : `
      <div class="plf-card" style="padding:14px 16px;gap:6px">
        <div style="font-size:15px;font-weight:900;color:#fff">🎯 Set Your Season Career Path</div>
        <div style="font-size:12px;color:#9bb0c9">Pick any dream club across any region and click <b>View Challenges</b> to inspect its objectives first. Complete all official RLCS objectives (3v3, 2v2, and 1v1 RLCS — auto-scaled to <b>${slLabel(cp.seriesLength)}</b>, plus a <b>🏆 Special Mission</b> for Contender &amp; Superteam orgs) to earn a <b>guaranteed contract offer</b>!</div>
      </div>`;

    const pickerHtml = showPicker ? `
      <div class="plf-card" style="gap:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div class="plf-name">Choose Target Club (${filtered.length})</div>
          <input type="text" data-plf-path-search="1" value="${esc(pathSearch)}" placeholder="Search club or region..." style="background:rgba(15,23,42,.9);border:1px solid rgba(56,226,255,.35);border-radius:7px;color:#fff;padding:6px 10px;font-size:12px;min-width:200px">
        </div>
        <div class="plf-btn-row">
          ${regions.map((r) => `<button type="button" class="plf-btn ${pathRegion === r ? '' : 'ghost'}" data-plf-path-reg="${esc(r)}">${esc(r)}</button>`).join('')}
        </div>
        <div class="plf-list" style="max-height:420px;overflow-y:auto">
          ${filtered.slice(0, 60).map((c) => {
            const pv = c.preview;
            const isOpen = pathPreviewId === c.id;
            const isAct = act && act.clubId === c.id;
            return `
            <div class="plf-row" style="flex-direction:column;align-items:stretch;gap:8px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                <div>
                  <div style="font-weight:800;color:#fff">${esc(c.name)} <span style="color:#38e2ff;font-size:11px">${esc(c.region)}</span> &middot; <span style="color:#ffd166;font-size:11px">${c.avgOvr} Avg OVR</span></div>
                  <div style="font-size:11px;color:#8fa8c2;display:flex;align-items:center;gap:6px;margin-top:2px;flex-wrap:wrap">
                    ${tierBadge(c.tier)}
                    ${pv && pv.special ? `<span style="color:#ffd166;font-size:10.5px;font-weight:800">🏆 + Special Mission</span>` : ''}
                    ${c.friendName ? `<span style="color:#7ee787">🤝 Friend: ${esc(c.friendName)} (${c.friendChem} Chem · -15% targets)</span>` : ''}
                  </div>
                </div>
                <div class="plf-btn-row">
                  <button type="button" class="plf-btn ghost" data-plf-path-preview="${c.id}">${isOpen ? 'Hide Challenges' : 'View Challenges'}</button>
                  <button type="button" class="plf-btn ${isAct ? 'ghost' : ''}" data-plf-path-set="${c.id}" ${isAct ? 'disabled' : ''}>${isAct ? 'Active Target' : 'Set Target'}</button>
                </div>
              </div>
              ${isOpen && pv ? `
                <div style="padding:10px 12px;border-radius:8px;background:rgba(8,14,26,.78);border:1px solid rgba(56,226,255,.26);display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;font-size:11.5px;color:#dbeafe">
                  <div>🎯 <b>Target OVR:</b> ${pv.ovr} OVR</div>
                  <div>🎯 <b>RLCS Series Wins:</b> ${pv.wins}</div>
                  <div>🎯 <b>RLCS Goals:</b> ${pv.goals}${pv.insideConn ? ' <span style="color:#7ee787">(-15%)</span>' : ''}</div>
                  <div>🎯 <b>RLCS Assists + Saves:</b> ${pv.astSaves}${pv.insideConn ? ' <span style="color:#7ee787">(-15%)</span>' : ''}</div>
                  ${pv.special ? `<div style="grid-column:1 / -1;padding-top:4px;border-top:1px solid rgba(255,209,102,.2);color:#ffd166;font-weight:800">🏆 Special Mission: ${esc(pv.special.label)}</div>` : ''}
                </div>` : ''}
            </div>`;
          }).join('') || '<div style="color:#8fa8c2;font-size:12px">No clubs match your filter.</div>'}
        </div>
      </div>` : '';

    const histHtml = (cp.history && cp.history.length) ? `
      <div class="plf-card" style="gap:8px">
        <div class="plf-name">Past Season Career Paths</div>
        <div class="plf-list">
          ${cp.history.map((h) => `
            <div class="plf-row">
              <div style="font-weight:800;color:#fff">Season ${h.season} &middot; ${esc(h.clubName)} (${esc(h.clubRegion || 'RLCS')})</div>
              <span class="plf-pill ${h.signed ? 'green' : (h.completed ? 'gold' : '')}">${h.signed ? 'SIGNED' : (h.completed ? 'OFFER EARNED' : 'MISSED')}</span>
            </div>`).join('')}
        </div>
      </div>` : '';

    return `${activeHtml}${pickerHtml}${histHtml}`;
  }

  function proLifePageHtml() {
    const d = getData();
    if (!d) {
      return '<div class="plf-scroll"><div class="plf-wrap"><div class="plf-card"><div class="plf-name">Pro Life Hub</div><div class="plf-desc">Load a Player Career save to access RL6Mans, Feer 1v1s, Gear Shop, Chemistry, Career Path, Press Room, and GOAT Legacy.</div></div></div></div>';
    }
    const hasPress = !!(d.interview && d.interview.pending);
    const left = Math.max(0, (d.activities?.weekMax || 2) - (d.activities?.weekUsed || 0));
    const cpAct = d.careerPath && d.careerPath.active;
    const pathBadge = cpAct ? (cpAct.completed ? 'DONE' : `${cpAct.completedCount}/${cpAct.totalCount || (cpAct.objectives || []).length}`) : '';
    const tabs = [
      ['grind', `🎮 Play & Grind (${left}/2)`],
      ['shop', '🛍️ Gear & Lifestyle Shop'],
      ['chem', `🤝 Chemistry (${d.chemistry?.avgTeamChem || 50})`],
      ['path', '🎯 Career Path', pathBadge],
      ['press', '🎙️ Press Room', hasPress ? 'LIVE' : ''],
      ['legacy', `👑 Legacy & GOAT (#${d.legacy?.userRank || 11})`],
    ];
    let body = '';
    if (subTab === 'shop') body = renderShop(d);
    else if (subTab === 'grind') body = renderGrind(d);
    else if (subTab === 'chem') body = renderChem(d);
    else if (subTab === 'path') body = renderCareerPath(d);
    else if (subTab === 'press') body = renderPress(d);
    else body = renderLegacy(d);

    return `
      <div class="plf-scroll">
        <div class="plf-wrap">
          <div class="plf-hero">
            <div>
              <div class="plf-hero-title">PRO LIFE HUB <span class="plf-tag" style="color:#e9d5ff;border-color:rgba(192,132,252,.55)">PLAYER CAREER+</span></div>
              <div class="plf-hero-sub">Play live RL6Mans &amp; Feer 1v1s with real pro bots, upgrade your setup, build chemistry &amp; chase #1 GOAT.</div>
            </div>
            <div class="plf-stats">
              <div class="plf-stat green"><span class="plf-stat-k">Wallet</span><span class="plf-stat-v">${fmt$(d.wallet)}</span></div>
              <div class="plf-stat"><span class="plf-stat-k">Rating</span><span class="plf-stat-v">${d.rating} OVR</span></div>
              <div class="plf-stat purple"><span class="plf-stat-k">Followers</span><span class="plf-stat-v">${fmtN(d.followers)}</span></div>
              <div class="plf-stat gold"><span class="plf-stat-k">Trust</span><span class="plf-stat-v">${d.trust}/100</span></div>
            </div>
          </div>
          <div class="plf-tabs">
            ${tabs.map(([k, lbl, badge]) => `<button type="button" class="plf-tab ${subTab === k ? 'on' : ''}" data-plf-sub="${k}">${lbl}${badge ? ` <span class="plf-dot">${badge}</span>` : ''}</button>`).join('')}
          </div>
          ${body}
        </div>
      </div>`;
  }

  // Helper to render National Flag, 2v2 Split Half-Flag, or 3v3 RL6Mans Shield Icon
  function renderFlag(country) {
    if (!country) return '';
    if (typeof flagHtml === 'function') return '<span class="plf-ml-flag">' + flagHtml(country) + '</span>';
    return '<span class="plf-pill">' + esc(country) + '</span>';
  }

  function renderSplitFlag(c1, c2) {
    const a = String(c1 || '').trim();
    const b = String(c2 || '').trim();
    if (!a && !b) return '';
    if (!b || !a || a.toLowerCase() === b.toLowerCase()) return renderFlag(a || b);
    if (typeof flagHtml === 'function') {
      return `<span class="plf-split-flag" title="${esc(a)} / ${esc(b)}">`
        + `<span class="plf-split-half l">${flagHtml(a)}</span>`
        + `<span class="plf-split-half r">${flagHtml(b)}</span>`
        + `<svg class="plf-split-line" viewBox="0 0 64 44" preserveAspectRatio="none"><line x1="35.5" y1="-1" x2="28.5" y2="45" stroke="#ffffff" stroke-width="2.2" stroke-opacity="0.92"/></svg>`
        + `</span>`;
    }
    return `<span class="plf-pill">${esc(a)} / ${esc(b)}</span>`;
  }

  function renderSideVisual(fx, side, fallbackCountry) {
    const kind = (fx && (fx.sideKind || fx.kind)) || '';
    if (kind === 'sixmans') {
      return rl6mansSideSvg(side, 54, 62);
    }
    const countries = side === 'orange'
      ? (Array.isArray(fx && fx.orangeCountries) ? fx.orangeCountries : [])
      : (Array.isArray(fx && fx.blueCountries) ? fx.blueCountries : []);
    const primary = side === 'orange'
      ? (countries[0] || (fx && (fx.rightCountry || (fx.scorebug && fx.scorebug.rightCountry))) || fallbackCountry || '')
      : (countries[0] || (fx && (fx.leftCountry || (fx.scorebug && fx.scorebug.leftCountry))) || fallbackCountry || '');
    if (kind === 'showmatch' && countries.length >= 2) {
      return renderSplitFlag(primary, countries[1]);
    }
    return renderFlag(primary);
  }

  // Hook vanilla fullTimeHtml so Feer 1v1, Pro 2v2 Showmatch & RL6Mans 3v3 display:
  // - National Flags + Player/Lobby Names (NEVER club logos like Team Heretics)
  // - Accurate YOU (Left) vs OPPONENT (Right) sides, verdict, Shots/Conversion/Saves, and PTS/G/A/SV/SH sheets!
  if (typeof fullTimeHtml === 'function') {
    const origFullTime = fullTimeHtml;
    fullTimeHtml = function () {
      if (typeof ftFx !== 'undefined' && Number(ftFx) >= 99000000) {
        const c = typeof S !== 'undefined' && S ? S.career : null;
        const d = getData();
        const fx = (c && Array.isArray(c.fixtures) && c.fixtures.find((f) => f && f.id === ftFx))
          || (d && d.activities && d.activities.liveMatch && d.activities.liveMatch.id === ftFx ? d.activities.liveMatch : null)
          || (d && d.activities && d.activities.lastCompletedMatch && d.activities.lastCompletedMatch.id === ftFx ? d.activities.lastCompletedMatch : null);
        if (fx) {
          const games = Array.isArray(fx.games) ? fx.games : [];
          const gIdx = Math.min(typeof ftGame !== 'undefined' ? ftGame : Math.max(0, games.length - 1), Math.max(0, games.length - 1));
          const g = games[gIdx] || { homeGoals: 0, awayGoals: 0, homeShots: 0, awayShots: 0, homeSaves: 0, awaySaves: 0, homeLines: [], awayLines: [] };
          const hw = fx.homeWins || 0;
          const aw = fx.awayWins || 0;
          const bo = fx.bestOf || 5;
          const isSeriesOver = !!fx.played;
          const wonGame = (g.homeGoals || 0) > (g.awayGoals || 0);
          const wonSeries = hw > aw;
          const verdictText = isSeriesOver
            ? (wonSeries ? 'SERIES WON' : 'SERIES LOST')
            : (`GAME ${gIdx + 1} ${wonGame ? 'WON' : 'LOST'}`);
          const verdictCls = (isSeriesOver ? wonSeries : wonGame) ? 'win' : 'loss';

          const leftNm = fx.leftName || (fx.scorebug && fx.scorebug.leftName) || (d && d.playerName) || 'YOU';
          const rightNm = fx.rightName || (fx.scorebug && fx.scorebug.rightName) || (fx.rightTeam && fx.rightTeam.name) || 'OPPONENT';
          const leftFlag = renderSideVisual(fx, 'blue', d && d.playerCountry);
          const rightFlag = renderSideVisual(fx, 'orange', '');
          const modeTitle = (fx.modeLabel || 'PRO SHOWMATCH').toUpperCase();

          const hSh = g.homeShots || 0;
          const aSh = g.awayShots || 0;
          const hSv = g.homeSaves || 0;
          const aSv = g.awaySaves || 0;
          const hConv = hSh ? Math.round(((g.homeGoals || 0) / hSh) * 100) : 0;
          const aConv = aSh ? Math.round(((g.awayGoals || 0) / aSh) * 100) : 0;
          const mkBar = (lbl, lv, rv, fmt) => {
            const mx = Math.max(lv, rv, 1);
            const lp = Math.round((lv / mx) * 100);
            const rp = Math.round((rv / mx) * 100);
            const f = fmt || ((v) => v);
            return `<div class="ft-row"><div class="ft-side ft-l"><span class="ft-n">${f(lv)}</span><span class="ft-bar"><i style="width:${lp}%"></i></span></div><div class="ft-k">${esc(lbl)}</div><div class="ft-side ft-r"><span class="ft-bar"><i style="width:${rp}%"></i></span><span class="ft-n">${f(rv)}</span></div></div>`;
          };
          const mkSheet = (lines, title, mine) => {
            const rows = (lines || []).slice().sort((a, b) => (b.points || b.score || 0) - (a.points || a.score || 0));
            return `<div class="ft-sheet${mine ? ' mine' : ''}">`
              + `<div class="ft-sheet-h"><span class="ft-sh-name">${esc(title)}</span><span>PTS</span><span>G</span><span>A</span><span>SV</span><span>SH</span></div>`
              + (rows.length ? rows.map((pl) => {
                const face = (typeof faceHtml === 'function' && pl.id != null) ? faceHtml(pl.name, pl.id, 'ft-sh-face') : '';
                return `<div class="ft-sh-row${pl.me ? ' you' : ''}"><span class="ft-sh-name">${face}<b>${esc(pl.name || '?')}</b></span><span class="ft-sh-pts">${pl.points ?? pl.score ?? 0}</span><span>${pl.goals || 0}</span><span>${pl.assists || 0}</span><span>${pl.saves || 0}</span><span>${pl.shots || 0}</span></div>`;
              }).join('') : `<div class="ft-sh-row"><span class="ft-sh-name"><b>${esc(title)}</b></span><span class="ft-sh-pts">0</span><span>0</span><span>0</span><span>0</span><span>0</span></div>`)
              + '</div>';
          };

          const tabsHtml = games.length > 1
            ? `<div class="ft-tabs"><div class="tabs">${games.map((_, idx) => `<button type="button" class="${idx === gIdx ? 'active' : ''}" data-action="ft-game" data-g="g${idx}">GAME ${idx + 1}</button>`).join('')}</div></div>`
            : '';

          return `<div class="mp ft">
            <div class="mp-title">FULL TIME</div>
            ${tabsHtml}
            <div class="ft-board">
              <div class="ft-verdict ${verdictCls}">${esc(verdictText)}</div>
              <div class="ft-comp">${esc(modeTitle)} &middot; BEST OF ${bo} &middot; SERIES ${hw}&ndash;${aw}</div>
              <div class="ft-head">
                <div class="ft-club ft-club-l">
                  <div class="ft-crest" style="display:grid;place-items:center">${leftFlag || '<span class="plf-pill">BLUE</span>'}</div>
                  <div class="ft-club-text"><div class="ft-club-name">${esc(leftNm)}</div><div class="ft-club-sub">${hw} ${hw === 1 ? 'GAME' : 'GAMES'} WON</div></div>
                </div>
                <div class="ft-score-col">
                  <div class="ft-score"><span>${g.homeGoals || 0}</span><span class="ft-colon">:</span><span>${g.awayGoals || 0}</span></div>
                  <div class="ft-gnum">GAME ${gIdx + 1} OF ${Math.max(1, games.length)}${g.overtime ? ' · OT' : ''}</div>
                </div>
                <div class="ft-club ft-club-r">
                  <div class="ft-crest" style="display:grid;place-items:center">${rightFlag || '<span class="plf-pill gold">ORG</span>'}</div>
                  <div class="ft-club-text"><div class="ft-club-name">${esc(rightNm)}</div><div class="ft-club-sub">${aw} ${aw === 1 ? 'GAME' : 'GAMES'} WON</div></div>
                </div>
              </div>
              <div class="ft-stats">
                ${mkBar('SHOTS', hSh, aSh)}
                ${mkBar('SHOT CONVERSION', hConv, aConv, (v) => v + '%')}
                ${mkBar('SAVES', hSv, aSv)}
              </div>
              <div class="ft-sheets">
                ${mkSheet(g.homeLines, leftNm, true)}
                ${mkSheet(g.awayLines, rightNm, false)}
              </div>
            </div>
            <div class="mp-bar">
              <button class="mp-tile" data-action="ft-close"><span>CONTINUE</span></button>
            </div>
          </div>`;
        }
      }
      return origFullTime.apply(this, arguments);
    };
  }

  // Hook vanilla matchScreenHtml so live RL6Mans / Feer 1v1 / 2v2 Showmatches show Player Names + National Flags + "Match on vs ..."!
  if (typeof matchScreenHtml === 'function') {
    const origMatchScreen = matchScreenHtml;
    matchScreenHtml = function () {
      const c = typeof S !== 'undefined' && S ? S.career : null;
      const d = getData();
      const lm = d && d.activities && d.activities.liveMatch;
      if (c && Number(c.pendingMatch) >= 99000000 && lm) {
        const ms = (typeof S !== 'undefined' && S && S.matchStatus) || { phase: 'launching', msg: 'Getting the match ready...' };
        const oppList = (lm.orangeNames && lm.orangeNames.length) ? lm.orangeNames.join(', ') : lm.rightName;
        const rawMsg = String(ms.msg || 'Getting the match ready...').replace(/\breal bots\b/gi, oppList);
        const isLivePhase = ms.phase === 'live' || /match on/i.test(rawMsg);
        const phaseText = isLivePhase ? `MATCH ON vs ${oppList} — finished games are recorded automatically.` : rawMsg;
        const blueRoster = (lm.blueNames || []).length > 1 ? `<div class="plf-ml-sub">${esc(lm.blueNames.join(' · '))}</div>` : '';
        const orgRoster = (lm.orangeNames || []).length > 1 ? `<div class="plf-ml-sub">${esc(lm.orangeNames.join(' · '))}</div>` : '';
        return `<div class="plf-ml"><div class="plf-ml-card">
          <div class="plf-ml-kicker">${esc(lm.modeLabel)} &middot; BEST OF ${lm.bestOf} &middot; MATCH ON vs ${esc(oppList)}</div>
          <div class="plf-ml-vs">
            <div class="plf-ml-side">
              ${renderSideVisual(lm, 'blue', d.playerCountry)}
              <div class="plf-ml-nm" style="color:#60a5fa">${esc(lm.leftName)}</div>
              ${blueRoster}
            </div>
            <div>
              <div class="plf-ml-score"><span style="color:#38bdf8">${lm.homeWins}</span><span style="color:#475569;font-size:22px">&ndash;</span><span style="color:#fb923c">${lm.awayWins}</span></div>
              <div style="font-size:11px;color:#94a3b8;font-weight:800;margin-top:4px">GAME ${(lm.games ? lm.games.length : 0) + 1} &middot; Bo${lm.bestOf}</div>
            </div>
            <div class="plf-ml-side">
              ${renderSideVisual(lm, 'orange', '')}
              <div class="plf-ml-nm" style="color:#fb923c">${esc(lm.rightName)}</div>
              ${orgRoster}
            </div>
          </div>
          <div class="plf-ml-phase"><span class="plf-ml-dot"></span><span>${esc(phaseText)}</span></div>
          <div style="display:flex;justify-content:center;gap:10px;margin-top:4px">
            <button type="button" class="plf-btn danger" data-plf-abort-live="1">Cancel Match &amp; Return</button>
          </div>
        </div></div>`;
      }
      return origMatchScreen.apply(this, arguments);
    };
  }

  // Full-Time Series Box Score & Leaderboard Modal (automatically opens after live RL6Mans / Feer 1v1 / 2v2 finishes!)
  let openFtModalId = null;
  function renderFullTimeOverlay() {
    const existing = document.getElementById('plf-ft-overlay');
    const d = getData();
    const done = d && d.activities && d.activities.lastCompletedMatch;
    if (!done || !isPCMode()) {
      if (existing) existing.remove();
      return;
    }
    if (!done.seen && openFtModalId !== done.id) {
      openFtModalId = done.id;
    }
    if (openFtModalId !== done.id) {
      if (existing) existing.remove();
      return;
    }
    const blueRows = (done.leaderboard || []).filter((r) => r.team === 0);
    const orgRows = (done.leaderboard || []).filter((r) => r.team === 1);
    const mkRows = (rows, sideCol) => rows.map((r) => `
      <tr class="${r.me ? 'me' : ''}">
        <td style="font-weight:800;color:${sideCol}">${esc(r.name)}${r.me ? ' (You)' : ''}${done.mvpName === r.name ? ' <span class="plf-tag lux" style="margin-left:5px">⭐ MVP</span>' : ''}</td>
        <td>${r.goals}</td><td>${r.assists}</td><td>${r.saves}</td><td>${r.shots}</td><td style="font-weight:900;color:#ffd166">${r.score}</td>
      </tr>`).join('');

    const html = `<div class="plf-ft-modal">
      <div class="plf-card-top" style="align-items:center">
        <div>
          <div style="font-size:11px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:${done.won ? '#4ade80' : '#fb7185'}">${done.won ? '🏆 SERIES VICTORY' : 'SERIES COMPLETE'} &middot; ${esc(done.modeLabel)}</div>
          <div style="font-size:22px;font-weight:900;color:#fff;margin-top:2px">${esc(done.leftName)} <span style="color:#38e2ff">${done.homeWins} &ndash; ${done.awayWins}</span> ${esc(done.rightName)}</div>
        </div>
        <button type="button" class="plf-btn ghost" data-plf-close-ft="1">Close &times;</button>
      </div>
      ${done.summary ? `<div style="padding:10px 14px;border-radius:9px;background:rgba(34,197,94,.14);border:1px solid rgba(74,222,128,.45);color:#bbf7d0;font-size:12.5px;font-weight:800">${esc(done.summary)}</div>` : ''}
      <div class="plf-btn-row" style="justify-content:center">
        ${(done.games || []).map((g, i) => `<span class="plf-pill ${g.homeGoals > g.awayGoals ? 'green' : 'gold'}">Game ${i + 1}: ${g.homeGoals}&ndash;${g.awayGoals}${g.overtime ? ' (OT)' : ''}</span>`).join('')}
      </div>
      <div style="overflow-x:auto">
        <table class="plf-table">
          <thead><tr><th>Player</th><th>Goals</th><th>Assists</th><th>Saves</th><th>Shots</th><th>Score</th></tr></thead>
          <tbody>
            <tr><td colspan="6" style="background:rgba(37,99,235,.22);color:#93c5fd;font-weight:900;font-size:11px;letter-spacing:.08em">BLUE TEAM &mdash; ${esc(done.leftName)}</td></tr>
            ${mkRows(blueRows, '#93c5fd')}
            <tr><td colspan="6" style="background:rgba(234,88,12,.22);color:#fdba74;font-weight:900;font-size:11px;letter-spacing:.08em">ORANGE TEAM &mdash; ${esc(done.rightName)}</td></tr>
            ${mkRows(orgRows, '#fdba74')}
          </tbody>
        </table>
      </div>
      <div style="display:flex;justify-content:flex-end">
        <button type="button" class="plf-btn" data-plf-close-ft="1">Continue Career</button>
      </div>
    </div>`;

    let box = existing;
    if (!box) {
      box = document.createElement('div');
      box.id = 'plf-ft-overlay';
      box.className = 'plf-ft-back';
      document.body.appendChild(box);
    }
    box.innerHTML = html;
  }

  if (typeof render === 'function') {
    const origRenderPlf = render;
    render = function () {
      const out = origRenderPlf.apply(this, arguments);
      try { renderFullTimeOverlay(); } catch { }
      return out;
    };
  }

  if (window.hub && typeof window.hub.on === 'function') {
    window.hub.on('match-recorded', async (ev) => {
      if (ev && Number(ev.fixtureId) >= 99000000) {
        if (typeof window.hub.getState === 'function') {
          const fresh = await window.hub.getState();
          if (fresh && typeof S !== 'undefined') S = fresh;
        }
        openFtModalId = Number(ev.fixtureId);
        if (typeof render === 'function') render();
      }
    });
  }

  // Hook topbar & main tab renderer (Player Career ONLY!)
  if (typeof topbarHtml === 'function' && typeof tabInnerHtml === 'function') {
    const origTop = topbarHtml;
    topbarHtml = function () {
      let h = origTop.apply(this, arguments);
      if (!isPCMode()) return h;
      const d = getData();
      const hasPress = !!(d && d.interview && d.interview.pending);
      const hasLive = !!(d && d.activities && d.activities.liveMatch);
      const badge = hasLive ? ' <span class="plf-dot" style="background:#4ade80">LIVE</span>' : hasPress ? ' <span class="plf-dot">🎙️</span>' : '';
      const btn = '<button class="' + (tab === 'prolife' ? 'active' : '') + '" data-action="tab" data-tab="prolife" style="color:#e9d5ff;text-shadow:0 1px 2px rgba(0,0,0,.95)">Pro Life' + badge + '</button>';
      if (h.includes('data-tab="careerplus"')) {
        return h.replace(/(<button[^>]*data-tab="careerplus"[^>]*>)/, btn + '$1');
      }
      return h.replace(/<button[^>]*data-tab="setup"[^>]*>[\s\S]*?<\/button>/, (m) => m + btn);
    };

    const origInner = tabInnerHtml;
    tabInnerHtml = function () {
      if (tab === 'prolife' && isPCMode()) {
        return proLifePageHtml();
      }
      const h = origInner.apply(this, arguments);
      if (isPCMode() && tab !== 'prolife') {
        const d = getData();
        const p = d && d.interview && d.interview.pending;
        if (p && typeof h === 'string' && !h.includes('plf-press-banner')) {
          const banner = `<div class="plf-press-banner">
            <div><b>🎙️ Post-Match Press Conference Waiting</b> &mdash; <span style="color:#ffd166">${esc(p.eventName)} vs ${esc(p.oppName)} (${esc(p.score)})</span></div>
            <button type="button" class="plf-btn gold" data-plf-open-press="1">Answer Press &rarr;</button>
          </div>`;
          return banner + h;
        }
      }
      return h;
    };
  }

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (t.dataset.plfFeerOpp) {
      feerOppId = String(t.value || '');
      if (typeof render === 'function') render();
    } else if (t.dataset.plfDuoOpp) {
      show2v2OppId = String(t.value || '');
    } else if (t.dataset.plfDuoPartner) {
      show2v2PartnerId = String(t.value || '');
    }
  }, true);

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (t.dataset.plfPathSearch) {
      pathSearch = String(t.value || '');
      if (typeof render === 'function') render();
      const inp = document.querySelector('[data-plf-path-search]');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }
  }, true);

  document.addEventListener('click', async (e) => {
    const t = e.target && e.target.closest ? e.target.closest(
      '[data-plf-sub],[data-plf-cat],[data-plf-buy],[data-plf-sim],[data-plf-play],[data-plf-resume],[data-plf-cancel-live],[data-plf-abort-live],[data-plf-close-ft],[data-plf-shuffle],[data-plf-bo],[data-plf-goat-toggle],[data-plf-hangout],[data-plf-recruit],[data-plf-tone],[data-plf-dismiss],[data-plf-open-press],[data-plf-path-reg],[data-plf-path-preview],[data-plf-path-set],[data-plf-path-change],[data-plf-path-clear]'
    ) : null;
    if (!t) return;
    if (t.dataset.plfPathPreview) {
      const cid = Number(t.dataset.plfPathPreview);
      pathPreviewId = (pathPreviewId === cid) ? null : cid;
      if (typeof render === 'function') render();
      return;
    }
    if (t.dataset.plfPathReg) {
      pathRegion = String(t.dataset.plfPathReg);
      if (typeof render === 'function') render();
      return;
    }
    if (t.dataset.plfPathChange) {
      pathChanging = !pathChanging;
      if (typeof render === 'function') render();
      return;
    }
    if (t.dataset.plfPathSet) {
      pathChanging = false;
      await sendPc({ op: 'set-career-path', clubId: Number(t.dataset.plfPathSet) });
      return;
    }
    if (t.dataset.plfPathClear) {
      pathChanging = false;
      await sendPc({ op: 'clear-career-path' });
      return;
    }
    if (t.dataset.plfCloseFt) {
      openFtModalId = null;
      const ov = document.getElementById('plf-ft-overlay');
      if (ov) ov.remove();
      await sendPc({ op: 'ack-completed-match' }, true);
      return;
    }
    if (t.dataset.plfAbortLive) {
      if (window.hub && typeof window.hub.cancelPlay === 'function') {
        try {
          const stAfter = await window.hub.cancelPlay();
          if (stAfter && typeof S !== 'undefined') S = stAfter;
        } catch { }
      }
      if (typeof setStatus === 'function') setStatus(null, '');
      await sendPc({ op: 'cancel-live-match' });
      return;
    }
    if (t.dataset.plfGoatToggle) {
      showTop25Goat = !showTop25Goat;
      if (typeof render === 'function') render();
      return;
    }
    if (t.dataset.plfSub) {
      subTab = t.dataset.plfSub;
      if (typeof render === 'function') render();
      return;
    }
    if (t.dataset.plfCat) {
      shopCat = t.dataset.plfCat;
      if (typeof render === 'function') render();
      return;
    }
    if (t.dataset.plfBo) {
      feerBestOf = Number(t.dataset.plfBo) === 7 ? 7 : 5;
      if (typeof render === 'function') render();
      return;
    }
    if (t.dataset.plfShuffle) {
      await sendPc({ op: 'shuffle-sixmans' }, true);
      return;
    }
    if (t.dataset.plfOpenPress) {
      subTab = 'press';
      if (typeof tab !== 'undefined') tab = 'prolife';
      if (typeof render === 'function') render();
      return;
    }
    if (t.dataset.plfBuy) {
      await sendPc({ op: 'buy-gear', itemId: t.dataset.plfBuy });
      return;
    }
    if (t.dataset.plfCancelLive) {
      await sendPc({ op: 'cancel-live-match' });
      return;
    }
    if (t.dataset.plfResume) {
      await launchLiveMatch(t.dataset.plfResume, { resume: true });
      return;
    }
    if (t.dataset.plfPlay) {
      const kind = t.dataset.plfPlay;
      const opts = {};
      if (kind === 'feer1v1') {
        opts.bestOf = feerBestOf;
        const fSel = document.querySelector('[data-plf-feer-opp]');
        const fVal = fSel ? fSel.value : feerOppId;
        if (fVal) opts.targetId = Number(fVal);
      } else if (kind === 'showmatch') {
        const oSel = document.querySelector('[data-plf-duo-opp]');
        const pSel = document.querySelector('[data-plf-duo-partner]');
        const oVal = oSel ? oSel.value : show2v2OppId;
        const pVal = pSel ? pSel.value : show2v2PartnerId;
        if (oVal) opts.targetId = Number(oVal);
        if (pVal) opts.partnerId = Number(pVal);
      }
      await launchLiveMatch(kind, opts);
      return;
    }
    if (t.dataset.plfSim) {
      const kind = t.dataset.plfSim;
      const cmd = { op: 'activity', kind };
      if (kind === 'feer1v1') {
        cmd.bestOf = feerBestOf;
        const fSel = document.querySelector('[data-plf-feer-opp]');
        const fVal = fSel ? fSel.value : feerOppId;
        if (fVal) cmd.targetId = Number(fVal);
      } else if (kind === 'showmatch') {
        const oSel = document.querySelector('[data-plf-duo-opp]');
        const pSel = document.querySelector('[data-plf-duo-partner]');
        const oVal = oSel ? oSel.value : show2v2OppId;
        const pVal = pSel ? pSel.value : show2v2PartnerId;
        if (oVal) cmd.targetId = Number(oVal);
        if (pVal) cmd.partnerId = Number(pVal);
      }
      await sendPc(cmd);
      return;
    }
    if (t.dataset.plfHangout) {
      await sendPc({ op: 'chem-hangout', targetId: Number(t.dataset.plfHangout) });
      return;
    }
    if (t.dataset.plfRecruit) {
      await sendPc({ op: 'recruit-friend', targetId: Number(t.dataset.plfRecruit) });
      return;
    }
    if (t.dataset.plfTone) {
      await sendPc({ op: 'interview', tone: t.dataset.plfTone });
      return;
    }
    if (t.dataset.plfDismiss) {
      await sendPc({ op: 'dismiss-interview' }, true);
      return;
    }
  }, true);
})();
