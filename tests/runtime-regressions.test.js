const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const core = fs.readFileSync("src/game-core.js", "utf8");
const tech = fs.readFileSync("src/modules/tech_tree.js", "utf8");

test("caravan cleanup never writes the read-only Ui.alive getter", () => {
  const start = core.indexOf("_cleanupCaravan(){");
  const end = core.indexOf("update(e,t,n,i){", start);
  assert.notEqual(start, -1);
  const cleanup = core.slice(start, end);
  assert.doesNotMatch(cleanup, /\.alive\s*=/);
  assert.match(cleanup, /removeInPlace\(this\.enemyArmies\)/);
  assert.match(cleanup, /removeInPlace\(this\.allArmies\)/);
  assert.match(cleanup, /t\.dispose\(\)/);
});

test("Ui lifecycle disposal removes instance objects without disposing GLB cache geometry", () => {
  assert.match(core, /dispose\(\)\{if\(this\._disposed\)/);
  const start = core.indexOf("dispose(){if(this._disposed)");
  const end = core.indexOf("get alive()", start);
  const disposer = core.slice(start, end);
  assert.match(disposer, /this\.tag\.remove/);
  assert.match(disposer, /this\.marchLine\.dispose/);
  assert.doesNotMatch(disposer, /traverse\([^)]*geometry\.dispose/);
});

test("placement cancellation disposes only ghost-owned resources", () => {
  const start = core.indexOf("cancelPlacement(){");
  const end = core.indexOf("getUpgradeCost(", start);
  const cancel = core.slice(start, end);
  assert.match(cancel, /isOwnedByGhost/);
  assert.doesNotMatch(cancel, /if\(e\.geometry\)e\.geometry\.dispose/);
  assert.match(core, /borderGeometry\.userData\.isOwnedByGhost/);
  assert.match(core, /E\.userData\.isOwnedByGhost/);
});

test("VFX particles and projectiles reuse pooled materials", () => {
  assert.match(core, /getPooledMaterial\(e\)/);
  assert.match(core, /this\.getPooledMaterial\(i\)/);
  assert.match(core, /this\.getPooledMaterial\(n\)/);
  assert.doesNotMatch(core, /n\.mat\.dispose\(\),n\.onHit/);
});

test("march-line distances are recalculated only after significant movement", () => {
  assert.match(core, /lastStart\.distanceToSquared\(c\)>.36\|\|lastEnd\.distanceToSquared\(u\)>.36/);
  assert.match(core, /a\.computeLineDistances\(\)/);
});

test("building upgrades preserve proportions and add tier visuals", () => {
  assert.match(core, /e\.modelGroup\.scale\.setScalar\(1\+\(e\.lvl-1\)\*\.018\)/);
  assert.match(core, /e\.upgradeDecor=decor/);
  assert.match(core, /baseMesh:c/);
  assert.match(core, /e\.baseMesh&&e\.baseMesh\.material/);
});

test("technology state is cached instead of parsed inside the economy tick", () => {
  assert.match(core, /window\.__VALDRIS_TECH_LEVELS__/);
  assert.doesNotMatch(core, /JSON\.parse\(localStorage\.getItem\("valdris-unit-technologies-v1"\)\|\|"\{\}"\)\.levels\?\.\[k\]/);
  assert.match(tech, /window\.__VALDRIS_TECH_LEVELS__=levels/);
});

test("camera bounds derive from the 1280 world and shadows follow the camera", () => {
  assert.match(core, /WORLD_LIMIT=yn\/2-40/);
  assert.match(core, /PLAYER_HOME=\{x:-34,z:32\}/);
  assert.match(core, /Cn=new zt\(44,window\.innerWidth\/window\.innerHeight,\.5,1200\)/);
  assert.match(core, /window\.__VALDRIS_SUN_LIGHT__/);
  assert.doesNotMatch(core, /O\.viewMode==="village"\?18:66/);
});
