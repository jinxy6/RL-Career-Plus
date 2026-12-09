(function () {
  'use strict';
  if (typeof window !== 'undefined' && window.__cpAddonIt) return;
  if (typeof window !== 'undefined') window.__cpAddonIt = true;

  function isItalian() {
    if (typeof window !== 'undefined') {
      if (window.I18N && typeof window.I18N.getLanguage === 'function') {
        return window.I18N.getLanguage() === 'it';
      }
      if (typeof S !== 'undefined' && S && S.lang === 'it') return true;
    }
    return false;
  }

  // Exact full-string dictionary (trimmed key -> Italian)
  const EXACT = {
    // --- Topbar & Global ---
    'Pro Life': 'Vita Pro',
    'PRO LIFE': 'VITA PRO',
    'PRO LIFE HUB': 'HUB VITA PRO',
    'Pro Life Hub': 'Hub Vita Pro',
    'PLAYER CAREER+': 'CARRIERA GIOCATORE+',
    'Player Career': 'Carriera Giocatore',
    'Manager Career': 'Carriera Manager',
    'Wallet': 'Portafoglio',
    'Rating': 'Valutazione',
    'Potential': 'Potenziale',
    'Morale': 'Morale',
    'Form': 'Forma',
    'Age': 'Età',
    'Followers': 'Follower',
    'Trust': 'Fiducia',
    'Close': 'Chiudi',
    'Close ×': 'Chiudi ×',
    'Skip': 'Salta',
    'Set': 'Imposta',
    'Default': 'Predefinito',
    'Reset Defaults': 'Ripristina predefiniti',
    '← Home': '← Home',

    // --- Start Screen Doors & CTAs ---
    'START CAREER': 'INIZIA CARRIERA',
    'CONTINUE': 'CONTINUA',
    'OPEN EDITOR': 'APRI EDITOR',
    'TAKE CHARGE': 'PRENDI IL COMANDO',
    'EARN YOUR SPOT': 'GUADAGNATI IL POSTO',
    'NEW SEASON': 'NUOVA STAGIONE',
    'CUSTOM ROSTERS': 'ROSTER PERSONALIZZATI',
    'COACH & GM': 'COACH E GM',
    'PRO PLAYER': 'GIOCATORE PRO',
    '▶ Watch Intro': '▶ Guarda Intro',
    'BUILD YOUR STORY · BE THE NEXT LEGEND': 'COSTRUISCI LA TUA STORIA · DIVENTA LA PROSSIMA LEGGENDA',

    // --- Career+ Control Center ---
    'RL Career+ Control Center': 'Centro Controllo RL Career+',
    'All Controls': 'Tutti i controlli',
    'Automation': 'Automazione',
    'Notifications': 'Notifiche',
    'Visuals & Theme': 'Grafica e Tema',
    'My Player & Titles': 'Giocatore e Titoli',
    'Club & Squad': 'Club e Rosa',
    'Training & Automation': 'Allenamento e Automazione',
    'Training & Auto-Train': 'Allenamento e Auto-Train',
    'Enable': 'Attiva',
    'Disable': 'Disattiva',
    'Auto-Train on Advance & Sim': 'Auto-Allenamento su Avanza e Simula',
    'Automatically runs queued weekly training sessions when days pass.': 'Esegue automaticamente le sessioni settimanali di allenamento quando passano i giorni.',
    'Smart Auto-Fill Slots': 'Riempimento automatico slot',
    'Automatically assigns best eligible squad players into empty slots.': 'Assegna automaticamente i migliori giocatori idonei della rosa negli slot vuoti.',
    'Skip Players at Potential Peak': 'Salta giocatori al potenziale massimo',
    'Prevents wasted slots on players who already hit max potential.': 'Evita di sprecare slot su giocatori che hanno già raggiunto il potenziale massimo.',
    'Ready on next advance/sim': 'Pronto al prossimo avanzamento/sim',
    'Status:': 'Stato:',
    'Sessions auto-run:': 'Sessioni automatiche:',
    'Last notice:': 'Ultimo avviso:',
    'Training speed, effectiveness & Auto-Train are now managed by your': 'Velocità, efficacia e Auto-Allenamento ora sono gestiti dal tuo',
    'in the Staff tab.': 'nella scheda Staff.',
    'Open Assistant Coach': 'Apri Vice Allenatore',
    'Open Career+ Tab': 'Apri scheda Career+',
    'Notifications & Popups': 'Notifiche e Popup',
    'All On': 'Attiva tutto',
    'Mute All': 'Silenzia tutto',
    'Inbox Mail Popups': 'Popup email in arrivo',
    'Show toast alerts when new unread emails arrive.': 'Mostra notifiche quando arrivano nuove email non lette.',
    'Player Chat Popups': 'Popup chat giocatori',
    'Show toast alerts when squad players send a new chat message.': 'Mostra notifiche quando i giocatori della rosa inviano un nuovo messaggio.',
    'Betting Result Popups': 'Popup risultati scommesse',
    'Show won/void/lost payout notifications.': 'Mostra notifiche per scommesse vinte, annullate o perse.',
    'Auto-Train & Peak Popups': 'Popup Auto-Train e Picco',
    'Show auto-training completion & max potential notices.': 'Mostra gli avvisi di completamento allenamento e potenziale massimo.',
    'Popups Only During Season Sim': 'Popup solo durante simulazione stagione',
    'Suppress popups on day-by-day play and only pop while simming.': 'Nasconde i popup giorno per giorno e li mostra solo durante la simulazione.',
    'Visuals & Interface': 'Grafica e Interfaccia',
    'UI Theme & Social Pronouns': 'Tema UI e Pronomi Social',
    'Career+ Dark UI': 'Tema Scuro Career+',
    'Default Beta UI': 'Tema Beta predefinito',
    'He / Him': 'Lui / Egli',
    'She / Her': 'Lei / Ella',
    'Y Feed Accent Palette': 'Palette Colori Feed Y',
    'Dim Slate': 'Ardesia Scura',
    'Midnight Neon': 'Neon Mezzanotte',
    'Royal Violet': 'Viola Reale',
    'Esports Emerald': 'Smeraldo Esports',
    'Championship Gold': 'Oro Campionato',
    'Overlays & Effects': 'Overlay ed Effetti',
    'Play RLCS Launch Intro': 'Video intro RLCS all\'avvio',
    'Play the RLCS Majors & Worlds highlight reel when launching RL Career+.': 'Riproduce il video highlight di Major e Mondiali RLCS all\'avvio di RL Career+.',
    'Rotating Stadium Wallpapers': 'Sfondi stadio a rotazione',
    'Show blurred Rocket League stadium backdrops behind menus.': 'Mostra sfondi sfocati degli stadi di Rocket League dietro i menu.',
    'Tier Card Shimmer Animations': 'Animazioni luccichio carte',
    'Animate silver, gold, and 90+ elite training slot borders & glints.': 'Anima i bordi argento, oro ed élite 90+ negli slot di allenamento.',
    'Training Quick-Bar': 'Barra rapida allenamento',
    'Show the compact RL Career+ quick-toggle strip inside Training.': 'Mostra la barra compatta RL Career+ nella schermata Allenamento.',
    'Fix Black / Missing In-Game Titles': 'Correggi titoli neri/mancanti in gioco',
    'Uses guaranteed-glowing RLCS & Gold TitleIds and fills elder pro title text so titles never render black or invisible in Rocket League.': 'Usa TitleId RLCS e Oro garantiti e compila i testi dei pro così i titoli non appaiono mai neri o invisibili in Rocket League.',
    'Intercontinental Transfers (EU ↔ NA ↔ MENA ↔ SAM)': 'Trasferimenti Intercontinentali (EU ↔ NA ↔ MENA ↔ SAM)',
    'Allows clubs from other regions to make offers for you (Player Career) and execute cross-region AI signings during transfer windows in both modes.': 'Permette ai club di altre regioni di farti offerte (Carriera Giocatore) e ai club IA di fare acquisti intercontinentali in entrambe le modalità.',
    'International World Cup': 'Coppa del Mondo Internazionale',
    'Flags Only': 'Solo Bandiere',
    'Show Qualifying Round ▼': 'Mostra Qualificazioni ▼',
    'Hide Bracket ▲': 'Nascondi Tabellone ▲',
    'Upset': 'Sorpresa',
    'My Player & In-Game Title': 'Il mio giocatore e Titolo in gioco',
    'Club & Squad Editor': 'Editor Club e Rosa',
    'Player Stats Editor': 'Editor Statistiche Giocatore',
    'Squad Player Editor': 'Editor Giocatori Rosa',
    'Max POT 99': 'POT Max 99',
    '100 Morale': 'Morale 100',
    'Apply Player Edit': 'Applica modifiche',
    'No squad players found.': 'Nessun giocatore in rosa trovato.',
    'In-Game Career Title': 'Titolo Carriera in gioco',
    'In-Game Title Preview': 'Anteprima Titolo in gioco',
    'In-Game Title & Live Preview': 'Titolo in gioco e Anteprima live',
    'In-Game Title': 'Titolo in gioco',
    'Earned in Career': 'Ottenuti in Carriera',
    'Compete in or win RLCS Opens, Majors, Worlds, or the World Cup to unlock titles.': 'Partecipa o vinci Open RLCS, Major, Mondiali o Coppa del Mondo per sbloccare i titoli.',
    'Auto (Highest Earned)': 'Auto (Più alto ottenuto)',
    'AUTO (HIGHEST EARNED)': 'AUTO (PIÙ ALTO OTTENUTO)',
    'NO TITLE EARNED YET': 'NESSUN TITOLO SBLOCCATO',
    'SCORE': 'PUNTI',
    'GOALS': 'GOL',
    'ASSISTS': 'ASSIST',
    'SAVES': 'PARATE',
    'SHOTS': 'TIRI',
    'PING': 'PING',
    'Sim full series': 'Simula serie intera',
    'No live odds posted today': 'Nessuna quota live oggi',
    'Advance to matchdays to unlock live odds': 'Avanza ai giorni di partita per sbloccare le quote live',
    'Press & Sponsors': 'Stampa e Sponsor',
    'Media & Press Desk': 'Ufficio Stampa e Media',
    'Sponsor deals & player promos appear here': 'Gli accordi sponsor e le promo compaiono qui',
    'Pronouns': 'Pronomi',
    'Career+ Themes': 'Temi Career+',
    'Your Pronouns (Posts)': 'I tuoi pronomi (Post)',
    'Use he, him, his in Socials & Y tweets.': 'Usa pronomi maschili nei post social e su Y.',
    'Use she, her, hers in Socials & Y tweets.': 'Usa pronomi femminili nei post social e su Y.',
    'Load a Manager Career save to configure Auto-Training, Notifications, Visuals and Career Mods.': 'Carica un salvataggio Carriera Manager per configurare Auto-Allenamento, Notifiche, Grafica e Mod.',

    // --- LAN Crowd Pops ---
    '🏟️ LAN Crowd Pops & Arena Audio': '🏟️ Boato Pubblico LAN e Audio Arena',
    'Plays live crowd pops on Goals, Saves & Epic Saves inside Rocket League during': 'Riproduce il boato del pubblico su Gol, Parate e Parate Epiche in Rocket League durante',
    'Major Playoffs, Worlds, FIFAe World Cup & LAN Cups': 'Playoff Major, Mondiali, FIFAe World Cup e Coppe LAN',
    'Major Playoffs, 3v3 / 2v2 / 1v1 Worlds, FIFAe World Cup & LAN Cups': 'Playoff Major, Mondiali 3v3 / 2v2 / 1v1, FIFAe World Cup e Coppe LAN',
    '(silent in Online Opens).': '(silenzioso negli Open online).',
    '· BakkesMod plugin ready': '· Plugin BakkesMod pronto',
    '· BakkesMod plugin pending': '· Plugin BakkesMod in attesa',
    'LAN Only (Playoffs/Worlds/FIFAe)': 'Solo LAN (Playoff/Mondiali/FIFAe)',
    'Always On (All Matches)': 'Sempre attivo (Tutte le partite)',
    'Off': 'Spento',
    '🥁 Ultras Kickoff: ON': '🥁 Coro Ultras Kickoff: ON',
    '🥁 Ultras Kickoff: OFF': '🥁 Coro Ultras Kickoff: OFF',
    '🛡️ Save Pops: ON': '🛡️ Boato Parate: ON',
    '🛡️ Save Pops: OFF': '🛡️ Boato Parate: OFF',
    'Volume': 'Volume',
    '🔊 Master Crowd Volume': '🔊 Volume Generale Pubblico',
    '⚽ Goal & Shot Crowd': '⚽ Pubblico Gol e Tiri',
    '🛡️ Save & Epic Save Crowd': '🛡️ Pubblico Parate',
    '🥁 Ultras Kickoff Volume': '🥁 Volume Coro Ultras',
    '⚽ Test Goal Pop': '⚽ Test Boato Gol',
    '🔥 Test OT Eruption': '🔥 Test Boato OT',
    '🛡️ Test Epic Save': '🛡️ Test Parata Epica',
    '🥁 Test Ultras Walkout': '🥁 Test Coro Ultras',

    // --- Pro Life Tab ---
    'Play live RL6Mans & Feer 1v1s with real pro bots, upgrade your setup, build chemistry & chase #1 GOAT.': 'Gioca live RL6Mans e Feer 1v1 contro veri pro bot, potenzia il setup, crea intesa e scala la classifica GOAT.',
    'Load a Player Career save to access RL6Mans, Feer 1v1s, Gear Shop, Chemistry, Press Room, and GOAT Legacy.': 'Carica una Carriera Giocatore per accedere a RL6Mans, Feer 1v1, Negozio Gear, Intesa, Sala Stampa ed Eredità GOAT.',
    '🛍️ Gear & Lifestyle Shop': '🛍️ Negozio Gear e Stile',
    '🎙️ Press Room': '🎙️ Sala Stampa',
    'All Gear': 'Tutto il Gear',
    '🖥️ PC & Rig': '🖥️ PC e Periferiche',
    '🎙️ Stream & Brand': '🎙️ Stream e Brand',
    '🧠 Mental & Recovery': '🧠 Mentale e Recupero',
    '🏆 Luxury Milestones': '🏆 Traguardi Lusso',
    'Active Perks:': 'Bonus attivi:',
    'Tilt Shield ON': 'Scudo Tilt ATTIVO',
    'OWNED': 'POSSEDUTO',
    'MILESTONE': 'TRAGUARDO',
    'Owned ✓': 'Posseduto ✓',
    'Buy Now': 'Acquista',
    'Need Cash': 'Fondi insuff.',

    // Shop Catalog Items (Names, Perks & Descriptions)
    '240Hz Monitor & Pro Controller': 'Monitor 240Hz e Controller Pro',
    '+6% Drill & 6-Mans XP': '+6% XP Esercizi e 6-Mans',
    'Low-latency 240Hz panel and overclocked tournament controller. Great Season 1 starter upgrade.': 'Pannello 240Hz a bassa latenza e controller da torneo overclockato. Ottimo primo upgrade per la Stagione 1.',
    '480Hz Esports Rig & Hall-Effect Pad': 'PC Esports 480Hz e Pad Hall-Effect',
    '+12% Drill & 6-Mans XP · +1 Weekly Morale': '+12% XP Esercizi e 6-Mans · +1 Morale settimanale',
    'Zero-drift hall-effect sticks and a 480Hz OLED setup tuned for RLCS mechanics.': 'Stick hall-effect senza drift e setup OLED 480Hz calibrato per le meccaniche RLCS.',
    'LAN-Spec Dual-PC Bootcamp Studio': 'Studio Bootcamp Dual-PC da LAN',
    '+18% Drill & 6-Mans XP · +2 Weekly Morale': '+18% XP Esercizi e 6-Mans · +2 Morale settimanale',
    'Dedicated fiber line, LAN-matched hardware, and zero-jitter practice environment.': 'Fibra dedicata, hardware identico alle LAN e ambiente di allenamento senza latenza.',
    '4K Cam, Shure Mic & Stream Overlay': 'Cam 4K, Microfono Shure e Overlay',
    '+350 Followers/wk · +$350/wk Creator Pay · +25% Live Payout': '+350 Follower/sett · +$350/sett Creator · +25% Guadagni Live',
    'Crisp audio and clean scenes so fans actually stick around between RLCS splits.': 'Audio cristallino e scene curate per tenere incollati i fan tra gli split RLCS.',
    'Highlight Editor & Shorts Team': 'Editor Highlight e Team Shorts',
    '+1,400 Followers/wk · +$1,100/wk Creator Pay · +65% Live Payout': '+1.400 Follower/sett · +$1.100/sett Creator · +65% Guadagni Live',
    'Daily TikTok, Reels & YouTube montages turning your ranked clips into passive income.': 'Montaggi giornalieri su TikTok, Reels e YouTube che trasformano le clip ranked in entrate passive.',
    'Full Creator Studio & Signature Merch': 'Studio Creator Completo e Merch Ufficiale',
    '+3,800 Followers/wk · +$2,800/wk Creator Pay · +120% Live Payout': '+3.800 Follower/sett · +$2.800/sett Creator · +120% Guadagni Live',
    'Custom jersey drops, pro lighting, and a full production desk. Top-tier personal brand.': 'Maglie personalizzate, luci da studio e regia completa. Brand personale di livello mondiale.',
    'Sleep Tracker & Ergonomic Setup': 'Monitor Sonno e Postazione Ergonomica',
    '35% Form-Drop Shield · +2 Morale Floor': '35% Scudo Calo Forma · +2 Morale minimo',
    'Better wrist health and sleep habits keep tilt from ruining your weekend bracket.': 'Polsi riposati e sonno regolare impediscono al tilt di rovinarti il weekend di torneo.',
    'Personal Sports Psychologist': 'Psicologo Sportivo Personale',
    '60% Form-Drop Shield · Blocks Stream Rage · -25% Age Decline': '60% Scudo Calo Forma · Blocca Rage Stream · -25% Calo Età',
    'Stay ice-cold in Game 7 overtimes and keep your composure on live streams.': 'Resta glaciale nei supplementari di Gara 7 e mantieni la calma durante le live.',
    'Elite Performance & Longevity Coach': 'Coach Performance e Longevità Élite',
    '80% Form-Drop Shield · Blocks Stream Rage · -45% Age Decline': '80% Scudo Calo Forma · Blocca Rage Stream · -45% Calo Età',
    'Full physical & mental prep extending your prime years deep into your career.': 'Preparazione fisica e mentale totale per allungare al massimo gli anni al top.',
    'Signature Championship Watch': 'Orologio da Campione Esclusivo',
    '+5,000 Followers · +3 GOAT Legacy Pts · Viral Y Flex': '+5.000 Follower · +3 Pti GOAT · Post Virale su Y',
    'Your first big pro flex — spotted on LAN broadcast desk interviews.': 'Il tuo primo grande traguardo da pro — notato subito alle interviste in diretta LAN.',
    'Dream Sports Car': 'Auto Sportiva da Sogno',
    '+18,000 Followers · +6 GOAT Legacy Pts · Viral Y Reveal': '+18.000 Follower · +6 Pti GOAT · Reveal Virale su Y',
    'Pulling up to the arena parking lot in style. A classic Season 2–3 milestone.': 'Arrivare al parcheggio dell\'arena con stile. Un classico traguardo delle Stagioni 2–3.',
    'Super-Agent PR & Media Team': 'Team PR e Media Super-Agente',
    '+25% Press & Showmatch Followers · +8 GOAT Pts · Media Shield': '+25% Follower Stampa e Showmatch · +8 Pti GOAT · Scudo Media',
    'Every post-match soundbite goes viral and turns into sponsorship leverage.': 'Ogni tua dichiarazione post-partita diventa virale e aumenta il tuo valore per gli sponsor.',
    'Waterfront Gaming Penthouse': 'Attico Gaming Vista Acqua',
    '+5% Bonus XP · +45,000 Followers · +12 GOAT Legacy Pts': '+5% Bonus XP · +45.000 Follower · +12 Pti GOAT',
    'Skyline views, private scrim room, and zero distractions. Built for multi-year stars.': 'Vista panoramica, sala scrim privata e zero distrazioni. Pensato per le stelle pluristagionali.',
    'Youth Esports & Charity Foundation': 'Fondazione Esports Giovanili e Beneficenza',
    '+120,000 Followers · +10 Manager Trust · +20 GOAT Legacy Pts': '+120.000 Follower · +10 Fiducia Manager · +20 Pti GOAT',
    'The ultimate multi-season legacy milestone. Funding community setups and cementing icon status.': 'Il traguardo definitivo di una carriera leggendaria. Finanzi setup per giovani talenti e diventi un\'icona.',

    // --- Pro Life Grind / Matches ---
    'Weekly Off-Pitch Sessions:': 'Sessioni extra settimanali:',
    '· Playing live in Rocket League grants': '· Giocare live su Rocket League offre',
    '+25% Bonus Rewards': '+25% Ricompense Bonus',
    'Play Live in RL or Simulate': 'Gioca Live su RL o Simula',
    'Session done today — advance 1 day': 'Sessione fatta oggi — avanza 1 giorno',
    'Weekly cap reached (2/2) — resets Monday': 'Limite settimanale (2/2) — si azzera lunedì',
    '3v3 RLCS ACTIVE': 'RLCS 3v3 ATTIVO',
    '🟢 LIVE ROCKET LEAGUE SERIES IN PROGRESS': '🟢 SERIE LIVE SU ROCKET LEAGUE IN CORSO',
    '▶ Resume in Rocket League': '▶ Riprendi su Rocket League',
    '✕ Cancel & Refund': '✕ Annulla e Rimborsa',
    'RL6Mans · Rank S': 'RL6Mans · Rank S',
    '3v3 Pro Lobby (Bo5) · XP + Trust + Pro Chemistry': 'Lobby Pro 3v3 (Bo5) · XP + Fiducia + Intesa Pro',
    '🔀 Shuffle': '🔀 Mischia',
    'BLUE TEAM': 'SQUADRA BLU',
    'ORANGE TEAM': 'SQUADRA ARANCIO',
    'PRO BOTS': 'PRO BOT',
    '▶ Play in RL (3v3)': '▶ Gioca su RL (3v3)',
    '▶ Play in RL (1v1)': '▶ Gioca su RL (1v1)',
    '▶ Play in RL (2v2)': '▶ Gioca su RL (2v2)',
    '⚡ Sim': '⚡ Simula',
    '🔥 Feer 1v1 Showmatch': '🔥 Showmatch 1v1 Feer',
    'Featured 1v1 Cash Purse · Rival H2H · Massive Followers': 'Montepremi 1v1 · Testa a Testa Rivali · Tanti Follower',
    'Pro 2v2 Showmatch (Bo5)': 'Showmatch Pro 2v2 (Bo5)',
    'Prize Purse + Up to +5 Duo Chemistry': 'Montepremi + Fino a +5 Intesa Coppia',
    '2v2 DUO': 'COPPIA 2v2',
    'YOUR 2v2 PARTNER': 'IL TUO COMPAGNO 2v2',
    'Best Chemistry Teammate': 'Compagno con più intesa',
    'OPPONENT DUO LEAD': 'CAPITANO COPPIA AVVERSARIA',
    'Auto-Pick Hottest Rival / Pro': 'Scegli automaticamente Rivale / Pro',
    'Real 2v2 Pro Bots · +Chem': 'Veri Pro Bot 2v2 · +Intesa',
    'Go Live (Twitch / YouTube)': 'Vai in Live (Twitch / YouTube)',
    'Stream Cash + Viral Followers + Clips': 'Guadagni Stream + Follower Virali + Clip',
    'Stream ranked 2s & replay reviews between matchdays. Scales with followers and Stream Setup gear.': 'Fai live di ranked 2v2 e analisi replay tra le partite. Scala con i follower e il setup stream.',
    'Sports Psych protects you from ranked tilt penalties!': 'Lo Psicologo Sportivo ti protegge dalle penalità tilt in ranked!',
    'Small risk of a ranked tilt clip (-1 Trust).': 'Piccolo rischio di clip tilt in ranked (-1 Fiducia).',
    'Instant Brand Growth': 'Crescita Brand Istantanea',
    '🔴 Go Live Now': '🔴 Vai in Live ora',
    'Recent Off-Pitch Activity Log': 'Registro attività recenti',

    // --- Pro Life Chemistry ---
    'Squad Chemistry:': 'Intesa di Squadra:',
    'Live AI & Sim Impact: higher chemistry sharpens teammate bots (-2 to +4 OVR) and unlocks real-time RLBot spacing, passing & boost sharing.': 'Impatto IA Live e Sim: l\'intesa migliora i bot compagni (da -2 a +4 OVR) e sblocca spaziatura, passaggi e condivisione boost RLBot in tempo reale.',
    'RLBot Relay: 68+ Chem': 'Relay RLBot: 68+ Intesa',
    'Anti-Chase': 'Spaziatura',
    'Wing Pass': 'Passaggio Fascia',
    'Elite Wing Pass': 'Passaggio Elite',
    'Boost Share': 'Condivisione Boost',
    'Anti-Chase & Dribble Space': 'Spaziatura e Spazio Dribbling',
    'Wing-to-Mid Passing Assist': 'Assist Passaggi Fascia-Centro',
    'Big Boost Pad Sharing': 'Condivisione Boost 100',
    'Telepathic Elite Passing': 'Passaggi Telepatici Elite',
    'Build chemistry by winning & assisting in live matches (+1–2/series), or queue Ranked 2s once a week (+3–5 Chem, +2 Morale).': 'Aumenta l\'intesa vincendo e facendo assist nei match live (+1–2/serie), oppure gioca Ranked 2v2 una volta a settimana (+3–5 Intesa, +2 Morale).',
    'Duo Synergy ACTIVE! High chemistry boosts morale floor & locker-room resilience.': 'Sinergia Coppia ATTIVA! L\'alta intesa aumenta il morale minimo e la tenuta dello spogliatoio.',
    'Hit 75+ average teammate chemistry to activate Duo Synergy.': 'Raggiungi 75+ di intesa media coi compagni per attivare la Sinergia Coppia.',
    'DUO SYNERGY ON': 'SINERGIA ATTIVA',
    'Target: 75+ Chem': 'Obiettivo: 75+ Intesa',
    'Weekly 2s Hangout Ready': 'Sessione 2v2 settimanale pronta',
    'Hangout Used This Week': 'Sessione già usata questa settimana',
    'Current Teammates': 'Compagni attuali',
    'Queue Ranked 2s once a week for +8–14 Chemistry and +3 Morale for both of you.': 'Gioca Ranked 2v2 una volta a settimana per +8–14 Intesa e +3 Morale per entrambi.',
    'Queue 2s': 'Gioca 2v2',
    'No active teammates found on your club yet.': 'Nessun compagno attivo trovato nel club.',
    'Pro Friends & Package Deal Recruiting': 'Amici Pro e Reclutamento',
    'Pitch Move': 'Proponi acquisto',

    // --- Pro Life Career Path (Dream Club) ---
    '🎯 Career Path': '🎯 Percorso Carriera',
    '🎯 SEASON DREAM CLUB TARGET': '🎯 OBIETTIVO CLUB DEI SOGNI',
    '🎯 Set Your Season Career Path': '🎯 Imposta il tuo Percorso Carriera',
    'Reach Target OVR': 'Raggiungi OVR Obiettivo',
    'RLCS Series Wins (3v3 / 2v2 / 1v1)': 'Vittorie Serie RLCS (3v3 / 2v2 / 1v1)',
    'RLCS Goals (3v3 / 2v2 / 1v1)': 'Gol RLCS (3v3 / 2v2 / 1v1)',
    'RLCS Assists + Saves (3v3 / 2v2 / 1v1)': 'Assist + Parate RLCS (3v3 / 2v2 / 1v1)',
    'Superteam': 'Superteam',
    'Contender': 'Contendente',
    'Accessible': 'Accessibile',
    'Switch Club': 'Cambia Club',
    'Hide Picker': 'Nascondi Lista',
    'Clear': 'Rimuovi',
    'Set Target': 'Imposta Obiettivo',
    'Active Target': 'Obiettivo Attivo',
    'View Challenges': 'Vedi Sfide',
    'Hide Challenges': 'Nascondi Sfide',
    '🏆 + Special Mission': '🏆 + Missione Speciale',
    'Reach Top 4 in an RLCS Open (3v3 / 2v2 / 1v1)': 'Raggiungi la Top 4 in un Open RLCS (3v3 / 2v2 / 1v1)',
    'Win an RLCS Regional Open (3v3 / 2v2 / 1v1)': 'Vinci un Open Regionale RLCS (3v3 / 2v2 / 1v1)',
    'Qualify for an RLCS Major or Worlds': 'Qualificati per un Major o Mondiale RLCS',
    'Win 3 RLCS Playoff Series (QF / SF / Final)': 'Vinci 3 Serie Playoff RLCS (QF / SF / Finale)',
    'Win an RLCS Major or World Championship': 'Vinci un Major o un Campionato Mondiale RLCS',
    'Win 2 RLCS Titles This Season (3v3 / 2v2 / 1v1)': 'Vinci 2 Titoli RLCS questa stagione (3v3 / 2v2 / 1v1)',
    'Reach Top 4 at an RLCS Major or Worlds': 'Raggiungi la Top 4 a un Major o Mondiale RLCS',
    'Past Season Career Paths': 'Percorsi Carriera passati',
    'SIGNED': 'FIRMATO',
    'OFFER EARNED': 'OFFERTA OTTENUTA',
    'MISSED': 'MANCATO',
    'Search club or region...': 'Cerca club o regione...',
    'No clubs match your filter.': 'Nessun club corrisponde al filtro.',
    '🎉 Dream Move Complete! You are now on this club.': '🎉 Trasferimento dei sogni completato! Ora giochi in questo club.',
    '📩 All 4 Objectives Complete! Guaranteed official contract offer sent — check Inbox or Agency → Offers to sign or counter!': '📩 Tutti e 4 gli obiettivi completati! Offerta garantita inviata — controlla Posta o Agenzia → Offerte!',
    '✅ All 4 Objectives Complete! Guaranteed contract offer will arrive automatically on Day 1 of the next open transfer window!': '✅ Tutti e 4 gli obiettivi completati! L\'offerta garantita arriverà automaticamente al Giorno 1 della prossima finestra di mercato!',

    // --- Pro Life Press Room ---
    '🎙️ Post-Match Press Conference Waiting': '🎙️ Conferenza Stampa Post-Partita in attesa',
    'Answer Press →': 'Rispondi alla Stampa →',
    'Reporter:': 'Giornalista:',
    'No Press Conference Waiting Right Now': 'Nessuna Conferenza Stampa in attesa al momento',
    'Play or simulate a Playoffs, Major, Worlds, FIFAe, or Player Rival series to trigger a live post-match interview!': 'Gioca o simula una serie di Playoff, Major, Mondiali, FIFAe o contro un Rivale per attivare un\'intervista post-partita!',
    'Past Press Conferences': 'Conferenze Stampa passate',
    'Humble & Respectful': 'Umile e Rispettoso',
    'Humble & Accountable': 'Umile e Responsabile',
    'Cocky / Villain Arc': 'Spavaldo / Villain',
    'Fiery / Call for Rematch': 'Focoso / Sfida per la rivincita',
    'Team-First / Praise Squad': 'Gioco di Squadra / Elogia il Team',
    'Back Your Teammates': 'Difendi i Compagni',
    '+1 Trust · +1 Morale · +450 Fans': '+1 Fiducia · +1 Morale · +450 Fan',
    'Modest Fans · +10 Rivalry Heat · -1 Trust Risk': 'Fan moderati · +10 Tensione Rivalità · Rischio -1 Fiducia',
    '+1 Squad Chem · +2 Squad Morale · +1 Trust': '+1 Intesa Squadra · +2 Morale Squadra · +1 Fiducia',

    // --- Pro Life Legacy & GOAT ---
    '👑 Live RLCS GOAT Rank': '👑 Classifica GOAT RLCS Live',
    'YOU ARE THE #1 ROCKET LEAGUE GOAT OF ALL TIME!': 'SEI IL #1 GOAT DI ROCKET LEAGUE DI TUTTI I TEMPI!',
    '🏆 Trophy Room': '🏆 Bacheca Trofei',
    '💰 Career Earnings Ledger': '💰 Registro Guadagni Carriera',
    'Salary & Prizes:': 'Stipendio e Premi:',
    'Showmatches & Streams:': 'Showmatch e Stream:',
    'Passive Creator Pay:': 'Entrate Passive Creator:',
    '· Shop Spent:': '· Spesi nel Negozio:',
    'Show Top 25': 'Mostra Top 25',
    'Show Top 11': 'Mostra Top 11',
    'Includes every active RLCS pro & icon (Turbopolsa, M0nkey M00n, BeastMode, Daniel, Atomic, dralii, zen, Rw9 & live career trophies).': 'Include ogni pro RLCS attivo e leggenda (Turbopolsa, M0nkey M00n, BeastMode, Daniel, Atomic, dralii, zen, Rw9 e trofei live della carriera).',
    'Player': 'Giocatore',
    'Reg': 'Reg',
    'Worlds': 'Mondiali',
    'Majors': 'Major',
    'Regionals': 'Regionali',
    'MVPs': 'MVP',
    'Peak': 'Picco',
    'GOAT': 'GOAT',
    'Legacy': 'Eredità',
    'YOU': 'TU',
    '• • • YOUR CURRENT RANK • • •': '• • • LA TUA POSIZIONE ATTUALE • • •',
    'Club & Transfer Timeline': 'Cronologia Club e Trasferimenti',
    'Your club history will appear here.': 'La cronologia dei tuoi club apparirà qui.',
    'Player Rival Head-to-Head': 'Testa a Testa contro Rivali',
    'Play rivals in RLCS matches, Feer 1v1s, or Showmatches to track your H2H record.': 'Affronta i rivali in RLCS, Feer 1v1 o Showmatch per tracciare il bilancio testa a testa.',

    // --- Match-On & Full-Time ---
    'FULL TIME': 'FINE PARTITA',
    'SERIES WON': 'SERIE VINTA',
    'SERIES LOST': 'SERIE PERSA',
    'SHOTS': 'TIRI',
    'SHOT CONVERSION': 'PRECISIONE TIRI',
    'SAVES': 'PARATE',
    'PTS': 'PTI',
    'BLUE': 'BLU',
    'ORG': 'ARA',
    'Cancel Match & Return': 'Annulla partita e torna indietro',
    'Continue Career': 'Continua Carriera',
    'Goals': 'Gol',
    'Assists': 'Assist',
    'Saves': 'Parate',
    'Shots': 'Tiri',
    'Score': 'Punteggio',

    // --- Staff Rework Tab ---
    'Club Staff': 'Staff del Club',
    'Load a Manager Career to manage staff': 'Carica una Carriera Manager per gestire lo staff',
    'Reset Starter Staff': 'Ripristina Staff Base',
    'Scout': 'Osservatore',
    'Mental Coach': 'Mental Coach',
    'Media Trainer': 'Media Trainer',
    'Assistant Coach': 'Vice Allenatore',
    'Engineer': 'Ingegnere',
    'Physiotherapist': 'Fisioterapista',
    'Youth Dev Coach': 'Allenatore Giovanili',
    'Bad': 'Base',
    'Mid': 'Intermedio',
    'Best': 'Élite',
    'Unfilled': 'Vacante',
    'Not hired': 'Non assunto',
    'IRL Coach': 'Coach IRL',
    'Fire': 'Licenzia',
    'Currently Hired': 'Già assunto',
    'All 3 Slots Full': 'Tutti e 3 gli slot pieni',
    'Current Staff': 'Staff Attuale',
    'Available Tiers': 'Livelli Disponibili',
    'Upgrade or Replace': 'Potenzia o Sostituisci',
    'Standard Tiers': 'Livelli Standard',
    'Auto-Train Active': 'Auto-Allenamento Attivo',
    'Auto-Fill Slots': 'Riempi Slot Automaticamente',
    'No IRL coaches match that filter.': 'Nessun coach IRL corrisponde al filtro.',
    'Hired': 'Assunto',
    'ALL': 'TUTTI',
    'BEST': 'ÉLITE',
    'MID': 'INTERMEDIO',
    'BAD': 'BASE',
    'Total Paid:': 'Totale pagato:',
    'EVICTION BAN ACTIVE:': 'DIVIETO DI AFFITTO ATTIVO:',
    'Monthly Rent & Maintenance': 'Affitto Mensile e Manutenzione',
    'HQ rent / month': 'Affitto sede / mese',
    'Facility Rent & Maintenance': 'Affitto e Manutenzione Sede',
    'Billed monthly from club budget — separate from your weekly wage budget.': 'Addebitato mensilmente dal budget del club — separato dal monte ingaggi settimanale.',
    'Headquarters': 'Sede Centrale',
    'Monthly Rent': 'Affitto Mensile',
    'Annual Cost': 'Costo Annuale',
    'Engineer Savings': 'Risparmio Ingegnere',
    'Assistant Coach:': 'Vice Allenatore:',
    'None hired (7d cooldown)': 'Nessuno assunto (attesa 7g)',
    'Scouting Days Saved': 'Giorni Scouting Risparmiati',
    'Morale Cushioned': 'Morale Protetto',
    'Sponsor / Followers': 'Sponsor / Follower',
    'Boosted / Auto Sessions': 'Sessioni Potenziate / Auto',
    'Facility Money Saved': 'Risparmio Strutture',
    'Injuries Prevented': 'Infortuni Evitati',
    'Decay Prevented': 'Calo Evitato',

    // Staff Summaries
    'Uncovers player ratings & potential faster and more accurately. Each hired scout grants 1 slot (max 3).': 'Scopre valutazione e potenziale dei giocatori più velocemente e con maggiore precisione. Ogni osservatore sblocca 1 slot (max 3).',
    'Lowers squad ego, lifts morale, and cushions morale loss from player chats.': 'Riduce l\'ego della squadra, alza il morale e attutisce i cali di morale nelle chat coi giocatori.',
    'Boosts sponsorship income, shortens media cooldowns, and accelerates org & player follower growth.': 'Aumenta le entrate dagli sponsor, riduce l\'attesa media e accelera la crescita follower di club e giocatori.',
    'Speeds up training cadence, boosts session gains, and unlocks Auto-Train at Best tier. IRL RLCS coaches available.': 'Velocizza la frequenza degli allenamenti, potenzia i progressi e sblocca l\'Auto-Allenamento al livello Élite. Coach RLCS reali disponibili.',
    'Cuts headquarters upgrade costs AND monthly facility rent & maintenance.': 'Riduce i costi di miglioramento della sede E l\'affitto/manutenzione mensile delle strutture.',
    'Reduces injury/illness absence rates and speeds up player recovery time.': 'Riduce la frequenza di infortuni/malattie e velocizza i tempi di recupero dei giocatori.',
    'Raises young players\' potential ceiling and slows age-related rating degradation.': 'Alza il potenziale massimo dei giovani giocatori e rallenta il calo di valutazione dovuto all\'età.',

    // Staff Perk Bullets
    'Unlocks 1 scouting slot': 'Sblocca 1 slot osservatore',
    'Scouting takes 8–10 days': 'Scouting in 8–10 giorni',
    'Standard potential accuracy (±3)': 'Precisione potenziale standard (±3)',
    'Scouting takes 6–7 days': 'Scouting in 6–7 giorni',
    'Sharper potential accuracy (±2)': 'Precisione potenziale alta (±2)',
    'Fastest scouting: 3–5 days': 'Scouting rapidissimo: 3–5 giorni',
    'Pinpoint potential accuracy (±1)': 'Precisione potenziale millimetrica (±1)',
    'Player ego -5%': 'Ego giocatori -5%',
    'Squad morale +3%': 'Morale squadra +3%',
    'Chat morale loss -5%': 'Calo morale chat -5%',
    'Player ego -10%': 'Ego giocatori -10%',
    'Squad morale +6%': 'Morale squadra +6%',
    'Chat morale loss -10%': 'Calo morale chat -10%',
    'Player ego -15%': 'Ego giocatori -15%',
    'Squad morale +10%': 'Morale squadra +10%',
    'Chat morale loss -20%': 'Calo morale chat -20%',
    'Sponsorship & media pay +5%': 'Entrate sponsor e media +5%',
    'Sponsorship cooldown -1 weekend': 'Attesa sponsor -1 weekend',
    'Org & player follower growth +5%': 'Crescita follower club e giocatori +5%',
    'Sponsorship & media pay +10%': 'Entrate sponsor e media +10%',
    'Sponsorship cooldown -2 weekends': 'Attesa sponsor -2 weekend',
    'Org & player follower growth +10%': 'Crescita follower club e giocatori +10%',
    'Sponsorship & media pay +20%': 'Entrate sponsor e media +20%',
    'Sponsorship cooldown -3 weekends': 'Attesa sponsor -3 weekend',
    'Org & player follower growth +20%': 'Crescita follower club e giocatori +20%',
    'Training cooldown -1 day (6d)': 'Attesa allenamento -1 giorno (6g)',
    'Training effectiveness +5%': 'Efficacia allenamento +5%',
    'Training cooldown -2 days (5d)': 'Attesa allenamento -2 giorni (5g)',
    'Training effectiveness +10%': 'Efficacia allenamento +10%',
    'Unlocks Auto-Train': 'Sblocca Auto-Allenamento',
    'Training cooldown -3 days (4d)': 'Attesa allenamento -3 giorni (4g)',
    'Training effectiveness +15%': 'Efficacia allenamento +15%',
    'Facility upgrade costs -5%': 'Costo upgrade strutture -5%',
    'Monthly facility rent & maintenance -5%': 'Affitto e manutenzione mensile -5%',
    'Facility upgrade costs -10%': 'Costo upgrade strutture -10%',
    'Monthly facility rent & maintenance -10%': 'Affitto e manutenzione mensile -10%',
    'Facility upgrade costs -20%': 'Costo upgrade strutture -20%',
    'Monthly facility rent & maintenance -20%': 'Affitto e manutenzione mensile -20%',
    'Injury & illness rate -15%': 'Frequenza infortuni/malattie -15%',
    'Recovery duration -10%': 'Durata recupero -10%',
    'Injury & illness rate -30%': 'Frequenza infortuni/malattie -30%',
    'Recovery duration -20%': 'Durata recupero -20%',
    'Injury & illness rate -50%': 'Frequenza infortuni/malattie -50%',
    'Recovery duration -35%': 'Durata recupero -35%',
    'Young players potential +1': 'Potenziale giovani +1',
    'Rating degradation -15%': 'Calo valutazione -15%',
    'Young players potential +2': 'Potenziale giovani +2',
    'Rating degradation -30%': 'Calo valutazione -30%',
    'Young players potential +3': 'Potenziale giovani +3',
    'Rating degradation -50%': 'Calo valutazione -50%',

    // Y Overhaul
    'RLCS HIGHLIGHT': 'HIGHLIGHT RLCS',
    "RATIO'D 💀": 'RATIO 💀',
    'Send': 'Invia',
    'Call Out 🔥': 'Sfida 🔥',
  };

  // Ordered dynamic regex patterns for template strings
  const PATTERNS = [
    [/^🎮 Play & Grind \((\d+)\/(\d+)\)$/, '🎮 Gioca e Grinda ($1/$2)'],
    [/^🤝 Chemistry \((\d+)\)$/, '🤝 Intesa ($1)'],
    [/^👑 Legacy & GOAT \(#(\d+)\)$/, '👑 Eredità e GOAT (#$1)'],
    [/^TIER (\d+)$/, 'LIVELLO $1'],
    [/^🔒 Tier (\d+) First$/, '🔒 Prima Livello $1'],
    [/^(\d+) \/ (\d+) left$/, '$1 / $2 rimaste'],
    [/^Locked during (.+)$/, 'Bloccato durante $1'],
    [/^🔒 Off-pitch matches \(RL6Mans, Feer 1v1, 2v2 Showmatch\) are locked during (.+) — finish your official 3v3 RLCS tournament first!$/, '🔒 Le partite extra (RL6Mans, Feer 1v1, Showmatch 2v2) sono bloccate durante $1 — termina prima il torneo RLCS 3v3!'],
    [/^Off-pitch matches \(RL6Mans, Feer 1v1, 2v2 Showmatch\) are locked during$/, 'Le partite extra (RL6Mans, Feer 1v1, Showmatch 2v2) sono bloccate durante'],
    [/^— finish your official 3v3 RLCS tournament first!$/, '— termina prima il torneo RLCS 3v3!'],
    [/^Bo(\d+) vs (.+) Bot$/, 'Bo$1 vs Bot $2'],
    [/^Game (\d+) \| Best of (\d+)$/, 'Gara $1 | Al meglio di $2'],
    [/^GAME (\d+) OF (\d+)( · OT)?$/, 'GARA $1 DI $2$3'],
    [/^GAME (\d+) (WON|LOST)$/, (_, g, wl) => `GARA ${g} ${wl === 'WON' ? 'VINTA' : 'PERSA'}`],
    [/^(\d+) GAMES? WON$/, (_, n) => `${n} ${Number(n) === 1 ? 'GARA VINTA' : 'GARE VINTE'}`],
    [/^GAME (\d+) · Bo(\d+)$/, 'GARA $1 · Bo$2'],
    [/^MATCH ON vs (.+) — finished games are recorded automatically\.$/, 'PARTITA IN CORSO vs $1 — le gare concluse vengono registrate automaticamente.'],
    [/^(\+\d+)% Gear XP · Real Pro Bots$/, '$1% XP Gear · Veri Pro Bot'],
    [/^(\+\d+)% XP$/, '$1% XP'],
    [/^(\+[\d.,A-Z]+) followers\/wk$/, '$1 follower/sett'],
    [/^(\+\$[\d.,]+)\/wk creator pay$/, '$1/sett creator'],
    [/^(\d+)% Form Shield$/, '$1% Scudo Forma'],
    [/^Morale (\d+) · Chem (\d+)\/100$/, 'Morale $1 · Intesa $2/100'],
    [/^(.+) · Chem (\d+)\/100$/, '$1 · Intesa $2/100'],
    [/^Build 65\+ Chem with a pro on another org, hit 78\+ OVR & 60\+ Trust, then pitch management!/, 'Porta l\'Intesa a 65+ con un pro di un altro club, raggiungi 78+ OVR e 60+ Fiducia, poi proponilo al club!'],
    [/^\((\d+)d cooldown\)$/, '(attesa $1g)'],
    [/^(\d+) earned in this career$/, '$1 ottenuti in questa carriera'],
    [/^Cooldown: (.+) day\(s\) left$/, 'Attesa: $1 giorni rimasti'],
    [/^Club Budget \((.+)\)$/, 'Budget Club ($1)'],
    [/^Club Players \((.+)\)$/, 'Giocatori Club ($1)'],
    [/^National Team \((.+)\)$/, 'Nazionale ($1)'],
    [/^All-Time RLCS GOAT Leaderboard \(Top (\d+) of (\d+) Pros & Legends\)$/, 'Classifica GOAT RLCS All-Time (Top $1 di $2 Pro e Leggende)'],
    [/^Need \+(\d+) pts to pass (.+) \((\d+) pts\)\. Win LANs, earn MVPs, or unlock Luxury Milestones!$/, 'Servono +$1 pti per superare $2 ($3 pti). Vinci LAN, ottieni MVP o sblocca Traguardi Lusso!'],
    [/^(\d+) Season(s?) · (\d+) Luxury Milestone(s?)$/, (_, s, _sp, l) => `${s} ${Number(s) === 1 ? 'Stagione' : 'Stagioni'} · ${l} ${Number(l) === 1 ? 'Traguardo Lusso' : 'Traguardi Lusso'}`],
    [/^Joined (.+) → Present$/, 'Arrivato $1 → Presente'],
    [/^Joined (.+) → (.+)$/, 'Arrivato $1 → $2'],
    [/^Peak (\d+) OVR$/, 'Picco $1 OVR'],
    [/^(\d+)W – (\d+)L$/, '$1V – $2S'],
    [/^Victory vs (.+) \((.+)\)$/, 'Vittoria vs $1 ($2)'],
    [/^Defeat vs (.+) \((.+)\)$/, 'Sconfitta vs $1 ($2)'],
    [/^🎙️ LIVE POST-MATCH PRESS CONFERENCE · (.+)$/, '🎙️ CONFERENZA STAMPA POST-PARTITA LIVE · $1'],
    [/^Big series victory against (.+)! What made the difference out there today\?$/, 'Grande vittoria nella serie contro $1! Cosa ha fatto la differenza oggi in campo?'],
    [/^Tough result against (.+)\. How do you bounce back from a series like that\?$/, 'Risultato duro contro $1. Come si riparte dopo una serie così?'],
    [/^Active Pro · (.+)$/, 'Pro Attivo · $1'],
    [/^Active RLCS Pro$/, 'Pro RLCS Attivo'],
    [/^(\d+)x World Champion/, '$1x Campione del Mondo'],
    [/^(\d+)x LAN Major Champion/, '$1x Campione Major LAN'],
    [/^(\d+)x Major Champ/, '$1x Campione Major'],
    [/^World Champ/, 'Campione del Mondo'],

    // Staff dynamic strings
    [/^(\d+) of (\d+) slots filled$/, '$1 di $2 slot occupati'],
    [/^(\d+)\/(\d+) Active$/, '$1/$2 Attivi'],
    [/^(\d+) \/ (\d+) slots$/, '$1 / $2 slot'],
    [/^No (.+) hired yet\. Choose a tier below to fill this role\.$/, 'Nessun $1 assunto. Scegli un livello qui sotto per coprire il ruolo.'],
    [/^Signing fee: (.+)$/, 'Costo ingaggio: $1'],
    [/^Need (.+)$/, 'Servono $1'],
    [/^Hire (Bad|Mid|Best) \((.+)\)$/, (_, t, f) => `Assumi ${t === 'Best' ? 'Élite' : t === 'Mid' ? 'Intermedio' : 'Base'} (${f})`],
    [/^Switch to (Bad|Mid|Best) \((.+)\)$/, (_, t, f) => `Passa a ${t === 'Best' ? 'Élite' : t === 'Mid' ? 'Intermedio' : 'Base'} (${f})`],
    [/^Sign (.+)$/, 'Ingaggia $1'],
    [/^IRL RLCS Coaches \((\d+)\)$/, 'Coach RLCS Reali ($1)'],
    [/^Wages: (.+)\/wk$/, 'Stipendi: $1/sett'],
    [/^Room: (.+)\/wk$/, 'Margine: $1/sett'],
    [/^Hired: (\d+) \/ (\d+)$/, 'Assunti: $1 / $2'],
    [/^HQ Rent: (.+)\/mo$/, 'Affitto Sede: $1/mese'],
    [/^Train CD: (\d+)d$/, 'Attesa Allen.: $1g'],
    [/^(.+)\/wk$/, '$1/sett'],
    [/^(.+)\/mo$/, '$1/mese'],
    [/^Current HQ Rent & Maintenance \(Tier (\d+)\):$/, 'Affitto e Manutenzione Sede Attuale (Livello $1):'],
    [/^· Engineer saving (.+)\/mo!$/, '· Risparmio Ingegnere $1/mese!'],
    [/^(\d+) days$/, '$1 giorni'],
    [/^(\d+) \((\d+)d cut\)$/, '$1 (-$2g)'],
    [/^Auto-Train (ON|OFF)$/, 'Auto-Train $1'],
    [/^Pay (.+)$/, 'Paga $1'],
    [/^OVERDUE HQ RENT \(Strike (\d+)\/3\):$/, 'AFFITTO SEDE SCADUTO (Avviso $1/3):'],

    // Notifications / toasts
    [/^PRO LIFE$/, 'VITA PRO'],
    [/^PRO LIFE UPDATE$/, 'AGGIORNAMENTO VITA PRO'],
    [/^GEAR PURCHASED$/, 'GEAR ACQUISTATO'],
    [/^PRESS CONFERENCE$/, 'CONFERENZA STAMPA'],
    [/^LIVE STREAM$/, 'LIVE STREAM'],
    [/^VICTORY$/, 'VITTORIA'],
    [/^FINAL$/, 'FINALE'],
    [/^BLOCKED$/, 'BLOCCATO'],
    [/^DONE$/, 'FATTO'],
    [/^UI APPEARANCE$/, 'ASPETTO UI'],
    [/^Y APPEARANCE$/, 'ASPETTO Y'],
    [/^AUTO-TRAINING$/, 'AUTO-ALLENAMENTO'],
    [/^POTENTIAL PEAK REACHED$/, 'PICCO POTENZIALE RAGGIUNTO'],
    [/^COMPLETED$/, 'COMPLETATO'],
    [/^BET WON · (.+)$/, 'SCOMMESSA VINTA · $1'],
    [/^BET LOST · (.+)$/, 'SCOMMESSA PERSA · $1'],
    [/^BET VOID · (.+)$/, 'SCOMMESSA ANNULLATA · $1'],
    [/^Purchased (.+) \(-(.+)\)$/, 'Acquistato $1 (-$2)'],
    [/^Queued Ranked 2s with (.+): Chemistry \+(\d+) \((\d+)\/100\)(.*)$/, 'Ranked 2v2 con $1: Intesa +$2 ($3/100)$4'],
    [/^ · Squad morale \+(\d+)$/, ' · Morale squadra +$1'],
    [/^Humble presser: \+(\d+) Trust, \+(\d+) Morale, \+(.+) followers$/, 'Conferenza umile: +$1 Fiducia, +$2 Morale, +$3 follower'],
    [/^Team-First presser: \+(\d+) Squad Chemistry, \+(\d+) Squad Morale, \+(\d+) Trust, \+(.+) followers$/, 'Conferenza di squadra: +$1 Intesa, +$2 Morale Squadra, +$3 Fiducia, +$4 follower'],
    [/^Villain Arc presser: \+(.+) followers(.*)$/, 'Conferenza Villain: +$1 follower$2'],
    [/^Cancelled pending off-pitch live match \(weekly slot refunded\)\.$/, 'Partita live annullata (slot settimanale rimborsato).'],
    [/^Off-pitch matches are locked during (.+)\. Finish your 3v3 RLCS tournament first!$/, 'Le partite extra sono bloccate durante $1. Termina prima il torneo RLCS 3v3!'],
    [/^Weekly limit reached \(2\/2 off-pitch sessions used this week\)\. Advance to Monday\.$/, 'Limite settimanale raggiunto (2/2 sessioni usate). Avanza a lunedì.'],
    [/^Already completed an off-pitch session today\. Advance a day first\.$/, 'Hai già fatto una sessione extra oggi. Avanza di un giorno.'],
    [/^Not enough personal funds \(need (.+)\)\.$/, 'Fondi personali insufficienti (servono $1).'],
    [/^Already queued Ranked 2s this week\. Available again Monday\.$/, 'Hai già giocato Ranked 2v2 questa settimana. Disponibile di nuovo lunedì.'],
    [/^Match on vs (.+)!$/, 'Partita avviata vs $1!'],
  ];

  function translateAddonText(str) {
    if (typeof str !== 'string') return str;
    const trimmed = str.trim();
    if (!trimmed) return str;
    const lead = str.slice(0, str.indexOf(trimmed));
    const trail = str.slice(str.indexOf(trimmed) + trimmed.length);
    if (Object.prototype.hasOwnProperty.call(EXACT, trimmed)) {
      return lead + EXACT[trimmed] + trail;
    }
    for (let i = 0; i < PATTERNS.length; i++) {
      const [re, rep] = PATTERNS[i];
      if (re.test(trimmed)) {
        return lead + trimmed.replace(re, rep) + trail;
      }
    }
    return str;
  }

  const ADDON_ROOTS = [
    '.plf-scroll', '.plf-press-banner', '.plf-ml', '.plf-ft-back', '.mp.ft',
    '.cp-wrap', '.cp-box', '.cp-tcard', '.cp-bar', '.cp-home',
    '.sr-shell', '.sr-fin-rent', '.sr-lease-alert', '.sr-cp-note',
    '.cr-card', '.topbar', '.pm', '#modal-root', '#toast-root', '.tsq-wrap',
  ].join(',');

  function translateSubtree(root) {
    if (!root || !isItalian() || typeof document === 'undefined' || !document.createTreeWalker) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentNode;
      if (!parent || parent.nodeName === 'SCRIPT' || parent.nodeName === 'STYLE') continue;
      const orig = node.nodeValue;
      if (!orig || !/[A-Za-z]/.test(orig)) continue;
      const next = translateAddonText(orig);
      if (next !== orig) node.nodeValue = next;
    }
    if (root.querySelectorAll) {
      root.querySelectorAll('input[placeholder]').forEach((inp) => {
        if (inp.placeholder === 'Search IRL coach, team, or region...') {
          inp.placeholder = 'Cerca coach IRL, team o regione...';
        }
      });
      root.querySelectorAll('optgroup[label]').forEach((og) => {
        const lbl = og.getAttribute('label');
        if (lbl) {
          const nl = lbl.replace(/^Club Squad \((.+)\)$/, 'Rosa Club ($1)').replace(/^National Team \((.+)\)$/, 'Nazionale ($1)');
          if (nl !== lbl) og.setAttribute('label', nl);
        }
      });
    }
  }

  function applyAllAddonItalian() {
    if (!isItalian() || typeof document === 'undefined') return;
    const roots = document.querySelectorAll(ADDON_ROOTS);
    for (let i = 0; i < roots.length; i++) translateSubtree(roots[i]);
  }

  // Export for unit tests in Node
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { translateAddonText, EXACT, PATTERNS };
    return;
  }

  // Hook renderer lifecycle & notification helpers cleanly
  if (typeof render === 'function') {
    const origRenderIt = render;
    render = function () {
      const out = origRenderIt.apply(this, arguments);
      try { applyAllAddonItalian(); } catch { }
      return out;
    };
  }
  if (typeof renderWindows === 'function') {
    const origRWIt = renderWindows;
    renderWindows = function () {
      const out = origRWIt.apply(this, arguments);
      try { applyAllAddonItalian(); } catch { }
      return out;
    };
  }
  if (typeof showModal === 'function') {
    const origSMIt = showModal;
    showModal = function () {
      const out = origSMIt.apply(this, arguments);
      try {
        const mr = document.getElementById('modal-root');
        if (mr) translateSubtree(mr);
      } catch { }
      return out;
    };
  }
  if (typeof window.__cpNotify === 'function') {
    const origNtf = window.__cpNotify;
    window.__cpNotify = function (opts) {
      if (isItalian() && opts && typeof opts === 'object') {
        opts = {
          ...opts,
          head: translateAddonText(opts.head),
          amt: translateAddonText(opts.amt),
          sub: translateAddonText(opts.sub),
          plain: translateAddonText(opts.plain),
        };
      }
      return origNtf.call(this, opts);
    };
  }

  // Observe dynamic toast-root & ft-overlay additions
  if (typeof MutationObserver === 'function' && document.body) {
    let scheduled = false;
    const obs = new MutationObserver(() => {
      if (!isItalian() || scheduled) return;
      scheduled = true;
      setTimeout(() => {
        scheduled = false;
        try { applyAllAddonItalian(); } catch { }
      }, 24);
    });
    const tr = document.getElementById('toast-root');
    if (tr) obs.observe(tr, { childList: true });
    obs.observe(document.body, { childList: true });
  }

  window.__cpTranslateAddonIt = translateAddonText;
  try { applyAllAddonItalian(); } catch { }
})();
