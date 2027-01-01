import * as THREE from 'three';

/**
 * DRAGON QUEST III HD-2D INSPIRED PIXEL-ART SPRITE ENGINE
 * Generates rich 16-bit/32-bit multi-tone shaded pixel art (48x48 & 64x64)
 * with curved silhouettes, brick/shingle textures, capes, expressive eyes,
 * and crisp 1px dark outlines (#140f1c) using NearestFilter.
 */
const spriteTexCache = new Map();

function hexToRgb(hex) {
  const n = typeof hex === 'number' ? hex : 0x3b82f6;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(rgb, mul) {
  return `rgb(${Math.max(0, Math.min(255, Math.round(rgb[0] * mul)))},${Math.max(0, Math.min(255, Math.round(rgb[1] * mul)))},${Math.max(0, Math.min(255, Math.round(rgb[2] * mul)))})`;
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

function ellipsePx(ctx, cx, cy, rx, ry, col) {
  ctx.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx + 0.1) + (y * y) / (ry * ry + 0.1) <= 1.0) {
        ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
      }
    }
  }
}

function drawBrickBlock(ctx, x, y, w, h, base, hi, dk) {
  px(ctx, x, y, w, h, base);
  px(ctx, x, y, 2, h, hi);
  px(ctx, x + w - 2, y, 2, h, dk);
  for (let ry = y + 3; ry < y + h - 1; ry += 4) {
    px(ctx, x, ry, w, 1, dk);
    const offset = ((ry - y) % 8 === 3) ? 2 : 5;
    for (let rx = x + offset; rx < x + w - 1; rx += 6) {
      px(ctx, rx, ry - 3, 1, 3, dk);
    }
  }
}

function drawShingleRoof(ctx, cx, topY, halfW, height, base, hi, dk) {
  for (let r = 0; r < height; r++) {
    const t = r / Math.max(1, height - 1);
    const hw = Math.max(2, Math.round(2 + t * (halfW - 2)));
    const rowCol = (r % 3 === 0) ? dk : (r < height * 0.45 ? hi : base);
    px(ctx, cx - hw, topY + r, hw * 2, 1, rowCol);
    // Highlight left slope, shadow right slope
    px(ctx, cx - hw, topY + r, Math.max(1, Math.round(hw * 0.35)), 1, hi);
    px(ctx, cx + Math.round(hw * 0.4), topY + r, Math.max(1, Math.round(hw * 0.6)), 1, dk);
  }
}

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
        out[i] = 20; out[i + 1] = 15; out[i + 2] = 28; out[i + 3] = 255;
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

/**
 * 48x48 DQ3 HD-2D Hero / Soldier Sprite
 */
