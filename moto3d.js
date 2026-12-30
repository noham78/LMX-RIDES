// moto3d.js — anime le modèle moto.glb à partir de l'état de la physique
import * as THREE from 'three';
import { habiller } from './atelier.js';
// geo : cotes exportées par Blender avec chaque modèle (pivots, chaîne, chasse)
const PAR = { ech: 'body', mot: 'body', bat: 'body', pro: 'body', gui: 'steer', etr: 'fork_low', dav: 'wheel_f', rvf: 'wheel_f', rvr: 'wheel_r' };   // pièces de rechange : cat_numéro
const V = a => new THREE.Vector3(...a);

export class Moto3D extends THREE.Group {
  constructor(gltf, geo) {
    super(); this.geo = geo; const PIV = geo.piv, a = geo.chasse * Math.PI / 180; this.axe = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0);
    this.bras = [PIV.swing[0] - PIV.wheel_r[0], PIV.swing[1] - PIV.wheel_r[1]]; const g = this.g = {}, src = {};
    gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.isMesh) { o.userData.L = o.matrixWorld.clone(); o.material = habiller(o.material, o); } });
    for (const n of [...gltf.scene.children]) src[n.name] = n;
    for (const k in PIV) if (!k.startsWith('link')) { const G = g[k] = new THREE.Group(), m = src[k]; if (!m) continue; m.position.sub(V(PIV[k])); G.add(m); }
    const mettre = (enf, par) => { g[enf].position.copy(V(PIV[enf]).sub(V(PIV[par]))); g[par].add(g[enf]); };
    mettre('steer', 'body'); mettre('fork_low', 'steer'); mettre('wheel_f', 'fork_low'); mettre('swing', 'body'); mettre('wheel_r', 'swing'); mettre('sprocket', 'body');
    this.v3 = {}; for (const k in PIV) { const [c, i] = k.split('_'); if (PAR[c] && src[k]) { mettre(k, PAR[c]); (this.v3[c] ||= {})[i] = g[k]; } } for (const [c, w] of [['rvf', 'wheel_f'], ['rvr', 'wheel_r']]) if (this.v3[c]) this.v3[c][0] = src[w];
    this.roulis = new THREE.Group(); this.tangage = new THREE.Group(); this.add(this.roulis); this.roulis.add(this.tangage); this.tangage.add(g.body);
    this.rotation.order = 'YXZ'; this.noms = new Set(); gltf.scene.traverse(() => 0); this.dec = 0;
    // chaîne : 2 types de maillons instanciés
    this.maillons = []; this.nMax = 132;
    for (const k of ['link_o', 'link_i']) { const n = src[k]; n.updateMatrixWorld(true); const L = [];
      n.traverse(o => { if (!o.isMesh) return; const geo = new THREE.BufferGeometry();
        for (const a of ['position', 'normal']) { const s = o.geometry.attributes[a], f = new Float32Array(s.count * 3); for (let i = 0; i < s.count; i++) { f[i * 3] = s.getX(i); f[i * 3 + 1] = s.getY(i); f[i * 3 + 2] = s.getZ(i); } geo.setAttribute(a, new THREE.BufferAttribute(f, 3)); }
        geo.setIndex(o.geometry.index); geo.applyMatrix4(o.matrixWorld);
        o.material.userData.u.uL.value = new THREE.Matrix4(); const I = new THREE.InstancedMesh(geo, o.material, this.nMax / 2); I.frustumCulled = false; g.body.add(I); L.push(I); }); this.maillons.push(L); }
    this.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = 1; if (o.material.name === 'bulle') { o.castShadow = false; o.renderOrder = 2; } } });
    for (const L of this.maillons) for (const I of L) I.castShadow = false;
    this.traverse(o => o.isMesh && this.noms.add(o.material.name)); this._m = new THREE.Matrix4(); this._chaine(0, 0);
  }
  /** monte les pièces choisies : { ech: 1, gui: 2, … } ; les autres variantes sont masquées */
  monter(v) { this.gui = v.gui || 0; for (const c in this.v3) { const L = this.v3[c], i = v[c] || 0; for (const k in L) L[k].visible = +k === (L[i] ? i : 0); } }
  _chaine(sR, ang) {
    const { r1, r2, pas: PAS, piv } = this.geo, [px, py] = piv.swing, [ex, ey] = this.bras, L = Math.hypot(ex, ey), be = -Math.asin(ey / L) + sR / L, ax = px - L * Math.cos(be), ay = py + L * Math.sin(be), [bx, by, bz] = piv.sprocket;
    const dx = bx - ax, dy = by - ay, D = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), k = Math.acos((r2 - r1) / D), T = Math.sqrt(D * D - (r2 - r1) ** 2);
    // brin haut (vers l'avant), pignon, brin bas (vers l'arrière), couronne
    const arcF = 2 * (Math.PI - (Math.PI - k)), arcR = 2 * (Math.PI - k), tot = 2 * T + r1 * arcF + r2 * arcR, N = Math.min(this.nMax, Math.round(tot / PAS / 2) * 2), p = tot / N;
    let ph = (ang * r2) % (2 * p); if (ph < 0) ph += 2 * p; const M = this._m, c = [0, 0];
    for (let i = 0; i < N; i++) {
      let s = (i * p + ph) % tot, x, y, t;
      if (s < T) { const u = a0 + k; x = ax + r2 * Math.cos(u) + 0; y = ay + r2 * Math.sin(u); const X = bx + r1 * Math.cos(u), Y = by + r1 * Math.sin(u), q = s / T; t = Math.atan2(Y - y, X - x); x += (X - x) * q; y += (Y - y) * q - .003 * Math.sin(q * Math.PI); }
      else if ((s -= T) < r1 * arcF) { const u = a0 + k - s / r1; x = bx + r1 * Math.cos(u); y = by + r1 * Math.sin(u); t = u - Math.PI / 2; }
      else if ((s -= r1 * arcF) < T) { const u = a0 - k, X = ax + r2 * Math.cos(u), Y = ay + r2 * Math.sin(u), q = s / T; x = bx + r1 * Math.cos(u); y = by + r1 * Math.sin(u); t = Math.atan2(Y - y, X - x); x += (X - x) * q; y += (Y - y) * q - .010 * Math.sin(q * Math.PI); }
      else { s -= T; const u = a0 - k - s / r2; x = ax + r2 * Math.cos(u); y = ay + r2 * Math.sin(u); t = u - Math.PI / 2; }
      M.makeRotationZ(t); M.setPosition(x, y, bz); for (const I of this.maillons[i & 1]) I.setMatrixAt(c[i & 1], M); c[i & 1]++;
    }
    this.maillons.forEach((L, j) => L.forEach(I => { I.count = c[j]; I.instanceMatrix.needsUpdate = true; }));
  }
  /** m : instance de Moto (physique.js) */
  maj(m, dt) {
    const g = this.g, sol = m.sol(m.X, m.Z); let base, h;
    if (m.chute) { base = m.y; h = 0; this.dec = 0; }
    else { const cible = m.air > .04 ? Math.max(0, m.y - m.cz - sol) : 0; this.dec += (cible - this.dec) * Math.min(1, dt * 14); base = sol + this.dec; h = m.y - base; }
    this.position.set(m.X, base, m.Z); this.rotation.y = -m.psi;
    const c = m.chute ? 0 : .045 * this.geo.s; // rayon de carre du pneu
    this.roulis.position.y = c; this.roulis.rotation.x = m.phi; this.tangage.position.y = h - c; this.tangage.rotation.z = m.theta;
    const vib = m.P.temps && m.we > 0 ? Math.sin(performance.now() * .19) * .0006 : 0; g.body.position.set(-m.cx, -m.cz + vib, 0);
    { const lent = Math.max(0, 1 - Math.abs(m.u) / 9), cib = m.chute ? m.delta : m.delta * (1 + .9 * (1 - lent)) + m.cmd.direction * .085 * (1 - lent) + (m.wob || 0); this.dv = (this.dv || 0) + (cib - (this.dv || 0)) * Math.min(1, dt * 20); m.deltaVue = this.dv; }   // braquage un peu amplifié à l'œil : à 60 km/h il ne fait que 1 à 2°
    g.steer.quaternion.setFromAxisAngle(this.axe, -this.dv); g.fork_low.position.copy(this.axe).multiplyScalar(m.sF);
    g.wheel_f.rotation.z = -m.angF; g.swing.rotation.z = -m.sR / Math.hypot(...this.bras); g.wheel_r.rotation.z = -m.angR; g.sprocket.rotation.z = -m.angR * this.geo.k;
    this._chaine(m.sR, m.angR);
  }
}
