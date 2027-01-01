import * as THREE from 'three';
import { cloneNormalizedModel } from './models.js';

// 4x Surface Area Expansion (680m x 680m = 462,400 m² vs 340m x 340m = 115,600 m²)
export const WORLD_SIZE = 680;
export const WORLD_HALF = WORLD_SIZE / 2;

// Dispersed Primary Kingdom Locations (scaled 2x linearly = 4x area, zero overlap!)
export const KINGDOM_LOCATIONS = {
  player:   { x: -184, z: 176, name: 'Citadelle de Valdris' },
  rival1:   { x: 192,  z: 168, name: 'Bastion de Baron Malakor [DRK]' },
  rival2:   { x: -188, z: -176, name: 'Cité de Dame Morwenna [ARC]' },
  sanctuary:{ x: 12,   z: -18, name: 'Sanctuaire de l\'Aube' },
  volcano:  { x: 180,  z: -172, name: 'Caldeira d\'Ignis' }
};

export const BIOMES = [
  { id: 'forest',  name: 'Forêt Émeraude',     cx: -176, cz: 156,  color: '#4d803c', hex: 0x4d803c, miniColor: '#3a6b31' },
  { id: 'desert',  name: 'Désert d\'Or',       cx: 184,  cz: 148,  color: '#d4ab5c', hex: 0xd4ab5c, miniColor: '#b99244' },
  { id: 'snow',    name: 'Toundra Enneigée',   cx: -176, cz: -164, color: '#d7e7f2', hex: 0xd7e7f2, miniColor: '#bfd4e3' },
  { id: 'swamp',   name: 'Marais Putrides',    cx: -16,  cz: 28,   color: '#3a4f38', hex: 0x3a4f38, miniColor: '#2d3f2c' },
  { id: 'volcano', name: 'Terres Volcaniques', cx: 180,  cz: -172, color: '#382929', hex: 0x382929, miniColor: '#4c2620' }
];

export function getBiomeWeights(x, z) {
  const weights = {};
  let sum = 0;
  for (const b of BIOMES) {
    const d = Math.hypot(x - b.cx, z - b.cz);
    // Swamp is more compact in the center; outer 4 biomes span large quadrants
    const scale = b.id === 'swamp' ? 82 : 152;
    const w = Math.exp(-Math.pow(d / scale, 2.1)) + 0.001;
    weights[b.id] = w;
    sum += w;
  }
  for (const k in weights) weights[k] /= sum;
  return weights;
}

export function getDominantBiome(x, z) {
  const w = getBiomeWeights(x, z);
  let best = BIOMES[0];
  let bestW = -1;
  for (const b of BIOMES) {
    if (w[b.id] > bestW) { bestW = w[b.id]; best = b; }
  }
  return best;
}

// Primary North-South River + Eastern-Western Tributary
export function getRiverCenterX(z) {
  return Math.sin(z * 0.012) * 28.0 + 36.0;
}

export function getTributaryZ(x) {
  return Math.sin(x * 0.014) * 20.0 - 48.0;
}

// Bridge locations across both rivers
export const BRIDGES = [
  { kind: 'ns', z: 108,  x: getRiverCenterX(108) },
  { kind: 'ns', z: -96,  x: getRiverCenterX(-96) },
  { kind: 'ew', x: -92,  z: getTributaryZ(-92) },
  { kind: 'ew', x: 116,  z: getTributaryZ(116) }
];

export const ABYSSAL_LAKE = { x: 46, z: 28, r: 28.0 };
export const SCENIC_LAKES = [
  { x: -116, z: -102, r: 19.0, name: 'Lac Boréal' },
  { x: 116,  z: 104,  r: 17.5, name: 'Oasis Solaire' }
];

export function isBridgeAt(x, z) {
  for (const b of BRIDGES) {
    if (b.kind === 'ns' && Math.abs(x - b.x) < 11.5 && Math.abs(z - b.z) < 5.0) return true;
    if (b.kind === 'ew' && Math.abs(z - b.z) < 10.5 && Math.abs(x - b.x) < 5.0) return true;
  }
  return false;
}

export function isNearWaterBody(x, z, margin = 0) {
  if (Math.abs(x - getRiverCenterX(z)) < 10.5 + margin) return true;
  if (x > -290 - margin && x < 144 + margin && Math.abs(z - getTributaryZ(x)) < 8.5 + margin) return true;
  if (Math.hypot(x - ABYSSAL_LAKE.x, z - ABYSSAL_LAKE.z) < ABYSSAL_LAKE.r + margin) return true;
  for (const lk of SCENIC_LAKES) {
    if (Math.hypot(x - lk.x, z - lk.z) < lk.r + margin) return true;
  }
  return false;
}

// 55+ Dispersed Player Villages across the 680x680 World Map (never in water, never overlapping!)
export const RUIN_DEFS = [
  { name: 'Ruines Sylvestres', x: -128, z: 72,  tint: 0x6ba353 },
  { name: 'Temple Ensablé',    x: 136,  z: 72,  tint: 0xd4a64a },
  { name: 'Ruines des Marais', x: -48,  z: 8,   tint: 0x4f7854 },
  { name: 'Vestiges Gelés',    x: -128, z: -96, tint: 0x9bd2f2 },
  { name: 'Bastion Cendré',    x: 124,  z: -112,tint: 0x8f4038 }
];

