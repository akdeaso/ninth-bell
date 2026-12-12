// Unknown rooms: small foundry stories with a real choice and a real price.
// Each option names its outcome in `apply`, which main.js runs on the state.

export const EVENTS = [
  {
    id: 'crackedBell', icon: '🔔', title: 'The Cracked Bell',
    body: 'A practice bell hangs split down its flank. Striking it would hurt — but the note it makes is one no card in your deck can sing.',
    options: [
      { label: 'Strike it anyway', detail: 'Lose 6 HP. Gain a random upgraded card.',
        apply: s => { s.hp = Math.max(1, s.hp - 6); s.pendingGain = 'upgradedCard'; return 'The crack sings. It costs blood, and it is worth it.'; } },
      { label: 'Mend it with wax', detail: 'Heal 8 HP.',
        apply: s => { s.hp = Math.min(s.maxHp, s.hp + 8); return 'Warm wax, quiet hands. You rest a while.'; } },
      { label: 'Walk past', detail: 'Nothing happens.',
        apply: () => 'Some bells are not yours to ring.' },
    ],
  },
  {
    id: 'ropeBridge', icon: '🪢', title: 'The Rope Bridge',
    body: 'The bridge sways over the casting pit. A bronze strongbox glints halfway across, chained to a fraying rope.',
    options: [
      { label: 'Cross and take it', detail: 'Gain 90 gold, lose 5 HP to the fall you almost take.',
        apply: s => { s.gold += 90; s.hp = Math.max(1, s.hp - 5); return 'The rope holds. Barely. The gold is real.'; } },
      { label: 'Cut the strongbox loose from here', detail: 'Gain 35 gold safely.',
        apply: s => { s.gold += 35; return 'It clatters down, splits, and spills what it can.'; } },
    ],
  },
  {
    id: 'choirPractice', icon: '🎵', title: 'Choir Practice',
    body: 'Hollow choristers rehearse a chord that makes your teeth ache. Their conductor gestures: join, or be joined.',
    options: [
      { label: 'Sing the low part', detail: 'Gain a random card. Lose 4 HP.',
        apply: s => { s.hp = Math.max(1, s.hp - 4); s.pendingGain = 'card'; return 'The chord resolves through you.'; } },
      { label: 'Conduct instead', detail: 'Upgrade a random card in your deck.',
        apply: s => { s.pendingGain = 'upgradeRandom'; return 'They follow your hands. One of your cards rings truer now.'; } },
    ],
  },
  {
    id: 'oilSeller', icon: '🫙', title: 'The Oil Seller',
    body: 'A stooped figure oils the tower ropes, humming. “For the keeper,” she says, “a price in memories, or in coin.”',
    options: [
      { label: 'Pay 60 gold', detail: 'Gain a random relic.',
        apply: s => { if (s.gold < 60) return 'You cannot pay. She shrugs and hums on.'; s.gold -= 60; s.pendingGain = 'relic'; return 'She presses something bronze into your palm.'; } },
      { label: 'Trade a memory', detail: 'Remove a card from your deck, gain 40 gold.',
        apply: s => { s.gold += 40; s.pendingGain = 'removeCard'; return 'You forget a name you loved. The coin is cold.'; } },
      { label: 'Decline politely', detail: 'Heal 5 HP.',
        apply: s => { s.hp = Math.min(s.maxHp, s.hp + 5); return 'She oils your rope for free, out of respect.'; } },
    ],
  },
  {
    id: 'echoWell', icon: '🕳️', title: 'The Echo Well',
    body: 'Shout down the well and your voice returns a turn later, changed. The foundry children dare each other to whisper secrets.',
    options: [
      { label: 'Whisper a secret', detail: 'Gain a random potion and 25 gold.',
        apply: s => { s.gold += 25; s.pendingGain = 'potion'; return 'The well answers with a bottle and old coins.'; } },
      { label: 'Shout your name', detail: 'Heal 10 HP. The tower knows you now.',
        apply: s => { s.hp = Math.min(s.maxHp, s.hp + 10); return 'Your name comes back stronger than you sent it.'; } },
    ],
  },
  {
    id: 'foundryShrine', icon: '🕯️', title: 'Shrine of the First Founder',
    body: 'Candles, castings, a hammer worn smooth by a thousand hands. Offerings here are never wasted, only changed.',
    options: [
      { label: 'Offer 50 gold', detail: 'Heal 16 HP.',
        apply: s => { if (s.gold < 50) return 'Your purse is too light for the shrine.'; s.gold -= 50; s.hp = Math.min(s.maxHp, s.hp + 16); return 'Warmth climbs your arms like struck bronze.'; } },
      { label: 'Offer a card', detail: 'Remove a card, gain a random upgraded card.',
        apply: s => { s.pendingGain = 'swapCard'; return 'The shrine takes, and the shrine gives back.'; } },
      { label: 'Light a candle', detail: 'Gain 30 gold from the offering bowl. The founder would understand.',
        apply: s => { s.gold += 30; return 'Probably.'; } },
    ],
  },
];

export function randomEvent(rng, seenIds) {
  const fresh = EVENTS.filter(e => !seenIds.includes(e.id));
  const pool = fresh.length ? fresh : EVENTS;
  return pool[Math.floor(rng() * pool.length)];
}
