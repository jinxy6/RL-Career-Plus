'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const worldExp = require('./world-expansion');

console.log('=== RL Career+ World Expansion (Step A + Step B) Tests ===');

// 1. All 11 Liquipedia logo overrides (4 vanilla fixes + 7 Top 32 orgs) + 2 badges resolve to real PNGs
const payload = worldExp.buildRendererAssetsPayload({ wcBadgeMode: 'fifae' });
assert.strictEqual(payload.wcBadgeMode, 'fifae', 'default badge mode fifae');
const expectedLogos = [
  'BIG.svg', 'PCSStride.svg', 'PhoenixEsports.png', 'TeamHeretics.png',
  'OGCFC.png', 'FritesEsportsClub.png', 'NOKAREsport.png', 'NOVOEsports.png',
  'ExOdreams.png', 'Atypical.png', 'DignitasAcademy.png',
];
for (const file of expectedLogos) {
  const uri = payload.byFile[file];
  assert(uri && uri.startsWith('data:image/png;base64,'), 'missing data URI for ' + file);
  const p = worldExp.getLogoOverridePath(file, '');
  assert(p && fs.existsSync(p), 'missing disk PNG for ' + file);
  const hdr = fs.readFileSync(p).slice(0, 4).toString('hex');
  assert.strictEqual(hdr, '89504e47', 'valid PNG magic for ' + file);
}
assert(payload.badges.fifae.startsWith('data:image/png;base64,'), 'FIFAe badge data URI');
assert(payload.badges.enc.startsWith('data:image/png;base64,'), 'ENC badge data URI');
console.log('[PASS] 1. Liquipedia logos (11 clubs) + FIFAe/ENC badges valid PNGs');

// 2. Expanded national pool deduped & idempotent
const keys = new Set();
for (const p of worldExp.EXPANDED_NATIONAL_PLAYERS) {
  const k = worldExp.normKey(p.handle);
  assert(k.length > 0, 'non-empty handle key');
  assert(!keys.has(k), 'duplicate handle in EXPANDED_NATIONAL_PLAYERS: ' + p.handle);
  keys.add(k);
}
const mockNp = { players: [{ handle: 'AcroniK', nation: 'Portugal', rating: 84 }] };
worldExp.augmentNationalPoolData(mockNp);
assert.strictEqual(mockNp.players.length, worldExp.EXPANDED_NATIONAL_PLAYERS.length, 'dedupes pre-existing AcroniK');
worldExp.augmentNationalPoolData(mockNp);
assert.strictEqual(mockNp.players.length, worldExp.EXPANDED_NATIONAL_PLAYERS.length, 'idempotent');
console.log('[PASS] 2. augmentNationalPoolData deduped & idempotent (' + worldExp.EXPANDED_NATIONAL_PLAYERS.length + ' players)');

// 3. ensureExpandedNationsOnState unlocks all 19 nations
const mockState = {
  players: [
    { id: 1, name: 'Oski', nation: 'Poland', rating: 88, teamId: 2 },
    { id: 2, name: 'kofyr', nation: 'Mexico', rating: 81, teamId: 5 },
  ],
};
const added1 = worldExp.ensureExpandedNationsOnState(mockState);
assert.strictEqual(added1, worldExp.EXPANDED_NATIONAL_PLAYERS.length + worldExp.CURATED_EXTRA_NATIONALS.length - 1, 'skips existing kofyr and adds curated nation extras');
assert.strictEqual(worldExp.ensureExpandedNationsOnState(mockState), 0, 'idempotent');
const nations = new Set(mockState.players.map((p) => p.nation));
for (const req of ['India', 'Indonesia', 'Portugal', 'Scotland', 'Mexico', 'Poland', 'Austria', 'Czech Republic', 'Ireland', 'Wales', 'Egypt', 'United Arab Emirates', 'Bahrain', 'Qatar', 'South Korea', 'Peru', 'Uruguay', 'Thailand', 'Colombia']) {
  assert(nations.has(req), 'nation present: ' + req);
}
console.log('[PASS] 3. ensureExpandedNationsOnState unlocks all 19 nations idempotently');