export const RESOURCE_DEFS = [
  // Forêt Émeraude (SW)
  { id: 'res_f1', type: 'food', name: 'Ferme des Clairs',     model: 'bld_farm', h: 3.0, x: -144, z: 156, amount: 1100, maxAmount: 1100, color: '#8de07a' },
  { id: 'res_f2', type: 'wood', name: 'Scierie Émeraude',     model: 'res_mine', h: 4.2, x: -232, z: 108, amount: 1200, maxAmount: 1200, color: '#63cc7b' },
  { id: 'res_f3', type: 'gold', name: 'Filon de Valdris',     model: 'res_gold', h: 3.4, x: -116, z: 196, amount: 1000, maxAmount: 1000, color: '#f7da88' },
  // Désert d'Or (SE)
  { id: 'res_d1', type: 'gold', name: 'Mine d\'Or des Dunes', model: 'res_mine', h: 4.5, x: 112,  z: 168, amount: 1400, maxAmount: 1400, color: '#f7da88' },
  { id: 'res_d2', type: 'gold', name: 'Veine Solaire',        model: 'res_gold', h: 3.6, x: 236,  z: 104, amount: 1300, maxAmount: 1300, color: '#f7da88' },
  { id: 'res_d3', type: 'food', name: 'Oasis Dorée',          model: 'bld_farm', h: 3.0, x: 148,  z: 216, amount: 1100, maxAmount: 1100, color: '#8de07a' },
  // Toundra Enneigée (NW)
  { id: 'res_n1', type: 'wood', name: 'Sapinière Boréale',    model: 'res_mine', h: 4.2, x: -236, z: -112,amount: 1200, maxAmount: 1200, color: '#63cc7b' },
  { id: 'res_n2', type: 'mana', name: 'Cristaux de Givre',    model: 'res_gold', h: 3.6, x: -128, z: -216,amount: 1200, maxAmount: 1200, color: '#4dd4f0' },
  { id: 'res_n3', type: 'gold', name: 'Carrière d\'Aurelia',  model: 'res_mine', h: 4.4, x: -224, z: -224,amount: 1300, maxAmount: 1300, color: '#f7da88' },
  // Marais Putrides (Center)
  { id: 'res_s1', type: 'mana', name: 'Éclats des Marais',    model: 'res_gold', h: 3.6, x: -48,  z: 56,  amount: 1100, maxAmount: 1100, color: '#a855f7' },
  { id: 'res_s2', type: 'wood', name: 'Bois Pétrifié',        model: 'res_mine', h: 4.0, x: 16,   z: 72,  amount: 1100, maxAmount: 1100, color: '#63cc7b' },
  // Terres Volcaniques (NE)
  { id: 'res_v1', type: 'mana', name: 'Cristaux Volcaniques', model: 'res_gold', h: 3.8, x: 112,  z: -148,amount: 1400, maxAmount: 1400, color: '#ff7043' },
  { id: 'res_v2', type: 'gold', name: 'Forge d\'Obsidienne',  model: 'res_mine', h: 4.5, x: 232,  z: -104,amount: 1500, maxAmount: 1500, color: '#f7da88' }
];

function generatePlayerVillages() {
  const list = [
    { id: 'rival1', name: KINGDOM_LOCATIONS.rival1.name, x: KINGDOM_LOCATIONS.rival1.x, z: KINGDOM_LOCATIONS.rival1.z, tintHex: 0xc62828, miniColor: '#ef5350', rotY: -Math.PI * 0.65 },
    { id: 'rival2', name: KINGDOM_LOCATIONS.rival2.name, x: KINGDOM_LOCATIONS.rival2.x, z: KINGDOM_LOCATIONS.rival2.z, tintHex: 0xd99b26, miniColor: '#f0a43c', rotY: Math.PI * 0.15 }
  ];
  const tags = ['[VAL]', '[SOL]', '[NXS]', '[LUNA]', '[AEG]', '[VIK]', '[DRA]', '[AUR]'];
  const prefixes = ['Bastion', 'Citadelle', 'Fort', 'Domaine', 'Donjon', 'Avant-poste', 'Tour', 'Castel'];
  const lords = [
    'Kaelen', 'Lyra', 'Theron', 'Freya', 'Ragnar', 'Soren', 'Elowen', 'Cassian',
    'Astrid', 'Darius', 'Isolde', 'fenrir', 'Vesper', 'Garrick', 'Nyx', 'Rowan',
    'Talia', 'Bram', 'Sybil', 'Orin', 'Kira', 'Leif', 'Zara', 'Alden',
    'Mireille', 'Torin', 'Elara', 'Cedric', 'Yara', 'Magnus', 'Selene', 'Ulric',
    'Clara', 'Gideon', 'Runa', 'Alaric', 'Fiora', 'Beric', 'Maeve', 'Stellan',
    'Valen', 'Sigrid', 'Lucian', 'Cora', 'Evander', 'Nadia', 'Cyrus', 'Hilda',
    'Oswin', 'Anya', 'Kieran', 'Brenna', 'Vance', 'Livia', 'Dorian'
  ];
  const factionTints = [0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x06b6d4, 0xef4444, 0x84cc16];
  const miniColors = ['#60a5fa', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#f87171', '#a3e635'];

  let seed = 88421;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  let idx = 0;
  for (let attempt = 0; attempt < 4500 && list.length < 56; attempt++) {
    const vx = (rand() - 0.5) * 560;
    const vz = (rand() - 0.5) * 560;

    if (isNearWaterBody(vx, vz, 19)) continue;
    if (BRIDGES.some((b) => Math.hypot(vx - b.x, vz - b.z) < 22)) continue;
    if (Math.hypot(vx - KINGDOM_LOCATIONS.player.x, vz - KINGDOM_LOCATIONS.player.z) < 46) continue;
    if (Math.hypot(vx - KINGDOM_LOCATIONS.sanctuary.x, vz - KINGDOM_LOCATIONS.sanctuary.z) < 28) continue;
    if (Math.hypot(vx - KINGDOM_LOCATIONS.volcano.x, vz - KINGDOM_LOCATIONS.volcano.z) < 52) continue;
    if (RUIN_DEFS.some((r) => Math.hypot(vx - r.x, vz - r.z) < 22)) continue;
    if (RESOURCE_DEFS.some((r) => Math.hypot(vx - r.x, vz - r.z) < 20)) continue;
    if (list.some((v) => Math.hypot(vx - v.x, vz - v.z) < 44)) continue;

    const tag = tags[idx % tags.length];
    const pref = prefixes[idx % prefixes.length];
    const lord = lords[idx % lords.length];
    const cIdx = idx % factionTints.length;
    list.push({
      id: `player_npc_${idx + 1}`,
      name: `${pref} de ${lord} ${tag}`,
      x: Math.round(vx),
      z: Math.round(vz),
      tintHex: factionTints[cIdx],
      miniColor: miniColors[cIdx],
      rotY: (rand() - 0.5) * Math.PI * 2
    });
    idx++;
  }
  return list;
}

export const PLAYER_VILLAGES = generatePlayerVillages();

// Flattened plateaus for EVERY building/village/ruin/resource so ZERO models are half-buried!
const FLATTENED_SITES = [
  { x: KINGDOM_LOCATIONS.sanctuary.x, z: KINGDOM_LOCATIONS.sanctuary.z, flatR: 9.5, blendR: 6.5, y: 1.45 },
  ...PLAYER_VILLAGES.map((v) => ({ x: v.x, z: v.z, flatR: 11.5, blendR: 7.5, y: 1.65 })),
  ...RUIN_DEFS.map((r) => ({ x: r.x, z: r.z, flatR: 7.0, blendR: 5.0, y: 1.65 })),
  ...RESOURCE_DEFS.map((r) => ({ x: r.x, z: r.z, flatR: 6.0, blendR: 4.5, y: 1.65 }))
];

export function getTerrainHeight(x, z) {
  const p = KINGDOM_LOCATIONS.player;
  const v = KINGDOM_LOCATIONS.volcano;
  const dVolcano = Math.hypot(x - v.x, z - v.z);
  const bw = getBiomeWeights(x, z);

  // Base undulating relief modulated by biome, guaranteed >= 1.15 on land so water never leaks randomly
  let h =
    1.85 +
    Math.sin(x * 0.018) * Math.cos(z * 0.018) * 0.65 +
    Math.sin((x + z) * 0.011) * 0.45;

  // Desert rolling dunes
  h += bw.desert * (Math.sin(x * 0.036 + z * 0.018) * 0.85 + 0.35);
  // Swamp low flat basin (stays cleanly above water at >= 1.10!)
  h -= bw.swamp * 0.45;
  // Snow highland hills
  h += bw.snow * 0.75;
  h = Math.max(1.15, h);

  // Volcanic Caldera rim & basin at (180, -172)
  if (dVolcano < 44) {
    const rim = Math.exp(-Math.pow((dVolcano - 30.0) / 6.5, 2)) * 8.2;
    const basin = dVolcano < 22.0 ? -0.35 : 0;
    h += rim + basin;
  }

  // Flatten perfectly SQUARE plateau for Player's Village (-184, 176) so 8x8 grid is 100% level!
  const sqPlayer = Math.max(Math.abs(x - p.x), Math.abs(z - p.z));
  if (sqPlayer < 26) {
    const t = Math.max(0, (sqPlayer - 19.0) / 7.0);
    const st = t * t * (3 - 2 * t);
    h = THREE.MathUtils.lerp(1.6, h, st);
  }

  // Flatten circular plateaus for all 55+ Player Villages, Ruins, Resource Nodes & Sanctuary
  for (let i = 0; i < FLATTENED_SITES.length; i++) {
    const site = FLATTENED_SITES[i];
    const d = Math.hypot(x - site.x, z - site.z);
    if (d < site.flatR + site.blendR) {
      const t = Math.max(0, (d - site.flatR) / site.blendR);
      const st = t * t * (3 - 2 * t);
      h = THREE.MathUtils.lerp(site.y, h, st);
    }
  }

  // Carve homogeneous, intentional Water Bodies AFTER flattening so rivers & lakes are crisp & clean!
  // 1. Main North-South River canyon
  const rDist = Math.abs(x - getRiverCenterX(z));
  if (rDist < 12.5) {
    const t = 1 - rDist / 12.5;
    h -= Math.pow(t, 1.45) * 4.2;
  }

  // 2. East-West Tributary river
  if (x > -290 && x < 144) {
    const tDist = Math.abs(z - getTributaryZ(x));
    if (tDist < 10.0) {
      const t = 1 - tDist / 10.0;
      h -= Math.pow(t, 1.45) * 3.8;
    }
  }

  // 3. Deep Abyssal Lake (arena for the Aquatic Behemoth!)
  const dLake = Math.hypot(x - ABYSSAL_LAKE.x, z - ABYSSAL_LAKE.z);
  if (dLake < ABYSSAL_LAKE.r) {
    const t = 1 - dLake / ABYSSAL_LAKE.r;
    h -= Math.pow(t, 1.35) * 4.4;
  }

  // 4. Scenic Biome Lakes (Snow & Desert Oasis)
  for (let i = 0; i < SCENIC_LAKES.length; i++) {
    const lk = SCENIC_LAKES[i];
    const dl = Math.hypot(x - lk.x, z - lk.z);
    if (dl < lk.r) {
      const t = 1 - dl / lk.r;
      h -= Math.pow(t, 1.35) * 4.0;
    }
  }

  // Perimeter mountains outside playable border (304m)
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge > 304) h += Math.pow((edge - 304) / 24, 1.65) * 14.0;

  return h;
}