function drawHumanoid48(ctx, tintHex, opts = {}) {
  const rgb = hexToRgb(tintHex ?? 0x2574d8);
  const armor = shade(rgb, 1.0);
  const armorHi = shade(rgb, 1.38);
  const armorDk = shade(rgb, 0.58);
  const cape = shade(rgb, 0.72);
  const capeDk = shade(rgb, 0.45);
  const skin = '#f5c69c';
  const skinDk = '#d49a6a';
  const metal = '#e2e8f0';
  const metalMid = '#94a3b8';
  const metalDk = '#475569';
  const gold = '#fbbf24';
  const goldHi = '#fef08a';
  const frame = opts.frame || 0;

  const legL = frame === 1 ? -3 : frame === 2 ? 2 : 0;
  const legR = frame === 2 ? -3 : frame === 1 ? 2 : 0;
  const bob = (frame === 1 || frame === 2) ? -1 : 0;
  const cx = 24;

  // Flowing Cape behind character
  if (opts.isHero || opts.role === 'morwenna') {
    const capeSway = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    px(ctx, cx - 10 + capeSway, 20 + bob, 20, 18, cape);
    px(ctx, cx - 11 + capeSway, 26 + bob, 4, 13, capeDk);
    px(ctx, cx + 7 + capeSway, 26 + bob, 4, 13, capeDk);
  }

  // Boots & Greaves
  px(ctx, cx - 6, 35 + legL, 5, 9, '#4a2b16');
  px(ctx, cx - 6, 35 + legL, 2, 8, '#734525');
  px(ctx, cx + 1, 35 + legR, 5, 9, '#4a2b16');
  px(ctx, cx + 1, 35 + legR, 2, 8, '#734525');
  px(ctx, cx - 7, 42 + legL, 6, 3, '#2b180b');
  px(ctx, cx + 1, 42 + legR, 6, 3, '#2b180b');

  // Tunic / Cuirass
  ellipsePx(ctx, cx, 28 + bob, 8, 8, armor);
  px(ctx, cx - 7, 22 + bob, 4, 11, armorHi);
  px(ctx, cx + 3, 23 + bob, 4, 10, armorDk);
  // Belt & Gold Buckle
  px(ctx, cx - 7, 31 + bob, 14, 3, '#5c3415');
  px(ctx, cx - 2, 31 + bob, 4, 3, gold);
  px(ctx, cx - 1, 32 + bob, 2, 1, goldHi);

  // Pauldrons
  if (opts.isHero) {
    ellipsePx(ctx, cx - 8, 22 + bob, 4, 3, gold);
    ellipsePx(ctx, cx + 8, 22 + bob, 4, 3, gold);
  } else {
    ellipsePx(ctx, cx - 7, 22 + bob, 3, 2, metalMid);
    ellipsePx(ctx, cx + 7, 22 + bob, 3, 2, metalMid);
  }

  // Head & Expressive 16-bit RPG Face
  ellipsePx(ctx, cx, 14 + bob, 6, 6, skin);
  px(ctx, cx - 5, 16 + bob, 10, 3, skinDk);
  // Expressive Eyes
  px(ctx, cx - 3, 13 + bob, 2, 3, '#1e1b2e');
  px(ctx, cx + 1, 13 + bob, 2, 3, '#1e1b2e');
  px(ctx, cx - 3, 13 + bob, 1, 1, '#ffffff');
  px(ctx, cx + 1, 13 + bob, 1, 1, '#ffffff');

  // Hair / Helmet / Hood
  if (opts.role === 'archer' || opts.role === 'sylvara') {
    ellipsePx(ctx, cx, 10 + bob, 7, 4, armor);
    px(ctx, cx - 6, 7 + bob, 12, 3, armorHi);
    px(ctx, cx + 4, 5 + bob, 4, 4, '#fef08a'); // feather
  } else if (opts.role === 'morwenna') {
    ellipsePx(ctx, cx, 9 + bob, 7, 4, '#f8fafc');
    px(ctx, cx - 4, 4 + bob, 8, 5, armor);
    px(ctx, cx - 2, 2 + bob, 4, 3, gold);
  } else if (opts.role === 'barbarian') {
    px(ctx, cx - 6, 8 + bob, 12, 4, '#78350f');
    px(ctx, cx - 9, 5 + bob, 3, 5, '#f1f5f9'); // horns
    px(ctx, cx + 6, 5 + bob, 3, 5, '#f1f5f9');
  } else {
    // Knight Helm + Crest
    ellipsePx(ctx, cx, 10 + bob, 7, 4, metal);
    px(ctx, cx - 5, 7 + bob, 10, 3, '#f8fafc');
    px(ctx, cx - 1, 10 + bob, 2, 4, metalDk);
    if (opts.isHero) {
      px(ctx, cx - 2, 3 + bob, 4, 5, gold);
      px(ctx, cx - 1, 2 + bob, 2, 2, goldHi);
    }
  }

  // Weapons & Detailed Shield
  const swing = frame === 3 ? -6 : 0;
  if (opts.role === 'archer' || opts.role === 'sylvara') {
    px(ctx, cx + 8, 13 + bob + swing, 2, 18, '#854d0e');
    px(ctx, cx + 10, 15 + bob + swing, 2, 14, '#fef3c7');
    if (frame === 3) px(ctx, cx + 10, 21 + bob, 8, 2, goldHi);
  } else if (opts.role === 'morwenna') {
    px(ctx, cx + 9, 10 + bob + swing, 2, 28, '#78350f');
    ellipsePx(ctx, cx + 10, 8 + bob + swing, 4, 4, '#38bdf8');
    px(ctx, cx + 9, 7 + bob + swing, 2, 2, '#ffffff');
  } else if (opts.role === 'barbarian') {
    px(ctx, cx + 9, 14 + bob + swing, 2, 20, '#78350f');
    px(ctx, cx + 7, 11 + bob + swing, 7, 7, metalMid);
    px(ctx, cx + 12, 12 + bob + swing, 3, 5, metal);
  } else {
    // Detailed Kite Shield Left
    px(ctx, cx - 14, 20 + bob, 7, 12, armor);
    px(ctx, cx - 13, 21 + bob, 5, 10, gold);
    px(ctx, cx - 12, 23 + bob, 3, 6, armorHi);
    // Gleaming Sword Right
    px(ctx, cx + 9, 11 + bob + swing, 3, 17, frame === 3 ? goldHi : metal);
    px(ctx, cx + 10, 11 + bob + swing, 1, 15, '#ffffff');
    px(ctx, cx + 7, 26 + bob + swing, 7, 2, gold);
    px(ctx, cx + 9, 28 + bob + swing, 3, 4, '#5c3415');
  }
}

