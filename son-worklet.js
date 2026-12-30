// Synthèse d'un monocylindre : 4 temps (une explosion tous les deux tours) ou 2 temps (une par tour, pot de détente). Résonance de ligne d'échappement, admission, pneus, vent.
class Mono extends AudioWorkletProcessor {
  constructor() { super(); this.c = { rpm: 1800, gaz: 0, glisse: 0, v: 0, coupe: 0, vol: 0, deux: 0, ton: 1, elec: 0, bi: 0, sourd: 0, rau: 0 }; this.s2 = true; this.lo = 0; this.pe = this.pg = this.pt = 0; this.s = { ...this.c }; this.ph = 0; this.t = 1; this.amp = 0; this.rate = 1;
    this.d = new Float32Array(2048); this.i = 0; this.lp = 0; this.q = [[95, 3, 1.2], [210, 4, .9], [430, 4, .65], [980, 3, .38], [2300, 2, .16]].map(([f, q, g]) => ({ f, q, g, a: 0, b: 0 })); this.n1 = this.n2 = this.n3 = this.n4 = 0; this.pet = 0; this.tb = { a: 0, b: 0 };
    this.port.onmessage = e => Object.assign(this.c, e.data); }
  bp(o, x, f, q) { const w = 2 * Math.sin(Math.PI * Math.min(f, sampleRate / 7) / sampleRate); const h = x - o.b - o.a / q; o.a += w * h; o.b += w * o.a; return o.a / q; }
  process(_, [out]) { const o = out[0], s = this.s, c = this.c, sr = sampleRate;
    for (let k = 0; k < o.length; k++) {
      for (const z in c) s[z] += (c[z] - s[z]) * .0012;
      const bruit = Math.random() * 2 - 1; const D = c.deux; this.ph += s.rpm / (D ? 60 : 120) / sr; this.t += 1 / sr;
      const seuil = c.bi === 1 ? .5 : .375; let feu = false; if (this.ph >= 1) { this.ph -= 1; feu = true; this.s2 = false; } else if (c.bi && !this.s2 && this.ph >= seuil) { feu = true; this.s2 = true; }
      if (feu) { this.t = 0; let ch = c.coupe ? .12 : .30 + .70 * s.gaz; if (D) { const cle = Math.min(1, Math.max(0, (s.rpm - 6500) / 2500)); ch *= .62 + .55 * cle * s.gaz; if (s.gaz < .25 && Math.random() < .42) ch *= .35; } this.amp = ch * (1 + (Math.random() - .5) * (s.rpm < 2600 ? .34 : .13)); if (s.gaz < .06 && !D && s.rpm > 3800 && Math.random() < .10) this.pet = 1; if (c.coupe && Math.random() < .5) this.pet = 1; }
      if (c.elec) {   // moteur synchrone : harmoniques électriques, engrènement de la courroie, chaîne
        const f = Math.abs(s.rpm) / 60, on = Math.min(1, f / 6), g = s.gaz, w = 6.2832; this.pe = (this.pe + f * 4 / sr) % 1; this.pg = (this.pg + f * 22 / sr) % 1; this.pt = (this.pt + s.v * 7.1 / sr) % 1;
        this.n3 += (bruit - this.n3) * .012; this.n1 += (bruit - this.n1) * .25; const cr = this.n1 * (.35 + .65 * Math.max(0, Math.sin(this.pt * w))) * Math.min(1, s.v / 14) * .22;
        const el = (Math.sin(this.pe * w) * .10 + Math.sin(this.pe * w * 3) * .05 + Math.sin(this.pe * w * 6) * .085 * (.3 + g)) * (.3 + .9 * g), en = (Math.sin(this.pg * w) * .11 + Math.sin(this.pg * w * 2) * .035) * (.35 + .8 * g);
        const pn = this.bp(this.tb, bruit, 620 + s.v * 9, 2.4) * Math.min(1, s.glisse) * .75;
        o[k] = Math.tanh((el + en) * on * 1.5 + cr + this.n3 * Math.min(1, s.v * s.v / 900) * 1.5 + pn) * s.vol; continue; }
      const dur = D ? .00055 + .75 / Math.max(1500, s.rpm) : .0011 + 1.1 / Math.max(900, s.rpm); let e = this.amp * Math.exp(-this.t / dur) * (1 + bruit * (.25 + .5 * s.gaz)) - this.amp * .42 * Math.exp(-this.t / (dur * 2.3));
      e += this.pet * bruit * .9; this.pet *= .9985; if (this.pet < .01) this.pet = 0;
      const L = Math.floor(sr * (D ? .0031 / c.ton * 1.4 : .0046)), r = this.d[(this.i - L + 2048) & 2047]; this.lp += (r - this.lp) * (D ? .62 : .42); const w = e - this.lp * (D ? .68 : .56); this.d[this.i] = w; this.i = (this.i + 1) & 2047;
      let y = w * .55; for (const b of this.q) y += this.bp(b, w, b.f * c.ton * (1 + s.rpm / 60000), b.q) * b.g;
      this.n1 += (bruit - this.n1) * .09; const adm = this.n1 * s.gaz * (.35 + .65 * Math.max(0, Math.sin(this.ph * (D ? 6.283 : 12.566)))) * .9;
      this.n2 += (bruit - this.n2) * .5; const mec = (bruit - this.n2) * .035 * (s.rpm / 9000) * (1 + Math.sin(this.ph * 25.13));
      if (c.rau) y += Math.tanh(y * 5) * c.rau * (.25 + .6 * s.gaz);
      y = Math.tanh((y * 1.25 + adm + mec) * (.75 + s.gaz * .9)) * (.42 + .4 * s.gaz + .18 * Math.min(1, s.rpm / 9000));
      this.n3 += (bruit - this.n3) * .012; const vent = this.n3 * Math.min(1, s.v * s.v / 1300) * 1.6;
      const pneu = this.bp(this.tb, bruit, 620 + s.v * 9, 2.4) * Math.min(1, s.glisse) * .75;
      if (c.sourd) { this.lo += (y - this.lo) * .22; y = this.lo * 1.25; } o[k] = Math.tanh((y * .72 + vent + pneu)) * s.vol;
    }
    for (let j = 1; j < out.length; j++) out[j].set(o); return true; }
}
registerProcessor('mono', Mono);
