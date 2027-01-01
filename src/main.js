import * as THREE from 'three';
import { loadAllModels } from './models.js';
import { buildFantasyWorld, getTerrainHeight, getWalkableHeight, getRiverCenterX, getTributaryZ, isWaterAt, ABYSSAL_LAKE, SCENIC_LAKES, PLAYER_VILLAGES, KINGDOM_LOCATIONS, BIOMES, BRIDGES, WORLD_SIZE, WORLD_HALF } from './world.js';
import { VFXManager } from './vfx.js';
import { Army } from './armies.js';
import { VillageManager, BUILDING_CATALOG } from './village.js';
import { WorldEventsManager } from './events.js';
import { PROLOGUE_DATA, LORE_CHAPTERS, TUTORIAL_STEPS } from './lore.js';
import { CommanderSystem } from './commanders.js';
import { openCommanderHub } from './commander_ui.js';
import { SERVERS, VILLAGE_SKINS, PROFILE_AVATARS, loadMetaSave, persistMetaSave } from './meta.js';
import { playSfx, setSfxEnabled, isSfxEnabled } from './sfx.js';

const META = loadMetaSave();

/* ============================================================================
 * 1. KINGDOM STATE (STARTS FROM ZERO!), TUTORIAL & SIMULATED ONLINE AI LORDS
 * ========================================================================== */
const STATE = {
  viewMode: 'world', // 'world' (Top-down World Map) | 'village' (3D Interactive Village Plan)
  resources: { food: 550, wood: 550, gold: 400, mana: 200, gems: META.gems },
  sanctuaryOwner: 'neutral',
  sanctuaryProgress: 0,
  allianceTech: { boatUnlocked: false },
  time: 0,
  tutorialIdx: 0,
  tutorialSkipped: false,
  questIdx: 0,
  selectedBuilding: null,
  stats: {
    visitedVillage: 0,
    buildingsBuilt: 0,
    upgradesDone: 0,
    troopsTrained: 0,
    armiesDefeated: 0,
    gathered: 0,
    caravansStarted: 0,
    caravansCompleted: 0,
    mammothsSlain: 0,
    behemothsSlain: 0,
    dragonSlain: 0
  },
  aiLords: {
    rival1: {
      id: 'rival1', name: 'Baron Malakor', tag: '[DRK]', title: 'Seigneur de Fer · Désert d\'Or',
      color: 0xef5350, hex: '#ef5350', relation: 'hostile',
      power: 1900, home: { x: KINGDOM_LOCATIONS.rival1.x, z: KINGDOM_LOCATIONS.rival1.z },
      spawn: { x: KINGDOM_LOCATIONS.rival1.x - 20, z: KINGDOM_LOCATIONS.rival1.z - 10 },
      lastChat: -10, banterTimer: 20, reinforcementSpawned: false
    },
    rival2: {
      id: 'rival2', name: 'Dame Morwenna', tag: '[ARC]', title: 'Archimage d\'Aurelia · Toundra Enneigée',
      color: 0xf0a43c, hex: '#f0a43c', relation: 'neutral',
      power: 1900, home: { x: KINGDOM_LOCATIONS.rival2.x, z: KINGDOM_LOCATIONS.rival2.z },
      spawn: { x: KINGDOM_LOCATIONS.rival2.x + 20, z: KINGDOM_LOCATIONS.rival2.z + 12 },
      lastChat: -10, banterTimer: 26, reinforcementSpawned: false
    }
  },
  chat: {
    collapsed: true, channel: 'world', unread: 2,
    messages: [
      { chan: 'world', author: 'Lyra (Scribe)', color: '#4dd4f0', text: 'Bienvenue sur Valdris ! Explorez les 5 biomes et rebâtissez votre cité carrée en Forêt Émeraude.' },
      { chan: 'world', author: '[DRK] Baron Malakor', color: '#ef5350', text: `Un survivant en Forêt Émeraude ? Bâtis vite tes murailles, mes légions tiennent le Désert d'Or [X:${KINGDOM_LOCATIONS.rival1.x}, Z:${KINGDOM_LOCATIONS.rival1.z}] !` },
      { chan: 'world', author: '[ARC] Dame Morwenna', color: '#f0a43c', text: 'Courage Seigneur ! Écris « alliance » quand tu seras prêt à chasser les 5 Béhémoths de Valdris !' }
    ]
  }
};

const QUESTS = [
  { chapter: 'CHAPITRE I', title: 'Vaincre 2 Armées Barbares sur la carte 3D', target: 2, getVal: () => STATE.stats.armiesDefeated, reward: { food: 500, wood: 500, gold: 450, gems: 60 } },
  { chapter: 'CHAPITRE II', title: 'Escorter une Caravane Marchande jusqu\'à Aurelia', target: 1, getVal: () => STATE.stats.caravansCompleted, reward: { food: 700, wood: 700, gold: 900, gems: 120 } },
  { chapter: 'CHAPITRE III', title: 'Chasser la Harde de Mammouths Géants [X:-104, Z:-112]', target: 1, getVal: () => STATE.stats.mammothsSlain, reward: { food: 1000, wood: 800, gold: 1000, gems: 150 } },
  { chapter: 'CHAPITRE IV', title: `Capturer le Sanctuaire de l'Aube [X:${KINGDOM_LOCATIONS.sanctuary.x}, Z:${KINGDOM_LOCATIONS.sanctuary.z}]`, target: 1, getVal: () => STATE.sanctuaryOwner === 'player' ? 1 : 0, reward: { food: 900, wood: 900, gold: 900, gems: 140 } },
  { chapter: 'CHAPITRE V', title: `Vaincre Ignis, le Dragon des Cendres [X:${KINGDOM_LOCATIONS.volcano.x}, Z:${KINGDOM_LOCATIONS.volcano.z}]`, target: 1, getVal: () => STATE.stats.dragonSlain, reward: { food: 1800, wood: 1800, gold: 1800, gems: 350 } }
];

/* ============================================================================
 * 2. THREE.JS TOP-DOWN MOBILE CAMERA & RENDERER
 * ========================================================================== */
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 760);

// Closer Clash of Clans isometric camera angle!
const CAM = {
  yaw: 0.28,
  targetYaw: 0.28,
  pitch: 0.85,
  targetPitch: 0.85,
  dist: 27,
  targetDist: 27,
  target: new THREE.Vector3(KINGDOM_LOCATIONS.player.x + 8, 1.5, KINGDOM_LOCATIONS.player.z + 1),
  freePan: new THREE.Vector3(KINGDOM_LOCATIONS.player.x + 8, 1.5, KINGDOM_LOCATIONS.player.z + 1),
  dragging: false, dragMoved: false, lastX: 0, lastY: 0,
  pinchDist: 0
};

const vfx = new VFXManager(scene);
const keys = {};
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const tagsLayer = document.getElementById('world-tags');
const dmgLayer = document.getElementById('damage-layer');

let world = null;
let village = null;
let eventsMgr = null;
const cmdSys = new CommanderSystem();

const allArmies = [];
const playerArmies = [];  // unlocked player legions currently deployed
const aiArmies = [];
const enemyArmies = [];
const behemoths = [];
let selectedArmies = [];

// Legion definitions: Only Infantry starts unlocked (Start from Zero!)
const LEGION_SLOTS = [
  {
    id: 'legion_inf', key: '1', unlocked: true, unlockHint: 'Débloquée', cmdId: 'aldric',
    name: 'Infanterie', commanderName: 'Aldric 1★',
    faction: 'player', unitType: 'infantry', badge: '🛡', color: 0x3ea6ff, hex: '#3ea6ff', tintHex: 0x2574d8,
    startTroops: 1500, maxTroops: 4000, atkPerSec: 680, range: 3.0, speed: 8.6, ultName: 'Égide Solaire',
    x: KINGDOM_LOCATIONS.player.x + 20, z: KINGDOM_LOCATIONS.player.z - 2, yaw: Math.PI * 0.45
  },
  {
    id: 'legion_arc', key: '2', unlocked: false, unlockHint: 'Bâtir Champ de Tir', cmdId: 'sylvara',
    name: 'Archers', commanderName: 'Sylvara 1★',
    faction: 'player', unitType: 'archers', badge: '🏹', color: 0x43cc7e, hex: '#43cc7e', tintHex: 0x2e9e5c,
    startTroops: 2500, maxTroops: 5000, atkPerSec: 860, range: 13.5, speed: 9.2, ultName: 'Pluie de Flèches',
    x: KINGDOM_LOCATIONS.player.x + 17, z: KINGDOM_LOCATIONS.player.z + 6, yaw: Math.PI * 0.40
  },
  {
    id: 'legion_cav', key: '3', unlocked: false, unlockHint: 'Bâtir Écuries', cmdId: 'valkor',
    name: 'Cavalerie', commanderName: 'Valkor 1★',
    faction: 'player', unitType: 'cavalry', badge: '🐎', color: 0x4dd4f0, hex: '#4dd4f0', tintHex: 0x1e88c7,
    startTroops: 2500, maxTroops: 5000, atkPerSec: 880, range: 3.5, speed: 12.8, ultName: 'Charge Foudroyante',
    x: KINGDOM_LOCATIONS.player.x + 19, z: KINGDOM_LOCATIONS.player.z - 12, yaw: Math.PI * 0.50
  }
];

function unlockPlayerLegion(slotId) {
  const slot = LEGION_SLOTS.find((s) => s.id === slotId);
  if (!slot) return null;
  const existing = playerArmies.find((a) => a.id === slotId);
  if (existing) return existing;

  slot.unlocked = true;
  if (slot.cmdId) cmdSys.unlockCommander(slot.cmdId, true);
  const bonusCap = (village ? village.getBonuses().capBonus : 0) + cmdSys.getLegionBonuses(slot.id).cap;
  const army = new Army(scene, vfx, tagsLayer, {
    ...slot,
    maxTroops: slot.maxTroops + bonusCap
  });
  army.troops = Math.min(army.maxTroops, slot.startTroops);
  army.hotkey = slot.key;
  playerArmies.push(army);
  allArmies.push(army);
  vfx.spawnRing(army.pos.x, army.pos.y, army.pos.z, slot.color, 5.5, 0.75);
  syncLegionCapacities();
  legionCardsBound = false; // re-render legion cards with new unlocked army
  renderLegionPanel();
  return army;
}

/* ============================================================================
 * 3. POPULATE WORLD ARMIES, VILLAGE (START FROM ZERO) & 5 BIOME BEHEMOTHS
 * ========================================================================== */
