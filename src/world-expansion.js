'use strict';
const fs = require('fs');
const path = require('path');
const { TOP32_REGIONS, TOP32_CLUBS, EXTRA_PRODIGIES } = require('./top32-data');

// ============================================================================
// RL Career+ v1.3.0 — World Expansion Pack (Step A + Step B)
// - Liquipedia Logo Fix Pack (4 fixed vanilla clubs + 7 new Top 32 org logos)
// - Expanded National Pool (+86 real Liquipedia players, 19 nations, Top 64 rankings)
// - FIFAe World Cup / Esports Nations Cup (ENC) competition crests
// - Top 32 Expansion for EU, NA, SAM, MENA (+64 real RLCS 2027 Kick-Off clubs)
// - +52 Young RLCS Prodigy Free Agents (ages 15-18, high potential 82-94)
// - Top 32 -> Top 16 Open Qualifier stage (Top 8 Direct + #9-#32 2-Round Play-In)
// Non-destructive: never modifies app.asar or vanilla install files.
// ============================================================================

const LOGO_OVERRIDES = [
  // Step A: Fixed vanilla clubs
  { file: 'BIG.svg', teamMatch: /^big$/i, asset: 'logo_big.png', label: 'BIG' },
  { file: 'PCSStride.svg', teamMatch: /^pcs\s*stride$/i, asset: 'logo_pcs_stride.png', label: 'PCS Stride' },
  { file: 'PhoenixEsports.png', teamMatch: /^phoenix\s*esports$/i, asset: 'logo_phoenix_esports.png', label: 'Phoenix Esports' },
  { file: 'TeamHeretics.png', teamMatch: /^team\s*heretics$/i, asset: 'logo_team_heretics.png', label: 'Team Heretics' },
  // Step B: Official Liquipedia logos for newly added Top 32 clubs
  { file: 'OGCFC.png', teamMatch: /^ogc\s*fc$/i, asset: 'logo_ogc_fc.png', label: 'OGC FC' },
  { file: 'FritesEsportsClub.png', teamMatch: /^frites\s*esports\s*club$/i, asset: 'logo_frites.png', label: 'Frites Esports Club' },
  { file: 'NOKAREsport.png', teamMatch: /^nokar\s*esport$/i, asset: 'logo_nokar_esport.png', label: 'NOKAR Esport' },
  { file: 'NOVOEsports.png', teamMatch: /^novo\s*esports$/i, asset: 'logo_novo_esports.png', label: 'NOVO Esports' },
  { file: 'ExOdreams.png', teamMatch: /^exodreams$/i, asset: 'logo_exodreams.png', label: 'ExOdreams' },
  { file: 'Atypical.png', teamMatch: /^atypical$/i, asset: 'logo_atypical.png', label: 'Atypical' },
  { file: 'DignitasAcademy.png', teamMatch: /^dignitas\s*academy$/i, asset: 'logo_dignitas_acad.png', label: 'Dignitas Academy' },
];

const BADGE_ASSETS = {
  fifae: 'badge_fifae.png',
  enc: 'badge_enc.png',
  ewc: 'badge_ewc.png',
};

// Accurate 2026-2027 RLCS ratings & potentials for prominent pros (applied on creation AND reconciled on existing saves).
const STAR_RATING_CALIBRATION = {
  kofyr: { rating: 89, potential: 95, age: 18 },        // RLCS 2026 Worlds 2nd place finalist!
  acronik: { rating: 85, potential: 90, age: 20 },      // Multi-Major EU LAN star
  aztral: { rating: 81, potential: 85, age: 23 },       // EU LAN star
  mech: { rating: 81, potential: 90, age: 18 },         // NA M80 / Passion FC prodigy
  garrettg: { rating: 80, potential: 82, age: 25 },     // RLCS World Champion
  life: { rating: 80, potential: 89, age: 18 },         // NA rising star
  aris: { rating: 80, potential: 88, age: 19 },         // NA RLCS main event starter
  scrubkilla: { rating: 79, potential: 82, age: 23 },   // RLCS World Champion
  noahsaki: { rating: 79, potential: 87, age: 19 },     // Rotation Station EU Top 6
  mikeboy: { rating: 79, potential: 84, age: 22 },      // EU RLCS veteran
  tho: { rating: 79, potential: 84, age: 22 },          // EU RLCS veteran
  nachosky: { rating: 79, potential: 87, age: 19 },     // Top SAM Chilean star
  zineel: { rating: 79, potential: 85, age: 20 },       // NA RLCS regular
  suspect: { rating: 79, potential: 86, age: 20 },      // MENA LAN veteran
  twiz: { rating: 78, potential: 85, age: 20 },         // MENA LAN regular
  t7lm: { rating: 78, potential: 84, age: 21 },         // MENA LAN veteran
  chippy: { rating: 78, potential: 86, age: 19 },       // Rotation Station EU Top 6
  zamberg: { rating: 78, potential: 86, age: 19 },      // Sweden / OGC FC
  kaydop: { rating: 78, potential: 80, age: 28 },       // 3x RLCS World Champion
  mimillosama: { rating: 77, potential: 86, age: 18 },  // Rotation Station EU Top 6
  fairypeak: { rating: 77, potential: 79, age: 28 },    // RLCS World Champion
  yukeo: { rating: 77, potential: 80, age: 24 },        // Former Dignitas EU champion
  maxeew: { rating: 77, potential: 83, age: 21 },       // APAC/EU LAN veteran
  lct: { rating: 77, potential: 83, age: 21 },          // Indonesia APAC LAN legend
  jweyts: { rating: 77, potential: 85, age: 19 },       // Belgium / Frites
  wozyen: { rating: 76, potential: 84, age: 19 },       // Norway / Frites
  flexx: { rating: 76, potential: 84, age: 19 },        // Sweden / OGC FC
  alphakep: { rating: 76, potential: 79, age: 25 },     // NA veteran / Lil Step Bros
  abscrazy: { rating: 75, potential: 84, age: 19 },     // India #1 APAC pro
  viktor: { rating: 75, potential: 83, age: 19 },       // Sweden / OGC FC
  jocse: { rating: 74, potential: 84, age: 18 },        // India ENC 2026 pro
  azapatos: { rating: 76, potential: 85, age: 19 },     // Mexico / NA star
  tadpole: { rating: 75, potential: 79, age: 23 },      // Wales EU veteran
};

const REGION_DISPLAY_NAMES = {
  eu: 'Europe',
  na: 'North America',
  sam: 'South America',
  mena: 'Middle East & North Africa',
  oce: 'Oceania',
  apac: 'Asia-Pacific',
  ssa: 'Sub-Saharan Africa',
};

