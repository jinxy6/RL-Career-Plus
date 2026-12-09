'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

// ============================================================================
// RL Career+ : Player Career Expansion Engine (All 5 Features + Playable RLBot Modes)
// 1. Personal Gear & Lifestyle Shop (balanced for both Real & Legacy economies)
// 2. Playable or Simmable: RL6Mans (3v3), Feer 1v1 Showmatch (Bo5/Bo7),
//    Pro 2v2 Showmatch, and Twitch/YouTube Live Streaming
// 3. Teammate Chemistry, Ranked 2s Hangouts & Pro Friend Recruiting
// 4. Post-Match Press Conferences (Humble / Cocky Villain / Team-First)
// 5. Career Legacy, Trophy Room, Rival H2H & Live RLCS GOAT Tracker
//
// Strictly gated to Player Career mode (engine.isPlayerCareer(state)).
// Zero mutations or overhead in Manager Career mode.
// ============================================================================

const SIDE_MATCH_ID_BASE = 99000000;
const SIDE_OPP_TEAM_ID = 990002;

const SHOP_CATALOG = [
  // --- Category 1: Peripherals & PC Rig (Sequential Tiers 1 -> 3) ---
  {
    id: 'rig_1', cat: 'peripherals', tier: 1, icon: '🖥️',
    name: '240Hz Monitor & Pro Controller',
    basePrice: 4500,
    perk: '+6% Drill & 6-Mans XP',
    desc: 'Low-latency 240Hz panel and overclocked tournament controller. Great Season 1 starter upgrade.',
    xpBonus: 0.06, weeklyMorale: 0,
  },
  {
    id: 'rig_2', cat: 'peripherals', tier: 2, icon: '⚡',
    name: '480Hz Esports Rig & Hall-Effect Pad',
    basePrice: 18000,
    perk: '+12% Drill & 6-Mans XP · +1 Weekly Morale',
    desc: 'Zero-drift hall-effect sticks and a 480Hz OLED setup tuned for RLCS mechanics.',
    xpBonus: 0.12, weeklyMorale: 1,
  },
  {
    id: 'rig_3', cat: 'peripherals', tier: 3, icon: '🚀',
    name: 'LAN-Spec Dual-PC Bootcamp Studio',
    basePrice: 52000,
    perk: '+18% Drill & 6-Mans XP · +2 Weekly Morale',
    desc: 'Dedicated fiber line, LAN-matched hardware, and zero-jitter practice environment.',
    xpBonus: 0.18, weeklyMorale: 2,
  },

  // --- Category 2: Personal Brand & Stream Setup (Sequential Tiers 1 -> 3) ---
  {
    id: 'brand_1', cat: 'brand', tier: 1, icon: '🎙️',
    name: '4K Cam, Shure Mic & Stream Overlay',
    basePrice: 3500,
    perk: '+350 Followers/wk · +$350/wk Creator Pay · +25% Live Payout',
    desc: 'Crisp audio and clean scenes so fans actually stick around between RLCS splits.',
    weeklyFollowers: 350, weeklyPay: 350, streamMult: 1.25,
  },
  {
    id: 'brand_2', cat: 'brand', tier: 2, icon: '🎬',
    name: 'Highlight Editor & Shorts Team',
    basePrice: 16000,
    perk: '+1,400 Followers/wk · +$1,100/wk Creator Pay · +65% Live Payout',
    desc: 'Daily TikTok, Reels & YouTube montages turning your ranked clips into passive income.',
    weeklyFollowers: 1400, weeklyPay: 1100, streamMult: 1.65,
  },
  {
    id: 'brand_3', cat: 'brand', tier: 3, icon: '👑',
    name: 'Full Creator Studio & Signature Merch',
    basePrice: 48000,
    perk: '+3,800 Followers/wk · +$2,800/wk Creator Pay · +120% Live Payout',
    desc: 'Custom jersey drops, pro lighting, and a full production desk. Top-tier personal brand.',
    weeklyFollowers: 3800, weeklyPay: 2800, streamMult: 2.20,
  },

  // --- Category 3: Mental & Recovery Team (Sequential Tiers 1 -> 3) ---
  {
    id: 'rec_1', cat: 'recovery', tier: 1, icon: '🧘',
    name: 'Sleep Tracker & Ergonomic Setup',
    basePrice: 5500,
    perk: '35% Form-Drop Shield · +2 Morale Floor',
    desc: 'Better wrist health and sleep habits keep tilt from ruining your weekend bracket.',
    formShield: 0.35, moraleProtect: 0.15, declineShield: 0, rageShield: false,
  },
  {
    id: 'rec_2', cat: 'recovery', tier: 2, icon: '🧠',
    name: 'Personal Sports Psychologist',
    basePrice: 22000,
    perk: '60% Form-Drop Shield · Blocks Stream Rage · -25% Age Decline',
    desc: 'Stay ice-cold in Game 7 overtimes and keep your composure on live streams.',
    formShield: 0.60, moraleProtect: 0.35, declineShield: 0.25, rageShield: true,
  },
  {
    id: 'rec_3', cat: 'recovery', tier: 3, icon: '💎',
    name: 'Elite Performance & Longevity Coach',
    basePrice: 62000,
    perk: '80% Form-Drop Shield · Blocks Stream Rage · -45% Age Decline',
    desc: 'Full physical & mental prep extending your prime years deep into your career.',
    formShield: 0.80, moraleProtect: 0.50, declineShield: 0.45, rageShield: true,
  },

  // --- Category 4: Luxury & Legacy Milestones (Multi-Season Goals) ---
  {
    id: 'lux_watch', cat: 'luxury', tier: 1, icon: '⌚',
    name: 'Signature Championship Watch',
    basePrice: 28000,
    perk: '+5,000 Followers · +3 GOAT Legacy Pts · Viral Y Flex',
    desc: 'Your first big pro flex — spotted on LAN broadcast desk interviews.',
    followersGain: 5000, goatPts: 3, trustGain: 0, xpBonus: 0, prMult: 1.0,
    yPost: 'Picked up a little something to celebrate the grind. ⌚✨ Still hungry for more trophies.',
  },
  {
    id: 'lux_car', cat: 'luxury', tier: 2, icon: '🏎️',
    name: 'Dream Sports Car',
    basePrice: 125000,
    perk: '+18,000 Followers · +6 GOAT Legacy Pts · Viral Y Reveal',
    desc: 'Pulling up to the arena parking lot in style. A classic Season 2–3 milestone.',
    followersGain: 18000, goatPts: 6, trustGain: 1, xpBonus: 0, prMult: 1.0,
    yPost: 'From grinding ranked in my bedroom to picking up the dream car today. 🏎️🔥 Thank you to everyone who supported the journey.',
  },
  {
    id: 'lux_pr', cat: 'luxury', tier: 3, icon: '📣',
    name: 'Super-Agent PR & Media Team',
    basePrice: 210000,
    perk: '+25% Press & Showmatch Followers · +8 GOAT Pts · Media Shield',
    desc: 'Every post-match soundbite goes viral and turns into sponsorship leverage.',
    followersGain: 24000, goatPts: 8, trustGain: 2, xpBonus: 0, prMult: 1.25,
    yPost: 'Excited to level up my media & brand team off the pitch. Big announcements coming this season. 📣🚀',
  },
  {
    id: 'lux_penthouse', cat: 'luxury', tier: 4, icon: '🏙️',
    name: 'Waterfront Gaming Penthouse',
    basePrice: 390000,
    perk: '+5% Bonus XP · +45,000 Followers · +12 GOAT Legacy Pts',
    desc: 'Skyline views, private scrim room, and zero distractions. Built for multi-year stars.',
    followersGain: 45000, goatPts: 12, trustGain: 2, xpBonus: 0.05, prMult: 1.0,
    yPost: 'New chapter. Just moved into the penthouse — house tour dropping on YouTube this weekend! 🏙️🎮',
  },
  {
    id: 'lux_charity', cat: 'luxury', tier: 5, icon: '🏆',
    name: 'Youth Esports & Charity Foundation',
    basePrice: 680000,
    perk: '+120,000 Followers · +10 Manager Trust · +20 GOAT Legacy Pts',
    desc: 'The ultimate multi-season legacy milestone. Funding community setups and cementing icon status.',
    followersGain: 120000, goatPts: 20, trustGain: 10, xpBonus: 0.03, prMult: 1.15,
    yPost: 'Proud to launch our official Youth Esports Foundation today — donating setups & coaching grants to the next generation. ❤️🏆',
  },
];

const SHOP_BY_ID = Object.fromEntries(SHOP_CATALOG.map((it) => [it.id, it]));

const RLCS_GOAT_LEGENDS = [
  { id: 'leg_turbo',   name: 'Turbopolsa',     region: 'EU/NA', worlds: 4, majors: 2, regionals: 6,  mvps: 2, peak: 93, score: 165, note: '4x World Champion — The Original GOAT' },
  { id: 'leg_mm',      name: 'M0nkey M00n',    region: 'EU',    worlds: 2, majors: 2, regionals: 10, mvps: 3, peak: 95, score: 152, note: '2x World Champion · Open Era Dynasty' },
  { id: 'leg_kaydop',  name: 'Kaydop',         region: 'EU',    worlds: 3, majors: 1, regionals: 7,  mvps: 1, peak: 93, score: 148, note: '3x World Champion · 6 Straight Finals' },
  { id: 'leg_vatira',  name: 'Vatira',         region: 'EU',    worlds: 0, majors: 3, regionals: 12, mvps: 3, peak: 94, score: 124, note: '3x LAN Major Champion · EU Titan' },
  { id: 'leg_atomic',  name: 'Atomic',         region: 'NA',    worlds: 1, majors: 2, regionals: 11, mvps: 1, peak: 92, score: 118, note: 'World Champ · NA All-Time LAN Winner' },
  { id: 'leg_bmode',   name: 'BeastMode',      region: 'NA',    worlds: 0, majors: 2, regionals: 10, mvps: 2, peak: 94, score: 112, note: '2x Major Champ · NA Mechanical Monster' },
  { id: 'leg_zen',     name: 'zen',            region: 'EU',    worlds: 1, majors: 1, regionals: 5,  mvps: 2, peak: 95, score: 108, note: 'Perfect Split · Worlds MVP Prodigy' },
  { id: 'leg_dralii',  name: 'dralii',         region: 'EU',    worlds: 1, majors: 1, regionals: 7,  mvps: 2, peak: 95, score: 106, note: 'World Champ · Major Champ · Next-Gen Phenom' },
  { id: 'leg_garrett', name: 'GarrettG',       region: 'NA',    worlds: 1, majors: 1, regionals: 8,  mvps: 1, peak: 91, score: 104, note: 'Captain America · Ultimate Longevity' },
  { id: 'leg_exotiik', name: 'ExoTiiK',        region: 'EU',    worlds: 1, majors: 1, regionals: 6,  mvps: 1, peak: 92, score: 100, note: 'World Champion · Worlds MVP' },
  { id: 'leg_daniel',  name: 'Daniel',         region: 'NA',    worlds: 0, majors: 2, regionals: 8,  mvps: 1, peak: 94, score: 98,  note: '2x Major Champ · NA Defensive Wall' },
  { id: 'leg_vp',      name: 'ViolentPanda',   region: 'EU',    worlds: 2, majors: 1, regionals: 3,  mvps: 0, peak: 90, score: 96,  note: '2x World Champion · Dignitas Captain' },
  { id: 'leg_seikoo',  name: 'Seikoo',         region: 'EU',    worlds: 1, majors: 1, regionals: 5,  mvps: 1, peak: 92, score: 95,  note: 'World Champ · Major Champ · LAN Clutch' },
  { id: 'leg_squishy', name: 'Squishy',        region: 'NA',    worlds: 1, majors: 1, regionals: 5,  mvps: 1, peak: 91, score: 90,  note: 'World Champion · Mechanical Pioneer' },
  { id: 'leg_alpha54', name: 'Alpha54',        region: 'EU',    worlds: 1, majors: 1, regionals: 5,  mvps: 1, peak: 92, score: 89,  note: 'World Champion · Vitality Star' },
  { id: 'leg_jstn',    name: 'jstn.',          region: 'NA',    worlds: 1, majors: 0, regionals: 7,  mvps: 1, peak: 92, score: 86,  note: '"THIS IS ROCKET LEAGUE!" World Champ' },
  { id: 'leg_itachi',  name: 'Itachi',         region: 'EU',    worlds: 0, majors: 2, regionals: 5,  mvps: 1, peak: 90, score: 84,  note: '2x Major Champion · LAN MVP' },
  { id: 'leg_rw9',     name: 'Rw9',            region: 'MENA',  worlds: 0, majors: 1, regionals: 10, mvps: 1, peak: 93, score: 83,  note: 'MENA King · World-Class 1v1 & 3v3 Wall' },
  { id: 'leg_kiil',    name: 'Kiileerrz',      region: 'MENA',  worlds: 0, majors: 1, regionals: 10, mvps: 1, peak: 93, score: 82,  note: 'MENA Superstar · Falcons Twin Engine' },
  { id: 'leg_trk',     name: 'trk511',         region: 'MENA',  worlds: 0, majors: 1, regionals: 11, mvps: 1, peak: 92, score: 82,  note: 'MENA Legend · Regional Dominance' },
  { id: 'leg_atow',    name: 'Atow.',          region: 'EU',    worlds: 0, majors: 1, regionals: 7,  mvps: 1, peak: 93, score: 80,  note: 'Major Champ · Pure Speed & Mechanics' },
  { id: 'leg_rise',    name: 'rise.',          region: 'EU',    worlds: 0, majors: 1, regionals: 6,  mvps: 0, peak: 90, score: 78,  note: 'LAN Finalist Machine · Ice Cold Clutch' },
  { id: 'leg_radosin', name: 'Radosin',        region: 'EU',    worlds: 1, majors: 1, regionals: 4,  mvps: 0, peak: 89, score: 77,  note: 'World Champion · Vitality Champion' },
  { id: 'leg_extra',   name: 'Extra',          region: 'EU',    worlds: 1, majors: 1, regionals: 5,  mvps: 0, peak: 89, score: 76,  note: 'World Champion · BDS Pillar' },
  { id: 'leg_jknaps',  name: 'JKnaps',         region: 'NA',    worlds: 0, majors: 1, regionals: 8,  mvps: 1, peak: 90, score: 75,  note: 'The Knapsack · NA Hall of Famer' },
  { id: 'leg_torment', name: 'Torment',        region: 'NA',    worlds: 1, majors: 1, regionals: 3,  mvps: 1, peak: 89, score: 74,  note: 'World Champ · Worlds MVP Anchor' },
  { id: 'leg_fairy',   name: 'Fairy Peak!',    region: 'EU',    worlds: 1, majors: 0, regionals: 5,  mvps: 0, peak: 90, score: 73,  note: 'World Champion · 1v1 & 3v3 Icon' },
  { id: 'leg_kuxir',   name: 'Kuxir97',        region: 'EU',    worlds: 1, majors: 0, regionals: 4,  mvps: 1, peak: 89, score: 71,  note: 'Season 2 World Champ · Founding Legend' },
  { id: 'leg_fk',      name: 'Firstkiller',    region: 'NA',    worlds: 0, majors: 0, regionals: 9,  mvps: 2, peak: 92, score: 70,  note: 'NA Mechanical Carry · Regional King' },
  { id: 'leg_yanxnz',  name: 'yanxnz',         region: 'SAM',   worlds: 0, majors: 0, regionals: 10, mvps: 1, peak: 92, score: 68,  note: 'SAM Superstar · FURIA Carry' },
  { id: 'leg_appjack', name: 'ApparentlyJack', region: 'EU/NA', worlds: 0, majors: 1, regionals: 5,  mvps: 1, peak: 90, score: 66,  note: 'Major Champ · EU-to-NA Trailblazer' },
  { id: 'leg_chronic', name: 'Chronic',        region: 'NA',    worlds: 0, majors: 1, regionals: 4,  mvps: 0, peak: 89, score: 62,  note: 'Major Champion · Gen.G Breakout' },
  { id: 'leg_oski',    name: 'Oski',           region: 'EU',    worlds: 0, majors: 0, regionals: 4,  mvps: 0, peak: 91, score: 56,  note: 'EU Prodigy · Mechanical Playmaker' },
  { id: 'leg_nass',    name: 'nass',           region: 'EU/NA', worlds: 0, majors: 0, regionals: 3,  mvps: 0, peak: 90, score: 52,  note: '1v1 & 3v3 Prodigy · Cross-Region Star' },
  { id: 'leg_nwpo',    name: 'Nwpo',           region: 'MENA',  worlds: 0, majors: 0, regionals: 4,  mvps: 0, peak: 91, score: 50,  note: 'MENA Mechanical Demon' },
  { id: 'leg_lj',      name: 'LJ',             region: 'NA',    worlds: 0, majors: 0, regionals: 4,  mvps: 0, peak: 90, score: 48,  note: 'NA LAN Breakout Star' },
  { id: 'leg_kronovi', name: 'Kronovi',        region: 'NA',    worlds: 1, majors: 0, regionals: 2,  mvps: 1, peak: 86, score: 66,  note: 'Season 1 World Champion · The Mountain' },
];

const FAMOUS_1V1_NAMES = new Set([
  'zen', 'rw9', 'mawkzy', 'dralii', 'nass', 'diaz', 'daniel', 'firstkiller',
  'vatira', 'nwpo', 'kiileerrz', 'trk511', 'yanxnz', 'appjack', 'apparentlyjack',
  'joreuz', 'khalid', 'okhalid', 'atow', 'atow.', 'chronic', 'beastmode',
  'kofyr', 'acronik', 'scrub killa', 'fairy peak!', 'aztral', 'garrettg', 'kaydop',
]);

const STREAM_EVENTS = [
  { key: 'clip',    title: 'Viral Flip-Reset Clip',     fMult: 1.45, pMult: 1.25, trustDelta: 0,  rage: false,
    yLine: 'Just hit the cleanest triple reset on stream and chat completely lost it 😭🔥 clip going crazy' },
  { key: 'duo',     title: 'Ranked 2s Win Streak',      fMult: 1.15, pMult: 1.10, trustDelta: 1,  rage: false,
    yLine: '12-0 ranked 2s session live tonight. Feeling locked in ahead of RLCS matchday. 💪' },
  { key: 'sub',     title: 'Hype Subathon Train',       fMult: 1.25, pMult: 1.55, trustDelta: 0,  rage: false,
    yLine: 'Insane hype train on stream tonight — appreciate all the love from the community!! ❤️🎮' },
  { key: 'qa',      title: 'Chill RLCS Q&A & Replays',  fMult: 1.05, pMult: 1.00, trustDelta: 1,  rage: false,
    yLine: 'Did a full replay review & Q&A with chat today. Good vibes heading into scrims tomorrow.' },
  { key: 'tilt',    title: 'Spicy Ranked Tilt Clip',    fMult: 1.65, pMult: 1.15, trustDelta: -1, rage: true,
    yLine: 'Okay maybe I got a *little* heated in ranked 2s on stream... 😂 clip channels work too fast man' },
];

const PRESS_TEMPLATES = {
  win: {
    prompt: 'Big series victory against {opp}! What made the difference out there today?',
    humble: {
      label: 'Humble & Respectful',
      quote: '"Huge respect to {opp}, they pushed us every game. We stuck to our gameplan and got the job done — back to the grind tomorrow."',
    },
    cocky: {
      label: 'Cocky / Villain Arc',
      quote: '"Honestly? Never felt in danger. {rivalOrOpp} talked all week and we let the scoreboard answer. Nobody in this bracket can touch us."',
    },
    team: {
      label: 'Team-First / Praise Squad',
      quote: '"All credit goes to my teammates. Our comms and trust in each other were next level today — best squad I have ever played with."',
    },
  },
  loss: {
    prompt: 'Tough result against {opp}. How do you bounce back from a series like that?',
    humble: {
      label: 'Humble & Accountable',
      quote: '"Credit to {opp}, they were sharper in the clutch moments. I take responsibility for my mistakes and we will come back stronger."',
    },
    cocky: {
      label: 'Fiery / Call for Rematch',
      quote: '"Enjoy it while it lasts, {rivalOrOpp}. We beat ourselves today — next time we meet in bracket, it will not even be close."',
    },
    team: {
      label: 'Back Your Teammates',
      quote: '"Zero finger-pointing in this locker room. We win together, we lose together, and I back every single guy on this roster 100%."',
    },
  },
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function isPC(engine, state) {
  return !!(state && ((typeof engine?.isPlayerCareer === 'function' && engine.isPlayerCareer(state)) || state.mode === 'player'));
}

function ecoScale(engine, state) {
  const real = typeof engine?.realMoney === 'function'
    ? engine.realMoney(state)
    : (state && state.economy === 'real');
  return real ? 1 : 20;
}

function itemPrice(engine, state, item) {
  const raw = Math.round((item.basePrice || 0) * ecoScale(engine, state));
  return raw >= 10000 ? Math.round(raw / 500) * 500 : Math.round(raw / 100) * 100;
}

function getWallet(state) {
  if (!state.wallet || !Number.isFinite(Number(state.wallet.balance))) {
    state.wallet = { balance: 0 };
  }
  return state.wallet;
}

function getUserPlayer(engine, state) {
  if (!state) return null;
  if (state.userPlayerId != null && typeof engine?.playerById === 'function') {
    const p = engine.playerById(state, state.userPlayerId);
    if (p) return p;
  }
  return (state.players || []).find((p) => p && (p.id === state.userPlayerId || p.isUser)) || null;
}

function isoWeekKey(dateStr) {
  const s = String(dateStr || '2026-09-01').slice(0, 10);
  const dt = new Date(s + 'T00:00:00Z');
  if (Number.isNaN(dt.getTime())) return s;
  const day = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - day);
  return dt.toISOString().slice(0, 10);
}

function daysBetweenIso(a, b) {
  if (!a || !b) return 999;
  const da = new Date(String(a).slice(0, 10) + 'T00:00:00Z');
  const db = new Date(String(b).slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return 999;
  return Math.round((db - da) / 86400000);
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 100000) / 100000;
}

