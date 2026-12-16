'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const { pathToFileURL } = require('url');
const staff = require('./staff-engine');
const yOverhaul = require('./y-engine');
const crowd = require('./crowd-engine');
const playerPlus = require('./player-engine');
const worldExp = require('./world-expansion');
const ewcEngine = require('./ewc-engine');
const broadcastEngine = require('./broadcast-engine');

const DEFAULT_CFG = {
  autoTrain: true,
  autoFill: true,
  skipCapped: true,
  fixTitles: true,
  intercontinental: true,
  rlcsBroadcastHud: true,
  rlcsPostGame: true,
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

const PREFS_FILE = path.join(__dirname, 'prefs.json');

function readLocalPrefs() {
  try {
    const raw = fs.readFileSync(PREFS_FILE, 'utf8');
    const j = JSON.parse(raw);
    return j && typeof j === 'object' ? j : { playIntro: true };
  } catch {
    return { playIntro: true };
  }
}

function writeLocalPrefs(patch) {
  const next = { ...readLocalPrefs(), ...(patch || {}) };
  try { fs.writeFileSync(PREFS_FILE, JSON.stringify(next, null, 2), 'utf8'); } catch { }
  return next;
}

function getCfg(state) {
  if (!state.careerPlus && state.jnyMod && typeof state.jnyMod === 'object') {
    state.careerPlus = state.jnyMod;
    delete state.jnyMod;
  }
  if (!state.careerPlus || typeof state.careerPlus !== 'object') {
    state.careerPlus = { ...DEFAULT_CFG };
  }
  for (const [k, v] of Object.entries(DEFAULT_CFG)) {
    if (state.careerPlus[k] === undefined) state.careerPlus[k] = v;
  }
  return state.careerPlus;
}

function fallbackRand() {
  return Math.random();
}

function addDaysIso(dateStr, days) {
  const dt = new Date(dateStr + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function cooldownDays(engine) {
  return Number(engine.TRAIN_COOLDOWN_DAYS) || 7;
}

function managedIntlPlayerIds(engine, state) {
  const job = state && state.intl && state.intl.job;
  if (!job || job.teamId == null || (typeof engine.isPlayerCareer === 'function' && engine.isPlayerCareer(state))) return [];
  const cups = (state.intl && state.intl.cups) || [];
  const cup = cups.find((c) => c && c.id === job.cupId) || cups[cups.length - 1] || null;
  let ids = cup && cup.squads && Array.isArray(cup.squads[job.teamId]) ? cup.squads[job.teamId] : null;
  if (!ids || !ids.length) {
    const nt = typeof engine.teamById === 'function' ? engine.teamById(state, job.teamId) : null;
    ids = nt && Array.isArray(nt.playerIds) ? nt.playerIds : [];
  }
  const seen = new Set();
  const out = [];
  for (const pid of ids) {
    if (seen.has(pid)) continue;
    seen.add(pid);
    const p = typeof engine.playerById === 'function' ? engine.playerById(state, pid) : null;
    if (p && !p.retired && !p.isUser && p.teamId !== state.userTeamId) out.push(pid);
  }
  return out;
}

function withIntlTrainables(engine, state, fn) {
  const userTeam = state && typeof engine.teamById === 'function' ? engine.teamById(state, state.userTeamId) : null;
  const extras = managedIntlPlayerIds(engine, state);
  if (!userTeam || !Array.isArray(userTeam.playerIds) || !extras.length) return fn();
  const origLen = userTeam.playerIds.length;
  const have = new Set(userTeam.playerIds);
  for (const pid of extras) {
    if (!have.has(pid)) userTeam.playerIds.push(pid);
  }
  try {
    return fn();
  } finally {
    userTeam.playerIds.length = origLen;
  }
}

function fillAutoSlots(engine, state, rand, skipCapped) {
  const trainable = engine.trainableIds(state);
  if (!trainable.length) return;
  const held = engine.trainingHeld(state) || {};
  const candidates = trainable
    .filter((pid) => !skipCapped || !held[pid])
    .map((pid) => engine.playerById(state, pid))
    .filter(Boolean)
    .sort((a, b) => {
      const aClub = a.teamId === state.userTeamId ? 1 : 0;
      const bClub = b.teamId === state.userTeamId ? 1 : 0;
      if (bClub !== aClub) return bClub - aClub;
      const gapA = (a.potential || a.rating) - (a.ratingExact ?? a.rating);
      const gapB = (b.potential || b.rating) - (b.ratingExact ?? b.rating);
      if (gapB !== gapA) return gapB - gapA;
      return (a.age || 99) - (b.age || 99);
    })
    .map((p) => p.id);

  if (!candidates.length) return;
  const slots = engine.trainingPlan(state);
  let pickIdx = 0;
  for (let i = 0; i < slots.length; i++) {
    const curPid = slots[i] && slots[i].pid;
    const valid = curPid != null && trainable.includes(curPid) && (!skipCapped || !held[curPid]);
    if (!valid) {
      engine.setTrainingSlot(state, i, candidates[pickIdx % candidates.length], rand);
      pickIdx++;
    }
  }
}

function isReady(engine, state) {
  if (typeof engine.trainingReady === 'function') return engine.trainingReady(state);
  if (!state.training || !state.training.lastDate) return true;
  return engine.daysBetween(state.training.lastDate, state.currentDate) >= cooldownDays(engine);
}

function pushNotice(cfg, kind, msg, date) {
  const seq = (cfg.noticeSeq || 0) + 1;
  cfg.noticeSeq = seq;
  cfg.lastNotice = { seq, kind, msg, date };
}

function runSessionAtDate(engine, state, rand, cfg, sessionDate) {
  if (!state || engine.isPlayerCareer(state)) return { ok: false, reason: 'player-career' };
  const rng = typeof rand === 'function' ? rand : fallbackRand;
  if (cfg.autoFill) fillAutoSlots(engine, state, rng, cfg.skipCapped);

  const slots = engine.trainingPlan(state).filter((s) => s.pid != null);
  const held = engine.trainingHeld(state) || {};
  const pidsToCheck = slots.length ? Array.from(new Set(slots.map((s) => s.pid))) : engine.trainableIds(state);
  if (!pidsToCheck.length) return { ok: false, reason: 'no-slots' };

  const peakNames = [];
  const activeNames = [];
  for (const pid of pidsToCheck) {
    const p = engine.playerById(state, pid);
    if (!p) continue;
    if (held[pid]) peakNames.push(p.name);
    else activeNames.push(p.name);
  }
  if (!slots.length && activeNames.length) return { ok: false, reason: 'no-slots' };

  if (!activeNames.length && peakNames.length) {
    const cd = cooldownDays(engine);
    if (!cfg.lastPeakNoticeDate || engine.daysBetween(cfg.lastPeakNoticeDate, sessionDate) >= cd) {
      cfg.lastPeakNoticeDate = sessionDate;
      const who = peakNames.length === 1 ? `${peakNames[0]} is` : `${peakNames.join(', ')} are`;
      pushNotice(cfg, 'peak', `Auto-Train: ${who} at potential peak and can't get any better.`, sessionDate);
    }
    return { ok: false, reason: 'all-peak', peakNames };
  }

  const prevLast = state.training ? state.training.lastDate : null;
  if (state.training && prevLast && engine.daysBetween(prevLast, sessionDate) >= cooldownDays(engine)) {
    state.training.lastDate = null;
  }
  const res = engine.runTraining(state, rng);
  if (res && res.ok) {
    if (!state.training) state.training = { slots };
    state.training.lastDate = sessionDate;
    cfg.lastAutoDate = sessionDate;
    cfg.sessions = (cfg.sessions || 0) + 1;
    let msg = `Successful training: ${activeNames.join(', ')}`;
    if (peakNames.length) {
      const who = peakNames.length === 1 ? `${peakNames[0]} is` : `${peakNames.join(', ')} are`;
      msg += ` (${who} at potential peak and can't get any better)`;
    }
    pushNotice(cfg, 'ok', msg, sessionDate);
  } else if (state.training && prevLast && !state.training.lastDate) {
    state.training.lastDate = prevLast;
  }
  return res;
}

function catchUpTraining(engine, state, rand, cfg) {
  if (!state || !cfg.autoTrain || engine.isPlayerCareer(state)) return;
  const cd = cooldownDays(engine);
  let ranInCall = 0;
  let lastActiveNames = [];
  let lastPeakNames = [];

  for (let n = 0; n < 60 && isReady(engine, state); n++) {
    const nextDate = state.training && state.training.lastDate
      ? (engine.addDays ? engine.addDays(state.training.lastDate, cd) : addDaysIso(state.training.lastDate, cd))
      : state.currentDate;
    const targetDate = engine.daysBetween(nextDate, state.currentDate) >= 0 ? nextDate : state.currentDate;
    const res = runSessionAtDate(engine, state, rand, cfg, targetDate);
    if (!res || !res.ok) break;
    ranInCall++;
    const slots = engine.trainingPlan(state).filter((s) => s.pid != null);
    const held = engine.trainingHeld(state) || {};
    lastActiveNames = [];
    lastPeakNames = [];
    for (const pid of new Set(slots.map((s) => s.pid))) {
      const p = engine.playerById(state, pid);
      if (!p) continue;
      if (held[pid]) lastPeakNames.push(p.name);
      else lastActiveNames.push(p.name);
    }
  }

  if (ranInCall > 1 && lastActiveNames.length) {
    let msg = `Successful training (${ranInCall} sessions): ${lastActiveNames.join(', ')}`;
    if (lastPeakNames.length) {
      const who = lastPeakNames.length === 1 ? `${lastPeakNames[0]} is` : `${lastPeakNames.join(', ')} are`;
      msg += ` (${who} at potential peak and can't get any better)`;
    }
    pushNotice(cfg, 'ok', msg, cfg.lastAutoDate || state.currentDate);
  }
}

function applyModCommand(engine, state, cmd) {
  const cfg = getCfg(state);
  if (cmd.op === 'cfg') {
    if (typeof cmd.autoTrain === 'boolean') cfg.autoTrain = cmd.autoTrain;
    if (typeof cmd.autoFill === 'boolean') cfg.autoFill = cmd.autoFill;
    if (typeof cmd.skipCapped === 'boolean') cfg.skipCapped = cmd.skipCapped;
    if (typeof cmd.fixTitles === 'boolean') {
      cfg.fixTitles = cmd.fixTitles;
      syncFixTitlesFlag(cfg.fixTitles);
    }
    if (typeof cmd.intercontinental === 'boolean') cfg.intercontinental = cmd.intercontinental;
    if (typeof cmd.rlcsBroadcastHud === 'boolean') {
      cfg.rlcsBroadcastHud = cmd.rlcsBroadcastHud;
      broadcastEngine.syncBroadcastConfigFlag(cfg.rlcsBroadcastHud !== false, cfg.rlcsPostGame !== false);
    }
    if (typeof cmd.rlcsPostGame === 'boolean') {
      cfg.rlcsPostGame = cmd.rlcsPostGame;
      broadcastEngine.syncBroadcastConfigFlag(cfg.rlcsBroadcastHud !== false, cfg.rlcsPostGame !== false);
    }
    return { ok: true };
  }
  if (cmd.op === 'budget') {
    if (typeof engine.isPlayerCareer === 'function' && engine.isPlayerCareer(state)) {
      return { ok: false, error: 'Club budget editing is Manager Career only.' };
    }
    const team = engine.teamById(state, state.userTeamId);
    if (!team) return { ok: false, error: 'No club.' };
    if (cmd.mode === 'add') team.budget = Math.max(0, Math.round((team.budget || 0) + Number(cmd.amount || 0)));
    else if (cmd.mode === 'set') team.budget = Math.max(0, Math.round(Number(cmd.amount || 0)));
    return { ok: true };
  }
  if (cmd.op === 'player') {
    const p = engine.playerById(state, Number(cmd.pid));
    if (!p) return { ok: false, error: 'Player not found.' };
    if (cmd.rating != null && Number.isFinite(Number(cmd.rating))) {
      const r = clamp(Number(cmd.rating), 40, 99);
      p.ratingExact = r;
      p.rating = Math.floor(r);
    }
    if (cmd.age != null && Number.isFinite(Number(cmd.age))) {
      p.age = clamp(Math.round(Number(cmd.age)), 14, 45);
    }
    if (cmd.potential != null && Number.isFinite(Number(cmd.potential))) {
      p.potential = clamp(Math.round(Number(cmd.potential)), p.rating, 99);
      p.cpCustomPot = p.potential;
      if (p.potential > p.rating) {
        // Keep peakAge ahead of current age so settleCeiling and reachableCeiling don't clamp edited potential down
        p.peakAge = Math.max(p.peakAge || 23, (p.age || 20) + 15);
      }
      const rep = state.scouts && state.scouts.reports && state.scouts.reports[p.id];
      if (rep) {
        rep.potLo = p.potential;
        rep.potHi = p.potential;
      }
    }
    if (cmd.morale != null && Number.isFinite(Number(cmd.morale))) {
      p.morale = clamp(Number(cmd.morale), 0, 100);
    }
    if (cmd.form != null && Number.isFinite(Number(cmd.form))) {
      p.form = clamp(Math.round(Number(cmd.form)), -5, 5);
    }
    return { ok: true };
  }
  if (cmd.op === 'test-tweet') {
    if (!state.social) state.social = { posts: [], prompt: null };
    if (!Array.isArray(state.social.posts)) state.social.posts = [];
    const who = (state.players || [])
      .filter((p) => p && !p.retired && !p.isUser && p.teamId !== state.userTeamId)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))[0] || { id: -2, name: 'RLCS Insider', followers: 185000 };
    const tm = who.teamId != null && who.teamId >= 0 ? engine.teamById(state, who.teamId) : null;
    const myPost = state.social.posts.find((x) => x && (x.mine || (state.userPlayerId != null && x.authorId === state.userPlayerId)));
    const mePl = state.userPlayerId != null ? engine.playerById(state, state.userPlayerId) : null;
    const meName = (mePl && mePl.name) || state.managerName || 'manager';
    const handle = String(meName).toLowerCase().replace(/[^a-z0-9_]/g, '') || 'manager';
    const authorHandle = String(who.name).toLowerCase().replace(/[^a-z0-9_]/g, '') || 'insider';
    if (myPost) myPost.replies = (myPost.replies || 0) + 1;
    state.social.posts.unshift({
      id: (state.nextId = (state.nextId || 5000) + 1),
      kind: 'player',
      authorId: who.id,
      name: who.name,
      handle: authorHandle,
      club: tm ? tm.name : 'RLCS',
      followers: who.followers || 150000,
      verified: true,
      date: state.currentDate,
      likes: 248,
      reposts: 41,
      replies: 0,
      views: Math.round((who.followers || 150000) * 0.45),
      replyTo: myPost ? myPost.id : null,
      mention: true,
      targetId: state.userPlayerId,
      text: '@' + handle + ' Massive respect! He really backed himself tonight — this run is all his, nobody outsmarted him. #RLCS',
    });
    return { ok: true };
  }
  if (cmd.op === 'pref') {
    writeLocalPrefs({ playIntro: cmd.playIntro !== false });
    return { ok: true };
  }
  if (cmd.op === 'set-title') {
    const key = String(cmd.key || '').trim();
    if (!key) {
      delete cfg.selectedTitle;
      if (state.locker && typeof state.locker === 'object') delete state.locker.title;
      return { ok: true };
    }
    const me = state.userPlayerId != null ? engine.playerById(state, state.userPlayerId) : null;
    const titlesMod = findCachedModule(/engine[\\/]titles\.js$/);
    const earned = buildEarnedTitles(state, me, titlesMod);
    if (!earned.some((t) => t.key === key)) {
      return { ok: false, error: 'Title has not been earned in this career.' };
    }
    cfg.selectedTitle = key;
    if (state.locker && typeof state.locker === 'object') state.locker.title = key;
    return { ok: true };
  }
  return { ok: false, error: 'Unknown RL Career+ command.' };
}

function userWorldCupFinishes(state, player) {
  const cups = (state && state.intl && Array.isArray(state.intl.cups)) ? state.intl.cups : [];
  const uid = player ? player.id : (state ? state.userPlayerId : null);
  const out = [];
  for (const c of cups) {
    if (!c || (c.stage !== 'done' && c.championId == null)) continue;
    let tid = null;
    const squads = c.squads && typeof c.squads === 'object' ? c.squads : {};
    if (uid != null) {
      for (const [k, pids] of Object.entries(squads)) {
        if (Array.isArray(pids) && pids.includes(uid)) { tid = Number(k); break; }
      }
    }
    if (tid == null && c.squadByYou && state.intl && state.intl.job && state.intl.job.teamId != null) {
      const jt = Number(state.intl.job.teamId);
      if (Array.isArray(c.field) && c.field.some((f) => f && Number(f.teamId) === jt)) tid = jt;
    }
    if (tid == null) continue;
    let place = null;
    if (c.championId != null && Number(c.championId) === tid) place = 1;
    else if (Array.isArray(c.placings)) {
      const hit = c.placings.find((p) => p && Number(p.teamId) === tid);
      if (hit && hit.place) place = Number(hit.place);
    }
    out.push({ year: Number(c.year) || 0, host: c.host || '', place: place || 16 });
  }
  return out.sort((a, b) => (a.place - b.place) || (b.year - a.year));
}

function buildEarnedTitles(state, player, titlesMod) {
  const list = [];
  const seen = new Set();
  const push = (entry) => {
    if (!entry || !entry.key || seen.has(entry.key)) return;
    seen.add(entry.key);
    list.push(entry);
  };

  const ts = (player && Array.isArray(player.titles)) ? player.titles : [];
  const worldsWins = ts.filter((t) => t && t.k === 'worlds_champion').length;
  if (worldsWins >= 2) {
    const txt = worldsWins + '-Time World Champion';
    push({ key: 'cp:worlds_x:' + worldsWins, id: 'RLCS_2026_World_Champion', text: txt, display: txt, year: 9000, rank: 200 + worldsWins });
  }

  const wcs = userWorldCupFinishes(state, player);
  const wcWins = wcs.filter((w) => w.place === 1).length;
  if (wcWins >= 2) {
    const txt = wcWins + '-Time World Cup Champion';
    push({ key: 'cp:wc_x:' + wcWins, id: 'ESLMonthlyChampion', text: txt, display: txt, year: 8999, rank: 180 + wcWins });
  }
  for (const w of wcs) {
    if (!w.year) continue;
    if (w.place === 1) {
      const txt = 'FIFAe World Cup ' + w.year + ' Champion';
      push({ key: 'wc:champ:' + w.year, id: 'ESLMonthlyChampion', text: txt, display: txt, year: w.year, rank: 145 });
    } else if (w.place === 2) {
      const txt = 'FIFAe World Cup ' + w.year + ' Finalist';
      push({ key: 'wc:final:' + w.year, id: 'ESLMonthlyChampion', text: txt, display: txt, year: w.year, rank: 95 });
    } else if (w.place <= 4) {
      const txt = 'FIFAe World Cup ' + w.year + ' Semifinalist';
      push({ key: 'wc:semi:' + w.year, id: 'ESLMonthlyChampion', text: txt, display: txt, year: w.year, rank: 75 });
    } else {
      const txt = 'FIFAe World Cup ' + w.year + ' Contender';
      push({ key: 'wc:cont:' + w.year, id: 'ESLMonthlyChampion', text: txt, display: txt, year: w.year, rank: 35 });
    }
  }

  const majorWins = ts.filter((t) => t && t.k === 'major_champion').length;
  if (majorWins >= 2) {
    const txt = majorWins + '-Time Major Champion';
    push({ key: 'cp:major_x:' + majorWins, id: 'RLCS_2026_Major_2_Champion', text: txt, display: txt, year: 8998, rank: 135 + majorWins });
  }

  const tierRank = (titlesMod && titlesMod.TIER) || {
    worlds_champion: 14, major_champion: 13, season_champion: 13, solo_champion: 12,
    worlds_finalist: 11, worlds_elite: 10, major_finalist: 9, season_finalist: 9,
    worlds_contender: 8, major_elite: 7, season_elite: 7, major_contender: 6,
    wildcard_contender: 5, regional_champion: 4, regional_finalist: 3,
    contender: 2, challenger: 1,
  };
  if (titlesMod && typeof titlesMod.choices === 'function') {
    for (const c of titlesMod.choices(player) || []) {
      const r = (tierRank[c.kind] || 1) * 10;
      push({ key: c.key, id: c.id, text: c.text || '', display: c.display || c.text || c.id, year: c.year || 0, rank: r });
    }
  } else {
    for (const t of ts) {
      if (!t || !t.k) continue;
      const y = t.y || 2026;
      const h = t.h || '';
      const r = (tierRank[t.k] || 1) * 10;
      if (t.k === 'worlds_champion') {
        const txt = 'RLCS ' + y + ' World Champion';
        push({ key: 'k:worlds_champion:' + y + ':', id: 'RLCS_2026_World_Champion', text: txt, display: txt, year: y, rank: r });
      } else if (t.k === 'major_champion') {
        const txt = 'RLCS ' + y + (h ? ' ' + h : '') + ' Major Champion';
        push({ key: 'k:major_champion:' + y + ':' + h, id: h === 'Paris' ? 'RLCS_2026_Major_2_Champion' : 'RLCS_2026_Major_1_Champion', text: txt, display: txt, year: y, rank: r });
      } else if (t.k === 'regional_champion') {
        const txt = 'RLCS ' + y + ' Regional Champion';
        push({ key: 'k:regional_champion:' + y + ':', id: 'RLCS_2026_Regional_Champion', text: txt, display: txt, year: y, rank: r });
      } else if (t.k === 'contender') {
        const txt = 'RLCS ' + y + ' Contender';
        push({ key: 'k:contender:' + y + ':', id: 'RLCS_2026_Contender', text: txt, display: txt, year: y, rank: r });
      }
    }
  }
  list.sort((a, b) => (b.rank - a.rank) || ((b.year || 0) - (a.year || 0)));
  return list;
}

function resolveUserTitle(state, player, titlesMod) {
  const all = buildEarnedTitles(state, player, titlesMod);
  const cfg = state ? (state.careerPlus || state.jnyMod || null) : null;
  const chosenKey = cfg && cfg.selectedTitle ? String(cfg.selectedTitle) : '';
  if (chosenKey) {
    const hit = all.find((x) => x.key === chosenKey);
    if (hit) return hit;
  }
  return all[0] || null;
}

let liveState = null;
let cachedRealTitleTexts = null;

function loadRealTitleTexts(extraDirs) {
  if (cachedRealTitleTexts && Object.keys(cachedRealTitleTexts).length > 0) return cachedRealTitleTexts;
  const map = {};
  const dirs = Array.isArray(extraDirs) ? extraDirs.slice() : [];
  if (typeof appRootDirCache === 'string' && appRootDirCache) {
    dirs.push(path.join(appRootDirCache, 'data'));
  }
  for (const k of Object.keys(Module._cache)) {
    if (/engine[\\/](?:league|titles)\.js$/.test(k)) {
      dirs.push(path.join(path.dirname(k), '..', 'data'));
    }
  }
  for (const d of dirs) {
    try {
      const p = path.join(d, 'real-titles.json');
      if (!fs.existsSync(p)) continue;
      const j = JSON.parse(fs.readFileSync(p, 'utf8'));
      if (j && j.titles && typeof j.titles === 'object') {
        for (const [id, def] of Object.entries(j.titles)) {
          if (def && def.text) map[id] = String(def.text);
        }
        break;
      }
    } catch { }
  }
  if (Object.keys(map).length > 0) cachedRealTitleTexts = map;
  return map;
}

function syncFixTitlesFlag(enabled) {
  try {
    const bm = path.join(process.env.APPDATA || '', 'bakkesmod', 'bakkesmod');
    if (!fs.existsSync(bm)) return;
    const flagFile = path.join(bm, 'data', 'rlcareermode', 'cp_fix_titles.txt');
    fs.mkdirSync(path.dirname(flagFile), { recursive: true });
    fs.writeFileSync(flagFile, enabled === false ? '0\n' : '1\n', 'utf8');
  } catch { }
}

// Guaranteed-glowing RL TitleIds shipped in every modern Rocket League client (paired with rlcareerplus.dll direct GFx TitleColor/TitleGlowColor injection!)
function safeGlowingTitleId(titleId, text) {
  const id = String(titleId || '');
  const lowId = id.toLowerCase();
  const lowTxt = String(text || '').toLowerCase();
  if (lowId.includes('eslmonthly') || lowTxt.includes('world cup') || lowTxt.includes('fifae') || lowTxt.includes('ewc')) {
    return 'ESLMonthlyChampion';
  }
  // Champion / World Champion / Major Champion / 1v1 / 2v2 Champion -> guaranteed RLCS Blue Champion glow
  if (lowId.includes('world_champion') || lowId.includes('major_1_champion') || lowId.includes('major_2_champion')
    || lowId.includes('major_champion') || lowId.includes('x_champion') || lowTxt.includes('world champion')
    || lowTxt.includes('major champion')) {
    return 'RLCS_2024_World_Champion';
  }
  // Regional / Contender / Challenger / Elite / Finalist -> guaranteed RLCS Blue Contender glow
  if (lowId.startsWith('rlcs_') || lowTxt.includes('rlcs')) {
    return 'RLCS_2024_Contender';
  }
  return id;
}

function sanitizeMatchTitleLines(lines, state, extraDirs) {
  if (!Array.isArray(lines)) return [];
  const cfg = state ? (state.careerPlus || state.jnyMod || DEFAULT_CFG) : DEFAULT_CFG;
  const useSafeGlow = cfg.fixTitles !== false;
  syncFixTitlesFlag(useSafeGlow);
  const textMap = loadRealTitleTexts(extraDirs);
  return lines.map((line) => {
    if (typeof line !== 'string' || !line.includes('\t')) return line;
    const parts = line.split('\t');
    const key = parts[0];
    const origId = parts[1] || '';
    let text = parts[2] || '';
    // Always fill display text for real/elder titles so missing client FNames never leave a blank title
    if (!text && textMap[origId]) text = textMap[origId];
    if (!text && origId) text = origId.replace(/_/g, ' ');
    const finalId = useSafeGlow ? safeGlowingTitleId(origId, text) : origId;
    return key + '\t' + finalId + '\t' + text;
  });
}

function rememberState(st) {
  if (st && typeof st === 'object' && !st.kickoff && Array.isArray(st.players) && (st.userTeamId != null || st.userPlayerId != null) && st.locker !== null) {
    liveState = st;
  }
}

function wrapWithTraining(engine, fnName) {
  const orig = engine[fnName];
  if (typeof orig !== 'function') return;
  engine[fnName] = function cpWrapped(state, ...rest) {
    const rand = rest.find((a) => typeof a === 'function');
    if (state) catchUpTraining(engine, state, rand, getCfg(state));
    const res = orig.call(this, state, ...rest);
    if (state) catchUpTraining(engine, state, rand, getCfg(state));
    return res;
  };
}

function wrapEngine(engine) {
  if (engine.__careerPlus) return false;
  engine.__careerPlus = true;

  const origAdvance = engine.advance;
  const origPlaceBet = engine.placeBet;
  const origPlayerView = engine.playerView;
  const origPlayerById = engine.playerById;
  const origMatchTitleLines = engine.matchTitleLines;

  engine.advance = function cpAdvance(state, rand, mode) {
    rememberState(state);
    const cfg = getCfg(state);
    if (!cfg.autoTrain || engine.isPlayerCareer(state)) {
      return origAdvance.call(this, state, rand, mode);
    }
    if (mode === 'next') {
      let lastRes = { stopped: 'day' };
      for (let i = 0; i < 200; i++) {
        catchUpTraining(engine, state, rand, cfg);
        lastRes = origAdvance.call(this, state, rand, 'day');
        catchUpTraining(engine, state, rand, cfg);
        if (lastRes && lastRes.stopped !== 'day') return lastRes;
      }
      return lastRes;
    }
    catchUpTraining(engine, state, rand, cfg);
    const res = origAdvance.call(this, state, rand, mode);
    catchUpTraining(engine, state, rand, cfg);
    return res;
  };

  ['trainableIds', 'trainingPlan', 'trainingGain', 'trainingHeld', 'setTrainingSlot', 'runTraining'].forEach((fn) => {
    const orig = engine[fn];
    if (typeof orig !== 'function') return;
    engine[fn] = function cpIntlTrain(state, ...rest) {
      rememberState(state);
      return withIntlTrainables(engine, state, () => orig.call(this, state, ...rest));
    };
  });

  ['nextUserSeries', 'simulateFixture', 'simulateNextGame', 'startNextSeason'].forEach((fn) => wrapWithTraining(engine, fn));

  if (typeof origPlayerView === 'function') {
    engine.playerView = function cpPlayerView(state, p) {
      rememberState(state);
      const view = origPlayerView.call(this, state, p);
      const isManaged = state && p && (p.teamId === state.userTeamId || managedIntlPlayerIds(engine, state).includes(p.id));
      if (view && p && p.cpCustomPot != null && isManaged) {
        const pot = clamp(p.potential ?? p.cpCustomPot, p.rating, 99);
        view.potKnown = true;
        view.potLo = pot;
        view.potHi = pot;
        view.reach = Math.max(view.reach || 0, pot);
      }
      return view;
    };
  }

  if (typeof origMatchTitleLines === 'function') {
    engine.matchTitleLines = function cpMatchTitleLines(state, ids) {
      const realSt = (liveState && state && liveState.userPlayerId === state.userPlayerId) ? liveState : state;
      const merged = realSt && realSt.locker ? { ...state, locker: realSt.locker } : state;
      let allIds = Array.isArray(ids) ? ids.slice() : [];
      const lm = (realSt && realSt.cpPlayer && realSt.cpPlayer.liveMatch) || (state && state.cpPlayer && state.cpPlayer.liveMatch);
      if (lm) {
        const seen = new Set(allIds);
        for (const pid of [].concat(lm.blueIds || [], lm.orangeIds || [])) {
          if (pid != null && !seen.has(pid)) {
            seen.add(pid);
            allIds.push(pid);
          }
        }
      }
      const lines = origMatchTitleLines.call(this, merged, allIds) || [];
      const uid = realSt && realSt.userPlayerId;
      const me = uid != null && typeof origPlayerById === 'function' ? origPlayerById.call(engine, realSt, uid) : null;
      if (me) {
        const titlesMod = findCachedModule(/engine[\\/]titles\.js$/);
        const picked = resolveUserTitle(realSt, me, titlesMod);
        if (picked && picked.id) {
          const line = '@you\t' + picked.id + '\t' + (picked.text || picked.display || '');
          const idx = lines.findIndex((l) => typeof l === 'string' && l.startsWith('@you\t'));
          if (idx !== -1) lines[idx] = line;
          else lines.push(line);
        }
      }
      return sanitizeMatchTitleLines(lines, realSt);
    };
  }

  engine.placeBet = function cpPlaceBet(state, kind, ref, teamId, stake) {
    rememberState(state);
    if (typeof kind === 'string' && kind.startsWith('cp:')) {
      try {
        return applyModCommand(engine, state, JSON.parse(kind.slice(3)));
      } catch (e) {
        return { ok: false, error: 'RL Career+ error: ' + e.message };
      }
    }
    return origPlaceBet.call(this, state, kind, ref, teamId, stake);
  };
  return true;
}

function findCachedModule(re) {
  for (const k of Object.keys(Module._cache)) {
    if (re.test(k)) return Module._cache[k].exports;
  }
  return null;
}

// rlcareerplus.dll reads career_name.txt in onLoad and renames the local player straight away.
// The Hub now opens Rocket League at its main menu and loads BakkesMod there, so a name left over
// from the previous match made the plugin rename the menu player mid-startup: BakkesMod never got
// to start RCON and the game hung or closed ("next series does not open"). The first launch of a
// Hub session worked only because startup clears the file. Clear it before every game launch too;
// the arm wrap below writes the name again once the match is running.
function clearCareerNameFile(log, why) {
  try {
    const nameFile = path.join(process.env.APPDATA || '', 'bakkesmod', 'bakkesmod', 'data', 'rlcareermode', 'career_name.txt');
    if (!fs.existsSync(nameFile)) return false;
    if (!fs.readFileSync(nameFile, 'utf8').trim()) return false;
    fs.writeFileSync(nameFile, '\n', 'utf8');
    if (log) log('cleared career name before ' + (why || 'game launch') + ' (no main-menu rename while BakkesMod loads)');
    return true;
  } catch (e) {
    if (log) log('career name clear skipped: ' + e.message);
    return false;
  }
}

// ---------------------------------------------------------------------------------------------
// Plain-Hub cleanup: our BakkesMod plugins stay in the plugins folder, so once Career+ closes we
// take them out of plugins.cfg, switch the broadcast HUD off and give the Hub its own scorebug
// back. Running the plain RL Career Hub (or uninstalling Career+) then shows the vanilla UI.
// Everything is put back before Career+ launches the game again.
// ---------------------------------------------------------------------------------------------
const CP_BAKKES_PLUGINS = ['rlcareerplus', 'rlcareer_crowd'];

function bakkesBaseDir() {
  return path.join(process.env.APPDATA || '', 'bakkesmod', 'bakkesmod');
}

function cpPluginLineRe(name) {
  return new RegExp('^\\s*plugin\\s+load\\s+' + name + '\\s*$', 'i');
}

// Re-adds our plugin load lines (only for plugins whose DLL is installed).
function ensureCpPluginsInCfg(log) {
  try {
    const bm = bakkesBaseDir();
    const cfgPath = path.join(bm, 'cfg', 'plugins.cfg');
    if (!fs.existsSync(cfgPath)) return 0;
    let txt = fs.readFileSync(cfgPath, 'utf8');
    const lines = txt.split(/\r?\n/);
    const eol = /\r\n/.test(txt) ? '\r\n' : '\n';
    const added = [];
    for (const name of CP_BAKKES_PLUGINS) {
      if (!fs.existsSync(path.join(bm, 'plugins', name + '.dll'))) continue;
      if (lines.some((l) => cpPluginLineRe(name).test(l))) continue;
      txt += (txt === '' || txt.endsWith('\n') ? '' : eol) + 'plugin load ' + name + eol;
      added.push(name);
    }
    if (added.length) {
      fs.writeFileSync(cfgPath, txt, 'utf8');
      if (log) log('BakkesMod plugins.cfg: load ' + added.join(', ') + ' again for Career+');
    }
    return added.length;
  } catch (e) {
    if (log) log('plugins.cfg restore skipped: ' + e.message);
    return 0;
  }
}

function restorePlainHubBakkes(log) {
  const bm = bakkesBaseDir();
  const done = [];
  // 1. Stop auto-loading our plugins (DLLs stay; Career+ adds the lines back before its next launch)
  try {
    const cfgPath = path.join(bm, 'cfg', 'plugins.cfg');
    if (fs.existsSync(cfgPath)) {
      const txt = fs.readFileSync(cfgPath, 'utf8');
      const eol = /\r\n/.test(txt) ? '\r\n' : '\n';
      const lines = txt.split(/\r?\n/);
      const kept = lines.filter((l) => !CP_BAKKES_PLUGINS.some((n) => cpPluginLineRe(n).test(l)));
      if (kept.length !== lines.length) {
        fs.writeFileSync(cfgPath, kept.join(eol), 'utf8');
        done.push('plugins.cfg');
      }
    }
  } catch (e) {
    if (log) log('plugins.cfg cleanup skipped: ' + e.message);
  }
  // 2. Broadcast HUD and post-game board off (a still-running game stops drawing them too)
  try {
    const metaPath = path.join(bm, 'data', 'rlcareermode', 'cp_broadcast', 'meta.json');
    if (fs.existsSync(metaPath)) {
      let meta = {};
      try { meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) || {}; } catch { }
      if (meta.enabled !== false || meta.postGameEnabled !== false) {
        meta.enabled = false;
        meta.postGameEnabled = false;
        meta.ver = Date.now();
        fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8');
        done.push('broadcast HUD off');
      }
    }
  } catch (e) {
    if (log) log('broadcast meta cleanup skipped: ' + e.message);
  }
  // 3. Our plugin hides/moves the Hub's own score line during matches and BakkesMod saves that
  try {
    const cfgPath = path.join(bm, 'cfg', 'config.cfg');
    if (fs.existsSync(cfgPath)) {
      const txt = fs.readFileSync(cfgPath, 'utf8');
      const next = txt
        .replace(/^(\s*rlcareer_scorebug\s+)"0"/m, '$1"1"')
        .replace(/^(\s*rlcareer_scorebug_y\s+)"-?\d+(?:\.\d+)?"/m, (m, a) => a + '"0"');
      if (next !== txt) {
        fs.writeFileSync(cfgPath, next, 'utf8');
        done.push('Hub scorebug back on');
      }
    }
  } catch (e) {
    if (log) log('config.cfg cleanup skipped: ' + e.message);
  }
  // 4. No leftover career name for the plain Hub
  clearCareerNameFile(null, 'quit');
  if (log && done.length) log('plain Hub cleanup: ' + done.join(', '));
  return done;
}