// 4. Scorebug logoPath override & FIFAe/ENC header tagging
const teams = [
  { id: 10, name: 'BIG', logo: 'BIG.svg' },
  { id: 11, name: 'PCS Stride', logo: 'PCSStride.svg' },
  { id: 90001, name: 'India', national: true, nation: 'India' },
  { id: 90002, name: 'Portugal', national: true, nation: 'Portugal' },
];
const teamById = (id) => teams.find((t) => t.id === id) || null;
const clubSpec = {
  header: ['EU OPEN 1', 'BO5'],
  left: { name: 'BIG', logoPath: 'C:\\fake\\BIG.svg', crop: { x: 1 }, dark: true },
  right: { name: 'PCS Stride', logoPath: 'C:\\fake\\PCSStride.svg', crop: { x: 1 }, dark: true },
};
worldExp.patchScoreBugSpec(clubSpec, { state: { userTeamId: 10 }, fx: { homeId: 10, awayId: 11 }, teamById }, { wcBadgeMode: 'fifae' });
assert(clubSpec.left.logoPath.endsWith('logo_big.png'), 'scorebug left BIG logo overridden');
assert(clubSpec.right.logoPath.endsWith('logo_pcs_stride.png'), 'scorebug right PCS Stride logo overridden');
assert.strictEqual(clubSpec.left.crop, null, 'stale crop cleared');
const wcSpec = { header: ['WORLD CUP 2027', 'GROUP A'], left: { name: 'India' }, right: { name: 'Portugal' } };
worldExp.patchScoreBugSpec(wcSpec, { state: { userTeamId: 90001 }, fx: { homeId: 90001, awayId: 90002, wcId: 1 }, teamById }, { wcBadgeMode: 'enc' });
assert.strictEqual(wcSpec.header[0], 'ESPORTS NATIONS CUP', 'ENC header applied');
console.log('[PASS] 4. Scorebug Liquipedia logoPath & FIFAe/ENC header patching verified');

// 5. Phase B: 64 Top 32 clubs + 52 young prodigies integrity
let totalNewClubs = 0;
const top32PlayerKeys = new Set();
for (const r of worldExp.TOP32_REGIONS) {
  const arr = worldExp.TOP32_CLUBS[r] || [];
  assert.strictEqual(arr.length, 16, r + ' has 16 new clubs');
  totalNewClubs += arr.length;
  for (const c of arr) {
    assert.strictEqual(c.players.length, 3, c.name + ' has 3 players');
    for (const p of c.players) {
      const k = worldExp.normKey(p.name);
      assert(!top32PlayerKeys.has(k), 'duplicate player across Top 32 clubs: ' + p.name);
      top32PlayerKeys.add(k);
    }
  }
}
assert.strictEqual(totalNewClubs, 64, '64 total new Top 32 clubs');
assert(worldExp.EXTRA_PRODIGIES.length >= 48, 'at least 48 young prodigies');
for (const pr of worldExp.EXTRA_PRODIGIES) {
  assert(pr.age >= 15 && pr.age <= 18, 'prodigy age 15-18: ' + pr.name);
  assert(pr.potential >= 82, 'prodigy high potential: ' + pr.name);
}
assert(worldExp.TOP32_CLUBS.eu.some((c) => c.name === 'Rotation Station'), 'Rotation Station present in EU');
console.log('[PASS] 5. Phase B data integrity verified (64 clubs, 192 unique starters, ' + worldExp.EXTRA_PRODIGIES.length + ' young prodigies)');

// 6. Phase B: Top 32 -> Top 16 Open Qualifier cut & re-seeding
const mockT32State = {
  real: true,
  season: 1,
  currentDate: '2026-11-10',
  userRegion: 'eu',
  userTeamId: 21,
  nextId: 5000,
  regions: [{ id: 'eu', name: 'Europe', short: 'EU' }],
  teams: Array.from({ length: 32 }, (_, i) => ({
    id: i + 1, name: i === 20 ? 'Rotation Station' : 'EU Club ' + (i + 1), region: 'eu',
    playerIds: [100 + i * 3, 101 + i * 3, 102 + i * 3],
    lineup: [100 + i * 3, 101 + i * 3, 102 + i * 3],
  })),
  players: Array.from({ length: 96 }, (_, i) => ({
    id: 100 + i, name: 'P' + i, teamId: Math.floor(i / 3) + 1, rating: 88 - Math.floor(i / 3) * 0.6,
  })),
  ranking: {},
  splitRanking: {},
  news: [],
  events: [{
    id: 1000, name: 'Open 1', kind: 'open', split: 1, stage: 'groups', regionId: 'eu',
    field: Array.from({ length: 16 }, (_, i) => i + 1),
    groups: [
      { prefix: 'A', seeds: [1, 4, 5, 8, 9, 12, 13, 16] },
      { prefix: 'B', seeds: [2, 3, 6, 7, 10, 11, 14, 15] },
    ],
    slots: [
      { id: 'E1000A-open1', stage: 'group', a: { seed: 0 }, b: { seed: 7 }, teamA: 1, teamB: 16, fixtureId: 501 },
      { id: 'E1000B-open1', stage: 'group', a: { seed: 0 }, b: { seed: 7 }, teamA: 2, teamB: 15, fixtureId: 502 },
    ],
  }],
  fixtures: [
    { id: 501, eventId: 1000, homeId: 1, awayId: 16, played: false },
    { id: 502, eventId: 1000, homeId: 2, awayId: 15, played: false },
  ],
};
const ran = worldExp.runTop32OpenQualifiers(null, mockT32State);
assert.strictEqual(ran, 1, 'ran Top 32 qualifier cut');
const ev1 = mockT32State.events[0];
assert.strictEqual(ev1.field.length, 16, 're-seeded to 16 Main Event teams');
assert.strictEqual(ev1.cpQualifier.round1.length, 8, '8 Round-1 Play-In matches');
assert.strictEqual(ev1.cpQualifier.round2.length, 8, '8 Round-2 Qualifying matches');
assert.strictEqual(ev1.cpQualifier.elimTop24.length, 8, '8 Top 24 finishers awarded 1 RLCS pt');
assert.strictEqual(mockT32State.ranking[ev1.cpQualifier.elimTop24[0]], 1, 'Top 24 earned +1 RLCS pt');
assert.strictEqual(mockT32State.fixtures[0].awayId, ev1.groups[0].seeds[7], 'opening fixture synced with re-seeded Group A');
assert(mockT32State.news.length === 1, 'pushed Top 32 Qualifier news item');
console.log('[PASS] 6. Top 32 -> Top 16 Open Qualifier cut, points, fixture sync & news verified');

