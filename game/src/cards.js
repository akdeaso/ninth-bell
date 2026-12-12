// The card library of The Ninth Bell: every card, relic and potion, plus the
// text a card shows. A card's `fx` is its immediate effect; `echo` says how it
// tolls again at the start of your next turn: 'half' (the rule), 'full'
// (Amplify cards), 'grow' (Crescendo cards, stronger) or 'none' (Mute cards
// and Powers, which never toll).

export const CARD_LIBRARY = {
  // ---- starter deck ----
  peal:      { name: 'Peal', type: 'attack', cost: 1, icon: '🔔', target: 'enemy', echo: 'half',
               fx: { dmg: 6 }, up: { dmg: 9 },
               text: d => `Deal <b>${d}</b> damage.` },
  brace:     { name: 'Brace the Rope', type: 'skill', cost: 1, icon: '🪢', target: 'self', echo: 'half',
               fx: { block: 5 }, up: { block: 8 },
               text: (d, b) => `Gain <b>${b}</b> Block.` },
  // ---- attacks ----
  clapper:   { name: 'Clapper Strike', type: 'attack', cost: 1, icon: '🔨', target: 'enemy', echo: 'half',
               fx: { dmg: 4, vuln: 2 }, up: { dmg: 6, vuln: 3 },
               text: (d, b, f) => `Deal <b>${d}</b> damage. Apply <b>${f.vuln}</b> Vulnerable.` },
  doubleToll:{ name: 'Double Toll', type: 'attack', cost: 1, icon: '🔔', target: 'enemy', echo: 'half',
               fx: { dmg: 3, hits: 2 }, up: { dmg: 4, hits: 2 },
               text: d => `Deal <b>${d}</b> damage twice.` },
  lowNote:   { name: 'Low Note', type: 'attack', cost: 2, icon: '🎵', target: 'all', echo: 'half',
               fx: { dmg: 8 }, up: { dmg: 11 },
               text: d => `Deal <b>${d}</b> damage to ALL enemies.` },
  shatter:   { name: 'Shattercast', type: 'attack', cost: 2, icon: '💥', target: 'enemy', echo: 'none',
               fx: { dmg: 17 }, up: { dmg: 23 },
               text: d => `<b>Mute.</b> Deal <b>${d}</b> damage. Never tolls.` },
  crescendo: { name: 'Crescendo', type: 'attack', cost: 1, icon: '📈', target: 'enemy', echo: 'grow',
               fx: { dmg: 5 }, up: { dmg: 7 },
               text: d => `Deal <b>${d}</b> damage. Its toll is <b>stronger</b>, not weaker.` },
  funeral:   { name: 'Funeral Toll', type: 'attack', cost: 3, icon: '⚰️', target: 'all', echo: 'half',
               fx: { dmg: 13, weak: 2 }, up: { dmg: 17, weak: 3 },
               text: (d, b, f) => `Deal <b>${d}</b> to ALL. Apply <b>${f.weak}</b> Weak to ALL.` },
  needle:    { name: 'Tuning Needle', type: 'attack', cost: 0, icon: '📌', target: 'enemy', echo: 'half',
               fx: { dmg: 3 }, up: { dmg: 5 },
               text: d => `Deal <b>${d}</b> damage.` },
  anvil:     { name: 'Anvil Chorus', type: 'attack', cost: 2, icon: '⚒️', target: 'enemy', echo: 'half',
               fx: { dmg: 9, block: 6 }, up: { dmg: 12, block: 9 },
               text: (d, b) => `Deal <b>${d}</b> damage. Gain <b>${b}</b> Block.` },
  ricochet:  { name: 'Ricochet Peal', type: 'attack', cost: 1, icon: '🪃', target: 'enemy', echo: 'full',
               fx: { dmg: 5 }, up: { dmg: 7 },
               text: d => `<b>Amplify.</b> Deal <b>${d}</b> damage. Tolls at <b>full</b> strength.` },
  dissonant: { name: 'Dissonant Strike', type: 'attack', cost: 1, icon: '🎻', target: 'enemy', echo: 'half',
               fx: { dmg: 6, dissonance: 3 }, up: { dmg: 8, dissonance: 4 },
               text: (d, b, f) => `Deal <b>${d}</b>. Apply <b>${f.dissonance}</b> Dissonance: takes damage whenever a card tolls.` },
  requiem:   { name: 'Requiem', type: 'attack', cost: 2, icon: '🕯️', target: 'enemy', echo: 'half', exhaust: true,
               fx: { dmg: 14, draw: 2 }, up: { dmg: 19, draw: 2 },
               text: d => `Deal <b>${d}</b> damage. Draw <b>2</b>. Exhaust.` },
  // ---- skills ----
  muffle:    { name: 'Muffle', type: 'skill', cost: 1, icon: '🧤', target: 'enemy', echo: 'half',
               fx: { weak: 2, block: 4 }, up: { weak: 3, block: 6 },
               text: (d, b, f) => `Apply <b>${f.weak}</b> Weak. Gain <b>${b}</b> Block.` },
  deepBreath:{ name: 'Deep Breath', type: 'skill', cost: 1, icon: '🌬️', target: 'self', echo: 'half',
               fx: { block: 4, draw: 2 }, up: { block: 6, draw: 2 },
               text: (d, b) => `Gain <b>${b}</b> Block. Draw <b>2</b> cards.` },
  bronzeSkin:{ name: 'Bronze Skin', type: 'skill', cost: 2, icon: '🛡️', target: 'self', echo: 'half',
               fx: { block: 13 }, up: { block: 18 },
               text: (d, b) => `Gain <b>${b}</b> Block.` },
  secondWind:{ name: 'Second Wind', type: 'skill', cost: 0, icon: '🍃', target: 'self', echo: 'none',
               fx: { energy: 1 }, up: { energy: 2 },
               text: (d, b, f) => `<b>Mute.</b> Gain <b>${f.energy}</b> Energy. Never tolls.` },
  listen:    { name: 'Listen Closely', type: 'skill', cost: 1, icon: '👂', target: 'self', echo: 'full',
               fx: { block: 6, draw: 1 }, up: { block: 9, draw: 1 },
               text: (d, b) => `<b>Amplify.</b> Gain <b>${b}</b> Block. Draw <b>1</b>. Tolls at full strength.` },
  waxSeal:   { name: 'Wax Seal', type: 'skill', cost: 1, icon: '🕯️', target: 'self', echo: 'half',
               fx: { block: 7, heal: 2 }, up: { block: 10, heal: 3 },
               text: (d, b, f) => `Gain <b>${b}</b> Block. Heal <b>${f.heal}</b> HP.` },
  tempo:     { name: 'Find the Tempo', type: 'skill', cost: 1, icon: '🥁', target: 'self', echo: 'half',
               fx: { draw: 3 }, up: { draw: 4 },
               text: (d, b, f) => `Draw <b>${f.draw}</b> cards.` },
  counterweight:{ name: 'Counterweight', type: 'skill', cost: 2, icon: '⚖️', target: 'self', echo: 'grow',
               fx: { block: 9 }, up: { block: 12 },
               text: (d, b) => `Gain <b>${b}</b> Block. Its toll is <b>stronger</b>.` },
  hush:      { name: 'Hush', type: 'skill', cost: 1, icon: '🤫', target: 'enemy', echo: 'half',
               fx: { weak: 1, vuln: 1, block: 3 }, up: { weak: 2, vuln: 2, block: 3 },
               text: (d, b, f) => `Apply <b>${f.weak}</b> Weak and <b>${f.vuln}</b> Vulnerable. Gain <b>${b}</b> Block.` },
  // ---- powers (never toll) ----
  resonance: { name: 'Resonance', type: 'power', cost: 1, icon: '〰️', target: 'self', echo: 'none',
               fx: { resonance: 2 }, up: { resonance: 3 },
               text: (d, b, f) => `Whenever a card <b>tolls</b>, gain <b>${f.resonance}</b> Block. Powers never toll.` },
  bellfounder:{ name: 'Bellfounder’s Arms', type: 'power', cost: 1, icon: '💪', target: 'self', echo: 'none',
               fx: { strength: 2 }, up: { strength: 3 },
               text: (d, b, f) => `Gain <b>${f.strength}</b> Strength. Powers never toll.` },
  choir:     { name: 'Phantom Choir', type: 'power', cost: 2, icon: '👻', target: 'self', echo: 'none',
               fx: { choir: 3 }, up: { choir: 5 },
               text: (d, b, f) => `At the start of your turn, ALL enemies take <b>${f.choir}</b> damage. Powers never toll.` },
  perfectPitch:{ name: 'Perfect Pitch', type: 'power', cost: 2, icon: '🎯', target: 'self', echo: 'none',
               fx: { pitch: 2 }, up: { pitch: 3 },
               text: (d, b, f) => `Your <b>tolls</b> deal <b>+${f.pitch}</b> damage. Powers never toll.` },
  ironClapper:{ name: 'Iron Clapper', type: 'power', cost: 1, icon: '⛓️', target: 'self', echo: 'none',
               fx: { strength: 1, block: 6 }, up: { strength: 2, block: 8 },
               text: (d, b, f) => `Gain <b>${f.strength}</b> Strength and <b>${b}</b> Block. Powers never toll.` },
};

