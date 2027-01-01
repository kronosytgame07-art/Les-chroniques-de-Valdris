import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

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

/**
 * Clones a static 3D GLB model, normalizes it cleanly to targetHeight (world meters),
 * grounds its base precisely at y = 0, and optionally tints its faction 'Main' material.
 */
export function cloneNormalizedModel(name, targetHeight = 4, opts = {}) {
  const gltf = cache.get(name);
  const wrapper = new THREE.Group();
  if (!gltf) return wrapper;

  const clone = gltf.scene.clone(true);
  if (opts.tintMainHex !== undefined && opts.tintMainHex !== null) {
    enhancePBRMaterials(clone, opts.tintMainHex, true);
  }
  const s = targetHeight / gltf.userData.rawHeight;
  clone.scale.setScalar(s);
  clone.position.y = -gltf.userData.rawMinY * s + (opts.yOffset || 0);
  if (opts.rotY) clone.rotation.y = opts.rotY;
  clone.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = opts.castShadow !== false;
      o.receiveShadow = opts.receiveShadow !== false;
    }
  });
  wrapper.add(clone);
  return wrapper;
}

/**
 * Clones a 3D building GLB and fits it strictly inside a rectangular grid footprint
 * (maxWidth x maxDepth meters) while capping maxHeight — guarantees ZERO overhang
 * onto neighboring cells or fortress walls!
 */
export function cloneFittedToFootprint(name, maxWidth, maxDepth, maxHeight, opts = {}) {
  const gltf = cache.get(name);
  const wrapper = new THREE.Group();
  if (!gltf) return wrapper;

  const clone = gltf.scene.clone(true);
  if (opts.tintMainHex !== undefined && opts.tintMainHex !== null) {
    enhancePBRMaterials(clone, opts.tintMainHex, true);
  }
  const rs = gltf.userData.rawSize;
  const rx = Math.max(0.001, rs.x);
  const ry = Math.max(0.001, rs.y);
  const rz = Math.max(0.001, rs.z);
  const s = Math.min(maxWidth / rx, maxDepth / rz, maxHeight / ry);
  clone.scale.setScalar(s);

  // Measure scaled bounds to center precisely on X/Z and ground precisely on Y=0
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  box.getCenter(center);
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= box.min.y;
  if (opts.rotY) wrapper.rotation.y = opts.rotY;

  clone.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = opts.castShadow !== false;
      o.receiveShadow = opts.receiveShadow !== false;
    }
  });
  wrapper.add(clone);
  return wrapper;
}

/**
 * Attaches a 3D weapon/shield GLB to a character bone socket (e.g. Fist.R, Fist.L)
 * compensating automatically for any parent bone/root scale.
 */
function attachWeaponToBone(root, boneName, weaponName, weaponLengthMeters, rotEuler, posOffset) {
  const wGltf = cache.get(weaponName);
  if (!wGltf) return;
  let bone = null;
  root.traverse((o) => {
    if (!bone && o.isBone && o.name === boneName) bone = o;
  });
  if (!bone) return;

  root.updateMatrixWorld(true);
  const boneWorldScale = new THREE.Vector3();
  bone.getWorldScale(boneWorldScale);
  const avgBoneScale = Math.max(0.001, (boneWorldScale.x + boneWorldScale.y + boneWorldScale.z) / 3);

  const wClone = wGltf.scene.clone(true);
  const desiredScale = (weaponLengthMeters / wGltf.userData.rawMaxDim) / avgBoneScale;
  wClone.scale.setScalar(desiredScale);
  if (rotEuler) wClone.rotation.set(rotEuler[0], rotEuler[1], rotEuler[2]);
  if (posOffset) wClone.position.set(posOffset[0] / avgBoneScale, posOffset[1] / avgBoneScale, posOffset[2] / avgBoneScale);
  wClone.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  bone.add(wClone);
}

const CONTACT_SHADOW_GEO = new THREE.CircleGeometry(0.95, 14);
CONTACT_SHADOW_GEO.rotateX(-Math.PI / 2);
const CONTACT_SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: 0x060b10, transparent: true, opacity: 0.36, depthWrite: false
});

/**
 * Instantiates a rigged & animated 3D humanoid/creature unit normalized to targetHeight,
 * optionally equipping real 3D weapons/shields on its Fist.R / Fist.L bones.
 */