function initWorldEntities() {
  // 1. Start from ZERO: Square 8x8 Village with ONLY Citadel Niv.1!
  village = new VillageManager(scene, vfx, tagsLayer);
  STATE.selectedBuilding = village.citadel;

  // 2. Start from ZERO: Only Légion I (1 500 starting Infantry) is deployed initially!
  const starter = unlockPlayerLegion('legion_inf');
  selectArmies([starter], false);

  // 3. Simulated Online AI Lords' 3D Armies (Exact same start: 1 500 troops!)
  const mLrd = STATE.aiLords.rival1;
  const malakorArmy = new Army(scene, vfx, tagsLayer, {
    id: 'ai_malakor_1', name: '[DRK] Légion de Fer', commanderName: mLrd.name,
    faction: 'rival1', lordId: 'rival1', unitType: 'infantry', badge: '⚔',
    cmdModel: 'hero_malakor', cmdWeapon: 'wpn_axe', soldierModel: 'unit_infantry', soldierWeapon: 'wpn_axe',
    color: 0xef5350, hex: '#ef5350', tintHex: 0xb91c1c,
    maxTroops: 4000, atkPerSec: 680, range: 3.0, speed: 8.6, ultName: 'Fureur de Fer',
    x: mLrd.spawn.x, z: mLrd.spawn.z, yaw: -Math.PI * 0.5
  });
  malakorArmy.troops = 1500;
  aiArmies.push(malakorArmy); allArmies.push(malakorArmy);

  const wLrd = STATE.aiLords.rival2;
  const morwennaArmy = new Army(scene, vfx, tagsLayer, {
    id: 'ai_morwenna_1', name: '[ARC] Légion Arcanique', commanderName: wLrd.name,
    faction: 'rival2', lordId: 'rival2', unitType: 'mages', badge: '✦',
    cmdModel: 'hero_morwenna',
    color: 0xf0a43c, hex: '#f0a43c', tintHex: 0xd99b26,
    maxTroops: 4000, atkPerSec: 680, range: 12.5, speed: 8.6, ultName: 'Comète d\'Aurelia',
    x: wLrd.spawn.x, z: wLrd.spawn.z, yaw: Math.PI * 0.35
  });
  morwennaArmy.troops = 1500;
  aiArmies.push(morwennaArmy); allArmies.push(morwennaArmy);

  // 4. Roaming Barbarian Hordes + Sanctuary Guard + 5 Land Biome Behemoths + 1 Aquatic Behemoth
  const eDefs = [
    { id: 'barb_1', name: 'Horde Barbare Niv.1', commanderName: 'Chef Pillard', faction: 'barbarian', unitType: 'barbarians', badge: '⚔', color: 0xe57373, hex: '#ef5350', maxTroops: 2400, atkPerSec: 210, range: 3.0, speed: 6.2, x: -100, z: 112 },
    { id: 'barb_2', name: 'Horde du Désert Niv.2', commanderName: 'Chef Pillard', faction: 'barbarian', unitType: 'barbarians', badge: '⚔', color: 0xe57373, hex: '#ef5350', maxTroops: 5200, atkPerSec: 390, range: 3.0, speed: 6.4, x: 96, z: 84 },
    { id: 'barb_3', name: 'Raiders Boréaux Niv.2', commanderName: 'Chef Pillard', faction: 'barbarian', unitType: 'barbarians', badge: '⚔', color: 0xe57373, hex: '#ef5350', maxTroops: 5800, atkPerSec: 420, range: 3.0, speed: 6.4, x: -88, z: -92 },
    { id: 'barb_4', name: 'Pillards Cendrés Niv.3', commanderName: 'Chef Pillard', faction: 'barbarian', unitType: 'barbarians', badge: '⚔', color: 0xe57373, hex: '#ef5350', maxTroops: 7500, atkPerSec: 500, range: 3.0, speed: 6.6, x: 88, z: -80 },
    { id: 'sanc_guard', name: 'Garnison du Sanctuaire', commanderName: 'Gardien Doré', faction: 'barbarian', unitType: 'infantry', badge: '⚜', color: 0xf7da88, hex: '#f7da88', tintHex: 0xc99a2e, maxTroops: 10500, atkPerSec: 600, range: 3.2, speed: 6.4, x: KINGDOM_LOCATIONS.sanctuary.x, z: KINGDOM_LOCATIONS.sanctuary.z + 6 },

    // Biome Behemoth 1: Forêt Émeraude (Easy - opens in 10s)
    {
      id: 'beh_forest', name: 'Goliath Sylvestre', commanderName: 'Goliath Sylvestre',
      faction: 'boss', unitType: 'behemoth_forest', isBehemoth: true, biomeId: 'forest', biomeName: 'Forêt Émeraude',
      difficulty: '★ Facile', arenaOpenTimer: 10,
      respawnDelay: 45, rewards: { wood: 900, food: 700, gems: 100, tomes: 2 },
      badge: '🌳', color: 0x4caf50, hex: '#4caf50', maxTroops: 14000, atkPerSec: 560, range: 4.5, speed: 5.0, x: -116, z: 92
    },
    // Biome Behemoth 2: Marais Putrides (Normal - opens in 20s)
    {
      id: 'beh_swamp', name: 'Ombre-Aile des Marais', commanderName: 'Ombre-Aile',
      faction: 'boss', unitType: 'behemoth_swamp', isBehemoth: true, biomeId: 'swamp', biomeName: 'Marais Putrides',
      difficulty: '★★ Normal', arenaOpenTimer: 20,
      respawnDelay: 45, rewards: { mana: 1000, gold: 900, gems: 130, starMedals: 2 },
      badge: '🦇', color: 0xa855f7, hex: '#a855f7', maxTroops: 19000, atkPerSec: 700, range: 5.0, speed: 5.6, x: -16, z: 32
    },
    // Biome Behemoth 3: Désert d'Or (Hard - opens in 30s)
    {
      id: 'beh_desert', name: 'Colosse des Sables', commanderName: 'Colosse des Sables',
      faction: 'boss', unitType: 'behemoth_desert', isBehemoth: true, biomeId: 'desert', biomeName: 'Désert d\'Or',
      difficulty: '★★★ Difficile', arenaOpenTimer: 30,
      respawnDelay: 45, rewards: { gold: 1200, food: 800, gems: 140, goldKeys: 1 },
      badge: '🏜', color: 0xf59e0b, hex: '#f59e0b', maxTroops: 22000, atkPerSec: 780, range: 4.8, speed: 5.2, x: 116, z: 96
    },
    // Aquatic Behemoth: Lac Abyssal (Hard + Requires Alliance Boat Tech! - opens in 35s)
    {
      id: 'beh_aquatic', name: 'Léviathan des Profondeurs', commanderName: 'Léviathan',
      faction: 'boss', unitType: 'behemoth_aquatic', isBehemoth: true, isAquatic: true, biomeId: 'water', biomeName: 'Lac Abyssal (Eau)',
      difficulty: '★★★ Difficile ⛵', arenaOpenTimer: 35,
      respawnDelay: 50, rewards: { mana: 1300, gold: 1100, gems: 160, goldKeys: 1, starMedals: 2 },
      badge: '🐋', color: 0x0ea5e9, hex: '#0ea5e9', maxTroops: 24000, atkPerSec: 840, range: 5.5, speed: 5.4,
      x: ABYSSAL_LAKE.x, z: ABYSSAL_LAKE.z
    },
    // Biome Behemoth 5: Terres Volcaniques (Mythic - opens in 60s)
    {
      id: 'boss_ignis', name: 'Ignis, Dragon des Cendres', commanderName: 'Ignis',
      faction: 'boss', unitType: 'boss', isBehemoth: true, biomeId: 'volcano', biomeName: 'Terres Volcaniques',
      difficulty: '★★★★★ Mythique', arenaOpenTimer: 60,
      respawnDelay: 60, rewards: { gold: 2000, mana: 1500, gems: 250, goldKeys: 2, sculptures: 5 },
      badge: '🐉', color: 0xff5722, hex: '#ff6d3a', maxTroops: 38000, atkPerSec: 1100, range: 5.5, speed: 5.2,
      x: KINGDOM_LOCATIONS.volcano.x, z: KINGDOM_LOCATIONS.volcano.z
    }
  ];
  eDefs.forEach((d) => {
    const a = new Army(scene, vfx, tagsLayer, d);
    enemyArmies.push(a); allArmies.push(a);
    if (a.isBehemoth) behemoths.push(a);
  });

  // 5. Live 3D World Events Manager (Mammoth Hunt + Merchant Caravan Escort!)
  eventsMgr = new WorldEventsManager(scene, vfx, tagsLayer, allArmies, enemyArmies, {
    onEventAnnounce(msg) {
      pushChat('world', 'Événement 3D', '#f7da88', msg);
    },
    onCaravanStart() {
      STATE.stats.caravansStarted++;
      showToast('🐎 Caravane Royale en départ ! Envoyez vos armées l\'escorter contre les embuscades !', 'good');
      pushChat('world', 'Route d\'Or', '#f7da88', 'ÉVÉNEMENT : Caravane Royale partie de Valdris vers Aurelia ! Escortez-la !');
      aiReply('rival2', 'J\'attends votre Caravane aux portes d\'Aurelia ! Attention aux pillards en chemin !', 'world', true);
      checkTutorialProgress();
    },
    onCaravanAmbush(waveNum, raider) {
      showToast(`⚠ EMBUSCADE VAGUE ${waveNum} ! Des pillards attaquent la Caravane !`, 'warn');
      aiReply('rival1', `Hahaha ! Les pillards fondent sur ta caravane en [X:${Math.round(raider.pos.x)}, Z:${Math.round(raider.pos.z)}] !`, 'world', true);
      // Auto-assist if player has idle army close to the caravan!
      playerArmies.forEach((p) => {
        if (p.alive && !p.attackTarget && p.pos.distanceTo(raider.pos) < 18) p.orderAttack(raider);
      });
    },
    onCaravanSuccess() {
      STATE.stats.caravansCompleted++;
      STATE.resources.gold += 1500; STATE.resources.food += 800; STATE.resources.gems += 150;
      cmdSys.inventory.goldKeys += 2; cmdSys.inventory.starMedals += 3; cmdSys.inventory.sculptures += 5;
      showToast('🎉 CARAVANE ESCORTÉE ! +1 500 Or · +2 Clés d\'Or · +3⭐ · +5 Sculptures !', 'good');
      pushChat('world', 'Route d\'Or', '#43cc7e', 'SUCCÈS ! Valdris a protégé la Caravane Royale jusqu\'à Aurelia !');
      aiReply('rival2', 'Merci Seigneur ! Vos légions ont sauvé le convoi marchand !', 'world', true);
      updateQuestsUI();
    },
    onCaravanFailed() {
      showToast('La Caravane a été pillée… Relancez l\'événement depuis « Événements » avec plus d\'escorte !', 'warn');
      pushChat('log', 'Caravane', '#ef5350', 'La Caravane Royale a été détruite par les pillards.');
    }
  });

  // Spawn the Giant 3D Woolly Mammoth Herd right on the Northern Tundra Plains!
  const mam = eventsMgr.spawnMammothHunt(false);
  if (mam && !behemoths.includes(mam)) behemoths.push(mam);
}

/* ============================================================================
 * 4. VIEW SWITCHING: WORLD MAP <-> SQUARE 8×8 INTERACTIVE 3D VILLAGE PLAN
 * ========================================================================== */
function setViewMode(mode) {
  STATE.viewMode = mode;
  const inVillage = mode === 'village';

  document.getElementById('ui-mode-pill').textContent = inVillage ? 'VILLAGE' : 'CARTE';
  document.getElementById('ui-mode-pill').classList.toggle('village', inVillage);
  document.getElementById('vob-icon').innerHTML = inVillage
    ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff7d6" stroke-width="2"><circle cx="12" cy="12" r="9" fill="#0284c7"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>'
    : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff7d6" stroke-width="2" stroke-linejoin="round"><path d="M4 20V9l4-3 4 3 4-3 4 3v11H4z" fill="#2563eb"/><rect x="10" y="14" width="4" height="6" fill="#fbbf24"/></svg>';
  document.getElementById('vob-lbl').textContent = inVillage ? 'Carte' : 'Village';
  document.getElementById('btn-village-toggle').classList.toggle('in-village', inVillage);

  document.getElementById('world-action-bar').style.display = inVillage ? 'none' : 'flex';
  document.getElementById('village-action-bar').style.display = inVillage ? 'flex' : 'none';
  document.getElementById('placement-bar').style.display = 'none';
  document.getElementById('legion-panel').style.display = inVillage ? 'none' : 'flex';

  village.setVillageMode(inVillage, onVillageBuildingSelected);
  if (world && world.setVillageMode) world.setVillageMode(inVillage);

  if (inVillage) {
    STATE.stats.visitedVillage++;
    CAM.freePan.set(KINGDOM_LOCATIONS.player.x, 1.6, KINGDOM_LOCATIONS.player.z);
    CAM.targetYaw = 0;      // Perfectly square-aligned top-down blueprint angle!
    CAM.targetPitch = 1.04; // Clear closer view of the entire 8×8 grid + connected square walls
    CAM.targetDist = 24;
    onVillageBuildingSelected(STATE.selectedBuilding || village.citadel);
    checkTutorialProgress();
  } else {
    CAM.targetYaw = 0.785;
    CAM.targetPitch = 0.88; // Closer Clash of Clans isometric world angle!
    CAM.targetDist = 24;
    if (playerArmies[0]) {
      CAM.freePan.set(playerArmies[0].pos.x, 1.5, playerArmies[0].pos.z);
    }
  }
}

function onVillageBuildingSelected(bld) {
  if (!bld) return;
  STATE.selectedBuilding = bld;
  const cost = village.getUpgradeCost(bld);
  document.getElementById('vh-bld-title').textContent =
    `${bld.icon} ${bld.name} · Niv.${bld.lvl}/${bld.maxLvl} (${bld.wCells}×${bld.dCells} · C${bld.col + 1},L${bld.row + 1})`;
  document.getElementById('vh-bld-desc').textContent = bld.lvl >= bld.maxLvl
    ? `${bld.desc} (Niveau maximum atteint !)`
    : `${bld.desc} · Amélioration : ${cost.food} Nourr., ${cost.wood} Bois, ${cost.gold} Or`;

  const upBtn = document.getElementById('vact-upgrade');
  upBtn.disabled = bld.lvl >= bld.maxLvl;
  upBtn.textContent = bld.lvl >= bld.maxLvl ? '✓ Max' : `⬆ Améliorer Niv.${bld.lvl + 1}`;
}

function updatePlacementUI() {
  const pl = village ? village.placement : null;
  const bar = document.getElementById('placement-bar');
  const vBar = document.getElementById('village-action-bar');

  if (!pl) {
    bar.style.display = 'none';
    if (STATE.viewMode === 'village') vBar.style.display = 'flex';
    return;
  }

  vBar.style.display = 'none';
  bar.style.display = 'flex';

  const actionLbl = pl.mode === 'move' ? 'Déplacement 3D' : 'Placement 3D';
  document.getElementById('pl-title').textContent =
    `📍 ${actionLbl} : ${pl.spec.icon} ${pl.spec.name} (${pl.spec.wCells}×${pl.spec.dCells} cases) — [C${pl.col + 1}, L${pl.row + 1}]`;

  const statusEl = document.getElementById('pl-status');
  if (pl.valid) {
    statusEl.textContent = '✓ Emplacement libre sur la grille 8×8 ! Touchez une autre case (ou glissez le bâtiment) ou confirmez.';
    statusEl.style.color = '#7ae8a5';
  } else {
    statusEl.textContent = '⚠ Case occupée — touchez une zone libre sur la grille 8×8 !';
    statusEl.style.color = '#ff8a80';
  }

  const confirmBtn = document.getElementById('pl-confirm');
  confirmBtn.disabled = !pl.valid;
  confirmBtn.textContent = pl.mode === 'move' ? '✓ Déplacer ici' : '✓ Poser ici';
}

function beginBuildPlacement(catalogKey, preferredCell = null) {
  const spec = BUILDING_CATALOG[catalogKey];
  if (!spec) return;
  if (STATE.resources.food < spec.cost.food || STATE.resources.wood < spec.cost.wood || STATE.resources.gold < spec.cost.gold) {
    showToast(`Ressources insuffisantes (${spec.cost.food} Nourr., ${spec.cost.wood} Bois, ${spec.cost.gold} Or)`, 'warn');
    return;
  }
  if (STATE.viewMode !== 'village') setViewMode('village');

  const pl = village.startBuildPlacement(catalogKey);
  if (!pl) {
    showToast(`Plus aucune zone libre de ${spec.wCells}×${spec.dCells} cases sur la grille 8×8 ! Déplacez un bâtiment pour libérer de la place.`, 'warn');
    return;
  }
  if (preferredCell) {
    const c = Math.min(preferredCell.col, 8 - spec.wCells);
    const r = Math.min(preferredCell.row, 8 - spec.dCells);
    if (village.canPlaceAt(c, r, spec.wCells, spec.dCells)) {
      village.updatePlacementCell(c, r);
    }
  }
  closeModal();
  updatePlacementUI();
  showToast(`📍 Choisissez votre case (${spec.wCells}×${spec.dCells}) sur la grille 8×8 puis cliquez « ✓ Poser ici » !`, 'good');
}

function beginMovePlacement(bld) {
  if (!bld) return;
  if (STATE.viewMode !== 'village') setViewMode('village');
  village.startMovePlacement(bld);
  updatePlacementUI();
  showToast(`✥ Touchez une nouvelle case sur la grille 8×8 pour déplacer ${bld.name}.`, 'good');
}

function finishPlacementConfirm() {
  const pl = village ? village.placement : null;
  if (!pl || !pl.valid) return;

  if (pl.mode === 'build') {
    const spec = pl.spec;
    if (STATE.resources.food < spec.cost.food || STATE.resources.wood < spec.cost.wood || STATE.resources.gold < spec.cost.gold) {
      showToast('Ressources insuffisantes pour construire ce bâtiment.', 'warn');
      return;
    }
    STATE.resources.food -= spec.cost.food;
    STATE.resources.wood -= spec.cost.wood;
    STATE.resources.gold -= spec.cost.gold;

    const built = village.confirmPlacement();
    if (built) {
      STATE.stats.buildingsBuilt++;
      onVillageBuildingSelected(built);
      syncLegionCapacities();
      showToast(`${spec.icon} ${spec.name} (${spec.wCells}×${spec.dCells}) bâti en [C${built.col + 1}, L${built.row + 1}] !`, 'good');

      // Unlock Archers or Cavalry Legion when Archery Range / Stables is built!
      if (spec.unlocksLegion) {
        const newL = unlockPlayerLegion(spec.unlocksLegion);
        if (newL) {
          showToast(`🎉 NOUVELLE ARMÉE DÉBLOQUÉE : ${newL.name} (${newL.troops.toLocaleString('fr-FR')} troupes 3D) !`, 'good');
          pushChat('world', 'Valdris', '#43cc7e', `Votre royaume vient de lever sa nouvelle armée : ${newL.name} !`);
        }
      }
      checkTutorialProgress();
    }
  } else if (pl.mode === 'move') {
    const moved = village.confirmPlacement();
    if (moved) {
      onVillageBuildingSelected(moved);
      showToast(`✥ ${moved.name} déplacé en [C${moved.col + 1}, L${moved.row + 1}] !`, 'good');
    }
  }

  updatePlacementUI();
}

