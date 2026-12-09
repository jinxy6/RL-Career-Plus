(function () {
  'use strict';
  if (window.__cpWorldUI) return;
  window.__cpWorldUI = true;

  const DATA = window.__cpWorldAssets || { byFile: {}, byName: {}, badges: {}, wcBadgeMode: 'fifae', stats: {} };
  const STORAGE_KEY = 'cp_wc_badge_mode';

  function getBadgeMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'fifae' || saved === 'enc' || saved === 'flag') return saved;
    } catch { }
    return (DATA.wcBadgeMode === 'enc' || DATA.wcBadgeMode === 'flag') ? DATA.wcBadgeMode : 'fifae';
  }

  function setBadgeMode(mode) {
    const clean = (mode === 'enc' || mode === 'flag') ? mode : 'fifae';
    try { localStorage.setItem(STORAGE_KEY, clean); } catch { }
    DATA.wcBadgeMode = clean;
    try { console.log('__CP_WC_BADGE_MODE__:' + clean); } catch { }
    try { if (typeof render === 'function') render(); } catch { }
    setTimeout(enhanceDom, 30);
  }

  window.__cpGetWcBadgeMode = getBadgeMode;
  window.__cpSetWcBadgeMode = setBadgeMode;

  function lookupLogoUri(logoFile, teamName) {
    if (logoFile) {
      const clean = String(logoFile).replace(/^.*[/\\]/, '');
      const hit = DATA.byFile[clean] || DATA.byFile[clean.toLowerCase()];
      if (hit) return hit;
    }
    if (teamName) {
      const hit = DATA.byName[String(teamName).trim().toLowerCase()];
      if (hit) return hit;
    }
    return '';
  }

  // Inject crisp styling for Liquipedia logo overrides & FIFAe / ENC national team crests
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .cp-nat-crest{
      position:relative!important;overflow:visible!important;
      display:inline-flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;
      border-radius:8px!important;clip-path:none!important;
      background:linear-gradient(160deg,#152236 0%,#0b1320 100%)!important;
      border:1px solid rgba(56,226,255,.45)!important;
      box-shadow:0 2px 8px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.15)!important;
      padding:3px 3px 11px 3px!important;box-sizing:border-box!important;
    }
    .cp-nat-crest.cp-nat-enc{
      border-color:rgba(245,185,66,.55)!important;
      background:linear-gradient(160deg,#1f1a10 0%,#0d111a 100%)!important;
    }
    .cp-nat-crest .cp-nat-flag{
      width:100%!important;height:100%!important;object-fit:cover!important;
      border-radius:4px!important;border:1px solid rgba(255,255,255,.22)!important;
      display:block!important;
    }
    .cp-nat-crest .cp-nat-tag{
      position:absolute;left:50%;bottom:1px;transform:translateX(-50%);
      height:10px;min-width:24px;max-width:92%;padding:1px 4px;border-radius:3px;
      background:rgba(4,9,18,.94);border:1px solid rgba(56,226,255,.45);
      display:inline-flex;align-items:center;justify-content:center;gap:2px;
      pointer-events:none;box-sizing:border-box;
    }
    .cp-nat-crest.cp-nat-enc .cp-nat-tag{border-color:rgba(245,185,66,.65)}
    .cp-nat-crest .cp-nat-tag img{
      height:7px!important;width:auto!important;max-width:28px!important;object-fit:contain!important;display:block!important;
    }
    .cp-nat-crest.sm,.cp-nat-crest.xs{padding:2px 2px 8px 2px!important;border-radius:5px!important}
    .cp-nat-crest.sm .cp-nat-tag,.cp-nat-crest.xs .cp-nat-tag{height:8px;min-width:16px;padding:0 2px}
    .cp-nat-crest.sm .cp-nat-tag img,.cp-nat-crest.xs .cp-nat-tag img{height:5.5px!important}
    .cp-wc-brand-bar{
      display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;
      margin:0 0 12px 0;padding:10px 14px;border-radius:9px;
      background:linear-gradient(120deg,rgba(0,212,255,.15),rgba(13,20,34,.92) 55%,rgba(245,185,66,.12));
      border:1px solid rgba(56,226,255,.35);box-shadow:inset 0 2px 0 #00d4ff;
    }
    .cp-wc-brand-bar.enc{
      background:linear-gradient(120deg,rgba(245,185,66,.18),rgba(16,18,28,.94) 55%,rgba(168,85,247,.12));
      border-color:rgba(245,185,66,.45);box-shadow:inset 0 2px 0 #f5b942;
    }
    .cp-wc-brand-left{display:flex;align-items:center;gap:11px;min-width:0}
    .cp-wc-brand-logo{height:24px;width:auto;max-width:96px;object-fit:contain;filter:drop-shadow(0 1px 4px rgba(0,0,0,.7))}
    .cp-wc-brand-title{font:900 13px/1.15 inherit;letter-spacing:.08em;text-transform:uppercase;color:#fff}
    .cp-wc-brand-sub{font:700 11px/1.25 inherit;color:#a5c7e4;margin-top:2px}
    .cp-wc-brand-pills{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
    .cp-wc-pill{
      border:1px solid #2b415e;background:#101a2a;color:#a9c2dc;border-radius:6px;
      padding:5px 10px;font:800 10.5px/1.1 inherit;letter-spacing:.06em;text-transform:uppercase;
      cursor:pointer;transition:all .14s;display:inline-flex;align-items:center;gap:5px;
    }
    .cp-wc-pill:hover{border-color:#38e2ff;color:#fff;background:#18273e}
    .cp-wc-pill.on{background:linear-gradient(135deg,#0284c7,#00d4ff);border-color:#67e8f9;color:#041521}
    .cp-wc-pill.on.enc{background:linear-gradient(135deg,#d97706,#f5b942);border-color:#fde68a;color:#1c1202}
    .cp-wc-pill img{height:10px;width:auto;object-fit:contain}
    .cp-t32-card{
      margin:0 0 12px 0;padding:10px 14px;border-radius:9px;
      background:linear-gradient(125deg,rgba(14,26,44,.94),rgba(10,16,28,.96));
      border:1px solid rgba(56,226,255,.32);border-left:3px solid #38e2ff;
      color:#dbeafe;font-size:12px;
    }
    .cp-t32-hd{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;cursor:pointer}
    .cp-t32-title{font:900 12px/1.2 inherit;letter-spacing:.08em;text-transform:uppercase;color:#7ee8fa;display:flex;align-items:center;gap:7px}
    .cp-t32-pill{padding:2px 7px;border-radius:4px;font:800 10px/1.1 inherit;letter-spacing:.06em;text-transform:uppercase;background:rgba(56,226,255,.16);border:1px solid rgba(56,226,255,.4);color:#7ee8fa}
    .cp-t32-pill.upset{background:rgba(245,158,11,.2);border-color:rgba(251,191,36,.5);color:#fde68a}
    .cp-t32-body{margin-top:10px;padding-top:9px;border-top:1px solid rgba(255,255,255,.08);display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}
    .cp-t32-row{padding:6px 9px;border-radius:6px;background:rgba(15,24,38,.85);border:1px solid rgba(255,255,255,.08);display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px}
    .cp-t32-row.upset{border-color:rgba(251,191,36,.42);background:linear-gradient(90deg,rgba(245,158,11,.12),rgba(15,24,38,.9))}
    .cp-t32-win{color:#7ee787;font-weight:800}
    .cp-t32-lose{color:#94a3b8}
    .cp-t32-sc{font:800 11px/1 monospace;color:#fff;padding:2px 6px;border-radius:4px;background:rgba(255,255,255,.08)}
  `;
  (document.head || document.documentElement).appendChild(styleEl);

  // 1. Wrap vanilla logoSrc() directly so fixed Liquipedia PNGs render everywhere in UI
  try {
    if (typeof logoSrc === 'function' && !logoSrc.__cpWorldWrapped) {
      const origLogoSrc = logoSrc;
      logoSrc = function cpWorldLogoSrc(logo) {
        const uri = lookupLogoUri(logo, '');
        if (uri) return uri;
        return origLogoSrc.apply(this, arguments);
      };
      logoSrc.__cpWorldWrapped = true;
    }
  } catch { }

  // 2. Wrap vanilla crest() so:
  //    a) Overridden clubs render full-frame without stale vanilla logoCrops clipping
  //    b) National teams show sleek FIFAe or ENC competition badge frame (when enabled)
  try {
    if (typeof crest === 'function' && !crest.__cpWorldWrapped) {
      const origCrest = crest;
      crest = function cpWorldCrest(team, cls) {
        if (team && team.national) {
          const mode = getBadgeMode();
          const badgeUri = mode === 'fifae' ? DATA.badges.fifae : mode === 'enc' ? DATA.badges.enc : '';
          const flagsMap = (typeof S !== 'undefined' && S && S.flags) || {};
          const flagFile = flagsMap[team.nation];
          if (badgeUri && flagFile) {
            const safeCls = (cls || '') + ' cp-nat-crest' + (mode === 'enc' ? ' cp-nat-enc' : '');
            const alt = String(team.abbrev || team.nation || '').replace(/"/g, '&quot;');
            const tagAlt = mode === 'enc' ? 'ENC' : 'FIFAe';
            return '<div class="crest logo ' + safeCls + '" title="' + alt + ' · ' + tagAlt + '">'
              + '<img class="cp-nat-flag" src="flags/' + encodeURI(flagFile) + '" alt="' + alt + '">'
              + '<span class="cp-nat-tag"><img src="' + badgeUri + '" alt="' + tagAlt + '"></span>'
              + '</div>';
          }
        }
        if (team && !team.national) {
          const uri = lookupLogoUri(team.logo, team.name);
          if (uri) {
            const alt = String(team.abbrev || team.name || '').replace(/"/g, '&quot;');
            return '<div class="crest logo ' + (cls || '') + '"><img src="' + uri + '" alt="' + alt + '" style="object-fit:contain;width:100%;height:100%"></div>';
          }
        }
        return origCrest.apply(this, arguments);
      };
      crest.__cpWorldWrapped = true;
    }
  } catch { }

  let t32Expanded = false;

  // 3. DOM fallback + World Cup FIFAe/ENC header switcher bar + Top 32 Qualifier summary card
  function enhanceDom() {
    // Patch any already-rendered <img> pointing to overridden logos/
    const imgs = document.querySelectorAll('img[src*="logos/"]');
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      if (img.dataset.cpLogoPatched) continue;
      const src = img.getAttribute('src') || '';
      const uri = lookupLogoUri(decodeURIComponent(src), img.getAttribute('alt') || '');
      if (uri) {
        img.src = uri;
        img.style.objectFit = 'contain';
        img.style.removeProperty('transform');
        img.style.removeProperty('clip-path');
        img.dataset.cpLogoPatched = '1';
      }
    }

    // Inject collapsible Top 32 Open Qualifier Results card on Season / Events view
    try {
      const cpWorld = (typeof S !== 'undefined' && S && S.cpWorld) || null;
      const quals = cpWorld && Array.isArray(cpWorld.qualifiers) ? cpWorld.qualifiers : [];
      if (quals.length) {
        const latest = quals[quals.length - 1];
        const seasonTab = document.querySelector('[data-action="league-view"], .ev-head, .bracket, .gsl');
        if (seasonTab) {
          const container = seasonTab.closest('.view, .panel, .win-body, main') || seasonTab.parentElement;
          if (container && !container.querySelector('.cp-t32-card')) {
            const card = document.createElement('div');
            card.className = 'cp-t32-card';
            const upsets = Array.isArray(latest.upsets) ? latest.upsets : [];
            const r2 = Array.isArray(latest.round2) ? latest.round2 : [];
            const userNote = latest.userSummary
              ? (latest.userSummary.status === 'invited'
                ? 'Your club (# ' + latest.userSummary.seed + ') Direct Main Event Invite'
                : latest.userSummary.status === 'qualified'
                  ? 'Your club (#' + latest.userSummary.seed + ') qualified through Top 32 Play-In!'
                  : 'Your club (#' + latest.userSummary.seed + ') finished ' + latest.userSummary.status.toUpperCase())
              : '';
            const escH = (v) => String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
            const rowsHtml = r2.map((m) => {
              const aWon = m.winnerId === m.aId;
              return '<div class="cp-t32-row' + (m.upset ? ' upset' : '') + '">'
                + '<span><b class="' + (aWon ? 'cp-t32-win' : 'cp-t32-lose') + '">#' + m.aSeed + ' ' + escH(m.aName) + '</b>'
                + ' vs <b class="' + (!aWon ? 'cp-t32-win' : 'cp-t32-lose') + '">#' + m.bSeed + ' ' + escH(m.bName) + '</b>'
                + (m.upset ? ' <span class="cp-t32-pill upset">Upset</span>' : '')
                + '</span><span class="cp-t32-sc">' + m.wA + '-' + m.wB + '</span></div>';
            }).join('');
            card.innerHTML = ''
              + '<div class="cp-t32-hd" data-cp-t32-tog="1">'
              + '<div class="cp-t32-title">Top 32 Open Qualifier · ' + escH(latest.eventName || 'Open')
              + '<span class="cp-t32-pill">' + (latest.totalTeams || 32) + ' Clubs → Top 16</span>'
              + (upsets.length ? '<span class="cp-t32-pill upset">' + upsets.length + ' Upset' + (upsets.length > 1 ? 's' : '') + '</span>' : '')
              + '</div>'
              + '<div style="font-size:11px;color:#9cc2e4">' + (userNote ? escH(userNote) + ' · ' : '') + (t32Expanded ? 'Hide Bracket ▲' : 'Show Qualifying Round ▼') + '</div>'
              + '</div>'
              + (t32Expanded ? '<div class="cp-t32-body">' + rowsHtml + '</div>' : '');
            card.addEventListener('click', (e) => {
              if (!e.target.closest('[data-cp-t32-tog]')) return;
              t32Expanded = !t32Expanded;
              card.remove();
              enhanceDom();
            });
            const anchor = container.querySelector('.ev-head, .tab-strip') || container.firstChild;
            if (anchor && anchor.parentElement === container) {
              container.insertBefore(card, anchor.nextSibling);
            } else {
              container.insertBefore(card, container.firstChild);
            }
          }
        }
      }
    } catch { }

    // Inject sleek FIFAe / ENC badge switcher banner at top of World Cup view
    const wcViewBtn = document.querySelector('button[data-action="wc-view"]');
    if (wcViewBtn) {
      const host = wcViewBtn.closest('.wc, .view, .panel, .win-body, main') || wcViewBtn.parentElement && wcViewBtn.parentElement.parentElement;
      if (host && !host.querySelector('.cp-wc-brand-bar')) {
        const mode = getBadgeMode();
        const isEnc = mode === 'enc';
        const badgeUri = mode === 'enc' ? DATA.badges.enc : DATA.badges.fifae;
        const bar = document.createElement('div');
        bar.className = 'cp-wc-brand-bar' + (isEnc ? ' enc' : '');
        const title = isEnc
          ? 'Esports Nations Cup (ENC)'
          : mode === 'fifae'
            ? 'FIFAe World Cup'
            : 'International World Cup';
        const extraNations = (DATA.stats && DATA.stats.extraNations) || 19;
        const extraPlayers = (DATA.stats && DATA.stats.extraPlayers) || 82;
        const sub = 'RL Career+ World Pack · +' + extraPlayers + ' Liquipedia internationals across ' + extraNations + ' nations';
        bar.innerHTML = ''
          + '<div class="cp-wc-brand-left">'
          + (badgeUri ? '<img class="cp-wc-brand-logo" src="' + badgeUri + '" alt="' + title + '">' : '')
          + '<div><div class="cp-wc-brand-title">' + title + '</div><div class="cp-wc-brand-sub">' + sub + '</div></div>'
          + '</div>'
          + '<div class="cp-wc-brand-pills">'
          + '<button type="button" class="cp-wc-pill' + (mode === 'fifae' ? ' on' : '') + '" data-cp-wcb="fifae">'
          + (DATA.badges.fifae ? '<img src="' + DATA.badges.fifae + '" alt="">' : '') + 'FIFAe</button>'
          + '<button type="button" class="cp-wc-pill' + (mode === 'enc' ? ' on enc' : '') + '" data-cp-wcb="enc">'
          + (DATA.badges.enc ? '<img src="' + DATA.badges.enc + '" alt="">' : '') + 'ENC</button>'
          + '<button type="button" class="cp-wc-pill' + (mode === 'flag' ? ' on' : '') + '" data-cp-wcb="flag">Flags Only</button>'
          + '</div>';
        bar.addEventListener('click', (e) => {
          const btn = e.target && e.target.closest && e.target.closest('[data-cp-wcb]');
          if (!btn) return;
          e.preventDefault();
          e.stopPropagation();
          setBadgeMode(btn.getAttribute('data-cp-wcb'));
        });
        const headerRef = host.querySelector('.sog-bar, .wc-head, .tab-strip') || wcViewBtn.parentElement;
        if (headerRef && headerRef.parentElement) {
          headerRef.parentElement.insertBefore(bar, headerRef);
        } else {
          host.insertBefore(bar, host.firstChild);
        }
      }
    }
  }

  let rafPending = false;
  function scheduleEnhance() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      try { enhanceDom(); } catch { }
    });
  }

  try {
    const mo = new MutationObserver(scheduleEnhance);
    if (document.body) {
      mo.observe(document.body, { childList: true, subtree: true });
    } else {
      window.addEventListener('DOMContentLoaded', () => {
        if (document.body) mo.observe(document.body, { childList: true, subtree: true });
        scheduleEnhance();
      });
    }
  } catch { }

  // Sync saved mode back to main process once on boot
  try { console.log('__CP_WC_BADGE_MODE__:' + getBadgeMode()); } catch { }
  scheduleEnhance();
  try { if (typeof render === 'function') setTimeout(render, 40); } catch { }
})();
