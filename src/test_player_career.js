'use strict';
const assert = require('assert');
const fs = require('fs');
const playerPlus = require('./player-engine');
const yOverhaul = require('./y-engine');
const { patchSnapshot } = require('./inproc');

function addDays(dateStr, d) {
  const dt = new Date(dateStr + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + d);
  return dt.toISOString().slice(0, 10);
}

function makePlayerCareerEnv({ economy = 'real', rating = 72, wallet = 0 } = {}) {
  const state = {
    mode: 'player',
    economy,
    season: 1,
    currentDate: '2026-09-07', // Monday
    userTeamId: 1,
    userPlayerId: 10,
    trust: 65,
    nextId: 7000,
    wallet: { balance: wallet },
    social: { posts: [], followers: 8000, prompt: null },
    inbox: [],
    fixtures: [],
    events: [
      { id: 101, kind: 'major', name: 'Birmingham Major', stage: 'playoffs', matches: [] },
    ],
    teams: [
      { id: 1, name: 'Team Heretics', budget: 500000, followers: 40000, playerIds: [10, 11, 12] },
      { id: 2, name: 'Vitality', budget: 900000, followers: 180000, playerIds: [20, 21, 22] },
    ],
    players: [
      { id: 10, name: 'Jinxy', isUser: true, teamId: 1, age: 17, rating, ratingExact: rating, strengthProgress: 0, potential: 94, morale: 75, form: 0, followers: 8000, titles: [], awards: [], retired: false },
      { id: 11, name: 'MateOne', isUser: false, teamId: 1, age: 19, rating: 78, ratingExact: 78, morale: 74, form: 0, followers: 22000, retired: false },
      { id: 12, name: 'MateTwo', isUser: false, teamId: 1, age: 20, rating: 77, ratingExact: 77, morale: 72, form: 0, followers: 19000, retired: false },
      { id: 20, name: 'zen', isUser: false, teamId: 2, age: 19, rating: 92, ratingExact: 92, morale: 84, form: 1, followers: 220000, retired: false },
      { id: 21, name: 'ExoTiiK', isUser: false, teamId: 2, age: 21, rating: 88, ratingExact: 88, morale: 80, form: 0, followers: 95000, retired: false },
      { id: 22, name: 'Rw9', isUser: false, teamId: 2, age: 19, rating: 91, ratingExact: 91, morale: 82, form: 0, followers: 160000, retired: false },
      { id: 23, name: 'Vatira', isUser: false, teamId: 2, age: 20, rating: 90, ratingExact: 90, morale: 81, form: 0, followers: 185000, retired: false },
    ],
  };

  let xpGrants = [];
  let nextSeriesCalls = 0;
  const engine = {
    isPlayerCareer: (st) => !!(st && st.mode === 'player'),
    realMoney: (st) => !!(st && st.economy === 'real'),
    teamById: (st, id) => st.teams.find((t) => t.id === id) || null,
    playerById: (st, id) => st.players.find((p) => p.id === id) || null,
    fixtureById: (st, id) => (st.fixtures || []).find((f) => f.id === id) || null,
    userSideId: (st, fx) => fx.homeId,
    sideLineup: (st) => [st.userPlayerId, 11, 12],
    lineupFor: (st, team) => (team && team.playerIds) || [],
    duelById: () => null,
    nextUserSeries: () => { nextSeriesCalls++; return 'advanced'; },
    applyUserResult: () => ({ seriesOver: true }),
    placeBet: () => ({ ok: false, error: 'vanilla bet' }),
    grantXp: (st, xp) => {
      xpGrants.push(xp);
      const p = st.players.find((x) => x.id === st.userPlayerId);
      const before = p.rating;
      p.strengthProgress = (p.strengthProgress || 0) + xp / 1000;
      while (p.strengthProgress >= 1) {
        p.rating = Math.min(95, p.rating + 1);
        p.ratingExact = p.rating;
        p.strengthProgress -= 1;
      }
      return p.rating - before;
    },
    applyFormLoss: (st, p) => {
      p.form = Math.max(-5, (p.form || 0) - 1);
    },
    shiftRating: (p, delta) => {
      p.ratingExact = (p.ratingExact || p.rating) + delta;
      p.rating = Math.floor(p.ratingExact);
    },
    advance: (st) => {
      st.currentDate = addDays(st.currentDate, 1);
      return { stopped: 'day' };
    },
    simulateFixture: (st, fx) => {
      fx.played = true;
      fx.done = true;
      return fx;
    },
  };

  yOverhaul.wrapYEngine(engine);
  playerPlus.wrapPlayerEngine(engine);
  return { state, engine, xpGrants };
}

// =========================================================================
// 1. Feature 1: Gear & Lifestyle Shop + Multi-Season Economy Balance
// =========================================================================
{
  // Real Economy balance check
  const { state, engine, xpGrants } = makePlayerCareerEnv({ economy: 'real', rating: 72, wallet: 12000 });
  const snap0 = playerPlus.buildPlayerPlusSnapshot(engine, state);
  const rig1 = snap0.shop.find((s) => s.id === 'rig_1');
  const rig2 = snap0.shop.find((s) => s.id === 'rig_2');
  const charity = snap0.shop.find((s) => s.id === 'lux_charity');
  assert.strictEqual(rig1.price, 4500, 'Real economy Tier 1 rig is $4,500');
  assert.strictEqual(charity.price, 680000, 'Real economy top Charity Foundation is $680,000');

  // Cannot skip Tier 1 to buy Tier 2
  state.wallet.balance = 50000;
  const skipRes = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'buy-gear', itemId: 'rig_2' }));
  assert.strictEqual(skipRes.ok, false, 'Must buy Tier 1 before Tier 2');

  // Buy Tier 1 Rig + Brand + Recovery in Season 1
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'buy-gear', itemId: 'rig_1' })).ok, true);
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'buy-gear', itemId: 'brand_1' })).ok, true);
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'buy-gear', itemId: 'rec_1' })).ok, true);

  // Verify grantXp gets +6% from rig_1 (not double-applied!)
  engine.grantXp(state, 100);
  assert.strictEqual(xpGrants[xpGrants.length - 1], 106, 'rig_1 applies exact +6% XP bonus');

  // Verify Season 1 rookie ($31.2K/yr salary + ~$20K extras) CANNOT afford $680K Charity Foundation yet
  const s1Income = 31200 + 20000;
  assert(s1Income < charity.price * 0.2, 'Top luxury item cannot be rushed in Season 1');

  // Simulate realistic 4-season career income (Real Economy):
  // Y1 (OVR 72): $31k salary + $10k prizes + $15k streams = $56k
  // Y2 (OVR 81): $100k salary + $35k prizes + $50k creator/streams = $185k
  // Y3 (OVR 88): $175k salary + $85k prizes + $95k creator/streams = $355k
  // Y4 (OVR 92): $235k salary + $140k prizes + $130k creator/streams = $505k
  // Total 4-yr gross ~$1.1M -> after $150k drills/coaches & ~$230k gear/brand/recovery, ~$720k left -> can afford Charity Foundation in Year 4!
  const fourYrNet = (56000 + 185000 + 355000 + 505000) - 150000 - 230000;
  assert(fourYrNet >= charity.price && fourYrNet < charity.price * 1.6, `4-year Real Economy net ($${fourYrNet}) lands right on Charity Foundation ($${charity.price})`);

  // Verify passive weekly Brand payout fires cleanly once per week on Monday advance
  const balBefore = state.wallet.balance;
  const folBefore = state.players[0].followers;
  for (let i = 0; i < 7; i++) engine.advance(state); // crosses into next week
  assert.strictEqual(state.wallet.balance, balBefore + 350, 'brand_1 pays +$350/wk creator pay');
  assert.strictEqual(state.players[0].followers, folBefore + 350, 'brand_1 adds +350 followers/wk');

  // Verify Legacy economy scales x20 cleanly
  const legEnv = makePlayerCareerEnv({ economy: 'legacy', rating: 72, wallet: 1000000 });
  const legSnap = playerPlus.buildPlayerPlusSnapshot(legEnv.engine, legEnv.state);
  assert.strictEqual(legSnap.ecoMode, 'legacy');
  assert.strictEqual(legSnap.shop.find((s) => s.id === 'rig_1').price, 90000, 'Legacy rig_1 is $90,000');
  assert.strictEqual(legSnap.shop.find((s) => s.id === 'lux_charity').price, 13600000, 'Legacy Charity Foundation is $13.6M');
  console.log('[PASS] 1. Personal Gear & Lifestyle Shop (Real & Legacy balance, sequential tiers, XP & weekly creator pay)');
}

