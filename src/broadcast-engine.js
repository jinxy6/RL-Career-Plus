'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { pathToFileURL } = require('url');

// ============================================================================
// RL Career+ v1.3.0 — RLCS 2026/2027 Broadcast HUD & Post-Game Stats Engine
// 1. Pre-renders 2x retina PNG sprites (header, expanding team wings, club logos,
//    pips bar, OT banner, slanted italic digits 0-9/:/+, stat headers & MVP star)
//    into %APPDATA%\bakkesmod\bakkesmod\data\rlcareermode\cp_broadcast\ so
//    rlcareerplus.dll composites & animates them at 144/240 FPS inside Rocket League!
// 2. Replaces vanilla's between-games leaderboard curtain (setup/curtain.js renderHub)
//    with the authentic RLCS 2026/2027 Post-Game Broadcast Stats Board (diagonal light
//    beams, expanded top bar + OT red badge + updated series pips, 6-player vertical
//    columns, center Blue-vs-Orange tug-of-war bars, glowing MVP star) while Heat Wave
//    Drop (15s) plays and the next game loads!
// ============================================================================

const SPRITE_VERSION = 8; // v8: GOAL! wing without the two side bars

function bmDataDir() {
  const ad = process.env.APPDATA || '';
  return ad ? path.join(ad, 'bakkesmod', 'bakkesmod', 'data', 'rlcareermode') : '';
}

