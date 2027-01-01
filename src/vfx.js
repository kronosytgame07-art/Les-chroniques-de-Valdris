import * as THREE from 'three';

export class VFXManager {
  constructor(scene) {
    this.scene = scene;
    this.effects = [];
    this.projectiles = [];
    this.particles = [];

    this.sphereGeo = new THREE.SphereGeometry(0.24, 8, 8);
    this.arrowGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.05, 5);
    this.arrowGeo.rotateX(Math.PI / 2);
    this.ringGeo = new THREE.RingGeometry(0.75, 1.0, 32);
    this.ringGeo.rotateX(-Math.PI / 2);
    this.partGeo = new THREE.OctahedronGeometry(0.15, 0);
  }

  spawnRing(x, y, z, color, maxRadius = 5.5, duration = 0.55) {
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(x, y + 0.16, z);
    mesh.scale.setScalar(0.5);
    this.scene.add(mesh);
    this.effects.push({ type: 'ring', mesh, mat, t: 0, dur: duration, maxR: maxRadius });
  }

  spawnDome(x, y, z, color, radius = 3.2, duration = 0.85) {
    const geo = new THREE.SphereGeometry(radius, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + 0.1, z);
    this.scene.add(mesh);
    this.effects.push({ type: 'dome', mesh, mat, geo, t: 0, dur: duration });
  }

  spawnBurst(x, y, z, color, count = 12, speed = 6.5) {
    const cap = Math.min(count, 24);
    for (let i = 0; i < cap; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.partGeo, mat);
      mesh.position.set(x, y + 0.8, z);
      const ang = Math.random() * Math.PI * 2;
      const up = 2.0 + Math.random() * speed * 0.65;
      const spd = 1.4 + Math.random() * speed;
      this.scene.add(mesh);
      this.particles.push({
        mesh, mat,
        vx: Math.cos(ang) * spd, vy: up, vz: Math.sin(ang) * spd,
        t: 0, dur: 0.42 + Math.random() * 0.32
      });
    }
  }

  spawnProjectile({ from, to, color, speed = 28, arc = 2.4, scale = 1, isArrow = false, trail = true, onHit }) {
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(isArrow ? this.arrowGeo : this.sphereGeo, mat);
    mesh.scale.setScalar(scale);
    mesh.position.copy(from);
    this.scene.add(mesh);
    const dist = Math.max(1, from.distanceTo(to));
    this.projectiles.push({
      mesh, mat, start: from.clone(), end: to.clone(), prev: from.clone(),
      t: 0, dur: Math.max(0.22, dist / speed), arc, color, isArrow, trail, onHit, trailAcc: 0
    });
  }

  /**
   * Fires a synchronized 3D military volley of arrows or arcane bolts from an entire squad!
   */
  spawnVolley({ origins, target, color, isArrow = true, arc = 3.2, spread = 2.2, onHit }) {
    origins.forEach((orig, idx) => {
      const to = new THREE.Vector3(
        target.x + (Math.random() - 0.5) * spread,
        target.y + 1.0 + Math.random() * 0.6,
        target.z + (Math.random() - 0.5) * spread
      );
      this.spawnProjectile({
        from: new THREE.Vector3(orig.x, orig.y + 1.6, orig.z),
        to,
        color,
        speed: isArrow ? 26 : 23,
        arc: arc + Math.random() * 1.1,
        scale: isArrow ? 1.15 : 0.9,
        isArrow,
        trail: idx % 2 === 0,
        onHit: idx === 0 ? onHit : null
      });
    });
  }

  /**
   * Creates a Rise of Kingdoms-style 3D glowing dashed March Line + target beacon ring.
   */
  createMarchLine(colorHex) {
    const group = new THREE.Group();
    const pts = [];
    for (let i = 0; i < 16; i++) pts.push(new THREE.Vector3());
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({
      color: colorHex, dashSize: 1.2, gapSize: 0.7, transparent: true, opacity: 0.92
    });
    const line = new THREE.Line(geo, mat);
    group.add(line);

    const endMat = new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false
    });
    const endRing = new THREE.Mesh(this.ringGeo, endMat);
    endRing.scale.setScalar(1.5);
    group.add(endRing);
    group.visible = false;
    this.scene.add(group);

    return {
      group,
      updatePath(from, to, getH) {
        if (!to || from.distanceTo(to) < 1.2) { group.visible = false; return; }
        group.visible = true;
        const posArr = geo.attributes.position.array;
        const segs = 15;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const x = THREE.MathUtils.lerp(from.x, to.x, u);
          const z = THREE.MathUtils.lerp(from.z, to.z, u);
          const y = getH(x, z) + 0.35;
          posArr[i * 3] = x; posArr[i * 3 + 1] = y; posArr[i * 3 + 2] = z;
        }
        geo.attributes.position.needsUpdate = true;
        line.computeLineDistances();
        endRing.position.set(to.x, getH(to.x, to.z) + 0.22, to.z);
      },
      hide() { group.visible = false; }
    };
  }

  createTelegraph(x, y, z, radius, duration) {
    const group = new THREE.Group();
    group.position.set(x, y + 0.18, z);

    const outerGeo = new THREE.RingGeometry(radius - 0.35, radius, 40);
    outerGeo.rotateX(-Math.PI / 2);
    const outerMat = new THREE.MeshBasicMaterial({ color: 0xff4422, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    group.add(new THREE.Mesh(outerGeo, outerMat));

    const innerGeo = new THREE.CircleGeometry(radius, 40);
    innerGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xff5522, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    innerMesh.scale.setScalar(0.05);
    group.add(innerMesh);

    this.scene.add(group);
    return {
      group, innerMesh, outerGeo, outerMat, innerGeo, innerMat,
      t: 0, dur: duration,
      update(dt) {
        this.t += dt;
        const u = Math.min(1, this.t / this.dur);
        this.innerMesh.scale.setScalar(0.08 + u * 0.92);
        return this.t >= this.dur;
      },
      dispose: () => {
        this.scene.remove(group);
        outerGeo.dispose(); outerMat.dispose(); innerGeo.dispose(); innerMat.dispose();
      }
    };
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.t += dt;
      const u = Math.min(1, e.t / e.dur);
      if (e.type === 'ring') {
        e.mesh.scale.setScalar(0.5 + u * e.maxR);
        e.mat.opacity = (1 - u) * 0.92;
      } else if (e.type === 'dome') {
        e.mesh.scale.setScalar(0.85 + u * 0.35);
        e.mat.opacity = (1 - u) * 0.42;
      }
      if (e.t >= e.dur) {
        this.scene.remove(e.mesh);
        e.mat.dispose();
        if (e.geo) e.geo.dispose();
        this.effects.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 5 * dt;
      p.mesh.rotation.y += 4 * dt;
      const u = Math.min(1, p.t / p.dur);
      p.mat.opacity = 1 - u;
      p.mesh.scale.setScalar(1 - u * 0.6);
      if (p.t >= p.dur) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.t += dt;
      const u = Math.min(1, pr.t / pr.dur);
      pr.prev.copy(pr.mesh.position);
      pr.mesh.position.lerpVectors(pr.start, pr.end, u);
      pr.mesh.position.y += Math.sin(u * Math.PI) * pr.arc;
      if (pr.isArrow) {
        pr.mesh.lookAt(
          pr.mesh.position.x + (pr.mesh.position.x - pr.prev.x),
          pr.mesh.position.y + (pr.mesh.position.y - pr.prev.y),
          pr.mesh.position.z + (pr.mesh.position.z - pr.prev.z)
        );
      }
      if (pr.trail) {
        pr.trailAcc += dt;
        if (pr.trailAcc > 0.055) {
          pr.trailAcc = 0;
          this.spawnBurst(pr.mesh.position.x, pr.mesh.position.y - 0.5, pr.mesh.position.z, pr.color, 1, 1.2);
        }
      }
      if (pr.t >= pr.dur) {
        this.scene.remove(pr.mesh);
        pr.mat.dispose();
        if (pr.onHit) pr.onHit(pr.end);
        this.projectiles.splice(i, 1);
      }
    }
  }
}