// Real Liquipedia RLCS / FIFAe / Esports Nations Cup players missing from vanilla rlcs-2027.json.
const EXPANDED_NATIONAL_PLAYERS = [
  // India (ENC 2026 + RLCS APAC)
  { handle: 'Abscrazy', nation: 'India', rating: 75, age: 19 },
  { handle: 'jocse', nation: 'India', rating: 74, age: 18 },
  { handle: 'Riyal', nation: 'India', rating: 67, age: 18 },
  { handle: 'Hargun', nation: 'India', rating: 66, age: 20 },
  { handle: 'Orjanguse', nation: 'India', rating: 65, age: 19 },
  { handle: '5strs', nation: 'India', rating: 65, age: 18 },
  { handle: 'Claw-Z', nation: 'India', rating: 64, age: 20 },

  // Indonesia (ENC 2026 + RLCS APAC)
  { handle: 'LCT', nation: 'Indonesia', rating: 77, age: 21 },
  { handle: 'Squirrel', nation: 'Indonesia', rating: 68, age: 20 },
  { handle: 'Ficeo', nation: 'Indonesia', rating: 66, age: 19 },
  { handle: 'Gon', nation: 'Indonesia', rating: 65, age: 19 },
  { handle: 'Hasyim', nation: 'Indonesia', rating: 64, age: 18 },
  { handle: 'Sycho', nation: 'Indonesia', rating: 63, age: 19 },
  { handle: 'Reina', nation: 'Indonesia', rating: 62, age: 18 },

  // Portugal (FIFAe 2024 + RLCS EU)
  { handle: 'AcroniK', nation: 'Portugal', rating: 85, age: 20 },
  { handle: 'rafa.', nation: 'Portugal', rating: 73, age: 19 },
  { handle: 'beyond', nation: 'Portugal', rating: 72, age: 19 },
  { handle: 'Ordep', nation: 'Portugal', rating: 68, age: 20 },
  { handle: 'Kirikou', nation: 'Portugal', rating: 67, age: 18 },
  { handle: 'Maaivy', nation: 'Portugal', rating: 66, age: 19 },

  // Scotland (LOR / CEC + RLCS EU)
  { handle: 'Scrub Killa', nation: 'Scotland', rating: 79, age: 23 },
  { handle: 'Calzafy', nation: 'Scotland', rating: 70, age: 19 },
  { handle: 'Pops', nation: 'Scotland', rating: 68, age: 20 },
  { handle: 'Stvn', nation: 'Scotland', rating: 67, age: 19 },
  { handle: 'Juuksey', nation: 'Scotland', rating: 67, age: 18 },
  { handle: 'Shotts', nation: 'Scotland', rating: 66, age: 19 },
  { handle: 'Rafro98', nation: 'Scotland', rating: 65, age: 22 },

  // Mexico (ENC 2026 + RLCS NA — kofyr: RLCS 2026 Worlds 2nd place!)
  { handle: 'kofyr', nation: 'Mexico', rating: 89, age: 18 },
  { handle: 'AZapatos', nation: 'Mexico', rating: 76, age: 19 },
  { handle: 'ElOmarMaton', nation: 'Mexico', rating: 72, age: 20 },
  { handle: 'Cokita', nation: 'Mexico', rating: 69, age: 20 },
  { handle: 'AyLucky', nation: 'Mexico', rating: 68, age: 19 },
  { handle: 'AbsorbentKarma', nation: 'Mexico', rating: 67, age: 20 },

  // Poland (joins Oski 88 & czudo 71)
  { handle: 'Niseron', nation: 'Poland', rating: 74, age: 19 },
  { handle: 'Petrick', nation: 'Poland', rating: 73, age: 20 },
  { handle: 'Bruz', nation: 'Poland', rating: 70, age: 19 },
  { handle: 'CrisiZ', nation: 'Poland', rating: 69, age: 18 },
  { handle: 'Shikuni', nation: 'Poland', rating: 68, age: 19 },

  // Austria (joins pzy 83 & ivn 73 -> unlocks Austria!)
  { handle: 'Yukeo', nation: 'Austria', rating: 76, age: 24 },
  { handle: 'Immo', nation: 'Austria', rating: 71, age: 19 },
  { handle: 'FabiDerKrosse', nation: 'Austria', rating: 69, age: 20 },
  { handle: 'Alluvis', nation: 'Austria', rating: 68, age: 18 },

  // Czech Republic (ENC 2026 + FIFAe 2026)
  { handle: 'Syracks', nation: 'Czech Republic', rating: 72, age: 19 },
  { handle: 'Lauty', nation: 'Czech Republic', rating: 71, age: 20 },
  { handle: 'Nalmon', nation: 'Czech Republic', rating: 70, age: 21 },
  { handle: 'sedou', nation: 'Czech Republic', rating: 67, age: 18 },
  { handle: '9hunta', nation: 'Czech Republic', rating: 66, age: 18 },

  // Ireland (ENC 2026)
  { handle: 'Maxeew', nation: 'Ireland', rating: 75, age: 21 },
  { handle: 'Shark.', nation: 'Ireland', rating: 69, age: 19 },
  { handle: 'pukis', nation: 'Ireland', rating: 67, age: 18 },
  { handle: 'tomster', nation: 'Ireland', rating: 65, age: 19 },

  // Wales (joins Creamz 75 & Breezi 72)
  { handle: 'Tadpole', nation: 'Wales', rating: 74, age: 23 },
  { handle: 'Foxy', nation: 'Wales', rating: 68, age: 20 },
  { handle: 'CDE.', nation: 'Wales', rating: 67, age: 19 },
  { handle: 'Stealth', nation: 'Wales', rating: 65, age: 20 },

  // Egypt (ENC 2026)
  { handle: 'NwTUH', nation: 'Egypt', rating: 71, age: 19 },
  { handle: 'Lba', nation: 'Egypt', rating: 69, age: 18 },
  { handle: 'Nine', nation: 'Egypt', rating: 68, age: 19 },
  { handle: 'Avox', nation: 'Egypt', rating: 66, age: 18 },

  // United Arab Emirates (ENC 2026)
  { handle: 'Jushu', nation: 'United Arab Emirates', rating: 70, age: 18 },
  { handle: 'i-Ahmad.', nation: 'United Arab Emirates', rating: 69, age: 19 },
  { handle: 'Zayed_Rikow_!', nation: 'United Arab Emirates', rating: 67, age: 18 },
  { handle: 'A7md.khj', nation: 'United Arab Emirates', rating: 65, age: 19 },

  // Bahrain (ENC 2026)
  { handle: 'ixFSL', nation: 'Bahrain', rating: 69, age: 19 },
  { handle: 'Ritsune', nation: 'Bahrain', rating: 68, age: 18 },
  { handle: 'Alhammadi210', nation: 'Bahrain', rating: 65, age: 19 },

  // Qatar (RLCS MENA)
  { handle: 'MD974', nation: 'Qatar', rating: 68, age: 19 },
  { handle: 'Kadenyy', nation: 'Qatar', rating: 66, age: 18 },
  { handle: 'Hero.', nation: 'Qatar', rating: 65, age: 20 },

  // South Korea (joins Q)
  { handle: 'J1', nation: 'South Korea', rating: 68, age: 19 },
  { handle: 'Tonie', nation: 'South Korea', rating: 66, age: 18 },
  { handle: 'Wa', nation: 'South Korea', rating: 65, age: 19 },

  // Peru (joins Soru)
  { handle: 'Nuqqet', nation: 'Peru', rating: 68, age: 19 },
  { handle: 'B00M', nation: 'Peru', rating: 67, age: 19 },
  { handle: 'Pigeon', nation: 'Peru', rating: 66, age: 18 },
  { handle: 'SSteve', nation: 'Peru', rating: 65, age: 20 },

  // Uruguay (ENC 2026, joins mathz)
  { handle: 'Nott_Tomy', nation: 'Uruguay', rating: 70, age: 18 },
  { handle: 'Nava', nation: 'Uruguay', rating: 68, age: 19 },
  { handle: 'Dez', nation: 'Uruguay', rating: 67, age: 19 },
  { handle: 'Zmiles', nation: 'Uruguay', rating: 66, age: 20 },

  // Thailand (joins peachyy.)
  { handle: 'Jeyer', nation: 'Thailand', rating: 67, age: 19 },
  { handle: 'M3L0DY', nation: 'Thailand', rating: 66, age: 18 },
  { handle: 'Reevo', nation: 'Thailand', rating: 65, age: 19 },
  { handle: 'Kylo', nation: 'Thailand', rating: 64, age: 18 },

  // Colombia (ENC 2026)
  { handle: 'Sertis', nation: 'Colombia', rating: 70, age: 19 },
  { handle: 'Dg Dos', nation: 'Colombia', rating: 68, age: 18 },
];

const NATION_CONF_FALLBACK = {
  'France': 'eu', 'England': 'eu', 'Spain': 'eu', 'Germany': 'eu', 'Netherlands': 'eu',
  'Belgium': 'eu', 'Italy': 'eu', 'Sweden': 'eu', 'Denmark': 'eu', 'Norway': 'eu',
  'Finland': 'eu', 'Poland': 'eu', 'Portugal': 'eu', 'Austria': 'eu', 'Scotland': 'eu',
  'Wales': 'eu', 'Ireland': 'eu', 'Northern Ireland': 'eu', 'Switzerland': 'eu',
  'Czech Republic': 'eu', 'Turkey': 'eu', 'Hungary': 'eu', 'Romania': 'eu',
  'Greece': 'eu', 'Croatia': 'eu', 'Ukraine': 'eu', 'Israel': 'eu', 'Slovakia': 'eu',
  'Bulgaria': 'eu', 'Serbia': 'eu', 'Slovenia': 'eu', 'Estonia': 'eu', 'Latvia': 'eu',
  'Lithuania': 'eu', 'Iceland': 'eu', 'Luxembourg': 'eu', 'Cyprus': 'eu', 'Malta': 'eu', 'Kosovo': 'eu', 'Russia': 'eu',
  'United States': 'na', 'Canada': 'na', 'Mexico': 'na', 'Puerto Rico': 'na',
  'Costa Rica': 'na', 'Dominican Republic': 'na', 'Panama': 'na', 'Guatemala': 'na',
  'Brazil': 'sam', 'Argentina': 'sam', 'Chile': 'sam', 'Colombia': 'sam',
  'Peru': 'sam', 'Uruguay': 'sam', 'Ecuador': 'sam', 'Paraguay': 'sam',
  'Bolivia': 'sam', 'Venezuela': 'sam',
  'Saudi Arabia': 'mena', 'Morocco': 'mena', 'Kuwait': 'mena', 'Egypt': 'mena',
  'United Arab Emirates': 'mena', 'Bahrain': 'mena', 'Qatar': 'mena', 'Oman': 'mena',
  'Jordan': 'mena', 'Lebanon': 'mena', 'Tunisia': 'mena', 'Algeria': 'mena', 'Iraq': 'mena',
  'Japan': 'apac', 'Singapore': 'apac', 'India': 'apac', 'Indonesia': 'apac',
  'Malaysia': 'apac', 'South Korea': 'apac', 'Thailand': 'apac', 'Philippines': 'apac',
  'Vietnam': 'apac', 'Taiwan': 'apac', 'Hong Kong': 'apac', 'China': 'apac', 'Pakistan': 'apac',
  'Australia': 'oce', 'New Zealand': 'oce',
  'South Africa': 'ssa', 'Nigeria': 'ssa', 'Kenya': 'ssa', 'Ghana': 'ssa', 'Reunion': 'ssa',
};

