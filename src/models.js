import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getPixelSpriteTexture, getPixelSpritesheet } from './pixel_sprites.js';

export const MODEL_LIST = [
  // Heroic Animated Characters & Monsters
  'hero_paladin', 'unit_infantry', 'unit_archer',
  'hero_malakor', 'hero_morwenna', 'enemy_goblin',
  'horse_white', 'horse_brown',
  'Dragon', 'Bat',
  // Medieval Weapons & Shields (mounted onto bone sockets)
  'wpn_sword_gold', 'wpn_sword', 'wpn_shield_gold', 'wpn_shield',
  'wpn_bow_gold', 'wpn_bow', 'wpn_spear', 'wpn_axe',
  // High-Detail RTS Castles, Fortifications & Kingdom Buildings
  'bld_wonder', 'bld_barracks', 'bld_archery',
  'bld_sanctuary', 'bld_tower', 'bld_windmill', 'bld_farm',
  'bld_house', 'bld_wall', 'bld_wall_tower', 'bld_wall_gate',
  'res_mine', 'res_gold', 'env_mountain',
  // Lush Stylized Nature, Event Models & Camp Props
  'env_tree_oak', 'env_tree_autumn', 'env_tree_pine1', 'env_tree_pine2',
  'env_rock', 'prop_bonfire', 'event_mammoth', 'event_cart'
];

const cache = new Map();

function base64ToArrayBuffer(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

/**
 * Enhances PBR material response (metallic armor/gold/steel, rough stone/wood,
 * subtle satin cloth) so models gleam realistically under 3-point daylight.
 */
function enhancePBRMaterials(root, tintMainHex = null, cloneMaterials = false) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    if (!obj.material) return;
    const isArr = Array.isArray(obj.material);
    let mats = isArr ? obj.material : [obj.material];
    if (cloneMaterials) {
      mats = mats.map((m) => m.clone());
      obj.material = isArr ? mats : mats[0];
    }
    mats.forEach((m) => {
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      const n = (m.name || '').toLowerCase();
      if (!cloneMaterials && m.color) {
        // Stylized Clash of Clans vibrancy boost on base GLB palette
        m.color.offsetHSL(0, 0.11, 0.04);
      }
      if (n.includes('gold') || n.includes('armor') || n.includes('steel') || n.includes('metal')) {
        m.metalness = n.includes('gold') ? 0.48 : 0.36;
        m.roughness = n.includes('gold') ? 0.24 : 0.32;
        if (n.includes('gold')) {
          m.emissive = new THREE.Color(0x3a2403);
          m.emissiveIntensity = 0.22;
        }
      } else if (n.includes('stone') || n.includes('rock') || n.includes('wall') || n.includes('dirt')) {
        m.metalness = 0.02;
        m.roughness = 0.78;
      } else if (n.includes('wood') || n.includes('bark')) {
        m.metalness = 0.02;
        m.roughness = 0.74;
      } else if (n.includes('green') || n.includes('orange') || n.includes('wheat')) {
        m.metalness = 0.0;
        m.roughness = 0.72;
      } else if (n.includes('water')) {
        m.metalness = 0.12;
        m.roughness = 0.12;
      } else {
        m.roughness = Math.min(0.78, Math.max(0.38, m.roughness ?? 0.56));
      }

      if (tintMainHex !== null && (n === 'main' || n === 'clothes' || n === 'detail')) {
        m.color.setHex(tintMainHex);
      }
      m.needsUpdate = true;
    });
  });
}

export async function loadAllModels(onProgress) {
  const loader = new GLTFLoader();
  const embedded = window.__VALDRIS_GLB_B64__ || null;
  let loaded = 0;

  for (const name of MODEL_LIST) {
    try {
      let gltf;
      if (embedded && embedded[name]) {
        const buf = base64ToArrayBuffer(embedded[name]);
        gltf = await new Promise((resolve, reject) => loader.parse(buf, '', resolve, reject));
      } else {
        gltf = await loader.loadAsync(`/models/${name}.glb`);
      }
      enhancePBRMaterials(gltf.scene, null, false);
      // Pre-measure unscaled world bounding box once
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3();
      box.getSize(size);
      gltf.userData = {
        rawSize: size,
        rawMinY: box.min.y,
        rawHeight: Math.max(0.001, size.y),
        rawMaxDim: Math.max(0.001, size.x, size.y, size.z)
      };
      cache.set(name, gltf);
    } catch (err) {
      console.error(`Failed loading GLB ${name}:`, err);
    }
    loaded++;
    if (onProgress) onProgress(loaded / MODEL_LIST.length, name);
  }
}

export function getModelInfo(name) {
  const gltf = cache.get(name);
  return gltf ? gltf.userData : null;
}

function resolvePixelSpriteKey(name) {
  if (name === 'Dragon') return 'mob_dragon';
  if (name === 'Bat') return 'mob_behemoth_swamp';
  if (name === 'event_mammoth') return 'mob_mammoth';
  if (name === 'hero_paladin') return 'hero_aldric';
  if (name === 'enemy_goblin') return 'unit_barbarian';
  if (name === 'horse_white' || name === 'horse_brown') return 'cavalry';
  return name;
}

function makePixelSprite(name, height, tintHex = null, frame = 0) {
  const key = resolvePixelSpriteKey(name);
  const tex = getPixelSpriteTexture(key, tintHex, frame);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.35
  });
  const sp = new THREE.Sprite(mat);
  sp.center.set(0.5, 0);
  sp.scale.set(height, height, 1);
  return sp;
}

/**
 * Clones a static building/prop as a crisp HD-2D 3D pixel-art sprite grounded at y = 0.
 */