export function isWaterAt(x, z) {
  if (isBridgeAt(x, z)) return false;
  return getTerrainHeight(x, z) < -0.35;
}

export function getWalkableHeight(x, z) {
  if (isBridgeAt(x, z)) {
    return Math.max(getTerrainHeight(x, z), 0.82);
  }
  return Math.max(getTerrainHeight(x, z), -0.45);
}

function createTerrainTextures() {
  const size = 256;
  const colC = document.createElement('canvas');
  colC.width = colC.height = size;
  const ctx = colC.getContext('2d');
  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 0, size, size);

  const bumpC = document.createElement('canvas');
  bumpC.width = bumpC.height = size;
  const bCtx = bumpC.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size, y = rand() * size;
    const r = 1 + rand() * 3.0;
    const v = Math.floor(204 + rand() * 50);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, r, r);

    const bv = Math.floor(85 + rand() * 98);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, r, r);
  }
  for (let i = 0; i < 1100; i++) {
    const x = rand() * size, y = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(115,125,115,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 5, y - 4 - rand() * 5); ctx.stroke();
  }

  const colorMap = new THREE.CanvasTexture(colC);
  colorMap.wrapS = colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(92, 92);
  colorMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(92, 92);

  return { colorMap, bumpMap };
}

function createWaterTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#24b5e8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const w = 12 + Math.random() * 28;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(230,252,255,0.48)' : 'rgba(18,128,176,0.30)';
    ctx.fillRect(x, y, w, 2.8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 64);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Perfectly SQUARE, SEAMLESS, CONTINUOUS Clash-style stone fortress enclosure!
 */