// Official curated European National Team Squads (3 Starters + optional 4th Sub).
// Applied automatically to World Cup / ENC national teams (unless the user coaches that nation and customized their squad).
// Note: Nass stays with Morocco (FIFAe rules); Netherlands uses Joreuz / Oaly / Justuszzz + Jarno (Sub).
const CURATED_NATIONAL_SQUADS = {
  'Austria':        ['Pzy', 'Ivn', 'Dno.', 'Greeen'],
  'Belgium':        ['Atow.', 'Compact', 'Badnezz', 'AztraL'],
  'Czech Republic': ['Lauty', 'Com', 'Dreamy', 'Syracks'],
  'Denmark':        ['TempoH', 'Nico', 'Ronaky', 'Ejby'],
  'England':        ['Archie', 'Eekso', 'Joyo', 'Noly'],
  'Finland':        ['Porsas', 'Aleksiii', 'FNsI', 'Jarkuu'],
  'France':         ['zen', 'Vatira', 'juicy', 'M0nkey M00n'],
  'Germany':        ['Osaft', 'Rezears', 'Catalysm', 'Tox'],
  'Hungary':        ['Bibbaba', 'Meshinn', 'Strutic', 'CokeHUN'],
  'Iceland':        ['EmilVald', 'Nocco', 'Paxole', 'Vaddimah'],
  'Ireland':        ['Maxeew', 'Shallow', 'Khiernan', 'Tom'],
  'Italy':          ['arju', 'Barist', 'Gramma.', 'Dead-Monster'],
  'Malta':          ['Kalistiik', 'Bungy', 'Stqinless', 'Vella'],
  'Netherlands':    ['Joreuz', 'Oaly', 'Justuszzz', 'Jarno'],
  'Norway':         ['Azamil', 'wozyen', 'Jup', 'Bruhkay'],
  'Poland':         ['Oski', 'czudo', 'Vesh', 'Aero'],
  'Portugal':       ['Lazybear', 'Lickse', 'Prozy', 'Xyz45'],
  'Russia':         ['Hxll0.', 'Nerm1k', 'Visber'],
  'Scotland':       ['Icon', 'Khan', 'Ensee.', 'Dayys!'],
  'Spain':          ['stizzy', 'crr', 'AtomiK', 'Dorito'],
  'Sweden':         ['Dasnake', 'Pluto', 'Gylfen', 'Zamberg'],
  'Switzerland':    ['Mihno', 'Nukes', 'Squixxl', 'Dixa'],
  'Turkey':         ['Lorely', 'Baz', 'Fades', 'Cyrax'],
  'Wales':          ['Breezi', 'Creamz', 'Vvuq'],
};

// Ensure Portuguese Prozy exists as a Portugal national pool entry (distinct from Swiss prozy)
const CURATED_EXTRA_NATIONALS = [
  { handle: 'Prozy', nation: 'Portugal', rating: 70, age: 19 },
];

function normKey(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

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

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function assetSearchDirs() {
  return [
    __dirname,
    path.join(__dirname, '..', 'assets'),
    path.join(__dirname, 'assets'),
  ];
}

function resolveAssetPath(filename) {
  if (!filename) return null;
  for (const dir of assetSearchDirs()) {
    const full = path.join(dir, filename);
    try {
      if (fs.existsSync(full)) return full;
    } catch { }
  }
  return null;
}

function readPngDataUri(filename) {
  const full = resolveAssetPath(filename);
  if (!full) return '';
  try {
    const buf = fs.readFileSync(full);
    if (!buf || buf.length < 8) return '';
    return 'data:image/png;base64,' + buf.toString('base64');
  } catch {
    return '';
  }
}

function findLogoOverride(logoFile, teamName) {
  const lf = String(logoFile || '').trim();
  const tn = String(teamName || '').trim();
  for (const ov of LOGO_OVERRIDES) {
    if (lf && lf.toLowerCase() === ov.file.toLowerCase()) return ov;
    if (tn && ov.teamMatch.test(tn)) return ov;
  }
  return null;
}

function getLogoOverridePath(logoFile, teamName) {
  const ov = findLogoOverride(logoFile, teamName);
  if (!ov) return null;
  return resolveAssetPath(ov.asset);
}

let _payloadCache = null;
function buildRendererAssetsPayload(prefs) {
  if (!_payloadCache) {
    const byFile = {};
    const byName = {};
    for (const ov of LOGO_OVERRIDES) {
      const uri = readPngDataUri(ov.asset);
      if (uri) {
        byFile[ov.file] = uri;
        byFile[ov.file.toLowerCase()] = uri;
        byName[ov.label.toLowerCase()] = uri;
      }
    }
    const badges = {
      fifae: readPngDataUri(BADGE_ASSETS.fifae),
      enc: readPngDataUri(BADGE_ASSETS.enc),
      ewc: readPngDataUri(BADGE_ASSETS.ewc),
    };
    const nationSet = new Set(EXPANDED_NATIONAL_PLAYERS.map((p) => p.nation));
    const totalTop32Clubs = TOP32_REGIONS.reduce((s, r) => s + (TOP32_CLUBS[r] || []).length, 0);
    _payloadCache = {
      byFile,
      byName,
      badges,
      stats: {
        logoFixes: Object.keys(byName).length,
        extraPlayers: EXPANDED_NATIONAL_PLAYERS.length,
        extraNations: nationSet.size,
        top32Clubs: totalTop32Clubs,
        top32Regions: TOP32_REGIONS.slice(),
        extraProdigies: EXTRA_PRODIGIES.length,
      },
    };
  }
  const mode = prefs && ['fifae', 'enc', 'flag'].includes(prefs.wcBadgeMode) ? prefs.wcBadgeMode : 'fifae';
  return { ..._payloadCache, wcBadgeMode: mode };
}

function augmentNationalPoolData(npObj) {
  if (!npObj || typeof npObj !== 'object') return npObj;
  if (!Array.isArray(npObj.players)) npObj.players = [];
  if (npObj.__cpExpanded) return npObj;
  npObj.__cpExpanded = true;

  const seen = new Set(npObj.players.map((p) => normKey(p && (p.handle || p.name))));
  for (const entry of EXPANDED_NATIONAL_PLAYERS) {
    const k = normKey(entry.handle);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    npObj.players.push({
      handle: entry.handle,
      nation: entry.nation,
      rating: entry.rating,
    });
  }
  return npObj;
}

function makeExpandedPlayerObj(id, entry, teamId = -1, opts = {}) {
  const name = entry.name || entry.handle;
  const k = normKey(name);
  const cal = STAR_RATING_CALIBRATION[k] || null;
  const h = hashStr(name + ':' + (entry.nation || ''));
  const age = (cal && cal.age) || entry.age || (17 + (h % 6));
  const rating = clamp(Number((cal && cal.rating) || entry.rating || entry.baseStrength) || 66, 50, 92);
  const potBump = age <= 17 ? 10 + (h % 6) : age <= 19 ? 5 + (h % 5) : (h % 3);
  const potential = clamp(Number((cal && cal.potential) || entry.potential) || (rating + potBump), rating, 96);
  const jitter = (shift) => clamp(rating + (((h >>> shift) % 7) - 3), 45, 96);
  const wage = teamId >= 0 ? Math.round((rating >= 85 ? 2600 : rating >= 78 ? 1300 : rating >= 72 ? 700 : 360) + (h % 200)) : 0;
  return {
    id,
    name,
    real: true,
    teamId,
    nation: entry.nation || 'England',
    age,
    peakAge: 22 + (h % 4),
    rating,
    ratingExact: rating,
    potential,
    form: 0,
    morale: 68 + (h % 14),
    wage,
    contractEnds: teamId >= 0 ? (Number(opts.season) || 1) + 1 + (h % 2) : 0,
    followers: Math.round(800 + Math.pow(Math.max(0, rating - 55), 2.25) * 6),
    nationalPool: !!opts.nationalPool,
    cpWorldExpanded: true,
    mech: jitter(3),
    gameSense: jitter(6),
    aerial: jitter(9),
    defense: jitter(12),
    offense: jitter(15),
    clutch: jitter(18),
    goals: 0,
    assists: 0,
    saves: 0,
    shots: 0,
    matches: 0,
    mvp: 0,
    careerGoals: 0,
    careerAssists: 0,
    careerSaves: 0,
    careerMatches: 0,
    careerTitles: 0,
    titles: [],
    retired: false,
    // Fields every Hub player has (beta.38 makePlayer). Without season/career the Hub's
    // end-of-season MVP loop crashes on `season.mvps` and the career can't reach next season.
    isUser: false,
    absence: null,
    moraleStage: 'happy',
    wantsOut: false,
    refusing: false,
    benchedRun: 0,
    contractSeasons: teamId >= 0 ? 2 + (h % 2) : 0, // matches contractEnds (this season counts as 1)
    season: cpEmptyStats(),
    career: cpEmptyStats(),
  };
}

// Same shape as the Hub's emptyStats() (beta.38).
function cpEmptyStats() {
  return { games: 0, goals: 0, assists: 0, saves: 0, shots: 0, mvps: 0, wins: 0, losses: 0 };
}
const CP_STAT_KEYS = Object.keys(cpEmptyStats());

// Repairs saves that already contain add-on players created without the Hub's player fields.
// Only fills what is missing or broken, so Hub-created players are never changed.
function repairPlayerShapesOnState(state) {
  if (!state || !Array.isArray(state.players)) return 0;
  const season = Number(state.season) || 1;
  let fixed = 0;
  for (const p of state.players) {
    if (!p || typeof p !== 'object') continue;
    let touched = false;
    for (const key of ['season', 'career']) {
      const s = p[key];
      if (!s || typeof s !== 'object' || Array.isArray(s)) {
        p[key] = cpEmptyStats();
        touched = true;
        continue;
      }
      for (const k of CP_STAT_KEYS) {
        if (typeof s[k] !== 'number' || !Number.isFinite(s[k])) { s[k] = 0; touched = true; }
      }
    }
    if (typeof p.contractSeasons !== 'number' || !Number.isFinite(p.contractSeasons)) {
      const left = Number(p.contractEnds) - season + 1; // Hub: 1 = expires at the end of this season
      p.contractSeasons = (Number(p.teamId) >= 0) ? Math.min(4, Math.max(1, Number.isFinite(left) ? left : 1)) : 0;
      touched = true;
    }
    const defaults = { isUser: false, absence: null, moraleStage: 'happy', wantsOut: false, refusing: false, benchedRun: 0 };
    for (const [k, v] of Object.entries(defaults)) {
      if (p[k] === undefined) { p[k] = v; touched = true; }
    }
    if (touched) fixed++;
  }
  return fixed;
}

// Reconcile existing saves so expanded players created before photo/rating calibration get real:true + calibrated OVR!
function reconcileExpandedPlayersOnState(state) {
  if (!state || !Array.isArray(state.players) || state.__cpWorldCalVer === 2) return 0;
  let updated = 0;
  const top32TeamIds = new Set((state.teams || []).filter((t) => t && t.cpTop32).map((t) => t.id));
  for (const p of state.players) {
    if (!p || p.isUser) continue;
    const k = normKey(p.name || p.handle);
    const isExpanded = !!(p.cpWorldExpanded || p.cpProdigy || p.nationalPool || top32TeamIds.has(p.teamId));
    if (isExpanded && !p.real) {
      p.real = true;
      updated++;
    }
    const cal = STAR_RATING_CALIBRATION[k];
    if (cal && (isExpanded || k === 'kofyr' || k === 'acronik' || k === 'chippy' || k === 'noahsaki' || k === 'mimillosama')) {
      if ((Number(p.rating) || 0) < cal.rating) {
        p.rating = cal.rating;
        p.ratingExact = cal.rating;
        p.potential = Math.max(Number(p.potential) || 0, cal.potential);
        p.mech = Math.max(Number(p.mech) || 0, cal.rating - 1);
        p.gameSense = Math.max(Number(p.gameSense) || 0, cal.rating - 1);
        p.offense = Math.max(Number(p.offense) || 0, cal.rating);
        p.defense = Math.max(Number(p.defense) || 0, cal.rating - 2);
        p.clutch = Math.max(Number(p.clutch) || 0, cal.rating);
        updated++;
      }
    }
  }
  state.__cpWorldCalVer = 2;
  return updated;
}

// ---------------------------------------------------------------------------
// Player Photos: Bundled Liquipedia Headshots + Vanilla renderer/players Lookup
// Works in Hub UI (Market, Squad, Rivalries, Pro Life) AND Rocket League PFPs!
// ---------------------------------------------------------------------------

let _bundledPhotosCache = null;
function loadBundledPlayerPhotos() {
  if (_bundledPhotosCache) return _bundledPhotosCache;
  const fp = resolveAssetPath('cp_player_photos.json');
  if (!fp) { _bundledPhotosCache = {}; return _bundledPhotosCache; }
  try {
    const raw = JSON.parse(fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, ''));
    _bundledPhotosCache = raw && typeof raw === 'object' ? raw : {};
  } catch {
    _bundledPhotosCache = {};
  }
  return _bundledPhotosCache;
}

