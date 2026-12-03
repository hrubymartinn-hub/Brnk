// ===== Obrazovky =====
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
let V = null;                 // aktuální obrazovka {frame, destroy}
const F = { lvl: 0, o: 'all', can: false, vid: false }; // filtry písní
const BUILD = '__BUILD__';
const vidOf = s => { if (s.custom) return s.yt || ''; const m = S.songs[s.id]; return m && m.yt != null ? m.yt : (s.yt || ''); };

// ---- písně: sjednocení vestavěných a vlastních ----
function allSongs() { return SONGS.map(s => ({ ...s, builtin: true })).concat(S.custom.map(c => ({ ...c, custom: true }))); }
function getSong(id) { return allSongs().find(s => s.id === id); }
function songMeta(id) { return S.songs[id] || (S.songs[id] = {}); }
function sheetOf(song) { if (song.custom) return { text: song.text, nota: song.nota }; const m = S.songs[song.id]; return m && m.sheet; }
function songCapo(song) { const m = S.songs[song.id] || {}; return m.nocap ? 0 : (song.cap || 0); }
// takty písně -> [{c:[akordy], sec, li?, ci?}]
function songBars(song, fromSheet) {
  const sh = sheetOf(song);
  if (sh && (song.custom || fromSheet)) {
    const p = T.parseSheet(sh.text, sh.nota); const tr = (song.tr || 0) - (song.custom ? songCapo(song) : 0);
    return { bars: p.seq.map(x => ({ c: [T.transpose(x.name, tr, p.nota, 'cz').replace(/\/.*/, '')], li: x.li, ci: x.ci })), parsed: p };
  }
  const bars = []; const form = song.form || song.sec.map((_, i) => i);
  form.forEach(fi => { const [nm, bs] = song.sec[fi]; bs.forEach((b, k) => bars.push({ c: b.split(' '), sec: k === 0 ? nm : null })); });
  return { bars, parsed: null };
}
function songChords(song) { const set = []; songBars(song).bars.forEach(b => b.c.forEach(c => { if (!set.includes(c)) set.push(c); })); return set; }
function songLevel(song) { let l = (PAT[song.p] || PAT.folk).lvl; songChords(song).forEach(c => { l = Math.max(l, T.chordLevel(c)); }); return l; }
function curLevel() { let l = S.lvl; LESSONS.forEach(L => { if (S.les[L.id] && S.les[L.id].done) l = Math.max(l, L.lvl); }); return l; }
function songScore(s, lv) {
  const nw = songChords(s).filter(c => !knows(c)).length, m = S.songs[s.id] || {};
  return nw * 10 + Math.abs(songLevel(s) - lv) * 4 + (m.stars || 0) * 4 + (S.set.origin !== 'mix' && s.o !== S.set.origin ? 6 : 0);
}
function recommend(n = 3, jitter = 0) { const lv = curLevel(); return allSongs().filter(s => ((S.songs[s.id] || {}).stars || 0) < 3).map(s => ({ s, sc: songScore(s, lv) + Math.random() * jitter })).sort((a, b) => a.sc - b.sc).slice(0, n).map(x => x.s); }
const stars = n => `<span class="stars" aria-label="${n || 0} z 3">${[1, 2, 3].map(i => `<i class="${i <= (n || 0) ? 'on' : ''}">★</i>`).join('')}</span>`;
function songCard(s, big) {
  const lv = songLevel(s), m = S.songs[s.id] || {}, chs = songChords(s), nw = chs.filter(c => !knows(c));
  return `<a class="scard ${big ? 'big' : ''}" href="#pisen-${esc(s.id)}"><div class="sc-top"><span class="flag ${s.o}">${s.o === 'cz' ? 'CZ' : 'INT'}</span><span class="lv l${lv}">Úr. ${lv}</span>${vidOf(s) ? `<span class="vb">${ico('play')} video</span>` : ''}${stars(m.stars)}</div>
  <b class="sc-t">${esc(s.t)}</b><span class="sc-a">${esc(s.a || '')}${s.custom ? ' · vlastní' : ''}</span>
  <div class="sc-ch">${chs.slice(0, 8).map(c => chip(c)).join('')}</div>
  <span class="sc-m">${esc((PAT[s.p] || PAT.folk).n)}${songCapo(s) ? ' · kapo ' + songCapo(s) : ''}${nw.length ? ' · nové: ' + nw.map(cn).join(', ') : ' · hratelná teď'}</span></a>`;
}

// ---- navigace ----
const NAV = [['lekce', 'les', 'Lekce'], ['pisne', 'song', 'Písně'], ['akordy', 'chord', 'Akordy'], ['rytmus', 'rhy', 'Rytmus'], ['ladicka', 'tune', 'Ladička']];
function navHTML() {
  return `<a class="brand" href="#lekce" aria-label="Brnk – domů"><svg viewBox="0 0 40 40"><path d="M8 10c8-6 20-6 24 0 3 5-6 20-12 24C14 30 5 15 8 10z" fill="#ff7d5c"/><path d="M14 17h12M15 22h10" stroke="#16100c" stroke-width="2.6" stroke-linecap="round"/></svg><span>Brnk</span></a>
  ${NAV.map(([h, i, t]) => `<a class="nv" href="#${h}" data-r="${h}">${ico(i)}<span>${t}</span></a>`).join('')}
  <button class="nv mic" id="micb" aria-label="Mikrofon">${ico('mic')}<span>Mikrofon</span><i class="lvl"></i></button>
  <button class="nv" id="setb" aria-label="Nastavení">${ico('gear')}<span>Nastavení</span></button>`;
}

// ---- router ----
function route() {
  const h = (location.hash || '#lekce').slice(1);
  if (V && V.destroy) V.destroy();
  V = null; document.body.classList.remove('focus'); keepAwake(false);
  const host = $('#main'); host.scrollTop = 0; const main = document.createElement('div'); main.className = 'view'; host.replaceChildren(main);
  const [r, ...rest] = h.split('-'); const arg = rest.join('-');
  $$('.nv[data-r]').forEach(a => a.classList.toggle('act', a.dataset.r === r || (r === 'pisen' && a.dataset.r === 'pisne') || (r === 'akord' && a.dataset.r === 'akordy') || (r === 'lekce' && a.dataset.r === 'lekce')));
  if (r === 'lekce' && arg) V = viewLesson(main, arg);
  else if (r === 'pisne') V = viewSongs(main);
  else if (r === 'pisen' && arg) V = viewPlayer(main, decodeURIComponent(arg));
  else if (r === 'akordy') V = viewChords(main);
  else if (r === 'akord' && arg) V = viewChord(main, decodeURIComponent(arg));
  else if (r === 'rytmus') V = viewRhythm(main);
  else if (r === 'ladicka') V = viewTuner(main);
  else if (r === 'test') V = viewTest(main);
  else V = viewLessons(main);
}

// ====== LEKCE ======
function lessonChords(L) { const s = []; L.steps.forEach(st => { if (st.k === 'chord') s.push(st.c + (st.v ? '@' + st.v : '')); }); return s; }
function nextLesson() { return LESSONS.find(L => !(S.les[L.id] && S.les[L.id].done) && L.lvl >= Math.min(S.lvl, 5)) || LESSONS.find(L => !(S.les[L.id] && S.les[L.id].done)); }
function viewLessons(main) {
  const nx = nextLesson(), done = LESSONS.filter(L => S.les[L.id] && S.les[L.id].done).length;
  const lv = curLevel();
  main.innerHTML = `<div class="page">
  <header class="vh"><h1>${T.inst.n} od nuly</h1><p>Krok za krokem od prvního brnknutí po barré. Každá lekce odemyká písničky z akordů, které právě umíš.</p></header>
  ${nx ? `<section class="hero"><div><small>Pokračuj · Úroveň ${nx.lvl} · ${LVLN[nx.lvl]}</small><h2>${esc(nx.t)}</h2><p>${esc(nx.d)}</p>
    <div class="prog"><i style="width:${Math.round(done / LESSONS.length * 100)}%"></i></div><small>${done} z ${LESSONS.length} lekcí hotovo</small></div>
    <a class="btn pri lg" href="#lekce-${nx.id}">${ico('play')} Začít lekci</a></section>` : ''}
  ${S.testDone ? '' : `<a class="tcard" href="#test"><span class="tci">${ico('mic')}</span><span><b>Pomoz doladit appku – test s ${T.inst.s} (5 min)</b><small>Provedu tě krok po kroku, nic nemusíš umět. Na konci mi pošleš soubor.</small></span></a>`}
  ${[1, 2, 3, 4, 5].map(l => {
    const ls = LESSONS.filter(L => L.lvl === l), ss = allSongs().filter(s => songLevel(s) === l);
    return `<section class="lvl-sec ${l <= lv ? '' : 'later'}"><h2><span class="lv l${l}">${l}</span> ${LVLN[l]}</h2>
    <div class="lgrid">${ls.map(L => { const d = S.les[L.id] && S.les[L.id].done; const cs = lessonChords(L); return `<a class="lcard ${d ? 'done' : ''} ${nx && nx.id === L.id ? 'next' : ''}" href="#lekce-${L.id}"><span class="ln">${LESSONS.indexOf(L) + 1}</span><b>${esc(L.t)}</b><span>${esc(L.d)}</span>${cs.length ? `<div class="sc-ch">${cs.map(c => chip(c)).join('')}</div>` : ''}${d ? `<i class="dn">${ico('check')}</i>` : ''}</a>`; }).join('')}</div>
    ${ss.length ? `<div class="lsongs"><small>Písně této úrovně</small>${ss.map(s => `<a class="pill" href="#pisen-${esc(s.id)}"><span class="flag ${s.o}">${s.o === 'cz' ? 'CZ' : 'INT'}</span>${esc(s.t)}</a>`).join('')}</div>` : ''}</section>`;
  }).join('')}</div>`;
  return {};
}

function viewLesson(main, id) {
  const L = LESSONS.find(x => x.id === id); if (!L) { location.hash = '#lekce'; return {}; }
  document.body.classList.add('focus');
  let si = 0, cur = null;
  const n = LESSONS.indexOf(L) + 1;
  main.innerHTML = `<div class="lp"><header class="ph"><a class="ib" href="#lekce" aria-label="Zpět na lekce">${ico('back')}</a><div class="pt"><small>Lekce ${n} · Úroveň ${L.lvl}</small><h2>${esc(L.t)}</h2></div><div class="sdots">${L.steps.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div></header>
  <div class="stage" id="stage"></div>
  <footer class="pf"><button class="btn" id="prev">${ico('back')} Zpět</button><span class="pfs" id="pfs"></span><button class="btn pri" id="next">Další</button></footer></div>`;
  const stage = $('#stage', main);
  function show(i) {
    if (cur && cur.destroy) cur.destroy();
    si = i; const st = L.steps[i];
    $$('.sdots i', main).forEach((d, k) => { d.className = k < i ? 'd' : k === i ? 'c' : ''; });
    $('#prev', main).disabled = i === 0;
    $('#next', main).innerHTML = i === L.steps.length - 1 ? `${ico('check')} Dokončit lekci` : 'Další';
    $('#pfs', main).textContent = `${i + 1} / ${L.steps.length}`;
    stage.scrollTop = 0; const box = document.createElement('div'); box.className = 'stepbox'; stage.replaceChildren(box);
    cur = renderStep(box, st, L) || {};
  }
  $('#prev', main).onclick = () => si > 0 && show(si - 1);
  $('#next', main).onclick = () => {
    if (si < L.steps.length - 1) show(si + 1);
    else {
      S.les[L.id] = { done: true }; save();
      const nx = LESSONS[LESSONS.indexOf(L) + 1];
      openSheet(`<h2>Lekce hotová</h2><p>${esc(L.t)} – výborně.</p>${(() => { const ss = L.steps.filter(s => s.k === 'song').map(s => getSong(s.id)).filter(Boolean); return ss.length ? `<p>Teď si zahraj:</p><div class="sgrid">${ss.map(s => songCard(s)).join('')}</div>` : ''; })()}
        <div class="row">${nx ? `<a class="btn pri" href="#lekce-${nx.id}" data-close>Další lekce: ${esc(nx.t)}</a>` : ''}<a class="btn" href="#lekce" data-close>Přehled lekcí</a></div>`);
    }
  };
  show(0);
  return { frame: (t, dt) => cur && cur.frame && cur.frame(t, dt), destroy: () => { cur && cur.destroy && cur.destroy(); keepAwake(false); } };
}

const micNote = () => AE.st.on ? '' : `<p class="mnote">${ico('mic')} Pro kontrolu zapni mikrofon – <button class="lnk" data-mic>zapnout</button> · <button class="lnk" data-michelp>nejde to?</button></p>`;
function bindMic(el) { el.addEventListener('click', async e => { if (e.target.closest('[data-michelp]')) { micHelp(); return; } if (e.target.closest('[data-mic]')) { await needMic(); $$('.mnote', el).forEach(x => x.remove()); } }); }

