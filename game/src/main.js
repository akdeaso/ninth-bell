// The Ninth Bell — a roguelike deckbuilder where every card you play tolls
// again next turn. This module owns the run state and wires input to the
// combat engine and the screens; cards.js, enemies.js, map.js, combat.js,
// events.js, audio.js and render.js each do one job.

import { POTIONS, RELICS, REWARD_POOL, STARTER_DECK, cardDef, cardName, makeCard } from './cards.js';
import { cardCost, drawCards, endPlayerTurn, playCard, startCombat } from './combat.js';
import { encounterForFloor } from './enemies.js';
import { randomEvent } from './events.js';
import { findNode, generateMap } from './map.js';
import {
  combatScreen, deckPickerScreen, deckViewScreen, endScreen, eventScreen,
  mapScreen, restScreen, rewardScreen, shopScreen, titleScreen, treasureScreen,
} from './render.js';
import { applyShotState } from './shots.js';
import {
  blockSound, defeatToll, hurtSound, isMuted, playCardSound, resetRung,
  setMuted, tollSound, victoryChime,
} from './audio.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newRunState(seed) {
  const rng = mulberry32(seed);
  return {
    rng, seed,
    screen: 'title',
    hp: 72, maxHp: 72, gold: 99,
    deck: STARTER_DECK.map(id => makeCard(id)),
    relics: [], potions: ['heal'],
    map: generateMap(rng),
    currentNodeId: null, floor: 0, act: 1,
    combat: null, selectedUid: null, reward: null, shop: null,
    event: null, seenEvents: [], treasureRelic: null,
    overlay: null, pendingGain: null, eventMessage: '',
    events: [], floats: [], muted: isMuted(),
    stats: { kills: 0, cardsPlayed: 0, tolls: 0 },
  };
}

let state = newRunState(Math.floor(Math.random() * 1e9));
const app = document.getElementById('app');

function pick(list) {
  return list[Math.floor(state.rng() * list.length)];
}

function randomRewardCards(count, upgradedChance = 0.12) {
  const pool = [...REWARD_POOL];
  const cards = [];
  for (let i = 0; i < count; i++) {
    const id = pool.splice(Math.floor(state.rng() * pool.length), 1)[0];
    cards.push(makeCard(id, state.rng() < upgradedChance));
  }
  return cards;
}

function unownedRelic() {
  const pool = Object.keys(RELICS).filter(id => !state.relics.includes(id));
  return pool.length ? pick(pool) : null;
}

function gainRelic(id) {
  if (!id || state.relics.includes(id)) return;
  state.relics.push(id);
  if (id === 'heart') {
    state.maxHp += 12;
    state.hp = Math.min(state.maxHp, state.hp + 12);
  }
}

function render() {
  let html;
  if (state.overlay === 'deck') html = deckViewScreen(state);
  else if (state.overlay === 'upgrade') html = deckPickerScreen(state, '🔨 Choose a card to upgrade', 'upgrade-card');
  else if (state.overlay === 'remove') html = deckPickerScreen(state, '✂️ Choose a card to remove', 'remove-card');
  else if (state.screen === 'title') html = titleScreen(state);
  else if (state.screen === 'map') html = mapScreen(state);
  else if (state.screen === 'combat') html = combatScreen(state);
  else if (state.screen === 'reward') html = rewardScreen(state);
  else if (state.screen === 'rest') html = restScreen(state);
  else if (state.screen === 'shop') html = shopScreen(state);
  else if (state.screen === 'event') html = eventScreen(state);
  else if (state.screen === 'treasure') html = treasureScreen(state);
  else if (state.screen === 'won') html = endScreen(state, true);
  else if (state.screen === 'lost') html = endScreen(state, false);
  else html = titleScreen(state);
  app.innerHTML = html;
  state.floats = [];
}

function drainEvents() {
  const floats = [];
  let enemySlot = 0;
  for (const ev of state.events) {
    if (ev.kind === 'enemyHit' && ev.amount > 0) {
      floats.push({ text: `-${ev.amount}`, cls: '', x: 640 + enemySlot * 90, y: 210 });
      enemySlot++;
    } else if (ev.kind === 'playerHit' && ev.amount > 0) {
      floats.push({ text: `-${ev.amount}`, cls: 'hurt', x: 120, y: 250 });
      hurtSound();
    } else if (ev.kind === 'block') {
      floats.push({ text: `🛡+${ev.amount}`, cls: 'blockn', x: 110, y: 300 });
      blockSound();
    } else if (ev.kind === 'played') playCardSound();
    else if (ev.kind === 'tolled') tollSound();
  }
  state.events = [];
  state.floats = floats;
}