let _vanillaPhotoIndex = null;
let _vanillaPhotoDir = '';
function getVanillaPhotoIndex(appRootDir) {
  if (_vanillaPhotoIndex && _vanillaPhotoDir === appRootDir) return _vanillaPhotoIndex;
  const idx = {};
  _vanillaPhotoDir = appRootDir || '';
  if (!appRootDir) { _vanillaPhotoIndex = idx; return idx; }
  const pdir = path.join(appRootDir, 'renderer', 'players');
  try {
    if (!fs.existsSync(pdir)) { _vanillaPhotoIndex = idx; return idx; }
    let focus = {};
    try {
      const ff = path.join(pdir, 'focus.json');
      if (fs.existsSync(ff)) focus = JSON.parse(fs.readFileSync(ff, 'utf8')) || {};
    } catch { }
    for (const f of fs.readdirSync(pdir)) {
      if (!/\.(jpg|jpeg|png|webp)$/i.test(f)) continue;
      const base = f.replace(/\.[^.]+$/, '');
      const k = normKey(base);
      if (!k || idx[k]) continue;
      const fc = focus[f] || focus[base] || {};
      idx[k] = {
        file: f,
        x: Number.isFinite(fc.x) ? fc.x : 50,
        y: Number.isFinite(fc.y) ? fc.y : 26,
      };
    }
  } catch { }
  _vanillaPhotoIndex = idx;
  return idx;
}

function injectPlayerPhotosIntoSnapshot(state, res, appRootDir) {
  if (!state || !res || !Array.isArray(state.players)) return 0;
  if (!res.photoById || typeof res.photoById !== 'object') res.photoById = {};
  const vanillaIdx = getVanillaPhotoIndex(appRootDir);
  const bundled = loadBundledPlayerPhotos();
  let added = 0;
  for (const p of state.players) {
    if (!p || p.id == null || p.isUser || res.photoById[p.id]) continue;
    const k = normKey(p.name || p.handle);
    if (!k) continue;
    if (vanillaIdx[k]) {
      res.photoById[p.id] = vanillaIdx[k];
      added++;
    } else if (bundled[k]) {
      res.photoById[p.id] = { src: 'data:image/jpeg;base64,' + bundled[k], x: 50, y: 28 };
      added++;
    }
  }
  return added;
}

// Writes BOTH our bundled Liquipedia player headshots AND any extra vanilla renderer/players
// headshots (like kofyr.jpg, AcroniK.jpg, GarrettG.jpg) into BakkesMod's RL in-game bot PFP folder!
function exportExpandedBotPhotos({ nativeImage, destDir, srcDir }, log) {
  if (!destDir || !nativeImage || typeof nativeImage.createFromBuffer !== 'function') return 0;
  let written = 0;
  try { fs.mkdirSync(destDir, { recursive: true }); } catch { return 0; }

  // 1. Export all bundled Liquipedia headshots as 128x128 PNG (<key>.png)
  const bundled = loadBundledPlayerPhotos();
  for (const [k, b64] of Object.entries(bundled)) {
    if (!k || !b64) continue;
    const outPath = path.join(destDir, k + '.png');
    try {
      if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200) continue;
      const img = nativeImage.createFromBuffer(Buffer.from(b64, 'base64'));
      if (img && !img.isEmpty()) {
        fs.writeFileSync(outPath, img.resize({ width: 128, height: 128, quality: 'good' }).toPNG());
        written++;
      }
    } catch { }
  }

  // 2. Also export vanilla renderer/players photos for our expanded stars (kofyr, AcroniK, Scrub Killa, GarrettG, etc.)
  if (srcDir && fs.existsSync(srcDir)) {
    const appRoot = path.resolve(srcDir, '..', '..');
    const vanIdx = getVanillaPhotoIndex(appRoot);
    const expandedKeys = new Set();
    for (const p of EXPANDED_NATIONAL_PLAYERS) expandedKeys.add(normKey(p.handle));
    for (const r of TOP32_REGIONS) {
      for (const c of (TOP32_CLUBS[r] || [])) {
        for (const p of (c.players || [])) expandedKeys.add(normKey(p.name));
      }
    }
    for (const p of EXTRA_PRODIGIES) expandedKeys.add(normKey(p.name));
    for (const k of expandedKeys) {
      const hit = vanIdx[k];
      if (!hit || !hit.file) continue;
      const outPath = path.join(destDir, k + '.png');
      const srcPath = path.join(srcDir, hit.file);
      try {
        if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200) continue;
        if (!fs.existsSync(srcPath)) continue;
        const img = nativeImage.createFromPath(srcPath);
        if (img && !img.isEmpty()) {
          const sz = img.getSize();
          const side = Math.max(1, Math.min(sz.width, sz.height));
          const sx = Math.floor((sz.width - side) / 2);
          const sy = Math.floor(Math.max(0, (sz.height - side) * 0.18));
          const png = img.crop({ x: sx, y: sy, width: side, height: side }).resize({ width: 128, height: 128, quality: 'good' }).toPNG();
          fs.writeFileSync(outPath, png);
          written++;
        }
      } catch { }
    }
  }
  if (log && written > 0) log(`exported ${written} expanded pro headshots to BakkesMod RL PFPs`);
  return written;
}

