// physique.js — dynamique de six machines : 85 et 125 deux-temps, 450 quatre-temps, électrique, maxi-scooters 560 (variateur) et 750 (double embrayage) (aucune dépendance, unités SI)
// Plan longitudinal : châssis rigide + bras oscillant + fourche + pneus + moteur/embrayage/boîte.
// Plan latéral : roulis, lacet, dérive ; la moto se penche par contre-braquage, comme en vrai.
// Repère moto : x avant, z haut, origine au contact du pneu arrière. Lacet psi : + = droite. Roulis phi : + = droite.
const G = 9.81, RAD = Math.PI / 180;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const approche = (x, c, d) => x < c ? Math.min(c, x + d) : Math.max(c, x - d);

const S450 = {
  nom: '450', temps: 4,
  // géométrie : moyenne des 450 de cross du commerce
  empattement: 1.48, chasse: 27 * RAD, trainee: 0.116, rAv: 0.347, rAr: 0.338,
  pivot: [0.585, 0.395], axeAv: [1.48, 0.347],
  // masses
  mMoto: 113, cgMoto: [0.71, 0.52], mPilote: 75, cgPilote: [0.58, 1.05],
  Iyy: 40, Ixx: 19, Izz: 30, IrAv: 0.42, IrAr: 0.62, Ivil: 0.0115, mnsAv: 14, mnsAr: 20,
  // suspensions (raideur à la roue ; débattement 305 mm environ)
  kAv: 8200, kAr: 9000, cAvC: 620, cAvD: 980, cArC: 700, cArD: 1150, k3: 260000,
  sMinAv: -0.095, sMaxAv: 0.205, sMinAr: -0.11, sMaxAr: 0.195,
  // pneus à crampons sur goudron
  mu: 1.04, kPneu: 145000, cPneu: 750, Ca: 9.5, Cg: 0.95, Ck: 13,
  // transmission : primaire x boîte x finale (50/13)
  primaire: 2.727, boite: [1.75, 1.412, 1.188, 1.0, 0.875], finale: 50 / 13, rPignon: 0.1264,
  capEmbrayage: 118, ralenti: 1800, rupteur: 11400,
  // couple moteur plein gaz (tr/min, N·m)
  couple: [[0, 0], [1200, 22], [2000, 29], [3000, 35], [4000, 40], [5000, 44], [6000, 47.5], [7000, 49.5], [7600, 49], [8500, 46], [9300, 42.5], [10200, 36.5], [11000, 30], [11600, 22], [13000, 0]],
  freinAv: 620, freinAr: 430, CdA: 0.62, braquageMax: 42 * RAD, inclinaisonMax: 47 * RAD,
};

Object.assign(S450, { r0: .658, montee: [10300, 6800], descente: [7600, 4600], decollage: 2600, prise: 1300, frott: [3.2, .00085], capRoulis: 1 });
// Deux-temps : peu de couple en bas, tout arrive d'un coup quand le pot de détente entre en résonance (vers 8000 tr/min).
const S125 = { ...S450, nom: '125', temps: 2,
  empattement: 1.445, chasse: 26 * RAD, trainee: .109, rAv: .347, rAr: .331, pivot: [.5770, .3872], axeAv: [1.445, .347],
  mMoto: 95, cgMoto: [.70, .51], cgPilote: [.575, 1.03], Iyy: 35, Ixx: 17, Izz: 26, IrAr: .52, Ivil: .0042, mnsAr: 18,
  kAv: 7600, kAr: 8300, cAvC: 570, cAvD: 900, cArC: 640, cArD: 1050,
  primaire: 3.368, boite: [2.385, 1.933, 1.588, 1.353, 1.2, 1.048], finale: 48 / 13, rPignon: .1214, capEmbrayage: 82, ralenti: 1700, rupteur: 12300,
  couple: [[0, 0], [1500, 6], [3000, 9], [5000, 12], [6500, 14.5], [7500, 17], [8500, 20.5], [9500, 22.8], [10900, 24], [11700, 23.2], [12200, 19], [12800, 9], [13500, 0]],
  freinAv: 570, freinAr: 380, CdA: .60, montee: [11700, 7800], descente: [8300, 4800], decollage: 7600, prise: 2400, frott: [1.1, .00028] };
const S85 = { ...S125, nom: '85',
  empattement: 1.265, chasse: 29.2 * RAD, trainee: .103, rAv: .286, rAr: .268, pivot: [.4911, .3159], axeAv: [1.265, .286],
  mMoto: 76, cgMoto: [.60, .435], cgPilote: [.50, .915], Iyy: 27, Ixx: 14, Izz: 20, IrAv: .22, IrAr: .27, Ivil: .0026, mnsAv: 11, mnsAr: 14,
  kAv: 7400, kAr: 8000, cAvC: 520, cAvD: 820, cArC: 590, cArD: 950, sMinAv: -.085, sMaxAv: .175, sMinAr: -.095, sMaxAr: .165,
  primaire: 3.4, boite: [2.538, 1.875, 1.5, 1.25, 1.09, .956], finale: 51 / 14, rPignon: .1032, capEmbrayage: 56, rupteur: 12700,
  couple: [[0, 0], [1500, 3.5], [3000, 5.2], [5000, 7], [6500, 8.6], [7500, 10.4], [8500, 12.8], [9500, 14.4], [10800, 15.2], [11600, 14.8], [12400, 12], [13000, 6], [13800, 0]],
  freinAv: 400, freinAr: 270, CdA: .55, montee: [11900, 8000], descente: [8600, 5000], decollage: 7900, prise: 2500, frott: [.8, .0002] };
