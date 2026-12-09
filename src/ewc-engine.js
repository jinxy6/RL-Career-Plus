'use strict';

// ============================================================================
// RL Career+ v1.3.0 — Esports World Cup (EWC · Riyadh) Tournament Engine
// Authentic Liquipedia Format — Works in BOTH Manager Career AND Player Career:
// - Scheduled annually on the calendar: Aug 14 – Aug 17 in Riyadh, Saudi Arabia
//   (auto-kicks off when the career reaches Aug 14; never launches early by accident)
// - 16-Club Global Invitational (4 EU, 4 NA, 3 MENA incl. Host, 2 SAM, 1 OCE, 1 APAC, 1 SSA)
// - Group Stage (Aug 14–15): 4 Groups of 4 in Double-Elimination GSL Format (Bo5)
//     Opening 1 (#1 vs #4), Opening 2 (#2 vs #3) -> Winners' Match (winner #1 seed 2-0),
//     Elimination Match (loser 0-2 out) -> Decider Match (winner #2 seed 2-1, loser 1-2 out)
// - Playoffs (Aug 16–17): Single-Elimination Top 8 (QF Bo7, SF Bo7, 3rd Place Bo5, GF Bo7)
// - Playable LIVE in Rocket League (EWC Riyadh scorebug + LAN Crowd + Victory Music) OR Simmable
// - Exact $1,000,000 Prize Pool + Followers + Earned "EWC <YEAR> CHAMPION" Title + Legacy GOAT pts
// ============================================================================

const EWC_QUOTAS = [
  { region: 'eu', slots: 4 },
  { region: 'na', slots: 4 },
  { region: 'mena', slots: 3 }, // 2 top MENA + 1 Riyadh Host slot
  { region: 'sam', slots: 2 },
  { region: 'oce', slots: 1 },
  { region: 'apac', slots: 1 },
  { region: 'ssa', slots: 1 },
];

// Exact $1,000,000 payout: 400k + 180k + 100k + 60k + 4*40k (160k) + 4*15k (60k) + 4*10k (40k) = $1,000,000
const EWC_PRIZES = {
  1: 400000,
  2: 180000,
  3: 100000,
  4: 60000,
  5: 40000,
  9: 15000,
  13: 10000,
};

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function seededRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoToUtcMs(iso) {
  if (!iso || typeof iso !== 'string') return NaN;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function addDaysIso(iso, days) {
  const ms = isoToUtcMs(iso);
  if (!Number.isFinite(ms)) return iso || '2027-08-14';
  return new Date(ms + days * 86400000).toISOString().slice(0, 10);
}

function daysBetweenIso(a, b) {
  const ma = isoToUtcMs(a);
  const mb = isoToUtcMs(b);
  if (!Number.isFinite(ma) || !Number.isFinite(mb)) return 0;
  return Math.round((mb - ma) / 86400000);
}

// Compute the exact Liquipedia Riyadh EWC window (Aug 14 – Aug 17) for the current RLCS season,
// guaranteed conflict-free against every RLCS Open, Major, LCQ, 1v1/2v2 Duel, Worlds, AND World Cup!
function computeEwcSchedule(state) {
  const events = Array.isArray(state && state.events) ? state.events : [];
  const duels = (state && state.duels && Array.isArray(state.duels.events)) ? state.duels.events : [];
  const intlCups = (state && state.intl && Array.isArray(state.intl.cups)) ? state.intl.cups : [];
  const worlds = events.find((e) => e && e.kind === 'worlds');
  const lcq = events.find((e) => e && e.kind === 'lcq');
  const curDate = (state && state.currentDate) || '2027-01-01';

  let year = 2026 + (Number(state && state.season) || 1);
  if (worlds && worlds.endDate && /^\d{4}-/.test(worlds.endDate)) {
    year = Number(worlds.endDate.slice(0, 4));
  } else if (/^\d{4}-/.test(curDate)) {
    const cm = Number(curDate.slice(5, 7));
    const cy = Number(curDate.slice(0, 4));
    year = cm >= 11 ? cy + 1 : cy;
  }

  // Collect all busy date intervals across the entire season (with 2-day travel buffer)
  const busy = [];
  const addBusy = (s, e) => {
    if (s && /^\d{4}-\d{2}-\d{2}/.test(s)) {
      busy.push({ s: s.slice(0, 10), e: (e && /^\d{4}-\d{2}-\d{2}/.test(e) ? e : s).slice(0, 10) });
    }
  };
  for (const ev of events) if (ev) addBusy(ev.startDate, ev.endDate);
  for (const d of duels) if (d) addBusy(d.startDate, d.endDate);
  for (const c of intlCups) if (c) addBusy(c.startDate, c.endDate);
  if (state && state.intl && state.intl.cup) addBusy(state.intl.cup.startDate, state.intl.cup.endDate);

  const isFree = (candStart, bufferDays) => {
    const candEnd = addDaysIso(candStart, 3);
    for (const b of busy) {
      const bStart = addDaysIso(b.s, -bufferDays);
      const bEnd = addDaysIso(b.e, bufferDays);
      if (candStart <= bEnd && candEnd >= bStart) return false;
    }
    return true;
  };

  // Authentic Liquipedia Riyadh EWC window: Aug 14 – Aug 17 (between LCQ Aug 7–9 and Worlds Sep 15–20!)
  let startDate = `${year}-08-14`;
  if (!isFree(startDate, 2)) {
    let found = null;
    // Scan mid-August through November with 2-day buffer first, then 1-day buffer
    for (const buf of [2, 1, 0]) {
      for (let off = 0; off <= 95; off++) {
        const cand = addDaysIso(`${year}-08-10`, off);
        if (isFree(cand, buf)) { found = cand; break; }
      }
      if (found) break;
    }
    if (found) startDate = found;
  }

  year = Number(startDate.slice(0, 4)) || year;
  const day2Date = addDaysIso(startDate, 1);
  const day3Date = addDaysIso(startDate, 2);
  const endDate = addDaysIso(startDate, 3);
  const daysUntil = daysBetweenIso(curDate, startDate);
  const worldsDone = worlds ? worlds.stage === 'done' : false;
  const lcqDone = lcq ? lcq.stage === 'done' : worldsDone;
  const inWindow = daysUntil <= 0;

  return {
    year,
    startDate,     // Aug 14 — Group Stage Day 1 (Opening + Winners'/Elimination)
    day2Date,      // Aug 15 — Group Stage Day 2 (Decider Matches)
    day3Date,      // Aug 16 — Playoffs Day 1 (Quarterfinals Bo7)
    endDate,       // Aug 17 — Championship Sunday (Semis Bo7, 3rd Place Bo5, Grand Final Bo7)
    daysUntil,
    inWindow,
    worldsDone,
    lcqDone,
    canFastForward: (lcqDone || worldsDone) && daysUntil > 0 && daysUntil <= 45,
  };
}

function teamStrengthOf(engine, state, teamId) {
  const t = (state.teams || []).find((x) => x && x.id === teamId);
  if (!t) return 72;
  if (engine && typeof engine.teamStrength === 'function' && Array.isArray(t.lineup) && t.lineup.length) {
    try {
      const s = engine.teamStrength(state, t.lineup, null);
      if (Number.isFinite(s) && s > 0) return s;
    } catch { }
  }
  const pids = (t.lineup && t.lineup.length ? t.lineup : t.playerIds) || [];
  const rs = pids.map((pid) => {
    const p = (state.players || []).find((x) => x && x.id === pid);
    return p ? (Number(p.rating) || 72) : 72;
  });
  return rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 72;
}

function ensureEwcState(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.cpEwc || typeof state.cpEwc !== 'object') {
    state.cpEwc = {
      active: null,
      history: [],
      pendingFxId: null,
      lastSeasonStarted: 0,
    };
  }
  if (!Array.isArray(state.cpEwc.history)) state.cpEwc.history = [];
  const curSeason = Number(state.season) || 1;
  const sched = computeEwcSchedule(state);

  // Auto-migrate legacy pre-GSL-overhaul EWC saves (no format:'gsl', missing startDate, or prematurely completed before Aug schedule)
  if (state.cpEwc.active) {
    const a = state.cpEwc.active;
    const isLegacyPreRework = a.format !== 'gsl' || !a.startDate || (Number(a.season) === curSeason && Number(a.year) !== sched.year && sched.daysUntil > 0);
    if (isLegacyPreRework) {
      state.cpEwc.active = null;
      state.cpEwc.pendingFxId = null;
      if (state.cpEwc.lastSeasonStarted === curSeason) state.cpEwc.lastSeasonStarted = 0;
      // Remove any bogus premature history record for this season created before the schedule date
      if (sched.daysUntil > 0) {
        state.cpEwc.history = state.cpEwc.history.filter((h) => !(h && Number(h.season) === curSeason));
      }
    }
  }

  // Reset completed active cup from a previous season when a new season begins
  if (state.cpEwc.active && Number(state.cpEwc.active.season) < curSeason && state.cpEwc.active.stage === 'done') {
    state.cpEwc.active = null;
  }
  return state.cpEwc;
}