function makeAbbrev(name, fallback) {
  const clean = String(name || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (clean.length >= 3) return clean.slice(0, 4);
  return clean || fallback || 'PRO';
}

function addUserFollowers(engine, state, delta) {
  const d = Math.round(Number(delta) || 0);
  if (!d) return 0;
  const me = getUserPlayer(engine, state);
  if (me) me.followers = Math.max(0, Math.round((me.followers || 0) + d));
  if (state.social && Number.isFinite(Number(state.social.followers))) {
    state.social.followers = Math.max(0, Math.round(state.social.followers + d));
  }
  return d;
}

function pushSocialPost(engine, state, opts) {
  if (!state.social) state.social = { posts: [], prompt: null };
  if (!Array.isArray(state.social.posts)) state.social.posts = [];
  const me = getUserPlayer(engine, state);
  const myTeam = typeof engine?.teamById === 'function' ? engine.teamById(state, state.userTeamId) : null;
  const authorName = opts.name || (me && me.name) || 'Player';
  const handle = opts.handle || String(authorName).toLowerCase().replace(/[^a-z0-9_]/g, '') || 'player';
  const post = {
    id: (state.nextId = (state.nextId || 6000) + 1),
    kind: opts.kind || (opts.mine ? 'player' : 'news'),
    authorId: opts.authorId != null ? opts.authorId : (opts.mine && me ? me.id : -30),
    name: authorName,
    handle,
    club: opts.club != null ? opts.club : (myTeam ? myTeam.name : 'RLCS'),
    followers: opts.followers != null ? opts.followers : ((me && me.followers) || 25000),
    verified: opts.verified !== false,
    mine: !!opts.mine,
    date: state.currentDate || '2026-09-01',
    text: String(opts.text || '').slice(0, 280),
    likes: opts.likes || Math.max(40, Math.round((((me && me.followers) || 12000) * 0.04) * (opts.viral || 1))),
    reposts: opts.reposts || Math.max(8, Math.round((((me && me.followers) || 12000) * 0.008) * (opts.viral || 1))),
    replies: opts.replies || Math.max(6, Math.round((((me && me.followers) || 12000) * 0.005) * (opts.viral || 1))),
    category: opts.category || 'playerlife',
  };
  state.social.posts.unshift(post);
  if (state.social.posts.length > 260) state.social.posts.length = 260;
  return post;
}

let _activePCState = null;

function ensurePlayerPlusState(engine, state) {
  if (!isPC(engine, state)) return null;
  _activePCState = state;
  if (!state.cpPlayer || typeof state.cpPlayer !== 'object') {
    state.cpPlayer = {};
  }
  const pc = state.cpPlayer;
  if (!pc.owned || typeof pc.owned !== 'object') pc.owned = {};
  if (!pc.activities || typeof pc.activities !== 'object') {
    pc.activities = { weekKey: '', weekCount: 0, lastDay: '', history: [] };
  }
  if (!Array.isArray(pc.activities.history)) pc.activities.history = [];
  if (!pc.chemistry || typeof pc.chemistry !== 'object') pc.chemistry = {};
  if (!pc.chemMeta || typeof pc.chemMeta !== 'object') {
    pc.chemMeta = { lastHangoutWeek: '', hangoutCount: 0, lastRecruitDate: '' };
  }
  if (!pc.interviews || typeof pc.interviews !== 'object') {
    pc.interviews = { pending: null, history: [], seenFixIds: {} };
  }
  if (!Array.isArray(pc.interviews.history)) pc.interviews.history = [];
  if (!pc.interviews.seenFixIds || typeof pc.interviews.seenFixIds !== 'object') pc.interviews.seenFixIds = {};
  if (!pc.legacy || typeof pc.legacy !== 'object') {
    pc.legacy = {
      clubs: [],
      rivalH2H: {},
      earnings: { total: 0, salary: 0, prizes: 0, activities: 0, creator: 0, spent: 0 },
      peakRating: 0,
      seasonsSeen: {},
      lastWalletBalance: null,
    };
  }
  if (!Array.isArray(pc.legacy.clubs)) pc.legacy.clubs = [];
  if (!pc.legacy.rivalH2H || typeof pc.legacy.rivalH2H !== 'object') pc.legacy.rivalH2H = {};
  if (!pc.legacy.earnings || typeof pc.legacy.earnings !== 'object') {
    pc.legacy.earnings = { total: 0, salary: 0, prizes: 0, activities: 0, creator: 0, spent: 0 };
  }
  if (!pc.legacy.seasonsSeen || typeof pc.legacy.seasonsSeen !== 'object') pc.legacy.seasonsSeen = {};
  if (!pc.lastWeeklyTick) pc.lastWeeklyTick = '';
  if (!pc.noticeSeq) pc.noticeSeq = 0;
  if (!pc.sideMatchSeq) pc.sideMatchSeq = 1;
  if (!pc.sixmansSeed) pc.sixmansSeed = 1;
  if (pc.liveMatch === undefined) pc.liveMatch = null;
  if (!pc.careerPath || typeof pc.careerPath !== 'object') {
    pc.careerPath = {
      season: Number(state.season || state.seasonYear || 1),
      clubId: null,
      clubName: '',
      clubRegion: '',
      clubAvgOvr: 0,
      tier: '',
      seriesLength: 'shortened',
      setDate: '',
      seenFxIds: {},
      progress: { wins: 0, goals: 0, astSaves: 0, byMode: { '3v3': 0, '2v2': 0, '1v1': 0 } },
      baseTargets: null,
      completed: false,
      offerSent: false,
      offerId: null,
      signed: false,
      history: [],
    };
  }
  if (!Array.isArray(pc.careerPath.history)) pc.careerPath.history = [];
  if (!pc.careerPath.seenFxIds || typeof pc.careerPath.seenFxIds !== 'object') pc.careerPath.seenFxIds = {};
  if (!pc.careerPath.progress || typeof pc.careerPath.progress !== 'object') {
    pc.careerPath.progress = { wins: 0, goals: 0, astSaves: 0, byMode: { '3v3': 0, '2v2': 0, '1v1': 0 } };
  }
  if (!pc.careerPath.progress.byMode) pc.careerPath.progress.byMode = { '3v3': 0, '2v2': 0, '1v1': 0 };

  syncLegacyPassive(engine, state, pc);
  repairIntercontinentalOffers(engine, state);
  syncCareerPathProgress(engine, state, pc);
  return pc;
}

function getOwnedBonuses(pc) {
  let xpBonus = 0;
  let weeklyMorale = 0;
  let weeklyFollowers = 0;
  let weeklyPayBase = 0;
  let streamMult = 1.0;
  let formShield = 0;
  let moraleProtect = 0;
  let declineShield = 0;
  let rageShield = false;
  let prMult = 1.0;
  let luxuryGoatPts = 0;
  let rigTier = 0;
  let brandTier = 0;
  let recTier = 0;
  const luxuryOwned = [];

  for (const item of SHOP_CATALOG) {
    if (!pc.owned[item.id]) continue;
    if (item.cat === 'peripherals' && item.tier > rigTier) rigTier = item.tier;
    if (item.cat === 'brand' && item.tier > brandTier) brandTier = item.tier;
    if (item.cat === 'recovery' && item.tier > recTier) recTier = item.tier;
    if (item.cat === 'luxury') {
      luxuryOwned.push(item);
      luxuryGoatPts += item.goatPts || 0;
      xpBonus += item.xpBonus || 0;
      if (item.prMult && item.prMult > prMult) prMult = item.prMult;
    }
  }

  const rig = rigTier ? SHOP_BY_ID['rig_' + rigTier] : null;
  const brand = brandTier ? SHOP_BY_ID['brand_' + brandTier] : null;
  const rec = recTier ? SHOP_BY_ID['rec_' + recTier] : null;

  if (rig) {
    xpBonus += rig.xpBonus || 0;
    weeklyMorale += rig.weeklyMorale || 0;
  }
  if (brand) {
    weeklyFollowers += brand.weeklyFollowers || 0;
    weeklyPayBase += brand.weeklyPay || 0;
    streamMult = brand.streamMult || 1.0;
  }
  if (rec) {
    formShield = rec.formShield || 0;
    moraleProtect = rec.moraleProtect || 0;
    declineShield = rec.declineShield || 0;
    rageShield = !!rec.rageShield;
  }

  return {
    xpBonus, weeklyMorale, weeklyFollowers, weeklyPayBase, streamMult,
    formShield, moraleProtect, declineShield, rageShield, prMult,
    luxuryGoatPts, rigTier, brandTier, recTier, luxuryOwned,
  };
}

function syncLegacyPassive(engine, state, pc) {
  const me = getUserPlayer(engine, state);
  const w = getWallet(state);
  const curSeason = Number(state.season || state.seasonYear || 1);
  pc.legacy.seasonsSeen[String(curSeason)] = true;

  if (me) {
    const r = Math.round(me.rating || 0);
    if (r > (pc.legacy.peakRating || 0)) pc.legacy.peakRating = r;

    const team = state.userTeamId != null && typeof engine?.teamById === 'function'
      ? engine.teamById(state, state.userTeamId)
      : (state.teams || []).find((t) => t && t.id === state.userTeamId);
    if (team && team.id !== SIDE_OPP_TEAM_ID) {
      const last = pc.legacy.clubs[pc.legacy.clubs.length - 1];
      if (!last || last.teamId !== team.id) {
        if (last && !last.toDate) last.toDate = state.currentDate || '';
        pc.legacy.clubs.push({
          teamId: team.id,
          teamName: team.name,
          fromDate: state.currentDate || '',
          toDate: null,
          season: curSeason,
          joinRating: r,
          peakRating: r,
        });
      } else {
        if (r > (last.peakRating || 0)) last.peakRating = r;
        last.teamName = team.name;
      }
    }

    const defaultMateChem = pc.legacy.clubs.length >= 2 ? 38 : 50;
    const mates = (state.players || []).filter((p) => p && !p.retired && p.teamId === state.userTeamId && p.id !== me.id);
    for (const m of mates) {
      const k = String(m.id);
      if (pc.chemistry[k] == null) pc.chemistry[k] = defaultMateChem;
    }
  }

  const bal = Number(w.balance) || 0;
  if (pc.legacy.lastWalletBalance == null) {
    pc.legacy.lastWalletBalance = bal;
    if (bal > 0) pc.legacy.earnings.total = Math.max(pc.legacy.earnings.total || 0, bal);
  } else if (bal > pc.legacy.lastWalletBalance) {
    const delta = bal - pc.legacy.lastWalletBalance;
    pc.legacy.earnings.total = (pc.legacy.earnings.total || 0) + delta;
    pc.legacy.earnings.salary = (pc.legacy.earnings.salary || 0) + delta;
    pc.legacy.lastWalletBalance = bal;
  } else if (bal < pc.legacy.lastWalletBalance) {
    pc.legacy.lastWalletBalance = bal;
  }

  if (pc.interviews.pending && pc.interviews.pending.date && state.currentDate) {
    if (daysBetweenIso(pc.interviews.pending.date, state.currentDate) > 7) {
      pc.interviews.pending = null;
    }
  }
}

function applyWeeklyPassiveTick(engine, state) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc || !state.currentDate) return;
  const wk = isoWeekKey(state.currentDate);
  if (pc.lastWeeklyTick === wk) return;
  const isFirst = !pc.lastWeeklyTick;
  pc.lastWeeklyTick = wk;
  if (isFirst) return;

  const bonuses = getOwnedBonuses(pc);
  const scale = ecoScale(engine, state);
  const me = getUserPlayer(engine, state);
  const w = getWallet(state);

  if (bonuses.weeklyFollowers > 0) addUserFollowers(engine, state, bonuses.weeklyFollowers);
  if (bonuses.weeklyPayBase > 0) {
    const pay = Math.round(bonuses.weeklyPayBase * scale);
    w.balance += pay;
    pc.legacy.lastWalletBalance = w.balance;
    pc.legacy.earnings.creator = (pc.legacy.earnings.creator || 0) + pay;
    pc.legacy.earnings.total = (pc.legacy.earnings.total || 0) + pay;
  }
  if (bonuses.weeklyMorale > 0 && me) {
    me.morale = clamp((me.morale || 70) + bonuses.weeklyMorale, 0, 100);
  }

  const mates = (state.players || []).filter((p) => p && !p.retired && p.teamId === state.userTeamId && (!me || p.id !== me.id));
  for (const m of mates) {
    const k = String(m.id);
    const cur = pc.chemistry[k] != null ? pc.chemistry[k] : 50;
    // Passive weekly chemistry only builds naturally up to 70; 70-100 must be earned in matches & 2s
    if (cur < 70) pc.chemistry[k] = clamp(cur + 1, 0, 70);
  }
  if (me && mates.length) {
    const avg = mates.reduce((s, m) => s + (pc.chemistry[String(m.id)] ?? 50), 0) / mates.length;
    if (avg >= 75 && (me.morale || 70) < 72) {
      me.morale = clamp((me.morale || 70) + 2, 0, 100);
    }
  }
}

function getTeamAvgChemistry(state, pc) {
  const uid = state.userPlayerId;
  const mates = (state.players || []).filter((p) => p && !p.retired && p.teamId === state.userTeamId && p.id !== uid);
  if (!mates.length) return 55;
  const sum = mates.reduce((acc, m) => acc + (pc.chemistry[String(m.id)] ?? 55), 0);
  return Math.round(sum / mates.length);
}

// --- Real In-Match Chemistry Modifiers (Layer A: Bot Rating & Sim + Layer B: RLBot Relay + Layer C: Match Loop) ---
function chemMatchDelta(chem) {
  const c = Number.isFinite(Number(chem)) ? Number(chem) : 55;
  if (c >= 90) return 4;
  if (c >= 80) return 3;
  if (c >= 70) return 2;
  if (c >= 60) return 1;
  if (c >= 40) return 0;
  if (c >= 25) return -1;
  return -2;
}

function describeChemPerks(chem) {
  const c = Math.round(clamp(Number.isFinite(Number(chem)) ? Number(chem) : 55, 0, 100));
  const ovrDelta = chemMatchDelta(c);
  const tier = c >= 90 ? 'Telepathic'
    : c >= 80 ? 'Locked In'
    : c >= 70 ? 'Synced'
    : c >= 60 ? 'Warming Up'
    : c >= 40 ? 'Neutral'
    : c >= 25 ? 'Awkward'
    : 'Ice Cold';
  return {
    chem: c,
    tier,
    ovrDelta,
    antiChase: c >= 68,   // respects human dribble / anti-double-commit spacing
    wingPass: c >= 78,    // wing-to-mid / corner-to-center passing assist
    boostShare: c >= 85,  // leaves big boost pads when human is low boost
    elitePass: c >= 90,   // tighter lead pass & wider lane detection
  };
}

function getTeammateChem(state, playerId, fallbackName) {
  if (!state || !state.cpPlayer || !state.cpPlayer.chemistry) return 55;
  const chemMap = state.cpPlayer.chemistry;
  if (playerId != null && chemMap[String(playerId)] != null) {
    return clamp(Number(chemMap[String(playerId)]) || 55, 0, 100);
  }
  if (fallbackName && Array.isArray(state.players)) {
    const low = String(fallbackName).toLowerCase().trim();
    const hit = state.players.find((p) => p && !p.retired && String(p.name || '').toLowerCase().trim() === low);
    if (hit && chemMap[String(hit.id)] != null) {
      return clamp(Number(chemMap[String(hit.id)]) || 55, 0, 100);
    }
  }
  return 55;
}

function getTeammateChemForCar(state, car) {
  if (!state || state.mode !== 'player' || !car) return null;
  if (car.pid != null && Number(car.pid) === Number(state.userPlayerId)) return null;
  const chem = getTeammateChem(state, car.pid, car.name);
  return { chem, perks: describeChemPerks(chem) };
}

function applyOfficialMatchChemProgress(engine, state, fx, result, res) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc || !fx || fx.__cpSideMatch) return null;
  if (fx.homeId !== state.userTeamId && fx.awayId !== state.userTeamId) return null;
  const r = result || {};
  const myG = Number(r.teamGoals ?? r.homeGoals ?? 0) || 0;
  const oppG = Number(r.oppGoals ?? r.awayGoals ?? 0) || 0;
  const rawPlayers = Array.isArray(r.players) ? r.players : [];
  const meRaw = rawPlayers.find((pl) => pl && pl.me);
  const myTeamNum = meRaw ? Number(meRaw.team) : 0;

  if (!fx.__cpChemAcc) fx.__cpChemAcc = { userAssists: 0, mateAssists: {}, games: 0, goalDiff: 0 };
  const acc = fx.__cpChemAcc;
  acc.games++;
  acc.goalDiff += (myG - oppG);
  if (meRaw) acc.userAssists += Number(meRaw.assists) || 0;

  const mates = (state.players || []).filter((p) => p && !p.retired && p.teamId === state.userTeamId && p.id !== state.userPlayerId);
  for (const pl of rawPlayers) {
    if (!pl || pl.me || Number(pl.team) !== myTeamNum) continue;
    const low = String(pl.name || '').toLowerCase().trim();
    const hit = mates.find((m) => String(m.name || '').toLowerCase().trim() === low);
    if (hit) {
      const k = String(hit.id);
      acc.mateAssists[k] = (acc.mateAssists[k] || 0) + (Number(pl.assists) || 0);
    }
  }

  const seriesOver = !!(fx.played || fx.done || fx.winnerId != null || (res && res.seriesOver));
  if (!seriesOver || fx.__cpChemApplied) return null;
  fx.__cpChemApplied = true;

  const isHome = fx.homeId === state.userTeamId;
  const myW = isHome ? (fx.homeWins ?? 0) : (fx.awayWins ?? 0);
  const oppW = isHome ? (fx.awayWins ?? 0) : (fx.homeWins ?? 0);
  const won = fx.winnerId != null ? (fx.winnerId === state.userTeamId) : (myW >= oppW);
  const bonuses = getOwnedBonuses(pc);
  const blowoutLoss = !won && (acc.goalDiff <= -4 || (myW === 0 && oppW >= 3));

  const updates = [];
  for (const m of mates) {
    const k = String(m.id);
    const prev = pc.chemistry[k] != null ? pc.chemistry[k] : 50;
    const combinedAssists = (acc.userAssists || 0) + (acc.mateAssists[k] || 0);
    const assistBonus = combinedAssists >= 2 ? 1 : 0;
    let delta = won
      ? (1 + assistBonus)
      : (blowoutLoss && !bonuses.rageShield ? -2 : (-1 + assistBonus));
    const next = clamp(prev + delta, 0, 100);
    pc.chemistry[k] = next;
    updates.push({ id: m.id, name: m.name, delta: next - prev, chem: next });
  }

  if (updates.length) {
    const parts = updates.map((u) => `${u.name} ${u.delta >= 0 ? '+' : ''}${u.delta} (${u.chem})`);
    const msg = `Match Chemistry (${won ? 'Win' : 'Loss'}${acc.userAssists > 0 ? `, ${acc.userAssists} ast` : ''}): ${parts.join(' · ')}`;
    pc.chemMeta.lastMatchLog = { date: state.currentDate || '', won, msg, updates };
    pc.noticeSeq++;
    pc.lastEvent = { seq: pc.noticeSeq, kind: 'chem', msg };
  }
  return updates;
}