// ---------------------------------------------------------------------------
// STEP B: Top 32 Real Data Augmentation (New Careers + Start Screen Club Picker)
// ---------------------------------------------------------------------------

function augmentRealData(realData) {
  if (!realData || !Array.isArray(realData.regions)) return realData;
  if (realData.__cpTop32Added) return realData;

  const existingClubNames = new Set();
  const existingRosteredPlayers = new Set();
  for (const reg of realData.regions) {
    for (const c of (reg.teams || [])) {
      if (!c) continue;
      existingClubNames.add(normKey(c.name));
      for (const p of (c.players || [])) {
        if (p && p.name) existingRosteredPlayers.add(normKey(p.name));
      }
    }
  }

  const nextRegions = realData.regions.map((reg) => {
    const rid = String(reg.id || '').toLowerCase();
    const extras = TOP32_CLUBS[rid];
    const baseTeams = Array.isArray(reg.teams) ? reg.teams.slice() : [];
    if (!extras || !extras.length || baseTeams.length >= 24) {
      return { ...reg, teams: baseTeams };
    }
    const added = [];
    for (const c of extras) {
      if (baseTeams.length + added.length >= 32) break;
      if (existingClubNames.has(normKey(c.name))) continue;
      if ((c.players || []).some((p) => existingRosteredPlayers.has(normKey(p.name)))) continue;
      existingClubNames.add(normKey(c.name));
      const cleanPlayers = (c.players || []).map((p) => {
        existingRosteredPlayers.add(normKey(p.name));
        const cal = STAR_RATING_CALIBRATION[normKey(p.name)] || null;
        return {
          name: p.name,
          age: (cal && cal.age) || p.age,
          nation: p.nation,
          baseStrength: (cal && cal.rating) || p.rating,
          potential: (cal && cal.potential) || p.potential,
        };
      });
      added.push({
        name: c.name,
        abbrev: c.abbrev,
        seed: baseTeams.length + added.length + 1,
        major: false,
        strength: c.strength,
        logo: c.logo || null,
        coach: null,
        colors: c.colors ? c.colors.slice(0, 2) : ['#2563eb', '#e2e8f0'],
        players: cleanPlayers,
        cpTop32: true,
      });
    }
    return { ...reg, teams: baseTeams.concat(added) };
  });

  // Also append EXTRA_PRODIGIES to realData.freeAgents if present, deduplicated
  let nextFA = Array.isArray(realData.freeAgents) ? realData.freeAgents.slice() : undefined;
  if (nextFA) {
    const faSeen = new Set(existingRosteredPlayers);
    for (const p of nextFA) {
      if (p && (p.name || p.handle)) faSeen.add(normKey(p.name || p.handle));
    }
    for (const pr of EXTRA_PRODIGIES) {
      const k = normKey(pr.name);
      if (faSeen.has(k)) continue;
      faSeen.add(k);
      nextFA.push({ name: pr.name, nation: pr.nation, age: pr.age, baseStrength: pr.rating, potential: pr.potential });
    }
  }

  const out = { ...realData, regions: nextRegions, __cpTop32Added: true };
  if (nextFA) out.freeAgents = nextFA;
  return out;
}

function augmentSnapshotRealTeams(snap) {
  if (!snap || !Array.isArray(snap.realTeams) || !snap.realTeams.length) return snap;
  if (snap.__cpTop32Picker) return snap;
  const seen = new Set(snap.realTeams.map((t) => normKey(t && t.name)));
  const countByRegion = {};
  for (const t of snap.realTeams) {
    if (t && t.region) countByRegion[t.region] = (countByRegion[t.region] || 0) + 1;
  }
  const extraEntries = [];
  for (const rid of TOP32_REGIONS) {
    if ((countByRegion[rid] || 0) >= 24) continue;
    const list = TOP32_CLUBS[rid] || [];
    for (const c of list) {
      if (seen.has(normKey(c.name))) continue;
      seen.add(normKey(c.name));
      extraEntries.push({
        name: c.name,
        logo: c.logo || null,
        strength: c.strength,
        seed: c.seed,
        major: false,
        region: rid,
        regionName: REGION_DISPLAY_NAMES[rid] || rid.toUpperCase(),
        players: (c.players || []).map((p) => p.name),
      });
    }
  }
  if (extraEntries.length) {
    snap.realTeams = snap.realTeams.concat(extraEntries);
  }
  snap.__cpTop32Picker = true;
  return snap;
}

// ---------------------------------------------------------------------------
// Idempotent Save-Safe Injection (Existing Saves + New Saves)
// ---------------------------------------------------------------------------

function ensureExpandedNationsOnState(state) {
  if (!state || !Array.isArray(state.players) || !state.players.length) return 0;

  const existing = new Set();
  const existingByNation = new Set();
  let maxId = 0;
  for (const p of state.players) {
    if (!p) continue;
    if (typeof p.id === 'number' && p.id > maxId) maxId = p.id;
    const k = normKey(p.name || p.handle);
    if (k) {
      existing.add(k);
      if (p.nation) existingByNation.add(p.nation + ':' + k);
    }
  }

  let added = 0;
  if (state.__cpWorldStepA !== EXPANDED_NATIONAL_PLAYERS.length) {
    for (const entry of EXPANDED_NATIONAL_PLAYERS) {
      const k = normKey(entry.handle);
      if (!k || existing.has(k)) continue;
      existing.add(k);
      existingByNation.add(entry.nation + ':' + k);
      maxId += 1;
      state.players.push(makeExpandedPlayerObj(maxId, entry, -1, { nationalPool: true }));
      added += 1;
    }
    state.__cpWorldStepA = EXPANDED_NATIONAL_PLAYERS.length;
  }

  // Ensure curated nation-specific players (e.g. Portuguese Prozy) exist for their nation
  if (state.__cpCuratedNationExtras !== CURATED_EXTRA_NATIONALS.length) {
    for (const entry of CURATED_EXTRA_NATIONALS) {
      const k = normKey(entry.handle);
      if (!k || existingByNation.has(entry.nation + ':' + k)) continue;
      existingByNation.add(entry.nation + ':' + k);
      maxId += 1;
      state.players.push(makeExpandedPlayerObj(maxId, entry, -1, { nationalPool: true }));
      added += 1;
    }
    state.__cpCuratedNationExtras = CURATED_EXTRA_NATIONALS.length;
  }

  if (added > 0 && typeof state.nextId === 'number') {
    state.nextId = Math.max(state.nextId, maxId + 50);
  }
  return added;
}

function resolveCuratedSquadIds(state, nation) {
  const names = CURATED_NATIONAL_SQUADS[nation];
  if (!Array.isArray(names) || !names.length || !state || !Array.isArray(state.players)) return null;
  const byNation = new Map();
  const byAny = new Map();
  for (const p of state.players) {
    if (!p || p.retired) continue;
    const k = normKey(p.name || p.handle);
    if (!k) continue;
    if (p.nation === nation && !byNation.has(k)) byNation.set(k, p);
    if (!byAny.has(k)) byAny.set(k, p);
  }
  const out = [];
  const seen = new Set();
  for (const rawName of names) {
    const k = normKey(rawName);
    const hit = byNation.get(k) || byAny.get(k);
    if (hit && !seen.has(hit.id)) {
      seen.add(hit.id);
      out.push(hit.id);
    }
  }
  return out.length >= 3 ? out : null;
}

