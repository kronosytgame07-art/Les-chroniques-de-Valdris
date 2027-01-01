import * as THREE from 'three';
import { createCaravanRig } from './models.js';
import { getWalkableHeight, KINGDOM_LOCATIONS } from './world.js';
import { Army } from './armies.js';

/**
 * LIVE 3D WORLD EVENTS MANAGER:
 * 1. Escorte de Caravane Marchande (3D horse + wooden cart + golden route + 2 Barbarian Ambush Waves!)
 * 2. Chasse au Mammouth Géant (3D rigged Woolly Mammoth Alpha + 2 herd mammoths!)
 */
export class WorldEventsManager {
  constructor(scene, vfx, tagsLayer, allArmies, enemyArmies, callbacks) {
    this.scene = scene;
    this.vfx = vfx;
    this.tagsLayer = tagsLayer;
    this.allArmies = allArmies;
    this.enemyArmies = enemyArmies;
    this.cb = callbacks;

    this.caravan = null;
    this.mammothArmy = null;
  }

  /**
   * Spawns the Giant Woolly Mammoth Hunt event on the Northern Plains!
   */
  spawnMammothHunt(announce = true) {
    if (this.mammothArmy && this.mammothArmy.alive) {
      return this.mammothArmy;
    }
    if (this.mammothArmy && !this.mammothArmy.alive) {
      this.mammothArmy.reviveAtHome();
      this.mammothArmy.group.visible = true;
      this.mammothArmy.ring.visible = true;
    } else {
      this.mammothArmy = new Army(this.scene, this.vfx, this.tagsLayer, {
        id: 'event_mammoth_herd',
        name: 'Mammouth Alpha Givre-Cendres',
        commanderName: 'Alpha Givre-Cendres',
        faction: 'event',
        unitType: 'mammoth',
        isBehemoth: true,
        biomeId: 'snow',
        biomeName: 'Toundra Enneigée',
        difficulty: '★★★★ Élite',
        arenaOpenTimer: 45,
        respawnDelay: 45,
        rewards: { food: 1400, gold: 1100, gems: 150, sculptures: 3 },
        badge: '🐘',
        color: 0x38bdf8,
        hex: '#38bdf8',
        maxTroops: 24000,
        atkPerSec: 820,
        range: 4.8,
        speed: 5.5,
        x: -104,
        z: -112
      });
      this.enemyArmies.push(this.mammothArmy);
      this.allArmies.push(this.mammothArmy);
    }

    if (announce && this.cb.onEventAnnounce) {
      this.cb.onEventAnnounce(
        'ÉVÉNEMENT : Harde de Mammouths Géants repérée dans la Toundra [X:-104, Z:-112] ! Chassez-les pour +1 400 Nourr., +1 100 Or & +150 Gemmes !',
        'mammoth'
      );
    }
    return this.mammothArmy;
  }

