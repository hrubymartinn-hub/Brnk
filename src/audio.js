// ===== Audio: mikrofon, detekce, syntéza, sekvencer =====
const AE = (() => {
  let ctx = null, master = null, an = null, src = null, stream = null, sink = null;
  let td = null, fd = null;
  const dec = new Float32Array(2048), yd = new Float32Array(1200);
  const hist = [];
  let frame = 0;
  const st = { on: false, rms: 0, nf: 0.001, lo: 0.006, onset: -9, onsetN: 0, pitch: null, chroma: new Float32Array(12), chromaT: 0, active: false, lastSound: -9 };
  const P = { gate: 0.012, nfK: 8, latency: 0, vol: 0.8, clickVol: 0.7 };

  const GUM = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
  let gen = 0, zeroRun = 0, lastCT = -1, lastAdv = 0;
  // šum v místnosti: minimum hlasitosti v půlvteřinových blocích za posledních ~4 s
  const nfRing = []; let nfMin = 9, nfN = 0, held = null, onPk = 0, onDip = true;
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = P.vol;
    master.connect(comp); comp.connect(ctx.destination);
    lastCT = -1; lastAdv = performance.now();
  }
  async function ensure() {
    if (!ctx) build();
    if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
    return ctx;
  }
  function unlock() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }
  // napojí stream mikrofonu na analyzátor (analyzátor zůstává, mění se jen zdroj)
  function wire() {
    if (!an) {
      an = ctx.createAnalyser(); an.fftSize = 16384; an.smoothingTimeConstant = 0.15;
      an.minDecibels = -120; an.maxDecibels = -10;
      sink = ctx.createGain(); sink.gain.value = 0;
      an.connect(sink); sink.connect(ctx.destination);
      td = new Float32Array(an.fftSize); fd = new Float32Array(an.frequencyBinCount);
    }
    src = ctx.createMediaStreamSource(stream); src.connect(an);
    zeroRun = 0; gen++;
  }
  async function micOn() {
    await ensure();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nomic');
    stream = await navigator.mediaDevices.getUserMedia(GUM);
    wire(); st.on = true;
  }
  function micOff() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    try { src && src.disconnect(); an && an.disconnect(); sink && sink.disconnect(); } catch (e) {}
    stream = null; src = null; an = null; sink = null; st.on = false; st.pitch = null; st.active = false;
  }
  // ---- zdraví po zhasnutí displeje / přerušení ----
  function clockOk() {
    if (!ctx) return true;
    const c = ctx.currentTime, p = performance.now();
    if (c !== lastCT) { lastCT = c; lastAdv = p; }
    return ctx.state === 'running' && p - lastAdv < 1200;
  }
  function micOk(strict) {
    if (!st.on) return true;
    const tr = stream && stream.getAudioTracks()[0];
    return !!tr && tr.readyState === 'live' && !tr.muted && !!an && !(strict && zeroRun > 90);
  }
  function healthy(strict) { return clockOk() && micOk(strict); }
  function rebuild() {
    const old = ctx;
    try { src && src.disconnect(); } catch (e) {}
    src = null; an = null; sink = null; master = null; ctx = null;
    try { old && old.close(); } catch (e) {}
    try { [...SEQS].forEach(q => q.stop()); } catch (e) {}
    ksCache.clear(); build(); ctx.resume().catch(() => {});
  }
  // hard = volané z ťuknutí: když hodiny stojí, postaví zvuk znovu (musí proběhnout synchronně v gestu)
  async function revive(hard, strict) {
    if (!ctx) return true;
    if (hard && !clockOk()) rebuild();
    if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 900))]);
    if (ctx.state !== 'running') return false;
    if (st.on && !micOk(strict)) {
      try { stream && stream.getTracks().forEach(t => t.stop()); src && src.disconnect(); } catch (e) {}
      stream = await navigator.mediaDevices.getUserMedia(GUM);
      wire();
    } else if (st.on && !src) wire();
    await new Promise(r => setTimeout(r, 250));
    return clockOk() && micOk(false);
  }
  const now = () => (ctx ? ctx.currentTime : performance.now() / 1000);

  // --- YIN ---
  function yin(x, len, sr) {
    const W = 1024, tmax = Math.min(Math.floor(sr / 62), len - W - 1), tmin = Math.max(2, Math.floor(sr / 1400));
    let run = 0; yd[0] = 1;
    for (let t = 1; t <= tmax; t++) {
      let s = 0;
      for (let j = 0; j < W; j++) { const v = x[j] - x[j + t]; s += v * v; }
      run += s; yd[t] = run > 0 ? s * t / run : 1;
    }
    let tau = -1;
    for (let t = tmin; t < tmax; t++) { if (yd[t] < 0.12) { while (t + 1 < tmax && yd[t + 1] < yd[t]) t++; tau = t; break; } }
    if (tau < 0) {
      // žádné jasné minimum: vezmi nejkratší periodu, která je skoro stejně dobrá jako ta nejlepší
      // (jinak u tichého tónu s brumem vyjde o 1–2 oktávy níž)
      let mn = 9; for (let t = tmin; t < tmax; t++) if (yd[t] < mn) mn = yd[t];
      if (mn > 0.3) return null;
      for (let t = tmin; t < tmax; t++) { if (yd[t] <= mn + 0.07) { while (t + 1 < tmax && yd[t + 1] < yd[t]) t++; tau = t; break; } }
    }
    const a = yd[tau - 1], b = yd[tau], c = yd[tau + 1], den = a + c - 2 * b;
    const sh = Math.abs(den) > 1e-9 ? 0.5 * (a - c) / den : 0;
    const f = sr / (tau + sh);
    return { f, midi: 69 + 12 * Math.log2(f / 440), conf: 1 - b };
  }
  // --- chroma ---
  function chromaFrom(sr, N, out) {
    out.fill(0);
    const bin = sr / N, lo = Math.max(2, Math.floor(70 / bin)), hi = Math.min(fd.length - 2, Math.ceil(1500 / bin));
    let mx = -300; for (let i = lo; i <= hi; i++) if (fd[i] > mx) mx = fd[i];
    const floor = mx - 42;
    for (let i = lo; i <= hi; i++) {
      const v = fd[i];
      if (v < floor || v < fd[i - 1] || v < fd[i + 1]) continue;
      const a = fd[i - 1], c = fd[i + 1], den = a + c - 2 * v;
      const sh = den ? 0.5 * (a - c) / den : 0;
      const f = (i + sh) * bin, m = 69 + 12 * Math.log2(f / 440), r = Math.round(m);
      if (Math.abs(m - r) > 0.42) continue;
      out[((r % 12) + 12) % 12] += Math.pow(10, (v - mx) / 20) * (f < 400 ? 1 : 400 / f);
    }
    let n = 0; for (let k = 0; k < 12; k++) n += out[k] * out[k];
    n = Math.sqrt(n) || 1; for (let k = 0; k < 12; k++) out[k] /= n;
  }
  function analyze() {
    if (!st.on || !an) return;
    an.getFloatTimeDomainData(td);
    const n = td.length, sr = ctx.sampleRate, t = ctx.currentTime;
    let s = 0; for (let i = n - 1024; i < n; i++) s += td[i] * td[i];
    const rms = Math.sqrt(s / 1024); st.rms = rms;
    zeroRun = rms < 1e-7 ? zeroRun + 1 : 0;
    if (rms > 1e-6) nfMin = Math.min(nfMin, rms);
    if (++nfN >= 30) { nfRing.push(nfMin); if (nfRing.length > 8) nfRing.shift(); nfMin = 9; nfN = 0; st.nf = Math.max(3e-5, Math.min(...nfRing)); }
    // práh pro výšku tónu a akordy: kousek nad šumem (tichý mikrofon iPhonu), nejvýš původní práh
    st.lo = Math.min(P.gate * 0.5, Math.max(0.0005, st.nf * P.nfK));
    hist.push(rms); if (hist.length > 7) hist.shift();
    let mn = 9; for (let i = 0; i < hist.length - 1; i++) mn = Math.min(mn, hist[i]);
    // úder: prudký nárůst nad práh; další až poté, co hlasitost aspoň trochu klesla (pomalé brnknutí přes 6 strun = 1 úder)
    onPk = Math.max(onPk, rms); if (rms < onPk * 0.8) onDip = true;
    if (rms > P.gate && rms > mn * 1.7 + P.gate * 0.25 && t - st.onset > 0.12 && (onDip || t - st.onset > 0.35)) {
      st.onset = t - 512 / sr - P.latency; st.onsetN++; onPk = rms; onDip = false;
    }
    st.active = rms > Math.min(P.gate * 0.6, Math.max(st.lo * 2, 0.002));
    if (st.active) st.lastSound = t;
    if (rms > st.lo) {
      const half = 1024 + Math.floor(sr / 2 / 62) + 4, off = n - half * 2;
      for (let i = 0; i < half; i++) dec[i] = (td[off + 2 * i] + td[off + 2 * i + 1]) * 0.5;
      const p = yin(dec, half, sr / 2);
      // nový tón musí začít dost nahlas; v dozvuku jen pokračuje ten samý (jinak by vyskočil brum ze sítě apod.)
      if (p && (rms > st.lo * 2.5 || (held != null && Math.abs(p.midi - held) < 0.7))) { st.pitch = p; held = p.midi; }
      else { st.pitch = null; if (rms <= st.lo * 2.5 && p && p.conf > 0.9) held = null; }
    } else { st.pitch = null; held = null; }
    if ((frame++ & 1) === 0 && rms > st.lo) { an.getFloatFrequencyData(fd); chromaFrom(sr, an.fftSize, st.chroma); st.chromaT = t; }
  }

  // --- syntéza (Karplus-Strong) ---
  const ksCache = new Map();
  function ks(midi) {
    if (ksCache.has(midi)) return ksCache.get(midi);
    const sr = ctx.sampleRate, f = 440 * 2 ** ((midi - 69) / 12);
    const N = Math.max(2, Math.round(sr / f - 0.5)), len = Math.floor(sr * 2.4);
    const b = ctx.createBuffer(1, len, sr), y = b.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < N; i++) { lp += 0.5 * ((Math.random() * 2 - 1) - lp); y[i] = lp; }
    let mean = 0; for (let i = 0; i < N; i++) mean += y[i]; mean /= N; for (let i = 0; i < N; i++) y[i] -= mean;
    const d = Math.pow(0.001, 1 / (2.6 * f));
    y[N] = d * 0.5 * y[0];
    for (let i = N + 1; i < len; i++) y[i] = d * 0.5 * (y[i - N] + y[i - N - 1]);
    let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(y[i]));
    const g = 0.5 / (pk || 1), fade = Math.floor(sr * 0.08);
    for (let i = 0; i < len; i++) y[i] *= g * (i > len - fade ? (len - i) / fade : 1);
    ksCache.set(midi, b); return b;
  }
  function pluck(midi, t, gain = 0.5) {
    if (!ctx) return;
    const s = ctx.createBufferSource(); s.buffer = ks(midi);
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g); g.connect(master); s.start(Math.max(t, ctx.currentTime));
  }
  // strings to hit for token
  function stringsFor(v, tok) {
    const N = T.N, played = v.fr.map((f, i) => i).filter(i => v.fr[i] >= 0);
    if (tok === 'D') return played;
    // nahoru: kytara jen 3 tenké struny, ukulele všechny (zespodu nahoru)
    if (tok === 'U') return (N === 6 ? [5, 4, 3] : played.slice().reverse()).filter(i => v.fr[i] >= 0);
    if (tok === 'B') return [T.bassString(v)];
    if (tok === 'b') return [T.altBass(v)];
    if (/[1-6]/.test(tok)) { const i = N - (+tok); return i >= 0 && v.fr[i] >= 0 ? [i] : [T.altBass(v)]; }
    return [];
  }
  function strum(v, tok, t, spacing = 0.014, capo = 0) {
    const idx = stringsFor(v, tok);
    const g = tok === 'D' ? 0.42 : tok === 'U' ? 0.3 : 0.55;
    idx.forEach((i, k) => pluck(T.OPEN[i] + v.fr[i] + capo, t + k * spacing, g));
  }
  function click(t, acc) {
    if (!ctx || P.clickVol <= 0) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = acc ? 1900 : 1250;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime((acc ? 0.5 : 0.32) * P.clickVol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.06);
  }
  function chime() { if (!ctx) return; const t = ctx.currentTime; pluck(76, t, 0.25); pluck(83, t + 0.08, 0.2); }
  function setVol(v) { P.vol = v; if (master) master.gain.value = v; }

  return { st, P, ensure, unlock, micOn, micOff, analyze, now, pluck, strum, stringsFor, click, chime, setVol, get ctx() { return ctx; }, get stream() { return stream; }, get gen() { return gen; }, healthy, revive, yin, ks };
})();