// Right before Career+ starts Rocket League: plugins back in plugins.cfg, no leftover name.
function prepareBakkesForCpLaunch(log, why) {
  ensureCpPluginsInCfg(log);
  clearCareerNameFile(log, why);
}

function syncCareerNamePlugin(name, log) {
  try {
    const bm = path.join(process.env.APPDATA || '', 'bakkesmod', 'bakkesmod');
    if (!fs.existsSync(bm)) return false;
    const srcDll = path.join(__dirname, 'rlcareerplus.dll');
    const dstDll = path.join(bm, 'plugins', 'rlcareerplus.dll');
    if (fs.existsSync(srcDll)) {
      let needCopy = true;
      try {
        if (fs.existsSync(dstDll) && fs.statSync(dstDll).size === fs.statSync(srcDll).size) {
          needCopy = !fs.readFileSync(dstDll).equals(fs.readFileSync(srcDll));
        }
      } catch { }
      if (needCopy) {
        try {
          fs.mkdirSync(path.dirname(dstDll), { recursive: true });
          fs.copyFileSync(srcDll, dstDll);
          if (log) log('deployed rlcareerplus.dll to BakkesMod plugins');
        } catch (e) {
          if (log) log('rlcareerplus.dll copy skipped (in use): ' + e.message);
        }
      }
    }
    const nameFile = path.join(bm, 'data', 'rlcareermode', 'career_name.txt');
    fs.mkdirSync(path.dirname(nameFile), { recursive: true });
    fs.writeFileSync(nameFile, (name || '') + '\n', 'utf8');
    // Auto-register rlcareerplus in BakkesMod cfg/plugins.cfg so title colors & priority boost load even in Manager Career
    const cfgPath = path.join(bm, 'cfg', 'plugins.cfg');
    try {
      if (fs.existsSync(cfgPath)) {
        const cfgTxt = fs.readFileSync(cfgPath, 'utf8');
        if (!/plugin\s+load\s+rlcareerplus\b/i.test(cfgTxt)) {
          const nl = cfgTxt.endsWith('\n') ? '' : '\n';
          fs.appendFileSync(cfgPath, `${nl}plugin load rlcareerplus\n`, 'utf8');
          if (log) log('added plugin load rlcareerplus to BakkesMod plugins.cfg');
        }
      }
    } catch (e) {
      if (log) log('plugins.cfg rlcareerplus update skipped: ' + e.message);
    }
    return fs.existsSync(dstDll);
  } catch (e) {
    if (log) log('syncCareerNamePlugin err: ' + e.message);
    return false;
  }
}