// --- Lobby & Pro Selection Helpers for 6-Mans, Feer 1v1 & 2v2 Showmatch ---
function buildSixmansLobby(engine, state, pc) {
  const me = getUserPlayer(engine, state);
  if (!me) return null;
  const pool = (state.players || [])
    .filter((p) => p && !p.retired && p.id !== me.id)
    .sort((a, b) => (b.rating || 70) - (a.rating || 70));
  const topPool = pool.slice(0, Math.min(48, pool.length));
  if (topPool.length < 5) {
    return {
      blue: [me, ...topPool.slice(0, 2)],
      orange: topPool.slice(2, 5),
    };
  }
  const seedKey = `${state.currentDate || '2026'}|6mans|${pc.sixmansSeed || 1}`;
  const shuffled = topPool
    .map((p, idx) => ({ p, k: hashSeed(`${seedKey}|${p.id}|${idx}`) }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.p);
  const picked = shuffled.slice(0, 5);
  return {
    blue: [me, picked[0], picked[1]],
    orange: [picked[2], picked[3], picked[4]],
  };
}

function pickProOpponents(engine, state) {
  const me = getUserPlayer(engine, state);
  const rivals = (state.cpY && state.cpY.playerRivalries) || {};
  const list = (state.players || [])
    .filter((p) => p && !p.retired && (!me || p.id !== me.id) && p.teamId !== state.userTeamId)
    .map((p) => {
      const low = String(p.name || '').toLowerCase().trim();
      const riv = rivals[String(p.id)];
      const is1v1Star = FAMOUS_1V1_NAMES.has(low);
      const tm = typeof engine?.teamById === 'function' ? engine.teamById(state, p.teamId) : null;
      return {
        id: p.id,
        name: p.name,
        rating: Math.round(p.rating || 75),
        country: p.country || p.nation || '',
        teamName: tm ? tm.name : 'RLCS',
        rivalHeat: riv ? (riv.heat || 0) : 0,
        is1v1Star,
      };
    })
    .sort((a, b) => (b.rivalHeat * 3 + (b.is1v1Star ? 40 : 0) + b.rating) - (a.rivalHeat * 3 + (a.is1v1Star ? 40 : 0) + a.rating));
  return list.slice(0, 24);
}

function activeTournamentLock(state) {
  if (!state) return null;
  const today = String(state.currentDate || '').slice(0, 10);
  const tid = state.userTeamId;
  const pid = state.userPlayerId;

  // 1. Any unplayed official 3v3 match scheduled today for the user's team
  for (const fx of (state.fixtures || [])) {
    if (!fx || fx.__cpSideMatch || fx.played || fx.duelId != null) continue;
    if (fx.homeId !== tid && fx.awayId !== tid) continue;
    if (today && fx.date && String(fx.date).slice(0, 10) === today) {
      const ev = fx.eventId != null ? (state.events || []).find((e) => e && e.id === fx.eventId) : null;
      return { locked: true, eventName: (ev && ev.name) || 'RLCS Matchday' };
    }
  }

  // 2. Any active 3v3 RLCS event (Qualifiers / Opens / Regionals / Majors / LCQ / Worlds) in progress today
  if (today) {
    for (const ev of (state.events || [])) {
      if (!ev || !ev.startDate) continue;
      const stg = String(ev.stage || '').toLowerCase();
      if (!stg || stg === 'done' || stg === 'pending' || stg === 'upcoming' || stg === 'scheduled') continue;
      const kind = String(ev.kind || '').toLowerCase();
      if (kind.includes('1v1') || kind.includes('2v2') || kind.includes('duel')) continue;
      const sDate = String(ev.startDate).slice(0, 10);
      const eDate = ev.endDate ? String(ev.endDate).slice(0, 10) : sDate;
      if (today < sDate || today > eDate) continue;
      // If event field is populated and user's team did not qualify (and has no fixture in it), don't lock them out
      if (Array.isArray(ev.field) && ev.field.length > 0 && !ev.field.includes(tid)) continue;
      return { locked: true, eventName: ev.name || 'RLCS Tournament' };
    }

    // 3. Active FIFAe World Cup where user is on a national squad
    const cups = (state.intl && Array.isArray(state.intl.cups)) ? state.intl.cups : [];
    for (const cup of cups) {
      if (!cup || !cup.startDate) continue;
      const stg = String(cup.stage || '').toLowerCase();
      if (!stg || stg === 'done' || stg === 'pending' || stg === 'upcoming') continue;
      const sDate = String(cup.startDate).slice(0, 10);
      const eDate = cup.endDate ? String(cup.endDate).slice(0, 10) : sDate;
      if (today < sDate || today > eDate) continue;
      const squads = cup.squads && typeof cup.squads === 'object' ? Object.values(cup.squads) : [];
      if (squads.some((arr) => Array.isArray(arr) && arr.includes(pid))) {
        return { locked: true, eventName: cup.name || 'FIFAe World Cup' };
      }
    }
  }

  return null;
}

function checkActivityQuota(pc, today) {
  const wk = isoWeekKey(today);
  if (pc.activities.weekKey !== wk) {
    pc.activities.weekKey = wk;
    pc.activities.weekCount = 0;
  }
  if (pc.activities.weekCount >= 2) {
    return { ok: false, error: 'Weekly limit reached (2/2 off-pitch sessions used this week). Advance to Monday.' };
  }
  if (pc.activities.lastDay === today) {
    return { ok: false, error: 'Already completed an off-pitch session today. Advance a day first.' };
  }
  return { ok: true };
}

function buildSideMatchFixture(engine, state, pc, { kind, targetId, partnerId, bestOf }) {
  const me = getUserPlayer(engine, state);
  if (!me) return { ok: false, error: 'Career player not found.' };
  const today = state.currentDate || '2026-09-01';
  const myTeam = typeof engine?.teamById === 'function' ? engine.teamById(state, state.userTeamId) : null;

  const bo = (kind === 'feer1v1' && Number(bestOf) === 7) ? 7 : 5;
  let bluePlayers = [];
  let orangePlayers = [];
  let header = 'PRO SHOWMATCH';
  let leftName = me.name;
  let leftAbbrev = makeAbbrev(me.name, 'YOU');
  let rightName = 'RIVAL';
  let rightAbbrev = 'OPP';
  let style = 'regional';
  let leftColor = '#0b6ef6';
  let rightColor = '#f97316';

  if (kind === 'sixmans') {
    const lobby = buildSixmansLobby(engine, state, pc);
    if (!lobby || lobby.orange.length < 1) return { ok: false, error: 'Not enough pro players available for RL6Mans.' };
    bluePlayers = lobby.blue;
    orangePlayers = lobby.orange;
    header = 'RL6MANS · RANK S';
    leftName = 'RL6MANS BLUE';
    leftAbbrev = 'BLUE';
    rightName = 'RL6MANS ORANGE';
    rightAbbrev = 'ORG';
    style = 'regional';
    leftColor = '#1d4ed8';
    rightColor = '#f97316';
  } else if (kind === 'feer1v1') {
    const opps = pickProOpponents(engine, state);
    let opp = targetId != null ? (state.players || []).find((p) => p && p.id === Number(targetId) && p.id !== me.id) : null;
    if (!opp && opps.length) opp = (state.players || []).find((p) => p && p.id === opps[0].id);
    if (!opp) return { ok: false, error: 'No eligible 1v1 opponent found.' };
    bluePlayers = [me];
    orangePlayers = [opp];
    header = `FEER 1v1 SHOWMATCH · Bo${bo}`;
    leftName = me.name;
    leftAbbrev = makeAbbrev(me.name, 'YOU');
    rightName = opp.name;
    rightAbbrev = makeAbbrev(opp.name, 'OPP');
    style = 'worlds';
    leftColor = '#0284c7';
    rightColor = '#f97316';
  } else if (kind === 'showmatch') {
    let partner = partnerId != null ? (state.players || []).find((p) => p && p.id === Number(partnerId) && p.id !== me.id) : null;
    if (!partner) {
      const mates = (state.players || []).filter((p) => p && !p.retired && p.teamId === state.userTeamId && p.id !== me.id)
        .sort((a, b) => (pc.chemistry[String(b.id)] || 55) - (pc.chemistry[String(a.id)] || 55));
      partner = mates[0] || (state.players || []).find((p) => p && !p.retired && p.id !== me.id);
    }
    const opps = pickProOpponents(engine, state);
    let opp1 = targetId != null ? (state.players || []).find((p) => p && p.id === Number(targetId) && p.id !== me.id && (!partner || p.id !== partner.id)) : null;
    if (!opp1 && opps.length) opp1 = (state.players || []).find((p) => p && p.id === opps[0].id && (!partner || p.id !== partner.id));
    let opp2 = opp1 ? (state.players || []).find((p) => p && !p.retired && p.teamId === opp1.teamId && p.id !== opp1.id && p.id !== me.id && (!partner || p.id !== partner.id)) : null;
    if (!opp2) {
      opp2 = (state.players || []).find((p) => p && !p.retired && p.id !== me.id && (!partner || p.id !== partner.id) && (!opp1 || p.id !== opp1.id));
    }
    if (!opp1) return { ok: false, error: 'No eligible 2v2 showmatch opponents found.' };
    bluePlayers = partner ? [me, partner] : [me];
    orangePlayers = opp2 ? [opp1, opp2] : [opp1];
    header = 'PRO 2v2 SHOWMATCH';
    leftName = partner ? `${me.name} & ${partner.name}` : me.name;
    leftAbbrev = makeAbbrev(me.name, 'BLU');
    rightName = opp2 ? `${opp1.name} & ${opp2.name}` : opp1.name;
    rightAbbrev = makeAbbrev(opp1.name, 'ORG');
    style = 'boston';
    leftColor = '#2563eb';
    rightColor = '#dc2626';
  } else {
    return { ok: false, error: 'Unsupported live match mode: ' + kind };
  }

  const fxId = SIDE_MATCH_ID_BASE + (pc.sideMatchSeq++);
  const fx = {
    id: fxId,
    __cpSideMatch: true,
    sideKind: kind,
    modeLabel: kind === 'sixmans' ? 'RL6Mans (3v3)' : kind === 'feer1v1' ? `Feer 1v1 (Bo${bo})` : 'Pro 2v2 Showmatch',
    date: today,
    homeId: state.userTeamId,
    awayId: SIDE_OPP_TEAM_ID,
    bestOf: bo,
    homeWins: 0,
    awayWins: 0,
    games: [],
    played: false,
    duelId: kind === 'sixmans' ? null : -99,
    blueIds: bluePlayers.map((p) => p.id),
    orangeIds: orangePlayers.map((p) => p.id),
    blueNames: bluePlayers.map((p) => p.name),
    orangeNames: orangePlayers.map((p) => p.name),
    blueCountries: bluePlayers.map((p) => p.country || p.nation || ''),
    orangeCountries: orangePlayers.map((p) => p.country || p.nation || ''),
    primaryOppId: orangePlayers[0] ? orangePlayers[0].id : null,
    primaryOppName: orangePlayers[0] ? orangePlayers[0].name : rightName,
    partnerId: bluePlayers[1] ? bluePlayers[1].id : null,
    partnerName: bluePlayers[1] ? bluePlayers[1].name : null,
    scorebug: {
      header: kind === 'sixmans'
        ? ['RL6MANS', 'RANK S · 3v3']
        : kind === 'feer1v1'
          ? ['FEER 1v1 SHOWMATCH', `BEST OF ${bo}`]
          : ['PRO 2v2 SHOWMATCH', `BEST OF ${bo}`],
      style,
      leftName,
      leftAbbrev,
      leftColor,
      leftCountry: (bluePlayers[0] && (bluePlayers[0].country || bluePlayers[0].nation)) || '',
      rightName,
      rightAbbrev,
      rightColor,
      rightCountry: (orangePlayers[0] && (orangePlayers[0].country || orangePlayers[0].nation)) || '',
    },
    rightTeam: {
      id: SIDE_OPP_TEAM_ID,
      name: rightName,
      abbrev: rightAbbrev,
      color: rightColor,
      colors: [rightColor, '#ffffff'],
      playerIds: orangePlayers.map((p) => p.id),
    },
    leftTeamName: myTeam ? myTeam.name : leftName,
  };
  return { ok: true, fx };
}

function finalizeSideMatchRewards(engine, state, pc, fx, isLivePlayed) {
  const me = getUserPlayer(engine, state);
  const w = getWallet(state);
  const bonuses = getOwnedBonuses(pc);
  const scale = ecoScale(engine, state);
  const today = state.currentDate || fx.date || '2026-09-01';
  const liveMult = isLivePlayed ? 1.25 : 1.0;
  const won = (fx.homeWins || 0) > (fx.awayWins || 0);
  const score = `${fx.homeWins || 0}-${fx.awayWins || 0}`;
  const rng = hashSeed(`${today}|fin|${fx.id}|${score}|${pc.activities.history.length}`);

  let summary = '';
  let detail = { won, score, livePlayed: !!isLivePlayed, kind: fx.sideKind };

  if (fx.sideKind === 'sixmans') {
    const baseXp = Math.round((won ? 120 + rng * 40 : 85 + rng * 30) * liveMult);
    const finalXp = Math.round(baseXp * (1 + bonuses.xpBonus));
    let ratingUp = 0;
    if (typeof engine?.grantXp === 'function') {
      ratingUp = engine.grantXp(state, baseXp) || 0;
    } else if (me) {
      me.strengthProgress = (me.strengthProgress || 0) + finalXp / 1000;
      if (me.strengthProgress >= 1) {
        me.rating = clamp((me.rating || 70) + 1, 40, 95);
        me.ratingExact = me.rating;
        me.strengthProgress -= 1;
        ratingUp = 1;
      }
    }
    const trustGain = won ? 2 : 1;
    if (Number.isFinite(Number(state.trust))) state.trust = clamp(Number(state.trust) + trustGain, 0, 100);

    const blueMates = (fx.blueIds || []).slice(1).map((id) => (state.players || []).find((p) => p && p.id === id)).filter(Boolean);
    let liveAssists = 0;
    if (isLivePlayed && Array.isArray(fx.games)) {
      for (const g of fx.games) {
        for (const pl of (g.players || [])) {
          if (pl && pl.team === 0) liveAssists += Number(pl.assists) || 0;
        }
      }
    }
    const chemGain = (won ? 3 : 1) + (liveAssists >= 2 ? 1 : 0);
    for (const bm of blueMates) {
      const k = String(bm.id);
      pc.chemistry[k] = clamp((pc.chemistry[k] ?? (bm.teamId === state.userTeamId ? 50 : 30)) + chemGain, 0, 100);
    }
    const fGain = Math.round((won ? 900 : 450) * liveMult * bonuses.prMult);
    addUserFollowers(engine, state, fGain);
    if (won && me) me.form = clamp((me.form || 0) + 1, -5, 5);

    const mateList = blueMates.map((p) => p.name).join(' & ') || 'pros';
    summary = `RL6Mans Rank S (${isLivePlayed ? 'Played' : 'Sim'}): ${won ? 'WON' : 'LOST'} ${score} · +${finalXp} XP${ratingUp ? ` (OVR +${ratingUp}!)` : ''}, +${trustGain} Trust, +${chemGain} Chem w/ ${mateList}`;
    detail = { ...detail, xp: finalXp, ratingUp, trustGain, followers: fGain, mates: mateList };

    if (won || isLivePlayed) {
      pushSocialPost(engine, state, {
        name: 'RL6Mans',
        handle: 'RL6Mans',
        club: 'Rank S',
        followers: 245000,
        text: `RANK S SERIES FINAL: ${me ? me.name : 'Player'} & ${mateList} ${won ? 'take' : 'drop'} a ${score} Bo5 against ${(fx.orangeNames || []).join(', ')}. ${won ? '🔥 +MMR' : 'GGs!'}`,
        viral: isLivePlayed ? 1.5 : 1.0,
      });
    }
    pc.sixmansSeed = (pc.sixmansSeed || 1) + 1;
  } else if (fx.sideKind === 'feer1v1') {
    const opp = fx.primaryOppId != null ? (state.players || []).find((p) => p && p.id === fx.primaryOppId) : null;
    const oppName = (opp && opp.name) || fx.primaryOppName || 'Pro';
    const boMult = fx.bestOf === 7 ? 1.3 : 1.0;
    const basePrize = won
      ? Math.round((1500 + Math.max(0, ((me && me.rating) || 70) - 65) * 115) * boMult * liveMult * scale)
      : Math.round((450 + Math.max(0, ((me && me.rating) || 70) - 65) * 30) * boMult * liveMult * scale);

    w.balance += basePrize;
    pc.legacy.lastWalletBalance = w.balance;
    pc.legacy.earnings.activities = (pc.legacy.earnings.activities || 0) + basePrize;
    pc.legacy.earnings.total = (pc.legacy.earnings.total || 0) + basePrize;

    const fGain = Math.round((won ? 4200 + rng * 3600 : 1200 + rng * 1000) * boMult * liveMult * bonuses.prMult);
    addUserFollowers(engine, state, fGain);
    if (won && me) me.form = clamp((me.form || 0) + 1, -5, 5);

    if (opp) {
      const hKey = String(opp.id);
      if (!pc.legacy.rivalH2H[hKey]) pc.legacy.rivalH2H[hKey] = { id: opp.id, name: opp.name, wins: 0, losses: 0 };
      pc.legacy.rivalH2H[hKey].name = opp.name;
      if (won) pc.legacy.rivalH2H[hKey].wins++;
      else pc.legacy.rivalH2H[hKey].losses++;

      if (state.cpY && state.cpY.playerRivalries) {
        const oppTm = typeof engine?.teamById === 'function' ? engine.teamById(state, opp.teamId) : null;
        if (!state.cpY.playerRivalries[hKey]) {
          state.cpY.playerRivalries[hKey] = {
            playerId: opp.id, name: opp.name, teamName: oppTm ? oppTm.name : 'RLCS',
            heat: 0, wins: 0, losses: 0, lastDate: today,
          };
        }
        state.cpY.playerRivalries[hKey].heat = clamp((state.cpY.playerRivalries[hKey].heat || 0) + (won ? 12 : 16), 0, 100);
        state.cpY.playerRivalries[hKey].lastDate = today;
      }
    }

    pushSocialPost(engine, state, {
      name: 'Feer',
      handle: 'FeerRL',
      club: 'Feer 1v1',
      followers: 510000,
      text: won
        ? `FEER 1v1 SHOWMATCH FINAL (Bo${fx.bestOf}): ${me ? me.name : 'Player'} defeats ${oppName} ${score}! 🔥 What a clinic — $${basePrize.toLocaleString()} prize!`
        : `FEER 1v1 SHOWMATCH FINAL (Bo${fx.bestOf}): ${oppName} takes down ${me ? me.name : 'Player'} ${fx.awayWins}-${fx.homeWins}! Absolute cinema. 🎬`,
      viral: isLivePlayed ? 2.1 : 1.7,
    });

    summary = `Feer 1v1 vs ${oppName} (${isLivePlayed ? 'Played' : 'Sim'}): ${won ? 'WON' : 'LOST'} ${score} · +$${basePrize.toLocaleString()}, +${fGain.toLocaleString()} followers`;
    detail = { ...detail, opponent: oppName, prize: basePrize, followers: fGain };
  } else {
    const opp = fx.primaryOppId != null ? (state.players || []).find((p) => p && p.id === fx.primaryOppId) : null;
    const oppName = (opp && opp.name) || fx.primaryOppName || 'Pro Duo';
    const partner = fx.partnerId != null ? (state.players || []).find((p) => p && p.id === fx.partnerId) : null;

    const basePrize = won
      ? Math.round((1300 + Math.max(0, ((me && me.rating) || 70) - 65) * 95) * liveMult * scale)
      : Math.round((380 + Math.max(0, ((me && me.rating) || 70) - 65) * 25) * liveMult * scale);

    w.balance += basePrize;
    pc.legacy.lastWalletBalance = w.balance;
    pc.legacy.earnings.activities = (pc.legacy.earnings.activities || 0) + basePrize;
    pc.legacy.earnings.total = (pc.legacy.earnings.total || 0) + basePrize;

    const fGain = Math.round((won ? 3100 + rng * 3000 : 950 + rng * 850) * liveMult * bonuses.prMult);
    addUserFollowers(engine, state, fGain);
    if (won && me) me.form = clamp((me.form || 0) + 1, -5, 5);

    let partnerChemGain = 0;
    if (partner) {
      let liveAst = 0;
      if (isLivePlayed && Array.isArray(fx.games)) {
        for (const g of fx.games) {
          for (const pl of (g.players || [])) {
            if (pl && pl.team === 0) liveAst += Number(pl.assists) || 0;
          }
        }
      }
      const pk = String(partner.id);
      partnerChemGain = (won ? 4 : 2) + (liveAst >= 2 ? 1 : 0);
      pc.chemistry[pk] = clamp((pc.chemistry[pk] ?? (partner.teamId === state.userTeamId ? 50 : 30)) + partnerChemGain, 0, 100);
    }
    if (opp) {
      const hKey = String(opp.id);
      if (!pc.legacy.rivalH2H[hKey]) pc.legacy.rivalH2H[hKey] = { id: opp.id, name: opp.name, wins: 0, losses: 0 };
      if (won) pc.legacy.rivalH2H[hKey].wins++;
      else pc.legacy.rivalH2H[hKey].losses++;
    }

    pushSocialPost(engine, state, {
      name: 'JohnnyBoi & Feer 2v2s',
      handle: 'rlshowmatches',
      club: '2v2 Showmatch',
      followers: 420000,
      text: won
        ? `2v2 SHOWMATCH FINAL: ${fx.scorebug.leftName} take down ${fx.scorebug.rightName} ${score}! 🔥 Prize: $${basePrize.toLocaleString()}`
        : `2v2 SHOWMATCH FINAL: ${fx.scorebug.rightName} edge out ${fx.scorebug.leftName} ${fx.awayWins}-${fx.homeWins} in a wild Bo5!`,
      viral: isLivePlayed ? 1.9 : 1.5,
    });

    summary = `2v2 Showmatch vs ${oppName} (${isLivePlayed ? 'Played' : 'Sim'}): ${won ? 'WON' : 'LOST'} ${score} · +$${basePrize.toLocaleString()}, +${fGain.toLocaleString()} followers${partner ? `, +${partnerChemGain} Chem w/ ${partner.name}` : ''}`;
    detail = { ...detail, opponent: oppName, partner: partner ? partner.name : null, prize: basePrize, followers: fGain };
  }

  const wk = isoWeekKey(today);
  if (pc.activities.weekKey !== wk) {
    pc.activities.weekKey = wk;
    pc.activities.weekCount = 0;
  }
  pc.activities.weekCount++;
  pc.activities.lastDay = today;
  pc.activities.history.unshift({ date: today, kind: fx.sideKind, summary });
  if (pc.activities.history.length > 20) pc.activities.history.length = 20;
  pc.noticeSeq++;
  pc.lastEvent = { seq: pc.noticeSeq, kind: fx.sideKind, won, msg: summary };
  return { ok: true, summary, detail, weekCount: pc.activities.weekCount, balance: w.balance };
}

// --- Feature 1: Buy Gear / Lifestyle Item ---
function handleBuyGear(engine, state, itemId) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Pro Life Shop is Player Career only.' };
  const item = SHOP_BY_ID[String(itemId || '')];
  if (!item) return { ok: false, error: 'Unknown shop item.' };
  if (pc.owned[item.id]) return { ok: false, error: 'You already own this item.' };

  if (item.cat !== 'luxury' && item.tier > 1) {
    const prevId = item.id.replace(/_\d+$/, '_' + (item.tier - 1));
    if (!pc.owned[prevId]) {
      const prev = SHOP_BY_ID[prevId];
      return { ok: false, error: `Buy ${prev ? prev.name : 'previous tier'} first.` };
    }
  }

  const price = itemPrice(engine, state, item);
  const w = getWallet(state);
  if ((w.balance || 0) < price) {
    return { ok: false, error: `Not enough personal funds (need $${price.toLocaleString()}).` };
  }

  w.balance = Math.max(0, Math.round(w.balance - price));
  pc.legacy.lastWalletBalance = w.balance;
  pc.legacy.earnings.spent = (pc.legacy.earnings.spent || 0) + price;
  pc.owned[item.id] = { date: state.currentDate || '', price };

  if (item.cat === 'luxury') {
    if (item.followersGain) addUserFollowers(engine, state, item.followersGain);
    if (item.trustGain && Number.isFinite(Number(state.trust))) {
      state.trust = clamp(Number(state.trust) + item.trustGain, 0, 100);
    }
    if (item.yPost) {
      pushSocialPost(engine, state, { mine: true, text: item.yPost, viral: 2.2, category: 'milestone' });
    }
  }

  pc.noticeSeq++;
  pc.lastEvent = { seq: pc.noticeSeq, kind: 'shop', msg: `Purchased ${item.name} (-$${price.toLocaleString()})` };
  return { ok: true, item: item.id, price, balance: w.balance };
}

// --- Feature 2a: Start Live Playable RLBot Match (6Mans / Feer 1v1 / 2v2 Showmatch) ---
function handleStartLiveMatch(engine, state, cmd) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Pro Life matches are Player Career only.' };
  const lock = activeTournamentLock(state);
  if (lock) return { ok: false, error: `Off-pitch matches are locked during ${lock.eventName}. Finish your 3v3 RLCS tournament first!` };
  const today = state.currentDate || '2026-09-01';
  const quota = checkActivityQuota(pc, today);
  if (!quota.ok) return quota;

  if (pc.liveMatch && !pc.liveMatch.played && pc.liveMatch.sideKind === cmd.kind && cmd.resume) {
    return { ok: true, fixtureId: pc.liveMatch.id, liveMatch: pc.liveMatch };
  }

  const built = buildSideMatchFixture(engine, state, pc, {
    kind: cmd.kind,
    targetId: cmd.targetId,
    partnerId: cmd.partnerId,
    bestOf: cmd.bestOf,
  });
  if (!built.ok) return built;
  pc.liveMatch = built.fx;
  return { ok: true, fixtureId: built.fx.id, liveMatch: built.fx };
}

function handleCancelLiveMatch(engine, state) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Player Career only.' };
  if (pc.liveMatch && state.pendingMatch === pc.liveMatch.id) {
    state.pendingMatch = null;
  }
  pc.liveMatch = null;
  pc.noticeSeq++;
  pc.lastEvent = { seq: pc.noticeSeq, kind: 'info', msg: 'Cancelled pending off-pitch live match (weekly slot refunded).' };
  return { ok: true };
}

// --- Feature 2b: Simulate 6Mans / Feer 1v1 / 2v2 Showmatch / Go Live Stream ---
function handleActivity(engine, state, kind, targetId, extra = {}) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Pro Life activities are Player Career only.' };
  const today = state.currentDate || '2026-09-01';
  const quota = checkActivityQuota(pc, today);
  if (!quota.ok) return quota;

  const me = getUserPlayer(engine, state);
  if (!me) return { ok: false, error: 'Career player not found.' };
  const bonuses = getOwnedBonuses(pc);
  const scale = ecoScale(engine, state);
  const w = getWallet(state);
  const rng = hashSeed(`${today}|${kind}|${pc.activities.history.length}|${me.rating}|${targetId || 0}`);

  if (kind === 'sixmans' || kind === 'feer1v1' || kind === 'showmatch') {
    const lock = activeTournamentLock(state);
    if (lock) return { ok: false, error: `Off-pitch matches are locked during ${lock.eventName}. Finish your 3v3 RLCS tournament first!` };
    const built = buildSideMatchFixture(engine, state, pc, {
      kind,
      targetId,
      partnerId: extra.partnerId,
      bestOf: extra.bestOf,
    });
    if (!built.ok) return built;
    const fx = built.fx;
    const blueAvg = fx.blueIds.reduce((s, id) => s + ((engine.playerById(state, id)?.rating) || 75), 0) / Math.max(1, fx.blueIds.length);
    const orangeAvg = fx.orangeIds.reduce((s, id) => s + ((engine.playerById(state, id)?.rating) || 75), 0) / Math.max(1, fx.orangeIds.length);
    const myPow = blueAvg + (me.form || 0) * 1.2 + bonuses.rigTier * 0.7;
    const winChance = clamp(0.5 + (myPow - orangeAvg) * 0.035, 0.2, 0.84);
    const need = Math.floor(fx.bestOf / 2) + 1;
    let hw = 0;
    let aw = 0;
    let g = 0;
    while (hw < need && aw < need && g < fx.bestOf) {
      const r = hashSeed(`${today}|sim|${fx.id}|${g}|${winChance.toFixed(3)}`);
      if (r < winChance) hw++;
      else aw++;
      g++;
    }
    fx.homeWins = hw;
    fx.awayWins = aw;
    fx.played = true;
    return finalizeSideMatchRewards(engine, state, pc, fx, false);
  }

  if (kind === 'stream') {
    const followers = Math.max(2000, Number(me.followers) || 10000);
    const evIdx = Math.floor(rng * STREAM_EVENTS.length) % STREAM_EVENTS.length;
    const ev = STREAM_EVENTS[evIdx];
    const viewerFactor = Math.min(4.2, 0.7 + Math.log10(followers / 1000 + 1) * 1.25);
    const cash = Math.round((450 * viewerFactor * bonuses.streamMult * ev.pMult) * scale);
    const fGain = Math.round((1100 * viewerFactor * bonuses.streamMult * ev.fMult * bonuses.prMult));

    w.balance += cash;
    pc.legacy.lastWalletBalance = w.balance;
    pc.legacy.earnings.activities = (pc.legacy.earnings.activities || 0) + cash;
    pc.legacy.earnings.total = (pc.legacy.earnings.total || 0) + cash;
    addUserFollowers(engine, state, fGain);

    let trustNote = '';
    if (ev.rage && !bonuses.rageShield) {
      if (Number.isFinite(Number(state.trust))) state.trust = clamp(Number(state.trust) - 1, 0, 100);
      trustNote = ' (-1 Trust from tilt clip)';
    } else if (ev.trustDelta > 0) {
      if (Number.isFinite(Number(state.trust))) state.trust = clamp(Number(state.trust) + ev.trustDelta, 0, 100);
      trustNote = ` (+${ev.trustDelta} Trust)`;
    } else if (ev.rage && bonuses.rageShield) {
      trustNote = ' (Sports Psych kept you calm!)';
    }

    pushSocialPost(engine, state, { mine: true, text: ev.yLine, viral: ev.fMult });
    const summary = `Live Stream (${ev.title}): +$${cash.toLocaleString()}, +${fGain.toLocaleString()} followers${trustNote}`;
    const wk = isoWeekKey(today);
    if (pc.activities.weekKey !== wk) {
      pc.activities.weekKey = wk;
      pc.activities.weekCount = 0;
    }
    pc.activities.weekCount++;
    pc.activities.lastDay = today;
    pc.activities.history.unshift({ date: today, kind: 'stream', summary });
    if (pc.activities.history.length > 20) pc.activities.history.length = 20;
    pc.noticeSeq++;
    pc.lastEvent = { seq: pc.noticeSeq, kind: 'stream', msg: summary };
    return { ok: true, summary, detail: { event: ev.title, cash, followers: fGain, rageBlocked: ev.rage && bonuses.rageShield }, weekCount: pc.activities.weekCount, balance: w.balance };
  }

  return { ok: false, error: 'Unknown activity type.' };
}