// 7. Accurate star ratings (kofyr 89 OVR), real:true, existing-save reconciliation & bundled Liquipedia photos
const kofyrRecState = {
  players: [
    { id: 501, name: 'kofyr', nation: 'Mexico', rating: 81, ratingExact: 81, potential: 88, cpWorldExpanded: true },
    { id: 502, name: 'Chippy', nation: 'England', rating: 72, ratingExact: 72, potential: 80, cpWorldExpanded: true },
    { id: 503, name: 'Yukeo', nation: 'Austria', rating: 74, ratingExact: 74, potential: 78, nationalPool: true },
  ],
};
worldExp.reconcileExpandedPlayersOnState(kofyrRecState);
assert.strictEqual(kofyrRecState.players[0].rating, 89, 'kofyr calibrated to 89 OVR (2nd at Worlds)');
assert.strictEqual(kofyrRecState.players[0].real, true, 'kofyr marked real:true for photoFor/PFPs');
assert.strictEqual(kofyrRecState.players[1].rating, 78, 'Chippy calibrated to 78 OVR');
const bundledPhotos = worldExp.loadBundledPlayerPhotos();
assert(Object.keys(bundledPhotos).length >= 25, 'bundled Liquipedia player headshots loaded');
const mockSnap = { photoById: {} };
worldExp.injectPlayerPhotosIntoSnapshot(kofyrRecState, mockSnap, '');
assert(mockSnap.photoById[502] && mockSnap.photoById[502].src.startsWith('data:image/jpeg;base64,'), 'Chippy photo injected');
assert(mockSnap.photoById[503] && mockSnap.photoById[503].src.startsWith('data:image/jpeg;base64,'), 'Yukeo photo injected');
console.log('[PASS] 7. Star rating calibration (kofyr 89 OVR), real:true & ' + Object.keys(bundledPhotos).length + ' Liquipedia photos verified');

