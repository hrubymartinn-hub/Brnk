// ===== Hudební teorie: akordy, hmaty, parser zpěvníků =====
const T = (() => {
  const OPEN = [40, 45, 50, 55, 59, 64]; // index 0 = 6. struna (E), 5 = 1. struna (e)
  const PC_CZ = ['C','Cis','D','Es','E','F','Fis','G','As','A','B','H'];
  const PC_IN = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
  const STR = { cz: ['E','A','D','G','H','e'], in: ['E','A','D','G','B','e'] };
  const Q = {
    maj: { cz: '', in: '' },       min: { cz: 'mi', in: 'm' },
    '7': { cz: '7', in: '7' },     m7: { cz: 'mi7', in: 'm7' },
    maj7: { cz: 'maj7', in: 'maj7' }, sus2: { cz: 'sus2', in: 'sus2' },
    sus4: { cz: 'sus4', in: 'sus4' }, '7sus4': { cz: '7sus4', in: '7sus4' },
    add9: { cz: 'add9', in: 'add9' }, '6': { cz: '6', in: '6' },
    '69': { cz: '6/9', in: '6/9' },  '9': { cz: '9', in: '9' },
    m6: { cz: 'mi6', in: 'm6' },     dim: { cz: 'dim', in: 'dim' },
    aug: { cz: '+', in: 'aug' },     '5': { cz: '5', in: '5' },
  };
  const QMAP = {
    '': 'maj', maj: 'maj', dur: 'maj', M: 'maj',
    mi: 'min', m: 'min', min: 'min', moll: 'min', '-': 'min', mol: 'min',
    '7': '7', dom7: '7', '9': '9', '11': '7', '13': '7', '7b9': '7', '7#9': '7', '7+': '7', '7#5': '7',
    mi7: 'm7', m7: 'm7', min7: 'm7', '-7': 'm7', mi9: 'm7', m9: 'm7', 'mi7/5-': 'dim', m7b5: 'dim', mi7b5: 'dim', 'ø': 'dim',
    maj7: 'maj7', Maj7: 'maj7', M7: 'maj7', '∆': 'maj7', '∆7': 'maj7', maj9: 'maj7', 'maj7/9': 'maj7',
    sus: 'sus4', sus4: 'sus4', '4': 'sus4', sus2: 'sus2', '2': 'sus2', '7sus4': '7sus4', '7sus': '7sus4',
    add9: 'add9', add2: 'add9', add11: 'maj', '6/9': '69', '69': '69', '6': '6',
    mi6: 'm6', m6: 'm6', dim: 'dim', dim7: 'dim', '0': 'dim', '°': 'dim', aug: 'aug', '+': 'aug', '5+': 'aug', '5': '5',
  };

  // ---- parsing ----
  function parse(raw, nota = 'cz') {
    if (!raw) return null;
    let s = String(raw).trim().replace(/^\(|\)$/g, '');
    let variant = 0;
    const at = s.indexOf('@');
    if (at > 0) { variant = +s.slice(at + 1) || 0; s = s.slice(0, at); }
    const L = s[0];
    if (!L || !'ABCDEFGH'.includes(L)) return null;
    let root = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 }[L];
    let rest = s.slice(1), acc = 0;
    if (rest.startsWith('#')) { acc = 1; rest = rest.slice(1); }
    else if (rest.startsWith('is')) { acc = 1; rest = rest.slice(2); }
    else if (rest.startsWith('es')) { acc = -1; rest = rest.slice(2); }
    else if ((L === 'A' || L === 'E') && rest[0] === 's' && !rest.startsWith('su')) { acc = -1; rest = rest.slice(1); }
    else if (rest[0] === 'b' && L !== 'H') { acc = -1; rest = rest.slice(1); }
    if (L === 'B') root = acc === -1 ? 11 : (nota === 'cz' ? 10 : 11);
    root = (root + acc + 12) % 12;
    let bass = null;
    const sl = rest.lastIndexOf('/');
    if (sl >= 0 && rest !== '6/9' && !rest.endsWith('7/9') && !rest.endsWith('7/5-')) {
      const b = parse(rest.slice(sl + 1), nota);
      if (!b || b.q !== 'maj') return null;
      bass = b.root; rest = rest.slice(0, sl);
    }
    rest = rest.replace(/^\((.*)\)$/, '$1');
    const q = QMAP[rest];
    if (q === undefined) return null;
    return { root, q, bass, variant };
  }
  const pcName = (pc, nota) => (nota === 'in' ? PC_IN : PC_CZ)[((pc % 12) + 12) % 12];
  function display(ch, nota = 'cz') {
    if (!ch) return '?';
    return pcName(ch.root, nota) + Q[ch.q][nota] + (ch.bass != null ? '/' + pcName(ch.bass, nota) : '');
  }
  const key = ch => ch.root + ':' + ch.q;

  // ---- hmatová knihovna (zapsáno česky, struny 6 → 1) ----
  // [hmaty, prsty, úroveň, tip]
  const LIB_SRC = {
    'Emi':   [['022000','023000'], 1, 'Prostředníček a prsteníček na 2. pražci. Hraj všech 6 strun.'],
    'Ami':   [['x02210','002310'], 1, 'Stejný tvar jako E dur, jen o strunu níž. 6. strunu nehraj.'],
    'E7':    [['020100','020100'], 1, 'Jen dva prsty. Prázdná 4. struna musí znít – nedotýkej se jí.'],
    'D6/9':  [['200200','100200'], 1, 'Ukazováček na 6. struně, prostředníček na 3. Ostatní struny prázdné.'],
    'G':     [['320003','210003'], 2, 'Roztáhni ruku: prostředníček nahoře na 6. struně, prsteníček dole na 1.'],
    'C':     [['x32010','032010'], 2, 'Prsty jdou po diagonále. 6. strunu nehraj, prázdná 3. struna musí znít.'],
    'D':     [['xx0232','000132'], 2, 'Hraj jen 4 tenké struny. Prsty tvoří trojúhelník.'],
    'E':     [['022100','023100'], 3, 'Jako Emi + ukazováček na 1. pražci 3. struny.'],
    'A':     [['x02220','001230'], 3, 'Tři prsty vedle sebe na 2. pražci. Když se nevejdou, nakloň je.'],
    'Dmi':   [['xx0231','000231'], 3, 'Jako D, ale ukazováček sklouzne na 1. pražec 1. struny.'],
    'A7':    [['x02020','002030'], 3, 'Jako A bez prostředního prstu – prázdná 3. struna dává sedmičku.'],
    'D7':    [['xx0212','000213'], 3, 'Obrácený trojúhelník proti D. Hraj 4 struny.'],
    'G7':    [['320001','320001'], 3, 'Jako G, ale ukazováček dole na 1. pražci 1. struny.'],
    'C7':    [['x32310','032410'], 3, 'C dur + malíček na 3. pražci 3. struny.'],
    'H7':    [['x21202','021304'], 3, 'Čtyři prsty, prázdná 2. struna. Pomalu – je to první těžší tvar.'],
    'Ami7':  [['x02010','002010'], 3, 'Ami bez prsteníčku. Zní měkce.'],
    'Asus2': [['x02200','001200'], 3, 'Dva prsty, 2. a 1. struna prázdné.'],
    'Dsus2': [['xx0230','000130'], 3, 'D bez prostředníčku – 1. struna prázdná.'],
    'Dmi7':  [['xx0211','000211'], 3, 'Ukazováček naplocho přes 1. a 2. strunu.'],
    'Fmaj7': [['xx3210','003210'], 4, 'Lehká verze F bez barré. 1. struna prázdná.'],
    'F':     [['xx3211','003211', '133211','134211'], 4, 'Malé barré: ukazováček naplocho přes 1. a 2. strunu. Velké barré přes všech 6.'],
    'Emi7':  [['022033','012034'], 4, 'Prsteníček a malíček na 3. pražci zůstávají – kotva pro G, Dsus4 i A7sus4.'],
    'Cadd9': [['x32033','021034'], 4, 'C s kotvou prsteníčku a malíčku na 3. pražci.'],
    'Dsus4': [['xx0233','000134'], 4, 'D s malíčkem na 3. pražci 1. struny.'],
    'A7sus4':[['x02033','002034'], 4, 'Kotva na 3. pražci + prostředníček na 4. struně.'],
    'Hmi7':  [['x20202','010203'], 4, 'Lehká náhrada Hmi bez barré.'],
    'Hmi':   [['x24432','013421'], 5, 'Barré ukazováčkem na 2. pražci od 5. struny. 6. strunu nehraj.'],
    'B':     [['x13331','013331'], 5, 'Barré na 1. pražci, prsteníček naplocho přes 4.–2. strunu.'],
    'Fismi': [['244222','134111'], 5, 'Tvar Emi posunutý na 2. pražec s barré.'],
    'Gmi':   [['355333','134111'], 5, 'Tvar Emi na 3. pražci s barré.'],
    'Cismi': [['x46654','013421'], 5, 'Tvar Ami posunutý na 4. pražec s barré.'],
    'G@1':   [['320033','210034'], 2, 'G s kotvou na 3. pražci (pro Wonderwall).'],
  };
  const fr = s => [...s].map(c => c === 'x' ? -1 : parseInt(c, 36));
  const fi = s => [...s].map(c => c === 'x' ? 0 : +c);
  const LIB = {};
  for (const [name, [arr, lvl, tip]] of Object.entries(LIB_SRC)) {
    const ch = parse(name, 'cz');
    const k = key(ch) + (ch.variant ? '@' + ch.variant : '');
    const vs = [];
    for (let i = 0; i < arr.length; i += 2) vs.push({ fr: fr(arr[i]), fi: fi(arr[i + 1]) });
    LIB[k] = { vs, lvl, tip };
  }

  // ---- generátor barré a dim ----
  const ESH = { maj: ['022100','134211'], min: ['022000','134111'], '7': ['020100','131211'], m7: ['020000','131111'], sus4: ['022200','123411'] };
  const ASH = { maj: ['x02220','013331'], min: ['x02210','013421'], '7': ['x02020','013141'], m7: ['x02010','013121'], maj7: ['x02120','013241'], sus4: ['x02230','012341'], sus2: ['x02200','013411'], '7sus4': ['x02030','013141'] };
  function shapeAt(sh, b) {
    const f = fr(sh[0]), g = fi(sh[1]);
    if (b === 0) return { fr: f, fi: f.map((x, i) => (x <= 0 ? 0 : Math.max(1, g[i] - 1))) };
    return { fr: f.map(x => (x < 0 ? -1 : x + b)), fi: g };
  }
  const SIMPLE = { add9: 'maj', '6': 'maj', '69': 'maj', '9': '7', m6: 'min', aug: 'maj', '5': 'maj', '7sus4': '7sus4' };
  function generate(ch) {
    let q = ch.q, simplified = false;
    if (q === 'dim') {
      const f = (ch.root - 2 + 12) % 12;
      return { fr: [-1, -1, f, f + 1, f, f + 1], fi: f === 0 ? [0, 0, 0, 1, 0, 2] : [0, 0, 1, 3, 2, 4], lvl: 5, gen: true };
    }
    if (!ESH[q] && !ASH[q]) { q = SIMPLE[q] || 'maj'; simplified = true; }
    const cands = [];
    if (ESH[q]) cands.push({ b: (ch.root - 4 + 12) % 12, sh: ESH[q] });
    if (ASH[q]) cands.push({ b: (ch.root - 9 + 12) % 12, sh: ASH[q] });
    cands.sort((a, b) => a.b - b.b);
    const c = cands[0];
    const v = shapeAt(c.sh, c.b);
    return { ...v, lvl: c.b === 0 ? 3 : 5, gen: true, simplified };
  }

  function voicing(ch) {
    if (typeof ch === 'string') ch = parse(ch, 'cz');
    if (!ch) return null;
    const k = key(ch);
    let e = ch.variant ? LIB[k + '@' + ch.variant] : null;
    let vi = 0;
    if (!e) { e = LIB[k]; vi = ch.variant || 0; }
    if (e) { const v = e.vs[Math.min(vi, e.vs.length - 1)]; return { fr: v.fr, fi: v.fi, lvl: vi > 0 && k === '5:maj' ? 5 : e.lvl, tip: e.tip, root: ch.root }; }
    // zkus zjednodušení na knihovní tvar (např. Cmaj7 → C, Ami9 → Ami7)
    const g = generate(ch);
    if (g.simplified || ch.q === 'maj7' || ch.q === '6' || ch.q === 'add9' || ch.q === '9') {
      const alt = { maj7: 'maj', '6': 'maj', add9: 'maj', '69': 'maj', '9': '7', m6: 'min', aug: 'maj', '5': 'maj', sus2: 'maj' }[ch.q];
      if (alt && LIB[ch.root + ':' + alt]) {
        const e2 = LIB[ch.root + ':' + alt]; const v = e2.vs[0];
        return { fr: v.fr, fi: v.fi, lvl: e2.lvl, tip: 'Zjednodušeno na ' + display({ root: ch.root, q: alt }) + '.', root: ch.root, simplified: true };
      }
    }
    return { fr: g.fr, fi: g.fi, lvl: g.lvl, tip: g.simplified ? 'Zjednodušený barré tvar.' : 'Posuvný barré tvar.', root: ch.root, gen: true, simplified: g.simplified };
  }

  function notes(v, capo = 0) { const out = []; v.fr.forEach((f, i) => { if (f >= 0) out.push(OPEN[i] + f + capo); }); return out; }
  function bassString(v) {
    let low = -1;
    for (let i = 0; i < 6; i++) if (v.fr[i] >= 0) { if (low < 0) low = i; if ((OPEN[i] + v.fr[i]) % 12 === v.root) return i; }
    return low;
  }
  function altBass(v) {
    const r = bassString(v);
    const pref = r <= 1 ? [2, r + 1, 3] : [1, 3, 0];
    for (const i of pref) if (i !== r && i >= 0 && i < 6 && v.fr[i] >= 0) return i;
    return r;
  }
  function baseFret(v) {
    const fs = v.fr.filter(f => f > 0);
    if (!fs.length) return 1;
    const mx = Math.max(...fs), mn = Math.min(...fs);
    return mx <= 4 ? 1 : mn;
  }
  function barres(v) {
    const out = [];
    for (let f = 1; f <= 4; f++) {
      const idx = [];
      v.fi.forEach((x, i) => { if (x === f && v.fr[i] > 0) idx.push(i); });
      if (idx.length < 2) continue;
      const fret = v.fr[idx[0]];
      if (idx.every(i => v.fr[i] === fret)) out.push({ finger: f, fret, from: Math.min(...idx), to: Math.max(...idx) });
    }
    return out;
  }

  // ---- chroma šablona akordu (s harmonickými) ----
  const tplCache = new Map();
  function template(name, capo = 0) {
    const ck = name + '|' + capo;
    if (tplCache.has(ck)) return tplCache.get(ck);
    const t = tplNotes(notes(voicing(name), capo));
    tplCache.set(ck, t); return t;
  }
  function tplNotes(ms) {
    const t = new Float32Array(12);
    for (const m of ms) {
      const f0 = 440 * 2 ** ((m - 69) / 12);
      for (let h = 1; h <= 6; h++) {
        const f = f0 * h; if (f > 1500) break;
        const pc = ((Math.round(m + 12 * Math.log2(h)) % 12) + 12) % 12;
        t[pc] += (1 / h) * (f < 400 ? 1 : 400 / f);
      }
    }
    let n = 0; for (const x of t) n += x * x; n = Math.sqrt(n) || 1;
    for (let i = 0; i < 12; i++) t[i] /= n;
    return t;
  }

  // ---- úrovně ----
  function chordLevel(name, nota = 'cz') { const ch = typeof name === 'string' ? parse(name, nota) : name; if (!ch) return 5; return voicing(ch).lvl; }

  // ---- transpozice ----
  function transpose(name, n, nota = 'cz', outNota = nota) {
    const ch = parse(name, nota); if (!ch) return name;
    const t = { ...ch, root: (ch.root + n + 120) % 12, bass: ch.bass == null ? null : (ch.bass + n + 120) % 12 };
    return display(t, outNota);
  }
  function capoSuggest(names, nota = 'cz') {
    const uniq = [...new Set(names)].map(n => parse(n, nota)).filter(Boolean);
    let best = null;
    for (let c = 0; c <= 7; c++) {
      let sc = c * 0.15;
      for (const ch of uniq) { const s = { ...ch, root: (ch.root - c + 12) % 12, bass: null }; const v = voicing(s); sc += v.lvl + (v.gen ? 2 : 0); }
      if (!best || sc < best.sc - 0.01) best = { capo: c, sc };
    }
    return best ? best.capo : 0;
  }

  // ---- parser vloženého zpěvníku ----
  const LABEL = /^(\[?(r|ref|rf|refr[eé]n|refrain|chorus|sloka|verse|intro|outro|mezihra|dohra|předehra|predehra|coda|bridge|solo|bis|\d+)[.:)\]]*:?\]?)$/i;
  const SYM = /^(\||\|\||\|:|:\||\[:|:\]|%|x\d+|\d+x|\(|\)|-|–|\/|\.\.\.|…|N\.C\.|NC|\*)$/i;
  function cleanTok(t) { return t.replace(/^[\[(|:]+/, '').replace(/[\])|:,]+$/, ''); }
  function chordTokens(line, nota) {
    const re = /\S+/g; let m; const items = []; let chordCount = 0, first = true;
    while ((m = re.exec(line))) {
      const raw = m[0];
      if (first && LABEL.test(raw)) { first = false; continue; }
      first = false;
      if (SYM.test(raw)) continue;
      const c = cleanTok(raw);
      if (!c || SYM.test(c)) continue;
      const ch = parse(c, nota);
      if (!ch) return null;
      items.push({ name: c, x: m.index + raw.indexOf(c) }); chordCount++;
    }
    return chordCount ? items : null;
  }
  function detectNota(text) {
    if (/(^|\s|\[)H(mi|m|7|\s|\]|$)/m.test(text)) return 'cz';
    if (/(^|\s|\[)(Bb|Bm|B7)(\s|\]|$)/m.test(text)) return 'in';
    if (/(^|\s|\[)[A-H](is|es)?mi(\s|\]|7|$)/m.test(text)) return 'cz';
    return 'cz';
  }
  function parseSheet(text, nota) {
    nota = nota || detectNota(text);
    const lines = text.replace(/\r/g, '').replace(/\t/g, '    ').split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i].replace(/\s+$/, '');
      if (!ln.trim()) { out.push({ k: 'blank' }); continue; }
      const ct = chordTokens(ln, nota);
      if (ct) {
        const nx = lines[i + 1];
        if (nx != null && nx.trim() && !chordTokens(nx, nota) && !/\[[^\]]+\]/.test(nx)) {
          out.push({ k: 'pair', chords: ct, text: nx.replace(/\s+$/, '') }); i++;
        } else out.push({ k: 'chords', chords: ct, text: ln });
        continue;
      }
      if (/\[[^\]]+\]/.test(ln)) {
        const chords = []; let text = ''; let last = 0; let ok = true; const re = /\[([^\]]+)\]/g; let m;
        while ((m = re.exec(ln))) {
          text += ln.slice(last, m.index); last = re.lastIndex;
          const c = m[1].trim();
          if (!parse(c, nota)) { if (LABEL.test(c) || /^[a-zá-ž .:]+$/i.test(c)) { text += ''; continue; } ok = false; break; }
          chords.push({ name: c, x: text.length });
        }
        if (ok && chords.length) { text += ln.slice(last); out.push({ k: 'pair', chords, text }); continue; }
      }
      out.push({ k: 'lyric', text: ln });
    }
    const seq = [];
    out.forEach((l, li) => { if (l.chords) l.chords.forEach((c, ci) => seq.push({ li, ci, name: c.name })); });
    return { lines: out, seq, nota };
  }
  // rozdělení řádku na segmenty [akord, text]
  function segments(pair) {
    const segs = []; const t = pair.text || '';
    const cs = pair.chords;
    if (!cs.length) return [{ c: null, t }];
    if (cs[0].x > 0) segs.push({ c: null, t: t.slice(0, cs[0].x) });
    cs.forEach((c, i) => {
      const end = i + 1 < cs.length ? cs[i + 1].x : Math.max(t.length, c.x);
      segs.push({ c, ci: i, t: t.slice(c.x, end) });
    });
    return segs;
  }

  return { OPEN, STR, PC_CZ, PC_IN, Q, parse, display, key, voicing, notes, bassString, altBass, baseFret, barres, template, tplNotes, chordLevel, transpose, capoSuggest, parseSheet, segments, detectNota, pcName, LIB };
})();
if (typeof module !== 'undefined') module.exports = T;
