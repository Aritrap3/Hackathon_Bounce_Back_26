/* ==========================================================================
   SPRINGBACK  -  10_data.js
   All the words and numbers that make each chapter different.
   The four chapters match the four ideas on the Bounce Back slide:
   a person, an ecosystem, a community and a food system.
   ========================================================================== */

SB.HAZARDS = {
  enemy:   { label: 'Challenges',      tip: 'Grumpy clouds float around. Land on top of one to turn it into growth.' },
  debris:  { label: 'Falling hazards', tip: 'A warning lane shows where something will drop.' },
  wind:    { label: 'Strong wind',     tip: 'Gusts push you backwards, toward the gaps.' },
  flood:   { label: 'Flooding',        tip: 'Water rises over the low ground. Get to high ground.' },
  heat:    { label: 'Heat and fire',   tip: 'Vents flash a warning, then burst. Wait for the flash to end.' },
  drought: { label: 'Dry ground',      tip: 'Cracked ground crumbles soon after you land. Keep moving.' },
  falls:   { label: 'Falls',           tip: 'Missing a platform costs a heart.' },
  all:     { label: 'Everything',      tip: 'Helps in every kind of weather.' }
};

/* What each kind of boost card does in the game (numbers used by the sim). */
SB.CARD_EFFECTS = {
  heart:      { extraHearts: 1 },
  net:        { net: true },
  regen:      { regenEvery: 22 },
  springy:    { bounceMul: 1.10 },
  shield:     { shield: 1 },
  warning:    { warnMul: 1.7 },
  windbreak:  { windMul: 0.3 },
  floodguard: { floodMul: 0.6 },
  magnet:     { magnet: 150 }
};

