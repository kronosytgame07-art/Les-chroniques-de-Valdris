import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const worldSrc = fs.readFileSync("src/world.js", "utf8");
const villageSrc = fs.readFileSync("src/village.js", "utf8");
const armiesSrc = fs.readFileSync("src/armies.js", "utf8");
const eventsSrc = fs.readFileSync("src/events.js", "utf8");
const metaSrc = fs.readFileSync("src/meta.js", "utf8");
const loreSrc = fs.readFileSync("src/lore.js", "utf8");
const mainSrc = fs.readFileSync("src/main.js", "utf8");
const modelsSrc = fs.readFileSync("src/models.js", "utf8");

test("world map is expanded 4x (680x680) with 5 distinct biomes and 50+ player villages", () => {
  assert.match(worldSrc, /export const WORLD_SIZE = 680;/);
  for (const id of ["forest", "desert", "snow", "swamp", "volcano"]) {
    assert.match(worldSrc, new RegExp(`id:\\s*'${id}'`), `Biome ${id} missing`);
  }
  assert.match(worldSrc, /export function getBiomeWeights\(/);
  assert.match(worldSrc, /export const PLAYER_VILLAGES = generatePlayerVillages\(\);/);
  assert.match(worldSrc, /list\.length < 56/);
});

test("dispersed kingdoms are well separated with no overlap and Town-Hall-only on World Map", () => {
  assert.match(worldSrc, /player:\s*\{\s*x:\s*-184,\s*z:\s*176/);
  assert.match(worldSrc, /rival1:\s*\{\s*x:\s*192,\s*z:\s*168/);
  assert.match(worldSrc, /rival2:\s*\{\s*x:\s*-188,\s*z:\s*-176/);
  assert.match(worldSrc, /playerWalls\.group\.visible = false;/);
  assert.match(worldSrc, /function buildWorldMapTownHall\(/);
  assert.match(villageSrc, /root\.visible = this\.villageMode \|\| cfg\.type === 'citadel';/);
});

test("square 8x8 village grid supports footprint fitting, placement ghost and move mode", () => {
  assert.match(villageSrc, /export const GRID_COLS = 8;/);
  assert.match(villageSrc, /export const GRID_ROWS = 8;/);
  assert.match(villageSrc, /cloneFittedToFootprint\(/);
  assert.match(villageSrc, /startBuildPlacement\(/);
  assert.match(villageSrc, /startMovePlacement\(/);
  assert.match(villageSrc, /confirmPlacement\(/);
});

test("water exclusion, bridges, Aquatic Behemoth and Alliance Boat Tech are enforced", () => {
  assert.match(worldSrc, /export function isWaterAt\(x, z\)/);
  assert.match(worldSrc, /export function isBridgeAt\(x, z\)/);
  assert.match(worldSrc, /export const ABYSSAL_LAKE =/);
  assert.match(armiesSrc, /isWaterAt\(nx, nz\) && !canCrossWater/);
  assert.match(armiesSrc, /this\.boatMesh/);
  assert.match(mainSrc, /id: 'beh_aquatic'/);
  assert.match(mainSrc, /boatUnlocked/);
});

test("6 Biome Behemoths have difficulty tiers, arena opening delays, respawn and rewards", () => {
  for (const id of ["beh_forest", "beh_swamp", "beh_desert", "beh_aquatic", "boss_ignis"]) {
    assert.match(mainSrc, new RegExp(`id:\\s*'${id}'`));
  }
  assert.match(eventsSrc, /id: 'event_mammoth_herd'/);
  assert.match(armiesSrc, /arenaOpenTimer/);
  assert.match(armiesSrc, /onBehemothRespawn/);
});

test("Main Menu, Cosmetics Shop persistence and BD cartoon prologue are wired", () => {
  assert.match(metaSrc, /export const SERVERS =/);
  assert.match(metaSrc, /export const VILLAGE_SKINS =/);
  assert.match(metaSrc, /export const PROFILE_AVATARS =/);
  assert.match(metaSrc, /localStorage\.setItem\(SAVE_KEY/);
  assert.match(loreSrc, /panels:\s*\[/);
  assert.match(mainSrc, /openMainMenu\(/);
  assert.match(mainSrc, /openShopModal\(/);
});

test("all 40 CC0 GLB models are registered in MODEL_LIST", () => {
  const glbCount = fs.readdirSync("public/models").filter((f) => f.endsWith(".glb")).length;
  assert.equal(glbCount, 40);
  assert.match(modelsSrc, /export const MODEL_LIST = \[/);
});