function broadcastDir() {
  const base = bmDataDir();
  return base ? path.join(base, 'cp_broadcast') : '';
}

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toDataUri(filePath) {
  if (!filePath) return '';
  if (String(filePath).startsWith('data:')) return String(filePath);
  let p = String(filePath);
  if (p.startsWith('file://')) {
    try { p = decodeURIComponent(p.replace(/^file:\/\/\//, '').replace(/^file:\/\//, '')); } catch { }
  }
  try {
    if (!fs.existsSync(p)) return '';
    const ext = path.extname(p).toLowerCase();
    const mime = ext === '.svg' ? 'image/svg+xml' : (ext === '.jpg' || ext === '.jpeg') ? 'image/jpeg' : 'image/png';
    return `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
  } catch {
    return '';
  }
}

function fmtOtClock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `+${m}:${String(r).padStart(2, '0')}`;
}

function normalizeHeaderText(header) {
  if (Array.isArray(header)) return header.filter(Boolean).map((x) => String(x).trim()).join(' | ').toUpperCase();
  return String(header || 'RLCS | MATCH').trim().toUpperCase();
}

// Pure-Node minimal transparent RGBA PNG encoder (zero deps, <3ms) so we can keep vanilla's
// ORIGINAL tactic-*.png UI active while making vanilla's old scorebug base & digits 100% invisible!
const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    tbl[n] = c >>> 0;
  }
  return tbl;
})();

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tb = Buffer.from(type, 'ascii');
  const body = Buffer.concat([tb, data]);
  let crc = 0xffffffff;
  for (let i = 0; i < body.length; i++) crc = CRC32_TABLE[(crc ^ body[i]) & 0xff] ^ (crc >>> 8);
  const cb = Buffer.alloc(4);
  cb.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);
  return Buffer.concat([len, body, cb]);
}

function makeTransparentPng(width, height) {
  const w = Math.max(1, width | 0);
  const h = Math.max(1, height | 0);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h); // all zeros = 100% transparent RGBA + filter type 0
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const TRANSPARENT_1X1_PNG = makeTransparentPng(1, 1);

// Clone vanilla's freshly exported scorebug/<set> into <set>-cp with:
//   - 100% ORIGINAL untouched tactic-*.png AND beta.38 kickoff-*.png files!
//   - 100% transparent base.png (exact same w x h!) & 1x1 transparent light/dark digits
// Then atomically switch layout.json -> "<set>-cp" so rlcareermode.dll renders ONLY the original tactics & kickoff call UI!
function blankVanillaScorebugKeepTactics(scorebugDir, log) {
  try {
    if (!scorebugDir) return false;
    const layoutPath = path.join(scorebugDir, 'layout.json');
    if (!fs.existsSync(layoutPath)) return false;
    const layout = JSON.parse(fs.readFileSync(layoutPath, 'utf8'));
    if (!layout || !layout.set || String(layout.set).endsWith('-cp')) return true;

    const srcDir = path.join(scorebugDir, layout.set);
    if (!fs.existsSync(srcDir)) return false;
    const dstSet = layout.set + '-cp';
    const dstDir = path.join(scorebugDir, dstSet);
    fs.mkdirSync(dstDir, { recursive: true });

    // 1. Copy every original tactic-*.png AND kickoff-*.png untouched!
    const keepFiles = []
      .concat((layout.tactics && layout.tactics.files) ? Object.values(layout.tactics.files) : [])
      .concat((layout.kickoffs && layout.kickoffs.files) ? Object.values(layout.kickoffs.files) : []);
    for (const f of keepFiles) {
      const sp = path.join(srcDir, f);
      if (fs.existsSync(sp)) fs.copyFileSync(sp, path.join(dstDir, f));
    }

    // 2. Write exact-size transparent base.png so vanilla tactics Y-offset stays 100% authentic!
    const bw = (layout.base && layout.base.w) || 1170;
    const bh = (layout.base && layout.base.h) || 336;
    const baseName = (layout.base && layout.base.file) || 'base.png';
    fs.writeFileSync(path.join(dstDir, baseName), makeTransparentPng(bw, bh));

    // 3. Write 1x1 transparent PNGs for all light-* and dark-* score/clock digits so old scorebug is completely invisible!
    for (const grp of ['light', 'dark']) {
      const chars = layout.glyphs && layout.glyphs[grp] && layout.glyphs[grp].chars;
      if (!chars) continue;
      for (const info of Object.values(chars)) {
        if (info && info.file) fs.writeFileSync(path.join(dstDir, info.file), TRANSPARENT_1X1_PNG);
      }
    }

    // 4. Atomically point layout.json to <set>-cp so rlcareermode.dll immediately reloads the transparent set!
    const nextLayout = { ...layout, set: dstSet };
    const tmpPath = layoutPath + '.cp.tmp';
    fs.writeFileSync(tmpPath, JSON.stringify(nextLayout, null, 1), 'utf8');
    fs.renameSync(tmpPath, layoutPath);

    // 5. Prune stale *-cp scorebug folders
    for (const ent of fs.readdirSync(scorebugDir)) {
      if (ent.endsWith('-cp') && ent !== dstSet) {
        try { fs.rmSync(path.join(scorebugDir, ent), { recursive: true, force: true }); } catch { }
      }
    }
    if (log) log(`kept original vanilla tactics PNGs & transparentized old scorebug -> ${dstSet}`);
    return true;
  } catch (e) {
    if (log) log('blankVanillaScorebugKeepTactics err: ' + e.message);
    return false;
  }
}

// Render an arbitrary transparent or opaque HTML snippet to a crisp PNG file via offscreen Electron BrowserWindow.
// Supports reusing a single BrowserWindow across a batch (passed as reuseWin) to avoid creating/destroying 40+ GPU contexts!
// Writes to a temporary .html file & uses win.loadFile() (ZERO Chromium data: URL length truncation!).
async function captureHtmlToPng(BrowserWindow, html, width, height, outPath, transparent = true, reuseWin = null) {
  if (!BrowserWindow && !reuseWin) return false;
  let win = reuseWin;
  const ownsWin = !reuseWin;
  let tmpHtml = '';
  try {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const noScrollCss = '<style>html,body{margin:0!important;padding:0!important;overflow:hidden!important;scrollbar-width:none!important}::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}</style>';
    const cleanHtml = html.includes('</head>') ? html.replace('</head>', noScrollCss + '</head>') : html.replace('<body', '<head>' + noScrollCss + '</head><body');
    tmpHtml = outPath + '.' + process.pid + '.' + Date.now() + '.tmp.html';
    fs.writeFileSync(tmpHtml, cleanHtml, 'utf8');

    if (!win) {
      win = new BrowserWindow({
        width,
        height,
        show: false,
        frame: false,
        transparent,
        backgroundColor: transparent ? '#00000000' : '#080a0f',
        useContentSize: true,
        webPreferences: {
          offscreen: true,
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
    }
    win.setContentSize(width, height);
    await win.loadFile(tmpHtml);
    await new Promise((r) => setTimeout(r, width >= 1200 ? 110 : 40));
    const img = await win.webContents.capturePage({ x: 0, y: 0, width, height });
    fs.writeFileSync(outPath, img.toPNG());
    return true;
  } catch {
    return false;
  } finally {
    if (ownsWin) {
      try { if (win && !win.isDestroyed()) win.destroy(); } catch { }
    }
    if (tmpHtml) {
      try { fs.unlinkSync(tmpHtml); } catch { }
    }
  }
}

function createReusableCaptureWindow(BrowserWindow, transparent = true) {
  if (!BrowserWindow) return null;
  return new BrowserWindow({
    width: 936,
    height: 160,
    show: false,
    frame: false,
    transparent,
    backgroundColor: transparent ? '#00000000' : '#080a0f',
    useContentSize: true,
    webPreferences: {
      offscreen: true,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
}

const FONT_CSS = `font-family:'Bahnschrift','Segoe UI','Arial Black',sans-serif;`;

// ============================================================================
// Exact RLCS 2026 Geometric Slashed-Zero Vector Font Renderer
// Uses vanilla scorebug.js's exact figure(ch, spec) object { w, strokes, slash, dots }
// with an identical built-in geometric fallback so EVERY digit (0-9, :, +) across
// the Top Scorebug AND Post-Game Broadcast Stats Screen is 100% uniform & crisp!
// ============================================================================
function roundPolyPath(pts, rad, closed) {
  const n = pts.length;
  const at = (i) => pts[(i + n) % n];
  const fmt = (v) => +v.toFixed(2);
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = at(i);
    const cmd = i === 0 ? 'M' : 'L';
    const r0 = p[2] == null ? rad : p[2];
    if ((!closed && (i === 0 || i === n - 1)) || !r0) {
      d += `${cmd}${fmt(p[0])} ${fmt(p[1])} `;
      continue;
    }
    const prev = at(i - 1);
    const next = at(i + 1);
    const d1 = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    const d2 = Math.hypot(next[0] - p[0], next[1] - p[1]);
    if (d1 < 0.001 || d2 < 0.001) {
      d += `${cmd}${fmt(p[0])} ${fmt(p[1])} `;
      continue;
    }
    const ux = (p[0] - prev[0]) / d1, uy = (p[1] - prev[1]) / d1;
    const vx = (next[0] - p[0]) / d2, vy = (next[1] - p[1]) / d2;
    const ang = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy)));
    if (ang < 0.001) {
      d += `${cmd}${fmt(p[0])} ${fmt(p[1])} `;
      continue;
    }
    let trim = r0 * Math.tan(ang / 2);
    let r = r0;
    const maxTrim = Math.min(d1, d2) / 2;
    if (trim > maxTrim) {
      trim = maxTrim;
      r = trim / Math.tan(ang / 2);
    }
    const k = (4 / 3) * Math.tan(ang / 4) * r;
    const a = [p[0] - trim * ux, p[1] - trim * uy];
    const b = [p[0] + trim * vx, p[1] + trim * vy];
    d += `${cmd}${fmt(a[0])} ${fmt(a[1])} C${fmt(a[0] + k * ux)} ${fmt(a[1] + k * uy)} ${fmt(b[0] - k * vx)} ${fmt(b[1] - k * vy)} ${fmt(b[0])} ${fmt(b[1])} `;
  }
  return d + (closed ? 'Z' : '');
}

function builtinRlcsFigure(ch, spec) {
  const sw = spec.stroke;
  const hs = sw / 2;
  const h = spec.h;
  const w = spec.w;
  const x0 = hs, x1 = w - hs, y0 = hs, y1 = h - hs;
  const ym = h * 0.48, yt = h * 0.26;
  const rad = Math.max(0, spec.radius - hs);
  const rp = (pts, cl) => roundPolyPath(pts, rad, cl);
  switch (ch) {
    case '0': {
      const sx1 = sw, sy1 = h - sw, sx2 = w - sw, sy2 = sw;
      const len = Math.hypot(sx2 - sx1, sy2 - sy1) || 1;
      const ex = ((sx2 - sx1) / len) * hs * 0.5;
      const ey = ((sy2 - sy1) / len) * hs * 0.5;
      return { w, strokes: [rp([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true)], slash: [sx1 - ex, sy1 - ey, sx2 + ex, sy2 + ey] };
    }
    case '1':
      return { w, strokes: [rp([[w * 0.16, y0], [w * 0.6, y0, rad * 0.6], [w * 0.6, h + sw]], false)] };
    case '2':
      return { w, strokes: [rp([[x0, yt], [x0, y0], [x1, y0], [x1, h * 0.4], [x0, y1, 0], [w + sw, y1]], false)] };
    case '3':
      return { w, strokes: [rp([[x0, yt], [x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, h - yt]], false), rp([[w * 0.34, ym], [x1, ym]], false)] };
    case '4': {
      const vx = w - 0.9 * sw, hy = h * 0.69;
      return { w, strokes: [rp([[vx, h + sw], [vx, y0, 0], [x0, hy, 0], [w + sw, hy]], false)] };
    }
    case '5':
      return { w, strokes: [rp([[w + sw, y0], [x0, y0, 0], [x0, ym, 0], [x1, ym], [x1, y1], [x0, y1], [x0, h - yt]], false)] };
    case '6':
      return { w, strokes: [rp([[x1, yt], [x1, y0], [x0, y0], [x0, y1], [x1, y1], [x1, ym], [x0, ym]], false)] };
    case '7':
      return { w, strokes: [rp([[-sw, y0], [x1, y0, 0], [x0 + (x1 - x0) * 0.3, h + sw]], false)] };
    case '8':
      return { w, strokes: [rp([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true), rp([[x0, ym], [x1, ym]], false)] };
    case '9':
      return { w, strokes: [rp([[x0, h - yt], [x0, y1], [x1, y1], [x1, y0], [x0, y0], [x0, ym], [x1, ym]], false)] };
    case ':': {
      const d = h * 0.19;
      return { w: d, dots: [[0, h * 0.28, d], [0, h - d, d]] };
    }
    case '+': {
      const pw = h * 0.56;
      return { w: pw, strokes: [`M0 ${h / 2} L${pw} ${h / 2}`, `M${pw / 2} ${(h - pw) / 2} L${pw / 2} ${(h + pw) / 2}`] };
    }
    default:
      return { w: w * 0.6, strokes: [] };
  }
}

let _glyphUid = 1;
function figureObjOf(sbMod, ch, glyphSpec) {
  if (sbMod && typeof sbMod.figure === 'function') {
    try {
      const res = sbMod.figure(ch, glyphSpec);
      if (res && typeof res === 'object' && typeof res.w === 'number') return res;
    } catch { }
  }
  return builtinRlcsFigure(ch, glyphSpec);
}

function renderRlcsGlyphSvg(sbMod, ch, glyphSpec, boxW, boxH) {
  const fig = figureObjOf(sbMod, ch, glyphSpec);
  const padX = Math.ceil(glyphSpec.h * 0.12);
  const padY = 4;
  const vw = fig.w + padX * 2;
  const vh = glyphSpec.h + padY * 2;
  const clipId = 'rlcsg_' + (_glyphUid++);
  const col = glyphSpec.color || '#ffffff';
  const strokes = (fig.strokes || []).map((d) => `<path d="${d}"/>`).join('');
  const slash = fig.slash
    ? `<line x1="${fig.slash[0]}" y1="${fig.slash[1]}" x2="${fig.slash[2]}" y2="${fig.slash[3]}" stroke-width="${glyphSpec.slash}"/>`
    : '';
  const dots = (fig.dots || []).map(([x, y, sz]) => `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" fill="${col}" stroke="none"/>`).join('');
  const cy = glyphSpec.h / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${boxW}" height="${boxH}" viewBox="${-padX} ${-padY} ${vw} ${vh}" preserveAspectRatio="xMidYMid meet">
    <g transform="translate(0 ${cy}) skewX(-7) translate(0 ${-cy})">
      <clipPath id="${clipId}"><rect width="${fig.w}" height="${glyphSpec.h}"/></clipPath>
      <g clip-path="url(#${clipId})" fill="none" stroke="${col}" stroke-width="${glyphSpec.stroke}" stroke-linecap="butt" stroke-linejoin="miter">
        ${strokes}${slash}${dots}
      </g>
    </g>
  </svg>`;
}

// Render an entire string ("549", "+1:00", "2", "0") as one seamless inline RLCS geometric SVG!
function renderRlcsStringSvg(str, targetH, color, boldMode = false, sbMod = null) {
  const s = String(str == null ? '' : str);
  if (!s) return '';
  const spec = boldMode
    ? { color, h: 130, w: 99, stroke: 27, radius: 34, slash: 8.5, gap: 11 }
    : { color, h: 98, w: 74, stroke: 16, radius: 22, slash: 5.5, gap: 11 };
  const chars = [...s];
  const figs = chars.map((ch) => figureObjOf(sbMod, ch, spec));
  let curX = 0;
  const parts = [];
  const cy = spec.h / 2;
  for (let i = 0; i < figs.length; i++) {
    const fig = figs[i];
    const clipId = 'rs_' + (_glyphUid++);
    const strokes = (fig.strokes || []).map((d) => `<path d="${d}"/>`).join('');
    const slash = fig.slash
      ? `<line x1="${fig.slash[0]}" y1="${fig.slash[1]}" x2="${fig.slash[2]}" y2="${fig.slash[3]}" stroke-width="${spec.slash}"/>`
      : '';
    const dots = (fig.dots || []).map(([x, y, sz]) => `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" fill="${color}" stroke="none"/>`).join('');
    parts.push(`<g transform="translate(${curX} 0)"><clipPath id="${clipId}"><rect width="${fig.w}" height="${spec.h}"/></clipPath><g clip-path="url(#${clipId})" fill="none" stroke="${color}" stroke-width="${spec.stroke}" stroke-linecap="butt" stroke-linejoin="miter">${strokes}${slash}${dots}</g></g>`);
    curX += fig.w + (i < figs.length - 1 ? spec.gap : 0);
  }
  const padX = Math.ceil(spec.h * 0.14);
  const vw = curX + padX * 2;
  const vh = spec.h + 8;
  const outW = Math.max(12, Math.round((vw / vh) * targetH));
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-label="${esc(s)}" width="${outW}" height="${targetH}" viewBox="${-padX} -4 ${vw} ${vh}" style="display:block;overflow:visible"><g transform="translate(0 ${cy}) skewX(-7) translate(0 ${-cy})">${parts.join('')}</g></svg>`;
}

// Authentic Rocket League MVP Crown SVG (iconic flared 3-pointed crown with 3 jewel orbs + base band)
function renderRlMvpCrownSvg(size = 54, glowColor = '#60a5fa') {
  const uid = 'mvpcr_' + (_glyphUid++);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96" style="display:block;overflow:visible">
    <defs>
      <radialGradient id="${uid}_glow" cx="50%" cy="54%" r="48%">
        <stop offset="0%" stop-color="${glowColor}" stop-opacity="0.72"/>
        <stop offset="58%" stop-color="${glowColor}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${glowColor}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="68%" stop-color="#e8eef7"/>
        <stop offset="100%" stop-color="#c9d6e8"/>
      </linearGradient>
    </defs>
    <circle cx="48" cy="52" r="44" fill="url(#${uid}_glow)"/>
    <g filter="drop-shadow(0 3px 6px rgba(0,0,0,0.8))">
      <!-- 3 Crown Peak Orbs (Classic Rocket League MVP Silhouette) -->
      <circle cx="15.5" cy="30.5" r="5.4" fill="#ffffff"/>
      <circle cx="48" cy="20.5" r="6.2" fill="#ffffff"/>
      <circle cx="80.5" cy="30.5" r="5.4" fill="#ffffff"/>
      <!-- Flared 3-Pointed Crown Body -->
      <path d="M21 67 L15.5 36.5 L34.5 51.5 L48 27.5 L61.5 51.5 L80.5 36.5 L75 67 Z" fill="url(#${uid}_body)" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>
      <!-- Subtle Inner Center Facet Highlight -->
      <polygon points="48,37 53.5,52 48,59 42.5,52" fill="${glowColor}" fill-opacity="0.32"/>
      <!-- Solid Lower Crown Base Band -->
      <rect x="20.5" y="71.5" width="55" height="9" rx="3" fill="#ffffff"/>
    </g>
  </svg>`;
}

// Compute live timeout availability for both sides (disappears cleanly once used or on final game)
function computeTimeoutAvailability({ spec, fx, state, engine }) {
  const bestOf = Math.max(1, Number((spec && spec.bestOf) || (fx && fx.bestOf) || 5));
  const leftWins = Number((spec && spec.left && spec.left.wins) || 0);
  const rightWins = Number((spec && spec.right && spec.right.wins) || 0);
  const gameNum = Math.max(1, Number((spec && spec.game) || (leftWins + rightWins + 1)));
  const canTakeMoreGames = bestOf >= 3 && gameNum < bestOf;

  let leftUsed = false;
  let rightUsed = false;

  if (fx) {
    if (fx.__cpLeftTimeoutUsed) leftUsed = true;
    if (fx.__cpEnemyTimeoutUsed) rightUsed = true;
    const userTeamId = state && state.userTeamId != null ? state.userTeamId : null;
    const enemyTeamId = userTeamId != null
      ? (fx.homeId === userTeamId ? fx.awayId : fx.homeId)
      : null;
    if (engine && typeof engine.talkUsed === 'function') {
      try {
        if (userTeamId != null && engine.talkUsed(fx, userTeamId)) leftUsed = true;
        if (enemyTeamId != null && engine.talkUsed(fx, enemyTeamId)) rightUsed = true;
      } catch { }
    }
  }

  let leftTimeoutAvail = canTakeMoreGames && !leftUsed;
  if (spec && typeof spec.timeout === 'boolean') {
    leftTimeoutAvail = spec.timeout && !leftUsed;
  }
  const rightTimeoutAvail = canTakeMoreGames && !rightUsed;
  return { leftTimeoutAvail, rightTimeoutAvail };
}

// Contextual Enemy AI Tactical Timeout decision (after enemy loses a game in a Bo3/Bo5/Bo7 series)
function evaluateEnemyTimeoutChance({ bestOf = 5, userWins = 0, enemyWins = 0, enemyLostLastGame = false, alreadyUsed = false, rng = Math.random }) {
  if (alreadyUsed || !enemyLostLastGame || bestOf < 3) {
    return { trigger: false, chance: 0, reason: 'ineligible' };
  }
  const need = Math.ceil(bestOf / 2);
  if (userWins >= need || enemyWins >= need) {
    return { trigger: false, chance: 0, reason: 'series_over' };
  }
  let chance = 0.22;
  let reason = 'momentum_check';
  if (userWins === need - 1) {
    chance = 0.72;
    reason = 'facing_match_point';
  } else if (userWins - enemyWins >= 2) {
    chance = 0.55;
    reason = 'down_two_games';
  } else if (userWins > enemyWins) {
    chance = 0.34;
    reason = 'trailing_series';
  }
  const roll = typeof rng === 'function' ? Number(rng()) : Math.random();
  return { trigger: roll < chance, chance, reason };
}

function resolveCareerPlayerName(state, engine) {
  try {
    if (state && state.userPlayerId != null && engine && typeof engine.playerById === 'function') {
      const p = engine.playerById(state, state.userPlayerId);
      if (p && p.name && String(p.name).trim()) return String(p.name).trim();
    }
    if (state && state.userPlayerId != null && Array.isArray(state.players)) {
      const p = state.players.find((x) => x && x.id === state.userPlayerId);
      if (p && p.name && String(p.name).trim()) return String(p.name).trim();
    }
  } catch { }
  try {
    const base = bmDataDir();
    if (base) {
      const cnPath = path.join(base, 'career_name.txt');
      if (fs.existsSync(cnPath)) {
        const txt = fs.readFileSync(cnPath, 'utf8').trim();
        if (txt) return txt;
      }
    }
  } catch { }
  return '';
}

function normalizePostGamePlayers(players, careerPlayerName) {
  const byScoreDesc = (a, b) => (Number(b && b.score) || 0) - (Number(a && a.score) || 0);
  const mapPlayer = (p) => {
    const isHuman = !!(p && (p.me === true || p.bot === false));
    const nm = (isHuman && careerPlayerName) ? careerPlayerName : String((p && p.name) || 'PLAYER');
    return { ...p, name: nm };
  };
  const arr = Array.isArray(players) ? players : [];
  return {
    bluePlayers: arr.filter((p) => Number(p && p.team) === 0).map(mapPlayer).sort(byScoreDesc),
    orangePlayers: arr.filter((p) => Number(p && p.team) === 1).map(mapPlayer).sort(byScoreDesc),
  };
}

function enemyTimeoutPath() {
  const dir = broadcastDir();
  return dir ? path.join(dir, 'enemy_timeout.json') : '';
}

function writeEnemyTimeoutState(payload) {
  try {
    const p = enemyTimeoutPath();
    if (!p) return false;
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(payload, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
}

function readEnemyTimeoutState() {
  try {
    const p = enemyTimeoutPath();
    if (!p || !fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function patchMetaJson(patch) {
  try {
    const dir = broadcastDir();
    if (!dir) return false;
    const p = path.join(dir, 'meta.json');
    let meta = {};
    if (fs.existsSync(p)) {
      try { meta = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { }
    }
    Object.assign(meta, patch, { ver: Date.now() });
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(p, JSON.stringify(meta, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
}

async function ensureStaticBroadcastSprites(BrowserWindow, dir, sbMod) {
  const marker = path.join(dir, 'static_v' + SPRITE_VERSION + '.ok');
  if (fs.existsSync(marker)) return true;
  if (!BrowserWindow) return false;

  const digitsDir = path.join(dir, 'digits');
  fs.mkdirSync(digitsDir, { recursive: true });

  const winT = createReusableCaptureWindow(BrowserWindow, true);
  const winO = createReusableCaptureWindow(BrowserWindow, false);
  try {
  // Exact vanilla RLCS 2026 geometric slashed-zero glyph specs (matching media_1796240639837_22e1784d.png 1:1!)
  const scoreGlyphSpec = { color: '#ffffff', h: 130, w: 99, stroke: 28, radius: 35, slash: 8.5, gap: 10 };
  const clockGlyphSpec = { color: '#ffffff', h: 98, w: 76, stroke: 17, radius: 24, slash: 5.8, gap: 6 };

  const glyphs = [
    ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'],
    ['5', '5'], ['6', '6'], ['7', '7'], ['8', '8'], ['9', '9'],
    ['colon', ':'], ['plus', '+'],
  ];
  for (const [key, ch] of glyphs) {
    // Score numerals (100x112 @2x — exact chunky RLCS broadcast geometry!)
    const sw = key === 'colon' ? 34 : key === 'plus' ? 68 : 96;
    const sh = 112;
    const spec = (key === 'colon' || key === 'plus') ? clockGlyphSpec : scoreGlyphSpec;
    const inner = renderRlcsGlyphSvg(sbMod, ch, spec, sw, sh);
    const html = `<!doctype html><html><body style="width:${sw}px;height:${sh}px;background:transparent;display:flex;align-items:center;justify-content:center">${inner}</body></html>`;
    await captureHtmlToPng(BrowserWindow, html, sw, sh, path.join(digitsDir, `d_${key}.png`), true, winT);

    // Clock numerals (88x112 @2x — 100% uniform RLCS geometric clock matching 0:51!)
    const cw = key === 'colon' ? 32 : key === 'plus' ? 66 : 86;
    const cInner = renderRlcsGlyphSvg(sbMod, ch, clockGlyphSpec, cw, sh);
    const cHtml = `<!doctype html><html><body style="width:${cw}px;height:${sh}px;background:transparent;display:flex;align-items:center;justify-content:center">${cInner}</body></html>`;
    await captureHtmlToPng(BrowserWindow, cHtml, cw, sh, path.join(digitsDir, `c_${key}.png`), true, winT);
  }

  // 2. OVERTIME top banner (936x48 @2x — exact full-width RLCS blue bar, ZERO sponsors!)
  const otHtml = `<!doctype html><html><body style="width:936px;height:48px;background:transparent">
    <div style="width:936px;height:48px;background:linear-gradient(90deg,#0c52a8 0%,#1c8bd6 50%,#0c52a8 100%);display:flex;align-items:center;justify-content:center;gap:18px;box-sizing:border-box;border-bottom:2px solid rgba(255,255,255,.45)">
      <div style="width:36px;height:4px;background:rgba(255,255,255,.72);transform:skewX(-18deg)"></div>
      <div style="${FONT_CSS}font-weight:900;font-style:italic;font-size:29px;letter-spacing:.2em;color:#ffffff;transform:skewX(-7deg);text-shadow:0 2px 6px rgba(0,0,0,.35)">OVERTIME</div>
      <div style="width:36px;height:4px;background:rgba(255,255,255,.72);transform:skewX(-18deg)"></div>
    </div>
  </body></html>`;
  await captureHtmlToPng(BrowserWindow, otHtml, 936, 48, path.join(dir, 'ot_banner.png'), true, winT);

  // 3. Post-game center stat labels (SCORE, GOALS, ASSISTS, SHOTS, SAVES, DEMOS)
  const labels = [
    ['score', 'SCORE'],
    ['goals', 'GOALS'],
    ['assists', 'ASSISTS'],
    ['shots', 'SHOTS'],
    ['saves', 'SAVES'],
    ['demos', 'DEMOS'],
  ];
  for (const [key, txt] of labels) {
    const html = `<!doctype html><html><body style="width:280px;height:54px;background:transparent;display:flex;align-items:center;justify-content:center">
      <div style="${FONT_CSS}font-weight:900;font-style:italic;font-size:34px;letter-spacing:.07em;color:#f8fafc;transform:skewX(-7deg);text-shadow:0 2px 8px rgba(0,0,0,.75)">${txt}</div>
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, html, 280, 54, path.join(dir, `lbl_${key}.png`), true, winT);
  }

  // 4. Authentic Rocket League MVP Crown emblem (real RL 3-pointed crown, replaces circular star!)
  const starHtml = `<!doctype html><html><body style="width:96px;height:96px;background:transparent;display:flex;align-items:center;justify-content:center">
    ${renderRlMvpCrownSvg(86, '#7dd3fc')}
  </body></html>`;
  await captureHtmlToPng(BrowserWindow, starHtml, 96, 96, path.join(dir, 'mvp_star.png'), true, winT);

  // 5. Dynamic Timeout (||) Pause Circle Sprites (drawn live by rlcareerplus.dll ONLY when team still has its timeout!)
  const makeTimeoutPng = async (col, outFile) => {
    const html = `<!doctype html><html><body style="width:48px;height:48px;background:transparent;display:flex;align-items:center;justify-content:center">
      <svg width="44" height="44" viewBox="0 0 44 44">
        <circle cx="22" cy="22" r="18" fill="rgba(0,0,0,0.68)" stroke="${col}" stroke-width="3.5"/>
        <rect x="16" y="13.5" width="4.2" height="17" rx="1" fill="#ffffff"/>
        <rect x="23.8" y="13.5" width="4.2" height="17" rx="1" fill="#ffffff"/>
      </svg>
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, html, 48, 48, path.join(dir, outFile), true, winT);
  };
  await makeTimeoutPng('#1c8bd6', 'to_blue.png');
  await makeTimeoutPng('#ee5c18', 'to_orange.png');

  // 6. Sleek RLCS Broadcast Studio Stage Background & Soft Alpha-Safe Atmosphere Sprites (ZERO harsh white stripes!)
  const postBgHtml = `<!doctype html><html><body style="width:1920px;height:1080px;background:#0a0c11;position:relative">
    <div style="position:absolute;inset:0;background:
      radial-gradient(ellipse 68% 44% at 50% 0%,rgba(226,232,240,.13) 0%,rgba(148,163,184,.05) 38%,transparent 72%),
      radial-gradient(ellipse 46% 52% at 6% 58%,rgba(28,139,214,.16) 0%,rgba(28,139,214,.04) 44%,transparent 74%),
      radial-gradient(ellipse 46% 52% at 94% 58%,rgba(238,92,24,.16) 0%,rgba(238,92,24,.04) 44%,transparent 74%),
      radial-gradient(ellipse 92% 34% at 50% 104%,rgba(0,0,0,.92) 0%,rgba(7,9,13,.62) 55%,transparent 100%),
      linear-gradient(180deg,#141720 0%,#0d1017 48%,#080a0f 100%)"></div>
    <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.018) 1px,transparent 1px);background-size:100% 4px"></div>
    <div style="position:absolute;left:0;right:0;top:172px;height:1px;background:linear-gradient(90deg,transparent 0%,rgba(28,139,214,.28) 28%,rgba(255,255,255,.16) 50%,rgba(238,92,24,.28) 72%,transparent 100%)"></div>
  </body></html>`;
  await captureHtmlToPng(BrowserWindow, postBgHtml, 1920, 1080, path.join(dir, 'post_bg.png'), false, winO);

  const makeGlowPng = async (r, g, b, outFile) => {
    const html = `<!doctype html><html><body style="width:384px;height:384px;background:transparent">
      <div style="width:384px;height:384px;background:radial-gradient(circle at 50% 50%,rgba(${r},${g},${b},0.42) 0%,rgba(${r},${g},${b},0.16) 36%,rgba(${r},${g},${b},0.04) 64%,rgba(${r},${g},${b},0) 100%)"></div>
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, html, 384, 384, path.join(dir, outFile), true, winT);
  };
  await makeGlowPng(28, 139, 214, 'glow_blue.png');
  await makeGlowPng(238, 92, 24, 'glow_orange.png');

  const sparkHtml = `<!doctype html><html><body style="width:32px;height:32px;background:transparent">
    <div style="width:32px;height:32px;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,0.95) 0%,rgba(220,235,255,0.48) 38%,rgba(255,255,255,0) 76%)"></div>
  </body></html>`;
  await captureHtmlToPng(BrowserWindow, sparkHtml, 32, 32, path.join(dir, 'spark.png'), true, winT);

  // 7. Animated Top-Bar GOAL! Celebration Wing Banners (500x146 @2x) + Diagonal Glossy Sheen Sweep (180x146 @2x)!
  const makeGoalWingPng = async (bgGrad, accentCol, outFile) => {
    const html = `<!doctype html><html><body style="width:500px;height:146px;background:transparent">
      <div style="position:relative;width:500px;height:146px;background:${bgGrad};overflow:hidden;box-sizing:border-box;border-bottom:9px solid #ffffff;display:flex;align-items:center;justify-content:center">
        <!-- Crisp Broadcast Diagonal Accent Chevrons -->
        <div style="position:absolute;left:-26px;top:0;width:82px;height:146px;background:rgba(255,255,255,0.16);transform:skewX(-20deg)"></div>
        <div style="position:absolute;left:74px;top:0;width:24px;height:146px;background:rgba(255,255,255,0.10);transform:skewX(-20deg)"></div>
        <div style="position:absolute;right:-26px;top:0;width:82px;height:146px;background:rgba(0,0,0,0.18);transform:skewX(-20deg)"></div>
        <div style="position:absolute;inset:0;background:radial-gradient(ellipse 72% 76% at 50% 44%,rgba(255,255,255,0.22) 0%,transparent 70%)"></div>
        <!-- Iconic Bold Italic Slanted GOAL! Stinger -->
        <div style="position:relative;z-index:2;display:flex;align-items:center;gap:14px">
          <div style="${FONT_CSS}font-weight:900;font-style:italic;font-size:74px;letter-spacing:.10em;color:#ffffff;transform:skewX(-10deg);text-shadow:0 5px 18px rgba(0,0,0,0.48),0 0 24px ${accentCol}">GOAL!</div>
        </div>
      </div>
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, html, 500, 146, path.join(dir, outFile), false, winO);
  };
  await makeGoalWingPng('linear-gradient(135deg,#074a96 0%,#1c8bd6 50%,#38bdf8 100%)', 'rgba(56,189,248,0.9)', 'goal_blue.png');
  await makeGoalWingPng('linear-gradient(135deg,#9a2f06 0%,#ee5c18 50%,#fb923c 100%)', 'rgba(251,146,60,0.9)', 'goal_orange.png');

  const sheenHtml = `<!doctype html><html><body style="width:180px;height:146px;background:transparent">
    <div style="width:180px;height:146px;background:linear-gradient(108deg,rgba(255,255,255,0) 15%,rgba(255,255,255,0.68) 48%,rgba(255,255,255,0.88) 54%,rgba(255,255,255,0) 85%)"></div>
  </body></html>`;
  await captureHtmlToPng(BrowserWindow, sheenHtml, 180, 146, path.join(dir, 'goal_sheen.png'), true, winT);

  fs.writeFileSync(marker, String(SPRITE_VERSION), 'utf8');
  return true;
  } finally {
    try { if (winT && !winT.isDestroyed()) winT.destroy(); } catch { }
    try { if (winO && !winO.isDestroyed()) winO.destroy(); } catch { }
  }
}

// Exact vanilla scorebug.js crest crop + dark-logo white inversion!
// Crops wide wordmark logos (e.g. Shopify Rebellion) into their big iconic vertical emblem!
function renderCrestImgHtml(uri, fallback, isDark, crop, maxW, maxH, fontSize) {
  if (!uri) {
    return `<div style="${FONT_CSS}font-weight:900;font-style:italic;font-size:${fontSize}px;color:#ffffff;transform:skewX(-7deg)">${esc(fallback)}</div>`;
  }
  const flt = isDark ? 'filter:brightness(0) invert(1);' : '';
  if (crop && crop.w && crop.h && crop.iw && crop.ih) {
    const sc = Math.min(maxW / crop.w, maxH / crop.h);
    const winW = (crop.w * sc).toFixed(2);
    const winH = (crop.h * sc).toFixed(2);
    const imgW = (crop.iw * sc).toFixed(2);
    const imgH = (crop.ih * sc).toFixed(2);
    const leftPx = (-crop.x * sc).toFixed(2);
    const topPx = (-crop.y * sc).toFixed(2);
    return `<div style="position:relative;overflow:hidden;flex:none;width:${winW}px;height:${winH}px"><img src="${uri}" style="position:absolute;max-width:none;max-height:none;object-fit:fill;width:${imgW}px;height:${imgH}px;left:${leftPx}px;top:${topPx}px;${flt}"></div>`;
  }
  return `<img src="${uri}" style="max-width:${maxW}px;max-height:${maxH}px;width:auto;height:auto;object-fit:contain;${flt}">`;
}

// Render per-match sprites matching media_1796240639837_22e1784d.png 1:1 (zero scrollbars, cropped big emblems, exact RLCS digits!)
async function exportBroadcastSprites({ BrowserWindow, spec, matchId, enabled = true, postGameEnabled = true, leftTimeoutAvail = null, rightTimeoutAvail = null, sbMod = null, log }) {
  const dir = broadcastDir();
  if (!dir || !spec) return false;
  fs.mkdirSync(dir, { recursive: true });

  const headerText = normalizeHeaderText(spec.header);
  const left = spec.left || {};
  const right = spec.right || {};
  const leftName = String(left.name || left.abbrev || 'BLUE').toUpperCase();
  const rightName = String(right.name || right.abbrev || 'ORANGE').toUpperCase();
  const leftAbbrev = String(left.abbrev || leftName.slice(0, 3)).toUpperCase().slice(0, 4);
  const rightAbbrev = String(right.abbrev || rightName.slice(0, 3)).toUpperCase().slice(0, 4);
  const leftWins = Number(left.wins) || 0;
  const rightWins = Number(right.wins) || 0;
  const bestOf = Math.max(1, Number(spec.bestOf) || 5);
  const gameNum = Math.max(1, Number(spec.game) || (leftWins + rightWins + 1));
  const defTimeout = bestOf >= 3 && gameNum < bestOf;
  const lToAvail = leftTimeoutAvail != null ? Boolean(leftTimeoutAvail) : (typeof spec.timeout === 'boolean' ? spec.timeout : defTimeout);
  const rToAvail = rightTimeoutAvail != null ? Boolean(rightTimeoutAvail) : defTimeout;

  if (BrowserWindow) {
    await ensureStaticBroadcastSprites(BrowserWindow, dir, sbMod);

    const lUri = toDataUri(left.logoPath);
    const rUri = toDataUri(right.logoPath);

    const winO = createReusableCaptureWindow(BrowserWindow, false);
    try {
    // Header strip (936x56 @2x) — clean dark RLCS matte bar; timeout (||) circles are drawn dynamically by rlcareerplus.dll so they vanish when used!
    const headerHtml = `<!doctype html><html><body style="width:936px;height:56px;background:transparent">
      <div style="width:936px;height:56px;background:linear-gradient(180deg,#1a1c21 0%,#121418 100%);display:flex;align-items:center;justify-content:center;padding:0 62px;box-sizing:border-box">
        <div style="${FONT_CSS}font-weight:800;font-style:italic;font-size:23px;letter-spacing:.08em;color:#e8ecf2;transform:skewX(-7deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(headerText)}</div>
      </div>
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, headerHtml, 936, 56, path.join(dir, 'header.png'), false, winO);

    // Left expanding wing (440x128 @2x) — pure jet-black club name + blue bottom accent stripe (outer white frame rendered cleanly by rlcareerplus.dll!)
    const lSize = leftName.length > 16 ? 34 : leftName.length > 12 ? 40 : 46;
    const leftWingHtml = `<!doctype html><html><body style="width:440px;height:128px;background:#000000">
      <div style="width:440px;height:128px;background:#000000;box-sizing:border-box;border-bottom:8px solid #1c8bd6;display:flex;align-items:center;justify-content:center;padding:0 18px">
        <div style="${FONT_CSS}font-weight:900;font-style:italic;font-size:${lSize}px;letter-spacing:.05em;color:#ffffff;transform:skewX(-7deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(leftName)}</div>
      </div>
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, leftWingHtml, 440, 128, path.join(dir, 'left_wing.png'), false, winO);

    // Right expanding wing (440x128 @2x) — pure jet-black club name + orange bottom accent stripe
    const rSize = rightName.length > 16 ? 34 : rightName.length > 12 ? 40 : 46;
    const rightWingHtml = `<!doctype html><html><body style="width:440px;height:128px;background:#000000">
      <div style="width:440px;height:128px;background:#000000;box-sizing:border-box;border-bottom:8px solid #ee5c18;display:flex;align-items:center;justify-content:center;padding:0 18px">
        <div style="${FONT_CSS}font-weight:900;font-style:italic;font-size:${rSize}px;letter-spacing:.05em;color:#ffffff;transform:skewX(-7deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(rightName)}</div>
      </div>
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, rightWingHtml, 440, 128, path.join(dir, 'right_wing.png'), false, winO);

    // Pure jet-black square logo boxes (152x128 @2x) using vanilla's EXACT crest crop + dark-logo white inversion!
    const makeLogoHtml = (uri, fallback, isDark, crop) => `<!doctype html><html><body style="width:152px;height:128px;background:#000000;display:flex;align-items:center;justify-content:center">
      ${renderCrestImgHtml(uri, fallback, isDark, crop, 118, 98, 42)}
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, makeLogoHtml(lUri, leftAbbrev, !!left.dark, left.crop), 152, 128, path.join(dir, 'left_logo.png'), false, winO);
    await captureHtmlToPng(BrowserWindow, makeLogoHtml(rUri, rightAbbrev, !!right.dark, right.crop), 152, 128, path.join(dir, 'right_logo.png'), false, winO);

    // Full-Width Series Pips Bar (936x44 @2x — ZERO scrollbar, 152px pure black left | 632px charcoal flat pips | 152px pure black right!)
    const pipsHtml = buildSeriesPipsHtml(bestOf, leftWins, rightWins, true, 16);
    const pipsBarHtml = `<!doctype html><html><body style="width:936px;height:44px;background:#121418">
      <div style="width:936px;height:44px;display:flex;align-items:stretch;box-sizing:border-box">
        <div style="width:152px;background:#000000;display:flex;align-items:center;justify-content:center;${FONT_CSS}font-weight:800;font-style:italic;font-size:24px;letter-spacing:.07em;color:#ffffff;transform:skewX(-7deg)">${esc(leftAbbrev)}</div>
        <div style="flex:1;background:#121418;display:flex;align-items:center;justify-content:center;gap:12px;padding:0 18px">${pipsHtml}</div>
        <div style="width:152px;background:#000000;display:flex;align-items:center;justify-content:center;${FONT_CSS}font-weight:800;font-style:italic;font-size:24px;letter-spacing:.07em;color:#ffffff;transform:skewX(-7deg)">${esc(rightAbbrev)}</div>
      </div>
    </body></html>`;
    await captureHtmlToPng(BrowserWindow, pipsBarHtml, 936, 44, path.join(dir, 'pips_bar.png'), false, winO);
    } finally {
      try { if (winO && !winO.isDestroyed()) winO.destroy(); } catch { }
    }
  }

  const meta = {
    version: SPRITE_VERSION,
    ver: Date.now(),
    matchId: String(matchId || spec.matchId || ''),
    header: headerText,
    leftName,
    leftAbbrev,
    leftWins,
    rightName,
    rightAbbrev,
    rightWins,
    bestOf,
    game: gameNum,
    leftTimeoutAvail: lToAvail,
    rightTimeoutAvail: rToAvail,
    enabled: enabled !== false,
    postGameEnabled: postGameEnabled !== false,
  };
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
  if (log) log(`exported RLCS 2026 broadcast sprites (${leftAbbrev} ${leftWins}-${rightWins} ${rightAbbrev}, Bo${bestOf}, to=${lToAvail ? 'L' : '-'}/${rToAvail ? 'R' : '-'})`);
  return true;
}

function buildSeriesPipsHtml(bestOf, leftWins, rightWins, markActiveCenter = true, pipH = 16) {
  const n = Math.max(1, bestOf | 0);
  const mid = Math.floor(n / 2);
  let out = '';
  for (let i = 0; i < n; i++) {
    const isBlue = i < leftWins;
    const isOrange = (n - 1 - i) < rightWins;
    const isMid = markActiveCenter && i === mid && !isBlue && !isOrange;
    const bg = isBlue ? '#1c8bd6' : isOrange ? '#ee5c18' : '#4a4e54';
    const bd = isMid ? '2.5px solid #ffffff' : '1px solid rgba(255,255,255,.12)';
    out += `<div style="flex:1;max-width:74px;height:${pipH}px;background:${bg};border:${bd};box-sizing:border-box"></div>`;
  }
  return out;
}

// ============================================================================
// RLCS 2026/2027 POST-GAME BROADCAST STATS HTML (1:1 Match to WASSUP vs LSF!)
// - Dark neutral charcoal arena stage with crisp architectural diagonal light beams
// - Pure jet-black top scoreboard with big cropped logos & chunky RLCS SVG numerals
// - ONE continuous solid Blue bar across Blue roster + ONE continuous Orange bar across Orange roster
// - Every single stat numeral rendered with authentic RLCS slashed-zero geometric SVG!
// ============================================================================
function buildPostGameStatsHtml({ headerText, left, right, leftScore, rightScore, overtime, otSeconds, bestOf, leftWins, rightWins, bluePlayers, orangePlayers, nextGameNum, isSeriesFinal, sbMod = null, width = 1920, height = 1080 }) {
  const allBlue = (bluePlayers || []).slice(0, 3);
  const allOrange = (orangePlayers || []).slice(0, 3);
  while (allBlue.length < Math.max(1, allOrange.length)) allBlue.push({ name: '—', score: 0, goals: 0, assists: 0, shots: 0, saves: 0, demos: 0 });
  while (allOrange.length < Math.max(1, allBlue.length)) allOrange.push({ name: '—', score: 0, goals: 0, assists: 0, shots: 0, saves: 0, demos: 0 });

  const blueWon = leftScore >= rightScore;
  const winRoster = blueWon ? allBlue : allOrange;
  let mvpIdx = 0;
  for (let i = 1; i < winRoster.length; i++) {
    if ((Number(winRoster[i].score) || 0) > (Number(winRoster[mvpIdx].score) || 0)) mvpIdx = i;
  }
  const mvpSide = blueWon ? 'blue' : 'orange';

  const sumStat = (arr, k) => arr.reduce((acc, p) => acc + (Number(p[k]) || 0), 0);
  const statsDef = [
    { key: 'score', label: 'SCORE' },
    { key: 'goals', label: 'GOALS' },
    { key: 'assists', label: 'ASSISTS' },
    { key: 'shots', label: 'SHOTS' },
    { key: 'saves', label: 'SAVES' },
    { key: 'demos', label: 'DEMOS' },
  ];

  const ratioPct = (bVal, oVal) => {
    const tot = bVal + oVal;
    if (tot <= 0) return 50;
    return Math.max(7, Math.min(93, Math.round((bVal / tot) * 100)));
  };

  const lLogo = toDataUri(left.logoPath);
  const rLogo = toDataUri(right.logoPath);
  const lName = String(left.name || left.abbrev || 'BLUE').toUpperCase();
  const rName = String(right.name || right.abbrev || 'ORANGE').toUpperCase();
  const lAbbr = String(left.abbrev || lName.slice(0, 3)).toUpperCase();
  const rAbbr = String(right.abbrev || rName.slice(0, 3)).toUpperCase();

  const colsPerSide = Math.max(1, allBlue.length);
  const colW = colsPerSide === 1 ? 320 : colsPerSide === 2 ? 255 : 226;
  const colGap = 18;

  const renderSideBlock = (roster, side) => {
    const isBlue = side === 'blue';
    const teamColor = isBlue ? '#1c8bd6' : '#ee5c18';
    const mvpColor = isBlue ? '#1fa0ff' : '#ff6f20';

    const namesRow = roster.map((p, idx) => {
      const isMvp = side === mvpSide && idx === mvpIdx;
      const starHtml = isMvp
        ? `<div class="cp-mvp-crown" style="position:absolute;top:-64px;left:50%;transform:translateX(-50%);width:64px;height:64px;display:flex;align-items:center;justify-content:center">
             ${renderRlMvpCrownSvg(62, teamColor)}
           </div>`
        : '';
      return `<div style="width:${colW}px;position:relative;height:52px;display:flex;align-items:center;justify-content:center">
        ${starHtml}
        <div style="${FONT_CSS}font-weight:800;font-style:italic;font-size:29px;letter-spacing:.05em;color:#ffffff;transform:skewX(-7deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 10px;text-shadow:0 2px 8px rgba(0,0,0,.95)">${esc(String(p.name || 'PLAYER').toUpperCase())}</div>
      </div>`;
    }).join('');

    const statCols = roster.map((p, idx) => {
      const isMvp = side === mvpSide && idx === mvpIdx;
      const numCol = isMvp ? mvpColor : '#ffffff';
      const rows = statsDef.map((st) => {
        const val = String(Number(p[st.key]) || 0);
        return `<div style="height:92px;display:flex;align-items:center;justify-content:center">${renderRlcsStringSvg(val, 40, numCol, false, sbMod)}</div>`;
      }).join('');
      return `<div style="width:${colW}px;background:rgba(0,0,0,.84);padding:12px 0;display:flex;flex-direction:column;gap:4px">${rows}</div>`;
    }).join('');

    return `<div style="display:flex;flex-direction:column;align-items:stretch">
      <div style="display:flex;gap:${colGap}px">${namesRow}</div>
      <!-- ONE continuous solid RLCS team bar spanning the entire roster! -->
      <div style="height:12px;width:100%;background:${teamColor};box-shadow:0 2px 14px ${teamColor}66"></div>
      <div style="margin-top:16px;display:flex;gap:${colGap}px">${statCols}</div>
    </div>`;
  };

  const centerColRows = statsDef.map((st) => {
    const bTot = sumStat(allBlue, st.key);
    const oTot = sumStat(allOrange, st.key);
    const pct = ratioPct(bTot, oTot);
    return `<div style="height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
      <div style="${FONT_CSS}font-weight:900;font-style:italic;font-size:36px;letter-spacing:.07em;color:#ffffff;transform:skewX(-7deg);text-shadow:0 3px 10px rgba(0,0,0,.95)">${st.label}</div>
      <div style="position:relative;width:316px;height:9px;background:#ee5c18;overflow:visible;box-shadow:0 2px 10px rgba(0,0,0,.85)">
        <div style="width:${pct}%;height:100%;background:#1c8bd6"></div>
        <div style="position:absolute;top:-5px;left:calc(${pct}% - 2px);width:4px;height:19px;background:#ffffff;box-shadow:0 0 6px rgba(255,255,255,.9)"></div>
      </div>
    </div>`;
  }).join('');

  const clockBoxHtml = overtime
    ? `<div style="width:146px;height:102px;display:flex;flex-direction:column;overflow:hidden;border-left:2px solid #ffffff;border-right:2px solid #ffffff">
         <div style="height:44px;background:#ffffff;color:#000000;display:flex;align-items:center;justify-content:center;${FONT_CSS}font-weight:900;font-style:italic;font-size:34px;letter-spacing:.06em;transform:skewX(-6deg)">OT</div>
         <div style="flex:1;background:linear-gradient(180deg,#cc1c24 0%,#a81219 100%);display:flex;align-items:center;justify-content:center">${renderRlcsStringSvg(fmtOtClock(otSeconds || 0), 32, '#ffffff', false, sbMod)}</div>
       </div>`
    : `<div style="width:146px;height:102px;display:flex;flex-direction:column;overflow:hidden;border-left:2px solid #ffffff;border-right:2px solid #ffffff">
         <div style="height:40px;background:#ffffff;color:#000000;display:flex;align-items:center;justify-content:center;${FONT_CSS}font-weight:900;font-style:italic;font-size:24px;letter-spacing:.1em;transform:skewX(-6deg)">FINAL</div>
         <div style="flex:1;background:#000000;display:flex;align-items:center;justify-content:center">${renderRlcsStringSvg('0:00', 34, '#ffffff', false, sbMod)}</div>
       </div>`;

  const pipsHtml = buildSeriesPipsHtml(bestOf, leftWins, rightWins, !isSeriesFinal, 14);

  return `<!doctype html><html><body style="width:${width}px;height:${height}px;background:#0a0c11;position:relative;color:#ffffff;${FONT_CSS}">
    <!-- Sleek Moody RLCS 2026 Studio Stage Backdrop (Soft Blue/Orange Rim Auras + Studio Spotlight — ZERO harsh white stripes!) -->
    <div style="position:absolute;inset:0;background:
      radial-gradient(ellipse 68% 44% at 50% 0%,rgba(226,232,240,.14) 0%,rgba(148,163,184,.05) 38%,transparent 72%),
      radial-gradient(ellipse 46% 52% at 6% 58%,rgba(28,139,214,.18) 0%,rgba(28,139,214,.05) 44%,transparent 74%),
      radial-gradient(ellipse 46% 52% at 94% 58%,rgba(238,92,24,.18) 0%,rgba(238,92,24,.05) 44%,transparent 74%),
      radial-gradient(ellipse 92% 34% at 50% 104%,rgba(0,0,0,.92) 0%,rgba(7,9,13,.62) 55%,transparent 100%),
      linear-gradient(180deg,#141720 0%,#0d1017 48%,#080a0f 100%)"></div>
    <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.018) 1px,transparent 1px);background-size:100% 4px"></div>
    <div style="position:absolute;left:0;right:0;top:172px;height:1px;background:linear-gradient(90deg,transparent 0%,rgba(28,139,214,.28) 28%,rgba(255,255,255,.16) 50%,rgba(238,92,24,.28) 72%,transparent 100%)"></div>

    <div style="position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;padding:24px 56px 26px;box-sizing:border-box">
      <!-- Stage Header Strip -->
      <div style="width:1560px;height:44px;background:rgba(20,21,25,.92);display:flex;align-items:center;justify-content:center">
        <div style="font-weight:800;font-style:italic;font-size:24px;letter-spacing:.1em;color:#e8ecf2;transform:skewX(-7deg)">${esc(headerText)}</div>
      </div>

      <!-- Expanded Broadcast Scorebug Header (Pure Jet Black + Crisp White Frame + Chunky RLCS SVG Numerals!) -->
      <div style="width:1560px;height:102px;display:flex;align-items:stretch;border:2px solid #ffffff;background:#000000;box-shadow:0 18px 50px rgba(0,0,0,.85)">
        <!-- Left Club Wing -->
        <div style="flex:1;display:flex;align-items:center;justify-content:center;padding:0 26px;border-bottom:6px solid #1c8bd6;background:#000000">
          <div style="font-weight:900;font-style:italic;font-size:${lName.length > 15 ? 36 : 48}px;letter-spacing:.05em;color:#ffffff;transform:skewX(-7deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(lName)}</div>
        </div>
        <!-- Left Logo Box (Big Cropped Emblem!) -->
        <div style="width:106px;display:flex;align-items:center;justify-content:center;background:#000000;border-left:2px solid #ffffff;border-bottom:6px solid #1c8bd6">
          ${renderCrestImgHtml(lLogo, lAbbr, !!left.dark, left.crop, 82, 76, 30)}
        </div>
        <!-- Left Score (Chunky RLCS Geometric SVG!) -->
        <div style="width:108px;display:flex;align-items:center;justify-content:center;background:#000000;border-left:2px solid #ffffff;border-bottom:6px solid #1c8bd6">
          ${renderRlcsStringSvg(leftScore, 70, '#ffffff', true, sbMod)}
        </div>
        <!-- Center OT / FINAL Clock -->
        ${clockBoxHtml}
        <!-- Right Score (Chunky RLCS Geometric SVG!) -->
        <div style="width:108px;display:flex;align-items:center;justify-content:center;background:#000000;border-right:2px solid #ffffff;border-bottom:6px solid #ee5c18">
          ${renderRlcsStringSvg(rightScore, 70, '#ffffff', true, sbMod)}
        </div>
        <!-- Right Logo Box (Big Cropped Emblem!) -->
        <div style="width:106px;display:flex;align-items:center;justify-content:center;background:#000000;border-right:2px solid #ffffff;border-bottom:6px solid #ee5c18">
          ${renderCrestImgHtml(rLogo, rAbbr, !!right.dark, right.crop, 82, 76, 30)}
        </div>
        <!-- Right Club Wing -->
        <div style="flex:1;display:flex;align-items:center;justify-content:center;padding:0 26px;border-bottom:6px solid #ee5c18;background:#000000">
          <div style="font-weight:900;font-style:italic;font-size:${rName.length > 15 ? 36 : 48}px;letter-spacing:.05em;color:#ffffff;transform:skewX(-7deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(rName)}</div>
        </div>
      </div>

      <!-- Series Pips Strip -->
      <div style="width:520px;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:10px">
        ${pipsHtml}
      </div>

      <!-- 6-Player Vertical Broadcast Stats Grid (Connected Blue & Orange Team Bars!) -->
      <div style="margin-top:92px;width:100%;max-width:1810px;display:flex;align-items:flex-start;justify-content:center;gap:34px">
        ${renderSideBlock(allBlue, 'blue')}

        <!-- Center Stat Labels & Tug-of-War Bars -->
        <div style="width:330px;margin-top:78px;display:flex;flex-direction:column;gap:0px;padding-top:14px">
          ${centerColRows}
        </div>

        ${renderSideBlock(allOrange, 'orange')}
      </div>
    </div>
  </body></html>`;
}

// Read last_result.json + cp_broadcast/last_ot.json so curtain.renderHub has exact player stats & OT duration!
function readLastMatchTelemetry() {
  const base = bmDataDir();
  let res = null;
  let otSec = 0;
  try {
    const p = path.join(base, 'last_result.json');
    if (fs.existsSync(p)) res = JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch { }
  try {
    const p2 = path.join(base, 'cp_broadcast', 'last_ot.json');
    if (fs.existsSync(p2)) {
      const j = JSON.parse(fs.readFileSync(p2, 'utf8'));
      if (j && typeof j.otSeconds === 'number') otSec = j.otSeconds;
    }
  } catch { }
  return { res, otSec };
}

// Hook setup/scorebug.js & setup/curtain.js inside app.asar module cache!
function installBroadcastHooks({ Module, getState, getEngine, getLastSpec, setLastSpec, log }) {
  const findMod = (re) => {
    for (const k of Object.keys(Module._cache || {})) {
      if (re.test(k)) return Module._cache[k].exports;
    }
    return null;
  };

  // 1. Hook setup/scorebug.js -> also export 2x RLCS 2026 animated HUD sprites whenever a match scorebug renders!
  const sbMod = findMod(/setup[\\/]scorebug\.js$/);
  if (sbMod && typeof sbMod.render === 'function' && !sbMod.__cpBroadcastWrap) {
    sbMod.__cpBroadcastWrap = true;
    const origRender = sbMod.render.bind(sbMod);
    sbMod.render = async function cpBroadcastScorebugRender(opts) {
      const out = await origRender(opts);
      try {
        const st = typeof getState === 'function' ? getState() : null;
        const eng = typeof getEngine === 'function' ? getEngine() : null;
        const cfg = (st && (st.careerPlus || st.jnyMod)) || {};
        const enabled = cfg.rlcsBroadcastHud !== false;
        const postGameEnabled = cfg.rlcsPostGame !== false;
        if (opts && opts.spec) {
          if (typeof setLastSpec === 'function') setLastSpec(opts.spec);
          const mid = opts.spec.matchId || (st && st.pendingMatch) || '';
          const fx = (st && eng && typeof eng.fixtureById === 'function' && mid)
            ? eng.fixtureById(st, mid)
            : (st && Array.isArray(st.fixtures) ? st.fixtures.find((f) => f && String(f.id) === String(mid)) : null);
          const { leftTimeoutAvail, rightTimeoutAvail } = computeTimeoutAvailability({
            spec: opts.spec,
            fx,
            state: st,
            engine: eng,
          });
          // Clear any leftover enemy timeout banner at the start of a brand-new Game 1
          if (Number(opts.spec.game || 1) <= 1) {
            writeEnemyTimeoutState({ active: false });
          }
          // When our RLCS 2026 Broadcast HUD is enabled, keep vanilla's ORIGINAL tactics PNGs (Park the Bus .. All Out Attack)
          // while replacing only base.png & digit PNGs with transparent PNGs so rlcareermode.dll renders ONLY the original tactics UI!
          if (enabled) {
            const sbDir = (opts && opts.dir) || path.join(bmDataDir(), 'scorebug');
            blankVanillaScorebugKeepTactics(sbDir, log);
          }
          await exportBroadcastSprites({
            BrowserWindow: opts.BrowserWindow,
            spec: opts.spec,
            matchId: mid,
            enabled,
            postGameEnabled,
            leftTimeoutAvail,
            rightTimeoutAvail,
            sbMod,
            log,
          });
        }
      } catch (e) {
        if (log) log('cpBroadcastScorebugRender err: ' + e.message);
      }
      return out;
    };
    if (log) log('hooked setup/scorebug.js for RLCS 2026 animated broadcast HUD');
  }

  // 2. Hook setup/curtain.js (raise + render + renderHub) so after ANY game finishes:
  //    - ZERO solid-black flash curtain covering our animated RLCS post-game leaderboard
  //    - ZERO vanilla "GAME 1 0-0 / GAME 2 1-0" splash overwriting our post-game leaderboard between games!
  const cuMod = findMod(/setup[\\/]curtain\.js$/);
  if (cuMod && typeof cuMod.renderHub === 'function' && !cuMod.__cpBroadcastCurtainWrap) {
    cuMod.__cpBroadcastCurtainWrap = true;
    const origRaise = typeof cuMod.raise === 'function' ? cuMod.raise.bind(cuMod) : null;
    const origRender = typeof cuMod.render === 'function' ? cuMod.render.bind(cuMod) : null;
    const origRenderHub = cuMod.renderHub.bind(cuMod);
    let lastPostGameCard = null; // { matchId, set, card, at }

    const isPostGameEnabled = () => {
      const st = typeof getState === 'function' ? getState() : null;
      const cfg = (st && (st.careerPlus || st.jnyMod)) || {};
      return cfg.rlcsPostGame !== false;
    };

    const renderOurPostGameCard = async (opts, fxId, nextGameNum, isSeriesFinal) => {
      const st = typeof getState === 'function' ? getState() : null;
      const eng = typeof getEngine === 'function' ? getEngine() : null;
      const { res, otSec } = readLastMatchTelemetry();
      const lastSpec = (opts && opts.spec) || (typeof getLastSpec === 'function' ? getLastSpec() : null);
      const fx = (st && eng && typeof eng.fixtureById === 'function' && fxId != null)
        ? eng.fixtureById(st, fxId)
        : (st && Array.isArray(st.fixtures) ? st.fixtures.find((f) => f && String(f.id) === String(fxId)) : null);

      if (!res || !Array.isArray(res.players) || res.players.length === 0) return null;
      // ALWAYS substitute the user's career player name (e.g. JINXY) instead of raw Epic Games display name, and sort by score descending!
      const careerPlayerName = resolveCareerPlayerName(st, eng);
      const { bluePlayers, orangePlayers } = normalizePostGamePlayers(res.players, careerPlayerName);
      const leftScore = Number(res.teamGoals != null ? res.teamGoals : 0);
      const rightScore = Number(res.oppGoals != null ? res.oppGoals : 0);
      const overtime = !!(res.overtime || otSec > 0);
      const bestOf = (lastSpec && lastSpec.bestOf) || (fx && fx.bestOf) || 5;
      const leftWins = fx ? (Number(fx.homeWins) || 0) : ((lastSpec && lastSpec.left && lastSpec.left.wins) || 0);
      const rightWins = fx ? (Number(fx.awayWins) || 0) : ((lastSpec && lastSpec.right && lastSpec.right.wins) || 0);
      const finishedGameNum = Math.max(1, leftWins + rightWins);

      const html = buildPostGameStatsHtml({
        headerText: normalizeHeaderText(lastSpec && lastSpec.header ? lastSpec.header : 'RLCS | MATCH'),
        left: (lastSpec && lastSpec.left) || { name: 'BLUE', abbrev: 'BLU', logoPath: '' },
        right: (lastSpec && lastSpec.right) || { name: 'ORANGE', abbrev: 'ORG', logoPath: '' },
        leftScore,
        rightScore,
        overtime,
        otSeconds: otSec,
        bestOf,
        leftWins,
        rightWins,
        bluePlayers,
        orangePlayers,
        nextGameNum: nextGameNum || (leftWins + rightWins + 1),
        isSeriesFinal: !!isSeriesFinal,
        sbMod,
        width: 1920,
        height: 1080,
      });

      const setName = `${fxId || 'match'}-post-${Date.now().toString(36)}`;
      const setDir = path.join(opts.dir, setName);
      const cardPath = path.join(setDir, 'card.png');
      const ok = await captureHtmlToPng(opts.BrowserWindow, html, 1920, 1080, cardPath, false);
      if (!ok) return null;
      const cardObj = { file: 'card.png', w: 1920, h: 1080 };
      const sizeObj = { w: 1920, h: 1080 };
      lastPostGameCard = { matchId: String(fxId || ''), game: finishedGameNum, set: setName, card: cardObj, at: Date.now() };
      const etNow = readEnemyTimeoutState();
      const etActive = !!(etNow && etNow.active && !etNow.skipped);
      if (!etActive && opts.show !== false && typeof cuMod.readState === 'function' && typeof cuMod.writeState === 'function') {
        const curSt = cuMod.readState(opts.dir);
        if (curSt && curSt.at === opts.at) {
          // Atomically flip on:true WITH our finished card (NEVER blank/grey!)
          cuMod.writeState(opts.dir, { ...curSt, on: true, set: setName, card: cardObj, size: sizeObj, bar: null });
        }
      }
      if (opts.prune !== false && typeof cuMod.prune === 'function') {
        try { cuMod.prune(opts.dir, setName); } catch { }
      }
      if (log) log(`rendered RLCS 2026 Post-Game Broadcast Curtain (${leftScore}-${rightScore}${overtime ? ' OT' : ''}, user=${careerPlayerName || 'default'}) -> ${setName}`);
      return { set: setName, card: cardObj, size: sizeObj, bar: null, cpBroadcast: true };
    };

    if (origRaise) {
      cuMod.raise = function cpBroadcastCurtainRaise(opts) {
        if (!opts || !isPostGameEnabled()) return origRaise(opts);
        const mid = String(opts.matchId || '');
        const gNum = Number(opts.game || 0);
        const isExplicitPostGame = opts.bar === null;
        if (lastPostGameCard && lastPostGameCard.matchId !== mid) {
          lastPostGameCard = null;
        }

        const etNow = readEnemyTimeoutState();
        const etActive = !!(etNow && etNow.active && !etNow.skipped);

        // Case 1: Between-games launch right after a game we JUST finished in THIS session -> keep our Post-Game Stats Board pinned!
        if (!isExplicitPostGame) {
          if (gNum > 1 && lastPostGameCard && lastPostGameCard.matchId === mid) {
            if (!etActive) {
              return origRaise({ ...opts, prev: { set: lastPostGameCard.set, card: lastPostGameCard.card }, bar: null });
            }
            // During active Enemy 60s Tactical Timeout, keep static curtain OFF so rlcareerplus.dll renders the live ticking countdown!
            if (typeof cuMod.readState === 'function' && typeof cuMod.writeState === 'function') {
              try {
                const cur = cuMod.readState(opts.dir);
                let at = Math.floor(Date.now() / 1000);
                if (cur && cur.at >= at) at = cur.at + 1;
                cuMod.writeState(opts.dir, { version: 1, on: false, at, matchId: mid, game: gNum | 0, size: (cur && cur.size) || { w: 1920, h: 1080 }, set: null, card: null, bar: null, seat: (opts.seat === 'play' || opts.seat === 'watch' || opts.seat === 'spectate') ? opts.seat : null });
                return at;
              } catch { }
            }
          }
          // Fresh Game 1 OR resuming a series from Hub (no just-finished game in this session) -> let vanilla's clean pre-match loading screen run!
          return origRaise(opts);
        }

        // Case 2: Explicit post-game curtain (opts.bar === null) — NEVER write { on: true, card: null } (grey screen)!
        if (!etActive && lastPostGameCard && lastPostGameCard.matchId === mid && lastPostGameCard.game === gNum) {
          return origRaise({ ...opts, prev: { set: lastPostGameCard.set, card: lastPostGameCard.card }, bar: null });
        }
        if (typeof cuMod.readState === 'function' && typeof cuMod.writeState === 'function') {
          try {
            const cur = cuMod.readState(opts.dir);
            let at = Math.floor(Date.now() / 1000);
            if (cur && cur.at >= at) at = cur.at + 1;
            const size = (cur && cur.size) || { w: 1920, h: 1080 };
            cuMod.writeState(opts.dir, {
              version: 1,
              on: false,
              at,
              matchId: mid,
              game: gNum | 0,
              size,
              set: null,
              card: null,
              bar: null,
              seat: (opts.seat === 'play' || opts.seat === 'watch' || opts.seat === 'spectate') ? opts.seat : null,
            });
            return at;
          } catch { }
        }
        return origRaise(opts);
      };
    }

    if (origRender) {
      cuMod.render = async function cpBroadcastCurtainRender(opts) {
        try {
          const gNum = Number((opts && opts.spec && opts.spec.game) || 1);
          const mid = String((opts && opts.spec && opts.spec.matchId) || '');
          // ONLY keep our just-rendered Post-Game Broadcast Stats Board pinned between games in THIS live session!
          // NEVER read stale last_result.json when starting or resuming a series from the Hub!
          if (gNum > 1 && isPostGameEnabled() && opts && opts.dir && lastPostGameCard && (!mid || lastPostGameCard.matchId === mid)) {
            const etNow = readEnemyTimeoutState();
            const etActive = !!(etNow && etNow.active && !etNow.skipped);
            if (!etActive && typeof cuMod.readState === 'function' && typeof cuMod.writeState === 'function') {
              const curSt = cuMod.readState(opts.dir);
              if (curSt && curSt.at === opts.at) {
                cuMod.writeState(opts.dir, { ...curSt, on: true, set: lastPostGameCard.set, card: lastPostGameCard.card, size: { w: 1920, h: 1080 }, bar: null });
              }
            }
            return { set: lastPostGameCard.set, card: lastPostGameCard.card, size: { w: 1920, h: 1080 }, bar: null, cpBroadcast: true };
          }
        } catch (e) {
          if (log) log('cpBroadcastCurtainRender fallback err: ' + e.message);
        }
        return origRender(opts);
      };
    }

    cuMod.renderHub = async function cpBroadcastRenderHub(opts) {
      // NEVER hijack vanilla Manager/Player Team Talk screens (offer / mic / result)!
      if (opts && opts.query && opts.query.talk) {
        return origRenderHub(opts);
      }
      try {
        if (isPostGameEnabled() && opts && opts.BrowserWindow && opts.dir) {
          // Always render our identical RLCS 2026 Post-Game Leaderboard for both mid-series ('game') AND end-of-series ('series')!
          const rendered = await renderOurPostGameCard(opts, opts.fxId, opts.next, false);
          if (rendered) return rendered;
        }
      } catch (e) {
        if (log) log('cpBroadcastRenderHub fallback err: ' + e.message);
      }
      return origRenderHub(opts);
    };
    if (log) log('hooked setup/curtain.js (raise + render + renderHub) for RLCS 2026 Post-Game Broadcast Stats Board');
  }

  // 3. Hook setup/game-launch.js -> Enemy AI 1-Minute Tactical Timeout when enemy loses a game in a Bo3/Bo5/Bo7 series!
  const glMod = findMod(/setup[\\/]game-launch\.js$/);
  if (glMod && typeof glMod.startMatch === 'function' && !glMod.__cpEnemyTimeoutWrap) {
    glMod.__cpEnemyTimeoutWrap = true;
    const origStartMatch = glMod.startMatch.bind(glMod);
    glMod.startMatch = async function cpEnemyTimeoutStartMatch(opts) {
      try {
        if (opts && opts.append) {
          const st = typeof getState === 'function' ? getState() : null;
          const eng = typeof getEngine === 'function' ? getEngine() : null;
          const cfg = (st && (st.careerPlus || st.jnyMod)) || {};
          const fxId = st && st.pendingMatch != null ? st.pendingMatch : null;
          const fx = (st && eng && typeof eng.fixtureById === 'function' && fxId != null)
            ? eng.fixtureById(st, fxId)
            : (st && Array.isArray(st.fixtures) && fxId != null ? st.fixtures.find((f) => f && String(f.id) === String(fxId)) : null);

          if (cfg.enemyTimeouts !== false && st && fx && !fx.played && !fx.__cpEnemyTimeoutUsed) {
            const games = Array.isArray(fx.games) ? fx.games : [];
            const gCount = games.length;
            if (gCount >= 1 && fx.__cpLastEnemyRollGame !== gCount) {
              fx.__cpLastEnemyRollGame = gCount;
              const userTeamId = st.userTeamId;
              const isUserHome = fx.homeId === userTeamId;
              const enemyTeamId = isUserHome ? fx.awayId : fx.homeId;
              const alreadyUsedByEngine = !!(eng && typeof eng.talkUsed === 'function' && enemyTeamId != null && eng.talkUsed(fx, enemyTeamId));

              const userWins = Number(isUserHome ? fx.homeWins : fx.awayWins) || 0;
              const enemyWins = Number(isUserHome ? fx.awayWins : fx.homeWins) || 0;
              const bestOf = Math.max(1, Number(fx.bestOf) || 5);

              // Determine if the enemy team lost the just-finished game!
              let enemyLostLastGame = false;
              const lastG = games[gCount - 1];
              if (lastG && lastG.home != null && lastG.away != null) {
                const uGoals = Number(isUserHome ? lastG.home : lastG.away) || 0;
                const eGoals = Number(isUserHome ? lastG.away : lastG.home) || 0;
                enemyLostLastGame = uGoals > eGoals;
              } else {
                const { res } = readLastMatchTelemetry();
                if (res && res.teamGoals != null && res.oppGoals != null) {
                  enemyLostLastGame = Number(res.teamGoals) > Number(res.oppGoals);
                }
              }

              const decision = evaluateEnemyTimeoutChance({
                bestOf,
                userWins,
                enemyWins,
                enemyLostLastGame,
                alreadyUsed: alreadyUsedByEngine,
              });

              if (decision.trigger) {
                fx.__cpEnemyTimeoutUsed = true;
                const lastSpec = typeof getLastSpec === 'function' ? getLastSpec() : null;
                const enemyTeam = (eng && typeof eng.teamById === 'function' && enemyTeamId != null)
                  ? eng.teamById(st, enemyTeamId)
                  : null;
                const teamName = String((enemyTeam && enemyTeam.name) || (lastSpec && lastSpec.right && lastSpec.right.name) || 'OPPONENT').toUpperCase();
                const teamAbbrev = String((enemyTeam && enemyTeam.abbrev) || (lastSpec && lastSpec.right && lastSpec.right.abbrev) || teamName.slice(0, 3)).toUpperCase();
                const durationSec = 60;
                const startedAt = Date.now();
                const endsAt = startedAt + durationSec * 1000;

                // Immediately hide right (||) timeout icon on HUD/post-game for the rest of the series!
                patchMetaJson({ rightTimeoutAvail: false });
                writeEnemyTimeoutState({
                  active: true,
                  matchId: String(fx.id),
                  teamName,
                  teamAbbrev,
                  side: 1,
                  duration: durationSec,
                  startedAt,
                  endsAt,
                  skipped: false,
                });
                // Lower static curtain briefly so rlcareerplus.dll's live 144/240 FPS Post-Game Board + ticking 60s timeout bar renders unobstructed!
                const curtainDir = path.join(bmDataDir(), 'curtain');
                if (cuMod && typeof cuMod.readState === 'function' && typeof cuMod.writeState === 'function') {
                  try {
                    const curSt = cuMod.readState(curtainDir);
                    if (curSt && curSt.on) cuMod.writeState(curtainDir, { ...curSt, on: false });
                  } catch { }
                }
                if (log) log(`enemy tactical timeout called by ${teamName} (${durationSec}s, reason=${decision.reason}, p=${Math.round(decision.chance * 100)}%)`);

                // Hold next-game map launch cleanly for 60s (or early exit on F8 skip or match abort!)
                while (Date.now() < endsAt) {
                  await new Promise((r) => setTimeout(r, 250));
                  const curSt = typeof getState === 'function' ? getState() : null;
                  if (!curSt || curSt.pendingMatch !== fx.id) break;
                  const tState = readEnemyTimeoutState();
                  if (!tState || !tState.active || tState.skipped) break;
                }
                writeEnemyTimeoutState({ active: false, matchId: String(fx.id), skipped: false });
                if (log) log(`enemy tactical timeout ended for ${teamName} — starting next game`);
              }
            }
          }
        }
      } catch (e) {
        writeEnemyTimeoutState({ active: false });
        if (log) log('cpEnemyTimeoutStartMatch err: ' + e.message);
      }
      return origStartMatch(opts);
    };
    if (log) log('hooked setup/game-launch.js for Enemy AI 60s Tactical Timeouts');
  }

  return true;
}

function syncBroadcastConfigFlag(enabled, postGameEnabled) {
  try {
    const dir = broadcastDir();
    if (!dir) return;
    fs.mkdirSync(dir, { recursive: true });
    const p = path.join(dir, 'meta.json');
    let meta = {};
    if (fs.existsSync(p)) {
      try { meta = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { }
    }
    meta.enabled = enabled !== false;
    meta.postGameEnabled = postGameEnabled !== false;
    meta.ver = Date.now();
    fs.writeFileSync(p, JSON.stringify(meta, null, 2), 'utf8');
  } catch { }
}

module.exports = {
  SPRITE_VERSION,
  broadcastDir,
  fmtOtClock,
  normalizeHeaderText,
  makeTransparentPng,
  blankVanillaScorebugKeepTactics,
  resolveCareerPlayerName,
  normalizePostGamePlayers,
  renderRlMvpCrownSvg,
  computeTimeoutAvailability,
  evaluateEnemyTimeoutChance,
  buildSeriesPipsHtml,
  buildPostGameStatsHtml,
  exportBroadcastSprites,
  installBroadcastHooks,
  syncBroadcastConfigFlag,
};