function buildFortressWalls(scene, cx, cz, halfSpan, tintHex, openSide = 'east') {
  const group = new THREE.Group();
  const y = getTerrainHeight(cx, cz);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6ccb4, roughness: 0.78, metalness: 0.03 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x9b8667, roughness: 0.80, metalness: 0.04 });
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x9c6e44, roughness: 0.76, metalness: 0.02 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.45, metalness: 0.08 });

  const wallH = 3.2;
  const wallT = 1.35;
  const fullLen = halfSpan * 2;

  function addCurtainWall(px, pz, len, rotY) {
    if (len <= 0.4) return;
    const seg = new THREE.Group();
    seg.position.set(px, y, pz);
    seg.rotation.y = rotY;

    const body = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, wallT), stoneMat);
    body.position.y = wallH / 2;
    body.castShadow = false;
    body.receiveShadow = true;
    seg.add(body);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(len, 0.45, wallT + 0.25), trimMat);
    plinth.position.y = 0.22;
    seg.add(plinth);

    const walk = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, wallT - 0.12), walkMat);
    walk.position.y = wallH + 0.06;
    seg.add(walk);

    const merlonStep = 2.2;
    const mCount = Math.max(1, Math.floor((len - 1.0) / merlonStep));
    const startX = -((mCount - 1) * merlonStep) / 2;
    for (let i = 0; i < mCount; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.34), stoneMat);
      m.position.set(startX + i * merlonStep, wallH + 0.42, wallT * 0.38);
      seg.add(m);
    }

    const bCount = Math.max(1, Math.floor(len / 9));
    for (let i = 0; i < bCount; i++) {
      const bx = -len * 0.25 + (bCount === 1 ? len * 0.25 : (i / (bCount - 1)) * len * 0.5);
      const banner = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.75, 0.08), bannerMat);
      banner.position.set(bx, wallH * 0.58, wallT / 2 + 0.06);
      seg.add(banner);
    }

    group.add(seg);
  }

  function addSide(sideName, px, pz, rotY) {
    if (openSide === sideName) {
      const gateHalf = 2.2;
      const wingLen = halfSpan - gateHalf;
      const offset = gateHalf + wingLen / 2;
      const dirX = Math.cos(rotY);
      const dirZ = -Math.sin(rotY);

      addCurtainWall(px - dirX * offset, pz - dirZ * offset, wingLen, rotY);
      addCurtainWall(px + dirX * offset, pz + dirZ * offset, wingLen, rotY);

      const gate = cloneNormalizedModel('bld_wall_gate', 5.2, { tintMainHex: tintHex, rotY, castShadow: false });
      gate.position.set(px, y, pz);
      group.add(gate);
    } else {
      addCurtainWall(px, pz, fullLen, rotY);
    }
  }

  addSide('south', cx, cz + halfSpan, 0);
  addSide('north', cx, cz - halfSpan, Math.PI);
  addSide('east',  cx + halfSpan, cz, Math.PI / 2);
  addSide('west',  cx - halfSpan, cz, -Math.PI / 2);

  for (const [ox, oz] of [[-halfSpan, -halfSpan], [halfSpan, -halfSpan], [-halfSpan, halfSpan], [halfSpan, halfSpan]]) {
    const tower = cloneNormalizedModel('bld_wall_tower', 6.0, { tintMainHex: tintHex, castShadow: false });
    tower.position.set(cx + ox, y, cz + oz);
    group.add(tower);
  }

  scene.add(group);
  return { group, bannerMat, trimMat };
}

function buildVillageLodProxy(scene, cx, cz, halfSpan, tintHex) {
  const g = new THREE.Group();
  const y = getTerrainHeight(cx, cz);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb0aba0, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.65 });

  // Simplified square courtyard + outer wall ring + central keep + corner blocks
  const slab = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2, 0.3, halfSpan * 2), stoneMat);
  slab.position.set(cx, y + 0.15, cz);
  g.add(slab);

  const keep = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.2, 5.5), stoneMat);
  keep.position.set(cx, y + 3.1, cz);
  g.add(keep);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 3.2, 4), roofMat);
  roof.rotation.y = Math.PI * 0.25;
  roof.position.set(cx, y + 7.6, cz);
  g.add(roof);

  for (const [ox, oz] of [[-halfSpan, -halfSpan], [halfSpan, -halfSpan], [-halfSpan, halfSpan], [halfSpan, halfSpan]]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.6, 2.2), stoneMat);
    t.position.set(cx + ox, y + 2.3, cz + oz);
    g.add(t);
  }
  g.visible = false;
  scene.add(g);
  return { group: g, roofMat };
}