/**
 * 64x64 DQ3 HD-2D Mounted Cavalry
 */
function drawCavalry64(ctx, tintHex, frame = 0) {
  const rgb = hexToRgb(tintHex ?? 0x1e88c7);
  const armor = shade(rgb, 1.0);
  const armorHi = shade(rgb, 1.35);
  const bob = frame === 1 ? -2 : frame === 2 ? -1 : 0;

  // Warhorse
  ellipsePx(ctx, 30, 38 + bob, 16, 8, '#854d27');
  ellipsePx(ctx, 28, 35 + bob, 12, 4, '#a6683c');
  px(ctx, 41, 22 + bob, 8, 13, '#854d27'); // neck
  ellipsePx(ctx, 48, 20 + bob, 6, 4, '#6b3b1b'); // head
  px(ctx, 11, 35 + bob, 4, 12, '#3d2210'); // tail
  // Legs
  const s1 = frame === 1 ? -4 : 0;
  const s2 = frame === 2 ? -4 : 0;
  px(ctx, 17, 44 + bob + s1, 4, 14, '#522c13');
  px(ctx, 23, 44 + bob + s2, 4, 14, '#522c13');
  px(ctx, 35, 44 + bob + s2, 4, 14, '#522c13');
  px(ctx, 41, 44 + bob + s1, 4, 14, '#522c13');
  // Caparison
  px(ctx, 18, 34 + bob, 22, 10, armor);
  px(ctx, 20, 36 + bob, 18, 2, '#fbbf24');

  // Knight Rider
  ellipsePx(ctx, 29, 24 + bob, 6, 7, armor);
  px(ctx, 25, 19 + bob, 4, 9, armorHi);
  ellipsePx(ctx, 29, 13 + bob, 5, 5, '#e2e8f0');
  px(ctx, 27, 6 + bob, 4, 4, '#fbbf24');
  // Lance
  const thrust = frame === 3 ? 6 : 0;
  px(ctx, 32 + thrust, 22 + bob, 22, 2, '#78350f');
  px(ctx, 52 + thrust, 20 + bob, 7, 6, '#f8fafc');
}

/**
 * 64x64 DQ3 HD-2D Monsters & Biome Behemoths
 */
