// The combat engine. The one rule everything hangs on: TOLLING — every card
// you play (except Mute cards and Powers) enters the echo queue and tolls
// again, free, at the start of your next turn at half strength. Amplify cards
// toll at full strength, Crescendo cards toll stronger, and the Silencer can
// wipe the queue — so the order you play, and what you save, is the plan.

import { cardDef, cardFx, cardName } from './cards.js';
import { currentIntent, spawnEnemy } from './enemies.js';

export function shuffle(deck, rng) {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function startCombat(state, enemyIds) {
  const scale = 1 + (state.act - 1) * 0.35;
  state.combat = {
    enemies: enemyIds.map(id => spawnEnemy(id, state.rng, scale)),
    drawPile: shuffle(state.deck, state.rng),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    echoQueue: [],
    energy: 0,
    maxEnergy: 3,
    turn: 0,
    block: 0,
    strength: 0,
    weak: 0,
    vuln: 0,
    resonance: 0,
    choir: 0,
    pitch: 0,
    firstCardFree: state.relics.includes('bellOil'),
    log: '',
    over: null,
  };
  if (state.relics.includes('rope')) state.combat.block += 4;
  beginPlayerTurn(state, true);
}

export function drawCards(state, count) {
  const c = state.combat;
  for (let i = 0; i < count; i++) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = shuffle(c.discardPile, state.rng);
      c.discardPile = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function scaled(value, mode, isFirstToll, state) {
  if (!value) return 0;
  if (mode === 'full') return value;
  if (mode === 'grow') return value + Math.ceil(value / 2);
  if (isFirstToll && state.relics.includes('echoStone')) return value;
  return Math.ceil(value / 2);
}

// Apply one effect bundle. `mode` is 'play' for a card played from hand, or
// the echo mode when it tolls. Returns a short human summary for the log.
export function applyFx(state, fx, target, mode, cardLabel) {
  const c = state.combat;
  const isToll = mode !== 'play';
  const firstToll = isToll && !c.tolledThisTurn;
  const notes = [];
  const targets = target === 'all'
    ? c.enemies.filter(e => e.hp > 0)
    : target && target.hp > 0 ? [target] : [];

  if (fx.dmg) {
    let per = isToll ? scaled(fx.dmg, mode, firstToll, state) : fx.dmg;
    if (!isToll) per += c.strength;
    if (!isToll && c.weak > 0) per = Math.floor(per * 0.75);
    if (isToll) per += c.pitch + (state.relics.includes('tuningFork') ? 1 : 0);
    const hits = fx.hits || 1;
    for (const enemy of targets) {
      for (let h = 0; h < hits; h++) damageEnemy(state, enemy, per);
    }
    if (targets.length) notes.push(`${per}${hits > 1 ? '×' + hits : ''} damage`);
  }
  if (fx.block) {
    const amount = isToll ? scaled(fx.block, mode, firstToll, state) : fx.block;
    c.block += amount;
    notes.push(`+${amount} Block`);
    state.events.push({ kind: 'block', amount });
  }
  if (!isToll || mode === 'full') {
    if (fx.draw) { drawCards(state, fx.draw); notes.push(`draw ${fx.draw}`); }
    if (fx.energy) { c.energy += fx.energy; notes.push(`+${fx.energy} Energy`); }
  }
  if (fx.heal) {
    const amount = isToll ? scaled(fx.heal, mode, firstToll, state) : fx.heal;
    state.hp = Math.min(state.maxHp, state.hp + amount);
    notes.push(`heal ${amount}`);
  }
  for (const enemy of targets) {
    if (fx.vuln) enemy.vuln += isToll ? scaled(fx.vuln, mode, firstToll, state) : fx.vuln;
    if (fx.weak) enemy.weak += isToll ? scaled(fx.weak, mode, firstToll, state) : fx.weak;
    if (fx.dissonance) enemy.dissonance += fx.dissonance;
  }
  if (fx.vuln && targets.length) notes.push('Vulnerable');
  if (fx.weak && targets.length) notes.push('Weak');
  if (fx.dissonance && targets.length) notes.push('Dissonance');
  if (!isToll) {
    if (fx.strength) { c.strength += fx.strength; notes.push(`+${fx.strength} Strength`); }
    if (fx.resonance) { c.resonance += fx.resonance; notes.push('Resonance'); }
    if (fx.choir) { c.choir += fx.choir; notes.push('Phantom Choir'); }
    if (fx.pitch) { c.pitch += fx.pitch; notes.push('Perfect Pitch'); }
  }
  if (isToll) {
    c.tolledThisTurn = true;
    if (c.resonance) c.block += c.resonance;
    for (const enemy of c.enemies) {
      if (enemy.hp > 0 && enemy.dissonance) damageEnemy(state, enemy, enemy.dissonance, true);
    }
    state.stats.tolls++;
  }
  void cardLabel;
  return notes.join(', ');
}

export function damageEnemy(state, enemy, raw, piercing = false) {
  let amount = raw;
  if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  if (!piercing && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, amount);
    enemy.block -= absorbed;
    amount -= absorbed;
  }
  enemy.hp -= amount;
  state.events.push({ kind: 'enemyHit', enemy, amount: raw, dealt: amount });
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    state.stats.kills++;
  }
  checkCombatEnd(state);
}

export function damagePlayer(state, raw) {
  const c = state.combat;
  let amount = raw;
  if (c.vuln > 0) amount = Math.floor(amount * 1.5);
  if (c.block > 0) {
    const absorbed = Math.min(c.block, amount);
    c.block -= absorbed;
    amount -= absorbed;
  }
  state.hp -= amount;
  state.events.push({ kind: 'playerHit', amount });
  if (state.hp <= 0) {
    state.hp = 0;
    c.over = 'lost';
  }
}