export const STARTER_DECK = [
  'peal', 'peal', 'peal', 'peal', 'brace', 'brace', 'brace', 'brace', 'clapper', 'doubleToll',
];

export const REWARD_POOL = [
  'clapper', 'doubleToll', 'lowNote', 'shatter', 'crescendo', 'funeral', 'needle', 'anvil',
  'ricochet', 'dissonant', 'requiem', 'muffle', 'deepBreath', 'bronzeSkin', 'secondWind',
  'listen', 'waxSeal', 'tempo', 'counterweight', 'hush', 'resonance', 'bellfounder',
  'choir', 'perfectPitch', 'ironClapper',
];

export const RELICS = {
  clapper:   { name: 'Bronze Clapper', icon: '🔔', text: 'Start each combat with +1 Energy on turn 1.' },
  earplugs:  { name: 'Wax Earplugs', icon: '🕯️', text: 'Silence can never clear your tolling echoes.' },
  metronome: { name: 'Brass Metronome', icon: '⏱️', text: 'Draw 1 extra card on turn 1 of each combat.' },
  tuningFork:{ name: 'Tuning Fork', icon: '🍴', text: 'Your tolls deal +1 damage.' },
  rope:      { name: 'Velvet Rope', icon: '🪢', text: 'Gain 4 Block at the start of each combat.' },
  ledger:    { name: 'Foundry Ledger', icon: '📒', text: 'Gain 25% more gold from battles.' },
  heart:     { name: 'Cast-Iron Heart', icon: '🖤', text: '+12 Max HP, and heal 12.' },
  thimble:   { name: 'Silver Thimble', icon: '🧵', text: 'Heal 3 HP after every battle.' },
  bellOil:   { name: 'Bell Oil', icon: '🫙', text: 'The first card you play each combat costs 0.' },
  echoStone: { name: 'Echo Stone', icon: '🪨', text: 'Your first toll each turn is at full strength.' },
};