export function cloneNormalizedModel(name, targetHeight = 4, opts = {}) {
  const wrapper = new THREE.Group();
  const sp = makePixelSprite(name, targetHeight, opts.tintMainHex ?? null, 0);
  sp.position.y = opts.yOffset || 0;
  wrapper.add(sp);
  return wrapper;
}

/**
 * Fits an HD-2D pixel-art building sprite cleanly inside a rectangular grid footprint.
 */
export function cloneFittedToFootprint(name, maxWidth, maxDepth, maxHeight, opts = {}) {
  const wrapper = new THREE.Group();
  const h = Math.min(maxHeight, Math.min(maxWidth, maxDepth) * 1.15);
  const sp = makePixelSprite(name, h, opts.tintMainHex ?? null, 0);
  wrapper.add(sp);
  return wrapper;
}

const CONTACT_SHADOW_GEO = new THREE.CircleGeometry(0.95, 14);
CONTACT_SHADOW_GEO.rotateX(-Math.PI / 2);
const CONTACT_SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: 0x060b10, transparent: true, opacity: 0.38, depthWrite: false
});

/**
 * Instantiates an animated HD-2D pixel-art character/commander/monster sprite in 3D space!
 */
export function createAnimatedUnit(name, targetHeight = 2.8, opts = {}) {
  const group = new THREE.Group();
  const key = resolvePixelSpriteKey(name);
  const tintHex = opts.tintMainHex ?? null;

  const sheet = getPixelSpritesheet(key, tintHex);
  const tex = sheet.texture.clone();
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.35
  });
  const sprite = new THREE.Sprite(mat);
  sprite.center.set(0.5, 0);
  sprite.scale.set(targetHeight, targetHeight, 1);
  group.add(sprite);

  if (opts.contactShadow !== false) {
    const disc = new THREE.Mesh(CONTACT_SHADOW_GEO, CONTACT_SHADOW_MAT);
    disc.position.y = 0.08;
    disc.scale.setScalar(Math.max(0.85, targetHeight * 0.36));
    group.add(disc);
  }

  let animState = 'idle';
  let elapsed = Math.random() * 2.0;

  function setSheetFrame(f) {
    const col = f % sheet.cols;
    const row = Math.floor(f / sheet.cols);
    tex.offset.set(col / sheet.cols, 1 - (row + 1) / sheet.rows);
  }
  setSheetFrame(0);

  const rig = {
    group,
    root: sprite,
    actions: {},
    currentName: 'idle',
    mixer: {
      update(dt) {
        elapsed += dt;
        if (animState === 'death') {
          setSheetFrame(0);
          mat.opacity = Math.max(0.15, mat.opacity - dt * 1.4);
          sprite.scale.y = Math.max(targetHeight * 0.25, sprite.scale.y - dt * targetHeight * 1.2);
          return;
        }
        mat.opacity = 1;
        if (animState === 'attack') {
          const idx = Math.floor(elapsed * 7.5) % 2;
          setSheetFrame(6 + idx);
          sprite.position.y = Math.abs(Math.sin(elapsed * 8)) * 0.24;
          sprite.scale.set(targetHeight * 1.06, targetHeight * 1.02, 1);
        } else if (animState === 'walk' || animState === 'run') {
          const speed = animState === 'run' ? 10.0 : 7.0;
          const idx = Math.floor(elapsed * speed) % 4;
          setSheetFrame(2 + idx);
          sprite.position.y = Math.abs(Math.sin(elapsed * speed * Math.PI * 0.5)) * 0.18;
          sprite.scale.set(targetHeight, targetHeight, 1);
        } else {
          const idx = Math.floor(elapsed * 2.2) % 2;
          setSheetFrame(idx);
          sprite.position.y = 0;
          sprite.scale.set(targetHeight, targetHeight, 1);
        }
      }
    },
    play(candidates) {
      const list = Array.isArray(candidates) ? candidates : [candidates];
      const joined = list.join(' ').toLowerCase();
      if (joined.includes('death')) animState = 'death';
      else if (joined.includes('attack') || joined.includes('slash') || joined.includes('punch') || joined.includes('cast')) animState = 'attack';
      else if (joined.includes('run') || joined.includes('gallop')) animState = 'run';
      else if (joined.includes('walk')) animState = 'walk';
      else animState = 'idle';
      this.currentName = animState;
    }
  };

  return rig;
}

/**
 * Instantiates an HD-2D Mounted Cavalry pixel-art sprite!
 */
export function createCavalryUnit(riderName, horseName, horseHeight = 2.9, opts = {}) {
  const rig = createAnimatedUnit('cavalry', horseHeight * 1.25, {
    tintMainHex: opts.tintMainHex ?? 0x1e88c7,
    contactShadow: true
  });
  return {
    group: rig.group,
    isCavalry: true,
    update(dt) { rig.mixer.update(dt); },
    play(state) { rig.play(state); }
  };
}

/**
 * Instantiates an HD-2D Pixel-Art Merchant Caravan!
 */
export function createCaravanRig() {
  const group = new THREE.Group();
  const horse = createAnimatedUnit('cavalry', 3.2, { tintMainHex: 0xf59e0b, contactShadow: true });
  horse.group.position.set(0, 0, 1.4);
  group.add(horse.group);

  const cart = cloneNormalizedModel('bld_farm', 2.8, { tintMainHex: 0xfbbf24 });
  cart.position.set(0, 0, -1.2);
  group.add(cart);

  return {
    group,
    horse,
    update(dt) { horse.mixer.update(dt); },
    play(state) { horse.play(state); }
  };
}