// Électrique : couple maximal dès l'arrêt, puis puissance constante (6 kW). Un seul rapport, ni embrayage ni ralenti, frein moteur à récupération.
const SE = { ...S450, nom: 'E', temps: 0,
  empattement: 1.26, chasse: 25 * RAD, trainee: .088, rAv: .311, rAr: .311, pivot: [.5027, .3600], axeAv: [1.26, .311],
  mMoto: 56, cgMoto: [.63, .50], cgPilote: [.47, .985], Iyy: 25, Ixx: 13, Izz: 18, IrAv: .24, IrAr: .27, Ivil: .0016, mnsAv: 9, mnsAr: 11,
  kAv: 6900, kAr: 7300, cAvC: 460, cAvD: 740, cArC: 520, cArD: 840, sMinAv: -.065, sMaxAv: .125, sMinAr: -.08, sMaxAr: .125,
  primaire: 7.6 / (48 / 14), boite: [1], finale: 48 / 14, rPignon: .0971, capEmbrayage: 400, ralenti: 0, rupteur: 5400,
  couple: [[0, 35.4], [1550, 35.4], [1900, 30.2], [2400, 23.9], [3000, 19.1], [3600, 15.9], [4200, 13.6], [4650, 12], [4900, 6], [5150, 0]],
  freinAv: 350, freinAr: 260, CdA: .55, frott: [.6, .0004], recup: 3.2 };
// Maxi-scooter sportif : bicylindre calé à 360°, variateur (rapport continu) et embrayage centrifuge
const S560 = { ...S450, nom: '560', temps: 4, cylindres: 2,
  empattement: 1.575, chasse: 26 * RAD, trainee: .098, rAv: .2745, rAr: .2865, pivot: [.47, .335], axeAv: [1.575, .2745],
  mMoto: 218, cgMoto: [.755, .47], cgPilote: [.60, 1.00], Iyy: 82, Ixx: 27, Izz: 62, IrAv: .42, IrAr: .62, Ivil: .022, mnsAv: 17, mnsAr: 26,
  kAv: 15000, kAr: 17500, cAvC: 900, cAvD: 1550, cArC: 1100, cArD: 1850, sMinAv: -.048, sMaxAv: .072, sMinAr: -.048, sMaxAr: .069, k3: 1500000,
  mu: 1.08, kPneu: 190000, cPneu: 1000, Ca: 13, Cg: 1.0, Ck: 17,
  cvt: { max: 12.6, min: 4.75, bas: 3400, haut: 6900 }, primaire: 1, boite: [1], finale: 1, rPignon: .096, capEmbrayage: 130, ralenti: 1250, rupteur: 8200,
  couple: [[0, 0], [1200, 30], [2500, 43], [3500, 48], [4500, 52.5], [5250, 55.7], [6000, 53], [7000, 47.5], [7600, 42], [8200, 34], [9000, 0]],
  freinAv: 1150, freinAr: 620, CdA: .72, decollage: 1500, prise: 900, frott: [2.4, .0009], inclinaisonMax: 41 * RAD, braquageMax: 38 * RAD, tire: 1500 };
// Scooter tout-chemin : bicylindre calé à 270°, boîte 6 à double embrayage (passages sans coupure)
const S750 = { ...S560, nom: '750', cvt: null, dct: true, tire: 900,
  empattement: 1.59, chasse: 27 * RAD, trainee: .104, rAv: .300, pivot: [.60, .355], axeAv: [1.59, .300],
  mMoto: 236, cgMoto: [.77, .50], cgPilote: [.61, 1.05], Iyy: 90, Ixx: 31, Izz: 66, IrAv: .50,
  kAv: 13200, kAr: 15500, cAvC: 850, cAvD: 1450, cArC: 1050, cArD: 1750, sMinAv: -.055, sMaxAv: .098, sMinAr: -.055, sMaxAr: .095, k3: 700000,
  mu: 1.05, Ca: 12, primaire: 1.921, boite: [2.666, 1.904, 1.454, 1.178, .967, .815], finale: 38 / 17, rPignon: .0961, capEmbrayage: 165, ralenti: 1200, rupteur: 7000,
  couple: [[0, 0], [1200, 42], [2000, 55], [3000, 63], [4000, 67.5], [4750, 69], [5500, 66.5], [6250, 63], [6750, 61], [7200, 45], [7800, 0]],
  freinAv: 1250, freinAr: 600, CdA: .80, montee: [6500, 3600], descente: [3900, 2000], decollage: 1600, prise: 800, frott: [3, .0011] };