function drawMonster64(ctx, kind, frame = 0) {
  const bob = frame === 1 ? -2 : 0;
  if (kind === 'mob_dragon') {
    // Detailed Crimson Dragon Ignis
    px(ctx, 4, 14 + bob, 18, 22, '#991b1b');
    px(ctx, 42, 14 + bob, 18, 22, '#991b1b');
    px(ctx, 8, 17 + bob, 12, 15, '#f97316');
    px(ctx, 44, 17 + bob, 12, 15, '#f97316');
    ellipsePx(ctx, 32, 36 + bob, 12, 14, '#dc2626');
    ellipsePx(ctx, 32, 38 + bob, 7, 10, '#fbbf24');
    ellipsePx(ctx, 32, 17 + bob, 8, 7, '#b91c1c');
    px(ctx, 22, 7 + bob, 4, 8, '#fef08a');
    px(ctx, 38, 7 + bob, 4, 8, '#fef08a');
    px(ctx, 27, 15 + bob, 3, 3, '#fef08a');
    px(ctx, 34, 15 + bob, 3, 3, '#fef08a');
    px(ctx, 22, 48 + bob, 6, 11, '#7f1d1d');
    px(ctx, 36, 48 + bob, 6, 11, '#7f1d1d');
  } else if (kind === 'mob_mammoth') {
    ellipsePx(ctx, 30, 34 + bob, 18, 13, '#78350f');
    ellipsePx(ctx, 28, 30 + bob, 14, 8, '#9a4a16');
    px(ctx, 43, 28 + bob, 6, 18, '#78350f');
    px(ctx, 40, 38 + bob, 14, 4, '#fef3c7'); // ivory tusk
    px(ctx, 16, 45 + bob, 6, 13, '#451a03');
    px(ctx, 27, 45 + bob, 6, 13, '#451a03');
    px(ctx, 38, 45 + bob, 6, 13, '#451a03');
  } else if (kind === 'mob_behemoth_aquatic') {
    ellipsePx(ctx, 32, 36 + bob, 15, 14, '#0284c7');
    ellipsePx(ctx, 32, 38 + bob, 10, 10, '#38bdf8');
    ellipsePx(ctx, 32, 18 + bob, 9, 8, '#0369a1');
    px(ctx, 19, 10 + bob, 6, 12, '#67e8f9');
    px(ctx, 39, 10 + bob, 6, 12, '#67e8f9');
    px(ctx, 27, 16 + bob, 3, 3, '#fef08a');
    px(ctx, 34, 16 + bob, 3, 3, '#fef08a');
  } else if (kind === 'mob_behemoth_swamp') {
    px(ctx, 6, 16 + bob, 18, 18, '#581c87');
    px(ctx, 40, 16 + bob, 18, 18, '#581c87');
    ellipsePx(ctx, 32, 34 + bob, 11, 13, '#7e22ce');
    ellipsePx(ctx, 32, 18 + bob, 8, 7, '#a855f7');
    px(ctx, 27, 16 + bob, 3, 3, '#bef264');
    px(ctx, 34, 16 + bob, 3, 3, '#bef264');
  } else if (kind === 'mob_behemoth_desert') {
    ellipsePx(ctx, 32, 34 + bob, 14, 15, '#d97706');
    ellipsePx(ctx, 32, 32 + bob, 10, 10, '#f59e0b');
    ellipsePx(ctx, 32, 15 + bob, 8, 7, '#b45309');
    px(ctx, 27, 13 + bob, 3, 3, '#fef08a');
    px(ctx, 34, 13 + bob, 3, 3, '#fef08a');
    px(ctx, 20, 47 + bob, 7, 12, '#92400e');
    px(ctx, 37, 47 + bob, 7, 12, '#92400e');
  } else {
    ellipsePx(ctx, 32, 34 + bob, 13, 14, '#4d7c0f');
    ellipsePx(ctx, 32, 18 + bob, 15, 10, '#65a30d');
    px(ctx, 24, 28 + bob, 16, 18, '#78350f');
    px(ctx, 27, 22 + bob, 3, 3, '#bef264');
    px(ctx, 34, 22 + bob, 3, 3, '#bef264');
    px(ctx, 20, 47 + bob, 7, 12, '#451a03');
    px(ctx, 37, 47 + bob, 7, 12, '#451a03');
  }
}