export const POTIONS = {
  heal:    { name: 'Honey Draught', icon: '🍯', text: 'Heal 12 HP.', fx: { heal: 12 } },
  energy:  { name: 'Spark Tonic', icon: '⚡', text: 'Gain 2 Energy.', fx: { energy: 2 } },
  block:   { name: 'Stonebrew', icon: '🧱', text: 'Gain 14 Block.', fx: { block: 14 } },
  strength:{ name: 'Founder’s Fire', icon: '🔥', text: 'Gain 2 Strength.', fx: { strength: 2 } },
  draw:    { name: 'Clearwater', icon: '💧', text: 'Draw 3 cards.', fx: { draw: 3 } },
  blast:   { name: 'Crackpowder', icon: '🧨', text: 'Deal 12 damage to ALL enemies.', fx: { dmgAll: 12 } },
};

let nextUid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: nextUid++, id, upgraded };
}

export function cardDef(card) {
  return CARD_LIBRARY[card.id];
}

export function cardFx(card) {
  const def = cardDef(card);
  return card.upgraded ? { ...def.fx, ...def.up } : { ...def.fx };
}

export function cardName(card) {
  return cardDef(card).name + (card.upgraded ? '+' : '');
}

export function cardText(card) {
  const fx = cardFx(card);
  return cardDef(card).text(fx.dmg || 0, fx.block || 0, fx);
}

export function tollNote(card) {
  const def = cardDef(card);
  if (def.type === 'power') return '♩ power — stays in play';
  if (def.echo === 'none') return '✕ mute — never tolls';
  if (def.echo === 'full') return '🔔 tolls next turn at FULL strength';
  if (def.echo === 'grow') return '🔔 tolls next turn STRONGER';
  return '🔔 tolls again next turn at half strength';
}
