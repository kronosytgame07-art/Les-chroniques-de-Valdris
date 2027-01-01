import * as THREE from 'three';

/**
 * DEAD CELLS-INSPIRED DARK-FANTASY HD-2D PIXEL-ART ENGINE
 * Features moody high-contrast palettes, dramatic rim lighting, glowing eyes/runes,
 * athletic dynamic silhouettes, tattered scarves/capes, gothic masonry,
 * twisted dark-fantasy trees, and 8-frame (4x2) movement & combat spritesheets.
 */
const spriteTexCache = new Map();

function hexToRgb(hex) {
  const n = typeof hex === 'number' ? hex : 0x3b82f6;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// High-contrast Dead Cells-style ramp: cool deep indigo shadows + crisp warm/cyan highlights
function makeDarkRamp(rgb) {
  const mix = (m, sr, sg, sb, t) => {
    const r = Math.max(0, Math.min(255, Math.round(rgb[0] * m * (1 - t) + sr * t)));
    const g = Math.max(0, Math.min(255, Math.round(rgb[1] * m * (1 - t) + sg * t)));
    const b = Math.max(0, Math.min(255, Math.round(rgb[2] * m * (1 - t) + sb * t)));
    return `rgb(${r},${g},${b})`;
  };
  return {
    rim: mix(1.55, 190, 235, 255, 0.22),
    hi:  mix(1.22, 240, 220, 190, 0.10),
    mid: mix(0.88, 22, 24, 44, 0.12),
    sh1: mix(0.58, 18, 20, 42, 0.35),
    sh2: mix(0.32, 14, 14, 32, 0.55)
  };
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

function shadedDisc(ctx, cx, cy, r, ramp) {
  const r2 = r * r + 0.25;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r2) {
        const light = (-x * 0.8 - y * 1.1) / Math.max(1, r * 1.35);
        const col = light > 0.62 ? ramp.rim : light > 0.22 ? ramp.hi : light > -0.2 ? ramp.mid : light > -0.58 ? ramp.sh1 : ramp.sh2;
        dot(ctx, cx + x, cy + y, col);
      }
    }
  }
}

function drawGothicMasonry(ctx, x, y, w, h, ramp) {
  px(ctx, x, y, w, h, ramp.mid);
  px(ctx, x, y, 2, h, ramp.rim);       // crisp left rim light
  px(ctx, x + 2, y, 2, h, ramp.hi);
  px(ctx, x + w - 5, y, 5, h, ramp.sh1);
  px(ctx, x + w - 2, y, 2, h, ramp.sh2);
  for (let ry = y; ry < y + h; ry += 5) {
    px(ctx, x, ry, w, 1, ramp.sh2);
    const off = ((ry - y) % 10 === 0) ? 2 : 7;
    for (let rx = x + off; rx < x + w - 2; rx += 9) {
      px(ctx, rx, ry + 1, 1, 4, ramp.sh2);
      if ((rx + ry) % 4 === 0) px(ctx, rx + 2, ry + 1, 4, 2, ramp.hi);
      if ((rx * 3 + ry) % 11 === 0) px(ctx, rx + 1, ry + 3, 3, 2, '#2d5c48'); // moss accent
    }
  }
}