function openBuildCatalogModal(preferredCell = null) {
  const freeCells = village.getFreeCellCount();
  if (freeCells <= 0) {
    showToast('La grille 8×8 du village est pleine ! Améliorez ou déplacez vos bâtiments.', 'warn');
    return;
  }

  const cards = Object.values(BUILDING_CATALOG).map((spec) => {
    const canAfford = STATE.resources.food >= spec.cost.food && STATE.resources.wood >= spec.cost.wood && STATE.resources.gold >= spec.cost.gold;
    const hasSpace = !!village.findFirstFreeSpot(spec.wCells, spec.dCells);
    return `
      <div class="sub-card ${spec.unlocksLegion ? 'highlight' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px">
          <strong>${spec.icon} ${spec.name}</strong>
          <span class="cell-badge">${spec.wCells}×${spec.dCells} cases</span>
        </div>
        ${spec.unlocksLegion ? '<div style="font-size:10px; color:var(--green); font-weight:800">★ DÉBLOQUE UNE NOUVELLE LÉGION 3D</div>' : ''}
        <div style="font-size:11px; color:var(--text-muted)">${spec.desc}</div>
        <div style="font-size:11px; color:var(--gold-bright)">Coût : ${spec.cost.food} Nourr. · ${spec.cost.wood} Bois · ${spec.cost.gold} Or</div>
        <button class="btn btn-primary btn-do-build" data-type="${spec.type}" ${(canAfford && hasSpace) ? '' : 'disabled'}>
          ${!hasSpace ? 'Pas assez de cases' : '📍 Choisir l\'emplacement'}
        </button>
      </div>`;
  }).join('');

  const cellHint = preferredCell ? ` · Case [C${preferredCell.col + 1}, L${preferredCell.row + 1}]` : '';
  openModal(`Bâtir sur la Grille 8×8 (${freeCells}/64 cases libres${cellHint})`, `<div class="grid-2">${cards}</div>`);

  document.querySelectorAll('.btn-do-build').forEach((btn) => {
    btn.onclick = () => beginBuildPlacement(btn.dataset.type, preferredCell);
  });
}

function openTrainModal() {
  const rows = playerArmies.map((a) => {
    const canAfford = STATE.resources.food >= 160 && STATE.resources.gold >= 100 && a.troops < a.maxTroops;
    return `
      <div class="sub-card">
        <div style="display:flex; justify-content:space-between; align-items:center">
          <strong style="color:${a.hex}">${a.name} (${a.commanderName})</strong>
          <strong>${a.troops.toLocaleString('fr-FR')} / ${a.maxTroops.toLocaleString('fr-FR')}</strong>
        </div>
        <div style="font-size:11px; color:var(--text-muted)">Coût de formation : 160 Nourriture · 100 Or (+1 500 troupes)</div>
        <button class="btn btn-success btn-do-train" data-id="${a.id}" ${canAfford ? '' : 'disabled'}>
          ${a.troops >= a.maxTroops ? 'Capacité max atteinte (Améliorez Citadelle/Maisons)' : '⚔ Former +1 500 Troupes'}
        </button>
      </div>`;
  }).join('');

  const lockedHints = LEGION_SLOTS.filter((s) => !s.unlocked).map((s) => `
    <div class="sub-card" style="opacity:0.75; border-style:dashed">
      <strong>🔒 ${s.name} (${s.commanderName})</strong>
      <div style="font-size:11px; color:var(--text-muted)">Construisez « ${s.unlockHint} » dans votre Plan de Village 3D pour débloquer cette légion !</div>
    </div>`).join('');

  openModal('Formation des Armées (Caserne Royale)', `${rows}${lockedHints}`);
  document.querySelectorAll('.btn-do-train').forEach((btn) => {
    btn.onclick = () => {
      if (STATE.resources.food < 160 || STATE.resources.gold < 100) return;
      const a = playerArmies.find((x) => x.id === btn.dataset.id);
      if (!a || a.troops >= a.maxTroops) return;
      STATE.resources.food -= 160;
      STATE.resources.gold -= 100;
      a.healTroops(1500);
      STATE.stats.troopsTrained++;
      showToast(`⚔ +1 500 soldats formés dans ${a.name} !`, 'good');
      checkTutorialProgress();
      openTrainModal();
    };
  });
}

function syncLegionCapacities() {
  const b = village ? village.getBonuses() : { capBonus: 0 };
  playerArmies.forEach((a) => {
    const slot = LEGION_SLOTS.find((s) => s.id === a.id);
    const cb = cmdSys.getLegionBonuses(a.id);
    if (slot) a.maxTroops = slot.maxTroops + b.capBonus + cb.cap;
    const pair = cmdSys.assignments[a.id];
    if (pair) {
      const pri = cmdSys.get(pair.primary);
      const sec = pair.secondary ? cmdSys.get(pair.secondary) : null;
      if (pri) {
        a.commanderName = sec
          ? `${pri.name.split(' ')[0]} ${pri.stars}★ + ${sec.name.split(' ')[0]}`
          : `${pri.name.split(' ')[0]} ${pri.stars}★`;
        a.ultName = pri.skills[0].name;
      }
    }
  });
  legionCardsBound = false;
  renderLegionPanel();
}

/* ============================================================================
 * 5. LIVE EVENTS MODAL & LORE CODEX MODAL
 * ========================================================================== */
function openEventsModal() {
  const carActive = eventsMgr.caravan && eventsMgr.caravan.active;
  const boatOk = STATE.allianceTech.boatUnlocked;

  const behCards = behemoths.map((b) => {
    const arenaLocked = b.arenaOpenTimer > 0;
    const statusTxt = !b.alive
      ? `RÉAPPARAÎT DANS ${Math.max(1, Math.ceil(b.respawnTimer))}s`
      : arenaLocked
        ? `🔒 ARÈNE: ${Math.ceil(b.arenaOpenTimer)}s`
        : `${b.troops.toLocaleString('fr-FR')} PV [X:${Math.round(b.home.x)}, Z:${Math.round(b.home.z)}]`;
    const r = b.rewards || {};
    const rewParts = [];
    if (r.gold) rewParts.push(`+${r.gold} Or`);
    if (r.food) rewParts.push(`+${r.food} Nourr.`);
    if (r.wood) rewParts.push(`+${r.wood} Bois`);
    if (r.mana) rewParts.push(`+${r.mana} Mana`);
    if (r.gems) rewParts.push(`+${r.gems} Gemmes`);
    if (r.goldKeys) rewParts.push(`+${r.goldKeys} Clé(s)`);
    if (r.starMedals) rewParts.push(`+${r.starMedals}⭐`);
    if (r.sculptures) rewParts.push(`+${r.sculptures} Sculpt.`);

    const needsBoat = b.isAquatic && !boatOk;
    const canAtk = b.alive && !arenaLocked && !needsBoat;

    return `
      <div class="sub-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px">
          <strong>${b.tag.querySelector('.ab-badge').textContent} ${b.name} (${b.biomeName || 'Valdris'})</strong>
          <span style="font-size:10px; font-weight:800; color:${b.alive && !arenaLocked ? b.hex : 'var(--text-muted)'}">${statusTxt}</span>
        </div>
        <div style="font-size:11px; color:var(--cyan); font-weight:700">Difficulté : ${b.difficulty || '★★ Normal'} ${b.isAquatic ? '· ⛵ Technologie Bateau requise' : ''}</div>
        <div style="font-size:11px; color:var(--gold-bright)">Récompenses : ${rewParts.join(' · ')}</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap">
          <button class="btn btn-ghost btn-beh-go" data-id="${b.id}">📍 Observer</button>
          <button class="btn btn-primary btn-beh-atk" data-id="${b.id}" ${canAtk ? '' : 'disabled'}>
            ${!b.alive ? 'Vaincu' : arenaLocked ? `🔒 Arène (${Math.ceil(b.arenaOpenTimer)}s)` : needsBoat ? '⛵ Bateau requis' : '⚔ Attaquer'}
          </button>
        </div>
      </div>`;
  }).join('');

  openModal('🎪 Événements & 6 Béhémoths de Biomes', `
    <div class="sub-card ${boatOk ? '' : 'highlight'}">
      <div style="display:flex; justify-content:space-between; align-items:center">
        <strong>⛵ Technologie d'Alliance : Bateau</strong>
        <span style="font-size:10.5px; font-weight:800; color:${boatOk ? 'var(--green)' : 'var(--gold-bright)'}">${boatOk ? '✓ DÉBLOQUÉE' : '400 Bois · 300 Or'}</span>
      </div>
      <div style="font-size:11px; color:var(--text-muted)">Permet à vos armées de naviguer sur l'eau et d'affronter le Béhémoth Aquatique (Léviathan).</div>
      ${boatOk ? '' : '<button class="btn btn-success" id="ev-unlock-boat">⛵ Rechercher Bateau de l\'Alliance</button>'}
    </div>

    <div class="sub-card highlight">
      <div style="display:flex; justify-content:space-between; align-items:center">
        <strong>🐎 Escorte de Caravane Marchande (3D)</strong>
        <span style="font-size:10.5px; font-weight:800; color:${carActive ? 'var(--green)' : 'var(--gold-bright)'}">${carActive ? `EN COURS (${eventsMgr.caravan.progress}%)` : 'DISPONIBLE'}</span>
      </div>
      <div style="font-size:11.5px; color:var(--text-muted)">
        Un convoi royal tiré par cheval quitte Valdris vers Aurelia sur la Route d'Or. Repoussez 2 vagues d'embuscades barbares !
        <br/><strong style="color:var(--gold-bright)">Récompense : +1 500 Or · +800 Nourr. · +150 Gemmes</strong>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap">
        ${carActive
          ? '<button class="btn btn-primary" id="ev-go-caravan">Voir Caravane 3D</button><button class="btn btn-success" id="ev-escort-all">Escorter avec mes Armées</button>'
          : '<button class="btn btn-primary" id="ev-start-caravan">🐎 Lancer l\'Escorte Maintenant</button>'}
      </div>
    </div>
    ${behCards}
  `);

  const boatBtn = document.getElementById('ev-unlock-boat');
  if (boatBtn) boatBtn.onclick = () => {
    if (STATE.resources.wood < 400 || STATE.resources.gold < 300) {
      showToast('Ressources insuffisantes (400 Bois · 300 Or requis).', 'warn');
      return;
    }
    STATE.resources.wood -= 400; STATE.resources.gold -= 300;
    STATE.allianceTech.boatUnlocked = true;
    showToast('⛵ Technologie « Bateau de l\'Alliance » débloquée ! Vos armées peuvent naviguer !', 'good');
    pushChat('alliance', 'Alliance', '#43cc7e', 'Technologie « Bateau de l\'Alliance » recherchée ! L\'accès au Léviathan est ouvert.');
    openEventsModal();
  };

  const startCar = document.getElementById('ev-start-caravan');
  if (startCar) startCar.onclick = () => {
    setViewMode('world');
    const c = eventsMgr.startCaravanEscort();
    CAM.freePan.set(c.pos.x, 1.5, c.pos.z);
    CAM.targetDist = 32;
    playerArmies.forEach((a, i) => { if (a.alive) a.orderMove(c.pos.x + (i - 0.5) * 4, c.pos.z - 4); });
    closeModal();
  };
  const goCar = document.getElementById('ev-go-caravan');
  if (goCar) goCar.onclick = () => {
    setViewMode('world');
    if (eventsMgr.caravan) { CAM.freePan.set(eventsMgr.caravan.pos.x, 1.5, eventsMgr.caravan.pos.z); CAM.targetDist = 30; }
    closeModal();
  };
  const escAll = document.getElementById('ev-escort-all');
  if (escAll) escAll.onclick = () => {
    setViewMode('world');
    if (eventsMgr.caravan) {
      const c = eventsMgr.caravan;
      const raider = c.ambushers.find((r) => r.alive);
      playerArmies.forEach((a, i) => {
        if (!a.alive) return;
        if (raider) a.orderAttack(raider);
        else a.orderMove(c.pos.x + (i - 0.5) * 4, c.pos.z - 3);
      });
      CAM.freePan.set(c.pos.x, 1.5, c.pos.z);
      showToast('Vos Légions escortent la Caravane Royale !', 'good');
    }
    closeModal();
  };

  document.querySelectorAll('.btn-beh-go').forEach((btn) => {
    btn.onclick = () => {
      const b = behemoths.find((x) => x.id === btn.dataset.id);
      if (!b) return;
      setViewMode('world');
      CAM.freePan.set(b.home.x, 2.0, b.home.z);
      CAM.targetDist = 36;
      closeModal();
    };
  });
  document.querySelectorAll('.btn-beh-atk').forEach((btn) => {
    btn.onclick = () => {
      const b = behemoths.find((x) => x.id === btn.dataset.id);
      if (!b || !b.alive || !b.isArenaOpen) return;
      if (b.isAquatic && !STATE.allianceTech.boatUnlocked) return;
      setViewMode('world');
      selectArmies(playerArmies, false);
      playerArmies.forEach((a) => { if (a.alive) a.orderAttack(b); });
      aiArmies.filter((a) => a.alive && STATE.aiLords[a.lordId].relation === 'allied').forEach((a) => a.orderAttack(b));
      CAM.freePan.set(b.pos.x, 1.5, b.pos.z);
      CAM.targetDist = 34;
      showToast(`⚔ Assaut lancé sur ${b.name} (${b.biomeName}) !`, 'good');
      closeModal();
    };
  });
}

function openLoreModal() {
  const html = LORE_CHAPTERS.map((ch) => {
    const unlocked = ch.isUnlocked(STATE);
    return `
      <div class="sub-card ${unlocked ? 'highlight' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:center">
          <span style="font-size:10px; font-weight:900; color:var(--cyan); letter-spacing:0.6px">${ch.era}</span>
          <span style="font-size:10px; font-weight:800; color:${unlocked ? 'var(--green)' : 'var(--text-muted)'}">${unlocked ? '✓ DÉBLOQUÉ' : '🔒 VERROUILLÉ'}</span>
        </div>
        <strong style="color:var(--gold-bright); font-size:13.5px">${ch.title}</strong>
        <div style="font-size:12px; line-height:1.48; color:${unlocked ? '#dce5f0' : 'var(--text-muted)'}">
          ${unlocked ? ch.body : `Condition : ${ch.unlockedBy}`}
        </div>
      </div>`;
  }).join('');

  openModal('📖 Grimoire du Lore — Chroniques de Valdris', html);
}

/* ============================================================================
 * 6. START-FROM-ZERO INTERACTIVE TUTORIAL CONTROLLER
 * ========================================================================== */