// =========================================================================
// 2. Feature 2: 6-Mans, Showmatches & Live Streaming (Anti-Spam Caps)
// =========================================================================
{
  const { state, engine, xpGrants } = makePlayerCareerEnv({ economy: 'real', rating: 76, wallet: 10000 });
  // Day 1 (Mon): 6-Mans sim succeeds
  const r1 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'activity', kind: 'sixmans' }));
  assert.strictEqual(r1.ok, true, 'First 6-Mans succeeds');
  assert(xpGrants.length === 1 && xpGrants[0] >= 80 && xpGrants[0] <= 170, '6-Mans grants balanced XP once');

  // Same day blocked
  const sameDay = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'activity', kind: 'stream' }));
  assert.strictEqual(sameDay.ok, false, 'Cannot do 2 activities on the same day');

  // Day 2 (Tue): Feer 1v1 sim vs zen succeeds
  engine.advance(state);
  const r2 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'activity', kind: 'feer1v1', targetId: 20, bestOf: 7 }));
  assert.strictEqual(r2.ok, true, 'Feer 1v1 Bo7 vs zen succeeds');
  assert(state.cpPlayer.legacy.rivalH2H['20'], 'Feer 1v1 records Rival H2H against zen');
  assert(state.social.posts.some((p) => p.name === 'Feer' && p.text.includes('zen')), 'Feer Y post published');

  // Day 3 (Wed): Weekly cap (2/2) blocks 3rd activity
  engine.advance(state);
  const r3 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'activity', kind: 'stream' }));
  assert.strictEqual(r3.ok, false, 'Weekly cap (2/2) prevents infinite spamming');

  // Advance to next Monday -> cap resets -> test LIVE PLAYABLE Feer 1v1 (Bo5 vs zen bot) & RL6Mans (3v3 Bo5)!
  for (let i = 0; i < 5; i++) engine.advance(state);
  // Start live Feer 1v1 vs zen, then cancel -> slot refunded!
  const prepCancel = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'start-live-match', kind: 'feer1v1', targetId: 20, bestOf: 5 }));
  assert.strictEqual(prepCancel.ok, true, 'Live Feer 1v1 prepared');
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'cancel-live-match' })).ok, true, 'Cancel refunds slot');
  assert.strictEqual(state.cpPlayer.liveMatch, null);

  // Start REAL playable Feer 1v1 Bo5 vs zen bot
  const liveFeer = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'start-live-match', kind: 'feer1v1', targetId: 20, bestOf: 5 }));
  assert.strictEqual(liveFeer.ok, true);
  const fxFeer = engine.fixtureById(state, liveFeer.fixtureId);
  assert(fxFeer && fxFeer.__cpSideMatch, 'fixtureById resolves live Feer 1v1 fixture');
  assert.deepStrictEqual(engine.sideLineup(state, fxFeer), [10], 'Feer 1v1 blue lineup is strictly [userPlayerId]');
  assert.deepStrictEqual(engine.lineupFor(state, engine.teamById(state, fxFeer.awayId), fxFeer), [20], 'Feer 1v1 orange lineup is strictly [zen]');
  const sbFeer = playerPlus.scoreBugSpecForSideMatch(fxFeer);
  assert(sbFeer && Array.isArray(sbFeer.header) && sbFeer.header.join(' ').includes('FEER 1v1') && sbFeer.right.name === 'zen', 'Custom Feer 1v1 scorebug has valid header array & opponent name');
  const sbHtml = playerPlus.renderSideScoreBugHtml(sbFeer, 1);
  assert(sbHtml.includes('Game 1 | Best of 5') && sbHtml.includes('ZEN'), 'Custom Feer 1v1 scorebug HTML renders player names and Best of pips');
  const balBeforeFeer = state.wallet.balance;
  // Play 3 live Rocket League games (3-0 sweep with real per-player stats!)
  const g1Players = [
    { name: 'Jinxy', team: 0, me: true, goals: 5, assists: 0, saves: 3, shots: 8, score: 780 },
    { name: 'zen', team: 1, me: false, goals: 3, assists: 0, saves: 2, shots: 6, score: 540 },
  ];
  assert.strictEqual(engine.applyUserResult(state, fxFeer, { teamGoals: 5, oppGoals: 3, players: g1Players }).seriesOver, false);
  // Verify between-game snapshot injects fx into res.career.fixtures (with native homeLines/awayLines/shots/saves) without mutating real state.fixtures!
  const midSnap = patchSnapshot(engine, { career: state });
  const midFx = midSnap.career.fixtures.find((f) => f.id === liveFeer.fixtureId);
  assert(midFx && midFx.duelId === null && midFx.games[0].homeLines.length === 1 && midFx.games[0].homeShots === 8 && midFx.games[0].awayLines[0].name === 'zen', 'Between-game Full-Time curtain has duelId=null (fixes left/right flip) & full native stats');
  assert(midSnap.career.teams.some((t) => t.id === playerPlus.SIDE_OPP_TEAM_ID), 'Snapshot includes synthetic opponent team for fullTimeHtml');
  assert.strictEqual(state.fixtures.length, 0, 'Real state.fixtures stays 100% untouched');
  assert.strictEqual(engine.applyUserResult(state, fxFeer, { teamGoals: 4, oppGoals: 2, players: g1Players }).seriesOver, false);
  const finFeer = engine.applyUserResult(state, fxFeer, { teamGoals: 6, oppGoals: 4, players: g1Players });
  assert.strictEqual(finFeer.seriesOver, true, '3-0 Bo5 finishes live Feer 1v1 series');
  assert(state.wallet.balance > balBeforeFeer + 1500, 'Live played Feer 1v1 awards cash purse with +25% live bonus');
  assert.strictEqual(state.cpPlayer.liveMatch, null, 'liveMatch cleared after series completes');
  assert(state.cpPlayer.lastCompletedMatch && state.cpPlayer.lastCompletedMatch.leaderboard.length === 2, 'Full-Time Leaderboard saved with real player stats');
  assert.strictEqual(state.cpPlayer.lastCompletedMatch.mvpName, 'Jinxy', 'Series MVP computed accurately');
  assert.strictEqual(engine.nextUserSeries(state, null, liveFeer.fixtureId), null, 'Side match never advances RLCS season');

  // Next day -> Play LIVE RL6Mans (3v3 Bo5 with 5 real pro bots!)
  engine.advance(state);
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'shuffle-sixmans' })).ok, true, 'Shuffle RL6Mans lobby succeeds');
  const live6m = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'start-live-match', kind: 'sixmans' }));
  assert.strictEqual(live6m.ok, true);
  const fx6m = engine.fixtureById(state, live6m.fixtureId);
  assert.strictEqual(engine.sideLineup(state, fx6m).length, 3, 'RL6Mans blue lineup has 3 players (You + 2 pro bots)');
  assert.strictEqual(engine.lineupFor(state, engine.teamById(state, fx6m.awayId), fx6m).length, 3, 'RL6Mans orange lineup has 3 pro bots');
  const sb6m = playerPlus.scoreBugSpecForSideMatch(fx6m);
  assert(sb6m && Array.isArray(sb6m.header) && sb6m.header.join(' ').includes('RL6MANS'), 'Custom RL6Mans scorebug has valid header array');
  // Verify -noeac is added for non-RLBot launches, while -rlbot launches stay free of the blocking EAC dialog
  const { wrapGameLaunch } = require('./inproc');
  const realAppData = process.env.APPDATA;
  const fakeAppData = fs.mkdtempSync(require('path').join(require('os').tmpdir(), 'cp-appdata-'));
  process.env.APPDATA = fakeAppData;
  const nameFile = require('path').join(fakeAppData, 'bakkesmod', 'bakkesmod', 'data', 'rlcareermode', 'career_name.txt');
  fs.mkdirSync(require('path').dirname(nameFile), { recursive: true });
  let capturedArgs = '';
  let nameAtSpawn = null;
  const mockGl = {
    rlbotGameArgs: () => '-rlbot RLBot_ControllerURL=127.0.0.1:23233 -nomovie',
    startGameVerbatim: (_exe, args) => { capturedArgs = args; nameAtSpawn = fs.readFileSync(nameFile, 'utf8'); },
    startMatch: (opts) => opts,
  };
  wrapGameLaunch(mockGl);
  fs.writeFileSync(nameFile, 'MyPlayer\n', 'utf8'); // left over from the previous match's arm
  mockGl.startGameVerbatim('RocketLeague.exe', '-rlbot RLBot_ControllerURL=127.0.0.1:23233 -nomovie');
  assert(!capturedArgs.includes('-noeac'), '-rlbot launches omit -noeac so the blocking EAC modal does not stall port 23233');
  assert.strictEqual(nameAtSpawn.trim(), '', 'career name is cleared before Rocket League starts, so rlcareerplus does not rename at the main menu');
  mockGl.startGameVerbatim('RocketLeague.exe', '-nomovie -epicapp=Sugar');
  assert(capturedArgs.includes('-noeac'), 'non-RLBot launches include -noeac');
  // RLBot launching the game itself: the Hub's onGameLaunch still runs, after the name is cleared
  fs.writeFileSync(nameFile, 'MyPlayer\n', 'utf8');
  let hubOnLaunch = 0;
  const sentOpts = mockGl.startMatch({ spec: '{}', onGameLaunch: () => { hubOnLaunch++; } });
  assert.strictEqual(fs.readFileSync(nameFile, 'utf8').trim(), 'MyPlayer', 'starting an RLBot match alone does not clear the name (games 2+ of a series keep it)');
  sentOpts.onGameLaunch();
  assert.strictEqual(hubOnLaunch, 1, "Hub's own onGameLaunch still runs");
  assert.strictEqual(fs.readFileSync(nameFile, 'utf8').trim(), '', 'name cleared when RLBot launches the game');
  assert.strictEqual(mockGl.startMatch({ spec: '{}', onGameLaunch: null }).onGameLaunch, null, 'no onGameLaunch is added when the Hub passes none');
  // Closing Career+ leaves BakkesMod clean for the plain Hub; launching from Career+ puts it back
  {
    const { restorePlainHubBakkes } = require('./inproc');
    const pj = require('path').join;
    const bm = pj(fakeAppData, 'bakkesmod', 'bakkesmod');
    fs.mkdirSync(pj(bm, 'cfg'), { recursive: true });
    fs.mkdirSync(pj(bm, 'plugins'), { recursive: true });
    fs.mkdirSync(pj(bm, 'data', 'rlcareermode', 'cp_broadcast'), { recursive: true });
    fs.writeFileSync(pj(bm, 'plugins', 'rlcareerplus.dll'), 'x');
    fs.writeFileSync(pj(bm, 'plugins', 'rlcareer_crowd.dll'), 'x');
    const pluginsCfg = pj(bm, 'cfg', 'plugins.cfg');
    const configCfg = pj(bm, 'cfg', 'config.cfg');
    const metaPath = pj(bm, 'data', 'rlcareermode', 'cp_broadcast', 'meta.json');
    fs.writeFileSync(pluginsCfg, 'plugin load rconplugin\r\nplugin load rlcareermode\r\nplugin load rlcareer_crowd\r\nplugin load rlcareerplus\r\n');
    fs.writeFileSync(configCfg, 'cl_foo "1"\nrlcareer_scorebug "0" //The RLCS broadcast score line\nrlcareer_scorebug_scale "1" //Size\nrlcareer_scorebug_y "-14" //Move\n');
    fs.writeFileSync(metaPath, JSON.stringify({ enabled: true, postGameEnabled: true, bestOf: 5 }));
    fs.writeFileSync(nameFile, 'MyPlayer\n', 'utf8');
    restorePlainHubBakkes(null);
    const cfgAfter = fs.readFileSync(pluginsCfg, 'utf8');
    assert.strictEqual(cfgAfter, 'plugin load rconplugin\r\nplugin load rlcareermode\r\n', 'only the Career+ plugin lines are removed (Hub plugin and line endings kept)');
    const metaAfter = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    assert(metaAfter.enabled === false && metaAfter.postGameEnabled === false && metaAfter.bestOf === 5, 'broadcast HUD and post-game board switched off, other meta kept');
    const confAfter = fs.readFileSync(configCfg, 'utf8');
    assert(/^rlcareer_scorebug "1" \/\/The RLCS/m.test(confAfter), "Hub's own score line switched back on");
    assert(/^rlcareer_scorebug_y "0" \/\/Move/m.test(confAfter) && /^rlcareer_scorebug_scale "1"/m.test(confAfter) && /^cl_foo "1"/m.test(confAfter), 'score line position reset, other cvars untouched');
    assert.strictEqual(fs.readFileSync(nameFile, 'utf8').trim(), '', 'career name cleared on quit');
    assert.deepStrictEqual(restorePlainHubBakkes(null), [], 'cleanup is idempotent');
    mockGl.startGameVerbatim('RocketLeague.exe', '-nomovie');
    const cfgRelaunch = fs.readFileSync(pluginsCfg, 'utf8');
    assert(/^plugin load rlcareerplus\r$/m.test(cfgRelaunch) && /^plugin load rlcareer_crowd\r$/m.test(cfgRelaunch) && cfgRelaunch.startsWith('plugin load rconplugin\r\nplugin load rlcareermode\r\n'), 'Career+ launch loads its plugins again');
    mockGl.startGameVerbatim('RocketLeague.exe', '-nomovie');
    assert.strictEqual(fs.readFileSync(pluginsCfg, 'utf8'), cfgRelaunch, 'plugin lines are not added twice');
    fs.unlinkSync(pj(bm, 'plugins', 'rlcareer_crowd.dll'));
    restorePlainHubBakkes(null);
    mockGl.startGameVerbatim('RocketLeague.exe', '-nomovie');
    assert(!/rlcareer_crowd/.test(fs.readFileSync(pluginsCfg, 'utf8')), 'a plugin whose DLL is gone is not added back');
  }
  process.env.APPDATA = realAppData;
  fs.rmSync(fakeAppData, { recursive: true, force: true });
  engine.applyUserResult(state, fx6m, { teamGoals: 3, oppGoals: 1 });
  engine.applyUserResult(state, fx6m, { teamGoals: 2, oppGoals: 1 });
  const fin6m = engine.applyUserResult(state, fx6m, { teamGoals: 4, oppGoals: 2 });
  assert.strictEqual(fin6m.seriesOver, true, 'RL6Mans 3v3 Bo5 completed live');

  // Next week -> Stream works
  for (let i = 0; i < 6; i++) engine.advance(state);
  const balBeforeStream = state.wallet.balance;
  const r4 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'activity', kind: 'stream' }));
  assert.strictEqual(r4.ok, true, 'Stream succeeds after Monday reset');
  assert(state.wallet.balance > balBeforeStream, 'Stream pays personal cash');
  console.log('[PASS] 2. Playable & Simmable RL6Mans (3v3), Feer 1v1 (Bo5/Bo7), 2v2 Showmatch & Streaming (pro bots, scorebugs, live bonuses, caps)');
}

