// The foundry's inhabitants: stat blocks, intent cycles and the SVG portraits
// drawn for each of them. An intent is what the enemy will do on its turn,
// shown to the player before it happens — planning around it is the game.

export const ENEMY_LIBRARY = {
  acolyte: {
    name: 'Mute Acolyte', hp: [24, 30], art: 'acolyte', hue: '#7a8fc9',
    pattern: [
      { kind: 'attack', dmg: 7, label: '⚔ Attack 7' },
      { kind: 'attack', dmg: 7, label: '⚔ Attack 7' },
      { kind: 'block', block: 8, label: '🛡 Guard 8' },
    ],
  },
  husk: {
    name: 'Cracked Husk', hp: [34, 42], art: 'husk', hue: '#c98a5e',
    pattern: [
      { kind: 'attack', dmg: 10, label: '⚔ Attack 10' },
      { kind: 'weak', weak: 1, label: '🌫 Weaken you' },
      { kind: 'attack', dmg: 12, label: '⚔ Attack 12' },
    ],
  },
  bat: {
    name: 'Belfry Bat', hp: [18, 24], art: 'bat', hue: '#9b6dd6',
    pattern: [
      { kind: 'attack', dmg: 5, hits: 2, label: '⚔ Attack 5×2' },
      { kind: 'attack', dmg: 8, label: '⚔ Attack 8' },
    ],
  },
  warden: {
    name: 'Rope Warden', hp: [44, 54], art: 'warden', hue: '#39c2a5',
    pattern: [
      { kind: 'block', block: 12, label: '🛡 Guard 12' },
      { kind: 'attack', dmg: 13, label: '⚔ Attack 13' },
      { kind: 'buff', strength: 2, label: '↑ Gains Strength' },
      { kind: 'attack', dmg: 13, label: '⚔ Attack 13' },
    ],
  },
  silencer: {
    name: 'The Silencer', hp: [38, 46], art: 'silencer', hue: '#d9534f',
    pattern: [
      { kind: 'silence', label: '🤫 SILENCE your echoes' },
      { kind: 'attack', dmg: 11, label: '⚔ Attack 11' },
      { kind: 'attack', dmg: 9, label: '⚔ Attack 9' },
    ],
  },
  golem: {
    name: 'Bell Golem', hp: [62, 76], art: 'golem', hue: '#e8b34b',
    pattern: [
      { kind: 'attack', dmg: 15, label: '⚔ Attack 15' },
      { kind: 'block', block: 16, label: '🛡 Guard 16' },
      { kind: 'attack', dmg: 18, label: '⚔ Attack 18' },
    ],
  },
  choir: {
    name: 'Hollow Choir', hp: [30, 38], art: 'choir', hue: '#b8c7e8',
    pattern: [
      { kind: 'vuln', vuln: 1, label: '🎯 Mark you Vulnerable' },
      { kind: 'attack', dmg: 9, label: '⚔ Attack 9' },
      { kind: 'buff', strength: 1, label: '↑ Gains Strength' },
    ],
  },
  // elites
  foundryMaster: {
    name: 'Foundry Master', hp: [96, 110], art: 'golem', hue: '#ff9a5e', elite: true,
    pattern: [
      { kind: 'attack', dmg: 14, label: '⚔ Attack 14' },
      { kind: 'buff', strength: 3, label: '↑ Gains Strength' },
      { kind: 'attack', dmg: 9, hits: 2, label: '⚔ Attack 9×2' },
      { kind: 'block', block: 18, label: '🛡 Guard 18' },
    ],
  },
  twinBells: {
    name: 'The Twin Bells', hp: [84, 96], art: 'twin', hue: '#ffd97a', elite: true,
    pattern: [
      { kind: 'attack', dmg: 8, hits: 2, label: '⚔ Attack 8×2' },
      { kind: 'silence', label: '🤫 SILENCE your echoes' },
      { kind: 'attack', dmg: 17, label: '⚔ Attack 17' },
    ],
  },
  // boss
  ninthBell: {
    name: 'THE SILENT NINTH', hp: [215, 215], art: 'boss', hue: '#e86a5e', boss: true,
    pattern: [
      { kind: 'attack', dmg: 16, label: '⚔ Attack 16' },
      { kind: 'silence', label: '🤫 SILENCE your echoes' },
      { kind: 'attack', dmg: 11, hits: 2, label: '⚔ Attack 11×2' },
      { kind: 'buff', strength: 2, label: '↑ Gains Strength' },
      { kind: 'attack', dmg: 22, label: '⚔ Attack 22' },
    ],
  },
};

