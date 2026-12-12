// All drawing: the top bar, the combat stage (hero, enemies with intents, the
// tolling echo queue, the fanned hand), the branching map, and every choice
// screen between fights. Pure string building from state — main.js wires the
// clicks back in through data-action attributes.

import { POTIONS, RELICS, cardDef, cardName, cardText, tollNote } from './cards.js';
import { currentIntent, enemyArtSvg, heroArtSvg } from './enemies.js';
import { FLOORS, NODE_KINDS, findNode, mapPathsSvg, miniMapSvg, nodePosition, openNodes } from './map.js';
import { cardCost } from './combat.js';

export function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

function backdrop() {
  let stars = '';
  let seed = 42;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 90; i++) {
    stars += `<circle cx="${Math.floor(rand() * 1280)}" cy="${Math.floor(rand() * 520)}" r="${(rand() * 1.6 + 0.5).toFixed(1)}" fill="#cfe0ff" opacity="${(rand() * 0.7 + 0.2).toFixed(2)}"/>`;
  }
  return `<svg class="stars" width="1280" height="800">${stars}
    <circle cx="1120" cy="96" r="44" fill="#f3e5c3" opacity="0.9"/>
    <circle cx="1104" cy="84" r="40" fill="#101a2e" opacity="0.55"/></svg>
    <svg class="tower" width="1280" height="800" viewBox="0 0 1280 800">
      <path d="M60 800 L96 300 L150 300 L186 800Z" fill="#0d1626"/>
      <path d="M84 300 L123 196 L162 300Z" fill="#0d1626"/>
      <path d="M1090 800 L1126 340 L1180 340 L1216 800Z" fill="#0d1626"/>
      <path d="M1114 340 L1153 240 L1192 340Z" fill="#0d1626"/>
      <g fill="#ffd97a" opacity="0.75">
        <rect x="116" y="380" width="12" height="18"/><rect x="116" y="460" width="12" height="18"/>
        <rect x="1146" y="420" width="12" height="18"/><rect x="1146" y="520" width="12" height="18"/>
      </g></svg>`;
}

export function topBar(state) {
  const hpPct = Math.max(0, Math.round((state.hp / state.maxHp) * 100));
  const relics = state.relics.map(id =>
    `<div class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</div>`).join('');
  const potions = state.potions.map((id, i) =>
    `<button class="iconbtn" data-action="potion" data-index="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)}">${POTIONS[id].icon}</button>`).join('');
  return `<div class="topbar">
    <span class="brand">🔔 THE NINTH BELL</span>
    <div class="hpbar"><i style="width:${hpPct}%"></i><span>${state.hp} / ${state.maxHp} HP</span></div>
    <span class="pill">🪙 <b>${state.gold}</b> gold</span>
    <span class="pill">🏯 Floor <b>${state.floor}/${FLOORS}</b>${state.act > 1 ? ` · Act ${state.act}` : ''}</span>
    <div class="relicrow">${relics}</div>
    <div class="spacer"></div>
    ${potions}
    <button class="iconbtn" data-action="deck">🂠 Deck (${state.deck.length})</button>
    <button class="iconbtn" data-action="mapview">🗺 Map</button>
    <button class="iconbtn" data-action="mute">${state.muted ? '🔇' : '🔊'}</button>
  </div>`;
}