// --- Feature 3: Teammate Chemistry & Pro Friend Recruiting ---
function handleChemHangout(engine, state, targetId) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Chemistry hangouts are Player Career only.' };
  const today = state.currentDate || '2026-09-01';
  const wk = isoWeekKey(today);
  if (pc.chemMeta.lastHangoutWeek === wk) {
    return { ok: false, error: 'Already queued Ranked 2s this week. Available again Monday.' };
  }
  const me = getUserPlayer(engine, state);
  const target = (state.players || []).find((p) => p && !p.retired && p.id === Number(targetId) && (!me || p.id !== me.id));
  if (!target) return { ok: false, error: 'Player not found.' };

  const rng = hashSeed(`${today}|hangout|${target.id}|${pc.chemMeta.hangoutCount}`);
  const gain = 3 + Math.floor(rng * 3);
  const k = String(target.id);
  const base = pc.chemistry[k] != null ? pc.chemistry[k] : (target.teamId === state.userTeamId ? 50 : 30);
  pc.chemistry[k] = clamp(base + gain, 0, 100);

  if (me) me.morale = clamp((me.morale || 70) + 2, 0, 100);
  target.morale = clamp((target.morale || 70) + 2, 0, 100);

  pc.chemMeta.lastHangoutWeek = wk;
  pc.chemMeta.hangoutCount = (pc.chemMeta.hangoutCount || 0) + 1;

  const isMate = target.teamId === state.userTeamId;
  const msg = `Queued Ranked 2s with ${target.name}: Chemistry +${gain} (${pc.chemistry[k]}/100)${isMate ? ' · Squad morale +2' : ''}`;
  if (pc.chemistry[k] >= 80 && rng > 0.5) {
    pushSocialPost(engine, state, {
      mine: true,
      text: `Unstoppable duo chemistry with @${String(target.name).toLowerCase().replace(/[^a-z0-9]/g, '')} in 2s tonight 🔥🤝`,
      viral: 1.2,
    });
  }
  pc.noticeSeq++;
  pc.lastEvent = { seq: pc.noticeSeq, kind: 'chem', msg };
  return { ok: true, msg, chemistry: pc.chemistry[k], avgTeamChem: getTeamAvgChemistry(state, pc) };
}

function handleRecruitFriend(engine, state, targetId) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Pro recruiting is Player Career only.' };
  const me = getUserPlayer(engine, state);
  if (!me) return { ok: false, error: 'Player not found.' };

  const target = (state.players || []).find((p) => p && !p.retired && p.id === Number(targetId) && p.id !== me.id && p.teamId !== state.userTeamId);
  if (!target) return { ok: false, error: 'Pick a pro currently on another club.' };

  const chem = pc.chemistry[String(target.id)] ?? 35;
  if (chem < 65) return { ok: false, error: `Build Chemistry to 65+ with ${target.name} first (currently ${chem}).` };
  if ((me.rating || 0) < 78) return { ok: false, error: 'Reach 78+ OVR star status before pitching signings to your org.' };
  const trust = Number.isFinite(Number(state.trust)) ? Number(state.trust) : 65;
  if (trust < 60) return { ok: false, error: `Need 60+ Manager Trust to pitch a signing (currently ${Math.round(trust)}).` };

  const today = state.currentDate || '2026-09-01';
  if (pc.chemMeta.lastRecruitDate && daysBetweenIso(pc.chemMeta.lastRecruitDate, today) < 14) {
    const wait = 14 - daysBetweenIso(pc.chemMeta.lastRecruitDate, today);
    return { ok: false, error: `Wait ${wait} more day(s) before pitching another roster move.` };
  }

  const myTeam = typeof engine?.teamById === 'function' ? engine.teamById(state, state.userTeamId) : null;
  const oppTeam = typeof engine?.teamById === 'function' ? engine.teamById(state, target.teamId) : null;
  pc.chemMeta.lastRecruitDate = today;
  pc.chemistry[String(target.id)] = clamp(chem + 3, 0, 100);
  const fGain = Math.round(3200 * getOwnedBonuses(pc).prMult);
  addUserFollowers(engine, state, fGain);

  pushSocialPost(engine, state, {
    name: 'ShiftRLCS',
    handle: 'ShiftRLE',
    club: 'RLCS Insider',
    followers: 310000,
    text: `SOURCES: ${me.name} has been pushing ${myTeam ? myTeam.name : 'management'} to explore a move for close friend ${target.name}${oppTeam ? ` (${oppTeam.name})` : ''} ahead of the next transfer window. 👀`,
    viral: 1.9,
  });
  pushSocialPost(engine, state, {
    authorId: target.id,
    name: target.name,
    club: oppTeam ? oppTeam.name : 'RLCS',
    followers: target.followers || 85000,
    text: `@${String(me.name).toLowerCase().replace(/[^a-z0-9]/g, '')} 👀👀🤝`,
    viral: 1.4,
  });

  if (Array.isArray(state.inbox)) {
    state.inbox.unshift({
      id: (state.nextId = (state.nextId || 6000) + 1),
      date: today,
      from: 'Club Management',
      subject: `Scouting Note: ${target.name}`,
      body: `We saw your recommendation regarding ${target.name}. Our scouts have added them to our shortlist for the upcoming window if budget and roster spots align.`,
      unread: true,
    });
  }

  const msg = `Pitched ${target.name} to ${myTeam ? myTeam.name : 'management'}! ShiftRLCS rumor posted (+${fGain.toLocaleString()} followers)`;
  pc.noticeSeq++;
  pc.lastEvent = { seq: pc.noticeSeq, kind: 'recruit', msg };
  return { ok: true, msg };
}

// --- Feature 4: Post-Match Press Conferences ---
function maybeQueuePressConference(engine, state, fixtureOrCtx) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return null;
  const me = getUserPlayer(engine, state);
  if (!me || state.userTeamId == null) return null;

  const fx = fixtureOrCtx;
  if (!fx || fx.__cpSideMatch) return null;
  const isHome = fx.homeId === state.userTeamId;
  const isAway = fx.awayId === state.userTeamId;
  if (!isHome && !isAway) return null;

  const fxKey = String(fx.id || `${state.currentDate}|${fx.homeId}|${fx.awayId}`);
  if (pc.interviews.seenFixIds[fxKey]) return null;

  const oppId = isHome ? fx.awayId : fx.homeId;
  const oppTeam = typeof engine?.teamById === 'function' ? engine.teamById(state, oppId) : (state.teams || []).find((t) => t && t.id === oppId);
  const myScore = isHome ? (fx.homeWins ?? fx.homeScore ?? 0) : (fx.awayWins ?? fx.awayScore ?? 0);
  const oppScore = isHome ? (fx.awayWins ?? fx.awayScore ?? 0) : (fx.homeWins ?? fx.homeScore ?? 0);
  const won = fx.winnerId != null ? (fx.winnerId === state.userTeamId) : (myScore >= oppScore);

  const oppPlayers = (state.players || []).filter((p) => p && !p.retired && p.teamId === oppId);
  const rivals = (state.cpY && state.cpY.playerRivalries) || {};
  let oppStar = oppPlayers.find((p) => rivals[String(p.id)] && (rivals[String(p.id)].heat || 0) >= 15)
    || oppPlayers.sort((a, b) => (b.rating || 0) - (a.rating || 0))[0]
    || null;

  if (oppStar && rivals[String(oppStar.id)]) {
    const hKey = String(oppStar.id);
    if (!pc.legacy.rivalH2H[hKey]) pc.legacy.rivalH2H[hKey] = { id: oppStar.id, name: oppStar.name, wins: 0, losses: 0 };
    if (won) pc.legacy.rivalH2H[hKey].wins++;
    else pc.legacy.rivalH2H[hKey].losses++;
  }

  const ev = fx.eventId != null ? (state.events || []).find((e) => e && e.id === fx.eventId) : null;
  const evKind = String((ev && ev.kind) || fx.eventKind || '').toLowerCase();
  const stage = String(fx.stage || fx.round || '').toLowerCase();
  const isBigEvent = /world|major|cup|lan|playoff|final|semi|quarter|bracket|duel/.test(evKind + ' ' + stage);
  const isRivalMatch = !!(oppStar && rivals[String(oppStar.id)] && (rivals[String(oppStar.id)].heat || 0) >= 15);
  const recentHist = pc.interviews.history[0];
  const quietDays = recentHist ? daysBetweenIso(recentHist.date, state.currentDate) : 99;

  if (!isBigEvent && !isRivalMatch && quietDays < 10) {
    pc.interviews.seenFixIds[fxKey] = true;
    return null;
  }

  pc.interviews.seenFixIds[fxKey] = true;
  const tpl = won ? PRESS_TEMPLATES.win : PRESS_TEMPLATES.loss;
  const oppName = oppTeam ? oppTeam.name : 'the opposition';
  const rivalOrOpp = oppStar ? oppStar.name : oppName;
  const fillTxt = (s) => s.replace(/\{opp\}/g, oppName).replace(/\{rivalOrOpp\}/g, rivalOrOpp);

  pc.interviews.pending = {
    id: fxKey,
    date: state.currentDate || '2026-09-01',
    eventName: (ev && ev.name) || (isRivalMatch ? 'Rivalry Showdown' : 'RLCS Series'),
    oppName,
    oppStarId: oppStar ? oppStar.id : null,
    oppStarName: oppStar ? oppStar.name : null,
    won,
    score: `${myScore}-${oppScore}`,
    prompt: fillTxt(tpl.prompt),
    options: [
      { tone: 'humble', label: tpl.humble.label, quote: fillTxt(tpl.humble.quote), effects: '+1 Trust · +1 Morale · +450 Fans' },
      { tone: 'cocky',  label: tpl.cocky.label,  quote: fillTxt(tpl.cocky.quote),  effects: 'Modest Fans · +10 Rivalry Heat · -1 Trust Risk' },
      { tone: 'team',   label: tpl.team.label,   quote: fillTxt(tpl.team.quote),   effects: '+1 Squad Chem · +2 Squad Morale · +1 Trust' },
    ],
  };
  return pc.interviews.pending;
}

function scanRecentMatchesForPress(engine, state) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc || pc.interviews.pending) return;
  const today = state.currentDate || '';
  const allFix = [];
  if (Array.isArray(state.fixtures)) allFix.push(...state.fixtures);
  for (const ev of (state.events || [])) {
    if (ev && Array.isArray(ev.matches)) {
      for (const m of ev.matches) {
        if (m) allFix.push({ ...m, eventId: ev.id, eventKind: ev.kind });
      }
    }
  }
  for (const fx of allFix) {
    if (!fx || fx.__cpSideMatch || !(fx.played || fx.done || fx.winnerId != null)) continue;
    if (fx.homeId !== state.userTeamId && fx.awayId !== state.userTeamId) continue;
    if (fx.date && today && Math.abs(daysBetweenIso(fx.date, today)) > 3) continue;
    const queued = maybeQueuePressConference(engine, state, fx);
    if (queued) break;
  }
}

function handleInterview(engine, state, tone) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Press Conferences are Player Career only.' };
  const pending = pc.interviews.pending;
  if (!pending) return { ok: false, error: 'No pending press conference.' };
  const me = getUserPlayer(engine, state);
  if (!me) return { ok: false, error: 'Career player not found.' };

  const bonuses = getOwnedBonuses(pc);
  const opt = (pending.options || []).find((o) => o.tone === tone) || pending.options[0];
  let summary = '';

  if (tone === 'humble') {
    const fGain = Math.round(450 * bonuses.prMult);
    addUserFollowers(engine, state, fGain);
    if (Number.isFinite(Number(state.trust))) state.trust = clamp(Number(state.trust) + 1, 0, 100);
    me.morale = clamp((me.morale || 70) + 1, 0, 100);
    summary = `Humble presser: +1 Trust, +1 Morale, +${fGain.toLocaleString()} followers`;
  } else if (tone === 'cocky') {
    const fGain = Math.round((pending.won ? 1500 : 850) * bonuses.prMult);
    addUserFollowers(engine, state, fGain);
    let trustLoss = pending.won ? (bonuses.rageShield ? 0 : 1) : (bonuses.rageShield ? 1 : 2);
    if (trustLoss > 0 && Number.isFinite(Number(state.trust))) {
      state.trust = clamp(Number(state.trust) - trustLoss, 0, 100);
    }
    if (pending.oppStarId != null && state.cpY && state.cpY.playerRivalries) {
      const rKey = String(pending.oppStarId);
      if (!state.cpY.playerRivalries[rKey]) {
        state.cpY.playerRivalries[rKey] = {
          playerId: pending.oppStarId,
          name: pending.oppStarName || pending.oppName,
          teamName: pending.oppName,
          heat: 0, wins: 0, losses: 0, lastDate: state.currentDate || '',
        };
      }
      state.cpY.playerRivalries[rKey].heat = clamp((state.cpY.playerRivalries[rKey].heat || 0) + 10, 0, 100);
    }
    summary = `Villain Arc presser: +${fGain.toLocaleString()} followers${pending.oppStarName ? `, +10 Heat vs ${pending.oppStarName}` : ''}${trustLoss ? `, -${trustLoss} Trust` : ''}`;
  } else {
    const fGain = Math.round(550 * bonuses.prMult);
    addUserFollowers(engine, state, fGain);
    if (Number.isFinite(Number(state.trust))) state.trust = clamp(Number(state.trust) + 1, 0, 100);
    const mates = (state.players || []).filter((p) => p && !p.retired && p.teamId === state.userTeamId);
    for (const m of mates) {
      m.morale = clamp((m.morale || 70) + 2, 0, 100);
      if (m.id !== me.id) {
        const k = String(m.id);
        pc.chemistry[k] = clamp((pc.chemistry[k] ?? 50) + 1, 0, 100);
      }
    }
    summary = `Team-First presser: +1 Squad Chemistry, +2 Squad Morale, +1 Trust, +${fGain.toLocaleString()} followers`;
  }

  pushSocialPost(engine, state, {
    name: 'RLCS Broadcast Desk',
    handle: 'RLEsports',
    club: 'RLCS Press',
    followers: 950000,
    text: `🎙️ ${me.name} after ${pending.won ? 'defeating' : 'falling to'} ${pending.oppName} (${pending.score}): ${opt.quote}`,
    viral: tone === 'cocky' ? 2.4 : 1.3,
  });

  pc.interviews.history.unshift({
    date: state.currentDate || pending.date,
    eventName: pending.eventName,
    oppName: pending.oppName,
    won: pending.won,
    score: pending.score,
    tone,
    summary,
  });
  if (pc.interviews.history.length > 15) pc.interviews.history.length = 15;
  pc.interviews.pending = null;
  pc.noticeSeq++;
  pc.lastEvent = { seq: pc.noticeSeq, kind: 'interview', msg: summary };
  return { ok: true, summary };
}

// --- Feature 5: Legacy, Trophy Room & Live GOAT Ranking ---
function computeLegacyAndGoat(engine, state, pc, bonuses) {
  const me = getUserPlayer(engine, state);
  const counts = { worlds: 0, majors: 0, worldcups: 0, regionals: 0, duels: 0, mvps: 0 };
  const trophies = [];
  const seenKey = new Set();

  const pushTrophy = (key, kind, label, season) => {
    if (seenKey.has(key)) return;
    seenKey.add(key);
    trophies.push({ kind, label, season: season || null });
    if (kind === 'worlds') counts.worlds++;
    else if (kind === 'major') counts.majors++;
    else if (kind === 'worldcup') counts.worldcups++;
    else if (kind === 'duel') counts.duels++;
    else if (kind === 'mvp') counts.mvps++;
    else counts.regionals++;
  };

  const rawTitles = [].concat((me && me.titles) || [], (me && me.awards) || []);
  for (let i = 0; i < rawTitles.length; i++) {
    const t = rawTitles[i];
    if (!t) continue;
    const str = typeof t === 'string' ? t : `${t.kind || ''} ${t.eventKind || ''} ${t.event || ''} ${t.label || ''} ${t.id || ''}`;
    const low = str.toLowerCase();
    const s = (t && t.season) || null;
    if (low.includes('mvp')) {
      pushTrophy(`mvp_${t.eventId || i}`, 'mvp', (t && (t.event || t.label)) ? `${t.event || t.label} MVP` : 'Event MVP', s);
    } else if (low.includes('world_champion') || (low.includes('world') && !low.includes('cup'))) {
      pushTrophy(`w_${t.eventId || t.id || i}`, 'worlds', (t && (t.event || t.label)) || 'RLCS World Champion', s);
    } else if (low.includes('world cup') || low.includes('fifae') || low.includes('worldcup')) {
      pushTrophy(`wc_${t.eventId || t.id || i}`, 'worldcup', (t && (t.event || t.label)) || 'FIFAe World Cup', s);
    } else if (low.includes('major')) {
      pushTrophy(`m_${t.eventId || t.id || i}`, 'major', (t && (t.event || t.label)) || 'RLCS Major Champion', s);
    } else if (low.includes('1v1') || low.includes('2v2') || low.includes('duel')) {
      pushTrophy(`d_${t.eventId || t.id || i}`, 'duel', (t && (t.event || t.label)) || 'RLCS Duel Champion', s);
    } else if (low.includes('regional') || low.includes('open') || low.includes('champ')) {
      pushTrophy(`r_${t.eventId || t.id || i}`, 'regional', (t && (t.event || t.label)) || 'RLCS Regional Champion', s);
    }
  }

  for (const ev of (state.events || [])) {
    if (!ev || ev.championId !== state.userTeamId || (ev.stage !== 'done' && !ev.done)) continue;
    const k = String(ev.kind || '').toLowerCase();
    if (k === 'worlds') pushTrophy(`ev_${ev.id}`, 'worlds', ev.name || 'RLCS World Championship', ev.season);
    else if (k === 'major') pushTrophy(`ev_${ev.id}`, 'major', ev.name || 'RLCS Major', ev.season);
    else if (k === 'regional' || k === 'open') pushTrophy(`ev_${ev.id}`, 'regional', ev.name || 'RLCS Regional', ev.season);
  }

  const peakRating = Math.max(pc.legacy.peakRating || 0, Math.round((me && me.rating) || 0));
  const seasonsActive = Math.max(1, Object.keys(pc.legacy.seasonsSeen || {}).length);
  const peakBonus = peakRating > 80 ? (peakRating - 80) * 2 : 0;
  const userScore = Math.round(
    counts.worlds * 35
    + counts.worldcups * 22
    + counts.majors * 18
    + counts.duels * 12
    + counts.mvps * 10
    + counts.regionals * 6
    + peakBonus
    + seasonsActive * 2
    + (bonuses.luxuryGoatPts || 0)
  );

  // Build live GOAT board combining all RLCS Legends + EVERY active pro player in the save!
  const byNorm = new Map();
  const normKey = (nm) => String(nm || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const leg of RLCS_GOAT_LEGENDS) {
    byNorm.set(normKey(leg.name), { ...leg, activeInSave: false });
  }
  const teamByIdSafe = (tid) => (typeof engine?.teamById === 'function' ? engine.teamById(state, tid) : (state.teams || []).find((t) => t && t.id === tid));
  for (const p of (state.players || [])) {
    if (!p || p.id === state.userPlayerId || p.isUser) continue;
    const nk = normKey(p.name);
    if (!nk) continue;
    let pW = 0, pM = 0, pR = 0, pMvp = 0, pWc = 0;
    const ptsArr = [].concat(p.titles || [], p.awards || []);
    for (const t of ptsArr) {
      if (!t) continue;
      const low = (typeof t === 'string' ? t : `${t.kind || ''} ${t.eventKind || ''} ${t.event || ''} ${t.label || ''} ${t.id || ''}`).toLowerCase();
      if (low.includes('mvp')) pMvp++;
      else if (low.includes('world_champion') || (low.includes('world') && !low.includes('cup'))) pW++;
      else if (low.includes('world cup') || low.includes('fifae')) pWc++;
      else if (low.includes('major')) pM++;
      else if (low.includes('regional') || low.includes('open') || low.includes('champ')) pR++;
    }
    const pr = Math.round(p.rating || 70);
    const tm = p.teamId >= 0 ? teamByIdSafe(p.teamId) : null;
    const existing = byNorm.get(nk);
    if (existing) {
      // Layer newly-earned in-save career titles & peak onto legend baseline (only counts titles beyond baseline if higher, or adds in-save awards)
      const extraScore = pW * 35 + pWc * 22 + pM * 18 + pMvp * 10 + pR * 6;
      existing.worlds = Math.max(existing.worlds, pW);
      existing.majors = Math.max(existing.majors, pM);
      existing.regionals = Math.max(existing.regionals, pR);
      existing.mvps = Math.max(existing.mvps, pMvp);
      existing.peak = Math.max(existing.peak, pr);
      existing.score = Math.max(existing.score, existing.score + Math.round(extraScore * 0.5));
      existing.activeInSave = true;
      if (tm) existing.club = tm.name;
    } else if (pr >= 78 || (pW + pM + pR + pMvp) > 0) {
      const pPeakBonus = pr > 80 ? (pr - 80) * 2 : 0;
      const pScore = Math.round(pW * 35 + pWc * 22 + pM * 18 + pMvp * 10 + pR * 6 + pPeakBonus + 4);
      byNorm.set(nk, {
        id: 'pro_' + p.id,
        name: p.name,
        region: (tm && tm.region) || p.region || 'RLCS',
        club: tm ? tm.name : 'Free Agent',
        worlds: pW,
        majors: pM,
        regionals: pR,
        mvps: pMvp,
        peak: pr,
        score: pScore,
        note: tm ? `Active Pro · ${tm.name}` : 'Active RLCS Pro',
        activeInSave: true,
      });
    }
  }

  const userRow = {
    id: 'user',
    isUser: true,
    name: (me && me.name) || 'You',
    region: 'YOU',
    worlds: counts.worlds,
    majors: counts.majors,
    regionals: counts.regionals,
    mvps: counts.mvps,
    peak: peakRating,
    score: userScore,
    note: `${seasonsActive} Season${seasonsActive > 1 ? 's' : ''} · ${bonuses.luxuryOwned.length} Luxury Milestone${bonuses.luxuryOwned.length === 1 ? '' : 's'}`,
  };

  const fullBoard = [...Array.from(byNorm.values()), userRow]
    .sort((a, b) => b.score - a.score || b.worlds - a.worlds || b.majors - a.majors || b.peak - a.peak)
    .map((row, idx) => ({ ...row, rank: idx + 1 }));

  const rankedUser = fullBoard.find((r) => r.isUser) || { ...userRow, rank: fullBoard.length };
  const userRank = rankedUser.rank;
  const nextLegend = userRank > 1 ? fullBoard[userRank - 2] : null;
  const ptsToNext = nextLegend ? Math.max(1, nextLegend.score - userScore) : 0;
  const top11 = fullBoard.slice(0, 11);

  return {
    counts,
    trophies,
    peakRating,
    seasonsActive,
    userScore,
    userRank,
    totalRanked: fullBoard.length,
    userRow: rankedUser,
    nextLegend: nextLegend ? { name: nextLegend.name, score: nextLegend.score, ptsNeeded: ptsToNext } : null,
    leaderboard: top11,
    leaderboard25: fullBoard.slice(0, 25),
    clubs: pc.legacy.clubs,
    rivalH2H: Object.values(pc.legacy.rivalH2H || {}).sort((a, b) => (b.wins + b.losses) - (a.wins + a.losses)),
    earnings: pc.legacy.earnings,
  };
}