export const ENCOUNTERS = {
  early: [['acolyte'], ['bat', 'bat'], ['husk'], ['acolyte', 'bat'], ['choir']],
  mid: [['warden'], ['silencer', 'acolyte'], ['husk', 'bat'], ['golem'], ['choir', 'husk'], ['silencer']],
  late: [['golem', 'acolyte'], ['warden', 'silencer'], ['golem', 'choir'], ['husk', 'husk'], ['silencer', 'bat', 'bat']],
  elite: [['foundryMaster'], ['twinBells']],
  boss: [['ninthBell']],
};

export function encounterForFloor(floor, kind, rng) {
  if (kind === 'boss') return ENCOUNTERS.boss[0];
  if (kind === 'elite') return ENCOUNTERS.elite[Math.floor(rng() * ENCOUNTERS.elite.length)];
  const table = floor <= 4 ? ENCOUNTERS.early : floor <= 10 ? ENCOUNTERS.mid : ENCOUNTERS.late;
  return table[Math.floor(rng() * table.length)];
}

export function spawnEnemy(id, rng, actScale = 1) {
  const def = ENEMY_LIBRARY[id];
  const hp = Math.round((def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1))) * actScale);
  return {
    id, name: def.name, art: def.art, hue: def.hue, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, dissonance: 0,
    pattern: def.pattern, intentIndex: Math.floor(rng() * def.pattern.length),
  };
}

export function currentIntent(enemy) {
  const base = enemy.pattern[enemy.intentIndex % enemy.pattern.length];
  if (base.kind !== 'attack') return base;
  const dmg = Math.max(0, base.dmg + enemy.strength);
  const hits = base.hits || 1;
  return { ...base, dmg, label: `⚔ Attack ${dmg}${hits > 1 ? '×' + hits : ''}` };
}