export function cardHtml(state, card, { inHand = false, index = 0, handSize = 1, action = 'card' } = {}) {
  const def = cardDef(card);
  const cost = state.combat && inHand ? cardCost(state, card) : def.cost;
  const playable = !inHand || (state.combat && state.combat.energy >= cost);
  const mid = (handSize - 1) / 2;
  const angle = inHand ? (index - mid) * 4.2 : 0;
  const lift = inHand ? Math.abs(index - mid) * 7 : 0;
  const style = inHand
    ? `transform:rotate(${angle}deg) translateY(${lift}px); z-index:${10 + index}`
    : '';
  const selected = state.selectedUid === card.uid ? ' selected' : '';
  return `<button class="card ${def.type}${playable ? '' : ' unplayable'}${selected}" style="${style}"
      data-action="${action}" data-uid="${card.uid}" data-id="${card.id}"
      aria-label="${esc(cardName(card))}, cost ${cost}">
    <span class="cost">${cost}</span>
    ${inHand ? `<span class="keyhint">${index + 1}</span>` : ''}
    <div class="cname">${esc(cardName(card))}</div>
    <div class="ctype">${def.type}${def.exhaust ? ' · exhaust' : ''}</div>
    <div class="cart">${def.icon}</div>
    <div class="ctext">${cardText(card)}</div>
    <div class="toll">${tollNote(card)}</div>
  </button>`;
}

function statusChips(state) {
  const c = state.combat;
  const chips = [];
  if (c.block > 0) chips.push(`<span class="chip block">🛡 ${c.block} Block</span>`);
  if (c.strength) chips.push(`<span class="chip buff">💪 ${c.strength} Strength</span>`);
  if (c.resonance) chips.push(`<span class="chip buff">〰 Resonance ${c.resonance}</span>`);
  if (c.choir) chips.push(`<span class="chip buff">👻 Choir ${c.choir}</span>`);
  if (c.pitch) chips.push(`<span class="chip buff">🎯 Pitch +${c.pitch}</span>`);
  if (c.weak) chips.push(`<span class="chip debuff">🌫 Weak ${c.weak}</span>`);
  if (c.vuln) chips.push(`<span class="chip debuff">🎯 Vulnerable ${c.vuln}</span>`);
  return chips.join('') || '<span class="chip">no statuses</span>';
}

function enemyChips(enemy) {
  const chips = [];
  if (enemy.block > 0) chips.push(`<span class="chip block">🛡 ${enemy.block}</span>`);
  if (enemy.strength) chips.push(`<span class="chip buff">💪 +${enemy.strength}</span>`);
  if (enemy.weak) chips.push(`<span class="chip debuff">🌫 Weak ${enemy.weak}</span>`);
  if (enemy.vuln) chips.push(`<span class="chip debuff">🎯 Vuln ${enemy.vuln}</span>`);
  if (enemy.dissonance) chips.push(`<span class="chip debuff">🎻 Dissonance ${enemy.dissonance}</span>`);
  return chips.length ? `<div class="statusrow">${chips.join('')}</div>` : '';
}

function intentClass(intent) {
  if (intent.kind === 'attack') return '';
  if (intent.kind === 'buff') return ' buff';
  return ' calm';
}