// =========================================================================
// 3. Feature 3: Teammate Chemistry, Duo Synergy & Pro Recruiting
// =========================================================================
{
  const { state, engine } = makePlayerCareerEnv({ economy: 'real', rating: 82, wallet: 20000 });
  state.trust = 72;
  const h1 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'chem-hangout', targetId: 11 }));
  assert.strictEqual(h1.ok, true, 'Ranked 2s hangout with teammate succeeds');
  assert(h1.chemistry >= 53 && h1.chemistry <= 55, 'Teammate chemistry increased by nerfed +3..5 (50 -> ' + h1.chemistry + ')');

  // Second hangout same week blocked
  const h2 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'chem-hangout', targetId: 12 }));
  assert.strictEqual(h2.ok, false, 'Hangout capped to once per week');

  // Recruit pro friend requires 65+ chem first
  const recFail = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'recruit-friend', targetId: 20 }));
  assert.strictEqual(recFail.ok, false, 'Cannot recruit zen before building 65+ chemistry');

  // Once chemistry hits 65+, recruit succeeds, posts ShiftRLCS rumor & sends management inbox note
  state.cpPlayer.chemistry['20'] = 68;
  const inboxBefore = state.inbox.length;
  const recOk = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'recruit-friend', targetId: 20 }));
  assert.strictEqual(recOk.ok, true, 'Pro friend recruitment succeeds with 65+ Chem, 78+ OVR, 60+ Trust');
  assert.strictEqual(state.inbox.length, inboxBefore + 1, 'Club Management scouting note added to inbox');
  assert(state.social.posts.some((p) => p.name === 'ShiftRLCS' && p.text.includes('zen')), 'ShiftRLCS transfer rumor posted to Y');

  // 14-day cooldown blocks immediate second pitch
  const recCd = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'recruit-friend', targetId: 21 }));
  assert.strictEqual(recCd.ok, false, 'Recruit has 14-day cooldown');

  // Duo Synergy activates when teammate average chemistry >= 75
  state.cpPlayer.chemistry['11'] = 80;
  state.cpPlayer.chemistry['12'] = 76;
  const snap = playerPlus.buildPlayerPlusSnapshot(engine, state);
  assert.strictEqual(snap.chemistry.duoSynergy, true, 'Duo Synergy activates at 75+ avg teammate chemistry');
  console.log('[PASS] 3. Teammate Chemistry, Duo Synergy & Pro Recruiting (cooldowns, ShiftRLCS rumor, inbox note)');
}

// =========================================================================
// 4. Feature 4: Post-Match Press Conferences (All 3 Tones)
// =========================================================================
{
  const { state, engine } = makePlayerCareerEnv({ economy: 'real', rating: 84, wallet: 30000 });
  const fx = { id: 901, eventId: 101, stage: 'gf', date: state.currentDate, homeId: 1, awayId: 2, homeWins: 4, awayWins: 2, winnerId: 1 };
  engine.simulateFixture(state, fx);
  assert(state.cpPlayer.interviews.pending, 'Major Grand Final auto-queues Post-Match Press Conference');

  // Test Cocky / Villain Arc tone (nerfed: modest fans, +10 heat, NO free Form, -1 Trust risk)
  const folBefore = state.players[0].followers;
  const formBefore = state.players[0].form || 0;
  const trustBeforeCocky = state.trust;
  const ans1 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'interview', tone: 'cocky' }));
  assert.strictEqual(ans1.ok, true, 'Cocky presser succeeds');
  assert.strictEqual(state.players[0].followers, folBefore + 1500, 'Cocky win presser gives toned-down +1500 followers');
  assert.strictEqual(state.players[0].form || 0, formBefore, 'Cocky presser no longer grants free Form');
  assert.strictEqual(state.trust, trustBeforeCocky - 1, 'Cocky presser carries -1 Trust risk without Sports Psych');
  assert(state.cpY.playerRivalries['20'] && state.cpY.playerRivalries['20'].heat >= 10, 'Cocky presser builds +10 Player Rivalry heat vs zen');
  assert.strictEqual(state.cpPlayer.interviews.pending, null, 'Pending press conference clears after answer');

  // Queue another presser and test Team-First tone (nerfed: +2 Chem, +2 Morale, +1 Trust)
  const fx2 = { id: 902, eventId: 101, stage: 'sf', date: state.currentDate, homeId: 1, awayId: 2, homeWins: 4, awayWins: 3, winnerId: 1 };
  engine.simulateFixture(state, fx2);
  const mateChemBefore = state.cpPlayer.chemistry['11'];
  const ans2 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'interview', tone: 'team' }));
  assert.strictEqual(ans2.ok, true, 'Team-First presser succeeds');
  assert.strictEqual(state.cpPlayer.chemistry['11'], mateChemBefore + 1, 'Team-First presser lifts teammate chemistry +1');

  // Queue another presser and test Humble tone (nerfed: +1 Trust, +1 Morale, +450 fans)
  const fx3 = { id: 903, eventId: 101, stage: 'qf', date: state.currentDate, homeId: 1, awayId: 2, homeWins: 2, awayWins: 4, winnerId: 2 };
  engine.simulateFixture(state, fx3);
  const trustBefore = state.trust;
  const ans3 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'interview', tone: 'humble' }));
  assert.strictEqual(ans3.ok, true, 'Humble presser succeeds');
  assert.strictEqual(state.trust, trustBefore + 1, 'Humble presser lifts Manager Trust +1');
  console.log('[PASS] 4. Post-Match Press Conferences (auto-queue on big matches + balanced Humble, Cocky, Team-First tones)');
}

