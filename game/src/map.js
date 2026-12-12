// The road up the foundry tower: a branching map of 15 floors of rooms that
// ends at the Silent Ninth. Each floor offers 2–3 rooms; paths show which
// rooms can follow which, so a run is a route you choose, not a corridor.

export const NODE_KINDS = {
  battle:   { icon: '⚔️', label: 'Battle' },
  elite:    { icon: '💀', label: 'Elite — relic reward' },
  rest:     { icon: '🔥', label: 'Rest site' },
  shop:     { icon: '🛒', label: 'Merchant' },
  event:    { icon: '❓', label: 'Unknown' },
  treasure: { icon: '🎁', label: 'Treasure' },
  boss:     { icon: '🔔', label: 'THE SILENT NINTH' },
};

export const FLOORS = 15;

function kindForFloor(floor, rng) {
  if (floor === 1) return 'battle';
  if (floor === 8) return 'treasure';
  if (floor === 14) return 'rest';
  const roll = rng();
  if (floor >= 5 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'event';
  if (roll < 0.42) return 'rest';
  if (roll < 0.52) return 'shop';
  return 'battle';
}

export function generateMap(rng) {
  const floors = [];
  for (let f = 1; f < FLOORS; f++) {
    const count = f === 1 ? 3 : 2 + Math.floor(rng() * 2);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({
        id: `f${f}n${i}`, floor: f, lane: i, lanes: count,
        kind: f === 1 ? 'battle' : kindForFloor(f, rng),
        next: [], done: false,
      });
    }
    floors.push(nodes);
  }
  floors.push([{ id: 'boss', floor: FLOORS, lane: 0, lanes: 1, kind: 'boss', next: [], done: false }]);
  // Wire paths: every node reaches the nearest one or two nodes above it, and
  // every node above is reachable from at least one below.
  for (let f = 0; f < floors.length - 1; f++) {
    const below = floors[f];
    const above = floors[f + 1];
    for (const node of below) {
      const pos = (node.lane + 0.5) / node.lanes;
      const sorted = [...above].sort((a, b) =>
        Math.abs((a.lane + 0.5) / a.lanes - pos) - Math.abs((b.lane + 0.5) / b.lanes - pos));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    for (const up of above) {
      if (!below.some(n => n.next.includes(up.id))) {
        const pos = (up.lane + 0.5) / up.lanes;
        const nearest = [...below].sort((a, b) =>
          Math.abs((a.lane + 0.5) / a.lanes - pos) - Math.abs((b.lane + 0.5) / b.lanes - pos))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return floors;
}

export function findNode(floors, id) {
  for (const floor of floors) for (const node of floor) if (node.id === id) return node;
  return null;
}

export function openNodes(floors, currentId) {
  if (!currentId) return floors[0].map(n => n.id);
  const current = findNode(floors, currentId);
  return current ? current.next : [];
}

// Positions for the full map screen (boss at the top) and the combat mini-map.
export function nodePosition(node, width, height) {
  const x = ((node.lane + 0.5) / node.lanes) * width;
  const y = height - ((node.floor - 0.5) / FLOORS) * height;
  return { x, y };
}

export function mapPathsSvg(floors, width, height, openIds, currentId) {
  let paths = '';
  for (const floor of floors) {
    for (const node of floor) {
      const a = nodePosition(node, width, height);
      for (const nextId of node.next) {
        const next = findNode(floors, nextId);
        const b = nodePosition(next, width, height);
        const lit = node.id === currentId && openIds.includes(nextId);
        paths += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" ` +
          `stroke="${lit ? '#ffd97a' : '#3d5480'}" stroke-width="${lit ? 4 : 2.5}" ` +
          `stroke-dasharray="${lit ? '0' : '6 6'}" opacity="${node.done || lit ? 0.95 : 0.55}"/>`;
      }
    }
  }
  return `<svg width="${width}" height="${height}" style="position:absolute;inset:0">${paths}</svg>`;
}

export function miniMapSvg(floors, currentId, width = 176, height = 196) {
  let dots = '';
  for (const floor of floors) {
    for (const node of floor) {
      const p = nodePosition(node, width, height);
      const isCurrent = node.id === currentId;
      const fill = node.kind === 'boss' ? '#e86a5e' : isCurrent ? '#ffd97a' : node.done ? '#b07a2e' : '#33476e';
      const r = node.kind === 'boss' ? 8 : isCurrent ? 6.5 : 4.5;
      dots += `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" stroke="#0a101d" stroke-width="1.5"/>`;
      if (node.kind === 'boss') dots += `<text x="${p.x}" y="${p.y - 12}" text-anchor="middle" font-size="12" fill="#ffb3ab">🔔 BOSS</text>`;
    }
  }
  let paths = '';
  for (const floor of floors) for (const node of floor) {
    const a = nodePosition(node, width, height);
    for (const nextId of node.next) {
      const b = nodePosition(findNode(floors, nextId), width, height);
      paths += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#3d5480" stroke-width="1.4" opacity="0.6"/>`;
    }
  }
  return `<svg width="${width}" height="${height}">${paths}${dots}</svg>`;
}
