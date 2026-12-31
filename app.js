'use strict';
// ---------- Outils ----------
const $ = (s, r = document) => r.querySelector(s), app = $('#app'), dlg = $('#dlg');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// Sur l'ordinateur seulement : accélère les chronos pendant les tests.
const SPEED = location.hostname === 'localhost' ? Number(sessionStorage.speed) || 1 : 1;
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
// Une séance faite avant 4 h du matin compte pour la veille au soir.
const today = () => key(new Date(Date.now() - 4 * 3600e3));
const monday = k => add(k, -((parse(k).getDay() + 6) % 7));
const fr = (k, o = { day: 'numeric', month: 'long' }) => parse(k).toLocaleDateString('fr-FR', o);
const plur = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`;

// ---------- Données gardées sur le téléphone ----------
const LS = 'mobilite1';
const fresh = () => ({ v: 1, log: [], lv: {}, ok: {}, kg: {}, clean: {}, reps: {}, fait: {}, checks: [], hello: false, pelv: false, start: today(), set: { hold: 1, prep: 10, rest: 75, son: true, voix: false } });
function clean(o) {
  const f = fresh();
  if (!o || typeof o !== 'object' || !Array.isArray(o.log)) return null;
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const day = d => /^\d{4}-\d\d-\d\d$/.test(d), num = (x, d = 0) => Number.isFinite(Number(x)) ? Number(x) : d;
  const nums = x => Object.fromEntries(Object.entries(obj(x)).filter(([k, v]) => EX[k] && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)]));
  f.log = o.log.filter(l => l && day(l.d) && PROG[l.p]).map(l => ({ d: l.d, p: l.p, min: num(l.min), diff: num(l.diff), pain: num(l.pain), done: (Array.isArray(l.done) ? l.done : []).filter(x => EX[x]) }));
  f.lv = nums(o.lv); f.ok = nums(o.ok); f.kg = nums(o.kg); f.clean = nums(o.clean); f.reps = Object.fromEntries(Object.entries(nums(o.reps)).filter(([, v]) => [8, 10, 12].includes(v)));
  for (const [k, v] of Object.entries(obj(o.fait))) if (EX[k] || EXTRA.some(x => x.id === k)) f.fait[k] = !!v;
  f.checks = (Array.isArray(o.checks) ? o.checks : []).filter(c => c && day(c.d) && POS.some(p => p.id === c.pos) && [0, 1, 2].includes(c.v)).map(c => ({ d: c.d, pos: c.pos, v: c.v }));
  f.hello = !!o.hello; f.pelv = !!o.pelv; if (day(o.start)) f.start = o.start;
  const s = obj(o.set), pick = (k, list) => { if (list.includes(s[k])) f.set[k] = s[k]; };
  pick('hold', [.67, 1, 1.5]); pick('prep', [5, 10, 15, 20]); pick('rest', [45, 60, 75, 90]); pick('son', [true, false]); pick('voix', [true, false]);
  return f;
}
let S;
try { S = clean(JSON.parse(localStorage.getItem(LS))); } catch { }
S = S || fresh();
const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); return true; } catch { return false; } };

// Photos : base de données locale, jamais envoyées.
const db = () => new Promise((ok, no) => { const r = indexedDB.open('mobilite', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const b = await db(); return new Promise((ok, no) => { const t = b.transaction('photos', mode), r = fn(t.objectStore('photos')); t.oncomplete = () => { b.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { b.close(); no(t.error); }; }); };
const photos = { all: () => tx('readonly', s => s.getAll()), put: p => tx('readwrite', s => s.put(p)), del: id => tx('readwrite', s => s.delete(id)), replace: list => tx('readwrite', s => { s.clear(); list.forEach(p => s.put(p)); }) };

const lvl = x => Math.min(S.lv[x] ?? (EX[x].fait ? 1 : 0), EX[x].lv.length - 1);
const isFait = (id, d) => S.fait[id] ?? !!d;

// ---------- Quelle séance ce soir ? ----------
// Le planchier pelvien est un complément : il ne remplace pas le circuit du soir.
const soirs = () => S.log.filter(l => l.p !== 'K');
const doneOn = k => soirs().some(l => l.d === k);
// Les deux circuits tournent selon le dernier fait. Poids et soir léger : seulement quand on les choisit.
function choose() {
  const last = [...S.log].reverse().find(l => l.p === 'A' || l.p === 'B');
  return last && last.p === 'A' ? 'B' : 'A';
}
const weightsRecent = () => S.log.some(l => l.p === 'P' && l.d >= add(today(), -1));
let chosen = null;
const program = () => chosen || choose();
// La bascule à genoux attend 2 séances « assis sur les talons » de suite sans douleur.
const kneesOk = () => { const l = S.log.filter(x => x.done.includes('talons')).slice(-2); return l.length === 2 && l.every(x => x.pain <= 1); };
const plan = p => compile(p, S.set, kneesOk() ? [] : ['bascule'], S.reps, lvl);
// Avec les poids : 8, puis 10, puis 12 répétitions propres, ensuite un peu plus lourd en repartant du début.
const base = x => PROG.P.list.find(i => i.x === x).man;
const target = x => S.reps[x] || base(x);
const after = x => target(x) < 12 ? { reps: target(x) + 2, up: 0 } : { reps: base(x), up: 1 };
const minutes = p => Math.round(plan(p).sec / 60);
function streak() { let k = today(), n = 0; if (!doneOn(k)) k = add(k, -1); while (doneOn(k)) { n++; k = add(k, -1); } return n; }
function lastCheck() { return S.checks.reduce((a, c) => c.d > a ? c.d : a, ''); }
const checkDue = () => { const l = lastCheck(); return l ? today() >= add(l, 14) : S.log.length > 0; };

// ---------- Sons, voix, écran allumé ----------
let ac, lock;
function wakeAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'transient'; } catch { }
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { }
}
function beep(list) {
  if (!S.set.son || !ac) return;
  list.forEach(([f, at, len, vol]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .05); });
}
const snd = { go: () => beep([[660, 0, .22, .5], [990, .16, .4, .5]]), stop: () => beep([[660, 0, .22, .45], [440, .17, .4, .45]]), tick: () => beep([[880, 0, .09, .25]]), rep: () => beep([[520, 0, .07, .12]]), serre: () => beep([[784, 0, .16, .4]]), lache: () => beep([[392, 0, .3, .4]]), end: () => beep([[523, 0, .3, .45], [659, .16, .3, .45], [784, .32, .7, .45]]) };
function say(t) { if (!S.set.voix || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; speechSynthesis.speak(u); } catch { } }
async function awake(on) {
  try { if (on) { if (!lock && navigator.wakeLock) { const l = await navigator.wakeLock.request('screen'); if (!run) return l.release(); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } } else if (lock) { const l = lock; lock = null; await l.release(); } } catch { }
}

// ---------- Dessins ----------
let run = null, timer = 0;
const VB = 'viewBox="0 -18 300 236"';
const pic = (x, l = 0, e = 1) => `<svg ${VB} aria-hidden="true">${drawFig(x, e, l)}</svg>`;
const live = (x, l = 0) => `<svg ${VB} class="mv" data-x="${x}" data-l="${l}" role="img" aria-label="Dessin animé : ${esc((EX[x] || EXTRA.find(k => k.id === x)).n)}">${drawFig(x, 1, l)}</svg>`;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const wave = p => (1 - Math.cos(p * 2 * Math.PI)) / 2;
function phase(ms) {
  if (calm.matches) return 1;
  const s = run && run.steps[run.i];
  if (run && !run.end) {
    if (s.duo && !s.doux) { const t = run.ms / 1000 % s.tempo, h = s.tempo / 2; return t < h ? Math.min(1, t / .5) : Math.max(0, 1 - (t - h) / .5); }
    if (s.k === 'reps') return wave((run.ms % (s.tempo * 1000)) / (s.tempo * 1000));
    if (s.k === 'hold') { const t = run.ms / 1000; return t < 1.5 ? wave(t / 3) : .97 + .03 * Math.cos((t - 1.5) * 1.3); }
  }
  return wave((ms % 4500) / 4500);
}
(function frame(ms) { const e = phase(ms || 0); document.querySelectorAll('.mv').forEach(v => { v.innerHTML = drawFig(v.dataset.x, e, Number(v.dataset.l)); }); requestAnimationFrame(frame); })(0);

// ---------- Fenêtres ----------
let answer = null;
function ask(title, body, btns) {
  if (answer) answer(null);
  dlg.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="dt"><h2 id="dt">${title}</h2>${body}${btns.map(([t, v], i) => `<button class="${i ? 'sec' : 'go'}" data-r="${v}">${t}</button>`).join('')}</div>`;
  dlg.hidden = false; $('.go', dlg)?.focus({ preventScroll: true });
  return new Promise(ok => { answer = v => { answer = null; dlg.hidden = true; ok(v); }; });
}
dlg.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b && answer) answer(b.dataset.r); });
const SAFE = '<div class="warn"><b>Arrête si une articulation</b>fait mal à plus de 3 sur 10, gonfle, bloque, se dérobe, ou fait encore mal le lendemain. Dans ce cas, vois un kiné ou un médecin.</div>';