// --- shoda akordu (chroma vs šablona) ---
function chordSims(names, capo = 0) {
  const c = AE.st.chroma, out = {};
  for (const n of names) { const t = T.template(n, capo); let s = 0; for (let i = 0; i < 12; i++) s += t[i] * c[i]; out[n] = s; }
  return out;
}
const POOL = ['C','G','D','Emi','Ami','E','A','Dmi','F','E7','A7','D7','G7','H7','Hmi'];
function judgeChord(target, extra = [], capo = 0, thr = 0.8) {
  const st = AE.st;
  if (!st.on || !st.active || AE.now() - st.chromaT > 0.2) return { ok: false, sim: 0, best: null, quiet: true };
  const names = [...new Set([target, ...extra, ...POOL])];
  const sims = chordSims(names, capo);
  let best = null, bs = -1;
  for (const n of names) if (sims[n] > bs) { bs = sims[n]; best = n; }
  const ts = sims[target];
  const pb = T.parse(best), pt = T.parse(target), same = T.key(pb) === T.key(pt);
  const tol = 0.02;
  if (!same && ts >= bs - tol) { best = target; }
  // prázdné struny (prsty netlačí) nesmí projít jako akord
  const ot = T.tplNotes(T.OPEN.map(m => m + capo)); let os = 0; for (let i = 0; i < 12; i++) os += ot[i] * st.chroma[i];
  const pcs = a => [...new Set(a.map(m => m % 12))].sort().join(), sameAsOpen = pcs(T.notes(T.voicing(target), capo)) === pcs(T.OPEN);
  return { ok: ts >= thr && (same || ts >= bs - tol) && (sameAsOpen || ts > os + 0.02), sim: ts, best, bs };
}