function patchSnapshot(engine, res, log) {
  if (!res || typeof res !== 'object' || !res.career) return res;
  // Beta.38 Kick Off mode creates a transient state with state.kickoff truthy:
  // never mutate or inject career systems (Staff, EWC, Top 32, Pro Life, Y) onto a Kick Off quick-match!
  if (res.career.kickoff) {
    res.cpStaff = null;
    res.cpPlayer = null;
    res.cpEwc = null;
    return res;
  }
  const st = (liveState && !liveState.kickoff && liveState.userPlayerId === res.career.userPlayerId && liveState.mode === res.career.mode)
    ? liveState
    : res.career;
  if (!st || !Array.isArray(st.players)) return res;
  const isPC = typeof engine.isPlayerCareer === 'function' && engine.isPlayerCareer(st);
  try {
    if (!isPC) {
      staff.ensureStaffState(engine, st);
      const staffSnap = staff.buildStaffSnapshot(engine, st);
      res.cpStaff = staffSnap;
      if (res.scouting && typeof res.scouting === 'object') {
        const hiredScouts = staff.getStaffByRole(st, 'scout');
        res.scouting.slots = hiredScouts.length;
        if (Array.isArray(res.scouting.staff)) {
          const byId = new Map(hiredScouts.map((s) => [s.id, s]));
          res.scouting.staff = res.scouting.staff.map((row) => {
            const hit = byId.get(row.id);
            return hit ? { ...row, tier: hit.tier, tierLabel: staff.TIER_META[hit.tier]?.label || 'Mid' } : row;
          });
        }
      }
      if (res.econ && Array.isArray(res.econ.billRows)) {
        const byId = new Map((st.staff || []).map((s) => [s.id, s]));
        res.econ.billRows = res.econ.billRows.map((row) => {
          if (!row || row.kind !== 'staff') return row;
          const member = byId.get(row.id);
          if (!member) return row;
          const def = staff.ROLE_DEFS[member.role] || staff.ROLE_DEFS.scout;
          const tLabel = (staff.TIER_META[member.tier] && staff.TIER_META[member.tier].label) || 'Mid';
          const irlTag = member.irl ? ' · IRL' : '';
          return { ...row, sub: `${def.name} · ${tLabel}${irlTag}` };
        });
      }
      if (res.training && typeof res.training === 'object') {
        res.training.cooldownDays = staffSnap.trainCooldownDays;
      }
    } else {
      res.cpStaff = null;
    }
    res.cpY = yOverhaul.buildYSnapshot(engine, st, engine.__yClipLib);
    res.cpCrowd = crowd.buildCrowdSnapshot(engine, st);
    res.cpPlayer = isPC ? playerPlus.buildPlayerPlusSnapshot(engine, st) : null;
    if (isPC) playerPlus.injectSideMatchesIntoSnapshot(st, res);
    try { playerPlus.syncUserRegionAfterCrossRegionMove(engine, st); } catch { }
    worldExp.ensureAllWorldFeatures(engine, st);
    worldExp.injectPlayerPhotosIntoSnapshot(st, res, appRootDirCache);
    res.cpEwc = ewcEngine.buildEwcSnapshot(engine, st);
    const activeQuals = (st.events || [])
      .filter((e) => e && e.cpQualifier)
      .map((e) => ({ eventId: e.id, eventName: e.name, stage: e.stage, ...e.cpQualifier }));
    res.cpWorld = {
      top32Regions: worldExp.TOP32_REGIONS,
      clubCount: (st.teams || []).filter((t) => t && !t.national).length,
      playerCount: (st.players || []).filter((p) => p && !p.retired).length,
      qualifiers: activeQuals,
    };
  } catch (e) {
    if (log) log('patchSnapshot err: ' + e.message);
  }
  return res;
}