export const SPECS = { 85: S85, 125: S125, 450: S450, E: SE, 560: S560, 750: S750 };
/** Applique un montage : r = { dm (kg), inertieRoues (facteur), couronne (± dents), suspension, pression (-1..1) } */
export function monter(nom, r = {}) {
  const S = SPECS[nom], P = { ...S }, d = r.suspension || 0, p = r.pression || 0, zr = { 85: [51, 14], 125: [48, 13], 450: [50, 13], E: [48, 14], 750: [38, 17] }[nom];
  const E = r.pieces || {}; P.mMoto = S.mMoto + (r.dm || 0) + (E.dm || 0); P.mCorps = E.levier || 0; const j = r.inertieRoues || 1; P.IrAv *= j; P.IrAr *= j;
  if (zr) P.finale = S.finale * (zr[0] + (r.couronne || 0)) / zr[0]; else if (S.cvt) { const k = 1 + (r.couronne || 0) * .02; P.cvt = { ...S.cvt, max: S.cvt.max * k, min: S.cvt.min * k }; }
  for (const k of ['kAv', 'kAr']) P[k] *= 1 + .25 * d; for (const k of ['cAvC', 'cAvD', 'cArC', 'cArD']) P[k] *= 1 + .32 * d;
  P.kPneu *= 1 + .22 * p; P.Ca *= 1 + .12 * p; P.mu *= 1 - .025 * p; P.crr = .014 * (1 - .3 * p);
  if (E.couple) {   // pièces moteur : courbe de couple remodelée puis étirée jusqu'au nouveau rupteur
    const f = x => x < .6 ? lerp(E.couple[0], E.couple[1], clamp((x - .3) / .3, 0, 1)) : lerp(E.couple[1], E.couple[2], clamp((x - .6) / .3, 0, 1)), k = (S.rupteur + E.tours) / S.rupteur * E.volts;
    P.couple = S.couple.map(([w, T]) => [w * k, T * f(w / S.rupteur)]); P.rupteur = S.rupteur * k; if (S.montee) P.montee = S.montee.map(w => w * k); if (S.descente) P.descente = S.descente.map(w => w * (1 + (k - 1) * .6));
    P.capEmbrayage *= E.emb; P.dribble = E.dribble; P.son_ = E.son; P.rep = E.rep; P.freinAv *= E.av; P.vir = E.vir; P.barre = E.barre ? r.barre : null; if (E.variateur && P.cvt) P.cvt = { ...P.cvt, bas: 4300, haut: 7300 };
    if (E.roues) { const q = E.roues; P.rAv = q.rAv || P.rAv; P.rAr = q.rAr || P.rAr; P.mu *= q.mu / 1.04 * (S.mu > 1.045 ? 1.04 / S.mu : 1); P.Ca = q.Ca * (P.Ca / S.Ca); P.Ck = q.Ck; P.IrAv *= q.j; P.IrAr *= q.j; P.crr *= .85; } }
  preparer(P); return P;
}
// SPECS_FIN, SPEC = S450;
function preparer(P) { P.zAr ||= P.rAr; P.BL = Math.hypot(P.pivot[0], P.pivot[1] - P.zAr); P.B0 = -Math.asin((P.pivot[1] - P.zAr) / P.BL); P.DF = [-Math.sin(P.chasse), Math.cos(P.chasse)]; P.r0 = (P.mMoto * P.cgMoto[0] + P.mPilote * P.cgPilote[0]) / (P.mMoto + P.mPilote); P.cMax = Math.max(...P.couple.map(c => c[1])); if (!P.crr) P.crr = .014; }
for (const P of Object.values(SPECS)) preparer(P);
/** chiffres d'un montage : puissance estimée à la roue, couple, vitesse maximale à plat */
export function perfs(P) { let ch = 0, nm = 0; for (let w = 500; w <= P.rupteur; w += 50) { const T = coupleMax(w, P.couple); nm = Math.max(nm, T); ch = Math.max(ch, T * w * Math.PI / 30 / 735.5 * .92); }
  let vm = 0; const R = P.cvt ? Array.from({ length: 24 }, (_, i) => lerp(P.cvt.max, P.cvt.min, i / 23)) : P.boite.map(b => b * P.primaire * P.finale); for (let v = 5; v < 75; v += .25) { let F = 0; for (const g of R) { const w = v / P.rAr * g * 30 / Math.PI; if (w < P.rupteur) F = Math.max(F, coupleMax(w, P.couple) * .92 * g / P.rAr); } if (F > .6 * P.CdA * v * v + P.crr * (P.mMoto + P.mPilote) * G) vm = v; } return { ch, nm, vm: vm * 3.6 }; }
function coupleMax(rpm, T) {
  if (rpm <= 0) return T[0][1];
  for (let i = 1; i < T.length; i++) if (rpm < T[i][0]) return lerp(T[i - 1][1], T[i][1], (rpm - T[i - 1][0]) / (T[i][0] - T[i - 1][0]));
  return 0;
}
const adh = r => Math.sin(1.5 * Math.atan(r / 1.5));                       // courbe d'adhérence : pic puis glisse
const adhInv = f => { f = clamp(f, -0.97, 0.97); return 1.5 * Math.tan(Math.asin(f) / 1.5); };

export class Moto {
  constructor(sol = () => 0, modele = '450') {
    this.sol = sol; this.adherence = () => 1; this.P = SPECS[modele];
    this.aide = { equilibre: true, boiteAuto: true, freinage: true };
    this.cmd = { gaz: 0, freinAv: 0, freinAr: 0, embrayage: 0, direction: 0, corps: 0 };   // corps : -1 arrière, +1 avant
    this.reset();
  }
  /** change de moto : '85', '125' ou '450' (appeler reset ensuite) */
  choisir(modele, montage) { this.P = monter(modele, montage); }
  reset(x = 0, z = 0, psi = 0) {
    const P = this.P;
    Object.assign(this, { X: x, Z: z, psi, phi: 0, theta: 0, u: 0, w: 0, q: 0, v: 0, r: 0, p: 0, sF: 0, sR: 0, dF: 0, dR: 0,
      wF: 0, wR: 0, we: P.ralenti * Math.PI / 30, rapport: 1, tShift: 0, tCut: 0, delta: 0, phiC: 0, corps: 0, chute: null, tChute: 0,
      NF: 0, NR: 0, solAv: true, solAr: true, glisseAr: 0, glisseAv: 0, gazEff: 0, wheelie: { actif: false, t: 0, d: 0, max: 0 }, air: 0, angF: 0, angR: 0, impact: 0, pertes: 0, aRf: 0, aFf: 0, wob: 0, dwob: 0, gCvt: 0, tTire: 0, Tav: 32, Tar: 32, equilibre: 0, ax: 0, gliss: 0 });
    this._cg(0); { const a = P.rAr - P.zAr, b = P.rAv - P.axeAv[1]; this.theta = Math.atan((b - a) / P.empattement); this.y = this.sol(x, z) + this.cz + a + (b - a) * this.cx / P.empattement; } this.X += Math.cos(psi) * this.cx; this.Z += Math.sin(psi) * this.cx;
  }
  _cg(c) {   // déplacement du corps du pilote : ±25 cm
    const P = this.P;
    const px = P.cgPilote[0] + c * (c < 0 ? 0.26 + (P.mCorps || 0) : 0.24), pz = P.cgPilote[1] - Math.abs(c) * 0.05, m = this.m = P.mMoto + P.mPilote;
    this.cx = (P.mMoto * P.cgMoto[0] + P.mPilote * px) / m; this.cz = (P.mMoto * P.cgMoto[1] + P.mPilote * pz) / m;
  }
  get rpm() { return this.we * 30 / Math.PI; }
  get vitesse() { return this.u; }
  get ratio() { const P = this.P; if (P.cvt) return this.gCvt || P.cvt.max; return P.primaire * P.boite[this.rapport - 1] * P.finale; }
  passer(d) { const P = this.P, n = clamp(this.rapport + d, 1, P.boite.length); if (n === this.rapport || this.tShift > 0) return false;
    if (d < 0 && this.wR * P.primaire * P.boite[n - 1] * P.finale * 30 / Math.PI > P.rupteur + 500) return false;
    this.rapport = n; this.tShift = 0.11; return true; }