function afterCombatCheck(nodeKind) {
  const c = state.combat;
  if (!c || !c.over) return false;
  if (c.over === 'lost') {
    state.screen = 'lost';
    defeatToll();
    return true;
  }
  // Won.
  if (state.relics.includes('thimble')) state.hp = Math.min(state.maxHp, state.hp + 3);
  if (nodeKind === 'boss') {
    state.screen = 'won';
    victoryChime();
    return true;
  }
  let gold = nodeKind === 'elite' ? 55 + Math.floor(state.rng() * 30)
    : 18 + Math.floor(state.rng() * 22) + state.floor;
  if (state.relics.includes('ledger')) gold = Math.round(gold * 1.25);
  state.gold += gold;
  let potion = null;
  if (state.rng() < 0.35 && state.potions.length < 3) {
    potion = pick(Object.keys(POTIONS));
    state.potions.push(potion);
  }
  let relic = null;
  if (nodeKind === 'elite') {
    relic = unownedRelic();
    gainRelic(relic);
  }
  state.reward = { gold, potion, relic, cards: randomRewardCards(3) };
  state.screen = 'reward';
  return true;
}

function enterNode(nodeId) {
  const node = findNode(state.map, nodeId);
  if (!node) return;
  node.done = true;
  state.currentNodeId = nodeId;
  state.floor = node.floor;
  state.selectedUid = null;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    state.combatKind = node.kind;
    startCombat(state, encounterForFloor(node.floor, node.kind, state.rng));
    state.screen = 'combat';
  } else if (node.kind === 'rest') {
    state.screen = 'rest';
  } else if (node.kind === 'shop') {
    state.shop = {
      cards: randomRewardCards(4).map(card => ({
        card,
        price: cardDef(card).cost >= 2 ? 85 : cardDef(card).type === 'power' ? 110 : 55,
      })),
      relic: unownedRelic() ? { id: unownedRelic(), price: 150 } : null,
    };
    state.screen = 'shop';
  } else if (node.kind === 'event') {
    state.event = randomEvent(state.rng, state.seenEvents);
    state.seenEvents.push(state.event.id);
    state.screen = 'event';
  } else if (node.kind === 'treasure') {
    state.treasureRelic = unownedRelic() || 'heart';
    state.screen = 'treasure';
  }
}

function applyPendingGain() {
  const gain = state.pendingGain;
  state.pendingGain = null;
  if (!gain) return;
  if (gain === 'card') state.deck.push(randomRewardCards(1)[0]);
  else if (gain === 'upgradedCard') state.deck.push(makeCard(pick(REWARD_POOL), true));
  else if (gain === 'relic') gainRelic(unownedRelic());
  else if (gain === 'potion' && state.potions.length < 3) state.potions.push(pick(Object.keys(POTIONS)));
  else if (gain === 'upgradeRandom') {
    const plain = state.deck.filter(c => !c.upgraded);
    if (plain.length) pick(plain).upgraded = true;
  } else if (gain === 'removeCard' || gain === 'swapCard') {
    state.overlay = 'remove';
    state.afterRemove = gain === 'swapCard' ? 'upgradedCard' : null;
  }
}

function tryPlayCard(card) {
  const def = cardDef(card);
  if (state.combat.energy < cardCost(state, card)) {
    state.combat.log = `Not enough Energy for ${cardName(card)} (cost ${cardCost(state, card)}).`;
    render();
    return;
  }
  if (def.target === 'enemy' && state.combat.enemies.filter(e => e.hp > 0).length > 1) {
    state.selectedUid = state.selectedUid === card.uid ? null : card.uid;
    state.combat.log = `Choose a target for ${cardName(card)} — or press its number again to cancel.`;
    render();
    return;
  }
  state.selectedUid = null;
  playCard(state, card, null);
  drainEvents();
  if (!afterCombatCheck(state.combatKind)) render();
  else render();
}

function usePotionAt(index) {
  const id = state.potions[index];
  if (!id) return;
  const fx = POTIONS[id].fx;
  if (state.screen !== 'combat' && !fx.heal) return;
  state.potions.splice(index, 1);
  if (fx.heal) state.hp = Math.min(state.maxHp, state.hp + fx.heal);
  if (state.combat) {
    const c = state.combat;
    if (fx.energy) c.energy += fx.energy;
    if (fx.block) c.block += fx.block;
    if (fx.strength) c.strength += fx.strength;
    if (fx.draw) drawCards(state, fx.draw);
    if (fx.dmgAll) {
      for (const enemy of c.enemies) if (enemy.hp > 0) {
        enemy.hp -= fx.dmgAll;
        state.events.push({ kind: 'enemyHit', enemy, amount: fx.dmgAll });
      }
      if (c.enemies.every(e => e.hp <= 0)) c.over = 'won';
    }
    c.log = `Used ${POTIONS[id].name}: ${POTIONS[id].text}`;
  }
  drainEvents();
  if (state.screen === 'combat' && afterCombatCheck(state.combatKind)) { render(); return; }
  render();
}