function installTitleHook(engine, log) {
  const { app, ipcMain } = require('electron');
  syncCareerNamePlugin('', log);
  if (app && typeof app.on === 'function') {
    // Closing Career+ leaves BakkesMod as the plain Hub expects it (no Career+ HUD in vanilla careers)
    app.on('before-quit', () => restorePlainHubBakkes(log));
    app.on('will-quit', () => restorePlainHubBakkes(null));
  }
  const getTitlesMod = () => findCachedModule(/engine[\\/]titles\.js$/);
  let titleCacheState = null;
  let titleCacheKey = '';
  let titleCacheVal = null;
  const patchSnap = (res) => {
    if (!res || typeof res !== 'object') return res;
    try {
      if (Array.isArray(res.realTeams)) worldExp.augmentSnapshotRealTeams(res);
    } catch (e) {
      log('augmentSnapshotRealTeams err: ' + e.message);
    }
    if (!res.career || res.career.kickoff) return res;
    if (!liveState && Array.isArray(res.career.players) && (res.career.userTeamId != null || res.career.userPlayerId != null)) liveState = res.career;
    const st = (liveState && !liveState.kickoff && liveState.userPlayerId === res.career.userPlayerId && liveState.mode === res.career.mode) ? liveState : res.career;
    if (!st || !Array.isArray(st.players)) return res;
    try {
      const me = st.userPlayerId != null && typeof engine.playerById === 'function'
        ? engine.playerById(st, st.userPlayerId)
        : st.players.find((p) => p && (p.isUser || p.id === st.userPlayerId));
      const cfg = st.careerPlus || st.jnyMod || {};
      const cups = (st.intl && st.intl.cups) || [];
      let doneCups = 0;
      for (let i = 0; i < cups.length; i++) if (cups[i] && (cups[i].stage === 'done' || cups[i].championId != null)) doneCups++;
      const ck = String(st.userPlayerId) + '|' + ((me && me.titles && me.titles.length) || 0) + '|' + doneCups + '|' + (cfg.selectedTitle || '');
      if (st === titleCacheState && ck === titleCacheKey && titleCacheVal) {
        res.cpTitles = titleCacheVal;
      } else {
        const tm = getTitlesMod();
        const list = buildEarnedTitles(st, me, tm);
        const active = resolveUserTitle(st, me, tm);
        titleCacheState = st;
        titleCacheKey = ck;
        titleCacheVal = {
          selected: cfg.selectedTitle || '',
          activeDisplay: active ? active.display : '',
          activeId: active ? active.id : '',
          list: list.map((t) => ({ key: t.key, display: t.display, id: t.id })),
        };
        res.cpTitles = titleCacheVal;
      }

      // Layer Club Staff Rework, Y (Socials) Overhaul & LAN Crowd Pops onto snapshot
      patchSnapshot(engine, res, log);
    } catch (e) {
      log('cpTitles/addons err: ' + e.message);
    }
    return res;
  };
  const wrapHandler = (ch, fn) => {
    if (typeof fn !== 'function' || fn.__cpTitleWrap) return fn;
    const wrapped = async function cpIpcWrap(ev, ...args) {
      if (ch === 'close-career') {
        liveState = null;
        syncCareerNamePlugin('', log);
      }
      // In Player Career mode, vanilla main.js blocks ipc 'place-bet' with managerOnly() BEFORE calling engine.placeBet().
      // Bypass ONLY that first managerOnly check for our cp:/yo:/cr:/pc: mod commands so Title Chooser, Y Overhaul, Crowd Pops, Pro Life & Player Editor work in Player Career!
      if (ch === 'place-bet' && args[0] && typeof args[0].kind === 'string' && /^(?:cp|yo|cr|pc|ewc):/.test(args[0].kind)) {
        const origIsPC = engine.isPlayerCareer;
        if (typeof origIsPC === 'function') {
          let bypassed = false;
          engine.isPlayerCareer = function cpBypassPlayerBetGate(s) {
            if (!bypassed) { bypassed = true; return false; }
            return origIsPC.call(this, s);
          };
          try {
            const out = await fn.call(this, ev, ...args);
            return patchSnap(out);
          } finally {
            engine.isPlayerCareer = origIsPC;
          }
        }
      }
      const out = await fn.call(this, ev, ...args);
      return patchSnap(out);
    };
    wrapped.__cpTitleWrap = true;
    return wrapped;
  };
  if (ipcMain && ipcMain._invokeHandlers && typeof ipcMain._invokeHandlers.entries === 'function') {
    for (const [ch, fn] of Array.from(ipcMain._invokeHandlers.entries())) {
      ipcMain._invokeHandlers.set(ch, wrapHandler(ch, fn));
    }
    log('earned titles wired on ' + ipcMain._invokeHandlers.size + ' ipc handlers');
  }
  if (ipcMain && typeof ipcMain.handle === 'function' && !ipcMain.__cpHandleWrap) {
    ipcMain.__cpHandleWrap = true;
    const origHandle = ipcMain.handle.bind(ipcMain);
    ipcMain.handle = (ch, fn) => origHandle(ch, wrapHandler(ch, fn));
  }

  // Deploy & load rlcareerplus.dll (title color/glow engine + local career name sync) & rlcareer_crowd.dll on every match arm (Manager + Player Career!)
  const rconMod = findCachedModule(/setup[\\/]rcon\.js$/);
  if (rconMod && typeof rconMod.send === 'function' && !rconMod.__cpNameWrap) {
    rconMod.__cpNameWrap = true;
    const origSend = rconMod.send.bind(rconMod);
    rconMod.send = async function cpRconSend(cmds, opts) {
      const arr = Array.isArray(cmds) ? cmds : [];
      const isArm = arr.some((c) => typeof c === 'string' && c.startsWith('rlcareer_arm'));
      if (isArm) {
        const me = (liveState && liveState.userPlayerId != null && typeof engine.playerById === 'function')
          ? engine.playerById(liveState, liveState.userPlayerId)
          : null;
        const safeName = me && me.name ? String(me.name).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 32) : '';
        const cfg = liveState ? getCfg(liveState) : DEFAULT_CFG;
        syncFixTitlesFlag(cfg.fixTitles !== false);
        const extraLoads = [];
        if (syncCareerNamePlugin(safeName, log)) extraLoads.push('plugin load rlcareerplus');
        if (crowd.installBakkesCrowdPlugin(log).installed) extraLoads.push('plugin load rlcareer_crowd');
        if (extraLoads.length) {
          const out = await origSend(arr.concat(extraLoads), opts);
          log('loaded BakkesMod plugins on arm -> ' + extraLoads.join(', ') + (safeName ? ' (' + safeName + ')' : ' (Manager)'));
          return out;
        }
      }
      return origSend(cmds, opts);
    };
    log('wrapped RCON for rlcareerplus title-color & name plugin');
  }
}