function renderStep(el, st, L) {
  const head = (h, b) => `<div class="sh"><h3>${esc(h || '')}</h3>${b ? `<p>${b}</p>` : ''}</div>`;
  if (st.k === 'info') {
    el.innerHTML = `<div class="info">${head(st.h)}<div class="ib-body">${st.b}</div>${st.viz ? `<div class="viz">${st.viz === 'diagram' ? `<div class="vd">${diagram(demoChord())}<span>${cn(demoChord())}</span></div><div class="gvw"><canvas class="gv"></canvas></div>` : `<div class="gvw"><canvas class="gv"></canvas></div>`}</div>` : ''}</div>`;
    let gv = null;
    if (st.viz) {
      gv = new GV($('.gv', el), { pick: st.viz === 'strings' });
      if (st.viz === 'fingers') gv.notes = [1, 2, 3, 4].map(f => ({ s: Math.max(0, T.N - f), f, fi: f }));
      if (st.viz === 'diagram') gv.setChord(demoChord());
      if (st.viz === 'strings') { gv.marks = Array(T.N).fill(null); let k = 0; gv.timer = setInterval(() => { gv.excite(k % T.N, 1); gv.marks = gv.marks.map((_, i) => i === k % T.N ? 'cur' : null); k++; }, 700); }
    }
    return { frame: t => gv && gv.draw(t), destroy: () => { if (gv) { clearInterval(gv.timer); gv.destroy(); } } };
  }
  if (st.k === 'chord') {
    const name = st.c + (st.v ? '@' + st.v : '');
    el.innerHTML = head('Akord ' + cn(name)) + micNote() + trainerHTML(name);
    bindMic(el);
    const tr = new Trainer($('.ct', el), name);
    return { frame: (t, dt) => tr.frame(t, dt), destroy: () => tr.destroy() };
  }
  if (st.k === 'open' || st.k === 'notes') {
    const seq = st.k === 'open' ? SI().map(i => [i, 0]) : st.seq;
    el.innerHTML = head(st.h, st.b) + micNote() + `<div class="nt"><div class="gvw tall"><canvas class="gv"></canvas></div><div class="nseq">${seq.map(([s, f], i) => `<span data-i="${i}">${T.pcName(T.OPEN[s] + f, S.set.nota)}<i>${T.N - s}. str · ${f ? f + '. pr.' : 'prázdná'}</i></span>`).join('')}</div><div class="ct-st" id="nst">Zahraj zvýrazněný tón.</div><div class="row"><button class="btn" data-a="hear">${ico('ear')} Poslechnout tón</button><button class="btn" data-a="skip">Přeskočit tón</button></div></div>`;
    bindMic(el);
    const gv = new GV($('.gv', el), { pick: false });
    let k = 0, cnt = 0, wrong = 0;
    const set = () => {
      $$('.nseq span', el).forEach((x, i) => { x.className = i < k ? 'ok' : i === k ? 'cur' : ''; });
      if (k >= seq.length) { gv.notes = null; $('#nst', el).innerHTML = '<b>Hotovo!</b> Pokračuj na další krok.'; $('#nst', el).className = 'ct-st ok big'; AE.chime(); return; }
      const [s, f] = seq[k]; gv.notes = [{ s, f, fi: f === 0 ? 0 : f >= 3 ? 3 : f, st: 'target' }];
      gv.marks = Array(T.N).fill(null); gv.marks[s] = 'cur';
      $('#nst', el).textContent = `${T.N - s}. struna, ${f ? f + '. pražec' : 'prázdná'} → ${T.pcName(T.OPEN[s] + f, S.set.nota)}`; $('#nst', el).className = 'ct-st';
      const sp = $(`.nseq span[data-i="${k}"]`, el); sp && sp.scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'hear' && k < seq.length) { await AE.ensure(); AE.pluck(T.OPEN[seq[k][0]] + seq[k][1], AE.now() + 0.02, 0.6); gv.excite(seq[k][0], 1); }
      if (a.dataset.a === 'skip' && k < seq.length) { k++; set(); }
    });
    set();
    return {
      frame: (t) => {
        gv.draw(t);
        if (k >= seq.length || !AE.st.on) return;
        const p = AE.st.pitch, [s, f] = seq[k], target = T.OPEN[s] + f;
        if (p && p.conf > 0.82) {
          let d = p.midi - target; if (st.k === 'notes') { if (Math.abs(d - 12) < 0.5) d -= 12; }
          const tol = st.k === 'open' ? 1.4 : 0.5;
          if (Math.abs(d) < tol) { cnt++; wrong = 0; if (cnt > 3) { gv.excite(s, 1); k++; cnt = 0; set(); } }
          else { wrong++; if (wrong > 10) $('#nst', el).textContent = `Slyším ${T.pcName(Math.round(p.midi), S.set.nota)} – chci ${T.pcName(target, S.set.nota)} (${T.N - s}. struna${f ? ', ' + f + '. pražec' : ''})`; cnt = 0; }
        }
      }, destroy: () => gv.destroy(),
    };
  }
  if (st.k === 'tune') {
    el.innerHTML = head(st.h, st.b) + micNote() + '<div class="tgw"></div>'; bindMic(el);
    const tg = new TuneGuide($('.tgw', el));
    return { frame: (t, dt) => tg.frame(t, dt) };
  }
  if (st.k === 'strum') return strumBlock(el, { pat: PAT[st.p], chords: st.c, bpm: st.bpm, bars: st.n, h: st.h || PAT[st.p].n, b: st.b });
  if (st.k === 'changes') return changesBlock(el, st);
  if (st.k === 'song') { const s = getSong(st.id); el.innerHTML = head('Písnička: ' + s.t, esc(s.tip || '')) + `<div class="sgrid one">${songCard(s, true)}</div><p class="hint">Písnička se otevře v přehrávači – čekací režim počká, až zahraješ každý akord čistě.</p>`; return {}; }
  return {};
}