function checkTutorialProgress() {
  if (STATE.tutorialSkipped || STATE.tutorialIdx >= TUTORIAL_STEPS.length) {
    document.getElementById('tutorial-card').style.display = 'none';
    document.getElementById('quest-banner').style.display = 'block';
    updateQuestsUI();
    return;
  }

  let advanced = false;
  while (STATE.tutorialIdx < TUTORIAL_STEPS.length && TUTORIAL_STEPS[STATE.tutorialIdx].isDone(STATE)) {
    const doneStep = TUTORIAL_STEPS[STATE.tutorialIdx];
    const r = doneStep.reward || {};
    STATE.resources.food += r.food || 0;
    STATE.resources.wood += r.wood || 0;
    STATE.resources.gold += r.gold || 0;
    STATE.resources.gems += r.gems || 0;
    showToast(`✓ Didacticiel ${doneStep.stepNum}/6 terminé ! +${r.food || 0} Nourr. / +${r.gold || 0} Or`, 'good');
    STATE.tutorialIdx++;
    advanced = true;
  }

  if (STATE.tutorialIdx >= TUTORIAL_STEPS.length) {
    document.getElementById('tutorial-card').style.display = 'none';
    document.getElementById('quest-banner').style.display = 'block';
    showToast('🎉 Didacticiel terminé ! Vous maîtrisez Valdris — forgez votre empire !', 'good');
    updateQuestsUI();
    return;
  }

  const cur = TUTORIAL_STEPS[STATE.tutorialIdx];
  document.getElementById('tutorial-card').style.display = 'block';
  document.getElementById('tut-step-badge').textContent = `DIDACTICIEL ${cur.stepNum}/${TUTORIAL_STEPS.length}`;
  document.getElementById('tut-speaker').textContent = cur.speaker;
  document.getElementById('tut-title').textContent = cur.title;
  document.getElementById('tut-text').textContent = cur.text;
  document.getElementById('btn-tut-action').textContent = cur.actionLabel;
  if (advanced) updateQuestsUI();
}

function handleTutorialAction() {
  const cur = TUTORIAL_STEPS[STATE.tutorialIdx];
  if (!cur) return;
  if (cur.actionKey === 'open_village') {
    setViewMode('village');
  } else if (cur.actionKey === 'open_build') {
    if (STATE.viewMode !== 'village') setViewMode('village');
    openBuildCatalogModal();
  } else if (cur.actionKey === 'focus_citadel') {
    if (STATE.viewMode !== 'village') setViewMode('village');
    onVillageBuildingSelected(village.citadel);
    CAM.freePan.set(KINGDOM_LOCATIONS.player.x, 1.5, KINGDOM_LOCATIONS.player.z);
  } else if (cur.actionKey === 'train_now') {
    openTrainModal();
  } else if (cur.actionKey === 'go_world_attack') {
    setViewMode('world');
    selectArmies(playerArmies, false);
    orderNearestAttack();
  } else if (cur.actionKey === 'open_events') {
    openEventsModal();
  }
}

/* ============================================================================
 * 7. COMBAT CALLBACKS, AI LORDS, CHAT & MODALS
 * ========================================================================== */
function showFloatingPop(worldPos, text, color) {
  const p = new THREE.Vector3(worldPos.x, worldPos.y + 3.4, worldPos.z).project(camera);
  if (p.z > 1) return;
  const sx = (p.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-p.y * 0.5 + 0.5) * window.innerHeight;
  if (sx < 50 || sx > window.innerWidth - 50 || sy < 50 || sy > window.innerHeight - 50) return;
  const el = document.createElement('div');
  el.className = 'dmg-pop';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${sx}px`; el.style.top = `${sy}px`;
  dmgLayer.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function selectArmies(list, centerCam = false) {
  selectedArmies = list.filter((a) => a && a.faction === 'player');
  if (selectedArmies.length === 0 && playerArmies.length > 0) selectedArmies = [playerArmies[0]];
  playerArmies.forEach((a) => a.setSelected(selectedArmies.includes(a)));
  document.getElementById('btn-select-all').classList.toggle('active', selectedArmies.length === playerArmies.length && playerArmies.length > 1);
  renderLegionPanel();
  if (centerCam && selectedArmies[0]) {
    if (STATE.viewMode === 'village') setViewMode('world');
    CAM.freePan.set(selectedArmies[0].pos.x, 1.5, selectedArmies[0].pos.z);
    CAM.targetDist = Math.min(CAM.targetDist, 30);
  }
}

function isHostileTo(a, b) {
  if (!a || !b || a === b) return false;
  if (a.faction === b.faction) return false;
  if (a.faction === 'player' && b.lordId && STATE.aiLords[b.lordId].relation === 'allied') return false;
  if (b.faction === 'player' && a.lordId && STATE.aiLords[a.lordId].relation === 'allied') return false;
  return true;
}

const combatCallbacks = {
  get hideBanners() { return STATE.viewMode === 'village'; },
  getCmdStats(army) {
    if (army.faction !== 'player') return null;
    const cs = cmdSys.getLegionBonuses(army.id);
    const vb = village ? village.getBonuses() : { rageBonus: 0 };
    return { ...cs, rage: cs.rage + (vb.rageBonus || 0) };
  },
  getAtkBonus(army) {
    if (army.faction !== 'player') return 1.0;
    const vb = village ? village.getBonuses().atkBonus : 0;
    const cb = cmdSys.getLegionBonuses(army.id).atk;
    const sMult = STATE.sanctuaryOwner === 'player' ? 1.15 : 1.0;
    return (1 + vb + cb) * sMult;
  },
  onDamaged(victim, attacker, dmg) {
    if (dmg > 35 && STATE.viewMode === 'world') {
      showFloatingPop(victim.pos, `-${Math.round(dmg)}`, victim.faction === 'player' ? '#ff8a80' : '#ffe07d');
    }
    if (victim.alive && attacker && attacker.alive && !victim.attackTarget && isHostileTo(victim, attacker)) {
      victim.orderAttack(attacker);
    }
    if (victim.lordId && attacker && attacker.faction === 'player') {
      const lrd = STATE.aiLords[victim.lordId];
      if (lrd.relation !== 'hostile') {
        lrd.relation = 'hostile';
        victim.tag.classList.remove('ally');
        aiReply(victim.lordId, `Tu attaques ma Légion ?! Défense totale ! [X:${Math.round(victim.pos.x)}, Z:${Math.round(victim.pos.z)}]`, 'world', true);
      }
      victim.isDefending = true;
      if (victim.lordId === 'rival1' && !lrd.reinforcementSpawned && victim.troops < victim.maxTroops * 0.6) {
        lrd.reinforcementSpawned = true;
        const guard = new Army(scene, vfx, tagsLayer, {
          id: 'ai_malakor_guard', name: '[DRK] Cavalerie de Secours', commanderName: 'Garde de Malakor',
          faction: 'rival1', lordId: 'rival1', unitType: 'cavalry', badge: '🐎',
          color: 0xef5350, hex: '#ef5350', tintHex: 0xb91c1c,
          maxTroops: 8000, atkPerSec: 680, range: 3.4, speed: 10.2, ultName: 'Charge Sombre',
          x: lrd.home.x - 10, z: lrd.home.z + 2
        });
        guard.orderAttack(attacker);
        aiArmies.push(guard); allArmies.push(guard);
        aiReply('rival1', 'GARNISON DE SECOURS DÉPLOYÉE ! Ma cavalerie charge hors du Bastion !', 'world', true);
      }
    }
  },
  onDefeated(victim, killer) {
    if (victim.faction === 'player') {
      showToast(`${victim.name} s'est repliée ! Reconstitution à la Citadelle dans 12s.`, 'warn');
      return;
    }
    if (killer && (killer.faction === 'player' || (killer.lordId && STATE.aiLords[killer.lordId].relation === 'allied'))) {
      STATE.stats.armiesDefeated++;
      if (victim.isBehemoth) {
        STATE.stats.behemothsSlain++;
        if (victim.isMammoth) STATE.stats.mammothsSlain++;
        if (victim.id === 'boss_ignis') STATE.stats.dragonSlain++;
        const r = victim.rewards || {};
        STATE.resources.food += r.food || 0;
        STATE.resources.wood += r.wood || 0;
        STATE.resources.gold += r.gold || 0;
        STATE.resources.mana += r.mana || 0;
        STATE.resources.gems += r.gems || 0;
        if (r.tomes) cmdSys.inventory.xpTomes += r.tomes;
        if (r.goldKeys) cmdSys.inventory.goldKeys += r.goldKeys;
        if (r.starMedals) cmdSys.inventory.starMedals += r.starMedals;
        if (r.sculptures) cmdSys.inventory.sculptures += r.sculptures;
        showToast(`🏆 ${victim.name} vaincu ! Récompenses de biome obtenues (réapparition dans ${victim.respawnDelay}s) !`, 'good');
        pushChat('world', 'Béhémoth 3D', victim.hex, `EXPLOIT ! Valdris a terrassé ${victim.name} (${victim.biomeName}) !`);
      } else {
        STATE.resources.food += 220; STATE.resources.wood += 220; STATE.resources.gold += 240; STATE.resources.gems += 15;
        cmdSys.inventory.xpTomes += 2; cmdSys.inventory.sculptures += 1;
        showToast(`${victim.name} écrasée ! +240 Or · +2 Tomes XP · +1 Sculpture`, 'good');
      }
      pushChat('log', 'Victoire', '#43cc7e', `${killer.name} a vaincu ${victim.name}.`);
      checkTutorialProgress();
      updateQuestsUI();
    }
  },
  onBehemothRespawn(beh) {
    showToast(`🔄 Béhémoth réapparu : ${beh.name} (${beh.biomeName}) !`, 'warn');
    pushChat('world', 'Valdris 3D', beh.hex, `${beh.name} a réapparu en ${beh.biomeName} [X:${Math.round(beh.home.x)}, Z:${Math.round(beh.home.z)}] !`);
  },
  canCrossWater(army) {
    if (army.faction === 'player' || army.lordId) return STATE.allianceTech.boatUnlocked;
    return false;
  },
  onWaterBlocked() {
    showToast('⛵ Eau profonde ! Débloquez la Technologie « Bateau de l\'Alliance » ou passez par un pont.', 'warn');
  },
  onArenaOpen(beh) {
    showToast(`🏟 Arène ouverte : ${beh.name} (${beh.difficulty}) !`, 'good');
    pushChat('world', 'Arène 3D', beh.hex, `L'arène de ${beh.name} (${beh.biomeName} · ${beh.difficulty}) vient d'ouvrir !`);
  },
  onSkillCast(army) {
    if (army.faction === 'player' && STATE.viewMode === 'world') {
      showFloatingPop(army.pos, `✦ ${army.ultName} !`, '#ffe07d');
    }
  },
  onBossTelegraph(boss) {
    showToast(`⚠ ${boss.name} prépare une attaque dévastatrice ! Écartez vos armées du cercle rouge !`, 'warn');
  },
  onGather(army, resType, amt) {
    if (army.faction === 'player') {
      STATE.resources[resType] = (STATE.resources[resType] || 0) + amt;
      STATE.stats.gathered += amt;
    }
  }
};

function pushChat(chan, author, color, text) {
  STATE.chat.messages.push({ chan, author, color, text });
  if (STATE.chat.messages.length > 50) STATE.chat.messages.shift();
  if (STATE.chat.collapsed || STATE.chat.channel !== chan) STATE.chat.unread = Math.min(99, STATE.chat.unread + 1);
  renderChat();
}

function aiReply(lordId, text, chan = 'world', force = false) {
  const l = STATE.aiLords[lordId];
  if (!l) return;
  if (!force && STATE.time - l.lastChat < 16) return;
  l.lastChat = STATE.time;
  pushChat(chan, `${l.tag} ${l.name}`, l.hex, text);
}

function renderChat() {
  const w = document.getElementById('chat-widget');
  const body = document.getElementById('chat-body');
  const prev = document.getElementById('chat-preview');
  const unread = document.getElementById('chat-unread');
  w.classList.toggle('collapsed', STATE.chat.collapsed);
  document.getElementById('chat-toggle-icon').textContent = STATE.chat.collapsed ? '▴' : '▾';
  unread.style.display = STATE.chat.unread > 0 ? 'inline-block' : 'none';
  unread.textContent = STATE.chat.unread;

  document.querySelectorAll('#chat-tabs .chat-tab').forEach((t) => t.classList.toggle('active', t.dataset.chan === STATE.chat.channel));
  const last = STATE.chat.messages[STATE.chat.messages.length - 1];
  if (last) prev.innerHTML = `<strong style="color:${last.color}">${last.author} :</strong> ${last.text}`;

  const list = STATE.chat.messages.filter((m) => m.chan === STATE.chat.channel);
  body.innerHTML = list.length === 0
    ? '<div style="color:var(--text-muted); font-style:italic">Aucun message ici.</div>'
    : list.map((m) => {
        const html = m.text.replace(/\[X:(-?\d+),\s*Z:(-?\d+)\]/g, '<span class="chat-coord" data-x="$1" data-z="$2">[X:$1, Z:$2]</span>');
        return `<div class="chat-msg"><span class="chat-author" style="color:${m.color}">${m.author} :</span><span>${html}</span></div>`;
      }).join('');
  body.scrollTop = body.scrollHeight;

  body.querySelectorAll('.chat-coord').forEach((el) => {
    el.onclick = () => {
      setViewMode('world');
      const x = parseFloat(el.dataset.x), z = parseFloat(el.dataset.z);
      CAM.freePan.set(x, 1.5, z);
      CAM.targetDist = 34;
      vfx.spawnRing(x, getWalkableHeight(x, z), z, 0x4dd4f0, 5.5, 0.75);
    };
  });
}

function handleChatSend(raw) {
  const txt = (raw || '').trim();
  if (!txt) return;
  const chan = STATE.chat.channel === 'log' ? 'world' : STATE.chat.channel;
  STATE.chat.channel = chan;
  pushChat(chan, '[VLD] Vous', '#3ea6ff', txt);
  const low = txt.toLowerCase();

  setTimeout(() => {
    if (low.includes('alliance') || low.includes('pacte')) {
      signAlliance('rival2');
    } else if (low.includes('ralliement') || low.includes('dragon') || low.includes('mammouth')) {
      launchFullRally();
    } else if (low.includes('malakor') || low.includes('défi') || low.includes('guerre')) {
      aiReply('rival1', 'Ma Légion de Fer t\'attend devant le Bastion Rouge [X:40, Z:30] !', chan, true);
    } else {
      aiReply('rival2', 'Reçu ! Ouvre « Événements » en haut à droite pour escorter une Caravane ou chasser le Mammouth Géant [X:-2, Z:-26] !', chan, true);
    }
  }, 500);
}

function signAlliance(lordId) {
  const l = STATE.aiLords[lordId];
  if (!l) return;
  l.relation = 'allied';
  aiArmies.filter((a) => a.lordId === lordId).forEach((a) => {
    a.ringMat.color.setHex(0x43cc7e);
    a.tag.classList.add('ally');
    a.isDefending = false;
  });
  showToast(`Alliance scellée avec ${l.name} ! Sa Légion combat à vos côtés !`, 'good');
  aiReply(lordId, 'Alliance signée ! Lance un Ralliement ou une Chasse au Mammouth quand tu veux !', 'alliance', true);
}