function applyCuratedNationalSquadsOnState(state) {
  if (!state || !Array.isArray(state.teams) || !Array.isArray(state.players)) return 0;
  const job = state.intl && state.intl.job;
  const cups = (state.intl && Array.isArray(state.intl.cups)) ? state.intl.cups : [];
  let applied = 0;

  for (const nt of state.teams) {
    if (!nt || !nt.national || !nt.nation) continue;
    const curated = resolveCuratedSquadIds(state, nt.nation);
    if (!curated) continue;
    const isUserCoached = !!(job && job.teamId === nt.id);
    const activeCup = cups.find((c) => c && c.stage !== 'done' && c.field && c.field.some((f) => f && f.teamId === nt.id)) || null;
    if (isUserCoached && activeCup && activeCup.squadByYou) continue;

    // Keep user's Player Career player in their own nation's squad if they belong to this nation
    let finalIds = curated.slice();
    if (state.mode === 'player' && state.userPlayerId != null) {
      const me = state.players.find((p) => p && p.id === state.userPlayerId && !p.retired);
      if (me && me.nation === nt.nation && !finalIds.includes(me.id) && (me.rating || 0) >= 75) {
        finalIds = [me.id, ...finalIds.slice(0, Math.max(2, finalIds.length - 1))];
      }
    }

    nt.playerIds = finalIds.slice();
    nt.lineup = finalIds.slice(0, 3);
    nt.__cpCuratedSquad = true;
    for (const c of cups) {
      if (!c || c.stage === 'done' || !c.squads) continue;
      if (isUserCoached && c.squadByYou) continue;
      const inField = Array.isArray(c.field) && c.field.some((f) => f && f.teamId === nt.id);
      if (inField || c.squads[nt.id]) {
        c.squads[nt.id] = finalIds.slice();
      }
    }
    applied++;
  }
  return applied;
}

function ensureTop32OnState(state) {
  if (!state || !state.real || !Array.isArray(state.teams) || !Array.isArray(state.players)) return { clubs: 0, players: 0 };
  if (state.__cpTop32Ver === 1) return { clubs: 0, players: 0 };

  const existingTeams = new Set();
  const countByReg = {};
  let maxTeamId = 0;
  for (const t of state.teams) {
    if (!t || t.national) continue;
    if (typeof t.id === 'number' && t.id < 80000 && t.id > maxTeamId) maxTeamId = t.id;
    existingTeams.add(normKey(t.name));
    if (t.region) countByReg[t.region] = (countByReg[t.region] || 0) + 1;
  }

  let maxPlayerId = 0;
  const playerByNorm = new Map();
  for (const p of state.players) {
    if (!p) continue;
    if (typeof p.id === 'number' && p.id > maxPlayerId) maxPlayerId = p.id;
    const k = normKey(p.name || p.handle);
    if (k && !playerByNorm.has(k)) playerByNorm.set(k, p);
  }

  let clubsAdded = 0;
  let playersAdded = 0;
  const season = Number(state.season) || 1;

  for (const rid of TOP32_REGIONS) {
    const hasRegion = !state.regions || !state.regions.length || state.regions.some((r) => r && r.id === rid);
    if (!hasRegion) continue;
    if ((countByReg[rid] || 0) >= 24) continue;

    for (const c of (TOP32_CLUBS[rid] || [])) {
      if ((countByReg[rid] || 0) >= 32) break;
      if (existingTeams.has(normKey(c.name))) continue;

      // Ensure zero rostered-player collisions
      const blocked = (c.players || []).some((pl) => {
        const hit = playerByNorm.get(normKey(pl.name));
        return hit && hit.teamId != null && hit.teamId >= 0 && !hit.retired;
      });
      if (blocked) continue;

      maxTeamId += 1;
      const tid = maxTeamId;
      const pids = [];
      for (const pl of (c.players || [])) {
        const k = normKey(pl.name);
        const existingFA = playerByNorm.get(k);
        if (existingFA && (existingFA.teamId == null || existingFA.teamId < 0) && !existingFA.retired) {
          existingFA.teamId = tid;
          if (!existingFA.wage) existingFA.wage = Math.round(400 + (pl.rating - 60) * 28);
          if (!existingFA.contractEnds || existingFA.contractEnds <= season) existingFA.contractEnds = season + 2;
          if (!(Number(existingFA.contractSeasons) >= 1)) existingFA.contractSeasons = existingFA.contractEnds - season + 1;
          pids.push(existingFA.id);
        } else {
          maxPlayerId += 1;
          const npObj = makeExpandedPlayerObj(maxPlayerId, pl, tid, { season });
          state.players.push(npObj);
          playerByNorm.set(k, npObj);
          pids.push(npObj.id);
          playersAdded += 1;
        }
      }
      if (pids.length < 3) continue;

      const h = hashStr(c.name + ':' + rid);
      const isRealEco = state.economy === 'real';
      const budget = isRealEco ? Math.round(180000 + (c.strength - 64) * 22000 + (h % 45000)) : Math.round(900000 + (c.strength - 64) * 140000);
      const wageBudget = Math.round(budget * 0.015);
      const teamObj = {
        id: tid,
        name: c.name,
        region: rid,
        abbrev: c.abbrev,
        logo: c.logo || null,
        colors: c.colors ? c.colors.slice(0, 2) : ['#2563eb', '#e2e8f0'],
        playerIds: pids.slice(),
        lineup: pids.slice(0, 3),
        budget,
        wageBudget,
        followers: Math.round(3500 + (c.strength - 62) * 1800 + (h % 4000)),
        cpTop32: true,
      };
      state.teams.push(teamObj);
      existingTeams.add(normKey(c.name));
      countByReg[rid] = (countByReg[rid] || 0) + 1;
      clubsAdded += 1;
    }
  }

  // Seed young RLCS prodigy free agents (ages 15-18, high upside 82-94)
  for (const pr of EXTRA_PRODIGIES) {
    const k = normKey(pr.name);
    if (!k || playerByNorm.has(k)) continue;
    maxPlayerId += 1;
    const pObj = makeExpandedPlayerObj(maxPlayerId, pr, -1, { season });
    pObj.cpProdigy = true;
    state.players.push(pObj);
    playerByNorm.set(k, pObj);
    playersAdded += 1;
  }

  if (typeof state.nextId === 'number') {
    state.nextId = Math.max(state.nextId, maxTeamId + 50, maxPlayerId + 50);
  }
  state.__cpTop32Ver = 1;
  return { clubs: clubsAdded, players: playersAdded };
}

// ---------------------------------------------------------------------------
// STEP B: Top 32 -> Top 16 Open Qualifier Stage
// ---------------------------------------------------------------------------

function teamStrengthEstimate(engine, state, teamId) {
  const t = (state.teams || []).find((x) => x && x.id === teamId);
  if (!t) return 65;
  if (engine && typeof engine.teamStrength === 'function' && Array.isArray(t.lineup) && t.lineup.length) {
    try {
      const s = engine.teamStrength(state, t.lineup, null);
      if (Number.isFinite(s) && s > 0) return s;
    } catch { }
  }
  const pids = (t.lineup && t.lineup.length ? t.lineup : t.playerIds) || [];
  const ratings = pids.map((pid) => {
    const p = (state.players || []).find((x) => x && x.id === pid);
    return p ? (Number(p.rating) || 65) : 65;
  });
  return ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 65;
}

function simBo5Series(strA, strB, rand) {
  // Realistic RLCS Bo5 game-by-game logistic probability (~0.085 per OVR point)
  const pGameA = 1 / (1 + Math.exp(-(strA - strB) * 0.088));
  let wA = 0, wB = 0;
  while (wA < 3 && wB < 3) {
    if (rand() < pGameA) wA++;
    else wB++;
  }
  return { wA, wB, winner: wA > wB ? 'A' : 'B' };
}

function addSmallQualifierPoints(state, ev, teamId, pts) {
  if (!pts) return;
  if (!state.ranking) state.ranking = {};
  state.ranking[teamId] = (state.ranking[teamId] || 0) + pts;
  if (ev && ev.split != null) {
    if (!state.splitRanking) state.splitRanking = {};
    if (!state.splitRanking[ev.split]) state.splitRanking[ev.split] = {};
    state.splitRanking[ev.split][teamId] = (state.splitRanking[ev.split][teamId] || 0) + pts;
  }
}

