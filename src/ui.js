// ===== Stav, pomocníci, komponenty =====
const LSKEY = 'brnk.v1';
const DEF = { v: 1, onboard: false, lvl: 1, known: [], les: {}, songs: {}, custom: [], set: { nota: 'cz', lefty: false, sens: 1, lat: 0, click: 0.7, gtr: true, vol: 0.8, origin: 'mix', inst: 'guitar' } };
let S;
try { S = Object.assign(JSON.parse(JSON.stringify(DEF)), JSON.parse(localStorage.getItem(LSKEY) || '{}')); S.set = Object.assign({}, DEF.set, S.set || {}); }
catch (e) { S = JSON.parse(JSON.stringify(DEF)); }
function save() { try { localStorage.setItem(LSKEY, JSON.stringify(S)); } catch (e) {} }
// ---- nástroj: kytara / ukulele; postup (úroveň, akordy, lekce, ladění) má každý nástroj svůj ----
const PER = ['onboard', 'lvl', 'known', 'les', 'testDone'], PERSET = ['tun', 'head'];
function useInst(id, persist = true) {
  const cur = S.set.inst || 'guitar';
  if (id !== cur) {
    S.by = S.by || {};
    S.by[cur] = { set: {} }; PER.forEach(k => { S.by[cur][k] = S[k]; }); PERSET.forEach(k => { S.by[cur].set[k] = S.set[k]; });
    const nx = S.by[id] || { onboard: false, lvl: 1, known: [], les: {}, testDone: 0, set: {} };
    PER.forEach(k => { S[k] = nx[k] != null ? nx[k] : JSON.parse(JSON.stringify(DEF[k] != null ? DEF[k] : 0)); }); PERSET.forEach(k => { S.set[k] = nx.set ? nx.set[k] : undefined; });
    S.set.inst = id;
  }
  T.setInst(id); LESSONS = id === 'uke' ? LESSONS_U : LESSONS_G; PRESETS = id === 'uke' ? PRESETS_U : PRESETS_G;
  document.body.classList.toggle('uke', id === 'uke');
  if (persist) save();
}
function applySettings() {
  AE.P.gate = [0.022, 0.012, 0.0065][S.set.sens] || 0.012; AE.P.nfK = [12, 8, 5][S.set.sens] || 8;
  AE.P.latency = (S.set.lat || 0) / 1000; AE.P.clickVol = S.set.click; AE.setVol(S.set.vol);
  document.body.classList.toggle('lefty', !!S.set.lefty);
}
const THR = () => [0.74, 0.8, 0.8][S.set.sens] || 0.8;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cn = (name) => { const ch = T.parse(name, 'cz'); return ch ? T.display(ch, S.set.nota) : name; };
const strName = i => T.STR[S.set.nota][i];
const SI = () => [...Array(T.N).keys()]; // indexy strun 0 … N-1 (0 = horní)
// název ladicího tónu struny; nejtenčí (k = 5) malým písmenem jako na ladičkách: e
const tName = (k, m) => { const n = T.pcName(m, S.set.nota); return k === 5 ? n.toLowerCase() : n; };
const LVLN = ['', 'Úplný začátek', 'Táborák', 'Rozšíření', 'F a prsty', 'Pokročilí'];
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 3600); }
const sameChord = (a, b) => { const x = T.parse(a), y = T.parse(b); return x && y && T.key(x) === T.key(y) && (x.variant || 0) === (y.variant || 0); };
const knows = n => S.known.some(k => sameChord(k, n) || (T.key(T.parse(k) || {}) === T.key(T.parse(n) || {}) && !(T.parse(n).variant)));
function know(n) { if (!knows(n)) { S.known.push(n); save(); toast(cn(n) + ' – nový akord v kapse!'); } }
let wake = null;
async function keepAwake(on) {
  try { if (!on && AE.st.on) return; if (on && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } else if (!on && wake) { wake.release(); wake = null; } } catch (e) {}
}
const ICON = {
  les: '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/><path d="M7 9h2M7 12h2M16 9h2M16 12h2"/>',
  song: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  chord: '<path d="M6 4v16M10 4v16M14 4v16M18 4v16M4 8h16M4 12h16"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/><circle cx="14" cy="14" r="1.6" fill="currentColor"/>',
  rhy: '<path d="M7 4v13M4 14l3 3 3-3M17 20V7M14 10l3-3 3 3"/>',
  tune: '<path d="M4 16a8 8 0 0 1 16 0"/><path d="M12 16l4-6"/><circle cx="12" cy="16" r="1.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', play: '<path d="M7 5l12 7-12 7z" fill="currentColor"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  ear: '<path d="M4 10v4h4l5 4V6L8 10z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6"/>', check: '<path d="M5 12l5 5 9-10"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
};
const ico = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

// ===== Diagram akordu (SVG, kytara na výšku) =====
function diagram(name, o = {}) {
  const v = T.voicing(name); if (!v) return '';
  const N = T.N, w = N === 6 ? 100 : 80, padX = 16, top = 26, gap = (w - 2 * padX) / (N - 1), bf = T.baseFret(v);
  const nf = 4, fg = 20, H = top + nf * fg + 8;
  const X = i => padX + (S.set.lefty ? N - 1 - i : i) * gap;
  let s = `<svg class="dg" viewBox="0 0 ${w} ${H}" role="img" aria-label="Akord ${esc(cn(name))}">`;
  for (let f = 0; f <= nf; f++) s += `<line x1="${padX}" x2="${w - padX}" y1="${top + f * fg}" y2="${top + f * fg}" class="${f === 0 && bf === 1 ? 'nut' : 'fl'}"/>`;
  for (let i = 0; i < N; i++) s += `<line x1="${X(i)}" x2="${X(i)}" y1="${top}" y2="${top + nf * fg}" class="sl" stroke-width="${N === 6 ? 1.6 - i * 0.15 : [1.2, 1.5, 1.3, 1.1][i]}"/>`;
  if (bf > 1) s += `<text x="${S.set.lefty ? w - 4 : 4}" y="${top + fg * 0.62}" class="bf" text-anchor="${S.set.lefty ? 'end' : 'start'}">${bf}.</text>`;
  v.fr.forEach((f, i) => {
    if (f < 0) s += `<text x="${X(i)}" y="${top - 8}" class="mx" text-anchor="middle">×</text>`;
    else if (f === 0) s += `<circle cx="${X(i)}" cy="${top - 11}" r="3.6" class="op"/>`;
  });
  const bars = T.barres(v), inBar = new Set();
  bars.forEach(b => {
    for (let i = b.from; i <= b.to; i++) if (v.fi[i] === b.finger && v.fr[i] === b.fret) inBar.add(i);
    const y = top + (b.fret - bf + 0.5) * fg, x1 = Math.min(X(b.from), X(b.to)), x2 = Math.max(X(b.from), X(b.to));
    s += `<rect x="${x1 - 6}" y="${y - 6}" width="${x2 - x1 + 12}" height="12" rx="6" class="d${b.finger}"/><text x="${(x1 + x2) / 2}" y="${y + 3.6}" class="fn" text-anchor="middle">${b.finger}</text>`;
  });
  v.fr.forEach((f, i) => {
    if (f <= 0 || inBar.has(i)) return;
    const y = top + (f - bf + 0.5) * fg;
    s += `<circle cx="${X(i)}" cy="${y}" r="6.6" class="d${v.fi[i] || 1}"/><text x="${X(i)}" y="${y + 3.6}" class="fn" text-anchor="middle">${v.fi[i] || ''}</text>`;
  });
  return s + '</svg>';
}
const chip = (n, cls = '') => `<span class="cc ${cls} ${knows(n) ? 'kn' : ''}">${esc(cn(n))}</span>`;