// --- blok: rytmus s vizualizací ---
function strumBlock(el, o) {
  const bars = o.chords.map(c => [c]);
  el.innerHTML = `<div class="sh"><h3>${esc(o.h)}</h3>${o.b ? `<p>${o.b}</p>` : ''}</div>${micNote()}<div class="sb">
    <div class="gvw tall"><canvas class="gv"></canvas></div>${laneHTML(o.pat)}
    <div class="ctl"><button class="btn pri" data-a="go">${ico('play')} Start</button>
    <label class="rng">Tempo <input type="range" min="40" max="160" value="${o.bpm}" data-a="bpm"><output>${o.bpm}</output></label>
    <label class="tg"><input type="checkbox" data-a="gtr" ${S.set.gtr ? 'checked' : ''}> Zvuk ${T.inst.g}</label>
    <label class="tg"><input type="checkbox" data-a="clk" ${S.set.click > 0 ? 'checked' : ''}> Metronom</label></div>
    <div class="ct-st" id="sst">Sleduj trsátko: plné = úder, průsvitné = naprázdno. Šipky dole ukazují směr.</div></div>`;
  bindMic(el);
  const seq = new Seq({ bpm: o.bpm, pat: o.pat, bars, loop: true, gtr: S.set.gtr, click: S.set.click > 0 });
  const gv = new GV($('.gv', el)); gv.seq = seq; gv.setChord(bars[0][0]); gv.listen = true;
  const lane = new Lane($('.lane', el), seq);
  let barsDone = 0, lastBar = -1;
  el.addEventListener('click', async e => {
    const a = e.target.closest('[data-a="go"]'); if (!a) return;
    if (seq.playing) { seq.stop(); a.innerHTML = `${ico('play')} Start`; keepAwake(false); }
    else { lane.stat = { ok: 0, meh: 0, bad: 0, n: 0 }; barsDone = 0; await seq.start(); a.innerHTML = `${ico('stop')} Stop`; keepAwake(true); const sb = $('.sb', el); sb && sb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  });
  el.addEventListener('input', e => {
    const a = e.target.dataset.a;
    if (a === 'bpm') { e.target.nextElementSibling.textContent = e.target.value; const was = seq.playing; if (was) seq.stop(); seq.bpm = +e.target.value; if (was) seq.start(); }
    if (a === 'gtr') seq.gtr = e.target.checked;
    if (a === 'clk') seq.click = e.target.checked;
  });
  return {
    frame: t => {
      gv.draw(t); lane.frame(t);
      if (seq.playing) { const p = seq.pos(t); if (!p.pre && p.bar !== lastBar) { if (lastBar >= 0) barsDone++; lastBar = p.bar; const st = $('#sst', el); if (AE.st.on && lane.stat.n > 3) { st.textContent = `Načasování: ${Math.round(lane.acc() * 100)} % · ${barsDone} taktů`; st.className = 'ct-st ' + (lane.acc() > 0.7 ? 'ok' : ''); } else st.textContent = `${barsDone} taktů – hraj s trsátkem`; } }
    }, destroy: () => { seq.stop(); gv.destroy(); },
  };
}
// --- blok: přechody mezi akordy (čekací režim) ---
function changesBlock(el, st) {
  const cs = st.cs;
  el.innerHTML = `<div class="sh"><h3>${esc(st.h || 'Přechody ' + cs.map(cn).join(' ↔ '))}</h3><p>${st.b || 'Střídej akordy. Appka počká, až nový akord zazní čistě, a pak ukáže další.'}</p></div>${micNote()}
  <div class="chg"><div class="chg-c"><div class="big-ch" id="cname"></div><div id="cdg"></div><div class="nxt">další <b id="cnext"></b></div></div><div class="gvw tall"><canvas class="gv"></canvas></div></div>
  <div class="ctl"><div class="cnt"><b id="ccount">0</b> / ${st.n} přechodů</div><button class="btn" data-a="manual">Zahrál jsem ho</button></div><div class="ct-st" id="cst">Zahraj akord a nech ho znít.</div>`;
  bindMic(el);
  const gv = new GV($('.gv', el), { pick: false }); gv.listen = true;
  let i = 0, done = 0, cnt = 0, t0 = 0;
  const set = () => { const c = cs[i % cs.length], nx = cs[(i + 1) % cs.length]; gv.setChord(c); $('#cname', el).textContent = cn(c); $('#cdg', el).innerHTML = diagram(c); $('#cnext', el).textContent = cn(nx); $('#ccount', el).textContent = done; t0 = AE.now(); };
  const adv = () => { done++; gv.strumNow(); i++; cnt = 0; set(); if (done === st.n) { $('#cst', el).innerHTML = '<b>Hotovo!</b> Přechody máš v ruce.'; $('#cst', el).className = 'ct-st ok big'; AE.chime(); } };
  el.addEventListener('click', e => { if (e.target.closest('[data-a="manual"]')) adv(); });
  set();
  return {
    frame: t => {
      gv.draw(t); if (!AE.st.on) return;
      const c = cs[i % cs.length], j = judgeChord(c, cs, 0, THR());
      if (j.ok) cnt++; else if (!j.quiet) cnt = Math.max(0, cnt - 1);
      if (!j.quiet) { const sh = !j.ok && shapeHint(c); $('#cst', el).innerHTML = sh ? SHAPE_MSG[sh] : esc(`Slyším ${cn(j.best)} · ${Math.round(j.sim * 100)} %`); }
      if (cnt > 6) { know(c); adv(); }
    }, destroy: () => gv.destroy(),
  };
}

// ====== PÍSNĚ ======
function viewSongs(main) {
  const draw = () => {
    const recs = recommend(3), lv = curLevel();
    let list = allSongs().filter(s => (!F.lvl || songLevel(s) === F.lvl) && (F.o === 'all' || s.o === F.o) && (!F.can || songChords(s).every(knows)) && (!F.vid || vidOf(s)));
    list.sort((a, b) => songLevel(a) - songLevel(b) || a.t.localeCompare(b.t, 'cs'));
    main.innerHTML = `<div class="page"><header class="vh row2"><div><h1>Písně</h1><p>České i zahraniční, od dvou akordů po barré. Tvoje úroveň: <b>${lv} · ${LVLN[lv]}</b>, umíš ${S.known.length} akordů.</p></div><button class="btn" data-a="add">${ico('plus')} Přidat vlastní</button></header>
    <section class="rec"><div class="rec-h"><h2>Doporučeno pro tebe</h2><button class="btn pri" data-a="pick">Vyber za mě</button></div><div class="sgrid">${recs.map(s => songCard(s, true)).join('')}</div></section>
    <div class="filters"><div class="seg">${[0, 1, 2, 3, 4, 5].map(l => `<button data-l="${l}" class="${F.lvl === l ? 'on' : ''}">${l ? 'Úr. ' + l : 'Vše'}</button>`).join('')}</div>
    <div class="seg">${[['all', 'Vše'], ['cz', 'České'], ['int', 'Zahraniční']].map(([k, t]) => `<button data-o="${k}" class="${F.o === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    <label class="tg"><input type="checkbox" data-a="can" ${F.can ? 'checked' : ''}> Jen co už umím</label><label class="tg"><input type="checkbox" data-a="vid" ${F.vid ? 'checked' : ''}> Jen s videem</label></div>
    <div class="sgrid">${list.map(s => songCard(s)).join('') || '<p class="empty">Žádná písnička neodpovídá filtrům. Zkus jinou úroveň nebo vypni „Jen co už umím“.</p>'}</div>
    <p class="fine">Vestavěné písně obsahují zjednodušený akordový průběh bez textu. Text s akordy si k písni vložíš ze zpěvníku.</p></div>`;
  };
  draw();
  const on = e => {
    const b = e.target.closest('button,[data-a]'); if (!b) return;
    if (b.dataset.l != null) { F.lvl = +b.dataset.l; draw(); }
    else if (b.dataset.o) { F.o = b.dataset.o; draw(); }
    else if (b.dataset.a === 'pick') { const s = recommend(1, 8)[0]; if (s) location.hash = '#pisen-' + s.id; }
    else if (b.dataset.a === 'add') importSheet();
  };
  const ch = e => { if (e.target.dataset.a === 'can') { F.can = e.target.checked; draw(); } if (e.target.dataset.a === 'vid') { F.vid = e.target.checked; draw(); } };
  main.addEventListener('click', on); main.addEventListener('change', ch);
  return { destroy: () => { main.removeEventListener('click', on); main.removeEventListener('change', ch); } };
}

function ytId(u) { const m = String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/); return m ? m[1] : (/^[\w-]{11}$/.test(u) ? u : null); }
let ytApi = null;
function loadYT() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApi) return ytApi;
  ytApi = new Promise((res, rej) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) try { prev(); } catch (e) {} res(window.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { ytApi = null; rej(new Error('yt')); };
    document.head.appendChild(s);
    setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytApi = null; rej(new Error('timeout')); } }, 12000);
  });
  return ytApi;
}
// časová osa z ťuknutí: kotvy (pozice v taktech -> čas videa), mezi nimi lineárně
function makeTimeline(ev, times, guess) {
  const anc = [];
  ev.forEach((e, i) => { const t = times[i]; if (t == null) return; const u = e.bi + e.ci / e.len, L = anc[anc.length - 1]; if (!L || (t > L.t + 0.05 && u > L.u)) anc.push({ u, t }); });
  if (!anc.length) return null;
  const sl = (a, b) => (b.t - a.t) / (b.u - a.u), n = anc.length;
  const s0 = n > 1 ? sl(anc[0], anc[1]) : guess, s1 = n > 1 ? sl(anc[n - 2], anc[n - 1]) : guess;
  const find = (k, x) => { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (anc[m][k] <= x) lo = m; else hi = m; } return [anc[lo], anc[hi]]; };
  const tf = u => { if (u <= anc[0].u) return anc[0].t - (anc[0].u - u) * s0; if (u >= anc[n - 1].u) return anc[n - 1].t + (u - anc[n - 1].u) * s1; const [a, b] = find('u', u); return a.t + (u - a.u) * sl(a, b); };
  const inv = t => { if (t <= anc[0].t) return anc[0].u - (anc[0].t - t) / s0; if (t >= anc[n - 1].t) return anc[n - 1].u + (t - anc[n - 1].t) / s1; const [a, b] = find('t', t); return a.u + (t - a.t) / sl(a, b); };
  return { tf, inv, first: anc[0].t };
}
// sekvencer řízený časem videa (pro trsátko a dráhu)
class VSeq {
  constructor(bars, pat, tl) { this.bars = bars; this.pat = pat; this.tl = tl; this.playing = false; this.loop = false; this.vcache = {}; this.t0 = 0; this.sd = 0.25; }
  get spb() { return this.pat.s.length; }
  total() { return this.bars.length * this.spb; }
  v(n) { return this.vcache[n] || (this.vcache[n] = T.voicing(n)); }
  chordAt(bar, slot) { return Seq.prototype.chordAt.call(this, bar, slot); }
  slotInfo(k) { const sp = this.spb, bar = Math.floor(k / sp), slot = ((k % sp) + sp) % sp; return { bar, slot, tok: this.pat.s[slot], chord: this.chordAt(bar, slot), t: this.t0 + k * this.sd }; }
  pos(t) {
    const u = this.tl.inv(t);
    if (u < 0) return { pre: true, s: u }; if (u >= this.bars.length) return { end: true };
    const bar = Math.floor(u), tb = this.tl.tf(bar), te = this.tl.tf(bar + 1);
    this.sd = Math.max(0.03, (te - tb) / this.spb); this.t0 = tb - bar * this.spb * this.sd;
    const s = (t - this.t0) / this.sd, k = Math.floor(s), sp = this.spb;
    return { bar, slot: ((k % sp) + sp) % sp, frac: s - k, k, kk: k, s };
  }
}
const HOWTO = `<details class="howto"><summary>Jak poznat, že začíná nový akord</summary><ul>
<li><b>Skoro vždy na „jedna“.</b> Akordy se mění na začátku taktu. Počítej si s bicími nebo s brnkáním „1, 2, 3, 4“ – změna přijde na další jedničku.</li>
<li><b>Hlídej basu.</b> Nejhlubší tón (basa, spodní struna) skočí na jiný – je to nejspolehlivější znamení.</li>
<li><b>Hudba změní barvu.</b> Zní to najednou „jinak“ – světleji, smutněji, napjatěji. U písní s textem to bývá na začátku řádku nebo na důrazné slabice.</li>
<li><b>Appka ti pomáhá:</b> vlevo vidíš, který akord přijde, „Jak zní“ ti ho zahraje a po dvou ťuknutích odpočítává doby do další změny – tlačítko se rozsvítí, když je čas.</li>
<li><b>Nejde to?</b> Použij „Rychle do rytmu“ – stačí ťukat doby a akordy rozloží appka.</li>
</ul></details><details class="howto"><summary>Jak ťukat, aby to sedělo</summary><ol>
<li><b>Zpomal video na 75 %.</b> Časy se uloží správně i tak. Když koukáš přes AirPlay na TV, udělej si předtím <b>Kalibraci</b> v Nastavení – appka zpoždění televize odečte.</li>
<li><b>Ťukej s jedničkou, ne po ní.</b> Nečekej, až změnu uslyšíš – to už je pozdě. Ťukni ve chvíli, kdy by sis tleskl na „jedna“.</li>
<li><b>Předehru nech projít.</b> Ťukat začni na prvním akordu ze seznamu dole.</li>
<li><b>Spletl ses?</b> „Zpět“ smaže poslední ťuk a vrátí video o kousek. Akord, který v nahrávce není, přeskoč.</li>
<li><b>Doladění:</b> když akordy celou dobu skáčou brzo nebo pozdě, srovnej je posuvníkem Posun. Když nesedí jen kus, ťukni dole na takt, odkud začít, a dej „Ťukat od vybraného“.</li>
</ol><p class="hint"><b>Rychle do rytmu:</b> ťukni 8× na doby od prvního akordu – appka změří tempo a rozloží akordy sama. Sedí jen u nahrávek se stálým tempem, kde průběh v appce odpovídá nahrávce. U 6/8 ťukej dvakrát za takt.</p></details>`;

function viewPlayer(main, id) {
  const song = getSong(id); if (!song) { location.hash = '#pisne'; return {}; }
  document.body.classList.add('focus');
  const meta = songMeta(id);
  let useSheet = !!sheetOf(song), mode = 'wait', tempo = 1, tab = 'gtr';
  let B, seq = null, wi = 0, cnt = 0, ev = [], barRes = [], barAcc = {}, finished = false;
  let lane = null, lastBar = -1, hiB = -1, running = false;
  // video
  let yt = null, ytReady = false, vstate = 'idle', recMode = 'tap', recTimes = [], recIdx = 0, beats = [], startIdx = 0, vseq = null, rate = 1;
  const vclk = { raw: -1, v: 0, at: 0, est: 0 };
  const capo = () => songCapo(song);
  const ytVid = () => (song.custom ? (S.custom.find(x => x.id === song.id) || {}).yt : (meta.yt != null ? meta.yt : song.yt));
  const syncKey = () => (useSheet && sheetOf(song) ? 'sheet' : 'chart');
  const getSync = () => { const s = meta.sync && meta.sync[syncKey()]; return s && s.n === ev.length && s.yt === ytVid() ? s : null; };
  const pat = () => PAT[song.p] || PAT.folk;
  main.innerHTML = `<div class="sp">
   <header class="ph"><a class="ib" href="#pisne" aria-label="Zpět na písně">${ico('back')}</a><div class="pt"><small>${esc(song.a || '')}${capo() ? ` · kapodastr ${capo()}. pražec` : ''}</small><h2>${esc(song.t)}</h2></div>
   <div class="tabs" role="tablist"><button data-tab="gtr" class="on">${T.inst.n}</button><button data-tab="txt">Text</button><button data-tab="vid">Video</button></div></header>
   <div class="sp-l"><small class="plab" id="plab"></small><div class="big-ch" id="pc"></div><div id="pdg"></div><div class="nxt">další <b id="pn"></b><span id="pndg"></span></div><span class="hear" id="pst" aria-live="polite"></span></div>
   <div class="sp-r"><div class="pane on" data-p="gtr"><div class="gvw"><canvas class="gv"></canvas></div><div id="plane"></div></div>
     <div class="pane txt" data-p="txt"></div><div class="pane vid" data-p="vid"></div><div class="ytbox hid" id="ytbox"></div></div>
   <div class="chart" id="chart"></div>
   <footer class="sp-c"><button class="btn pri" data-a="go">${ico('play')} Start</button>
     <div class="seg"><button data-m="wait" class="on">Čekací</button><button data-m="tempo">V tempu</button></div>
     <label class="rng">Tempo <input type="range" min="40" max="120" value="100" data-a="tempo"><output>100 %</output></label>
     <label class="tg"><input type="checkbox" data-a="clk" ${S.set.click > 0 ? 'checked' : ''}> Metronom</label>
     <label class="tg"><input type="checkbox" data-a="gtr" ${S.set.gtr ? 'checked' : ''}> Zvuk ${T.inst.g}</label>
     ${song.cap ? `<label class="tg"><input type="checkbox" data-a="cap" ${meta.nocap ? '' : 'checked'}> Kapodastr ${song.cap}</label>` : ''}
     ${sheetOf(song) && !song.custom ? `<label class="tg"><input type="checkbox" data-a="sheet" ${useSheet ? 'checked' : ''}> Podle textu</label>` : ''}
     </footer></div>`;
  const sp = $('.sp', main), gv = new GV($('.gv', main)); gv.listen = true;
  const pst = $('#pst', main);
  function build() {
    B = songBars(song, useSheet);
    ev = []; B.bars.forEach((b, bi) => b.c.forEach((c, ci) => { const l = ev[ev.length - 1]; if (l && l.c === c && b.li == null) l.bars.push(bi); else ev.push({ c, bi, ci, len: b.c.length, bars: [bi] }); }));
    barRes = B.bars.map(() => null); startIdx = 0;
    $('#chart', main).innerHTML = B.bars.map((b, i) => `${b.sec ? `<span class="sec">${esc(b.sec)}</span>` : ''}<span class="bar" data-b="${i}">${b.c.map(c => `<i>${esc(cn(c))}</i>`).join('')}</span>`).join('');
    renderText(); wi = 0; setCur(0);
    if (seq) seq.stop();
    seq = new Seq({ bpm: Math.round(song.bpm * tempo), pat: pat(), bars: B.bars.map(b => b.c), loop: false, gtr: S.set.gtr, click: S.set.click > 0, capo: capo(), onEnd: () => finish() });
    gv.seq = null; $('#plane', main).innerHTML = laneHTML(seq.pat); lane = new Lane($('.lane', main), seq);
    if (tab === 'vid') renderVid();
  }
  function renderText() {
    const pane = $('.pane[data-p="txt"]', main), sh = sheetOf(song);
    if (!sh) { pane.innerHTML = `<div class="empty"><h3>Text zatím chybí</h3><p>Zkopíruj text s akordy ze zpěvníku a vlož ho sem. Appka akordy pozná a při hraní bude zvýrazňovat řádky.</p><div class="row"><button class="btn pri" data-a="paste">Vložit text</button><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(song.t + ' ' + (song.a || '') + ' akordy')}">Najít text s akordy</a></div></div>`; return; }
    const p = B.parsed || T.parseSheet(sh.text, sh.nota);
    const tr = (song.tr || 0) - (song.custom ? songCapo(song) : 0);
    pane.innerHTML = `<div class="sheet-t">${p.lines.map((l, li) => {
      if (l.k === 'blank') return '<div class="ln bl"></div>';
      if (l.k === 'lyric') return `<div class="ln">${esc(l.text)}</div>`;
      if (l.k === 'chords') return `<div class="ln ch" data-li="${li}">${l.chords.map((c, ci) => `<b data-ci="${ci}">${esc(cn(T.transpose(c.name, tr, p.nota, 'cz')))}</b>`).join(' ')}</div>`;
      return `<div class="ln pr" data-li="${li}">${T.segments(l).map(sg => `<span class="sg">${sg.c ? `<b data-ci="${sg.ci}">${esc(cn(T.transpose(sg.c.name, tr, p.nota, 'cz')))}</b>` : '<b class="e"></b>'}<span>${esc(sg.t) || '&nbsp;'}</span></span>`).join('')}</div>`;
    }).join('')}</div><div class="row"><button class="btn" data-a="paste">Upravit text</button></div>`;
  }
  // ---- video ----
  const speedHTML = () => `<div class="row"><span class="lbl">Rychlost videa</span><div class="seg">${[0.5, 0.75, 1].map(r => `<button data-rate="${r}" class="${rate === r ? 'on' : ''}">${r * 100} %</button>`).join('')}</div></div>`;
  const offHTML = sy => sy ? `<label class="rng">Posun akordů <input type="range" min="-600" max="600" step="20" value="${Math.round((sy.off || 0) * 1000)}" data-a="voff"><output>${Math.round((sy.off || 0) * 1000)} ms</output></label>` : '';
  const selName = () => startIdx ? ` od ${cn(ev[startIdx].c)} (takt ${ev[startIdx].bi + 1})` : '';
  function renderVid() {
    const pane = $('.pane[data-p="vid"]', main), y = ytVid();
    if (!y) {
      pane.innerHTML = `<div class="empty"><h3>Videoklip</h3><p>Vlož odkaz z YouTube. Klip poběží přímo tady a jednou ho můžeš synchronizovat s akordy ťukáním.</p><div class="row"><input class="inp" id="ytin" placeholder="https://youtu.be/…" inputmode="url"><button class="btn pri" data-a="yt">Uložit</button></div><a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(song.t + ' ' + (song.a || ''))}">Najít na YouTube</a></div>`;
      placeYT(); return;
    }
    const sy = getSync(); let ctl = '';
    if (vstate === 'rec') {
      const nx = ev[recIdx];
      ctl = recMode === 'tap'
        ? `<button class="tapbtn" data-v="tap"><b>ŤUK</b><span>${nx ? 'teď začíná <em>' + esc(cn(nx.c)) + '</em>' : 'hotovo'}</span><span class="cd" id="cd"></span></button><p class="hint" id="tapinfo">${recIdx} / ${ev.length} akordů · na klávesnici mezerník${recIdx < 2 ? ' · po 2 ťuknutích začnu odpočítávat doby' : ''}</p><div class="row"><button class="btn" data-v="undo">Zpět</button><button class="btn" data-v="skip">Přeskočit akord</button><button class="btn" data-v="hearnext">${ico('ear')} Jak zní</button><button class="btn pri" data-v="done">Hotovo</button></div>`
        : `<button class="tapbtn" data-v="tap"><b>ŤUK</b><span>do rytmu <em>${beats.length} / 8</em></span></button><p class="hint">Začni přesně na první době akordu ${esc(cn(ev[0].c))} a ťukej na každou dobu.</p><div class="row"><button class="btn" data-v="cancel">Zrušit</button></div>`;
      ctl += speedHTML();
    } else if (vstate === 'play') {
      ctl = `<div class="row"><button class="btn pri" data-v="stop">${ico('stop')} Zastavit</button><button class="btn" data-v="rec">Ťukat znovu${esc(selName())}</button></div>${offHTML(sy)}${speedHTML()}<p class="hint">Ťuknutím na takt dole přeskočíš na jeho místo ve videu.</p>`;
    } else {
      ctl = sy ? `<p class="ok-l">${ico('check')} Synchronizováno (${sy.mode === 'beat' ? 'podle rytmu' : 'ťukáním'})</p><div class="row"><button class="btn pri" data-v="play">${ico('play')} Hrát s videem</button><button class="btn" data-v="rec">Ťukat znovu${esc(selName())}</button></div>${offHTML(sy)}`
        : `<p>Video zatím nezná akordy. Jednou ho projeď a ťukej na změny akordů – pak se akordy, text i hmatník posouvají s videem.</p><div class="row"><button class="btn pri" data-v="rec">Synchronizovat ťukáním</button><button class="btn" data-v="beat">Rychle do rytmu</button></div>`;
      ctl += speedHTML() + HOWTO + `<div class="row"><button class="btn" data-a="yt-rm">Odebrat video</button></div>`;
    }
    pane.innerHTML = `<div class="vp"><div class="ytslot"></div><div class="vctl">${ctl}</div></div>`;
    ensureYT().then(placeYT);
    placeYT();
  }
  async function ensureYT() {
    const vid = ytVid(); if (!vid) return false;
    if (yt && ytReady) return true;
    try { await loadYT(); } catch (e) { toast('YouTube přehrávač se nenačetl. V náhledu v Claude video nejde – otevři appku na webu.'); return false; }
    if (!yt) {
      const box = $('#ytbox', main); box.innerHTML = '<div></div>';
      yt = new YT.Player(box.firstChild, { host: 'https://www.youtube-nocookie.com', videoId: vid, width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, modestbranding: 1 }, events: { onReady: () => { ytReady = true; try { yt.setPlaybackRate(rate); } catch (e) {} placeYT(); }, onError: e => { if ([100, 101, 150].includes(e.data)) toast('Tohle video nejde přehrát mimo YouTube – vlož jiné (Najít na YouTube).'); } } });
    }
    for (let i = 0; i < 80 && !ytReady; i++) await new Promise(r => setTimeout(r, 100));
    return ytReady;
  }
  function killYT() { try { yt && yt.destroy(); } catch (e) {} yt = null; ytReady = false; const box = $('#ytbox', main); if (box) box.innerHTML = ''; }
  function placeYT() {
    const box = $('#ytbox', main); if (!box) return;
    const vis = !!ytVid() && !!yt && (tab === 'vid' || vstate !== 'idle');
    box.classList.toggle('hid', !vis); sp.classList.toggle('vmini', vis && tab !== 'vid'); if (!vis) return;
    const slot = $('.ytslot', main), host = $('.sp-r', main);
    if (tab === 'vid' && slot) {
      const r = slot.getBoundingClientRect(), h = host.getBoundingClientRect();
      box.classList.remove('mini'); box.style.left = (r.left - h.left) + 'px'; box.style.top = (r.top - h.top) + 'px'; box.style.width = r.width + 'px'; box.style.height = r.height + 'px';
    } else { box.classList.add('mini'); box.style.left = box.style.top = box.style.width = box.style.height = ''; }
  }
  function vNow() {
    if (!yt || !ytReady || !yt.getCurrentTime) return 0;
    const raw = yt.getCurrentTime() || 0, playing = yt.getPlayerState && yt.getPlayerState() === 1, now = performance.now() / 1000;
    if (raw !== vclk.raw) { vclk.raw = raw; vclk.v = raw; vclk.at = now; }
    let est = playing ? vclk.v + (now - vclk.at) * rate : raw;
    if (playing && est < vclk.est && vclk.est - est < 0.3) est = vclk.est;
    vclk.est = est; return est;
  }
  function setLab(s) { $('#plab', main).textContent = s; }
  let pred = null;
  const tapLat = () => (S.set.lat || 0) / 1000 + 0.03;
  function predictNext() {
    pred = null;
    if (recMode !== 'tap' || recIdx >= ev.length) return;
    const pts = []; for (let i = recIdx - 1; i >= 0 && pts.length < 4; i--) if (recTimes[i] != null) pts.push({ u: ev[i].bi + ev[i].ci / ev[i].len, t: recTimes[i] });
    if (pts.length < 2) return;
    const sp = []; for (let k = 0; k < pts.length - 1; k++) { const du = pts[k].u - pts[k + 1].u, dt = pts[k].t - pts[k + 1].t; if (du > 0 && dt > 0) sp.push(dt / du); }
    if (!sp.length) return; sp.sort((a, b) => a - b);
    const spu = sp[Math.floor(sp.length / 2)], e = ev[recIdx], uN = e.bi + e.ci / e.len, L = pts[0], beats = pat().beats;
    pred = { t0: L.t, texp: L.t + (uN - L.u) * spu, n: Math.max(1, Math.round((uN - L.u) * beats)), bd: spu / beats };
  }
  function drawCountdown() {
    const cd = $('#cd', main), b = $('.tapbtn', main); if (!cd || !b) return;
    if (!pred) { cd.innerHTML = ''; b.classList.remove('now'); return; }
    const vt = vNow() - tapLat(), passed = Math.max(0, Math.floor((vt - pred.t0) / pred.bd + 0.02)), left = pred.n - passed;
    cd.innerHTML = pred.n <= 16 ? Array.from({ length: pred.n }, (_, i) => `<i class="${i < passed ? 'on' : ''} ${i === pred.n - 1 ? 'last' : ''}"></i>`).join('') : `za ${Math.max(0, left)} dob`;
    b.classList.toggle('now', Math.abs(vt - pred.texp) < pred.bd * 0.5);
  }
  async function vAct(v) {
    if (v === 'rec' || v === 'beat') {
      if (!(await ensureYT())) return;
      stop(); stopVideo(true);
      recMode = v === 'beat' ? 'beat' : 'tap'; beats = [];
      const sy = getSync();
      recTimes = recMode === 'tap' && sy && startIdx > 0 ? sy.times.slice() : new Array(ev.length).fill(null);
      recIdx = recMode === 'tap' ? startIdx : 0;
      for (let i = recIdx; i < recTimes.length; i++) recTimes[i] = null;
      vstate = 'rec'; yt.setPlaybackRate(rate);
      const back = recIdx > 0 ? recTimes[recIdx - 1] : null;
      yt.seekTo(back != null ? Math.max(0, back - 1.5) : 0, true); yt.playVideo();
      setCur(recIdx); predictNext(); setLab(recMode === 'tap' ? 'Ťukni na' : 'Ťukej do rytmu'); keepAwake(true); renderVid(); return;
    }
    if (v === 'undo') {
      if (recIdx > 0) { recIdx--; const was = recTimes[recIdx]; recTimes[recIdx] = null; if (was != null) yt.seekTo(Math.max(0, was - 2.5), true); vclk.est = 0; setCur(recIdx); predictNext(); renderVid(); }
      return;
    }
    if (v === 'skip') { recTimes[recIdx] = null; recIdx++; if (recIdx >= ev.length) { finishRec(); return; } setCur(recIdx); predictNext(); renderVid(); return; }
    if (v === 'hearnext') { const e = ev[recIdx]; if (e) { await AE.ensure(); AE.strum(T.voicing(e.c), 'D', AE.now() + 0.02, 0.03, capo()); gv.strumNow(); } return; }
    if (v === 'done') { finishRec(); return; }
    if (v === 'cancel') { vstate = 'idle'; yt.pauseVideo(); setLab(''); keepAwake(false); renderVid(); return; }
    if (v === 'play') { playSync(); return; }
    if (v === 'stop') { stopVideo(); return; }
  }
  function tap() {
    if (vstate !== 'rec') return;
    const t = vNow() - (S.set.lat || 0) / 1000 - 0.03;
    const b = $('.tapbtn', main); if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 120); }
    gv.strumNow();
    if (recMode === 'beat') {
      beats.push(t);
      if (beats.length >= 8) {
        const d = []; for (let i = 1; i < beats.length; i++) d.push(beats[i] - beats[i - 1]); d.sort((x, y) => x - y);
        const beat = d[Math.floor(d.length / 2)], bar = beat * pat().beats;
        recTimes = ev.map(e => beats[0] + (e.bi + e.ci / e.len) * bar);
        finishRec(Math.round(60 / beat));
      } else { const em = $('.tapbtn em', main); if (em) em.textContent = beats.length + ' / 8'; }
      return;
    }
    recTimes[recIdx] = t; recIdx++;
    if (recIdx >= ev.length) { finishRec(); return; }
    setCur(recIdx); predictNext();
    const hi = $('#tapinfo', main); if (hi && recIdx === 2) hi.textContent = `${recIdx} / ${ev.length} akordů`;
    const em = $('.tapbtn em', main); if (em) em.textContent = cn(ev[recIdx].c);
    const ti = $('#tapinfo', main); if (ti) ti.textContent = `${recIdx} / ${ev.length} akordů · na klávesnici mezerník`;
  }
  function finishRec(bpm) {
    const n = recTimes.filter(x => x != null).length;
    vstate = 'idle'; setLab(''); keepAwake(false); try { yt.pauseVideo(); } catch (e) {}
    if (n < 2) { toast('Málo ťuknutí – zkus to znovu'); renderVid(); return; }
    const prev = getSync(); meta.sync = meta.sync || {};
    meta.sync[syncKey()] = { yt: ytVid(), n: ev.length, times: recTimes.map(x => (x == null ? null : Math.round(x * 1000) / 1000)), off: prev ? prev.off || 0 : 0, mode: recMode, bpm: bpm || null };
    save(); startIdx = 0; $$('.bar.sel', main).forEach(x => x.classList.remove('sel'));
    toast(bpm ? `Tempo ${bpm} BPM – synchronizace uložena` : 'Synchronizace uložena – dej „Hrát s videem“');
    setCur(0); renderVid();
  }
  async function playSync() {
    const sy = getSync(); if (!sy || !(await ensureYT())) return;
    stop();
    const tl = makeTimeline(ev, sy.times, pat().beats * 60 / song.bpm); if (!tl) return;
    vseq = new VSeq(B.bars.map(b => b.c), pat(), tl); vseq.playing = true;
    gv.seq = vseq; gv.lastT = 0; lane.seq = vseq; lane.noMic = true; sp.classList.add('vplay');
    vstate = 'play'; yt.setPlaybackRate(rate);
    const st = startIdx && sy.times[startIdx] != null ? sy.times[startIdx] : tl.first;
    yt.seekTo(Math.max(0, st + (sy.off || 0) - 3), true); yt.playVideo(); keepAwake(true); renderVid();
  }
  function stopVideo(quiet) {
    if (yt && ytReady) try { yt.pauseVideo(); } catch (e) {}
    if (vstate === 'idle' && quiet) return;
    vstate = 'idle'; if (vseq) vseq.playing = false; vseq = null; gv.seq = null; gv.lastT = 0;
    if (lane) { lane.seq = seq; lane.noMic = false; } sp.classList.remove('vplay'); setLab(''); keepAwake(false);
    if (!quiet) renderVid(); placeYT();
  }
  // ---- akordy, zvýraznění ----
  function setCur(i, bar) {
    const e = ev[i], n = ev[i + 1];
    if (!e) return;
    gv.setChord(e.c); $('#pc', main).textContent = cn(e.c); $('#pdg', main).innerHTML = diagram(e.c);
    $('#pn', main).textContent = n ? cn(n.c) : '–'; $('#pndg', main).innerHTML = n ? diagram(n.c) : '';
    hiBar(bar != null ? bar : e.bi, e.ci);
  }
  function hiBar(bi, ci) {
    const old = $('.bar.now', main); if (old) old.classList.remove('now');
    const el = $(`.bar[data-b="${bi}"]`, main); if (el) { el.classList.add('now'); el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
    const b = B.bars[bi]; $$('.sheet-t .now', main).forEach(x => x.classList.remove('now'));
    if (b && b.li != null) { const ln = $(`.sheet-t [data-li="${b.li}"]`, main); if (ln) { ln.classList.add('now'); const cb = $(`b[data-ci="${b.ci}"]`, ln); cb && cb.classList.add('now'); if (tab === 'txt') ln.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  }
  function finish() {
    if (finished) return; finished = true; stop();
    let st = 1, msg = 'Písnička dohraná.';
    if (mode === 'tempo' && AE.st.on) {
      const judged = barRes.filter(x => x != null), acc = judged.length ? judged.filter(x => x >= 0.5).length / judged.length : 0;
      st = acc >= 0.8 && tempo >= 0.95 ? 3 : acc >= 0.6 && tempo >= 0.7 ? 2 : 1;
      msg = `Čistě zahráno ${Math.round(acc * 100)} % taktů v tempu ${Math.round(tempo * 100)} %.` + (lane && lane.stat.n ? ` Načasování ${Math.round(lane.acc() * 100)} %.` : '');
    } else if (mode === 'wait') msg = 'Všechny akordy jsi zahrál. Zkus teď režim „V tempu“.';
    meta.stars = Math.max(meta.stars || 0, st); meta.last = Date.now(); save();
    const nx = recommend(2).filter(s => s.id !== song.id);
    openSheet(`<h2>${stars(st)} Hotovo</h2><p>${esc(msg)}</p><div class="row"><button class="btn pri" data-close data-again>Znovu</button>${mode === 'wait' ? '<button class="btn" data-close data-tempo>Zkusit v tempu</button>' : ''}</div>${nx.length ? `<p>Další doporučená:</p><div class="sgrid">${nx.map(s => songCard(s)).join('')}</div>` : ''}`, el => {
      el.addEventListener('click', e => { if (e.target.closest('[data-again]')) { reset(); } if (e.target.closest('[data-tempo]')) { setMode('tempo'); reset(); } });
    });
  }
  function reset() { finished = false; stop(); stopVideo(true); build(); }
  function stop() { if (seq) seq.stop(); running = false; $('[data-a="go"]', main).innerHTML = `${ico('play')} Start`; if (vstate === 'idle') keepAwake(false); }
  async function go() {
    if (running) { stop(); return; }
    if (vstate !== 'idle') stopVideo();
    finished = false; running = true; $('[data-a="go"]', main).innerHTML = `${ico('stop')} Stop`; keepAwake(true);
    if (mode === 'wait') { wi = startIdx || 0; cnt = 0; setCur(wi); pst.textContent = AE.st.on ? 'Zahraj zvýrazněný akord' : 'Bez mikrofonu: ťukni na akord vlevo nebo mezerník'; }
    else { barRes = B.bars.map(() => null); barAcc = {}; $$('.bar', main).forEach(b => b.classList.remove('g', 'y', 'r')); seq.bpm = Math.round(song.bpm * tempo); seq.gtr = $('[data-a="gtr"]', main).checked; seq.click = $('[data-a="clk"]', main).checked; seq.capo = capo(); lane.stat = { ok: 0, meh: 0, bad: 0, n: 0 }; gv.seq = seq; gv.lastT = 0; lastBar = -1; await seq.start(startIdx ? ev[startIdx].bi : 0); }
  }
  function setMode(m) { mode = m; $$('.seg [data-m]', main).forEach(b => b.classList.toggle('on', b.dataset.m === m)); sp.classList.toggle('waitm', m === 'wait'); stop(); if (vstate === 'idle') { gv.seq = null; setCur(0); } }
  function waitNext() { const e = ev[wi]; if (e) know(e.c); e.bars.forEach(bi => { const el = $(`.bar[data-b="${bi}"]`, main); el && el.classList.add('g'); }); gv.strumNow(); wi++; cnt = 0; if (wi >= ev.length) { finish(); return; } setCur(wi); }
  main.addEventListener('pointerdown', e => { if (vstate === 'rec' && e.target.closest('[data-v="tap"], .sp-l')) { e.preventDefault(); tap(); } });
  main.addEventListener('click', async e => {
    const bar = e.target.closest('.bar');
    if (bar) {
      const bi = +bar.dataset.b, idx = ev.findIndex(x => x.bars.includes(bi)); if (idx < 0) return;
      startIdx = idx; $$('.bar.sel', main).forEach(x => x.classList.remove('sel')); if (idx) bar.classList.add('sel');
      if (vstate === 'play') { const sy = getSync(), tt = sy && sy.times[idx]; if (tt != null) { yt.seekTo(Math.max(0, tt + (sy.off || 0) - 2), true); vclk.est = 0; } }
      else if (vstate === 'idle' && mode === 'wait' && running) { wi = idx; cnt = 0; setCur(idx); }
      else if (vstate === 'idle') setCur(idx);
      if (tab === 'vid' && vstate !== 'rec') renderVid();
      return;
    }
    const t = e.target.closest('button,[data-a]'); if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; $$('.tabs button', main).forEach(b => b.classList.toggle('on', b === t)); $$('.pane', main).forEach(p => p.classList.toggle('on', p.dataset.p === tab)); if (tab === 'vid') renderVid(); placeYT(); return; }
    if (t.dataset.m) { setMode(t.dataset.m); return; }
    if (t.dataset.rate) { rate = +t.dataset.rate; if (yt && ytReady) try { yt.setPlaybackRate(rate); } catch (x) {} $$('[data-rate]', main).forEach(b => b.classList.toggle('on', b === t)); return; }
    if (t.dataset.v) { if (t.dataset.v !== 'tap') vAct(t.dataset.v); return; }
    const a = t.dataset.a;
    if (a === 'go') go();
    if (a === 'paste') importSheet(song);
    if (a === 'yt') { const y = ytId($('#ytin', main).value.trim()); if (!y) { toast('Tohle nevypadá jako odkaz na YouTube'); return; } killYT(); if (song.custom) { const c = S.custom.find(x => x.id === song.id); c.yt = y; } else meta.yt = y; save(); renderVid(); }
    if (a === 'yt-rm') { stopVideo(true); killYT(); if (song.custom) { const c = S.custom.find(x => x.id === song.id); delete c.yt; } else meta.yt = ''; delete meta.sync; save(); renderVid(); }
    if (a === 'pc' && mode === 'wait' && running && !AE.st.on) waitNext();
  });
  main.addEventListener('input', e => {
    const a = e.target.dataset.a;
    if (a === 'tempo') { tempo = +e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value + ' %'; if (seq && seq.playing) { stop(); } if (seq) seq.bpm = Math.round(song.bpm * tempo); }
    if (a === 'clk' && seq) seq.click = e.target.checked;
    if (a === 'gtr' && seq) seq.gtr = e.target.checked;
    if (a === 'cap') { meta.nocap = !e.target.checked; save(); if (song.custom) reset(); else if (seq) seq.capo = capo(); }
    if (a === 'sheet') { useSheet = e.target.checked; reset(); }
    if (a === 'voff') { const sy = getSync(); if (sy) { sy.off = +e.target.value / 1000; save(); e.target.nextElementSibling.textContent = e.target.value + ' ms'; } }
  });
  const key = e => {
    if (e.code !== 'Space' || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    e.preventDefault();
    if (vstate === 'rec') tap();
    else if (mode === 'wait' && running) waitNext();
    else if (mode === 'tempo' && vstate === 'idle') go();
  };
  document.addEventListener('keydown', key);
  $('#pc', main).addEventListener('click', () => { if (vstate === 'rec') return; if (mode === 'wait' && running && !AE.st.on) waitNext(); else { AE.ensure().then(() => { AE.strum(T.voicing(ev[wi].c), 'D', AE.now() + 0.02, 0.03, capo()); gv.strumNow(); }); } });
  const ro = new ResizeObserver(() => placeYT()); ro.observe($('.sp-r', main));
  $('.pane[data-p="vid"]', main).addEventListener('scroll', placeYT, { passive: true });
  build(); setMode('wait');
  if (!sheetOf(song)) $('.tabs [data-tab="txt"]', main).classList.add('dim');
  return {
    frame: (t, dt) => {
      if (vstate === 'play' && vseq) {
        const sy = getSync(), vt = vNow() - (sy ? sy.off || 0 : 0);
        gv.draw(vt); lane.frame(vt);
        const p = vseq.pos(vt);
        if (!p.pre && !p.end) { const ch = vseq.chordAt(p.bar, p.slot), ei = ev.findIndex(x => x.bars.includes(p.bar) && x.c === ch); if (ei >= 0 && (ei !== wi || p.bar !== hiB)) { wi = ei; hiB = p.bar; setCur(ei, p.bar); } }
        else if (p.pre && wi !== 0) { wi = 0; hiB = -1; setCur(0); }
        return;
      }
      gv.draw(t);
      if (vstate === 'rec') { vNow(); drawCountdown(); return; }
      if (mode === 'tempo' && seq && seq.playing) {
        lane.frame(t);
        const p = seq.pos(t);
        if (!p.pre && !p.end) {
          const ch = seq.chordAt(p.bar, p.slot);
          if (p.bar !== lastBar) { if (lastBar >= 0 && barAcc[lastBar]) { const a = barAcc[lastBar]; barRes[lastBar] = a.n ? a.ok / a.n : null; const el = $(`.bar[data-b="${lastBar}"]`, main); if (el && barRes[lastBar] != null) el.classList.add(barRes[lastBar] >= 0.5 ? 'g' : barRes[lastBar] >= 0.25 ? 'y' : 'r'); } lastBar = p.bar; }
          const ei = ev.findIndex(x => x.bars.includes(p.bar) && x.c === ch); if (ei >= 0 && (ei !== wi || p.bar !== hiB)) { wi = ei; hiB = p.bar; setCur(ei, p.bar); gv.setChord(ch); }
          if (AE.st.on) { const j = judgeChord(ch, songChords(song), capo(), THR() - 0.06); if (!j.quiet) { const a = barAcc[p.bar] || (barAcc[p.bar] = { ok: 0, n: 0 }); a.n++; if (j.ok) a.ok++; pst.textContent = `Slyším ${cn(j.best)}`; } }
        }
        if (p.end && lastBar >= 0 && barAcc[lastBar] && barRes[lastBar] == null) { const a = barAcc[lastBar]; barRes[lastBar] = a.n ? a.ok / a.n : null; }
      }
      if (mode === 'wait' && running && AE.st.on && ev[wi]) {
        const j = judgeChord(ev[wi].c, songChords(song), capo(), THR());
        if (j.ok) cnt++; else if (!j.quiet) cnt = Math.max(0, cnt - 1);
        if (!j.quiet) { const sh = !j.ok && shapeHint(ev[wi].c, capo()); pst.innerHTML = sh ? SHAPE_MSG[sh] : esc(`Slyším ${cn(j.best)} · ${Math.round(j.sim * 100)} %`); }
        if (cnt > 6) waitNext();
      }
    },
    destroy: () => { stop(); stopVideo(true); killYT(); ro.disconnect(); gv.destroy(); document.removeEventListener('keydown', key); },
  };
}

// ====== import vlastní písně / textu ======
function importSheet(attachTo) {
  const existing = attachTo ? sheetOf(attachTo) : null;
  openSheet(`<h2>${attachTo ? 'Text k písni ' + esc(attachTo.t) : 'Přidat vlastní písničku'}</h2>
  <p class="hint">Zkopíruj text s akordy ze zpěvníku (Supermusic, Velký zpěvník…). Akordy můžou být nad textem nebo v [hranatých] závorkách.</p>
  ${attachTo ? '' : `<div class="frm"><input class="inp" id="im-t" placeholder="Název"><input class="inp" id="im-a" placeholder="Interpret"><div class="seg" id="im-o"><button data-o="cz" class="on">České</button><button data-o="int">Zahraniční</button></div></div>`}
  <textarea class="inp ta" id="im-x" placeholder="Ami                  C&#10;Text první řádky písničky…&#10;Dmi              E&#10;…">${esc(existing ? existing.text : '')}</textarea>
  <div id="im-p" class="impv"></div>
  <div class="row"><button class="btn pri" id="im-s">Uložit</button><button class="btn" data-close>Zrušit</button>${attachTo && existing ? '<button class="btn" id="im-d">Odebrat text</button>' : ''}</div>`, el => {
    let o = 'cz', res = null;
    const pv = () => {
      const x = $('#im-x', el).value; if (!x.trim()) { $('#im-p', el).innerHTML = ''; return; }
      res = T.parseSheet(x); const names = [...new Set(res.seq.map(s => T.transpose(s.name, 0, res.nota, 'cz')))];
      const cap = T.capoSuggest(names, 'cz'); const shapes = names.map(n => T.transpose(n, -cap, 'cz', 'cz'));
      const lvl = Math.max(1, ...shapes.map(n => T.chordLevel(n)));
      res.cap = cap;
      $('#im-p', el).innerHTML = names.length ? `<p>Našel jsem <b>${names.length}</b> akordů (${res.seq.length}× v textu): ${names.map(n => chip(n)).join(' ')}</p><p>Obtížnost: <b>úroveň ${lvl}</b>${cap ? ` · doporučený kapodastr: <b>${cap}. pražec</b> → hraješ ${shapes.map(n => chip(n)).join(' ')}` : ''}</p>` : '<p class="bad">Nenašel jsem žádné akordy. Zkontroluj, že jsou na samostatných řádcích nad textem.</p>';
    };
    $('#im-x', el).addEventListener('input', pv); pv();
    el.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) { o = b.dataset.o; $$('#im-o button', el).forEach(x => x.classList.toggle('on', x === b)); } });
    $('#im-s', el).onclick = () => {
      const text = $('#im-x', el).value; if (!res || !res.seq.length) { toast('V textu nejsou akordy'); return; }
      if (attachTo) {
        if (attachTo.custom) { const c = S.custom.find(x => x.id === attachTo.id); c.text = text; c.nota = res.nota; }
        else songMeta(attachTo.id).sheet = { text, nota: res.nota };
        save(); closeSheet(); route(); return;
      }
      const id = 'v' + Date.now().toString(36);
      S.custom.push({ id, t: $('#im-t', el).value.trim() || 'Moje písnička', a: $('#im-a', el).value.trim(), o, text, nota: res.nota, cap: res.cap, tr: 0, bpm: 90, p: 'folk' });
      save(); closeSheet(); location.hash = '#pisen-' + id;
    };
    const d = $('#im-d', el); if (d) d.onclick = () => { delete songMeta(attachTo.id).sheet; save(); closeSheet(); route(); };
  });
}