export function createAnimatedUnit(name, targetHeight = 2.8, opts = {}) {
  const gltf = cache.get(name);
  const group = new THREE.Group();
  if (!gltf) {
    return { group, mixer: null, actions: {}, play: () => {}, currentName: '' };
  }

  const root = SkeletonUtils.clone(gltf.scene);
  if (opts.tintMainHex !== undefined && opts.tintMainHex !== null) {
    enhancePBRMaterials(root, opts.tintMainHex, true);
  }
  const s = targetHeight / gltf.userData.rawHeight;
  root.scale.setScalar(s);
  root.position.y = -gltf.userData.rawMinY * s;
  const doShadow = opts.castShadow === true;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = doShadow;
      o.receiveShadow = false;
      o.frustumCulled = false;
    }
  });
  group.add(root);

  if (opts.contactShadow !== false) {
    const disc = new THREE.Mesh(CONTACT_SHADOW_GEO, CONTACT_SHADOW_MAT);
    disc.position.y = 0.08;
    disc.scale.setScalar(Math.max(0.85, targetHeight * 0.36));
    group.add(disc);
  }

  // Equip real 3D weapons/shields onto hand sockets
  if (opts.rightWeapon) {
    const rw = opts.rightWeapon;
    attachWeaponToBone(root, 'Fist.R', rw.model, rw.length || 1.25, rw.rot || [Math.PI * 0.5, 0, 0], rw.pos || [0, 0.08, 0.06]);
  }
  if (opts.leftWeapon) {
    const lw = opts.leftWeapon;
    attachWeaponToBone(root, 'Fist.L', lw.model, lw.length || 0.95, lw.rot || [0, Math.PI * 0.5, 0], lw.pos || [0, 0.04, 0.08]);
  }

  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  (gltf.animations || []).forEach((clip) => {
    actions[clip.name] = mixer.clipAction(clip);
  });

  const rig = {
    group,
    root,
    mixer,
    actions,
    currentAction: null,
    currentName: '',

    play(candidates, playOpts = {}) {
      const list = Array.isArray(candidates) ? candidates : [candidates];
      let chosenName = null;
      for (const c of list) {
        if (actions[c]) { chosenName = c; break; }
        const found = Object.keys(actions).find((k) => k.toLowerCase().includes(c.toLowerCase()));
        if (found) { chosenName = found; break; }
      }
      if (!chosenName) return;
      if (this.currentName === chosenName && !playOpts.force) return;

      const next = actions[chosenName];
      const fade = playOpts.fade ?? 0.16;
      next.reset();
      next.setLoop(playOpts.loop === false ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      next.clampWhenFinished = !!playOpts.clamp;
      next.timeScale = playOpts.speed ?? 1.0;
      if (playOpts.randomPhase && playOpts.loop !== false) {
        next.time = Math.random() * (next.getClip().duration || 1);
      }
      if (this.currentAction && this.currentAction !== next) {
        next.play();
        this.currentAction.crossFadeTo(next, fade, false);
      } else {
        next.play();
      }
      this.currentAction = next;
      this.currentName = chosenName;
    }
  };

  rig.play(['Idle', 'Walk'], { fade: 0.01, randomPhase: true });
  return rig;
}

/**
 * Instantiates a 3D Mounted Cavalry unit: animated warhorse (Gallop/Idle/Attack/Death)
 * with an armored knight rider holding a spear/sword mounted cleanly in the saddle!
 */
export function createCavalryUnit(riderName, horseName, horseHeight = 2.9, opts = {}) {
  const group = new THREE.Group();
  const horse = createAnimatedUnit(horseName, horseHeight, {});
  const rider = createAnimatedUnit(riderName, horseHeight * 0.92, {
    tintMainHex: opts.tintMainHex,
    contactShadow: false,
    rightWeapon: opts.rightWeapon || { model: 'wpn_spear', length: 3.1, rot: [Math.PI * 0.36, 0, 0], pos: [0, 0.08, 0.05] },
    leftWeapon: opts.leftWeapon || { model: 'wpn_shield_gold', length: 1.2, rot: [0, Math.PI * 0.5, 0], pos: [0.05, 0.06, 0.08] }
  });

  // Mount rider onto horse saddle height
  rider.group.position.set(0, horseHeight * 0.56, -0.08);
  group.add(horse.group);
  group.add(rider.group);

  const cavRig = {
    group,
    horse,
    rider,
    isCavalry: true,
    update(dt) {
      if (horse.mixer) horse.mixer.update(dt);
      if (rider.mixer) rider.mixer.update(dt);
    },
    play(state, playOpts = {}) {
      if (state === 'run' || state === 'walk') {
        horse.play(['Gallop', 'Walk'], { fade: 0.14, speed: state === 'run' ? 1.15 : 0.85, randomPhase: playOpts.randomPhase });
        rider.play(['SitDown', 'Idle'], { fade: 0.14, speed: 0.5 });
      } else if (state === 'attack') {
        horse.play(['Attack_Headbutt', 'Idle'], { loop: false, fade: 0.1, force: true });
        rider.play(['SwordSlash', 'Punch'], { loop: false, fade: 0.08, speed: 1.2, force: true });
      } else if (state === 'death') {
        horse.play(['Death'], { loop: false, clamp: true, fade: 0.12, force: true });
        rider.play(['Death'], { loop: false, clamp: true, fade: 0.12, force: true });
      } else {
        horse.play(['Idle'], { fade: 0.18, randomPhase: playOpts.randomPhase });
        rider.play(['SitDown', 'Idle'], { fade: 0.18 });
      }
    }
  };
  cavRig.play('idle', { randomPhase: true });
  return cavRig;
}

/**
 * Instantiates a 3D Horse-Drawn Merchant Caravan (animated white horse pulling a 3D wooden wagon)
 * for live Caravan Escort defense events!
 */
export function createCaravanRig() {
  const group = new THREE.Group();
  const horse = createAnimatedUnit('horse_white', 2.9, {});
  horse.group.position.set(0, 0, 2.2);
  group.add(horse.group);

  const cart = cloneNormalizedModel('event_cart', 2.4, { castShadow: false });
  cart.position.set(0, 0, -1.1);
  group.add(cart);

  // Glowing royal gold treasure cargo chest on the cart
  const chest = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.85, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xf0be4a, metalness: 0.55, roughness: 0.28, emissive: 0x5c3c06, emissiveIntensity: 0.35 })
  );
  chest.position.set(0, 1.25, -1.1);
  group.add(chest);

  return {
    group,
    horse,
    update(dt) {
      if (horse.mixer) horse.mixer.update(dt);
    },
    play(state) {
      if (state === 'walk') horse.play(['Walk', 'Gallop'], { fade: 0.16, speed: 0.9 });
      else if (state === 'death') horse.play(['Death'], { loop: false, clamp: true, fade: 0.12, force: true });
      else horse.play(['Idle'], { fade: 0.18 });
    }
  };
}