export function cardCost(state, card) {
  const c = state.combat;
  if (c && c.firstCardFree) return 0;
  return cardDef(card).cost;
}

export function playCard(state, card, target) {
  const c = state.combat;
  const def = cardDef(card);
  const cost = cardCost(state, card);
  if (c.energy < cost || c.over) return false;
  c.energy -= cost;
  c.firstCardFree = false;
  c.hand = c.hand.filter(h => h.uid !== card.uid);
  const fx = cardFx(card);
  const chosen = def.target === 'all' ? 'all'
    : def.target === 'enemy' ? (target || c.enemies.find(e => e.hp > 0))
    : null;
  const summary = applyFx(state, fx, chosen, 'play', cardName(card));
  state.stats.cardsPlayed++;
  if (def.type === 'power' || def.exhaust) c.exhaustPile.push(card);
  else c.discardPile.push(card);
  if (def.type !== 'power' && def.echo !== 'none') {
    c.echoQueue.push({ card, targetId: chosen && chosen !== 'all' ? chosen.id + chosen.maxHp : null });
    c.log = `${cardName(card)}: ${summary}. 🔔 It will toll again next turn.`;
  } else if (def.echo === 'none' && def.type !== 'power') {
    c.log = `${cardName(card)}: ${summary}. Mute — it will not toll.`;
  } else {
    c.log = `${cardName(card)}: ${summary}.`;
  }
  state.events.push({ kind: 'played', card });
  checkCombatEnd(state);
  return true;
}

export function tollEchoes(state) {
  const c = state.combat;
  const queue = c.echoQueue;
  c.echoQueue = [];
  c.tolledThisTurn = false;
  const summaries = [];
  for (const echo of queue) {
    if (c.over) break;
    const def = cardDef(echo.card);
    let target = null;
    if (def.target === 'all') target = 'all';
    else if (def.target === 'enemy') {
      target = c.enemies.find(e => e.hp > 0 && e.id + e.maxHp === echo.targetId)
        || c.enemies.find(e => e.hp > 0);
    }
    const summary = applyFx(state, cardFx(echo.card), target, def.echo, cardName(echo.card));
    summaries.push(`${cardName(echo.card)} tolls (${summary})`);
    state.events.push({ kind: 'tolled', card: echo.card });
  }
  if (summaries.length) c.log = '🔔 ' + summaries.join(' · ');
  return summaries;
}

export function beginPlayerTurn(state, first = false) {
  const c = state.combat;
  c.turn++;
  c.block = first ? c.block : 0;
  c.energy = c.maxEnergy + (first && state.relics.includes('clapper') ? 1 : 0);
  if (!first) tollEchoes(state);
  if (c.choir > 0 && !first) {
    for (const enemy of c.enemies) if (enemy.hp > 0) damageEnemy(state, enemy, c.choir, true);
  }
  if (c.over) return;
  drawCards(state, 5 + (first && state.relics.includes('metronome') ? 1 : 0));
  if (first) c.log = 'Your move. Every card you play tolls again next turn.';
}

export function endPlayerTurn(state) {
  const c = state.combat;
  if (c.over) return;
  c.discardPile.push(...c.hand);
  c.hand = [];
  // Enemies act on the intents they showed you.
  for (const enemy of c.enemies) {
    if (enemy.hp <= 0 || c.over) continue;
    enemy.block = 0;
    const intent = currentIntent(enemy);
    enemy.intentIndex++;
    if (intent.kind === 'attack') {
      let dmg = intent.dmg;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      for (let h = 0; h < (intent.hits || 1); h++) damagePlayer(state, dmg);
      c.log = `${enemy.name} attacks for ${dmg}${intent.hits > 1 ? '×' + intent.hits : ''}.`;
    } else if (intent.kind === 'block') {
      enemy.block += intent.block;
      c.log = `${enemy.name} guards (${intent.block} Block).`;
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.strength;
      c.log = `${enemy.name} grows stronger (+${intent.strength} Strength).`;
    } else if (intent.kind === 'weak') {
      c.weak += intent.weak;
      c.log = `${enemy.name} weakens you.`;
    } else if (intent.kind === 'vuln') {
      c.vuln += intent.vuln;
      c.log = `${enemy.name} marks you Vulnerable.`;
    } else if (intent.kind === 'silence') {
      if (state.relics.includes('earplugs')) {
        c.log = `${enemy.name} tries to silence your echoes — your Wax Earplugs hold.`;
      } else if (c.echoQueue.length) {
        c.log = `${enemy.name} SILENCES your ${c.echoQueue.length} tolling echo${c.echoQueue.length > 1 ? 'es' : ''}!`;
        c.echoQueue = [];
      } else {
        c.log = `${enemy.name} listens for echoes. There are none.`;
      }
    }
    state.events.push({ kind: 'enemyActed', enemy });
  }
  // Statuses tick down at the end of the round.
  for (const enemy of c.enemies) {
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vuln > 0) enemy.vuln--;
  }
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  if (!c.over) beginPlayerTurn(state);
}

export function checkCombatEnd(state) {
  const c = state.combat;
  if (!c || c.over) return;
  if (c.enemies.every(e => e.hp <= 0)) c.over = 'won';
  if (state.hp <= 0) c.over = 'lost';
}

export function usePotion(state, potionId) {
  const c = state.combat;
  const index = state.potions.indexOf(potionId);
  if (index < 0 || !c || c.over) return false;
  state.potions.splice(index, 1);
  return true;
}