export function buildFantasyWorld(scene) {
  const interactables = [];
  const resourceNodes = [];
  const ruins = [];
  const decorObjects = [];
  const villageLods = [];

  // 1. Dead Cells-Inspired Moody Atmospheric Daylight & Warm Torch Contrast
  scene.background = new THREE.Color(0x28476b);
  scene.fog = new THREE.FogExp2(0x2f547a, 0.00085);

  const hemi = new THREE.HemisphereLight(0xc2e2ff, 0x1d382c, 1.45);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffdca0, 2.95);
  sun.position.set(-40, 78, 130);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 210;
  sun.shadow.camera.left = -68;
  sun.shadow.camera.right = 68;
  sun.shadow.camera.top = 68;
  sun.shadow.camera.bottom = -68;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(sun.target);

  const rimLight = new THREE.DirectionalLight(0x74c7ff, 0.95);
  rimLight.position.set(-140, 68, -120);
  scene.add(rimLight);

  const volcanoLight = new THREE.PointLight(0xff5a1a, 28, 86, 1.3);
  volcanoLight.position.set(KINGDOM_LOCATIONS.volcano.x, 9.0, KINGDOM_LOCATIONS.volcano.z);
  scene.add(volcanoLight);

  const sancLight = new THREE.PointLight(0xf7da88, 14, 38, 1.4);
  sancLight.position.set(KINGDOM_LOCATIONS.sanctuary.x, 5.5, KINGDOM_LOCATIONS.sanctuary.z);
  scene.add(sancLight);

  // 2. 680x680 PBR Procedural 5-Biome Terrain (Rich Dead Cells Dark-Fantasy Palette)
  const segs = 176;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cTmp = new THREE.Color();

  const cForest  = new THREE.Color(0x2e7544);
  const cDesert  = new THREE.Color(0xc48e3b);
  const cSnow    = new THREE.Color(0xc9dced);
  const cSwamp   = new THREE.Color(0x2d4a3a);
  const cVolcano = new THREE.Color(0x3a2426);
  const cRoad    = new THREE.Color(0x9a8f84);
  const cBank    = new THREE.Color(0xa69470);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = getTerrainHeight(x, z);
    pos.setY(i, h);

    const bw = getBiomeWeights(x, z);
    cTmp.setRGB(
      cForest.r * bw.forest + cDesert.r * bw.desert + cSnow.r * bw.snow + cSwamp.r * bw.swamp + cVolcano.r * bw.volcano,
      cForest.g * bw.forest + cDesert.g * bw.desert + cSnow.g * bw.snow + cSwamp.g * bw.swamp + cVolcano.g * bw.volcano,
      cForest.b * bw.forest + cDesert.b * bw.desert + cSnow.b * bw.snow + cSwamp.b * bw.swamp + cVolcano.b * bw.volcano
    );

    const rDist = Math.abs(x - getRiverCenterX(z));
    const tDist = (x > -290 && x < 144) ? Math.abs(z - getTributaryZ(x)) : 99;
    const dLake = Math.hypot(x - ABYSSAL_LAKE.x, z - ABYSSAL_LAKE.z);
    const nearScenicLake = SCENIC_LAKES.some((lk) => Math.hypot(x - lk.x, z - lk.z) < lk.r + 3.5);
    if (rDist < 13.5 || tDist < 11.0 || dLake < ABYSSAL_LAKE.r + 4.0 || nearScenicLake) {
      cTmp.lerp(cBank, 0.55);
    }

    // Trade roads connecting Valdris (-184,176) -> South Bridge -> Malakor (192,168) & Aurelia (-188,-176)
    const onSouthRoad = x > -184 && x < 192 && Math.abs(z - 108) < 3.6;
    const onWestRoad = z > -176 && z < 176 && Math.abs(x + 92) < 3.4;
    if (onSouthRoad || onWestRoad) {
      cTmp.lerp(cRoad, 0.65);
    }

    if (h > 4.6) cTmp.lerp(new THREE.Color(0x6d6a67), Math.min(0.65, (h - 4.6) / 6));

    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const { colorMap, bumpMap } = createTerrainTextures();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: colorMap,
    bumpMap,
    bumpScale: 0.58,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04
  });
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 3. Homogeneous River & Lake Water Plane (only visible inside carved water basins!)
  const waterTex = createWaterTexture();
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    color: 0x3eb4d6,
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.35;
  scene.add(waterMesh);

  // 4. Volcanic Lava Pool (180, -172)
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xff4b14,
    emissive: 0xff5a18,
    emissiveIntensity: 1.8,
    roughness: 0.35
  });
  const lavaPool = new THREE.Mesh(new THREE.CircleGeometry(21.0, 36), lavaMat);
  lavaPool.rotation.x = -Math.PI / 2;
  lavaPool.position.set(KINGDOM_LOCATIONS.volcano.x, getTerrainHeight(KINGDOM_LOCATIONS.volcano.x, KINGDOM_LOCATIONS.volcano.z) + 0.18, KINGDOM_LOCATIONS.volcano.z);
  scene.add(lavaPool);

  // Swamp Glowing Bog Pool (-16, 28)
  const swampPool = new THREE.Mesh(
    new THREE.CircleGeometry(14.0, 28),
    new THREE.MeshStandardMaterial({ color: 0x3d6e47, emissive: 0x204a2b, emissiveIntensity: 0.45, roughness: 0.25, transparent: true, opacity: 0.82 })
  );
  swampPool.rotation.x = -Math.PI / 2;
  swampPool.position.set(-16, getTerrainHeight(-16, 28) + 0.14, 28);
  scene.add(swampPool);

  // 5. Stone Bridges across both Rivers (4 crossings!)
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x8e8b82, roughness: 0.88 });
  for (const b of BRIDGES) {
    const isNS = b.kind === 'ns';
    const w = isNS ? 23.0 : 6.2;
    const d = isNS ? 6.2 : 21.0;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.78, d), bridgeMat);
    deck.position.set(b.x, 0.65, b.z);
    deck.receiveShadow = true;
    scene.add(deck);
    if (isNS) {
      for (const sz of [-2.85, 2.85]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.92, 0.5), bridgeMat);
        rail.position.set(b.x, 1.25, b.z + sz);
        scene.add(rail);
      }
    } else {
      for (const sx of [-2.85, 2.85]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.92, d), bridgeMat);
        rail.position.set(b.x + sx, 1.25, b.z);
        scene.add(rail);
      }
    }
  }

  const shadowDiscGeo = new THREE.CircleGeometry(1, 16);
  shadowDiscGeo.rotateX(-Math.PI / 2);
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    color: 0x0f1d08, transparent: true, opacity: 0.30, depthWrite: false
  });

  function place(model, x, z, targetHeight, opts = {}) {
    const obj = cloneNormalizedModel(model, targetHeight, opts);
    const y = getTerrainHeight(x, z) + (opts.yOffset || 0);
    obj.position.set(x, y, z);

    const sh = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
    const r = Math.max(1.2, targetHeight * 0.42);
    sh.scale.set(r, 1, r);
    sh.position.y = 0.06;
    obj.add(sh);

    scene.add(obj);
    if (opts.interact) interactables.push({ obj, ...opts.interact });
    if (opts.isDecor) decorObjects.push(obj);
    return obj;
  }

  // 6. DISPERSED KINGDOMS: PLAYER + 55+ PLAYER VILLAGES ON WORLD MAP!
  const p = KINGDOM_LOCATIONS.player;
  const BLUE = 0x2574d8;
  const playerWalls = buildFortressWalls(scene, p.x, p.z, 13.5, BLUE, 'east');
  playerWalls.group.visible = false; // Shown only when entering the player's Village!
  let inPlayerVillage = false;

  const courtyardMat = new THREE.MeshStandardMaterial({ color: 0xc2b699, roughness: 0.88, metalness: 0.02 });
  const trimCourtyardMat = new THREE.MeshStandardMaterial({ color: 0x8f8268, roughness: 0.85, metalness: 0.03 });

  function buildWorldMapTownHall(loc, tintHex, rotY, lordId, isMajor = false) {
    const baseY = getTerrainHeight(loc.x, loc.z);
    const detailed = new THREE.Group();

    // Clean stone courtyard base flush on the flattened plateau (zero half-buried walls!)
    const padSize = isMajor ? 15.6 : 13.2;
    const padShadow = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
    padShadow.scale.set(padSize * 0.64, 1, padSize * 0.64);
    padShadow.position.set(loc.x, baseY + 0.05, loc.z);
    detailed.add(padShadow);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(padSize, 0.24, padSize), courtyardMat);
    pad.position.set(loc.x, baseY + 0.12, loc.z);
    pad.receiveShadow = true;
    detailed.add(pad);

    const modelKey = isMajor ? 'bld_wonder' : 'bld_citadel';
    const townHall = cloneNormalizedModel(modelKey, isMajor ? 13.8 : 11.5, {
      tintMainHex: tintHex,
      rotY,
      castShadow: isMajor
    });
    townHall.position.set(loc.x, baseY + 0.22, loc.z);
    detailed.add(townHall);

    // 4 small corner stone markers for a true Clash-style player village footprint
    const cOff = padSize * 0.45;
    for (const [ox, oz] of [[-cOff, -cOff], [cOff, -cOff], [-cOff, cOff], [cOff, cOff]]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 1.1), trimCourtyardMat);
      pillar.position.set(loc.x + ox, baseY + 0.85, loc.z + oz);
      detailed.add(pillar);
    }

    interactables.push({ obj: townHall, kind: 'ai_city', lordId, name: loc.name });
    scene.add(detailed);

    const lod = buildVillageLodProxy(scene, loc.x, loc.z, 4.5, tintHex);
    villageLods.push({ cx: loc.x, cz: loc.z, detailed, lod: lod.group });
  }

  PLAYER_VILLAGES.forEach((v, idx) => {
    const isMajor = idx < 2; // rival1 (Malakor) & rival2 (Morwenna)
    buildWorldMapTownHall(v, v.tintHex, v.rotY, v.id, isMajor);
  });

  // 7. CENTRAL SANCTUARY OF DAWN
  const s = KINGDOM_LOCATIONS.sanctuary;
  place('bld_sanctuary', s.x, s.z, 8.2, { tintMainHex: 0xf0be4a, rotY: 0.25, castShadow: false });
  const sancRingMat = new THREE.MeshBasicMaterial({ color: 0xf7da88, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const sancRing = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.6, 48), sancRingMat);
  sancRing.rotation.x = -Math.PI / 2;
  sancRing.position.set(s.x, getTerrainHeight(s.x, s.z) + 0.14, s.z);
  scene.add(sancRing);

  // 8. ANCIENT BIOME RUINS (5 Distinct Ruin Landmarks on Flattened Plateaus)
  RUIN_DEFS.forEach((rd) => {
    place('bld_wall_tower', rd.x, rd.z, 5.4, { tintMainHex: rd.tint, rotY: 0.4, castShadow: false, isDecor: true });
    place('bld_wall', rd.x + 3.6, rd.z + 1.2, 3.0, { tintMainHex: rd.tint, rotY: 0.9, castShadow: false, isDecor: true });
    place('prop_bonfire', rd.x - 2.4, rd.z + 2.2, 1.5, { castShadow: false, isDecor: true });
    ruins.push(rd);
  });

  // 9. DISTRIBUTED 3D RESOURCE NODES ACROSS ALL 5 BIOMES (13 Nodes on Flattened Plateaus!)
  RESOURCE_DEFS.forEach((rn) => {
    const mesh = place(rn.model, rn.x, rn.z, rn.h, {
      castShadow: false,
      interact: { kind: 'resource', resId: rn.id, name: rn.name }
    });
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.0, 28),
      new THREE.MeshBasicMaterial({ color: rn.color, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(rn.x, getTerrainHeight(rn.x, rn.z) + 0.14, rn.z);
    scene.add(ring);
    resourceNodes.push({ ...rn, pos: new THREE.Vector3(rn.x, getWalkableHeight(rn.x, rn.z), rn.z), mesh, ring });
  });

  // 10. BARBARIAN CAMPFIRES
  const campCoords = [[-100, 112], [96, 84], [-88, -92], [88, -80], [-28, 96]];
  campCoords.forEach(([cx, cz]) => {
    place('prop_bonfire', cx, cz, 1.8, { castShadow: false, isDecor: true });
  });

  // 11. BIOME-SPECIFIC FLORA, ROCKS & MOUNTAIN RIDGES
  let seed = 2027;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  let placedDecor = 0;
  for (let i = 0; i < 1200 && placedDecor < 480; i++) {
    const tx = (rand() - 0.5) * 575;
    const tz = (rand() - 0.5) * 575;

    if (Math.hypot(tx - p.x, tz - p.z) < 28) continue;
    if (PLAYER_VILLAGES.some((v) => Math.hypot(tx - v.x, tz - v.z) < 16)) continue;
    if (Math.hypot(tx - s.x, tz - s.z) < 14) continue;
    if (Math.hypot(tx - KINGDOM_LOCATIONS.volcano.x, tz - KINGDOM_LOCATIONS.volcano.z) < 42) continue;
    if (isWaterAt(tx, tz) || isNearWaterBody(tx, tz, 4.0)) continue;
    if (RESOURCE_DEFS.some((r) => Math.hypot(tx - r.x, tz - r.z) < 8.5)) continue;
    if (RUIN_DEFS.some((r) => Math.hypot(tx - r.x, tz - r.z) < 9.5)) continue;

    const biome = getDominantBiome(tx, tz);
    if (biome.id === 'forest') {
      const kind = rand() > 0.35 ? 'env_tree_oak' : 'env_tree_pine1';
      place(kind, tx, tz, 5.6 + rand() * 3.0, { rotY: rand() * Math.PI * 2, castShadow: false, isDecor: true });
    } else if (biome.id === 'snow') {
      const kind = rand() > 0.25 ? 'env_tree_pine2' : 'env_rock';
      const h = kind === 'env_rock' ? 1.8 + rand() * 2.0 : 5.8 + rand() * 2.8;
      place(kind, tx, tz, h, { tintMainHex: 0xd9eefb, rotY: rand() * Math.PI * 2, castShadow: false, isDecor: true });
    } else if (biome.id === 'desert') {
      const kind = rand() > 0.4 ? 'env_rock' : 'env_tree_autumn';
      const h = kind === 'env_rock' ? 1.8 + rand() * 2.2 : 4.2 + rand() * 1.8;
      place(kind, tx, tz, h, { tintMainHex: 0xd4a455, rotY: rand() * Math.PI * 2, castShadow: false, isDecor: true });
    } else if (biome.id === 'swamp') {
      const kind = rand() > 0.45 ? 'env_tree_autumn' : 'env_rock';
      const h = kind === 'env_rock' ? 1.5 + rand() * 1.8 : 4.8 + rand() * 2.2;
      place(kind, tx, tz, h, { tintMainHex: 0x4b6344, rotY: rand() * Math.PI * 2, castShadow: false, isDecor: true });
    } else {
      place('env_rock', tx, tz, 2.0 + rand() * 2.4, { tintMainHex: 0x4d3533, rotY: rand() * Math.PI * 2, castShadow: false, isDecor: true });
    }
    placedDecor++;
  }

  // Interior Biome Mountain Ridges + Perimeter Mountains
  const interiorMtns = [
    [-24, -108], [62, -92], [78, 8], [-116, 12], [134, 8], [8, 156], [-48, -216], [64, -212],
    [-220, 40], [224, 34], [-132, 224], [128, -220]
  ];
  interiorMtns.forEach(([mx, mz], i) => {
    if (!isNearWaterBody(mx, mz, 8) && !PLAYER_VILLAGES.some((v) => Math.hypot(mx - v.x, mz - v.z) < 18)) {
      place('env_mountain', mx, mz, 10.5 + (i % 3) * 2.5, { rotY: i * 1.1, castShadow: false, isDecor: true });
    }
  });

  for (let a = 0; a < 44; a++) {
    const ang = (a / 44) * Math.PI * 2;
    const dist = 316 + (a % 3) * 8;
    const mx = Math.cos(ang) * dist;
    const mz = Math.sin(ang) * dist;
    place('env_mountain', mx, mz, 18 + (a % 3) * 5.0, { rotY: ang, castShadow: false, isDecor: true });
  }

  // 12. 2,200 3D STYLIZED GRASS & WILDFLOWER SPRITES (InstancedMesh, 1 draw call!)
  const gCan = document.createElement('canvas');
  gCan.width = gCan.height = 128;
  const gCtx = gCan.getContext('2d');
  gCtx.clearRect(0, 0, 128, 128);
  const bladeColors = ['#3ea126', '#56bd36', '#7be352', '#33851d'];
  for (let b = 0; b < 16; b++) {
    const bx = 18 + (b / 15) * 92;
    const bh = 48 + (b % 3) * 22;
    gCtx.strokeStyle = bladeColors[b % bladeColors.length];
    gCtx.lineWidth = 7;
    gCtx.lineCap = 'round';
    gCtx.beginPath();
    gCtx.moveTo(bx, 124);
    gCtx.quadraticCurveTo(bx + (b % 2 === 0 ? -12 : 12), 124 - bh * 0.55, bx + (b % 2 === 0 ? -18 : 18), 124 - bh);
    gCtx.stroke();
  }
  for (const [fx, fy, fc] of [[32, 62, '#fff370'], [58, 48, '#ffffff'], [84, 58, '#ff7eb6'], [102, 74, '#ffeb3b']]) {
    gCtx.fillStyle = fc;
    gCtx.beginPath(); gCtx.arc(fx, fy, 7, 0, Math.PI * 2); gCtx.fill();
  }
  const grassTex = new THREE.CanvasTexture(gCan);
  grassTex.magFilter = THREE.NearestFilter;
  grassTex.minFilter = THREE.NearestFilter;
  grassTex.generateMipmaps = false;
  grassTex.colorSpace = THREE.SRGBColorSpace;
  const grassMat = new THREE.MeshBasicMaterial({
    map: grassTex, alphaTest: 0.45, side: THREE.DoubleSide
  });
  const grassGeo = new THREE.PlaneGeometry(2.0, 1.55);
  grassGeo.translate(0, 0.72, 0);
  const tuftCount = 2200;
  const tuftInst = new THREE.InstancedMesh(grassGeo, grassMat, tuftCount);
  const dummy = new THREE.Object3D();
  let tIdx = 0;
  // Dense wildflower & grass ring right around Valdris clearing!
  for (let i = 0; i < 220 && tIdx < tuftCount; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 12 + rand() * 34;
    const gx = p.x + 12 + Math.cos(ang) * rad;
    const gz = p.z + Math.sin(ang) * rad;
    if (isWaterAt(gx, gz) || Math.hypot(gx - (p.x + 17), gz - p.z) < 6.2) continue;
    dummy.position.set(gx, getTerrainHeight(gx, gz), gz);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    const sc = 0.8 + rand() * 0.7;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    tuftInst.setMatrixAt(tIdx++, dummy.matrix);
  }
  for (let i = 0; i < 4200 && tIdx < tuftCount; i++) {
    const gx = (rand() - 0.5) * 560;
    const gz = (rand() - 0.5) * 560;
    if (isWaterAt(gx, gz)) continue;
    if (Math.hypot(gx - p.x, gz - p.z) < 16) continue;
    if (PLAYER_VILLAGES.some((v) => Math.hypot(gx - v.x, gz - v.z) < 11)) continue;
    const bm = getDominantBiome(gx, gz);
    if (bm.id === 'volcano' || bm.id === 'snow') continue;
    dummy.position.set(gx, getTerrainHeight(gx, gz), gz);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    const sc = 0.85 + rand() * 0.8;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    tuftInst.setMatrixAt(tIdx++, dummy.matrix);
  }
  tuftInst.count = tIdx;
  tuftInst.instanceMatrix.needsUpdate = true;
  scene.add(tuftInst);

  // 13. 3D GLOW SPRITES (Campfires, Sanctuary Aura & Volcanic Ember Glow)
  const glowCan = document.createElement('canvas');
  glowCan.width = glowCan.height = 128;
  const glCtx = glowCan.getContext('2d');
  const grad = glCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 175, 70, 0.55)');
  grad.addColorStop(1, 'rgba(255, 120, 30, 0)');
  glCtx.fillStyle = grad;
  glCtx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(glowCan);
  glowTex.colorSpace = THREE.SRGBColorSpace;

  function addGlowSprite(x, z, yOff, scale, colorHex) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: colorHex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sp.position.set(x, getTerrainHeight(x, z) + yOff, z);
    sp.scale.set(scale, scale, 1);
    scene.add(sp);
  }
  campCoords.forEach(([cx, cz]) => addGlowSprite(cx, cz, 1.8, 5.2, 0xff8a30));
  addGlowSprite(s.x, s.z, 5.5, 14.0, 0xffe28a);
  addGlowSprite(p.x + 17, p.z, 5.5, 16.0, 0xfff0b3);
  BRIDGES.forEach((b) => addGlowSprite(b.x, b.z, 5.0, 15.0, 0xfff2c2));
  addGlowSprite(KINGDOM_LOCATIONS.volcano.x, KINGDOM_LOCATIONS.volcano.z, 5.2, 28.0, 0xff5722);

  // 14. DQ3 HD-2D CIRCULAR STONE PLAZAS + VALDRIS COURTYARD + COBBLESTONE ROAD + PILLARS & FENCES
  const stonePillarMat = new THREE.MeshStandardMaterial({ color: 0xb5ab98, roughness: 0.85 });
  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0x8a5226, roughness: 0.82 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x4db52d, roughness: 0.78 });

  // Player World-Map Stone Apron & Cobblestone Walkway to Plaza
  const py0 = getTerrainHeight(p.x, p.z);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.22, 12.5), courtyardMat);
  apron.position.set(p.x, py0 + 0.11, p.z);
  apron.receiveShadow = true;
  scene.add(apron);
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(18, 0.16, 4.4), courtyardMat);
  walkway.position.set(p.x + 9, py0 + 0.08, p.z);
  walkway.receiveShadow = true;
  scene.add(walkway);

  function addStonePlaza(px, pz, radius) {
    const py = getTerrainHeight(px, pz);
    const plazaMat = new THREE.MeshStandardMaterial({ color: 0xd6ccb4, roughness: 0.85, metalness: 0.04 });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xa6987e, roughness: 0.88 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.3, 0.14, 24), plazaMat);
    base.position.set(px, py + 0.06, pz);
    base.receiveShadow = true;
    scene.add(base);
    const inner = new THREE.Mesh(new THREE.RingGeometry(radius * 0.45, radius * 0.56, 24), ringMat);
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(px, py + 0.15, pz);
    scene.add(inner);

    // 4 Carved Stone Pillars + Glowing Lantern Tops flanking the plaza
    for (const [ox, oz] of [[-radius - 0.8, -2.8], [-radius - 0.8, 2.8], [radius + 0.8, -2.8], [radius + 0.8, 2.8]]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.5, 0.95), stonePillarMat);
      pil.position.set(px + ox, py + 1.25, pz + oz);
      pil.castShadow = true;
      pil.receiveShadow = true;
      scene.add(pil);
      addGlowSprite(px + ox, pz + oz, 2.8, 3.2, 0xffd56b);
    }
  }
  addStonePlaza(p.x + 17, p.z, 5.6);
  addStonePlaza(s.x, s.z, 8.2);

  // Wooden Fences & Lush Bushes framing Valdris Plaza (DQ3 HD-2D look!)
  function addFenceRow(x1, z1, x2, z2) {
    const py = getTerrainHeight(x1, z1);
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const fg = new THREE.Group();
    fg.position.set((x1 + x2) / 2, py, (z1 + z2) / 2);
    fg.rotation.y = ang;
    for (const ry of [0.45, 0.95]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, len), fenceWoodMat);
      rail.position.y = ry;
      fg.add(rail);
    }
    const posts = Math.max(2, Math.round(len / 1.8));
    for (let i = 0; i < posts; i++) {
      const pz = -len / 2 + (i / (posts - 1)) * len;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.24), fenceWoodMat);
      post.position.set(0, 0.62, pz);
      fg.add(post);
    }
    scene.add(fg);
  }
  addFenceRow(p.x + 8, p.z + 7.2, p.x + 16, p.z + 7.2);
  addFenceRow(p.x + 8, p.z - 7.2, p.x + 16, p.z - 7.2);

  function addBushCluster(bx, bz, scale = 1.0) {
    const by = getTerrainHeight(bx, bz);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    for (const [ox, oy, oz, r] of [[0, 0.55, 0, 0.85], [-0.55, 0.42, 0.3, 0.62], [0.55, 0.45, -0.25, 0.66]]) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), bushMat);
      m.position.set(ox * scale, oy * scale, oz * scale);
      m.castShadow = true;
      bg.add(m);
    }
    scene.add(bg);
  }
  for (const [bx, bz] of [
    [p.x + 10, p.z + 8.8], [p.x + 23, p.z + 8], [p.x + 10, p.z - 8.8], [p.x + 23, p.z - 8],
    [p.x + 26, p.z + 4], [p.x + 26, p.z - 4], [p.x - 9, p.z + 8], [p.x - 9, p.z - 8]
  ]) {
    addBushCluster(bx, bz, 0.95);
  }
  for (const [tx, tz, kind, h] of [
    [p.x + 6, p.z + 11.5, 'env_tree_oak', 7.2],
    [p.x + 25, p.z + 11, 'env_tree_oak', 6.8],
    [p.x + 6, p.z - 11.5, 'env_tree_pine1', 7.4],
    [p.x + 25, p.z - 11, 'env_tree_oak', 7.0],
    [p.x - 12, p.z + 10, 'env_tree_pine1', 7.6],
    [p.x - 12, p.z - 10, 'env_tree_oak', 7.4]
  ]) {
    place(kind, tx, tz, h, { castShadow: false, isDecor: true });
  }

  // 15. TWINKLING HD-2D WATER SPARKLES + DRIFTING GOLDEN POLLEN MOTES
  const spPos = [];
  for (let i = 0; i < 650 && spPos.length < 320 * 3; i++) {
    const wx = (rand() - 0.5) * 580;
    const wz = (rand() - 0.5) * 580;
    if (isWaterAt(wx, wz)) {
      spPos.push(wx, -0.22, wz);
    }
  }
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.Float32BufferAttribute(spPos, 3));
  const spMat = new THREE.PointsMaterial({
    map: glowTex, color: 0xe0fbff, size: 2.2, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const waterSparkles = new THREE.Points(spGeo, spMat);
  scene.add(waterSparkles);

  const motePos = [];
  for (let i = 0; i < 300; i++) {
    motePos.push((rand() - 0.5) * 480, 2.2 + rand() * 4.5, (rand() - 0.5) * 480);
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.Float32BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: glowTex, color: 0xffeaa0, size: 1.4, transparent: true, opacity: 0.65,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  scene.add(new THREE.Points(moteGeo, moteMat));

  return {
    terrainMesh,
    interactables,
    resourceNodes,
    ruins,
    sancRingMat,
    sancLight,
    sun,
    setVillageMode(active) {
      inPlayerVillage = active;
      playerWalls.group.visible = active;
    },
    applyPlayerWallSkin(mainHex, trimHex) {
      playerWalls.bannerMat.color.setHex(mainHex);
      if (trimHex) playerWalls.trimMat.color.setHex(trimHex);
    },
    update(dt, t, camera, camTarget) {
      waterTex.offset.y -= dt * 0.14;
      spMat.opacity = 0.6 + Math.sin(t * 3.2) * 0.3;
      lavaMat.emissiveIntensity = 1.55 + Math.sin(t * 3.4) * 0.4;
      volcanoLight.intensity = 22 + Math.sin(t * 4.2) * 4.5;
      sancRing.rotation.z = t * 0.25;
      playerWalls.group.visible = inPlayerVillage;

      // Move directional shadow frustum to follow camera target for crisp 3D shadows everywhere!
      if (camTarget) {
        sun.target.position.copy(camTarget);
        sun.position.set(camTarget.x + 48, camTarget.y + 76, camTarget.z + 52);
      }

      // Mobile-friendly distance culling on decorative props + Town Hall LOD switching
      if (camera) {
        const cx = camera.position.x, cz = camera.position.z;
        for (let i = 0; i < decorObjects.length; i++) {
          const obj = decorObjects[i];
          const dSq = (obj.position.x - cx) ** 2 + (obj.position.z - cz) ** 2;
          obj.visible = dSq < 250 * 250;
        }

        for (let i = 0; i < villageLods.length; i++) {
          const v = villageLods[i];
          const dSq = (v.cx - cx) ** 2 + (v.cz - cz) ** 2;
          const showDetailed = dSq < 115 * 115;
          v.detailed.visible = showDetailed;
          v.lod.visible = !showDetailed;
        }
      }
    }
  };
}
