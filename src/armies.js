import * as THREE from 'three';
import { createAnimatedUnit, createCavalryUnit } from './models.js';
import { getWalkableHeight, isWaterAt, WORLD_HALF } from './world.js';

const MAP_LIMIT = WORLD_HALF - 12;

/**
 * Formation offsets (local X right, local Z back; army faces +Z)
 */
const FORMATIONS = {
  infantry: [
    [0, 1.9],                         // Commander front center
    [-2.4, -0.4], [2.4, -0.4],
    [-1.4, -2.5], [1.4, -2.5]
  ],
  archers: [
    [0, 1.8],                         // Commander front center
    [-2.6, -0.5], [2.6, -0.5],
    [-1.4, -2.4], [1.4, -2.4]
  ],
  cavalry: [
    [0, 2.7],                         // Commander front tip of wedge
    [-3.1, -0.5], [3.1, -0.5],
    [0, -3.2]
  ],
  mages: [
    [0, 1.8],
    [-2.4, -0.6], [2.4, -0.6],
    [0, -2.4]
  ],
  barbarians: [
    [0, 1.6],                         // Warlord chief
    [-2.3, -0.7], [2.3, -0.7],
    [0, -2.4]
  ],
  boss: [
    [0, 0],                           // Ignis Dragon Boss
    [-5.5, -3.8], [5.5, -3.8]         // Escort Volcanic Bats
  ],
  mammoth: [
    [0, 0.8],                         // Giant Alpha Mammoth (6.2m)
    [-5.2, -3.2], [5.2, -3.2]         // 2 Herd Mammoths
  ],
  behemoth_forest: [
    [0, 0.6],
    [-4.2, -2.6], [4.2, -2.6]
  ],
  behemoth_desert: [
    [0, 0.6],
    [-4.2, -2.6], [4.2, -2.6]
  ],
  behemoth_swamp: [
    [0, 0.4],
    [-4.6, -3.0], [4.6, -3.0]
  ],
  behemoth_aquatic: [
    [0, 0],
    [-4.8, -3.4], [4.8, -3.4]
  ]
};