// ====== AKORDY ======
function viewChords(main) {
  const groups = {};
  Object.keys(T.LIB).forEach(k => { const [pc, rest] = k.split(':'); const [q, vv] = rest.split('@'); const name = T.display({ root: +pc, q }, 'cz') + (vv ? '@' + vv : ''); if (vv) return; const v = T.voicing(name); (groups[v.lvl] = groups[v.lvl] || []).push(name); });
  groups[5] = (groups[5] || []).concat(['F@1']);
  main.innerHTML = `<div class="page"><header class="vh"><h1>Akordy</h1><p>Ťukni na akord: uvidíš, kam dát prsty, uslyšíš ho a appka zkontroluje, jestli zní čistě – i struna po struně. Zelené umíš.</p></header>
  ${[1, 2, 3, 4, 5].map(l => `<section><h2><span class="lv l${l}">${l}</span> ${LVLN[l]}</h2><div class="cgrid">${(groups[l] || []).map(n => `<a class="ccard ${knows(n) ? 'kn' : ''}" href="#akord-${encodeURIComponent(n)}"><b>${esc(cn(n))}${n.includes('@') ? ' <small>barré</small>' : ''}</b>${diagram(n)}</a>`).join('')}</div></section>`).join('')}</div>`;
  return {};
}
function viewChord(main, name) {
  if (!T.parse(name)) { location.hash = '#akordy'; return {}; }
  document.body.classList.add('focus');
  const using = allSongs().filter(s => songChords(s).some(c => sameChord(c, name)));
  main.innerHTML = `<div class="lp"><header class="ph"><a class="ib" href="#akordy" aria-label="Zpět na akordy">${ico('back')}</a><div class="pt"><small>Úroveň ${T.chordLevel(name)}</small><h2>Akord ${esc(cn(name))}</h2></div></header><div class="stage">${micNote()}${trainerHTML(name)}
  ${using.length ? `<div class="lsongs"><small>Písně s tímto akordem</small>${using.map(s => `<a class="pill" href="#pisen-${esc(s.id)}"><span class="flag ${s.o}">${s.o === 'cz' ? 'CZ' : 'INT'}</span>${esc(s.t)}</a>`).join('')}</div>` : ''}
  <div class="row"><button class="btn" id="mk">${knows(name) ? 'Umím ✓' : 'Označit jako zvládnutý'}</button></div></div></div>`;
  bindMic(main);
  const tr = new Trainer($('.ct', main), name, () => { $('#mk', main).textContent = 'Umím ✓'; });
  $('#mk', main).onclick = () => { know(name); $('#mk', main).textContent = 'Umím ✓'; };
  return { frame: (t, dt) => tr.frame(t, dt), destroy: () => tr.destroy() };
}