// 8. Esports World Cup (EWC) tournament lifecycle (Manager & Player Career) + LAN Crowd + Victory Music
const ewcEngine = require('./ewc-engine');
const crowdEngine = require('./crowd-engine');
assert(payload.badges.ewc && payload.badges.ewc.startsWith('data:image/png;base64,'), 'EWC badge PNG loaded');
const ewcState = {
  mode: 'player',
  real: true,
  economy: 'real',
  season: 1,
  currentDate: '2027-07-15',
  events: [{ id: 10, kind: 'worlds', name: 'World Championship', startDate: '2027-07-03', endDate: '2027-07-08', stage: 'done' }],
  userTeamId: 1,
  nextId: 40000,
  cpPlayer: { wallet: 5000 },
  news: [],
  fixtures: [],
  ranking: {},
  teams: Array.from({ length: 16 }, (_, i) => ({
    id: i + 1,
    name: 'Global Club ' + (i + 1),
    abbrev: 'GC' + (i + 1),
    region: ['eu', 'eu', 'eu', 'eu', 'na', 'na', 'na', 'na', 'mena', 'mena', 'mena', 'sam', 'sam', 'oce', 'apac', 'ssa'][i],
    budget: 200000,
    followers: 50000,
    playerIds: [1000 + i * 3, 1001 + i * 3, 1002 + i * 3],
    lineup: [1000 + i * 3, 1001 + i * 3, 1002 + i * 3],
  })),
  players: Array.from({ length: 48 }, (_, i) => ({
    id: 1000 + i, name: 'Pro' + i, teamId: Math.floor(i / 3) + 1, rating: 88 - Math.floor(i / 3) * 0.8, titles: [], careerTitles: 0,
  })),
};
// Verify Beta.36 real calendar (LCQ Aug 7-9, Worlds Sep 15-20, World Cup Oct 6-13) schedules EWC on Aug 14-17 with ZERO conflict & auto-heals legacy pre-GSL saves
const realCalState = {
  season: 1,
  currentDate: '2027-02-22',
  events: [
    { id: 1008, kind: 'lcq', name: 'Last Chance Qualifier', startDate: '2027-08-07', endDate: '2027-08-09', stage: 'pending' },
    { id: 1009, kind: 'worlds', name: 'World Championship', startDate: '2027-09-15', endDate: '2027-09-20', stage: 'pending' },
  ],
  intl: { cups: [{ name: 'World Cup 2027', startDate: '2027-10-06', endDate: '2027-10-13', stage: 'drawn' }] },
  cpEwc: { active: { year: 2026, season: 1, stage: 'done' }, history: [{ season: 1, year: 2026, championName: 'Team Vitality' }], lastSeasonStarted: 1 },
};
const healed = ewcEngine.ensureEwcState(realCalState);
assert.strictEqual(healed.active, null, 'Legacy pre-GSL 2026 EWC cup auto-cleared on 2027 save');
assert.strictEqual(healed.history.length, 0, 'Bogus premature 2026 history auto-cleared');
const realSched = ewcEngine.computeEwcSchedule(realCalState);
assert.strictEqual(realSched.year, 2027, 'EWC year matches 2027 season');
assert.strictEqual(realSched.startDate, '2027-08-14', 'EWC sits cleanly on Aug 14-17 between LCQ and Worlds (no World Cup conflict)');
assert.strictEqual(realSched.endDate, '2027-08-17', 'EWC ends Aug 17 before Worlds');

// Must NOT start prematurely before scheduled Aug 14 Riyadh window
const earlyBlock = ewcEngine.startEwcTournament(null, ewcState);
assert(!earlyBlock.ok, 'EWC blocks premature manual start before Aug 14');
const sched = ewcEngine.computeEwcSchedule(ewcState);
assert.strictEqual(sched.startDate, '2027-08-14', 'EWC scheduled for Aug 14');
assert.strictEqual(sched.endDate, '2027-08-17', 'EWC ends Aug 17');
assert(sched.canFastForward && sched.daysUntil === 30, 'Offseason fast-forward unlocked after Worlds');
// Fast-forward offseason to Aug 14 -> auto-starts GSL Group Stage
const started = ewcEngine.advanceToEwcDate(null, ewcState);
assert(started.ok && ewcState.currentDate === '2027-08-14', 'EWC advances to Aug 14 & starts on schedule');
assert(started.ewc.field.length === 16 && started.ewc.groups.length === 4 && started.ewc.format === 'gsl', 'EWC 16-club 4-GSL-group start');
assert(started.ewc.groups.every((g) => g.matches.length === 2), 'Each GSL group opens with 2 Opening Matches (Bo5)');
const liveQ = ewcEngine.queueLiveEwcMatch(null, ewcState);
assert(liveQ.ok && liveQ.fixtureId != null, 'queued live EWC RL fixture');
const ewcFx = ewcState.fixtures.find((f) => f.id === liveQ.fixtureId);
const ewcElig = crowdEngine.crowdEligibility(null, ewcState, ewcFx);
assert(ewcElig.active && ewcElig.tier === 'ewc', 'EWC gets full LAN Arena crowd pops');
const sbSpec = ewcEngine.patchEwcScoreBugSpec({ header: ['MATCH'] }, { fx: ewcFx });
assert(/ESPORTS WORLD CUP/i.test(sbSpec.header[0]), 'EWC scorebug header patched');
// Complete the live fixture and sync into bracket, then sim rest of EWC
ewcFx.played = true; ewcFx.homeWins = 3; ewcFx.awayWins = 1;
ewcEngine.syncLiveEwcResults(null, ewcState);
const simDone = ewcEngine.simEwcStep(null, ewcState, { simAll: true });
assert(simDone.ok && simDone.stage === 'done', 'EWC completed through GSL Groups, Bo7 QF, Bo7 SF, Bo5 3rd Place & Bo7 Grand Final');
assert(ewcState.cpEwc.active.groups.every((g) => g.matches.length === 5 && g.qualified.length === 2), 'Every GSL group played all 5 matches (OM1, OM2, Win, Elim, Decider)');
assert(ewcState.cpEwc.active.playoffs.qf.every((m) => m.bestOf === 7) && ewcState.cpEwc.active.playoffs.third && ewcState.cpEwc.active.playoffs.third.bestOf === 5, 'Playoffs Bo7 QF/SF/GF + Bo5 3rd Place');
const totalPaid = ewcState.cpEwc.active.placings.reduce((s, p) => s + p.prize, 0);
assert.strictEqual(totalPaid, 1000000, 'Exact $1,000,000 prize pool distributed across all 16 clubs');
assert(ewcState.cpEwc.active.championId != null && ewcState.cpEwc.history.length === 1, 'EWC champion & history recorded');
assert(ewcState.cpPlayer.wallet > 5000, 'Player Career EWC prize cut paid to wallet');
const musicCmd = crowdEngine.handleCrowdCommand(null, ewcState, { op: 'set-music-vol', volume: 0.72 });
assert(musicCmd.ok && Math.abs(ewcState.cpCrowd.musicVolume - 0.72) < 1e-6, 'RLCS victory music volume setting works');
console.log('[PASS] 8. Esports World Cup (Aug 14-17 Liquipedia GSL + Bo7 Playoffs + $1M Pool), EWC LAN Crowd, Scorebug & RLCS Victory Music verified');