export function combatScreen(state) {
  const c = state.combat;
  const targeting = state.selectedUid != null;
  const enemies = c.enemies.filter(e => e.hp > 0).map(enemy => {
    const intent = currentIntent(enemy);
    const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    return `<div class="enemy${enemy.boss ? ' boss' : ''}${targeting ? ' targetable' : ''}"
        data-action="enemy" data-enemy="${enemy.id}" data-maxhp="${enemy.maxHp}">
      <div><span class="intent${intentClass(intent)}">${intent.label}</span></div>
      <div class="enemy-art">${enemyArtSvg(enemy, enemy.boss ? 238 : 196)}</div>
      <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' 💀' : ''}</div>
      <div class="hpbar"><i style="width:${hpPct}%"></i><span>${enemy.hp} / ${enemy.maxHp} HP</span></div>
      ${enemyChips(enemy)}
    </div>`;
  }).join('');
  const echoes = c.echoQueue.length
    ? c.echoQueue.map(echo => {
        const def = cardDef(echo.card);
        const note = def.echo === 'full' ? 'FULL' : def.echo === 'grow' ? 'STRONGER' : 'half';
        return `<span class="echo-chip">🔔 <b>${esc(cardName(echo.card))}</b> tolls at ${note} strength</span>`;
      }).join('')
    : '<span class="echo-empty">nothing tolling yet — play a card and it rings again next turn</span>';
  const hand = c.hand.map((card, i) =>
    cardHtml(state, card, { inHand: true, index: i, handSize: c.hand.length })).join('');
  const floats = (state.floats || []).map(f =>
    `<div class="floatnum ${f.cls}" style="left:${f.x}px; top:${f.y}px">${f.text}</div>`).join('');
  return `${backdrop()}${topBar(state)}
  <div class="stage">
    <div class="hero-col">
      <div class="hero-card">
        ${heroArtSvg(132)}
        <div class="hero-name">THE BELLKEEPER</div>
        <div class="hero-sub">keeper of the eight bells</div>
        <div class="statusrow">${statusChips(state)}</div>
      </div>
      <div class="minimap"><h4>ROAD TO THE NINTH BELL</h4>${miniMapSvg(state.map, state.currentNodeId)}</div>
    </div>
    <div class="combat-log">${esc(c.log)}</div>
    <div class="ground"></div>
    <div class="enemies">${enemies}</div>
    <div class="echo-strip">
      <div class="echo-title">🔔 TOLLING<br>NEXT TURN</div>${echoes}
    </div>
    ${floats}
  </div>
  <div class="hand-zone">
    <div class="energy"><div class="energy-orb">${c.energy}/${c.maxEnergy}</div><small>ENERGY</small></div>
    <div class="pile draw"><div class="pile-card">🂠</div><small>Draw pile · ${c.drawPile.length}</small></div>
    <div class="hand">${hand}</div>
    <div class="pile discard"><div class="pile-card">🂠</div><small>Discard · ${c.discardPile.length}</small></div>
    <button class="endturn" data-action="endturn">END TURN<small>KEY: E · ENEMIES ACT</small></button>
  </div>`;
}

export function titleScreen(state) {
  return `${backdrop()}${topBar(state)}
  <div class="screen">
    <div style="margin-top:8px">${heroArtSvg(168)}</div>
    <h1>THE NINTH BELL</h1>
    <div class="tagline">Every card you play tolls again next turn.</div>
    <div class="rule-card">
      Climb <b>15 floors</b> of the foundry tower to face <b>The Silent Ninth</b>.
      Cards you play enter the <b>echo queue</b> and <b>toll again free</b> at the start of
      your next turn at half strength — <b>Amplify</b> cards toll at full strength,
      <b>Crescendo</b> cards toll stronger, <b>Mute</b> cards never toll.
      Watch each enemy's <b>intent</b>: the Silencer wipes your echoes clean.
    </div>
    <button class="bigbtn" data-action="start">🔔 BEGIN THE CLIMB</button>
    <div class="controls-hint">Click a card, then its target · Keys 1–9 play cards · E ends turn · D deck · M mute</div>
  </div>`;
}

export function mapScreen(state) {
  const open = openNodes(state.map, state.currentNodeId);
  const width = 940;
  const height = 716;
  let nodes = '';
  for (const floor of state.map) {
    for (const node of floor) {
      const p = nodePosition(node, width, height);
      const isOpen = open.includes(node.id);
      const cls = node.kind === 'boss' ? ' boss' : '';
      const stateCls = node.id === state.currentNodeId ? ' current'
        : isOpen ? ' open' : node.done ? ' done' : '';
      nodes += `<button class="map-node${cls}${stateCls}" style="left:${p.x}px; top:${p.y}px"
        data-action="node" data-node="${node.id}" ${isOpen ? '' : 'disabled'}
        title="Floor ${node.floor}: ${NODE_KINDS[node.kind].label}">${NODE_KINDS[node.kind].icon}</button>`;
    }
  }
  const legend = Object.values(NODE_KINDS).map(k => `${k.icon} ${k.label}`).join('<br>');
  return `${backdrop()}${topBar(state)}
  <div class="map-wrap">
    <div class="map-side">
      <h2>Choose your road up</h2>
      <p>Floor ${state.floor} of ${FLOORS}. Gold rooms are open to you.
      Elites guard relics; rest sites heal or upgrade a card; the merchant
      sells what the foundry cast. Every road ends at the same bell.</p>
      <div class="legend">${legend}</div>
      <p style="margin-top:14px">🂠 Deck: ${state.deck.length} cards<br>
      🔔 Tolls rung this run: ${state.stats.tolls}</p>
    </div>
    <div class="map-field">${mapPathsSvg(state.map, width, height, open, state.currentNodeId)}${nodes}</div>
  </div>`;
}