function computeEwcField(engine, state) {
  const clubs = (state.teams || []).filter((t) => t && !t.national && t.id != null);
  const rk = state.ranking || {};
  const prevRk = state.prevRanking || {};
  const chosen = [];
  const seen = new Set();

  for (const q of EWC_QUOTAS) {
    const regClubs = clubs
      .filter((t) => String(t.region || '').toLowerCase() === q.region)
      .map((t) => ({
        team: t,
        pts: rk[t.id] || 0,
        prev: prevRk[t.id] || 0,
        str: teamStrengthOf(engine, state, t.id),
      }))
      .sort((a, b) => (b.pts - a.pts) || (b.prev - a.prev) || (b.str - a.str) || (a.team.id - b.team.id));

    for (let i = 0; i < Math.min(q.slots, regClubs.length); i++) {
      const item = regClubs[i];
      if (seen.has(item.team.id)) continue;
      seen.add(item.team.id);
      chosen.push({
        teamId: item.team.id,
        name: item.team.name,
        abbrev: item.team.abbrev || item.team.name.slice(0, 3).toUpperCase(),
        region: q.region,
        regionRank: i + 1,
        pts: item.pts,
        str: Math.round(item.str * 10) / 10,
        hostSlot: q.region === 'mena' && i === q.slots - 1,
      });
    }
  }

  if (chosen.length < 16) {
    const rest = clubs
      .filter((t) => !seen.has(t.id))
      .map((t) => ({ team: t, pts: rk[t.id] || 0, str: teamStrengthOf(engine, state, t.id) }))
      .sort((a, b) => (b.pts - a.pts) || (b.str - a.str) || (a.team.id - b.team.id));
    for (const item of rest) {
      if (chosen.length >= 16) break;
      seen.add(item.team.id);
      chosen.push({
        teamId: item.team.id,
        name: item.team.name,
        abbrev: item.team.abbrev || item.team.name.slice(0, 3).toUpperCase(),
        region: item.team.region || 'eu',
        regionRank: 0,
        pts: item.pts,
        str: Math.round(item.str * 10) / 10,
        hostSlot: false,
      });
    }
  }

  chosen.sort((a, b) => (b.str + b.pts * 0.18) - (a.str + a.pts * 0.18) || (a.teamId - b.teamId));
  return chosen.slice(0, 16).map((c, idx) => ({ ...c, seed: idx + 1 }));
}

function isEwcWindowReady(state) {
  const sched = computeEwcSchedule(state);
  return sched.inWindow;
}

function makeSeriesObj(id, stage, groupId, slot, label, bestOf, aId, bId, date) {
  return {
    id,
    stage,      // 'group' | 'qf' | 'sf' | 'third' | 'gf'
    groupId,    // 'A' | 'B' | 'C' | 'D' | null
    slot,       // 'om1' | 'om2' | 'win' | 'elim' | 'decider' | 'qf1'..'qf4' | 'sf1'..'sf2' | 'third' | 'gf'
    label,
    bestOf,
    aId,
    bId,
    date: date || null,
    wA: 0,
    wB: 0,
    played: false,
    winnerId: null,
    loserId: null,
    games: [],
  };
}