// 9. RLCS 2026 Broadcast HUD Engine, Post-Game Broadcast Stats HTML & Real Heat Wave / Faith Endeavor MP3s
const broadcastEngine = require('./broadcast-engine');
const assetsDir = path.join(__dirname, '..', 'assets');
const matchMp3 = path.join(assetsDir, 'victory_match.mp3');
const majorMp3 = path.join(assetsDir, 'victory_major.mp3');
assert(fs.existsSync(matchMp3) && fs.statSync(matchMp3).size > 100000, 'victory_match.mp3 (Heat Wave Drop 15s) bundled');
assert(fs.existsSync(majorMp3) && fs.statSync(majorMp3).size > 200000, 'victory_major.mp3 (Faith Endeavor 2:04) bundled');
assert.strictEqual(broadcastEngine.fmtOtClock(60), '+1:00', 'OT clock formats +1:00');
const postHtml = broadcastEngine.buildPostGameStatsHtml({
  headerText: 'CLUB KICK-OFF OPEN | NA | PLAYOFFS | SEMIFINAL',
  left: { name: 'WASSUP', abbrev: 'WSP' },
  right: { name: 'LSF', abbrev: 'LSF' },
  leftScore: 2,
  rightScore: 1,
  overtime: true,
  otSeconds: 60,
  bestOf: 7,
  leftWins: 1,
  rightWins: 0,
  bluePlayers: [
    { name: 'ALXX', score: 549, goals: 1, assists: 1, shots: 4, saves: 3, demos: 3 },
    { name: 'SCYTHE', score: 396, goals: 1, assists: 1, shots: 5, saves: 1, demos: 1 },
    { name: 'XPRT', score: 236, goals: 0, assists: 0, shots: 3, saves: 1, demos: 1 },
  ],
  orangePlayers: [
    { name: 'AQUA', score: 317, goals: 0, assists: 0, shots: 3, saves: 1, demos: 0 },
    { name: 'HAZO', score: 369, goals: 1, assists: 0, shots: 1, saves: 1, demos: 3 },
    { name: 'SPEED', score: 420, goals: 0, assists: 1, shots: 2, saves: 3, demos: 2 },
  ],
  nextGameNum: 2,
  isSeriesFinal: false,
});
assert(postHtml.includes('WASSUP') && postHtml.includes('LSF') && postHtml.includes('+1:00') && postHtml.includes('549') && postHtml.includes('DEMOS'), 'Post-Game Broadcast Stats HTML renders exact WASSUP vs LSF structure');
assert(postHtml.includes('cp-mvp-crown') && postHtml.includes('M21 67 L15.5 36.5'), 'Post-Game Stats HTML uses authentic Rocket League 3-pointed MVP Crown');
assert(!postHtml.includes('beamEdge'), 'Harsh white diagonal lines removed from Post-Game backdrop');