const actions = {
  start() {
    resetRung();
    state.screen = 'map';
    playCardSound();
    render();
  },
  restart() {
    const muted = state.muted;
    state = newRunState(Math.floor(Math.random() * 1e9));
    state.muted = muted;
    state.screen = 'map';
    render();
  },
  'continue-act'() {
    const act = state.act + 1;
    const deck = state.deck;
    const relics = state.relics;
    const stats = state.stats;
    const hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.4));
    const maxHp = state.maxHp;
    const gold = state.gold;
    state = newRunState(Math.floor(Math.random() * 1e9));
    Object.assign(state, { act, deck, relics, stats, hp, maxHp, gold, screen: 'map' });
    render();
  },
  node(el) {
    enterNode(el.dataset.node);
    render();
  },
  card(el) {
    const card = state.combat.hand.find(c => c.uid === Number(el.dataset.uid));
    if (card) tryPlayCard(card);
  },
  enemy(el) {
    if (state.selectedUid == null) return;
    const card = state.combat.hand.find(c => c.uid === state.selectedUid);
    const target = state.combat.enemies.find(e =>
      e.id === el.dataset.enemy && e.maxHp === Number(el.dataset.maxhp) && e.hp > 0);
    state.selectedUid = null;
    if (card && target) {
      playCard(state, card, target);
      drainEvents();
      afterCombatCheck(state.combatKind);
    }
    render();
  },
  endturn() {
    state.selectedUid = null;
    endPlayerTurn(state);
    drainEvents();
    afterCombatCheck(state.combatKind);
    render();
  },
  potion(el) {
    usePotionAt(Number(el.dataset.index));
  },
  deck() {
    state.overlay = state.overlay === 'deck' ? null : 'deck';
    render();
  },
  mapview() {
    if (state.screen === 'combat') {
      state.combat.log = 'The road waits. Finish this fight first — the mini-map shows where you stand.';
      render();
    }
  },
  mute() {
    state.muted = !state.muted;
    setMuted(state.muted);
    render();
  },
  'close-overlay'() {
    state.overlay = null;
    render();
  },
  'reward-card'(el) {
    const card = state.reward.cards.find(c => c.uid === Number(el.dataset.uid));
    if (card) state.deck.push(card);
    state.reward = null;
    state.screen = 'map';
    render();
  },
  'skip-reward'() {
    state.reward = null;
    state.screen = 'map';
    render();
  },
  'rest-heal'() {
    state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.3));
    state.screen = 'map';
    render();
  },
  'rest-upgrade'() {
    state.overlay = 'upgrade';
    state.afterOverlay = 'map';
    render();
  },
  'rest-remove'() {
    state.overlay = 'remove';
    state.afterOverlay = 'map';
    render();
  },
  'upgrade-card'(el) {
    const card = state.deck.find(c => c.uid === Number(el.dataset.uid));
    if (card) card.upgraded = true;
    state.overlay = null;
    if (state.afterOverlay) { state.screen = state.afterOverlay; state.afterOverlay = null; }
    render();
  },
  'remove-card'(el) {
    const uid = Number(el.dataset.uid);
    state.deck = state.deck.filter(c => c.uid !== uid);
    state.overlay = null;
    if (state.afterRemove) {
      state.pendingGain = state.afterRemove;
      state.afterRemove = null;
      applyPendingGain();
    }
    if (state.afterOverlay) { state.screen = state.afterOverlay; state.afterOverlay = null; }
    else if (state.screen === 'event') state.screen = 'map';
    render();
  },
  'shop-card'(el) {
    const index = state.shop.cards.findIndex(item => item.card.uid === Number(el.dataset.uid));
    if (index < 0) return;
    const item = state.shop.cards[index];
    if (state.gold < item.price) return;
    state.gold -= item.price;
    state.deck.push(item.card);
    state.shop.cards.splice(index, 1);
    render();
  },
  'shop-relic'() {
    if (!state.shop.relic || state.gold < state.shop.relic.price) return;
    state.gold -= state.shop.relic.price;
    gainRelic(state.shop.relic.id);
    state.shop.relic = null;
    render();
  },
  'shop-remove'() {
    if (state.gold < 75) return;
    state.gold -= 75;
    state.overlay = 'remove';
    render();
  },
  'leave-shop'() {
    state.shop = null;
    state.screen = 'map';
    render();
  },
  'event-option'(el) {
    const option = state.event.options[Number(el.dataset.index)];
    state.eventMessage = option.apply(state);
    state.event = null;
    applyPendingGain();
    if (!state.overlay) state.screen = 'map';
    render();
  },
  'take-treasure'() {
    gainRelic(state.treasureRelic);
    state.treasureRelic = null;
    state.screen = 'map';
    render();
  },
  none() {},
};

app.addEventListener('click', event => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const handler = actions[el.dataset.action];
  if (handler) handler(el);
});

window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (key === 'm') { actions.mute(); return; }
  if (key === 'd') { actions.deck(); return; }
  if (key === 'escape') {
    state.selectedUid = null;
    state.overlay = null;
    render();
    return;
  }
  if (state.screen !== 'combat' || state.overlay) return;
  if (key === 'e' || key === ' ') {
    event.preventDefault();
    actions.endturn();
    return;
  }
  const index = Number(key) - 1;
  if (index >= 0 && index < state.combat.hand.length) {
    tryPlayCard(state.combat.hand[index]);
  }
});

// Deterministic screenshot states (?shot=cover|map|reward|boss&seed=7) are
// real positions built by shots.js through the same engine the player uses.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  document.body.classList.add('shot');
  state = newRunState(Number(params.get('seed') || 7));
  applyShotState(state, shot, { enterNode, randomRewardCards, gainRelic, pick });
}
render();