SB.CHAPTERS = [
  /* ------------------------------------------------------------------ 1 */
  {
    id: 'person', n: 1,
    name: "Mia's Comeback",
    place: 'Rainy Day Road',
    subject: 'A person',
    tagline: 'A rough week, then a fresh start.',
    story: "Mia sprained her ankle right before the big game, and the rainy days keep piling up. Help her bounce back, one small step at a time.",
    goal: 'Reach the sunrise and help Mia feel strong again.',
    outcomeWin: 'Mia bounced back.',
    helper: { one: 'friend', many: 'friends', line: 'A friend who checks in on Mia.' },
    enemy: { name: 'Worry Cloud', turned: 'Worry turned into confidence!' },
    forecast: [
      { id: 'enemy', level: 2, label: 'Worry clouds' },
      { id: 'debris', level: 1, label: 'Hail showers' }
    ],
    plan: ['rest', 'calm', 'friend'],
    cards: [
      { id: 'rest',   name: 'Rest Up',         type: 'heart',   helps: ['all'],             real: 'Sleep helps your body and mind recover.',               game: 'Gain 1 extra heart.' },
      { id: 'friend', name: 'Talk to a Friend', type: 'net',     helps: ['falls'],           real: 'Sharing a hard day makes it feel lighter.',              game: 'Your first fall costs no heart.' },
      { id: 'fuel',   name: 'Healthy Fuel',    type: 'regen',   helps: ['all'],             real: 'Good food gives you energy to keep going.',              game: 'Win back a heart every 22 seconds.' },
      { id: 'goals',  name: 'Small Goals',     type: 'springy', helps: ['falls'],           real: 'Little wins add up to big strength.',                    game: 'Bounce 10 percent higher.' },
      { id: 'calm',   name: 'Calm Breathing',  type: 'shield',  helps: ['enemy', 'debris'], real: 'A calm mind handles stress better.',                     game: 'Block the first hit you take.' },
      { id: 'plan',   name: 'Make a Plan',     type: 'warning', helps: ['debris'],          real: 'Knowing what is coming makes it easier to handle.',      game: 'Warnings last 70 percent longer.' }
    ],
    facts: [
      'Resilience does not mean you never fall down. It means you get back up, and asking for help is part of being strong.',
      'Sleep, healthy food, moving your body and people who care about you all help you recover from a hard time.'
    ],
    palette: {
      stormTop: '#202a4b', stormBot: '#566f9c', dawnTop: '#ff8f70', dawnBot: '#ffd7a1',
      hillFar: '#3a4a78', hillNear: '#2f3e66', soil: '#5a4466', soilEdge: '#463553',
      cap: '#7fd88f', capShade: '#5dbb78', accent: '#ffb84d'
    },
    level: {
      seed: 1101, length: 3600, startY: 430,
      gap: [0.50, 0.66], width: [210, 320], y: [290, 450], dyUp: 70, dyDown: 90, minGap: 48,
      stones: 0, springs: 2, helperAt: [0.2, 0.52, 0.82],
      enemies: { kind: 'hover', spacing: 650 },
      vents: null,
      debris: { first: 8, min: 5.5, max: 8, warn: 1.1 },
      wind: null, flood: null,
      hints: [
        { x: 140,  text: 'Steer left and right. Bo bounces on its own.', touch: 'Hold the arrow buttons to steer. Bo bounces on its own.' },
        { x: 900,  text: 'Tap Space just before you land for a Super Bounce.', touch: 'Tap the up button just before you land for a Super Bounce.' },
        { x: 1700, text: 'Land on top of a grumpy cloud to turn it into growth.', touch: 'Land on top of a grumpy cloud to turn it into growth.' },
        { x: 2400, text: 'Fall in a gap and you lose a heart, then you bounce back.', touch: 'Fall in a gap and you lose a heart, then you bounce back.' }
      ]
    }
  },
  /* ------------------------------------------------------------------ 2 */
  {
    id: 'ecosystem', n: 2,
    name: 'Wildflower Wetlands',
    place: 'The Scorched Marsh',
    subject: 'An ecosystem',
    tagline: 'Nature has been bouncing back for millions of years.',
    story: 'A long drought and a wildfire left this wetland dry and scorched. Give nature a boost and become part of its recovery.',
    goal: 'Reach the sunrise and help the wetland grow green again.',
    outcomeWin: 'The wetland bounced back.',
    helper: { one: 'pollinator', many: 'pollinators', line: 'A pollinator that helps plants regrow.' },
    enemy: { name: 'Smoke Cloud', turned: 'Smoke turned into fresh growth!' },
    forecast: [
      { id: 'drought', level: 2, label: 'Cracked, crumbling ground' },
      { id: 'heat', level: 2, label: 'Ember vents' },
      { id: 'enemy', level: 2, label: 'Smoke clouds' }
    ],
    plan: ['seeds', 'firebreak', 'roots'],
    cards: [
      { id: 'seeds',      name: 'Native Seeds',      type: 'heart',   helps: ['all'],             real: 'A mix of native plants makes a habitat stronger.',        game: 'Gain 1 extra heart.' },
      { id: 'pollinators', name: 'Pollinator Patch', type: 'regen',   helps: ['all'],             real: 'Flowers feed pollinators, and pollinators help plants regrow.', game: 'Win back a heart every 22 seconds.' },
      { id: 'firebreak',  name: 'Firebreak Strip',   type: 'shield',  helps: ['heat', 'enemy'],   real: 'A cleared strip can slow a fire down.',                   game: 'Block the first hit you take.' },
      { id: 'roots',      name: 'Deep Roots',        type: 'springy', helps: ['drought', 'falls'], real: 'Roots hold soil together and help it store water.',      game: 'Bounce 10 percent higher.' },
      { id: 'spreaders',  name: 'Seed Spreaders',    type: 'magnet',  helps: ['all'],             real: 'Birds and animals carry seeds to new places.',            game: 'Sparks drift toward you.' },
      { id: 'stream',     name: 'Spring-fed Stream', type: 'net',     helps: ['falls', 'drought'], real: 'A reliable water source helps a habitat through dry spells.', game: 'Your first fall costs no heart.' }
    ],
    facts: [
      'Many ecosystems recover after fire or drought. Healthy, varied ones tend to recover faster.',
      'Native plants support pollinators and hold soil in place, so planting them helps a habitat heal.'
    ],
    palette: {
      stormTop: '#2a2322', stormBot: '#6b5a4f', dawnTop: '#ffa45c', dawnBot: '#ffe0a8',
      hillFar: '#4a3d38', hillNear: '#3a302c', soil: '#5b4231', soilEdge: '#46321f',
      cap: '#9bd36a', capShade: '#76b84f', accent: '#ffd166'
    },
    level: {
      seed: 2202, length: 4100, startY: 430,
      gap: [0.55, 0.72], width: [170, 290], y: [270, 450], dyUp: 70, dyDown: 90, minGap: 52,
      stones: 3, springs: 1, helperAt: [0.2, 0.52, 0.82],
      enemies: { kind: 'hover', spacing: 850 },
      vents: { spacing: 800, period: 2.8, on: 1.0, warn: 0.9 },
      debris: null, wind: null, flood: null,
      hints: [
        { x: 900, text: 'Cracked ground crumbles soon after you land. Keep moving.', touch: 'Cracked ground crumbles soon after you land. Keep moving.' }
      ]
    }
  },
  /* ------------------------------------------------------------------ 3 */
  {
    id: 'community', n: 3,
    name: 'Harbor Town',
    place: 'Storm Season',
    subject: 'A community',
    tagline: 'Prepare together. Look out for each other.',
    story: 'Storm season has arrived. Towns that prepare together and look out for each other do not just survive, they come back stronger.',
    goal: 'Reach the sunrise and help Harbor Town rebuild.',
    outcomeWin: 'Harbor Town bounced back.',
    helper: { one: 'neighbor', many: 'neighbors', line: 'A neighbor who needs a hand.' },
    enemy: { name: 'Storm Cell', turned: 'A storm turned into a plan!' },
    forecast: [
      { id: 'wind', level: 3, label: 'Strong gusts' },
      { id: 'flood', level: 3, label: 'Rising water' },
      { id: 'debris', level: 2, label: 'Flying debris' },
      { id: 'enemy', level: 1, label: 'Storm cells' }
    ],
    plan: ['shutters', 'sandbags', 'siren'],
    cards: [
      { id: 'shutters',  name: 'Storm Shutters',    type: 'windbreak',  helps: ['wind'],            real: 'Shutters protect windows from wind and flying debris.',   game: 'Gusts push you 70 percent less.' },
      { id: 'sandbags',  name: 'Sandbags and Barriers', type: 'floodguard', helps: ['flood'],       real: 'Barriers can hold back rising water.',                    game: 'Floodwater rises much lower.' },
      { id: 'kits',      name: 'Emergency Kits',    type: 'heart',      helps: ['all'],             real: 'Water, food and a flashlight help families through outages.', game: 'Gain 1 extra heart.' },
      { id: 'siren',     name: 'Community Alerts',  type: 'warning',    helps: ['debris', 'flood', 'wind'], real: 'Early warnings give people time to act.',         game: 'Warnings last 70 percent longer.' },
      { id: 'neighbors', name: 'Neighbor Network',  type: 'net',        helps: ['falls'],           real: 'Checking on each other means nobody faces a storm alone.', game: 'Your first fall costs no heart.' },
      { id: 'shelter',   name: 'High-Ground Shelter', type: 'shield',   helps: ['debris', 'enemy'], real: 'A safe shelter keeps people out of harm\'s way.',         game: 'Block the first hit you take.' }
    ],
    facts: [
      'Communities that make plans and check on each other tend to recover faster after a storm.',
      'A simple kit with water, food, a flashlight and a battery radio can help a family get through a power outage.'
    ],
    palette: {
      stormTop: '#1a2540', stormBot: '#4b6a8f', dawnTop: '#ff9d7a', dawnBot: '#ffe2b0',
      hillFar: '#2c3f66', hillNear: '#25344f', soil: '#4b4f66', soilEdge: '#3a3d52',
      cap: '#78c9a0', capShade: '#58ad84', accent: '#ff8a65'
    },
    level: {
      seed: 3303, length: 4700, startY: 400,
      gap: [0.55, 0.72], width: [180, 300], y: [250, 440], dyUp: 70, dyDown: 90, minGap: 52,
      stones: 0, springs: 1, helperAt: [0.2, 0.52, 0.82],
      enemies: { kind: 'hover', spacing: 1300 },
      vents: null,
      debris: { first: 7, min: 4.5, max: 6.5, warn: 1.0 },
      wind: { first: 6, every: 10, warn: 1.3, dur: 2.2, accel: 520 },
      flood: { first: 10, every: 18, warn: 2.2, rise: 1.4, hold: 2.4, fall: 1.8, peak: 240, base: 600 },
      hints: [
        { x: 700, text: 'Wind and water are coming. Watch for the warnings.', touch: 'Wind and water are coming. Watch for the warnings.' }
      ]
    }
  },
  /* ------------------------------------------------------------------ 4 */
  {
    id: 'food', n: 4,
    name: 'Harvest Valley',
    place: 'Heat and Flood',
    subject: 'A food system',
    tagline: 'Safe, healthy food for everyone, even in hard times.',
    story: 'Heat waves and flash floods are putting this valley\'s farms at risk. A resilient food system keeps safe, nutritious food on every table, whatever the weather.',
    goal: 'Reach the sunrise and get the harvest to everyone.',
    outcomeWin: 'Harvest Valley bounced back.',
    helper: { one: 'farmer', many: 'farmers', line: 'A farmer who needs a hand.' },
    enemy: { name: 'Pest Swarm', turned: 'Pests turned into compost!' },
    forecast: [
      { id: 'heat', level: 3, label: 'Scorching heat' },
      { id: 'flood', level: 2, label: 'Flash floods' },
      { id: 'drought', level: 2, label: 'Dry, cracked fields' },
      { id: 'enemy', level: 2, label: 'Pest swarms' }
    ],
    plan: ['shade', 'drainage', 'diversity'],
    cards: [
      { id: 'diversity', name: 'Crop Diversity',    type: 'heart',      helps: ['all'],             real: 'Growing many crops spreads the risk if one fails.',        game: 'Gain 1 extra heart.' },
      { id: 'seedbank',  name: 'Seed Bank',         type: 'net',        helps: ['falls'],           real: 'Stored seeds let farmers replant after a disaster.',       game: 'Your first fall costs no heart.' },
      { id: 'drainage',  name: 'Raised Beds and Drainage', type: 'floodguard', helps: ['flood'],    real: 'Raised beds drain better when the rain pours.',            game: 'Floodwater rises much lower.' },
      { id: 'coop',      name: 'Food Co-op',        type: 'regen',      helps: ['all'],             real: 'Sharing food and tools keeps neighbors fed.',              game: 'Win back a heart every 22 seconds.' },
      { id: 'soil',      name: 'Healthy Soil',      type: 'springy',    helps: ['drought', 'falls'], real: 'Healthy soil holds water and recovers faster.',           game: 'Bounce 10 percent higher.' },
      { id: 'shade',     name: 'Shade Cloth',       type: 'shield',     helps: ['heat', 'enemy'],   real: 'Shade protects crops and people from extreme heat.',       game: 'Block the first hit you take.' }
    ],
    facts: [
      'Growing a mix of crops spreads risk, so one bad season does not wipe out everything.',
      'Seed banks keep seeds safe so farmers can replant after floods, droughts and other disasters.'
    ],
    palette: {
      stormTop: '#4a2f2a', stormBot: '#c98c4a', dawnTop: '#ffc46b', dawnBot: '#fff0c4',
      hillFar: '#8a5a3a', hillNear: '#6e4730', soil: '#6a4a2e', soilEdge: '#52391f',
      cap: '#b7d65a', capShade: '#93b444', accent: '#7bd88f'
    },
    level: {
      seed: 4404, length: 5200, startY: 430,
      gap: [0.58, 0.76], width: [160, 270], y: [270, 450], dyUp: 70, dyDown: 90, minGap: 54,
      stones: 3, springs: 1, helperAt: [0.2, 0.52, 0.82],
      enemies: { kind: 'patrol', spacing: 700 },
      vents: { spacing: 900, period: 2.8, on: 1.0, warn: 0.9 },
      debris: null, wind: null,
      flood: { first: 12, every: 20, warn: 2.2, rise: 1.4, hold: 2.2, fall: 1.8, peak: 215, base: 600 },
      hints: [
        { x: 800, text: 'Heat vents flash, then burst. Wait for the flash to end.', touch: 'Heat vents flash, then burst. Wait for the flash to end.' }
      ]
    }
  }
];

SB.FINALE = {
  title: 'Resilient together',
  text: 'You helped a person, an ecosystem, a community and a food system bounce back. Resilience grows when we prepare, share and look out for each other.',
  nextSteps: [
    'Check in on a friend who had a rough week.',
    'Plant something native, or help keep a local habitat clean.',
    'Learn the plan your family or school has for storms.',
    'Share food, tools or time with a neighbor.'
  ]
};

SB.chapterById = function (id) {
  for (var i = 0; i < SB.CHAPTERS.length; i++) if (SB.CHAPTERS[i].id === id) return SB.CHAPTERS[i];
  return null;
};