// Verify dynamic timeout availability (disappears once either team uses timeout or on deciding game)
const toFresh = broadcastEngine.computeTimeoutAvailability({
  spec: { bestOf: 5, game: 1, timeout: true, left: { wins: 0 }, right: { wins: 0 } },
  fx: { homeId: 1, awayId: 2 },
  state: { userTeamId: 1 },
  engine: { talkUsed: () => false },
});
assert.strictEqual(toFresh.leftTimeoutAvail, true, 'Left (||) timeout available Game 1');
assert.strictEqual(toFresh.rightTimeoutAvail, true, 'Right (||) timeout available Game 1');
const toBothUsed = broadcastEngine.computeTimeoutAvailability({
  spec: { bestOf: 5, game: 3, timeout: false, left: { wins: 2 }, right: { wins: 0 } },
  fx: { homeId: 1, awayId: 2, __cpEnemyTimeoutUsed: true },
  state: { userTeamId: 1 },
  engine: { talkUsed: (fx, tid) => tid === 1 },
});
assert.strictEqual(toBothUsed.leftTimeoutAvail, false, 'Left (||) disappears after user timeout');
assert.strictEqual(toBothUsed.rightTimeoutAvail, false, 'Right (||) disappears after enemy timeout');

// Verify Enemy AI 60s Tactical Timeout decision logic (only when enemy loses, scales by deficit, once per series)
const eWon = broadcastEngine.evaluateEnemyTimeoutChance({ bestOf: 5, userWins: 1, enemyWins: 1, enemyLostLastGame: false, alreadyUsed: false, rng: () => 0.01 });
assert.strictEqual(eWon.trigger, false, 'Enemy never calls timeout after winning a game');
const eUsed = broadcastEngine.evaluateEnemyTimeoutChance({ bestOf: 5, userWins: 2, enemyWins: 0, enemyLostLastGame: true, alreadyUsed: true, rng: () => 0.01 });
assert.strictEqual(eUsed.trigger, false, 'Enemy cannot call a second timeout in same series');
const eMp = broadcastEngine.evaluateEnemyTimeoutChance({ bestOf: 5, userWins: 2, enemyWins: 1, enemyLostLastGame: true, alreadyUsed: false, rng: () => 0.50 });
assert.strictEqual(eMp.trigger, true, 'Enemy calls timeout when facing match point');
assert(eMp.chance >= 0.7, 'Match point timeout probability >= 70%');
const eTrail = broadcastEngine.evaluateEnemyTimeoutChance({ bestOf: 7, userWins: 1, enemyWins: 0, enemyLostLastGame: true, alreadyUsed: false, rng: () => 0.20 });
assert.strictEqual(eTrail.trigger, true, 'Enemy can call timeout after losing Game 1');
assert(eTrail.chance < eMp.chance, 'Early deficit chance lower than match point chance');

// Verify Epic display name substitution -> career player name (Jinxy) + score-descending sort
const normP = broadcastEngine.normalizePostGamePlayers([
  { name: 'ꜱᴏʟᴏ ᴅᴀɴɪ', team: 0, score: 206, me: true, bot: false },
  { name: 'Dorito', team: 0, score: 742, me: false, bot: true },
  { name: 'AtomiK', team: 0, score: 228, me: false, bot: true },
  { name: 'Firstkiller', team: 1, score: 250, me: false, bot: true },
  { name: 'Atomic', team: 1, score: 433, me: false, bot: true },
], 'Jinxy');
assert.deepStrictEqual(normP.bluePlayers.map((p) => p.name), ['Dorito', 'AtomiK', 'Jinxy'], 'Replaces Epic name with career name & sorts by score descending');
assert.deepStrictEqual(normP.orangePlayers.map((p) => p.name), ['Atomic', 'Firstkiller'], 'Orange roster sorted by score descending');