export function rewardScreen(state) {
  const r = state.reward;
  const cards = r.cards.map(card =>
    cardHtml(state, card, { action: 'reward-card' })).join('');
  const relic = r.relic
    ? `<div class="rule-card">💀 Elite reward — relic gained: <b>${RELICS[r.relic].icon} ${esc(RELICS[r.relic].name)}</b><br>${esc(RELICS[r.relic].text)}</div>`
    : '';
  return `${backdrop()}${topBar(state)}
  <div class="screen">
    <h2 style="margin-top:34px">🏆 The room falls silent</h2>
    <div class="tagline">+${r.gold} gold${r.potion ? ` · potion found: ${POTIONS[r.potion].icon} ${esc(POTIONS[r.potion].name)}` : ''}</div>
    ${relic}
    <div class="tagline" style="font-size:20px; margin-top:18px">Add one card to your deck — it will toll like the rest:</div>
    <div class="choice-row">${cards}</div>
    <button class="bigbtn" data-action="skip-reward" style="font-size:19px; padding:12px 30px">Skip — keep the deck lean</button>
  </div>`;
}

export function restScreen(state) {
  return `${backdrop()}${topBar(state)}
  <div class="screen">
    <h2 style="margin-top:60px">🔥 Rest site</h2>
    <div class="tagline">The ropes creak. Somewhere above, a bell that never rings.</div>
    <div class="panel" style="margin-top:26px">
      <button class="optbtn" data-action="rest-heal">❤️ <b>Rest</b> — heal ${Math.round(state.maxHp * 0.3)} HP (30% of max)</button>
      <button class="optbtn" data-action="rest-upgrade">🔨 <b>Re-cast</b> — upgrade a card in your deck permanently</button>
      <button class="optbtn" data-action="rest-remove">✂️ <b>Cut a rope</b> — remove a card from your deck</button>
    </div>
  </div>`;
}

export function deckPickerScreen(state, title, action) {
  const cards = state.deck.map(card =>
    cardHtml(state, card, { action })).join('');
  return `${backdrop()}${topBar(state)}
  <div class="overlay">
    <h2 style="font-size:34px; color:var(--gold2)">${esc(title)}</h2>
    <div class="deck-grid">${cards}</div>
    <button class="bigbtn" data-action="close-overlay" style="font-size:18px; padding:11px 28px">Back</button>
  </div>`;
}

export function deckViewScreen(state) {
  const sorted = [...state.deck].sort((a, b) => cardName(a).localeCompare(cardName(b)));
  const cards = sorted.map(card => cardHtml(state, card, { action: 'none' })).join('');
  return `${backdrop()}${topBar(state)}
  <div class="overlay">
    <h2 style="font-size:34px; color:var(--gold2)">🂠 Your deck — ${state.deck.length} cards</h2>
    <div class="tagline" style="font-size:18px">Every one of these tolls again the turn after you play it.</div>
    <div class="deck-grid">${cards}</div>
    <button class="bigbtn" data-action="close-overlay" style="font-size:18px; padding:11px 28px">Close (D)</button>
  </div>`;
}