// ===== Pohled shora na kytaru (canvas) =====
const COL = { f1: '#35d0c6', f2: '#ff7d5c', f3: '#b48cff', f4: '#ffd34d', ok: '#6fdc8c', bad: '#ff5f6d', acc: '#35d0c6', pick: '#ff7d5c' };
class GV {
  constructor(cv, o = {}) {
    this.cv = cv; this.c = cv.getContext('2d'); this.o = o;
    this.amp = new Float32Array(6); this.ph = new Float32Array(6);
    this.marks = Array(T.N).fill(null); this.notes = null; this.seq = null; this.chord = null; this.v = null; this.next = null;
    this.lastT = 0; this.lastOn = AE.st.onsetN; this.cur = -1; this.listen = false; this.capo = 0;
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(cv); this.fit();
  }
  fit() { const r = this.cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.cv.width = Math.max(1, Math.round(r.width * d)); this.cv.height = Math.max(1, Math.round(r.height * d)); this.c.setTransform(d, 0, 0, d, 0, 0); }
  setChord(n) { if (n === this.chord) return; this.chord = n; this.v = n ? T.voicing(n) : null; }
  excite(i, a) { if (i >= 0 && i < T.N) this.amp[i] = Math.max(this.amp[i], a); }
  strumNow(tok = 'D') { if (!this.v) return; AE.stringsFor(this.v, tok).forEach((i, k) => setTimeout(() => this.excite(i, 1), k * 14)); }
  destroy() { this.ro.disconnect(); }
  geo() {
    const W = this.W, H = this.H;
    // ukulele má 4 struny – drží se uprostřed, mezery jsou o něco větší než u kytary
    const N = T.N, yT = H * (N === 6 ? 0.13 : 0.2), yB = H * (N === 6 ? 0.80 : 0.73), gap = (yB - yT) / (N - 1);
    const ys = SI().map(i => yT + i * gap), L = N - 1;
    let bf = 1; if (this.v) { bf = T.baseFret(this.v); }
    // vlevo hlava kytary s kolíky, pak 5 políček, zlom krku a vpravo tělo s ozvučným otvorem
    const hw = Math.max(48, Math.min(W * 0.13, 90)), xN = hw + 6;
    const nf = 5, xE = W * (this.o.noBody ? 0.97 : 0.58), fw = (xE - xN) / nf, xK = this.o.noBody ? xE : W * 0.645;
    const xS = W * 0.82, r = Math.min(gap * (N === 6 ? 2.9 : 2.1), W * 0.11), xB = W - 10;
    return { W, H, ys, gap, bf, nf, xN, xE, xK, fw, xS, r, xB, hw, L };
  }
  draw(t) {
    const c = this.c, g = this.geo(), { W, H, ys, gap } = g; if (W < 10) return;
    const dt = this.lastT ? Math.min(0.1, Math.max(0, t - this.lastT)) : 0.016;
    const L = S.set.lefty, X = x => (L ? W - x : x);
    const seq = this.seq;
    // --- sekvencer: aktuální akord + rozkmitání strun
    let p = null;
    if (seq && seq.playing) {
      p = seq.pos(t);
      if (!p.pre && !p.end) {
        this.setChord(seq.chordAt(p.bar, p.slot));
        const ahead = seq.slotInfo(p.k + 2); this.next = ahead.chord && ahead.chord !== this.chord && !(seq.loop === false && p.k + 2 >= seq.total()) ? ahead.chord : null;
      }
      if (this.lastT && t > this.lastT) {
        const k0 = Math.max(0, Math.floor((this.lastT - seq.t0) / seq.sd) - 1), k1 = Math.floor((t - seq.t0) / seq.sd);
        for (let k = k0; k <= k1; k++) {
          if (!seq.loop && k >= seq.total()) break;
          const si = seq.slotInfo(k); if (si.tok === '-' || !si.chord) continue;
          const v = seq.v(si.chord), idx = AE.stringsFor(v, si.tok), dur = 0.3 * seq.sd * (si.tok === 'U' ? 0.6 : 1);
          idx.forEach((i, n) => { const tc = si.t + (idx.length > 1 ? n / (idx.length - 1) * dur : 0); if (tc > this.lastT && tc <= t) this.excite(i, si.tok === 'U' ? 0.7 : 1); });
        }
      }
    } else if (seq && !seq.playing) { this.next = null; }
    if (this.listen && AE.st.onsetN !== this.lastOn && this.v) { AE.stringsFor(this.v, 'D').forEach(i => this.excite(i, 0.45)); }
    this.lastOn = AE.st.onsetN;
    this.lastT = t;
    c.clearRect(0, 0, W, H);
    // tělo kytary
    if (!this.o.noBody) {
      const gr = c.createRadialGradient(X(g.xS), H / 2, g.r * 0.6, X(g.xS), H / 2, W * 0.45);
      gr.addColorStop(0, '#5a4130'); gr.addColorStop(1, '#3a2a1f');
      c.fillStyle = gr; c.beginPath(); c.roundRect(Math.min(X(g.xK), X(W)), 2, Math.abs(X(W) - X(g.xK)), H - 4, 18); c.fill();
      c.fillStyle = '#120c09'; c.beginPath(); c.arc(X(g.xS), (ys[0] + ys[g.L]) / 2, g.r, 0, 7); c.fill();
      c.strokeStyle = 'rgba(53,208,198,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(X(g.xS), (ys[0] + ys[g.L]) / 2, g.r + 7, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(240,226,200,.18)'; c.lineWidth = 1.5; c.beginPath(); c.arc(X(g.xS), (ys[0] + ys[g.L]) / 2, g.r + 13, 0, 7); c.stroke();
      c.fillStyle = '#1a120d'; c.fillRect(Math.min(X(g.xB - 6), X(g.xB)), ys[0] - gap * 0.6, 6, gap * 6.2);
    }
    // hlava kytary (kolíky) – odtud se počítají políčka
    const hy0 = ys[0] - gap * 0.95, hy1 = ys[g.L] + gap * 0.95;
    const hg = c.createLinearGradient(0, hy0, 0, hy1); hg.addColorStop(0, '#7a5639'); hg.addColorStop(1, '#5b3f2a');
    c.fillStyle = hg; c.beginPath();
    c.moveTo(X(g.xN), ys[0] - gap * 0.62); c.lineTo(X(4), hy0); c.lineTo(X(4), hy1); c.lineTo(X(g.xN), ys[g.L] + gap * 0.62); c.closePath(); c.fill();
    // hmatník + zlom krku (políčka 6–14 vynechána, tělo je daleko)
    if (!this.o.noBody) {
      c.fillStyle = '#21140f'; c.fillRect(Math.min(X(g.xE), X(g.xK)), ys[0] - gap * 0.62, Math.abs(X(g.xK) - X(g.xE)), gap * 6.24);
      // značka zlomu: krk pokračuje dál k tělu (políčka 6–14 nejsou nakreslená)
      const zx = (g.xE + g.xK) / 2, zw = Math.max(3, (g.xK - g.xE) * 0.14), y0 = ys[0] - gap * 0.75, y1 = ys[g.L] + gap * 0.75, nz = 10;
      c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath();
      for (let k = 0; k <= nz; k++) c.lineTo(X(zx - zw * 0.5 + (k % 2 ? zw * 0.6 : 0)), y0 + (y1 - y0) * k / nz);
      for (let k = nz; k >= 0; k--) c.lineTo(X(zx + zw * 0.5 + (k % 2 ? zw * 0.6 : 0)), y0 + (y1 - y0) * k / nz);
      c.closePath(); c.fill(); c.restore();
      c.strokeStyle = 'rgba(244,234,219,.45)'; c.lineWidth = 1.5;
      for (const o of [-0.5, 0.5]) { c.beginPath(); for (let k = 0; k <= nz; k++) c.lineTo(X(zx + zw * o + (k % 2 ? zw * 0.6 : 0)), y0 + (y1 - y0) * k / nz); c.stroke(); }
    }
    c.fillStyle = '#21140f'; c.fillRect(Math.min(X(g.xN), X(g.xE)), ys[0] - gap * 0.62, Math.abs(X(g.xE) - X(g.xN)), gap * 6.24);
    const inl = [3, 5, 7, 9, 15, 17];
    for (let f = 1; f <= g.nf; f++) {
      const fret = g.bf + f - 1, xm = g.xN + (f - 0.5) * g.fw;
      c.fillStyle = 'rgba(236,228,214,.16)';
      if (inl.includes(fret)) { c.beginPath(); c.arc(X(xm), (ys[2] + ys[3]) / 2, gap * 0.17, 0, 7); c.fill(); }
      if (fret === 12) { c.beginPath(); c.arc(X(xm), (ys[1] + ys[2]) / 2, gap * 0.15, 0, 7); c.arc(X(xm), (ys[3] + ys[4]) / 2, gap * 0.15, 0, 7); c.fill(); }
    }
    for (let f = 0; f <= g.nf; f++) {
      const x = g.xN + f * g.fw;
      c.strokeStyle = f === 0 && g.bf === 1 ? '#efe6d2' : '#8f979c'; c.lineWidth = f === 0 && g.bf === 1 ? 6 : 2.2;
      c.beginPath(); c.moveTo(X(x), ys[0] - gap * 0.62); c.lineTo(X(x), ys[g.L] + gap * 0.62); c.stroke();
    }
    // čísla pražců
    c.fillStyle = 'rgba(244,234,219,.55)'; c.font = `600 ${Math.max(10, gap * 0.34)}px Outfit,system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let f = 1; f <= g.nf; f++) c.fillText(g.bf + f - 1, X(g.xN + (f - 0.5) * g.fw), ys[g.L] + gap * 0.98);
    c.font = `600 ${Math.max(9, gap * 0.3)}px Outfit,system-ui`; c.fillStyle = 'rgba(244,234,219,.45)';
    c.fillText(g.bf === 1 ? 'hlava' : '', X(g.hw / 2 + 2), ys[g.L] + gap * 0.98);
    if (!this.o.noBody) c.fillText('tělo', X((g.xK + g.xS) / 2 + 4), ys[g.L] + gap * 0.98);
    // struny
    const uke = T.N === 4, th = uke ? [1.6, 2.3, 2, 1.6] : [3.4, 2.8, 2.3, 1.8, 1.35, 1.05];
    for (let i = 0; i < T.N; i++) {
      this.ph[i] += dt * 48; this.amp[i] *= Math.exp(-dt * 2.4);
      const muted = this.v && this.v.fr[i] < 0;
      const a = this.amp[i] * gap * 0.26 * Math.sin(this.ph[i]);
      c.strokeStyle = uke ? (muted ? 'rgba(240,232,214,.28)' : '#efe6d4') : i < 4 ? (muted ? 'rgba(201,169,122,.28)' : '#caa978') : (muted ? 'rgba(223,227,230,.28)' : '#e3e7ea');
      c.lineWidth = th[i];
      if (this.amp[i] > 0.05) { c.shadowColor = COL.acc; c.shadowBlur = 14 * this.amp[i]; }
      c.beginPath();
      const x0 = 10 + (i < T.N / 2 || S.set.head === '6' ? i : T.N - 1 - i) * (g.hw - 22) / (T.N - 1), x1 = g.xB;
      for (let s = 0; s <= 40; s++) { const u = s / 40, x = x0 + (x1 - x0) * u; const y = ys[i] + a * Math.sin(Math.PI * u); s ? c.lineTo(X(x), y) : c.moveTo(X(x), y); }
      c.stroke(); c.shadowBlur = 0;
    }
    // jména strun, × a ○
    c.font = `700 ${Math.max(11, Math.min(gap * 0.42, 17))}px Outfit,system-ui`;
    for (let i = 0; i < T.N; i++) {
      const mk = this.marks[i];
      c.fillStyle = mk === 'ok' ? COL.ok : mk === 'bad' ? COL.bad : mk === 'cur' ? COL.acc : 'rgba(244,234,219,.7)';
      const xl = g.xN - 30;
      c.save(); c.fillStyle = 'rgba(22,16,12,.78)'; c.beginPath(); c.arc(X(xl), ys[i], Math.max(8, Math.min(gap * 0.36, 13)), 0, 7); c.fill(); c.restore();
      c.fillText(strName(i), X(xl), ys[i] + 0.5);
      if (mk === 'cur') { c.strokeStyle = COL.acc; c.lineWidth = 2; c.beginPath(); c.arc(X(xl), ys[i], gap * 0.42 + Math.sin(t * 6) * 2, 0, 7); c.stroke(); }
      if (this.v) {
        const f = this.v.fr[i], xm = g.xN - 11;
        if (f < 0) { c.fillStyle = COL.bad; c.fillText('×', X(xm), ys[i]); }
        else if (f === 0) { c.strokeStyle = COL.acc; c.lineWidth = 2; c.beginPath(); c.arc(X(xm), ys[i], gap * 0.2, 0, 7); c.stroke(); }
      }
    }
    const dot = (i, fret, fing, mode) => {
      if (fret <= 0) return;
      const x = X(g.xN + (fret - g.bf + 0.5) * g.fw), y = ys[i], r = Math.min(g.fw * 0.3, gap * 0.44);
      if (mode === 'ghost') { c.strokeStyle = COL['f' + (fing || 1)]; c.setLineDash([3, 3]); c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]); return; }
      c.fillStyle = mode === 'ok' ? COL.ok : COL['f' + (fing || 1)];
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      if (mode === 'target') { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 4 + Math.sin(t * 6) * 2, 0, 7); c.stroke(); }
      if (fing) { c.fillStyle = '#16100c'; c.font = `800 ${r * 1.1}px Outfit,system-ui`; c.fillText(fing, x, y + 1); }
    };
    // další akord (připrav prsty)
    if (this.next) { const nv = T.voicing(this.next); if (nv && T.baseFret(nv) === g.bf) nv.fr.forEach((f, i) => dot(i, f, nv.fi[i], 'ghost')); }
    // aktuální akord
    if (this.v) {
      const bars = T.barres(this.v), inBar = new Set();
      bars.forEach(b => {
        for (let i = b.from; i <= b.to; i++) if (this.v.fi[i] === b.finger && this.v.fr[i] === b.fret) inBar.add(i);
        const x = X(g.xN + (b.fret - g.bf + 0.5) * g.fw), r = Math.min(g.fw * 0.3, gap * 0.44);
        c.fillStyle = COL['f' + b.finger]; c.beginPath(); c.roundRect(x - r, ys[b.from] - r, 2 * r, ys[b.to] - ys[b.from] + 2 * r, r); c.fill();
        c.fillStyle = '#16100c'; c.font = `800 ${r * 1.1}px Outfit,system-ui`; c.fillText(b.finger, x, (ys[b.from] + ys[b.to]) / 2 + 1);
      });
      this.v.fr.forEach((f, i) => { if (!inBar.has(i)) dot(i, f, this.v.fi[i]); });
    }
    if (this.notes) this.notes.forEach(n => { if (n.f > 0) dot(n.s, n.f, n.fi, n.st); else if (n.st) { c.strokeStyle = n.st === 'ok' ? COL.ok : '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(X(g.xN - 11), ys[n.s], gap * 0.3 + (n.st === 'target' ? Math.sin(t * 6) * 2 : 0), 0, 7); c.stroke(); } });
    // trsátko
    if (!this.o.noBody && this.o.pick !== false) this.drawPick(t, g, X, p);
  }
  drawPick(t, g, X, p) {
    const c = this.c, ys = g.ys, gap = g.gap, seq = this.seq;
    let y = ys[0] - gap * 0.9 + Math.sin(t * 2) * 2, ghost = true, tok = '-';
    if (seq && seq.playing && p && !p.pre && !p.end) {
      tok = seq.pat.s[p.slot];
      if (seq.pat.sub === 3 || /[Bb1-6]/.test(tok)) {
        if (tok !== '-') { const i = AE.stringsFor(seq.v(seq.chordAt(p.bar, p.slot)), tok)[0]; y = ys[i] + gap * 0.5 * Math.max(0, 1 - p.frac * 3) - gap * 0.25; ghost = false; }
        else y = ys[0] - gap * 0.9;
      } else {
        const down = p.slot % 2 === 0, a = down ? ys[0] - gap * 0.7 : ys[g.L] + gap * 0.7, b = down ? ys[g.L] + gap * 0.7 : ys[0] - gap * 0.7, cc = 0.32;
        y = p.frac < cc ? a + (b - a) * (p.frac / cc) : b + (down ? 1 : -1) * gap * 0.9 * Math.sin(Math.PI * (p.frac - cc) / (1 - cc));
        ghost = tok === '-';
      }
    } else if (seq && seq.playing && p && p.pre) { y = ys[0] - gap * 0.9 + Math.sin(t * 8) * 3; }
    const x = X(g.xS + g.r * 0.15), s = gap * 0.62;
    c.save(); c.translate(x, y); c.globalAlpha = ghost ? 0.32 : 1;
    c.fillStyle = COL.pick; c.beginPath(); c.moveTo(-s, -s * 0.55); c.quadraticCurveTo(0, -s * 1.05, s, -s * 0.55); c.quadraticCurveTo(s * 0.6, s * 0.5, 0, s); c.quadraticCurveTo(-s * 0.6, s * 0.5, -s, -s * 0.55); c.fill();
    if (!ghost && tok !== '-') { c.fillStyle = '#16100c'; c.font = `800 ${s * 0.9}px Outfit,system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tok === 'D' ? '↓' : tok === 'U' ? '↑' : tok === 'B' || tok === 'b' ? 'B' : tok, 0, -s * 0.05); }
    c.restore();
  }
}

