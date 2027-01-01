import * as THREE from 'three';

/**
 * HD-2D PIXEL ART SPRITE ENGINE
 * Generates razor-sharp NearestFilter pixel-art textures (with dark outlines,
 * shading, and faction tinting) for every character, commander, monster,
 * building, tree, rock, and prop in Chroniques de Valdris!
 */
const spriteTexCache = new Map();

function hexToRgb(hex) {
  const n = typeof hex === 'number' ? hex : 0x3b82f6;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbStr(r, g, b, mul = 1) {
  return `rgb(${Math.max(0, Math.min(255, Math.round(r * mul)))},${Math.max(0, Math.min(255, Math.round(g * mul)))},${Math.max(0, Math.min(255, Math.round(b * mul)))})`;
}

function createPixelCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Add crisp 1-pixel dark outline (#16111d) around any non-transparent pixel
function addPixelOutline(c, ctx) {
  const w = c.width, h = c.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const out = new Uint8ClampedArray(d);
  const isOpaque = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return d[(y * w + x) * 4 + 3] > 128;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 128) continue;
      if (isOpaque(x - 1, y) || isOpaque(x + 1, y) || isOpaque(x, y - 1) || isOpaque(x, y + 1)) {
        out[i] = 22; out[i + 1] = 17; out[i + 2] = 29; out[i + 3] = 255;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
}

function finalizeTexture(c) {
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawHumanoidSprite(ctx, tintHex, opts = {}) {
  const [r, g, b] = hexToRgb(tintHex ?? 0x2574d8);
  const armor = rgbStr(r, g, b, 1.0);
  const armorHi = rgbStr(r, g, b, 1.32);
  const armorDk = rgbStr(r, g, b, 0.65);
  const skin = opts.skin || '#f2c29b';
  const metal = '#cbd5e1';
  const metalDk = '#64748b';
  const gold = '#fbbf24';
  const frame = opts.frame || 0; // 0: idle, 1: stepA, 2: stepB, 3: attack

  const legL = frame === 1 ? -2 : frame === 2 ? 1 : 0;
  const legR = frame === 2 ? -2 : frame === 1 ? 1 : 0;
  const bob = (frame === 1 || frame === 2) ? -1 : 0;

  // Boots / Legs
  px(ctx, 12, 24 + legL, 3, 5, '#3b2618');
  px(ctx, 17, 24 + legR, 3, 5, '#3b2618');

  // Torso / Tunic
  px(ctx, 11, 14 + bob, 10, 10, armor);
  px(ctx, 11, 14 + bob, 3, 9, armorHi);
  px(ctx, 18, 15 + bob, 3, 8, armorDk);
  px(ctx, 11, 21 + bob, 10, 2, '#5c3a21'); // belt
  px(ctx, 15, 21 + bob, 2, 2, gold);      // buckle

  // Cape for Heroes
  if (opts.isHero) {
    px(ctx, 9, 14 + bob, 2, 11, armorDk);
    px(ctx, 21, 14 + bob, 2, 11, armorDk);
    px(ctx, 10, 13 + bob, 12, 2, gold); // pauldrons
  }

  // Head & Helmet / Hood
  px(ctx, 12, 7 + bob, 8, 7, skin);
  px(ctx, 13, 10 + bob, 2, 2, '#1e1b2e'); // eye L
  px(ctx, 17, 10 + bob, 2, 2, '#1e1b2e'); // eye R

  if (opts.role === 'archer' || opts.role === 'sylvara') {
    px(ctx, 11, 5 + bob, 10, 4, armor);
    px(ctx, 12, 4 + bob, 8, 2, armorHi);
  } else if (opts.role === 'mage' || opts.role === 'morwenna') {
    px(ctx, 10, 6 + bob, 12, 2, armorDk);
    px(ctx, 12, 3 + bob, 8, 4, armor);
    px(ctx, 14, 1 + bob, 4, 3, gold);
  } else if (opts.role === 'barbarian') {
    px(ctx, 11, 5 + bob, 10, 3, '#78350f');
    px(ctx, 9, 4 + bob, 2, 3, '#e2e8f0');  // horns
    px(ctx, 21, 4 + bob, 2, 3, '#e2e8f0');
  } else {
    px(ctx, 11, 5 + bob, 10, 4, metal);
    px(ctx, 12, 4 + bob, 8, 2, '#f8fafc');
    if (opts.isHero) px(ctx, 14, 1 + bob, 4, 4, gold); // hero crest plume
  }

  // Weapons & Shields
  const swing = frame === 3 ? -4 : 0;
  if (opts.role === 'archer' || opts.role === 'sylvara') {
    px(ctx, 22, 10 + bob + swing, 2, 12, '#854d0e');
    px(ctx, 24, 12 + bob + swing, 1, 8, '#f8fafc');
    if (frame === 3) px(ctx, 24, 15 + bob, 6, 1, gold);
  } else if (opts.role === 'mage' || opts.role === 'morwenna') {
    px(ctx, 23, 8 + bob + swing, 2, 18, '#78350f');
    px(ctx, 22, 5 + bob + swing, 4, 4, '#38bdf8');
    px(ctx, 23, 6 + bob + swing, 2, 2, '#ffffff');
  } else if (opts.role === 'barbarian') {
    px(ctx, 22, 10 + bob + swing, 2, 12, '#78350f');
    px(ctx, 21, 8 + bob + swing, 5, 5, metalDk);
    px(ctx, 24, 9 + bob + swing, 2, 3, '#f8fafc');
  } else {
    // Shield left + Sword/Axe right
    px(ctx, 6, 14 + bob, 5, 8, armor);
    px(ctx, 7, 15 + bob, 3, 6, gold);
    px(ctx, 22, 9 + bob + swing, 2, 11, frame === 3 ? '#fef08a' : metal);
    px(ctx, 21, 18 + bob + swing, 4, 2, gold);
  }
}

function drawCavalrySprite(ctx, tintHex, frame = 0) {
  const [r, g, b] = hexToRgb(tintHex ?? 0x1e88c7);
  const armor = rgbStr(r, g, b, 1.0);
  const bob = frame === 1 ? -2 : frame === 2 ? -1 : 0;

  // Warhorse body
  px(ctx, 10, 22 + bob, 26, 11, '#7c4a26');
  px(ctx, 12, 23 + bob, 20, 4, '#9c6238');
  px(ctx, 32, 15 + bob, 7, 9, '#7c4a26'); // neck
  px(ctx, 35, 13 + bob, 7, 6, '#5c3318'); // head
  px(ctx, 8, 22 + bob, 3, 8, '#3d2210');  // tail
  // Horse legs
  const s1 = frame === 1 ? -3 : 0;
  const s2 = frame === 2 ? -3 : 0;
  px(ctx, 12, 33 + bob + s1, 3, 9, '#4a2a14');
  px(ctx, 17, 33 + bob + s2, 3, 9, '#4a2a14');
  px(ctx, 28, 33 + bob + s2, 3, 9, '#4a2a14');
  px(ctx, 33, 33 + bob + s1, 3, 9, '#4a2a14');
  // Caparison
  px(ctx, 13, 22 + bob, 16, 7, armor);
  px(ctx, 15, 24 + bob, 12, 2, '#fbbf24');

  // Armored Knight Rider
  px(ctx, 17, 10 + bob, 10, 12, armor);
  px(ctx, 18, 4 + bob, 8, 6, '#cbd5e1');
  px(ctx, 20, 1 + bob, 4, 3, '#fbbf24');
  // Lance
  const thrust = frame === 3 ? 5 : 0;
  px(ctx, 24 + thrust, 13 + bob, 18, 2, '#78350f');
  px(ctx, 41 + thrust, 12 + bob, 5, 4, '#f8fafc');
}

function drawMonsterSprite(ctx, kind, frame = 0) {
  const bob = frame === 1 ? -2 : 0;
  if (kind === 'mob_dragon') {
    // Crimson & Ember Dragon Ignis (48x48)
    px(ctx, 4, 10 + bob, 14, 16, '#991b1b'); // wing L
    px(ctx, 30, 10 + bob, 14, 16, '#991b1b'); // wing R
    px(ctx, 8, 12 + bob, 8, 10, '#f97316');
    px(ctx, 32, 12 + bob, 8, 10, '#f97316');
    px(ctx, 16, 18 + bob, 16, 18, '#dc2626'); // body
    px(ctx, 19, 22 + bob, 10, 12, '#fbbf24'); // belly
    px(ctx, 18, 8 + bob, 12, 10, '#b91c1c');  // head
    px(ctx, 16, 4 + bob, 3, 5, '#fef08a');   // horn L
    px(ctx, 29, 4 + bob, 3, 5, '#fef08a');   // horn R
    px(ctx, 20, 11 + bob, 2, 2, '#fef08a');  // eye L
    px(ctx, 26, 11 + bob, 2, 2, '#fef08a');  // eye R
    px(ctx, 15, 36 + bob, 5, 8, '#7f1d1d');
    px(ctx, 28, 36 + bob, 5, 8, '#7f1d1d');
  } else if (kind === 'mob_mammoth') {
    px(ctx, 10, 16 + bob, 28, 18, '#78350f');
    px(ctx, 13, 18 + bob, 22, 10, '#92400e');
    px(ctx, 32, 22 + bob, 5, 14, '#78350f'); // trunk
    px(ctx, 30, 29 + bob, 10, 3, '#fef3c7'); // tusk
    px(ctx, 12, 34 + bob, 5, 10, '#451a03');
    px(ctx, 21, 34 + bob, 5, 10, '#451a03');
    px(ctx, 30, 34 + bob, 5, 10, '#451a03');
  } else if (kind === 'mob_behemoth_aquatic') {
    px(ctx, 12, 18 + bob, 24, 18, '#0284c7');
    px(ctx, 15, 22 + bob, 18, 12, '#38bdf8');
    px(ctx, 17, 9 + bob, 14, 11, '#0369a1');
    px(ctx, 14, 6 + bob, 4, 8, '#67e8f9'); // fin L
    px(ctx, 30, 6 + bob, 4, 8, '#67e8f9'); // fin R
    px(ctx, 20, 13 + bob, 2, 2, '#fef08a');
    px(ctx, 26, 13 + bob, 2, 2, '#fef08a');
  } else if (kind === 'mob_behemoth_swamp') {
    px(ctx, 4, 12 + bob, 14, 14, '#581c87');
    px(ctx, 30, 12 + bob, 14, 14, '#581c87');
    px(ctx, 16, 16 + bob, 16, 18, '#7e22ce');
    px(ctx, 18, 10 + bob, 12, 8, '#a855f7');
    px(ctx, 20, 13 + bob, 2, 2, '#bef264');
    px(ctx, 26, 13 + bob, 2, 2, '#bef264');
  } else if (kind === 'mob_behemoth_desert') {
    px(ctx, 13, 14 + bob, 22, 22, '#d97706');
    px(ctx, 16, 16 + bob, 16, 14, '#f59e0b');
    px(ctx, 18, 7 + bob, 12, 8, '#b45309');
    px(ctx, 20, 10 + bob, 2, 2, '#fef08a');
    px(ctx, 26, 10 + bob, 2, 2, '#fef08a');
    px(ctx, 14, 36 + bob, 6, 8, '#92400e');
    px(ctx, 28, 36 + bob, 6, 8, '#92400e');
  } else {
    // Forest Goliath Treant
    px(ctx, 14, 14 + bob, 20, 22, '#4d7c0f');
    px(ctx, 11, 10 + bob, 26, 12, '#65a30d');
    px(ctx, 17, 20 + bob, 14, 16, '#78350f');
    px(ctx, 20, 16 + bob, 2, 2, '#bef264');
    px(ctx, 26, 16 + bob, 2, 2, '#bef264');
    px(ctx, 14, 36 + bob, 6, 8, '#451a03');
    px(ctx, 28, 36 + bob, 6, 8, '#451a03');
  }
}

function drawBuildingSprite(ctx, name, tintHex) {
  const [r, g, b] = hexToRgb(tintHex ?? 0x2574d8);
  const roof = rgbStr(r, g, b, 1.05);
  const roofHi = rgbStr(r, g, b, 1.35);
  const roofDk = rgbStr(r, g, b, 0.72);
  const stone = '#d6ccb4';
  const stoneDk = '#9b8f78';
  const wood = '#8c5828';
  const woodDk = '#5c3614';
  const gold = '#fbbf24';

  if (name === 'bld_citadel' || name === 'bld_wonder') {
    // Grand HD-2D Castle Keep (64x64)
    px(ctx, 10, 32, 44, 28, stone);
    px(ctx, 10, 32, 8, 28, '#ebe3cf');
    px(ctx, 44, 32, 10, 28, stoneDk);
    // Side towers
    px(ctx, 6, 20, 12, 40, stone);
    px(ctx, 46, 20, 12, 40, stoneDk);
    px(ctx, 4, 12, 16, 10, roof);
    px(ctx, 44, 12, 16, 10, roofDk);
    px(ctx, 8, 8, 8, 5, roofHi);
    px(ctx, 48, 8, 8, 5, roof);
    // Central spire
    px(ctx, 20, 16, 24, 22, '#e8dfc9');
    px(ctx, 18, 8, 28, 10, roof);
    px(ctx, 24, 3, 16, 6, roofHi);
    px(ctx, 31, 0, 2, 5, gold);
    // Arched Gate
    px(ctx, 25, 42, 14, 18, woodDk);
    px(ctx, 27, 44, 10, 16, wood);
    px(ctx, 28, 24, 8, 8, '#38bdf8');
  } else if (name === 'bld_sanctuary') {
    px(ctx, 10, 48, 44, 12, stone);
    px(ctx, 14, 26, 6, 24, '#fef3c7');
    px(ctx, 44, 26, 6, 24, '#fde68a');
    px(ctx, 26, 28, 12, 22, '#fef9c3');
    px(ctx, 12, 16, 40, 12, gold);
    px(ctx, 20, 8, 24, 9, '#fef08a');
    px(ctx, 28, 18, 8, 8, '#38bdf8');
  } else if (name === 'bld_barracks') {
    px(ctx, 10, 32, 44, 28, stone);
    px(ctx, 8, 18, 48, 16, '#dc2626');
    px(ctx, 12, 14, 40, 6, '#ef4444');
    px(ctx, 25, 42, 14, 18, woodDk);
    px(ctx, 29, 22, 6, 6, gold);
  } else if (name === 'bld_archery') {
    px(ctx, 10, 32, 44, 28, wood);
    px(ctx, 8, 18, 48, 15, '#16a34a');
    px(ctx, 14, 14, 36, 5, '#22c55e');
    px(ctx, 42, 42, 10, 10, '#ffffff'); // target
    px(ctx, 45, 45, 4, 4, '#ef4444');
    px(ctx, 20, 42, 12, 18, woodDk);
  } else if (name === 'bld_stables') {
    px(ctx, 8, 34, 48, 26, wood);
    px(ctx, 6, 20, 52, 15, '#d97706');
    px(ctx, 14, 15, 36, 6, '#f59e0b');
    px(ctx, 18, 40, 14, 20, '#3b200c');
    px(ctx, 38, 40, 10, 10, '#fef08a');
  } else if (name === 'bld_farm') {
    px(ctx, 8, 44, 48, 16, '#a16207'); // golden wheat field
    px(ctx, 12, 46, 40, 10, '#facc15');
    px(ctx, 14, 24, 28, 22, '#f59e0b');
    px(ctx, 10, 14, 36, 12, '#dc2626');
    px(ctx, 22, 34, 10, 12, woodDk);
  } else if (name === 'bld_mill') {
    px(ctx, 14, 30, 36, 30, wood);
    px(ctx, 10, 18, 44, 14, '#0284c7');
    px(ctx, 22, 42, 14, 18, woodDk);
    px(ctx, 44, 38, 12, 12, '#94a3b8'); // saw blade
  } else if (name === 'bld_goldmine' || name === 'res_mine' || name === 'res_gold') {
    px(ctx, 10, 26, 44, 34, stoneDk);
    px(ctx, 16, 18, 32, 14, stone);
    px(ctx, 22, 38, 20, 22, '#1e1b2e'); // mine tunnel
    px(ctx, 14, 46, 8, 8, gold);
    px(ctx, 42, 44, 9, 9, gold);
    px(ctx, 28, 24, 8, 8, name === 'res_gold' ? '#38bdf8' : gold);
  } else if (name === 'bld_manawell') {
    px(ctx, 14, 36, 36, 24, stone);
    px(ctx, 18, 32, 28, 8, '#38bdf8');
    px(ctx, 26, 14, 12, 20, '#d946ef');
    px(ctx, 29, 10, 6, 8, '#f5d0fe');
  } else if (name === 'bld_hospital') {
    px(ctx, 12, 30, 40, 30, '#f8fafc');
    px(ctx, 10, 18, 44, 14, '#10b981');
    px(ctx, 29, 36, 6, 16, '#ef4444');
    px(ctx, 24, 41, 16, 6, '#ef4444');
  } else if (name === 'bld_wall_tower') {
    px(ctx, 18, 18, 28, 42, stone);
    px(ctx, 14, 10, 36, 10, roof);
    px(ctx, 26, 42, 12, 18, woodDk);
  } else if (name === 'bld_wall_gate') {
    px(ctx, 6, 22, 52, 38, stone);
    px(ctx, 20, 34, 24, 26, woodDk);
    px(ctx, 14, 14, 36, 10, roof);
  } else if (name === 'bld_wall') {
    px(ctx, 6, 32, 52, 28, stone);
    px(ctx, 8, 26, 10, 8, stone);
    px(ctx, 27, 26, 10, 8, stone);
    px(ctx, 46, 26, 10, 8, stone);
  } else {
    px(ctx, 12, 28, 40, 32, stone);
    px(ctx, 10, 16, 44, 14, roof);
  }
}

function drawEnvSprite(ctx, name, tintHex) {
  const [r, g, b] = hexToRgb(tintHex ?? 0x4ea832);
  const leaf = tintHex ? rgbStr(r, g, b, 1.0) : '#4eb835';
  const leafHi = tintHex ? rgbStr(r, g, b, 1.3) : '#7ce058';
  const leafDk = tintHex ? rgbStr(r, g, b, 0.7) : '#2e7d20';

  if (name === 'env_tree_oak' || name === 'env_tree_autumn') {
    px(ctx, 13, 18, 6, 13, '#6b3e1b');
    px(ctx, 6, 8, 20, 14, leaf);
    px(ctx, 9, 4, 14, 8, leafHi);
    px(ctx, 8, 17, 16, 5, leafDk);
  } else if (name === 'env_tree_pine1' || name === 'env_tree_pine2') {
    const pine = name === 'env_tree_pine2' ? '#cfe8f7' : '#2d7a31';
    const pineHi = name === 'env_tree_pine2' ? '#ffffff' : '#49a84d';
    px(ctx, 14, 22, 4, 9, '#5c3415');
    px(ctx, 6, 18, 20, 6, pine);
    px(ctx, 9, 12, 14, 7, pine);
    px(ctx, 12, 6, 8, 7, pineHi);
    px(ctx, 14, 3, 4, 4, pineHi);
  } else if (name === 'env_rock') {
    const rk = tintHex ? rgbStr(r, g, b, 1.0) : '#8b8d94';
    px(ctx, 6, 16, 20, 13, rk);
    px(ctx, 9, 11, 14, 7, '#b4b8c2');
    px(ctx, 18, 18, 8, 11, '#5d6069');
  } else if (name === 'env_mountain') {
    px(ctx, 4, 36, 56, 26, '#64748b');
    px(ctx, 12, 20, 40, 20, '#475569');
    px(ctx, 20, 8, 24, 16, '#e2e8f0');
    px(ctx, 26, 3, 12, 8, '#ffffff');
  } else if (name === 'prop_bonfire') {
    px(ctx, 8, 24, 16, 5, '#5c3415');
    px(ctx, 11, 13, 10, 12, '#f97316');
    px(ctx, 13, 8, 6, 12, '#facc15');
    px(ctx, 15, 11, 2, 6, '#fef9c3');
  }
}

export function getPixelSpriteTexture(name, tintHex = null, frame = 0) {
  const key = `${name}_${tintHex ?? 'def'}_${frame}`;
  if (spriteTexCache.has(key)) return spriteTexCache.get(key);

  const isBuilding = name.startsWith('bld_') || name.startsWith('res_') || name === 'env_mountain' || name === 'event_cart';
  const isLargeUnit = name.startsWith('mob_') || name === 'cavalry';
  const size = isBuilding ? 64 : (isLargeUnit ? 48 : 32);

  const { c, ctx } = createPixelCanvas(size, size);

  if (name === 'cavalry') {
    drawCavalrySprite(ctx, tintHex, frame);
  } else if (name.startsWith('mob_')) {
    drawMonsterSprite(ctx, name, frame);
  } else if (name.startsWith('hero_') || name.startsWith('unit_')) {
    const role = name.includes('sylvara') || name.includes('archer') ? 'archer'
      : name.includes('morwenna') ? 'morwenna'
      : name.includes('barbarian') ? 'barbarian'
      : 'melee';
    drawHumanoidSprite(ctx, tintHex, { role, isHero: name.startsWith('hero_'), frame });
  } else if (isBuilding) {
    drawBuildingSprite(ctx, name, tintHex);
  } else {
    drawEnvSprite(ctx, name, tintHex);
  }

  addPixelOutline(c, ctx);
  const tex = finalizeTexture(c);
  spriteTexCache.set(key, tex);
  return tex;
}