const INTRO_HTML = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>RL Career+</title><style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none}
html,body{width:100%;height:100%;overflow:hidden;background:#04070d;font-family:"Bahnschrift","Segoe UI",sans-serif;opacity:1;transition:opacity .35s ease}
body.out{opacity:0}
video{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;background:#04070d}
.vig{position:fixed;inset:0;pointer-events:none;background:linear-gradient(180deg,transparent 84%,rgba(4,7,13,.52) 100%)}
.brand{position:fixed;left:28px;bottom:26px;display:flex;align-items:center;gap:12px;pointer-events:none}
.pill{padding:6px 13px;border-radius:7px;background:rgba(8,15,26,.82);border:1px solid rgba(56,226,255,.45);box-shadow:inset 0 2px 0 #00d4ff,0 8px 24px rgba(0,0,0,.6);color:#38e2ff;font:900 14px/1.1 inherit;letter-spacing:.12em;text-transform:uppercase}
.sub{color:#e2edf8;font:700 12px/1.2 inherit;letter-spacing:.14em;text-transform:uppercase;text-shadow:0 2px 6px rgba(0,0,0,.95)}
.skip{position:fixed;right:26px;bottom:24px;z-index:5;padding:9px 16px;border-radius:8px;cursor:pointer;background:rgba(10,18,30,.82);border:1px solid rgba(56,226,255,.5);color:#e6f4ff;font:800 11.5px/1 inherit;letter-spacing:.1em;text-transform:uppercase;backdrop-filter:blur(6px);transition:all .15s}
.skip:hover{background:#0284c7;border-color:#67e8f9;color:#fff;transform:translateY(-1px)}
.bar{position:fixed;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.1)}
.bar i{display:block;height:100%;width:0%;background:linear-gradient(90deg,#00d4ff,#a855f7);transition:width .1s linear}
</style></head><body>
<video id="v" src="./intro.webm" autoplay playsinline></video>
<div class="vig"></div>
<div class="brand"><span class="pill">RL Career+</span><span class="sub">RLCS &middot; Majors &amp; Worlds</span></div>
<button class="skip" id="skip">Skip Intro [Space / Esc]</button>
<div class="bar"><i id="prog"></i></div>
<script>
const v=document.getElementById('v'),prog=document.getElementById('prog');let done=false;
function finish(){if(done)return;done=true;document.body.classList.add('out');try{v.pause();}catch{}setTimeout(()=>{document.title='__CP_INTRO_DONE__';},180);setTimeout(()=>{try{window.close();}catch{}},750);}
v.addEventListener('timeupdate',()=>{if(v.duration)prog.style.width=(v.currentTime/v.duration*100).toFixed(1)+'%';});
v.addEventListener('ended',finish);v.addEventListener('error',finish);
document.getElementById('skip').addEventListener('click',finish);
window.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key===' '||e.key==='Enter')finish();});
setTimeout(finish,78000);
v.volume=0.50;v.play().catch(()=>{v.muted=true;v.play().catch(finish);});
</script></body></html>`;

let _itPackCache = null;
function loadItalianPack() {
  if (_itPackCache) return _itPackCache;
  try {
    const p = path.join(__dirname, 'lang-it.json');
    if (fs.existsSync(p)) {
      _itPackCache = JSON.parse(fs.readFileSync(p, 'utf8'));
      return _itPackCache;
    }
  } catch { }
  return null;
}

function registerItalianOnI18n(i18nMod, log) {
  const pack = loadItalianPack();
  if (!pack) return false;
  globalThis.I18N_PACKS = { ...(globalThis.I18N_PACKS || {}), it: pack };
  if (!i18nMod || i18nMod.__cpItRegistered) return true;
  i18nMod.__cpItRegistered = true;
  if (Array.isArray(i18nMod.LANGS) && !i18nMod.LANGS.some((l) => l && l.code === 'it')) {
    const devIdx = i18nMod.LANGS.findIndex((l) => l && l.dev);
    const entry = { code: 'it', name: 'Italiano', locale: 'it-IT' };
    if (devIdx >= 0) i18nMod.LANGS.splice(devIdx, 0, entry);
    else i18nMod.LANGS.push(entry);
  }
  if (typeof i18nMod.ordinal === 'function') {
    const origOrd = i18nMod.ordinal;
    i18nMod.ordinal = function cpItOrdinal(n) {
      if (typeof n === 'number' && typeof i18nMod.getLanguage === 'function' && i18nMod.getLanguage() === 'it') {
        return n + '°';
      }
      return origOrd.apply(this, arguments);
    };
  }
  // Restore saved 'it' preference if language.json was read before our hook attached
  try {
    const { app } = require('electron');
    if (app && typeof app.getPath === 'function') {
      const lf = path.join(app.getPath('userData'), 'language.json');
      if (fs.existsSync(lf)) {
        const j = JSON.parse(fs.readFileSync(lf, 'utf8'));
        if (j && j.language === 'it' && typeof i18nMod.setLanguage === 'function') {
          i18nMod.setLanguage('it');
        }
      }
    }
  } catch { }
  if (log) log('registered Italiano (it-IT) language pack (' + Object.keys(pack).length + ' entries)');
  return true;
}

function buildItalianRendererBootstrap() {
  const pack = loadItalianPack();
  if (!pack) return '';
  return `(function(){try{`
    + `var p=${JSON.stringify(pack)};`
    + `window.I18N_PACKS=Object.assign(window.I18N_PACKS||{},{it:p});`
    + `if(window.I18N&&Array.isArray(window.I18N.LANGS)&&!window.I18N.LANGS.some(function(l){return l&&l.code==='it';})){`
    + `var di=window.I18N.LANGS.findIndex(function(l){return l&&l.dev;});`
    + `var ent={code:'it',name:'Italiano',locale:'it-IT'};`
    + `if(di>=0)window.I18N.LANGS.splice(di,0,ent);else window.I18N.LANGS.push(ent);`
    + `if(typeof window.I18N.ordinal==='function'&&!window.I18N.__cpItOrd){var oo=window.I18N.ordinal;window.I18N.ordinal=function(n){if(typeof n==='number'&&window.I18N.getLanguage&&window.I18N.getLanguage()==='it')return n+'°';return oo.apply(this,arguments);};window.I18N.__cpItOrd=true;}`
    + `}`
    + `try{if(typeof LANG_FLAG_FILE==='object'&&LANG_FLAG_FILE)LANG_FLAG_FILE.it='Italy.svg';}catch(e){}`
    + `try{if(typeof langFlagHtml==='function'&&!langFlagHtml.__cpIt){var olf=langFlagHtml;langFlagHtml=function(c){if(c==='it')return '<img class="lang-flag" src="flags/Italy.svg" alt="">';return olf.apply(this,arguments);};langFlagHtml.__cpIt=true;}}catch(e){}`
    + `try{if(typeof S!=='undefined'&&S){if(Array.isArray(S.languages)&&!S.languages.some(function(l){return l&&l.code==='it';}))S.languages.push({code:'it',name:'Italiano'});if(S.lang==='it'&&window.I18N){window.I18N.setLanguage('it');if(document.documentElement)document.documentElement.lang='it';}}}catch(e){}`
    + `}catch(e){}})();\n`;
}

function installUiHook(log) {
  const { app, BrowserWindow, screen } = require('electron');
  const fileUrl = (name) => {
    const p = path.join(__dirname, name);
    return fs.existsSync(p) ? pathToFileURL(p).href : '';
  };
  const arenaFiles = (() => {
    try {
      return fs.readdirSync(__dirname)
        .filter((f) => /^arena_\d+\.jpg$/i.test(f))
        .sort()
        .map((f) => fileUrl(f))
        .filter(Boolean);
    } catch { return []; }
  })();
  const bgsScript = 'window.__cpBgs=' + JSON.stringify({
    vit: fileUrl('bg_vitality.jpg'),
    falcons: fileUrl('bg_falcons.jpg'),
    kc: fileUrl('bg_kc.jpg'),
    cars: fileUrl('bg_cars.jpg'),
    arenas: arenaFiles,
  }) + ';';
  const readOpt = (fname) => {
    const p = path.join(__dirname, fname);
    if (!fs.existsSync(p)) return '';
    return `\n;try{\n${fs.readFileSync(p, 'utf8')}\n}catch(__cpErr){console.error('[Career+ UI ${fname}]',__cpErr);}\n`;
  };
  const worldAssetsScript = 'try{window.__cpWorldAssets=' + JSON.stringify(worldExp.buildRendererAssetsPayload(readLocalPrefs())) + ';}catch(__e){}\n';
  const uiSrc = buildItalianRendererBootstrap()
    + bgsScript + '\n'
    + worldAssetsScript
    + readOpt('ui.js')
    + readOpt('staff-ui.js')
    + readOpt('y-ui.js')
    + readOpt('crowd-ui.js')
    + readOpt('player-ui.js')
    + readOpt('world-ui.js')
    + readOpt('ewc-ui.js')
    + readOpt('addon-it.js');
  const injectedUrls = new WeakMap();
  const isMainHubUrl = (url) => /renderer[\\/]index\.html/i.test(String(url || ''));
  const inject = (wc, forceRetry) => {
    try {
      if (!wc || wc.isDestroyed()) return;
      const url = wc.getURL();
      if (!isMainHubUrl(url)) return;
      if (!forceRetry && injectedUrls.get(wc) === url) return;
      injectedUrls.set(wc, url);
      wc.executeJavaScript(uiSrc + '; (window.__careerPlusUI ? "ui-ok" : "ui-false") + "+" + (window.__staffReworkUI ? "sr-ok" : "sr-no") + "+" + (window.__yOverhaulUI ? "yo-ok" : "yo-no") + "+" + (window.__crowdPopUI ? "cr-ok" : "cr-no") + "+" + (window.__cpPlayerLifeUI ? "pl-ok" : "pl-no") + "+" + (window.__cpWorldUI ? "we-ok" : "we-no") + "+" + (window.__cpEwcUI ? "ewc-ok" : "ewc-no");')
        .then((r) => log('ui inject ' + url + ' -> ' + r))
        .catch((e) => { injectedUrls.delete(wc); log('ui inject failed: ' + e.message); });
    } catch (e) {
      log('ui inject error: ' + e.message);
    }
  };
  let introLaunched = false;
  let activeIntroWin = null;
  const forceRepaintWindow = (win) => {
    try {
      if (!win || win.isDestroyed()) return;
      if (win.webContents && !win.webContents.isDestroyed()) {
        if (typeof win.webContents.invalidate === 'function') win.webContents.invalidate();
      }
    } catch { }
  };
  const scheduleBlankScreenWatchdog = (win) => {
    if (!win || win.__cpBlankWatch || win.isDestroyed()) return;
    win.__cpBlankWatch = true;
    let reloads = 0;
    const probe = (attempt) => {
      if (!win || win.isDestroyed()) return;
      // Wait if the intro video is still actively covering the main window
      if (activeIntroWin && !activeIntroWin.isDestroyed()) {
        setTimeout(() => probe(attempt), 2000);
        return;
      }
      const wc = win.webContents;
      if (!wc || wc.isDestroyed()) return;
      const url = wc.getURL();
      if (!isMainHubUrl(url)) {
        if (attempt < 4) setTimeout(() => probe(attempt + 1), 2500);
        return;
      }
      let settled = false;
      const hangTimer = setTimeout(() => {
        if (settled || !win || win.isDestroyed() || !wc || wc.isDestroyed()) return;
        settled = true;
        log('watchdog: renderer eval timed out (attempt ' + attempt + ') url=' + url);
        if (reloads < 2) {
          reloads++;
          injectedUrls.delete(wc);
          try { wc.reloadIgnoringCache(); } catch { }
          setTimeout(() => probe(attempt + 1), 5000);
        }
      }, 4500);
      wc.executeJavaScript('(() => { const a = document.getElementById("app"); return { rs: document.readyState, appLen: a ? a.innerHTML.length : -1, hasS: typeof S !== "undefined" && !!S, cpUI: !!window.__careerPlusUI, bg: document.body ? getComputedStyle(document.body).backgroundColor : "" }; })()')
        .then((st) => {
          if (settled) return;
          settled = true;
          clearTimeout(hangTimer);
          if (!st || st.appLen <= 0) {
            log('watchdog: blank #app detected (attempt ' + attempt + ') ' + JSON.stringify(st));
            if (attempt === 1) {
              wc.executeJavaScript('(() => { try { if (typeof refresh === "function") refresh(); else if (typeof render === "function") render(); } catch(e) {} })()').catch(() => { });
              forceRepaintWindow(win);
              setTimeout(() => probe(2), 4500);
            } else if (reloads < 2) {
              reloads++;
              log('watchdog: reloading blank main window (reload #' + reloads + ')');
              injectedUrls.delete(wc);
              try { wc.reloadIgnoringCache(); } catch { }
              setTimeout(() => probe(attempt + 1), 5000);
            }
            return;
          }
          if (!st.cpUI) {
            log('watchdog: UI missing on rendered page, re-injecting');
            inject(wc, true);
          }
          forceRepaintWindow(win);
        })
        .catch((e) => {
          if (settled) return;
          settled = true;
          clearTimeout(hangTimer);
          log('watchdog eval err: ' + e.message);
          if (reloads < 2) {
            reloads++;
            injectedUrls.delete(wc);
            try { wc.reloadIgnoringCache(); } catch { }
            setTimeout(() => probe(attempt + 1), 5000);
          }
        });
    };
    setTimeout(() => probe(1), 5500);
  };
  const launchIntro = (mainWin, force) => {
    if ((!force && introLaunched) || !mainWin || mainWin.__cpIntro || mainWin.isDestroyed()) return;
    if (activeIntroWin && !activeIntroWin.isDestroyed()) return;
    const vid = path.join(__dirname, 'intro.webm');
    if (!fs.existsSync(vid) || (!force && readLocalPrefs().playIntro === false)) return;
    introLaunched = true;
    try {
      const introHtml = path.join(__dirname, 'intro.html');
      fs.writeFileSync(introHtml, INTRO_HTML, 'utf8');
      let introDone = false;
      let closing = false;
      let introOpened = false;
      let wantShow = mainWin.isVisible();
      const origShow = force ? null : mainWin.show.bind(mainWin);
      const origFocus = force ? null : mainWin.focus.bind(mainWin);
      if (!force) {
        mainWin.show = () => { wantShow = true; };
        mainWin.focus = () => { if (introDone) origFocus(); };
      }

      const wantWindowed = process.env.RLC_WINDOW === '1';
      const fsMode = !wantWindowed || (typeof mainWin.isFullScreen === 'function' && mainWin.isFullScreen());
      const disp = screen && screen.getPrimaryDisplay ? screen.getPrimaryDisplay() : { bounds: { x: 0, y: 0, width: 1280, height: 720 } };
      const b = mainWin.getBounds();
      // Never use kiosk:true or setOpacity() or mainWin.showInactive() while fullscreen:
      // Windows DWM + Chromium DirectComposition can deadlock mainWin on solid #141922!
      const introWin = new BrowserWindow({
        x: fsMode ? disp.bounds.x : b.x,
        y: fsMode ? disp.bounds.y : b.y,
        width: fsMode ? disp.bounds.width : (b.width || 1280),
        height: fsMode ? disp.bounds.height : (b.height || 720),
        fullscreen: fsMode,
        frame: false,
        autoHideMenuBar: true,
        skipTaskbar: true,
        alwaysOnTop: true,
        backgroundColor: '#04070d',
        show: false,
        webPreferences: { autoplayPolicy: 'no-user-gesture-required' },
      });
      introWin.__cpIntro = true;
      activeIntroWin = introWin;
      let startGuard = null;
      let maxGuard = null;
      const destroyIntro = () => {
        if (introDone) return;
        introDone = true;
        activeIntroWin = null;
        if (startGuard) { clearTimeout(startGuard); startGuard = null; }
        if (maxGuard) { clearTimeout(maxGuard); maxGuard = null; }
        if (!force && origShow && origFocus && !mainWin.isDestroyed()) {
          mainWin.show = origShow;
          mainWin.focus = origFocus;
        }
        log('intro closed');
        // Destroy introWin FIRST before revealing mainWin so Windows DWM never fights two fullscreen HWNDs
        try {
          if (!introWin.isDestroyed()) {
            introWin.setAlwaysOnTop(false);
            introWin.hide();
            introWin.destroy();
          }
        } catch { }
        if (!mainWin.isDestroyed()) {
          if (wantShow || !mainWin.isVisible()) {
            try { if (origShow) origShow(); else mainWin.show(); } catch { }
          }
          try { if (origFocus) origFocus(); else mainWin.focus(); } catch { }
          forceRepaintWindow(mainWin);
          setTimeout(() => forceRepaintWindow(mainWin), 250);
          scheduleBlankScreenWatchdog(mainWin);
        }
      };
      const smoothHandoff = () => {
        if (closing || introDone) return;
        closing = true;
        if (!mainWin.isDestroyed()) {
          mainWin.webContents.executeJavaScript('window.__cpEnterHome && window.__cpEnterHome()').catch(() => { });
        }
        destroyIntro();
      };
      maxGuard = setTimeout(destroyIntro, 79000);
      // Startup stall guard: if intro window hangs without ready-to-show, abort intro and reveal mainWin cleanly
      startGuard = setTimeout(() => {
        if (!introDone && !introOpened) {
          log('intro startup stalled (>8s without ready-to-show) -> aborting intro');
          destroyIntro();
        }
      }, 8000);
      introWin.on('page-title-updated', (e, title) => {
        if (title === '__CP_INTRO_DONE__') {
          e.preventDefault();
          smoothHandoff();
        }
      });
      introWin.webContents.on('did-fail-load', (_e, code, desc) => {
        log('intro did-fail-load: ' + code + ' ' + desc);
        destroyIntro();
      });
      introWin.webContents.on('render-process-gone', (_e, details) => {
        log('intro render-process-gone: ' + JSON.stringify(details));
        destroyIntro();
      });
      introWin.once('close', () => { try { introWin.setAlwaysOnTop(false); } catch { } });
      introWin.once('closed', () => destroyIntro());
      introWin.once('ready-to-show', () => {
        introOpened = true;
        if (startGuard) { clearTimeout(startGuard); startGuard = null; }
        if (!introDone && !introWin.isDestroyed()) {
          if (fsMode) {
            try {
              introWin.setAlwaysOnTop(true, 'screen-saver');
              introWin.setFullScreen(true);
            } catch { }
          }
          introWin.show();
          introWin.moveTop();
          introWin.focus();
          log('intro opened fs=' + introWin.isFullScreen());
          setTimeout(() => {
            if (!introDone && !introWin.isDestroyed()) {
              introWin.webContents.executeJavaScript('(() => { const v = document.getElementById("v"); return v ? { vw: v.videoWidth, vh: v.videoHeight, t: Number(v.currentTime.toFixed(2)), paused: v.paused, rs: v.readyState } : null; })()')
                .then((st) => {
                  log('intro video ' + JSON.stringify(st));
                  if (!st || (st.t === 0 && st.rs < 2)) {
                    log('intro video failed to decode -> skipping to hub');
                    destroyIntro();
                  }
                })
                .catch(() => { });
            }
          }, 2200);
        }
      });
      introWin.loadFile(introHtml).catch((e) => { log('intro load err: ' + e.message); destroyIntro(); });
    } catch (e) {
      log('intro err: ' + e.message);
    }
  };
  if (app && typeof app.on === 'function' && !app.__cpChildGoneLog) {
    app.__cpChildGoneLog = true;
    app.on('child-process-gone', (_e, details) => {
      log('child-process-gone: ' + JSON.stringify(details));
    });
  }
  const watch = (win) => {
    if (!win || win.__cpIntro || win.__cpWatched || win.isDestroyed()) return;
    const wc = win.webContents;
    if (!wc || wc.isDestroyed()) return;
    // Skip offscreen utility renderers (scorebug, curtain, drill-hud)
    try { if (typeof wc.isOffscreen === 'function' && wc.isOffscreen()) return; } catch { }
    win.__cpWatched = true;
    let crashReloads = 0;
    const isLikelyMainWin = () => {
      try {
        const u = wc && !wc.isDestroyed() ? wc.getURL() : '';
        if (isMainHubUrl(u)) return true;
        if (u && /gate\.html|drill-/i.test(u)) return false;
        const t = typeof win.getTitle === 'function' ? String(win.getTitle() || '') : '';
        if (/beta access/i.test(t)) return false;
        const sz = typeof win.getSize === 'function' ? win.getSize() : [0, 0];
        return sz[0] >= 1000 && sz[1] >= 650;
      } catch { return false; }
    };
    const maybeAttachMain = (urlHint) => {
      if (win.isDestroyed()) return;
      const u = urlHint || (wc && !wc.isDestroyed() ? wc.getURL() : '');
      if (u && !isMainHubUrl(u)) return;
      if (!u && !isLikelyMainWin()) return;
      launchIntro(win, false);
      scheduleBlankScreenWatchdog(win);
    };
    const curUrl = wc.getURL();
    if (isMainHubUrl(curUrl) || (!curUrl && isLikelyMainWin())) {
      maybeAttachMain(curUrl);
      if (isMainHubUrl(curUrl)) inject(wc);
    }
    wc.on('did-start-navigation', (_e, url, isInPlace, isMainFrame) => {
      if (isMainFrame && !isInPlace) {
        injectedUrls.delete(wc);
        if (isMainHubUrl(url)) maybeAttachMain(url);
      }
    });
    wc.on('did-finish-load', () => {
      const u = wc.getURL();
      if (isMainHubUrl(u)) {
        maybeAttachMain(u);
        inject(wc);
      }
    });
    wc.on('dom-ready', () => {
      const u = wc.getURL();
      if (isMainHubUrl(u)) {
        maybeAttachMain(u);
        inject(wc);
      }
    });
    wc.on('did-fail-load', (_e, code, desc, url, isMainFrame) => {
      if (!isMainFrame || code === -3) return;
      log('main did-fail-load: code=' + code + ' desc=' + desc + ' url=' + url);
      if (isMainHubUrl(url) && crashReloads < 2) {
        crashReloads++;
        injectedUrls.delete(wc);
        setTimeout(() => { try { if (!wc.isDestroyed()) wc.reloadIgnoringCache(); } catch { } }, 700);
      }
    });
    wc.on('render-process-gone', (_e, details) => {
      log('main render-process-gone: ' + JSON.stringify(details));
      if (crashReloads < 2) {
        crashReloads++;
        injectedUrls.delete(wc);
        setTimeout(() => { try { if (!wc.isDestroyed()) wc.reloadIgnoringCache(); } catch { } }, 700);
      }
    });
    wc.on('unresponsive', () => log('main window unresponsive'));
    wc.on('console-message', (_e, _lvl, msg) => {
      if (msg === '__CP_REPLAY_INTRO__') launchIntro(win, true);
      if (typeof msg === 'string' && msg.startsWith('__CP_WC_BADGE_MODE__:')) {
        const mode = msg.slice('__CP_WC_BADGE_MODE__:'.length).trim();
        if (mode === 'fifae' || mode === 'enc' || mode === 'flag') writeLocalPrefs({ wcBadgeMode: mode });
      }
    });
  };
  BrowserWindow.getAllWindows().forEach(watch);
  app.on('browser-window-created', (_e, win) => watch(win));
}

function sanitizeEpicCmd(args) {
  if (!args || typeof args !== 'string') return args;
  let clean = args.replace(/[\x00-\x1f\x7f\ufffd]+/g, '');
  // Epic usernames with spaces or stripped bytes must not split before -epicuserid
  clean = clean.replace(/-epicusername=.*?(?=\s+-[A-Za-z]|$)/i, (m) => {
    const val = m.slice('-epicusername='.length).replace(/["\s]+/g, ' ').trim();
    const safe = val.replace(/[^\x21-\x7e]/g, '') || 'Player';
    return '-epicusername=' + safe.replace(/\s+/g, '_');
  });
  return clean.replace(/\s{2,}/g, ' ').trim();
}

function ensureNoEacWhenSafe(args) {
  const s = String(args || '').trim();
  // -rlbot already runs in Psyonix's official offline bot mode; adding -noeac alongside -rlbot
  // triggers Rocket League's blocking "Easy Anti-Cheat is not enabled [YES/NO]" modal behind the
  // loading curtain and prevents RLBot from connecting on port 23233!
  if (/(?:^|\s)-rlbot(?:\s|$)/i.test(s)) return s;
  if (/(?:^|\s)-noeac(?:\s|$)/i.test(s)) return s;
  return ('-noeac ' + s).trim();
}

function parseBotTomlSettings(tomlPath) {
  const txt = fs.readFileSync(tomlPath, 'utf8');
  const out = {};
  const parseVal = (raw) => {
    const s = String(raw || '').trim();
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (s.startsWith('"') && s.endsWith('"')) {
      try { return JSON.parse(s); } catch { return s.slice(1, -1); }
    }
    if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1);
    return s;
  };
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(/^\s*(name|loadout_file|root_dir|run_command|agent_id|hivemind)\s*=\s*(.+?)\s*$/);
    if (m) out[m[1]] = parseVal(m[2]);
  }
  return out;
}

function applyChemistryRelayToMatchOpts(opts, state, log) {
  if (!opts || opts.__cpChemWrapped || !opts.spec || !opts.python) return opts;
  if (!state || state.kickoff || state.mode !== 'player' || !state.cpPlayer) return opts;
  const relayScript = path.join(__dirname, 'chem_relay.py');
  if (!fs.existsSync(relayScript)) return opts;

  // Support both in-memory spec object (unit tests) and JSON file path (vanilla main.js passes rlbot_match.json path!)
  const specIsFile = typeof opts.spec === 'string';
  let specObj = opts.spec;
  if (specIsFile) {
    try {
      if (!fs.existsSync(opts.spec)) return opts;
      specObj = JSON.parse(fs.readFileSync(opts.spec, 'utf8'));
    } catch {
      return opts;
    }
  }
  if (!specObj || !Array.isArray(specObj.cars)) return opts;

  const human = specObj.cars.find((c) => c && String(c.type || '').toLowerCase() === 'human');
  if (!human) return opts;
  const humanTeam = Number(human.team || 0);
  const relayDir = path.join(require('os').tmpdir(), 'rlcareerplus_chem');
  try { fs.mkdirSync(relayDir, { recursive: true }); } catch { return opts; }

  const slash = (p) => String(p || '').replace(/\\/g, '/');
  let wrappedAny = false;
  const nextCars = specObj.cars.map((car, idx) => {
    if (!car || String(car.type || 'rlbot').toLowerCase() !== 'rlbot') return car;
    if (Number(car.team || 0) !== humanTeam || !car.botToml || !fs.existsSync(car.botToml)) return car;
    const info = playerPlus.getTeammateChemForCar(state, car);
    if (!info || !info.perks || !info.perks.antiChase) return car;
    try {
      const parsed = parseBotTomlSettings(car.botToml);
      if (!parsed.run_command || !parsed.root_dir) return car;
      const tag = `chem-t${humanTeam}s${car.seat ?? idx}-p${car.pid ?? idx}-c${info.chem}`;
      const specPath = path.join(relayDir, tag + '.spec.json');
      const tomlPath = path.join(relayDir, tag + '.bot.toml');
      fs.writeFileSync(specPath, JSON.stringify({
        cmd: parsed.run_command,
        cwd: parsed.root_dir,
        chem: info.chem,
        name: car.name || parsed.name || 'Teammate',
      }), 'utf8');
      // RLBotServer runs run_command through `cmd /c`, which strips the first and last quote
      // when the command STARTS with a quote. A leading "C:/Program Files/.../python.exe"
      // then breaks at the space ("'C:/Program' is not recognized") and the bot exits with
      // code 1. Like the vanilla hub, start from root_dir = python's folder and run
      // `.\python.exe ...` so the command never begins with a quote.
      const pyAbs = path.isAbsolute(String(opts.python));
      const relayRoot = pyAbs ? path.dirname(String(opts.python)) : relayDir;
      const pyCmd = pyAbs ? `.\\${path.basename(String(opts.python))}` : String(opts.python);
      const runCmd = `${pyCmd} "${slash(relayScript)}" "${slash(specPath)}"`;
      const baseAid = String(parsed.agent_id || `rlcareer/bot-${idx}`).replace(/"/g, '');
      const lines = [
        '#:schema https://rlbot.org/schemas/agent.json',
        '# GENERATED by RL Career+ Chemistry Relay',
        '[settings]',
        `name = ${JSON.stringify(parsed.name || car.name || 'Teammate')}`,
        parsed.loadout_file ? `loadout_file = ${JSON.stringify(slash(parsed.loadout_file))}` : null,
        `root_dir = ${JSON.stringify(slash(relayRoot))}`,
        `run_command = ${JSON.stringify(runCmd)}`,
        `agent_id = ${JSON.stringify(baseAid + '-chem' + info.chem + '-s' + (car.seat ?? idx))}`,
        typeof parsed.hivemind === 'boolean' ? `hivemind = ${parsed.hivemind}` : null,
        '',
        '[details]',
        `description = ${JSON.stringify(`RL Career+ Chemistry Relay (chem ${info.chem})`)}`,
        'language = "python"',
        'tags = ["teamplay"]',
      ].filter((x) => x !== null);
      fs.writeFileSync(tomlPath, lines.join('\n') + '\n', 'utf8');
      wrappedAny = true;
      if (log) {
        const flags = [
          info.perks.antiChase ? 'anti-chase' : '',
          info.perks.wingPass ? 'wing-pass' : '',
          info.perks.boostShare ? 'boost-share' : '',
        ].filter(Boolean).join('+');
        log(`chemistry relay wrapped ${car.name || 'teammate'} (chem ${info.chem}: ${flags})`);
      }
      return { ...car, botToml: tomlPath };
    } catch (e) {
      if (log) log('chemistry relay skip: ' + e.message);
      return car;
    }
  });

  if (!wrappedAny) return opts;
  const nextSpecObj = { ...specObj, cars: nextCars };
  if (specIsFile) {
    try {
      const wrappedSpecFile = path.join(relayDir, 'rlbot_match_chem.json');
      fs.writeFileSync(wrappedSpecFile, JSON.stringify(nextSpecObj, null, 1), 'utf8');
      return { ...opts, __cpChemWrapped: true, spec: wrappedSpecFile };
    } catch (e) {
      if (log) log('chemistry relay spec write skip: ' + e.message);
      return opts;
    }
  }
  return { ...opts, __cpChemWrapped: true, spec: nextSpecObj };
}

// When RLBot has to launch Rocket League itself, the Hub passes onGameLaunch; clear the name then too.
function clearNameOnRlbotGameLaunch(opts, log) {
  if (!opts || typeof opts !== 'object' || typeof opts.onGameLaunch !== 'function' || opts.onGameLaunch.__cpNameClear) return opts;
  const origOnLaunch = opts.onGameLaunch;
  const onGameLaunch = function cpOnGameLaunch(...a) {
    prepareBakkesForCpLaunch(log, 'RLBot game launch');
    return origOnLaunch.apply(this, a);
  };
  onGameLaunch.__cpNameClear = true;
  return { ...opts, onGameLaunch };
}

function wrapGameLaunch(gl, log) {
  if (!gl || gl.__careerPlusGL) return false;
  gl.__careerPlusGL = true;
  const origStartMatch = gl.startMatch;
  if (typeof origStartMatch === 'function') {
    gl.startMatch = function cpStartMatch(opts, ...rest) {
      const nextOpts = clearNameOnRlbotGameLaunch(applyChemistryRelayToMatchOpts(opts, liveState, log), log);
      return origStartMatch.call(this, nextOpts, ...rest);
    };
  }
  const origStartMatchEpic = gl.startMatchWithEpicLogRecovery;
  if (typeof origStartMatchEpic === 'function') {
    gl.startMatchWithEpicLogRecovery = function cpStartMatchEpic(opts, ...rest) {
      const nextOpts = clearNameOnRlbotGameLaunch(applyChemistryRelayToMatchOpts(opts, liveState, log), log);
      return origStartMatchEpic.call(this, nextOpts, ...rest);
    };
  }
  const origVerbatim = gl.startGameVerbatim;
  if (typeof origVerbatim === 'function') {
    gl.startGameVerbatim = function cpStartGameVerbatim(exe, args, opts) {
      prepareBakkesForCpLaunch(log, 'game launch');
      const fixedArgs = ensureNoEacWhenSafe(sanitizeEpicCmd(args));
      if (log && fixedArgs !== args) log('epic cmdline sanitized (preserved flags after username)');
      return origVerbatim.call(this, exe, fixedArgs, opts);
    };
  }
  if (typeof gl.launchEpicToMenu === 'function' && typeof gl.readPathAndAuth === 'function') {
    gl.launchEpicToMenu = async function cpLaunchEpicToMenu({
      documents, expectedExe, openUri, isRunning, kill, spawnGame, sleep, current, timeoutMs = 120000, beforeOwnCopy = async () => { },
    }) {
      if (!current()) return null;
      prepareBakkesForCpLaunch(log, 'Epic launch');
      const logDir = path.join(documents, 'My Games', 'Rocket League', 'TAGame', 'Logs');
      const mainLog = path.join(logDir, 'Launch.log');
      const ensureClosed = async (why) => {
        if (await isRunning('RocketLeague.exe') !== true) return true;
        await kill();
        for (let i = 0; i < 40 && current(); i++) {
          if (await isRunning('RocketLeague.exe') === false) return true;
          await sleep(150);
        }
        if (!current()) return false;
        if (log) log('epic launch: ' + why + ' (RocketLeague.exe still running — likely elevated Epic Games Launcher)');
        throw new Error(why + ' — Epic Games Launcher is running as Administrator. Close Rocket League and either turn off "Run as administrator" on EpicGamesLauncher.exe or run RL Career Hub - Career+.exe as Administrator.');
      };
      if (!await ensureClosed('Could not close existing Rocket League')) return null;
      if (!current()) return null;
      try { fs.rmSync(mainLog, { force: true }); } catch { }
      const launchStart = Date.now();
      await openUri(gl.EPIC_LAUNCH_URI);
      let hit = null;
      const deadline = Date.now() + timeoutMs;
      while (!hit) {
        if (!current()) return null;
        const candidates = [mainLog];
        try {
          for (const f of fs.readdirSync(logDir)) {
            if (/^Launch_\d+\.log$/i.test(f)) candidates.push(path.join(logDir, f));
          }
        } catch { }
        for (const fpath of candidates) {
          let st;
          try { st = fs.statSync(fpath); } catch { continue; }
          if (st.mtimeMs < launchStart - 500) continue;
          const parsed = gl.readPathAndAuth(fpath);
          if (!parsed || !parsed.auth) continue;
          if (expectedExe && path.win32.relative(expectedExe, parsed.exe) !== '') continue;
          if (!/(?:^|\s)-epicapp=Sugar(?:\s|$)/i.test(parsed.auth)) continue;
          hit = { exe: expectedExe || parsed.exe, auth: parsed.auth };
          break;
        }
        if (hit) break;
        if (Date.now() >= deadline) throw new Error('Epic did not start Rocket League in time');
        await sleep(120);
      }
      if (log) log('epic launch: captured fresh auth before EOS login');
      if (!await ensureClosed("Epic's copy of Rocket League did not close")) return null;
      if (!current()) return null;
      await beforeOwnCopy();
      if (!current()) return null;
      const cleanAuth = sanitizeEpicCmd(hit.auth);
      await spawnGame(hit.exe, gl.rlbotGameArgs() + ' ' + gl.QUIET_ARGS + ' ' + cleanAuth);
      return { exe: hit.exe };
    };
  }
  return true;
}

let appRootDirCache = '';

function wrapScorebugMod(sbMod, log) {
  if (!sbMod || typeof sbMod.specFor !== 'function' || sbMod.__cpSideWrap) return false;
  sbMod.__cpSideWrap = true;
  const origSpecFor = sbMod.specFor;
  sbMod.specFor = function cpSideScoreBug(opts) {
    if (opts && opts.fx && opts.fx.__cpSideMatch) {
      const custom = playerPlus.scoreBugSpecForSideMatch(opts.fx, appRootDirCache);
      if (custom) return custom;
    }
    const res = origSpecFor.apply(this, arguments);
    return ewcEngine.patchEwcScoreBugSpec(worldExp.patchScoreBugSpec(res, opts, readLocalPrefs()), opts);
  };
  if (typeof sbMod.baseHtml === 'function') {
    const origBaseHtml = sbMod.baseHtml;
    sbMod.baseHtml = function cpSideBaseHtml(spec, zoom) {
      if (spec && spec.__cpFeerStyle) {
        return playerPlus.renderSideScoreBugHtml(spec, zoom);
      }
      return origBaseHtml.apply(this, arguments);
    };
  }
  if (log) log('wrapped scorebug.specFor + baseHtml for Feer 1v1 / RL6Mans / 2v2 Showmatches');
  return true;
}

function wrapPhotosMod(phMod, log) {
  if (!phMod || typeof phMod.exportPhotos !== 'function' || phMod.__cpPhotosWrap) return false;
  phMod.__cpPhotosWrap = true;
  const origExport = phMod.exportPhotos;
  phMod.exportPhotos = async function cpExportPhotos(opts) {
    const res = await origExport.apply(this, arguments);
    try {
      if (opts && opts.destDir) worldExp.exportExpandedBotPhotos(opts, log);
    } catch { }
    return res;
  };
  if (log) log('wrapped setup/photos.js exportPhotos for expanded Liquipedia RL bot PFPs');
  return true;
}

function installGameLaunchHook(log) {
  const tryNow = () => {
    let foundGL = false;
    for (const k of Object.keys(Module._cache)) {
      if (/setup[\\/]game-launch\.js$/.test(k)) {
        if (wrapGameLaunch(Module._cache[k].exports, log)) log('wrapped Epic launch in ' + k);
        foundGL = true;
      }
      if (/setup[\\/]scorebug\.js$/.test(k)) {
        wrapScorebugMod(Module._cache[k].exports, log);
      }
      if (/setup[\\/]photos\.js$/.test(k)) {
        wrapPhotosMod(Module._cache[k].exports, log);
      }
      if (/renderer[\\/]i18n\.js$/.test(k)) {
        registerItalianOnI18n(Module._cache[k].exports, log);
      }
      if (/data[\\/]national-pool\.json$/.test(k)) {
        worldExp.augmentNationalPoolData(Module._cache[k].exports);
      }
    }
    return foundGL;
  };
  tryNow();
  if (Module.__cpModLoadWrapped) return;
  Module.__cpModLoadWrapped = true;
  const origLoad = Module._load;
  Module._load = function cpModLoad(request, parent, isMain) {
    const out = origLoad.apply(this, arguments);
    try {
      if (out && typeof out === 'object' && typeof out.launchEpicToMenu === 'function' && !out.__careerPlusGL) {
        if (wrapGameLaunch(out, log)) log('wrapped Epic launch on load (' + request + ')');
      }
      if (out && typeof out === 'object' && typeof out.specFor === 'function' && /scorebug/i.test(String(request || '')) && !out.__cpSideWrap) {
        wrapScorebugMod(out, log);
      }
      if (out && typeof out === 'object' && typeof out.exportPhotos === 'function' && /photos/i.test(String(request || '')) && !out.__cpPhotosWrap) {
        wrapPhotosMod(out, log);
      }
      if (out && typeof out === 'object' && Array.isArray(out.LANGS) && typeof out.setLanguage === 'function' && !out.__cpItRegistered) {
        registerItalianOnI18n(out, log);
      }
      if (out && typeof out === 'object' && /national-pool\.json$/i.test(String(request || ''))) {
        worldExp.augmentNationalPoolData(out);
      }
    } catch { }
    return out;
  };
}

function attach(opts = {}) {
  const logFile = opts.log || path.join(process.env.TEMP || '.', 'rlcareerplus.log');
  const log = (m) => { try { fs.appendFileSync(logFile, new Date().toISOString() + ' ' + m + '\n'); } catch { } };

  const keys = Object.keys(Module._cache);
  const lk = keys.find((k) => /engine[\\/]league\.js$/.test(k));
  if (!lk) return 'wait';

  const engine = Module._cache[lk].exports;
  // Wait until engine/league.js has finished executing module.exports = {...}
  if (!engine || typeof engine.advance !== 'function' || typeof engine.placeBet !== 'function') {
    return 'wait';
  }
  if (engine.__careerPlus) return 'already';

  try {
    appRootDirCache = path.resolve(path.dirname(lk), '..');
    wrapEngine(engine);
    const origStaffList = engine.staffList;
    if (typeof origStaffList === 'function') {
      engine.staffList = function cpTrackStaffList(st) {
        rememberState(st);
        return origStaffList.call(this, st);
      };
    }
    staff.wrapStaffEngine(engine, { dataDirs: [path.join(path.dirname(lk), '..', 'data')] });
    yOverhaul.wrapYEngine(engine);
    crowd.wrapCrowdEngine(engine);
    playerPlus.wrapPlayerEngine(engine);
    ewcEngine.wrapEwcEngine(engine);
    const residencyMod = findCachedModule(/engine[\\/]residency\.js$/);
    worldExp.wrapWorldEngine(engine, { residency: residencyMod });
    const npMod = findCachedModule(/data[\\/]national-pool\.json$/);
    if (npMod) worldExp.augmentNationalPoolData(npMod);
    // Export expanded Liquipedia & vanilla pro headshots to BakkesMod RL bot PFP folder on startup too
    try {
      const { nativeImage } = require('electron');
      const bmPhotos = process.env.APPDATA ? path.join(process.env.APPDATA, 'bakkesmod', 'bakkesmod', 'data', 'rlcareermode', 'photos') : '';
      if (bmPhotos && nativeImage) {
        worldExp.exportExpandedBotPhotos({ nativeImage, destDir: bmPhotos, srcDir: path.join(appRootDirCache, 'renderer', 'players') }, log);
      }
    } catch { }
    // Custom in-game BakkesMod scorebug for playable RL6Mans, Feer 1v1 & 2v2 Showmatches
    const sbMod = findCachedModule(/setup[\\/]scorebug\.js$/);
    if (sbMod) wrapScorebugMod(sbMod, log);
    // RLCS 2026/2027 Animated Broadcast HUD sprites & Post-Game Broadcast Stats curtain replacer
    let lastScoreBugSpec = null;
    broadcastEngine.installBroadcastHooks({
      Module,
      getState: () => liveState,
      getEngine: () => engine,
      getLastSpec: () => lastScoreBugSpec,
      setLastSpec: (s) => { lastScoreBugSpec = s; },
      log,
    });
    // Register full Italiano (it-IT) localization in main process i18n
    const i18nMod = findCachedModule(/renderer[\\/]i18n\.js$/);
    if (i18nMod) registerItalianOnI18n(i18nMod, log);
    crowd.installBakkesCrowdPlugin(log);
    const { app, BrowserWindow } = require('electron');
    const crowdWatcher = crowd.startCrowdWatcher(() => liveState, engine, (evtPayload) => {
      const js = `window.__crowdPopPlay && window.__crowdPopPlay(${JSON.stringify(evtPayload)});`;
      for (const win of BrowserWindow.getAllWindows()) {
        if (win && !win.isDestroyed() && !win.__cpIntro && win.webContents && !win.webContents.isDestroyed()) {
          win.webContents.executeJavaScript(js).catch(() => { });
        }
      }
    }, log);
    if (app && typeof app.on === 'function' && crowdWatcher && typeof crowdWatcher.stop === 'function') {
      app.on('before-quit', () => crowdWatcher.stop());
      app.on('will-quit', () => crowdWatcher.stop());
    }
    installTitleHook(engine, log);
    installGameLaunchHook(log);
    installUiHook(log);
    log('attached (Career+ + Staff Rework + Y Overhaul + LAN Crowd Pops) to ' + lk);
    if (opts.closeInspector) {
      // Defer closing the inspector by 150ms so V8 finishes returning 'wrapped' to launcher.js over the CDP socket first!
      const tClose = setTimeout(() => { try { require('inspector').close(); } catch { } }, 150);
      if (tClose.unref) tClose.unref();
    }
    return 'wrapped';
  } catch (e) {
    log('attach failed: ' + e.stack);
    return 'error: ' + e.message;
  }
}

module.exports = { restorePlainHubBakkes, ensureCpPluginsInCfg, attach, patchSnapshot, wrapEngine, wrapGameLaunch, applyChemistryRelayToMatchOpts, sanitizeEpicCmd, buildEarnedTitles, resolveUserTitle, safeGlowingTitleId, sanitizeMatchTitleLines, catchUpTraining, fillAutoSlots, loadItalianPack, registerItalianOnI18n };