// ===== Rytmická dráha (DOM) =====
function laneLabels(pat) { return [...pat.s].map((_, i) => pat.sub === 3 ? String(i + 1) : i % pat.sub === 0 ? String(i / pat.sub + 1) : (pat.sub === 4 && i % 4 !== 2 ? '·' : 'a')); }
const SYM = { D: '↓', U: '↑', '-': '', B: 'B', b: 'b' };
function laneHTML(pat) {
  const lab = laneLabels(pat);
  return `<div class="lane" style="--n:${pat.s.length}">${[...pat.s].map((tk, i) => `<div class="sl ${tk === '-' ? 'gh' : /[Bb1-6]/.test(tk) ? 'bs' : 'ht'} ${i % pat.sub === 0 ? 'beat' : ''}" data-i="${i}"><b>${SYM[tk] != null ? SYM[tk] : tk}</b><i>${lab[i]}</i></div>`).join('')}<div class="mk"></div></div>`;
}
class Lane {
  constructor(el, seq) { this.el = el; this.seq = seq; this.cur = -1; this.bar = -1; this.lastOn = AE.st.onsetN; this.stat = { ok: 0, meh: 0, bad: 0, n: 0 }; this.mk = $('.mk', el); }
  frame(t) {
    const seq = this.seq; if (!seq || !seq.playing) { if (this.cur >= 0) { $$('.sl', this.el).forEach(x => x.classList.remove('now')); this.cur = -1; } return; }
    const p = seq.pos(t);
    if (!p.pre && !p.end) {
      if (p.slot !== this.cur) { const s = $$('.sl', this.el); s[this.cur] && s[this.cur].classList.remove('now'); s[p.slot] && s[p.slot].classList.add('now'); this.cur = p.slot; }
      if (p.slot === 0 && this.lastK !== p.k) this.mk.innerHTML = '';
      this.lastK = p.k;
    }
    if (!this.noMic && AE.st.on && AE.st.onsetN !== this.lastOn) {
      this.lastOn = AE.st.onsetN;
      const to = AE.st.onset, k = Math.round((to - seq.t0) / seq.sd);
      if (k >= 0) {
        const si = seq.slotInfo(k), d = to - (seq.t0 + k * seq.sd);
        let gr = si.tok === '-' ? 'bad' : Math.abs(d) < 0.06 ? 'ok' : Math.abs(d) < 0.12 ? 'meh' : 'bad';
        if (si.tok !== '-' || Math.abs(d) < 0.06) { this.stat[gr]++; this.stat.n++; }
        const x = ((k % seq.spb) + 0.5 + d / seq.sd) / seq.spb * 100;
        this.mk.insertAdjacentHTML('beforeend', `<i class="${gr}" style="left:${Math.max(0, Math.min(100, x))}%"></i>`);
      }
    }
  }
  acc() { return this.stat.n ? (this.stat.ok + this.stat.meh * 0.5) / this.stat.n : 0; }
}