function launchFullRally() {
  const target = (eventsMgr.mammothArmy && eventsMgr.mammothArmy.alive)
    ? eventsMgr.mammothArmy
    : enemyArmies.find((e) => e.isBoss && e.alive);
  if (!target) { showToast('Aucun Boss actif pour le Ralliement.', 'warn'); return; }
  selectArmies(playerArmies, false);
  playerArmies.forEach((a) => { if (a.alive) a.orderAttack(target); });
  const allies = aiArmies.filter((a) => a.alive && STATE.aiLords[a.lordId].relation === 'allied');
  allies.forEach((a) => a.orderAttack(target));
  showToast(`🚩 RALLIEMENT lancé sur ${target.name} !`, 'good');
  if (allies.length > 0) aiReply(allies[0].lordId, `RALLIEMENT ! Ma Légion converge vers ${target.name} !`, 'world', true);
}

function calcPower() {
  let p = (village ? village.getBonuses().powerBonus : 900) + cmdSys.getTotalCommanderPower();
  playerArmies.forEach((a) => { p += Math.round(a.troops * 0.65); });
  if (STATE.sanctuaryOwner === 'player') p += 2500;
  return p;
}

const modalBg = document.getElementById('modal-backdrop');
function openModal(title, body, footer = '') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-footer').innerHTML = footer || '<button class="btn btn-ghost" id="m-close">Fermer</button>';
  modalBg.classList.add('open');
  const c = document.getElementById('m-close'); if (c) c.onclick = closeModal;
}
function closeModal() { modalBg.classList.remove('open'); }
document.getElementById('modal-close').onclick = closeModal;
modalBg.addEventListener('click', (e) => { if (e.target === modalBg) closeModal(); });

function openServerModal() {
  const ranks = [
    { name: `[VLD] Vous (Valdris · ${playerArmies.length} Légion${playerArmies.length > 1 ? 's' : ''})`, color: '#3ea6ff', power: calcPower(), isP: true },
    ...Object.values(STATE.aiLords).map((l) => ({ name: `${l.tag} ${l.name}`, color: l.hex, power: Math.round(l.power) }))
  ].sort((a, b) => b.power - a.power);

  const rankHtml = ranks.map((r, i) => `
    <div style="display:flex; justify-content:space-between; padding:6px 9px; border-radius:7px; background:${r.isP ? 'rgba(62,166,255,0.14)' : 'rgba(0,0,0,0.25)'}">
      <span><strong style="color:var(--gold-bright)">#${i + 1}</strong> <span class="online-dot"></span> <strong style="color:${r.color}">${r.name}</strong></span>
      <strong style="color:var(--gold-bright)">${r.power.toLocaleString('fr-FR')} pts</strong>
    </div>`).join('');

  const cards = Object.values(STATE.aiLords).map((l) => `
    <div class="sub-card ${l.relation === 'allied' ? 'highlight' : ''}">
      <div style="display:flex; justify-content:space-between">
        <strong style="color:${l.hex}">${l.tag} ${l.name}</strong>
        <span style="font-size:10.5px; font-weight:800; color:${l.relation === 'allied' ? '#43cc7e' : l.relation === 'neutral' ? '#f7da88' : '#ef5350'}">${l.relation.toUpperCase()}</span>
      </div>
      <div style="font-size:11px; color:var(--text-muted)">${l.title}</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap">
        ${l.relation !== 'allied'
          ? `<button class="btn btn-success btn-ally" data-id="${l.id}">Signer Alliance</button>`
          : '<button class="btn btn-primary btn-rally">Ralliement</button>'}
        <button class="btn btn-ghost btn-obs" data-x="${l.home.x}" data-z="${l.home.z}">Voir Forteresse 3D</button>
      </div>
    </div>`).join('');

  openModal('🌐 Serveur Valdris — Seigneurs IA en direct', `<div class="sub-card"><strong>Classement</strong>${rankHtml}</div><div class="grid-2">${cards}</div>`);
  document.querySelectorAll('.btn-ally').forEach((b) => { b.onclick = () => { signAlliance(b.dataset.id); openServerModal(); }; });
  document.querySelectorAll('.btn-rally').forEach((b) => { b.onclick = () => { setViewMode('world'); launchFullRally(); closeModal(); }; });
  document.querySelectorAll('.btn-obs').forEach((b) => {
    b.onclick = () => {
      setViewMode('world');
      CAM.freePan.set(parseFloat(b.dataset.x), 2.5, parseFloat(b.dataset.z));
      CAM.targetDist = 38;
      closeModal();
    };
  });
}