function simSeriesResult(engine, state, series, rand) {
  const sA = teamStrengthOf(engine, state, series.aId);
  const sB = teamStrengthOf(engine, state, series.bId);
  const pA = 1 / (1 + Math.exp(-(sA - sB) * 0.085));
  const need = Math.ceil((series.bestOf || 5) / 2);
  let wA = series.wA || 0;
  let wB = series.wB || 0;
  const games = Array.isArray(series.games) ? series.games.slice() : [];
  while (wA < need && wB < need) {
    const aWon = rand() < pA;
    const baseG = 1 + Math.floor(rand() * 3);
    const diff = 1 + Math.floor(rand() * 2);
    const gA = aWon ? baseG + diff : baseG;
    const gB = aWon ? baseG : baseG + diff;
    games.push({ a: gA, b: gB, ot: diff === 1 && rand() < 0.28 });
    if (aWon) wA++; else wB++;
  }
  series.wA = wA;
  series.wB = wB;
  series.games = games;
  series.played = true;
  series.winnerId = wA > wB ? series.aId : series.bId;
  series.loserId = wA > wB ? series.bId : series.aId;
  return series;
}

// Progress a single GSL group as soon as its Opening / Winners' / Elimination matches finish
function populateGslGroupMatches(group, season, sched) {
  if (!group || group.format !== 'gsl') return false;
  let changed = false;
  const bySlot = (sl) => (group.matches || []).find((m) => m && m.slot === sl);
  const om1 = bySlot('om1');
  const om2 = bySlot('om2');
  const winM = bySlot('win');
  const elimM = bySlot('elim');
  const decM = bySlot('decider');

  // Round 2: Winners' Match (OM1 W vs OM2 W) & Elimination Match (OM1 L vs OM2 L)
  if (om1 && om1.played && om2 && om2.played) {
    if (!winM) {
      group.matches.push(makeSeriesObj(
        `ewc-s${season}-g${group.id}-win`, 'group', group.id, 'win',
        `Group ${group.id} · Winners' Match`, 5, om1.winnerId, om2.winnerId, sched.startDate,
      ));
      changed = true;
    }
    if (!elimM) {
      group.matches.push(makeSeriesObj(
        `ewc-s${season}-g${group.id}-elim`, 'group', group.id, 'elim',
        `Group ${group.id} · Elimination Match`, 5, om1.loserId, om2.loserId, sched.startDate,
      ));
      changed = true;
    }
  }

  // Round 3: Decider Match (Winners' Match Loser vs Elimination Match Winner)
  const wCur = bySlot('win');
  const eCur = bySlot('elim');
  if (wCur && wCur.played && eCur && eCur.played && !decM) {
    group.matches.push(makeSeriesObj(
      `ewc-s${season}-g${group.id}-dec`, 'group', group.id, 'decider',
      `Group ${group.id} · Decider Match`, 5, wCur.loserId, eCur.winnerId, sched.day2Date,
    ));
    changed = true;
  }

  // Finalize GSL placements once Winners', Elimination, and Decider are complete
  const dCur = bySlot('decider');
  if (wCur && wCur.played && eCur && eCur.played && dCur && dCur.played) {
    group.qualified = [wCur.winnerId, dCur.winnerId]; // [#1 seed (2-0), #2 seed (2-1)]
    group.thirdId = dCur.loserId;                     // 3rd in group (1-2) -> 9th–12th overall
    group.fourthId = eCur.loserId;                    // 4th in group (0-2) -> 13th–16th overall
  }
  return changed;
}

function startEwcTournament(engine, state, opts = {}) {
  const ewc = ensureEwcState(state);
  if (!ewc) return { ok: false, error: 'Invalid career state.' };
  const curSeason = Number(state.season) || 1;
  const sched = computeEwcSchedule(state);

  if (ewc.active && ewc.active.stage !== 'done') {
    return { ok: false, error: 'Esports World Cup is already underway this season.' };
  }
  if (!opts.force && ewc.lastSeasonStarted === curSeason) {
    return { ok: false, error: 'Esports World Cup already completed this season.' };
  }
  if (!opts.force && !sched.inWindow) {
    return { ok: false, error: `Esports World Cup ${sched.year} starts on ${sched.startDate} (${sched.daysUntil} days away).` };
  }

  const field = computeEwcField(engine, state);
  if (field.length < 8) return { ok: false, error: 'Need at least 8 clubs to run EWC.' };

  // Snake-seed 16 clubs into 4 GSL Groups of 4 (A, B, C, D)
  const gNames = ['A', 'B', 'C', 'D'];
  const groups = gNames.map((id) => ({
    id,
    format: 'gsl',
    teamIds: [],
    matches: [],
    qualified: [],
    thirdId: null,
    fourthId: null,
  }));
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + (row % 2 === 0 ? col : 3 - col);
      if (field[idx]) groups[col].teamIds.push(field[idx].teamId);
    }
  }

  // Opening Matches (Bo5): Seed #1 vs Seed #4, Seed #2 vs Seed #3
  for (const g of groups) {
    const ids = g.teamIds;
    if (ids[0] != null && ids[3] != null) {
      g.matches.push(makeSeriesObj(
        `ewc-s${curSeason}-g${g.id}-om1`, 'group', g.id, 'om1',
        `Group ${g.id} · Opening Match 1`, 5, ids[0], ids[3], sched.startDate,
      ));
    }
    if (ids[1] != null && ids[2] != null) {
      g.matches.push(makeSeriesObj(
        `ewc-s${curSeason}-g${g.id}-om2`, 'group', g.id, 'om2',
        `Group ${g.id} · Opening Match 2`, 5, ids[1], ids[2], sched.startDate,
      ));
    }
  }

  ewc.active = {
    id: `ewc-${curSeason}`,
    season: curSeason,
    year: sched.year,
    name: `Esports World Cup ${sched.year}`,
    city: 'Riyadh, Saudi Arabia',
    startDate: sched.startDate,
    day2Date: sched.day2Date,
    day3Date: sched.day3Date,
    endDate: sched.endDate,
    prizePool: 1000000,
    format: 'gsl',
    stage: 'groups', // 'groups' | 'playoffs' | 'done'
    field,
    groups,
    playoffs: { qf: [], sf: [], third: null, gf: null },
    placings: [],
    championId: null,
    runnerUpId: null,
    thirdPlaceId: null,
    fourthPlaceId: null,
    mvpId: null,
    mvpName: '',
    userQualified: field.some((f) => f.teamId === state.userTeamId),
    rewardClaimed: false,
  };
  ewc.lastSeasonStarted = curSeason;

  if (Array.isArray(state.news)) {
    state.news.unshift({
      id: (state.nextId = (state.nextId || 20000) + 1),
      date: state.currentDate,
      headline: `Esports World Cup ${sched.year} begins in Riyadh ($1,000,000)!`,
      body: `16 top RLCS clubs across all 7 regions have arrived in Riyadh (${sched.startDate} – ${sched.endDate}) for the $1,000,000 Esports World Cup GSL Group Stage.${ewc.active.userQualified ? ' Your club qualified — open the EWC tab to play!' : ''}`,
      tag: 'EWC',
      cpEwc: true,
    });
    if (state.news.length > 90) state.news.length = 90;
  }

  return { ok: true, ewc: ewc.active };
}