// --- INTERCONTINENTAL TRANSFERS (Both Player Career & Manager Career!) ---
// Allows cross-region offers for the user in Player Career AND cross-region
// AI club signings in BOTH Player Career and Manager Career during transfer windows.
function safePlayerValue(engine, state, player) {
  let v = NaN;
  if (typeof engine?.playerValue === 'function') {
    try {
      v = Number(engine.playerValue(state, player));
    } catch { v = NaN; }
  }
  if (!Number.isFinite(v) || v <= 0) {
    const r = Math.max(40, Number(player && player.rating) || 70);
    const scale = ecoScale(engine, state);
    v = Math.round(Math.max(2000, Math.pow(Math.max(1, r - 50), 2) * 35) * scale);
  }
  return Math.max(1000, Math.round(v / 1000) * 1000);
}

function safePlayerWage(engine, state, player, club) {
  let w = NaN;
  if (club && typeof engine?.careerWageAt === 'function') {
    try { w = Number(engine.careerWageAt(state, player, club)); } catch { w = NaN; }
  }
  if ((!Number.isFinite(w) || w <= 0) && typeof engine?.wageFor === 'function') {
    try { w = Number(engine.wageFor(player, state)); } catch { w = NaN; }
  }
  if (!Number.isFinite(w) || w <= 0) {
    w = Math.max(100, Number(player && player.wage) || Math.round(800 * ecoScale(engine, state)));
  }
  return Math.max(100, Math.round(w / 50) * 50);
}

function pushVanillaInbox(state, entry) {
  if (!Array.isArray(state.inbox)) state.inbox = [];
  state.inbox.push({
    id: (state.nextId = (state.nextId || 6500) + 1),
    date: state.currentDate || '2026-09-01',
    unread: true,
    resolved: false,
    ...entry,
  });
  if (state.inbox.length > 120) {
    state.inbox.splice(0, state.inbox.length - 120);
  }
}

function getCareerMoveStore(state) {
  if (!state.careerMove || !Array.isArray(state.careerMove.offers)) {
    state.careerMove = { offers: [], request: false, lastBidOn: null, nextId: 1 };
  }
  // Migrate any orphaned offers from v1.2.0's plural state.careerMoves into vanilla's singular state.careerMove
  if (state.careerMoves && Array.isArray(state.careerMoves.offers) && state.careerMoves.offers.length) {
    const cm = state.careerMove;
    for (const old of state.careerMoves.offers) {
      if (!old) continue;
      old.id = cm.nextId++;
      cm.offers.push(old);
    }
    if (cm.offers.length > 20) cm.offers = cm.offers.slice(-20);
    delete state.careerMoves;
  }
  return state.careerMove;
}

// Auto-repair stale v1.2.0 intercontinental offers (orphaned state.careerMoves, status: 'open', or NaN fee) on load
// ============================================================================
// Cross-Region Player Transfer Fix:
// Vanilla answerCareerOffer / processCareerBids never updates state.userRegion
// when a Player Career user signs with a club in another region (e.g. EU -> NA),
// leaving all subsequent Opens simming in the old region and skipping the user!
// Auto-syncs state.userRegion, pending/unstarted Opens & 1v1/2v2 Duels, and
// auto-heals already-affected saves (like v1.2.1 saves) immediately on load.
// ============================================================================
function syncUserRegionAfterCrossRegionMove(engine, state, rand) {
  if (!state || !state.real || state.userTeamId == null) return null;
  const myTeam = (state.teams || []).find((t) => t && !t.national && t.id === state.userTeamId);
  if (!myTeam || !myTeam.region) return null;
  const newRegion = myTeam.region;
  const oldRegion = state.userRegion;
  if (!oldRegion || oldRegion === newRegion) return null;

  state.userRegion = newRegion;
  const removedFxIds = new Set();
  let redrawnEvents = 0;

  for (const ev of (state.events || [])) {
    if (!ev || ev.stage === 'done') continue;
    if (ev.kind === 'major' || ev.kind === 'worlds') continue;
    if (ev.regionId === oldRegion) ev.regionId = newRegion;

    // If an Open or LCQ was already drawn for the OLD region but has ZERO played matches,
    // clear its stale old-region fixtures and reset to 'pending' so it re-draws for newRegion!
    const evFxs = (state.fixtures || []).filter((f) => f && f.eventId === ev.id);
    const anyPlayed = evFxs.some((f) => f.played || (Array.isArray(f.games) && f.games.length > 0));
    if (!anyPlayed && ev.stage !== 'pending') {
      for (const f of evFxs) removedFxIds.add(f.id);
      ev.stage = 'pending';
      ev.opened = false;
      ev.field = [];
      ev.groups = [];
      ev.slots = [];
      ev.placings = [];
      ev.championId = null;
      delete ev.__cpTop32Done;
      delete ev.cpQualifier;
      redrawnEvents++;
    }
  }

  // Also sync unplayed regional 1v1 / 2v2 RLCS duel events
  if (state.duels && Array.isArray(state.duels.events)) {
    for (const d of state.duels.events) {
      if (!d || d.stage === 'done' || d.kind === 'finals') continue;
      if (d.regionId === oldRegion) {
        const dFxs = (state.fixtures || []).filter((f) => f && f.duelId === d.id);
        const anyPlayed = dFxs.some((f) => f.played || (Array.isArray(f.games) && f.games.length > 0));
        if (!anyPlayed) {
          d.regionId = newRegion;
          if (d.stage !== 'pending') {
            for (const f of dFxs) removedFxIds.add(f.id);
            d.stage = 'pending';
            d.opened = false;
            d.field = [];
            d.groups = [];
            d.slots = [];
          }
        }
      }
    }
  }

  if (removedFxIds.size > 0 && Array.isArray(state.fixtures)) {
    state.fixtures = state.fixtures.filter((f) => !f || !removedFxIds.has(f.id));
    if (state.pendingMatch != null && removedFxIds.has(state.pendingMatch)) {
      state.pendingMatch = null;
    }
  }

  // Immediately re-draw any due event in the new region via vanilla progressEvents
  if (redrawnEvents > 0 && engine && typeof engine.progressEvents === 'function') {
    try {
      const rng = typeof rand === 'function' ? rand : () => 0.5;
      engine.progressEvents(state, rng);
    } catch { }
  }

  // Also run Top 32 qualifier cut if world-expansion is loaded and an Open was redrawn
  try {
    const regObj = (state.regions || []).find((r) => r && r.id === newRegion);
    const regLabel = (regObj && regObj.name) || String(newRegion).toUpperCase();
    if (Array.isArray(state.inbox)) {
      state.inbox.unshift({
        id: (state.nextId = (state.nextId || 25000) + 1),
        date: state.currentDate || '2026-09-01',
        from: 'RLCS Competition Committee',
        subject: `Region Transfer Approved: Welcome to ${regLabel}!`,
        body: `Your registration has officially transferred to ${myTeam.name} (${regLabel}). All upcoming RLCS Opens, regional qualifiers, and standings now track ${regLabel}.`,
        read: false,
        type: 'info',
      });
    }
  } catch { }

  return { oldRegion, newRegion, club: myTeam.name, redrawnEvents };
}

function repairIntercontinentalOffers(engine, state) {
  syncUserRegionAfterCrossRegionMove(engine, state);
  if (!isPC(engine, state)) return;
  if (!state.careerMove && !state.careerMoves) return;
  const cm = getCareerMoveStore(state);
  const today = state.currentDate || '2026-09-01';
  const me = getUserPlayer(engine, state);
  const myTeam = (state.teams || []).find((t) => t && t.id === state.userTeamId);
  for (const o of cm.offers) {
    if (!o || !o.intercontinental) continue;
    const suitor = (state.teams || []).find((t) => t && t.id === o.clubId);
    if (!Number.isFinite(Number(o.fee)) || Number(o.fee) <= 0) {
      const baseFee = me ? safePlayerValue(engine, state, me) : Math.round(25000 * ecoScale(engine, state));
      o.fee = suitor && Number.isFinite(Number(suitor.budget)) && suitor.budget >= 1000
        ? Math.min(baseFee, Math.floor(suitor.budget / 1000) * 1000)
        : baseFee;
    }
    if (!Number.isFinite(Number(o.wage)) || Number(o.wage) <= 0) {
      o.wage = me ? safePlayerWage(engine, state, me, suitor) : 1000;
      o.offerWage = o.wage;
      o.maxWage = Math.round((o.wage * 1.25) / 50) * 50;
    }
    if (o.status === 'open') {
      const expired = (o.expires && String(today) > String(o.expires))
        || !suitor
        || (suitor.budget || 0) < o.fee;
      o.status = expired ? 'expired' : 'pending';
      if (o.status === 'pending' && suitor) {
        const hasLetter = Array.isArray(state.inbox) && state.inbox.some(
          (m) => m && m.type === 'career_offer' && m.data && m.data.offerId === o.id
        );
        if (!hasLetter) {
          pushVanillaInbox(state, {
            type: 'career_offer',
            title: `${suitor.name} (${suitor.region || 'Intl'}) want to sign you`,
            body: `${suitor.name} (${suitor.region || 'Intl'}) have bid $${o.fee.toLocaleString()} for you, and sent over a contract: $${o.wage.toLocaleString()} a week for ${o.seasons || 2} seasons. Open it to sign, counter or turn it down. If you agree terms, it is up to ${myTeam ? myTeam.name : 'your club'} whether they sell. The offer stands until ${o.expires || today}. ${o.role === 'starter' ? 'They are signing you to start.' : 'They are signing you as a squad player: you would start on the bench.'}`,
            data: { offerId: o.id, teamId: suitor.id },
            actionable: true,
          });
        }
      }
    }
  }
}

function processIntercontinentalTransfers(engine, state, rand) {
  if (!state || !Array.isArray(state.teams) || !Array.isArray(state.players)) return null;
  const cfg = state.careerPlus || state.jnyMod || {};
  if (cfg.intercontinental === false) return null;

  repairIntercontinentalOffers(engine, state);

  // Only run during open transfer windows
  const tw = typeof engine?.transferWindow === 'function' ? engine.transferWindow(state) : { open: true };
  if (!tw || !tw.open) return null;

  const today = state.currentDate || '2026-09-01';
  if (!state.cpTransfers || typeof state.cpTransfers !== 'object') {
    state.cpTransfers = { lastAiDate: '', lastUserBidDate: '', history: [] };
  }
  const ct = state.cpTransfers;
  const rng = typeof rand === 'function'
    ? rand
    : (() => {
        let idx = 0;
        return () => hashSeed(`${today}|ic|${ct.history.length}|${idx++}`);
      })();
  const rosterMax = engine.ROSTER_MAX || 6;
  const clubs = state.teams.filter((t) => t && !t.national && t.region && Array.isArray(t.playerIds));
  const out = { userOffer: null, aiMove: null };

  // 1. Player Career: Intercontinental Transfer Offer for the User!
  if (isPC(engine, state)) {
    const me = getUserPlayer(engine, state);
    const myTeam = clubs.find((t) => t.id === state.userTeamId);
    const cm = getCareerMoveStore(state);
    const hasLiveOffer = cm.offers.some((o) => o && (o.status === 'pending' || o.status === 'countered' || o.status === 'agreed'));
    const cdOk = !ct.lastUserBidDate || daysBetweenIso(ct.lastUserBidDate, today) >= 5;
    const alreadyMoved = !!(me && me.signedDate && tw.opensOn && String(me.signedDate) >= String(tw.opensOn));

    if (me && !me.retired && myTeam && me.teamId === myTeam.id && (me.rating || 70) >= 68 && !hasLiveOffer && cdOk && !alreadyMoved) {
      const baseVal = safePlayerValue(engine, state, me);
      const fee = Math.max(1000, Math.round((baseVal * (0.92 + rng() * 0.28)) / 1000) * 1000);
      const foreignSuitors = clubs.filter((c) => {
        if (c.id === myTeam.id || c.region === myTeam.region) return false;
        if (c.playerIds.length >= rosterMax) return false;
        if ((c.budget || 0) < fee) return false;
        const avgOvr = c.playerIds.reduce((s, pid) => s + ((engine.playerById?.(state, pid)?.rating) || 72), 0) / Math.max(1, c.playerIds.length);
        // Realistic match: club targets players within -8 OVR of their roster average (starters or high-upside prospects)
        return (me.rating || 70) >= avgOvr - 8;
      });
      let bidChance = (me.rating || 70) >= 82 ? 0.26 : 0.16;
      if (cm.request) bidChance = Math.min(0.6, bidChance * 1.7);
      if (foreignSuitors.length && rng() < bidChance) {
        const suitor = foreignSuitors[Math.floor(rng() * foreignSuitors.length) % foreignSuitors.length];
        const baseWage = safePlayerWage(engine, state, me, suitor);
        const offerWage = Math.max(100, Math.round((Math.max(me.wage || 0, baseWage) * (1.10 + rng() * 0.2)) / 50) * 50);
        const role = typeof engine?.careerRoleAt === 'function' ? engine.careerRoleAt(state, me, suitor) : 'starter';
        const expDate = typeof engine?.addDays === 'function' ? engine.addDays(today, 10) : today;
        const expires = (tw.closesOn && String(tw.closesOn) < String(expDate)) ? tw.closesOn : expDate;
        const seasons = 2 + Math.floor(rng() * 3);
        const offer = {
          id: (cm.nextId = (cm.nextId || 1) + 1),
          clubId: suitor.id,
          fee,
          wage: offerWage,
          offerWage,
          seasons,
          role,
          maxWage: Math.round((offerWage * (1.18 + rng() * 0.17)) / 50) * 50,
          date: today,
          status: 'pending',
          final: false,
          expires,
          intercontinental: true,
        };
        cm.offers.push(offer);
        if (cm.offers.length > 20) cm.offers = cm.offers.slice(-20);
        cm.lastBidOn = today;
        ct.lastUserBidDate = today;
        out.userOffer = { id: offer.id, club: suitor.name, fromRegion: myTeam.region, toRegion: suitor.region, wage: offerWage, fee, role };

        pushVanillaInbox(state, {
          type: 'career_offer',
          title: `${suitor.name} (${suitor.region}) want to sign you`,
          body: `${suitor.name} (${suitor.region}) have bid $${fee.toLocaleString()} for you, and have sent over an intercontinental contract: $${offerWage.toLocaleString()} a week for ${seasons} seasons. Open it to sign, counter or turn it down. If you agree terms, it is up to ${myTeam.name} whether they sell. The offer stands until ${expires}. ${role === 'starter' ? 'They are signing you to start.' : 'They are signing you as a squad player: you would start on the bench.'}`,
          data: { offerId: offer.id, teamId: suitor.id },
          actionable: true,
        });
        pushSocialPost(engine, state, {
          name: 'ShiftRLCS',
          handle: 'ShiftRLE',
          club: 'Transfer Insider',
          followers: 325000,
          text: `🚨 INTERCONTINENTAL BOMBSHELL: ${suitor.name} (${suitor.region}) have submitted an official offer for ${myTeam.name} star ${me.name} (${myTeam.region})! Could we see a cross-region move? 🌍👀`,
          viral: 2.3,
        });
      }
    }
  }

  // 2. Background AI-to-AI Intercontinental Transfers (BOTH Player Career AND Manager Career!)
  const aiCdOk = !ct.lastAiDate || daysBetweenIso(ct.lastAiDate, today) >= 10;
  if (aiCdOk && rng() < 0.28) {
    const buyers = clubs.filter((c) => c.id !== state.userTeamId && c.playerIds.length < rosterMax && (c.budget || 0) > 0);
    if (buyers.length) {
      const buyer = buyers[Math.floor(rng() * buyers.length) % buyers.length];
      const foreignTargets = (state.players || []).filter((p) => {
        if (!p || p.retired || p.isUser || p.id === state.userPlayerId) return false;
        if (p.teamId == null || p.teamId < 0 || p.teamId === buyer.id || p.teamId === state.userTeamId) return false;
        if ((p.rating || 0) < 76) return false;
        const seller = clubs.find((t) => t.id === p.teamId);
        if (!seller || seller.region === buyer.region) return false;
        if (seller.playerIds.length <= 3) return false; // never gut a club below 3 starters
        if (typeof engine?.residencyBlock === 'function' && engine.residencyBlock(state, buyer, p)) return false;
        const val = safePlayerValue(engine, state, p);
        return (buyer.budget || 0) >= val * 0.85;
      });

      if (foreignTargets.length) {
        // Favor high-profile stars for exciting cross-region moves
        foreignTargets.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        const pickIdx = Math.floor(rng() * Math.min(10, foreignTargets.length));
        const target = foreignTargets[pickIdx];
        const seller = clubs.find((t) => t.id === target.teamId);
        const val = safePlayerValue(engine, state, target);
        const rawFee = Math.max(1000, Math.round((val * (0.9 + rng() * 0.2)) / 1000) * 1000);
        const fee = Math.min(rawFee, Math.max(1000, Math.floor((buyer.budget || rawFee) / 1000) * 1000));
        const newWage = Math.max(target.wage || 0, Math.round((safePlayerWage(engine, state, target, buyer) * 1.1) / 50) * 50);
        const contractSeasons = 2 + Math.floor(rng() * 3);

        if (typeof engine?.completeTransfer === 'function') {
          engine.completeTransfer(state, target, seller, buyer, fee, contractSeasons, newWage, rng);
        } else {
          seller.playerIds = seller.playerIds.filter((id) => id !== target.id);
          buyer.playerIds.push(target.id);
          target.teamId = buyer.id;
          target.wage = newWage;
          target.contractSeasons = contractSeasons;
          seller.budget = (seller.budget || 0) + fee;
          buyer.budget = Math.max(0, (buyer.budget || 0) - fee);
        }

        ct.lastAiDate = today;
        const moveRec = { date: today, player: target.name, rating: Math.round(target.rating || 78), from: seller.name, fromRegion: seller.region, to: buyer.name, toRegion: buyer.region, fee };
        ct.history.unshift(moveRec);
        if (ct.history.length > 25) ct.history.length = 25;
        out.aiMove = moveRec;

        pushSocialPost(engine, state, {
          name: 'ShiftRLCS',
          handle: 'ShiftRLE',
          club: 'Transfer Insider',
          followers: 325000,
          text: `🌍 OFFICIAL INTERCONTINENTAL TRANSFER: ${buyer.name} (${buyer.region}) sign ${target.name} (${Math.round(target.rating || 78)} OVR) from ${seller.name} (${seller.region}) for $${fee.toLocaleString()}! Massive cross-region move! 🔥`,
          viral: 2.1,
        });
      }
    }
  }
  return out;
}

// --- Feature 6: Dream Club Career Path (Official 3v3 / 2v2 / 1v1 RLCS Objectives + Special Missions) ---
const CAREER_PATH_TABLES = {
  wins: { accessible: 6, contender: 12, superteam: 18 },
  goals: {
    quick:     { accessible: 10, contender: 20, superteam: 32 },
    shortened: { accessible: 24, contender: 45, superteam: 72 },
    authentic: { accessible: 42, contender: 80, superteam: 125 },
  },
  astSaves: {
    quick:     { accessible: 14, contender: 28, superteam: 45 },
    shortened: { accessible: 34, contender: 65, superteam: 105 },
    authentic: { accessible: 60, contender: 115, superteam: 185 },
  },
};

const SPECIAL_MISSIONS = {
  contender: [
    { id: 'open_top4',    label: 'Reach Top 4 in an RLCS Open (3v3 / 2v2 / 1v1)', target: 1 },
    { id: 'open_win',     label: 'Win an RLCS Regional Open (3v3 / 2v2 / 1v1)',   target: 1 },
    { id: 'major_qual',   label: 'Qualify for an RLCS Major or Worlds',           target: 1 },
    { id: 'playoff_wins', label: 'Win 3 RLCS Playoff Series (QF / SF / Final)',    target: 3 },
  ],
  superteam: [
    { id: 'major_win',  label: 'Win an RLCS Major or World Championship',          target: 1 },
    { id: 'open_win',   label: 'Win an RLCS Regional Open (3v3 / 2v2 / 1v1)',      target: 1 },
    { id: 'two_titles', label: 'Win 2 RLCS Titles This Season (3v3 / 2v2 / 1v1)',  target: 2 },
    { id: 'lan_top4',   label: 'Reach Top 4 at an RLCS Major or Worlds',           target: 1 },
  ],
};

function pickSpecialMission(tier, season, clubId) {
  const pool = SPECIAL_MISSIONS[tier];
  if (!pool || !pool.length) return null;
  const idx = Math.floor(hashSeed(`cp_special|${season || 2026}|${clubId || 0}|${tier}`) * pool.length) % pool.length;
  return { ...pool[idx] };
}

function clubAvgStarterOvr(engine, state, club) {
  if (!club || !Array.isArray(club.playerIds) || !club.playerIds.length) return 78;
  const ratings = club.playerIds
    .map((pid) => (typeof engine?.playerById === 'function' ? engine.playerById(state, pid) : (state.players || []).find((p) => p && p.id === pid)))
    .filter((p) => p && !p.retired)
    .map((p) => Number(p.rating) || 74)
    .sort((a, b) => b - a)
    .slice(0, 3);
  if (!ratings.length) return 78;
  return Math.round((ratings.reduce((s, r) => s + r, 0) / ratings.length) * 10) / 10;
}

function clubTierFromAvg(avgOvr) {
  if (avgOvr >= 88) return 'superteam';
  if (avgOvr >= 82) return 'contender';
  return 'accessible';
}

function detectSeriesLengthKey(state) {
  const raw = String((state && state.seriesLength) || 'shortened').toLowerCase();
  if (raw === 'quick' || raw === 'authentic' || raw === 'shortened') return raw;
  return 'shortened';
}

function remainingSeasonScale(state) {
  const evs = (state && Array.isArray(state.events)) ? state.events.filter((e) => e && ['open', 'major', 'lcq', 'worlds'].includes(String(e.kind || '').toLowerCase())) : [];
  if (!evs.length) return 1.0;
  const rem = evs.filter((e) => String(e.stage || '').toLowerCase() !== 'done' && !e.done).length;
  return clamp(rem / evs.length, 0.40, 1.0);
}

function findInsideConnection(state, pc, club) {
  if (!club || !Array.isArray(club.playerIds) || !pc || !pc.chemistry) return null;
  let best = null;
  for (const pid of club.playerIds) {
    const chem = Number(pc.chemistry[String(pid)] ?? 0);
    if (chem >= 65 && (!best || chem > best.chem)) {
      const p = (state.players || []).find((x) => x && x.id === pid);
      if (p) best = { id: p.id, name: p.name, chem };
    }
  }
  return best;
}

function computeCareerPathBaseTargets(engine, state, club) {
  const avgOvr = clubAvgStarterOvr(engine, state, club);
  const tier = clubTierFromAvg(avgOvr);
  const sl = detectSeriesLengthKey(state);
  const scale = remainingSeasonScale(state);
  const ovrTarget = tier === 'superteam'
    ? clamp(Math.round(avgOvr) - 1, 82, 95)
    : tier === 'contender'
      ? clamp(Math.round(avgOvr) - 2, 74, 94)
      : clamp(Math.round(avgOvr) - 4, 68, 92);
  const wins = Math.max(3, Math.round(CAREER_PATH_TABLES.wins[tier] * scale));
  const goals = Math.max(5, Math.round(CAREER_PATH_TABLES.goals[sl][tier] * scale));
  const astSaves = Math.max(7, Math.round(CAREER_PATH_TABLES.astSaves[sl][tier] * scale));
  const curSeason = Number((state && (state.season || state.seasonYear)) || 2026);
  const special = pickSpecialMission(tier, curSeason, club && club.id);
  return { avgOvr, tier, seriesLength: sl, scale, ovr: ovrTarget, wins, goals, astSaves, special };
}