// Typické chyby začátečníka: prsty zrcadlově, nebo o strunu vedle.
// Porovná slyšený akord s tvarem posunutým/zrcadleným; vrací 'mirror' | 'thin' | 'thick' | null.
const shapeAcc = { name: null, sc: {} };
function shapeHint(target, capo = 0) {
  const st = AE.st;
  if (!st.on || !st.active || AE.now() - st.chromaT > 0.2) return null;
  const v = T.voicing(target); if (!v) return null;
  if (shapeAcc.name !== target) { shapeAcc.name = target; shapeAcc.sc = { mirror: 0, thin: 0, thick: 0, open: 0 }; }
  const fr = v.fr, c = st.chroma, N = T.N, pressed = fr.map((x, s) => s).filter(s => fr[s] > 0);
  if (!pressed.length) return null;
  const sim = f => { const t = T.tplNotes(f.map((x, s) => x < 0 ? null : T.OPEN[s] + x + capo).filter(x => x != null)); let r = 0; for (let i = 0; i < 12; i++) r += t[i] * c[i]; return r; };
  const moved = map => { const out = fr.map(x => (x < 0 ? x : 0)); for (const s of pressed) { const d = map(s); if (d < 0 || d > N - 1) return null; out[d] = fr[s]; } return out; };
  const base = sim(fr), open = sim(fr.map(x => (x < 0 ? x : 0))); let best = null, bv = 0;
  // když to zní jako jiný běžný akord stejně dobře, nejde o chybu tvaru – appka pak radši napíše, co slyší
  const sims = chordSims(POOL, capo); let lib = 0; for (const n of POOL) if (n !== target && sims[n] > lib) lib = sims[n];
  for (const [k, map] of [['mirror', s => N - 1 - s], ['thin', s => s + 1], ['thick', s => s - 1], ['open', null]]) {
    const f = map ? moved(map) : null; const val = k === 'open' ? open : f && f.join() !== fr.join() ? sim(f) : 0;
    // zrcadlo/posun jen když sedí líp než prázdné struny (jinak prsty spíš netlačí)
    const hit = val > 0.8 && val > base + 0.1 && val >= lib - 0.02 && (k === 'open' || val > open + 0.04);
    shapeAcc.sc[k] = shapeAcc.sc[k] * 0.9 + (hit ? 0.1 : 0);
    if (shapeAcc.sc[k] > bv) { bv = shapeAcc.sc[k]; best = k; }
  }
  return bv > 0.5 ? best : null;
}
const SHAPE_MSG = {
  get mirror() { return `Prsty máš <b>zrcadlově</b>. ${T.inst.top} je u tebe nahoře, nejblíž obličeji – podle obrázku k ní patří tečky nahoře.`; },
  thin: 'Prsty máš <b>o strunu níž</b> (blíž k podlaze). Posuň je o jednu strunu nahoru, k obličeji.',
  thick: 'Prsty máš <b>o strunu výš</b> (blíž k obličeji). Posuň je o jednu strunu dolů, k podlaze.',
  open: 'Zní to skoro jako <b>prázdné struny</b> – prsty asi netlačí. Zmáčkni struny pořádně špičkami prstů, blízko kovového pražce.',
};