// ===== Ladička =====
function tunerHTML() {
  const tg = tunTargets();
  return `<div class="tuner"><div class="tn-gauge">${gaugeSVG()}<div class="tn-note"><b>–</b><small></small></div></div><div class="tn-msg">Brnkni strunu</div>
  <div class="tn-str">${SI().map(i => `<button class="ts" data-s="${i}"><b>${esc(tName(i, tg[i]))}</b><i>${T.N - i}.</i></button>`).join('')}</div>
  <label class="tn-auto"><input type="checkbox" checked> Automaticky poznat strunu</label></div>`;
}
class Tuner {
  constructor(el, onAll) {
    this.el = el; this.onAll = onAll; this.lock = -1; this.auto = true; this.c = 0; this.ok = new Set(); this.hold = 0; this.str = -1; this.miss = 0;
    el.addEventListener('click', e => {
      const b = e.target.closest('.ts'); if (b) { const i = +b.dataset.s; this.lock = i; this.auto = false; $('.tn-auto input', el).checked = false; AE.ensure().then(() => AE.pluck(tunTargets()[i], AE.now() + 0.02, 0.6)); this.mark(); }
    });
    $('.tn-auto input', el).addEventListener('change', e => { this.auto = e.target.checked; if (this.auto) this.lock = -1; this.mark(); });
  }
  mark() { $$('.ts', this.el).forEach((b, i) => { b.classList.toggle('on', i === (this.auto ? this.str : this.lock)); b.classList.toggle('ok', this.ok.has(i)); }); }
  frame(t, dt) {
    const p = AE.st.pitch;
    if (!AE.st.on) { $('.tn-msg', this.el).textContent = 'Zapni mikrofon'; return; }
    if (!p || p.conf < 0.82) { this.miss++; if (this.miss > 20) { $('.tn-msg', this.el).textContent = 'Brnkni strunu'; this.el.classList.remove('in'); } return; }
    this.miss = 0;
    let m = p.midi, s = this.lock; const TG = tunTargets();
    if (this.auto) {
      let best = 99; s = -1;
      TG.forEach((o, i) => { const d = Math.abs(m - o); if (d < best) { best = d; s = i; } });
      if (best > 4) { const m2 = m - 12; TG.forEach((o, i) => { const d = Math.abs(m2 - o); if (d < best - 1) { best = d; s = i; m = m2; } }); }
    } else if (s >= 0 && Math.abs(m - 12 - TG[s]) < 0.6) m -= 12;
    if (s < 0) return;
    if (s !== this.str) { this.str = s; this.mark(); }
    const cents = (m - TG[s]) * 100;
    this.c += (Math.max(-60, Math.min(60, cents)) - this.c) * 0.35;
    $('.ndl', this.el).style.transform = `rotate(${Math.max(-50, Math.min(50, this.c)) * 0.9}deg)`;
    const nm = T.pcName(Math.round(m), S.set.nota);
    $('.tn-note b', this.el).textContent = nm; $('.tn-note small', this.el).textContent = (cents >= 0 ? '+' : '') + Math.round(cents) + ' c';
    const inT = Math.abs(cents) < 5;
    this.el.classList.toggle('in', inT);
    $('.tn-msg', this.el).textContent = inT ? 'Naladěno' : Math.abs(cents) > 300 ? (cents < 0 ? 'Hodně nízko – přitáhni' : 'Hodně vysoko – povol') : cents < 0 ? 'Nízko – přitáhni' : 'Vysoko – povol';
    if (inT) { this.hold += dt; if (this.hold > 0.5 && !this.ok.has(s)) { this.ok.add(s); AE.chime(); this.mark(); if (this.ok.size === 6 && this.onAll) this.onAll(); } } else this.hold = 0;
  }
}

