const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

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

test("WorldMap is the shared source for 3 rivers, 4 lakes and 11 bridge crossings", () => {
  assert.match(core, /const WORLD_RIVERS=\[/);
  assert.match(core, /WORLD_LAKES=\[/);
  assert.match(core, /WORLD_BRIDGES=\[/);
  assert.equal((core.match(/\.\.\.\[-420,-140,140,420\]\.map/g) || []).length, 2);
  assert.equal((core.match(/\.\.\.\[-360,0,360\]\.map/g) || []).length, 1);
  assert.match(core, /getHeight\(x,z\)\{return qn\(x,z\)\}/);
  assert.match(core, /isWater\(x,z\)\{/);
  assert.match(core, /isPassable\(x,z\)\{/);
  assert.match(core, /getBiome\(x,z\)\{/);
  assert.match(core, /getBridges\(\)\{return WORLD_BRIDGES\}/);
  assert.match(core, /function valdrisIsWater\(s,e\)\{return WorldMap\.isWater\(s,e\)\}/);
});

test("bridge collision, terrain height, rendered deck and minimap use identical bridge dimensions", () => {
  assert.match(core, /halfWidth:9\.5,halfDepth:5.2/);
  assert.match(core, /Math\.abs\(x-b\.x\)<=b\.halfWidth&&Math\.abs\(z-b\.z\)<=b\.halfDepth/);
  assert.match(core, /bridge\?qn\(s,e\)\+bridge\.deckOffset/);
  assert.match(core, /new qt\(bridge\.halfWidth\*2,\.7,bridge\.halfDepth\*2\)/);
  assert.match(core, /for\(const bridge of WorldMap\.getBridges\(\)\)/);
  assert.match(core, /for\(const river of WorldMap\.rivers\)/);
  assert.match(core, /for\(const lake of WorldMap\.lakes\)/);
});

test("bridge control rewards gold and environment uses correct biome assets", () => {
  assert.match(core, /WorldMap\.updateControl\(s,cn\)/);
  assert.match(core, /getBridgeBonus\("player"\)/);
  assert.match(core, /Qr\("env_rock"/);
  assert.match(core, /"env_tree_pine1"/);
  assert.match(core, /"env_tree_autumn"/);
  assert.match(core, /"env_tree_pine2"/);
});

function createTestWorldMap() {
  const dataStart = core.indexOf("const WORLD_RIVERS=");
  const dataEnd = core.indexOf(";function qn(", dataStart) + 1;
  const mapStart = core.indexOf("const WorldMap=");
  const mapEnd = core.indexOf(";window.WorldMap=WorldMap", mapStart);
  assert.ok(dataStart >= 0 && dataEnd > dataStart && mapStart >= 0 && mapEnd > mapStart);
  const declarations = core.slice(dataStart, dataEnd);
  const expression = core.slice(mapStart + "const WorldMap=".length, mapEnd);
  return vm.runInNewContext(`${declarations}\n(${expression})`, {
    yn: 1280,
    ja: 640,
    Ni: z => Math.sin(z * .042) * 8.5 + 3,
    qn: () => 0,
    ct: { clamp: (v, min, max) => Math.max(min, Math.min(max, v)) }
  });
}

test("A* navigation routes between river banks through a registered bridge only", () => {
  const map = createTestWorldMap();
  const z = 250;
  const center = map.rivers[0].center(z);
  const start = { x: center - 60, z };
  const end = { x: center + 60, z };
  const path = map.findPath(start.x, start.z, end.x, end.z);
  assert.ok(map.navGrid && map.navGrid.length > 0);
  assert.equal(map.navGrid.length, 128 * 128);
  assert.ok(path.length > 0, "A* must find a crossing");
  assert.ok(path.some(p => map.getBridgeAt(p.x, p.z)), "route must include a bridge cell");
  const route = [start, ...path, end];
  for (let segment = 1; segment < route.length; segment++) {
    const a = route[segment - 1], b = route[segment];
    const distance = Math.hypot(b.x - a.x, b.z - a.z);
    const steps = Math.ceil(distance / 2);
    for (let step = 0; step <= steps; step++) {
      const t = step / Math.max(1, steps);
      const x = a.x + (b.x - a.x) * t;
      const zz = a.z + (b.z - a.z) * t;
      assert.equal(map.isWater(x, zz), false, `route crosses water at ${x.toFixed(1)}, ${zz.toFixed(1)}`);
    }
  }
});

test("all army movement uses cached WorldMap A* waypoints and march lines", () => {
  assert.match(core, /findPath\(sx,sz,tx,tz\)/);
  assert.match(core, /WorldMap\.buildNavGrid\(\)/);
  assert.match(core, /const waypoint=this\._navPath&&this\._navPath\[this\._navIndex\]\|\|l/);
  assert.match(core, /this\.marchLine\.updatePath\(this\.pos,this\.attackTarget\.pos,Ut,this\._navPath\)/);
  assert.match(core, /this\.marchLine\.updatePath\(this\.pos,this\.gatherTarget\.pos,Ut,this\._navPath\)/);
});
