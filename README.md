# RL Career+ (Community Add-on for RL Career Hub)

**RL Career+** is a standalone, non-destructive community add-on for **RL Career Hub (`0.2.0-beta.36–beta.38`)**, supporting **both Manager Career and Player Career** (plus full compatibility with **Kick Off**, **Kickoff Strats**, and **Pro Presets**). It launches alongside your existing install in-memory without modifying `RL Career Hub.exe`, `app.asar`, or breaking your existing saves.

## What's New in v1.3.4

- **Fixed the Career+ HUD staying in the plain RL Career Hub:** After closing or uninstalling RL Career+, matches in the normal RL Career Hub still showed the Career+ scorebug and post-game leaderboard, and the Hub's own score line could be missing. RL Career+ now cleans up BakkesMod when it closes: it stops auto-loading its plugins, switches its broadcast HUD off and turns the Hub's own score line back on. Everything is put back automatically the next time you launch a match from RL Career+.

## What's New in v1.3.3

- **Fixed the next series not opening (game freezes or closes, back to the Hub menu):** In Player Career, the first series after opening the Hub worked, but the next one froze or closed Rocket League before the match could start. RL Career+ left your player name from the previous match in place, so its BakkesMod plugin renamed you at the main menu while BakkesMod was still loading, which blocked it. The name is now cleared before every game launch and set again once the match is running, so you can play series after series. Saves and progress are untouched.

## What's New in v1.3.2

- **Fixed getting stuck after a series (`Cannot read properties of undefined (reading 'assists')`):** After you finish a series, the Hub simulates the rest of the day's matches. World Expansion players missing their season stats crashed that step, so the next series wouldn't start, the scoreboard got stuck, or the day wouldn't advance until you relaunched the app. RL Career+ now repairs those players before every match simulation, so you can play series after series without restarting. Saves and progress are untouched.

## What's New in v1.3.1

- **Fixed "Start Next Season" doing nothing (stuck at the end of a season):** World Expansion players were missing the season/career stats the Hub reads when it picks the season MVP, so the season could never end. New players now get the Hub's full player data, and **existing stuck careers repair themselves automatically** the next time you open them with RL Career+ — just click **Start next season** again. Hub-created players and your progress are untouched.

## What's New in v1.3.0

### 1. RLCS 2026/2027 Animated Broadcast HUD & Post-Game Leaderboard (`rlcareerplus.dll`)
- **144/240 FPS In-Game RLCS Broadcast Top Bar:** Expanding full-club-name wings on kickoff/goals/OT, animated **GOAL!** stinger with light sheen, pulsing crimson **OVERTIME** bar, geometric slashed-zero RLCS digits, live Blue/Orange `(||)` timeout indicators, and series pips — while keeping vanilla's **Tactics** and **Beta.38 Kickoff Strats** overlays intact.
- **Unified Post-Game Broadcast Leaderboard:** Every game (including the final game of a series — no winning-car podium scene) transitions straight into the RLCS 6-player vertical stats board with animated Blue-vs-Orange tug-of-war bars, Rocket League 3-pointed MVP Crown, and Enemy AI 60s Tactical Timeouts (`F8` to skip).
- **RLCS Victory Music:** Plays authentic match/major victory tracks between games and after tournament wins.

