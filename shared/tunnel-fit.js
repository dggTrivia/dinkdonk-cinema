// Fit describes the hallway silhouette. Random draws use the highest enabled
// tier with available guests. Named guests bypass the tier filter.
// S+ is the visual shortlist within the original S silhouettes. C needs the most room or has the smallest silhouette.
(() => {
  'use strict';
  const grades = new Map();
  const tiers = {
    'S+': [
      'CHILLS', 'Clueless', 'ComfyBuddy', 'CUTESTINY', 'DAFUK', 'DankWave',
      'dggL', 'EatFresh', 'HMMSTINY', 'IKnowWhatYouAre', 'mhm', 'monkaVIRUS',
      'NAILS', 'NOSHOT', 'POGGERS', 'SHROOMSTINY', 'ThisIsFine', 'wcat',
      'Wowee', 'YAP'
    ],
    S: [
      'AbaW', 'ALO', 'BINGQILIN', 'BOGGED', 'BOOMER', 'ComfyCat',
      'ComfyDog', 'Concerned', 'COPIUM', 'CRACKED', 'Cucked', 'DCOLON',
      'DERPSTINY', 'DestiSenpaii', 'FeelsAmazingMan', 'FeelsBadMan', 'FeelsGimiMan', 'FeelsGoodMan',
      'FeelsOkayMan', 'FeelsStrongMan', 'FeelsWeirdMan', 'FishShy', 'FLIPMYBURGER', 'FuckMyChungusLife',
      'gachiGASM', 'GAMBA', 'GIGACHAD', 'haHAA', 'ItsFine', 'KEK',
      'KING', 'KYEK', 'Looking', 'LookUp', 'LUL', 'monkaVirus',
      'nathanOOO', 'nathanPEPE', 'nathanTiny2', 'nathanW', 'OhMyDog', 'OMEGALUL',
      'omgBruh', 'OOOO', 'PEEKSTINY', 'PepegaCredit', 'PepeHands', 'pepeMODS',
      'pepeSmug', 'PepeSteer', 'pepeW', 'pepoComfy', 'Pog', 'RATTED',
      'SHRUGSTINY', 'SideEye', 'Slumlord', 'smolguh', 'SNARKMAN', 'SNIFFA',
      'TeddyPepe', 'THATNINJA', 'tinySuffer', 'triHarder', 'WAOW', 'WarmWaterPort',
      'ZOOMER'
    ],
    A: [
      'AitherWave', 'AMOGUS', 'ASLAN', 'Aware', 'BasedGod', 'BEARSLEEP',
      'BibleThump', 'BlueWave', 'ChokeDank', 'ComfYEE', 'ComfyFerret', 'coMMMMfy',
      'CuckCrab', 'DaFeels', 'DinkDonk', 'EVIL', 'FeedNathan', 'FeelsDankMan',
      'FeelsOrbMan', 'FeelsPeekMan', 'fishEZ', 'FiveHead', 'FourHead', 'FrankerZ',
      'GAGAGA', 'glorp', 'guh', 'HEIMERDONGER', 'hesRight', 'hhhehhehe',
      'Hmm', 'IKneel', 'JOEVER', 'LETHIMCOOK', 'lookDown', 'LULW',
      'LUPUS', 'MICROAGGRESSIONS', 'monkaGun', 'monkaSMEGA', 'MonkeyListening', 'MotherFuckinGame',
      'NOBULLY', 'NOOOO', 'NOPERS', 'NoThanks', 'OhBrother', 'OhNo',
      'OkaygeBusiness', 'OverRustle', 'PAINSTINY', 'peepoHug', 'PepOk', 'Pointless',
      'POPPERS', 'PoroPls', 'REE', 'Skip', 'SLUGSTINY', 'SNAP',
      'Stare', 'SURPRISE', 'SWEATSTINY', 'temmieDank', 'TINYING', 'tinyWoah',
      'tonyW', 'UWOTM8', 'VeryPog', 'VIDEOGAMES', 'WEOW', 'WWWWaiting',
      'YAM', 'YEE', 'YeeSmug', 'YesHoney'
    ],
    B: [
      'ACKSHUALLY', 'ApeHands', 'Askers', 'AwShoot', 'BasedWatM8', 'BERN',
      'BLUBSTINY', 'CheckEm', 'ChibiDesti', 'Chud', 'Classic', 'COKEJAW',
      'COOMER', 'DatGeoff', 'diNOWAY', 'DISGUSTINY', 'DURRSTINY', 'ECH',
      'FerretLOL', 'Fishge', 'FlawlessVictory', 'GatoPls', 'GODSTINY', 'GRUG',
      'GSN', 'HACKERMAN', 'IDidntKnowThat', 'IMEANNN', 'IMPRESSED', 'Kappa',
      'KappaRoss', 'Klappa', 'KYSNOW', 'Lonely', 'Memegasm', 'MILKERINO',
      'MOPPING', 'nathanLook', 'nathanTiny1', 'nathanYee', 'NODDERS', 'NoTears',
      'OhKrappa', 'peepoShy', 'PEPE', 'pepeJAM', 'PepeLaugh', 'PepoG',
      'PepoPunch', 'PepoThink', 'PepoTurkey', 'PepoTurtle', 'POTATO', 'RainbowPls',
      'RightThere', 'RIPBOZO', 'SALUTE', 'SCHEMING', 'SHOCKSTINY', 'Smadge',
      'SOTRIGGERED', 'SoyPoint', 'Susge', 'TeddYEE', 'TRUTHED', 'WhoahDude',
      'WICKED', 'WOOF', 'Yoda1'
    ],
    C: [
      'ALARMA', 'AlienPls', 'AngelThump', 'AYAYA', 'BLESSTINY', 'CAUGHT',
      'CHEERSTINY', 'CINEMA', 'Dancer', 'DANKMEMES', 'DOUBT', 'FeelsBirthdayMan',
      'FISHIES', 'ForYou', 'INREALLIFE', 'JAMSTINY', 'LifeIsGreat', 'MiyanoHype',
      'MLADY', 'MMMM', 'NAHH', 'NiceMeMe', 'NOTHINGBURGER', 'peepoRiot',
      'SICKO', 'Sippy', 'SOY', 'SpookerZ', 'WHAAAAT', 'YeeLaugh',
      'YeeMODS'
    ]
  };
  for (const [grade, names] of Object.entries(tiers)) {
    for (const name of names) grades.set(name, grade);
  }
  const priority = Object.freeze(['S+','S','A','B','C']);
  const defaults = Object.freeze(['S+','S','A']);
  // Both the panel preview and the room at Run use this rule. The caller
  // supplies the current roster, so a departure can change the winning tier.
  function randomPool(players, enabled = defaults, emoteOf = p => p.emote) {
    const groups = new Map(priority.map(tier => [tier, []]));
    for (const player of players) groups.get(grades.get(emoteOf(player)))?.push(player);
    const tier = priority.find(t => Array.isArray(enabled) && enabled.includes(t) && groups.get(t).length);
    return {
      tier: tier || '',
      players: groups.get(tier) || [],
      counts: Object.fromEntries(priority.map(t => [t, groups.get(t).length]))
    };
  }
  window.TunnelFit = Object.freeze({
    priority, defaults, randomPool,
    names: Object.freeze([...grades.keys()]),
    has: name => grades.has(name),
    grade: name => grades.get(name) || ''
  });
})();