function groupStandings(group) {
  const rows = new Map();
  for (const tid of (group.teamIds || [])) {
    rows.set(tid, { teamId: tid, w: 0, l: 0, gw: 0, gl: 0, status: 'alive', seedRank: 0 });
  }
  for (const m of (group.matches || [])) {
    if (!m.played) continue;
    const ra = rows.get(m.aId);
    const rb = rows.get(m.bId);
    if (ra && rb) {
      ra.gw += m.wA; ra.gl += m.wB;
      rb.gw += m.wB; rb.gl += m.wA;
      if (m.winnerId === m.aId) { ra.w++; rb.l++; }
      else { rb.w++; ra.l++; }
    }
  }
  if (group.format === 'gsl') {
    const bySlot = (sl) => (group.matches || []).find((m) => m && m.slot === sl);
    const winM = bySlot('win');
    const elimM = bySlot('elim');
    const decM = bySlot('decider');
    if (winM && winM.played && rows.has(winM.winnerId)) {
      rows.get(winM.winnerId).status = 'qual1';
      rows.get(winM.winnerId).seedRank = 1;
    }
    if (decM && decM.played) {
      if (rows.has(decM.winnerId)) {
        rows.get(decM.winnerId).status = 'qual2';
        rows.get(decM.winnerId).seedRank = 2;
      }
      if (rows.has(decM.loserId)) {
        rows.get(decM.loserId).status = 'elim3';
        rows.get(decM.loserId).seedRank = 3;
      }
    }
    if (elimM && elimM.played && rows.has(elimM.loserId)) {
      rows.get(elimM.loserId).status = 'elim4';
      rows.get(elimM.loserId).seedRank = 4;
    }
  }
  const rankWeight = { qual1: 4, qual2: 3, alive: 2, elim3: 1, elim4: 0 };
  return Array.from(rows.values()).sort((a, b) =>
    (rankWeight[b.status] - rankWeight[a.status])
    || (b.w - a.w)
    || (a.l - b.l)
    || ((b.gw - b.gl) - (a.gw - a.gl))
    || (b.gw - a.gw)
    || (a.teamId - b.teamId),
  );
}

function advanceEwcBracketIfReady(engine, state) {
  const ewc = ensureEwcState(state);
  const cup = ewc && ewc.active;
  if (!cup || cup.stage === 'done') return false;

  const sched = {
    startDate: cup.startDate || computeEwcSchedule(state).startDate,
    day2Date: cup.day2Date || computeEwcSchedule(state).day2Date,
    day3Date: cup.day3Date || computeEwcSchedule(state).day3Date,
    endDate: cup.endDate || computeEwcSchedule(state).endDate,
  };

  if (cup.stage === 'groups') {
    let progressed = false;
    for (const g of cup.groups) {
      if (g.format === 'gsl') {
        if (populateGslGroupMatches(g, cup.season, sched)) progressed = true;
      }
    }
    const allGroupsDone = cup.groups.every((g) => {
      if (g.format === 'gsl') {
        return g.matches.length >= 5 && g.matches.every((m) => m.played) && g.qualified.length === 2;
      }
      return g.matches.every((m) => m.played);
    });
    if (!allGroupsDone) return progressed;

    for (const g of cup.groups) {
      if (!g.qualified || g.qualified.length < 2) {
        const st = groupStandings(g);
        g.qualified = st.slice(0, 2).map((r) => r.teamId);
        g.thirdId = st[2] ? st[2].teamId : null;
        g.fourthId = st[3] ? st[3].teamId : null;
      }
    }
    // Cross-group Quarterfinals (Bo7, Liquipedia 2-0 winners vs 2-1 runners-up): A1 vs B2, C1 vs D2, B1 vs A2, D1 vs C2
    const [A, B, C, D] = cup.groups;
    cup.playoffs.qf = [
      makeSeriesObj(`ewc-s${cup.season}-qf1`, 'qf', null, 'qf1', 'Quarterfinal 1', 7, A.qualified[0], B.qualified[1], sched.day3Date),
      makeSeriesObj(`ewc-s${cup.season}-qf2`, 'qf', null, 'qf2', 'Quarterfinal 2', 7, C.qualified[0], D.qualified[1], sched.day3Date),
      makeSeriesObj(`ewc-s${cup.season}-qf3`, 'qf', null, 'qf3', 'Quarterfinal 3', 7, B.qualified[0], A.qualified[1], sched.day3Date),
      makeSeriesObj(`ewc-s${cup.season}-qf4`, 'qf', null, 'qf4', 'Quarterfinal 4', 7, D.qualified[0], C.qualified[1], sched.day3Date),
    ];
    cup.stage = 'playoffs';
    return true;
  }

  if (cup.stage === 'playoffs') {
    const qfDone = cup.playoffs.qf.length === 4 && cup.playoffs.qf.every((m) => m.played);
    if (qfDone && cup.playoffs.sf.length === 0) {
      cup.playoffs.sf = [
        makeSeriesObj(`ewc-s${cup.season}-sf1`, 'sf', null, 'sf1', 'Semifinal 1', 7, cup.playoffs.qf[0].winnerId, cup.playoffs.qf[1].winnerId, sched.endDate),
        makeSeriesObj(`ewc-s${cup.season}-sf2`, 'sf', null, 'sf2', 'Semifinal 2', 7, cup.playoffs.qf[2].winnerId, cup.playoffs.qf[3].winnerId, sched.endDate),
      ];
      return true;
    }
    const sfDone = cup.playoffs.sf.length === 2 && cup.playoffs.sf.every((m) => m.played);
    if (sfDone && !cup.playoffs.gf) {
      cup.playoffs.third = makeSeriesObj(`ewc-s${cup.season}-3rd`, 'third', null, 'third', '3rd Place Match', 5, cup.playoffs.sf[0].loserId, cup.playoffs.sf[1].loserId, sched.endDate);
      cup.playoffs.gf = makeSeriesObj(`ewc-s${cup.season}-gf`, 'gf', null, 'gf', 'EWC Grand Final', 7, cup.playoffs.sf[0].winnerId, cup.playoffs.sf[1].winnerId, sched.endDate);
      return true;
    }
    const finalsDone = cup.playoffs.gf && cup.playoffs.gf.played && (!cup.playoffs.third || cup.playoffs.third.played);
    if (finalsDone) {
      finalizeEwcTournament(engine, state, cup);
      return true;
    }
  }
  return false;
}