function drawGothicRoof(ctx, cx, topY, halfW, height, ramp) {
  for (let r = 0; r < height; r++) {
    const t = r / Math.max(1, height - 1);
    const hw = Math.max(2, Math.round(2 + t * (halfW - 2)));
    const isRidge = r % 4 === 0;
    for (let x = -hw; x <= hw; x++) {
      const side = x / Math.max(1, hw);
      let col = ramp.mid;
      if (x === -hw || x === -hw + 1) col = ramp.rim; // Dead Cells edge rim light!
      else if (isRidge) col = ramp.sh2;
      else if (side < -0.2) col = (r % 2 === 0 ? ramp.hi : ramp.mid);
      else if (side > 0.25) col = (r % 2 === 0 ? ramp.sh2 : ramp.sh1);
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
        out[i] = 12; out[i + 1] = 10; out[i + 2] = 22; out[i + 3] = 255;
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

const STEEL = makeDarkRamp([165, 182, 206]);
const GOLD = makeDarkRamp([232, 168, 42]);
const LEATHER = makeDarkRamp([116, 66, 38]);
const STONE = makeDarkRamp([148, 152, 172]);
const WOOD = makeDarkRamp([118, 72, 42]);
const SLATE = makeDarkRamp([74, 84, 114]);

/**
 * 64x64 DEAD CELLS-STYLE ATHLETIC DARK-FANTASY WARRIOR / COMMANDER
 * Lean agile stance, tattered flowing scarf/cloak, glowing eye visor, rim-lit steel & weapons!
 */
function drawDeadCellsUnit64(ctx, tintHex, opts = {}) {
  const cloth = makeDarkRamp(hexToRgb(tintHex ?? 0x2574d8));
  const frame = opts.frame || 0; // 0-1 idle, 2-5 stride, 6-7 combat slash
  const isRun = frame >= 2 && frame <= 5;
  const isAtk = frame >= 6;
  const lean = isRun ? 3 : (frame === 7 ? 5 : frame === 6 ? -2 : 1);
  const bob = frame === 1 ? 1 : (frame === 2 || frame === 4) ? -2 : (frame === 3 || frame === 5) ? -1 : 0;
  const cx = 30 + lean;

  // Tattered Dead Cells Scarf / Cloak trailing behind!
  const scarfWave = (frame % 3) - 1;
  for (let i = 0; i < 20; i++) {
    const sx = cx - 6 - i;
    const sy = 22 + bob + Math.round(Math.sin(i * 0.45 + frame * 1.3) * 2.5) + scarfWave;
    const thick = i < 12 ? 5 : (i < 17 ? 3 : 2);
    for (let t = 0; t < thick; t++) {
      dot(ctx, sx, sy + t, t === 0 ? cloth.rim : t < 3 ? cloth.mid : cloth.sh2);
    }
  }
  if (opts.isHero || opts.role === 'morwenna') {
    for (let y = 24; y <= 50; y++) {
      const t = (y - 24) / 26;
      const hw = Math.round(5 + t * 6);
      for (let x = -hw; x <= 2; x++) {
        const shred = (y > 46 && (x + y) % 3 === 0);
        if (!shred) dot(ctx, cx + x - 3, y + bob, x === -hw ? cloth.rim : cloth.sh1);
      }
    }
  }

  // Agile Legs & Armored Greaves (wide dynamic stride!)
  const strideL = frame === 2 ? -5 : frame === 3 ? -2 : frame === 4 ? 5 : frame === 5 ? 2 : -2;
  const strideR = frame === 4 ? -5 : frame === 5 ? -2 : frame === 2 ? 5 : frame === 3 ? 2 : 3;
  // Back leg
  px(ctx, cx - 4 + strideL, 38 + bob, 4, 15, SLATE.sh1);
  px(ctx, cx - 4 + strideL, 38 + bob, 1, 14, SLATE.hi);
  px(ctx, cx - 5 + strideL, 52 + bob, 6, 4, LEATHER.sh2);
  // Front leg
  px(ctx, cx + 1 + strideR, 38 + bob, 4, 15, STEEL.mid);
  px(ctx, cx + 1 + strideR, 38 + bob, 1, 14, STEEL.rim);
  px(ctx, cx + strideR, 52 + bob, 6, 4, LEATHER.sh1);

  // Lean Armored Torso (angled 3/4)
  for (let y = 23; y <= 40; y++) {
    const hw = y < 29 ? 7 : y < 36 ? 5 : 6;
    for (let x = -hw; x <= hw; x++) {
      const col = x <= -hw + 1 ? STEEL.rim : x < 0 ? cloth.hi : x > 3 ? cloth.sh2 : cloth.mid;
      dot(ctx, cx + x, y + bob, col);
    }
  }
  // Leather Bandolier & Belt
  for (let i = -5; i <= 5; i++) {
    px(ctx, cx + i, 28 + Math.round(i * 0.5) + bob, 2, 2, LEATHER.mid);
  }
  px(ctx, cx - 6, 36 + bob, 12, 3, LEATHER.sh2);
  px(ctx, cx - 1, 36 + bob, 4, 3, GOLD.hi);

  // Pauldrons
  shadedDisc(ctx, cx - 7, 24 + bob, opts.isHero ? 4 : 3, opts.isHero ? GOLD : STEEL);
  shadedDisc(ctx, cx + 7, 24 + bob, opts.isHero ? 4 : 3, opts.isHero ? GOLD : STEEL);

  // Hooded / Visored Head + Glowing Dead Cells Eyes!
  if (opts.role === 'archer' || opts.role === 'sylvara') {
    shadedDisc(ctx, cx + 1, 15 + bob, 6, cloth);
    px(ctx, cx - 3, 14 + bob, 8, 5, '#0c0a16'); // deep hood shadow
    px(ctx, cx + 1, 15 + bob, 3, 2, '#67e8f9'); // glowing cyan eyes
    px(ctx, cx - 5, 11 + bob, 4, 3, cloth.rim);
  } else if (opts.role === 'morwenna') {
    shadedDisc(ctx, cx + 1, 15 + bob, 6, SLATE);
    drawGothicRoof(ctx, cx + 1, 4 + bob, 7, 9, cloth);
    px(ctx, cx - 2, 14 + bob, 7, 4, '#0c0a16');
    px(ctx, cx + 1, 15 + bob, 3, 2, '#f0abfc'); // glowing arcane eyes
  } else if (opts.role === 'barbarian') {
    shadedDisc(ctx, cx + 1, 15 + bob, 6, LEATHER);
    px(ctx, cx - 2, 14 + bob, 7, 4, '#0c0a16');
    px(ctx, cx + 1, 15 + bob, 3, 2, '#ff5252'); // glowing crimson eyes
    px(ctx, cx - 7, 7 + bob, 3, 7, STONE.rim); // sharp horns
    px(ctx, cx + 6, 7 + bob, 3, 7, STONE.rim);
  } else {
    // Iron Helm with glowing amber visor slit!
    shadedDisc(ctx, cx + 1, 15 + bob, 6, STEEL);
    px(ctx, cx - 1, 14 + bob, 7, 3, '#0c0a16');
    px(ctx, cx + 1, 15 + bob, 4, 2, opts.isHero ? '#fde047' : '#ff9d2e');
    if (opts.isHero) {
      for (let py = 4; py <= 10; py++) {
        px(ctx, cx - 2, py + bob, 4, 1, py < 7 ? GOLD.rim : GOLD.mid);
      }
    }
  }

  // Heavy Weapons + Dramatic Crescent Slash Trails!
  const swing = frame === 6 ? -12 : frame === 7 ? 9 : (isRun ? -2 : 0);
  if (opts.role === 'archer' || opts.role === 'sylvara') {
    for (let y = 14; y <= 38; y++) {
      const curve = Math.round(Math.sin(((y - 14) / 24) * Math.PI) * 5);
      px(ctx, cx + 9 + curve, y + bob + swing, 2, 1, WOOD.rim);
    }
    px(ctx, cx + 9, 15 + bob + swing, 1, 22, '#67e8f9');
    if (frame === 7) px(ctx, cx + 12, 24 + bob, 14, 2, '#67e8f9');
  } else if (opts.role === 'morwenna') {
    px(ctx, cx + 10, 10 + bob + swing, 2, 38, WOOD.mid);
    shadedDisc(ctx, cx + 11, 8 + bob + swing, 5, makeDarkRamp([192, 132, 252]));
    dot(ctx, cx + 10, 7 + bob + swing, '#ffffff');
    if (frame === 7) shadedDisc(ctx, cx + 18, 12 + bob, 7, makeDarkRamp([56, 189, 248]));
  } else if (opts.role === 'barbarian') {
    px(ctx, cx + 9, 16 + bob + swing, 3, 28, WOOD.mid);
    shadedDisc(ctx, cx + 12, 15 + bob + swing, 7, STEEL);
    if (frame === 7) {
      for (let a = -8; a <= 10; a++) px(ctx, cx + 14 + Math.round(Math.cos(a * 0.15) * 6), 24 + a + bob, 5, 2, '#ff6b4a');
    }
  } else {
    // Rim-lit Kite Shield + Broadsword with Crescent Slash!
    for (let sy = 24; sy <= 40; sy++) {
      const t = (sy - 24) / 16;
      const sw = Math.max(1, Math.round(5 * (1 - t * 0.7)));
      px(ctx, cx - 12 - sw, sy + bob, sw * 2, 1, cloth.mid);
      dot(ctx, cx - 12 - sw, sy + bob, STEEL.rim);
      dot(ctx, cx - 12 + sw - 1, sy + bob, STEEL.sh2);
    }
    px(ctx, cx - 13, 29 + bob, 3, 5, GOLD.rim);
    px(ctx, cx + 9, 11 + bob + swing, 3, 24, isAtk ? '#e0f2fe' : STEEL.rim);
    px(ctx, cx + 6, 33 + bob + swing, 9, 3, GOLD.mid);
    if (frame === 7) {
      // Iconic Dead Cells glowing cyan/gold slash crescent!
      for (let a = -10; a <= 12; a++) {
        const sx = cx + 13 + Math.round(Math.cos(a * 0.13) * 8);
        px(ctx, sx, 25 + a + bob, 6, 2, a % 2 === 0 ? '#67e8f9' : '#ffffff');
      }
    }
  }
}

/**
 * 96x96 DEAD CELLS DARK-FANTASY CAVALRY
 */
function drawDeadCellsCavalry96(ctx, tintHex, frame = 0) {
  const cloth = makeDarkRamp(hexToRgb(tintHex ?? 0x1e88c7));
  const horse = makeDarkRamp([82, 68, 86]);
  const bob = (frame === 2 || frame === 4) ? -2 : (frame === 3 || frame === 5) ? -1 : 0;

  for (let y = 46; y <= 66; y++) {
    const hw = Math.round(22 * Math.sin(((y - 44) / 24) * Math.PI * 0.9));
    for (let x = -hw; x <= hw; x++) {
      dot(ctx, 45 + x, y + bob, y < 52 ? horse.rim : y > 61 ? horse.sh2 : horse.mid);
    }
  }
  px(ctx, 60, 32 + bob, 11, 20, horse.mid);
  shadedDisc(ctx, 71, 30 + bob, 7, horse);
  px(ctx, 73, 28 + bob, 3, 2, '#67e8f9'); // glowing warhorse eye!
  px(ctx, 18, 48 + bob, 6, 18, horse.sh2);
  const s1 = (frame === 2 || frame === 3) ? -5 : 0;
  const s2 = (frame === 4 || frame === 5) ? -5 : 0;
  px(ctx, 27, 64 + bob + s1, 5, 20, horse.sh1);
  px(ctx, 35, 64 + bob + s2, 5, 20, horse.sh2);
  px(ctx, 54, 64 + bob + s2, 5, 20, horse.sh1);
  px(ctx, 62, 64 + bob + s1, 5, 20, horse.sh2);
  px(ctx, 28, 47 + bob, 32, 15, cloth.mid);
  px(ctx, 30, 49 + bob, 28, 3, GOLD.rim);

  shadedDisc(ctx, 44, 34 + bob, 9, cloth);
  shadedDisc(ctx, 44, 20 + bob, 7, STEEL);
  px(ctx, 46, 19 + bob, 4, 2, '#fde047');
  px(ctx, 42, 10 + bob, 5, 6, GOLD.rim);
  const thrust = frame === 7 ? 10 : frame === 6 ? -4 : 0;
  px(ctx, 46 + thrust, 32 + bob, 34, 3, WOOD.mid);
  px(ctx, 78 + thrust, 29 + bob, 10, 9, STEEL.rim);
}

/**
 * 96x96 DEAD CELLS DARK-FANTASY BOSSES & BEHEMOTHS
 */
function drawDeadCellsMonster96(ctx, kind, frame = 0) {
  const bob = (frame === 2 || frame === 4) ? -3 : (frame === 7 ? 2 : 0);
  const isAtk = frame >= 6;
  if (kind === 'mob_dragon') {
    const obsidian = makeDarkRamp([78, 34, 44]);
    const ember = makeDarkRamp([249, 105, 28]);
    for (let y = 16; y <= 54; y++) {
      const span = Math.round(16 + (1 - Math.abs(y - 34) / 22) * 18);
      px(ctx, 48 - 12 - span, y + bob, span, 2, y % 5 === 0 ? obsidian.sh2 : ember.mid);
      px(ctx, 48 + 12, y + bob, span, 2, y % 5 === 0 ? obsidian.sh2 : ember.mid);
    }
    shadedDisc(ctx, 48, 52 + bob, 17, obsidian);
    shadedDisc(ctx, 48, 56 + bob, 10, ember);
    shadedDisc(ctx, 48, 25 + bob, 11, obsidian);
    px(ctx, 34, 10 + bob, 5, 11, GOLD.rim);
    px(ctx, 57, 10 + bob, 5, 11, GOLD.rim);
    px(ctx, 41, 22 + bob, 4, 4, '#ffeb3b');
    px(ctx, 51, 22 + bob, 4, 4, '#ffeb3b');
    px(ctx, 34, 67 + bob, 9, 16, obsidian.sh2);
    px(ctx, 53, 67 + bob, 9, 16, obsidian.sh2);
    if (isAtk) shadedDisc(ctx, 48, 34 + bob, 9, makeDarkRamp([255, 160, 40]));
  } else if (kind === 'mob_mammoth') {
    const fur = makeDarkRamp([96, 62, 42]);
    shadedDisc(ctx, 44, 50 + bob, 23, fur);
    shadedDisc(ctx, 40, 42 + bob, 16, fur);
    px(ctx, 62, 42 + bob, 9, 26, fur.sh1);
    px(ctx, 56, 56 + bob, 22, 5, '#fef3c7');
    px(ctx, 26, 68 + bob, 8, 17, fur.sh2);
    px(ctx, 41, 68 + bob, 8, 17, fur.sh2);
    px(ctx, 55, 68 + bob, 8, 17, fur.sh2);
  } else if (kind === 'mob_behemoth_aquatic') {
    const sea = makeDarkRamp([18, 92, 138]);
    shadedDisc(ctx, 48, 54 + bob, 20, sea);
    shadedDisc(ctx, 48, 58 + bob, 13, makeDarkRamp([56, 189, 248]));
    shadedDisc(ctx, 48, 27 + bob, 12, sea);
    px(ctx, 30, 14 + bob, 7, 16, '#67e8f9');
    px(ctx, 59, 14 + bob, 7, 16, '#67e8f9');
    px(ctx, 41, 24 + bob, 4, 4, '#67e8f9');
    px(ctx, 51, 24 + bob, 4, 4, '#67e8f9');
  } else if (kind === 'mob_behemoth_swamp') {
    const pur = makeDarkRamp([88, 34, 138]);
    for (let y = 20; y <= 50; y++) {
      const span = Math.round(12 + (1 - Math.abs(y - 34) / 18) * 16);
      px(ctx, 48 - 10 - span, y + bob, span, 2, pur.sh2);
      px(ctx, 48 + 10, y + bob, span, 2, pur.sh2);
    }
    shadedDisc(ctx, 48, 50 + bob, 16, pur);
    shadedDisc(ctx, 48, 28 + bob, 11, pur);
    px(ctx, 41, 25 + bob, 4, 4, '#a3e635');
    px(ctx, 51, 25 + bob, 4, 4, '#a3e635');
  } else if (kind === 'mob_behemoth_desert') {
    const basalt = makeDarkRamp([146, 92, 34]);
    shadedDisc(ctx, 48, 50 + bob, 20, basalt);
    shadedDisc(ctx, 48, 24 + bob, 11, basalt);
    px(ctx, 41, 21 + bob, 4, 4, '#fde047');
    px(ctx, 51, 21 + bob, 4, 4, '#fde047');
    px(ctx, 31, 68 + bob, 10, 17, basalt.sh2);
    px(ctx, 55, 68 + bob, 10, 17, basalt.sh2);
  } else {
    const moss = makeDarkRamp([54, 114, 58]);
    shadedDisc(ctx, 48, 28 + bob, 21, moss);
    drawGothicMasonry(ctx, 35, 42 + bob, 26, 26, WOOD);
    px(ctx, 41, 33 + bob, 4, 4, '#bef264');
    px(ctx, 51, 33 + bob, 4, 4, '#bef264');
    px(ctx, 31, 68 + bob, 10, 17, WOOD.sh2);
    px(ctx, 55, 68 + bob, 10, 17, WOOD.sh2);
  }
}

/**
 * 96x96 DEAD CELLS GOTHIC DARK-FANTASY BUILDINGS
 */
function drawGothicBuilding96(ctx, name, tintHex) {
  const roof = makeDarkRamp(hexToRgb(tintHex ?? 0x2574d8));
  if (name === 'bld_citadel' || name === 'bld_wonder') {
    drawGothicMasonry(ctx, 18, 44, 60, 46, STONE);
    drawGothicMasonry(ctx, 8, 30, 18, 60, STONE);
    drawGothicMasonry(ctx, 70, 30, 18, 60, STONE);
    drawGothicRoof(ctx, 17, 14, 14, 17, roof);
    drawGothicRoof(ctx, 79, 14, 14, 17, roof);
    drawGothicMasonry(ctx, 30, 22, 36, 32, STONE);
    drawGothicRoof(ctx, 48, 4, 24, 20, roof);
    px(ctx, 47, 0, 2, 6, GOLD.rim);
    px(ctx, 49, 1, 9, 4, roof.rim);
    // Iron-strapped Oak Portcullis + Warm Torch Windows
    px(ctx, 38, 62, 20, 28, WOOD.sh2);
    px(ctx, 40, 64, 16, 26, WOOD.mid);
    px(ctx, 47, 64, 2, 26, STEEL.sh2);
    px(ctx, 40, 72, 16, 2, STEEL.sh2);
    px(ctx, 42, 34, 12, 12, '#f59e0b');
    px(ctx, 45, 37, 6, 6, '#fef08a');
  } else if (name === 'bld_sanctuary') {
    drawGothicMasonry(ctx, 12, 72, 72, 18, STONE);
    px(ctx, 20, 38, 9, 35, STONE.hi);
    px(ctx, 67, 38, 9, 35, STONE.mid);
    px(ctx, 40, 40, 16, 33, STONE.rim);
    drawGothicRoof(ctx, 48, 14, 36, 24, GOLD);
    shadedDisc(ctx, 48, 34, 7, makeDarkRamp([56, 189, 248]));
  } else if (name === 'bld_barracks') {
    drawGothicMasonry(ctx, 14, 48, 68, 42, STONE);
    drawGothicRoof(ctx, 48, 20, 40, 28, makeDarkRamp([175, 42, 42]));
    px(ctx, 38, 64, 20, 26, WOOD.sh2);
    px(ctx, 40, 66, 16, 24, WOOD.mid);
    shadedDisc(ctx, 48, 34, 5, GOLD);
  } else if (name === 'bld_archery') {
    drawGothicMasonry(ctx, 14, 48, 68, 42, WOOD);
    drawGothicRoof(ctx, 48, 20, 40, 28, makeDarkRamp([36, 132, 72]));
    shadedDisc(ctx, 70, 70, 8, STONE);
    shadedDisc(ctx, 70, 70, 4, makeDarkRamp([220, 38, 38]));
    px(ctx, 28, 64, 18, 26, WOOD.sh2);
  } else if (name === 'bld_stables') {
    drawGothicMasonry(ctx, 12, 50, 72, 40, WOOD);
    drawGothicRoof(ctx, 48, 22, 41, 28, makeDarkRamp([180, 94, 24]));
    px(ctx, 26, 60, 22, 30, '#1c120c');
    px(ctx, 58, 60, 14, 14, '#fbbf24');
  } else if (name === 'bld_farm') {
    px(ctx, 8, 66, 80, 24, '#784812');
    px(ctx, 14, 69, 68, 17, '#eab308');
    drawGothicMasonry(ctx, 20, 38, 44, 30, GOLD);
    drawGothicRoof(ctx, 42, 16, 30, 22, makeDarkRamp([175, 42, 42]));
    px(ctx, 34, 52, 14, 18, WOOD.sh2);
  } else if (name === 'bld_mill') {
    drawGothicMasonry(ctx, 20, 44, 56, 46, WOOD);
    drawGothicRoof(ctx, 48, 20, 36, 24, makeDarkRamp([28, 108, 164]));
    px(ctx, 34, 62, 20, 28, WOOD.sh2);
    shadedDisc(ctx, 74, 66, 10, STEEL);
  } else if (name === 'bld_goldmine' || name === 'res_mine' || name === 'res_gold') {
    drawGothicMasonry(ctx, 14, 38, 68, 52, SLATE);
    drawGothicRoof(ctx, 48, 22, 28, 18, WOOD);
    px(ctx, 34, 58, 28, 32, '#0c0a16');
    shadedDisc(ctx, 24, 74, 7, GOLD);
    shadedDisc(ctx, 71, 72, 7, GOLD);
    shadedDisc(ctx, 48, 38, 7, name === 'res_gold' ? makeDarkRamp([56, 189, 248]) : GOLD);
  } else if (name === 'bld_manawell') {
    drawGothicMasonry(ctx, 20, 54, 56, 36, SLATE);
    px(ctx, 26, 48, 44, 10, '#38bdf8');
    px(ctx, 40, 18, 16, 32, '#c026d3');
    px(ctx, 44, 12, 8, 12, '#f5d0fe');
  } else if (name === 'bld_hospital') {
    drawGothicMasonry(ctx, 18, 44, 60, 46, STONE);
    drawGothicRoof(ctx, 48, 20, 36, 24, makeDarkRamp([24, 140, 102]));
    px(ctx, 44, 54, 8, 24, '#ef4444');
    px(ctx, 36, 62, 24, 8, '#ef4444');
  } else if (name === 'bld_wall_tower') {
    drawGothicMasonry(ctx, 26, 26, 44, 64, STONE);
    drawGothicRoof(ctx, 48, 8, 28, 20, roof);
    px(ctx, 38, 64, 20, 26, WOOD.sh2);
  } else if (name === 'bld_wall_gate') {
    drawGothicMasonry(ctx, 10, 32, 76, 58, STONE);
    px(ctx, 30, 52, 36, 38, WOOD.sh2);
    drawGothicRoof(ctx, 48, 14, 34, 18, roof);
  } else {
    drawGothicMasonry(ctx, 18, 42, 60, 48, STONE);
    drawGothicRoof(ctx, 48, 20, 36, 22, roof);
  }
}

/**
 * 64x64 TWISTED DARK-FANTASY TREES, MOSSY ROCKS & MOUNTAINS
 */
function drawDarkEnv64(ctx, name, tintHex) {
  const leafRamp = makeDarkRamp(hexToRgb(tintHex ?? 0x2e8c48));

  if (name === 'env_tree_oak' || name === 'env_tree_autumn') {
    px(ctx, 27, 36, 10, 24, WOOD.mid);
    px(ctx, 27, 36, 3, 24, WOOD.rim);
    px(ctx, 34, 36, 3, 24, WOOD.sh2);
    px(ctx, 22, 55, 20, 5, WOOD.sh1);
    for (const [cx, cy, r] of [
      [19, 28, 10], [45, 28, 10], [32, 31, 11],
      [22, 20, 10], [42, 20, 10], [32, 16, 12],
      [28, 11, 8], [38, 14, 7]
    ]) {
      shadedDisc(ctx, cx, cy, r, leafRamp);
    }
  } else if (name === 'env_tree_pine1' || name === 'env_tree_pine2') {
    const pine = name === 'env_tree_pine2' ? makeDarkRamp([175, 214, 238]) : makeDarkRamp([32, 98, 62]);
    px(ctx, 28, 46, 8, 15, WOOD.sh1);
    drawGothicRoof(ctx, 32, 30, 22, 18, pine);
    drawGothicRoof(ctx, 32, 18, 17, 16, pine);
    drawGothicRoof(ctx, 32, 6, 11, 14, pine);
  } else if (name === 'env_rock') {
    const rk = makeDarkRamp(hexToRgb(tintHex ?? 0x6c7288));
    shadedDisc(ctx, 28, 44, 13, rk);
    shadedDisc(ctx, 40, 46, 11, rk);
    shadedDisc(ctx, 34, 38, 11, rk);
  } else if (name === 'env_mountain') {
    const mtn = makeDarkRamp([72, 82, 112]);
    const snow = makeDarkRamp([216, 230, 248]);
    drawGothicRoof(ctx, 48, 30, 44, 60, mtn);
    drawGothicRoof(ctx, 48, 6, 22, 30, snow);
  } else if (name === 'prop_bonfire') {
    px(ctx, 20, 48, 24, 8, WOOD.sh1);
    shadedDisc(ctx, 32, 38, 10, makeDarkRamp([249, 105, 22]));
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
    drawDeadCellsCavalry96(ctx, tintHex, frame);
  } else if (name.startsWith('mob_')) {
    drawDeadCellsMonster96(ctx, name, frame);
  } else if (name.startsWith('hero_') || name.startsWith('unit_')) {
    const role = name.includes('sylvara') || name.includes('archer') ? 'archer'
      : name.includes('morwenna') ? 'morwenna'
      : name.includes('barbarian') ? 'barbarian'
      : 'melee';
    drawDeadCellsUnit64(ctx, tintHex, { role, isHero: name.startsWith('hero_'), frame });
  } else if (isBuilding) {
    drawGothicBuilding96(ctx, name, tintHex);
  } else {
    drawDarkEnv64(ctx, name, tintHex);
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
      drawDeadCellsCavalry96(fctx, tintHex, f);
    } else if (name.startsWith('mob_')) {
      drawDeadCellsMonster96(fctx, name, f);
    } else {
      const role = name.includes('sylvara') || name.includes('archer') ? 'archer'
        : name.includes('morwenna') ? 'morwenna'
        : name.includes('barbarian') ? 'barbarian'
        : 'melee';
      drawDeadCellsUnit64(fctx, tintHex, { role, isHero: name.startsWith('hero_'), frame: f });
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