  /**
   * Launches a live 3D Caravan Escort Defense event from Valdris Gate
   * along the Golden Trade Road to Aurelia, with 2 Ambush Waves!
   */
  startCaravanEscort() {
    if (this.caravan && this.caravan.active) {
      return this.caravan;
    }

    const p = KINGDOM_LOCATIONS.player;
    const w = KINGDOM_LOCATIONS.rival2;
    const waypoints = [
      new THREE.Vector3(p.x + 24, 0, p.z - 12),
      new THREE.Vector3(-108, 0, 84),
      new THREE.Vector3(-92, 0, 0),
      new THREE.Vector3(-116, 0, -84),
      new THREE.Vector3(w.x + 20, 0, w.z + 18)
    ];

    const rig = createCaravanRig();
    const startPos = waypoints[0].clone();
    startPos.y = getWalkableHeight(startPos.x, startPos.z);
    rig.group.position.copy(startPos);
    rig.play('walk');
    this.scene.add(rig.group);

    // Glowing golden convoy escort aura ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf7da88, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.85, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(startPos.x, startPos.y + 0.16, startPos.z);
    this.scene.add(ring);

    // Glowing golden 3D escort road line showing the full caravan path!
    const routePts = waypoints.map((wp) => new THREE.Vector3(wp.x, getWalkableHeight(wp.x, wp.z) + 0.35, wp.z));
    const routeGeo = new THREE.BufferGeometry().setFromPoints(routePts);
    const routeMat = new THREE.LineDashedMaterial({ color: 0xf7da88, dashSize: 1.6, gapSize: 0.9, transparent: true, opacity: 0.9 });
    const routeLine = new THREE.Line(routeGeo, routeMat);
    routeLine.computeLineDistances();
    this.scene.add(routeLine);

    // Overhead Caravan HP & Progress Banner
    const tag = document.createElement('div');
    tag.className = 'army-banner caravan-banner';
    tag.innerHTML = `
      <div class="ab-top">
        <span class="ab-badge" style="background:#f7da88">🐎</span>
        <span class="ab-name">Caravane Royale</span>
        <span class="ab-count">12 000</span>
      </div>
      <div class="ab-bars">
        <div class="ab-hp"><div class="ab-hp-fill" style="width:100%; background:#f7da88"></div></div>
      </div>
      <div class="ab-status">ESCORTE : 0%</div>
    `;
    this.tagsLayer.appendChild(tag);

    this.caravan = {
      active: true,
      rig,
      ring,
      routeLine,
      tag,
      waypoints,
      wpIdx: 1,
      pos: startPos,
      yaw: Math.PI,
      hp: 12000,
      maxHp: 12000,
      speed: 3.1,
      progress: 0,
      ambush1Triggered: false,
      ambush2Triggered: false,
      ambushers: []
    };

    if (this.cb.onCaravanStart) this.cb.onCaravanStart(this.caravan);
    return this.caravan;
  }

  _spawnAmbushWave(waveNum, cx, cz) {
    const ambusher = new Army(this.scene, this.vfx, this.tagsLayer, {
      id: `caravan_ambush_${waveNum}_${Date.now()}`,
      name: `Pillards d'Embuscade (Vague ${waveNum})`,
      commanderName: 'Coupe-Jarret',
      faction: 'barbarian',
      unitType: 'barbarians',
      badge: '☠',
      color: 0xff5252,
      hex: '#ff5252',
      maxTroops: waveNum === 1 ? 4800 : 6200,
      atkPerSec: 390,
      range: 3.2,
      speed: 6.4,
      x: cx,
      z: cz
    });
    ambusher.isCaravanRaider = true;
    this.enemyArmies.push(ambusher);
    this.allArmies.push(ambusher);
    if (this.caravan) this.caravan.ambushers.push(ambusher);

    this.vfx.spawnRing(cx, getWalkableHeight(cx, cz), cz, 0xff5252, 6.0, 0.7);
    if (this.cb.onCaravanAmbush) this.cb.onCaravanAmbush(waveNum, ambusher);
  }

  _cleanupCaravan() {
    if (!this.caravan) return;
    const c = this.caravan;
    c.active = false;
    this.scene.remove(c.rig.group);
    this.scene.remove(c.ring);
    this.scene.remove(c.routeLine);
    c.tag.remove();
    this.caravan = null;
  }