/**
 * 64x64 DQ3 HD-2D Medieval Buildings (Shingled roofs, stone bricks, lanterns)
 */
function drawBuilding64(ctx, name, tintHex) {
  const rgb = hexToRgb(tintHex ?? 0x2574d8);
  const roof = shade(rgb, 1.05);
  const roofHi = shade(rgb, 1.38);
  const roofDk = shade(rgb, 0.68);
  const stone = '#dfd5bd';
  const stoneHi = '#f3ebd8';
  const stoneDk = '#9e9178';
  const wood = '#8c5828';
  const woodDk = '#543010';
  const gold = '#fbbf24';

  if (name === 'bld_citadel' || name === 'bld_wonder') {
    drawBrickBlock(ctx, 12, 30, 40, 30, stone, stoneHi, stoneDk);
    drawBrickBlock(ctx, 5, 20, 12, 40, stone, stoneHi, stoneDk);
    drawBrickBlock(ctx, 47, 20, 12, 40, stone, stoneHi, stoneDk);
    drawShingleRoof(ctx, 11, 10, 9, 11, roof, roofHi, roofDk);
    drawShingleRoof(ctx, 53, 10, 9, 11, roof, roofHi, roofDk);
    drawBrickBlock(ctx, 20, 16, 24, 22, stone, stoneHi, stoneDk);
    drawShingleRoof(ctx, 32, 3, 16, 14, roof, roofHi, roofDk);
    px(ctx, 31, 0, 2, 4, gold);
    px(ctx, 33, 1, 5, 3, roofHi); // fluttering pennant
    // Arched Wooden Gate & Glowing Windows
    px(ctx, 25, 42, 14, 18, woodDk);
    px(ctx, 27, 44, 10, 16, wood);
    px(ctx, 31, 44, 2, 16, woodDk);
    px(ctx, 28, 24, 8, 8, '#38bdf8');
    px(ctx, 30, 26, 4, 4, '#e0f2fe');
  } else if (name === 'bld_sanctuary') {
    drawBrickBlock(ctx, 8, 48, 48, 12, stone, stoneHi, stoneDk);
    px(ctx, 13, 26, 6, 23, '#fef3c7');
    px(ctx, 45, 26, 6, 23, '#fde68a');
    px(ctx, 26, 28, 12, 21, '#fef9c3');
    drawShingleRoof(ctx, 32, 10, 24, 16, gold, '#fef08a', '#b45309');
    ellipsePx(ctx, 32, 23, 5, 5, '#38bdf8');
  } else if (name === 'bld_barracks') {
    drawBrickBlock(ctx, 10, 32, 44, 28, stone, stoneHi, stoneDk);
    drawShingleRoof(ctx, 32, 14, 26, 18, '#dc2626', '#f87171', '#991b1b');
    px(ctx, 25, 42, 14, 18, woodDk);
    px(ctx, 27, 44, 10, 16, wood);
    px(ctx, 29, 22, 6, 6, gold);
  } else if (name === 'bld_archery') {
    drawBrickBlock(ctx, 10, 32, 44, 28, wood, '#b3743b', woodDk);
    drawShingleRoof(ctx, 32, 14, 26, 18, '#16a34a', '#4ade80', '#166534');
    ellipsePx(ctx, 47, 47, 6, 6, '#ffffff');
    ellipsePx(ctx, 47, 47, 3, 3, '#ef4444');
    px(ctx, 19, 42, 12, 18, woodDk);
  } else if (name === 'bld_stables') {
    drawBrickBlock(ctx, 8, 34, 48, 26, wood, '#b3743b', woodDk);
    drawShingleRoof(ctx, 32, 16, 27, 18, '#d97706', '#fbbf24', '#92400e');
    px(ctx, 18, 40, 14, 20, '#3b200c');
    px(ctx, 38, 40, 10, 10, '#fef08a');
  } else if (name === 'bld_farm') {
    px(ctx, 6, 44, 52, 16, '#a16207');
    px(ctx, 10, 46, 44, 11, '#facc15');
    drawBrickBlock(ctx, 14, 26, 28, 20, '#f59e0b', '#fcd34d', '#b45309');
    drawShingleRoof(ctx, 28, 12, 20, 14, '#dc2626', '#f87171', '#991b1b');
    px(ctx, 22, 34, 10, 12, woodDk);
  } else if (name === 'bld_mill') {
    drawBrickBlock(ctx, 14, 30, 36, 30, wood, '#b3743b', woodDk);
    drawShingleRoof(ctx, 32, 14, 23, 16, '#0284c7', '#38bdf8', '#075985');
    px(ctx, 22, 42, 14, 18, woodDk);
    ellipsePx(ctx, 49, 44, 7, 7, '#cbd5e1');
  } else if (name === 'bld_goldmine' || name === 'res_mine' || name === 'res_gold') {
    drawBrickBlock(ctx, 10, 26, 44, 34, stoneDk, stone, '#57534e');
    drawBrickBlock(ctx, 16, 16, 32, 14, stone, stoneHi, stoneDk);
    px(ctx, 22, 38, 20, 22, '#181424');
    ellipsePx(ctx, 16, 50, 5, 4, gold);
    ellipsePx(ctx, 47, 49, 5, 4, gold);
    ellipsePx(ctx, 32, 26, 5, 5, name === 'res_gold' ? '#38bdf8' : gold);
  } else if (name === 'bld_manawell') {
    drawBrickBlock(ctx, 14, 36, 36, 24, stone, stoneHi, stoneDk);
    px(ctx, 18, 32, 28, 7, '#38bdf8');
    px(ctx, 26, 12, 12, 22, '#d946ef');
    px(ctx, 29, 8, 6, 8, '#f5d0fe');
  } else if (name === 'bld_hospital') {
    drawBrickBlock(ctx, 12, 30, 40, 30, '#f8fafc', '#ffffff', '#cbd5e1');
    drawShingleRoof(ctx, 32, 14, 24, 16, '#10b981', '#34d399', '#065f46');
    px(ctx, 29, 36, 6, 16, '#ef4444');
    px(ctx, 24, 41, 16, 6, '#ef4444');
  } else if (name === 'bld_wall_tower') {
    drawBrickBlock(ctx, 18, 18, 28, 42, stone, stoneHi, stoneDk);
    drawShingleRoof(ctx, 32, 6, 18, 13, roof, roofHi, roofDk);
    px(ctx, 26, 42, 12, 18, woodDk);
  } else if (name === 'bld_wall_gate') {
    drawBrickBlock(ctx, 6, 22, 52, 38, stone, stoneHi, stoneDk);
    px(ctx, 20, 34, 24, 26, woodDk);
    drawShingleRoof(ctx, 32, 10, 22, 12, roof, roofHi, roofDk);
  } else if (name === 'bld_wall') {
    drawBrickBlock(ctx, 6, 32, 52, 28, stone, stoneHi, stoneDk);
    px(ctx, 8, 26, 10, 8, stone);
    px(ctx, 27, 26, 10, 8, stone);
    px(ctx, 46, 26, 10, 8, stone);
  } else {
    drawBrickBlock(ctx, 12, 28, 40, 32, stone, stoneHi, stoneDk);
    drawShingleRoof(ctx, 32, 14, 24, 14, roof, roofHi, roofDk);
  }
}

