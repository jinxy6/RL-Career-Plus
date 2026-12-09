(function () {
  'use strict';
  if (window.__cpEwcUI) return;
  window.__cpEwcUI = true;

  let subTab = 'overview'; // 'overview' | 'groups' | 'playoffs' | 'teams'
  let launching = false;

  const st = document.createElement('style');
  st.textContent = `
    .ewc-scroll{
      width:100%;height:calc(100vh - 64px);max-height:100%;overflow-y:auto;overflow-x:hidden;
      padding:16px 22px 64px;box-sizing:border-box;
      scrollbar-width:thin;scrollbar-color:rgba(251,191,36,.55) rgba(8,14,24,.45);
    }
    .ewc-scroll::-webkit-scrollbar{width:8px}
    .ewc-scroll::-webkit-scrollbar-track{background:rgba(8,14,24,.45);border-radius:6px}
    .ewc-scroll::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#f59e0b,#d97706);border-radius:6px}
    /* Gold Championship Top-Nav EWC Tab (overrides vanilla .nav button !important) */
    .nav button[data-tab="ewc"],body.cp-themed .nav button[data-tab="ewc"]{
      display:inline-flex!important;align-items:center!important;gap:6px!important;
      color:#fde68a!important;font-weight:900!important;letter-spacing:.08em!important;
      background:linear-gradient(135deg,rgba(245,158,11,.20),rgba(180,83,9,.12))!important;
      border-bottom:2px solid rgba(251,191,36,.65)!important;
      box-shadow:inset 0 0 12px rgba(245,158,11,.14)!important;
      text-shadow:0 1px 4px rgba(0,0,0,.95),0 0 10px rgba(251,191,36,.45)!important;
    }
    .nav button[data-tab="ewc"]:hover,body.cp-themed .nav button[data-tab="ewc"]:hover{
      background:linear-gradient(135deg,rgba(245,158,11,.36),rgba(217,119,6,.24))!important;
      color:#fffbeb!important;border-bottom-color:#fbbf24!important;
    }
    .nav button[data-tab="ewc"].active,body.cp-themed .nav button[data-tab="ewc"].active{
      background:linear-gradient(135deg,#f59e0b,#fbbf24)!important;
      color:#1a1002!important;border-bottom-color:#fef3c7!important;
      text-shadow:none!important;box-shadow:0 0 18px rgba(245,158,11,.45)!important;
    }
    .nav button[data-tab="ewc"] .ewc-nav-logo{
      height:15px!important;width:auto!important;display:inline-block!important;vertical-align:middle!important;
      filter:drop-shadow(0 1px 3px rgba(0,0,0,.85))!important;flex:none!important;
    }
    .nav button[data-tab="ewc"].active .ewc-nav-logo{filter:brightness(0.14)!important}
    .ewc-wrap{display:flex;flex-direction:column;gap:16px;color:#eef4fc;max-width:1360px;margin:0 auto}

    /* Hero Banner */
    .ewc-hero{
      display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;
      padding:18px 22px;border-radius:14px;
      background:linear-gradient(120deg,rgba(180,83,9,.28) 0%,rgba(16,14,10,.96) 50%,rgba(14,24,42,.95) 100%);
      border:1px solid rgba(251,191,36,.42);
      box-shadow:inset 0 3px 0 #f59e0b,0 14px 34px rgba(0,0,0,.5);
    }
    .ewc-brand{display:flex;align-items:center;gap:14px}
    .ewc-brand img{height:38px;width:auto;object-fit:contain;filter:drop-shadow(0 3px 10px rgba(245,158,11,.5))}
    .ewc-title{font:900 20px/1.1 inherit;letter-spacing:.1em;text-transform:uppercase;color:#fef3c7}
    .ewc-sub{font:700 12px/1.35 inherit;color:#d6c396;margin-top:4px}
    .ewc-pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .ewc-stat{
      display:flex;flex-direction:column;padding:7px 13px;border-radius:9px;min-width:98px;
      background:rgba(10,12,18,.9);border:1px solid rgba(251,191,36,.28);
    }
    .ewc-stat-k{font:800 9.5px/1 inherit;letter-spacing:.08em;text-transform:uppercase;color:#b89f6b}
    .ewc-stat-v{font:900 14px/1.2 inherit;color:#fef3c7;margin-top:3px}
    .ewc-stat.live{border-color:rgba(74,222,128,.55);background:rgba(12,28,20,.92)}
    .ewc-stat.live .ewc-stat-v{color:#4ade80}
    .ewc-stat.cyan{border-color:rgba(56,226,255,.45)}
    .ewc-stat.cyan .ewc-stat-v{color:#67e8f9}

    /* Sub-Tabs */
    .ewc-tabs{display:flex;flex-wrap:wrap;gap:8px;padding:6px;border-radius:11px;background:rgba(12,14,22,.9);border:1px solid rgba(251,191,36,.22)}
    .ewc-tab{
      flex:1 1 160px;justify-content:center;padding:10px 14px;border-radius:8px;
      background:transparent;border:1px solid transparent;color:#b8c4d4;
      font:800 12px/1 inherit;letter-spacing:.05em;text-transform:uppercase;cursor:pointer;
      transition:all .14s;display:inline-flex;align-items:center;gap:7px;
    }
    .ewc-tab:hover{background:rgba(251,191,36,.12);color:#fef3c7}
    .ewc-tab.on{
      background:linear-gradient(135deg,rgba(245,158,11,.28),rgba(217,119,6,.16));
      border-color:rgba(251,191,36,.65);color:#fef3c7;box-shadow:0 4px 14px rgba(245,158,11,.18);
    }

    /* Action & Matchup Banner */
    .ewc-banner{
      padding:16px 20px;border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;
      background:linear-gradient(125deg,rgba(15,24,40,.96),rgba(22,18,12,.96));
      border:1px solid rgba(251,191,36,.38);box-shadow:0 10px 26px rgba(0,0,0,.4);
    }
    .ewc-banner.champ{
      background:linear-gradient(125deg,rgba(245,158,11,.28),rgba(18,16,12,.96) 58%,rgba(34,197,94,.18));
      border-color:#fbbf24;box-shadow:0 10px 28px rgba(245,158,11,.22);
    }
    .ewc-banner.matchup{
      border-color:rgba(56,226,255,.55);
      background:linear-gradient(125deg,rgba(8,28,46,.96),rgba(18,16,12,.96));
    }
    .ewc-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .ewc-btn{
      border:1px solid rgba(251,191,36,.48);background:rgba(24,20,12,.94);color:#fef3c7;
      border-radius:8px;padding:9px 15px;font:900 11.5px/1.1 inherit;letter-spacing:.07em;
      text-transform:uppercase;cursor:pointer;transition:all .14s;
    }
    .ewc-btn:hover{border-color:#fde68a;background:#2b2110;color:#fff;transform:translateY(-1px)}
    .ewc-btn:disabled{opacity:.5;cursor:not-allowed;transform:none}
    .ewc-btn.gold{background:linear-gradient(135deg,#b45309,#f59e0b);border-color:#fde68a;color:#1b1102}
    .ewc-btn.gold:hover{filter:brightness(1.1);color:#1b1102}
    .ewc-btn.cyan{background:linear-gradient(135deg,#0284c7,#06b6d4);border-color:#67e8f9;color:#fff}
    .ewc-btn.cyan:hover{filter:brightness(1.1)}

    /* Cards & Grids */
    .ewc-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(520px,1fr));gap:16px}
    .ewc-grid-4{display:grid;grid-template-columns:repeat(auto-fit,minmax(275px,1fr));gap:12px}
    .ewc-card{
      padding:15px 17px;border-radius:12px;background:rgba(13,18,28,.94);
      border:1px solid rgba(251,191,36,.22);display:flex;flex-direction:column;gap:10px;
      box-shadow:0 8px 22px rgba(0,0,0,.35);
    }
    .ewc-card-hd{
      display:flex;align-items:center;justify-content:space-between;gap:8px;
      border-bottom:1px solid rgba(255,255,255,.08);padding-bottom:8px;
    }
    .ewc-card-hd h4{margin:0;font:900 13px/1.2 inherit;letter-spacing:.1em;text-transform:uppercase;color:#fbbf24}
    .ewc-tag{
      font:900 10px/1 inherit;letter-spacing:.07em;text-transform:uppercase;
      padding:3px 7px;border-radius:5px;border:1px solid rgba(255,255,255,.15);color:#cbd5e1;background:rgba(255,255,255,.05);
      white-space:nowrap;
    }
    .ewc-tag.q1{border-color:rgba(74,222,128,.6);color:#4ade80;background:rgba(34,197,94,.16)}
    .ewc-tag.q2{border-color:rgba(56,226,255,.6);color:#67e8f9;background:rgba(6,182,212,.16)}
    .ewc-tag.out{border-color:rgba(248,113,113,.45);color:#fca5a5;background:rgba(239,68,68,.12)}
    .ewc-tag.gold{border-color:rgba(251,191,36,.6);color:#fde68a;background:rgba(245,158,11,.18)}

    /* Inline Club Chip + Logo */
    .ewc-club{display:inline-flex;align-items:center;gap:7px;min-width:0}
    .ewc-club .crest,.ewc-club img.ewc-logo{width:20px;height:20px;min-width:20px;object-fit:contain;border-radius:4px;flex:none}
    .ewc-club-lg .crest,.ewc-club-lg img.ewc-logo{width:34px;height:34px;min-width:34px;object-fit:contain;border-radius:6px;flex:none}
    .ewc-cname{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:800}
    .ewc-reg{font:800 9.5px/1 inherit;text-transform:uppercase;color:#94a3b8;padding:2px 5px;border-radius:4px;background:rgba(255,255,255,.06);flex:none}

    /* Group Standings Table */
    .ewc-tbl{width:100%;border-collapse:collapse;font-size:12px}
    .ewc-tbl th{text-align:left;font:800 10px/1 inherit;letter-spacing:.08em;text-transform:uppercase;color:#8fa3be;padding:5px 7px;border-bottom:1px solid rgba(255,255,255,.08)}
    .ewc-tbl td{padding:7px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:middle}
    .ewc-tbl tr.me td{background:rgba(0,212,255,.12)}
    .ewc-tbl tr.q1 td:first-child{border-left:3px solid #22c55e}
    .ewc-tbl tr.q2 td:first-child{border-left:3px solid #38bdf8}
    .ewc-tbl tr.out td{opacity:.68}
    .ewc-tbl tr.out td:first-child{border-left:3px solid #ef4444}

    /* GSL Match-by-Match Cards (Crystal Clear Who Beat Who!) */
    .ewc-gsl-sec{display:flex;flex-direction:column;gap:8px;margin-top:4px}
    .ewc-gsl-label{
      font:900 10px/1 inherit;letter-spacing:.1em;text-transform:uppercase;color:#94a3b8;
      display:flex;align-items:center;gap:6px;margin-top:4px;
    }
    .ewc-gsl-label::after{content:'';flex:1;height:1px;background:rgba(255,255,255,.08)}
    .ewc-mcard{
      border-radius:9px;background:rgba(9,13,22,.94);border:1px solid rgba(255,255,255,.09);
      overflow:hidden;
    }
    .ewc-mcard.me{border-color:#38e2ff;box-shadow:0 0 0 1px rgba(56,226,255,.25)}
    .ewc-mcard.live-next{border-color:#fbbf24;box-shadow:0 0 14px rgba(245,158,11,.18)}
    .ewc-mcard-hd{
      display:flex;align-items:center;justify-content:space-between;gap:8px;
      padding:5px 10px;background:rgba(255,255,255,.035);border-bottom:1px solid rgba(255,255,255,.06);
      font:800 10px/1 inherit;letter-spacing:.07em;text-transform:uppercase;color:#9fb0c7;
    }
    .ewc-mrow{
      display:flex;align-items:center;justify-content:space-between;gap:8px;
      padding:6px 10px;font-size:12.5px;border-bottom:1px solid rgba(255,255,255,.04);
    }
    .ewc-mrow:last-child{border-bottom:none}
    .ewc-mrow.win{background:rgba(34,197,94,.11);color:#ecfdf5}
    .ewc-mrow.win .ewc-cname{color:#4ade80;font-weight:900}
    .ewc-mrow.lose{opacity:.55}
    .ewc-mrow.lose .ewc-cname{color:#94a3b8}
    .ewc-mscore{
      font:900 13px/1 monospace;min-width:26px;text-align:center;
      padding:3px 7px;border-radius:5px;background:rgba(255,255,255,.06);color:#cbd5e1;
    }
    .ewc-mrow.win .ewc-mscore{background:rgba(34,197,94,.24);color:#4ade80;border:1px solid rgba(74,222,128,.45)}
    .ewc-games-strip{
      padding:4px 10px 6px;font:700 10.5px/1.2 monospace;color:#7e93ad;
      background:rgba(0,0,0,.22);border-top:1px solid rgba(255,255,255,.04);
      display:flex;flex-wrap:wrap;gap:6px;
    }
    .ewc-gchip{padding:1px 5px;border-radius:3px;background:rgba(255,255,255,.05);color:#9fb2ca}

    /* Visual 3-Column Playoffs Bracket */
    .ewc-bracket{
      display:grid;grid-template-columns:repeat(3,minmax(270px,1fr));gap:20px;align-items:stretch;
      overflow-x:auto;padding-bottom:6px;
    }
    .ewc-bcol{display:flex;flex-direction:column;gap:12px;justify-content:space-around}
    .ewc-bcol-title{
      text-align:center;font:900 11.5px/1.2 inherit;letter-spacing:.12em;text-transform:uppercase;
      color:#fbbf24;padding:7px 10px;border-radius:8px;
      background:rgba(245,158,11,.12);border:1px solid rgba(251,191,36,.3);
    }

    /* Schedule Timeline */
    .ewc-sched{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}
    .ewc-day{
      padding:12px 14px;border-radius:10px;background:rgba(10,15,24,.92);
      border:1px solid rgba(255,255,255,.09);display:flex;flex-direction:column;gap:4px;
    }
    .ewc-day.now{border-color:#fbbf24;background:rgba(245,158,11,.12);box-shadow:0 0 18px rgba(245,158,11,.15)}
    .ewc-day.done{border-color:rgba(74,222,128,.35);opacity:.85}
    .ewc-day-num{font:900 10.5px/1 inherit;letter-spacing:.1em;text-transform:uppercase;color:#fbbf24}
    .ewc-day-dt{font:900 14px/1.2 inherit;color:#fff}
    .ewc-day-desc{font-size:11.5px;color:#9eb3cc;line-height:1.35}

    /* Nav button badge */
    .ewc-nav-dot{
      display:inline-block;padding:1.5px 5px;border-radius:999px;font-size:9px;font-weight:900;
      margin-left:4px;vertical-align:middle;
    }
    .ewc-nav-dot.live{background:#22c55e;color:#052e16}
    .ewc-nav-dot.soon{background:rgba(251,191,36,.25);color:#fde68a;border:1px solid rgba(251,191,36,.5)}
  `;
  (document.head || document.documentElement).appendChild(st);

  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function ewcBadgeUri() {
    const a = window.__cpWorldAssets;
    return (a && a.badges && a.badges.ewc) || '';
  }

  function fmtDatePretty(iso) {
    if (!iso || typeof iso !== 'string') return 'TBD';
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[Number(m[2]) - 1] || m[2]} ${Number(m[3])}, ${m[1]}`;
  }

  function fmtMoney(n) {
    return '$' + Math.round(Number(n) || 0).toLocaleString('en-US');
  }

  function renderClubBadge(teamObj, sizeCls) {
    if (!teamObj || !teamObj.name || teamObj.name === 'TBD') {
      return '<span class="ewc-club"><span class="ewc-cname" style="color:#64748b;font-style:italic">TBD</span></span>';
    }
    let logoHtml = '';
    try {
      if (typeof crest === 'function') {
        logoHtml = crest(teamObj, sizeCls === 'lg' ? 'md' : 'sm');
      } else if (typeof logoSrc === 'function' && teamObj.logo) {
        const src = logoSrc(teamObj.logo);
        if (src) logoHtml = '<img class="ewc-logo" src="' + esc(src) + '" alt="">';
      }
    } catch { }
    const reg = teamObj.region ? '<span class="ewc-reg">' + esc(teamObj.region.toUpperCase()) + '</span>' : '';
    return '<span class="ewc-club' + (sizeCls === 'lg' ? ' ewc-club-lg' : '') + '">'
      + logoHtml
      + '<span class="ewc-cname">' + esc(teamObj.name) + '</span>'
      + reg
      + '</span>';
  }

  function renderGameScoresStrip(games) {
    if (!Array.isArray(games) || !games.length) return '';
    const chips = games.map((g, i) => '<span class="ewc-gchip">G' + (i + 1) + ': ' + g.a + '-' + g.b + (g.ot ? ' OT' : '') + '</span>').join('');
    return '<div class="ewc-games-strip">' + chips + '</div>';
  }

  function renderMatchCard(m, myId, extraTag, isNextUser) {
    if (!m) {
      return '<div class="ewc-mcard">'
        + '<div class="ewc-mcard-hd"><span>' + esc(extraTag || 'Upcoming') + '</span><span>TBD</span></div>'
        + '<div class="ewc-mrow"><span style="color:#64748b">Winner / Loser TBD</span><span class="ewc-mscore">-</span></div>'
        + '<div class="ewc-mrow"><span style="color:#64748b">Winner / Loser TBD</span><span class="ewc-mscore">-</span></div>'
        + '</div>';
    }
    const isMe = m.aId === myId || m.bId === myId;
    const aWin = m.played && m.winnerId === m.aId;
    const bWin = m.played && m.winnerId === m.bId;
    const cls = 'ewc-mcard' + (isMe ? ' me' : '') + (isNextUser ? ' live-next' : '');
    const statusTxt = m.played ? 'FINAL · BO' + (m.bestOf || 5) : (isNextUser ? '▶ YOUR MATCH · BO' + (m.bestOf || 5) : 'BO' + (m.bestOf || 5));
    return '<div class="' + cls + '">'
      + '<div class="ewc-mcard-hd">'
      + '<span>' + esc(extraTag || m.label || 'Match') + '</span>'
      + '<span style="color:' + (isNextUser ? '#fde68a' : m.played ? '#4ade80' : '#94a3b8') + '">' + statusTxt + '</span>'
      + '</div>'
      + '<div class="ewc-mrow' + (aWin ? ' win' : (bWin ? ' lose' : '')) + '">'
      + renderClubBadge(m.a)
      + '<span class="ewc-mscore">' + (m.played ? (aWin ? '✓ ' : '') + m.wA : '-') + '</span>'
      + '</div>'
      + '<div class="ewc-mrow' + (bWin ? ' win' : (aWin ? ' lose' : '')) + '">'
      + renderClubBadge(m.b)
      + '<span class="ewc-mscore">' + (m.played ? (bWin ? '✓ ' : '') + m.wB : '-') + '</span>'
      + '</div>'
      + (m.played ? renderGameScoresStrip(m.games) : '')
      + '</div>';
  }

  async function sendEwc(payload, toast) {
    if (!window.hub || typeof window.hub.placeBet !== 'function') return null;
    const res = await window.hub.placeBet({ kind: 'ewc:' + JSON.stringify(payload), ref: 0, teamId: 0, stake: 0 });
    if (res && res.career) S = res;
    if (res && res.cpEwc && S) S.cpEwc = res.cpEwc;
    if (res && res.error && typeof showToast === 'function') {
      showToast(res.error);
    } else if (toast && typeof showToast === 'function') {
      showToast(toast);
    }
    if (res && res.userWonTitle && typeof window.__cpPlayVictoryMusic === 'function') {
      window.__cpPlayVictoryMusic('major', 'Esports World Cup Champion!');
    }
    if (typeof render === 'function') render();
    return res;
  }

  function renderScheduleBlock(ewc) {
    const sc = ewc.schedule || {};
    const cup = ewc.active;
    const stg = cup ? cup.stage : 'upcoming';
    const d1Done = cup && (stg !== 'groups' || cup.groups.every((g) => g.matches.filter((m) => m.slot === 'om1' || m.slot === 'om2' || m.slot === 'win' || m.slot === 'elim').every((m) => m.played) && g.matches.length >= 4));
    const d2Done = cup && stg !== 'groups';
    const d3Done = cup && stg === 'playoffs' && cup.playoffs.qf.length === 4 && cup.playoffs.qf.every((m) => m.played) || stg === 'done';
    const d4Done = stg === 'done';

    const days = [
      { n: 'Day 1 · Groups', dt: fmtDatePretty(sc.startDate), desc: 'Opening Matches (Bo5) + Winners\' & Elimination Matches (Bo5)', now: cup && stg === 'groups' && !d1Done, done: d1Done },
      { n: 'Day 2 · Deciders', dt: fmtDatePretty(sc.day2Date), desc: 'GSL Decider Matches (Bo5) — Top 2 per group advance to Top 8', now: cup && stg === 'groups' && d1Done && !d2Done, done: d2Done },
      { n: 'Day 3 · Quarterfinals', dt: fmtDatePretty(sc.day3Date), desc: 'Single-Elimination Quarterfinals (Bo7) — 2-0 Winners vs 2-1 Runners-Up', now: cup && stg === 'playoffs' && !d3Done, done: d3Done },
      { n: 'Day 4 · Championship Sunday', dt: fmtDatePretty(sc.endDate), desc: 'Semifinals (Bo7), 3rd Place Match (Bo5) & $1M Grand Final (Bo7)', now: cup && stg === 'playoffs' && d3Done && !d4Done, done: d4Done },
    ];
    return '<div class="ewc-card">'
      + '<div class="ewc-card-hd"><h4>📅 Official Riyadh LAN Schedule (' + fmtDatePretty(sc.startDate) + ' – ' + fmtDatePretty(sc.endDate) + ')</h4>'
      + '<span class="ewc-tag gold">Liquipedia Format</span></div>'
      + '<div class="ewc-sched">'
      + days.map((d) => '<div class="ewc-day' + (d.now ? ' now' : d.done ? ' done' : '') + '">'
        + '<div class="ewc-day-num">' + esc(d.n) + (d.now ? ' · LIVE' : d.done ? ' · ✓' : '') + '</div>'
        + '<div class="ewc-day-dt">' + esc(d.dt) + '</div>'
        + '<div class="ewc-day-desc">' + esc(d.desc) + '</div>'
        + '</div>').join('')
      + '</div></div>';
  }

  function renderPrizePoolCard(ewc) {
    const cup = ewc.active;
    const tiers = [
      { pl: '1st Place (Champion)', prize: 400000, tag: 'gold', places: [1] },
      { pl: '2nd Place (Runner-Up)', prize: 180000, tag: 'q2', places: [2] },
      { pl: '3rd Place', prize: 100000, tag: 'q1', places: [3] },
      { pl: '4th Place', prize: 60000, tag: '', places: [4] },
      { pl: '5th–8th (Quarterfinalists)', prize: 40000, tag: '', places: [5] },
      { pl: '9th–12th (Group 3rd)', prize: 15000, tag: 'out', places: [9] },
      { pl: '13th–16th (Group 4th)', prize: 10000, tag: 'out', places: [13] },
    ];
    const rows = tiers.map((t) => {
      let teamsHtml = '<span style="color:#64748b">TBD</span>';
      if (cup && cup.stage === 'done' && Array.isArray(cup.placingsDetailed)) {
        const hit = cup.placingsDetailed.filter((p) => t.places.includes(p.place));
        if (hit.length) {
          teamsHtml = '<div style="display:flex;flex-wrap:wrap;gap:8px">' + hit.map((p) => renderClubBadge(p.team)).join('') + '</div>';
        }
      }
      return '<tr>'
        + '<td><span class="ewc-tag ' + t.tag + '">' + esc(t.pl) + '</span></td>'
        + '<td style="font:900 12.5px/1 monospace;color:#fde68a">' + fmtMoney(t.prize) + '</td>'
        + '<td>' + teamsHtml + '</td>'
        + '</tr>';
    }).join('');

    return '<div class="ewc-card">'
      + '<div class="ewc-card-hd"><h4>💰 Prize Pool Breakdown ($1,000,000 USD)</h4><span class="ewc-tag gold">All 16 Clubs Paid</span></div>'
      + '<table class="ewc-tbl"><thead><tr><th>Placement</th><th>Prize / Club</th><th>Clubs</th></tr></thead><tbody>' + rows + '</tbody></table>'
      + '</div>';
  }

  function renderOverviewSubTab(ewc) {
    const cup = ewc.active;
    const sc = ewc.schedule || {};
    const myId = ewc.userTeamId;
    const nextM = ewc.nextUserMatch;
    let topBanner = '';

    if (!cup) {
      const qualTxt = ewc.userProjectedIn
        ? '✅ Your club is currently in the Top 16 Riyadh qualification zone.'
        : '⚠️ Your club is currently outside the 16-club cutline — climb regional RLCS points before August!';
      let actionHtml = '';
      if (sc.canFastForward) {
        actionHtml = '<button type="button" class="ewc-btn gold" data-ewc-act="advance-to-ewc">⏩ Advance Offseason to Aug 14 (EWC Day 1)</button>';
      } else if (sc.inWindow) {
        actionHtml = '<button type="button" class="ewc-btn gold" data-ewc-act="start">🏆 Open EWC ' + sc.year + ' Draw</button>';
      } else {
        actionHtml = '<span class="ewc-tag gold" style="padding:8px 12px;font-size:11px">🕒 Auto-starts ' + fmtDatePretty(sc.startDate) + ' (' + Math.max(0, sc.daysUntil || 0) + 'd away)</span>';
      }
      topBanner = '<div class="ewc-banner">'
        + '<div>'
        + '<div style="font:900 15px/1.2 inherit;color:#fef3c7;letter-spacing:.06em;text-transform:uppercase">Road to Riyadh · Esports World Cup ' + sc.year + '</div>'
        + '<div style="font-size:12.5px;color:#cbd5e1;margin-top:5px">' + qualTxt + '</div>'
        + '<div style="font-size:11.5px;color:#94a3b8;margin-top:3px">EWC automatically kicks off on <b>' + fmtDatePretty(sc.startDate) + '</b> (right after RLCS Worlds). Advance your season calendar to reach Riyadh!</div>'
        + '</div>'
        + '<div class="ewc-acts">' + actionHtml + '</div>'
        + '</div>';
    } else if (cup.stage === 'done' && cup.champion) {
      topBanner = '<div class="ewc-banner champ">'
        + '<div style="display:flex;align-items:center;gap:14px">'
        + renderClubBadge(cup.champion, 'lg')
        + '<div>'
        + '<div style="font:900 16px/1.2 inherit;color:#fef08a;text-transform:uppercase;letter-spacing:.08em">🏆 ' + esc(cup.champion.name) + ' — Esports World Cup ' + cup.year + ' Champions!</div>'
        + '<div style="font-size:12.5px;color:#e5d5b0;margin-top:4px">Defeated <b>' + esc(cup.runnerUp ? cup.runnerUp.name : '') + '</b> '
        + (cup.playoffs && cup.playoffs.gf ? (cup.playoffs.gf.wA + '–' + cup.playoffs.gf.wB) : '')
        + ' in Riyadh · Winner Prize: <b>$400,000</b>' + (cup.mvpName ? ' · MVP: <b>' + esc(cup.mvpName) + '</b>' : '') + '</div>'
        + '</div></div>'
        + '<div class="ewc-acts"><span class="ewc-tag gold" style="padding:7px 11px;font-size:11px">✓ $1,000,000 LAN Complete</span></div>'
        + '</div>';
    } else if (nextM) {
      topBanner = '<div class="ewc-banner matchup">'
        + '<div style="display:flex;flex-direction:column;gap:8px">'
        + '<div style="font:900 11px/1 inherit;letter-spacing:.1em;text-transform:uppercase;color:#38e2ff">▶ YOUR NEXT RIYADH MATCH · ' + esc(nextM.label) + ' (BO' + nextM.bestOf + ')</div>'
        + '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">'
        + renderClubBadge(nextM.a, 'lg')
        + '<span style="font:900 14px/1 inherit;color:#fbbf24">VS</span>'
        + renderClubBadge(nextM.b, 'lg')
        + '</div>'
        + '</div>'
        + '<div class="ewc-acts">'
        + '<button type="button" class="ewc-btn cyan" data-ewc-act="play-live"' + (launching ? ' disabled' : '') + '>' + (launching ? 'Launching RL…' : '🎮 Play Live in Rocket League (Bo' + nextM.bestOf + ')') + '</button>'
        + '<button type="button" class="ewc-btn gold" data-ewc-act="sim-user">⚡ Sim My Match</button>'
        + '<button type="button" class="ewc-btn" data-ewc-act="sim-round">Sim Round</button>'
        + '<button type="button" class="ewc-btn" data-ewc-act="sim-all">Sim Full EWC</button>'
        + '</div>'
        + '</div>';
    } else {
      topBanner = '<div class="ewc-banner">'
        + '<div>'
        + '<div style="font:900 14px/1.2 inherit;color:#fef3c7;letter-spacing:.06em;text-transform:uppercase">' + esc(cup.phaseLabel || 'Esports World Cup Live') + '</div>'
        + '<div style="font-size:12px;color:#9eb3cc;margin-top:4px">'
        + (cup.userQualified ? 'Your club is awaiting the next stage draw — sim the current round to advance!' : 'Your club did not qualify for this year\'s Riyadh LAN — sim rounds to watch who takes the $1,000,000 trophy.')
        + '</div></div>'
        + '<div class="ewc-acts">'
        + '<button type="button" class="ewc-btn gold" data-ewc-act="sim-round">⚡ Sim Current Round</button>'
        + '<button type="button" class="ewc-btn" data-ewc-act="sim-all">⏩ Sim Rest of EWC</button>'
        + '</div>'
        + '</div>';
    }

    let histHtml = '';
    if (Array.isArray(ewc.history) && ewc.history.length) {
      const hRows = ewc.history.map((h) => '<tr>'
        + '<td style="font:900 12px/1 monospace;color:#fbbf24">EWC ' + h.year + '</td>'
        + '<td style="font-weight:900;color:#4ade80">🏆 ' + esc(h.championName) + '</td>'
        + '<td>' + esc(h.runnerUpName) + (h.score ? ' <span style="color:#94a3b8">(' + esc(h.score) + ')</span>' : '') + '</td>'
        + '<td>' + (h.mvpName ? esc(h.mvpName) : '—') + '</td>'
        + '<td>' + (h.userPlace ? ('#' + h.userPlace + ' (' + fmtMoney(h.userPrize) + ')') : 'DNQ') + '</td>'
        + '</tr>').join('');
      histHtml = '<div class="ewc-card">'
        + '<div class="ewc-card-hd"><h4>🏅 Past Esports World Cup Champions</h4></div>'
        + '<table class="ewc-tbl"><thead><tr><th>Year</th><th>Champion</th><th>Runner-Up</th><th>MVP</th><th>Your Finish</th></tr></thead><tbody>' + hRows + '</tbody></table>'
        + '</div>';
    }

    return topBanner + renderScheduleBlock(ewc) + renderPrizePoolCard(ewc) + histHtml;
  }

  function renderGroupsSubTab(ewc) {
    const cup = ewc.active;
    const myId = ewc.userTeamId;
    const nextM = ewc.nextUserMatch;

    if (!cup) {
      return '<div class="ewc-banner">'
        + '<div><div style="font:900 15px/1.2 inherit;color:#fef3c7">GSL Group Stage Draw Opens ' + fmtDatePretty(ewc.schedule && ewc.schedule.startDate) + '</div>'
        + '<div style="font-size:12px;color:#9eb3cc;margin-top:4px">16 qualified clubs will be snake-seeded into 4 Double-Elimination GSL Groups of 4 (All matches Bo5). Top 2 from each group advance to Playoffs.</div></div>'
        + '<button type="button" class="ewc-btn" data-ewc-sub="teams">View Projected 16 Clubs →</button>'
        + '</div>';
    }

    const groupCards = (cup.groups || []).map((g) => {
      const standRows = (g.standings || []).map((r, idx) => {
        const isMe = r.teamId === myId;
        const stCls = r.status === 'qual1' ? 'q1' : r.status === 'qual2' ? 'q2' : (r.status === 'elim3' || r.status === 'elim4') ? 'out' : '';
        const badge = r.status === 'qual1' ? '<span class="ewc-tag q1">QUALIFIED #1</span>'
          : r.status === 'qual2' ? '<span class="ewc-tag q2">QUALIFIED #2</span>'
          : (r.status === 'elim3' || r.status === 'elim4') ? '<span class="ewc-tag out">ELIMINATED</span>'
          : '<span class="ewc-tag">IN PLAY</span>';
        const diff = (r.gw || 0) - (r.gl || 0);
        return '<tr class="' + (isMe ? 'me ' : '') + stCls + '">'
          + '<td style="font:900 12px/1 monospace;color:#94a3b8;width:28px">#' + (idx + 1) + '</td>'
          + '<td>' + renderClubBadge(r) + '</td>'
          + '<td style="font:900 12px/1 monospace;text-align:center">' + r.w + '-' + r.l + '</td>'
          + '<td style="font:800 11.5px/1 monospace;text-align:center;color:' + (diff > 0 ? '#4ade80' : diff < 0 ? '#f87171' : '#94a3b8') + '">' + r.gw + '-' + r.gl + '</td>'
          + '<td style="text-align:right">' + badge + '</td>'
          + '</tr>';
      }).join('');

      const bySlot = (sl) => (g.matches || []).find((m) => m && m.slot === sl);
      const isGsl = g.format === 'gsl' || !!bySlot('om1');
      let matchesHtml = '';
      if (isGsl) {
        const om1 = bySlot('om1');
        const om2 = bySlot('om2');
        const winM = bySlot('win');
        const elimM = bySlot('elim');
        const decM = bySlot('decider');
        matchesHtml = '<div class="ewc-gsl-sec">'
          + '<div class="ewc-gsl-label">Round 1 · Opening Matches (Bo5)</div>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
          + renderMatchCard(om1, myId, 'Opening 1 (#1 vs #4)', nextM && om1 && nextM.id === om1.id)
          + renderMatchCard(om2, myId, 'Opening 2 (#2 vs #3)', nextM && om2 && nextM.id === om2.id)
          + '</div>'
          + '<div class="ewc-gsl-label">Round 2 · Winners\' (Adv #1) & Elimination (Out)</div>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
          + renderMatchCard(winM, myId, 'Winners\' Match → #1 Seed', nextM && winM && nextM.id === winM.id)
          + renderMatchCard(elimM, myId, 'Elimination Match → Loser Out', nextM && elimM && nextM.id === elimM.id)
          + '</div>'
          + '<div class="ewc-gsl-label">Round 3 · Decider Match (Winner → #2 Seed, Loser Out)</div>'
          + renderMatchCard(decM, myId, 'Decider Match (1-1 vs 1-1)', nextM && decM && nextM.id === decM.id)
          + '</div>';
      } else {
        // Legacy save fallback (round-robin group matches still shown clearly!)
        matchesHtml = '<div class="ewc-gsl-sec">'
          + '<div class="ewc-gsl-label">Group ' + g.id + ' Matches (Bo5)</div>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
          + (g.matches || []).map((m, i) => renderMatchCard(m, myId, 'Match ' + (i + 1), nextM && nextM.id === m.id)).join('')
          + '</div></div>';
      }

      return '<div class="ewc-card">'
        + '<div class="ewc-card-hd"><h4>Group ' + g.id + ' (Double-Elimination GSL)</h4><span class="ewc-tag q1">Top 2 → Playoffs</span></div>'
        + '<table class="ewc-tbl"><thead><tr><th>#</th><th>Club</th><th style="text-align:center">Series</th><th style="text-align:center">Games</th><th style="text-align:right">Status</th></tr></thead><tbody>' + standRows + '</tbody></table>'
        + matchesHtml
        + '</div>';
    }).join('');

    // Quick action bar at top of Group Stage tab too
    let quickBar = '';
    if (cup.stage === 'groups') {
      quickBar = '<div class="ewc-banner" style="padding:12px 16px">'
        + '<div style="font:800 12.5px/1.2 inherit;color:#fde68a">' + esc(cup.phaseLabel) + '</div>'
        + '<div class="ewc-acts">'
        + (nextM ? '<button type="button" class="ewc-btn cyan" data-ewc-act="play-live">🎮 Play Live (' + esc(nextM.a.abbrev) + ' vs ' + esc(nextM.b.abbrev) + ')</button>'
          + '<button type="button" class="ewc-btn gold" data-ewc-act="sim-user">⚡ Sim My Match</button>' : '')
        + '<button type="button" class="ewc-btn" data-ewc-act="sim-round">Sim Current Round</button>'
        + '<button type="button" class="ewc-btn" data-ewc-act="sim-all">Sim All EWC</button>'
        + '</div></div>';
    }

    return quickBar + '<div class="ewc-grid-2">' + groupCards + '</div>';
  }

  function renderPlayoffsSubTab(ewc) {
    const cup = ewc.active;
    const myId = ewc.userTeamId;
    const nextM = ewc.nextUserMatch;

    if (!cup || cup.stage === 'groups') {
      return '<div class="ewc-banner">'
        + '<div><div style="font:900 15px/1.2 inherit;color:#fef3c7">Top 8 Single-Elimination Playoffs (Bo7)</div>'
        + '<div style="font-size:12px;color:#9eb3cc;margin-top:4px">Playoffs begin on <b>' + fmtDatePretty(ewc.schedule && ewc.schedule.day3Date) + '</b> once all 4 GSL Groups finish. Group Winners (2-0) face Group Runners-Up (2-1) in Bo7 Quarterfinals.</div></div>'
        + '<button type="button" class="ewc-btn gold" data-ewc-sub="groups">Go to Group Stage →</button>'
        + '</div>';
    }

    const qfLabels = ['QF 1 · Group A #1 vs B #2', 'QF 2 · Group C #1 vs D #2', 'QF 3 · Group B #1 vs A #2', 'QF 4 · Group D #1 vs C #2'];
    const qfHtml = [0, 1, 2, 3].map((i) => {
      const m = cup.playoffs.qf[i];
      return renderMatchCard(m, myId, qfLabels[i], nextM && m && nextM.id === m.id);
    }).join('');

    const sfHtml = [0, 1].map((i) => {
      const m = cup.playoffs.sf[i];
      return renderMatchCard(m, myId, 'Semifinal ' + (i + 1) + ' (Bo7)', nextM && m && nextM.id === m.id);
    }).join('');

    const gf = cup.playoffs.gf;
    const third = cup.playoffs.third;
    const finalsHtml = renderMatchCard(gf, myId, '🏆 EWC GRAND FINAL (Bo7 · $400K)', nextM && gf && nextM.id === gf.id)
      + '<div style="margin-top:10px">'
      + renderMatchCard(third, myId, '🥉 3rd Place Match (Bo5 · $100K vs $60K)', nextM && third && nextM.id === third.id)
      + '</div>';

    let quickBar = '';
    if (cup.stage === 'playoffs') {
      quickBar = '<div class="ewc-banner" style="padding:12px 16px">'
        + '<div style="font:800 12.5px/1.2 inherit;color:#fde68a">' + esc(cup.phaseLabel) + '</div>'
        + '<div class="ewc-acts">'
        + (nextM ? '<button type="button" class="ewc-btn cyan" data-ewc-act="play-live">🎮 Play Live (' + esc(nextM.a.abbrev) + ' vs ' + esc(nextM.b.abbrev) + ')</button>'
          + '<button type="button" class="ewc-btn gold" data-ewc-act="sim-user">⚡ Sim My Match</button>' : '')
        + '<button type="button" class="ewc-btn" data-ewc-act="sim-round">Sim Current Round</button>'
        + '<button type="button" class="ewc-btn" data-ewc-act="sim-all">Sim Rest of Playoffs</button>'
        + '</div></div>';
    }

    const sc = ewc.schedule || {};
    return quickBar
      + '<div class="ewc-card">'
      + '<div class="ewc-card-hd"><h4>🏆 Riyadh Playoffs Bracket (Single Elimination · Bo7)</h4><span class="ewc-tag gold">' + fmtDatePretty(cup.day3Date || sc.day3Date) + ' – ' + fmtDatePretty(cup.endDate || sc.endDate) + '</span></div>'
      + '<div class="ewc-bracket">'
      + '<div class="ewc-bcol"><div class="ewc-bcol-title">Quarterfinals (Bo7)</div>' + qfHtml + '</div>'
      + '<div class="ewc-bcol"><div class="ewc-bcol-title">Semifinals (Bo7)</div>' + sfHtml + '</div>'
      + '<div class="ewc-bcol"><div class="ewc-bcol-title">Grand Final & 3rd Place</div>' + finalsHtml + '</div>'
      + '</div></div>';
  }

  function renderTeamsSubTab(ewc) {
    const cup = ewc.active;
    const myId = ewc.userTeamId;
    const list = (cup && cup.fieldDetailed && cup.fieldDetailed.length) ? cup.fieldDetailed : (ewc.projectedField || []);

    const cards = list.map((f) => {
      const isMe = f.teamId === myId;
      const rosterHtml = (f.roster || []).map((p) =>
        '<div style="display:flex;justify-content:space-between;font-size:11.5px;padding:3px 6px;border-radius:4px;background:rgba(255,255,255,.03)">'
        + '<span>' + esc(p.name) + '</span>'
        + '<span style="font:800 11px/1 monospace;color:#93c5fd">' + p.rating + ' OVR</span>'
        + '</div>',
      ).join('');
      const slotTag = f.hostSlot ? 'MENA HOST' : ((f.region || '').toUpperCase() + (f.regionRank ? ' #' + f.regionRank : ''));
      return '<div class="ewc-card" style="' + (isMe ? 'border-color:#38e2ff;box-shadow:inset 0 2px 0 #38e2ff' : '') + '">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">'
        + renderClubBadge(f)
        + '<span class="ewc-tag ' + (f.hostSlot ? 'gold' : 'q2') + '">#' + f.seed + ' · ' + esc(slotTag) + '</span>'
        + '</div>'
        + '<div style="font:700 11px/1 inherit;color:#94a3b8">RLCS Points: <b style="color:#fde68a">' + (f.pts || 0) + '</b> · Team OVR: <b style="color:#e2e8f0">' + Math.round(f.str || 75) + '</b></div>'
        + '<div style="display:flex;flex-direction:column;gap:3px">' + (rosterHtml || '<span style="color:#64748b;font-size:11px">Roster locked</span>') + '</div>'
        + '</div>';
    }).join('');

    return '<div class="ewc-card">'
      + '<div class="ewc-card-hd"><h4>🌍 ' + (cup ? 'Official 16 Qualified Clubs' : 'Projected 16-Club Riyadh Field') + '</h4>'
      + '<span class="ewc-tag gold">4 EU · 4 NA · 3 MENA · 2 SAM · 1 OCE · 1 APAC · 1 SSA</span></div>'
      + '<div class="ewc-grid-4">' + cards + '</div>'
      + '</div>';
  }

  function ewcPageHtml() {
    const ewc = (typeof S !== 'undefined' && S && S.cpEwc) || null;
    if (!ewc) {
      return '<div class="ewc-scroll"><div class="ewc-wrap"><div class="ewc-card"><h4>Esports World Cup</h4><p style="color:#94a3b8">Load a Manager or Player Career save to view Esports World Cup Riyadh.</p></div></div></div>';
    }
    const cup = ewc.active;
    const sc = ewc.schedule || {};
    const badge = ewcBadgeUri();
    const yr = sc.year || (cup && cup.year) || 2027;
    const statusLabel = !cup
      ? (sc.daysUntil > 0 ? 'IN ' + sc.daysUntil + ' DAYS' : 'READY')
      : (cup.stage === 'done' ? 'COMPLETE' : cup.stage === 'playoffs' ? 'PLAYOFFS LIVE' : 'GROUPS LIVE');

    let content = '';
    if (subTab === 'groups') content = renderGroupsSubTab(ewc);
    else if (subTab === 'playoffs') content = renderPlayoffsSubTab(ewc);
    else if (subTab === 'teams') content = renderTeamsSubTab(ewc);
    else content = renderOverviewSubTab(ewc);

    return '<div class="ewc-scroll"><div class="ewc-wrap">'
      + '<div class="ewc-hero">'
      + '<div class="ewc-brand">'
      + (badge ? '<img src="' + esc(badge) + '" alt="EWC">' : '')
      + '<div>'
      + '<div class="ewc-title">Esports World Cup ' + yr + ' · Riyadh</div>'
      + '<div class="ewc-sub">' + fmtDatePretty(sc.startDate) + ' – ' + fmtDatePretty(sc.endDate) + ' · Boulevard Riyadh City, Saudi Arabia · 16 Clubs · GSL Groups (Bo5) → Single-Elim Playoffs (Bo7)</div>'
      + '</div></div>'
      + '<div class="ewc-pills">'
      + '<div class="ewc-stat"><span class="ewc-stat-k">Prize Pool</span><span class="ewc-stat-v">$1,000,000</span></div>'
      + '<div class="ewc-stat ' + (cup && cup.stage !== 'done' ? 'live' : 'cyan') + '"><span class="ewc-stat-k">Status</span><span class="ewc-stat-v">' + statusLabel + '</span></div>'
      + '<div class="ewc-stat"><span class="ewc-stat-k">Your Club</span><span class="ewc-stat-v" style="color:' + ((cup ? cup.userQualified : ewc.userProjectedIn) ? '#4ade80' : '#f87171') + '">' + ((cup ? cup.userQualified : ewc.userProjectedIn) ? 'QUALIFIED' : 'OUTSIDE CUT') + '</span></div>'
      + '</div></div>'

      + '<div class="ewc-tabs">'
      + '<button type="button" class="ewc-tab' + (subTab === 'overview' ? ' on' : '') + '" data-ewc-sub="overview">🏟️ Overview & Schedule</button>'
      + '<button type="button" class="ewc-tab' + (subTab === 'groups' ? ' on' : '') + '" data-ewc-sub="groups">📊 Group Stage (GSL)</button>'
      + '<button type="button" class="ewc-tab' + (subTab === 'playoffs' ? ' on' : '') + '" data-ewc-sub="playoffs">🏆 Playoffs Bracket</button>'
      + '<button type="button" class="ewc-tab' + (subTab === 'teams' ? ' on' : '') + '" data-ewc-sub="teams">🌍 Qualified Teams (16)</button>'
      + '</div>'

      + content
      + '</div></div>';
  }

  // Click delegation inside the native EWC tab
  document.addEventListener('click', async (e) => {
    const subBtn = e.target && e.target.closest && e.target.closest('[data-ewc-sub]');
    if (subBtn) {
      e.preventDefault();
      e.stopPropagation();
      subTab = subBtn.getAttribute('data-ewc-sub') || 'overview';
      if (typeof render === 'function') render();
      return;
    }

    const btn = e.target && e.target.closest && e.target.closest('[data-ewc-act]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const act = btn.getAttribute('data-ewc-act');

    if (act === 'open-tab') {
      try { if (typeof closeTopWindow === 'function') closeTopWindow(); } catch { }
      try { if (typeof closeAllWindows === 'function') closeAllWindows(); } catch { }
      try { if (typeof windows !== 'undefined' && Array.isArray(windows)) windows.length = 0; } catch { }
      try { if (typeof tab !== 'undefined') tab = 'ewc'; } catch { }
      if (typeof render === 'function') render();
      return;
    }
    if (act === 'advance-to-ewc') {
      const res = await sendEwc({ op: 'advance-to-ewc' }, 'Arrived in Riyadh — Esports World Cup Group Stage is LIVE!');
      if (res && res.ok) {
        subTab = 'groups';
        if (typeof render === 'function') render();
      }
      return;
    }
    if (act === 'start') {
      const res = await sendEwc({ op: 'start' }, 'Esports World Cup Riyadh is LIVE!');
      if (res && res.ok) {
        subTab = 'groups';
        if (typeof render === 'function') render();
      }
      return;
    }
    if (act === 'sim-user') {
      await sendEwc({ op: 'sim-user' }, 'Simulated your EWC match.');
      return;
    }
    if (act === 'sim-round') {
      await sendEwc({ op: 'sim-round' }, 'Simulated current EWC round.');
      return;
    }
    if (act === 'sim-all') {
      await sendEwc({ op: 'sim-all' }, 'Esports World Cup Riyadh complete!');
      return;
    }
    if (act === 'play-live') {
      if (launching) return;
      launching = true;
      if (typeof render === 'function') render();
      try {
        const res = await sendEwc({ op: 'play-live' });
        if (res && res.ok && res.fixtureId && window.hub && typeof window.hub.playMatch === 'function') {
          if (typeof showToast === 'function') showToast('Launching LIVE EWC Riyadh match in Rocket League...');
          await window.hub.playMatch(res.fixtureId);
        }
      } finally {
        launching = false;
        if (typeof render === 'function') render();
      }
    }
  }, true);

  // Helper returning EWC as a first-class calendar event object (id 'dewc' starts with 'd' so vanilla's cal-event click keeps it as string!)
  function calEwcEvent() {
    const ewc = (typeof S !== 'undefined' && S && S.cpEwc) || null;
    const sc = ewc && ewc.schedule;
    if (!ewc || !sc || !sc.startDate) return null;
    const yr = sc.year || Number(String(sc.startDate).slice(0, 4)) || 2027;
    const cup = ewc.active;
    return {
      id: 'dewc',
      kind: 'ewc',
      name: 'Esports World Cup ' + yr,
      startDate: sc.startDate,
      endDate: sc.endDate || sc.startDate,
      stage: 'ewc',
    };
  }

  function calEwcPanelHtml(ev, simDate) {
    const ewc = (typeof S !== 'undefined' && S && S.cpEwc) || null;
    const sc = (ewc && ewc.schedule) || {};
    const cup = ewc && ewc.active;
    const badge = ewcBadgeUri();
    const qual = cup ? !!cup.userQualified : !!(ewc && ewc.userProjectedIn);
    const statusTxt = cup
      ? (cup.stage === 'done'
        ? ('Completed · Champion: ' + (cup.championName || 'TBD') + (cup.mvpName ? ' (MVP: ' + cup.mvpName + ')' : ''))
        : (cup.phaseLabel || 'LIVE in Riyadh'))
      : (sc.daysUntil > 0 ? ('Starts in ' + sc.daysUntil + ' day' + (sc.daysUntil === 1 ? '' : 's') + ' · Auto-starts on ' + fmtDatePretty(sc.startDate)) : 'Opening in Riyadh');
    let simBtn = '';
    try {
      if (typeof simToButtonHtml === 'function' && typeof fmtDateShort === 'function') {
        simBtn = simToButtonHtml(simDate, 'Sim to ' + fmtDateShort(simDate));
      }
    } catch { }
    return '<div class="tb-head">'
      + '<span class="tb-swatch" style="background:#f59e0b"></span>'
      + (badge ? '<img src="' + esc(badge) + '" alt="" style="height:16px;width:auto;vertical-align:middle;margin-right:6px">' : '')
      + esc(ev.name) + '</div>'
      + '<div class="ev-dates">' + fmtDatePretty(ev.startDate) + ' – ' + fmtDatePretty(ev.endDate) + '</div>'
      + simBtn
      + '<div class="ev-meaning"><div class="ev-meaning-row">'
      + '<div class="ev-tag" style="background:rgba(245,158,11,.2);color:#fde68a;border:1px solid rgba(251,191,36,.45)">RIYADH LAN · $1,000,000</div>'
      + '<div class="ev-feeds" style="margin-top:6px">16 Clubs (4 EU · 4 NA · 3 MENA · 2 SAM · 1 OCE · 1 APAC · 1 SSA). Double-Elimination GSL Groups (Bo5) → Top 8 Single-Elim Playoffs (Bo7) + 3rd Place (Bo5).</div>'
      + '<div class="ev-feeds" style="margin-top:6px;color:#fde68a;font-weight:700">' + esc(statusTxt) + '</div>'
      + '<div class="ev-feeds" style="margin-top:4px;color:' + (qual ? '#4ade80' : '#f87171') + ';font-weight:800">Your Club: ' + (qual ? 'QUALIFIED' : 'OUTSIDE TOP CUT') + '</div>'
      + '</div></div>'
      + '<button type="button" class="btn primary sm" data-ewc-act="open-tab" style="margin-top:10px;background:linear-gradient(135deg,#f59e0b,#d97706);color:#1a1002;font-weight:900;border:none">🏆 Open Esports World Cup →</button>';
  }

  // Hook vanilla's native topbarHtml(), tabInnerHtml(), AND Season Calendar functions
  function installNativeTabHooks() {
    if (typeof topbarHtml !== 'function' || typeof tabInnerHtml !== 'function') {
      setTimeout(installNativeTabHooks, 250);
      return;
    }
    if (topbarHtml.__cpEwcTabHooked) return;

    const origTop = topbarHtml;
    topbarHtml = function cpEwcTopbarHtml() {
      const h = origTop.apply(this, arguments);
      if (typeof h !== 'string' || h.includes('data-tab="ewc"')) return h;
      const ewc = (typeof S !== 'undefined' && S && S.cpEwc) || null;
      const cup = ewc && ewc.active;
      const sc = ewc && ewc.schedule;
      const badge = ewcBadgeUri();
      const isLive = !!(cup && cup.stage !== 'done');
      const dot = isLive
        ? '<span class="ewc-nav-dot live">LIVE</span>'
        : (sc && sc.daysUntil > 0 && sc.daysUntil <= 30 ? '<span class="ewc-nav-dot soon">' + sc.daysUntil + 'D</span>' : '');
      const logoImg = badge ? '<img class="ewc-nav-logo" src="' + esc(badge) + '" alt="">' : '🏆 ';
      const btn = '<button class="' + (typeof tab !== 'undefined' && tab === 'ewc' ? 'active' : '') + '" data-action="tab" data-tab="ewc">' + logoImg + '<span>EWC</span>' + dot + '</button>';

      if (h.includes('data-tab="prolife"')) {
        return h.replace(/(<button[^>]*data-tab="prolife"[^>]*>)/, btn + '$1');
      }
      if (h.includes('data-tab="careerplus"')) {
        return h.replace(/(<button[^>]*data-tab="careerplus"[^>]*>)/, btn + '$1');
      }
      if (h.includes('data-tab="setup"')) {
        return h.replace(/(<button[^>]*data-tab="setup"[^>]*>[\s\S]*?<\/button>)/, '$1' + btn);
      }
      if (h.includes('data-tab="season"')) {
        return h.replace(/(<button[^>]*data-tab="season"[^>]*>[\s\S]*?<\/button>)/, '$1' + btn);
      }
      return h + btn;
    };
    topbarHtml.__cpEwcTabHooked = true;

    const origInner = tabInnerHtml;
    tabInnerHtml = function cpEwcTabInnerHtml() {
      if (typeof tab !== 'undefined' && tab === 'ewc') {
        return ewcPageHtml();
      }
      return origInner.apply(this, arguments);
    };

    // Native Season Calendar hooks: adds Esports World Cup YYYY to SELECT EVENT pills,
    // paints Aug 14–17 gold on the August calendar grid, supports Sim to Date, and opens EWC tab!
    if (typeof calEventList === 'function' && !calEventList.__cpEwcHooked) {
      const origList = calEventList;
      calEventList = function cpEwcCalEventList() {
        const list = origList.apply(this, arguments);
        const ev = calEwcEvent();
        if (ev && Array.isArray(list) && !list.some((x) => x && x.id === 'dewc')) {
          const idx = list.findIndex((x) => x && x.startDate > ev.startDate);
          list.splice(idx < 0 ? list.length : idx, 0, ev);
        }
        return list;
      };
      calEventList.__cpEwcHooked = true;
    }
    if (typeof calEventNow === 'function' && !calEventNow.__cpEwcHooked) {
      const origNow = calEventNow;
      calEventNow = function cpEwcCalEventNow() {
        if (typeof calEvent !== 'undefined' && calEvent === 'dewc' && calEwcEvent()) return 'dewc';
        return origNow.apply(this, arguments);
      };
      calEventNow.__cpEwcHooked = true;
    }
    if (typeof calEventById === 'function' && !calEventById.__cpEwcHooked) {
      const origById = calEventById;
      calEventById = function cpEwcCalEventById(id) {
        if (id === 'dewc') return calEwcEvent();
        return origById.apply(this, arguments);
      };
      calEventById.__cpEwcHooked = true;
    }
    if (typeof calColour === 'function' && !calColour.__cpEwcHooked) {
      const origCol = calColour;
      calColour = function cpEwcCalColour(ev) {
        if (ev && ev.kind === 'ewc') return '#f59e0b';
        return origCol.apply(this, arguments);
      };
      calColour.__cpEwcHooked = true;
    }
    if (typeof calendarBigHtml === 'function' && !calendarBigHtml.__cpEwcHooked) {
      const origBig = calendarBigHtml;
      calendarBigHtml = function cpEwcCalendarBigHtml() {
        let h = origBig.apply(this, arguments);
        const curEvId = typeof calEventNow === 'function' ? calEventNow() : null;
        if (curEvId === 'dewc' && (typeof simTo === 'undefined' || !simTo) && (typeof calDay === 'undefined' || !calDay)) {
          const ev = calEwcEvent();
          if (ev && typeof h === 'string') {
            const simD = (typeof calEventDay !== 'undefined' && calEventDay && calEventDay >= ev.startDate && calEventDay <= ev.endDate)
              ? calEventDay
              : ev.startDate;
            const panel = calEwcPanelHtml(ev, simD);
            // Replace vanilla's generic right-hand event detail block with our EWC detail panel
            const tbHeadIdx = h.indexOf('<div class="tb-head">');
            if (tbHeadIdx !== -1) {
              const tailIdx = h.lastIndexOf('</div></div></div>');
              if (tailIdx !== -1 && tailIdx > tbHeadIdx) {
                h = h.slice(0, tbHeadIdx) + panel + h.slice(tailIdx);
              }
            }
          }
        }
        return h;
      };
      calendarBigHtml.__cpEwcHooked = true;
    }

    if (typeof render === 'function') {
      try { render(); } catch { }
    }
  }

  installNativeTabHooks();
})();