// ===== Trenér akordu (diagram + pohled shora + kontrola) =====
function trainerHTML(name, compact) {
  const v = T.voicing(name);
  return `<div class="ct ${compact ? 'cmp' : ''}">
    <div class="ct-l"><div class="ct-name">${esc(cn(name))}</div>${diagram(name)}<p class="dcap">Diagram = ${T.inst.w} ${T.N === 4 ? 'postavené' : 'postavená'} čelem k tobě. Prsty kladeš podle obrázku vpravo.</p><p class="tip">${esc(v.tip || '')}</p></div>
    <div class="ct-r"><div class="gvw"><canvas class="gv"></canvas></div>${viewCap()}
    <div class="ct-act"><button class="btn" data-a="hear">${ico('ear')} Poslechnout</button><button class="btn" data-a="strs">Struna po struně</button><button class="btn pri" data-a="chk">${ico('mic')} Zkontrolovat akord</button></div>
    <div class="ct-st" aria-live="polite">Nastav prsty podle obrázku. Barvy = prsty.</div></div></div>`;
}
class Trainer {
  constructor(el, name, onPass) {
    this.el = el; this.name = name; this.onPass = onPass; this.mode = 'idle'; this.si = 0; this.v = T.voicing(name); this.cnt = 0; this.tries = 0; this.passed = false; this.st = $('.ct-st', el);
    this.gv = new GV($('.gv', el)); this.gv.setChord(name); this.gv.listen = true;
    this.order = SI().filter(i => this.v.fr[i] >= 0);
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      const act = a.dataset.a;
      if (act === 'hear') { await AE.ensure(); AE.strum(this.v, 'D', AE.now() + 0.03, 0.03); this.gv.strumNow(); }
      if (act === 'strs') { if (!(await needMic())) return; this.mode = 'strs'; this.si = 0; this.gv.marks = Array(T.N).fill(null); this.res = {}; this.arm(); }
      if (act === 'chk') { if (!(await needMic())) return; this.mode = 'chk'; this.cnt = 0; this.t0 = AE.now(); this.say('Zahraj celý akord a nech ho znít…'); }
    });
  }
  say(s, cls = '') { this.st.className = 'ct-st ' + cls; this.st.innerHTML = s; }
  arm() {
    if (this.si >= this.order.length) {
      const bad = this.order.filter(i => this.res[i] !== 'ok');
      this.mode = 'idle';
      if (!bad.length) { this.say('Všechny struny zní čistě. Teď zkus celý akord.', 'ok'); }
      else this.say('Problém na strunách: ' + bad.map(i => (T.N - i) + '.').join(', ') + ' – zkontroluj prsty, ať se jich nedotýkají, a tlač blíž u pražce.', 'bad');
      this.gv.marks = this.gv.marks.map((m, i) => this.res[i] || null); return;
    }
    const i = this.order[this.si]; this.gv.marks = this.gv.marks.map((m, k) => k === i ? 'cur' : (this.res[k] || null));
    this.say(`Brnkni jen <b>${T.N - i}. strunu</b> (${strName(i)})`); this.wait = 0; this.cnt = 0; this.lastOn = AE.st.onsetN; this.heard = false;
  }
  frame(t, dt) {
    this.gv.draw(t);
    if (this.mode === 'strs') {
      const i = this.order[this.si], target = T.OPEN[i] + this.v.fr[i];
      if (AE.st.onsetN !== this.lastOn) { this.lastOn = AE.st.onsetN; this.heard = true; this.wait = 0; }
      const p = AE.st.pitch;
      if (this.heard) this.wait += dt;
      if (p && p.conf > 0.8 && this.heard) {
        let d = p.midi - target; if (Math.abs(d - 12) < 0.6) d -= 12; if (Math.abs(d + 12) < 0.6) d += 12;
        if (Math.abs(d) < 0.6) { this.cnt++; if (this.cnt > 3) { this.res[i] = 'ok'; this.gv.excite(i, 1); this.si++; this.arm(); } }
        else if (this.wait > 0.35) { this.res[i] = 'bad'; this.gv.marks[i] = 'bad'; this.say(`${T.N - i}. struna zní jako ${T.pcName(Math.round(p.midi), S.set.nota)} místo ${T.pcName(target, S.set.nota)}. Zkus ji znovu.`, 'bad'); this.heard = false; this.cnt = 0; }
      } else if (this.heard && this.wait > 1.2) { this.res[i] = 'bad'; this.gv.marks[i] = 'bad'; this.say(`${T.N - i}. struna skoro nezní – asi ji tlumí jiný prst. Zkus znovu, nebo pokračuj.`, 'bad'); this.heard = false; this.wait = 0; setTimeout(() => { if (this.mode === 'strs' && this.order[this.si] === i) { this.si++; this.arm(); } }, 1600); }
    }
    if (this.mode === 'chk') {
      const j = judgeChord(this.name, [], 0, THR());
      if (j.ok) { this.cnt++; } else if (!j.quiet) this.cnt = Math.max(0, this.cnt - 1);
      if (!j.quiet) { const sh = !j.ok && shapeHint(this.name); this.say(sh ? SHAPE_MSG[sh] : `Slyším ${esc(cn(j.best))} · shoda ${Math.round(j.sim * 100)} %`, j.ok ? 'ok' : sh ? 'bad' : ''); }
      if (this.cnt > 8) { this.mode = 'idle'; this.passed = true; this.say(`${esc(cn(this.name))} zní čistě!`, 'ok big'); AE.chime(); know(this.name); this.onPass && this.onPass(); }
      if (AE.now() - this.t0 > 25) { this.mode = 'idle'; this.say('Zatím to nesedí. Zkus „Struna po struně“, pozná, která struna zlobí.', 'bad'); }
    }
  }
  destroy() { this.gv.destroy(); }
}

