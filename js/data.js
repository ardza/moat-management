/* Moat Management - game data & writing */
(function () {
  'use strict';
  // Unit stat arrays are indexed by level-1 (levels 1..3).
  const CARDS = {
    archer:  { id: 'archer', name: 'Archer', kind: 'unit', cost: 1, rarity: 0, hp: [30, 50, 80], dmg: [5, 9, 17], rate: [0.7, 0.6, 0.5], range: [3.4, 3.7, 4.0],
      desc: 'Shoots the nearest threat. Overqualified, underpaid.' },
    wall:    { id: 'wall', name: 'Cabinet', kind: 'unit', cost: 1, rarity: 0, hp: [70, 160, 340],
      desc: 'Blocks a lane. Enemies must chew through it. Filed under "Obstacles".' },
    trap:    { id: 'trap', name: 'Tripwire', kind: 'trap', cost: 1, rarity: 0, dmg: [18, 28, 44], charges: [3, 5, 8],
      desc: 'Hurts whoever walks over it. Has a liability waiver.' },
    frost:   { id: 'frost', name: 'Thermostat', kind: 'unit', cost: 1, rarity: 1, hp: [30, 45, 70], slow: [0.35, 0.5, 0.65], range: [2.1, 2.4, 2.8], dmg: [1, 2, 4], rate: [0.9, 0.9, 0.9],
      desc: 'Slows enemies nearby. Set to "Passive Aggressive".' },
    cannon:  { id: 'cannon', name: 'Trebuchet', kind: 'unit', cost: 2, rarity: 1, hp: [40, 60, 90], dmg: [14, 26, 46], rate: [2.4, 2.1, 1.8], range: [4.6, 4.8, 5.0], splash: [1.0, 1.2, 1.4],
      desc: 'Slow splash damage. Great vs crowds and armor.', lock: 'Reach wave 3' },
    ballista:{ id: 'ballista', name: 'Ballista', kind: 'unit', cost: 2, rarity: 2, hp: [40, 60, 90], dmg: [11, 20, 36], rate: [2.0, 1.8, 1.5],
      desc: 'Pierces everything ahead in its lane. Expense approved.', lock: 'Beat the first boss' },
    banner:  { id: 'banner', name: 'Poster', kind: 'unit', cost: 1, rarity: 1, hp: [25, 40, 60], buff: [0.25, 0.4, 0.6],
      desc: 'Neighbours (all 8) deal more damage and shoot faster. "Hang in there."', lock: 'Merge 5 times (total)' },
    bomb:    { id: 'bomb', name: 'Boom', kind: 'spell', cost: 2, rarity: 0, target: true, dmg: 45, radius: 1.5,
      desc: 'Drop on the board. 45 damage in a blast. Not a metaphor.' },
    zap:     { id: 'zap', name: 'Shock', kind: 'spell', cost: 1, rarity: 0, dmg: 22, chain: 4,
      desc: 'Zaps the 4 enemies closest to your keep. Static, mostly.' },
    mend:    { id: 'mend', name: 'Wellness', kind: 'spell', cost: 1, rarity: 1, heal: 0.4,
      desc: 'Heals every defender 40% and the keep 2. Mandatory fun.' },
    coffee:  { id: 'coffee', name: 'Coffee', kind: 'spell', cost: 0, rarity: 1, gain: 2,
      desc: 'Free. Gain 2 energy. Side effects include everything.' },
    stall:   { id: 'stall', name: 'Meeting', kind: 'spell', cost: 1, rarity: 1, secs: 3,
      desc: 'Freezes every enemy for 3s. Could have been an email.', lock: 'Defeat 60 enemies (total)' },
    brain:   { id: 'brain', name: 'Brainstorm', kind: 'spell', cost: 0, rarity: 1,
      desc: 'Free. Toss your hand, draw 4 fresh cards. Synergy!', lock: 'Play 2 runs' }
  };
  const REWARD_ORDER = ['archer', 'wall', 'trap', 'frost', 'cannon', 'ballista', 'banner', 'bomb', 'zap', 'mend', 'coffee', 'stall', 'brain'];
  const START_UNLOCKED = ['archer', 'wall', 'trap', 'frost', 'bomb', 'zap', 'mend', 'coffee'];
  const START_DECK = ['archer', 'archer', 'archer', 'wall', 'wall', 'trap', 'trap', 'frost', 'bomb', 'zap', 'coffee'];
  for (const k in CARDS) CARDS[k].art = k === 'brain' ? 'brain' : k;

  // Unlock checks against save stats
  const UNLOCKS = {
    cannon: s => s.bestWave >= 3,
    ballista: s => s.bosses >= 1,
    banner: s => s.merges >= 5,
    stall: s => s.kills >= 60,
    brain: s => s.runs >= 2
  };
  function unlockProgress(id, s) {
    switch (id) {
      case 'cannon': return Math.min(s.bestWave, 3) + '/3 waves';
      case 'ballista': return Math.min(s.bosses, 1) + '/1 boss';
      case 'banner': return Math.min(s.merges, 5) + '/5 merges';
      case 'stall': return Math.min(s.kills, 60) + '/60 kills';
      case 'brain': return Math.min(s.runs, 2) + '/2 runs';
    }
    return '';
  }

  const ENEMIES = {
    intern:  { id: 'intern', name: 'Intern', hp: 22, speed: 0.42, dps: 6, keep: 1, size: 0.62, cost: 1 },
    bat:     { id: 'bat', name: 'Bat', hp: 12, speed: 0.78, dps: 0, keep: 1, size: 0.6, fly: true, cost: 1 },
    auditor: { id: 'auditor', name: 'Auditor', hp: 52, speed: 0.3, dps: 10, keep: 2, size: 0.66, cost: 2 },
    shaman:  { id: 'shaman', name: 'HR Shaman', hp: 38, speed: 0.28, dps: 4, keep: 1, size: 0.64, cost: 2.5, healer: true },
    slime:   { id: 'slime', name: 'Merger', hp: 64, speed: 0.26, dps: 7, keep: 2, size: 0.7, cost: 2.5, split: true },
    slimelet:{ id: 'slimelet', name: 'Synergy', hp: 18, speed: 0.42, dps: 4, keep: 1, size: 0.5, cost: 0 },
    orc:     { id: 'orc', name: 'Regional Manager', hp: 175, speed: 0.2, dps: 16, keep: 4, size: 0.82, armor: 3, cost: 5 },
    boss1:   { id: 'boss1', name: 'The Regional Director', hp: 950, speed: 0.12, dps: 26, keep: 10, size: 1.35, armor: 1, boss: true, summon: 6 },
    boss2:   { id: 'boss2', name: 'The Acquisitions Dragon', hp: 2300, speed: 0.11, dps: 20, keep: 15, size: 1.5, armor: 2, boss: true, breath: 7 }
  };
  const ENEMY_FROM = { intern: 1, bat: 2, auditor: 3, shaman: 4, slime: 5, orc: 6 };

  const RELICS = {
    espresso: { id: 'espresso', name: 'Espresso Machine', desc: 'Energy refills 25% faster.' },
    hardhat:  { id: 'hardhat', name: 'Hard Hats', desc: 'Keep max HP +6 and heal 6.' },
    whetstone:{ id: 'whetstone', name: 'Whetstone Subscription', desc: 'All your damage +20%.' },
    intern:   { id: 'intern', name: 'Intern Program', desc: 'Each wave starts with a free Archer somewhere. He asked for college credit.' },
    directions:{ id: 'directions', name: 'Bad Directions', desc: 'Enemies walk 12% slower. The signs were unclear.' },
    headhunter:{ id: 'headhunter', name: 'Headhunter', desc: 'Card rewards offer 4 choices instead of 3.' }
  };

  const WAVE_NAMES = ['Orientation', 'Bats in the Belfry', 'The Audit', 'Mandatory Fun', 'Merger Season', 'Downsizing', 'Synergy', 'Hostile Takeover', 'Quarterly Review', 'Performance Review', 'Rightsizing', 'Offsite', 'Reorg', 'Brand Refresh', 'Final Notice'];
  const BOSS_INTRO = {
    boss1: ['THE REGIONAL DIRECTOR', 'Wants to "touch base." With a mace.'],
    boss2: ['THE ACQUISITIONS DRAGON', 'Hostile takeover. The hostile part is literal.']
  };
  const TIPS = [
    'Drag a card onto the grid. Thumbs only.',
    'Same type on same type merges. Three touching fuse into one stronger one.',
    'Enemies march down. Don\'t let them reach the keep. HR is watching.',
    'Cabinets block the lane. Tripwires don\'t. Choose accordingly.',
    'Tap a card to select it, then tap the grid. Dragging is for show-offs.'
  ];
  const LOSE_LINES = [
    'You have been restructured.', 'Your position has been eliminated, along with the building.', 'The keep has been acquired.',
    'Thanks for your service. Please return your lanyard.', 'The moat was, in hindsight, a line item.',
    'Your keep is now a co-working space.', 'Synergy was not achieved.', 'Management regrets to inform you.'
  ];
  const WIN_LINES = ['Wave cleared. Nobody got a bonus.', 'Cleared. The paperwork alone is brutal.', 'Done. Please fill out the incident report.', 'Cleared. Morale is a rumor.'];
  const SKIP_LINES = ['Skip: the keep gets a quick nap (+2 HP)', 'Skip: file nothing (+2 HP)'];

  window.DATA = { CARDS, REWARD_ORDER, START_UNLOCKED, START_DECK, UNLOCKS, unlockProgress, ENEMIES, ENEMY_FROM, RELICS, WAVE_NAMES, BOSS_INTRO, TIPS, LOSE_LINES, WIN_LINES, SKIP_LINES };
})();
