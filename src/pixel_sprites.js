import * as THREE from 'three';

/**
 * HIGH-DETAIL 16-BIT / 32-BIT HD-2D PIXEL-ART SPRITE ENGINE
 * Renders 64x64 (characters, commanders, trees) and 96x96 (buildings, monsters, cavalry)
 * sprites with 5-tone shading ramps, organic dithering, billowing capes,
 * shingled roofs, stone masonry, and crisp 1px dark outlines (#140e1c).
 */
const spriteTexCache = new Map();

function hexToRgb(hex) {
  const n = typeof hex === 'number' ? hex : 0x3b82f6;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function makeRamp(rgb) {
  const c = (m) => `rgb(${Math.max(0, Math.min(255, Math.round(rgb[0] * m)))},${Math.max(0, Math.min(255, Math.round(rgb[1] * m)))},${Math.max(0, Math.min(255, Math.round(rgb[2] * m)))})`;
  return { hi2: c(1.48), hi1: c(1.24), mid: c(1.0), sh1: c(0.74), sh2: c(0.48) };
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

function dot(ctx, x, y, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function disc(ctx, cx, cy, r, col) {
  ctx.fillStyle = col;
  const r2 = r * r + 0.25;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r2) ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
    }
  }
}

function shadedDisc(ctx, cx, cy, r, ramp) {
  const r2 = r * r + 0.25;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r2) {
        const light = (-x - y) / Math.max(1, r * 1.4);
        const col = light > 0.55 ? ramp.hi2 : light > 0.15 ? ramp.hi1 : light > -0.25 ? ramp.mid : light > -0.6 ? ramp.sh1 : ramp.sh2;
        dot(ctx, cx + x, cy + y, col);
      }
    }
  }
}

function drawStoneMasonry(ctx, x, y, w, h, ramp) {
  px(ctx, x, y, w, h, ramp.mid);
  px(ctx, x, y, 3, h, ramp.hi1);
  px(ctx, x + w - 4, y, 4, h, ramp.sh1);
  px(ctx, x + w - 2, y, 2, h, ramp.sh2);
  for (let ry = y; ry < y + h; ry += 5) {
    px(ctx, x, ry, w, 1, ramp.sh2);
    const off = ((ry - y) % 10 === 0) ? 2 : 6;
    for (let rx = x + off; rx < x + w - 1; rx += 8) {
      px(ctx, rx, ry + 1, 1, 4, ramp.sh1);
      if ((rx + ry) % 3 === 0) px(ctx, rx + 2, ry + 2, 3, 2, ramp.hi1);
    }
  }
}