function evaluateSpecialMissionProgress(engine, state, cp) {
  const sp = cp && cp.baseTargets && cp.baseTargets.special;
  if (!sp || !sp.id) return { current: 0, target: 0, done: true };
  const tid = state.userTeamId;
  const uid = state.userPlayerId;
  const seenEv = cp.seenEventIds || {};
  const evs = Array.isArray(state.events) ? state.events : [];
  const duels = (state.duels && Array.isArray(state.duels.events)) ? state.duels.events : [];
  const teamLookup = (id) => (typeof engine?.teamById === 'function' ? engine.teamById(state, id) : (state.teams || []).find((t) => t && t.id === id));
  const isUserDuelSide = (sideId) => {
    if (sideId == null) return false;
    const t = teamLookup(sideId);
    return !!(t && ((Array.isArray(t.playerIds) && t.playerIds.includes(uid)) || t.entry));
  };

  let openTop4 = 0;
  let openWins = 0;
  let majorWins = 0;
  let majorQual = 0;
  let lanTop4 = 0;
  let totalTitles = 0;

  for (const ev of evs) {
    if (!ev || seenEv[String(ev.id)]) continue;
    const k = String(ev.kind || '').toLowerCase();
    const isOpen = k === 'open' || k === 'regional';
    const isLan = k === 'major' || k === 'worlds';
    if (!isOpen && !isLan && k !== 'lcq') continue;

    if (isLan) {
      const inField = Array.isArray(ev.field) && ev.field.includes(tid);
      const inStand = Array.isArray(ev.standings) && ev.standings.some((s) => s && s.teamId === tid);
      const inFix = (state.fixtures || []).some((fx) => fx && !fx.__cpSideMatch && fx.eventId === ev.id && (fx.homeId === tid || fx.awayId === tid));
      if (inField || inStand || inFix) majorQual++;
    }

    if (ev.stage === 'done' || ev.done || ev.championId != null) {
      const row = Array.isArray(ev.standings) ? ev.standings.find((s) => s && s.teamId === tid) : null;
      const wonEv = ev.championId === tid || (row && Number(row.placement) === 1);
      const top4Ev = wonEv || (row && Number(row.placement) > 0 && Number(row.placement) <= 4);
      if (wonEv) {
        totalTitles++;
        if (isOpen) openWins++;
        if (isLan) majorWins++;
      }
      if (top4Ev) {
        if (isOpen) openTop4++;
        if (isLan) lanTop4++;
      }
    }
  }

  for (const d of duels) {
    if (!d || seenEv['duel_' + d.id]) continue;
    const nm = String(d.name || d.kind || '').toLowerCase();
    const isLanDuel = nm.includes('major') || nm.includes('world');
    if (d.stage === 'done' || d.done || d.championId != null) {
      if (isUserDuelSide(d.championId)) {
        totalTitles++;
        if (isLanDuel) majorWins++;
        else openWins++;
      }
      if (Array.isArray(d.standings)) {
        const dr = d.standings.find((s) => s && isUserDuelSide(s.teamId));
        if (dr && Number(dr.placement) > 0 && Number(dr.placement) <= 4) {
          if (isLanDuel) lanTop4++;
          else openTop4++;
        }
      }
    }
  }

  // Also credit playoff-stage wins / finals / semis directly from tracked fixtures (supports 3v3, 2v2, and 1v1 RLCS!)
  const p = cp.progress || {};
  const playoffWins = Number(p.playoffWins || 0);
  if ((p.finalWinsOpen || 0) > openWins) openWins = p.finalWinsOpen;
  if ((p.finalWinsLan || 0) > majorWins) majorWins = p.finalWinsLan;
  if ((p.semiOrBetterOpen || 0) > openTop4) openTop4 = p.semiOrBetterOpen;
  if ((p.semiOrBetterLan || 0) > lanTop4) lanTop4 = p.semiOrBetterLan;
  totalTitles = Math.max(totalTitles, openWins + majorWins);

  let cur = 0;
  if (sp.id === 'open_top4') cur = openTop4;
  else if (sp.id === 'open_win') cur = openWins;
  else if (sp.id === 'major_qual') cur = majorQual;
  else if (sp.id === 'playoff_wins') cur = playoffWins;
  else if (sp.id === 'major_win') cur = majorWins;
  else if (sp.id === 'two_titles') cur = totalTitles;
  else if (sp.id === 'lan_top4') cur = lanTop4;

  const target = Math.max(1, Number(sp.target) || 1);
  return { current: Math.min(cur, target), target, done: cur >= target };
}

function getEffectiveCareerPathTargets(cp, insideConn) {
  const base = cp && cp.baseTargets;
  if (!base) return null;
  const disc = insideConn ? 0.85 : 1.0;
  return {
    ovr: base.ovr,
    wins: base.wins,
    goals: Math.max(3, Math.round(base.goals * disc)),
    astSaves: Math.max(4, Math.round(base.astSaves * disc)),
  };
}

// Strictly matches official RLCS 3v3, 2v2, and 1v1 fixtures ONLY.
// Excludes RL6Mans, Feer 1v1 Showmatch, Pro 2v2 Showmatch, Ranked 2s, and FIFAe World Cup.
function classifyOfficialRlcsFixture(engine, state, fx) {
  if (!fx || fx.__cpSideMatch || fx.wcId != null || Number(fx.duelId) === -99) return null;
  const uid = state.userPlayerId;
  if (fx.duelId != null) {
    const duel = (typeof engine?.duelById === 'function' ? engine.duelById(state, fx.duelId) : null)
      || ((state.duels && Array.isArray(state.duels.events)) ? state.duels.events.find((d) => d && d.id === fx.duelId) : null);
    if (!duel) return null;
    let mySideId = typeof engine?.userSideId === 'function' ? engine.userSideId(state, fx) : null;
    const teamLookup = (tid) => (typeof engine?.teamById === 'function' ? engine.teamById(state, tid) : (state.teams || []).find((t) => t && t.id === tid));
    if (mySideId == null) {
      for (const sid of [fx.homeId, fx.awayId]) {
        const t = teamLookup(sid);
        if (t && ((Array.isArray(t.playerIds) && t.playerIds.includes(uid)) || t.entry)) {
          mySideId = sid;
          break;
        }
      }
    }
    if (mySideId == null) return null;
    const mySide = teamLookup(mySideId);
    const size = mySide && Array.isArray(mySide.playerIds) ? mySide.playerIds.length : (String(duel.mode || duel.name || '').includes('1v1') ? 1 : 2);
    return { mode: size === 1 ? '1v1' : '2v2', mySideId };
  }
  if (fx.homeId !== state.userTeamId && fx.awayId !== state.userTeamId) return null;
  return { mode: '3v3', mySideId: state.userTeamId };
}

function extractUserFixtureContrib(engine, state, fx, mySideId) {
  const uid = state.userPlayerId;
  const me = getUserPlayer(engine, state);
  const meLow = String((me && me.name) || '').toLowerCase().trim();
  const isHome = fx.homeId === mySideId;
  const myWins = isHome ? (fx.homeWins ?? 0) : (fx.awayWins ?? 0);
  const oppWins = isHome ? (fx.awayWins ?? 0) : (fx.homeWins ?? 0);
  const won = fx.winnerId != null ? (fx.winnerId === mySideId) : (myWins > oppWins);

  let goals = 0;
  let assists = 0;
  let saves = 0;
  for (const g of (fx.games || [])) {
    if (!g) continue;
    const sideLines = isHome ? g.homeLines : g.awayLines;
    let matchedLine = null;
    if (Array.isArray(sideLines) && sideLines.length) {
      matchedLine = sideLines.find((ln) => ln && (ln.id === uid || ln.me || (meLow && String(ln.name || '').toLowerCase().trim() === meLow)));
    }
    if (!matchedLine && Array.isArray(g.players)) {
      matchedLine = g.players.find((ln) => ln && (ln.id === uid || ln.me || (meLow && String(ln.name || '').toLowerCase().trim() === meLow)));
    }
    if (matchedLine) {
      goals += Number(matchedLine.goals) || 0;
      assists += Number(matchedLine.assists) || 0;
      saves += Number(matchedLine.saves) || 0;
    } else {
      const scorers = isHome ? g.homeScorers : g.awayScorers;
      if (Array.isArray(scorers)) {
        for (const sid of scorers) if (sid === uid) goals++;
      }
    }
  }
  return { won, goals, assists, saves, astSaves: assists + saves };
}

function safeTransferWindow(engine, state) {
  if (typeof engine?.transferWindow === 'function') {
    try {
      const tw = engine.transferWindow(state);
      if (tw && typeof tw === 'object') return tw;
    } catch { }
  }
  return { open: false };
}

function deliverCareerPathOffer(engine, state, pc) {
  const cp = pc.careerPath;
  if (!cp || cp.clubId == null || cp.offerSent || cp.signed) return null;
  const tw = safeTransferWindow(engine, state);
  if (!tw || !tw.open) return null;

  const me = getUserPlayer(engine, state);
  const myTeam = (state.teams || []).find((t) => t && t.id === state.userTeamId);
  const target = (state.teams || []).find((t) => t && !t.national && t.id === cp.clubId);
  if (!me || me.retired || !target || !myTeam || target.id === myTeam.id) return null;

  const rosterMax = engine.ROSTER_MAX || 6;
  // Ensure target club has a roster slot so vanilla careerBuyerReady never rejects an earned Dream Move!
  if (Array.isArray(target.playerIds) && target.playerIds.length >= rosterMax) {
    const bench = target.playerIds
      .map((pid) => (state.players || []).find((p) => p && p.id === pid))
      .filter((p) => p && !p.isUser)
      .sort((a, b) => (a.rating || 70) - (b.rating || 70));
    if (bench.length) {
      const drop = bench[0];
      target.playerIds = target.playerIds.filter((id) => id !== drop.id);
      drop.teamId = -1;
    }
  }

  const today = state.currentDate || '2026-09-01';
  const baseVal = safePlayerValue(engine, state, me);
  let fee = Math.max(1000, Math.round(baseVal / 1000) * 1000);
  if (Number.isFinite(Number(target.budget)) && target.budget >= 1000 && target.budget < fee) {
    fee = Math.max(1000, Math.floor(target.budget / 1000) * 1000);
  }
  if (Number.isFinite(Number(target.budget)) && target.budget < fee) {
    target.budget = fee + 10000;
  }

  const baseWage = safePlayerWage(engine, state, me, target);
  const offerWage = Math.max(100, Math.round((Math.max(me.wage || 0, baseWage) * 1.15) / 50) * 50);
  const role = typeof engine?.careerRoleAt === 'function' ? engine.careerRoleAt(state, me, target) : 'starter';
  const expDate = typeof engine?.addDays === 'function' ? engine.addDays(today, 12) : today;
  const expires = (tw.closesOn && String(tw.closesOn) < String(expDate)) ? tw.closesOn : expDate;
  const seasons = 3;

  const cm = getCareerMoveStore(state);
  const offer = {
    id: (cm.nextId = (cm.nextId || 1) + 1),
    clubId: target.id,
    fee,
    wage: offerWage,
    offerWage,
    seasons,
    role,
    maxWage: Math.round((offerWage * 1.25) / 50) * 50,
    date: today,
    status: 'pending',
    final: false,
    expires,
    intercontinental: target.region !== myTeam.region,
    careerPath: true,
  };
  cm.offers.push(offer);
  if (cm.offers.length > 20) cm.offers = cm.offers.slice(-20);
  cm.lastBidOn = today;

  cp.offerSent = true;
  cp.offerId = offer.id;

  pushVanillaInbox(state, {
    type: 'career_offer',
    title: `🎯 Dream Move: ${target.name} want to sign you!`,
    body: `You completed every Career Path objective set by ${target.name}${target.region ? ` (${target.region})` : ''}! They have submitted a guaranteed contract offer: $${fee.toLocaleString()} transfer fee and $${offerWage.toLocaleString()}/wk for ${seasons} seasons. Open it to sign, counter, or decline by ${expires}. ${role === 'starter' ? 'They are signing you to start.' : 'They are signing you as a squad player.'}`,
    data: { offerId: offer.id, teamId: target.id },
    actionable: true,
  });
  pushSocialPost(engine, state, {
    name: 'ShiftRLCS',
    handle: 'ShiftRLE',
    club: 'Transfer Insider',
    followers: 340000,
    text: `🎯 DREAM MOVE CONFIRMED: After hitting every performance target this season, ${me.name} has received an official contract offer from ${target.name}${target.region ? ` (${target.region})` : ''}! Is the move finally happening? 🔥👀`,
    viral: 2.5,
  });

  pc.noticeSeq++;
  pc.lastEvent = { seq: pc.noticeSeq, kind: 'careerpath', msg: `🎯 Career Path Complete! ${target.name} sent you an official contract offer — check Inbox or Agency → Offers!` };
  return { id: offer.id, club: target.name, fee, wage: offerWage, role };
}

function syncCareerPathProgress(engine, state, pc) {
  if (!pc || !pc.careerPath) return null;
  const cp = pc.careerPath;
  const curSeason = Number(state.season || state.seasonYear || 1);

  // New season rollover: archive previous season target and clear for fresh choice (unless offer still pending in off-season)
  if (cp.season && cp.season !== curSeason) {
    if (cp.clubId != null) {
      cp.history.unshift({
        season: cp.season,
        clubName: cp.clubName,
        clubRegion: cp.clubRegion,
        tier: cp.tier,
        completed: !!cp.completed,
        signed: !!(cp.signed || state.userTeamId === cp.clubId),
      });
      if (cp.history.length > 12) cp.history.length = 12;
    }
    cp.season = curSeason;
    if (!cp.completed || cp.offerSent || cp.signed || state.userTeamId === cp.clubId) {
      cp.clubId = null;
      cp.clubName = '';
      cp.clubRegion = '';
      cp.clubAvgOvr = 0;
      cp.tier = '';
      cp.baseTargets = null;
      cp.seenFxIds = {};
      cp.seenEventIds = {};
      cp.progress = {
        wins: 0,
        goals: 0,
        astSaves: 0,
        playoffWins: 0,
        semiOrBetterOpen: 0,
        semiOrBetterLan: 0,
        majorQual: 0,
        openWin: 0,
        majorWin: 0,
        titles: 0,
        byMode: { '3v3': 0, '2v2': 0, '1v1': 0 },
      };
      cp.completed = false;
      cp.offerSent = false;
      cp.offerId = null;
      cp.signed = false;
    }
  }

  if (cp.clubId == null) return null;
  if (state.userTeamId === cp.clubId) {
    cp.signed = true;
    cp.completed = true;
    return null;
  }

  const targetClub = (state.teams || []).find((t) => t && !t.national && t.id === cp.clubId);
  if (!targetClub) return null;
  cp.clubName = targetClub.name;
  cp.clubRegion = targetClub.region || '';

  // Scan played official 3v3 / 2v2 / 1v1 RLCS fixtures since path was set
  for (const fx of (state.fixtures || [])) {
    if (!fx || !fx.played || fx.id == null) continue;
    const key = String(fx.id);
    if (cp.seenFxIds[key]) continue;
    const info = classifyOfficialRlcsFixture(engine, state, fx);
    if (!info) continue;
    cp.seenFxIds[key] = true;
    const c = extractUserFixtureContrib(engine, state, fx, info.mySideId);
    if (c.won) cp.progress.wins++;
    cp.progress.goals += c.goals;
    cp.progress.astSaves += c.astSaves;
    cp.progress.byMode[info.mode] = (cp.progress.byMode[info.mode] || 0) + 1;

    // Track playoff / semi / final progress for Contender & Superteam Special Missions
    const stg = String(fx.stage || fx.round || '').toLowerCase();
    const isPlayoff = /upper|lower|quarter|semi|final|qf|sf|playoff/.test(stg);
    const isSemiOrFinal = /semi|final|\bsf\b/.test(stg);
    const isFinal = /\bfinal\b/.test(stg) && !/semi|quarter/.test(stg);
    const evObj = fx.eventId != null ? (state.events || []).find((e) => e && e.id === fx.eventId) : null;
    const duelObj = fx.duelId != null ? ((state.duels && state.duels.events) || []).find((d) => d && d.id === fx.duelId) : null;
    const evTag = String((evObj && evObj.kind) || (duelObj && (duelObj.name || duelObj.kind)) || '').toLowerCase();
    const isLan = evTag.includes('major') || evTag.includes('world');
    if (c.won && isPlayoff) cp.progress.playoffWins = (cp.progress.playoffWins || 0) + 1;
    if (isSemiOrFinal) {
      if (isLan) cp.progress.semiOrBetterLan = (cp.progress.semiOrBetterLan || 0) + 1;
      else cp.progress.semiOrBetterOpen = (cp.progress.semiOrBetterOpen || 0) + 1;
    }
    if (c.won && isFinal) {
      if (isLan) cp.progress.finalWinsLan = (cp.progress.finalWinsLan || 0) + 1;
      else cp.progress.finalWinsOpen = (cp.progress.finalWinsOpen || 0) + 1;
    }
  }

  const me = getUserPlayer(engine, state);
  const inside = findInsideConnection(state, pc, targetClub);
  const eff = getEffectiveCareerPathTargets(cp, inside);
  if (!eff || !me) return null;

  const ovrDone = Math.round(me.rating || 0) >= eff.ovr;
  const winsDone = cp.progress.wins >= eff.wins;
  const goalsDone = cp.progress.goals >= eff.goals;
  const astSavesDone = cp.progress.astSaves >= eff.astSaves;
  const specialRes = evaluateSpecialMissionProgress(engine, state, cp);

  if (ovrDone && winsDone && goalsDone && astSavesDone && specialRes.done) {
    cp.completed = true;
    if (!cp.offerSent) {
      return deliverCareerPathOffer(engine, state, pc);
    }
  }
  return null;
}

function handleSetCareerPath(engine, state, clubId) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Career Path is Player Career only.' };
  const target = (state.teams || []).find((t) => t && !t.national && Number(t.id) === Number(clubId));
  if (!target) return { ok: false, error: 'Club not found.' };
  if (target.id === state.userTeamId) return { ok: false, error: 'You already play for this club.' };

  const cp = pc.careerPath;
  if (cp.clubId != null && cp.clubId !== target.id && !cp.signed) {
    const insideCur = findInsideConnection(state, pc, (state.teams || []).find((t) => t && t.id === cp.clubId));
    const effCur = getEffectiveCareerPathTargets(cp, insideCur);
    if (cp.completed || cp.offerSent) {
      return { ok: false, error: 'Current Career Path is already completed for this season.' };
    }
    if (effCur) {
      const doneCnt = (cp.progress.wins >= effCur.wins ? 1 : 0)
        + (cp.progress.goals >= effCur.goals ? 1 : 0)
        + (cp.progress.astSaves >= effCur.astSaves ? 1 : 0);
      if (doneCnt >= 2) {
        return { ok: false, error: 'Locked in for this season (already completed 2+ stat objectives).' };
      }
    }
  }

  const base = computeCareerPathBaseTargets(engine, state, target);
  // Snapshot already-played fixture & finished event IDs so ONLY progress after setting this path counts
  const seen = {};
  for (const fx of (state.fixtures || [])) {
    if (fx && fx.played && fx.id != null) seen[String(fx.id)] = true;
  }
  const seenEv = {};
  for (const ev of (state.events || [])) {
    if (ev && (ev.stage === 'done' || ev.done) && ev.id != null) seenEv[String(ev.id)] = true;
  }
  for (const d of ((state.duels && state.duels.events) || [])) {
    if (d && (d.stage === 'done' || d.done) && d.id != null) seenEv['duel_' + d.id] = true;
  }

  cp.season = Number(state.season || state.seasonYear || 1);
  cp.clubId = target.id;
  cp.clubName = target.name;
  cp.clubRegion = target.region || '';
  cp.clubAvgOvr = base.avgOvr;
  cp.tier = base.tier;
  cp.seriesLength = base.seriesLength;
  cp.setDate = state.currentDate || '2026-09-01';
  cp.seenFxIds = seen;
  cp.seenEventIds = seenEv;
  cp.progress = { wins: 0, goals: 0, astSaves: 0, playoffWins: 0, finalWinsOpen: 0, finalWinsLan: 0, semiOrBetterOpen: 0, semiOrBetterLan: 0, byMode: { '3v3': 0, '2v2': 0, '1v1': 0 } };
  cp.baseTargets = { ovr: base.ovr, wins: base.wins, goals: base.goals, astSaves: base.astSaves, special: base.special || null };
  cp.completed = false;
  cp.offerSent = false;
  cp.offerId = null;
  cp.signed = false;

  const totalObj = base.special ? 5 : 4;
  pc.noticeSeq++;
  pc.lastEvent = { seq: pc.noticeSeq, kind: 'careerpath', msg: `🎯 Target Club locked: ${target.name} (${target.region || 'RLCS'})! Complete all ${totalObj} official RLCS objectives for a guaranteed offer.` };
  return { ok: true, club: target.name, tier: base.tier, targets: cp.baseTargets };
}

function handleClearCareerPath(engine, state) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return { ok: false, error: 'Career Path is Player Career only.' };
  const cp = pc.careerPath;
  if (cp.completed && !cp.signed && !cp.offerSent) {
    return { ok: false, error: 'Career Path already completed — waiting for transfer window offer!' };
  }
  cp.clubId = null;
  cp.clubName = '';
  cp.clubRegion = '';
  cp.clubAvgOvr = 0;
  cp.tier = '';
  cp.baseTargets = null;
  cp.seenFxIds = {};
  cp.progress = { wins: 0, goals: 0, astSaves: 0, byMode: { '3v3': 0, '2v2': 0, '1v1': 0 } };
  cp.completed = false;
  cp.offerSent = false;
  cp.offerId = null;
  cp.signed = false;
  return { ok: true };
}

function buildCareerPathSnapshot(engine, state, pc) {
  const cp = pc.careerPath;
  const me = getUserPlayer(engine, state);
  const myOvr = Math.round((me && me.rating) || 70);
  const tw = safeTransferWindow(engine, state);
  const sl = detectSeriesLengthKey(state);

  const availableClubs = (state.teams || [])
    .filter((t) => t && !t.national && t.id !== state.userTeamId && t.id !== SIDE_OPP_TEAM_ID && Array.isArray(t.playerIds) && t.playerIds.length > 0)
    .map((t) => {
      const base = computeCareerPathBaseTargets(engine, state, t);
      const friend = findInsideConnection(state, pc, t);
      const disc = friend ? 0.85 : 1.0;
      return {
        id: t.id,
        name: t.name,
        region: String(t.region || 'RLCS').toUpperCase(),
        avgOvr: base.avgOvr,
        tier: base.tier,
        friendName: friend ? friend.name : null,
        friendChem: friend ? friend.chem : 0,
        preview: {
          ovr: base.ovr,
          wins: base.wins,
          goals: Math.max(3, Math.round(base.goals * disc)),
          astSaves: Math.max(4, Math.round(base.astSaves * disc)),
          special: base.special || null,
          insideConn: !!friend,
        },
      };
    })
    .sort((a, b) => b.avgOvr - a.avgOvr || a.name.localeCompare(b.name));

  let active = null;
  if (cp && cp.clubId != null && cp.baseTargets) {
    const club = (state.teams || []).find((t) => t && t.id === cp.clubId);
    const inside = club ? findInsideConnection(state, pc, club) : null;
    const eff = getEffectiveCareerPathTargets(cp, inside);
    const objectives = [
      {
        key: 'ovr',
        label: 'Reach Target OVR',
        current: myOvr,
        target: eff.ovr,
        done: myOvr >= eff.ovr,
        pct: clamp(Math.round((myOvr / Math.max(1, eff.ovr)) * 100), 0, 100),
      },
      {
        key: 'wins',
        label: 'RLCS Series Wins (3v3 / 2v2 / 1v1)',
        current: cp.progress.wins,
        target: eff.wins,
        done: cp.progress.wins >= eff.wins,
        pct: clamp(Math.round((cp.progress.wins / Math.max(1, eff.wins)) * 100), 0, 100),
      },
      {
        key: 'goals',
        label: 'RLCS Goals (3v3 / 2v2 / 1v1)',
        current: cp.progress.goals,
        target: eff.goals,
        done: cp.progress.goals >= eff.goals,
        pct: clamp(Math.round((cp.progress.goals / Math.max(1, eff.goals)) * 100), 0, 100),
      },
      {
        key: 'astSaves',
        label: 'RLCS Assists + Saves (3v3 / 2v2 / 1v1)',
        current: cp.progress.astSaves,
        target: eff.astSaves,
        done: cp.progress.astSaves >= eff.astSaves,
        pct: clamp(Math.round((cp.progress.astSaves / Math.max(1, eff.astSaves)) * 100), 0, 100),
      },
    ];
    if (cp.baseTargets.special) {
      const spRes = evaluateSpecialMissionProgress(engine, state, cp);
      objectives.push({
        key: 'special',
        isSpecial: true,
        missionId: cp.baseTargets.special.id,
        label: cp.baseTargets.special.label,
        current: spRes.current,
        target: spRes.target,
        done: spRes.done,
        pct: clamp(Math.round((spRes.current / Math.max(1, spRes.target)) * 100), 0, 100),
      });
    }
    const doneStatCount = objectives.slice(1).filter((o) => o.done).length;
    const completedCount = objectives.filter((o) => o.done).length;
    active = {
      clubId: cp.clubId,
      clubName: cp.clubName,
      clubRegion: String(cp.clubRegion || 'RLCS').toUpperCase(),
      clubAvgOvr: cp.clubAvgOvr,
      tier: cp.tier,
      seriesLength: cp.seriesLength || sl,
      insideConn: !!inside,
      insideFriendName: inside ? inside.name : null,
      insideFriendChem: inside ? inside.chem : 0,
      objectives,
      completedCount,
      totalCount: objectives.length,
      completed: !!cp.completed,
      offerSent: !!cp.offerSent,
      signed: !!cp.signed,
      waitingWindow: !!(cp.completed && !cp.offerSent && !cp.signed && !(tw && tw.open)),
      canSwitch: !cp.completed && !cp.offerSent && doneStatCount < 2,
      byMode: cp.progress.byMode || { '3v3': 0, '2v2': 0, '1v1': 0 },
    };
  }

  return {
    seriesLength: sl,
    windowOpen: !!(tw && tw.open),
    active,
    availableClubs,
    history: (cp && cp.history) ? cp.history.slice(0, 6) : [],
  };
}