  /** avance la simulation de dt secondes (sous-pas internes à 600 Hz) */
  avancer(dt) { const n = Math.max(1, Math.ceil(dt * 600)), h = dt / n; for (let i = 0; i < n; i++) this._pas(h); }

  _contact(rx, rz, R, fx, fz, ct, st) {
    // position du centre de roue dans le plan, puis enveloppe du sol sous le pneu (marches, trottoirs, pentes)
    const xi = rx * ct - rz * st, y = this.y + rx * st + rz * ct, X = this.X + fx * xi, Z = this.Z + fz * xi, s = this.sol;
    const h0 = s(X, Z), g = (s(X + fx * .06, Z + fz * .06) - s(X - fx * .06, Z - fz * .06)) / .12, cg = 1 / Math.hypot(1, clamp(g, -1.2, 1.2));
    let best = h0 + R / cg, nx = -clamp(g, -1.2, 1.2) * cg, ny = cg;
    if (Math.abs(y - R - h0) < 0.6) for (const k of [-.85, -.6, -.35, .35, .6, .85]) {
      const d = R * k, e = R * Math.sqrt(1 - k * k), c = s(X + fx * d, Z + fz * d) + e;
      if (c > best + .004) { best = c; nx = -k; ny = Math.sqrt(1 - k * k); }
    }
    best += (Math.sin(X * 9.1 + Z * 3.7) + Math.sin(X * 4.3 - Z * 11)) * .0008;   // grain du bitume
    return { xi, y, pen: (best - y) * ny, nx, ny, X, Z };
  }