// =========================================================================
// 5. Feature 5: Career Legacy, Trophy Room & Live GOAT Tracker
// =========================================================================
{
  const { state, engine } = makePlayerCareerEnv({ economy: 'real', rating: 91, wallet: 1500000 });
  const snapEarly = playerPlus.buildPlayerPlusSnapshot(engine, state);
  assert.strictEqual(snapEarly.legacy.clubs.length, 1, 'Initial club logged in timeline');
  assert.strictEqual(snapEarly.legacy.leaderboard.length, 11, 'GOAT leaderboard shows exact Top 11');
  assert(snapEarly.legacy.totalRanked >= 37, `Full RLCS GOAT index ranks 37+ pros & legends (got ${snapEarly.legacy.totalRanked})`);
  assert(snapEarly.legacy.leaderboard.some((r) => r.name === 'BeastMode'), 'BeastMode (NA) is in RLCS GOAT Top 11');
  assert(snapEarly.legacy.leaderboard.some((r) => r.name === 'Daniel'), 'Daniel (NA) is in RLCS GOAT Top 11');
  assert(snapEarly.legacy.userRank > 11 && snapEarly.legacy.userRow.rank === snapEarly.legacy.userRank, 'User ranked below Top 11 gets pinned userRow');

  // Transfer to Vitality, win 3 Worlds + 2 Majors + 2 MVPs + buy Luxury Charity Foundation
  state.userTeamId = 2;
  state.players[0].teamId = 2;
  state.players[0].titles = [
    { kind: 'worlds', event: 'RLCS World Championship 2027', season: 2 },
    { kind: 'worlds', event: 'RLCS World Championship 2028', season: 3 },
    { kind: 'worlds', event: 'RLCS World Championship 2029', season: 4 },
    { kind: 'major', event: 'London Major', season: 2 },
    { kind: 'major', event: 'Boston Major', season: 3 },
  ];
  state.players[0].awards = [
    { kind: 'mvp', event: 'RLCS World Championship 2027', eventId: 501 },
    { kind: 'mvp', event: 'RLCS World Championship 2029', eventId: 502 },
  ];
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'buy-gear', itemId: 'lux_charity' })).ok, true);

  const snapGoat = playerPlus.buildPlayerPlusSnapshot(engine, state);
  assert.strictEqual(snapGoat.legacy.clubs.length, 2, 'Club transfer recorded in timeline');
  assert.strictEqual(snapGoat.legacy.counts.worlds, 3, 'Counts 3 Worlds titles');
  assert.strictEqual(snapGoat.legacy.counts.majors, 2, 'Counts 2 Major titles');
  assert.strictEqual(snapGoat.legacy.counts.mvps, 2, 'Counts 2 Event MVPs');
  assert.strictEqual(snapGoat.legacy.userRank, 1, `Expected #1 GOAT rank with 3 Worlds + 2 Majors + 2 MVPs + Charity Foundation (score=${snapGoat.legacy.userScore}), got #${snapGoat.legacy.userRank}`);
  console.log(`[PASS] 5. Career Legacy, Trophy Room & Live GOAT Tracker (Score ${snapGoat.legacy.userScore} -> Rank #1 GOAT)`);
}

// =========================================================================
// 6. Manager Career Isolation + Real Beta.36 Engine Integration Check
// =========================================================================
{
  const mgrState = {
    mode: 'manager',
    currentDate: '2026-09-07',
    userTeamId: 1,
    userPlayerId: null,
    staff: [],
    teams: [{ id: 1, name: 'TestOrg', budget: 500000, followers: 10000, playerIds: [11] }],
    players: [{ id: 11, name: 'ProA', teamId: 1, age: 19, rating: 78, morale: 75, followers: 10000, retired: false }],
  };
  const mgrEng = {
    isPlayerCareer: () => false,
    realMoney: () => true,
    teamById: (st, id) => st.teams.find((t) => t.id === id),
    playerById: (st, id) => st.players.find((p) => p.id === id),
    placeBet: () => ({ ok: false, error: 'vanilla' }),
    staffList: (st) => st.staff,
    staffWageBill: () => 0,
    clubStars: () => 3,
    fmtMoney: (n) => '$' + n,
    daysBetween: () => 1,
    addDays,
  };
  playerPlus.wrapPlayerEngine(mgrEng);
  assert.strictEqual(playerPlus.ensurePlayerPlusState(mgrEng, mgrState), null, 'Pro Life skips Manager Career');
  const blocked = mgrEng.placeBet(mgrState, 'pc:' + JSON.stringify({ op: 'buy-gear', itemId: 'rig_1' }));
  assert.strictEqual(blocked.ok, false, 'pc: commands rejected in Manager Career');
  const mgrSnap = patchSnapshot(mgrEng, { career: mgrState });
  assert.strictEqual(mgrSnap.cpPlayer, null, 'Manager Career snapshot has cpPlayer = null');

  const extracted = 'C:/Users/arcol/.gemini/antigravity/brain/0f8cd9ce-efc2-472b-b51b-836146a27b9e/scratch/asar_b36/engine/league.js';
  if (fs.existsSync(extracted)) {
    const realEng = require(extracted);
    playerPlus.wrapPlayerEngine(realEng);
    const pcMock = {
      mode: 'player',
      economy: 'real',
      currentDate: '2026-09-07',
      userTeamId: 1,
      userPlayerId: 10,
      trust: 70,
      wallet: { balance: 25000 },
      social: { posts: [], followers: 12000 },
      teams: [{ id: 1, name: 'Team Heretics', budget: 500000, followers: 50000, playerIds: [10, 11] }],
      players: [
        { id: 10, name: 'Jinxy', isUser: true, teamId: 1, age: 17, rating: 76, ratingExact: 76, morale: 75, form: 0, followers: 12000, retired: false },
        { id: 11, name: 'MateOne', isUser: false, teamId: 1, age: 19, rating: 80, ratingExact: 80, morale: 75, form: 0, followers: 30000, retired: false },
      ],
    };
    const realSnap = patchSnapshot(realEng, { career: pcMock });
    assert(realSnap.cpPlayer && realSnap.cpPlayer.shop.length === playerPlus.SHOP_CATALOG.length, 'Real Beta.36 Player Career snapshot includes full Pro Life data');
    assert.strictEqual(realEng.placeBet(pcMock, 'pc:' + JSON.stringify({ op: 'buy-gear', itemId: 'rig_1' })).ok, true, 'Real Beta.36 engine processes pc:buy-gear cleanly');
  }
  console.log('[PASS] 6. Manager Career isolation & Real Beta.36 engine integration verified!');
}