### 2. World Expansion Pack + Esports World Cup (Riyadh) + 24 Curated European National Squads
- **Top 32 Regional Open Qualifiers:** Added **+64 real RLCS 2027 Kick-Off clubs** across **EU, NA, SAM & MENA** (32 clubs/region with Top 8 Direct + #9–#32 Play-In) plus **+52 young prodigy free agents** and **Liquipedia club logos & pro headshots**.
- **Esports World Cup (EWC · Riyadh · Aug 14–17):** Full 16-club global invitational (GSL Double-Elim Groups + Bo7 Playoffs + $1,000,000 prize pool + EWC Champion title + LAN crowd).
- **FIFAe / ENC World Cup Overhaul:** Switchable **FIFAe World Cup** / **Esports Nations Cup (ENC)** crests, **59+ eligible nations**, and **24 curated European national team squads** with exact 3-man starting lineups + official subs.

### 3. Beta.37 / Beta.38 Compatibility & Critical Bug Fixes
- **Fixed Match-Load Freeze (Game Loading Freeze):** Eliminated heavy game-thread `GObjects` scans & `UpdatePRIData` spam in `rlcareerplus.dll` (now uses `VirtualQuery` + single-pass integer `FName` lookup) and reused offscreen Electron capture windows during sprite export.
- **Fixed Black & Grey Team Colors:** Automatically detects and restores broken/carried-over black or grey team colors in offline career matches back to clean Blue vs Orange via `TeamWrapper::SetDefaultColors()`.
- **Full Beta.37 / Beta.38 Support:** Preserves **Kickoff Strats** (`kickoff-*.png`), isolates **Kick Off** quick-matches from career systems, adds Dark Esports styling for the new 3-tile menu, Kick Off lobby, Kickoff Strat training tabs & callout replies, fixes `rlbot_match.json` Chemistry Relay path handling, and updates **Italiano (`it-IT`)** to **5,815** strings.

## What's New in v1.2.1

- **Real In-Match Teammate Chemistry (Live RLBot + Sims):**
  - **Live Bot & Sim Rating Scaling (`-2` to `+4` Match OVR):** High chemistry sharpens teammate AI reaction speed, hesitation, and sim strength (teammates only, never alters displayed OVR or transfer value).
  - **Real-Time RLBot Chemistry Relay (`chem_relay.py`):** Automatically wraps `68+` chem teammate bots (Nexto, Ripple, and BotPack) with zero vanilla file edits — unlocking **Anti-Chase & Dribble Space (`68+`)**, **Wing-to-Mid Passing Assist (`78+` / Elite `90+`)**, and **Big Boost Pad Sharing (`85+`)**.
  - **Rebalanced Match-Driven Progression:** Chemistry grows naturally from winning & assisting in live matches (`+1–2`/series), nerfed weekly 2s hangouts (`+3–5`), nerfed 6Mans/2v2 gains, passive tick capped at `70`, and unfamiliar new-club teammates start at `38`.
- **Cross-Region Transfer Offers Fix:** Fixed Player Career intercontinental offers writing to the wrong state key, status (`open` → `pending`), swapped `playerValue` args, missing buyer budget check, actionable `career_offer` inbox letter, day-by-day `Advance` stepping, and AI contract length — with automatic save migration for existing v1.2.0 saves.

## What's New in v1.2

### 1. Pro Life Hub (Massive Player Career Expansion — 5 New Systems!)
- **Playable (Live RLBot) OR Simmable Off-Pitch Modes:**
  - **RL6Mans · Rank S (3v3 Bo5):** Drafted pro lobby with Shuffle button, official-style Blue vs Orange RL6Mans Shield icons, real pro bot titles, custom scorebug, and full between-game / post-series box score leaderboards.
  - **Feer 1v1 Showmatch (Bo5 / Bo7):** Challenge top RLCS 1v1 stars & personal rivals live in Rocket League with national flags, prize purses, Rival H2H tracking, and `+25%` live-played bonus rewards.
  - **Pro 2v2 Showmatch (Bo5):** Pick your teammate & opponent duo with **diagonal split half-flags** for mixed-nationality duos (e.g., France + Germany) across the loading curtain, in-game scorebug, and Full-Time leaderboard.
  - **Go Live (Twitch / YouTube):** Stream ranked 2s & replay reviews for brand growth and cash; automatically locks off-pitch matches during active 3v3 RLCS Opens, Majors, Worlds, and FIFAe events.
- **Personal Gear & Lifestyle Shop:** Balanced for both Real and Legacy economies across 4 categories (PC & Rig, Stream & Brand, Mental & Recovery, and multi-season Luxury Milestones up to the Youth Esports & Charity Foundation).
- **Teammate Chemistry, Weekly 2s Hangouts & Pro Recruiting:** Build chemistry to unlock Duo Synergy, pitch friends from other orgs to management, and trigger ShiftRLCS transfer rumors.
- **Post-Match Press Conferences:** Balanced Humble, Cocky / Villain Arc, and Team-First responses after big series and rivalry matches.
- **Live RLCS GOAT Leaderboard & Trophy Room:** Ranks all 37+ RLCS legends (Turbopolsa, M0nkey M00n, BeastMode, Daniel, Atomic, dralii, zen, Rw9, and more) merged dynamically with every active pro in your save.

### 2. Intercontinental Transfers (Both Modes!)
- Foreign-region clubs (`EU ↔ NA ↔ MENA ↔ SAM`) can now submit official cross-region transfer offers for you in **Player Career**, and AI clubs execute background intercontinental signings in **both Player Career and Manager Career** (toggleable in **Career+**).

### 3. Full Italian Localization (`Italiano` 🇮🇹)
- Adds **Italiano (`it-IT`)** with the Italian flag to **Menu → Language** — translating all **5,749** base Beta.36 strings (dates, ordinals, country names, chats, emails, social posts, match commentary) **plus** all custom **RL Career+** tabs (`Vita Pro`, `Staff del Club`, `Centro Controllo RL Career+`, Crowd Audio, and notifications).

### 4. 4-Slider Crowd Audio Mixer + 1v1 & 2v2 World Championship LAN Crowds
- Added independent **Master**, **Goal & Shot**, **Save & Epic Save**, and **Ultras Kickoff** volume sliders with an ear-safe perceptual gain curve (default Master `45%`), accessible in **both Career+ and Setup** without jumping scroll position.
- Enabled full LAN Arena crowd pops for **RLCS 1v1 World Championship** and **RLCS 2v2 World Championship** (while keeping online 1v1/2v2 Opens silent in `LAN Only` mode).

### 5. UI, Profile & Stability Polish
- **Broadcast Notifications Overhaul:** Clamped bottom-right toast stack (never goes off-screen).
- **Tidy 2-Column Career+ Control Center:** Balanced masonry layout with zero blank gaps.
- **Beta.36 Player Career Fixes:** Fixed clickable top-left profile badge & player stat modals after side-matches, fixed bot RLCS titles on drafted blue teammates, fixed zombie process cleanup & Beta Gate attach timeout, and preserved safe RLBot launches.

---

## Included from v1.1

### 1. Full Club Staff Rework (7 Roles × 3 Tiers + 70 IRL RLCS Coaches)
- **Master/Detail Club Staff Tab:** Hire and upgrade across 7 specialized roles (**Scout**, **Mental Coach**, **Media Trainer**, **Assistant Coach**, **Engineer**, **Physiotherapist**, **Youth Development Coach**) in **Bad / Mid / Best** tiers with realistic signing fees and weekly wages.
- **Scouts (Up to 3 Slots):** Brand-new careers start with **0 scouts** (attempting to scout prompts you to hire one). Distinct speed & potential-accuracy bands (`8–10d ±3` / `6–7d ±2` / `3–5d ±1`).
- **Assistant Coach & Auto-Train:** Features **70 real RLCS coaches** pulled from game data, cuts training cooldown (`-1 / -2 / -3 days`), boosts training gains (`+5% / +10% / +15%`), and **exclusively unlocks Auto-Train at Best tier**.
- **Engineer & Monthly HQ Rent/Maintenance:** Cuts facility upgrade costs & monthly HQ rent/maintenance (`-10% / -20% / -30%`). Missing monthly rent triggers a **3-strike eviction** back to Tier 0 + a **6-month lease ban** (with manual overdue payment in Facilities / Finances / Engineer panel).
- **Mental Coach, Media Trainer, Physiotherapist & Youth Dev Coach:** Real gameplay hooks for ego/morale/chat protection, sponsor & media income/follower boosts, injury prevention & faster recovery, and youth potential boosts (`+1 / +2 / +3`) + veteran decay protection (`-50%`).

### 2. Y (Socials) Overhaul — Highlights, Rivalries, Polls & Budget-Aware Leaks
- **Tournament Highlights (`⚡ Highlights`):** Post-match broadcast highlight cards (for both your played/simmed matches AND AI-vs-AI Majors/Worlds/FIFAe matches), plus optional local `.mp4`/`.webm` highlight support.
- **Interactive Banter & Club Rivalries:** **🔥 Clapback**, **😂 Ratio**, **🤝 Respect**, **✍️ Custom Reply**, and **Club Call Outs** with 260+ unique no-repeat RLCS Twitter lines, Twitter/X-style indented thread replies, and live Club Rivalry heat bars.
- **Pre-Match Fan Polls & Pull Receipts (`📸`):** Vote in matchday polls and pull quoted receipts on doubters after beating them.
- **Shift RLCS Insider & Budget-Aware Transfer Leaks (`👀 Leaks`):** React to rumors with **Drop Eyes** or **Fake News** — AND if you tweet about buying/signing a player (e.g. *"WE ARE BUYING ZEN"*), **Shift RLCS Insider** checks your real club budget vs. the player's actual transfer value and either roasts you for not having the money or drops a blockbuster leak confirming your warchest!

### 3. Live LAN Crowd Pops & Arena Audio (`rlcareer_crowd.dll`)
- **Real-Time Rocket League Crowd Pops:** Automatically triggers arena crowd roars on **Goals**, **Saves**, **Epic Saves**, **Overtime / Last-10s Eruptions**, and **Full-Time** inside Rocket League matches via our offline-only BakkesMod plugin (`rlcareer_crowd.dll`, auto-deployed).
- **Authentic LAN Eligibility:** Silent in online **Opens / Regional Qualifiers**, activates in **Major Playoffs**, **World Championship**, **FIFAe World Cup**, and other **LAN Cups/Tournaments** (or switch to **Always On** / **Off** anytime).
- **Ultras Kickoff Walkout & Controls:** Optional European-LAN-style bass-drum & clap kickoff buildup, volume slider, and instant sound test buttons inside the **Career+** tab.

### 4. 1:1 Rocket League Garage Tag Selector & Core v1.0 Features
- **1:1 Rocket League Tag Selector:** Authentic dark-navy RL Garage title picker with crisp white selection bar, hover live preview, RLCS Blue Glow, and World Cup Gold Glow.
- **Custom RLCS Cinematic Intro**, **22 Rotating Standard RL Arenas**, **Dark Esports Theme**, **Epic Games Scoreboard & Inventory Fix**, **Career Name on Scoreboard (`rlcareerplus.dll`)**, **Club & Squad Editor**, **5 Y Themes + Pronouns**, and **Match-Mode GPU Performance Optimizations**.

---

## Install (Players)

1. Download **`RL Career Hub - Career+.exe`** from the **[Releases](../../releases)** page.
2. Double-click **`RL Career Hub - Career+.exe`** from anywhere (Desktop, Downloads, etc. — it automatically locates your `RL Career Hub.exe` install and prompts a file picker only if installed in a custom path).
3. Click **Yes** on the Windows UAC prompt (and **More info -> Run anyway** if SmartScreen appears on first run).

- **Existing saves:** Fully compatible — your saves stay untouched.
- **Other add-ons:** Compatible with **RL Career Pro Presets v1.0** (zero hook/file overlap — Pro Presets only modifies `start_match.py` for bot presets). Not tested with other standalone launcher `.exe` add-ons.
- **Uninstall / Vanilla:** Simply open the normal **RL Career Hub** shortcut anytime. To delete cached Career+ files, remove `%LOCALAPPDATA%\RLCareerPlus` and `%APPDATA%\bakkesmod\bakkesmod\plugins\rlcareerplus.dll` / `rlcareer_crowd.dll`.

---

## Transparency & Security Notes

- **Why Administrator elevation (`app.manifest`)?** Many Epic Games Launcher / BakkesMod setups run elevated; requesting elevation prevents Windows `Access Denied` errors when Career Hub closes Epic's initial Rocket League process or loads BakkesMod plugins.
- **What do the BakkesMod plugins do?**
  - **`rlcareerplus.dll`** ([src/rlcareerplus.cpp](./src/rlcareerplus.cpp)): Offline-only (`!IsInOnlineGame()`). Reads `%APPDATA%\bakkesmod\bakkesmod\data\rlcareermode\career_name.txt`, calls `PriWrapper::eventSetPlayerName()`, and sets `ABOVE_NORMAL_PRIORITY_CLASS` on `RocketLeague.exe`.
  - **`rlcareer_crowd.dll`** ([src/rlcareer_crowd.cpp](./src/rlcareer_crowd.cpp)): Offline-only (`!IsInOnlineGame()`). Hooks Rocket League goal, save, epic save, kickoff, and match-end events using official BakkesMod SDK wrappers (`pluginsdk.lib`, zero memory offsets) and writes JSON event pings to `%APPDATA%\bakkesmod\bakkesmod\data\rlcareermode\crowd_event.json` so the Hub plays LAN crowd audio.

---

## Build From Source

Requirements: Windows 10/11 x64, Node.js, Visual Studio 2022 Build Tools (C++ x64), BakkesMod SDK (`%APPDATA%\bakkesmod\bakkesmod\bakkesmodsdk`), and `.NET Framework 4.x` (`csc.exe`, built into Windows). Place `intro.webm` (from the Release assets, or your own `.webm`) in the repo folder, then run:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

This compiles `rlcareerplus.dll` and `rlcareer_crowd.dll`, validates all JS modules, runs `test_addon.js` + `test_staff.js` + `test_player_career.js`, and outputs `RL Career Hub - Career+.exe`.

---

Tested on **RL Career Hub `0.2.0-beta.35/36`** (Manager Career & Player Career).