// ===== Mikrofon =====
async function setMic(on) {
  if (on) {
    try { await AE.micOn(); applySettings(); keepAwake(true); toast('Mikrofon zapnutý – appka poslouchá'); }
    catch (e) {
      let framed = false; try { framed = window.top !== window.self; } catch (x) { framed = true; }
      if (!framed && e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) { micHelp(); return false; }
      const msg = framed ? 'V náhledu uvnitř Claude mikrofon nejde – otevři plnou verzi appky.' : !window.isSecureContext ? 'Mikrofon funguje jen přes https.' : 'Mikrofon se nepodařilo zapnout.';
      toast(msg); return false;
    }
  } else { AE.micOff(); if (!document.body.classList.contains('focus')) keepAwake(false); }
  $('#micb').classList.toggle('on', AE.st.on);
  if (AE.st.on) $$('.mnote').forEach(x => x.remove());
  return AE.st.on;
}
async function needMic() { if (AE.st.on) { if (!AE.healthy()) await wakeAudio(true); return AE.st.on; } return setMic(true); }

// ===== Probuzení zvuku po zhasnutí displeje =====
let wakeBusy = false, wakeLast = 0, visAt = performance.now();
function wakeBar(on) {
  let el = $('#wakebar');
  if (!on) { el && el.remove(); return; }
  if (el) return;
  el = document.createElement('div'); el.id = 'wakebar'; el.className = 'upd'; el.setAttribute('role', 'alert');
  el.innerHTML = `<span><b>Zvuk se po zhasnutí uspal.</b> Ťukni a jedeme dál.</span><button class="btn pri">Probudit</button><button class="ib" aria-label="Zavřít">${ico('x')}</button>`;
  el.querySelector('.btn').onclick = () => wakeAudio(true);
  el.querySelector('.ib').onclick = () => el.remove();
  document.body.appendChild(el);
}
async function wakeAudio(hard) {
  if (wakeBusy) return; wakeBusy = true;
  const g0 = AE.gen, strict = performance.now() - visAt < 10000;
  try {
    const ok = await AE.revive(hard, strict);
    if (ok) { wakeBar(false); if (AE.st.on) { keepAwake(true); if (AE.gen !== g0) toast('Mikrofon zase poslouchá'); } }
    else wakeBar(true);
  } catch (e) {
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) { AE.micOff(); wakeBar(false); micHelp(); }
    else wakeBar(true);
  } finally {
    wakeBusy = false; wakeLast = performance.now();
    const b = $('#micb'); b && b.classList.toggle('on', AE.st.on);
  }
}
function audioWatch() {
  if (document.hidden || wakeBusy || !AE.ctx) return;
  const p = performance.now();
  if (p - visAt < 1500 || p - wakeLast < 4000) return;
  if (!AE.healthy(p - visAt < 10000)) wakeAudio(false);
}
function audioVisible() { visAt = performance.now(); setTimeout(() => wakeAudio(false), 400); }