// Portraits: one hand-drawn SVG silhouette per creature kind, tinted per enemy.
export function enemyArtSvg(enemy, size = 190) {
  const c = enemy.hue;
  const dark = '#131f38';
  const shapes = {
    acolyte: `<path d="M100 18 L138 96 L128 182 L72 182 L62 96 Z" fill="${dark}" stroke="${c}" stroke-width="4"/>
      <circle cx="100" cy="66" r="27" fill="#e8ddc4"/><path d="M78 62 q22 -14 44 0" stroke="${c}" stroke-width="5" fill="none"/>
      <rect x="86" y="82" width="28" height="7" rx="3" fill="#8a3b3b"/>
      <path d="M70 120 q30 16 60 0" stroke="${c}" stroke-width="4" fill="none"/>`,
    husk: `<path d="M58 182 L66 84 Q100 30 134 84 L142 182 Z" fill="${dark}" stroke="${c}" stroke-width="4"/>
      <path d="M100 34 L92 84 L112 118 L96 160" stroke="${c}" stroke-width="4" fill="none"/>
      <circle cx="84" cy="92" r="6" fill="${c}"/><circle cx="118" cy="92" r="6" fill="${c}"/>
      <path d="M78 140 q22 12 44 0" stroke="${c}" stroke-width="4" fill="none"/>`,
    bat: `<path d="M100 84 Q40 30 8 66 Q34 74 30 104 Q58 92 74 122 L126 122 Q142 92 170 104 Q166 74 192 66 Q160 30 100 84Z"
      fill="${dark}" stroke="${c}" stroke-width="4"/><circle cx="100" cy="102" r="24" fill="${dark}" stroke="${c}" stroke-width="3"/>
      <circle cx="91" cy="98" r="4" fill="#ffd97a"/><circle cx="109" cy="98" r="4" fill="#ffd97a"/>
      <path d="M92 114 l4 9 l4 -9 l4 9 l4 -9" stroke="#fff" stroke-width="3" fill="none"/>
      <path d="M84 82 l-8 -20 M116 82 l8 -20" stroke="${c}" stroke-width="5"/>`,
    warden: `<rect x="62" y="70" width="76" height="112" rx="16" fill="${dark}" stroke="${c}" stroke-width="4"/>
      <circle cx="100" cy="46" r="26" fill="#e8ddc4"/><path d="M70 40 q30 -26 60 0 l0 10 q-30 -12 -60 0Z" fill="${c}"/>
      <path d="M62 96 q-34 30 -14 74 M138 96 q34 30 14 74" stroke="${c}" stroke-width="7" fill="none"/>
      <circle cx="100" cy="118" r="17" fill="none" stroke="${c}" stroke-width="5"/>
      <path d="M100 101 v34 M83 118 h34" stroke="${c}" stroke-width="4"/>`,
    silencer: `<path d="M100 14 L146 182 L54 182 Z" fill="#1c1220" stroke="${c}" stroke-width="4"/>
      <ellipse cx="100" cy="74" rx="25" ry="32" fill="#e8ddc4"/>
      <path d="M84 66 h32" stroke="#222" stroke-width="6"/><rect x="82" y="92" width="36" height="10" rx="4" fill="${c}"/>
      <path d="M70 150 q30 -14 60 0" stroke="${c}" stroke-width="4" fill="none"/>`,
    golem: `<path d="M100 16 Q152 16 156 84 L168 150 L32 150 L44 84 Q48 16 100 16Z" fill="#3a2c14" stroke="${c}" stroke-width="5"/>
      <path d="M32 150 h136 l10 26 H22Z" fill="${dark}" stroke="${c}" stroke-width="4"/>
      <circle cx="100" cy="176" r="13" fill="${c}"/>
      <circle cx="80" cy="86" r="7" fill="#ffd97a"/><circle cx="120" cy="86" r="7" fill="#ffd97a"/>
      <path d="M72 122 q28 14 56 0" stroke="${c}" stroke-width="5" fill="none"/>
      <path d="M52 60 q-26 40 -8 84 M148 60 q26 40 8 84" stroke="${c}" stroke-width="9" fill="none"/>`,
    choir: `<g fill="${dark}" stroke="${c}" stroke-width="3.5">
      <ellipse cx="56" cy="96" rx="24" ry="34"/><ellipse cx="100" cy="76" rx="27" ry="40"/><ellipse cx="144" cy="96" rx="24" ry="34"/></g>
      <g fill="#0a101d"><ellipse cx="56" cy="104" rx="9" ry="14"/><ellipse cx="100" cy="86" rx="10" ry="16"/><ellipse cx="144" cy="104" rx="9" ry="14"/></g>
      <path d="M40 160 q60 -22 120 0" stroke="${c}" stroke-width="4" fill="none"/>`,
    twin: `<path d="M62 40 Q96 40 98 92 L104 126 H20 L26 92 Q28 40 62 40Z" fill="#3a2c14" stroke="${c}" stroke-width="4"/>
      <path d="M138 40 Q172 40 174 92 L180 126 H96 L102 92 Q104 40 138 40Z" fill="#3a2c14" stroke="${c}" stroke-width="4"/>
      <circle cx="62" cy="142" r="11" fill="${c}"/><circle cx="138" cy="142" r="11" fill="${c}"/>
      <circle cx="50" cy="84" r="5" fill="#ffd97a"/><circle cx="74" cy="84" r="5" fill="#ffd97a"/>
      <circle cx="126" cy="84" r="5" fill="#ffd97a"/><circle cx="150" cy="84" r="5" fill="#ffd97a"/>`,
    boss: `<path d="M100 4 Q164 4 168 92 L182 158 H18 L32 92 Q36 4 100 4Z" fill="#2a1420" stroke="${c}" stroke-width="6"/>
      <path d="M18 158 h164 l12 30 H6Z" fill="#170d16" stroke="${c}" stroke-width="5"/>
      <circle cx="100" cy="196" r="0" fill="${c}"/>
      <path d="M100 30 L88 92 L116 128 L96 158" stroke="${c}" stroke-width="5" fill="none"/>
      <circle cx="72" cy="96" r="8" fill="#ffd97a"/><circle cx="128" cy="96" r="8" fill="#ffd97a"/>
      <rect x="66" y="128" width="68" height="11" rx="5" fill="${c}"/>
      <path d="M40 58 q-30 52 -12 104 M160 58 q30 52 12 104" stroke="${c}" stroke-width="10" fill="none"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="${enemy.name}">${shapes[enemy.art] || shapes.husk}</svg>`;
}

export function heroArtSvg(size = 150) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="The Bellkeeper">
    <path d="M84 66 L118 66 L130 184 L72 184 Z" fill="#1c2d4d" stroke="#e8b34b" stroke-width="4"/>
    <circle cx="101" cy="44" r="24" fill="#e8ddc4"/>
    <path d="M72 40 Q101 6 130 40 L124 48 Q101 30 78 48Z" fill="#b07a2e"/>
    <path d="M118 84 L164 44" stroke="#e8b34b" stroke-width="8" stroke-linecap="round"/>
    <circle cx="170" cy="38" r="17" fill="none" stroke="#ffd97a" stroke-width="7"/>
    <path d="M84 96 q-30 26 -20 62" stroke="#e8b34b" stroke-width="7" fill="none"/>
    <path d="M88 118 h26 M88 140 h26" stroke="#ffd97a" stroke-width="4"/>
    <circle cx="101" cy="104" r="8" fill="#ffd97a"/></svg>`;
}