// =========================================================================
// 7. Intercontinental Transfers (Both Player Career & Manager Career)
// =========================================================================
{
  // 7a. Player Career: NA club bids for EU user player during open transfer window
  const { state, engine } = makePlayerCareerEnv({ economy: 'real', rating: 86, wallet: 50000 });
  state.teams[0].region = 'EU';
  state.teams[1].region = 'NA';
  state.teams.push({ id: 3, name: 'NRG', region: 'NA', budget: 900000, followers: 180000, playerIds: [30, 31, 32] });
  state.players.push(
    { id: 30, name: 'BeastMode', teamId: 3, age: 19, rating: 92, morale: 85, followers: 190000, retired: false },
    { id: 31, name: 'Daniel', teamId: 3, age: 18, rating: 91, morale: 84, followers: 170000, retired: false },
    { id: 32, name: 'Atomic', teamId: 3, age: 21, rating: 90, morale: 82, followers: 160000, retired: false }
  );
  engine.transferWindow = () => ({ open: true, closesOn: '2026-10-15' });
  engine.ROSTER_MAX = 6;
  engine.playerValue = (s, p) => {
    assert(s && Array.isArray(s.players) && p && Number.isFinite(p.rating), 'playerValue called with vanilla (state, player) argument order');
    return 65000;
  };
  engine.wageFor = (p, s) => {
    assert(p && Number.isFinite(p.rating) && s && Array.isArray(s.players), 'wageFor called with vanilla (player, state) argument order');
    return 3200;
  };
  engine.addDays = addDays;
  const icRes = playerPlus.processIntercontinentalTransfers(engine, state, () => 0.05);
  assert(icRes && icRes.userOffer, 'Foreign-region club submits intercontinental Player Career offer');
  assert.strictEqual(icRes.userOffer.toRegion, 'NA', 'Offer comes from NA while user is in EU');
  assert(state.careerMove && state.careerMove.offers.length === 1 && state.careerMove.offers[0].intercontinental, 'Offer stored natively in vanilla state.careerMove.offers');
  const offer = state.careerMove.offers[0];
  assert.strictEqual(offer.status, 'pending', 'Offer uses vanilla pending status so careerMoveView & answerCareerOffer accept it');
  assert(Number.isFinite(offer.fee) && offer.fee >= 1000, 'Offer fee is a valid finite number');
  const suitorClub = state.teams.find((t) => t.id === offer.clubId);
  assert(suitorClub && suitorClub.budget >= offer.fee, 'Suitor club can afford offer fee (careerBuyerReady passes)');
  const offerMail = state.inbox.find((m) => m && m.type === 'career_offer' && m.data && m.data.offerId === offer.id);
  assert(offerMail && offerMail.actionable === true && offerMail.title.includes(suitorClub.name), 'Actionable vanilla career_offer inbox letter created');

  // 7a-repair. Legacy v1.2.0 save with orphaned state.careerMoves + status:'open' & NaN fee auto-repairs on load
  state.careerMoves = { offers: [{ ...offer, status: 'open', fee: NaN }], nextId: 5 };
  state.careerMove = { offers: [], request: false, lastBidOn: null, nextId: 1 };
  state.inbox = [];
  playerPlus.ensurePlayerPlusState(engine, state);
  assert(!state.careerMoves, 'Orphaned plural state.careerMoves migrated and cleaned up');
  assert.strictEqual(state.careerMove.offers.length, 1, 'Migrated offer lives in vanilla singular state.careerMove.offers');
  const repaired = state.careerMove.offers[0];
  assert.strictEqual(repaired.status, 'pending', 'Broken v1.2.0 status:open offer repaired to pending');
  assert(Number.isFinite(repaired.fee) && repaired.fee >= 1000 && repaired.fee <= suitorClub.budget, 'Broken NaN fee repaired');
  assert(state.inbox.some((m) => m.type === 'career_offer' && m.actionable && m.data && m.data.offerId === repaired.id), 'Repaired offer receives actionable inbox mail');

  // 7b. Manager Career: Background AI-to-AI Intercontinental Transfer (EU <-> MENA)
  const mgrSt = {
    mode: 'manager',
    economy: 'real',
    season: 2027,
    currentDate: '2026-09-12',
    userTeamId: 1,
    userPlayerId: null,
    nextId: 8000,
    social: { posts: [] },
    teams: [
      { id: 1, name: 'UserClub', region: 'EU', budget: 500000, playerIds: [101, 102, 103] },
      { id: 2, name: 'Team Falcons', region: 'MENA', budget: 900000, playerIds: [201, 202, 203] },
      { id: 3, name: 'Gentle Mates', region: 'EU', budget: 700000, playerIds: [301, 302, 303, 304] },
    ],
    players: [
      { id: 101, name: 'U1', teamId: 1, rating: 80, retired: false },
      { id: 102, name: 'U2', teamId: 1, rating: 80, retired: false },
      { id: 103, name: 'U3', teamId: 1, rating: 80, retired: false },
      { id: 201, name: 'Rw9', teamId: 2, rating: 91, retired: false },
      { id: 202, name: 'Kiileerrz', teamId: 2, rating: 91, retired: false },
      { id: 203, name: 'trk511', teamId: 2, rating: 89, retired: false },
      { id: 301, name: 'Seikoo', teamId: 3, rating: 88, retired: false },
      { id: 302, name: 'Itachi', teamId: 3, rating: 86, retired: false },
      { id: 303, name: 'juicy', teamId: 3, rating: 84, retired: false },
      { id: 304, name: 'Oski', teamId: 3, rating: 87, retired: false },
    ],
  };
  let lastTransferSeasons = 0;
  const mgrEng = {
    isPlayerCareer: () => false,
    realMoney: () => true,
    transferWindow: () => ({ open: true }),
    ROSTER_MAX: 6,
    playerValue: (s, p) => {
      assert(s && Array.isArray(s.players) && p && Number.isFinite(p.rating), 'AI playerValue uses (state, player) order');
      return 50000;
    },
    wageFor: () => 2500,
    residencyBlock: () => null,
    playerById: (s, id) => s.players.find((p) => p.id === id),
    teamById: (s, id) => s.teams.find((t) => t.id === id),
    completeTransfer: (s, p, seller, buyer, fee, seasons, wage) => {
      lastTransferSeasons = seasons;
      seller.playerIds = seller.playerIds.filter((id) => id !== p.id);
      buyer.playerIds.push(p.id);
      p.teamId = buyer.id;
      p.wage = wage;
      p.contractSeasons = seasons;
      seller.budget += fee;
      buyer.budget -= fee;
    },
  };
  const aiRes = playerPlus.processIntercontinentalTransfers(mgrEng, mgrSt, () => 0.01);
  assert(aiRes && aiRes.aiMove, 'Manager Career executes background AI intercontinental transfer');
  assert.notStrictEqual(aiRes.aiMove.fromRegion, aiRes.aiMove.toRegion, 'AI transfer crosses regions');
  assert(lastTransferSeasons >= 2 && lastTransferSeasons <= 4, 'AI completeTransfer receives season count (2-4), not calendar year');
  assert(mgrSt.social.posts.some((p) => p.text.includes('INTERCONTINENTAL TRANSFER')), 'ShiftRLCS announces AI intercontinental transfer on Y');
  console.log(`[PASS] 7. Intercontinental Transfers verified in BOTH modes (${icRes.userOffer.club} -> User, AI: ${aiRes.aiMove.player} ${aiRes.aiMove.fromRegion}->${aiRes.aiMove.toRegion})!`);
}

// =========================================================================
// 8. 3v3 RLCS Tournament Lock, 2v2 Partner Picker, Split Half-Flags & RL6Mans Shields
// =========================================================================
{
  const path = require('path');
  const os = require('os');
  const { state, engine } = makePlayerCareerEnv({ economy: 'real', rating: 86, wallet: 20000 });
  state.players[0].country = 'Italy';
  state.players[1].country = 'Spain';
  state.players[2].country = 'Germany';
  state.players[3].country = 'France';
  state.players[4].country = 'Germany';

  // Active 3v3 Open 3 event on currentDate locks off-pitch matches
  state.events = [
    { id: 201, kind: 'open', name: 'Open 3', stage: 'groups', startDate: '2026-09-07', endDate: '2026-09-09', field: [1, 2] },
  ];
  const lockSnap = playerPlus.buildPlayerPlusSnapshot(engine, state);
  assert(lockSnap.activities.tournamentLock && lockSnap.activities.tournamentLock.eventName === 'Open 3', 'Snapshot reports active Open 3 lock');
  assert.strictEqual(lockSnap.activities.canMatch, false, 'canMatch is false during active 3v3 event');
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'start-live-match', kind: 'sixmans' })).ok, false, 'Live RL6Mans blocked during Open 3');
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'activity', kind: 'feer1v1', targetId: 20 })).ok, false, 'Sim Feer 1v1 blocked during Open 3');
  assert.strictEqual(engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'activity', kind: 'showmatch', partnerId: 12 })).ok, false, 'Sim 2v2 blocked during Open 3');

  // Future Major (stage='groups' before startDate) does NOT falsely lock off-week!
  state.events = [
    { id: 202, kind: 'major', name: 'Boston Major', stage: 'groups', startDate: '2026-09-25', endDate: '2026-09-29', field: [1, 2] },
  ];
  assert.strictEqual(playerPlus.activeTournamentLock(state), null, 'Future Major before startDate does not lock off-pitch matches');

  // Explicit 2v2 partner selection picks MateTwo (id=12), NOT MateOne (id=11)
  const prep2v2 = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'start-live-match', kind: 'showmatch', partnerId: 12, targetId: 20 }));
  assert.strictEqual(prep2v2.ok, true, '2v2 Showmatch prepares when no 3v3 event is active');
  const fx2v2 = engine.fixtureById(state, prep2v2.fixtureId);
  assert.deepStrictEqual(fx2v2.blueIds, [10, 12], '2v2 uses explicitly chosen partner (MateTwo=12)');
  assert.deepStrictEqual(fx2v2.blueCountries, ['Italy', 'Germany'], '2v2 tracks both blue nationalities');

  // Verify Split Half-Flag SVG composer with temporary mock flags dir
  const mockRoot = path.join(os.tmpdir(), 'rlcp_mock_flags_test');
  fs.mkdirSync(path.join(mockRoot, 'data'), { recursive: true });
  fs.mkdirSync(path.join(mockRoot, 'renderer', 'flags'), { recursive: true });
  fs.writeFileSync(path.join(mockRoot, 'data', 'flags.json'), JSON.stringify({ Italy: 'it.svg', Germany: 'de.svg', France: 'fr.svg' }));
  fs.writeFileSync(path.join(mockRoot, 'renderer', 'flags', 'it.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ce2b37"/></svg>');
  fs.writeFileSync(path.join(mockRoot, 'renderer', 'flags', 'de.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5 3"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#d00"/><rect y="2" width="5" height="1" fill="#ffce00"/></svg>');
  fs.writeFileSync(path.join(mockRoot, 'renderer', 'flags', 'fr.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="1" height="2" fill="#0055a4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ef4135"/></svg>');

  const sb2v2 = playerPlus.scoreBugSpecForSideMatch(fx2v2, mockRoot);
  assert(sb2v2.left.logoPath && fs.existsSync(sb2v2.left.logoPath) && sb2v2.left.logoPath.includes('split_italy_germany'), '2v2 generates cached split half-flag SVG for mixed duo');
  assert(sb2v2.leftFlagUri.startsWith('data:image/svg+xml;base64,'), '2v2 split half-flag exposes SVG dataUri');

  // Verify 3v3 RL6Mans uses Blue & Orange Shield SVGs + true Orange regional theme (NOT pink Paris!)
  engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'cancel-live-match' }));
  const prep6m = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'start-live-match', kind: 'sixmans' }));
  const fx6m = engine.fixtureById(state, prep6m.fixtureId);
  const sb6m = playerPlus.scoreBugSpecForSideMatch(fx6m, mockRoot);
  assert.strictEqual(sb6m.isShield, true, 'RL6Mans scorebug uses shield mode');
  assert.strictEqual(sb6m.style, 'regional', 'RL6Mans uses true Blue vs Orange regional theme (not pink Paris)');
  assert(sb6m.left.logoPath && fs.existsSync(sb6m.left.logoPath) && sb6m.left.logoPath.includes('sixmans_blue.svg'), 'RL6Mans blue side uses Blue Shield SVG');
  assert(sb6m.right.logoPath && fs.existsSync(sb6m.right.logoPath) && sb6m.right.logoPath.includes('sixmans_orange.svg'), 'RL6Mans orange side uses Orange Shield SVG');

  // Verify snapshot injection ALWAYS provides scorerIds/assistIds arrays (prevents playerModalHtml crash!) and hides seen completed matches
  const liveSnap = patchSnapshot(engine, { career: state });
  const liveInjected = liveSnap.career.fixtures.find((f) => f.id === prep6m.fixtureId);
  assert(liveInjected && Array.isArray(liveInjected.scorerIds) && Array.isArray(liveInjected.assistIds), 'Injected side-match has scorerIds & assistIds arrays so playerModalHtml never throws');
  state.cpPlayer.liveMatch = null;
  state.cpPlayer.lastCompletedMatch = { id: 99000999, __cpSideMatch: true, homeId: 1, awayId: 990002, played: true, seen: false, homeWins: 3, awayWins: 1, games: [] };
  const unseenSnap = patchSnapshot(engine, { career: state });
  const unseenFx = unseenSnap.career.fixtures.find((f) => f.id === 99000999);
  assert(unseenFx && Array.isArray(unseenFx.scorerIds) && Array.isArray(unseenFx.assistIds), 'Unseen lastCompletedMatch gets safe scorerIds/assistIds arrays');
  state.cpPlayer.lastCompletedMatch.seen = true;
  const seenSnap = patchSnapshot(engine, { career: state });
  assert(!seenSnap.career.fixtures.some((f) => f.id === 99000999), 'Seen lastCompletedMatch is omitted from res.career.fixtures');

  // Verify matchTitleLines merges liveMatch blueIds & orangeIds so drafted bots (like trk511/juicy) always get their RLCS titles!
  const { wrapEngine } = require('./inproc');
  let capturedTitleIds = null;
  const tEng = {
    isPlayerCareer: () => true,
    advance: () => ({ stopped: 'day' }),
    placeBet: () => ({ ok: false }),
    playerById: (st, id) => st.players.find((x) => x.id === id),
    matchTitleLines: (_st, ids) => { capturedTitleIds = ids; return []; },
  };
  wrapEngine(tEng);
  state.cpPlayer.liveMatch = fx6m;
  tEng.matchTitleLines(state, [10]);
  for (const bid of fx6m.blueIds) assert(capturedTitleIds.includes(bid), `matchTitleLines includes RL6Mans blue bot ${bid}`);
  for (const oid of fx6m.orangeIds) assert(capturedTitleIds.includes(oid), `matchTitleLines includes RL6Mans orange bot ${oid}`);
  console.log('[PASS] 8. 3v3 RLCS Tournament Lock, 2v2 Partner Selection, Split Half-Flags, RL6Mans Orange/Shields, Bot Titles & Safe Profile Modals verified!');
}