function drawEnv48(ctx, name, tintHex) {
  const rgb = hexToRgb(tintHex ?? 0x4ea832);
  const leaf = tintHex ? shade(rgb, 1.0) : '#42a82e';
  const leafHi = tintHex ? shade(rgb, 1.32) : '#7ce058';
  const leafDk = tintHex ? shade(rgb, 0.65) : '#24661a';

  if (name === 'env_tree_oak' || name === 'env_tree_autumn') {
    px(ctx, 20, 28, 8, 18, '#6b3e1b');
    px(ctx, 20, 28, 3, 18, '#8c5528');
    ellipsePx(ctx, 24, 22, 14, 10, leafDk);
    ellipsePx(ctx, 24, 18, 13, 10, leaf);
    ellipsePx(ctx, 22, 13, 9, 6, leafHi);
  } else if (name === 'env_tree_pine1' || name === 'env_tree_pine2') {
    const pine = name === 'env_tree_pine2' ? '#cfe8f7' : '#2d7a31';
    const pineHi = name === 'env_tree_pine2' ? '#ffffff' : '#58c44d';
    const pineDk = name === 'env_tree_pine2' ? '#8ab8d6' : '#1b4f1f';
    px(ctx, 21, 34, 6, 12, '#5c3415');
    drawShingleRoof(ctx, 24, 22, 15, 13, pine, pineHi, pineDk);
    drawShingleRoof(ctx, 24, 13, 12, 11, pine, pineHi, pineDk);
    drawShingleRoof(ctx, 24, 4, 8, 10, pineHi, pineHi, pine);
  } else if (name === 'env_rock') {
    const rk = tintHex ? shade(rgb, 1.0) : '#8b8d94';
    ellipsePx(ctx, 24, 34, 14, 10, rk);
    ellipsePx(ctx, 21, 30, 10, 6, '#c2c7d1');
  } else if (name === 'env_mountain') {
    drawShingleRoof(ctx, 32, 22, 28, 38, '#64748b', '#94a3b8', '#475569');
    drawShingleRoof(ctx, 32, 4, 14, 20, '#f1f5f9', '#ffffff', '#cbd5e1');
  } else if (name === 'prop_bonfire') {
    px(ctx, 14, 36, 20, 6, '#5c3415');
    ellipsePx(ctx, 24, 28, 7, 9, '#f97316');
    ellipsePx(ctx, 24, 26, 4, 7, '#facc15');
    px(ctx, 23, 22, 2, 5, '#fef9c3');
  }
}

