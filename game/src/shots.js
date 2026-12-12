// Deterministic screenshot states (?shot=cover|map|reward|boss). Each one is
// a real position reached through the game's own engine — cards actually
// played into the echo queue, a map actually walked, a boss actually faced —
// frozen so the render never differs between takes.

import { makeCard } from './cards.js';
import { playCard, startCombat } from './combat.js';
import { findNode } from './map.js';

function walkToFloor(state, targetFloor) {
  // Walk the leftmost open road, marking rooms done, until targetFloor.
  let current = null;
  for (let floor = 1; floor <= targetFloor; floor++) {
    const options = current
      ? current.next.map(id => findNode(state.map, id))
      : state.map[0];
    if (!options.length) break;
    current = options[0];
    current.done = true;
    state.currentNodeId = current.id;
    state.floor = current.floor;
  }
  return current;
}

function giveDeck(state) {
  const extra = ['crescendo', 'ricochet', 'resonance', 'lowNote', 'listen', 'dissonant', 'bronzeSkin'];
  for (const id of extra) state.deck.push(makeCard(id));
  state.deck[0].upgraded = true;
}

function setHand(state, ids) {
  state.combat.hand = ids.map(([id, up]) => makeCard(id, !!up));
}

export function applyShotState(state, shot, helpers) {
  giveDeck(state);
  state.relics = ['clapper', 'tuningFork'];
  state.potions = ['heal', 'blast'];
  state.gold = 164;
  state.stats = { kills: 9, cardsPlayed: 41, tolls: 23 };

  if (shot === 'cover') {
    walkToFloor(state, 7);
    state.hp = 54;
    startCombat(state, ['silencer', 'husk']);
    const c = state.combat;
    c.enemies[0].hp = 31;
    c.enemies[0].intentIndex = 1; // Attack 11
    c.enemies[1].hp = 26;
    c.enemies[1].vuln = 2;
    c.enemies[1].intentIndex = 0; // Attack 10
    c.block = 9;
    c.strength = 2;
    c.resonance = 2;
    c.turn = 3;
    // Two cards already played this turn sit in the echo queue, tolling next.
    c.energy = 5;
    setHand(state, [['peal', 1], ['brace', 0]]);
    playCard(state, c.hand[0], c.enemies[1]);
    playCard(state, c.hand[0], null);
    c.energy = 2;
    c.enemies[0].hp = 31;
    c.enemies[1].hp = 26;
    setHand(state, [['crescendo', 0], ['ricochet', 0], ['resonance', 0], ['lowNote', 0], ['listen', 1]]);
    c.log = '🔔 Peal+ and Brace the Rope toll again next turn. The Silencer is listening…';
    state.floats = [
      { text: '-13', cls: '', x: 880, y: 205 },
      { text: '🛡+14', cls: 'blockn', x: 232, y: 300 },
    ];
    state.screen = 'combat';
  } else if (shot === 'map') {
    walkToFloor(state, 6);
    state.hp = 58;
    state.screen = 'map';
  } else if (shot === 'reward') {
    walkToFloor(state, 9);
    state.hp = 47;
    helpers.gainRelic('echoStone');
    state.reward = {
      gold: 72,
      potion: 'strength',
      relic: 'echoStone',
      cards: [makeCard('crescendo', true), makeCard('funeral'), makeCard('perfectPitch')],
    };
    state.screen = 'reward';
  } else if (shot === 'boss') {
    walkToFloor(state, 15);
    state.hp = 39;
    startCombat(state, ['ninthBell']);
    const c = state.combat;
    c.enemies[0].hp = 128;
    c.enemies[0].strength = 2;
    c.enemies[0].dissonance = 3;
    c.enemies[0].intentIndex = 4; // Attack 22 (+2 Strength)
    c.block = 14;
    c.strength = 3;
    c.resonance = 2;
    c.pitch = 2;
    c.turn = 6;
    c.energy = 6;
    setHand(state, [['doubleToll', 1], ['anvil', 0], ['hush', 0]]);
    playCard(state, c.hand[0], c.enemies[0]);
    playCard(state, c.hand[0], c.enemies[0]);
    playCard(state, c.hand[0], c.enemies[0]);
    c.energy = 1;
    c.enemies[0].hp = 128;
    setHand(state, [['shatter', 0], ['requiem', 1], ['counterweight', 0], ['needle', 0], ['waxSeal', 0]]);
    c.log = 'Three echoes toll next turn — if you survive the 24-damage strike it is winding up.';
    state.floats = [{ text: '-18', cls: '', x: 700, y: 190 }];
    state.screen = 'combat';
  } else {
    state.screen = 'title';
  }
  state.events = [];
}