export function shopScreen(state) {
  const items = state.shop.cards.map((item, i) => `
    <div class="shop-item">
      ${cardHtml(state, item.card, { action: 'shop-card' })}
      <div class="price${state.gold < item.price ? ' cant' : ''}">🪙 ${item.price} gold</div>
    </div>`).join('');
  const relic = state.shop.relic ? `
    <div class="shop-item"><div class="panel" style="width:196px; text-align:center">
      <div style="font-size:54px">${RELICS[state.shop.relic.id].icon}</div>
      <div style="font-size:19px; color:var(--gold2)">${esc(RELICS[state.shop.relic.id].name)}</div>
      <div style="color:var(--muted); font-size:15px; line-height:1.4">${esc(RELICS[state.shop.relic.id].text)}</div>
      <button class="iconbtn" data-action="shop-relic" style="margin-top:10px">Buy relic</button>
    </div><div class="price${state.gold < state.shop.relic.price ? ' cant' : ''}">🪙 ${state.shop.relic.price} gold</div></div>` : '';
  return `${backdrop()}${topBar(state)}
  <div class="screen">
    <h2 style="margin-top:26px">🛒 The Foundry Merchant</h2>
    <div class="tagline" style="font-size:19px">“Cast fresh this morning. They ring true — twice.”</div>
    <div class="shop-grid">${items}${relic}</div>
    <div style="display:flex; gap:14px; margin-top:20px">
      <button class="bigbtn" data-action="shop-remove" style="font-size:18px; padding:12px 26px">✂️ Remove a card — 75 gold</button>
      <button class="bigbtn" data-action="leave-shop" style="font-size:18px; padding:12px 26px">Leave the shop</button>
    </div>
  </div>`;
}

export function eventScreen(state) {
  const ev = state.event;
  const options = ev.options.map((opt, i) =>
    `<button class="optbtn" data-action="event-option" data-index="${i}"><b>${esc(opt.label)}</b><br>${esc(opt.detail)}</button>`).join('');
  return `${backdrop()}${topBar(state)}
  <div class="screen">
    <div style="font-size:76px; margin-top:44px">${ev.icon}</div>
    <h2>${esc(ev.title)}</h2>
    <div class="rule-card">${esc(ev.body)}</div>
    <div>${options}</div>
  </div>`;
}

export function treasureScreen(state) {
  const relic = RELICS[state.treasureRelic];
  return `${backdrop()}${topBar(state)}
  <div class="screen">
    <div style="font-size:84px; margin-top:70px">🎁</div>
    <h2>A cast-bronze chest</h2>
    <div class="rule-card">Inside, wrapped in velvet: <b>${relic.icon} ${esc(relic.name)}</b><br>${esc(relic.text)}</div>
    <button class="bigbtn" data-action="take-treasure">Take the relic</button>
  </div>`;
}

export function endScreen(state, won) {
  const s = state.stats;
  const score = s.kills * 40 + state.floor * 60 + s.tolls * 5 + (won ? 500 : 0);
  return `${backdrop()}${topBar(state)}
  <div class="screen">
    <div style="font-size:88px; margin-top:36px">${won ? '🔔' : '🤫'}</div>
    <h1 style="font-size:58px; margin-top:4px">${won ? 'THE NINTH BELL RINGS' : 'SILENCED'}</h1>
    <div class="tagline">${won
      ? 'For the first time in a hundred years, all nine bells toll together.'
      : `The climb ends on floor ${state.floor}. The bells keep your echo.`}</div>
    <div class="stats-row">
      <div class="stat"><b>${state.floor}</b><span>floor reached</span></div>
      <div class="stat"><b>${s.kills}</b><span>enemies felled</span></div>
      <div class="stat"><b>${s.cardsPlayed}</b><span>cards played</span></div>
      <div class="stat"><b>${s.tolls}</b><span>echoes tolled</span></div>
      <div class="stat"><b>${score}</b><span>score</span></div>
    </div>
    ${won ? '<button class="bigbtn" data-action="continue-act">🔔 CLIMB AGAIN — ACT ' + (state.act + 1) + ' (harder)</button>' : ''}
    <button class="bigbtn" data-action="restart">${won ? 'New run from floor 1' : '🔔 RING AGAIN — NEW RUN'}</button>
  </div>`;
}

export function findNodeLabel(state, id) {
  const node = findNode(state.map, id);
  return node ? NODE_KINDS[node.kind].label : '';
}