// ===== Průvodce laděním =====
const TUNS_BY = {
  guitar: { std: { n: 'Standardní', off: [0, 0, 0, 0, 0, 0] }, dropd: { n: 'Drop D', off: [-2, 0, 0, 0, 0, 0] }, half: { n: 'O půl tónu níž', off: [-1, -1, -1, -1, -1, -1] } },
  uke: { std: { n: 'Standardní (G C E A)', off: [0, 0, 0, 0] }, lowg: { n: 'Hluboké G (low G)', off: [-12, 0, 0, 0] } },
};
const tuns = () => TUNS_BY[T.inst.id];
const curTun = () => tuns()[S.set.tun] || tuns().std;
const tunTargets = () => T.OPEN.map((m, i) => m + curTun().off[i]);
function gaugeSVG() {
  const P = (r, a) => `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
  const ticks = []; for (let c = -50; c <= 50; c += 10) { const a = (c * 0.9 - 90) * Math.PI / 180, L = c % 50 === 0 ? 66 : 71; ticks.push(`<line x1="${100 + 78 * Math.cos(a)}" y1="${100 + 78 * Math.sin(a)}" x2="${100 + L * Math.cos(a)}" y2="${100 + L * Math.sin(a)}"/>`); }
  return `<svg viewBox="0 0 200 112"><path d="M${P(82, -2.356)} A82 82 0 0 1 ${P(82, -0.785)}" class="arc"/><path d="M${P(82, -1.658)} A82 82 0 0 1 ${P(82, -1.484)}" class="arc ok"/><g class="tk">${ticks.join('')}</g><line class="ndl" x1="100" y1="100" x2="100" y2="26"/><circle cx="100" cy="100" r="5" class="hub"/></svg>`;
}
// hlava kytary zepředu: type '33' (3+3) nebo '6' (6 v řadě); cur = index struny (0 = 6. struna); dir 'up'|'down'|null
function headSVG(type, cur, dir, small) {
  const names = tunTargets().map(m => T.pcName(m, S.set.nota));
  let posts, wood, nutX = i => 82 + i * 7.2;
  if (type === '6') {
    wood = 'M76 252 L76 196 C70 150 40 120 40 70 C40 30 70 14 104 14 C122 14 128 24 128 40 L128 252 Z';
    posts = [0, 1, 2, 3, 4, 5].map(i => ({ x: 60, y: 214 - i * 32, side: 'L' }));
  } else if (type === '22') {
    wood = 'M76 252 L66 112 C64 80 80 62 100 62 C120 62 136 80 134 112 L124 252 Z'; nutX = i => 86 + i * 9.5;
    posts = [{ x: 78, y: 196, side: 'L' }, { x: 78, y: 126, side: 'L' }, { x: 122, y: 126, side: 'R' }, { x: 122, y: 196, side: 'R' }];
  } else {
    wood = 'M72 252 L60 60 C58 30 74 14 100 14 C126 14 142 30 140 60 L128 252 Z';
    const ys = [206, 146, 86];
    posts = [{ x: 74, y: ys[0], side: 'L' }, { x: 74, y: ys[1], side: 'L' }, { x: 74, y: ys[2], side: 'L' }, { x: 126, y: ys[2], side: 'R' }, { x: 126, y: ys[1], side: 'R' }, { x: 126, y: ys[0], side: 'R' }];
  }
  let s = `<svg class="hs" viewBox="0 0 200 270" role="img" aria-label="Hlava nástroje, zvýrazněný kolík ${T.N - cur}. struny"><path d="${wood}" class="wood"/><rect x="74" y="250" width="56" height="7" rx="2" class="nutr"/>`;
  posts.forEach((p, i) => { s += `<line x1="${nutX(i)}" y1="252" x2="${p.x + (p.side === 'L' ? 4 : -4)}" y2="${p.y}" class="str ${i === cur ? 'on' : ''}"/>`; });
  posts.forEach((p, i) => {
    const bx = p.side === 'L' ? p.x - 46 : p.x + 46, on = i === cur;
    s += `<line x1="${p.x}" y1="${p.y}" x2="${bx}" y2="${p.y}" class="shaft"/><ellipse cx="${bx}" cy="${p.y}" rx="9" ry="13" class="btnk ${on ? 'on' : ''}"/><circle cx="${p.x}" cy="${p.y}" r="7" class="post ${on ? 'on' : ''}"/>`;
    if (!small) s += `<text x="${bx}" y="${p.y + 4}" class="lab" text-anchor="middle">${esc(names[i])}</text>`;
    if (on) s += `<circle cx="${p.x}" cy="${p.y}" r="13" class="ring"/>`;
    if (on && dir) {
      const ccw = (p.side === 'L') === (dir === 'up'), r = 21, a1 = ccw ? -0.6 : Math.PI + 0.6, a2 = ccw ? Math.PI + 0.9 : -0.9;
      const x1 = p.x + r * Math.cos(a1), y1 = p.y + r * Math.sin(a1), x2 = p.x + r * Math.cos(a2), y2 = p.y + r * Math.sin(a2);
      const hx = x2, hy = y2, ang = Math.atan2(y2 - p.y, x2 - p.x) + (ccw ? -Math.PI / 2 : Math.PI / 2);
      s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 1 ${ccw ? 0 : 1} ${x2.toFixed(1)} ${y2.toFixed(1)}" class="arr"/><path d="M${(hx + 9 * Math.cos(ang)).toFixed(1)} ${(hy + 9 * Math.sin(ang)).toFixed(1)} L${(hx + 6 * Math.cos(ang + 2.3)).toFixed(1)} ${(hy + 6 * Math.sin(ang + 2.3)).toFixed(1)} L${(hx + 6 * Math.cos(ang - 2.3)).toFixed(1)} ${(hy + 6 * Math.sin(ang - 2.3)).toFixed(1)}Z" class="arrh"/>`;
    }
  });
  return s + '</svg>';
}
class TuneGuide {
  constructor(el, onDone) {
    this.el = el; this.onDone = onDone; this.i = 0; this.ok = new Set(); this.hold = 0; this.c = 0; this.hist = []; this.miss = 0; this.dir = null; this.adv = 0; this.done = false;
    el.addEventListener('click', e => this.click(e)); this.render();
  }
  render() {
    const el = this.el;
    if (T.N === 4 && S.set.head !== '22') { S.set.head = '22'; save(); }
    if (T.N === 6 && S.set.head === '22') { S.set.head = null; }
    if (!S.set.head || this.setup) {
      const heads = T.N === 4 ? [['22', '2 + 2', 'Kolíky po dvou na každé straně – skoro všechna ukulele']] : [['33', '3 + 3', 'Kolíky po třech na každé straně – většina akustických a klasických kytar'], ['6', '6 v řadě', 'Všech šest kolíků na jedné straně – typicky elektrická (Fender)']];
      el.innerHTML = `<div class="tgs"><h3>${T.N === 4 ? 'Jaké máš ukulele?' : 'Jakou máš kytaru?'}</h3><p class="hint">Podívej se na hlavu ${T.inst.g} (konec krku s kolíky). Podle toho ti ukážu, kterým kolíkem točit.</p>
      <div class="pres">${heads.map(([k, t, d]) => `<button class="pcard hcard ${S.set.head === k ? 'on' : ''}" data-head="${k}">${headSVG(k, -1, null, true)}<b>${t}</b><span>${d}</span></button>`).join('')}</div>
      <div class="row"><span class="lbl">Ladění:</span><div class="seg">${Object.entries(tuns()).map(([k, v]) => `<button data-tun="${k}" class="${(S.set.tun || 'std') === k ? 'on' : ''}">${v.n}</button>`).join('')}</div></div></div>`;
      return;
    }
    if (this.done) {
      el.innerHTML = `<div class="tgs done"><h3>${ico('check')} Všech 6 strun naladěno</h3><p>Tip: když dolaďuješ jednu strunu, krk se nepatrně prohne a ostatní se můžou o kousek posunout. Projdi to ještě jednou – druhé kolo bývá rychlé.</p><div class="row"><button class="btn pri" data-g="again">Projít ještě jednou</button>${this.onDone ? '<button class="btn" data-g="fin">Hotovo</button>' : ''}</div></div>`;
      return;
    }
    const tg = tunTargets(), i = this.i;
    el.innerHTML = `<div class="tgd"><div class="tgd-h" id="tgh">${headSVG(S.set.head, i, this.dir)}</div>
    <div class="tgd-r"><small class="tgd-s">Struna ${i + 1} z ${T.N} · ${esc(curTun().n)} ladění</small>
      <h3>${T.N - i}. struna – ${esc(tName(i, tg[i]))}</h3><p class="tgd-w">${T.inst.where[i]}. Brnkni ji a nech znít, kolíkem toč pomalu.</p>
      <div class="tn-gauge">${gaugeSVG()}<div class="tn-note"><b>–</b><small></small></div></div>
      <div class="tgd-msg" aria-live="polite">Brnkni ${T.N - i}. strunu</div><div class="tgd-tr"></div>
      <div class="row"><button class="btn" data-g="ref">${ico('ear')} Tón struny</button><button class="btn" data-g="prev">Předchozí</button><button class="btn" data-g="next">Přeskočit</button></div></div>
    <div class="tgd-strs">${SI().map(k => `<button class="ts ${k === i ? 'on' : ''} ${this.ok.has(k) ? 'ok' : ''}" data-s="${k}"><b>${esc(tName(k, tg[k]))}</b><i>${T.N - k}.</i></button>`).join('')}</div>
    <p class="fine tgd-f">Hlava ${T.inst.g} zepředu. Šipka ukazuje obvyklý směr – appka pozná, jestli točíš správně. <button class="lnk" data-g="setup">${T.N === 4 ? 'Jiné ladění' : 'Jiná kytara / ladění'}</button></p></div>`;
  }
  click(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.head) { S.set.head = b.dataset.head; save(); this.setup = false; this.render(); return; }
    if (b.dataset.tun) { S.set.tun = b.dataset.tun; save(); $$('[data-tun]', this.el).forEach(x => x.classList.toggle('on', x === b)); return; }
    if (b.dataset.s != null) { this.go(+b.dataset.s); return; }
    const g = b.dataset.g;
    if (g === 'ref') { const m = tunTargets()[this.i]; AE.ensure().then(() => AE.pluck(m, AE.now() + 0.02, 0.6)); }
    if (g === 'prev') this.go(Math.max(0, this.i - 1));
    if (g === 'next') this.next();
    if (g === 'setup') { this.setup = true; this.render(); }
    if (g === 'again') { this.ok.clear(); this.done = false; this.go(0); }
    if (g === 'fin' && this.onDone) this.onDone();
  }
  go(i) { this.i = i; this.hold = 0; this.hist = []; this.dir = null; this.adv = 0; this.c = 0; this.render(); }
  next() {
    for (let k = 1; k <= T.N; k++) { const j = (this.i + k) % T.N; if (!this.ok.has(j)) { this.go(j); return; } }
    this.done = true; this.render(); toast('Kytara naladěná!');
  }
  frame(t, dt) {
    if (this.done || !S.set.head || this.setup) return;
    const msg = $('.tgd-msg', this.el), tr = $('.tgd-tr', this.el); if (!msg) return;
    if (this.adv > 0) { this.adv -= dt; if (this.adv <= 0) this.next(); return; }
    if (!AE.st.on) { msg.textContent = 'Zapni mikrofon'; return; }
    const tgs = tunTargets(), tg = tgs[this.i], p = AE.st.pitch;
    if (!p || p.conf < 0.8) { this.miss += dt; if (this.miss > 0.35) this.hist = []; if (this.miss > 4) { msg.textContent = `Brnkni ${T.N - this.i}. strunu (${T.inst.where[this.i]})`; tr.textContent = ''; this.el.classList.remove('in'); } return; }
    this.miss = 0;
    let m = p.midi; if (Math.abs(m - 12 - tg) < 0.7) m -= 12; else if (Math.abs(m + 12 - tg) < 0.7) m += 12;
    let cents = (m - tg) * 100;
    let near = -1, nd = 9; tgs.forEach((o, k) => { const d = Math.abs(p.midi - o); if (d < nd) { nd = d; near = k; } });
    this.c += (Math.max(-60, Math.min(60, cents)) - this.c) * 0.35;
    $('.ndl', this.el).style.transform = `rotate(${Math.max(-50, Math.min(50, this.c)) * 0.9}deg)`;
    $('.tn-note b', this.el).textContent = T.pcName(Math.round(m), S.set.nota); $('.tn-note small', this.el).textContent = (cents >= 0 ? '+' : '') + Math.round(cents) + ' c';
    if (near !== this.i && nd < 0.5 && Math.abs(cents) > 200) { msg.textContent = `Tohle zní jako ${T.N - near}. struna – brnkni ${T.N - this.i}. (${T.inst.where[this.i]})`; tr.textContent = ''; return; }
    this.hist.push([t, cents]); while (this.hist.length && t - this.hist[0][0] > 0.7) this.hist.shift();
    // úsudek z mediánu posledního půl vteřiny (náběh tónu bývá o pár centů výš a mikrofon telefonu kolísá)
    const rec = this.hist.filter(h => t - h[0] <= 0.4), span = rec.length ? t - rec[0][0] : 0;
    const med = rec.length >= 4 && span >= 0.15 ? rec.map(h => h[1]).sort((a, b) => a - b)[rec.length >> 1] : null;
    const inT = med != null && Math.abs(med) < 5 && AE.now() - AE.st.onset > 0.12; this.el.classList.toggle('in', inT);
    if (med != null) $('.tn-note small', this.el).textContent = (med >= 0 ? '+' : '') + Math.round(med) + ' c';
    if (!inT && med != null && Math.abs(med) < 9) {
      if (AE.now() - AE.st.onset > 0.5) this.hold = Math.max(0, this.hold - dt); const nd = med < 0 ? 'up' : 'down';
      if (nd !== this.dir) { this.dir = nd; $('#tgh', this.el).innerHTML = headSVG(S.set.head, this.i, nd); }
      msg.textContent = med < 0 ? 'Skoro – ještě malinko přitáhni' : 'Skoro – ještě malinko povol'; tr.textContent = ''; return;
    }
    if (inT) {
      this.hold += dt; msg.textContent = 'Naladěno – nech být'; tr.textContent = ''; if (this.dir) { this.dir = null; $('#tgh', this.el).innerHTML = headSVG(S.set.head, this.i, null); }
      if (this.hold > 0.4) { this.ok.add(this.i); AE.chime(); $$('.tgd-strs .ts', this.el)[this.i].classList.add('ok'); msg.textContent = `${T.N - this.i}. struna je naladěná ✓`; this.adv = 1.1; }
      return;
    }
    this.hold = 0; if (med != null && Math.abs(med) < 300) cents = med;
    const need = cents < 0 ? 'up' : 'down';
    if (need !== this.dir) { this.dir = need; $('#tgh', this.el).innerHTML = headSVG(S.set.head, this.i, need); }
    msg.textContent = Math.abs(cents) > 300 ? (cents < 0 ? 'Hodně nízko – přitáhni, toč víc' : 'Hodně vysoko – povol, toč víc') : cents < 0 ? 'Nízko – přitáhni' : 'Vysoko – povol';
    const h = this.hist; let note = '';
    if (h.length > 6 && h[h.length - 1][0] - h[0][0] > 0.4) {
      const sl = (h[h.length - 1][1] - h[0][1]) / (h[h.length - 1][0] - h[0][0]);
      if (Math.abs(sl) > 6) note = Math.sign(sl) === -Math.sign(cents) ? (Math.abs(cents) < 20 ? 'Správný směr – zpomal, už to bude' : 'Správný směr, pokračuj') : 'Opačně! Tón se vzdaluje – toč na druhou stranu';
    }
    tr.textContent = note; tr.className = 'tgd-tr ' + (note.startsWith('Opačně') ? 'bad' : note ? 'ok' : '');
  }
}