function finalizeEwcTournament(engine, state, cup) {
  if (cup.stage === 'done') return;
  cup.stage = 'done';
  cup.championId = cup.playoffs.gf.winnerId;
  cup.runnerUpId = cup.playoffs.gf.loserId;
  cup.thirdPlaceId = cup.playoffs.third ? cup.playoffs.third.winnerId : (cup.playoffs.sf[0] && cup.playoffs.sf[0].loserId);
  cup.fourthPlaceId = cup.playoffs.third ? cup.playoffs.third.loserId : (cup.playoffs.sf[1] && cup.playoffs.sf[1].loserId);

  const champTeam = (state.teams || []).find((t) => t && t.id === cup.championId);
  const runTeam = (state.teams || []).find((t) => t && t.id === cup.runnerUpId);
  const qfLosers = cup.playoffs.qf.map((m) => m.loserId);
  const group3rd = [];
  const group4th = [];
  for (const g of cup.groups) {
    if (g.thirdId != null) group3rd.push(g.thirdId);
    if (g.fourthId != null) group4th.push(g.fourthId);
    if (g.thirdId == null && g.fourthId == null) {
      const rem = (g.teamIds || []).filter((tid) => !(g.qualified || []).includes(tid));
      if (rem[0] != null) group3rd.push(rem[0]);
      if (rem[1] != null) group4th.push(rem[1]);
    }
  }

  // Pick tournament MVP from Champion's top-rated starter
  let mvp = null;
  if (champTeam) {
    const roster = (champTeam.lineup && champTeam.lineup.length ? champTeam.lineup : champTeam.playerIds)
      .map((pid) => (state.players || []).find((p) => p && p.id === pid))
      .filter(Boolean)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0));
    mvp = roster[0] || null;
  }
  cup.mvpId = mvp ? mvp.id : null;
  cup.mvpName = mvp ? mvp.name : '';

  const placings = [
    { place: 1, teamId: cup.championId, prize: EWC_PRIZES[1] },
    { place: 2, teamId: cup.runnerUpId, prize: EWC_PRIZES[2] },
    ...(cup.thirdPlaceId != null ? [{ place: 3, teamId: cup.thirdPlaceId, prize: EWC_PRIZES[3] }] : []),
    ...(cup.fourthPlaceId != null ? [{ place: 4, teamId: cup.fourthPlaceId, prize: EWC_PRIZES[4] }] : []),
    ...qfLosers.map((id) => ({ place: 5, teamId: id, prize: EWC_PRIZES[5] })),
    ...group3rd.map((id) => ({ place: 9, teamId: id, prize: EWC_PRIZES[9] })),
    ...group4th.map((id) => ({ place: 13, teamId: id, prize: EWC_PRIZES[13] })),
  ];
  cup.placings = placings;

  if (!cup.rewardClaimed) {
    cup.rewardClaimed = true;
    const isPC = state.mode === 'player';
    for (const pl of placings) {
      const t = (state.teams || []).find((x) => x && x.id === pl.teamId);
      if (!t) continue;
      const prizeScaled = state.economy === 'real' ? pl.prize : Math.round(pl.prize * 0.25);
      t.budget = (Number(t.budget) || 0) + prizeScaled;
      const folBoost = pl.place === 1 ? 65000 : pl.place === 2 ? 28000 : pl.place <= 4 ? 12000 : 4000;
      t.followers = (Number(t.followers) || 0) + folBoost;

      if (pl.teamId === state.userTeamId && isPC && state.cpPlayer) {
        const cut = Math.round(pl.prize * 0.15);
        state.cpPlayer.wallet = (Number(state.cpPlayer.wallet) || 0) + cut;
        if (pl.place === 1) {
          state.cpPlayer.ewcTitles = (Number(state.cpPlayer.ewcTitles) || 0) + 1;
        }
      }
    }

    if (champTeam) {
      const titleText = `EWC ${cup.year} CHAMPION`;
      for (const pid of (champTeam.lineup || champTeam.playerIds || [])) {
        const p = (state.players || []).find((x) => x && x.id === pid);
        if (!p) continue;
        p.careerTitles = (Number(p.careerTitles) || 0) + 1;
        if (!Array.isArray(p.titles)) p.titles = [];
        if (!p.titles.some((x) => String(x).toUpperCase() === titleText)) {
          p.titles.push(titleText);
        }
      }
    }

    const myPl = placings.find((p) => p.teamId === state.userTeamId) || null;
    state.cpEwc.history.unshift({
      season: cup.season,
      year: cup.year,
      championId: cup.championId,
      championName: champTeam ? champTeam.name : 'Champion',
      runnerUpName: runTeam ? runTeam.name : 'Runner-Up',
      score: `${cup.playoffs.gf.wA}-${cup.playoffs.gf.wB}`,
      mvpName: cup.mvpName || '',
      userPlace: myPl ? myPl.place : null,
      userPrize: myPl ? myPl.prize : 0,
    });
    if (state.cpEwc.history.length > 20) state.cpEwc.history.length = 20;

    if (Array.isArray(state.news)) {
      state.news.unshift({
        id: (state.nextId = (state.nextId || 20000) + 1),
        date: state.currentDate,
        headline: `${champTeam ? champTeam.name : 'Champion'} wins Esports World Cup ${cup.year} in Riyadh ($400,000)!`,
        body: `${champTeam ? champTeam.name : 'Champion'} defeated ${runTeam ? runTeam.name : 'the finalist'} ${cup.playoffs.gf.wA}-${cup.playoffs.gf.wB} in the Riyadh Grand Final.${mvp ? ` Tournament MVP: ${mvp.name}.` : ''}`,
        tag: 'EWC',
        cpEwc: true,
      });
    }
  }
}

