// ===== Hudební teorie: akordy, hmaty, parser zpěvníků =====
const T = (() => {
  // index 0 = horní struna (nejblíž obličeji): kytara 6. struna E, ukulele 4. struna G
  const PC_CZ = ['C','Cis','D','Es','E','F','Fis','G','As','A','B','H'];
  const PC_IN = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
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

  // ---- hmatová knihovna kytary (zapsáno česky, struny 6 → 1) ----
  // [hmaty, prsty, úroveň, tip]
  const LIB_G = {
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
  // ---- hmatová knihovna sopránového ukulele (ladění G C E A, struny 4 → 1) ----
  const LIB_U = {
    'C':     [['0003','0003'], 1, 'Jen jeden prst: prsteníček na 3. pražci spodní struny A.'],
    'Ami':   [['2000','2000'], 1, 'Prostředníček na 2. pražci horní struny G. Ostatní struny prázdné.'],
    'F':     [['2010','2010'], 1, 'Ami + ukazováček na 1. pražci struny E.'],
    'A7':    [['0100','0100'], 1, 'Jen ukazováček na 1. pražci struny C.'],
    'C7':    [['0001','0001'], 1, 'Ukazováček na 1. pražci spodní struny A.'],
    'Ami7':  [['0000','0000'], 1, 'Všechny struny prázdné – tak zní ladění ukulele.'],
    'A7sus4':[['0200','0100'], 1, 'Jeden prst na 2. pražci struny C.'],
    'G':     [['0232','0132'], 2, 'Trojúhelník: ukazováček na C, prostředníček na A, prsteníček na E (3. pražec).'],
    'G7':    [['0212','0213'], 1, 'Obrácený trojúhelník: ukazováček na E (1.), prostředníček na C a prsteníček na A (2.).'],
    'D':     [['2220','1230'], 2, 'Tři prsty vedle sebe na 2. pražci, spodní A prázdná. Když se nevejdou, nakloň je.'],
    'Dmi':   [['2210','2310'], 2, 'Jako D, ale prsteníček sklouzne na 1. pražec struny E.'],
    'D7':    [['2020','1020'], 2, 'Dva prsty na 2. pražci: struny G a E.'],
    'A':     [['2100','2100'], 2, 'Prostředníček na G (2. pražec), ukazováček na C (1. pražec).'],
    'E7':    [['1202','1203'], 2, 'Ukazováček na G, prostředníček na C, prsteníček na A.'],
    'Gmi':   [['0231','0231'], 2, 'Jako G, ale spodní struna A jen na 1. pražci.'],
    'Emi7':  [['0202','0102'], 2, 'Dva prsty na 2. pražci: struny C a A.'],
    'Cadd9': [['0203','0103'], 2, 'C s prostředníčkem na 2. pražci struny C.'],
    'Dsus2': [['2200','1200'], 2, 'Dva prsty na 2. pražci: struny G a C.'],
    'Dsus4': [['0230','0120'], 2, 'Ukazováček na C (2.), prostředníček na E (3.).'],
    'Emi':   [['0432','0321'], 3, 'Roztáhni prsty: prsteníček na C (4.), prostředníček na E (3.), ukazováček na A (2.).'],
    'H7':    [['2322','1211'], 3, 'Malé barré ukazováčkem na 2. pražci, prostředníček na C (3.).'],
    'Hmi7':  [['2222','1111'], 3, 'Ukazováček naplocho přes všechny struny na 2. pražci.'],
    'B':     [['3211','3211'], 3, 'Barré ukazováčkem přes E a A na 1. pražci.'],
    'Asus2': [['2402','1302'], 3, 'Ukazováček na G, prostředníček na A (2.), prsteníček na C (4.).'],
    'Fismi': [['2120','2130'], 3, 'Ukazováček na C (1.), prostředníček na G, prsteníček na E (2.).'],
    'Dmi7':  [['2213','2314'], 3, 'Čtyři prsty – dej si na čas.'],
    'Hmi':   [['4222','3111'], 4, 'Barré na 2. pražci a prsteníček na G (4.).'],
    'E':     [['1402','1402'], 4, 'Ukazováček na G (1.), prostředníček na A (2.), malíček na C (4.).'],
    'Cismi': [['1104','1104'], 4, 'Ukazováček naplocho přes G a C, malíček na A (4.).'],
  };
  const fr = s => [...s].map(c => c === 'x' ? -1 : parseInt(c, 36));
  const fi = s => [...s].map(c => c === 'x' ? 0 : +c);
  function buildLib(src) {
    const L = {};
    for (const [name, [arr, lvl, tip]] of Object.entries(src)) {
      const ch = parse(name, 'cz');
      const k = key(ch) + (ch.variant ? '@' + ch.variant : '');
      const vs = [];
      for (let i = 0; i < arr.length; i += 2) vs.push({ fr: fr(arr[i]), fi: fi(arr[i + 1]) });
      L[k] = { vs, lvl, tip };
    }
    return L;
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
  function genGuitar(ch) {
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
  // ukulele: posuvné tvary [hmat, prsty, kořen tvaru]; prázdné struny se po posunu kryjí barré ukazováčkem
  const USH = {
    maj: [['2100','2100',9], ['0003','0003',0], ['2010','2010',5], ['0232','0132',7]],
    min: [['2000','2000',9], ['0231','0231',7], ['2210','2310',2]],
    '7': [['0100','0100',9], ['0212','0213',7], ['0001','0001',0]],
    m7: [['0000','0000',9], ['0211','0211',7]],
    maj7: [['0002','0002',0], ['1100','1200',9]],
    sus4: [['0013','0013',0], ['2200','1200',9]],
    sus2: [['0233','0123',0], ['2200','1200',2]],
    '7sus4': [['0200','0100',9]],
  };
  function genUke(ch) {
    let q = ch.q, simplified = false;
    if (q === 'dim') { const b = ((ch.root - 1) % 3 + 3) % 3; return { fr: [b, b + 1, b, b + 1], fi: b ? [1, 3, 2, 4] : [0, 1, 0, 2], lvl: 4, gen: true }; }
    if (!USH[q]) { q = SIMPLE[q] || 'maj'; if (!USH[q]) q = 'maj'; simplified = true; }
    let best = null;
    for (const [h, f, r] of USH[q]) { const b = (ch.root - r + 12) % 12; if (!best || b < best.b) best = { b, h, f }; }
    const F = fr(best.h), G = fi(best.f), b = best.b;
    if (!b) return { fr: F, fi: G, lvl: 3, gen: true, simplified };
    const hasOpen = F.some(x => x === 0);
    return { fr: F.map(x => x + b), fi: F.map((x, i) => (x === 0 ? 1 : Math.min(4, G[i] + (hasOpen ? 1 : 0)))), lvl: b >= 5 ? 5 : 4, gen: true, simplified };
  }
  // ---- nástroje ----
  const INST = {
    guitar: { id: 'guitar', n: 'Kytara', w: 'kytara', g: 'kytary', s: 'kytarou', N: 6, OPEN: [40, 45, 50, 55, 59, 64],
      STR: { cz: ['E','A','D','G','H','e'], in: ['E','A','D','G','B','e'] }, LIB: buildLib(LIB_G), gen: genGuitar,
      top: 'Nejtlustší struna E', where: ['nejtlustší, nahoře', 'druhá odshora', 'třetí odshora', 'třetí odspodu', 'druhá odspodu', 'nejtenčí, dole'] },
    uke: { id: 'uke', n: 'Ukulele', w: 'ukulele', g: 'ukulele', s: 'ukulele', N: 4, OPEN: [67, 60, 64, 69],
      STR: { cz: ['G','C','E','A'], in: ['G','C','E','A'] }, LIB: buildLib(LIB_U), gen: genUke,
      top: 'Struna G', where: ['nahoře, nejblíž obličeji', 'druhá shora – nejtlustší', 'druhá odspodu', 'dole, nejblíž podlaze'] },
  };
  let cur = INST.guitar;
  function setInst(id) { cur = INST[id] || INST.guitar; tplCache.clear(); }
  const generate = ch => cur.gen(ch);

  function voicing(ch) {
    if (typeof ch === 'string') ch = parse(ch, 'cz');
    if (!ch) return null;
    const k = key(ch);
    const LIB = cur.LIB;
    let e = ch.variant ? LIB[k + '@' + ch.variant] : null;
    let vi = 0;
    if (!e) { e = LIB[k]; vi = ch.variant || 0; }
    if (e) { const v = e.vs[Math.min(vi, e.vs.length - 1)]; return { fr: v.fr, fi: v.fi, lvl: vi > 0 && k === '5:maj' && cur.id === 'guitar' ? 5 : e.lvl, tip: e.tip, root: ch.root }; }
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

  function notes(v, capo = 0) { const out = []; v.fr.forEach((f, i) => { if (f >= 0) out.push(cur.OPEN[i] + f + capo); }); return out; }
  // basová struna = nejhlubší znějící struna s kořenem akordu (u ukulele není horní struna nejhlubší)
  function bassString(v) {
    const ix = v.fr.map((f, i) => i).filter(i => v.fr[i] >= 0).sort((a, b) => (cur.OPEN[a] + v.fr[a]) - (cur.OPEN[b] + v.fr[b]));
    if (!ix.length) return 0;
    return ix.find(i => (cur.OPEN[i] + v.fr[i]) % 12 === v.root) ?? ix[0];
  }
  function altBass(v) {
    const r = bassString(v);
    if (cur.N !== 6) { const ix = v.fr.map((f, i) => i).filter(i => v.fr[i] >= 0 && i !== r).sort((a, b) => (cur.OPEN[a] + v.fr[a]) - (cur.OPEN[b] + v.fr[b])); return ix.length ? ix[0] : r; }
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

  return { get OPEN() { return cur.OPEN; }, get STR() { return cur.STR; }, get N() { return cur.N; }, get LIB() { return cur.LIB; }, get inst() { return cur; }, INST, setInst, PC_CZ, PC_IN, Q, parse, display, key, voicing, notes, bassString, altBass, baseFret, barres, template, tplNotes, chordLevel, transpose, capoSuggest, parseSheet, segments, detectNota, pcName };
})();
if (typeof module !== 'undefined') module.exports = T;