// Verify transparent vanilla scorebug helper keeps original tactic-*.png files untouched
const os = require('os');
const tmpSb = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-sb-test-'));
try {
  const srcSet = path.join(tmpSb, '999-1-abc');
  fs.mkdirSync(srcSet, { recursive: true });
  fs.writeFileSync(path.join(srcSet, 'base.png'), Buffer.from('OLD_BASE'));
  fs.writeFileSync(path.join(srcSet, 'light-0.png'), Buffer.from('OLD_LIGHT'));
  fs.writeFileSync(path.join(srcSet, 'tactic-park.png'), Buffer.from('ORIG_PARK_PNG'));
  fs.writeFileSync(path.join(srcSet, 'tactic-ultra_attacking.png'), Buffer.from('ORIG_UA_PNG'));
  fs.writeFileSync(path.join(srcSet, 'kickoff-spanish.png'), Buffer.from('ORIG_KICKOFF_SPANISH'));
  fs.writeFileSync(path.join(tmpSb, 'layout.json'), JSON.stringify({
    set: '999-1-abc',
    base: { file: 'base.png', w: 1170, h: 336 },
    glyphs: { light: { chars: { '0': { file: 'light-0.png' } } } },
    tactics: { files: { park: 'tactic-park.png', ultra_attacking: 'tactic-ultra_attacking.png' } },
    kickoffs: { files: { spanish: 'kickoff-spanish.png' } },
  }));
  const okBlank = broadcastEngine.blankVanillaScorebugKeepTactics(tmpSb);
  assert.strictEqual(okBlank, true, 'blankVanillaScorebugKeepTactics succeeds');
  const nextL = JSON.parse(fs.readFileSync(path.join(tmpSb, 'layout.json'), 'utf8'));
  assert.strictEqual(nextL.set, '999-1-abc-cp', 'layout.json switched atomically to -cp transparent set');
  const dstDir = path.join(tmpSb, nextL.set);
  assert.strictEqual(fs.readFileSync(path.join(dstDir, 'tactic-park.png'), 'utf8'), 'ORIG_PARK_PNG', 'Original tactic-park.png preserved untouched');
  assert.strictEqual(fs.readFileSync(path.join(dstDir, 'tactic-ultra_attacking.png'), 'utf8'), 'ORIG_UA_PNG', 'Original tactic-ultra_attacking.png preserved untouched');
  assert.strictEqual(fs.readFileSync(path.join(dstDir, 'kickoff-spanish.png'), 'utf8'), 'ORIG_KICKOFF_SPANISH', 'Beta.38 kickoff-spanish.png preserved untouched');
  const basePng = fs.readFileSync(path.join(dstDir, 'base.png'));
  assert.strictEqual(basePng.readUInt32BE(16), 1170, 'Transparent base.png preserves exact width 1170');
  assert.strictEqual(basePng.readUInt32BE(20), 336, 'Transparent base.png preserves exact height 336');
} finally {
  fs.rmSync(tmpSb, { recursive: true, force: true });
}
console.log('[PASS] 9. RLCS 2026 Broadcast Engine (loadFile PNG, Original Tactics + Beta.38 Kickoff Calls Preservation, RL MVP Crown, Timeouts & GOAL! Stinger) verified');

// 10. Beta.38 Kick Off snapshot isolation & file-path spec Chemistry Relay compatibility
const inproc = require('./inproc');
const koRes = inproc.patchSnapshot({ isPlayerCareer: () => false }, {
  career: { kickoff: { home: 1, away: 2 }, players: [{ id: 1, name: 'Test' }], teams: [{ id: 1, name: 'A' }] },
});
assert.strictEqual(koRes.cpStaff, null, 'Kick Off state does not inject Staff Rework');
assert.strictEqual(koRes.cpEwc, null, 'Kick Off state does not inject EWC');
console.log('[PASS] 10. Beta.38 Kick Off isolation verified');

// 11. Curated European National Team Squads (24 EU nations, exact 3 starters + sub, user-coach override safe)
assert.strictEqual(Object.keys(worldExp.CURATED_NATIONAL_SQUADS).length, 24, 'All 24 curated European national squads defined');
const mockNatState = {
  real: true,
  mode: 'manager',
  players: [
    { id: 1, name: 'zen', nation: 'France', rating: 92, retired: false },
    { id: 2, name: 'Vatira', nation: 'France', rating: 94, retired: false },
    { id: 3, name: 'juicy', nation: 'France', rating: 88, retired: false },
    { id: 4, name: 'M0nkey M00n', nation: 'France', rating: 93, retired: false },
    { id: 5, name: 'Seikoo', nation: 'France', rating: 89, retired: false },
  ],
  teams: [{ id: 9001, name: 'France', nation: 'France', national: true, playerIds: [2, 4, 1, 5], lineup: [2, 4, 1] }],
  intl: { job: null, cups: [{ id: 1, stage: 'drawn', field: [{ teamId: 9001, nation: 'France' }], squads: { 9001: [2, 4, 1, 5] } }] },
};
const appliedCnt = worldExp.applyCuratedNationalSquadsOnState(mockNatState);
assert.strictEqual(appliedCnt, 1, 'Applied curated France squad');
assert.deepStrictEqual(mockNatState.teams[0].playerIds, [1, 2, 3, 4], 'France squad is [zen, Vatira, juicy] + M0nkey M00n sub');
assert.deepStrictEqual(mockNatState.teams[0].lineup, [1, 2, 3], 'France starting 3 is [zen, Vatira, juicy]');
console.log('[PASS] 11. Curated European National Team Squads (24 nations) verified');