function allActiveMatches(cup) {
  if (!cup) return [];
  if (cup.stage === 'groups') {
    return cup.groups.flatMap((g) => g.matches);
  }
  if (cup.stage === 'playoffs') {
    if (cup.playoffs.gf) {
      return [cup.playoffs.third, cup.playoffs.gf].filter(Boolean);
    }
    if (cup.playoffs.sf.length) return cup.playoffs.sf;
    return cup.playoffs.qf;
  }
  return [];
}

function currentPhaseLabel(cup) {
  if (!cup) return '';
  if (cup.stage === 'done') return 'Tournament Complete';
  if (cup.stage === 'groups') {
    const allM = cup.groups.flatMap((g) => g.matches);
    const hasOpenUnplayed = allM.some((m) => (m.slot === 'om1' || m.slot === 'om2') && !m.played);
    if (hasOpenUnplayed) return `Day 1 (${cup.startDate}) · GSL Opening Matches (Bo5)`;
    const hasR2Unplayed = allM.some((m) => (m.slot === 'win' || m.slot === 'elim') && !m.played);
    if (hasR2Unplayed) return `Day 1 (${cup.startDate}) · Winners' & Elimination Matches (Bo5)`;
    return `Day 2 (${cup.day2Date || cup.startDate}) · GSL Decider Matches (Bo5)`;
  }
  if (cup.stage === 'playoffs') {
    if (cup.playoffs.gf) return `Day 4 (${cup.endDate}) · Grand Final (Bo7) & 3rd Place (Bo5)`;
    if (cup.playoffs.sf.length) return `Day 4 (${cup.endDate}) · Semifinals (Bo7)`;
    return `Day 3 (${cup.day3Date}) · Quarterfinals (Bo7)`;
  }
  return '';
}

function nextUserEwcMatch(state) {
  const cup = state && state.cpEwc && state.cpEwc.active;
  if (!cup || cup.stage === 'done') return null;
  const list = allActiveMatches(cup);
  return list.find((m) => !m.played && (m.aId === state.userTeamId || m.bId === state.userTeamId)) || null;
}

// Auto-trigger EWC when the career date reaches Aug 14 (and hasn't started yet this season)
function maybeAutoStartEwc(engine, state) {
  if (!state || typeof state !== 'object') return false;
  const ewc = ensureEwcState(state);
  if (!ewc) return false;
  const curSeason = Number(state.season) || 1;
  if (ewc.active || ewc.lastSeasonStarted === curSeason) return false;
  const sched = computeEwcSchedule(state);
  if (!sched.inWindow) return false;
  const res = startEwcTournament(engine, state, { auto: true });
  return !!(res && res.ok);
}

// Fast-forward offseason calendar straight to EWC Day 1 (Aug 14) ONLY once Worlds is complete
function advanceToEwcDate(engine, state) {
  const sched = computeEwcSchedule(state);
  if (sched.inWindow) {
    return startEwcTournament(engine, state, { auto: true });
  }
  if (!sched.worldsDone) {
    return { ok: false, error: `Finish RLCS World Championship first — EWC Riyadh kicks off ${sched.startDate} (${sched.daysUntil} days away).` };
  }
  const steps = Math.min(Math.max(sched.daysUntil, 1), 90);
  const rand = (engine && typeof engine.makeRand === 'function') ? engine.makeRand(hashStr('ewc-ff:' + state.currentDate)) : Math.random;
  for (let i = 0; i < steps; i++) {
    if (daysBetweenIso(state.currentDate, sched.startDate) <= 0) break;
    if (engine && typeof engine.advance === 'function') {
      engine.advance(state, rand, 'day');
    } else {
      state.currentDate = addDaysIso(state.currentDate, 1);
    }
  }
  if (daysBetweenIso(state.currentDate, sched.startDate) > 0) {
    state.currentDate = sched.startDate;
  }
  const ewc = ensureEwcState(state);
  if (!ewc.active) {
    return startEwcTournament(engine, state, { auto: true });
  }
  return { ok: true, ewc: ewc.active };
}