  _pas(h) {
    const c = this.cmd, A = this.aide, P = this.P, { BL, B0, DF } = P;
    this.corps = approche(this.corps, clamp(c.corps, -1, 1), 5 * h); this._cg(this.corps);
    if (this.chute) return this._pasChute(h);
    const m = this.m, ct = Math.cos(this.theta), st = Math.sin(this.theta), fx = Math.cos(this.psi), fz = Math.sin(this.psi);
    // ---- cinématique des roues (repère châssis, relatif au CG)
    const be = B0 + this.sR / BL, rRx = P.pivot[0] - BL * Math.cos(be) - this.cx, rRz = P.pivot[1] + BL * Math.sin(be) - this.cz;
    const rFx = P.axeAv[0] + DF[0] * this.sF - this.cx, rFz = P.axeAv[1] + DF[1] * this.sF - this.cz;
    const tRx = Math.sin(be) * ct - Math.cos(be) * st, tRy = Math.sin(be) * st + Math.cos(be) * ct;
    const tFx = DF[0] * ct - DF[1] * st, tFy = DF[0] * st + DF[1] * ct;
    const CR = this._contact(rRx, rRz, P.rAr, fx, fz, ct, st), CF = this._contact(rFx, rFz, P.rAv, fx, fz, ct, st);
    const roue = (C, R, s, tx, ty) => {
      const ry = C.y - this.y, vx = this.u - this.q * ry + s * tx, vy = this.w + this.q * C.xi + s * ty;
      const dn = -(vx * C.nx + vy * C.ny); C.N = C.pen > 0 ? Math.max(0, P.kPneu * C.pen + P.cPneu * dn) : 0; C.N = Math.min(C.N, 16000);
      C.vt = vx * C.ny - vy * C.nx; C.px = C.xi - C.nx * R; C.py = ry - C.ny * R;
    };
    roue(CR, P.rAr, this.dR, tRx, tRy); roue(CF, P.rAv, this.dF, tFx, tFy);
    const auSolR = CR.N > 0, auSolF = CF.N > 0, cp = Math.cos(this.phi), sp = Math.sin(this.phi);
    this.solAr = auSolR; this.solAv = auSolF; this.NF = CF.N; this.NR = CR.N;
    const pente = clamp(Math.atan2(-CR.nx, CR.ny), -.5, .5), cabre = this.theta - (auSolR ? pente : 0);
    // angle d'équilibre : CG à la verticale du contact arrière
    this.equilibre = Math.PI / 2 - Math.atan2(-rRz, -rRx) ;

    // ---- aides (peuvent être coupées)
    let gaz = clamp(c.gaz, 0, 1), fAv = clamp(c.freinAv, 0, 1), fAr = clamp(c.freinAr, 0, 1);
    const enWheelie = auSolR && !auSolF && cabre > 3 * RAD;
    let limEmb = 1;   // l'aide fait aussi patiner l'embrayage, comme un pilote
    if (A.equilibre && auSolR && !auSolF) {
      const cible = this.corps > 0.35 ? 1.5 * RAD : (gaz < .06 ? -1 : lerp(9 * RAD, this.equilibre - lerp(17, .5, clamp(this.u / 11, 0, 1)) * RAD, clamp((gaz - .1) / .75, 0, 1)));
      if (cible > 0) { const e = cible - cabre, cmde = 1.25 * (clamp(3.4 * e, -2.2, 1.75) - this.q) + 0.20 * Math.max(0, 1 - cabre / this.equilibre);
        gaz = clamp(gaz * clamp(cmde * 2.6 + .12, 0, 1), 0, 1);
        limEmb = clamp(cmde * 2.2 + .22, 0, 1);
        const f = clamp(-(cmde + .10) * 1.3, 0, .9); fAr = Math.max(fAr, f); }
      else if (cabre > this.equilibre - 6 * RAD) fAr = Math.max(fAr, .35);
    }
    if (A.equilibre && auSolR && this.kAr > .12) gaz *= clamp(1 - (this.kAr - .12) * (1.2 + 14 * Math.min(.6, Math.abs(this.phi))), .1, 1);  // dose le patinage
    if (A.equilibre && auSolR && Math.abs(this.phi) > .12) {   // en courbe : garde de l'adhérence pour tourner
      const t = Math.tan(this.phi) / (P.mu * 1.02), Fm = P.mu * this.m * G * .55 * Math.sqrt(Math.max(.03, 1 - t * t));
      gaz = Math.min(gaz, Math.pow(clamp(Fm * P.rAr / (Math.max(.3 * P.cMax, coupleMax(this.rpm, P.couple)) * this.ratio), .03, 1), 1 / lerp(.62, 1.2, clamp(this.rpm / (P.rupteur * .88), 0, 1))));
    }
    if (A.freinage) {
      const glF = (CF.vt - this.wF * P.rAv) / Math.max(2, Math.abs(CF.vt)); if (auSolF) fAv *= clamp(1 - (glF - .10) * 9, .0, 1);
      if (this.corps < .5) fAv *= clamp(1 + (cabre + 5 * RAD) * 7, .1, 1); else fAv *= clamp(1 + (cabre + 40 * RAD) * 5, 0, 1);
      fAv *= clamp(1 - Math.max(0, Math.abs(this.phi) - .25) * 1.3, .25, 1);
      fAv = Math.min(fAv, m * Math.min(.94 * G * (P.empattement - this.cx) / this.cz, 1.02 * P.mu * G) * P.rAv / P.freinAv);   // l'aide s'arrête juste avant le stoppie
      if (enWheelie) fAv = 0;
    }
    this.gazEff += (gaz - this.gazEff) * Math.min(1, (P.temps === 2 ? 17 : P.temps ? 21 : 34) * (P.rep || 1) * h); gaz = this.gazEff;
    if (A.freinage && fAr < .85 && auSolR && this.kAr < -.16) fAr *= .35;

    // ---- moteur, embrayage, boîte
    if (this.tShift > 0) this.tShift -= h; if (this.tCut > 0) this.tCut -= h;
    if (P.cvt) { const C = P.cvt, cible = clamp(lerp(C.bas, C.haut, Math.pow(gaz, .8)) / Math.max(30, Math.abs(this.wR) * 30 / Math.PI), C.min, C.max); this.gCvt = this.gCvt ? this.gCvt + (cible - this.gCvt) * Math.min(1, 5 * h) : C.max; }
    const rpm = this.rpm, Gt = this.ratio;
    if (P.temps && rpm > P.rupteur) this.tCut = 0.045;
    if (A.boiteAuto && this.tShift <= -0.0 && c.embrayage < .3) {
      this.tHold = (this.tHold || 0) - h;
      if (this.tHold <= 0 && auSolR) {
        if (rpm > (gaz > .6 ? P.montee[0] : P.montee[1]) && this.rapport < P.boite.length && this.glisseAr < .25) { this.passer(1); this.tHold = .45; }
        else if (this.rapport > 1 && !enWheelie && this.wR * P.primaire * P.boite[this.rapport - 2] * P.finale * 30 / Math.PI < (gaz > .8 ? P.descente[0] : P.descente[1])) { this.passer(-1); this.tHold = .35; }
      }
    }
    let Te = 0; const frott = P.frott[0] + rpm * P.frott[1];
    if (this.tCut <= 0 && (this.tShift <= 0 || P.dct)) Te = coupleMax(rpm, P.couple) * Math.pow(gaz, lerp(.62, 1.2, clamp(rpm / (P.rupteur * .88), 0, 1))) - frott * (1 - gaz * .9); else Te = -frott;
    if (!P.temps) Te = coupleMax(Math.abs(rpm), P.couple) * gaz - Math.sign(rpm) * (frott + (P.recup || 0) * (1 - Math.min(1, gaz * 6)) * clamp(rpm / 700, 0, 1)) * Math.min(1, Math.abs(rpm) / 60);
    else if (rpm < P.ralenti + 110) Te += clamp((P.ralenti + 110 - rpm) * .035 * P.cMax / 50, 0, P.cMax * .52);
    const cap = !P.temps ? P.capEmbrayage * limEmb : this.tShift > 0 && !P.dct ? 6 : P.capEmbrayage * (1 - clamp(c.embrayage, 0, 1)) * clamp((rpm - P.ralenti + 100 - gaz * (this.rapport === 1 || P.cvt ? P.decollage : 500)) / P.prise, 0, 1) * limEmb;

    // ---- adhérence (glissements combinés)
    const v0 = 2.2, chaud = T => T < 55 ? .94 + .06 * (T - 15) / 40 : T < 105 ? 1 : Math.max(.86, 1 - (T - 105) * .003), N0 = m * G * .5;
    const muR = P.mu * chaud(this.Tar) * (1 - .07 * clamp(CR.N / N0 - 1, -1, 2.2)) * (auSolR ? this.adherence(CR.X, CR.Z) : 1), muF = P.mu * chaud(this.Tav) * (1 - .07 * clamp(CF.N / N0 - 1, -1, 2.2)) * (auSolF ? this.adherence(CF.X, CF.Z) : 1), NgR = CR.N * cp, NgF = CF.N * cp;
    const vcR = this.v - this.cz * cp * this.p, uR = Math.max(Math.abs(CR.vt), v0), uF = Math.max(Math.abs(CF.vt), v0);
    const kR = (this.wR * P.rAr - CR.vt) / uR, kF = (this.wF * P.rAv - CF.vt) / uF;
    // guidonnage : la direction oscille quand la roue avant retouche le sol
    { const om = 2 * Math.PI * 6.5, ze = clamp(.42 - Math.abs(this.u) * .0085, .10, .42); if (auSolF && this.avLeve > .18 && Math.abs(this.u) > 5) this.dwob += clamp(CF.N / 2200, .2, 1.3) * (this.phi >= 0 ? 1 : -1) * Math.min(2.6, Math.abs(this.u) * .11);
      this.avLeve = auSolF ? 0 : (this.avLeve || 0) + h; this.dwob += h * (-om * om * this.wob - 2 * ze * om * this.dwob); this.wob = clamp(this.wob + h * this.dwob, -.12, .12); }
    const dG = Math.atan(Math.tan(this.delta + this.wob) * Math.cos(P.chasse) / Math.max(.4, cp));
    const aRi = -Math.atan((vcR + CR.px * this.r) / uR), aFi = dG - Math.atan((vcR + CF.px * this.r) / uF);
    // longueur de relaxation : la force latérale met ~15 cm de roulage à s'établir
    this.aRf += (aRi - this.aRf) * Math.min(1, h * Math.max(3.5, uR) / .14); this.aFf += (aFi - this.aFf) * Math.min(1, h * Math.max(3.5, uF) / .12);
    const aR = this.aRf, aF = this.aFf;
    const force = (N, mu, k, a) => { if (N <= 0) return [0, 0, 0]; const x = P.Ck * k / mu, yy = (P.Ca * a + P.Cg * this.phi) / mu, ro = Math.hypot(x, yy) || 1e-6, f = mu * N * adh(ro) / ro; return [f * x, f * yy, f * P.Ck / mu]; };
    const [FxR, FyR, dR] = force(NgR, muR, kR, aR), [FxF, FyF, dF] = force(NgF, muF, kF, aF);
    { const q = (T, F, s, u) => T + h * (Math.min(9000, Math.abs(F) * s * u) * .0042 - (T - 22) * .012 * (1 + Math.abs(this.u) * .05)); this.Tar = q(this.Tar, Math.hypot(FxR, FyR), Math.hypot(kR, aR), uR); this.Tav = q(this.Tav, Math.hypot(FxF, FyF), Math.hypot(kF, aF), uF); }
    this.glisseAr = auSolR ? Math.hypot(kR, aR) : 0; this.glisseAv = auSolF ? Math.hypot(kF, aF) : 0; this.kAr = kR;

    // ---- rotation des roues et du vilebrequin (implicite : stable même roue bloquée)
    const IR = P.IrAr + h * P.rAr * P.rAr * dR / uR, IF = P.IrAv + h * P.rAv * P.rAv * dF / uF;
    const frein = (w, I, T, Tb) => { const w1 = w + h * T / I, d = h * Tb / I; return Math.abs(w1) <= d ? 0 : w1 - Math.sign(w1) * d; };
    let wR1 = this.wR - h * FxR * P.rAr / IR, we1 = this.we + h * Te / P.Ivil;
    const Tl = (we1 - Gt * wR1) / (h * (1 / P.Ivil + Gt * Gt / IR)), Tc = clamp(Tl, -cap * (P.dribble || 1), cap);
    we1 -= h * Tc / P.Ivil; wR1 = frein(wR1, IR, Tc * Gt, fAr * P.freinAr + (auSolR ? P.crr * CR.N * P.rAr : .3));
    const wF1 = frein(this.wF, IF, -FxF * P.rAv, fAv * P.freinAv + (auSolF ? P.crr * CF.N * P.rAv : .15));
    const aRr = (wR1 - this.wR) / h, aFr = (wF1 - this.wF) / h, ae = (we1 - this.we) / h;
    this.wR = wR1; this.wF = wF1; this.we = P.temps ? Math.max(60, we1) : we1; this.Tc = Tc;

    // ---- suspensions
    const susp = (s, d, k, s0, cC, cD, sm, sM) => { let F = k * (s + s0) + (s > 0 ? P.k3 * s * s * s : 0) + (d > 0 ? cC : cD) * d;
      if (s > sM) F += 160000 * (s - sM) + 900 * d; if (s < sm) F += 90000 * (s - sm) + 300 * d; return F; };
    const NsR = (P.mMoto + P.mPilote) * G * (P.empattement - P.r0) / P.empattement, NsF = (P.mMoto + P.mPilote) * G * P.r0 / P.empattement;
    const FsR = susp(this.sR, this.dR, P.kAr, NsR * Math.cos(B0) / P.kAr, P.cArC, P.cArD, P.sMinAr, P.sMaxAr);
    const FsF = susp(this.sF, this.dF, P.kAv, NsF * DF[1] / P.kAv, P.cAvC, P.cAvD, P.sMinAv, P.sMaxAv);
    const Rf = [CR.N * CR.nx + FxR * CR.ny, CR.N * CR.ny - FxR * CR.nx], Ff = [CF.N * CF.nx + FxF * CF.ny, CF.N * CF.ny - FxF * CF.nx];
    const Tch = clamp(Tc * Gt / P.rPignon, -9000, 9000), ga = -.043, Cch = Tch * (Math.sin(be) * Math.cos(ga) + Math.cos(be) * Math.sin(ga)); // tension de chaîne : anti-cabrage du bras
    const pR = Rf[0] * tRx + Rf[1] * tRy, pF = Ff[0] * tFx + Ff[1] * tFy;
    this.dR += h * (pR + Cch - FsR) / P.mnsAr; this.dF += h * (pF - FsF) / P.mnsAv; this.sR += h * this.dR; this.sF += h * this.dF;
    const eR = (FsR - Cch) - pR, eF = FsF - pF; // écart dû à l'inertie des masses non suspendues
    const BR = [Rf[0] + eR * tRx, Rf[1] + eR * tRy], BF = [Ff[0] + eF * tFx, Ff[1] + eF * tFy];

    // ---- châssis dans son plan
    const FyT = FyR + FyF * Math.cos(dG), sol = auSolR || auSolF, ay = FyT / m, ge = sol ? G * cp + ay * sp : G;
    const drag = .5 * 1.2 * P.CdA * this.u * Math.abs(this.u);
    const ax = (BR[0] + BF[0] - drag - Math.abs(FyF * Math.sin(dG)) * Math.sign(this.u) * Math.min(1, Math.abs(this.u))) / m;
    let My = CR.px * BR[1] - CR.py * BR[0] + CF.px * BF[1] - CF.py * BF[0] + P.IrAr * aRr + P.IrAv * aFr + P.Ivil * ae + drag * .1;
    // barre anti-retournement : vrai contact avec le sol, avec frottement
    this.racle = 0; let Fbx = 0, Fby = 0; if (P.barre && this.theta > .6) { const bx = P.barre[0] - this.cx, bz = P.barre[1] - this.cz, px = bx * ct - bz * st, py = bx * st + bz * ct, pe = this.sol(this.X + fx * px, this.Z + fz * px) - this.y - py;
      if (this.theta > 1.27 && this.air < .5 && this.q > -.6) My -= P.Iyy * (150 * (this.theta - 1.27) + 20 * Math.max(0, this.q));   // la barre encaisse la rotation, même si la moto a sauté
      if (pe > 0) { Fby = clamp(400000 * pe - 9000 * (this.w + this.q * px), 0, 40000); Fbx = -.32 * Fby * clamp((this.u - this.q * py) / .4, -1, 1); My += px * Fby - py * Fbx; this.racle = Math.min(1, Fby / 900) * Math.min(1, Math.abs(this.u) / 3); } }
    if (P.tire) { if (this.corps < -.45 && c.corps < -.45 && this.gazEff > .7 && auSolF && this.dispo !== false) { this.tTire = .42; this.dispo = false; } else if (c.corps > -.2) this.dispo = true; if (this.tTire > 0) { this.tTire -= h; if (auSolR && gaz > .35) My += P.tire; } }
    if (!sol) My += -this.corps * 95 - this.q * 14 * P.Iyy / 40; else if (enWheelie) My -= this.q * 16 * P.Iyy / 40;
    this.ax = ax; this.u += h * (ax + Fbx / m + this.r * vcR); this.w += h * ((BR[1] + BF[1] + Fby) / m - ge); this.q += h * My / P.Iyy;
    this.theta += h * this.q; this.y += h * this.w;

    // ---- latéral : le pilote vise une inclinaison, il l'obtient en contre-braquant
    const U = Math.max(.5, Math.abs(this.u)), dir = clamp(c.direction, -1, 1), lent = clamp((3.6 - U) / 2.2, 0, 1);
    const phiMax = Math.min(enWheelie ? 17 * RAD : A.equilibre ? Math.min(P.inclinaisonMax - 5 * RAD, Math.atan(.86 * Math.min(muF, muR))) : P.inclinaisonMax, Math.atan(U * U / (2.6 * G)) + .02);
    this.phiC += clamp((dir * phiMax - this.phiC) * 5.5, sol ? -1.9 * (P.vir || 1) : -.6, sol ? 1.9 * (P.vir || 1) : .6) * h;
    const Ng = NgR + NgF, hz = Math.max(.3, -((CR.py * NgR + CF.py * NgF) / Math.max(1, Ng)) || this.cz);
    const pp = 62 * (this.phiC - this.phi) - 13.5 * this.p;
    if (auSolF) {
      const FyReq = (Ng * hz * sp - P.Ixx * pp) / (hz * Math.max(.4, cp)) - FyR, a = (adhInv(FyReq / Math.max(60, muF * NgF)) * muF - P.Cg * this.phi) / P.Ca;
      let d = a + Math.atan((vcR + CF.px * this.r) / uF);
      const dl = Math.atan(dir * Math.tan(P.braquageMax) * .85); d = lerp(d, dl, lent);
      const lim = Math.min(P.braquageMax, .10 + 7.5 / (U * U) + .55 * Math.abs(aR));
      this.delta = approche(this.delta, clamp(Math.atan(Math.tan(d) * cp / Math.cos(P.chasse)), -lim, lim), 9 * h);
    } else this.delta = approche(this.delta, clamp(dir * .16 - this.phi * .3, -.3, .3), 2.5 * h);
    // hanches et genoux du pilote (pied au sol à l'arrêt)
    const capM = (!sol ? (A.equilibre ? 150 : 30) : lent > 0 ? 60 + 1100 * lent : enWheelie ? 330 : (A.equilibre ? 170 : 70) + 200 * clamp(1 - NgF / 300, 0, 1)) * m / 188;
    // aide : si la moto s'écarte trop de l'inclinaison voulue, le pilote la rattrape du corps et du pied
    const rat = A.equilibre && sol && !enWheelie ? 2600 * clamp((Math.abs(this.phi - this.phiC) - .10) / .22, 0, 1) * m / 188 : 0;
    const Mr = clamp(P.Ixx * pp - (sol ? Ng * hz * sp - FyT * hz * cp : 0), -capM - rat, capM + rat);
    const lm = 2.4 * m * G, Mx = (sol ? clamp(Ng * hz * sp - FyT * hz * cp, -lm * .32, lm * .32) : 0) + Mr;
    this.p += h * Mx / P.Ixx; this.phi += h * this.p;
    const rCible = G * Math.tan(this.phi) / Math.max(2.5, U);
    let Mz = CR.px * FyR + CF.px * FyF * Math.cos(dG);
    if (auSolR && NgF < 250) Mz += clamp((rCible - this.r) * 7 * P.Izz, -9 * P.Izz, 9 * P.Izz) * (1 - NgF / 250) - CR.px * FyR * .85 * (1 - NgF / 250);
    if (!sol) Mz -= this.r * 6;
    this.v += h * (ay - this.u * this.r); this.r += h * Mz / P.Izz;
    if (U < 1 && gaz < .02) { this.v *= 1 - 4 * h; this.r *= 1 - 4 * h; if (Math.abs(this.u) < .25) this.u *= 1 - 6 * h; }
    this.psi += h * this.r;
    const vt = this.v - this.cz * cp * this.p; this.vLat = vt;
    this.X += h * (fx * this.u - fz * vt); this.Z += h * (fz * this.u + fx * vt);
    this.angF += h * this.wF; this.angR += h * this.wR; this.gliss = this.glisseAr;

    // ---- suivi des figures et chutes
    const W = this.wheelie;
    if (enWheelie && cabre > 7 * RAD) { if (!W.actif) { W.actif = true; W.t = W.d = W.max = 0; } W.t += h; W.d += h * Math.abs(this.u); W.max = Math.max(W.max, cabre); }
    else if (auSolF && W.actif) { W.actif = false; W.fini = { t: W.t, d: W.d, max: W.max }; }
    if (sol) { if (this.air > .25) this.impact = Math.min(1, Math.abs(this.w) / 6 + .3); this.air = 0; } else this.air += h;
    this.contacts = { R: CR, F: CF };
    if (this.air < .4 && this.theta > (P.barre ? 104 : 82) * RAD) this._tombe('Retournement : trop de gaz, frein arrière trop tard');
    else if (sol && Math.abs(this.phi) > 62 * RAD) this._tombe(this.glisseAv > this.glisseAr ? "Perte de l'avant" : "Perte de l'arrière");
    else if (sol && cabre < -62 * RAD) this._tombe('Passage par-dessus le guidon');
    else if (Math.abs(this.theta) > 2.4) this._tombe('Figure ratée');
  }
  _tombe(raison) { const hc = this.y - this.sol(this.X, this.Z), l = hc * Math.sin(this.phi); // en chute, X/Z/y suivent le CG
    this.X -= Math.sin(this.psi) * l; this.Z += Math.cos(this.psi) * l; this.y += hc * (Math.cos(this.phi) - 1);
    this.chute = raison; this.tChute = 0; this.cote = this.phi >= 0 ? 1 : -1; this.vC = [Math.cos(this.psi) * this.u - Math.sin(this.psi) * (this.vLat || 0), Math.sin(this.psi) * this.u + Math.cos(this.psi) * (this.vLat || 0)]; this.wheelie.actif = false; this.r = clamp(this.r + this.cote * .6, -4, 4); }
  /** heurt d'un obstacle solide */
  heurter(nx, nz, rebond = .3) { const vx = Math.cos(this.psi) * this.u, vz = Math.sin(this.psi) * this.u, vn = vx * nx + vz * nz; if (vn >= 0) return; 
    if (this.chute) { const k = this.vC[0] * nx + this.vC[1] * nz; if (k < 0) { this.vC[0] -= 1.3 * k * nx; this.vC[1] -= 1.3 * k * nz; } return; }
    if (vn < -5) { this._tombe('Choc'); this.vC = [vx - (1 + rebond) * vn * nx, vz - (1 + rebond) * vn * nz]; } else { this.u *= .2; this.X += nx * .05; this.Z += nz * .05; } }
  _pasChute(h) {
    this.tChute += h; const g0 = this.sol(this.X, this.Z), V = Math.hypot(...this.vC);
    this.w -= G * h; this.y += this.w * h; const bas = g0 + lerp(this.cz, .30, clamp(Math.abs(this.phi) / 1.35, 0, 1));
    const touche = this.y <= bas + .02; if (this.y < bas) { this.y = lerp(this.y, bas, Math.min(1, 25 * h)); if (this.w < 0) this.w *= -.18; }
    const cib = this.cote * 80 * RAD; this.p += h * (34 * (cib - this.phi) - 7 * this.p); this.phi += h * this.p;
    this.q += h * (-26 * (Math.abs(this.theta) > 1.9 ? this.theta - Math.sign(this.theta) * 2 * Math.PI : this.theta) - 6 * this.q); this.theta += h * this.q;
    if (touche && V > 0) { const d = Math.max(0, V - .62 * G * h) / V; this.vC[0] *= d; this.vC[1] *= d; this.r *= 1 - 1.6 * h; }
    this.X += this.vC[0] * h; this.Z += this.vC[1] * h; this.psi += this.r * h; this.u = V;
    this.wF *= 1 - .5 * h; this.wR *= 1 - .9 * h; this.angF += h * this.wF; this.angR += h * this.wR; this.we = approche(this.we, this.P.temps ? 188 : 0, 500 * h);
    this.sF = approche(this.sF, -.08, .6 * h); this.sR = approche(this.sR, -.1, .6 * h); this.dF = this.dR = 0; this.delta = approche(this.delta, this.cote * .45, 3 * h);
    this.NF = this.NR = 0; this.glisseAr = touche ? Math.min(1, V / 6) : 0; this.glisseAv = 0; this.gazEff = 0; this.contacts = null;
  }
}
