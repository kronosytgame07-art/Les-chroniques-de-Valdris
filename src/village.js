import * as THREE from 'three';
import { cloneFittedToFootprint } from './models.js';
import { getTerrainHeight, KINGDOM_LOCATIONS } from './world.js';

const BLUE = 0x2574d8;

// Exact Square City Grid Constants (fits cleanly inside the 27m x 27m square fortress walls!)
export const VILLAGE_CENTER = { x: KINGDOM_LOCATIONS.player.x, z: KINGDOM_LOCATIONS.player.z };
export const GRID_COLS = 8;
export const GRID_ROWS = 8;
export const CELL_SIZE = 3.0; // 8 x 3.0m = 24.0m x 24.0m flat square grid inside 25.6m inner walls!
export const GRID_ORIGIN_X = VILLAGE_CENTER.x - (GRID_COLS * CELL_SIZE) / 2;
export const GRID_ORIGIN_Z = VILLAGE_CENTER.z - (GRID_ROWS * CELL_SIZE) / 2;

/**
 * Buildable 3D Village Catalog with authentic Rise of Kingdoms grid dimensions (1x1 or 2x2 cases!)
 */
export const BUILDING_CATALOG = {
  barracks: {
    type: 'barracks', name: 'Caserne d\'Infanterie', icon: '⚔',
    wCells: 2, dCells: 2, maxH: 5.4,
    model: 'bld_barracks',
    desc: 'Forme l\'Infanterie (+15% Attaque). Empreinte : 2×2 cases.',
    cost: { food: 180, wood: 180, gold: 120 },
    canTrain: 'infantry', bonusType: 'atk'
  },
  archery: {
    type: 'archery', name: 'Champ de Tir Elfe', icon: '🏹',
    wCells: 2, dCells: 2, maxH: 5.4,
    model: 'bld_archery',
    desc: 'Débloque la Légion II (Archers 3D) & +18% Rage. Empreinte : 2×2 cases.',
    cost: { food: 200, wood: 220, gold: 140 },
    canTrain: 'archers', unlocksLegion: 'legion_arc', bonusType: 'rage'
  },
  stables: {
    type: 'stables', name: 'Écuries Royales', icon: '🐎',
    wCells: 2, dCells: 2, maxH: 5.4,
    model: 'bld_barracks', tint: 0x1e88c7,
    desc: 'Débloque la Légion III (Cavalerie montée 3D). Empreinte : 2×2 cases.',
    cost: { food: 240, wood: 220, gold: 180 },
    canTrain: 'cavalry', unlocksLegion: 'legion_cav', bonusType: 'speed'
  },
  hospital: {
    type: 'hospital', name: 'Sanctuaire-Hôpital', icon: '💚',
    wCells: 2, dCells: 2, maxH: 6.0,
    model: 'bld_sanctuary',
    desc: 'Soigne vos Légions blessées (+750 Puissance/niv). Empreinte : 2×2 cases.',
    cost: { food: 180, wood: 200, gold: 160 },
    canHeal: true, bonusType: 'heal'
  },
  farm: {
    type: 'farm', name: 'Ferme de Blé Doré', icon: '🌾',
    wCells: 1, dCells: 1, maxH: 2.6,
    model: 'bld_farm',
    desc: '+35% production de Nourriture/niv. Compacte : 1×1 case.',
    cost: { food: 120, wood: 160, gold: 80 },
    canHarvest: 'food', bonusType: 'food'
  },
  windmill: {
    type: 'windmill', name: 'Moulin & Scierie', icon: '🪵',
    wCells: 1, dCells: 1, maxH: 4.8,
    model: 'bld_windmill',
    desc: '+35% production de Bois & Or/niv. Compacte : 1×1 case.',
    cost: { food: 140, wood: 140, gold: 100 },
    canHarvest: 'wood', bonusType: 'wood'
  },
  house: {
    type: 'house', name: 'Quartier des Colons', icon: '🏠',
    wCells: 1, dCells: 1, maxH: 3.4,
    model: 'bld_house',
    desc: '+1 500 capacité max par Légion. Compact : 1×1 case.',
    cost: { food: 150, wood: 180, gold: 120 },
    bonusType: 'cap'
  },
  tower: {
    type: 'tower', name: 'Tour de Guet', icon: '🗼',
    wCells: 1, dCells: 1, maxH: 5.4,
    model: 'bld_tower',
    desc: '+1 200 Puissance & défense de cité. Compacte : 1×1 case.',
    cost: { food: 150, wood: 220, gold: 150 },
    bonusType: 'power'
  }
};

function createCourtyardTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  // Iconic Clash of Clans bright emerald & lime checkerboard tiles
  const half = size / 2;
  ctx.fillStyle = '#6ec64c';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#5eb63d';
  ctx.fillRect(0, 0, half, half);
  ctx.fillRect(half, half, half, half);
  ctx.strokeStyle = 'rgba(255, 245, 195, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, half - 3, half - 3);
  ctx.strokeRect(half + 1.5, 1.5, half - 3, half - 3);
  ctx.strokeRect(1.5, half + 1.5, half - 3, half - 3);
  ctx.strokeRect(half + 1.5, half + 1.5, half - 3, half - 3);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(GRID_COLS / 2, GRID_ROWS / 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class VillageManager {
  constructor(scene, vfx, tagsLayer) {
    this.scene = scene;
    this.vfx = vfx;
    this.tagsLayer = tagsLayer;
    this.villageMode = false;
    this.floorY = getTerrainHeight(VILLAGE_CENTER.x, VILLAGE_CENTER.z);

    // 8x8 Occupancy Matrix (null or building reference)
    this.grid = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(null));
    this.buildings = [];

    // Active Placement / Move State
    this.placement = null; // { mode: 'build'|'move', spec, movingBld, col, row, valid, ghostGroup, footprintMesh, footprintMat }

    this._buildFlatSquareFloorAndGrid();

    // Start from ZERO: ONLY Citadelle Royale (2x2 center at col=3, row=3) exists initially!
    this.citadel = this._spawnBuildingAtCell({
      id: 'citadel_main',
      type: 'citadel',
      name: 'Citadelle de Valdris',
      icon: '🏰',
      wCells: 2, dCells: 2, maxH: 8.6,
      model: 'bld_wonder',
      lvl: 1, maxLvl: 5,
      desc: 'Cœur de votre cité carrée (2×2 cases). Améliorer augmente de +1 500 la capacité de toutes vos Légions.',
      canHeal: true,
      canTrain: 'infantry',
      cost: { food: 220, wood: 220, gold: 160 }
    }, 3, 3);
  }

  _buildFlatSquareFloorAndGrid() {
    const y = this.floorY;

    // 1. Warm Sandstone Perimeter Courtyard Slab (25.5m x 25.5m) strictly inside the seamless square walls!
    this.borderSlab = new THREE.Mesh(
      new THREE.PlaneGeometry(25.5, 25.5),
      new THREE.MeshStandardMaterial({ color: 0xd6caa6, roughness: 0.84, metalness: 0.02 })
    );
    this.borderSlab.rotation.x = -Math.PI / 2;
    this.borderSlab.position.set(VILLAGE_CENTER.x, y + 0.04, VILLAGE_CENTER.z);
    this.borderSlab.receiveShadow = true;
    this.borderSlab.visible = false;
    this.scene.add(this.borderSlab);

    // 2. Perfectly Flat 8x8 Square Grid Turf Floor (24.0m x 24.0m)
    const gridTex = createCourtyardTexture();
    const gridFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(GRID_COLS * CELL_SIZE, GRID_ROWS * CELL_SIZE),
      new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.82, metalness: 0.02 })
    );
    gridFloor.rotation.x = -Math.PI / 2;
    gridFloor.position.set(VILLAGE_CENTER.x, y + 0.07, VILLAGE_CENTER.z);
    gridFloor.receiveShadow = true;
    gridFloor.visible = false;
    this.scene.add(gridFloor);
    this.gridPlane = gridFloor; // Raycast target for picking any cell (col, row)!

    // 3. Crisp 3D Grid Lines Overlay (visible in Village Plan Mode & Placement Mode!)
    const linePts = [];
    const totalW = GRID_COLS * CELL_SIZE;
    const totalD = GRID_ROWS * CELL_SIZE;
    for (let c = 0; c <= GRID_COLS; c++) {
      const x = GRID_ORIGIN_X + c * CELL_SIZE;
      linePts.push(new THREE.Vector3(x, y + 0.11, GRID_ORIGIN_Z));
      linePts.push(new THREE.Vector3(x, y + 0.11, GRID_ORIGIN_Z + totalD));
    }
    for (let r = 0; r <= GRID_ROWS; r++) {
      const z = GRID_ORIGIN_Z + r * CELL_SIZE;
      linePts.push(new THREE.Vector3(GRID_ORIGIN_X, y + 0.11, z));
      linePts.push(new THREE.Vector3(GRID_ORIGIN_X + totalW, y + 0.11, z));
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xf7da88, transparent: true, opacity: 0.65 });
    this.gridLines = new THREE.LineSegments(lineGeo, lineMat);
    this.gridLines.visible = false;
    this.scene.add(this.gridLines);
  }

  cellToWorldCenter(col, row, wCells = 1, dCells = 1) {
    return {
      x: GRID_ORIGIN_X + (col + wCells * 0.5) * CELL_SIZE,
      z: GRID_ORIGIN_Z + (row + dCells * 0.5) * CELL_SIZE
    };
  }

  worldToCell(wx, wz, wCells = 1, dCells = 1) {
    const col = Math.floor((wx - GRID_ORIGIN_X) / CELL_SIZE - (wCells - 1) * 0.5);
    const row = Math.floor((wz - GRID_ORIGIN_Z) / CELL_SIZE - (dCells - 1) * 0.5);
    return {
      col: THREE.MathUtils.clamp(col, 0, GRID_COLS - wCells),
      row: THREE.MathUtils.clamp(row, 0, GRID_ROWS - dCells)
    };
  }

  canPlaceAt(col, row, wCells, dCells, ignoreBld = null) {
    if (col < 0 || row < 0 || col + wCells > GRID_COLS || row + dCells > GRID_ROWS) return false;
    for (let r = row; r < row + dCells; r++) {
      for (let c = col; c < col + wCells; c++) {
        const occ = this.grid[r][c];
        if (occ && occ !== ignoreBld) return false;
      }
    }
    return true;
  }

  findFirstFreeSpot(wCells, dCells, ignoreBld = null) {
    // Prefer spots near the Citadel center first so the city grows organically outward
    const candidates = [];
    for (let r = 0; r <= GRID_ROWS - dCells; r++) {
      for (let c = 0; c <= GRID_COLS - wCells; c++) {
        if (this.canPlaceAt(c, r, wCells, dCells, ignoreBld)) {
          const dist = Math.hypot(c + wCells * 0.5 - 4, r + dCells * 0.5 - 4);
          candidates.push({ col: c, row: r, dist });
        }
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);
    return candidates[0] || null;
  }

  _markGrid(bld, occupy) {
    for (let r = bld.row; r < bld.row + bld.dCells; r++) {
      for (let c = bld.col; c < bld.col + bld.wCells; c++) {
        if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
          this.grid[r][c] = occupy ? bld : null;
        }
      }
    }
  }

  _spawnBuildingAtCell(cfg, col, row) {
    const center = this.cellToWorldCenter(col, row, cfg.wCells, cfg.dCells);
    const y = this.floorY + 0.08;

    const root = new THREE.Group();
    root.position.set(center.x, y, center.z);

    // Chunky Clash-style two-tier stone + timber foundation plinth (zero overhang!)
    const padW = cfg.wCells * CELL_SIZE - 0.22;
    const padD = cfg.dCells * CELL_SIZE - 0.22;
    const trimBase = new THREE.Mesh(
      new THREE.BoxGeometry(padW, 0.12, padD),
      new THREE.MeshStandardMaterial({ color: 0x7a654a, roughness: 0.82 })
    );
    trimBase.position.y = 0.06;
    trimBase.receiveShadow = true;
    root.add(trimBase);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(padW - 0.14, 0.10, padD - 0.14),
      new THREE.MeshStandardMaterial({ color: 0xdfd3b4, roughness: 0.78 })
    );
    pad.position.y = 0.15;
    pad.receiveShadow = true;
    root.add(pad);

    // Real 3D GLB model strictly fitted inside its cell footprint!
    const modelGroup = cloneFittedToFootprint(
      cfg.model,
      cfg.wCells * CELL_SIZE * 0.86,
      cfg.dCells * CELL_SIZE * 0.86,
      cfg.maxH || 5.5,
      { tintMainHex: cfg.tint || BLUE, castShadow: cfg.type === 'citadel' }
    );
    modelGroup.position.y = 0.16;
    root.add(modelGroup);

    root.visible = this.villageMode || cfg.type === 'citadel';
    this.scene.add(root);

    // Floating clickable building badge shown in Village Plan Mode
    const tag = document.createElement('button');
    tag.className = 'village-bld-tag';
    tag.innerHTML = `<span class="vbt-icon">${cfg.icon}</span><span class="vbt-name">${cfg.name}</span><span class="vbt-lvl">Niv.${cfg.lvl}</span>`;
    tag.style.display = 'none';
    this.tagsLayer.appendChild(tag);

    const bld = {
      ...cfg,
      col, row,
      x: center.x, y, z: center.z,
      obj: root,
      modelGroup,
      tag,
      maxLvl: cfg.maxLvl || 5,
      pos: new THREE.Vector3(center.x, y, center.z)
    };
    this._markGrid(bld, true);
    this.buildings.push(bld);
    return bld;
  }

  setVillageMode(active, onBuildingClick) {
    this.villageMode = active;
    this.borderSlab.visible = active;
    this.gridPlane.visible = active;
    this.gridLines.visible = active;
    this.onBuildingClick = onBuildingClick;
    if (!active) this.cancelPlacement();
    this.buildings.forEach((b) => {
      b.obj.visible = active || b.type === 'citadel';
      b.tag.onclick = () => {
        if (!this.placement && this.onBuildingClick) this.onBuildingClick(b);
      };
    });
  }

  /* ---- INTERACTIVE 3D GRID PLACEMENT & MOVE MODE ---- */
  startBuildPlacement(catalogKey) {
    this.cancelPlacement();
    const spec = BUILDING_CATALOG[catalogKey];
    if (!spec) return null;
    const spot = this.findFirstFreeSpot(spec.wCells, spec.dCells);
    if (!spot) return null;
    return this._initPlacementGhost('build', spec, null, spot.col, spot.row);
  }

  startMovePlacement(bld) {
    this.cancelPlacement();
    if (!bld) return null;
    return this._initPlacementGhost('move', bld, bld, bld.col, bld.row);
  }

  _initPlacementGhost(mode, spec, movingBld, col, row) {
    const ghostGroup = new THREE.Group();
    const padW = spec.wCells * CELL_SIZE - 0.14;
    const padD = spec.dCells * CELL_SIZE - 0.14;

    const footprintMat = new THREE.MeshBasicMaterial({
      color: 0x43cc7e, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false
    });
    const footprintMesh = new THREE.Mesh(new THREE.PlaneGeometry(padW, padD), footprintMat);
    footprintMesh.rotation.x = -Math.PI / 2;
    footprintMesh.position.y = 0.16;
    ghostGroup.add(footprintMesh);

    // Crisp outer border frame around the footprint
    const edgePts = [
      new THREE.Vector3(-padW / 2, 0.2, -padD / 2), new THREE.Vector3(padW / 2, 0.2, -padD / 2),
      new THREE.Vector3(padW / 2, 0.2, -padD / 2), new THREE.Vector3(padW / 2, 0.2, padD / 2),
      new THREE.Vector3(padW / 2, 0.2, padD / 2), new THREE.Vector3(-padW / 2, 0.2, padD / 2),
      new THREE.Vector3(-padW / 2, 0.2, padD / 2), new THREE.Vector3(-padW / 2, 0.2, -padD / 2)
    ];
    const borderMat = new THREE.LineBasicMaterial({ color: 0x8af5b5 });
    ghostGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edgePts), borderMat));

    // Translucent 3D preview model!
    const previewModel = cloneFittedToFootprint(
      spec.model,
      spec.wCells * CELL_SIZE * 0.86,
      spec.dCells * CELL_SIZE * 0.86,
      spec.maxH || 5.5,
      { tintMainHex: spec.tint || BLUE, castShadow: false }
    );
    previewModel.position.y = 0.2;
    previewModel.traverse((o) => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const cloned = mats.map((m) => {
          const cm = m.clone();
          cm.transparent = true; cm.opacity = 0.68;
          return cm;
        });
        o.material = Array.isArray(o.material) ? cloned : cloned[0];
      }
    });
    ghostGroup.add(previewModel);
    this.scene.add(ghostGroup);

    this.gridLines.visible = true;
    this.placement = {
      mode, spec, movingBld, col, row, valid: true,
      ghostGroup, footprintMesh, footprintMat, borderMat
    };
    this.updatePlacementCell(col, row);
    return this.placement;
  }

  updatePlacementCell(col, row) {
    if (!this.placement) return false;
    const pl = this.placement;
    pl.col = THREE.MathUtils.clamp(col, 0, GRID_COLS - pl.spec.wCells);
    pl.row = THREE.MathUtils.clamp(row, 0, GRID_ROWS - pl.spec.dCells);
    pl.valid = this.canPlaceAt(pl.col, pl.row, pl.spec.wCells, pl.spec.dCells, pl.movingBld);

    const center = this.cellToWorldCenter(pl.col, pl.row, pl.spec.wCells, pl.spec.dCells);
    pl.ghostGroup.position.set(center.x, this.floorY + 0.04, center.z);
    pl.footprintMat.color.setHex(pl.valid ? 0x43cc7e : 0xef5350);
    pl.borderMat.color.setHex(pl.valid ? 0x8af5b5 : 0xff8a80);
    return pl.valid;
  }

  updatePlacementFromWorldPoint(wx, wz) {
    if (!this.placement) return false;
    const { col, row } = this.worldToCell(wx, wz, this.placement.spec.wCells, this.placement.spec.dCells);
    return this.updatePlacementCell(col, row);
  }

  confirmPlacement() {
    if (!this.placement || !this.placement.valid) return null;
    const pl = this.placement;
    let resultBld = null;

    if (pl.mode === 'build') {
      resultBld = this._spawnBuildingAtCell({
        id: `${pl.spec.type}_${Date.now()}`,
        type: pl.spec.type,
        name: pl.spec.name,
        icon: pl.spec.icon,
        wCells: pl.spec.wCells,
        dCells: pl.spec.dCells,
        maxH: pl.spec.maxH,
        model: pl.spec.model,
        tint: pl.spec.tint || BLUE,
        lvl: 1, maxLvl: 5,
        desc: pl.spec.desc,
        cost: { ...pl.spec.cost },
        canTrain: pl.spec.canTrain,
        canHeal: pl.spec.canHeal,
        canHarvest: pl.spec.canHarvest,
        unlocksLegion: pl.spec.unlocksLegion,
        bonusType: pl.spec.bonusType
      }, pl.col, pl.row);
      resultBld.tag.onclick = () => {
        if (!this.placement && this.onBuildingClick) this.onBuildingClick(resultBld);
      };
    } else if (pl.mode === 'move' && pl.movingBld) {
      const b = pl.movingBld;
      this._markGrid(b, false);
      b.col = pl.col;
      b.row = pl.row;
      const center = this.cellToWorldCenter(b.col, b.row, b.wCells, b.dCells);
      b.x = center.x; b.z = center.z;
      b.pos.set(b.x, b.y, b.z);
      b.obj.position.set(b.x, b.y, b.z);
      this._markGrid(b, true);
      resultBld = b;
    }

    if (resultBld) {
      this.vfx.spawnRing(resultBld.x, resultBld.y, resultBld.z, 0xf7da88, 5.5, 0.7);
      this.vfx.spawnBurst(resultBld.x, resultBld.y + 1.0, resultBld.z, 0xf7da88, 16, 7);
    }
    this.cancelPlacement();
    return resultBld;
  }

  cancelPlacement() {
    if (!this.placement) return;
    this.scene.remove(this.placement.ghostGroup);
    this.placement = null;
  }

  getUpgradeCost(bld) {
    const mult = Math.pow(1.55, bld.lvl - 1);
    return {
      food: Math.round(bld.cost.food * mult),
      wood: Math.round(bld.cost.wood * mult),
      gold: Math.round(bld.cost.gold * mult)
    };
  }

  upgradeBuilding(bld) {
    if (!bld || bld.lvl >= bld.maxLvl) return false;
    bld.lvl++;
    // Subtle vertical height prestige (keeping X/Z strictly inside the cell footprint so it NEVER overhangs!)
    bld.modelGroup.scale.y = 1 + (bld.lvl - 1) * 0.08;
    bld.tag.querySelector('.vbt-lvl').textContent = `Niv.${bld.lvl}`;
    this.vfx.spawnRing(bld.x, bld.y, bld.z, 0x43cc7e, 6.0, 0.75);
    this.vfx.spawnBurst(bld.x, bld.y + 1.2, bld.z, 0xf7da88, 18, 7.5);
    return true;
  }

  getFreeCellCount() {
    let free = 0;
    for (let r = 0; r < GRID_ROWS; r++)
      for (let c = 0; c < GRID_COLS; c++)
        if (!this.grid[r][c]) free++;
    return free;
  }

  getBonuses() {
    let foodBonus = 0, woodBonus = 0, atkBonus = 0, rageBonus = 0, capBonus = 0, powerBonus = 0, hasHeal = false;
    this.buildings.forEach((b) => {
      if (b.type === 'citadel') { capBonus += (b.lvl - 1) * 1500; powerBonus += b.lvl * 900; }
      else if (b.bonusType === 'food') { foodBonus += b.lvl * 0.35; powerBonus += b.lvl * 450; }
      else if (b.bonusType === 'wood') { woodBonus += b.lvl * 0.35; powerBonus += b.lvl * 450; }
      else if (b.bonusType === 'atk') { atkBonus += b.lvl * 0.15; powerBonus += b.lvl * 650; }
      else if (b.bonusType === 'rage') { rageBonus += b.lvl * 0.18; powerBonus += b.lvl * 650; }
      else if (b.bonusType === 'speed') { powerBonus += b.lvl * 700; }
      else if (b.bonusType === 'cap') { capBonus += b.lvl * 1500; powerBonus += b.lvl * 550; }
      else if (b.bonusType === 'heal') { hasHeal = true; powerBonus += b.lvl * 750; }
      else if (b.bonusType === 'power') { powerBonus += b.lvl * 1200; }
    });
    return { foodBonus, woodBonus, atkBonus, rageBonus, capBonus, powerBonus, hasHeal };
  }

  update(camera) {
    const w = window.innerWidth, h = window.innerHeight;
    // Project building tags in Village Plan Mode (hide during active placement ghost so grid stays crystal clear!)
    this.buildings.forEach((b) => {
      if (!this.villageMode || this.placement) {
        b.tag.style.display = 'none';
        return;
      }
      const v = new THREE.Vector3(b.x, b.y + (b.type === 'citadel' ? 7.2 : 4.2), b.z).project(camera);
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      if (v.z < 1 && sx > 44 && sx < w - 44 && sy > 76 && sy < h - 125) {
        b.tag.style.display = 'flex';
        b.tag.style.left = `${sx}px`;
        b.tag.style.top = `${sy}px`;
      } else {
        b.tag.style.display = 'none';
      }
    });
  }
}