// ====== RYTMUS ======
function viewRhythm(main) {
  let pk = 'folk', chords = (T.N === 4 ? ['C', 'Ami', 'F', 'G'] : ['G', 'Emi', 'C', 'D']).filter((c, i) => i < 2 || knows(c)), blk = null;
  const pool = ['Emi','Ami','D6/9','E7','G','C','D','A','E','Dmi','A7','D7','G7','H7','F','Fmaj7','Hmi'];
  const draw = () => {
    if (blk && blk.destroy) blk.destroy();
    main.innerHTML = `<div class="page rp"><header class="vh"><h1>Rytmus</h1><p>Vyber rytmus a akordy. Trsátko ukazuje kyvadlo pravé ruky, mikrofon hodnotí načasování úderů.</p></header>
    <div class="filters"><div class="seg wrap">${Object.entries(PAT).map(([k, p]) => `<button data-p="${k}" class="${k === pk ? 'on' : ''}">${esc(p.n)}</button>`).join('')}</div></div>
    <div class="filters"><span class="lbl">Akordy:</span><div class="seg wrap">${pool.map(c => `<button data-c="${esc(c)}" class="${chords.includes(c) ? 'on' : ''}">${esc(cn(c))}</button>`).join('')}</div></div>
    <div id="rb"></div><p class="fine">Na TV přes AirPlay může být obraz i zvuk zpožděný – v Nastavení si ho zkalibruj.</p></div>`;
    blk = strumBlock($('#rb', main), { pat: PAT[pk], chords: chords.length ? chords : [demoChord()], bpm: PAT[pk].sub === 3 ? 56 : 80, h: PAT[pk].n });
  };
  draw();
  main.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { pk = b.dataset.p; draw(); }
    else if (b.dataset.c) { const c = b.dataset.c; chords = chords.includes(c) ? chords.filter(x => x !== c) : chords.concat(c).slice(-4); draw(); }
  });
  return { frame: (t, dt) => blk && blk.frame && blk.frame(t, dt), destroy: () => blk && blk.destroy && blk.destroy() };
}

// ====== LADIČKA ======
let tunerMode = 'guide';
function viewTuner(main) {
  let obj = null;
  const draw = () => {
    main.innerHTML = `<div class="page tp"><header class="vh row2"><div><h1>Ladička</h1><p>${tunerMode === 'guide' ? 'Průvodce tě provede strunu po struně: ukáže kolík, směr otáčení a hlídá, jestli točíš správně.' : 'Volné ladění: brnkni libovolnou strunu, appka ji pozná.'}</p></div>
    <div class="seg"><button data-tm="guide" class="${tunerMode === 'guide' ? 'on' : ''}">Průvodce</button><button data-tm="free" class="${tunerMode === 'free' ? 'on' : ''}">Volné ladění</button></div></header>${micNote()}<div id="tbody"></div></div>`;
    bindMic(main);
    if (tunerMode === 'guide') { $('#tbody', main).innerHTML = '<div class="tgw"></div>'; obj = new TuneGuide($('.tgw', main)); }
    else { $('#tbody', main).innerHTML = tunerHTML(); obj = new Tuner($('.tuner', main), () => toast('Všech 6 strun naladěno!')); }
  };
  main.addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (b && b.dataset.tm !== tunerMode) { tunerMode = b.dataset.tm; draw(); } });
  draw();
  return { frame: (t, dt) => obj && obj.frame(t, dt) };
}