// ---------- Navigation ----------
const ICON = { jour: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z', exos: 'M4 6h16M4 12h16M4 18h10', prog: 'M4 19V11M10 19V5M16 19v-6M21 19H3', regl: 'M4 8h9M19 8h1M4 16h1M11 16h9M16 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z' };
const NAMES = { jour: "Aujourd'hui", exos: 'Exercices', prog: 'Progrès', regl: 'Réglages' };
let tab = 'jour', draw = 0;
const paint = (html, top = true, fade = true) => { draw++; app.innerHTML = fade ? `<div class="in" style="min-height:100%;display:flex;flex-direction:column">${html}</div>` : html; if (top) app.scrollTop = 0; };
function show(t = tab, top = true) {
  tab = t; document.body.classList.remove('live');
  $('#nav').innerHTML = Object.keys(NAMES).map(k => `<button data-tab="${k}" class="${k === t ? 'on' : ''}" ${k === t ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${NAMES[k]}</button>`).join('');
  ({ jour: vToday, exos: vExos, prog: vProg, regl: vRegl })[t](top);
}
$('#nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { chosen = null; show(b.dataset.tab); } });

// ---------- Écran Aujourd'hui ----------
function weekRow() {
  const m = monday(today());
  return `<div class="week">${'LMMJVSD'.split('').map((d, i) => { const k = add(m, i); return `<span class="${doneOn(k) ? 'ok' : ''} ${k === today() ? 'now' : ''}"><i></i>${d}</span>`; }).join('')}</div>`;
}
function resumeInfo() { try { const r = JSON.parse(localStorage.getItem(LS + 'run')); return r && PROG[r.p] && Date.now() - r.at < 2 * 3600e3 && r.i > 0 ? r : null; } catch { return null; } }
function vToday(top) {
  const did = doneOn(today()), r = resumeInfo(), p = program(), c = plan(p), min = minutes(p), done = did && !chosen && !r;
  const bonus = S.log.some(l => l.d === today() && l.p === 'B') ? 'bB' : 'bA';
  const hero = done ? 'papillon' : c.ids[p === 'P' ? 2 : 0];
  paint(`<div class="today">
    <p class="soft">${fr(today(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <h1>${done ? "C'est fait pour ce soir" : r ? 'Séance en pause' : PROG[p].n}</h1>
    ${done || r ? '' : `<p style="color:var(--acc);font-weight:650;margin-top:4px">Pour : ${PROG[p].but}</p>`}
    <div class="fit"><div class="disc">${live(hero, lvl(hero))}</div></div>
    <p class="mid" style="font-size:21px;font-weight:600;margin-top:12px">${done ? 'Bravo, à demain.' : r ? esc(PROG[r.p].n) : `${min} min, ${plur(c.count, 'exercice')}`}</p>
    <p class="mid soft">${done ? (streak() > 1 ? `${streak()} jours d'affilée` : 'Le plus dur est derrière toi.') : r ? 'Reprends où tu en étais' : p === 'B' ? '3 tours, puis étirements. Arrêt possible à 5 min' : p === 'A' ? 'Un seul passage, arrêt possible à 5 min' : p === 'P' ? (weightsRecent() ? 'Déjà fait hier : attends plutôt un jour' : 'Un seul passage, prépare tes poids') : 'Un seul passage, tranquille au sol'}</p>
    ${checkDue() ? '<button class="note" data-a="photos"><b>Bilan des 2 semaines</b>4 photos à prendre, dans Progrès.</button>' : ''}
    <div style="margin-top:auto">${weekRow()}
    <button class="go" data-a="${r ? 'resume' : 'start'}" data-p="${done ? bonus : p}">${r ? 'Reprendre' : done ? `Bonus de ${minutes(bonus)} min` : 'Commencer'}</button>
    ${r ? '<button class="lnk" data-a="forget">Abandonner cette séance</button>' : `<div class="two"><button data-a="pick" data-p="${p === 'P' && !done ? '' : 'P'}">${p === 'P' && !done ? 'Revenir au circuit' : 'Faire les poids'}</button><button data-a="change">Autre séance</button></div>`}</div></div>`, top);
}

// ---------- Séance ----------
function start(p, from, prior) {
  const c = plan(p);
  wakeAudio();
  run = { p, ...c, i: 0, ms: 0, last: performance.now(), on: true, worked: 0, spent: 0, done: [], skip: [], stop5: false, beeped: 0, prior: prior || (from && from.prior) || null };
  if (from) { run.i = Math.min(from.i, c.steps.length - 1); run.worked = from.worked || 0; run.spent = from.spent || 0; run.done = (from.done || []).filter(x => EX[x]); run.skip = (from.skip || []).filter(x => EX[x]); run.stop5 = !!from.stop5; while (run.i > 0 && !['prep', 'side', 'rest'].includes(c.steps[run.i].k)) run.i--; }
  document.body.classList.add('live'); awake(true); enter();
  clearInterval(timer); timer = setInterval(tick, 100);
}
const keep = () => { try { localStorage.setItem(LS + 'run', JSON.stringify({ p: run.p, i: run.i, worked: run.worked, spent: run.spent, done: run.done, skip: run.skip, stop5: run.stop5, prior: run.prior, at: Date.now() })); } catch { } };
const forget = () => { try { localStorage.removeItem(LS + 'run'); } catch { } };
const setTxt = s => [s.side, s.sets > 1 ? `${s.tour ? 'tour' : 'série'} ${s.set} sur ${s.sets}` : ''].filter(Boolean).join(', ');
// Annonce l'effort qui suit un temps de placement ou de repos.
function nextUp() {
  const out = [];
  for (let i = run.i + 1; i < run.steps.length && !['prep', 'side', 'rest'].includes(run.steps[i].k); i++) { const s = run.steps[i]; out.push(s.k === 'hold' ? `tenir ${s.dur} s` : `${s.reps} répétitions`); }
  return out.length === 2 && out[0] === out[1] ? `2 × ${out[0]}` : out.join(' puis ');
}
function enter() {
  const s = run.steps[run.i], x = EX[s.x], l = lvl(s.x), wait = ['prep', 'side', 'rest'].includes(s.k);
  run.ms = 0; run.beeped = 0; run.half = 0; run.last = performance.now(); keep();
  const head = { prep: 'Prépare-toi', side: 'Change de côté', rest: 'Repos' }[s.k] || (s.t || '');
  const kgLine = x.kg && (s.k === 'man' || wait) ? `<div class="kg"><button data-a="kg" data-v="-1" aria-label="Moins lourd">−</button><span id="kg">${kgTxt(s.x)}</span><button data-a="kg" data-v="1" aria-label="Plus lourd">+</button></div>` : '';
  const hint = x.kg && s.k === 'prep' && S.clean[s.x] ? (S.kg[s.x] ? `12 propres à ${S.kg[s.x]} kg : prends un peu plus lourd` : '12 propres : ajoute un petit poids') : '';
  paint(`<div class="ses">
    <div class="top"><button data-a="quit">Arrêter</button><span class="but">Pour : ${x.but}</span><span class="soft" style="padding-right:16px">${s.no} sur ${run.count}</span></div>
    <div class="bar"><i style="width:${run.i / run.steps.length * 100}%"></i></div>
    <h1>${x.n}</h1>
    <p class="sub">${wait ? `<b>${head}</b>` : ''}${wait && setTxt(s) ? ' · ' : ''}${setTxt(s) || (wait ? '' : esc(head))}</p>
    <p class="mus">Travaille : <b>${MUS[s.x]}</b></p>
    <div class="fit"><div class="ring"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="143" fill="none" stroke="#3b2b45" stroke-width="11"/><circle id="arc" cx="150" cy="150" r="143" fill="none" stroke="${wait ? '#a8687a' : 'var(--acc)'}" stroke-width="11" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100"/></svg><div>${live(s.x, l)}</div></div></div>
    <div class="num ${wait ? 'wait' : ''}" id="num" aria-live="off"></div>
    <p class="unit" id="unit">${s.k === 'man' ? 'répétitions' : s.k === 'reps' ? `répétitions${s.t ? ' · ' + esc(s.t) : ''}` : s.k === 'hold' ? `secondes · ${esc(s.t)}` : esc(hint || { prep: 'secondes pour te placer', side: 'secondes pour changer de côté', rest: 'secondes de repos' }[s.k])}</p>
    ${kgLine}<ul class="cues">${(wait ? [`<b>Ensuite : ${nextUp()}</b>`, ...(s.k === 'prep' ? [x.lv[l], x.mat ? 'Matériel : ' + x.mat.charAt(0).toLowerCase() + x.mat.slice(1) : x.cues[0]] : x.cues.slice(0, 2))] : x.cues).map(c => `<li>${c}</li>`).join('')}</ul>
    <div class="ctl"><button data-a="easy" ${l ? '' : 'disabled'}>${l ? 'Plus facile' : 'Déjà au plus facile'}</button>${s.k === 'man' ? '<button class="main" data-a="next">Série finie</button>' : `<button class="main" data-a="pause">${run.on ? 'Pause' : 'Reprendre'}</button>`}<button data-a="skip">Passer</button></div>
  </div>`, true, s.k === 'prep');
  clock();
  if (s.k === 'prep') say(`${x.n}. ${s.side}`); else if (s.k === 'side') say(s.side); else if (s.k === 'rest') say('Repos');
}
const kgTxt = x => S.kg[x] ? `${S.kg[x]} kg` : 'Sans poids';
function clock() {
  const s = run.steps[run.i], n = $('#num'), a = $('#arc'); if (!n) return;
  const txt = s.k === 'man' ? s.reps : s.k === 'reps' ? Math.max(1, s.reps - Math.floor(run.ms / 1000 / s.tempo)) : Math.max(0, Math.ceil(s.dur - run.ms / 1000));
  if (n.textContent !== String(txt)) n.textContent = txt;
  if (s.duo) {
    const half = Math.min(s.reps * 2 - 1, Math.floor(run.ms / 1000 / (s.tempo / 2))), u = $('#unit'), w = s.duo[half % 2];
    if (u.textContent !== w) { u.textContent = w; u.className = `unit duo${half % 2 ? ' off' : ''}`; }
    if (half !== run.half) { run.half = half; half % 2 ? snd.lache() : snd.serre(); if (s.tempo >= 8) say(w); }
  }
  a.style.strokeDashoffset = s.k === 'man' ? 0 : Math.min(100, run.ms / 10 / s.dur);
}
function tick() {
  if (!run || run.end) return;
  const now = performance.now(), gap = now - run.last, dt = gap * SPEED; run.last = now;
  // Le téléphone a gelé l'application (autre appli, écran éteint) : ce temps ne compte pas.
  if (document.hidden || gap > 2000) return freeze();
  if (!run.on) return;
  run.ms += dt; run.spent += dt;
  const s = run.steps[run.i];
  if (!['prep', 'side', 'rest'].includes(s.k)) run.worked += dt;
  if (s.k !== 'man') {
    const left = s.dur - run.ms / 1000;
    if (s.duo) { } else if (s.k === 'reps') { const r = Math.floor(run.ms / 1000 / s.tempo); if (r > run.beeped && r < s.reps) { run.beeped = r; snd.rep(); } }
    else if (left <= 3 && left > 0 && Math.ceil(left) !== run.beeped) { run.beeped = Math.ceil(left); snd.tick(); }
    if (left <= 0) return finish(s);
  }
  clock();
}
function freeze() {
  if (!run || run.end) return;
  if (!run.on) return;
  run.on = false; keep();
  const b = $('[data-a=pause]'); if (b) b.textContent = 'Reprendre';
}
function finish(s) { const nx = run.steps[run.i + 1]; if (nx) (['prep', 'side', 'rest'].includes(nx.k) ? snd.stop : snd.go)(); advance(s); }
function advance(s, to = run.i + 1) {
  if (!['prep', 'side', 'rest'].includes(s.k) && !run.done.includes(s.x)) run.done.push(s.x);
  run.i = to;
  if (to >= run.steps.length) return wrap();
  const nx = run.steps[to];
  if ((run.p === 'A' || run.p === 'B') && !run.stop5 && nx.k === 'prep' && run.spent >= 270e3) { run.stop5 = true; return five(); }
  enter();
}
async function five() {
  run.on = false; keep(); snd.end();
  let left = 12; const mine = run;
  const p = ask('5 minutes, soirée validée', `<p style="font-size:18px">Tu peux t'arrêter là. Sinon, la suite repart toute seule dans <b id="cd">${left}</b> s.</p>`, [['Continuer', 'go'], ["J'arrête là", 'end']]);
  const own = answer, t = setInterval(() => { if (document.hidden) return; left--; const c = $('#cd'); if (c) c.textContent = left; if (left <= 0 && answer === own) own('go'); }, 1000 / SPEED);
  const r = await p; clearInterval(t); if (run !== mine) return;
  if (r === 'end') return wrap(); run.on = true; enter();
}
async function quit() {
  const was = run.on; run.on = false;
  const some = run.worked >= 60e3;
  const r = await ask('Arrêter la séance ?', `<p>${some ? 'Ce que tu as fait compte quand même.' : 'Tu as à peine commencé, rien ne sera compté.'}</p>`, [['Continuer', 'no'], [some ? 'Arrêter et noter' : 'Quitter', 'yes']]);
  if (!run) return;
  if (r !== 'yes') { run.on = was; run.last = performance.now(); return; }
  if (some) wrap(); else { leave(); show('jour'); }
}
function leave() { clearInterval(timer); run = null; awake(false); forget(); chosen = null; }
document.addEventListener('visibilitychange', () => {
  if (!run || run.end) return;
  if (document.hidden) { freeze(); keep(); }
  else { run.last = performance.now(); if (run.steps[run.i].k === 'man' && !answer) run.on = true; wakeAudio(); awake(true); const b = $('[data-a=pause]'); if (b) b.textContent = run.on ? 'Pause' : 'Reprendre'; }
});

// ---------- Fin de séance ----------
function wrap() {
  if (!run.done.length) run.done.push(run.steps[Math.min(run.i, run.steps.length - 1)].x);
  clearInterval(timer); run.end = true; run.on = false; snd.end(); say('Séance terminée, bravo'); awake(false);
  run.rate = { diff: null, pain: null, where: [], clean: {} }; forget(); vEnd(true);
}
const scale = (k, a, b) => `<div class="scale" role="group">${[...Array(11).keys()].map(n => `<button data-a="rate" data-k="${k}" data-v="${n}" class="${run.rate[k] === n ? 'on' : ''}" aria-pressed="${run.rate[k] === n}">${n}</button>`).join('')}</div><div class="ends"><span>${a}</span><span>${b}</span></div>`;
function vEnd(top) {
  const r = run.rate, kg = run.done.filter(x => EX[x].kg), ab = run.p === 'A' || run.p === 'B', hurt = r.pain > 3;
  paint(`<h1>Bravo, c'est fait</h1><p class="soft" style="font-size:18px">${Math.max(1, Math.round(run.spent / 60e3))} min, ${plur(run.done.length, 'exercice')}</p>
    ${ab && !hurt ? `<button class="sec" data-a="bonus">Encore envie ? Bonus de ${minutes('b' + run.p)} min</button>` : ''}
    <h2>C'était difficile ?</h2>${scale('diff', 'Très facile', 'Trop dur')}
    <h2>Une douleur ?</h2><p class="soft" style="margin:-6px 0 4px">Ça tire ou c'est dur : mets 0, c'est normal. Compte seulement une douleur vive, ou dans une articulation.</p>${scale('pain', 'Aucune', 'Très forte')}
    ${hurt ? `${run.p === 'K' ? '<p class="note"><b>Arrête ces contractions</b>jusqu’à en avoir parlé à un médecin ou un kiné.</p>' : ''}${SAFE}<h2>Sur quel exercice ?</h2><div class="chips">${run.done.map(x => `<button class="chip ${r.where.includes(x) ? 'on' : ''}" data-a="where" data-x="${x}" aria-pressed="${r.where.includes(x)}">${EX[x].n}</button>`).join('')}</div>` : ''}
    ${kg.length ? `<h2>Répétitions toutes propres ?</h2><div class="grp">${kg.map(x => `<button class="it ${r.clean[x] ? 'on' : ''}" data-a="clean" data-x="${x}" role="switch" aria-checked="${!!r.clean[x]}"><span>${EX[x].n}<small>${target(x)} répétitions, ${kgTxt(x).toLowerCase()}${r.clean[x] && !hurt ? `<br>Prochaine fois : ${after(x).up ? 'un peu plus lourd, ' : ''}${after(x).reps} répétitions` : ''}</small></span><i class="sw"></i></button>`).join('')}</div>` : ''}
    <div style="margin-top:auto;padding-top:24px"><button class="go" data-a="save" ${r.diff === null || r.pain === null ? 'disabled' : ''}>Enregistrer</button></div>`, top, top);
}
function saveRun() {
  const r = run.rate, out = [], min = Math.max(1, Math.round(run.spent / 60e3));
  // Un bonus enchaîné complète la séance déjà enregistrée au lieu d'en créer une autre.
  const old = run.prior && S.log.find(l => l.d === today() && l.p === run.prior);
  if (old) { old.min += min; old.diff = r.diff; old.pain = r.pain; run.done = old.done = [...new Set([...old.done, ...run.done])]; }
  else S.log.push({ d: today(), p: run.p, min, diff: r.diff, pain: r.pain, done: run.done });
  run.done.filter(x => EX[x].kg).forEach(x => { if (r.clean[x] && r.pain <= 3) { const n = after(x); S.reps[x] = n.reps; S.clean[x] = n.up; } });
  const hurt = r.pain > 3 ? (r.where.length ? r.where : run.done) : [];
  run.done.forEach(x => {
    if (r.pain > 3) { S.ok[x] = 0; if (hurt.includes(x) && lvl(x) > 0) out.push({ x, to: lvl(x) - 1, on: true, easy: true }); return; }
    if (r.diff > 6 || run.skip.includes(x)) return;
    S.ok[x] = (S.ok[x] || 0) + 1;
    if (S.ok[x] >= 4 && lvl(x) < EX[x].lv.length - 1) out.push({ x, to: lvl(x) + 1, on: true });
  });
  const okSave = save(); leave(); document.body.classList.add('live');
  if (!okSave) return ask('Enregistrement impossible', '<p>Le téléphone refuse de garder les données. Vérifie que tu n’es pas en navigation privée.</p>', [['Compris', 'ok']]).then(() => show('jour'));
  if (!out.length) return show('jour');
  props = out; vProps(true);
}
let props = [];
function vProps(top) {
  const easy = props[0].easy;
  paint(`<h1>${easy ? 'On y va plus doucement' : 'Tu progresses'}</h1><p class="soft" style="font-size:18px;margin-top:6px">${easy ? 'Version facile proposée la prochaine fois. Si la douleur est encore là demain, repose-toi.' : 'Version suivante proposée la prochaine fois.'}</p>
    <div class="grp" style="margin-top:20px">${props.map((p, i) => `<button class="it ${p.on ? 'on' : ''}" data-a="prop" data-i="${i}" role="switch" aria-checked="${p.on}">${pic(p.x, p.to)}<span>${EX[p.x].n}<small>${EX[p.x].lv[p.to]}</small></span><i class="sw"></i></button>`).join('')}</div>
    <div style="margin-top:auto;padding-top:24px"><button class="go" data-a="props">C'est noté</button></div>`, top, top);
}

// ---------- Exercices ----------
function vExos(top) {
  const row = (id, n, z, sub, svg, f) => `<button class="it" data-a="exo" data-x="${id}">${svg}<span>${n}<small>${sub}</small></span><span class="tag ${f ? 'f' : ''}">${f ? 'Je fais' : 'À tester'}</span></button>`;
  paint(`<h1>Exercices</h1>${Object.entries(ZONES).map(([z, name]) => {
    const list = [...Object.keys(EX).filter(k => EX[k].z === z).map(k => [isFait(k, EX[k].fait), row(k, EX[k].n, z, EX[k].lv[lvl(k)], pic(k, lvl(k)), isFait(k, EX[k].fait))]), ...EXTRA.filter(x => x.z === z).map(x => [isFait(x.id), row(x.id, x.n, z, x.q, pic(x.id), isFait(x.id))])];
    return `<h2>${name}</h2><div class="grp">${list.sort((a, b) => b[0] - a[0]).map(l => l[1]).join('')}</div>`;
  }).join('')}`, top);
}
// Séries et durées de l'exercice dans chaque séance.
function dose(id) {
  const line = it => { const n = [...new Set([it.sets])][0], t = it.man ? `${EX[id].kg ? target(id) : it.man} répétitions` : it.parts.map(p => p.reps ? `${p.reps} répétitions` : `${Math.round(p.hold * S.set.hold / 5) * 5} s`).join(' + '); return `${it.c ? it.c + ' tours de ' : n > 1 ? n + ' × ' : ''}${n > 1 && !it.man && it.parts.length > 1 ? `(${t})` : t}${it.sides ? ' par côté' : ''}`; };
  const rows = Object.keys(PROG).map(p => [PROG[p].n, PROG[p].list.filter(i => i.x === id).map(line)]).filter(r => r[1].length);
  return rows.length ? `<h2>Combien</h2><div class="grp">${rows.map(([n, l]) => `<div class="set"><b>${l.join(', puis ')}</b><p class="soft" style="font-size:15px">${n}</p></div>`).join('')}</div>` : '';
}
function vExo(id, top = true) {
  const x = EX[id], y = EXTRA.find(e => e.id === id), f = isFait(id, x && x.fait), name = (x || y).n;
  const inP = x ? ['A', 'B', 'P', 'L'].filter(p => PROG[p].list.some(i => i.x === id)).map(p => PROG[p].n) : [];
  paint(`<button class="lnk" style="margin:-8px auto 4px -16px;align-self:flex-start" data-a="back">Retour</button><h1>${name}</h1>${x ? `<p style="color:var(--acc);font-weight:650;margin-top:4px">Pour : ${x.but}</p>` : ''}<p class="soft">${ZONES[(x || y).z]}${inP.length ? ' · ' + inP.join(', ') : ''}</p><p style="font-size:18px;margin-top:6px">Travaille : <b>${MUS[id]}</b></p>
    ${x ? `<div class="big">${live(id, lvl(id))}</div><ol>${x.cues.map(c => `<li>${c}</li>`).join('')}</ol>${x.mat ? `<p class="soft">Matériel : ${x.mat.charAt(0).toLowerCase() + x.mat.slice(1)}</p>` : ''}
    ${id === 'bascule' && !kneesOk() ? '<p class="note">Ajouté à la séance avec poids après 2 séances « assis sur les talons » de suite sans douleur.</p>' : ''}${dose(id)}<h2>Ta version</h2><div class="grp">${x.lv.map((l, i) => `<button class="it" data-a="lv" data-x="${id}" data-v="${i}" aria-pressed="${i === lvl(id)}">${pic(id, i)}<span>${l}</span>${i === lvl(id) ? '<span class="tag f">Choisie</span>' : ''}</button>`).join('')}</div>`
      : `<div class="big">${live(id)}</div><p style="font-size:19px;margin:18px 0 8px">${y.d}</p><p class="note"><b>${y.q}</b>À tester quand tu veux. Il n'est pas dans le programme du soir.</p>`}
    <div class="grp" style="margin-top:20px"><button class="it ${f ? 'on' : ''}" data-a="fait" data-x="${id}" role="switch" aria-checked="${f}"><span>Je fais cet exercice</span><i class="sw"></i></button></div>`, top, top);
}

// ---------- Progrès ----------
let month = null;
async function vProg(top) {
  month = month || today().slice(0, 7);
  const [y, m] = month.split('-').map(Number), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, len = new Date(y, m, 0).getDate();
  const cells = '<i></i>'.repeat(off) + [...Array(len).keys()].map(d => { const k = `${month}-${pad(d + 1)}`, p = soirs().filter(l => l.d === k); return `<span class="${p.length ? 'ok' : ''} ${p.some(l => l.p === 'P') ? 'p' : ''} ${k === today() ? 'now' : ''}">${d + 1}</span>`; }).join('');
  const mine = draw + 1;
  const body = ph => `<h1>Progrès</h1><div class="stats"><div><b>${streak()}</b>jours d'affilée</div><div><b>${new Set(soirs().map(l => l.d)).size}</b>soirs au total</div></div>
    <div class="mon"><button data-a="mon" data-v="-1" aria-label="Mois précédent">‹</button>${new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}<button data-a="mon" data-v="1" aria-label="Mois suivant" ${month >= today().slice(0, 7) ? 'disabled' : ''}>›</button></div>
    <div class="cal">${'LMMJVSD'.split('').map(d => `<i>${d}</i>`).join('')}${cells}</div><p class="soft" style="font-size:15px;margin-top:8px">Violet clair : séance avec poids.</p>
    <h2>Bilan toutes les 2 semaines</h2><p class="soft" style="margin-bottom:14px">${lastCheck() ? `Prochain bilan : ${checkDue() ? 'maintenant' : fr(add(lastCheck(), 14))}.` : 'Fais le premier maintenant, c’est ton point de départ.'} Garde le même angle à chaque fois. Les photos restent sur ce téléphone.</p>
    ${POS.map(p => posCard(p, ph)).join('')}<input type="file" id="file" accept="image/*" hidden>`;
  let ph = []; try { ph = await photos.all(); } catch { }
  if (tab !== 'prog' || run || draw + 1 !== mine) return;
  paint(body(ph), top, top);
}
function posCard(p, all) {
  const ph = all.filter(x => x.pos === p.id).sort((a, b) => a.id - b.id), ck = S.checks.filter(c => c.pos === p.id), now = ck.find(c => c.d === today()), last = ck[ck.length - 1], a = ph[0], b = ph[ph.length - 1];
  return `<div class="pos"><header>${pic(...[p.fig[0], p.fig[1]])}<div><b>${p.n}</b><p class="soft">Photo ${p.vue}</p></div></header>
    <div class="pick" role="group">${p.opt.map((o, i) => `<button data-a="check" data-p="${p.id}" data-v="${i}" class="${(now || last)?.v === i ? 'on' : ''}">${o}</button>`).join('')}</div>
    ${ck.length > 1 ? `<div class="trk" role="img" aria-label="Évolution : ${ck.map(c => p.opt[c.v]).join(', ')}">${ck.slice(-14).map(c => `<i style="height:${[30, 65, 100][c.v]}%"></i>`).join('')}</div><p class="soft" style="font-size:14px">Du ${fr(ck.slice(-14)[0].d)} au ${fr(last.d)}</p>` : ''}
    ${ph.length > 1 ? `<div class="cmp"><img src="${b.img}" alt="Après"><img class="av" src="${a.img}" alt="Avant"><em>${fr(a.d)}</em><em>${fr(b.d)}</em></div><input type="range" min="0" max="100" value="50" aria-label="Comparer avant et après" data-cmp>` : ph.length ? `<div class="cmp" style="--x:200%"><img src="${a.img}" alt="Première photo"><em>${fr(a.d)}</em></div>` : ''}
    <button class="sec" data-a="photo" data-p="${p.id}">${ph.length ? 'Nouvelle photo' : 'Prendre la photo'}</button>
    ${ph.length ? `<button class="lnk" data-a="delphoto" data-id="${b.id}">Supprimer la dernière photo</button>` : ''}</div>`;
}
async function addPhoto(file, pos) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; });
    const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    await photos.put({ id: Date.now(), pos, d: today(), img: c.toDataURL('image/jpeg', .82) });
    navigator.storage?.persist?.();
  } catch { await ask('Photo non enregistrée', '<p>Cette image ne peut pas être lue, ou la place manque. Réessaie avec une autre photo.</p>', [['Compris', 'ok']]); }
  URL.revokeObjectURL(url); vProg(false);
}

// ---------- Réglages ----------
function vRegl(top) {
  const pick = (k, list) => `<div class="pick" role="group">${list.map(([v, t]) => `<button data-a="set" data-k="${k}" data-v="${v}" class="${S.set[k] === v ? 'on' : ''}" aria-pressed="${S.set[k] === v}">${t}</button>`).join('')}</div>`;
  const sw = (k, t, s) => `<button class="it ${S.set[k] ? 'on' : ''}" data-a="sw" data-k="${k}" role="switch" aria-checked="${S.set[k]}"><span>${t}<small>${s}</small></span><i class="sw"></i></button>`;
  paint(`<h1>Réglages</h1>
    <h2>Durées</h2><div class="grp"><div class="set">Tenir une position${pick('hold', [[.67, 'Court'], [1, 'Normal'], [1.5, 'Long']])}<p class="soft" style="font-size:15px;margin-top:8px">Soir chevilles : ${minutes('A')} min. Soir hanches : ${minutes('B')} min.${Math.max(minutes('A'), minutes('B')) > 25 ? ' Au-dessus de 25 min : reviens à Normal si c’est trop.' : ''}</p></div>
      <div class="set">Temps pour se préparer${pick('prep', [[5, '5 s'], [10, '10 s'], [15, '15 s'], [20, '20 s']])}</div>
      <div class="set">Repos avec les poids${pick('rest', [[45, '45 s'], [60, '60 s'], [75, '75 s'], [90, '90 s']])}</div></div>
    <h2>Rythme</h2><p class="soft">Aucun jour fixe : les deux circuits alternent à chaque séance. Si tu rates un soir, tu reprends où tu en étais. Pour les poids, appuie sur « Faire les poids », avec au moins un jour entre deux.</p>
    <h2>Son</h2><div class="grp">${sw('son', 'Signaux sonores', 'À chaque changement')}${sw('voix', 'Voix', 'Annonce l’exercice et le côté')}</div>
    <h2>Sauvegarde</h2><p class="soft">Tes données et tes photos sont seulement sur ce téléphone. Sauvegarde-les une fois par mois dans Fichiers.</p>
    <button class="sec" data-a="export">Sauvegarder</button><button class="sec" data-a="import">Restaurer une sauvegarde</button><input type="file" id="back" accept=".json,application/json" hidden>
    <h2>Sécurité</h2>${SAFE}`, top, top);
}
async function backup() {
  let ph = []; try { ph = await photos.all(); } catch { }
  const name = `mobilite-${today()}.json`, f = new File([JSON.stringify({ app: 'mobilite', data: S, photos: ph })], name, { type: 'application/json' });
  const r = await ask('Sauvegarde prête', `<p>${plur(S.log.length, 'séance')} et ${plur(ph.length, 'photo')}. Choisis « Enregistrer dans Fichiers ».</p>`, [['Enregistrer', 'ok'], ['Annuler', 'no']]);
  if (r !== 'ok') return;
  try { if (navigator.canShare?.({ files: [f] }) && navigator.maxTouchPoints) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function restore(file) {
  let o, d, ph;
  try { o = JSON.parse(await file.text()); d = o.app === 'mobilite' && clean(o.data); ph = (Array.isArray(o.photos) ? o.photos : []).filter(p => p && Number.isFinite(p.id) && POS.some(q => q.id === p.pos) && /^\d{4}-\d\d-\d\d$/.test(p.d) && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.img)).map(({ id, pos, d, img }) => ({ id, pos, d, img })); } catch { }
  if (!d) return ask('Fichier non reconnu', '<p>Choisis un fichier « mobilite-….json » créé par cette application.</p>', [['Compris', 'ok']]);
  const r = await ask('Remplacer les données ?', `<p>La sauvegarde contient ${plur(d.log.length, 'séance')} et ${plur(ph.length, 'photo')}. Elle remplace tout ce qui est sur ce téléphone.</p>`, [['Remplacer', 'ok'], ['Annuler', 'no']]);
  if (r !== 'ok') return;
  try { await photos.replace(ph); S = d; if (!save()) throw 0; } catch { return ask('Restauration incomplète', '<p>La place manque sur le téléphone.</p>', [['Compris', 'ok']]); }
  await ask('Données restaurées', '', [['Parfait', 'ok']]); show('regl');
}

// ---------- Boutons ----------
let photoPos = null;
const ACT = {
  async start(b) {
    const p = b.dataset.p;
    if (p === 'K' && !S.pelv) {
      const r = await ask('Avant de commencer', '<p style="font-size:18px">Serre comme pour retenir un gaz, sans serrer les fesses ni le ventre. Relâche complètement à chaque fois.</p><div class="warn"><b>Ne fais pas ces contractions</b>si tu as des douleurs au bassin, du mal à uriner ou mal pendant les rapports. Vois d’abord un médecin ou un kiné spécialisé, et aussi en cas de fuites.</div>', [["J'ai compris", 'ok'], ['Pas maintenant', '']]);
      if (r !== 'ok') return; S.pelv = true; save();
    }
    start(p);
  }, forget: () => { forget(); show('jour'); },
  resume: () => { const r = resumeInfo(); r ? start(r.p, r) : show('jour'); },
  async change() { const r = await ask('Quelle séance ?', '', [...['A', 'B', 'P', 'L', 'K'].map(p => [`${PROG[p].n}, ${minutes(p)} min`, p]).sort((a, b) => (b[1] === program()) - (a[1] === program())), ['Annuler', '']]); if (r) { chosen = r; show('jour'); } },
  pick(b) { chosen = b.dataset.p || null; show('jour'); },
  photos: () => show('prog'),
  pause(b) { run.on = !run.on; run.last = performance.now(); wakeAudio(); b.textContent = run.on ? 'Pause' : 'Reprendre'; },
  next: () => finish(run.steps[run.i]),
  skip() { const s = run.steps[run.i]; if (!run.done.includes(s.x)) run.skip.push(s.x); let j = run.i + 1; while (j < run.steps.length && run.steps[j].item === s.item) j++; run.on = true; run.i = j; if (j >= run.steps.length) return run.done.length ? wrap() : (leave(), show('jour')); enter(); },
  easy() { const x = run.steps[run.i].x; if (lvl(x) > 0) { S.lv[x] = lvl(x) - 1; S.ok[x] = 0; save(); run.steps = plan(run.p).steps; } const ms = run.ms, b = run.beeped; enter(); if (run.steps[run.i].duo) return; run.ms = ms; run.beeped = b; clock(); $('#unit').textContent = EX[x].lv[lvl(x)]; },
  kg(b) { const x = run.steps[run.i].x, v = S.kg[x] || 0; S.kg[x] = Math.max(0, Math.min(200, v + Number(b.dataset.v) * (v >= 20 && !(v === 20 && b.dataset.v < 0) ? 2.5 : 1))); save(); $('#kg').textContent = kgTxt(x); },
  quit,
  rate(b) { run.rate[b.dataset.k] = Number(b.dataset.v); vEnd(false); },
  where(b) { const w = run.rate.where, i = w.indexOf(b.dataset.x); i < 0 ? w.push(b.dataset.x) : w.splice(i, 1); vEnd(false); },
  clean(b) { run.rate.clean[b.dataset.x] = !run.rate.clean[b.dataset.x]; vEnd(false); },
  save: saveRun,
  bonus() { S.log.push({ d: today(), p: run.p, min: Math.max(1, Math.round(run.spent / 60e3)), diff: run.rate.diff ?? 5, pain: run.rate.pain ?? 0, done: run.done }); save(); const p = run.p; leave(); start('b' + p, null, p); },
  prop(b) { const p = props[b.dataset.i]; p.on = !p.on; vProps(false); },
  props() { props.forEach(p => { S.ok[p.x] = 0; if (p.on) S.lv[p.x] = p.to; }); save(); show('jour'); },
  exo: b => vExo(b.dataset.x), back: () => show('exos'),
  lv(b) { S.lv[b.dataset.x] = Number(b.dataset.v); S.ok[b.dataset.x] = 0; save(); vExo(b.dataset.x, false); },
  fait(b) { const id = b.dataset.x; S.fait[id] = !isFait(id, EX[id] && EX[id].fait); save(); vExo(id, false); },
  mon(b) { const [y, m] = month.split('-').map(Number), d = new Date(y, m - 1 + Number(b.dataset.v), 1, 12); month = key(d).slice(0, 7); vProg(false); },
  check(b) { const c = { d: today(), pos: b.dataset.p, v: Number(b.dataset.v) }; S.checks = S.checks.filter(k => !(k.d === c.d && k.pos === c.pos)); S.checks.push(c); save(); vProg(false); },
  photo(b) { photoPos = b.dataset.p; $('#file').click(); },
  async delphoto(b) { if (await ask('Supprimer cette photo ?', '<p>Elle sera effacée pour de bon.</p>', [['Garder', 'no'], ['Supprimer', 'ok']]) === 'ok') { await photos.del(Number(b.dataset.id)); vProg(false); } },
  set(b) { const k = b.dataset.k, v = Number(b.dataset.v); S.set[k] = v; save(); vRegl(false); },
  sw(b) { const k = b.dataset.k; S.set[k] = !S.set[k]; save(); wakeAudio(); if (S.set[k]) k === 'son' ? snd.go() : say('Voix activée'); vRegl(false); },
  export: backup, import: () => $('#back').click(),
};
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b); });
app.addEventListener('input', e => { if (e.target.matches('[data-cmp]')) e.target.previousElementSibling.style.setProperty('--x', e.target.value + '%'); });
app.addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (!f) return; const id = e.target.id; e.target.value = ''; id === 'file' ? addPhoto(f, photoPos) : restore(f); });

// ---------- Démarrage ----------
show('jour');
if (!S.hello) ask('Avant de commencer', `<p style="font-size:18px">On étire et on renforce, lentement. Ça tire, mais ça ne fait pas mal.</p>${SAFE}`, [["J'ai compris", 'ok']]).then(r => { if (r === 'ok') { S.hello = true; save(); } });
let seen = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !run && seen !== today()) { seen = today(); chosen = null; show(); } });
if ('serviceWorker' in navigator && location.protocol !== 'file:' && (location.hostname !== 'localhost' || location.search === '?sw')) navigator.serviceWorker.register('sw.js').catch(() => { });