// --- Command Router (`pc:` prefix) ---
function handlePlayerCommand(engine, state, cmd) {
  if (!isPC(engine, state)) {
    return { ok: false, error: 'Pro Life features are Player Career only.' };
  }
  if (!cmd || typeof cmd !== 'object') return { ok: false, error: 'Invalid Pro Life command.' };
  if (cmd.op === 'buy-gear') return handleBuyGear(engine, state, cmd.itemId);
  if (cmd.op === 'activity') return handleActivity(engine, state, cmd.kind, cmd.targetId, cmd);
  if (cmd.op === 'start-live-match') return handleStartLiveMatch(engine, state, cmd);
  if (cmd.op === 'cancel-live-match') return handleCancelLiveMatch(engine, state);
  if (cmd.op === 'shuffle-sixmans') {
    const pc = ensurePlayerPlusState(engine, state);
    if (pc) pc.sixmansSeed = (pc.sixmansSeed || 1) + 1;
    return { ok: true };
  }
  if (cmd.op === 'chem-hangout') return handleChemHangout(engine, state, cmd.targetId);
  if (cmd.op === 'recruit-friend') return handleRecruitFriend(engine, state, cmd.targetId);
  if (cmd.op === 'set-career-path') return handleSetCareerPath(engine, state, cmd.clubId);
  if (cmd.op === 'clear-career-path') return handleClearCareerPath(engine, state);
  if (cmd.op === 'interview') return handleInterview(engine, state, cmd.tone);
  if (cmd.op === 'dismiss-interview') {
    const pc = ensurePlayerPlusState(engine, state);
    if (pc) pc.interviews.pending = null;
    return { ok: true };
  }
  if (cmd.op === 'ack-completed-match') {
    const pc = ensurePlayerPlusState(engine, state);
    if (pc && pc.lastCompletedMatch) pc.lastCompletedMatch.seen = true;
    return { ok: true };
  }
  return { ok: false, error: 'Unknown Pro Life command: ' + cmd.op };
}

// --- Flag & Custom In-Game Feer 1v1 / RL6Mans Scorebug Renderer ---
let _flagsMapCache = null;
let _flagsAppRoot = null;
function resolveFlagAsset(country, appRootDir) {
  if (!country) return { filePath: null, dataUri: '' };
  try {
    const root = appRootDir || _flagsAppRoot;
    if (!root) return { filePath: null, dataUri: '' };
    if (!_flagsMapCache) {
      const fJson = path.join(root, 'data', 'flags.json');
      _flagsMapCache = fs.existsSync(fJson) ? JSON.parse(fs.readFileSync(fJson, 'utf8')) : {};
    }
    const fname = _flagsMapCache[country] || _flagsMapCache[String(country).trim()] || null;
    if (!fname) return { filePath: null, dataUri: '' };
    const candidates = [
      path.join(root, 'renderer', 'flags', fname),
      path.join(root, 'flags', fname),
    ];
    const hit = candidates.find((p) => { try { return fs.existsSync(p); } catch { return false; } });
    if (!hit) return { filePath: null, dataUri: '' };
    const raw = fs.readFileSync(hit);
    const mime = fname.toLowerCase().endsWith('.png') ? 'image/png' : 'image/svg+xml';
    return { filePath: hit, dataUri: `data:${mime};base64,${raw.toString('base64')}` };
  } catch {
    return { filePath: null, dataUri: '' };
  }
}

function badgeCacheDir() {
  const dir = path.join(os.tmpdir(), 'rlcareerplus_badges');
  try { fs.mkdirSync(dir, { recursive: true }); } catch { }
  return dir;
}