// ====== TEST S KYTAROU (průvodce pro sběr dat) ======
// Na šířku: návod vlevo, kytara a ovládání vpravo (na výšku se nic nemění – .sb-l/.sb-r jsou display:contents)
function splitBox(box) {
  const kids = [...box.children]; if (kids.length < 3) return;
  const L = document.createElement('div'), R = document.createElement('div'); L.className = 'sb-l'; R.className = 'sb-r';
  kids.forEach(k => (k.matches('.sh, .tins, .vcap') ? L : R).appendChild(k));
  box.append(L, R); box.classList.add('split');
}
// Popisek k obrázku hmatníku: jak ho číst a jak držet levou ruku
const viewCap = () => `<details class="vcap"><summary>${ico('les')} Jak to číst a jak držet ruku</summary><ul>
<li>Obrázek ukazuje krk tak, jak ho vidíš, když se <b>podíváš dolů na ${T.N === 4 ? 'ukulele' : 'kytaru'}</b>: <b>hlava s kolíky vlevo</b>, tělo vpravo, ${T.N === 4 ? '<b>struna G nahoře</b> (nejblíž obličeji), A dole' : '<b>nejtlustší struna nahoře</b> (nejblíž obličeji), nejtenčí dole'}.</li>
<li><b>Palec</b> je vzadu za krkem, zhruba proti prostředníčku. Ostatní prsty jdou <b>zespodu</b> (od podlahy) a na struny dosedají <b>špičkami</b>, kolmo – ať se nedotýkají sousedních strun.</li>
<li>Políčka se počítají <b>od hlavy</b>. Prst dej do políčka <b>blíž ke kovovému pražci</b> směrem k tělu, pak stačí menší síla.</li></ul></details>`;
const demoChord = () => (T.N === 4 ? 'G' : 'Emi');
// Co je špatně, když místo tónu na struně s / pražci f slyším midi m
function noteHint(m, s, f) {
  const r = Math.round(m), pn = x => esc(T.pcName(x, S.set.nota)), on = r - T.OPEN[s];
  if (f && on === 0) return 'Zní prázdná struna – prst ji nepřitlačil. Zmáčkni ji pořádně <b>špičkou</b> prstu.';
  if (f && on > f + 2 && on <= 20) return `To vypadá na <b>${on}. políčko</b> – moc u těla. Políčka se počítají <b>od hlavy ${T.inst.g}</b> (od kolíků): 1. políčko je hned za bílým pražcem u hlavy.`;
  if (!f && on > 0 && on <= 12) return `${T.N - s}. struna zní výš – asi se jí dotýká prst levé ruky. Ruku dej úplně pryč.`;
  const k = T.OPEN.findIndex((o, i) => i !== s && o + f === r);
  if (k >= 0) return f ? `To je ${f}. políčko, ale na <b>${T.N - k}. struně</b> (${T.inst.where[k]}). Chci ${T.N - s}. strunu – ${T.inst.where[s]}.` : `Zní ${T.N - k}. struna (${T.inst.where[k]}). Brnkni ${T.N - s}. – ${T.inst.where[s]}.`;
  return `Slyším ${pn(r)} – chci ${pn(T.OPEN[s] + f)}. ${f ? 'Zmáčkni víc, blízko kovového pražce.' : `Brnkni ${T.N - s}. strunu.`}`;
}
function viewTest(main) {
  document.body.classList.add('focus');
  const STEPS = T.N === 4 ? [
    { id: 'intro', h: 'Test s ukulele', b: '<p>Projdeme spolu <b>7 krátkých kroků, asi 5 minut</b>. Nemusíš nic umět – u každého kroku ti ukážu, co přesně udělat.</p><p>Appka si přitom nahraje zvuk a zapíše, co slyšela. Na konci vznikne soubor, který pošleš do chatu, a já podle něj doladím poslech pro tvoje ukulele.</p><ul><li>Vypni televizi a hudbu, ať je ticho.</li><li>Polož telefon 20–50 cm od ukulele.</li><li>Ukulele drž tak, jak ti je pohodlné – struna G nahoře, A dole.</li></ul>' },
    { id: 'tune', h: '1. Nalaď ukulele', b: 'Ladička tě provede strunu po struně a ukáže, kterým kolíkem a kam točit. Když budou všechny zelené (nebo to nepůjde), dej <b>Další</b>.' },
    { id: 'open', h: '2. Prázdné struny', seq: [[0, 0], [1, 0], [2, 0], [3, 0]], b: 'Levou rukou se strun <b>nedotýkej</b>. Brnkni vždycky jen tu strunu, která svítí – začneme horní G. Appka sama přeskočí na další.' },
    { id: 'note', h: '3. První tón', seq: [[3, 3]], b: 'Polož <b class="f3">prsteníček</b> na <b>spodní strunu A</b> do <b>3. políčka</b>. Políčka se počítají <b>od hlavy s kolíky</b>: 1. políčko je hned za bílým pražcem u hlavy, ne u těla. Prst dej blíž ke kovovému pražci, zmáčkni pořádně a brnkni jen tuhle strunu.' },
    { id: 'c1', chord: 'C', h: '4. Akord C', b: 'Akord = víc tónů najednou. Nech <b class="f3">prsteníček (3)</b> ve <b>3. políčku spodní struny A</b> – přesně na tečce. Pak dej <b>Nahrát</b> a 4× pomalu přejeď ukazováčkem přes <b>všechny</b> struny shora dolů.' },
    { id: 'c2', chord: 'Ami', h: '5. Akord Ami', b: 'Polož <b class="f2">prostředníček (2)</b> do <b>2. políčka</b> na <b>horní strunu G</b>. Pozor, ať to nemáš zrcadlově: struna G je nahoře, nejblíž obličeji. Pak <b>Nahrát</b> a 4× brnkni přes všechny struny.' },
    { id: 'free', h: '6. Bez prstů', b: 'Pusť levou ruku úplně ze strun. Dej <b>Nahrát</b> a 4× přejeď přes všechny prázdné struny. Tím zjistím, jestli si appka nevymýšlí akordy, které nehraješ.' },
    { id: 'rhy', h: '7. Do rytmu', b: 'Dej <b>Nahrát</b> – zapne se metronom. Na <b>každé cvaknutí</b> brnkni jednou dolů přes struny (prst klidně nech na C). Vydrž asi 10 úderů.' },
    { id: 'done', h: 'Hotovo – pošli mi to', b: '' },
  ] : [
    { id: 'intro', h: 'Test s kytarou', b: '<p>Projdeme spolu <b>7 krátkých kroků, asi 5 minut</b>. Nemusíš nic umět – u každého kroku ti ukážu, co přesně udělat.</p><p>Appka si přitom nahraje zvuk a zapíše, co slyšela. Na konci vznikne soubor, který pošleš do chatu, a já podle něj doladím poslech pro tvou kytaru.</p><ul><li>Vypni televizi a hudbu, ať je ticho.</li><li>Polož telefon 30–80 cm od kytary.</li><li>Kytaru drž tak, jak ti je pohodlné – tenká struna dole, tlustá nahoře.</li></ul>' },
    { id: 'tune', h: '1. Nalaď kytaru', b: 'Ladička tě provede strunu po struně a ukáže, kterým kolíkem a kam točit. Když budou všechny zelené (nebo to nepůjde), dej <b>Další</b>.' },
    { id: 'open', h: '2. Prázdné struny', seq: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]], b: 'Levou rukou se strun <b>nedotýkej</b>. Brnkni vždycky jen tu strunu, která svítí – začneme nejtlustší nahoře. Appka sama přeskočí na další.' },
    { id: 'note', h: '3. První tón', seq: [[5, 3]], b: 'Polož <b class="f3">prsteníček</b> na <b>nejtenčí strunu (dole)</b> do <b>3. políčka</b>. Políčka se počítají <b>od hlavy kytary s kolíky</b>: 1. políčko je hned za bílým pražcem u hlavy, ne u těla. Prst dej blíž ke kovovému pražci, zmáčkni pořádně a brnkni jen tuhle strunu.' },
    { id: 'emi', chord: 'Emi', h: '4. Akord Emi', b: 'Akord = víc tónů najednou. Polož <b class="f2">prostředníček (2)</b> a <b class="f3">prsteníček (3)</b> do <b>2. políčka</b> na <b>A a D</b> – druhou a třetí strunu od té nejtlustší. Pozor, ať to nemáš zrcadlově: nejtlustší struna je nahoře, nejblíž obličeji. Pak dej <b>Nahrát</b> a 4× pomalu přejeď palcem nebo trsátkem přes <b>všechny</b> struny shora dolů.' },
    { id: 'ami', chord: 'Ami', h: '5. Akord Ami', b: 'Tři prsty podle obrázku: <b class="f1">ukazováček (1)</b> na H (druhá odspodu) do 1. políčka, <b class="f2">prostředníček (2)</b> na D a <b class="f3">prsteníček (3)</b> na G do 2. políčka. Nejtlustší strunu nahoře (červený ×) <b>vynech</b> – brnkej od druhé struny dolů. Pak <b>Nahrát</b> a 4× brnkni.' },
    { id: 'free', h: '6. Bez prstů', b: 'Pusť levou ruku úplně ze strun. Dej <b>Nahrát</b> a 4× přejeď přes všechny prázdné struny. Tím zjistím, jestli si appka nevymýšlí akordy, které nehraješ.' },
    { id: 'rhy', h: '7. Do rytmu', b: 'Dej <b>Nahrát</b> – zapne se metronom. Na <b>každé cvaknutí</b> brnkni jednou dolů přes struny (prsty klidně nech na Emi). Vydrž asi 10 úderů.' },
    { id: 'done', h: 'Hotovo – pošli mi to', b: '' },
  ];
  const res = {}; let si = 0, cur = null, rec = null, recMime = '', recW0 = 0, recGen = -1; const segP = [];
  main.innerHTML = `<div class="lp"><header class="ph"><a class="ib" href="#lekce" aria-label="Zavřít test">${ico('back')}</a><div class="pt"><small>Pomoz doladit appku</small><h2>Test s ${T.inst.s}</h2></div><div class="sdots">${STEPS.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div></header>
  <div class="stage" id="tstage"></div><footer class="pf"><button class="btn" id="tprev">${ico('back')} Zpět</button><span class="pfs" id="tpfs"></span><button class="btn pri" id="tnext">Začít</button></footer></div>`;
  const stage = $('#tstage', main);
  const rel = () => +((performance.now() - recW0) / 1000).toFixed(2);
  const row = target => { const s = AE.st, r = { t: rel(), rms: +s.rms.toFixed(4) }; if (s.pitch) { r.m = +s.pitch.midi.toFixed(2); r.cf = +s.pitch.conf.toFixed(2); } if (target) { const j = judgeChord(target, [], 0, THR()); if (!j.quiet) { r.best = j.best; r.bs = +j.bs.toFixed(3); r.ts = +j.sim.toFixed(3); r.ok = j.ok ? 1 : 0; if (!j.ok) { const sh = shapeHint(target); if (sh) r.sh = sh; } } } return r; };
  function startRec() {
    if (!recW0) recW0 = performance.now();
    try { if (window.MediaRecorder && AE.stream && !rec) { recMime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', ''].find(m => !m || MediaRecorder.isTypeSupported(m)); const r = new MediaRecorder(AE.stream, recMime ? { mimeType: recMime } : undefined), ch = []; r.ondataavailable = e => e.data.size && ch.push(e.data); r._ch = ch; r.start(1000); rec = r; recGen = AE.gen; if (segP.length) (res.segs = res.segs || []).push(rel()); } } catch (e) { rec = null; }
  }
  // uzavře aktuální úsek nahrávky (po zhasnutí displeje se mikrofon zapíná znovu → nový úsek)
  function closeRec() {
    const r = rec; rec = null; if (!r) return;
    segP.push(new Promise(ok => { const mk = () => ok(r._ch.length ? new Blob(r._ch, { type: r.mimeType || recMime || 'audio/webm' }) : null); if (r.state === 'inactive') mk(); else { r.onstop = mk; try { r.stop(); } catch (e) { mk(); } } }));
  }
  function show(i) {
    if (cur && cur.destroy) cur.destroy();
    si = i; const st = STEPS[i];
    $$('.sdots i', main).forEach((d, k) => { d.className = k < i ? 'd' : k === i ? 'c' : ''; });
    $('#tprev', main).disabled = i === 0 || i === STEPS.length - 1;
    $('#tnext', main).innerHTML = i === 0 ? 'Začít' : i === STEPS.length - 1 ? 'Zavřít' : 'Další';
    $('#tpfs', main).textContent = i && i < STEPS.length - 1 ? `${i} / ${STEPS.length - 2}` : '';
    const box = document.createElement('div'); box.className = 'stepbox'; stage.replaceChildren(box); stage.scrollTop = 0;
    cur = step(box, st) || {}; splitBox(box);
  }
  function step(el, st) {
    const head = `<div class="sh"><h3>${esc(st.h)}</h3></div><div class="tins">${st.b}</div>`;
    if (st.id === 'intro') { el.innerHTML = head; return {}; }
    if (st.id === 'tune') {
      el.innerHTML = head + '<div class="tgw"></div>';
      const tg = new TuneGuide($('.tgw', el)); const log = [], t0 = rel(); let k = 0;
      return { frame: (t, dt) => { tg.frame(t, dt); if ((k++ & 1) && AE.st.pitch) log.push(row()); }, destroy: () => { res.tune = { t0, t1: rel(), tuned: [...tg.ok].map(i => T.N - i), log: log.slice(-400) }; } };
    }
    if (st.id === 'open' || st.id === 'note') {
      const seq = st.seq;
      el.innerHTML = head + `${st.id === 'note' ? viewCap() : ''}<div class="gvw tall"><canvas class="gv"></canvas></div><div class="ct-st big" id="tst">Brnkni svítící strunu</div><div class="row"><button class="btn" data-a="hear">${ico('ear')} Jak to má znít</button><button class="btn" data-a="skip">Nejde to – přeskočit</button></div>`;
      const gv = new GV($('.gv', el), { pick: false }); let k = 0, cnt = 0, wrong = 0; const out = [], log = [], t0 = rel(); let ts = AE.now();
      const set = () => {
        if (k >= seq.length) { gv.notes = null; gv.marks = Array(T.N).fill(null); $('#tst', el).innerHTML = '<b>Výborně!</b> Dej Další.'; $('#tst', el).className = 'ct-st ok big'; AE.chime(); return; }
        const [s, f] = seq[k]; gv.notes = [{ s, f, fi: f ? 3 : 0, st: 'target' }]; gv.marks = Array(T.N).fill(null); gv.marks[s] = 'cur'; ts = AE.now();
        $('#tst', el).textContent = f ? `Prsteníček na ${f}. políčko struny ${strName(s)} (${T.inst.where[s]}) – a brnkni ji` : `Brnkni ${T.N - s}. strunu (${T.inst.where[s]})`; $('#tst', el).className = 'ct-st big';
      };
      el.addEventListener('click', async e => { const a = e.target.closest('[data-a]'); if (!a || k >= seq.length) return; const [s, f] = seq[k];
        if (a.dataset.a === 'hear') { await AE.ensure(); AE.pluck(T.OPEN[s] + f, AE.now() + 0.02, 0.6); gv.excite(s, 1); }
        if (a.dataset.a === 'skip') { out.push({ s: T.N - s, f, skipped: true, after: +(AE.now() - ts).toFixed(1) }); k++; set(); } });
      set();
      return {
        frame: t => {
          gv.draw(t); if (k >= seq.length) return;
          const p = AE.st.pitch, [s, f] = seq[k], target = T.OPEN[s] + f; if (AE.st.active) log.push(row());
          if (p && p.conf > 0.75) { let d = p.midi - target; if (Math.abs(d - 12) < 0.5) d -= 12; if (Math.abs(d) < (f ? 0.5 : 1.4)) { cnt++; wrong = 0; if (cnt > 3) { out.push({ s: T.N - s, f, midi: +p.midi.toFixed(2), cents: Math.round(d * 100), after: +(AE.now() - ts).toFixed(1) }); gv.excite(s, 1); k++; cnt = 0; set(); } } else { wrong++; cnt = 0; if (wrong > 12) $('#tst', el).innerHTML = noteHint(p.midi, s, f); } }
        },
        destroy: () => { gv.destroy(); res[st.id] = { t0, t1: rel(), got: out, log: log.slice(-500) }; },
      };
    }
    if (st.chord || st.id === 'free') {
      const ch = st.chord;
      el.innerHTML = head + `<div class="gvw tall"><canvas class="gv"></canvas></div>${ch ? viewCap() : ''}<div class="row"><button class="btn pri lg" data-a="rec">${ico('mic')} Nahrát</button>${ch ? `<button class="btn" data-a="hear">${ico('ear')} Jak to má znít</button>` : ''}</div><div class="ct-st big" id="tst">${ch ? 'Nejdřív polož prsty podle obrázku, pak Nahrát.' : 'Ruku pryč ze strun, pak Nahrát.'}</div>`;
      const gv = new GV($('.gv', el), { pick: false }); gv.listen = true; gv.setChord(ch || demoChord()); if (!ch) { gv.v = { fr: Array(T.N).fill(0), fi: Array(T.N).fill(0), root: T.OPEN[0] % 12 }; }
      let capturing = false, log = [], t0 = 0;
      el.addEventListener('click', async e => {
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'hear') { await AE.ensure(); AE.strum(T.voicing(ch), 'D', AE.now() + 0.02, 0.03); gv.strumNow(); }
        if (a.dataset.a === 'rec' && !capturing) {
          a.disabled = true; const tst = $('#tst', el);
          for (let n = 3; n > 0; n--) { tst.textContent = `Připrav se… ${n}`; tst.className = 'ct-st big'; await new Promise(r => setTimeout(r, 700)); }
          capturing = true; log = []; t0 = rel(); const on0 = AE.st.onsetN;
          tst.textContent = 'Teď brnkej – 4× pomalu přes struny';
          await new Promise(r => setTimeout(r, 7000)); capturing = false;
          const jd = log.filter(x => x.best), okN = jd.filter(x => x.ok).length, cntB = {}; jd.forEach(x => cntB[x.best] = (cntB[x.best] || 0) + 1);
          const top = Object.entries(cntB).sort((x, y) => y[1] - x[1]).slice(0, 3);
          res[st.id] = { t0, t1: rel(), target: ch || null, judged: jd.length, ok: okN, onsets: AE.st.onsetN - on0, best: top, log };
          if (!jd.length) { tst.innerHTML = 'Skoro nic jsem neslyšel. Brnkni silněji nebo dej telefon blíž – a zkus <b>Nahrát</b> znovu.'; tst.className = 'ct-st bad big'; }
          else if (ch) { const pct = Math.round(okN / jd.length * 100), shc = {}; jd.forEach(x => x.sh && (shc[x.sh] = (shc[x.sh] || 0) + 1)); const shTop = Object.entries(shc).sort((x, y) => y[1] - x[1])[0]; tst.innerHTML = pct >= 50 ? `Slyšel jsem <b>${esc(cn(ch))}</b> (${pct} %). Super – dej Další.` : shTop && shTop[1] > jd.length * 0.25 ? `${SHAPE_MSG[shTop[0]]} Oprav to a dej <b>Nahrát znovu</b>.` : `Slyšel jsem spíš ${top.map(([c]) => esc(cn(c))).join(', ')}. Nevadí, to je přesně to, co potřebuju vědět. Můžeš zkusit znovu, nebo dej Další.`; tst.className = 'ct-st big ' + (pct >= 50 ? 'ok' : ''); if (pct >= 50) know(ch); }
          else { tst.innerHTML = `Zaznamenáno (appka si myslela: ${top.map(([c, n]) => esc(cn(c))).join(', ')}). Dej Další.`; tst.className = 'ct-st big ok'; }
          a.disabled = false; a.innerHTML = `${ico('mic')} Nahrát znovu`;
        }
      });
      return { frame: t => { gv.draw(t); if (capturing) log.push(row(ch || demoChord())); }, destroy: () => gv.destroy() };
    }
    if (st.id === 'rhy') {
      el.innerHTML = head + `<div class="gvw tall"><canvas class="gv"></canvas></div>${laneHTML(PAT.down4)}<div class="row"><button class="btn pri lg" data-a="rec">${ico('mic')} Nahrát</button></div><div class="ct-st big" id="tst">Dej Nahrát a brnkej s cvaknutím.</div>`;
      const rc = T.N === 4 ? 'C' : 'Emi', seq = new Seq({ bpm: 70, pat: PAT.down4, bars: [[rc]], loop: true, gtr: false, click: true });
      const gv = new GV($('.gv', el)); gv.seq = seq; gv.setChord(rc); gv.listen = true; const lane = new Lane($('.lane', el), seq);
      let capturing = false, offs = [], ons = [], lastOn = AE.st.onsetN, t0 = 0, log = [];
      el.addEventListener('click', async e => {
        const a = e.target.closest('[data-a="rec"]'); if (!a || capturing) return;
        a.disabled = true; offs = []; ons = []; log = []; capturing = true; t0 = rel(); lastOn = AE.st.onsetN; lane.stat = { ok: 0, meh: 0, bad: 0, n: 0 }; await seq.start();
        $('#tst', el).textContent = 'Brnkni na každé cvaknutí…';
        await new Promise(r => setTimeout(r, 12000)); seq.stop(); capturing = false;
        // tempo, kterým opravdu brnkal (medián rozestupů mezi údery kolem jedné doby)
        const beat = 60 / 70, gaps = ons.slice(1).map((x, i) => x - ons[i]).filter(g => g > beat * 0.6 && g < beat * 1.5).sort((x, y) => x - y);
        const played = gaps.length >= 3 ? Math.round(60 / gaps[gaps.length >> 1]) : null;
        res.rhy = { t0, t1: rel(), bpm: 70, played, offsMs: offs, acc: +lane.acc().toFixed(2), log };
        const tempoMsg = played && played > 70 * 1.08 ? ` Brnkáš ale rychleji (asi ${played} za minutu místo 70) – zpomal a čekej na cvaknutí.` : played && played < 70 * 0.92 ? ` Brnkáš ale pomaleji (asi ${played} místo 70) – trochu zrychli.` : '';
        $('#tst', el).innerHTML = offs.length ? `Zaznamenal jsem ${offs.length} úderů.${tempoMsg} Dej Další.` : 'Nezachytil jsem žádný úder – brnkni silněji a zkus znovu.'; $('#tst', el).className = 'ct-st big ' + (offs.length ? 'ok' : 'bad');
        a.disabled = false; a.innerHTML = `${ico('mic')} Nahrát znovu`;
      });
      return {
        frame: t => { gv.draw(t); lane.frame(t); if (capturing) { if (AE.st.onsetN !== lastOn) { lastOn = AE.st.onsetN; ons.push(AE.st.onset); const k = Math.round((AE.st.onset - seq.t0) / seq.sd); offs.push(Math.round((AE.st.onset - (seq.t0 + k * seq.sd)) * 1000)); } if (AE.st.active) log.push(row()); } },
        destroy: () => { seq.stop(); gv.destroy(); },
      };
    }
    if (st.id === 'done') {
      el.innerHTML = `<div class="sh"><h3>Hotovo – díky!</h3></div><div class="tins"><p>Teď mi pošli výsledky. <b>Ulož si soubory</b> (nahrávku a záznam) a v chatu s Claude je přilož přes <b>+ → Soubor</b>. Napiš k tomu klidně, co ti přišlo divné.</p></div><div id="tout"><p class="hint">Chystám soubory…</p></div>`;
      (async () => {
        closeRec(); const blobs = (await Promise.all(segP)).filter(b => b && b.size);
        const rep = { app: 'Brnk', kind: 'test', build: BUILD, when: new Date().toISOString(), ua: navigator.userAgent, sr: AE.ctx && AE.ctx.sampleRate, set: { sens: S.set.sens, lat: S.set.lat, gate: AE.P.gate, thr: THR(), tun: S.set.tun || 'std', head: S.set.head || null, inst: T.inst.id }, steps: res };
        const txt = JSON.stringify(rep), stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-'), nm = 'brnk-test-' + (T.N === 4 ? 'ukulele-' : '') + stamp;
        const files = [new File([txt], nm + '.json', { type: 'application/json' })];
        blobs.forEach((b, i) => files.push(new File([b], nm + (blobs.length > 1 ? '-' + (i + 1) : '') + (/mp4/.test(b.type) ? '.m4a' : '.webm'), { type: b.type })));
        const canShare = navigator.canShare && navigator.canShare({ files });
        const sum = STEPS.filter(x => x.chord || x.id === 'free').map(x => x.id).filter(k => res[k]).map(k => `${k === 'free' ? 'Bez prstů' : cn(res[k].target)}: ${res[k].judged ? Math.round(res[k].ok / res[k].judged * 100) + ' % čistě' : 'nic neslyšel'}`).join(' · ');
        $('#tout', el).innerHTML = `${sum ? `<p class="hint">${esc(sum)}</p>` : ''}<div class="row">${canShare ? '<button class="btn pri lg" id="tsh">Uložit / sdílet soubory</button>' : ''}${files.map((f, i) => `<a class="btn" id="tf${i}" download="${esc(f.name)}">Stáhnout ${f.name.endsWith('.json') ? 'záznam' : 'nahrávku' + (blobs.length > 1 ? ' ' + i : '')}</a>`).join('')}<button class="btn" id="tcp">Kopírovat záznam</button></div><p class="hint">Na iPhonu: „Uložit / sdílet“ → <b>Uložit do souborů</b>. Pak v Claude: <b>+ → Soubor</b> a vybrat všechny.</p>`;
        files.forEach((f, i) => { $('#tf' + i, el).href = URL.createObjectURL(f); });
        if (canShare) $('#tsh', el).onclick = () => navigator.share({ files, title: `Brnk – test s ${T.inst.s}` }).catch(() => {});
        $('#tcp', el).onclick = () => navigator.clipboard.writeText(txt).then(() => toast('Záznam zkopírován')).catch(() => toast('Kopírování se nepovedlo'));
        S.testDone = Date.now(); save();
      })();
      return {};
    }
    return {};
  }
  $('#tprev', main).onclick = () => si > 0 && show(si - 1);
  $('#tnext', main).onclick = async () => {
    if (si === 0) { if (!(await needMic())) return; startRec(); }
    if (si === STEPS.length - 1) { location.hash = '#lekce'; return; }
    show(si + 1);
  };
  show(0);
  return { frame: (t, dt) => { if (rec && AE.gen !== recGen && AE.stream) { closeRec(); startRec(); } cur && cur.frame && cur.frame(t, dt); }, destroy: () => { cur && cur.destroy && cur.destroy(); try { rec && rec.state !== 'inactive' && rec.stop(); } catch (e) {} } };
}