export class Army {
  constructor(scene, vfx, tagsLayer, cfg) {
    this.scene = scene;
    this.vfx = vfx;
    this.id = cfg.id;
    this.name = cfg.name;
    this.commanderName = cfg.commanderName;
    this.faction = cfg.faction;       // 'player' | 'rival1' | 'rival2' | 'barbarian' | 'boss' | 'event'
    this.lordId = cfg.lordId || null; // 'rival1' | 'rival2'
    this.unitType = cfg.unitType;     // 'infantry' | 'archers' | 'cavalry' | 'mages' | 'barbarians' | 'boss' | 'mammoth' | 'behemoth_*'
    this.isBehemoth = !!cfg.isBehemoth;
    this.isAquatic = !!cfg.isAquatic;
    this.biomeId = cfg.biomeId || null;
    this.biomeName = cfg.biomeName || null;
    this.difficulty = cfg.difficulty || null;
    this.arenaOpenTimer = cfg.arenaOpenTimer || 0;
    this.rewards = cfg.rewards || null;
    this.respawnDelay = cfg.respawnDelay || 45;
    this.isBoss = !!cfg.isBoss || cfg.unitType === 'boss' || cfg.unitType === 'mammoth' || this.isBehemoth;
    this.isMammoth = cfg.unitType === 'mammoth';
    this.color = cfg.color;
    this.hex = cfg.hex;

    this.maxTroops = cfg.maxTroops;
    this.troops = cfg.maxTroops;
    this.atkPerSec = cfg.atkPerSec;
    this.range = cfg.range;
    this.speed = cfg.speed;
    this.ultName = cfg.ultName || 'Frappe Héroïque';
    this.rage = 0;
    this.shield = 0;

    this.home = new THREE.Vector3(cfg.x, getWalkableHeight(cfg.x, cfg.z), cfg.z);
    this.pos = this.home.clone();
    this.yaw = cfg.yaw || 0;

    // Orders & AI state
    this.selected = false;
    this.state = 'idle'; // 'idle' | 'marching' | 'fighting' | 'gathering' | 'returning' | 'defeated'
    this.moveTarget = null;
    this.attackTarget = null;   // another Army
    this.gatherTarget = null;   // a resourceNode from world.js
    this.gatherCarry = 0;
    this.atkTimer = 0;
    this.respawnTimer = 0;
    this.telegraph = null;
    this.aoeCd = 5.5;
    this.isDefending = false;
    this.waterBlockedNotified = false;
    this.patrolTarget = this.home.clone();

    // 3D Root Group & Selection Ring (Clash-style larger, bolder troops!)
    this.group = new THREE.Group();
    this.group.scale.setScalar(this.isBoss ? 1.18 : 1.26);
    this.scene.add(this.group);

    // Grounded contact shadow disc under every army formation
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(this.isBoss ? 4.4 : 2.6, 20),
      new THREE.MeshBasicMaterial({ color: 0x101c0a, transparent: true, opacity: 0.34, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.08;
    this.group.add(shadowDisc);

    // 3D Wooden Boat / Transport Raft (shown when crossing water with Alliance Boat Tech!)
    this.boatMesh = null;
    if (!this.isAquatic && !this.isBoss) {
      const boat = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 6.2), woodMat);
      hull.position.y = 0.15;
      boat.add(hull);
      const prow = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.0, 4), woodMat);
      prow.rotation.x = Math.PI * 0.5;
      prow.rotation.y = Math.PI * 0.25;
      prow.position.set(0, 0.25, 3.8);
      boat.add(prow);
      boat.visible = false;
      this.scene.add(boat);
      this.boatMesh = boat;
    }

    const ringRadius = this.isBoss ? 6.4 : (this.unitType === 'cavalry' ? 4.8 : 3.9);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: this.color, transparent: true, opacity: this.faction === 'player' ? 0.55 : 0.35, side: THREE.DoubleSide, depthWrite: false
    });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(ringRadius - 0.35, ringRadius, 36), this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.set(this.pos.x, this.pos.y + 0.16, this.pos.z);
    this.scene.add(this.ring);

    this.marchLine = vfx.createMarchLine(this.color);

    // Spawn 3D Squad Units in Real Formation!
    this.soldiers = [];
    this._buildSquad(cfg);

    // Floating Rise of Kingdoms Tactical Army Banner
    this.tag = document.createElement('div');
    this.tag.className = `army-banner ${this.faction === 'player' ? 'player' : ''} ${this.isBoss ? 'boss' : ''}`;
    this.tag.innerHTML = `
      <div class="ab-top">
        <span class="ab-badge" style="background:${this.hex}">${cfg.badge || '⚔'}</span>
        <span class="ab-name">${this.name}</span>
        <span class="ab-count">${this.troops.toLocaleString('fr-FR')}</span>
      </div>
      <div class="ab-bars">
        <div class="ab-hp"><div class="ab-hp-fill" style="width:100%; background:${this.hex}"></div></div>
        ${(this.faction === 'player' || this.lordId || this.isBoss) ? '<div class="ab-rage"><div class="ab-rage-fill" style="width:0%"></div></div>' : ''}
      </div>
      <div class="ab-status"></div>
    `;
    tagsLayer.appendChild(this.tag);
  }

  _buildSquad(cfg) {
    const offsets = FORMATIONS[this.unitType] || FORMATIONS.infantry;
    offsets.forEach(([ox, oz], idx) => {
      const isCmd = idx === 0;
      let rig;

      if (this.unitType === 'cavalry') {
        rig = createCavalryUnit(
          isCmd ? 'hero_paladin' : 'unit_infantry',
          isCmd ? 'horse_white' : 'horse_brown',
          isCmd ? 3.2 : 2.85,
          {
            tintMainHex: cfg.tintHex,
            rightWeapon: { model: 'wpn_spear', length: 3.2, rot: [Math.PI * 0.36, 0, 0], pos: [0, 0.08, 0.05] },
            leftWeapon: { model: isCmd ? 'wpn_shield_gold' : 'wpn_shield', length: 1.25, rot: [0, Math.PI * 0.5, 0], pos: [0.05, 0.06, 0.08] }
          }
        );
      } else if (this.unitType === 'mammoth') {
        rig = createAnimatedUnit('event_mammoth', isCmd ? 6.2 : 4.2, { castShadow: isCmd });
      } else if (this.unitType === 'behemoth_forest') {
        rig = createAnimatedUnit(isCmd ? 'hero_paladin' : 'enemy_goblin', isCmd ? 5.6 : 3.2, {
          tintMainHex: isCmd ? 0x2e7d32 : 0x4caf50,
          castShadow: isCmd,
          rightWeapon: { model: 'wpn_axe', length: isCmd ? 3.2 : 1.9, rot: [Math.PI * 0.5, 0, 0], pos: [0, 0.08, 0.06] },
          leftWeapon: isCmd ? { model: 'wpn_shield_gold', length: 2.2, rot: [0, Math.PI * 0.5, 0], pos: [0, 0.04, 0.08] } : null
        });
      } else if (this.unitType === 'behemoth_desert') {
        rig = createAnimatedUnit(isCmd ? 'hero_malakor' : 'enemy_goblin', isCmd ? 5.8 : 3.2, {
          tintMainHex: isCmd ? 0xd97706 : 0xf59e0b,
          castShadow: isCmd,
          rightWeapon: { model: 'wpn_spear', length: isCmd ? 3.8 : 2.2, rot: [Math.PI * 0.45, 0, 0], pos: [0, 0.08, 0.06] },
          leftWeapon: isCmd ? { model: 'wpn_shield_gold', length: 2.2, rot: [0, Math.PI * 0.5, 0], pos: [0, 0.04, 0.08] } : null
        });
      } else if (this.unitType === 'behemoth_swamp') {
        rig = createAnimatedUnit('Bat', isCmd ? 5.4 : 2.9, {
          tintMainHex: isCmd ? 0x7e22ce : 0x581c87,
          castShadow: isCmd
        });
      } else if (this.unitType === 'behemoth_aquatic') {
        if (isCmd) {
          rig = createAnimatedUnit('Dragon', 7.8, { castShadow: true });
          rig.root.traverse((o) => {
            if (o.isMesh && o.material) {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              mats.forEach((m) => {
                m.color.setHex(0x0284c7);
                m.emissive = new THREE.Color(0x0ea5e9);
                m.emissiveIntensity = 0.42;
              });
            }
          });
        } else {
          rig = createAnimatedUnit('Bat', 2.8, { tintMainHex: 0x0ea5e9, contactShadow: false });
        }
      } else if (this.unitType === 'boss') {
        if (isCmd) {
          rig = createAnimatedUnit('Dragon', 8.4, { castShadow: true });
          rig.root.traverse((o) => {
            if (o.isMesh && o.material) {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              mats.forEach((m) => {
                m.roughness = Math.min(m.roughness ?? 0.6, 0.52);
                m.emissive = new THREE.Color(0x4a1608);
                m.emissiveIntensity = 0.45;
              });
            }
          });
        } else {
          rig = createAnimatedUnit('Bat', 2.6, { contactShadow: false });
        }
      } else if (this.unitType === 'archers') {
        rig = createAnimatedUnit(isCmd ? (cfg.cmdModel || 'unit_archer') : 'unit_archer', isCmd ? 3.25 : 2.8, {
          tintMainHex: cfg.tintHex,
          leftWeapon: { model: isCmd ? 'wpn_bow_gold' : 'wpn_bow', length: 1.85, rot: [0, 0, Math.PI * 0.5], pos: [0, 0.04, 0.06] }
        });
      } else if (this.unitType === 'mages') {
        rig = createAnimatedUnit(isCmd ? (cfg.cmdModel || 'hero_morwenna') : 'unit_archer', isCmd ? 3.3 : 2.8, {
          tintMainHex: cfg.tintHex,
          rightWeapon: { model: 'wpn_sword_gold', length: 1.65, rot: [Math.PI * 0.5, 0, 0], pos: [0, 0.08, 0.06] }
        });
      } else if (this.unitType === 'barbarians') {
        rig = createAnimatedUnit('enemy_goblin', isCmd ? 3.1 : 2.45, {
          tintMainHex: isCmd ? 0x991b1b : null,
          rightWeapon: { model: 'wpn_axe', length: isCmd ? 1.95 : 1.55, rot: [Math.PI * 0.5, 0, 0], pos: [0, 0.08, 0.06] },
          leftWeapon: isCmd ? { model: 'wpn_shield', length: 1.35, rot: [0, Math.PI * 0.5, 0], pos: [0, 0.04, 0.08] } : null
        });
      } else {
        // Infantry (Player / Malakor / Sanctuary Guards)
        rig = createAnimatedUnit(isCmd ? (cfg.cmdModel || 'hero_paladin') : (cfg.soldierModel || 'unit_infantry'), isCmd ? 3.3 : 2.85, {
          tintMainHex: cfg.tintHex,
          rightWeapon: { model: isCmd ? (cfg.cmdWeapon || 'wpn_sword_gold') : (cfg.soldierWeapon || 'wpn_sword'), length: 1.85, rot: [Math.PI * 0.5, 0, 0], pos: [0, 0.08, 0.06] },
          leftWeapon: { model: isCmd ? 'wpn_shield_gold' : 'wpn_shield', length: 1.35, rot: [0, Math.PI * 0.5, 0], pos: [0, 0.04, 0.08] }
        });
      }

      const wx = this.pos.x + ox;
      const wz = this.pos.z + oz;
      const wy = getWalkableHeight(wx, wz) + (this.isBoss && !isCmd ? 2.8 : 0);
      rig.group.position.set(wx, wy, wz);
      rig.group.rotation.y = this.yaw;
      this.group.add(rig.group);

      // Threshold of troop ratio below which this non-commander soldier visibly falls!
      const fallRatio = isCmd ? 0.0 : (idx / offsets.length) * 0.86;
      this.soldiers.push({
        rig, isCmd, ox, oz, fallRatio, fallen: false,
        isFlying: this.isBoss && !isCmd,
        pos: new THREE.Vector3(wx, wy, wz),
        yaw: this.yaw
      });
    });
  }

  get alive() {
    return this.state !== 'defeated' && this.troops > 0;
  }

  get isArenaOpen() {
    return this.arenaOpenTimer <= 0;
  }

  setSelected(sel) {
    this.selected = sel;
    this.ringMat.opacity = sel ? 0.95 : (this.faction === 'player' ? 0.48 : 0.30);
    this.ringMat.color.setHex(sel ? 0xffe07d : this.color);
    this.tag.classList.toggle('selected', sel);
  }

  orderMove(x, z) {
    if (!this.alive) return;
    this.attackTarget = null;
    this.gatherTarget = null;
    this.moveTarget = new THREE.Vector3(
      THREE.MathUtils.clamp(x, -MAP_LIMIT, MAP_LIMIT),
      getWalkableHeight(x, z),
      THREE.MathUtils.clamp(z, -MAP_LIMIT, MAP_LIMIT)
    );
    this.state = 'marching';
  }

  orderAttack(targetArmy) {
    if (!this.alive || !targetArmy || !targetArmy.alive || targetArmy === this) return;
    this.gatherTarget = null;
    this.moveTarget = null;
    this.attackTarget = targetArmy;
    this.state = 'marching';
  }

  orderGather(node) {
    if (!this.alive || !node || node.amount <= 0) return;
    this.attackTarget = null;
    this.moveTarget = null;
    this.gatherTarget = node;
    this.state = 'marching';
  }

  orderReturnHome() {
    if (!this.alive) return;
    this.attackTarget = null;
    this.gatherTarget = null;
    this.moveTarget = this.home.clone();
    this.state = 'returning';
  }

  takeDamage(rawDmg, attacker, callbacks) {
    if (!this.alive) return;
    const myStats = callbacks.getCmdStats ? callbacks.getCmdStats(this) : null;
    const defMult = myStats ? Math.max(0.45, 1 - (myStats.def || 0)) : 1.0;
    let dmg = rawDmg * defMult;
    if (this.shield > 0) {
      const abs = Math.min(this.shield, dmg);
      this.shield -= abs; dmg -= abs;
    }
    this.troops = Math.max(0, Math.round(this.troops - dmg));
    this.rage = Math.min(100, this.rage + 5.5);

    // Visibly fell soldiers as troop count drops!
    const ratio = this.troops / this.maxTroops;
    this.soldiers.forEach((s) => {
      if (!s.fallen && ratio <= s.fallRatio) {
        s.fallen = true;
        if (s.rig.isCavalry) s.rig.play('death');
        else s.rig.play(['Death', 'Death_A', 'Die_L'], { loop: false, clamp: true, fade: 0.12, force: true });
      }
    });

    if (callbacks.onDamaged) callbacks.onDamaged(this, attacker, dmg);

    if (this.troops <= 0) {
      this.state = 'defeated';
      this.attackTarget = null;
      this.moveTarget = null;
      this.gatherTarget = null;
      this.marchLine.hide();
      if (this.telegraph) { this.telegraph.dispose(); this.telegraph = null; }
      this.soldiers.forEach((s) => {
        s.fallen = true;
        if (s.rig.isCavalry) s.rig.play('death');
        else s.rig.play(['Death', 'Death_A', 'Die_L'], { loop: false, clamp: true, fade: 0.12, force: true });
      });
      this.respawnTimer = this.isBehemoth ? this.respawnDelay : (this.isBoss ? 35 : (this.faction === 'player' ? 12 : 24));
      if (callbacks.onDefeated) callbacks.onDefeated(this, attacker);
    }
  }

  healTroops(amount) {
    if (this.state === 'defeated') return;
    this.troops = Math.min(this.maxTroops, Math.round(this.troops + amount));
    const ratio = this.troops / this.maxTroops;
    this.soldiers.forEach((s) => {
      if (s.fallen && ratio > s.fallRatio) {
        s.fallen = false;
        if (s.rig.isCavalry) s.rig.play('idle');
        else s.rig.play(['Idle'], { force: true });
      }
    });
  }

  reviveAtHome() {
    this.troops = this.maxTroops;
    this.rage = 0;
    this.shield = 0;
    this.state = 'idle';
    this.pos.copy(this.home);
    this.soldiers.forEach((s) => {
      s.fallen = false;
      const wx = this.pos.x + s.ox, wz = this.pos.z + s.oz;
      s.pos.set(wx, getWalkableHeight(wx, wz) + (s.isFlying ? 2.8 : 0), wz);
      s.rig.group.position.copy(s.pos);
      if (s.rig.isCavalry) s.rig.play('idle');
      else s.rig.play(['Idle'], { force: true });
    });
    this.vfx.spawnRing(this.pos.x, this.pos.y, this.pos.z, 0x43cc7e, 4.5, 0.7);
  }

  triggerCommanderSkill(allArmies, callbacks) {
    if (!this.alive || this.rage < 100) return false;
    this.rage = 0;
    const tgt = this.attackTarget && this.attackTarget.alive ? this.attackTarget : null;
    const cx = tgt ? tgt.pos.x : this.pos.x;
    const cz = tgt ? tgt.pos.z : this.pos.z;
    const cy = getWalkableHeight(cx, cz);

    if (this.unitType === 'infantry') {
      // Égide Solaire: Shield + AoE shockwave!
      this.shield = Math.round(this.maxTroops * 0.24);
      this.vfx.spawnDome(this.pos.x, this.pos.y, this.pos.z, 0xf7da88, 4.4, 1.0);
      this.vfx.spawnRing(this.pos.x, this.pos.y, this.pos.z, 0xf7da88, 9.5, 0.75);
      this.vfx.spawnBurst(this.pos.x, this.pos.y + 0.8, this.pos.z, 0xf7da88, 20, 9);
    } else if (this.unitType === 'archers') {
      // Pluie de Flèches: Massive 14-arrow glowing barrage!
      const origins = [];
      for (let i = 0; i < 14; i++) {
        const s = this.soldiers[i % this.soldiers.length];
        origins.push(s.pos);
      }
      this.vfx.spawnVolley({
        origins, target: new THREE.Vector3(cx, cy, cz), color: 0x62f5a2, isArrow: true, arc: 5.5, spread: 4.5,
        onHit: () => this.vfx.spawnRing(cx, cy, cz, 0x43cc7e, 7.5, 0.65)
      });
    } else if (this.unitType === 'cavalry') {
      // Charge Foudroyante: Thunder shockwave!
      this.vfx.spawnRing(cx, cy, cz, 0x4dd4f0, 9.0, 0.7);
      this.vfx.spawnBurst(cx, cy + 0.8, cz, 0x4dd4f0, 22, 10);
    } else {
      // Arcane Meteor / Warlord Slam
      this.vfx.spawnRing(cx, cy, cz, this.color, 8.5, 0.75);
      this.vfx.spawnBurst(cx, cy + 0.8, cz, this.color, 20, 9);
    }

    const st = callbacks.getCmdStats ? callbacks.getCmdStats(this) : null;
    const skMult = 1 + (st ? st.skillDmg : 0);
    const pveMult = (tgt && (tgt.faction === 'barbarian' || tgt.faction === 'boss' || tgt.faction === 'event') && st) ? (1 + st.pve) : 1.0;
    const burstDmg = this.atkPerSec * 3.1 * skMult * pveMult * (0.45 + 0.55 * (this.troops / this.maxTroops));
    if (tgt) {
      tgt.takeDamage(burstDmg, this, callbacks);
    }
    if (callbacks.onSkillCast) callbacks.onSkillCast(this);
    return true;
  }

  update(dt, time, allArmies, camera, callbacks) {
    if (this.arenaOpenTimer > 0) {
      this.arenaOpenTimer = Math.max(0, this.arenaOpenTimer - dt);
      if (this.arenaOpenTimer === 0 && callbacks.onArenaOpen) {
        callbacks.onArenaOpen(this);
      }
    }

    if (this.state === 'defeated') {
      this.group.visible = false;
      this.tag.style.display = 'none';
      this.ring.visible = false;
      if (this.boatMesh) this.boatMesh.visible = false;
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.group.visible = true;
        this.ring.visible = true;
        this.reviveAtHome();
        if (this.isBehemoth && callbacks.onBehemothRespawn) callbacks.onBehemothRespawn(this);
      }
      return;
    }

    // Distance visibility & skeletal animation LOD (huge mobile & software WebGL speedup!)
    const camDistSq = camera.position.distanceToSquared(this.pos);
    const inRenderRange = camDistSq < (this.isBoss ? 155 * 155 : 125 * 125);
    this.group.visible = inRenderRange;
    this.ring.visible = inRenderRange;
    if (inRenderRange) {
      this.soldiers.forEach((s) => {
        if (s.rig.isCavalry) s.rig.update(dt);
        else if (s.rig.mixer) s.rig.mixer.update(dt);
      });
    }
    this.atkTimer = Math.max(0, this.atkTimer - dt);

    // Passive heal when idle near home fortress
    if (this.state === 'idle' && this.troops < this.maxTroops && this.pos.distanceTo(this.home) < 12) {
      this.healTroops(this.maxTroops * 0.08 * dt);
    }

    // Resolve movement / combat / gathering
    let desiredPos = null;
    let fightingNow = false;

    if (this.attackTarget) {
      if (!this.attackTarget.alive) {
        this.attackTarget = null;
        this.state = 'idle';
        this.marchLine.hide();
      } else {
        const dx = this.attackTarget.pos.x - this.pos.x;
        const dz = this.attackTarget.pos.z - this.pos.z;
        const dist = Math.hypot(dx, dz);
        const engageRange = this.range + (this.attackTarget.isBoss ? 5.2 : 2.6);
        this.yaw = Math.atan2(dx, dz);

        if (dist > engageRange) {
          this.state = 'marching';
          desiredPos = this.attackTarget.pos;
          this.marchLine.updatePath(this.pos, this.attackTarget.pos, getWalkableHeight);
        } else {
          this.state = 'fighting';
          fightingNow = true;
          this.marchLine.hide();

          // Boss Dragon AoE Fire Breath Telegraph!
          if (this.isBoss) {
            if (this.telegraph) {
              if (this.telegraph.update(dt)) {
                const tx = this.telegraph.group.position.x, ty = this.telegraph.group.position.y, tz = this.telegraph.group.position.z;
                this.vfx.spawnRing(tx, ty, tz, 0xff5722, 8.2, 0.7);
                this.vfx.spawnBurst(tx, ty + 0.6, tz, 0xff6d3a, 24, 10);
                allArmies.forEach((other) => {
                  if (other.alive && other !== this && Math.hypot(other.pos.x - tx, other.pos.z - tz) < 8.6) {
                    other.takeDamage(1450, this, callbacks);
                  }
                });
                this.telegraph.dispose(); this.telegraph = null; this.aoeCd = 7.5;
              }
            } else {
              this.aoeCd -= dt;
              if (this.aoeCd <= 0) {
                this.telegraph = this.vfx.createTelegraph(this.attackTarget.pos.x, this.attackTarget.pos.y, this.attackTarget.pos.z, this.isMammoth ? 7.2 : 8.0, 2.6);
                this.soldiers[0].rig.play(this.isMammoth ? ['Stomp', 'HeadShake'] : ['Dragon_Attack2', '2H_Melee_Attack_Chop'], { loop: false, force: true });
                if (callbacks.onBossTelegraph) callbacks.onBossTelegraph(this);
              }
            }
          }

          if (this.atkTimer <= 0) {
            this.atkTimer = this.isBoss ? 1.65 : 1.15;
            const liveRatio = 0.35 + 0.65 * (this.troops / this.maxTroops);
            const st = callbacks.getCmdStats ? callbacks.getCmdStats(this) : null;
            const isPve = this.attackTarget && (this.attackTarget.faction === 'barbarian' || this.attackTarget.faction === 'boss' || this.attackTarget.faction === 'event');
            const pveMult = (isPve && st) ? (1 + st.pve) : 1.0;
            const rageMult = st ? (1 + st.rage) : 1.0;
            const dmg = this.atkPerSec * this.atkTimer * liveRatio * pveMult * (callbacks.getAtkBonus ? callbacks.getAtkBonus(this) : 1);
            this.rage = Math.min(100, this.rage + 18 * rageMult);

            // Trigger synchronized squad attack animations!
            const activeOrigins = [];
            this.soldiers.forEach((s) => {
              if (s.fallen) return;
              activeOrigins.push(s.pos);
              if (s.rig.isCavalry) s.rig.play('attack');
              else if (this.isMammoth) s.rig.play(['TrunkSwing_L', 'Stomp', 'HeadShake'], { loop: false, force: true });
              else if (this.isBoss && s.isCmd) s.rig.play(['2H_Melee_Attack_Chop', 'Dragon_Attack2'], { loop: false, force: true });
              else if (this.unitType === 'archers' || this.unitType === 'mages') s.rig.play(['Shoot_OneHanded', 'Punch'], { loop: false, speed: 1.25, force: true });
              else s.rig.play(['SwordSlash', 'Punch'], { loop: false, speed: 1.2, force: true });
            });

            if (this.unitType === 'archers' || this.unitType === 'mages') {
              const targetRef = this.attackTarget;
              this.vfx.spawnVolley({
                origins: activeOrigins,
                target: targetRef.pos,
                color: this.color,
                isArrow: this.unitType === 'archers',
                arc: this.unitType === 'archers' ? 3.5 : 1.8,
                onHit: () => { if (targetRef.alive) targetRef.takeDamage(dmg, this, callbacks); }
              });
            } else {
              this.vfx.spawnBurst(this.attackTarget.pos.x, this.attackTarget.pos.y + 0.8, this.attackTarget.pos.z, this.color, 6, 4.5);
              this.attackTarget.takeDamage(dmg, this, callbacks);
            }

            // Auto-cast Commander Skill when Rage hits 100% (just like Rise of Kingdoms!)
            if (this.rage >= 100) {
              this.triggerCommanderSkill(allArmies, callbacks);
            }
          }
        }
      }
    } else if (this.gatherTarget) {
      if (this.gatherTarget.amount <= 0) {
        this.gatherTarget = null;
        this.orderReturnHome();
      } else {
        const dist = Math.hypot(this.gatherTarget.pos.x - this.pos.x, this.gatherTarget.pos.z - this.pos.z);
        if (dist > 4.2) {
          this.state = 'marching';
          desiredPos = this.gatherTarget.pos;
          this.marchLine.updatePath(this.pos, this.gatherTarget.pos, getWalkableHeight);
        } else {
          this.state = 'gathering';
          this.marchLine.hide();
          const st = callbacks.getCmdStats ? callbacks.getCmdStats(this) : null;
          const gatherMult = 1 + (st ? st.gather : 0);
          const mined = Math.min(this.gatherTarget.amount, 38 * gatherMult * dt);
          this.gatherTarget.amount -= mined;
          if (callbacks.onGather) callbacks.onGather(this, this.gatherTarget.type, mined);
        }
      }
    } else if (this.moveTarget) {
      const dist = Math.hypot(this.moveTarget.x - this.pos.x, this.moveTarget.z - this.pos.z);
      if (dist > 1.2) {
        desiredPos = this.moveTarget;
        this.marchLine.updatePath(this.pos, this.moveTarget, getWalkableHeight);
      } else {
        this.moveTarget = null;
        this.state = 'idle';
        this.marchLine.hide();
      }
    } else {
      this.marchLine.hide();
    }

    // Move Army center if marching (with Water Exclusion & Alliance Boat Tech!)
    const canCrossWater = this.isAquatic || (callbacks.canCrossWater ? callbacks.canCrossWater(this) : false);
    let moving = false;
    if (desiredPos) {
      const dx = desiredPos.x - this.pos.x, dz = desiredPos.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.2) {
        this.yaw = Math.atan2(dx, dz);
        const st = callbacks.getCmdStats ? callbacks.getCmdStats(this) : null;
        const effSpeed = this.speed * (1 + (st ? st.speed : 0));
        const step = Math.min(dist, effSpeed * dt);
        const nx = THREE.MathUtils.clamp(this.pos.x + (dx / dist) * step, -MAP_LIMIT, MAP_LIMIT);
        const nz = THREE.MathUtils.clamp(this.pos.z + (dz / dist) * step, -MAP_LIMIT, MAP_LIMIT);

        if (this.isAquatic) {
          // Aquatic Behemoth stays strictly in water!
          if (isWaterAt(nx, nz)) {
            this.pos.x = nx; this.pos.z = nz; moving = true;
          } else {
            this.moveTarget = null; this.state = 'idle';
          }
        } else if (isWaterAt(nx, nz) && !canCrossWater) {
          // Non-aquatic troops cannot enter water without Alliance Boat Tech (must use bridges!)
          if (!isWaterAt(nx, this.pos.z)) {
            this.pos.x = nx; moving = true;
          } else if (!isWaterAt(this.pos.x, nz)) {
            this.pos.z = nz; moving = true;
          } else {
            this.moveTarget = null;
            this.attackTarget = null;
            this.state = 'idle';
            this.marchLine.hide();
            if (this.faction === 'player' && !this.waterBlockedNotified && callbacks.onWaterBlocked) {
              this.waterBlockedNotified = true;
              callbacks.onWaterBlocked(this);
            }
          }
        } else {
          this.waterBlockedNotified = false;
          this.pos.x = nx;
          this.pos.z = nz;
          moving = true;
        }
      }
    }
    const inWaterNow = isWaterAt(this.pos.x, this.pos.z);
    this.pos.y = this.isAquatic ? -0.35 : (inWaterNow ? -0.25 : getWalkableHeight(this.pos.x, this.pos.z));
    this.ring.position.set(this.pos.x, this.pos.y + 0.16, this.pos.z);

    if (this.boatMesh) {
      this.boatMesh.visible = inRenderRange && inWaterNow && canCrossWater;
      if (this.boatMesh.visible) {
        this.boatMesh.position.set(this.pos.x, -0.36 + Math.sin(time * 2.5) * 0.05, this.pos.z);
        this.boatMesh.rotation.y = this.yaw;
      }
    }

    // Update each individual 3D soldier's position, rotation, and locomotion animation in formation!
    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    this.soldiers.forEach((s) => {
      if (s.fallen) return;
      // Rotate local formation offset (ox right, oz forward) by army yaw
      const targetX = this.pos.x + s.ox * cosY + s.oz * sinY;
      const targetZ = this.pos.z - s.ox * sinY + s.oz * cosY;
      const lerpF = Math.min(1, dt * (this.unitType === 'cavalry' ? 6.5 : 5.5));
      s.pos.x = THREE.MathUtils.lerp(s.pos.x, targetX, lerpF);
      s.pos.z = THREE.MathUtils.lerp(s.pos.z, targetZ, lerpF);
      const baseH = (inWaterNow && canCrossWater && !this.isAquatic) ? -0.15 : getWalkableHeight(s.pos.x, s.pos.z);
      s.pos.y = baseH + (s.isFlying ? 2.8 + Math.sin(time * 4 + s.ox) * 0.4 : 0);
      s.rig.group.position.copy(s.pos);

      let diff = this.yaw - s.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.yaw += diff * Math.min(1, dt * 10);
      s.rig.group.rotation.y = s.yaw;

      if (!fightingNow) {
        if (moving) {
          if (s.rig.isCavalry) s.rig.play('run');
          else s.rig.play(['Run', 'Walk', 'Idle'], { fade: 0.16, speed: 1.08 });
        } else {
          if (s.rig.isCavalry) s.rig.play('idle');
          else s.rig.play(['Idle'], { fade: 0.2 });
        }
      }
    });

    // Project tactical overhead army banner (hidden in Village Plan mode, responsive margins!)
    if (callbacks.hideBanners) {
      this.tag.style.display = 'none';
      return;
    }
    const proj = new THREE.Vector3(this.pos.x, this.pos.y + (this.isBoss ? 7.6 : 4.2), this.pos.z);
    proj.project(camera);
    const w = window.innerWidth, h = window.innerHeight;
    const sx = (proj.x * 0.5 + 0.5) * w;
    const sy = (-proj.y * 0.5 + 0.5) * h;
    const camD = camera.position.distanceTo(this.pos);
    const rightMargin = w < 720 ? 84 : 255;
    const leftMargin = w < 720 ? 64 : 110;
    const safe = proj.z < 1 && sx > leftMargin && sx < w - rightMargin && sy > 84 && sy < h - 132 && camD < 135;

    if (safe) {
      this.tag.style.display = 'block';
      this.tag.style.left = `${sx}px`;
      this.tag.style.top = `${sy}px`;
      this.tag.querySelector('.ab-count').textContent = this.troops.toLocaleString('fr-FR');
      this.tag.querySelector('.ab-hp-fill').style.width = `${(this.troops / this.maxTroops) * 100}%`;
      const rf = this.tag.querySelector('.ab-rage-fill');
      if (rf) rf.style.width = `${this.rage}%`;
      const st = this.tag.querySelector('.ab-status');
      if (this.isBehemoth && this.arenaOpenTimer > 0) {
        st.textContent = `🔒 ARÈNE: ${Math.ceil(this.arenaOpenTimer)}s · ${this.difficulty || ''}`;
      } else if (this.isBehemoth && this.difficulty) {
        st.textContent = this.state === 'fighting' ? '⚔ EN COMBAT' : `${this.difficulty}`;
      } else {
        st.textContent =
          (inWaterNow && canCrossWater && !this.isAquatic) ? '⛵ EN MER' :
          this.state === 'fighting' ? '⚔ EN COMBAT' :
          this.state === 'gathering' ? '⛏ RÉCOLTE' :
          this.state === 'returning' ? '🏰 RETOUR' :
          this.state === 'marching' ? '🚩 EN MARCHE' : '';
      }
    } else {
      this.tag.style.display = 'none';
    }
  }
}