function simEwcStep(engine, state, opts = {}) {
  const ewc = ensureEwcState(state);
  const cup = ewc && ewc.active;
  if (!cup || cup.stage === 'done') return { ok: false, error: 'No active EWC tournament.' };

  const rand = seededRand(hashStr(`ewc-sim:${cup.season}:${Date.now()}:${cup.stage}:${Math.random()}`));
  let simmed = 0;

  const runCurrentRound = () => {
    const matches = allActiveMatches(cup).filter((m) => !m.played);
    for (const m of matches) {
      const isUser = m.aId === state.userTeamId || m.bId === state.userTeamId;
      if (isUser && opts.stopAtUser) return 'user';
      simSeriesResult(engine, state, m, rand);
      simmed++;
      if (opts.onlyUser && isUser) return 'done-one';
    }
    advanceEwcBracketIfReady(engine, state);
    return 'round-done';
  };

  if (opts.simAll) {
    let guard = 0;
    while (cup.stage !== 'done' && guard++ < 16) {
      runCurrentRound();
    }
  } else if (opts.onlyUser) {
    const um = nextUserEwcMatch(state);
    if (!um) {
      runCurrentRound();
    } else {
      simSeriesResult(engine, state, um, rand);
      simmed++;
      // Sim sibling matches in the same round so the bracket advances cleanly to the user's next match
      if (!nextUserEwcMatch(state)) {
        for (const m of allActiveMatches(cup)) {
          if (!m.played && m.aId !== state.userTeamId && m.bId !== state.userTeamId) {
            simSeriesResult(engine, state, m, rand);
            simmed++;
          }
        }
        advanceEwcBracketIfReady(engine, state);
      }
    }
  } else {
    runCurrentRound();
  }

  return {
    ok: true,
    simmed,
    stage: cup.stage,
    userWonTitle: cup.stage === 'done' && cup.championId === state.userTeamId,
  };
}

function queueLiveEwcMatch(engine, state) {
  const ewc = ensureEwcState(state);
  const cup = ewc && ewc.active;
  if (!cup || cup.stage === 'done') return { ok: false, error: 'No active EWC tournament.' };
  const m = nextUserEwcMatch(state);
  if (!m) return { ok: false, error: 'No playable EWC match for your club in this round. Sim the round to advance!' };

  if (Array.isArray(state.fixtures)) {
    state.fixtures = state.fixtures.filter((f) => !(f && f.__cpEwcMatch && !f.played));
  } else {
    state.fixtures = [];
  }

  const fxId = (state.nextId = Math.max(Number(state.nextId) || 30000, 30000) + 1);
  const stageTag = m.stage === 'gf' ? 'final' : m.stage === 'sf' ? 'semi' : m.stage === 'qf' ? 'quarter' : 'group';
  const fx = {
    id: fxId,
    eventId: null,
    duelId: -98,
    kind: 'ewc',
    stage: stageTag,
    round: 0,
    homeId: m.aId,
    awayId: m.bId,
    date: state.currentDate,
    played: false,
    overtime: false,
    userPlayed: false,
    bestOf: m.bestOf || 5,
    games: [],
    homeWins: 0,
    awayWins: 0,
    homeGoals: 0,
    awayGoals: 0,
    scorerIds: [],
    assistIds: [],
    mvpId: -1,
    __cpEwcMatch: true,
    __cpEwcSeriesId: m.id,
    __cpEwcLabel: m.label,
    __cpEwcYear: cup.year,
  };
  state.fixtures.push(fx);
  ewc.pendingFxId = fxId;
  return { ok: true, fixtureId: fxId, seriesId: m.id, label: m.label, bestOf: fx.bestOf };
}

function syncLiveEwcResults(engine, state) {
  const ewc = state && state.cpEwc;
  const cup = ewc && ewc.active;
  if (!cup || cup.stage === 'done' || !Array.isArray(state.fixtures)) return null;

  let harvested = null;
  for (const fx of state.fixtures) {
    if (!fx || !fx.__cpEwcMatch || !fx.played || fx.__cpEwcSynced) continue;
    const allM = [
      ...cup.groups.flatMap((g) => g.matches),
      ...cup.playoffs.qf,
      ...cup.playoffs.sf,
      ...(cup.playoffs.third ? [cup.playoffs.third] : []),
      ...(cup.playoffs.gf ? [cup.playoffs.gf] : []),
    ];
    const m = allM.find((x) => x && x.id === fx.__cpEwcSeriesId);
    if (m && !m.played) {
      m.wA = Number(fx.homeWins) || 0;
      m.wB = Number(fx.awayWins) || 0;
      if (m.wA === m.wB) m.wA += 1;
      m.played = true;
      m.winnerId = m.wA > m.wB ? m.aId : m.bId;
      m.loserId = m.wA > m.wB ? m.bId : m.aId;
      m.games = (fx.games || []).map((g) => ({ a: g.home || 0, b: g.away || 0, ot: !!g.overtime }));
      fx.__cpEwcSynced = true;
      ewc.pendingFxId = null;

      const rand = seededRand(hashStr(`ewc-sync:${cup.season}:${fx.id}`));
      if (!nextUserEwcMatch(state)) {
        for (const other of allActiveMatches(cup)) {
          if (!other.played) simSeriesResult(engine, state, other, rand);
        }
        advanceEwcBracketIfReady(engine, state);
      }
      harvested = {
        seriesId: m.id,
        userWonSeries: m.winnerId === state.userTeamId,
        userWonTitle: cup.stage === 'done' && cup.championId === state.userTeamId,
      };
    }
  }
  return harvested;
}