  update(dt, camera, playerArmies, hideBanners) {
    if (!this.caravan || !this.caravan.active) return;
    const c = this.caravan;
    c.rig.update(dt);

    // Check active ambushers attacking the caravan!
    const liveAmbushers = c.ambushers.filter((a) => a.alive);
    let underAttack = false;

    liveAmbushers.forEach((raider) => {
      // If a player army is close to the raider, raider fights player instead of caravan!
      const nearPlayer = playerArmies.find((p) => p.alive && p.pos.distanceTo(raider.pos) < 12);
      if (nearPlayer && !raider.attackTarget) {
        raider.orderAttack(nearPlayer);
      } else if (!raider.attackTarget) {
        const dCaravan = raider.pos.distanceTo(c.pos);
        if (dCaravan > 4.2) {
          raider.orderMove(c.pos.x, c.pos.z);
        } else {
          underAttack = true;
          c.hp = Math.max(0, c.hp - 360 * dt);
          if (Math.random() < dt * 2.5) {
            this.vfx.spawnBurst(c.pos.x, c.pos.y + 0.9, c.pos.z, 0xff6d3a, 5, 4);
          }
        }
      }
    });

    // Check Caravan destruction
    if (c.hp <= 0) {
      if (this.cb.onCaravanFailed) this.cb.onCaravanFailed();
      this._cleanupCaravan();
      return;
    }

    // Advance Caravan along waypoints (slows down when under attack!)
    const targetWp = c.waypoints[c.wpIdx];
    if (targetWp) {
      const dx = targetWp.x - c.pos.x;
      const dz = targetWp.z - c.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.8) {
        c.wpIdx++;
      } else {
        c.yaw = Math.atan2(dx, dz);
        const spd = underAttack ? c.speed * 0.25 : c.speed;
        c.pos.x += (dx / dist) * spd * dt;
        c.pos.z += (dz / dist) * spd * dt;
      }
      c.pos.y = getWalkableHeight(c.pos.x, c.pos.z);
      c.rig.group.position.copy(c.pos);
      c.rig.group.rotation.y = c.yaw;
      c.ring.position.set(c.pos.x, c.pos.y + 0.16, c.pos.z);
      c.progress = Math.min(99, Math.round(((c.wpIdx - 1) / (c.waypoints.length - 1)) * 100 + (1 - Math.min(1, dist / 16)) * 22));

      // Trigger Wave 1 ambush at 25% & Wave 2 ambush at 62%!
      if (!c.ambush1Triggered && c.progress >= 24) {
        c.ambush1Triggered = true;
        this._spawnAmbushWave(1, c.pos.x + 8, c.pos.z - 5);
      }
      if (!c.ambush2Triggered && c.progress >= 60) {
        c.ambush2Triggered = true;
        this._spawnAmbushWave(2, c.pos.x + 7, c.pos.z - 6);
      }
    } else {
      // Caravan arrived safely at Cité d'Aurelia!
      this.vfx.spawnRing(c.pos.x, c.pos.y, c.pos.z, 0x43cc7e, 9.0, 0.9);
      this.vfx.spawnBurst(c.pos.x, c.pos.y + 1.2, c.pos.z, 0xf7da88, 24, 9);
      if (this.cb.onCaravanSuccess) this.cb.onCaravanSuccess();
      this._cleanupCaravan();
      return;
    }

    // Project Caravan floating banner
    if (hideBanners) { c.tag.style.display = 'none'; return; }
    const proj = new THREE.Vector3(c.pos.x, c.pos.y + 4.4, c.pos.z).project(camera);
    const w = window.innerWidth, h = window.innerHeight;
    const sx = (proj.x * 0.5 + 0.5) * w;
    const sy = (-proj.y * 0.5 + 0.5) * h;
    if (proj.z < 1 && sx > 70 && sx < w - 85 && sy > 80 && sy < h - 130) {
      c.tag.style.display = 'block';
      c.tag.style.left = `${sx}px`;
      c.tag.style.top = `${sy}px`;
      c.tag.querySelector('.ab-count').textContent = Math.ceil(c.hp).toLocaleString('fr-FR');
      c.tag.querySelector('.ab-hp-fill').style.width = `${(c.hp / c.maxHp) * 100}%`;
      c.tag.querySelector('.ab-status').textContent = underAttack ? '⚠ EMBUSCADE !' : `ESCORTE : ${c.progress}%`;
    } else {
      c.tag.style.display = 'none';
    }
  }
}