function runTop32OpenQualifiers(engine, state) {
  if (!state || !state.real || !Array.isArray(state.events) || !Array.isArray(state.teams)) return 0;

  let ran = 0;
  for (const ev of state.events) {
    if (!ev || ev.kind !== 'open' || ev.stage !== 'groups' || ev.__cpTop32Done) continue;
    const regionId = ev.regionId || state.userRegion;
    if (!regionId) continue;
    const regTeams = state.teams.filter((t) => t && !t.national && t.region === regionId);
    if (regTeams.length < 24) {
      ev.__cpTop32Done = true;
      continue;
    }

    // Never re-seed if any fixture in this Open has already been played
    const evFixtures = (state.fixtures || []).filter((f) => f && f.eventId === ev.id);
    if (evFixtures.some((f) => f.played)) {
      ev.__cpTop32Done = true;
      continue;
    }

    // Rank all regional teams (up to 32) by current RLCS points -> prevRanking -> strength/id
    const rk = state.ranking || {};
    const prevRk = state.prevRanking || {};
    const hasCurPts = regTeams.some((t) => (rk[t.id] || 0) > 0);
    const hasPrevPts = regTeams.some((t) => (prevRk[t.id] || 0) > 0);
    const seeded = regTeams.slice().sort((a, b) => {
      if (hasCurPts) {
        const d = (rk[b.id] || 0) - (rk[a.id] || 0);
        if (d !== 0) return d;
      } else if (hasPrevPts) {
        const d = (prevRk[b.id] || 0) - (prevRk[a.id] || 0);
        if (d !== 0) return d;
      }
      return a.id - b.id;
    }).slice(0, 32);

    const seedOf = new Map();
    seeded.forEach((t, i) => seedOf.set(t.id, i + 1));

    const rand = seededRand(hashStr(`top32:${state.season}:${ev.id}:${regionId}:${seeded.length}`));
    const strCache = new Map();
    const getStr = (id) => {
      if (!strCache.has(id)) {
        let s = teamStrengthEstimate(engine, state, id);
        // Give user's club a slight preparation bump in Qualifier Play-In if seeded #9-#32
        if (id === state.userTeamId) s += 2.2;
        strCache.set(id, s);
      }
      return strCache.get(id);
    };

    const invited = seeded.slice(0, 8);
    const midSeeds = seeded.slice(8, 16);   // #9..#16 -> enter Round 2
    const playIn = seeded.slice(16, 32);    // #17..#32 -> Round 1 Play-In (16 -> 8)

    // Round 1 (Seeds #17-#32 -> 8 winners advance to Top 24; 8 losers finish Top 32)
    const round1 = [];
    const r1Winners = [];
    const elimTop32 = [];
    const pairsR1 = Math.min(8, Math.floor(playIn.length / 2));
    for (let i = 0; i < pairsR1; i++) {
      const tA = playIn[i];
      const tB = playIn[playIn.length - 1 - i];
      const sim = simBo5Series(getStr(tA.id), getStr(tB.id), rand);
      const winT = sim.winner === 'A' ? tA : tB;
      const loseT = sim.winner === 'A' ? tB : tA;
      r1Winners.push(winT);
      elimTop32.push(loseT.id);
      round1.push({
        aId: tA.id, aName: tA.name, aSeed: seedOf.get(tA.id),
        bId: tB.id, bName: tB.name, bSeed: seedOf.get(tB.id),
        wA: sim.wA, wB: sim.wB, winnerId: winT.id,
      });
    }
    // If odd leftover teams (e.g. 24-31 clubs), auto-advance remaining to R2
    if (playIn.length < 16) {
      for (let i = pairsR1; i < playIn.length - pairsR1 && r1Winners.length < 8; i++) {
        r1Winners.push(playIn[i]);
      }
    }

    // Round 2 (Seeds #9-#16 vs 8 Round-1 Winners -> 8 winners qualify for Main Event Top 16!)
    const round2 = [];
    const r2Winners = [];
    const elimTop24 = [];
    const upsets = [];
    for (let i = 0; i < midSeeds.length; i++) {
      const tA = midSeeds[i];
      const tB = r1Winners[r1Winners.length - 1 - i] || null;
      if (!tB) {
        r2Winners.push(tA);
        continue;
      }
      const sim = simBo5Series(getStr(tA.id), getStr(tB.id), rand);
      const winT = sim.winner === 'A' ? tA : tB;
      const loseT = sim.winner === 'A' ? tB : tA;
      r2Winners.push(winT);
      elimTop24.push(loseT.id);
      addSmallQualifierPoints(state, ev, loseT.id, 1);
      const isUpset = winT.id === tB.id;
      if (isUpset) {
        upsets.push({ winner: winT.name, winnerSeed: seedOf.get(winT.id), loser: loseT.name, loserSeed: seedOf.get(loseT.id), score: `${Math.max(sim.wA, sim.wB)}-${Math.min(sim.wA, sim.wB)}` });
      }
      round2.push({
        aId: tA.id, aName: tA.name, aSeed: seedOf.get(tA.id),
        bId: tB.id, bName: tB.name, bSeed: seedOf.get(tB.id),
        wA: sim.wA, wB: sim.wB, winnerId: winT.id, upset: isUpset,
      });
    }

    const qualified16 = invited.map((t) => t.id).concat(r2Winners.map((t) => t.id)).slice(0, 16);
    if (qualified16.length === 16) {
      // Re-seed vanilla Main Event 16-team field, groups (snake 1..16), opening slots & unplayed fixtures
      ev.field = qualified16.slice();
      if (Array.isArray(ev.groups) && ev.groups.length === 2) {
        const gA = [];
        const gB = [];
        for (let i = 0; i < 8; i++) {
          const idxA = i * 2 + (i % 2 === 0 ? 0 : 1);
          const idxB = i * 2 + (i % 2 === 0 ? 1 : 0);
          gA.push(qualified16[idxA]);
          gB.push(qualified16[idxB]);
        }
        ev.groups[0].seeds = gA;
        ev.groups[1].seeds = gB;

        const fxById = new Map((state.fixtures || []).map((f) => [f.id, f]));

        for (const slot of (ev.slots || [])) {
          if (!slot || slot.stage !== 'group') continue;
          if (!slot.a || slot.a.seed == null || !slot.b || slot.b.seed == null) continue;
          const sid = String(slot.id || '');
          const grp = ev.groups.find((g) => g && g.prefix && (sid.startsWith(String(g.prefix) + '-') || sid.startsWith(`E${ev.id}${g.prefix}-`)))
            || (/B-/.test(sid) ? ev.groups[1] : ev.groups[0]);
          const newA = grp && grp.seeds ? grp.seeds[slot.a.seed] : null;
          const newB = grp && grp.seeds ? grp.seeds[slot.b.seed] : null;
          if (newA != null && newB != null) {
            slot.teamA = newA;
            slot.teamB = newB;
            if (slot.fixtureId != null) {
              const fx = fxById.get(slot.fixtureId);
              if (fx && !fx.played) {
                fx.homeId = newA;
                fx.awayId = newB;
              }
            }
          }
        }
      }
    }

    // Build user qualifier status if user's club competed in #9-#32
    let userSummary = null;
    const uSeed = seedOf.get(state.userTeamId);
    if (uSeed != null) {
      if (uSeed <= 8) userSummary = { status: 'invited', seed: uSeed };
      else if (qualified16.includes(state.userTeamId)) userSummary = { status: 'qualified', seed: uSeed };
      else if (elimTop24.includes(state.userTeamId)) userSummary = { status: 'top24', seed: uSeed };
      else userSummary = { status: 'top32', seed: uSeed };
    }

    ev.cpQualifier = {
      regionId,
      totalTeams: seeded.length,
      invited: invited.map((t) => ({ id: t.id, name: t.name, seed: seedOf.get(t.id) })),
      round1,
      round2,
      upsets,
      qualifiedIds: qualified16.slice(),
      elimTop24,
      elimTop32,
      userSummary,
    };

    // Push a crisp News headline summarizing Top 32 Qualifier upsets (for user's region)
    if (regionId === state.userRegion && Array.isArray(state.news)) {
      const headline = upsets.length
        ? `${ev.name} Top 32 Qualifier: ${upsets.slice(0, 2).map((u) => `${u.winner} (#${u.winnerSeed}) upsets ${u.loser}`).join(' & ')} to reach Main Event!`
        : `${ev.name} Top 32 Qualifier complete: top 16 locked for Main Event (${seeded.length} clubs competed).`;
      const body = upsets.length
        ? `From ${seeded.length} ${REGION_DISPLAY_NAMES[regionId] || regionId.toUpperCase()} clubs, 8 Top-Seed Invites were joined by 8 Play-In qualifiers. Biggest shock${upsets.length > 1 ? 's' : ''}: ${upsets.map((u) => `${u.winner} (#${u.winnerSeed}) def. ${u.loser} (#${u.loserSeed}) ${u.score}`).join('; ')}.`
        : `All 8 Top-16 challengers survived the Top 32 Play-In to join the 8 invited seeds in ${ev.name} Main Event.`;
      state.news.unshift({
        id: (state.nextId = (state.nextId || 10000) + 1),
        date: state.currentDate,
        headline,
        body,
        tag: 'RLCS',
        cpTop32: true,
      });
      if (state.news.length > 90) state.news.length = 90;
    }

    ev.__cpTop32Done = true;
    ran += 1;
  }
  return ran;
}

// ---------------------------------------------------------------------------
// National Rankings Expansion (24 -> 64 eligible nations)
// ---------------------------------------------------------------------------

function effRatingSimple(p) {
  if (!p) return 45;
  const r = Number(p.rating) || 45;
  const f = Number(p.form) || 0;
  return clamp(r + f, 1, 99);
}

function buildExpandedNationRanking(state, existingRanking, residencyMod) {
  if (!state || !Array.isArray(state.players)) return existingRanking || [];
  const confLookup = {};
  for (const r of (existingRanking || [])) {
    if (r && r.nation && r.conf) confLookup[r.nation] = r.conf;
  }
  const byNation = new Map();
  for (const p of state.players) {
    if (!p || p.retired || !p.nation) continue;
    let arr = byNation.get(p.nation);
    if (!arr) { arr = []; byNation.set(p.nation, arr); }
    arr.push(p);
  }
  const rows = [];
  for (const [nation, list] of byNation.entries()) {
    if (list.length < 3) continue;
    list.sort((a, b) => effRatingSimple(b) - effRatingSimple(a) || (a.id || 0) - (b.id || 0));
    let sum = 0;
    for (let i = 0; i < 3; i++) sum += list[i] ? effRatingSimple(list[i]) : 45;
    const strength = sum / 3;
    let conf = confLookup[nation] || null;
    if (!conf && residencyMod && typeof residencyMod.regionOfNation === 'function') {
      try { conf = residencyMod.regionOfNation(nation); } catch { }
    }
    if (!conf) conf = NATION_CONF_FALLBACK[nation] || null;
    if (!conf) continue;
    rows.push({
      nation,
      conf,
      strength,
      points: Math.round(strength * 20),
      depth: list.length,
    });
  }
  rows.sort((a, b) => b.strength - a.strength || b.depth - a.depth || a.nation.localeCompare(b.nation));
  return rows.slice(0, 64).map((r, idx) => ({
    nation: r.nation,
    rank: idx + 1,
    points: r.points,
    conf: r.conf,
    depth: r.depth,
  }));
}

function patchScoreBugSpec(spec, opts, prefs) {
  if (!spec || typeof spec !== 'object') return spec;
  const sidePatch = (side, teamObj) => {
    if (!side) return;
    const logoFile = teamObj && teamObj.logo;
    const teamName = (teamObj && teamObj.name) || side.name;
    const overridePath = getLogoOverridePath(logoFile, teamName);
    if (overridePath) {
      side.logoPath = overridePath;
      side.crop = null;
      side.dark = false;
    }
  };
  const state = opts && opts.state;
  const fx = opts && opts.fx;
  const teamById = opts && opts.teamById;
  let leftTeam = null;
  let rightTeam = null;
  if (state && fx && typeof teamById === 'function') {
    leftTeam = teamById(state.userTeamId);
    const oppId = fx.homeId === state.userTeamId ? fx.awayId : fx.homeId;
    rightTeam = teamById(oppId);
  }
  sidePatch(spec.left, leftTeam);
  sidePatch(spec.right, rightTeam);

  const isWc = !!(
    (fx && fx.wcId != null)
    || (leftTeam && leftTeam.national)
    || (rightTeam && rightTeam.national)
  );
  if (isWc && Array.isArray(spec.header) && spec.header.length) {
    const mode = prefs && prefs.wcBadgeMode ? prefs.wcBadgeMode : 'fifae';
    if (mode === 'fifae' && !/FIFAE/i.test(spec.header[0])) {
      spec.header = ['FIFAE WORLD CUP', ...spec.header.slice(1)];
    } else if (mode === 'enc' && !/ENC|NATIONS CUP/i.test(spec.header[0])) {
      spec.header = ['ESPORTS NATIONS CUP', ...spec.header.slice(1)];
    }
  }
  return spec;
}

function ensureAllWorldFeatures(engine, state) {
  if (!state || typeof state !== 'object') return;
  if (Array.isArray(state.players) && state.players.length) {
    ensureExpandedNationsOnState(state);
    ensureTop32OnState(state);
    reconcileExpandedPlayersOnState(state);
    runTop32OpenQualifiers(engine, state);
    applyCuratedNationalSquadsOnState(state);
    repairPlayerShapesOnState(state);
  }
}

function wrapWorldEngine(engine, opts) {
  if (!engine || engine.__cpWorldWrapped) return false;
  engine.__cpWorldWrapped = true;
  const residencyMod = opts && opts.residency ? opts.residency : null;

  // Preserve exact curated starter order (first 3 starters, 4th = sub) for AI-coached curated national teams
  if (typeof engine.nationLineup === 'function' && !engine.nationLineup.__cpCuratedWrap) {
    const origNationLineup = engine.nationLineup;
    engine.nationLineup = function cpCuratedNationLineup(st, team) {
      if (team && team.national && team.nation && CURATED_NATIONAL_SQUADS[team.nation]) {
        const job = st && st.intl && st.intl.job;
        const isUserCoached = !!(job && job.teamId === team.id);
        if (!isUserCoached) {
          const curated = resolveCuratedSquadIds(st, team.nation);
          if (curated && curated.length >= 3) {
            return curated.slice(0, 3);
          }
        }
      }
      return origNationLineup.apply(this, arguments);
    };
    engine.nationLineup.__cpCuratedWrap = true;
  }

  // Repair-only guard on every Hub call that simulates games. After a series the Hub calls
  // nextUserSeries -> settleToday -> simulateFixture directly (no advance/snapshot first), and a
  // player without `season` stats crashes it in attributeGoals ("reading 'assists'").
  for (const fnName of ['nextUserSeries', 'settleToday', 'simulateFixture', 'simulateNextGame', 'applyUserResult', 'forfeitUserSeries']) {
    const orig = engine[fnName];
    if (typeof orig !== 'function' || orig.__cpShapeGuard) continue;
    const guarded = function cpShapeGuard(...args) {
      const st = args[0];
      if (st && Array.isArray(st.players)) repairPlayerShapesOnState(st);
      return orig.apply(this, args);
    };
    guarded.__cpShapeGuard = true;
    engine[fnName] = guarded;
  }

  for (const fnName of ['generateLeague', 'newCareer', 'intlView', 'worldCupView', 'scheduleWorldCup', 'respondCoachOffer', 'advance', 'pcAdvance', 'startNextSeason', 'snapshot']) {
    const orig = engine[fnName];
    if (typeof orig !== 'function') continue;
    engine[fnName] = function cpWorldHook(...args) {
      if (fnName === 'generateLeague' || fnName === 'newCareer') {
        const nextArgs = args.slice();
        if (nextArgs[0] && typeof nextArgs[0] === 'object' && nextArgs[0].real) {
          nextArgs[0] = { ...nextArgs[0], real: augmentRealData(nextArgs[0].real) };
        }
        const res = orig.apply(this, nextArgs);
        ensureAllWorldFeatures(engine, res);
        return res;
      }
      const st = args[0];
      if (st && Array.isArray(st.players)) {
        ensureExpandedNationsOnState(st);
        ensureTop32OnState(st);
        repairPlayerShapesOnState(st);
      }
      const out = orig.apply(this, args);
      if (st && Array.isArray(st.players)) {
        runTop32OpenQualifiers(engine, st);
        applyCuratedNationalSquadsOnState(st);
      }
      if ((fnName === 'intlView' || fnName === 'worldCupView') && out && Array.isArray(out.ranking) && st) {
        const full = buildExpandedNationRanking(st, out.ranking, residencyMod);
        if (full.length > out.ranking.length) {
          out.ranking = full;
        }
      }
      return out;
    };
  }
  return true;
}

module.exports = {
  LOGO_OVERRIDES,
  BADGE_ASSETS,
  EXPANDED_NATIONAL_PLAYERS,
  CURATED_NATIONAL_SQUADS,
  CURATED_EXTRA_NATIONALS,
  TOP32_REGIONS,
  TOP32_CLUBS,
  EXTRA_PRODIGIES,
  normKey,
  resolveAssetPath,
  findLogoOverride,
  getLogoOverridePath,
  buildRendererAssetsPayload,
  augmentNationalPoolData,
  augmentRealData,
  augmentSnapshotRealTeams,
  ensureExpandedNationsOnState,
  resolveCuratedSquadIds,
  applyCuratedNationalSquadsOnState,
  ensureTop32OnState,
  reconcileExpandedPlayersOnState,
  repairPlayerShapesOnState,
  loadBundledPlayerPhotos,
  injectPlayerPhotosIntoSnapshot,
  exportExpandedBotPhotos,
  runTop32OpenQualifiers,
  ensureAllWorldFeatures,
  buildExpandedNationRanking,
  patchScoreBugSpec,
  wrapWorldEngine,
  STAR_RATING_CALIBRATION,
};