function showToast(msg, variant = '') {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${variant}`; el.textContent = msg;
  c.appendChild(el);
  while (c.children.length > 3) c.removeChild(c.firstChild);
  setTimeout(() => el.remove(), 3500);
}

function updateQuestsUI() {
  const q = QUESTS[STATE.questIdx];
  const el = document.getElementById('quest-banner');
  if (!q) { el.style.display = 'none'; return; }
  const val = Math.min(q.target, q.getVal());
  document.getElementById('quest-chapter').textContent = q.chapter;
  document.getElementById('quest-title').textContent = q.title;
  document.getElementById('quest-reward').textContent = `+${q.reward.gems} GEMMES`;
  document.getElementById('quest-fill').style.width = `${(val / q.target) * 100}%`;
  document.getElementById('quest-status').innerHTML = val >= q.target ? '<span class="claim-pill">RÉCLAMER</span>' : `${val}/${q.target}`;
}

let legionCardsBound = false;
function renderLegionPanel() {
  const list = document.getElementById('legion-list');
  if (!list) return;

  if (!legionCardsBound) {
    legionCardsBound = true;
    list.innerHTML = LEGION_SLOTS.map((slot) => {
      const a = playerArmies.find((x) => x.id === slot.id);
      if (!a) {
        return `
          <div class="legion-card locked" data-locked="${slot.id}">
            <div class="lc-top"><span>🔒 ${slot.name}</span><span class="lc-state">Verrouillé</span></div>
            <div class="lc-mid"><span>${slot.unlockHint}</span></div>
          </div>`;
      }
      return `
        <div class="legion-card" id="lc-${a.id}" data-id="${a.id}">
          <div class="lc-top">
            <span style="color:${a.hex}">${slot.badge} ${a.name}</span>
            <span class="lc-state" id="lcs-${a.id}">Prête</span>
          </div>
          <div class="lc-mid">
            <span>${a.commanderName}</span>
            <strong id="lcc-${a.id}">${a.troops.toLocaleString('fr-FR')}</strong>
          </div>
          <div class="lc-hp"><div class="lc-hp-fill" id="lch-${a.id}" style="width:100%"></div></div>
        </div>`;
    }).join('');

    list.querySelectorAll('.legion-card[data-id]').forEach((el) => {
      el.onclick = () => {
        const a = playerArmies.find((x) => x.id === el.dataset.id);
        if (a) selectArmies([a], false);
      };
      el.ondblclick = () => {
        const a = playerArmies.find((x) => x.id === el.dataset.id);
        if (a) selectArmies([a], true);
      };
    });
    list.querySelectorAll('.legion-card[data-locked]').forEach((el) => {
      el.onclick = () => {
        setViewMode('village');
        openBuildCatalogModal();
      };
    });
  }

  playerArmies.forEach((a) => {
    const card = document.getElementById(`lc-${a.id}`);
    if (!card) return;
    card.classList.toggle('selected', selectedArmies.includes(a));
    const stLbl = !a.alive ? `${Math.ceil(a.respawnTimer)}s`
      : a.state === 'fighting' ? '⚔ Combat'
      : a.state === 'gathering' ? '⛏ Récolte'
      : a.state === 'marching' ? '🚩 Marche' : 'Prête';
    document.getElementById(`lcs-${a.id}`).textContent = stLbl;
    document.getElementById(`lcc-${a.id}`).textContent = a.troops.toLocaleString('fr-FR');
    document.getElementById(`lch-${a.id}`).style.width = `${(a.troops / a.maxTroops) * 100}%`;
  });
}

/* ============================================================================
 * 8. MOBILE TOUCH PAN/PINCH + SINGLE-TAP INTERACTIONS (RISE OF KINGDOMS UX!)
 * ========================================================================== */
const domEl = renderer.domElement;

function setRay(clientX, clientY) {
  const rect = domEl.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
}

let draggingGhost = false;

// 1-Finger / Left-Mouse Drag = Smooth Top-Down Ground Panning (or direct 3D ghost drag in Placement Mode!)
domEl.addEventListener('pointerdown', (e) => {
  if (e.button === 0 || e.pointerType === 'touch') {
    if (STATE.viewMode === 'village' && village && village.placement) {
      setRay(e.clientX, e.clientY);
      const hitGhost = raycaster.intersectObject(village.placement.ghostGroup, true);
      if (hitGhost.length > 0) {
        draggingGhost = true;
        CAM.dragging = false;
        return;
      }
    }
    draggingGhost = false;
    CAM.dragging = true; CAM.dragMoved = false; CAM.lastX = e.clientX; CAM.lastY = e.clientY;
  }
});

window.addEventListener('pointermove', (e) => {
  if (draggingGhost && STATE.viewMode === 'village' && village && village.placement) {
    setRay(e.clientX, e.clientY);
    const hits = raycaster.intersectObject(village.gridPlane);
    if (hits.length > 0) {
      village.updatePlacementFromWorldPoint(hits[0].point.x, hits[0].point.z);
      updatePlacementUI();
    }
    return;
  }
  if (!CAM.dragging) return;
  const dx = e.clientX - CAM.lastX, dy = e.clientY - CAM.lastY;
  if (Math.hypot(dx, dy) > 5) CAM.dragMoved = true;

  // Pan parallel to camera facing along ground plane!
  const panScale = CAM.dist * 0.0022;
  const sin = Math.sin(CAM.yaw), cos = Math.cos(CAM.yaw);
  CAM.freePan.x -= (dx * cos + dy * sin) * panScale;
  CAM.freePan.z -= (-dx * sin + dy * cos) * panScale;
  const clampR = STATE.viewMode === 'village' ? 18 : WORLD_HALF - 26;
  if (STATE.viewMode === 'village') {
    CAM.freePan.x = THREE.MathUtils.clamp(CAM.freePan.x, KINGDOM_LOCATIONS.player.x - clampR, KINGDOM_LOCATIONS.player.x + clampR);
    CAM.freePan.z = THREE.MathUtils.clamp(CAM.freePan.z, KINGDOM_LOCATIONS.player.z - clampR, KINGDOM_LOCATIONS.player.z + clampR);
  } else {
    CAM.freePan.x = THREE.MathUtils.clamp(CAM.freePan.x, -clampR, clampR);
    CAM.freePan.z = THREE.MathUtils.clamp(CAM.freePan.z, -clampR, clampR);
  }
  CAM.lastX = e.clientX; CAM.lastY = e.clientY;
});

window.addEventListener('pointerup', (e) => {
  if (draggingGhost) {
    draggingGhost = false;
    return;
  }
  if (!CAM.dragging) return;
  const moved = CAM.dragMoved; CAM.dragging = false;
  if (moved || e.button === 2 || !world) return;
  handleMapTap(e.clientX, e.clientY);
});

// 2-Finger Pinch Zoom for Mobile Touchscreens
domEl.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) {
    CAM.dragging = false;
    draggingGhost = false;
    CAM.pinchDist = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
  }
}, { passive: true });
domEl.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && CAM.pinchDist > 0) {
    const nd = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
    CAM.targetDist = THREE.MathUtils.clamp(CAM.targetDist - (nd - CAM.pinchDist) * 0.14, 14, 185);
    CAM.pinchDist = nd;
  }
}, { passive: true });

// Single Tap / Left Click interaction (Mobile-First!)
function handleMapTap(clientX, clientY) {
  setRay(clientX, clientY);

  // In VILLAGE PLAN MODE: tap any cell to position ghost, or tap building / empty cell on 8×8 grid!
  if (STATE.viewMode === 'village') {
    if (village.placement) {
      const gridHits = raycaster.intersectObject(village.gridPlane);
      if (gridHits.length > 0) {
        village.updatePlacementFromWorldPoint(gridHits[0].point.x, gridHits[0].point.z);
        updatePlacementUI();
      }
      return;
    }

    const hitBld = village.buildings.find((b) => raycaster.intersectObject(b.obj, true).length > 0);
    if (hitBld) { onVillageBuildingSelected(hitBld); return; }

    const gridHits = raycaster.intersectObject(village.gridPlane);
    if (gridHits.length > 0) {
      const cell = village.worldToCell(gridHits[0].point.x, gridHits[0].point.z, 1, 1);
      openBuildCatalogModal(cell);
    }
    return;
  }

  // In WORLD MAP MODE:
  // 1. Tap on Player's Village / Citadel -> enter 3D Village Plan!
  const hitOwnCity = village.buildings.some((b) => raycaster.intersectObject(b.obj, true).length > 0);
  if (hitOwnCity) { setViewMode('village'); return; }

  // 2. Tap on a Player Army -> select it
  const hitP = playerArmies.find((a) => raycaster.intersectObject(a.group, true).length > 0);
  if (hitP) { selectArmies([hitP], false); return; }

  // 3. Tap on an Enemy Army / Behemoth -> order selected armies to attack!
  const hitEnemy = allArmies.find((a) => a.alive && a.faction !== 'player' && raycaster.intersectObject(a.group, true).length > 0);
  if (hitEnemy && isHostileTo(selectedArmies[0], hitEnemy)) {
    if (hitEnemy.isBehemoth && !hitEnemy.isArenaOpen) {
      showToast(`Arène de ${hitEnemy.name} verrouillée encore ${Math.ceil(hitEnemy.arenaOpenTimer)}s !`, 'warn');
      return;
    }
    if (hitEnemy.isAquatic && !STATE.allianceTech.boatUnlocked) {
      showToast('Débloquez la Technologie « Bateau de l\'Alliance » (Événements / Alliance) pour affronter le Léviathan !', 'warn');
      return;
    }
    selectedArmies.forEach((a) => a.orderAttack(hitEnemy));
    vfx.spawnRing(hitEnemy.pos.x, hitEnemy.pos.y, hitEnemy.pos.z, 0xef5350, 4.8, 0.55);
    showToast(`Assaut ordonné sur ${hitEnemy.name} !`, 'good');
    return;
  }

  // 4. Tap on a Resource Node -> send selected army to gather!
  const hitRes = world.resourceNodes.find((r) => r.amount > 0 && raycaster.intersectObject(r.mesh, true).length > 0);
  if (hitRes && selectedArmies[0]) {
    selectedArmies[0].orderGather(hitRes);
    vfx.spawnRing(hitRes.pos.x, hitRes.pos.y, hitRes.pos.z, 0xf7da88, 4.0, 0.55);
    showToast(`${selectedArmies[0].name} récolte : ${hitRes.name}`, 'good');
    return;
  }

  // 5. Tap on Rival AI / Player Village -> open Server Diplomacy or Tactical Raid/Diplomacy Modal
  const hitAiCity = world.interactables.find((it) => it.kind === 'ai_city' && raycaster.intersectObject(it.obj, true).length > 0);
  if (hitAiCity) {
    playSfx('click');
    if (hitAiCity.lordId === 'rival1' || hitAiCity.lordId === 'rival2') {
      openServerModal();
    } else {
      openNpcVillageModal(hitAiCity);
    }
    return;
  }

  // 6. Tap on open 3D ground -> march selected armies there!
  const hits = raycaster.intersectObject(world.terrainMesh);
  if (hits.length > 0 && selectedArmies.length > 0) {
    const pt = hits[0].point;
    // Check if tapped inside Valdris square walls -> open Village Plan!
    if (Math.max(Math.abs(pt.x - KINGDOM_LOCATIONS.player.x), Math.abs(pt.z - KINGDOM_LOCATIONS.player.z)) < 13.5) {
      setViewMode('village');
      return;
    }
    selectedArmies.forEach((a, idx) => {
      const sp = selectedArmies.length > 1 ? (idx - (selectedArmies.length - 1) / 2) * 5.4 : 0;
      a.orderMove(pt.x + sp, pt.z);
    });
    vfx.spawnRing(pt.x, pt.y, pt.z, 0x3ea6ff, 3.0, 0.48);
  }
}

// Desktop Right-Click also works identically for fast RTS orders
domEl.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (STATE.viewMode === 'world') handleMapTap(e.clientX, e.clientY);
});

domEl.addEventListener('wheel', (e) => {
  e.preventDefault();
  CAM.targetDist = THREE.MathUtils.clamp(CAM.targetDist + e.deltaY * 0.045, 14, 185);
}, { passive: false });

function orderNearestAttack() {
  const lead = selectedArmies[0];
  if (!lead) return;
  let best = null, bestD = 999;
  allArmies.forEach((a) => {
    if (a.alive && isHostileTo(lead, a)) {
      const d = lead.pos.distanceTo(a.pos);
      if (d < bestD) { bestD = d; best = a; }
    }
  });
  if (best) {
    selectedArmies.forEach((a) => a.orderAttack(best));
    vfx.spawnRing(best.pos.x, best.pos.y, best.pos.z, 0xef5350, 4.8, 0.6);
    CAM.freePan.set(best.pos.x, 1.5, best.pos.z);
    showToast(`⚔ Assaut lancé sur ${best.name} !`, 'good');
  }
}

function orderNearestGather() {
  const lead = selectedArmies[0];
  if (!lead || !world) return;
  let best = null, bestD = 999;
  world.resourceNodes.forEach((r) => {
    if (r.amount > 0) {
      const d = lead.pos.distanceTo(r.pos);
      if (d < bestD) { bestD = d; best = r; }
    }
  });
  if (best) {
    lead.orderGather(best);
    vfx.spawnRing(best.pos.x, best.pos.y, best.pos.z, 0xf7da88, 4.0, 0.55);
    showToast(`⛏ ${lead.name} récolte : ${best.name}`, 'good');
  }
}

function castSelectedUlt() {
  let casted = false;
  selectedArmies.forEach((a) => { if (a.triggerCommanderSkill(allArmies, combatCallbacks)) casted = true; });
  if (!casted) showToast('Rage insuffisante — elle se remplit automatiquement au combat !', 'warn');
}

// Keyboard shortcuts (optional bonus on PC alongside full touch support!)
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === 'escape') {
    if (village && village.placement) { village.cancelPlacement(); updatePlacementUI(); }
    else closeModal();
  }
  else if (k === 'enter' && village && village.placement && village.placement.valid) finishPlacementConfirm();
  else if (k === 'v') setViewMode(STATE.viewMode === 'village' ? 'world' : 'village');
  else if (k === '1' && playerArmies[0]) selectArmies([playerArmies[0]], false);
  else if (k === '2' && playerArmies[1]) selectArmies([playerArmies[1]], false);
  else if (k === '3' && playerArmies[2]) selectArmies([playerArmies[2]], false);
  else if (k === 'a') selectArmies(playerArmies, false);
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function openCommandersModal(initialCmdId = 'aldric', initialTab = 'profile') {
  openCommanderHub({
    cmdSys,
    state: STATE,
    playerArmies,
    openModal,
    showToast,
    onSyncAll: () => {
      syncLegionCapacities();
      updateQuestsUI();
    },
    initialCmdId,
    initialTab
  });
}

// UI Button Bindings
document.getElementById('btn-commanders').onclick = () => openCommandersModal();
document.getElementById('btn-events').onclick = openEventsModal;
document.getElementById('btn-lore').onclick = openLoreModal;
document.getElementById('btn-online').onclick = openServerModal;
document.getElementById('btn-main-menu').onclick = () => openMainMenu();
document.getElementById('lord-badge').onclick = () => openProfileModal();
document.getElementById('btn-village-toggle').onclick = () => {
  playSfx('click');
  setViewMode(STATE.viewMode === 'village' ? 'world' : 'village');
};
document.getElementById('btn-select-all').onclick = () => selectArmies(playerArmies, false);
document.getElementById('btn-zoom-in').onclick = () => { CAM.targetDist = Math.max(14, CAM.targetDist - 10); };
document.getElementById('btn-zoom-out').onclick = () => { CAM.targetDist = Math.min(185, CAM.targetDist + 10); };
document.getElementById('btn-rot').onclick = () => { CAM.targetYaw += Math.PI * 0.25; };

document.getElementById('btn-attack-big').onclick = () => {
  playSfx('sword');
  if (STATE.viewMode === 'village') setViewMode('world');
  orderNearestAttack();
};
document.getElementById('btn-shop-hud').onclick = () => {
  playSfx('coin');
  openShopModal();
};
document.getElementById('btn-toggle-armies').onclick = () => {
  const lp = document.getElementById('legion-panel');
  const wb = document.getElementById('world-action-bar');
  const open = lp.classList.toggle('hud-drawer-hidden');
  if (wb) wb.classList.toggle('hud-drawer-hidden', open);
};
document.getElementById('btn-toggle-chat').onclick = () => {
  const cw = document.getElementById('chat-widget');
  cw.classList.toggle('collapsed');
  STATE.chat.collapsed = cw.classList.contains('collapsed');
  if (!STATE.chat.collapsed) {
    STATE.chat.unread = 0;
    const u = document.getElementById('chat-unread');
    if (u) u.textContent = '0';
  }
};
document.getElementById('btn-toggle-minimap').onclick = () => {
  document.getElementById('minimap-wrap').classList.toggle('hud-drawer-hidden');
};

// Tutorial & Quest buttons
document.getElementById('btn-tut-action').onclick = handleTutorialAction;
document.getElementById('btn-tut-skip').onclick = () => {
  STATE.tutorialSkipped = true;
  checkTutorialProgress();
  showToast('Didacticiel passé — vous êtes libre de bâtir et conquérir Valdris !', 'good');
};
document.getElementById('quest-banner').onclick = () => {
  const q = QUESTS[STATE.questIdx];
  if (!q || q.getVal() < q.target) return;
  STATE.resources.food += q.reward.food || 0;
  STATE.resources.wood += q.reward.wood || 0;
  STATE.resources.gold += q.reward.gold || 0;
  STATE.resources.gems += q.reward.gems || 0;
  STATE.questIdx++;
  showToast(`Chapitre accompli ! +${q.reward.gems} Gemmes`, 'good');
  updateQuestsUI();
};

// World Action Bar
document.getElementById('act-attack').onclick = orderNearestAttack;
document.getElementById('act-gather').onclick = orderNearestGather;
document.getElementById('act-ult').onclick = castSelectedUlt;
document.getElementById('act-rally').onclick = launchFullRally;
document.getElementById('act-return').onclick = () => {
  selectedArmies.forEach((a) => a.orderReturnHome());
  showToast('Armées rappelées vers Valdris pour soin.', 'good');
};

// Village Plan Action Bar
document.getElementById('vact-build').onclick = () => openBuildCatalogModal();
document.getElementById('vact-upgrade').onclick = () => {
  const bld = STATE.selectedBuilding || village.citadel;
  if (!bld || bld.lvl >= bld.maxLvl) return;
  const c = village.getUpgradeCost(bld);
  if (STATE.resources.food < c.food || STATE.resources.wood < c.wood || STATE.resources.gold < c.gold) {
    showToast(`Ressources insuffisantes (${c.food} Nourr., ${c.wood} Bois, ${c.gold} Or)`, 'warn');
    return;
  }
  STATE.resources.food -= c.food; STATE.resources.wood -= c.wood; STATE.resources.gold -= c.gold;
  village.upgradeBuilding(bld);
  STATE.stats.upgradesDone++;
  syncLegionCapacities();
  onVillageBuildingSelected(bld);
  showToast(`⬆ ${bld.name} amélioré au Niveau ${bld.lvl} !`, 'good');
  checkTutorialProgress();
};
document.getElementById('vact-move').onclick = () => beginMovePlacement(STATE.selectedBuilding || village.citadel);
document.getElementById('vact-train').onclick = openTrainModal;
document.getElementById('vact-heal').onclick = () => {
  let healed = false;
  playerArmies.forEach((a) => {
    if (!a.alive) { a.reviveAtHome(); healed = true; }
    else if (a.troops < a.maxTroops) { a.healTroops(a.maxTroops); healed = true; }
  });
  showToast(healed ? '💚 Toutes vos Légions ont été soignées au maximum !' : 'Vos Légions sont déjà en pleine santé !', 'good');
};

// Live 3D Placement Bar controls
document.getElementById('pl-confirm').onclick = finishPlacementConfirm;
document.getElementById('pl-cancel').onclick = () => {
  village.cancelPlacement();
  updatePlacementUI();
};

// Live Event Pill quick-go
document.getElementById('btn-lep-go').onclick = () => {
  setViewMode('world');
  if (eventsMgr.caravan && eventsMgr.caravan.active) {
    CAM.freePan.set(eventsMgr.caravan.pos.x, 1.5, eventsMgr.caravan.pos.z);
    CAM.targetDist = 28;
  } else if (eventsMgr.mammothArmy && eventsMgr.mammothArmy.alive) {
    CAM.freePan.set(eventsMgr.mammothArmy.pos.x, 1.5, eventsMgr.mammothArmy.pos.z);
    CAM.targetDist = 28;
  }
};

// Chat controls
document.getElementById('chat-header').onclick = (e) => {
  if (e.target.closest('.chat-tab')) return;
  STATE.chat.collapsed = !STATE.chat.collapsed;
  if (!STATE.chat.collapsed) STATE.chat.unread = 0;
  renderChat();
};
document.getElementById('chat-preview').onclick = () => { STATE.chat.collapsed = false; STATE.chat.unread = 0; renderChat(); };
document.querySelectorAll('#chat-tabs .chat-tab').forEach((tb) => {
  tb.onclick = (e) => { e.stopPropagation(); STATE.chat.channel = tb.dataset.chan; STATE.chat.collapsed = false; STATE.chat.unread = 0; renderChat(); };
});
const chatInp = document.getElementById('chat-input');
document.getElementById('chat-send-btn').onclick = () => { handleChatSend(chatInp.value); chatInp.value = ''; };
chatInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleChatSend(chatInp.value); chatInp.value = ''; } });
document.querySelectorAll('#chat-quick .chat-chip').forEach((c) => { c.onclick = () => handleChatSend(c.dataset.msg); });

// Minimap click
const miniCanvas = document.getElementById('minimap');
const miniCtx = miniCanvas.getContext('2d');
miniCanvas.addEventListener('pointerdown', (e) => {
  setViewMode('world');
  const r = miniCanvas.getBoundingClientRect();
  const wx = ((e.clientX - r.left) / r.width - 0.5) * WORLD_SIZE;
  const wz = ((e.clientY - r.top) / r.height - 0.5) * WORLD_SIZE;
  CAM.freePan.set(wx, 1.5, wz);
});

/* ============================================================================
 * 9. MAIN LOOP (AI, EVENTS, VILLAGE, CAMERA, MINIMAP, HUD)
 * ========================================================================== */
function updateAILordsAndEnemies(dt) {
  Object.values(STATE.aiLords).forEach((l) => {
    l.power += dt * 3.5; // Same natural progression curve for AI Lords!
    l.banterTimer -= dt;
    if (l.banterTimer <= 0) {
      l.banterTimer = 42 + Math.random() * 22;
      if (l.id === 'rival1') aiReply('rival1', `Le Bastion Rouge [X:${KINGDOM_LOCATIONS.rival1.x}, Z:${KINGDOM_LOCATIONS.rival1.z}] monte à ${Math.round(l.power).toLocaleString('fr-FR')} pts !`);
      else aiReply('rival2', 'Valdris, ouvre « Événements » pour lancer une Escorte de Caravane ou attaquer les 6 Béhémoths !');
    }
  });

  aiArmies.forEach((a) => {
    if (!a.alive || a.attackTarget) return;
    const lrd = STATE.aiLords[a.lordId];
    if (a.state === 'idle' && Math.random() < dt * 0.35) {
      const ang = Math.random() * Math.PI * 2;
      const nx = lrd.spawn.x + Math.cos(ang) * 14;
      const nz = lrd.spawn.z + Math.sin(ang) * 14;
      if (!isWaterAt(nx, nz)) a.orderMove(nx, nz);
    }
  });

  enemyArmies.forEach((e) => {
    if (!e.alive || e.isCaravanRaider) return;
    if (e.attackTarget) {
      if (!e.attackTarget.alive || e.pos.distanceTo(e.home) > (e.isBoss ? 28 : 34)) {
        e.attackTarget = null;
        e.orderReturnHome();
      }
    } else if (e.state === 'idle') {
      const aggroR = e.isBoss ? 15 : 12;
      const victim = (!e.isBehemoth || e.isArenaOpen)
        ? playerArmies.find((p) => p.alive && (!e.isAquatic || STATE.allianceTech.boatUnlocked) && p.pos.distanceTo(e.pos) < aggroR)
        : null;
      if (victim) {
        e.orderAttack(victim);
      } else if (e.faction === 'barbarian' && e.id !== 'sanc_guard' && Math.random() < dt * 0.25) {
        // Roam freely across the entire dry-land map!
        for (let tries = 0; tries < 5; tries++) {
          const rx = (Math.random() - 0.5) * 260;
          const rz = (Math.random() - 0.5) * 260;
          if (!isWaterAt(rx, rz)) { e.orderMove(rx, rz); break; }
        }
      }
    }
  });

  // Sanctuary Capture
  if (STATE.sanctuaryOwner !== 'player') {
    const guardAlive = enemyArmies.some((e) => e.id === 'sanc_guard' && e.alive);
    const playerNear = playerArmies.some((p) => p.alive && Math.hypot(p.pos.x - KINGDOM_LOCATIONS.sanctuary.x, p.pos.z - KINGDOM_LOCATIONS.sanctuary.z) < 10.5);
    if (!guardAlive && playerNear) {
      STATE.sanctuaryProgress = Math.min(100, STATE.sanctuaryProgress + 34 * dt);
      if (STATE.sanctuaryProgress >= 100) {
        STATE.sanctuaryOwner = 'player';
        world.sancRingMat.color.setHex(0x3ea6ff);
        world.sancLight.color.setHex(0x3ea6ff);
        showToast('Sanctuaire de l\'Aube capturé ! (+15% Attaque globale)', 'good');
        updateQuestsUI();
      }
    }
  }
}

function updateCamera(dt) {
  const panSpd = Math.max(28, CAM.dist * 1.15) * dt;
  const sin = Math.sin(CAM.yaw), cos = Math.cos(CAM.yaw);
  if (keys['w'] || keys['z'] || keys['arrowup']) { CAM.freePan.x -= sin * panSpd; CAM.freePan.z -= cos * panSpd; }
  if (keys['s'] || keys['arrowdown']) { CAM.freePan.x += sin * panSpd; CAM.freePan.z += cos * panSpd; }
  if (keys['a'] || keys['q'] || keys['arrowleft']) { CAM.freePan.x -= cos * panSpd; CAM.freePan.z += sin * panSpd; }
  if (keys['d'] || keys['arrowright']) { CAM.freePan.x += cos * panSpd; CAM.freePan.z -= sin * panSpd; }

  if (STATE.viewMode === 'world') {
    CAM.freePan.x = THREE.MathUtils.clamp(CAM.freePan.x, -156, 156);
    CAM.freePan.z = THREE.MathUtils.clamp(CAM.freePan.z, -156, 156);
  }

  CAM.yaw = THREE.MathUtils.lerp(CAM.yaw, CAM.targetYaw, Math.min(1, dt * 7));
  CAM.pitch = THREE.MathUtils.lerp(CAM.pitch, CAM.targetPitch, Math.min(1, dt * 6));
  CAM.dist = THREE.MathUtils.lerp(CAM.dist, CAM.targetDist, Math.min(1, dt * 7));
  CAM.target.lerp(CAM.freePan, Math.min(1, dt * 8));

  const hDist = Math.cos(CAM.pitch) * CAM.dist;
  const vDist = Math.sin(CAM.pitch) * CAM.dist;
  camera.position.set(
    CAM.target.x + Math.sin(CAM.yaw) * hDist,
    CAM.target.y + vDist,
    CAM.target.z + Math.cos(CAM.yaw) * hDist
  );
  camera.lookAt(CAM.target);
}

function renderMinimap() {
  const w = miniCanvas.width, h = miniCanvas.height;
  const toM = (x, z) => [((x / WORLD_SIZE) + 0.5) * w, ((z / WORLD_SIZE) + 0.5) * h];

  // 1. 5 Biome Regions
  miniCtx.fillStyle = '#3a6b31'; miniCtx.fillRect(0, h / 2, w / 2, h / 2); // Forêt Émeraude (SW)
  miniCtx.fillStyle = '#b99244'; miniCtx.fillRect(w / 2, h / 2, w / 2, h / 2); // Désert d'Or (SE)
  miniCtx.fillStyle = '#bfd4e3'; miniCtx.fillRect(0, 0, w / 2, h / 2); // Toundra Enneigée (NW)
  miniCtx.fillStyle = '#4c2620'; miniCtx.fillRect(w / 2, 0, w / 2, h / 2); // Terres Volcaniques (NE)
  // Swamp central basin
  const [swx, swz] = toM(-16, 28);
  miniCtx.fillStyle = 'rgba(45, 63, 44, 0.85)';
  miniCtx.beginPath(); miniCtx.arc(swx, swz, 20, 0, Math.PI * 2); miniCtx.fill();

  // 2. Main River & Tributary & Lakes
  miniCtx.strokeStyle = '#2c8fb5'; miniCtx.lineWidth = 4.5;
  miniCtx.beginPath();
  for (let z = -WORLD_HALF; z <= WORLD_HALF; z += 16) {
    const [rx, rz] = toM(getRiverCenterX(z), z);
    if (z === -WORLD_HALF) miniCtx.moveTo(rx, rz); else miniCtx.lineTo(rx, rz);
  }
  miniCtx.stroke();

  miniCtx.lineWidth = 3.2;
  miniCtx.beginPath();
  for (let x = -290; x <= 144; x += 16) {
    const [rx, rz] = toM(x, getTributaryZ(x));
    if (x === -290) miniCtx.moveTo(rx, rz); else miniCtx.lineTo(rx, rz);
  }
  miniCtx.stroke();

  // Abyssal & Scenic Lakes
  miniCtx.fillStyle = '#2c8fb5';
  [ABYSSAL_LAKE, ...SCENIC_LAKES].forEach((lk) => {
    const [lx, lz] = toM(lk.x, lk.z);
    miniCtx.beginPath(); miniCtx.arc(lx, lz, Math.max(3, (lk.r / WORLD_SIZE) * w), 0, Math.PI * 2); miniCtx.fill();
  });

  // Bridges
  miniCtx.fillStyle = '#c4baa2';
  BRIDGES.forEach((b) => {
    const [bx, bz] = toM(b.x, b.z);
    miniCtx.fillRect(bx - 2.5, bz - 2.5, 5, 5);
  });

  // Volcanic Caldera
  const [vx, vz] = toM(KINGDOM_LOCATIONS.volcano.x, KINGDOM_LOCATIONS.volcano.z);
  miniCtx.fillStyle = 'rgba(235, 75, 25, 0.78)';
  miniCtx.beginPath(); miniCtx.arc(vx, vz, 8, 0, Math.PI * 2); miniCtx.fill();

  // Ruins
  if (world && world.ruins) {
    miniCtx.fillStyle = '#d1d5db';
    world.ruins.forEach((rn) => {
      const [rx, rz] = toM(rn.x, rn.z);
      miniCtx.fillRect(rx - 1.5, rz - 1.5, 3, 3);
    });
  }

  // All 55+ Player Villages on Minimap
  PLAYER_VILLAGES.forEach((v, idx) => {
    const [mx, mz] = toM(v.x, v.z);
    const r = idx < 2 ? 4.2 : 2.3;
    miniCtx.fillStyle = v.miniColor || '#f59e0b';
    miniCtx.beginPath(); miniCtx.arc(mx, mz, r, 0, Math.PI * 2); miniCtx.fill();
    miniCtx.strokeStyle = '#111827'; miniCtx.lineWidth = 0.8; miniCtx.stroke();
  });

  // Player Citadel + Sanctuary
  [
    [KINGDOM_LOCATIONS.player.x, KINGDOM_LOCATIONS.player.z, '#3ea6ff', 5.2],
    [KINGDOM_LOCATIONS.sanctuary.x, KINGDOM_LOCATIONS.sanctuary.z, '#f7da88', 3.4]
  ].forEach(([x, z, c, r]) => {
    const [mx, mz] = toM(x, z);
    miniCtx.fillStyle = c; miniCtx.beginPath(); miniCtx.arc(mx, mz, r, 0, Math.PI * 2); miniCtx.fill();
    miniCtx.strokeStyle = '#111827'; miniCtx.lineWidth = 1; miniCtx.stroke();
  });

  // Caravan
  if (eventsMgr && eventsMgr.caravan && eventsMgr.caravan.active) {
    const [cx, cz] = toM(eventsMgr.caravan.pos.x, eventsMgr.caravan.pos.z);
    miniCtx.fillStyle = '#ffe07d';
    miniCtx.fillRect(cx - 3.5, cz - 3.5, 7, 7);
  }

  // Armies & 5 Biome Behemoths
  allArmies.forEach((a) => {
    if (!a.alive) return;
    const [mx, mz] = toM(a.pos.x, a.pos.z);
    miniCtx.fillStyle = a.faction === 'player' ? '#ffffff' : a.hex;
    miniCtx.beginPath(); miniCtx.arc(mx, mz, a.isBoss ? 4.2 : (a.faction === 'player' ? 3.0 : 2.1), 0, Math.PI * 2); miniCtx.fill();
  });
}

let fpsFrames = 0, fpsLastMs = performance.now(), uiAcc = 0;

function updateHUD(dt) {
  const b = village ? village.getBonuses() : { foodBonus: 0, woodBonus: 0 };
  STATE.resources.food += 3.2 * (1 + b.foodBonus) * dt;
  STATE.resources.wood += 3.2 * (1 + b.woodBonus) * dt;
  STATE.resources.gold += 2.4 * (1 + b.woodBonus * 0.7) * dt;
  STATE.resources.mana += 1.6 * dt;

  fpsFrames++;
  const nowMs = performance.now();
  if (nowMs - fpsLastMs >= 600) {
    document.getElementById('ui-fps').textContent = `${Math.round((fpsFrames * 1000) / (nowMs - fpsLastMs))} FPS`;
    fpsFrames = 0; fpsLastMs = nowMs;
  }

  uiAcc += dt;
  if (uiAcc < 0.16) return;
  uiAcc = 0;

  const totalTrps = playerArmies.reduce((s, a) => s + a.troops, 0);
  document.getElementById('ui-power').textContent = calcPower().toLocaleString('fr-FR');
  document.getElementById('ui-total-troops').textContent = totalTrps.toLocaleString('fr-FR');
  document.getElementById('res-food').textContent = Math.floor(STATE.resources.food);
  document.getElementById('res-wood').textContent = Math.floor(STATE.resources.wood);
  document.getElementById('res-gold').textContent = Math.floor(STATE.resources.gold);
  document.getElementById('res-mana').textContent = Math.floor(STATE.resources.mana);
  document.getElementById('res-gems').textContent = Math.floor(STATE.resources.gems);
  if (Math.floor(STATE.resources.gems) !== META.gems) {
    META.gems = Math.floor(STATE.resources.gems);
    persistMetaSave(META);
    const mmG = document.getElementById('mm-gems');
    if (mmG) mmG.textContent = META.gems;
  }

  // Live Event Pill status
  const lep = document.getElementById('live-event-pill');
  if (eventsMgr && eventsMgr.caravan && eventsMgr.caravan.active) {
    lep.style.display = 'flex';
    document.getElementById('lep-tag').textContent = '🐎 ESCORTE DE CARAVANE';
    document.getElementById('lep-txt').textContent = `Progression : ${eventsMgr.caravan.progress}% · ${Math.ceil(eventsMgr.caravan.hp).toLocaleString('fr-FR')} PV`;
  } else if (eventsMgr && eventsMgr.mammothArmy && eventsMgr.mammothArmy.alive) {
    lep.style.display = 'flex';
    document.getElementById('lep-tag').textContent = '🐘 ÉVÉNEMENT MAMMOUTH';
    document.getElementById('lep-txt').textContent = `Harde au Nord (${eventsMgr.mammothArmy.troops.toLocaleString('fr-FR')} PV)`;
  } else {
    lep.style.display = 'none';
  }

  const lead = selectedArmies[0];
  if (lead) {
    const isAll = selectedArmies.length > 1;
    const sumT = selectedArmies.reduce((s, a) => s + a.troops, 0);
    const sumMax = selectedArmies.reduce((s, a) => s + a.maxTroops, 0);
    document.getElementById('sel-army-name').textContent = isAll ? `Toutes (${selectedArmies.length} Légions)` : lead.name;
    document.getElementById('sel-hp-fill').style.width = `${(sumT / Math.max(1, sumMax)) * 100}%`;
    document.getElementById('sel-hp-txt').textContent = sumT.toLocaleString('fr-FR');
    document.getElementById('sel-rage-fill').style.width = `${lead.rage}%`;
    document.getElementById('sel-rage-txt').textContent = `${Math.floor(lead.rage)}%`;
    document.getElementById('lbl-ult').textContent = isAll ? 'Ultimes' : lead.ultName.split(' ')[0];
    document.getElementById('act-ult').classList.toggle('ready', selectedArmies.some((a) => a.rage >= 100));
  }

  const unspentPts = cmdSys.getAll().reduce((s, c) => s + (c.unlocked ? cmdSys.getAvailableTalentPoints(c) : 0), 0) + cmdSys.inventory.goldKeys;
  const cmdBadge = document.getElementById('ui-cmd-pts');
  if (cmdBadge) {
    cmdBadge.style.display = unspentPts > 0 ? 'inline-block' : 'none';
    cmdBadge.textContent = unspentPts;
  }

  document.getElementById('ui-pos').textContent = `X:${Math.round(CAM.target.x)} Z:${Math.round(CAM.target.z)}`;
  renderLegionPanel();
  renderMinimap();
}

/* ============================================================================
 * 10. MAIN MENU, SERVERS, PROFILE, COSMETICS SHOP, OPTIONS & BOOTSTRAP
 * ========================================================================== */
let hasStartedPlaying = false;

function applyMetaVisuals() {
  const av = PROFILE_AVATARS.find((a) => a.id === META.equippedAvatar) || PROFILE_AVATARS[0];
  const srv = SERVERS.find((s) => s.id === META.serverId) || SERVERS[0];
  const skin = VILLAGE_SKINS.find((s) => s.id === META.equippedSkin) || VILLAGE_SKINS[0];

  const hudAv = document.getElementById('hud-avatar-emblem');
  if (hudAv) { hudAv.textContent = av.icon; hudAv.style.background = av.bg; }
  const mmAv = document.getElementById('mm-avatar');
  if (mmAv) { mmAv.textContent = av.icon; mmAv.style.background = av.bg; }

  const hudNm = document.getElementById('hud-lord-name');
  if (hudNm) hudNm.textContent = META.playerName;
  const mmNm = document.getElementById('mm-player-name');
  if (mmNm) mmNm.textContent = META.playerName;
  const mmSrv = document.getElementById('mm-server-label');
  if (mmSrv) mmSrv.textContent = srv.name.split('—')[0].trim();
  const mmG = document.getElementById('mm-gems');
  if (mmG) mmG.textContent = Math.floor(STATE.resources.gems);

  if (world && world.applyPlayerWallSkin) {
    world.applyPlayerWallSkin(skin.mainHex, skin.trimHex);
  }
  if (village && village.buildings) {
    village.buildings.forEach((b) => {
      if (!b.modelGroup) return;
      b.modelGroup.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          const n = (m.name || '').toLowerCase();
          if (n === 'main' || n === 'clothes' || n === 'detail') m.color.setHex(skin.mainHex);
        });
      });
    });
  }

  // Apply graphics options
  renderer.setPixelRatio(META.options.quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2.0) : Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.shadowMap.enabled = !!META.options.shadows;
  const fpsEl = document.getElementById('ui-fps');
  if (fpsEl) fpsEl.style.display = META.options.showFps ? 'inline' : 'none';
}

function openServerSelectModal() {
  const rows = SERVERS.map((s) => {
    const active = s.id === META.serverId;
    return `
      <div class="sub-card ${active ? 'highlight' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:center">
          <strong>🌐 ${s.name}</strong>
          <span style="font-size:10px; font-weight:800; color:${active ? 'var(--green)' : 'var(--cyan)'}">${active ? 'ACTIF' : s.ping}</span>
        </div>
        <div style="font-size:11px; color:var(--text-muted)">Région : ${s.region} · Population : ${s.pop} ${s.recommended ? '· ★ Recommandé' : ''}</div>
        <button class="btn ${active ? 'btn-success' : 'btn-primary'} btn-pick-srv" data-id="${s.id}" ${active ? 'disabled' : ''}>
          ${active ? '✓ Serveur sélectionné' : 'Rejoindre ce serveur'}
        </button>
      </div>`;
  }).join('');
  openModal('🌐 Choix du Serveur', rows);
  document.querySelectorAll('.btn-pick-srv').forEach((btn) => {
    btn.onclick = () => {
      META.serverId = btn.dataset.id;
      persistMetaSave(META);
      applyMetaVisuals();
      showToast('Serveur mis à jour !', 'good');
      openServerSelectModal();
    };
  });
}

function openProfileModal() {
  const av = PROFILE_AVATARS.find((a) => a.id === META.equippedAvatar) || PROFILE_AVATARS[0];
  const srv = SERVERS.find((s) => s.id === META.serverId) || SERVERS[0];
  const skin = VILLAGE_SKINS.find((s) => s.id === META.equippedSkin) || VILLAGE_SKINS[0];

  openModal('👤 Profil du Seigneur', `
    <div class="sub-card highlight" style="display:flex; align-items:center; gap:12px">
      <div class="mm-avatar" style="background:${av.bg}">${av.icon}</div>
      <div style="flex:1">
        <strong style="font-size:15px; color:var(--gold-bright)">${META.playerName}</strong>
        <div style="font-size:11px; color:var(--cyan)">${srv.name}</div>
        <div style="font-size:11px; color:var(--text-muted)">Apparence de cité : ${skin.name}</div>
      </div>
    </div>
    <div class="sub-card">
      <label style="font-size:11px; color:var(--text-muted); font-weight:700">Nom du Seigneur</label>
      <div style="display:flex; gap:6px">
        <input id="prof-name-inp" type="text" value="${META.playerName}" maxlength="24" style="flex:1; padding:8px; border-radius:8px; border:1px solid var(--border); background:#0c1420; color:#fff" />
        <button class="btn btn-primary" id="prof-save-name">Sauver</button>
      </div>
    </div>
    <div class="grid-2">
      <div class="sub-card"><strong>⚡ Puissance</strong><div style="font-size:16px; color:var(--gold-bright)">${calcPower().toLocaleString('fr-FR')}</div></div>
      <div class="sub-card"><strong>💎 Gemmes</strong><div style="font-size:16px; color:#38e8ff">${Math.floor(STATE.resources.gems)}</div></div>
      <div class="sub-card"><strong>🐉 Béhémoths vaincus</strong><div style="font-size:16px; color:var(--green)">${STATE.stats.behemothsSlain}</div></div>
      <div class="sub-card"><strong>🏰 Bâtiments bâtis</strong><div style="font-size:16px; color:var(--cyan)">${STATE.stats.buildingsBuilt + 1}</div></div>
    </div>
    <div style="display:flex; gap:8px; flex-wrap:wrap">
      <button class="btn btn-success" id="prof-open-shop">🛒 Personnaliser dans la Boutique</button>
      <button class="btn btn-ghost" id="prof-open-diplomacy">🤝 Diplomatie Seigneurs IA</button>
    </div>
  `);

  document.getElementById('prof-save-name').onclick = () => {
    const val = (document.getElementById('prof-name-inp').value || '').trim();
    if (!val) return;
    META.playerName = val;
    persistMetaSave(META);
    applyMetaVisuals();
    showToast(`Nom mis à jour : ${val}`, 'good');
    openProfileModal();
  };
  document.getElementById('prof-open-shop').onclick = () => openShopModal();
  document.getElementById('prof-open-diplomacy').onclick = () => openServerModal();
}

function openShopModal() {
  const skinCards = VILLAGE_SKINS.map((sk) => {
    const owned = META.unlockedSkins.includes(sk.id);
    const eq = META.equippedSkin === sk.id;
    const canBuy = STATE.resources.gems >= sk.price;
    return `
      <div class="sub-card ${eq ? 'highlight' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:center">
          <strong>🏰 ${sk.name}</strong>
          <span style="width:14px; height:14px; border-radius:4px; background:${sk.hex}; display:inline-block; border:1px solid #fff"></span>
        </div>
        <div style="font-size:11px; color:var(--text-muted)">${sk.desc}</div>
        <button class="btn ${eq ? 'btn-success' : (owned ? 'btn-ghost' : 'btn-primary')} btn-shop-skin" data-id="${sk.id}" ${(!owned && !canBuy) || eq ? 'disabled' : ''}>
          ${eq ? '✓ Équipée' : (owned ? 'Équiper' : `💎 Acheter (${sk.price})`)}
        </button>
      </div>`;
  }).join('');

  const avCards = PROFILE_AVATARS.map((av) => {
    const owned = META.unlockedAvatars.includes(av.id);
    const eq = META.equippedAvatar === av.id;
    const canBuy = STATE.resources.gems >= av.price;
    return `
      <div class="sub-card ${eq ? 'highlight' : ''}">
        <div style="display:flex; align-items:center; gap:8px">
          <div style="width:30px; height:30px; border-radius:8px; background:${av.bg}; display:flex; align-items:center; justify-content:center">${av.icon}</div>
          <strong>${av.name}</strong>
        </div>
        <button class="btn ${eq ? 'btn-success' : (owned ? 'btn-ghost' : 'btn-primary')} btn-shop-av" data-id="${av.id}" ${(!owned && !canBuy) || eq ? 'disabled' : ''}>
          ${eq ? '✓ Équipée' : (owned ? 'Équiper' : `💎 Acheter (${av.price})`)}
        </button>
      </div>`;
  }).join('');

  openModal(`🛒 Boutique de Cosmétiques (💎 ${Math.floor(STATE.resources.gems)} Gemmes)`, `
    <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:8px">
      Gagnez des Gemmes en vainquant des Béhémoths, des Barbares et en accomplissant des quêtes. Tous vos achats sont sauvegardés !
    </div>
    <h4 style="margin:6px 0; color:var(--gold-bright)">Apparences de Village 3D</h4>
    <div class="grid-2">${skinCards}</div>
    <h4 style="margin:12px 0 6px; color:var(--gold-bright)">Images de Profil</h4>
    <div class="grid-2">${avCards}</div>
  `);

  document.querySelectorAll('.btn-shop-skin').forEach((btn) => {
    btn.onclick = () => {
      const sk = VILLAGE_SKINS.find((s) => s.id === btn.dataset.id);
      if (!sk) return;
      if (!META.unlockedSkins.includes(sk.id)) {
        if (STATE.resources.gems < sk.price) return;
        STATE.resources.gems -= sk.price;
        META.gems = Math.floor(STATE.resources.gems);
        META.unlockedSkins.push(sk.id);
        showToast(`🏰 Apparence débloquée : ${sk.name} !`, 'good');
      }
      META.equippedSkin = sk.id;
      persistMetaSave(META);
      applyMetaVisuals();
      openShopModal();
    };
  });

  document.querySelectorAll('.btn-shop-av').forEach((btn) => {
    btn.onclick = () => {
      const av = PROFILE_AVATARS.find((a) => a.id === btn.dataset.id);
      if (!av) return;
      if (!META.unlockedAvatars.includes(av.id)) {
        if (STATE.resources.gems < av.price) return;
        STATE.resources.gems -= av.price;
        META.gems = Math.floor(STATE.resources.gems);
        META.unlockedAvatars.push(av.id);
        showToast(`${av.icon} Image de profil débloquée : ${av.name} !`, 'good');
      }
      META.equippedAvatar = av.id;
      persistMetaSave(META);
      applyMetaVisuals();
      openShopModal();
    };
  });
}

function openNpcVillageModal(city) {
  const v = PLAYER_VILLAGES.find((pv) => pv.id === city.lordId) || { name: city.name, x: 0, z: 0 };
  const garrison = 1200 + (Math.abs(v.x * 7 + v.z * 11) % 2400);
  const myTroops = playerArmies.reduce((s, a) => s + (a.alive ? Math.round(a.troops) : 0), 0);
  openModal(`Cité : ${v.name}`, `
    <div class="sub-card">
      <strong>Coordonnées : [X:${v.x}, Z:${v.z}]</strong>
      <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px">
        Garnison estimée : <strong>${garrison.toLocaleString('fr-FR')} troupes</strong> · Vos forces : <strong style="color:#43cc7e">${myTroops.toLocaleString('fr-FR')}</strong>
      </div>
    </div>
    <div class="sub-card" style="display:flex; gap:8px; flex-wrap:wrap">
      <button class="btn btn-primary" id="npc-raid-btn">Piller le Village</button>
      <button class="btn btn-success" id="npc-ally-btn">Pacte d'Alliance (-200 Or)</button>
      <button class="btn btn-ghost" id="npc-march-btn">Y marcher</button>
    </div>
  `);
  document.getElementById('npc-raid-btn').onclick = () => {
    closeModal();
    if (myTroops >= garrison * 0.75) {
      playSfx('sword');
      STATE.resources.gold += 350;
      STATE.resources.wood += 300;
      STATE.resources.food += 300;
      STATE.resources.gems += 30;
      STATE.stats.armiesDefeated++;
      vfx.spawnRing(v.x, getTerrainHeight(v.x, v.z), v.z, 0xef5350, 7.0, 0.75);
      showToast(`Raid victorieux sur ${v.name} ! +350 Or, +300 Bois/Nourr., +30 Gemmes`, 'good');
      updateQuestsUI();
    } else {
      showToast(`Garnison trop forte (${garrison} troupes). Formez plus de troupes !`, 'warn');
    }
  };
  document.getElementById('npc-ally-btn').onclick = () => {
    if (STATE.resources.gold < 200) { showToast('Or insuffisant (200 Or requis).', 'warn'); return; }
    STATE.resources.gold -= 200;
    STATE.resources.mana += 120;
    playSfx('coin');
    closeModal();
    showToast(`Pacte signé avec ${v.name} ! +120 Mana & Commerce ouvert.`, 'good');
  };
  document.getElementById('npc-march-btn').onclick = () => {
    closeModal();
    playSfx('horn');
    CAM.freePan.set(v.x, 1.5, v.z);
    if (selectedArmies[0]) selectedArmies[0].orderMove(v.x + 8, v.z);
  };
}

function openOptionsModal() {
  openModal('⚙ Options du Jeu', `
    <div class="sub-card">
      <strong>Qualité Graphique 3D</strong>
      <div style="display:flex; gap:8px; margin-top:6px">
        <button class="btn ${META.options.quality === 'mobile' ? 'btn-success' : 'btn-ghost'}" id="opt-q-mob">📱 Mobile Fluide</button>
        <button class="btn ${META.options.quality === 'high' ? 'btn-success' : 'btn-ghost'}" id="opt-q-high">🖥 Haute Qualité</button>
      </div>
    </div>
    <div class="sub-card" style="display:flex; justify-content:space-between; align-items:center">
      <strong>Effets Sonores (SFX)</strong>
      <button class="btn ${isSfxEnabled() ? 'btn-success' : 'btn-ghost'}" id="opt-sfx">${isSfxEnabled() ? 'Activés' : 'Coupés'}</button>
    </div>
    <div class="sub-card" style="display:flex; justify-content:space-between; align-items:center">
      <strong>Ombres Dynamiques 3D</strong>
      <button class="btn ${META.options.shadows ? 'btn-success' : 'btn-ghost'}" id="opt-shadows">${META.options.shadows ? 'Activées' : 'Désactivées'}</button>
    </div>
    <div class="sub-card" style="display:flex; justify-content:space-between; align-items:center">
      <strong>Compteur FPS</strong>
      <button class="btn ${META.options.showFps ? 'btn-success' : 'btn-ghost'}" id="opt-fps">${META.options.showFps ? 'Affiché' : 'Masqué'}</button>
    </div>
  `);

  document.getElementById('opt-q-mob').onclick = () => {
    META.options.quality = 'mobile'; persistMetaSave(META); applyMetaVisuals(); openOptionsModal();
  };
  document.getElementById('opt-q-high').onclick = () => {
    META.options.quality = 'high'; persistMetaSave(META); applyMetaVisuals(); openOptionsModal();
  };
  document.getElementById('opt-sfx').onclick = () => {
    setSfxEnabled(!isSfxEnabled()); playSfx('click'); openOptionsModal();
  };
  document.getElementById('opt-shadows').onclick = () => {
    META.options.shadows = !META.options.shadows; persistMetaSave(META); applyMetaVisuals(); openOptionsModal();
  };
  document.getElementById('opt-fps').onclick = () => {
    META.options.showFps = !META.options.showFps; persistMetaSave(META); applyMetaVisuals(); openOptionsModal();
  };
}

function openMainMenu() {
  applyMetaVisuals();
  document.getElementById('main-menu-screen').classList.remove('hidden');
}

function showPrologue() {
  document.getElementById('prol-era').textContent = PROLOGUE_DATA.era;
  document.getElementById('prol-title').textContent = PROLOGUE_DATA.title;
  document.getElementById('prol-body').innerHTML = (PROLOGUE_DATA.panels || []).map((p) => `
    <div class="bd-panel" style="background:${p.bg}">
      <div class="bd-art">${p.sceneIcon}</div>
      <div class="bd-bubble-wrap">
        <div class="bd-speaker">${p.speaker}</div>
        <div class="bd-bubble">${p.text}</div>
      </div>
    </div>
  `).join('');
  const scr = document.getElementById('prologue-screen');
  scr.classList.remove('hidden');
  document.getElementById('btn-start-journey').onclick = () => {
    scr.classList.add('hidden');
    showToast('Départ de zéro ! Suivez Lyra : touchez votre Village pour construire votre 1er bâtiment 3D.', 'good');
  };
}

// Bind Main Menu buttons
document.getElementById('mm-btn-play').onclick = () => {
  document.getElementById('main-menu-screen').classList.add('hidden');
  if (!hasStartedPlaying) {
    hasStartedPlaying = true;
    showPrologue();
  }
};
document.getElementById('mm-btn-server').onclick = openServerSelectModal;
document.getElementById('mm-btn-profile').onclick = openProfileModal;
document.getElementById('mm-btn-shop').onclick = openShopModal;
document.getElementById('mm-btn-options').onclick = openOptionsModal;

async function boot() {
  const statusEl = document.getElementById('loading-status');
  const fillEl = document.getElementById('loading-fill');

  await loadAllModels((ratio, name) => {
    fillEl.style.width = `${Math.round(ratio * 100)}%`;
    statusEl.textContent = `Chargement 3D GLB (${Math.round(ratio * 100)}%) : ${name}.glb`;
  });

  world = buildFantasyWorld(scene);
  initWorldEntities();
  applyMetaVisuals();
  renderChat();
  checkTutorialProgress();
  renderLegionPanel();

  document.getElementById('loading-screen').classList.add('hidden');
  openMainMenu();

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    STATE.time += dt;

    world.update(dt, STATE.time, camera, CAM.target);
    updateAILordsAndEnemies(dt);
    allArmies.forEach((a) => a.update(dt, STATE.time, allArmies, camera, combatCallbacks));
    eventsMgr.update(dt, camera, playerArmies, STATE.viewMode === 'village');
    village.update(camera, STATE.time);
    vfx.update(dt);
    updateCamera(dt);
    updateHUD(dt);

    renderer.render(scene, camera);
  }
  animate();
}

boot();