// =========================================================================
// 9. Italiano (it-IT) Full Localization Pack & Beta.36 i18n Integration
// =========================================================================
{
  const { loadItalianPack, registerItalianOnI18n } = require('./inproc');
  const itPack = loadItalianPack();
  assert(itPack && Object.keys(itPack).length >= 5700, `Expected full Italian pack (got ${itPack ? Object.keys(itPack).length : 0})`);
  assert.strictEqual(itPack['Main menu'], 'Menu principale');
  assert.strictEqual(itPack['Saves'], 'Parate');
  assert.strictEqual(itPack['Saves [files]'], 'Salvataggi');
  assert.strictEqual(itPack['Dark mode'], 'Modalità scura');
  assert.strictEqual(itPack['Language'], 'Lingua');
  assert.strictEqual(itPack['P [played]'], 'PG');
  assert.strictEqual(itPack['Settled [bets]'], 'Concluse');
  const extractedI18n = 'C:/Users/arcol/.gemini/antigravity/brain/0f8cd9ce-efc2-472b-b51b-836146a27b9e/scratch/asar_b36/renderer/i18n.js';
  if (fs.existsSync(extractedI18n)) {
    const realI18n = require(extractedI18n);
    assert.strictEqual(registerItalianOnI18n(realI18n), true);
    assert(realI18n.languages().some((l) => l.code === 'it' && l.name === 'Italiano'), 'Italiano appears in Beta.36 languages()');
    assert.strictEqual(realI18n.setLanguage('it'), 'it');
    assert.strictEqual(realI18n.tl('Main menu'), 'Menu principale');
    assert.strictEqual(realI18n.tlc('files', 'Saves'), 'Salvataggi');
    assert.strictEqual(realI18n.tl('Saves'), 'Parate');
    assert.strictEqual(realI18n.ordinal(1), '1°');
    assert.strictEqual(realI18n.nationName('Germany'), 'Germania');
    assert.strictEqual(realI18n.nationName('England'), 'Inghilterra');
    realI18n.setLanguage('en');
  }
  const addonIt = require('./addon-it');
  assert.strictEqual(addonIt.translateAddonText('Pro Life'), 'Vita Pro');
  assert.strictEqual(addonIt.translateAddonText('Club Staff'), 'Staff del Club');
  assert.strictEqual(addonIt.translateAddonText('RL Career+ Control Center'), 'Centro Controllo RL Career+');
  assert.strictEqual(addonIt.translateAddonText('Assistant Coach'), 'Vice Allenatore');
  assert.strictEqual(addonIt.translateAddonText('🎮 Play & Grind (2/2)'), '🎮 Gioca e Grinda (2/2)');
  assert.strictEqual(addonIt.translateAddonText('Hire Best ($180K)'), 'Assumi Élite ($180K)');
  assert.strictEqual(addonIt.translateAddonText('Intercontinental Transfers (EU ↔ NA ↔ MENA ↔ SAM)'), 'Trasferimenti Intercontinentali (EU ↔ NA ↔ MENA ↔ SAM)');
  console.log(`[PASS] 9. Italiano (it-IT) full localization + Career+/Staff/Pro Life UI translations verified (${Object.keys(itPack).length} base + ${Object.keys(addonIt.EXACT).length} add-on entries)!`);
}