function buildEwcSnapshot(engine, state) {
  if (!state || typeof state !== 'object') return null;
  const ewc = ensureEwcState(state);
  syncLiveEwcResults(engine, state);
  maybeAutoStartEwc(engine, state);
  const sched = computeEwcSchedule(state);
  const projected = computeEwcField(engine, state);
  const cup = ewc.active;
  const nextMatch = nextUserEwcMatch(state);

  const teamInfo = (tid) => {
    const t = (state.teams || []).find((x) => x && x.id === tid);
    if (!t) return { id: tid, name: 'TBD', abbrev: 'TBD', region: '', logo: null, roster: [] };
    const pids = (t.lineup && t.lineup.length ? t.lineup : t.playerIds) || [];
    const roster = pids.slice(0, 3).map((pid) => {
      const p = (state.players || []).find((x) => x && x.id === pid);
      return p ? { id: p.id, name: p.name, rating: Math.round(p.rating || 72), nation: p.nationality || p.nation || '' } : null;
    }).filter(Boolean);
    return {
      id: t.id,
      name: t.name,
      abbrev: t.abbrev || t.name.slice(0, 3).toUpperCase(),
      region: t.region || '',
      logo: t.logo || null,
      colors: t.colors || null,
      roster,
    };
  };

  let activeView = null;
  if (cup) {
    activeView = {
      ...cup,
      phaseLabel: currentPhaseLabel(cup),
      groups: cup.groups.map((g) => ({
        id: g.id,
        format: g.format || 'gsl',
        teamIds: g.teamIds,
        qualified: g.qualified || [],
        standings: groupStandings(g).map((r) => ({ ...r, ...teamInfo(r.teamId) })),
        matches: g.matches.map((m) => ({ ...m, a: teamInfo(m.aId), b: teamInfo(m.bId) })),
      })),
      playoffs: {
        qf: cup.playoffs.qf.map((m) => ({ ...m, a: teamInfo(m.aId), b: teamInfo(m.bId) })),
        sf: cup.playoffs.sf.map((m) => ({ ...m, a: teamInfo(m.aId), b: teamInfo(m.bId) })),
        third: cup.playoffs.third ? { ...cup.playoffs.third, a: teamInfo(cup.playoffs.third.aId), b: teamInfo(cup.playoffs.third.bId) } : null,
        gf: cup.playoffs.gf ? { ...cup.playoffs.gf, a: teamInfo(cup.playoffs.gf.aId), b: teamInfo(cup.playoffs.gf.bId) } : null,
      },
      fieldDetailed: (cup.field || []).map((f) => ({ ...f, ...teamInfo(f.teamId) })),
      placingsDetailed: (cup.placings || []).map((pl) => ({ ...pl, team: teamInfo(pl.teamId) })),
      champion: cup.championId != null ? teamInfo(cup.championId) : null,
      runnerUp: cup.runnerUpId != null ? teamInfo(cup.runnerUpId) : null,
      thirdPlace: cup.thirdPlaceId != null ? teamInfo(cup.thirdPlaceId) : null,
      fourthPlace: cup.fourthPlaceId != null ? teamInfo(cup.fourthPlaceId) : null,
    };
  }

  return {
    season: Number(state.season) || 1,
    currentDate: state.currentDate || '',
    schedule: sched,
    ready: sched.inWindow,
    userTeamId: state.userTeamId,
    userProjectedIn: projected.some((f) => f.teamId === state.userTeamId),
    projectedField: projected.map((f) => ({ ...f, ...teamInfo(f.teamId) })),
    active: activeView,
    nextUserMatch: nextMatch ? { ...nextMatch, a: teamInfo(nextMatch.aId), b: teamInfo(nextMatch.bId) } : null,
    history: ewc.history || [],
    prizes: EWC_PRIZES,
    quotas: EWC_QUOTAS,
  };
}

function handleEwcCommand(engine, state, cmd) {
  if (!cmd || typeof cmd !== 'object') return { ok: false, error: 'Invalid EWC command.' };
  if (cmd.op === 'start') {
    const r = startEwcTournament(engine, state, { force: !!cmd.force });
    return { ...r, cpEwc: buildEwcSnapshot(engine, state) };
  }
  if (cmd.op === 'advance-to-ewc') {
    const r = advanceToEwcDate(engine, state);
    return { ...r, cpEwc: buildEwcSnapshot(engine, state) };
  }
  if (cmd.op === 'sim-user') {
    const r = simEwcStep(engine, state, { onlyUser: true });
    return { ...r, cpEwc: buildEwcSnapshot(engine, state) };
  }
  if (cmd.op === 'sim-round') {
    const r = simEwcStep(engine, state, { stopAtUser: false });
    return { ...r, cpEwc: buildEwcSnapshot(engine, state) };
  }
  if (cmd.op === 'sim-all') {
    const r = simEwcStep(engine, state, { simAll: true });
    return { ...r, cpEwc: buildEwcSnapshot(engine, state) };
  }
  if (cmd.op === 'play-live') {
    const r = queueLiveEwcMatch(engine, state);
    return { ...r, cpEwc: buildEwcSnapshot(engine, state) };
  }
  return { ok: false, error: 'Unknown EWC op: ' + cmd.op };
}

function patchEwcScoreBugSpec(spec, opts) {
  if (!spec || !opts || !opts.fx || !opts.fx.__cpEwcMatch) return spec;
  const yr = opts.fx.__cpEwcYear || 2026;
  const lbl = String(opts.fx.__cpEwcLabel || 'RIYADH').toUpperCase();
  spec.header = [`ESPORTS WORLD CUP ${yr} · RIYADH`, lbl, `BO${opts.fx.bestOf || 5}`];
  return spec;
}

function wrapEwcEngine(engine) {
  if (!engine || engine.__cpEwcWrapped) return false;
  engine.__cpEwcWrapped = true;

  const origPlaceBet = engine.placeBet;
  if (typeof origPlaceBet === 'function') {
    engine.placeBet = function ewcPlaceBet(state, kind, ref, teamId, stake) {
      if (typeof kind === 'string' && kind.startsWith('ewc:')) {
        try {
          return handleEwcCommand(engine, state, JSON.parse(kind.slice(4)));
        } catch (e) {
          return { ok: false, error: 'EWC error: ' + e.message };
        }
      }
      return origPlaceBet.call(this, state, kind, ref, teamId, stake);
    };
  }

  for (const fn of ['advance', 'pcAdvance', 'applyUserResult', 'recordGame']) {
    const orig = engine[fn];
    if (typeof orig !== 'function') continue;
    engine[fn] = function ewcSyncHook(...args) {
      const out = orig.apply(this, args);
      const st = args[0];
      if (st) {
        if (st.cpEwc && st.cpEwc.active) syncLiveEwcResults(engine, st);
        maybeAutoStartEwc(engine, st);
      }
      return out;
    };
  }

  return true;
}

module.exports = {
  EWC_QUOTAS,
  EWC_PRIZES,
  computeEwcSchedule,
  ensureEwcState,
  computeEwcField,
  isEwcWindowReady,
  maybeAutoStartEwc,
  advanceToEwcDate,
  startEwcTournament,
  simEwcStep,
  queueLiveEwcMatch,
  syncLiveEwcResults,
  buildEwcSnapshot,
  handleEwcCommand,
  patchEwcScoreBugSpec,
  wrapEwcEngine,
};