export function getPixelSpriteTexture(name, tintHex = null, frame = 0) {
  const key = `${name}_${tintHex ?? 'def'}_${frame}`;
  if (spriteTexCache.has(key)) return spriteTexCache.get(key);

  const isBuilding = name.startsWith('bld_') || name.startsWith('res_') || name === 'env_mountain' || name === 'event_cart';
  const isMonsterOrCav = name.startsWith('mob_') || name === 'cavalry';
  const size = (isBuilding || isMonsterOrCav) ? 64 : 48;

  const { c, ctx } = createPixelCanvas(size, size);

  if (name === 'cavalry') {
    drawCavalry64(ctx, tintHex, frame);
  } else if (name.startsWith('mob_')) {
    drawMonster64(ctx, name, frame);
  } else if (name.startsWith('hero_') || name.startsWith('unit_')) {
    const role = name.includes('sylvara') || name.includes('archer') ? 'archer'
      : name.includes('morwenna') ? 'morwenna'
      : name.includes('barbarian') ? 'barbarian'
      : 'melee';
    drawHumanoid48(ctx, tintHex, { role, isHero: name.startsWith('hero_'), frame });
  } else if (isBuilding) {
    drawBuilding64(ctx, name, tintHex);
  } else {
    drawEnv48(ctx, name, tintHex);
  }

  addPixelOutline(c, ctx);
  const tex = finalizeTexture(c);
  spriteTexCache.set(key, tex);
  return tex;
}