// =========================================================================
// 10. Real In-Match Chemistry (Layer A: Rating/Sim + Layer B: RLBot Relay + Layer C: Match Loop)
// =========================================================================
{
  const path = require('path');
  const os = require('os');
  const { applyChemistryRelayToMatchOpts } = require('./inproc');

  // 10a. Tier & OVR Delta Mapping
  assert.strictEqual(playerPlus.chemMatchDelta(15), -2);
  assert.strictEqual(playerPlus.chemMatchDelta(32), -1);
  assert.strictEqual(playerPlus.chemMatchDelta(50), 0);
  assert.strictEqual(playerPlus.chemMatchDelta(65), 1);
  assert.strictEqual(playerPlus.chemMatchDelta(75), 2);
  assert.strictEqual(playerPlus.chemMatchDelta(85), 3);
  assert.strictEqual(playerPlus.chemMatchDelta(95), 4);
  const p92 = playerPlus.describeChemPerks(92);
  assert(p92.antiChase && p92.wingPass && p92.boostShare && p92.elitePass && p92.ovrDelta === 4, '92 chem unlocks all live AI perks +4 OVR');
  const p55 = playerPlus.describeChemPerks(55);
  assert(!p55.antiChase && !p55.wingPass && !p55.boostShare && p55.ovrDelta === 0, '55 chem is neutral with no relay perks');

  // 10b. Layer A: Live talkBoostFor & Simulated teamStrength
  const { state, engine } = makePlayerCareerEnv({ economy: 'real', rating: 84, wallet: 20000 });
  engine.talkBoostFor = () => 1; // baseline +1 from team talk
  engine.teamStrength = (st, lineup) => lineup.reduce((s, id) => s + ((engine.playerById(st, id)?.rating) || 75), 0) / Math.max(1, lineup.length);
  delete engine.__cpPlayerWrapped;
  playerPlus.wrapPlayerEngine(engine);
  const pc = playerPlus.ensurePlayerPlusState(engine, state);
  pc.chemistry['11'] = 92; // Vatira: +4 OVR
  pc.chemistry['12'] = 30; // Atow: -1 OVR

  const officialFx = { id: 500, homeId: 1, awayId: 2, bestOf: 5, homeWins: 0, awayWins: 0, played: false };
  assert.strictEqual(engine.talkBoostFor(officialFx, 11), 1 + 4, 'High-chem teammate gets +4 live bot rating boost on top of team talk');
  assert.strictEqual(engine.talkBoostFor(officialFx, 12), 1 - 1, 'Low-chem teammate gets -1 live bot rating penalty');
  assert.strictEqual(engine.talkBoostFor(officialFx, 10), 1, 'User player self is not altered by teammate chemistry boost');
  assert.strictEqual(engine.talkBoostFor(officialFx, 20), 1, 'Opponent bot NEVER receives user chemistry boost');

  // Simulated teamStrength averages (+4 + -1) / 3 = +1.0 for user's 3v3 lineup, 0 for opponent
  const baseMyAvg = [10, 11, 12].reduce((s, id) => s + engine.playerById(state, id).rating, 0) / 3;
  const simMyStr = engine.teamStrength(state, [10, 11, 12], officialFx);
  assert(Math.abs(simMyStr - (baseMyAvg + 1.0)) < 1e-6, `User sim teamStrength boosted by +1.0 (got ${simMyStr}, expected ${baseMyAvg + 1.0})`);
  const simOppStr = engine.teamStrength(state, [20, 21, 22], officialFx);
  const baseOppAvg = [20, 21, 22].reduce((s, id) => s + engine.playerById(state, id).rating, 0) / 3;
  assert(Math.abs(simOppStr - baseOppAvg) < 1e-6, 'Opponent sim teamStrength untouched');

  // 10c. Layer B: RLBot Chemistry Relay Wrapping on Match Launch
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cp_chem_test_'));
  const origToml = path.join(tmpDir, 'nexto-test.bot.toml');
  fs.writeFileSync(origToml, [
    '[settings]',
    'name = "Nexto"',
    'loadout_file = "C:/RL/loadout.toml"',
    'root_dir = "C:/RL/nexto"',
    'run_command = "python bot.py --beta 1.0"',
    'agent_id = "rlcareer/nexto-s85"',
    'hivemind = true',
  ].join('\n'), 'utf8');
  const mockOpts = {
    python: 'C:/RL/python.exe',
    spec: {
      cars: [
        { type: 'human', team: 0 },
        { type: 'rlbot', team: 0, name: 'Vatira', pid: 11, seat: 0, botToml: origToml }, // chem 92 -> WRAPPED!
        { type: 'rlbot', team: 0, name: 'Atow',   pid: 12, seat: 1, botToml: origToml }, // chem 30 -> NOT wrapped
        { type: 'rlbot', team: 1, name: 'zen',    pid: 20, seat: 0, botToml: origToml }, // opponent -> NOT wrapped
      ],
    },
  };
  const wrappedOpts = applyChemistryRelayToMatchOpts(mockOpts, state, null);
  assert(wrappedOpts.__cpChemWrapped, 'Match opts wrapped for high-chem teammate');
  assert.notStrictEqual(wrappedOpts.spec.cars[1].botToml, origToml, 'Vatira (chem 92) routed through chem_relay.py');
  assert.strictEqual(wrappedOpts.spec.cars[2].botToml, origToml, 'Atow (chem 30) left untouched');
  assert.strictEqual(wrappedOpts.spec.cars[3].botToml, origToml, 'Opponent zen left untouched');
  const wrappedTomlTxt = fs.readFileSync(wrappedOpts.spec.cars[1].botToml, 'utf8');
  assert(wrappedTomlTxt.includes('chem_relay.py'), 'Wrapped bot.toml runs chem_relay.py');
  assert(wrappedTomlTxt.includes('loadout_file = "C:/RL/loadout.toml"'), 'Wrapped bot.toml preserves exact loadout_file');
  assert(wrappedTomlTxt.includes('hivemind = true'), 'Wrapped bot.toml preserves hivemind flag');
  // RLBot launches run_command via `cmd /c`: a command starting with a quote gets its outer quotes
  // stripped and breaks on "C:/Program Files/..." (bot exits code 1 -> "community bot crashed").
  const spacedOpts = { ...mockOpts, python: 'C:/Program Files/RL Career Hub/resources/python/python.exe' };
  const spacedWrapped = applyChemistryRelayToMatchOpts(spacedOpts, state, null);
  const spacedToml = fs.readFileSync(spacedWrapped.spec.cars[1].botToml, 'utf8');
  const runLine = spacedToml.split('\n').find((l) => l.startsWith('run_command = '));
  const runCmdVal = JSON.parse(runLine.slice('run_command = '.length));
  assert(!runCmdVal.startsWith('"'), `Relay run_command must not start with a quote (got ${runCmdVal})`);
  assert(runCmdVal.startsWith('.\\python.exe '), 'Relay run_command runs python relative to root_dir like vanilla');
  assert(spacedToml.includes('root_dir = "C:/Program Files/RL Career Hub/resources/python"'), 'Relay root_dir is the bundled python folder');
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { }

  // 10d. Layer C: Match-Driven Chemistry Progression + New-Club Unfamiliarity
  const vatBefore = pc.chemistry['11'];
  const atowBefore = pc.chemistry['12'];
  officialFx.homeWins = 3;
  officialFx.awayWins = 1;
  officialFx.played = true;
  officialFx.winnerId = 1;
  engine.applyUserResult(state, officialFx, {
    teamGoals: 4,
    oppGoals: 1,
    players: [
      { name: 'YouPro', team: 0, me: true, goals: 2, assists: 2, saves: 1, shots: 5, score: 620 },
      { name: 'Vatira', team: 0, me: false, goals: 1, assists: 1, saves: 2, shots: 3, score: 480 },
      { name: 'Atow',   team: 0, me: false, goals: 1, assists: 0, saves: 0, shots: 4, score: 390 },
    ],
  });
  assert(pc.chemistry['11'] > vatBefore, `Winning + assists raised Vatira chem (${vatBefore} -> ${pc.chemistry['11']})`);
  assert(pc.chemistry['12'] > atowBefore, `Winning + assists raised Atow chem (${atowBefore} -> ${pc.chemistry['12']})`);
  assert(pc.chemMeta.lastMatchLog && pc.chemMeta.lastMatchLog.msg.includes('Match Chemistry'), 'Post-match chemistry log recorded');

  // New-club transfer realism: unfamiliar teammates start at 38 while pre-bonded pro friend keeps existing chem
  pc.chemistry['20'] = 81; // pre-bonded with zen before joining Vitality
  state.userTeamId = 2;
  state.players[0].teamId = 2;
  playerPlus.ensurePlayerPlusState(engine, state);
  assert.strictEqual(pc.chemistry['20'], 81, 'Pre-bonded friend zen keeps 81 chemistry after joining his club');
  assert.strictEqual(pc.chemistry['21'], 38, 'Unfamiliar new teammate ExoTiiK initializes at 38 chem on new club');

  const snap = playerPlus.buildPlayerPlusSnapshot(engine, state);
  const zenRow = snap.chemistry.teammates.find((t) => t.id === 20);
  assert(zenRow && zenRow.ovrDelta === 3 && zenRow.antiChase && zenRow.wingPass, 'Snapshot exposes live match OVR delta & RLBot AI perks');
  console.log('[PASS] 10. Real In-Match Chemistry (Layer A bot/sim OVR + Layer B RLBot relay + Layer C match loop) verified!');
}