// --- sekvencer (metronom + kytara + časování) ---
const SEQS = new Set();
class Seq {
  constructor(o) {
    Object.assign(this, { bpm: 80, pat: PAT.folk, bars: [['Emi']], loop: true, click: true, gtr: true, capo: 0, countIn: true, onEnd: null }, o);
    this.playing = false; this.timer = null; this.vcache = {};
  }
  get sd() { return 60 / this.bpm / this.pat.sub; }
  get spb() { return this.pat.s.length; }
  total() { return this.bars.length * this.spb; }
  v(name) { return this.vcache[name] || (this.vcache[name] = T.voicing(name)); }
  async start(fromBar = 0) {
    await AE.ensure();
    const c = AE.ctx; this.playing = true; SEQS.add(this);
    const beat = 60 / this.bpm, ci = this.countIn ? this.pat.beats * beat : 0;
    this.t0 = c.currentTime + 0.12 + ci - fromBar * this.spb * this.sd;
    this.next = fromBar * this.spb;
    if (this.countIn) for (let b = 0; b < this.pat.beats; b++) AE.click(c.currentTime + 0.12 + b * beat, b === 0);
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 25); this.tick();
  }
  stop() { this.playing = false; clearInterval(this.timer); SEQS.delete(this); }
  tick() {
    const c = AE.ctx; if (!c || !this.playing) return;
    const tot = this.total();
    while (this.t0 + this.next * this.sd < c.currentTime + 0.12) {
      if (!this.loop && this.next >= tot) break;
      this.slot(this.next, this.t0 + this.next * this.sd); this.next++;
    }
    if (!this.loop && c.currentTime > this.t0 + tot * this.sd + 0.05) { this.stop(); this.onEnd && this.onEnd(); }
  }
  pos(t) {
    const s = (t - this.t0) / this.sd;
    if (s < 0) return { pre: true, s };
    const tot = this.total(); let k = Math.floor(s);
    if (!this.loop && k >= tot) return { end: true, s };
    const kk = this.loop ? k % tot : k;
    return { bar: Math.floor(kk / this.spb), slot: kk % this.spb, frac: s - k, k, kk, s };
  }
  chordAt(bar, slot) {
    const b = this.bars[((bar % this.bars.length) + this.bars.length) % this.bars.length]; if (!b) return null;
    return b.length > 1 ? b[Math.min(b.length - 1, Math.floor(slot / this.spb * b.length))] : b[0];
  }
  slotInfo(k) {
    const tot = this.total(), kk = this.loop ? ((k % tot) + tot) % tot : k;
    const bar = Math.floor(kk / this.spb), slot = kk % this.spb;
    return { bar, slot, tok: this.pat.s[slot], chord: this.chordAt(bar, slot), t: this.t0 + k * this.sd };
  }
  slot(n, t) {
    const si = this.slotInfo(n);
    if (this.click && si.slot % this.pat.sub === 0) AE.click(t, si.slot === 0);
    if (this.gtr && si.tok !== '-' && si.chord) AE.strum(this.v(si.chord), si.tok, t, Math.min(0.014, 0.3 * this.sd / 5), this.capo);
  }
}