// ====== modální okno ======
function openSheet(html, bind) {
  const sh = $('#sheet');
  sh.innerHTML = `<div class="sh-bg" data-close></div><div class="sh-box" role="dialog" aria-modal="true"><button class="ib sh-x" data-close aria-label="Zavřít">${ico('x')}</button>${html}</div>`;
  sh.hidden = false; requestAnimationFrame(() => sh.classList.add('on'));
  sh.onclick = e => { if (e.target.closest('[data-close]')) setTimeout(closeSheet, 0); };
  bind && bind($('.sh-box', sh));
}
function closeSheet() { const sh = $('#sheet'); sh.classList.remove('on'); sh.hidden = true; sh.innerHTML = ''; }

function micHelp() {
  openSheet(`<h2>Jak povolit mikrofon</h2><ol class="steps">
  <li>Ťukni v appce na <b>Mikrofon</b>. Safari se zeptá na přístup – dej <b>Povolit</b>.</li>
  <li>Nezeptá se, nebo jsi dal Zakázat? V Safari ťukni na <b>Aa</b> vlevo v adresním řádku → <b>Nastavení pro webový server</b> → <b>Mikrofon</b> → <b>Povolit</b>. Pak stránku obnov.</li>
  <li>Pořád nic? V <b>Nastavení iPhonu → Safari → Mikrofon</b> zvol Zeptat se nebo Povolit.</li>
  <li>Spouštíš appku z plochy? Povolení se tam vyžádá zvlášť – při prvním ťuknutí na Mikrofon dej Povolit.</li></ol>
  <p class="hint">Kytaru appka slyší nejlíp, když telefon leží 30–80 cm od ozvučného otvoru a nic jiného v místnosti nehraje.</p>`);
}
async function diagnostics() {
  const pool = ['G','C','D','Emi','Ami','E','A','Dmi','F','E7','A7','D7','G7','H7','D6/9'];
  openSheet(`<h2>Diagnostika poslechu</h2><p class="hint">Nahraje 8 sekund toho, co slyší mikrofon, a zapíše, co appka poznala. Oba soubory mi pak pošli do chatu – podle nich doladím rozpoznávání pro tvůj nástroj a místnost.</p>
  <div class="row"><span class="lbl">Co zahraješ:</span><select class="inp sel" id="dg-t">${pool.map(c => `<option value="${esc(c)}">Akord ${esc(cn(c))}</option>`).join('')}<option value="_str">Prázdné struny 6 → 1</option><option value="_rhy">Údery dolů na metronom</option></select></div>
  <div class="dgm"><span>Hlasitost <i class="vu"><b id="dg-l"></b></i></span><span>Tón <b id="dg-p">–</b></span><span>Akord <b id="dg-c">–</b></span><span>Údery <b id="dg-o">0</b></span></div>
  <div class="row"><button class="btn pri" id="dg-go">${ico('mic')} Nahrát 8 s</button><span class="hint" id="dg-s">Zahraj, až uvidíš odpočet.</span></div><div id="dg-out"></div>`, el => {
    let live = null;
    const tick = () => { const st = AE.st; $('#dg-l', el) && ($('#dg-l', el).style.width = Math.min(100, st.rms * 1800) + '%'); if (st.pitch && st.pitch.conf > 0.8) $('#dg-p', el).textContent = T.pcName(Math.round(st.pitch.midi), S.set.nota) + (Math.round(st.pitch.midi / 12) - 1) + ' ' + ((st.pitch.midi - Math.round(st.pitch.midi)) * 100 >= 0 ? '+' : '') + Math.round((st.pitch.midi - Math.round(st.pitch.midi)) * 100) + ' c'; const tg = $('#dg-t', el).value; if (!tg.startsWith('_')) { const j = judgeChord(tg, [], 0, THR()); if (!j.quiet) $('#dg-c', el).textContent = `${cn(j.best)} (${Math.round(j.bs * 100)} %)`; } };
    live = setInterval(tick, 80);
    const obs = new MutationObserver(() => { if (!document.body.contains(el)) { clearInterval(live); obs.disconnect(); } }); obs.observe(document.body, { childList: true, subtree: true });
    $('#dg-go', el).onclick = async () => {
      if (!(await needMic())) return;
      const target = $('#dg-t', el).value, go = $('#dg-go', el), st = $('#dg-s', el); go.disabled = true;
      for (let k = 3; k > 0; k--) { st.textContent = `Za ${k}…`; await new Promise(r => setTimeout(r, 700)); }
      let rec = null, chunks = [], mime = '';
      try { if (window.MediaRecorder && AE.stream) { mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', ''].find(m => !m || MediaRecorder.isTypeSupported(m)); rec = new MediaRecorder(AE.stream, mime ? { mimeType: mime } : undefined); rec.ondataavailable = e => e.data.size && chunks.push(e.data); rec.start(); } } catch (e) { rec = null; }
      let seq = null; if (target === '_rhy') { seq = new Seq({ bpm: 80, pat: PAT.down4, bars: [['Emi']], loop: true, gtr: false, click: true, countIn: false }); await seq.start(); }
      const log = [], t0 = AE.now(), on0 = AE.st.onsetN, offs = []; let lastOn = on0;
      st.textContent = 'Hraj…';
      await new Promise(res => { const h = setInterval(() => {
        const t = AE.now() - t0, s2 = AE.st, row = { t: +t.toFixed(2), rms: +s2.rms.toFixed(4) };
        if (s2.pitch) { row.m = +s2.pitch.midi.toFixed(2); row.cf = +s2.pitch.conf.toFixed(2); }
        if (!target.startsWith('_')) { const j = judgeChord(target, [], 0, THR()); if (!j.quiet) { row.best = j.best; row.bs = +j.bs.toFixed(3); row.ts = +j.sim.toFixed(3); row.ok = j.ok ? 1 : 0; } }
        if (s2.onsetN !== lastOn) { lastOn = s2.onsetN; row.on = 1; if (seq) { const k = Math.round((s2.onset - seq.t0) / seq.sd); offs.push(Math.round((s2.onset - (seq.t0 + k * seq.sd)) * 1000)); } }
        log.push(row); st.textContent = `Hraj… ${Math.max(0, 8 - t).toFixed(0)} s`;
        if (t >= 8) { clearInterval(h); res(); } }, 50); });
      if (seq) seq.stop();
      const blob = rec ? await new Promise(r => { rec.onstop = () => r(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' })); rec.stop(); }) : null;
      const snd = log.filter(r => r.rms > AE.P.gate * 0.6), jd = log.filter(r => r.best);
      const cnt = {}; jd.forEach(r => cnt[r.best] = (cnt[r.best] || 0) + 1);
      const pc = {}; log.filter(r => r.m && r.cf > 0.8).forEach(r => { const n = T.pcName(Math.round(r.m), 'cz') + (Math.round(r.m / 12) - 1); pc[n] = (pc[n] || 0) + 1; });
      const rep = { app: 'Brnk', build: BUILD, when: new Date().toISOString(), ua: navigator.userAgent, sr: AE.ctx && AE.ctx.sampleRate, set: { sens: S.set.sens, lat: S.set.lat, gate: AE.P.gate, thr: THR() }, target,
        frames: log.length, sound: snd.length, rmsMax: Math.max(0, ...log.map(r => r.rms)), onsets: AE.st.onsetN - on0,
        chord: jd.length ? { judged: jd.length, ok: jd.filter(r => r.ok).length, avgTarget: +(jd.reduce((a, r) => a + r.ts, 0) / jd.length).toFixed(3), best: Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4) } : null,
        notes: Object.entries(pc).sort((a, b) => b[1] - a[1]).slice(0, 8), timingMs: offs, log };
      const txt = JSON.stringify(rep);
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-'), nm = `brnk-${target.replace(/[^\w]/g, '') || 'test'}-${stamp}`;
      const files = [new File([txt], nm + '.json', { type: 'application/json' })];
      if (blob) files.push(new File([blob], nm + (/mp4/.test(blob.type) ? '.m4a' : '.webm'), { type: blob.type }));
      const summ = rep.chord ? `${cn(target)}: čistě ${rep.chord.ok} z ${rep.chord.judged} měření, slyšel jsem hlavně ${rep.chord.best.map(([c, n]) => cn(c) + ' (' + n + ')').join(', ')}` : target === '_rhy' ? `Úderů: ${rep.onsets}, odchylky od metronomu: ${offs.slice(0, 12).join(', ')} ms` : `Tóny: ${rep.notes.map(([n, c]) => n + ' (' + c + ')').join(', ') || 'nic'}`;
      const canShare = navigator.canShare && navigator.canShare({ files });
      $('#dg-out', el).innerHTML = `<p><b>Výsledek:</b> ${esc(summ)}</p><div class="row">${canShare ? '<button class="btn pri" id="dg-sh">Sdílet / uložit soubory</button>' : ''}${files.map((f, i) => `<a class="btn" id="dg-f${i}" download="${esc(f.name)}">Stáhnout ${f.name.endsWith('.json') ? 'záznam' : 'nahrávku'}</a>`).join('')}<button class="btn" id="dg-cp">Kopírovat záznam</button></div><p class="hint">Soubory pak přilož do chatu s Claude (+ → Soubor). Klidně udělej víc nahrávek – třeba akord, který appka nepozná, a ten, který pozná.</p>`;
      files.forEach((f, i) => { $('#dg-f' + i, el).href = URL.createObjectURL(f); });
      if (canShare) $('#dg-sh', el).onclick = () => navigator.share({ files, title: 'Brnk diagnostika' }).catch(() => {});
      $('#dg-cp', el).onclick = () => navigator.clipboard.writeText(txt).then(() => toast('Záznam zkopírován – vlož ho do chatu')).catch(() => toast('Kopírování se nepovedlo'));
      st.textContent = 'Hotovo.'; go.disabled = false; go.innerHTML = `${ico('mic')} Nahrát znovu`;
    };
  });
}
function settings() {
  const s = S.set;
  openSheet(`<h2>Nastavení</h2>
  <div class="set"><span>Nástroj</span><div class="seg">${Object.values(T.INST).map(x => `<button data-inst="${x.id}" class="${T.inst.id === x.id ? 'on' : ''}">${x.id === 'uke' ? 'Ukulele (sopránové)' : x.n}</button>`).join('')}</div><p class="hint">Každý nástroj má vlastní lekce, akordy a postup – přepnutím o nic nepřijdeš.</p></div>
  <div class="set"><span>Značení akordů</span><div class="seg"><button data-k="nota" data-v="cz" class="${s.nota === 'cz' ? 'on' : ''}">České (H, Ami)</button><button data-k="nota" data-v="in" class="${s.nota === 'in' ? 'on' : ''}">Mezinárodní (B, Am)</button></div></div>
  <div class="set"><span>Ruka</span><div class="seg"><button data-k="lefty" data-v="0" class="${!s.lefty ? 'on' : ''}">Pravák</button><button data-k="lefty" data-v="1" class="${s.lefty ? 'on' : ''}">Levák</button></div></div>
  <div class="set"><span>Citlivost mikrofonu</span><div class="seg"><button data-k="sens" data-v="0" class="${s.sens === 0 ? 'on' : ''}">Nižší (hlučno)</button><button data-k="sens" data-v="1" class="${s.sens === 1 ? 'on' : ''}">Normální</button><button data-k="sens" data-v="2" class="${s.sens === 2 ? 'on' : ''}">Vyšší (tichý nástroj)</button></div><p class="hint">Appka si sama měří ticho v místnosti a poslouchá těsně nad ním. Vyšší citlivost pomůže, když neslyší tiché brnknutí. Nejvíc pomůže telefon blíž k nástroji, spodní hranou k ozvučnému otvoru.</p></div>
  <div class="set"><span>Písně doporučovat</span><div class="seg"><button data-k="origin" data-v="mix" class="${s.origin === 'mix' ? 'on' : ''}">Mix</button><button data-k="origin" data-v="cz" class="${s.origin === 'cz' ? 'on' : ''}">Spíš české</button><button data-k="origin" data-v="int" class="${s.origin === 'int' ? 'on' : ''}">Spíš zahraniční</button></div></div>
  <div class="set"><span>Hlasitost</span><input type="range" min="0" max="100" value="${Math.round(s.vol * 100)}" data-r="vol"></div>
  <div class="set"><span>Metronom</span><input type="range" min="0" max="100" value="${Math.round(s.click * 100)}" data-r="click"></div>
  <div class="set"><span>Zpoždění TV (AirPlay): <b id="latv">${s.lat} ms</b></span><div class="row"><button class="btn" id="cal">Kalibrovat</button><button class="btn" id="cal0">Vynulovat</button></div><p class="hint" id="calm">Kalibrace: zapni mikrofon, pak 8× brnkni přesně s kliknutím metronomu.</p></div>
  <div class="set"><span>Mikrofon a ladění poslechu</span><div class="row"><button class="btn" id="mhelp">Jak povolit mikrofon</button><a class="btn pri" href="#test" data-close>Test s ${T.inst.s} (průvodce)</a><button class="btn" id="diag">Rychlá diagnostika</button></div><p class="hint">Test tě provede krok po kroku a vytvoří soubor pro Clauda – podle něj doladím rozpoznávání.</p></div>
  <div class="set"><span>Úroveň a akordy</span><div class="row"><button class="btn" id="onb">Změnit, kde začínám</button><button class="btn" id="rst">Smazat postup</button></div></div>
  <div class="set tvh">${ico('tv')}<p><b>Na televizi:</b> otoč telefon na šířku, otevři Ovládací centrum → Zrcadlení obrazovky → Apple TV / AirPlay televize. Tip: přidej si appku na plochu (Sdílet → Přidat na plochu), zmizí lišta prohlížeče.</p></div>
  <p class="fine">Verze appky: ${BUILD.startsWith('__') ? 'vývojová' : BUILD.replace(/^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)\d\d$/, (m, y, mo, d, h, mi) => `${+d}. ${+mo}. ${y}, ${h}:${mi} UTC`)}</p>`, el => {
    el.addEventListener('click', async e => {
      const bi = e.target.closest('button[data-inst]');
      if (bi) { if (bi.dataset.inst !== T.inst.id) { useInst(bi.dataset.inst); closeSheet(); route(); toast(`Nástroj: ${T.inst.n}`); if (!S.onboard) onboard(); } return; }
      const b = e.target.closest('[data-k]');
      if (b) { const k = b.dataset.k; let v = b.dataset.v; if (k === 'lefty') v = v === '1'; if (k === 'sens') v = +v; s[k] = v; save(); applySettings(); $$(`[data-k="${k}"]`, el).forEach(x => x.classList.toggle('on', x === b)); if (k === 'nota' || k === 'lefty') route(); }
      if (e.target.id === 'cal0') { s.lat = 0; save(); applySettings(); $('#latv', el).textContent = '0 ms'; }
      if (e.target.id === 'cal') calibrate(el);
      if (e.target.id === 'onb') { closeSheet(); onboard(); }
      if (e.target.closest('#mhelp')) { closeSheet(); micHelp(); }
      if (e.target.closest('#diag')) { closeSheet(); diagnostics(); }
      if (e.target.id === 'rst') { if (e.target.dataset.sure) { S.les = {}; S.songs = {}; S.known = []; save(); closeSheet(); route(); toast('Postup smazán'); } else { e.target.dataset.sure = 1; e.target.textContent = 'Opravdu smazat?'; } }
    });
    el.addEventListener('input', e => { const r = e.target.dataset.r; if (r) { s[r] = +e.target.value / 100; save(); applySettings(); } });
  });
}
async function calibrate(el) {
  if (!(await needMic())) return;
  const s = S.set, m = $('#calm', el); s.lat = 0; applySettings();
  const seq = new Seq({ bpm: 90, pat: PAT.down4, bars: [['Emi'], ['Emi'], ['Emi']], loop: false, gtr: false, click: true, countIn: true });
  await seq.start(); m.textContent = 'Brnkej s každým kliknutím…';
  const offs = []; let last = AE.st.onsetN;
  const h = setInterval(() => {
    if (AE.st.onsetN !== last) { last = AE.st.onsetN; const k = Math.round((AE.st.onset - seq.t0) / seq.sd); if (k >= 0 && k % 2 === 0) offs.push(AE.st.onset - (seq.t0 + k * seq.sd)); }
    if (!seq.playing) {
      clearInterval(h);
      if (offs.length < 4) { m.textContent = 'Málo úderů – zkus to znovu.'; return; }
      offs.sort((a, b) => a - b); const med = offs[Math.floor(offs.length / 2)];
      s.lat = Math.max(0, Math.round(med * 1000)); save(); applySettings(); $('#latv', el).textContent = s.lat + ' ms'; m.textContent = `Hotovo: zpoždění ${s.lat} ms se bude odečítat.`;
    }
  }, 16);
}
function onboard() {
  openSheet(`<h2>Vítej v Brnku</h2><p>Na co hraješ? Každý nástroj má vlastní lekce, akordy a postup – přepnout můžeš kdykoli v Nastavení.</p>
  <div class="seg inst-pick">${Object.values(T.INST).map(x => `<button data-inst="${x.id}" class="${T.inst.id === x.id ? 'on' : ''}">${x.id === 'uke' ? 'Ukulele (sopránové)' : x.n}</button>`).join('')}</div>
  <p>Kde s ${T.inst.s === 'ukulele' ? 'ukulele' : 'kytarou'} začínáš? Podle toho nastavím lekce a doporučím písničky.</p>
  <div class="pres">${PRESETS.map(p => `<button class="pcard" data-p="${p.id}"><b>${esc(p.t)}</b><span>${esc(p.d)}</span></button>`).join('')}</div>
  <div class="set tvh">${ico('tv')}<p><b>Na televizi:</b> otoč telefon na šířku a zapni Zrcadlení obrazovky (AirPlay). Appka poslouchá nástroj mikrofonem telefonu.</p></div>`, el => {
    el.addEventListener('click', e => {
      const bi = e.target.closest('button[data-inst]');
      if (bi) { if (bi.dataset.inst !== T.inst.id) { useInst(bi.dataset.inst); route(); onboard(); } return; }
      const b = e.target.closest('[data-p]'); if (!b) return; const p = PRESETS[+b.dataset.p]; S.lvl = p.lvl; p.known.forEach(k => { if (!knows(k)) S.known.push(k); }); S.onboard = true; save(); closeSheet(); const h = p.lvl > 1 ? '#pisne' : '#lekce-' + LESSONS[0].id; if (location.hash === h) route(); else location.hash = h;
    });
  });
}

// ====== kontrola nové verze ======
let updShown = false, updLast = 0;
async function checkUpdate(force) {
  if (BUILD.startsWith('__') || updShown || (!force && Date.now() - updLast < 60000)) return;
  updLast = Date.now();
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = await r.json(); if (!v.build || v.build === BUILD) return;
    updShown = true;
    const el = document.createElement('div'); el.className = 'upd'; el.setAttribute('role', 'status');
    el.innerHTML = `<span><b>Je tu nová verze appky.</b> Tvůj postup zůstane.</span><button class="btn pri">Aktualizovat</button><button class="ib" aria-label="Později">${ico('x')}</button>`;
    el.querySelector('.btn').onclick = () => location.replace(location.pathname + '?v=' + encodeURIComponent(v.build) + location.hash);
    el.querySelector('.ib').onclick = () => el.remove();
    document.body.appendChild(el);
  } catch (e) {}
}
// ====== start ======
function boot() {
  useInst(S.set.inst || 'guitar', false);
  window.__brnk = { AE, T, judgeChord, chordSims, shapeHint, S, useInst };
  $('#nav').innerHTML = navHTML(); applySettings();
  $('#micb').onclick = () => setMic(!AE.st.on);
  $('#setb').onclick = settings;
  window.addEventListener('hashchange', route);
  document.addEventListener('pointerdown', e => { AE.unlock(); if (AE.ctx && !wakeBusy && !e.target.closest('#wakebar') && !AE.healthy()) wakeAudio(false); }, { passive: true });
  window.addEventListener('pageshow', e => { if (e.persisted) audioVisible(); });
  route();
  if (!S.onboard) onboard();
  let last = 0; const lv = $('#micb .lvl');
  const loop = () => {
    const t = AE.now(), dt = last ? Math.min(0.1, t - last) : 0.016; last = t;
    AE.analyze(); audioWatch();
    if (AE.st.on) lv.style.transform = `scaleY(${Math.max(0, Math.min(1, 20 * Math.log10(AE.st.rms / AE.st.nf + 1e-9) / 36)).toFixed(3)})`;
    try { V && V.frame && V.frame(t, dt); } catch (e) { console.error(e); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkUpdate(); audioVisible(); if (wake === null && (AE.st.on || document.body.classList.contains('focus'))) keepAwake(true); } });
  setTimeout(() => checkUpdate(true), 2500); setInterval(() => checkUpdate(), 30 * 60000);
}
boot();