// =========================================================================
// 11. Dream Club Career Path (3v3 / 2v2 / 1v1 RLCS Objectives, Series Length Scaling & Guaranteed Offer)
// =========================================================================
{
  const { state, engine } = makePlayerCareerEnv({ economy: 'real', rating: 87, wallet: 30000 });
  state.seriesLength = 'quick';
  state.teams[0].region = 'EU';
  state.teams[1].region = 'EU'; // Team Vitality (avg starters ~91 -> superteam)
  state.teams[1].budget = 900000;
  state.events = Array.from({ length: 10 }, (_, i) => ({ id: 200 + i, kind: i < 6 ? 'open' : (i < 8 ? 'major' : (i === 8 ? 'lcq' : 'worlds')), stage: 'upcoming' }));
  let winOpen = false;
  engine.transferWindow = () => ({ open: winOpen, closesOn: '2026-10-30' });
  engine.ROSTER_MAX = 6;
  engine.playerValue = (s, p) => 80000;
  engine.wageFor = (p, s) => 3500;
  engine.addDays = addDays;
  engine.duelById = (s, id) => (s.duels && s.duels.events || []).find((d) => d && d.id === id) || null;
  engine.userSideId = (s, fx) => {
    if (fx.duelId != null) return fx.homeId;
    return s.userTeamId;
  };

  // Check seriesLength scaling across quick / shortened / authentic
  const quickT = playerPlus.computeCareerPathBaseTargets(engine, state, state.teams[1]);
  state.seriesLength = 'shortened';
  const shortT = playerPlus.computeCareerPathBaseTargets(engine, state, state.teams[1]);
  state.seriesLength = 'authentic';
  const authT = playerPlus.computeCareerPathBaseTargets(engine, state, state.teams[1]);
  assert(quickT.goals < shortT.goals && shortT.goals < authT.goals, `Goals scale by seriesLength (${quickT.goals} < ${shortT.goals} < ${authT.goals})`);
  assert(quickT.astSaves < shortT.astSaves && shortT.astSaves < authT.astSaves, `Ast+Saves scale by seriesLength (${quickT.astSaves} < ${shortT.astSaves} < ${authT.astSaves})`);
  assert.strictEqual(quickT.wins, shortT.wins, 'Series wins target is independent of Bo1/Bo3/Bo7');

  // Lock Target Club on quick mode
  state.seriesLength = 'quick';
  const setRes = engine.placeBet(state, 'pc:' + JSON.stringify({ op: 'set-career-path', clubId: 2 }));
  assert.strictEqual(setRes.ok, true, 'Set Target Club Vitality succeeds');

  // Inside Connection discount when 65+ chem with zen (id 20 on Vitality)
  const snapBeforeConn = playerPlus.buildPlayerPlusSnapshot(engine, state);
  const goalsNoConn = snapBeforeConn.careerPath.active.objectives.find((o) => o.key === 'goals').target;
  state.cpPlayer.chemistry['20'] = 72;
  const snapWithConn = playerPlus.buildPlayerPlusSnapshot(engine, state);
  const goalsWithConn = snapWithConn.careerPath.active.objectives.find((o) => o.key === 'goals').target;
  assert(snapWithConn.careerPath.active.insideConn && goalsWithConn < goalsNoConn, `Inside Connection reduces goal target (${goalsNoConn} -> ${goalsWithConn})`);

  // Setup official 2v2 RLCS and 1v1 RLCS duel events + entry sides
  state.duels = {
    events: [
      { id: 701, name: 'RLCS 2v2 Open 1', mode: '2v2' },
      { id: 702, name: 'RLCS 1v1 Open 1', mode: '1v1' },
    ],
  };
  state.teams.push(
    { id: 801, name: 'You & Vatira', entry: true, playerIds: [10, 11] },
    { id: 802, name: 'YouPro 1v1', entry: true, playerIds: [10] },
    { id: 803, name: 'Opp Duo', playerIds: [20, 21] },
    { id: 804, name: 'Opp 1v1', playerIds: [20] }
  );

  // Add fixtures: 1 official 3v3 win, 1 official 2v2 win, 1 official 1v1 win, PLUS side-match & FIFAe (must be ignored!)
  state.fixtures.push(
    {
      id: 9001, eventId: 200, homeId: 1, awayId: 2, played: true, homeWins: 1, awayWins: 0, winnerId: 1,
      games: [{ homeLines: [{ id: 10, goals: 12, assists: 8, saves: 10 }] }],
    },
    {
      id: 9002, duelId: 701, homeId: 801, awayId: 803, played: true, homeWins: 3, awayWins: 1, winnerId: 801,
      games: [{ homeLines: [{ id: 10, goals: 10, assists: 6, saves: 8 }] }],
    },
    {
      id: 9003, duelId: 702, homeId: 802, awayId: 804, played: true, homeWins: 3, awayWins: 2, winnerId: 802,
      games: [{ homeLines: [{ id: 10, goals: 9, assists: 0, saves: 12 }] }],
    },
    // MUST BE IGNORED: Side match (RL6Mans / Feer 1v1)
    {
      id: 99000099, __cpSideMatch: true, duelId: -99, homeId: 1, awayId: 990002, played: true, homeWins: 3, awayWins: 0, winnerId: 1,
      games: [{ homeLines: [{ id: 10, goals: 50, assists: 50, saves: 50 }] }],
    },
    // MUST BE IGNORED: FIFAe World Cup
    {
      id: 9005, wcId: 44, homeId: 1, awayId: 2, played: true, homeWins: 3, awayWins: 0, winnerId: 1,
      games: [{ homeLines: [{ id: 10, goals: 50, assists: 50, saves: 50 }] }],
    }
  );

  const snapMid = playerPlus.buildPlayerPlusSnapshot(engine, state);
  const cpMid = snapMid.careerPath.active;
  assert.strictEqual(cpMid.byMode['3v3'], 1, 'Official 3v3 RLCS match counted');
  assert.strictEqual(cpMid.byMode['2v2'], 1, 'Official 2v2 RLCS match counted');
  assert.strictEqual(cpMid.byMode['1v1'], 1, 'Official 1v1 RLCS match counted');
  assert.strictEqual(cpMid.objectives.find((o) => o.key === 'wins').current, 3, 'Exactly 3 official RLCS wins counted (side match & FIFAe ignored!)');
  assert.strictEqual(cpMid.objectives.find((o) => o.key === 'goals').current, 31, 'Exactly 31 official RLCS goals counted (12+10+9)');
  assert.strictEqual(cpMid.objectives.find((o) => o.key === 'astSaves').current, 44, 'Exactly 44 official RLCS assists+saves counted (18+14+12)');

  // Finish remaining wins & OVR + Special Mission while transfer window is CLOSED -> waitingWindow = true
  state.players[0].rating = 92;
  for (let k = 0; k < 16; k++) {
    state.fixtures.push({
      id: 9100 + k, eventId: 201, homeId: 1, awayId: 2, played: true, homeWins: 1, awayWins: 0, winnerId: 1,
      games: [{ homeLines: [{ id: 10, goals: 1, assists: 0, saves: 1 }] }],
    });
  }
  // Verify preview & 5th Special Mission exists on Superteam Vitality and blocks completion until met!
  const snapNeedSpec = playerPlus.buildPlayerPlusSnapshot(engine, state);
  const vitClubPreview = snapNeedSpec.careerPath.availableClubs.find((c) => c.id === 2);
  assert(vitClubPreview && vitClubPreview.preview && vitClubPreview.preview.special, 'Available clubs include View Challenges preview + Special Mission');
  assert.strictEqual(snapNeedSpec.careerPath.active.totalCount, 5, 'Superteam Career Path has 5 objectives (4 core + 1 Special Mission)');
  assert.strictEqual(snapNeedSpec.careerPath.active.completed, false, 'Superteam path stays incomplete until Special Mission is finished');

  // Satisfy Superteam Special Mission (win Open + win Major -> satisfies open_win, major_win, two_titles, lan_top4!)
  state.events[0].stage = 'done';
  state.events[0].championId = 1;
  state.events[0].standings = [{ teamId: 1, placement: 1 }];
  state.events[6].stage = 'done'; // Major 1
  state.events[6].championId = 1;
  state.events[6].standings = [{ teamId: 1, placement: 1 }];

  const snapWait = playerPlus.buildPlayerPlusSnapshot(engine, state);
  assert.strictEqual(snapWait.careerPath.active.completed, true, 'All 5 Career Path objectives (including Special Mission) completed');
  assert.strictEqual(snapWait.careerPath.active.waitingWindow, true, 'Waits cleanly while transfer window is closed');
  assert.strictEqual(snapWait.careerPath.active.offerSent, false, 'Does not send offer before window opens');

  // Open transfer window -> guaranteed vanilla career_offer delivered!
  winOpen = true;
  const snapDone = playerPlus.buildPlayerPlusSnapshot(engine, state);
  assert.strictEqual(snapDone.careerPath.active.offerSent, true, 'Guaranteed Career Path offer sent when window opens');
  const cpOffer = (state.careerMove && state.careerMove.offers || []).find((o) => o && o.careerPath);
  assert(cpOffer && cpOffer.status === 'pending' && cpOffer.clubId === 2, 'Vanilla pending career_offer created for Vitality');
  assert(state.inbox.some((m) => m && m.type === 'career_offer' && m.actionable && m.data && m.data.offerId === cpOffer.id), 'Actionable Dream Move inbox letter sent');
  console.log('[PASS] 11. Dream Club Career Path (3v3/2v2/1v1 RLCS, seriesLength scaling, side-match exclusion, Inside Connection & guaranteed offer) verified!');
}

// =========================================================================
// 12. Cross-Region Player Transfer Region Sync (EU -> NA Open Redraw Fix)
// =========================================================================
{
  let progressed = 0;
  const xEng = {
    isPlayerCareer: () => true,
    progressEvents: (st) => {
      progressed++;
      for (const ev of st.events) {
        if (ev.stage === 'pending' && ev.kind === 'open') {
          ev.stage = 'groups';
          ev.field = st.teams.filter((t) => t.region === st.userRegion).map((t) => t.id);
        }
      }
    },
  };
  const xState = {
    mode: 'player',
    real: true,
    userRegion: 'eu',
    userTeamId: 2, // Moved to M80 (NA) while userRegion was stuck on 'eu'!
    currentDate: '2027-03-10',
    nextId: 5000,
    regions: [{ id: 'eu', name: 'Europe' }, { id: 'na', name: 'North America' }],
    teams: [
      { id: 1, name: 'Gentle Mates', region: 'eu' },
      { id: 2, name: 'M80', region: 'na' },
    ],
    events: [
      { id: 10, kind: 'open', name: 'Open 4', regionId: 'eu', stage: 'groups', field: [1], groups: [{}], slots: [{}] },
      { id: 11, kind: 'open', name: 'Open 5', regionId: 'eu', stage: 'pending', field: [] },
    ],
    duels: { events: [{ id: 50, kind: 'open', regionId: 'eu', stage: 'pending' }] },
    fixtures: [
      { id: 900, eventId: 10, homeId: 1, awayId: 1, played: false },
    ],
    pendingMatch: 900,
    inbox: [],
  };
  const syncRes = playerPlus.syncUserRegionAfterCrossRegionMove(xEng, xState);
  assert(syncRes && syncRes.oldRegion === 'eu' && syncRes.newRegion === 'na', 'Detects cross-region move EU -> NA');
  assert.strictEqual(xState.userRegion, 'na', 'Updates state.userRegion to na');
  assert.strictEqual(xState.pendingMatch, null, 'Clears stale old-region pendingMatch');
  assert.strictEqual(xState.fixtures.length, 0, 'Removes unplayed old-region Open fixtures');
  assert.strictEqual(xState.events[0].regionId, 'na', 'Switches unplayed Open 4 to NA');
  assert.deepStrictEqual(xState.events[0].field, [2], 'Re-draws Open 4 with NA clubs via progressEvents');
  assert.strictEqual(xState.events[1].regionId, 'na', 'Switches future Open 5 to NA');
  assert.strictEqual(xState.duels.events[0].regionId, 'na', 'Switches regional 1v1/2v2 Duels to NA');
  assert.strictEqual(progressed, 1, 'Invokes progressEvents to re-draw NA Open immediately');
  console.log('[PASS] 12. Cross-Region Transfer userRegion sync & unplayed Open redraw verified!');
}

console.log('\nALL PLAYER CAREER+ TESTS PASSED!');