function drawTiledRoof(ctx, cx, topY, halfW, height, ramp) {
  for (let r = 0; r < height; r++) {
    const t = r / Math.max(1, height - 1);
    const hw = Math.max(2, Math.round(2 + t * (halfW - 2)));
    const isRidge = r % 4 === 0;
    for (let x = -hw; x <= hw; x++) {
      const side = x / Math.max(1, hw);
      let col = ramp.mid;
      if (isRidge) col = ramp.sh2;
      else if (side < -0.25) col = (r % 2 === 0 ? ramp.hi2 : ramp.hi1);
      else if (side > 0.28) col = (r % 2 === 0 ? ramp.sh2 : ramp.sh1);
      else if ((x + r) % 4 === 0) col = ramp.hi1;
      dot(ctx, cx + x, topY + r, col);
    }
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
        out[i] = 20; out[i + 1] = 14; out[i + 2] = 28; out[i + 3] = 255;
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

const STEEL = makeRamp([186, 198, 214]);
const GOLD = makeRamp([245, 190, 48]);
const LEATHER = makeRamp([132, 78, 42]);
const SKIN = makeRamp([240, 190, 148]);
const STONE = makeRamp([214, 204, 182]);
const WOOD = makeRamp([146, 94, 48]);

/**
 * 64x64 16-bit DQ3 HD-2D Hero / Soldier Sprite (3/4 RPG Stance)
 */
function drawHumanoid64(ctx, tintHex, opts = {}) {
  const armor = makeRamp(hexToRgb(tintHex ?? 0x2574d8));
  const cape = makeRamp(hexToRgb(tintHex ?? 0x1d4ed8));
  const frame = opts.frame || 0; // 0-1: idle, 2-5: movement, 6-7: combat
  const legL = frame === 2 ? -4 : frame === 3 ? -2 : frame === 4 ? 3 : frame === 5 ? 1 : 0;
  const legR = frame === 4 ? -4 : frame === 5 ? -2 : frame === 2 ? 3 : frame === 3 ? 1 : 0;
  const bob = frame === 1 ? 1 : (frame === 2 || frame === 4) ? -2 : (frame === 3 || frame === 5) ? -1 : (frame === 7 ? -1 : 0);
  const cx = 32;

  // Billowing multi-fold cape behind character
  if (opts.isHero || opts.role === 'morwenna') {
    const sway = frame === 1 ? -2 : frame === 2 ? 2 : 0;
    for (let y = 24; y <= 50; y++) {
      const t = (y - 24) / 26;
      const hw = Math.round(8 + t * 7);
      for (let x = -hw; x <= hw; x++) {
        const fold = Math.sin(x * 0.65 + y * 0.12);
        const col = fold > 0.35 ? cape.hi1 : fold < -0.35 ? cape.sh2 : cape.sh1;
        dot(ctx, cx + x + sway, y + bob, col);
      }
    }
  }

  // Boots & Armored Greaves
  px(ctx, cx - 8, 45 + legL, 6, 11, LEATHER.sh1);
  px(ctx, cx - 7, 45 + legL, 3, 10, LEATHER.hi1);
  px(ctx, cx - 9, 53 + legL, 7, 4, LEATHER.sh2);
  px(ctx, cx + 2, 45 + legR, 6, 11, LEATHER.mid);
  px(ctx, cx + 3, 45 + legR, 3, 10, LEATHER.hi1);
  px(ctx, cx + 2, 53 + legR, 7, 4, LEATHER.sh2);
  if (opts.role !== 'archer' && opts.role !== 'morwenna') {
    px(ctx, cx - 8, 45 + legL, 6, 3, STEEL.mid);
    px(ctx, cx + 2, 45 + legR, 6, 3, STEEL.mid);
  }

  // Layered Cuirass / Tunic with specular highlight
  for (let y = 26; y <= 45; y++) {
    const hw = y < 32 ? 9 : y < 40 ? 8 : 10;
    for (let x = -hw; x <= hw; x++) {
      const col = x < -3 ? armor.hi1 : x > 4 ? armor.sh2 : armor.mid;
      dot(ctx, cx + x, y + bob, col);
    }
  }
  // Tabard trim & Belt with Gold Buckle
  px(ctx, cx - 2, 28 + bob, 4, 17, opts.isHero ? GOLD.mid : armor.hi2);
  px(ctx, cx - 9, 39 + bob, 18, 3, LEATHER.sh2);
  px(ctx, cx - 3, 39 + bob, 6, 3, GOLD.hi1);
  dot(ctx, cx - 1, 40 + bob, GOLD.hi2);

  // Pauldrons
  shadedDisc(ctx, cx - 10, 27 + bob, opts.isHero ? 5 : 4, opts.isHero ? GOLD : STEEL);
  shadedDisc(ctx, cx + 10, 27 + bob, opts.isHero ? 5 : 4, opts.isHero ? GOLD : STEEL);

  // Head & Detailed 16-bit Face
  shadedDisc(ctx, cx, 17 + bob, 7, SKIN);
  // Eyes & Brow
  px(ctx, cx - 4, 16 + bob, 2, 3, '#1a1428');
  px(ctx, cx + 1, 16 + bob, 2, 3, '#1a1428');
  dot(ctx, cx - 4, 16 + bob, '#ffffff');
  dot(ctx, cx + 1, 16 + bob, '#ffffff');

  // Detailed Helmet / Hood / Hair
  if (opts.role === 'archer' || opts.role === 'sylvara') {
    shadedDisc(ctx, cx, 12 + bob, 8, armor);
    px(ctx, cx - 6, 13 + bob, 12, 2, armor.sh2);
    px(ctx, cx + 5, 5 + bob, 5, 6, GOLD.hi1); // feather plume
  } else if (opts.role === 'morwenna') {
    shadedDisc(ctx, cx, 12 + bob, 8, makeRamp([226, 232, 240])); // silver hair
    drawTiledRoof(ctx, cx, 3 + bob, 8, 8, armor); // mage crown/hat
    px(ctx, cx - 2, 9 + bob, 4, 2, GOLD.hi2);
  } else if (opts.role === 'barbarian') {
    px(ctx, cx - 7, 9 + bob, 14, 5, LEATHER.mid);
    px(ctx, cx - 12, 5 + bob, 4, 6, STONE.hi2); // curved horns
    px(ctx, cx + 8, 5 + bob, 4, 6, STONE.hi2);
  } else {
    shadedDisc(ctx, cx, 12 + bob, 8, STEEL);
    px(ctx, cx - 6, 13 + bob, 12, 2, STEEL.sh2);
    px(ctx, cx - 1, 11 + bob, 2, 5, STEEL.sh2); // visor slit
    if (opts.isHero) {
      for (let py = 3; py <= 9; py++) {
        px(ctx, cx - 3, py + bob, 6, 1, py < 6 ? GOLD.hi2 : GOLD.mid);
      }
    }
  }

  // Weapons & Heraldic Kite Shield
  const swing = frame === 6 ? -10 : frame === 7 ? 7 : (frame === 2 || frame === 4 ? -2 : 0);
  if (opts.role === 'archer' || opts.role === 'sylvara') {
    for (let y = 16; y <= 38; y++) {
      const curve = Math.round(Math.sin(((y - 16) / 22) * Math.PI) * 4);
      px(ctx, cx + 11 + curve, y + bob + swing, 2, 1, WOOD.hi1);
    }
    px(ctx, cx + 11, 17 + bob + swing, 1, 20, '#f8fafc');
    if (frame === 7) px(ctx, cx + 14, 26 + bob, 12, 2, GOLD.hi2);
  } else if (opts.role === 'morwenna') {
    px(ctx, cx + 12, 12 + bob + swing, 3, 36, WOOD.mid);
    shadedDisc(ctx, cx + 13, 10 + bob + swing, 5, makeRamp([56, 189, 248]));
    dot(ctx, cx + 12, 9 + bob + swing, '#ffffff');
    if (frame === 7) shadedDisc(ctx, cx + 18, 12 + bob, 6, makeRamp([125, 211, 252]));
  } else if (opts.role === 'barbarian') {
    px(ctx, cx + 12, 18 + bob + swing, 3, 26, WOOD.mid);
    shadedDisc(ctx, cx + 14, 17 + bob + swing, 6, STEEL);
    if (frame === 7) px(ctx, cx + 16, 18 + bob, 10, 4, GOLD.hi2);
  } else {
    // Heraldic Kite Shield Left
    for (let sy = 26; sy <= 42; sy++) {
      const t = (sy - 26) / 16;
      const sw = Math.max(1, Math.round(5 * (1 - t * 0.7)));
      px(ctx, cx - 15 - sw, sy + bob, sw * 2, 1, armor.mid);
      dot(ctx, cx - 15 - sw, sy + bob, GOLD.hi1);
      dot(ctx, cx - 15 + sw - 1, sy + bob, GOLD.sh1);
    }
    px(ctx, cx - 16, 31 + bob, 3, 5, GOLD.hi2);
    // Broadsword with fuller & gold crossguard + combat slash arc
    px(ctx, cx + 12, 12 + bob + swing, 4, 23, (frame === 6 || frame === 7) ? GOLD.hi2 : STEEL.hi1);
    px(ctx, cx + 13, 12 + bob + swing, 1, 21, '#ffffff');
    px(ctx, cx + 9, 34 + bob + swing, 10, 3, GOLD.mid);
    px(ctx, cx + 12, 37 + bob + swing, 4, 5, LEATHER.sh1);
    if (frame === 7) {
      px(ctx, cx + 17, 20 + bob, 8, 3, '#fef08a');
      px(ctx, cx + 19, 25 + bob, 7, 3, '#ffffff');
    }
  }
}

/**
 * 96x96 16-bit Mounted Cavalry
 */
function drawCavalry96(ctx, tintHex, frame = 0) {
  const armor = makeRamp(hexToRgb(tintHex ?? 0x1e88c7));
  const horse = makeRamp([142, 86, 44]);
  const bob = frame === 1 ? -2 : frame === 2 ? -1 : 0;

  // Warhorse body
  for (let y = 46; y <= 66; y++) {
    const hw = Math.round(22 * Math.sin(((y - 44) / 24) * Math.PI * 0.9));
    for (let x = -hw; x <= hw; x++) {
      dot(ctx, 45 + x, y + bob, y < 53 ? horse.hi1 : y > 61 ? horse.sh2 : horse.mid);
    }
  }
  // Neck & Head
  px(ctx, 60, 32 + bob, 11, 20, horse.mid);
  shadedDisc(ctx, 71, 30 + bob, 7, horse);
  px(ctx, 18, 48 + bob, 6, 18, horse.sh2); // tail
  // Legs
  const s1 = frame === 1 ? -5 : 0;
  const s2 = frame === 2 ? -5 : 0;
  px(ctx, 27, 64 + bob + s1, 5, 20, horse.sh1);
  px(ctx, 35, 64 + bob + s2, 5, 20, horse.sh2);
  px(ctx, 54, 64 + bob + s2, 5, 20, horse.sh1);
  px(ctx, 62, 64 + bob + s1, 5, 20, horse.sh2);
  // Caparison
  px(ctx, 28, 47 + bob, 32, 15, armor.mid);
  px(ctx, 30, 49 + bob, 28, 3, GOLD.hi1);

  // Knight Rider
  shadedDisc(ctx, 44, 34 + bob, 9, armor);
  shadedDisc(ctx, 44, 20 + bob, 7, STEEL);
  px(ctx, 42, 10 + bob, 5, 6, GOLD.hi2);
  const thrust = frame === 3 ? 8 : 0;
  px(ctx, 46 + thrust, 32 + bob, 34, 3, WOOD.mid);
  px(ctx, 78 + thrust, 29 + bob, 10, 9, STEEL.hi2);
}

/**
 * 96x96 16-bit Monsters & Biome Behemoths
 */
function drawMonster96(ctx, kind, frame = 0) {
  const bob = frame === 1 ? -2 : 0;
  if (kind === 'mob_dragon') {
    const red = makeRamp([210, 42, 36]);
    const fire = makeRamp([248, 130, 32]);
    // Spread Wings with bone struts
    for (let y = 18; y <= 54; y++) {
      const span = Math.round(14 + (1 - Math.abs(y - 34) / 22) * 18);
      px(ctx, 48 - 12 - span, y + bob, span, 2, y % 5 === 0 ? red.sh2 : fire.mid);
      px(ctx, 48 + 12, y + bob, span, 2, y % 5 === 0 ? red.sh2 : fire.mid);
    }
    shadedDisc(ctx, 48, 52 + bob, 17, red);
    shadedDisc(ctx, 48, 56 + bob, 10, GOLD);
    shadedDisc(ctx, 48, 25 + bob, 11, red);
    px(ctx, 34, 10 + bob, 5, 11, GOLD.hi2);
    px(ctx, 57, 10 + bob, 5, 11, GOLD.hi2);
    px(ctx, 41, 22 + bob, 4, 4, '#fef08a');
    px(ctx, 51, 22 + bob, 4, 4, '#fef08a');
    px(ctx, 34, 67 + bob, 9, 16, red.sh2);
    px(ctx, 53, 67 + bob, 9, 16, red.sh2);
  } else if (kind === 'mob_mammoth') {
    const fur = makeRamp([128, 74, 34]);
    shadedDisc(ctx, 44, 50 + bob, 23, fur);
    shadedDisc(ctx, 40, 42 + bob, 16, fur);
    px(ctx, 62, 42 + bob, 9, 26, fur.sh1);
    px(ctx, 56, 56 + bob, 22, 5, '#fef3c7');
    px(ctx, 26, 68 + bob, 8, 17, fur.sh2);
    px(ctx, 41, 68 + bob, 8, 17, fur.sh2);
    px(ctx, 55, 68 + bob, 8, 17, fur.sh2);
  } else if (kind === 'mob_behemoth_aquatic') {
    const sea = makeRamp([14, 145, 215]);
    shadedDisc(ctx, 48, 54 + bob, 20, sea);
    shadedDisc(ctx, 48, 58 + bob, 13, makeRamp([103, 232, 249]));
    shadedDisc(ctx, 48, 27 + bob, 12, sea);
    px(ctx, 30, 14 + bob, 7, 16, '#67e8f9');
    px(ctx, 59, 14 + bob, 7, 16, '#67e8f9');
    px(ctx, 41, 24 + bob, 4, 4, '#fef08a');
    px(ctx, 51, 24 + bob, 4, 4, '#fef08a');
  } else if (kind === 'mob_behemoth_swamp') {
    const pur = makeRamp([126, 34, 206]);
    for (let y = 20; y <= 50; y++) {
      const span = Math.round(12 + (1 - Math.abs(y - 34) / 18) * 16);
      px(ctx, 48 - 10 - span, y + bob, span, 2, pur.sh2);
      px(ctx, 48 + 10, y + bob, span, 2, pur.sh2);
    }
    shadedDisc(ctx, 48, 50 + bob, 16, pur);
    shadedDisc(ctx, 48, 28 + bob, 11, pur);
    px(ctx, 41, 25 + bob, 4, 4, '#bef264');
    px(ctx, 51, 25 + bob, 4, 4, '#bef264');
  } else if (kind === 'mob_behemoth_desert') {
    const sand = makeRamp([217, 119, 6]);
    shadedDisc(ctx, 48, 50 + bob, 20, sand);
    shadedDisc(ctx, 48, 24 + bob, 11, sand);
    px(ctx, 41, 21 + bob, 4, 4, '#fef08a');
    px(ctx, 51, 21 + bob, 4, 4, '#fef08a');
    px(ctx, 31, 68 + bob, 10, 17, sand.sh2);
    px(ctx, 55, 68 + bob, 10, 17, sand.sh2);
  } else {
    const leaf = makeRamp([101, 163, 13]);
    shadedDisc(ctx, 48, 28 + bob, 21, leaf);
    drawStoneMasonry(ctx, 35, 42 + bob, 26, 26, WOOD);
    px(ctx, 41, 33 + bob, 4, 4, '#bef264');
    px(ctx, 51, 33 + bob, 4, 4, '#bef264');
    px(ctx, 31, 68 + bob, 10, 17, WOOD.sh2);
    px(ctx, 55, 68 + bob, 10, 17, WOOD.sh2);
  }
}

/**
 * 96x96 16-bit Medieval Buildings (Masonry, Shingled Roofs, Lanterns)
 */
function drawBuilding96(ctx, name, tintHex) {
  const roof = makeRamp(hexToRgb(tintHex ?? 0x2574d8));
  if (name === 'bld_citadel' || name === 'bld_wonder') {
    drawStoneMasonry(ctx, 18, 44, 60, 46, STONE);
    drawStoneMasonry(ctx, 8, 30, 18, 60, STONE);
    drawStoneMasonry(ctx, 70, 30, 18, 60, STONE);
    drawTiledRoof(ctx, 17, 14, 14, 17, roof);
    drawTiledRoof(ctx, 79, 14, 14, 17, roof);
    drawStoneMasonry(ctx, 30, 22, 36, 32, STONE);
    drawTiledRoof(ctx, 48, 4, 24, 20, roof);
    px(ctx, 47, 0, 2, 6, GOLD.hi2);
    px(ctx, 49, 1, 9, 4, roof.hi2);
    // Arched Oak Portcullis & Glowing Windows
    px(ctx, 38, 62, 20, 28, WOOD.sh2);
    px(ctx, 40, 64, 16, 26, WOOD.mid);
    px(ctx, 47, 64, 2, 26, WOOD.sh2);
    px(ctx, 42, 34, 12, 12, '#38bdf8');
    px(ctx, 45, 37, 6, 6, '#e0f2fe');
  } else if (name === 'bld_sanctuary') {
    drawStoneMasonry(ctx, 12, 72, 72, 18, STONE);
    px(ctx, 20, 38, 9, 35, '#fef3c7');
    px(ctx, 67, 38, 9, 35, '#fde68a');
    px(ctx, 40, 40, 16, 33, '#fef9c3');
    drawTiledRoof(ctx, 48, 14, 36, 24, GOLD);
    shadedDisc(ctx, 48, 34, 7, makeRamp([56, 189, 248]));
  } else if (name === 'bld_barracks') {
    drawStoneMasonry(ctx, 14, 48, 68, 42, STONE);
    drawTiledRoof(ctx, 48, 20, 40, 28, makeRamp([220, 38, 38]));
    px(ctx, 38, 64, 20, 26, WOOD.sh2);
    px(ctx, 40, 66, 16, 24, WOOD.mid);
    shadedDisc(ctx, 48, 34, 5, GOLD);
  } else if (name === 'bld_archery') {
    drawStoneMasonry(ctx, 14, 48, 68, 42, WOOD);
    drawTiledRoof(ctx, 48, 20, 40, 28, makeRamp([22, 163, 74]));
    disc(ctx, 70, 70, 9, '#ffffff');
    disc(ctx, 70, 70, 5, '#ef4444');
    px(ctx, 28, 64, 18, 26, WOOD.sh2);
  } else if (name === 'bld_stables') {
    drawStoneMasonry(ctx, 12, 50, 72, 40, WOOD);
    drawTiledRoof(ctx, 48, 22, 41, 28, makeRamp([217, 119, 6]));
    px(ctx, 26, 60, 22, 30, '#3b200c');
    px(ctx, 58, 60, 14, 14, '#fef08a');
  } else if (name === 'bld_farm') {
    px(ctx, 8, 66, 80, 24, '#a16207');
    px(ctx, 14, 69, 68, 17, '#facc15');
    drawStoneMasonry(ctx, 20, 38, 44, 30, GOLD);
    drawTiledRoof(ctx, 42, 16, 30, 22, makeRamp([220, 38, 38]));
    px(ctx, 34, 52, 14, 18, WOOD.sh2);
  } else if (name === 'bld_mill') {
    drawStoneMasonry(ctx, 20, 44, 56, 46, WOOD);
    drawTiledRoof(ctx, 48, 20, 36, 24, makeRamp([2, 132, 199]));
    px(ctx, 34, 62, 20, 28, WOOD.sh2);
    shadedDisc(ctx, 74, 66, 10, STEEL);
  } else if (name === 'bld_goldmine' || name === 'res_mine' || name === 'res_gold') {
    drawStoneMasonry(ctx, 14, 38, 68, 52, STONE);
    drawTiledRoof(ctx, 48, 22, 28, 18, WOOD);
    px(ctx, 34, 58, 28, 32, '#140f1c');
    shadedDisc(ctx, 24, 74, 7, GOLD);
    shadedDisc(ctx, 71, 72, 7, GOLD);
    shadedDisc(ctx, 48, 38, 7, name === 'res_gold' ? makeRamp([56, 189, 248]) : GOLD);
  } else if (name === 'bld_manawell') {
    drawStoneMasonry(ctx, 20, 54, 56, 36, STONE);
    px(ctx, 26, 48, 44, 10, '#38bdf8');
    px(ctx, 40, 18, 16, 32, '#d946ef');
    px(ctx, 44, 12, 8, 12, '#f5d0fe');
  } else if (name === 'bld_hospital') {
    drawStoneMasonry(ctx, 18, 44, 60, 46, makeRamp([241, 245, 249]));
    drawTiledRoof(ctx, 48, 20, 36, 24, makeRamp([16, 185, 129]));
    px(ctx, 44, 54, 8, 24, '#ef4444');
    px(ctx, 36, 62, 24, 8, '#ef4444');
  } else if (name === 'bld_wall_tower') {
    drawStoneMasonry(ctx, 26, 26, 44, 64, STONE);
    drawTiledRoof(ctx, 48, 8, 28, 20, roof);
    px(ctx, 38, 64, 20, 26, WOOD.sh2);
  } else if (name === 'bld_wall_gate') {
    drawStoneMasonry(ctx, 10, 32, 76, 58, STONE);
    px(ctx, 30, 52, 36, 38, WOOD.sh2);
    drawTiledRoof(ctx, 48, 14, 34, 18, roof);
  } else {
    drawStoneMasonry(ctx, 18, 42, 60, 48, STONE);
    drawTiledRoof(ctx, 48, 20, 36, 22, roof);
  }
}

/**
 * 64x64 Lush Organic Multi-Cluster Trees, Rocks & Mountains
 */
function drawEnv64(ctx, name, tintHex) {
  const leafRamp = makeRamp(hexToRgb(tintHex ?? 0x4eb835));

  if (name === 'env_tree_oak' || name === 'env_tree_autumn') {
    // Gnarled Trunk with Roots
    px(ctx, 27, 36, 10, 24, WOOD.mid);
    px(ctx, 27, 36, 4, 24, WOOD.hi1);
    px(ctx, 34, 36, 3, 24, WOOD.sh2);
    px(ctx, 23, 55, 18, 5, WOOD.sh1);
    // Multi-layered lush leaf clusters!
    for (const [cx, cy, r] of [
      [20, 28, 10], [44, 28, 10], [32, 31, 11],
      [22, 20, 10], [42, 20, 10], [32, 16, 12],
      [28, 11, 8], [38, 14, 7]
    ]) {
      shadedDisc(ctx, cx, cy, r, leafRamp);
    }
  } else if (name === 'env_tree_pine1' || name === 'env_tree_pine2') {
    const pine = name === 'env_tree_pine2' ? makeRamp([210, 234, 248]) : makeRamp([45, 128, 52]);
    px(ctx, 28, 46, 8, 15, WOOD.sh1);
    drawTiledRoof(ctx, 32, 30, 22, 18, pine);
    drawTiledRoof(ctx, 32, 18, 17, 16, pine);
    drawTiledRoof(ctx, 32, 6, 11, 14, pine);
  } else if (name === 'env_rock') {
    const rk = makeRamp(hexToRgb(tintHex ?? 0x8b8d94));
    shadedDisc(ctx, 28, 44, 13, rk);
    shadedDisc(ctx, 40, 46, 11, rk);
    shadedDisc(ctx, 34, 38, 11, rk);
  } else if (name === 'env_mountain') {
    const mtn = makeRamp([100, 116, 139]);
    const snow = makeRamp([241, 245, 249]);
    drawTiledRoof(ctx, 48, 30, 44, 60, mtn);
    drawTiledRoof(ctx, 48, 6, 22, 30, snow);
  } else if (name === 'prop_bonfire') {
    px(ctx, 20, 48, 24, 8, WOOD.sh1);
    shadedDisc(ctx, 32, 38, 10, makeRamp([249, 115, 22]));
    shadedDisc(ctx, 32, 35, 6, GOLD);
    px(ctx, 30, 29, 4, 7, '#fef9c3');
  }
}

export function getPixelSpriteTexture(name, tintHex = null, frame = 0) {
  const key = `${name}_${tintHex ?? 'def'}_${frame}`;
  if (spriteTexCache.has(key)) return spriteTexCache.get(key);

  const isBuilding = name.startsWith('bld_') || name.startsWith('res_') || name === 'env_mountain' || name === 'event_cart';
  const isMonsterOrCav = name.startsWith('mob_') || name === 'cavalry';
  const size = (isBuilding || isMonsterOrCav) ? 96 : 64;

  const { c, ctx } = createPixelCanvas(size, size);

  if (name === 'cavalry') {
    drawCavalry96(ctx, tintHex, frame);
  } else if (name.startsWith('mob_')) {
    drawMonster96(ctx, name, frame);
  } else if (name.startsWith('hero_') || name.startsWith('unit_')) {
    const role = name.includes('sylvara') || name.includes('archer') ? 'archer'
      : name.includes('morwenna') ? 'morwenna'
      : name.includes('barbarian') ? 'barbarian'
      : 'melee';
    drawHumanoid64(ctx, tintHex, { role, isHero: name.startsWith('hero_'), frame });
  } else if (isBuilding) {
    drawBuilding96(ctx, name, tintHex);
  } else {
    drawEnv64(ctx, name, tintHex);
  }

  addPixelOutline(c, ctx);
  const tex = finalizeTexture(c);
  spriteTexCache.set(key, tex);
  return tex;
}

/**
 * Generates an 8-frame (4x2) movement & combat Spritesheet texture:
 * Row 0 (top): frames 0-1 Idle, frames 2-3 Walk/Run A-B
 * Row 1 (bot): frames 4-5 Walk/Run C-D, frames 6-7 Combat Windup & Strike
 */
export function getPixelSpritesheet(name, tintHex = null) {
  const key = `sheet_${name}_${tintHex ?? 'def'}`;
  if (spriteTexCache.has(key)) return spriteTexCache.get(key);

  const isMonsterOrCav = name.startsWith('mob_') || name === 'cavalry';
  const size = isMonsterOrCav ? 96 : 64;
  const cols = 4, rows = 2;
  const { c: sheetC, ctx: sheetCtx } = createPixelCanvas(size * cols, size * rows);

  for (let f = 0; f < 8; f++) {
    const { c: fc, ctx: fctx } = createPixelCanvas(size, size);
    if (name === 'cavalry') {
      drawCavalry96(fctx, tintHex, f);
    } else if (name.startsWith('mob_')) {
      drawMonster96(fctx, name, f);
    } else {
      const role = name.includes('sylvara') || name.includes('archer') ? 'archer'
        : name.includes('morwenna') ? 'morwenna'
        : name.includes('barbarian') ? 'barbarian'
        : 'melee';
      drawHumanoid64(fctx, tintHex, { role, isHero: name.startsWith('hero_'), frame: f });
    }
    addPixelOutline(fc, fctx);
    const col = f % cols;
    const row = Math.floor(f / cols);
    sheetCtx.drawImage(fc, col * size, row * size);
  }

  const tex = finalizeTexture(sheetC);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / cols, 1 / rows);
  const entry = { texture: tex, cols, rows };
  spriteTexCache.set(key, entry);
  return entry;
}