function resolveSixmansBadgeAsset(side) {
  const isBlue = side !== 'orange';
  const key = isBlue ? 'sixmans_blue.svg' : 'sixmans_orange.svg';
  const topCol = isBlue ? '#1d4ed8' : '#f97316';
  const botCol = isBlue ? '#0a1633' : '#7c2d12';
  const accent = isBlue ? '#38bdf8' : '#fdba74';
  const ribbon = isBlue ? '#1e40af' : '#ea580c';
  const ribbonTxt = isBlue ? 'BLUE TEAM' : 'ORANGE TEAM';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 144" width="128" height="144">
  <defs>
    <linearGradient id="g6" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${topCol}"/><stop offset="100%" stop-color="${botCol}"/>
    </linearGradient>
  </defs>
  <path d="M64 6 L116 22 L116 76 C116 108 90 128 64 138 C38 128 12 108 12 76 L12 22 Z" fill="url(#g6)" stroke="#f8fafc" stroke-width="6"/>
  <path d="M64 14 L108 28 L108 74 C108 100 86 118 64 128 C42 118 20 100 20 74 L20 28 Z" fill="none" stroke="${accent}" stroke-width="2.6" opacity="0.85"/>
  <text x="64" y="58" text-anchor="middle" fill="#ffffff" font-family="Impact,Arial Black,sans-serif" font-size="44" font-weight="900">6</text>
  <text x="64" y="76" text-anchor="middle" fill="#e2e8f0" font-family="Segoe UI,Arial,sans-serif" font-size="16" font-weight="900" letter-spacing="2">MANS</text>
  <path d="M8 82 L120 82 L112 101 L16 101 Z" fill="${ribbon}" stroke="#0f172a" stroke-width="2"/>
  <text x="64" y="95" text-anchor="middle" fill="#ffffff" font-family="Segoe UI,Arial,sans-serif" font-size="11.5" font-weight="900" letter-spacing="1.2">${ribbonTxt}</text>
  <circle cx="64" cy="115" r="11" fill="#f8fafc" stroke="#0f172a" stroke-width="2.5"/>
  <path d="M56 115 L72 115 M64 107 L64 123" stroke="#0f172a" stroke-width="2.2"/>
</svg>`;
  const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
  let filePath = null;
  try {
    filePath = path.join(badgeCacheDir(), key);
    fs.writeFileSync(filePath, svg, 'utf8');
  } catch { filePath = null; }
  return { filePath, dataUri };
}

function resolveSplitFlagAsset(c1, c2, appRootDir) {
  const n1 = String(c1 || '').trim();
  const n2 = String(c2 || '').trim();
  const f1 = n1 ? resolveFlagAsset(n1, appRootDir) : { filePath: null, dataUri: '' };
  const f2 = n2 ? resolveFlagAsset(n2, appRootDir) : { filePath: null, dataUri: '' };
  if (!f2.dataUri || !f1.dataUri || n1.toLowerCase() === n2.toLowerCase()) {
    return f1.dataUri ? f1 : f2;
  }
  const safeKey = (`split_${n1}_${n2}`).toLowerCase().replace(/[^a-z0-9_]+/g, '_') + '.svg';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 108" width="160" height="108">
  <defs>
    <clipPath id="cl"><polygon points="0,0 88,0 72,108 0,108"/></clipPath>
    <clipPath id="cr"><polygon points="88,0 160,0 160,108 72,108"/></clipPath>
  </defs>
  <image href="${f1.dataUri}" x="0" y="0" width="88" height="108" preserveAspectRatio="none" clip-path="url(#cl)"/>
  <image href="${f2.dataUri}" x="72" y="0" width="88" height="108" preserveAspectRatio="none" clip-path="url(#cr)"/>
  <line x1="88" y1="-2" x2="72" y2="110" stroke="#ffffff" stroke-width="4" stroke-opacity="0.95"/>
</svg>`;
  const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
  let filePath = null;
  try {
    filePath = path.join(badgeCacheDir(), safeKey);
    fs.writeFileSync(filePath, svg, 'utf8');
  } catch { filePath = null; }
  return { filePath, dataUri };
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function scoreBugSpecForSideMatch(fx, appRootDir) {
  if (!fx || !fx.__cpSideMatch || !fx.scorebug) return null;
  if (appRootDir) _flagsAppRoot = appRootDir;
  const sb = fx.scorebug;
  const headerArr = Array.isArray(sb.header) ? sb.header : [String(sb.header || 'PRO SHOWMATCH')];
  let lFlag = { filePath: null, dataUri: '' };
  let rFlag = { filePath: null, dataUri: '' };
  if (fx.sideKind === 'sixmans') {
    lFlag = resolveSixmansBadgeAsset('blue');
    rFlag = resolveSixmansBadgeAsset('orange');
  } else if (fx.sideKind === 'showmatch') {
    const bc = Array.isArray(fx.blueCountries) ? fx.blueCountries : [sb.leftCountry];
    const oc = Array.isArray(fx.orangeCountries) ? fx.orangeCountries : [sb.rightCountry];
    lFlag = resolveSplitFlagAsset(bc[0] || sb.leftCountry, bc[1], appRootDir);
    rFlag = resolveSplitFlagAsset(oc[0] || sb.rightCountry, oc[1], appRootDir);
  } else {
    lFlag = resolveFlagAsset(sb.leftCountry || (fx.blueCountries && fx.blueCountries[0]), appRootDir);
    rFlag = resolveFlagAsset(sb.rightCountry || (fx.orangeCountries && fx.orangeCountries[0]), appRootDir);
  }
  return {
    matchId: fx.id,
    __cpFeerStyle: true,
    sideKind: fx.sideKind,
    isShield: fx.sideKind === 'sixmans',
    game: (fx.games || []).length + 1,
    style: sb.style || 'worlds',
    header: headerArr,
    bestOf: fx.bestOf || 5,
    timeout: false,
    leftFlagUri: lFlag.dataUri || '',
    rightFlagUri: rFlag.dataUri || '',
    left: {
      abbrev: sb.leftAbbrev || 'BLU',
      name: sb.leftName || 'BLUE',
      logoPath: lFlag.filePath || null,
      crop: null,
      dark: false,
      color: sb.leftColor || '#1d4ed8',
      wins: fx.homeWins || 0,
    },
    right: {
      abbrev: sb.rightAbbrev || 'ORG',
      name: sb.rightName || 'ORANGE',
      logoPath: rFlag.filePath || null,
      crop: null,
      dark: false,
      color: sb.rightColor || '#ea580c',
      wins: fx.awayWins || 0,
    },
  };
}

// Custom offscreen HTML for BakkesMod Scorebug PNG (exact 1170x336 geometry matching BOXES:
// blue score x=196..390 y=78..280, clock x=390..780 y=78..280, orange score x=780..974 y=78..280)
function renderSideScoreBugHtml(spec, zoom = 1) {
  const z = Number(zoom) || 1;
  const W = 1170;
  const H = 336;
  const bo = Math.max(1, spec.bestOf || 5);
  const need = Math.floor(bo / 2) + 1;
  const lw = spec.left?.wins || 0;
  const rw = spec.right?.wins || 0;
  const lName = escHtml(String(spec.left?.name || 'BLUE').toUpperCase());
  const rName = escHtml(String(spec.right?.name || 'ORANGE').toUpperCase());
  const titleText = escHtml(Array.isArray(spec.header) ? spec.header.join(' · ') : String(spec.header || 'SHOWMATCH'));
  const badgeStyle = spec.isShield
    ? 'width:72px;height:80px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(0,0,0,.65))'
    : 'width:76px;height:52px;object-fit:cover;border-radius:10px;border:3px solid rgba(255,255,255,.9);box-shadow:0 4px 12px rgba(0,0,0,.5)';
  const lFlagImg = spec.leftFlagUri
    ? `<img src="${spec.leftFlagUri}" style="${badgeStyle}">`
    : `<div style="width:76px;height:52px;border-radius:10px;background:#1e3a8a;border:3px solid rgba(255,255,255,.8);display:grid;place-items:center;font:900 22px/1 sans-serif;color:#fff">${escHtml(spec.left?.abbrev || 'BLU')}</div>`;
  const rFlagImg = spec.rightFlagUri
    ? `<img src="${spec.rightFlagUri}" style="${badgeStyle}">`
    : `<div style="width:76px;height:52px;border-radius:10px;background:#9a3412;border:3px solid rgba(255,255,255,.8);display:grid;place-items:center;font:900 22px/1 sans-serif;color:#fff">${escHtml(spec.right?.abbrev || 'ORG')}</div>`;

  const bluePips = Array.from({ length: need }, (_, i) =>
    `<span style="display:inline-block;width:44px;height:14px;border-radius:3px;border:2px solid #3b82f6;background:${i < lw ? '#38bdf8' : 'rgba(15,23,42,.85)'};box-shadow:${i < lw ? '0 0 8px #38bdf8' : 'none'}"></span>`
  ).join('');
  const orgPips = Array.from({ length: need }, (_, i) =>
    `<span style="display:inline-block;width:44px;height:14px;border-radius:3px;border:2px solid #f97316;background:${i < rw ? '#fb923c' : 'rgba(15,23,42,.85)'};box-shadow:${i < rw ? '0 0 8px #fb923c' : 'none'}"></span>`
  ).join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box;margin:0;padding:0}
    html,body{width:${W}px;height:${H}px;overflow:hidden;background:transparent;font-family:"Bahnschrift","Segoe UI",Arial,sans-serif;transform-origin:0 0;transform:scale(${z})}
    .sb{position:relative;width:${W}px;height:${H}px}
    /* Top Header Bar (y=0..78): Full Player Names like Feer broadcast */
    .top{position:absolute;left:0;top:0;width:${W}px;height:78px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;
      background:linear-gradient(90deg,#0f2a57 0%,#153b7a 32%,#111827 50%,#7c2d12 68%,#591e0b 100%);
      border-top:4px solid #38bdf8;border-bottom:2px solid rgba(255,255,255,.16);border-radius:12px 12px 0 0;padding:0 22px}
    .nm{font-size:38px;font-weight:900;letter-spacing:.04em;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 3px 8px rgba(0,0,0,.85)}
    .nm.l{text-align:left}.nm.r{text-align:right}
    .midtag{padding:6px 18px;border-radius:8px;background:rgba(9,13,22,.9);border:1px solid rgba(255,255,255,.22);color:#e2e8f0;font-size:18px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap}
    /* Main Band (y=78..280) aligned 100% with BakkesMod BOXES */
    .tileL{position:absolute;left:0;top:78px;width:196px;height:202px;background:linear-gradient(135deg,#0f2d61,#1d4ed8);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border-right:2px solid rgba(255,255,255,.16)}
    .boxB{position:absolute;left:196px;top:78px;width:194px;height:202px;background:linear-gradient(180deg,#1d4ed8,#1e40af);border-right:2px solid rgba(0,0,0,.4)}
    .boxC{position:absolute;left:390px;top:78px;width:390px;height:202px;background:linear-gradient(180deg,#111827,#090d16)}
    .boxO{position:absolute;left:780px;top:78px;width:194px;height:202px;background:linear-gradient(180deg,#f97316,#ea580c);border-left:2px solid rgba(0,0,0,.4)}
    .tileR{position:absolute;left:974px;top:78px;width:196px;height:202px;background:linear-gradient(135deg,#ea580c,#7c2d12);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border-left:2px solid rgba(255,255,255,.16)}
    .ab{font-size:22px;font-weight:900;letter-spacing:.08em;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.85)}
    /* Bottom Pips Strip (y=280..336): Game X | Best of Y */
    .bot{position:absolute;left:196px;top:280px;width:778px;height:56px;background:rgba(9,13,22,.96);border-radius:0 0 12px 12px;border:2px solid rgba(255,255,255,.14);border-top:none;
      display:flex;align-items:center;justify-content:space-between;padding:0 24px}
    .pips{display:flex;gap:8px;align-items:center}
    .gtxt{font-size:22px;font-weight:900;color:#f8fafc;letter-spacing:.05em;white-space:nowrap}
  </style></head><body>
  <div class="sb">
    <div class="top"><div class="nm l">${lName}</div><div class="midtag">${titleText}</div><div class="nm r">${rName}</div></div>
    <div class="tileL">${lFlagImg}<div class="ab">${escHtml(spec.left?.abbrev || 'BLU')}</div></div>
    <div class="boxB"></div><div class="boxC"></div><div class="boxO"></div>
    <div class="tileR">${rFlagImg}<div class="ab">${escHtml(spec.right?.abbrev || 'ORG')}</div></div>
    <div class="bot"><div class="pips">${bluePips}</div><div class="gtxt">Game ${spec.game || 1} | Best of ${bo}</div><div class="pips">${orgPips}</div></div>
  </div></body></html>`;
}

// --- Snapshot Builder ---
function buildPlayerPlusSnapshot(engine, state) {
  const pc = ensurePlayerPlusState(engine, state);
  if (!pc) return null;

  const me = getUserPlayer(engine, state);
  const w = getWallet(state);
  const bonuses = getOwnedBonuses(pc);
  const scale = ecoScale(engine, state);
  const today = state.currentDate || '2026-09-01';
  const wk = isoWeekKey(today);
  const weekUsed = pc.activities.weekKey === wk ? pc.activities.weekCount : 0;

  const shop = SHOP_CATALOG.map((it) => {
    const owned = !!pc.owned[it.id];
    const price = itemPrice(engine, state, it);
    let lockedBy = null;
    if (!owned && it.cat !== 'luxury' && it.tier > 1) {
      const prevId = it.id.replace(/_\d+$/, '_' + (it.tier - 1));
      if (!pc.owned[prevId]) lockedBy = SHOP_BY_ID[prevId] ? SHOP_BY_ID[prevId].name : 'Previous tier';
    }
    return {
      id: it.id, cat: it.cat, tier: it.tier, icon: it.icon,
      name: it.name, perk: it.perk, desc: it.desc,
      price, owned, lockedBy,
      canBuy: !owned && !lockedBy && (w.balance || 0) >= price,
    };
  });

  const teammates = (state.players || [])
    .filter((p) => p && !p.retired && p.teamId === state.userTeamId && (!me || p.id !== me.id))
    .map((p) => {
      const chem = pc.chemistry[String(p.id)] ?? 55;
      const perks = describeChemPerks(chem);
      return {
        id: p.id, name: p.name,
        rating: Math.round(p.rating || 70),
        morale: Math.round(p.morale || 70),
        chemistry: chem,
        ovrDelta: perks.ovrDelta,
        tier: perks.tier,
        antiChase: perks.antiChase,
        wingPass: perks.wingPass,
        boostShare: perks.boostShare,
        elitePass: perks.elitePass,
        isTeammate: true,
      };
    })
    .sort((a, b) => b.rating - a.rating);

  const proFriends = (state.players || [])
    .filter((p) => p && !p.retired && p.teamId !== state.userTeamId && p.teamId >= 0 && (!me || p.id !== me.id))
    .sort((a, b) => ((pc.chemistry[String(b.id)] || 0) * 2 + (b.rating || 0)) - ((pc.chemistry[String(a.id)] || 0) * 2 + (a.rating || 0)))
    .slice(0, 12)
    .map((p) => {
      const tm = typeof engine?.teamById === 'function' ? engine.teamById(state, p.teamId) : null;
      const chem = pc.chemistry[String(p.id)] ?? 35;
      return {
        id: p.id, name: p.name,
        teamName: tm ? tm.name : 'RLCS',
        rating: Math.round(p.rating || 75),
        chemistry: chem,
        canRecruit: chem >= 65 && ((me && me.rating) || 0) >= 78 && (Number(state.trust) || 0) >= 60,
      };
    });

  const lobby = buildSixmansLobby(engine, state, pc);
  const sixmansLobby = lobby ? {
    blue: lobby.blue.map((p) => ({ id: p.id, name: p.name, rating: Math.round(p.rating || 75), isUser: !!(me && p.id === me.id) })),
    orange: lobby.orange.map((p) => ({ id: p.id, name: p.name, rating: Math.round(p.rating || 75) })),
  } : null;

  const avgTeamChem = getTeamAvgChemistry(state, pc);
  const recruitWaitDays = pc.chemMeta.lastRecruitDate
    ? Math.max(0, 14 - daysBetweenIso(pc.chemMeta.lastRecruitDate, today))
    : 0;

  const tournamentLock = activeTournamentLock(state);

  return {
    playerName: (me && me.name) || 'Player',
    playerCountry: (me && (me.country || me.nation)) || '',
    wallet: Math.round(w.balance || 0),
    ecoMode: scale === 1 ? 'real' : 'legacy',
    trust: Math.round(Number(state.trust) || 0),
    rating: Math.round((me && me.rating) || 70),
    followers: Math.round((me && me.followers) || 0),
    bonuses: {
      xpPct: Math.round(bonuses.xpBonus * 100),
      weeklyFollowers: bonuses.weeklyFollowers,
      weeklyPay: Math.round(bonuses.weeklyPayBase * scale),
      streamMult: bonuses.streamMult,
      formShieldPct: Math.round(bonuses.formShield * 100),
      declineShieldPct: Math.round(bonuses.declineShield * 100),
      rageShield: bonuses.rageShield,
      prMult: bonuses.prMult,
      luxuryCount: bonuses.luxuryOwned.length,
      luxuryTotal: SHOP_CATALOG.filter((x) => x.cat === 'luxury').length,
      duoSynergy: avgTeamChem >= 75,
    },
    shop,
    activities: {
      weekUsed,
      weekMax: 2,
      doneToday: pc.activities.lastDay === today,
      canRun: weekUsed < 2 && pc.activities.lastDay !== today,
      canMatch: weekUsed < 2 && pc.activities.lastDay !== today && !tournamentLock,
      tournamentLock,
      history: pc.activities.history.slice(0, 8),
      sixmansLobby,
      proOpponents: pickProOpponents(engine, state),
      liveMatch: (pc.liveMatch && !pc.liveMatch.played) ? {
        id: pc.liveMatch.id,
        kind: pc.liveMatch.sideKind,
        modeLabel: pc.liveMatch.modeLabel,
        bestOf: pc.liveMatch.bestOf,
        homeWins: pc.liveMatch.homeWins || 0,
        awayWins: pc.liveMatch.awayWins || 0,
        leftName: pc.liveMatch.scorebug?.leftName || 'Blue',
        rightName: pc.liveMatch.scorebug?.rightName || 'Orange',
        leftCountry: pc.liveMatch.scorebug?.leftCountry || '',
        rightCountry: pc.liveMatch.scorebug?.rightCountry || '',
        blueNames: pc.liveMatch.blueNames || [],
        orangeNames: pc.liveMatch.orangeNames || [],
        blueCountries: pc.liveMatch.blueCountries || [],
        orangeCountries: pc.liveMatch.orangeCountries || [],
        games: pc.liveMatch.games || [],
      } : null,
      lastCompletedMatch: pc.lastCompletedMatch || null,
    },
    chemistry: {
      avgTeamChem,
      avgOvrDelta: teammates.length
        ? Math.round((teammates.reduce((s, t) => s + t.ovrDelta, 0) / teammates.length) * 10) / 10
        : 0,
      activeRelayCount: teammates.filter((t) => t.antiChase).length,
      lastMatchLog: pc.chemMeta.lastMatchLog || null,
      duoSynergy: avgTeamChem >= 75,
      hangoutReady: pc.chemMeta.lastHangoutWeek !== wk,
      recruitWaitDays,
      teammates,
      proFriends,
    },
    interview: {
      pending: pc.interviews.pending,
      history: pc.interviews.history.slice(0, 8),
    },
    careerPath: buildCareerPathSnapshot(engine, state, pc),
    legacy: computeLegacyAndGoat(engine, state, pc, bonuses),
    lastEvent: pc.lastEvent || null,
  };
}

// --- Engine Hooks (including Live Playable RLBot Side-Matches!) ---
function wrapPlayerEngine(engine) {
  if (!engine || engine.__cpPlayerWrapped) return false;
  engine.__cpPlayerWrapped = true;

  // 1. Route `pc:` commands through placeBet
  const origPlaceBet = engine.placeBet;
  if (typeof origPlaceBet === 'function') {
    engine.placeBet = function pcPlaceBet(state, kind, ref, teamId, stake) {
      if (typeof kind === 'string' && kind.startsWith('pc:')) {
        try {
          return handlePlayerCommand(engine, state, JSON.parse(kind.slice(3)));
        } catch (e) {
          return { ok: false, error: 'Pro Life error: ' + e.message };
        }
      }
      return origPlaceBet.call(this, state, kind, ref, teamId, stake);
    };
  }

  // 2. Live Playable Side-Match resolution hooks
  const origFixtureById = engine.fixtureById;
  if (typeof origFixtureById === 'function') {
    engine.fixtureById = function pcFixtureById(state, id) {
      const lm = state && state.cpPlayer && state.cpPlayer.liveMatch;
      if (lm && Number(id) === Number(lm.id)) return lm;
      const done = state && state.cpPlayer && state.cpPlayer.lastCompletedMatch;
      if (done && Number(id) === Number(done.id)) return done;
      return origFixtureById.call(this, state, id);
    };
  }

  const origTeamById = engine.teamById;
  if (typeof origTeamById === 'function') {
    engine.teamById = function pcTeamById(state, id) {
      const lm = state && state.cpPlayer && state.cpPlayer.liveMatch;
      if (lm && Number(id) === SIDE_OPP_TEAM_ID && lm.rightTeam) return lm.rightTeam;
      return origTeamById.call(this, state, id);
    };
  }

  const origUserSideId = engine.userSideId;
  if (typeof origUserSideId === 'function') {
    engine.userSideId = function pcUserSideId(state, fx) {
      if (fx && fx.__cpSideMatch) return fx.homeId;
      return origUserSideId.call(this, state, fx);
    };
  }

  const origSideLineup = engine.sideLineup;
  if (typeof origSideLineup === 'function') {
    engine.sideLineup = function pcSideLineup(state, fx) {
      if (fx && fx.__cpSideMatch && Array.isArray(fx.blueIds)) return fx.blueIds.slice();
      return origSideLineup.call(this, state, fx);
    };
  }

  const origLineupFor = engine.lineupFor;
  if (typeof origLineupFor === 'function') {
    engine.lineupFor = function pcLineupFor(state, team, fx) {
      if (fx && fx.__cpSideMatch) {
        const tid = team && typeof team === 'object' ? team.id : team;
        if (Number(tid) === SIDE_OPP_TEAM_ID) return (fx.orangeIds || []).slice();
        return (fx.blueIds || []).slice();
      }
      return origLineupFor.call(this, state, team, fx);
    };
  }

  const origDuelById = engine.duelById;
  if (typeof origDuelById === 'function') {
    engine.duelById = function pcDuelById(state, id) {
      const lm = state && state.cpPlayer && state.cpPlayer.liveMatch;
      if (lm && Number(id) === -99) return { id: -99, name: lm.modeLabel || 'Pro Showmatch' };
      return origDuelById.call(this, state, id);
    };
  }

  const origNextUserSeries = engine.nextUserSeries;
  if (typeof origNextUserSeries === 'function') {
    engine.nextUserSeries = function pcNextUserSeries(state, rand, fxId) {
      if (Number(fxId) >= SIDE_MATCH_ID_BASE) return null;
      return origNextUserSeries.call(this, state, rand, fxId);
    };
  }

  // 3. Peripherals & Penthouse XP bonus applied automatically to vanilla grantXp
  const origGrantXp = engine.grantXp;
  if (typeof origGrantXp === 'function') {
    let inXp = false;
    engine.grantXp = function pcGrantXp(state, xp) {
      if (!inXp && isPC(engine, state) && Number(xp) > 0) {
        const pc = ensurePlayerPlusState(engine, state);
        const bonuses = pc ? getOwnedBonuses(pc) : null;
        const mult = bonuses ? (1 + bonuses.xpBonus) : 1;
        inXp = true;
        try {
          return origGrantXp.call(this, state, Math.round(xp * mult));
        } finally {
          inXp = false;
        }
      }
      return origGrantXp.call(this, state, xp);
    };
  }

  // 4. Recovery / Sports Psychologist Form-Drop Shield on applyFormLoss
  const origApplyFormLoss = engine.applyFormLoss;
  if (typeof origApplyFormLoss === 'function') {
    engine.applyFormLoss = function pcApplyFormLoss(state, p) {
      if (isPC(engine, state) && p && (p.id === state.userPlayerId || p.isUser)) {
        const pc = ensurePlayerPlusState(engine, state);
        const bonuses = pc ? getOwnedBonuses(pc) : null;
        if (bonuses && bonuses.formShield > 0) {
          const roll = hashSeed(`${state.currentDate}|formshield|${p.form}|${pc.noticeSeq}`);
          if (roll < bonuses.formShield) return;
        }
      }
      return origApplyFormLoss.call(this, state, p);
    };
  }

  // 5. Recovery / Longevity Coach slows age decline on shiftRating
  const origShiftRating = engine.shiftRating;
  if (typeof origShiftRating === 'function') {
    engine.shiftRating = function pcShiftRating(p, delta, ...rest) {
      if (p && p.isUser && Number(delta) < 0 && p.__cpDeclineShield > 0) {
        delta = delta * (1 - p.__cpDeclineShield);
      }
      return origShiftRating.call(this, p, delta, ...rest);
    };
  }

  // 6. Weekly passive creator pay / followers / morale + press conference + Intercontinental Transfers (BOTH modes!)
  const origAdvance = engine.advance;
  if (typeof origAdvance === 'function') {
    engine.advance = function pcAdvance(state, rand, mode, ...rest) {
      const pcMode = isPC(engine, state);
      if (pcMode) {
        const pc = ensurePlayerPlusState(engine, state);
        const me = getUserPlayer(engine, state);
        if (me && pc) me.__cpDeclineShield = getOwnedBonuses(pc).declineShield || 0;
      }
      const runPostDay = () => {
        let cpOffer = null;
        try { syncUserRegionAfterCrossRegionMove(engine, state, typeof rand === 'function' ? rand : null); } catch { }
        if (pcMode) {
          applyWeeklyPassiveTick(engine, state);
          scanRecentMatchesForPress(engine, state);
          try {
            const pc = ensurePlayerPlusState(engine, state);
            cpOffer = syncCareerPathProgress(engine, state, pc);
          } catch { }
        }
        let icOut = null;
        try {
          icOut = processIntercontinentalTransfers(engine, state, typeof rand === 'function' ? rand : null);
        } catch { }
        try { syncUserRegionAfterCrossRegionMove(engine, state, typeof rand === 'function' ? rand : null); } catch { }
        return { icOut, cpOffer };
      };
      // Step day-by-day on 'next' in Player Career (and when advancing across open transfer windows)
      // so weekly creator/morale ticks, Career Path offers & intercontinental offers roll on every day
      // instead of getting skipped in a single multi-week jump!
      if (mode === 'next' && pcMode) {
        let lastRes = { stopped: 'day' };
        for (let i = 0; i < 200; i++) {
          const prevDate = state && state.currentDate;
          lastRes = origAdvance.call(this, state, rand, 'day', ...rest);
          const { icOut, cpOffer } = runPostDay();
          if (lastRes && lastRes.stopped !== 'day') return lastRes;
          if (cpOffer) return { stopped: 'day', careerPathOffer: cpOffer };
          if (icOut && icOut.userOffer) return { stopped: 'day', intercontinentalOffer: icOut.userOffer };
          if (!state || state.currentDate === prevDate) break;
        }
        return lastRes;
      }
      const res = origAdvance.call(this, state, rand, mode, ...rest);
      runPostDay();
      return res;
    };
  }

  // 7. Intercept applyUserResult for live playable side-matches + normal RLCS press conference hook
  const origApplyUserResult = engine.applyUserResult;
  if (typeof origApplyUserResult === 'function') {
    engine.applyUserResult = function pcApplyUserResult(state, fx, result, rand) {
      if (fx && fx.__cpSideMatch && isPC(engine, state)) {
        if (fx.played) return { seriesOver: true, alreadyPlayed: true, bestOf: fx.bestOf, homeWins: fx.homeWins, awayWins: fx.awayWins, gameNo: (fx.games || []).length };
        const pc = ensurePlayerPlusState(engine, state);
        const r = result || {};
        const myG = Number(r.teamGoals ?? r.homeGoals ?? 0) || 0;
        const oppG = Number(r.oppGoals ?? r.awayGoals ?? 0) || 0;
        const wonGame = !r.forfeit && myG > oppG;
        const rawPlayers = Array.isArray(r.players) ? r.players : [];
        const meRaw = rawPlayers.find((pl) => pl && pl.me);
        const myTeamNum = meRaw ? Number(meRaw.team) : 0;
        const matchPid = (pl, teamIds) => {
          if (pl.me) return state.userPlayerId;
          const low = String(pl.name || '').toLowerCase().trim();
          for (const pid of (teamIds || [])) {
            const pObj = engine.playerById ? engine.playerById(state, pid) : null;
            if (pObj && String(pObj.name || '').toLowerCase().trim() === low) return pid;
          }
          return null;
        };
        const cleanPlayers = rawPlayers.map((pl) => {
          const isMine = pl.me || Number(pl.team) === myTeamNum;
          const team = isMine ? 0 : 1;
          const pid = matchPid(pl, team === 0 ? fx.blueIds : fx.orangeIds);
          const pts = Number(pl.score ?? pl.points ?? 0) || 0;
          return {
            id: pid,
            name: String(pl.name || (pl.me ? (getUserPlayer(engine, state)?.name || 'You') : 'Player')),
            team,
            me: !!pl.me,
            points: pts,
            score: pts,
            goals: Number(pl.goals) || 0,
            assists: Number(pl.assists) || 0,
            saves: Number(pl.saves) || 0,
            shots: Number(pl.shots) || 0,
          };
        });
        const homeLines = cleanPlayers.filter((p) => p.team === 0);
        const awayLines = cleanPlayers.filter((p) => p.team === 1);
        const homeShots = homeLines.reduce((s, p) => s + p.shots, 0) || Math.max(myG, Number(r.userShots) || myG);
        const awayShots = awayLines.reduce((s, p) => s + p.shots, 0) || Math.max(oppG, oppG);
        const homeSaves = homeLines.reduce((s, p) => s + p.saves, 0) || Number(r.userSaves) || 0;
        const awaySaves = awayLines.reduce((s, p) => s + p.saves, 0) || 0;
        const homeScorers = [];
        const awayScorers = [];
        for (const p of homeLines) for (let k = 0; k < p.goals; k++) if (p.id != null) homeScorers.push(p.id);
        for (const p of awayLines) for (let k = 0; k < p.goals; k++) if (p.id != null) awayScorers.push(p.id);
        fx.games = fx.games || [];
        fx.games.push({
          homeGoals: myG,
          awayGoals: oppG,
          homeShots,
          awayShots,
          homeSaves,
          awaySaves,
          homeLines,
          awayLines,
          homeScorers,
          awayScorers,
          overtime: !!r.overtime,
          players: cleanPlayers,
        });
        if (wonGame) fx.homeWins = (fx.homeWins || 0) + 1;
        else fx.awayWins = (fx.awayWins || 0) + 1;
        const need = Math.floor((fx.bestOf || 5) / 2) + 1;
        const seriesOver = fx.homeWins >= need || fx.awayWins >= need;
        if (seriesOver) {
          fx.played = true;
          fx.winnerId = fx.homeWins >= need ? fx.homeId : fx.awayId;
          const rewardOut = finalizeSideMatchRewards(engine, state, pc, fx, true);
          // Build aggregated series player leaderboard (Blue vs Orange, Goals/Assists/Saves/Shots/Score + MVP!)
          const byKey = new Map();
          for (const g of fx.games) {
            for (const pl of (g.players || [])) {
              const k = `${pl.team}|${pl.name}`;
              if (!byKey.has(k)) byKey.set(k, { name: pl.name, team: pl.team, me: pl.me, goals: 0, assists: 0, saves: 0, shots: 0, score: 0 });
              const acc = byKey.get(k);
              acc.goals += pl.goals;
              acc.assists += pl.assists;
              acc.saves += pl.saves;
              acc.shots += pl.shots;
              acc.score += pl.score;
            }
          }
          let leaderboard = Array.from(byKey.values()).sort((a, b) => b.score - a.score || b.goals - a.goals);
          if (!leaderboard.length) {
            // Fallback rows when BakkesMod didn't send per-player stats
            const bNames = fx.blueNames || [];
            const oNames = fx.orangeNames || [];
            leaderboard = [
              ...bNames.map((n, idx) => ({ name: n, team: 0, me: idx === 0, goals: idx === 0 ? fx.games.reduce((s, g) => s + g.homeGoals, 0) : 0, assists: 0, saves: 0, shots: 0, score: 0 })),
              ...oNames.map((n, idx) => ({ name: n, team: 1, me: false, goals: idx === 0 ? fx.games.reduce((s, g) => s + g.awayGoals, 0) : 0, assists: 0, saves: 0, shots: 0, score: 0 })),
            ];
          }
          const winTeam = fx.homeWins >= need ? 0 : 1;
          const mvpCand = leaderboard.filter((x) => x.team === winTeam)[0] || leaderboard[0] || null;
          pc.lastCompletedMatch = {
            id: fx.id,
            __cpSideMatch: true,
            sideKind: fx.sideKind,
            modeLabel: fx.modeLabel,
            date: fx.date,
            homeId: fx.homeId,
            awayId: fx.awayId,
            duelId: fx.duelId,
            bestOf: fx.bestOf,
            homeWins: fx.homeWins,
            awayWins: fx.awayWins,
            homeGoals: fx.homeWins,
            awayGoals: fx.awayWins,
            scorerIds: [],
            assistIds: [],
            winnerId: fx.winnerId,
            won: fx.homeWins >= need,
            leftName: fx.scorebug?.leftName || 'Blue',
            rightName: fx.scorebug?.rightName || 'Orange',
            leftCountry: fx.scorebug?.leftCountry || '',
            rightCountry: fx.scorebug?.rightCountry || '',
            blueIds: fx.blueIds || [],
            orangeIds: fx.orangeIds || [],
            blueNames: fx.blueNames || [],
            orangeNames: fx.orangeNames || [],
            blueCountries: fx.blueCountries || [],
            orangeCountries: fx.orangeCountries || [],
            rightTeam: fx.rightTeam || null,
            scorebug: fx.scorebug || null,
            games: fx.games,
            leaderboard,
            mvpName: mvpCand ? mvpCand.name : null,
            summary: (rewardOut && rewardOut.summary) || '',
            seen: false,
            played: true,
          };
          if (pc && pc.liveMatch && pc.liveMatch.id === fx.id) pc.liveMatch = null;
        }
        return {
          seriesOver,
          bestOf: fx.bestOf || 5,
          gameNo: fx.games.length,
          homeWins: fx.homeWins,
          awayWins: fx.awayWins,
        };
      }
      const res = origApplyUserResult.call(this, state, fx, result, rand);
      if (isPC(engine, state)) {
        ensurePlayerPlusState(engine, state);
        applyOfficialMatchChemProgress(engine, state, fx, result, res);
        if (fx && typeof fx === 'object' && (fx.played || fx.done || fx.winnerId != null || (res && res.seriesOver))) {
          maybeQueuePressConference(engine, state, fx);
        } else {
          scanRecentMatchesForPress(engine, state);
        }
      }
      return res;
    };
  }

  // 8. Layer A: Live RLBot Match Rating Boost via engine.talkBoostFor(fx, playerId)
  // Called by main.js botCarFor() for every bot in live RLBot matches (official RLCS + 6Mans + 2v2).
  // Never mutates displayed OVR or transfer value; only boosts user's AI teammates based on Chemistry!
  const origTalkBoostFor = engine.talkBoostFor;
  if (typeof origTalkBoostFor === 'function') {
    engine.talkBoostFor = function pcTalkBoostFor(fx, playerId) {
      const base = Number(origTalkBoostFor.call(this, fx, playerId)) || 0;
      const st = _activePCState;
      if (!st || !isPC(engine, st) || playerId == null || Number(playerId) === Number(st.userPlayerId)) {
        return base;
      }
      let isUserMate = false;
      if (fx && fx.__cpSideMatch) {
        isUserMate = Array.isArray(fx.blueIds) && fx.blueIds.includes(playerId);
      } else if (fx && (fx.homeId === st.userTeamId || fx.awayId === st.userTeamId)) {
        const p = typeof engine.playerById === 'function'
          ? engine.playerById(st, playerId)
          : (st.players || []).find((x) => x && x.id === playerId);
        isUserMate = !!(p && p.teamId === st.userTeamId);
      }
      if (!isUserMate) return base;
      const chem = getTeammateChem(st, playerId);
      return base + chemMatchDelta(chem);
    };
  }

  // 9. Layer A: Simulated Match Strength Boost via engine.teamStrength(state, lineup, fx)
  const origTeamStrength = engine.teamStrength;
  if (typeof origTeamStrength === 'function') {
    engine.teamStrength = function pcTeamStrength(state, lineup, fx) {
      const base = origTeamStrength.call(this, state, lineup, fx);
      if (!Number.isFinite(base) || !isPC(engine, state) || !Array.isArray(lineup) || lineup.length < 2) {
        return base;
      }
      if (!lineup.includes(state.userPlayerId)) return base;
      let sumDelta = 0;
      for (const pid of lineup) {
        if (pid == null || Number(pid) === Number(state.userPlayerId)) continue;
        sumDelta += chemMatchDelta(getTeammateChem(state, pid));
      }
      return base + (sumDelta / lineup.length);
    };
  }

  for (const fnName of ['answerCareerOffer', 'processCareerBids', 'startNextSeason']) {
    const orig = engine[fnName];
    if (typeof orig !== 'function') continue;
    engine[fnName] = function pcCrossRegionSyncWrap(state, ...rest) {
      const res = orig.apply(this, arguments);
      try { syncUserRegionAfterCrossRegionMove(engine, state); } catch { }
      return res;
    };
  }

  for (const fnName of ['simulateFixture', 'simulateNextGame']) {
    const orig = engine[fnName];
    if (typeof orig !== 'function') continue;
    engine[fnName] = function pcMatchWrap(state, fx, ...rest) {
      const res = orig.call(this, state, fx, ...rest);
      if (isPC(engine, state)) {
        ensurePlayerPlusState(engine, state);
        if (fx && typeof fx === 'object' && !fx.__cpSideMatch && (fx.played || fx.done || fx.winnerId != null || (res && res.seriesOver))) {
          maybeQueuePressConference(engine, state, fx);
        } else {
          scanRecentMatchesForPress(engine, state);
        }
      }
      return res;
    };
  }

  return true;
}

// Shallow-inject active/completed side matches into IPC snapshot's fixtures & teams
// (NEVER mutates real state.fixtures or state.teams!) so vanilla curtain.renderHub & fullTimeHtml
// render the real between-game FULL TIME leaderboard + "NEXT UP - GAME N" bar natively!
function injectSideMatchesIntoSnapshot(state, res) {
  if (!state || !res || !res.career || !state.cpPlayer) return;
  const pc = state.cpPlayer;
  const sideFxs = [];
  if (pc.liveMatch) sideFxs.push(pc.liveMatch);
  // Only inject lastCompletedMatch while unseen (needed for post-match curtain/fullTimeHtml);
  // once dismissed (seen === true), keep official res.career.fixtures completely clean!
  if (pc.lastCompletedMatch && !pc.lastCompletedMatch.seen && (!pc.liveMatch || pc.lastCompletedMatch.id !== pc.liveMatch.id)) {
    sideFxs.push(pc.lastCompletedMatch);
  }
  if (!sideFxs.length) return;

  const baseFix = Array.isArray(res.career.fixtures) ? res.career.fixtures : [];
  const existIds = new Set(baseFix.map((f) => f && f.id));
  // Strip duelId on the snapshot copy so vanilla sideOf(fx) always resolves to userTeamId,
  // and guarantee scorerIds/assistIds/homeGoals/awayGoals exist so playerModalHtml & userFixtureStats NEVER throw!
  const addFix = sideFxs
    .filter((f) => f && !existIds.has(f.id))
    .map((f) => ({
      ...f,
      duelId: null,
      scorerIds: Array.isArray(f.scorerIds) ? f.scorerIds : [],
      assistIds: Array.isArray(f.assistIds) ? f.assistIds : [],
      homeGoals: f.homeGoals != null ? f.homeGoals : (f.homeWins || 0),
      awayGoals: f.awayGoals != null ? f.awayGoals : (f.awayWins || 0),
    }));

  const baseTeams = Array.isArray(res.career.teams) ? res.career.teams : [];
  const hasSideOpp = baseTeams.some((t) => t && t.id === SIDE_OPP_TEAM_ID);
  const activeRight = (pc.liveMatch && pc.liveMatch.rightTeam) || (pc.lastCompletedMatch && !pc.lastCompletedMatch.seen && pc.lastCompletedMatch.rightTeam);
  const nextTeams = (!hasSideOpp && activeRight) ? baseTeams.concat([activeRight]) : baseTeams;

  if (addFix.length || nextTeams !== baseTeams) {
    res.career = {
      ...res.career,
      fixtures: addFix.length ? baseFix.concat(addFix) : baseFix,
      teams: nextTeams,
    };
  }
}

module.exports = {
  SIDE_MATCH_ID_BASE,
  SIDE_OPP_TEAM_ID,
  SHOP_CATALOG,
  RLCS_GOAT_LEGENDS,
  ecoScale,
  itemPrice,
  ensurePlayerPlusState,
  getOwnedBonuses,
  chemMatchDelta,
  describeChemPerks,
  getTeammateChemForCar,
  computeCareerPathBaseTargets,
  syncCareerPathProgress,
  applyWeeklyPassiveTick,
  maybeQueuePressConference,
  activeTournamentLock,
  resolveSixmansBadgeAsset,
  resolveSplitFlagAsset,
  scoreBugSpecForSideMatch,
  renderSideScoreBugHtml,
  injectSideMatchesIntoSnapshot,
  processIntercontinentalTransfers,
  syncUserRegionAfterCrossRegionMove,
  handlePlayerCommand,
  buildPlayerPlusSnapshot,
  wrapPlayerEngine,
};