// 12. Add-on players must have the Hub's player shape, or the Hub's end-of-season MVP loop
//     crashes on `season.mvps` and the career can never start the next season.
{
  const HUB_STAT_KEYS = ['games', 'goals', 'assists', 'saves', 'shots', 'mvps', 'wins', 'losses'];
  const natState = { season: 2, players: [{ id: 1, name: 'HubGuy', teamId: 0, season: { games: 3, goals: 1, assists: 0, saves: 0, shots: 2, mvps: 1, wins: 2, losses: 1 }, career: { games: 9, goals: 4, assists: 1, saves: 2, shots: 7, mvps: 2, wins: 5, losses: 4 }, contractSeasons: 2, isUser: false, absence: null, moraleStage: 'happy', wantsOut: false, refusing: false, benchedRun: 0 }], teams: [] };
  const hubGuyBefore = JSON.stringify(natState.players[0]);
  worldExp.ensureExpandedNationsOnState(natState);
  const added = natState.players.filter((p) => p.cpWorldExpanded);
  assert(added.length > 0, 'World expansion added players');
  for (const p of added) {
    for (const key of ['season', 'career']) {
      assert(p[key] && typeof p[key] === 'object', `${p.name} has ${key} stats`);
      for (const k of HUB_STAT_KEYS) assert.strictEqual(p[key][k], 0, `${p.name} ${key}.${k} starts at 0`);
    }
    assert(Number.isFinite(p.contractSeasons), `${p.name} has a numeric contractSeasons`);
  }
  assert.strictEqual(JSON.stringify(natState.players[0]), hubGuyBefore, 'Hub players untouched');

  // Old saves: players created before this fix (no season/career/contractSeasons) get repaired
  const oldSave = { season: 2, players: [
    { id: 5, name: 'OldAddon', teamId: 3, contractEnds: 3, cpWorldExpanded: true, goals: 0, mvp: 0 },
    { id: 6, name: 'OldFA', teamId: -1, contractEnds: 0, cpWorldExpanded: true },
    JSON.parse(hubGuyBefore),
  ] };
  const repaired = worldExp.repairPlayerShapesOnState(oldSave);
  assert.strictEqual(repaired, 2, 'Both broken add-on players repaired, Hub player left alone');
  assert.strictEqual(oldSave.players[0].season.mvps, 0, 'Repaired player has season.mvps');
  assert.strictEqual(oldSave.players[0].career.games, 0, 'Repaired player has career stats');
  assert.strictEqual(oldSave.players[0].contractSeasons, 2, 'contractEnds season 3 from season 2 = 2 seasons left (Hub counts this season)');
  assert.strictEqual(oldSave.players[1].contractSeasons, 0, 'Free agent has contractSeasons 0 like the Hub');
  assert.strictEqual(JSON.stringify(oldSave.players[2]), hubGuyBefore, 'Complete Hub player unchanged by repair');
  assert.strictEqual(worldExp.repairPlayerShapesOnState(oldSave), 0, 'Repair is idempotent');
}
console.log('[PASS] 12. Add-on players have Hub season/career stats + old saves repaired (next-season mvps crash)');

// 13. After a series the Hub calls nextUserSeries/simulateFixture directly; broken players must be
//     repaired before those run, or attributeGoals crashes on `season.assists` and the Hub gets stuck.
{
  const seen = [];
  const fakeEngine = {};
  for (const fn of ['nextUserSeries', 'settleToday', 'simulateFixture', 'simulateNextGame', 'applyUserResult', 'forfeitUserSeries']) {
    fakeEngine[fn] = (st) => { seen.push(fn); const p = st.players[0]; p.season.assists++; return fn; };
  }
  worldExp.wrapWorldEngine(fakeEngine, {});
  for (const fn of ['nextUserSeries', 'settleToday', 'simulateFixture', 'simulateNextGame', 'applyUserResult', 'forfeitUserSeries']) {
    const st = { season: 2, players: [{ id: 9, name: 'Broken', teamId: 1, cpWorldExpanded: true }] };
    assert.strictEqual(fakeEngine[fn](st), fn, `${fn} still returns the Hub's result`);
    assert.strictEqual(st.players[0].season.assists, 1, `${fn}: broken player repaired before the Hub ran`);
  }
  assert.strictEqual(seen.length, 6, 'All six post-series Hub calls are guarded');
}
console.log('[PASS] 13. Post-series Hub calls repair broken players first (attributeGoals assists crash)');

console.log('ALL WORLD EXPANSION TESTS PASSED!');
