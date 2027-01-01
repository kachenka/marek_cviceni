'use strict';
const $ = (q) => document.querySelector(q), app = $('#app'), KEY = 'kettlebell.v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const pad = (n) => String(n).padStart(2, '0');
const fmt = (s) => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));
const plural = (n, a, b, c) => n + ' ' + (n === 1 ? a : n > 1 && n < 5 ? b : c);
const series = (n) => plural(n, 'série', 'série', 'sérií');

// ---------- Data ----------
// Cviky, odkazy a výchozí nastavení jsou v cviky.json. Vlastní data uživatele (kalendář, poznámky, úpravy)
// jsou uložená v telefonu také jako JSON, v nastavení jdou stáhnout a zase načíst.
const DATA = await fetch('cviky.json?v=' + window.APP_V).then((r) => { if (!r.ok) throw 0; return r.json(); }).catch(() => null);
if (!DATA) { app.innerHTML = '<h1>Nepodařilo se načíst cviky</h1><div>Zkontroluj připojení a zkus to znovu.</div><a class="btn" href="">Zkusit znovu</a>'; throw new Error('cviky.json'); }
const dkey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => parse(dkey(new Date()));
function parseYT(url) {
  const s = String(url || '').trim();
  const m = s.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/);
  return m && { v: m[1], t: /\/shorts\//.test(s) ? 1 : 0 };
}
const ytUrl = (x) => !x.v ? '' : x.t ? 'https://www.youtube.com/shorts/' + x.v : 'https://www.youtube.com/watch?v=' + x.v;
// n = název, m = co posiluje, cue = pokyn, v/t = video a zda je na výšku, f = animace
const LIB = DATA.cviky.map((c) => ({ id: c.id, n: c.nazev, m: c.posiluje, cue: c.pokyn, ...(parseYT(c.video) || { v: '', t: 0 }), f: c.animace }));
const SWAP = Object.fromEntries(Object.entries(DATA.vymenenaVidea || {}).map(([k, u]) => [k, parseYT(u)]));
const DEF = () => {
  const d = DATA.vychozi;
  return {
    set: { rounds: d.serie, work: d.cvikSekund, rest: d.pauzaMeziCviky, pause: d.pauzaMeziSeriemi, sound: d.zvuk },
    days: d.treninkoveDny.map((x) => ['ne', 'po', 'ut', 'st', 'ct', 'pa', 'so'].indexOf(x)).filter((x) => x >= 0), start: dkey(today()),
    ex: d.cviky.map((id) => LIB.find((x) => x.id === id)).filter(Boolean).map((x) => ({ ...x })), log: {}, plan: {},
  };
};
const LIMIT = { rounds: [3, 10, 1], work: [10, 120, 5], rest: [0, 60, 5], pause: [0, 180, 5] };
// Převezme data z telefonu nebo ze souboru a zahodí, co nedává smysl. Vrací null, když to nejsou naše data.
function clean(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.ex)) return null;
  const S = DEF(), day = /^\d{4}-\d{2}-\d{2}$/, txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', obj = (v) => v && typeof v === 'object' ? Object.entries(v) : [];
  const ex = o.ex.filter((x) => x && typeof x.n === 'string' && x.n.trim()).slice(0, 50).map((x) => {
    const own = LIB.find((l) => l.id === x.id), y = { id: txt(x.id, 40) || 'c0', n: txt(x.n, 60), m: txt(x.m, 60), cue: txt(x.cue, 160), v: /^[\w-]{11}$/.test(x.v) ? x.v : '', t: x.t ? 1 : 0 };
    y.f = own ? own.f : Anim.has(x.f) && x.f2 ? x.f : 'none'; if (x.f2) y.f2 = 1;
    return { ...y, ...(SWAP[y.v] || {}) };
  });
  if (!ex.length) return null;
  S.ex = ex;
  for (const k in LIMIT) { const v = Math.round(Number(o.set && o.set[k])); if (Number.isFinite(v)) S.set[k] = Math.min(LIMIT[k][1], Math.max(LIMIT[k][0], v)); }
  if (o.set && typeof o.set.sound === 'boolean') S.set.sound = o.set.sound;
  if (Array.isArray(o.days)) { const d = [...new Set(o.days)].filter((x) => Number.isInteger(x) && x >= 0 && x < 7); if (d.length) S.days = d; }
  if (day.test(o.start)) S.start = o.start;
  for (const [k, v] of obj(o.log)) if (day.test(k) && v && ['done', 'miss', ''].includes(v.s)) { S.log[k] = { s: v.s }; if (v.note) S.log[k].note = txt(v.note, 500); }
  for (const [k, v] of obj(o.plan)) if (day.test(k)) S.plan[k] = !!v;
  return S;
}
let S = DEF();
try { S = clean(JSON.parse(localStorage.getItem(KEY))) || S; } catch {}
let saveFailed = false;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; } catch { saveFailed = true; } };
save();
const total = (r = S.set.rounds) => { const n = S.ex.length, s = S.set; return r * n * s.work + r * (n - 1) * s.rest + (r - 1) * s.pause; };

const DNY = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
const MES = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];
const MES2 = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const long = (d) => DNY[d.getDay()] + ' ' + d.getDate() + '. ' + MES2[d.getMonth()];
const isPlan = (d) => { const k = dkey(d); return k in S.plan ? S.plan[k] : k >= S.start && S.days.includes(d.getDay()); };
const status = (d) => (S.log[dkey(d)] || {}).s || '';
const weekOf = (d) => Array.from({ length: 7 }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7 + i));
const weekDone = (d) => weekOf(d).filter((x) => status(x) === 'done').length;
const of = (n) => ([1, 5, 6].includes(n) ? ' z ' : ' ze ') + n;
const weekText = (d) => weekDone(d) + of(S.days.length);

// ---------- Ukázka cviku ----------
const fig = (x) => Anim.still(x.f, 'fig');
const link = (x) => x.v ? `<a class="link" href="${ytUrl(x)}" target="_blank" rel="noopener" data-a="video">Video na YouTube</a>` : '';
const noAnim = (x) => x.f === 'none' ? 'Vlastní cvik nemá animaci' : '';
const showAnim = (x) => { Anim.play($('#stage'), x.f, 'Ukázka cviku: ' + esc(x.n)); $('#cap').textContent = noAnim(x); };
const STAGE = '<div class="stage"><div id="stage"></div><div id="cap" class="cap"></div></div>';

// ---------- Zvuk a displej ----------
let audio = null, lock = null;
function unlockAudio() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} }
function beep(f, len = 0.12, at = 0) {
  if (!S.set.sound || !audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
  o.frequency.value = f; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
}
async function keepAwake(on) {
  try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; if (!W) lock.release(); } else if (!on && lock) await lock.release(); } catch {}
}

// ---------- Trénink ----------
let W = null, doneInfo = null;
function phases() {
  const out = [{ t: 'prep', s: 5, e: 0, r: 0 }], { rounds, work, rest, pause } = S.set, n = S.ex.length;
  for (let r = 0; r < rounds; r++) for (let e = 0; e < n; e++) {
    out.push({ t: 'work', s: work, e, r });
    if (e < n - 1) { if (rest) out.push({ t: 'rest', s: rest, e: e + 1, r }); }
    else if (r < rounds - 1 && pause) out.push({ t: 'pause', s: pause, e: 0, r });
  }
  return out;
}
function startWorkout() {
  unlockAudio();
  W = { ph: phases(), i: -1, left: 0, run: true, at: performance.now(), beeped: 0, shown: -1 };
  location.hash = 'trenink';
}
function viewWorkout() {
  if (!W) return go('');
  app.innerHTML = `<div class="row sp b"><span id="ser"></span><span id="rem"></span></div><div class="bars" id="bars" aria-hidden="true"></div>
${STAGE}
<div><div class="soft" id="kind" aria-live="polite"></div><h1 id="name" style="font-size:36px"></h1><div class="soft" id="cue" style="margin-top:6px"></div><div id="vid"></div></div>
<div class="row" style="align-items:flex-end"><div class="clock" id="clock" role="timer"></div><div style="font-size:18px" id="of"></div></div>
<div class="soft" id="next"></div>
<div class="bottom col"><div class="two"><button class="btn line" data-a="pause" id="pb">Pozastavit</button><button class="btn" data-a="skip" id="sk">Další</button></div><button class="link soft" style="align-self:center" data-a="quit">Ukončit trénink</button></div>
<dialog id="dlg"><div class="col"><div class="b" style="font-size:20px">Ukončit trénink?</div><div>Rozdělaný trénink se neuloží.</div><button class="btn" data-a="stay">Pokračovat</button><button class="btn line" data-a="leave">Ukončit</button></div></dialog>`;
  $('#dlg').addEventListener('close', () => { if (W && W.resume) setRun(true); });
  if (W.i < 0) enter(0); else { W.shown = -1; enter(W.i, true); }
  clearInterval(W.int); W.int = setInterval(tick, 200);
  keepAwake(true);
}
function enter(i, keep) {
  const p = W.ph[i], x = S.ex[p.e], s = S.set;
  W.i = i; if (!keep) { W.left += p.s; W.beeped = 0; }
  const rest = p.t !== 'work', n = W.ph.slice(i + 1).find((q) => q.t === 'work'), after = W.ph[i + 1];
  document.body.className = rest ? 'rest' : 'dark';
  $('#ser').textContent = 'Série ' + (p.r + 1) + ' z ' + s.rounds + (p.t === 'pause' ? ' hotová' : '');
  $('#bars').innerHTML = Array.from({ length: s.rounds }, (_, k) => `<i class="${k <= p.r ? 'on' : ''}"></i>`).join('');
  $('#kind').textContent = p.t === 'work' ? 'Cvik ' + (p.e + 1) + ' z ' + S.ex.length : p.t === 'prep' ? 'Začínáme. První cvik:' : p.t === 'rest' ? 'Pauza. Připrav se na:' : 'Pauza mezi sériemi. Připrav se na:';
  $('#name').textContent = x.n; $('#cue').textContent = x.cue || '';
  $('#of').textContent = p.t === 'work' ? 'z ' + p.s + ' s' : 'do začátku cviku';
  $('#next').textContent = p.t !== 'work' ? '' : !after ? 'Poslední cvik!' : after.t === 'work' ? 'Potom: ' + S.ex[n.e].n : 'Potom: ' + after.s + ' s pauza, ' + S.ex[n.e].n;
  $('#sk').textContent = rest ? 'Přeskočit' : 'Další'; $('#sk').className = rest ? 'btn ink' : 'btn';
  const show = p.r + ':' + p.e; if (W.shown !== show) { W.shown = show; showAnim(x); $('#vid').innerHTML = link(x); }
  if (!keep) { if (p.t === 'work') { beep(1050, 0.4); navigator.vibrate?.(200); } else if (p.t !== 'prep') { beep(520, 0.18); beep(520, 0.18, 0.25); navigator.vibrate?.([80, 80, 80]); } }
  paint();
}
function paint() {
  const left = Math.max(0, Math.ceil(W.left - 1e-6)), p = W.ph[W.i];
  $('#clock').textContent = p.t === 'work' ? fmt(left) : left;
  const rest = W.ph.slice(W.i + 1).reduce((a, q) => a + q.s, 0) + (p.t === 'prep' ? 0 : left);
  $('#rem').textContent = 'zbývá ' + fmt(rest);
}
function tick() {
  const now = performance.now(), dt = (now - W.at) / 1000; W.at = now;
  if (!W.run) return;
  W.left -= dt;
  while (W.left <= 0) { if (W.i + 1 >= W.ph.length) return finish(); enter(W.i + 1); }
  const c = Math.ceil(W.left);
  if (c <= 3 && c !== W.beeped) { W.beeped = c; beep(760, 0.09); }
  paint();
}
function setRun(on) {
  if (!W || W.run === on) return;
  W.run = on; W.at = performance.now(); if (on) { W.resume = false; unlockAudio(); }
  const b = $('#pb'); if (b) b.textContent = on ? 'Pozastavit' : 'Pokračovat';
  Anim.run(on);
  keepAwake(on);
}
function stopWorkout() { if (W) clearInterval(W.int); W = null; keepAwake(false); Anim.stop(); }
function finish() {
  doneInfo = { r: S.set.rounds, n: S.ex.length, t: total() };
  beep(660, 0.2); beep(880, 0.2, 0.2); beep(1100, 0.5, 0.4);
  stopWorkout(); location.replace('#hotovo');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) setRun(false); });

// ---------- Obrazovky ----------
const back = (h = '') => `<a class="link back" href="#${h}">← Zpět</a>`;
const ICO = { up: 'M10 16V4M5 9l5-5 5 5', down: 'M10 4v12M5 11l5 5 5-5', swap: 'M4 7h12l-3-3M16 13H4l3 3', del: 'M5 5l10 10M15 5L5 15', prev: 'M12 4l-6 6 6 6', next: 'M8 4l6 6-6 6' };
const sq = (a, label, d, off, v = '') => `<button class="sq" data-a="${a}" data-v="${v}" aria-label="${esc(label)}" ${off ? 'disabled' : ''}><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${ICO[d]}"/></svg></button>`;
const warn = () => saveFailed ? '<div class="err">Prohlížeč nedovolil uložit data. Nejspíš je zapnutý anonymní režim.</div>' : '';

function viewHome() {
  const t = today(), st = status(t), plan = isPlan(t), s = S.set;
  const days = weekOf(t).filter((d) => isPlan(d) || status(d));
  let nx = null; for (let i = 1; i < 60 && !nx; i++) { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i); if (isPlan(d) && !status(d)) nx = d; }
  const word = (d) => ({ done: 'Odcvičeno', miss: 'Vynecháno' })[status(d)] || (+d === +t ? 'Dnes' : d < t ? 'Nezapsáno' : 'V plánu');
  app.innerHTML = `<h1 style="font-size:44px">${st === 'done' ? 'Pro dnešek hotovo' : plan ? 'Dnešní trénink' : 'Kettlebell trénink'}</h1>${warn()}
<div class="week">${days.map((d) => `<button class="${+d === +t ? 'now' : ''}" data-a="day" data-v="${dkey(d)}"><b class="b">${DNY[d.getDay()]}</b><span>${word(d)}</span></button>`).join('')}</div>
${nx && (!plan || st) ? `<div class="b">Další trénink: ${long(nx).toLowerCase()}</div>` : ''}
<div>${plural(S.ex.length, 'cvik', 'cviky', 'cviků')} po ${s.work} s, celé ${s.rounds}× dokola. Mezi cviky ${s.rest} s pauza, mezi sériemi ${s.pause} s.</div>
<div class="card">${S.ex.map((x) => `<div class="row" style="padding:3px 0">${fig(x)}<div><div class="b">${esc(x.n)}</div><div class="m">${esc(x.m)}</div></div></div>`).join('')}</div>
<div class="row sp"><a class="link" href="#videa">Ukázky cviků</a><a class="link" href="#upravit">Upravit cviky</a><a class="link" href="#kalendar">Kalendář</a></div>
${Install.can() ? '<button class="link" data-a="install">Přidat aplikaci na plochu</button>' : ''}
<div class="bottom col"><a href="#nastaveni" class="row sp blue" style="min-height:52px;padding:0 16px;border-radius:14px;text-decoration:none"><span>${series(s.rounds)}, celkem ${fmt(total())}</span><span style="text-decoration:underline">Změnit</span></a><button class="btn" data-a="start">Začít cvičit</button></div>`;
}

let open = -1;
function viewVideos() {
  app.innerHTML = `${back()}<h1>Ukázky cviků</h1><div class="col" style="gap:8px">${S.ex.map((x, i) => `<div class="card" style="padding:6px 14px"><button class="row" style="width:100%;min-height:58px;border:0;background:none;padding:0;text-align:left" data-a="open" data-v="${i}" aria-expanded="${open === i}">${fig(x)}<span class="grow"><span class="b" style="display:block">${esc(x.n)}</span><span class="m">${esc(x.m)}</span></span><span class="b" style="text-decoration:underline">${open === i ? 'Zavřít' : 'Ukázat'}</span></button>${open === i ? `<div style="padding:6px 0 4px">${STAGE}${x.cue ? `<div style="margin-top:8px">${esc(x.cue)}</div>` : ''}${link(x)}</div>` : ''}</div>`).join('')}</div>`;
  if (S.ex[open]) showAnim(S.ex[open]);
}

const unit = { rounds: '', work: ' s', rest: ' s', pause: ' s' };
function viewSettings() {
  const s = S.set, n = S.ex.length;
  const st = (k, l) => `<div class="row step" style="gap:8px"><div class="b grow">${l}</div><button class="sq" data-a="step" data-v="${k},-1" aria-label="${l}: ubrat" ${s[k] <= LIMIT[k][0] ? 'disabled' : ''}>−</button><div class="val" aria-live="polite">${s[k]}${unit[k]}</div><button class="sq" data-a="step" data-v="${k},1" aria-label="${l}: přidat" ${s[k] >= LIMIT[k][1] ? 'disabled' : ''}>+</button></div>`;
  app.innerHTML = `${back()}<h1>Nastavení časovače</h1>${warn()}
<div class="card blue"><div class="b">Celý trénink potrvá</div><div class="big">${fmt(total())}</div><div>${series(s.rounds)}, v každé ${plural(n, 'cvik', 'cviky', 'cviků')}</div></div>
<div class="card col">${st('rounds', 'Počet sérií')}${st('work', 'Délka cviku')}${st('rest', 'Pauza mezi cviky')}${st('pause', 'Pauza mezi sériemi')}</div>
<div class="chips">${[3, 4, 5].map((r) => `<button data-a="rounds" data-v="${r}" aria-pressed="${r === s.rounds}">${series(r)}<br>${fmt(total(r))}</button>`).join('')}</div>
<div class="card col"><div class="b">Obvyklé tréninkové dny</div><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button data-a="wday" data-v="${d}" aria-pressed="${S.days.includes(d)}" aria-label="${DNY[d]}">${DNY[d].slice(0, 2)}</button>`).join('')}</div><div class="m">Jeden konkrétní trénink přesuneš v kalendáři.</div></div>
<label class="row sp" style="min-height:44px"><span class="b">Zvukové signály</span><input type="checkbox" id="sound" ${s.sound ? 'checked' : ''} style="width:28px;height:28px;min-height:0;margin:0;accent-color:#14213D"></label>
<div class="card col"><div class="b">Záloha dat</div><div class="m">Kalendář, poznámky, cviky i nastavení v jednom souboru JSON. Hodí se při přechodu na jiný telefon nebo adresu.</div><div class="two"><button class="btn line" data-a="export">Stáhnout</button><button class="btn line" data-a="import">Načíst</button></div><input type="file" id="file" accept=".json,application/json" hidden><div id="imp" role="status"></div></div>
<a class="btn bottom" href="#">Hotovo</a>`;
}

let pickAt = -1, editAt = -1;
function viewEdit() {
  const n = S.ex.length;
  app.innerHTML = `${back()}<h1>Úprava cviků</h1>${warn()}<div class="row sp blue" style="border-radius:14px;padding:10px 16px"><span class="b">${plural(n, 'cvik', 'cviky', 'cviků')}, ${series(S.set.rounds)}</span><span style="font:700 36px/1 'Barlow Condensed',sans-serif">${fmt(total())}</span></div>
<div class="col" style="gap:6px">${S.ex.map((x, i) => `<div class="row" style="background:#fff;border-radius:14px;padding:8px 10px 8px 14px;gap:5px"><button class="link grow" style="line-height:1.2;overflow-wrap:anywhere" data-a="edit" data-v="${i}">${esc(x.n)}</button>${sq('move', 'Posunout nahoru: ' + x.n, 'up', !i, i + ',-1')}${sq('move', 'Posunout dolů: ' + x.n, 'down', i === n - 1, i + ',1')}${sq('swap', 'Vyměnit: ' + x.n, 'swap', false, i)}${sq('del', 'Odebrat: ' + x.n, 'del', n === 1, i)}</div>`).join('')}</div>
<div class="m">Ťuknutím na název změníš popis, animaci nebo odkaz na video.</div>
<div class="bottom col"><button class="btn line" data-a="add">Přidat cvik</button><a class="btn" href="#">Hotovo</a></div>`;
}
const form = (x, btn, adv) => `<form class="col" id="exf" novalidate><label>Název<input id="f-n" maxlength="60" value="${esc(x.n)}"></label><label>Co posiluje (nepovinné)<input id="f-m" maxlength="60" value="${esc(x.m)}"></label>${LIB.some((l) => l.id === x.id) ? '' : `<label>Animace<select id="f-f"><option value="">Bez animace</option>${LIB.map((l) => `<option value="${l.f}" ${x.f === l.f ? 'selected' : ''}>Stejný pohyb jako ${esc(l.n)}</option>`).join('')}</select></label>`}<label>Odkaz na video z YouTube (nepovinné)<input id="f-v" type="url" inputmode="url" value="${esc(ytUrl(x))}"></label>${adv ? `<label>Pokyn při cvičení (nepovinné)<textarea id="f-c" rows="2" maxlength="160">${esc(x.cue)}</textarea></label>` : ''}<div class="err" id="f-e" role="alert"></div><button class="btn ink">${btn}</button></form>`;
function viewPick() {
  const used = new Set(S.ex.map((x) => x.id)), free = LIB.filter((x) => !used.has(x.id));
  app.innerHTML = `${back('upravit')}<h1>${pickAt < 0 ? 'Přidat cvik' : 'Vyměnit cvik'}</h1>
${free.length ? `<div class="card" style="padding:6px 16px">${free.map((x) => `<button class="row" style="width:100%;min-height:60px;border:0;background:none;padding:0;text-align:left" data-a="pick" data-v="${x.id}">${fig(x)}<span class="grow"><span class="b" style="display:block">${esc(x.n)}</span><span class="m">${esc(x.m)}</span></span><span class="b" style="text-decoration:underline">Vybrat</span></button>`).join('')}</div>` : ''}
<div class="card blue col"><div class="b" style="font-size:19px">Vlastní cvik</div>${form({}, 'Použít vlastní cvik')}</div>`;
}
function viewExercise() {
  const x = S.ex[editAt]; if (!x) return go('upravit');
  app.innerHTML = `${back('upravit')}<h1>Upravit cvik</h1><div class="card">${form(x, 'Uložit', true)}</div>`;
}
app.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const val = (id) => ($(id)?.value || '').trim(), err = (t) => { $('#f-e').textContent = t; };
  const n = val('#f-n'), url = val('#f-v'), y = url ? parseYT(url) : { v: '', t: 0 };
  if (!n) return err('Napiš název cviku.');
  if (!y) return err('Tohle nevypadá jako odkaz na video z YouTube.');
  const edit = location.hash === '#cvik', old = edit ? S.ex[editAt] : null;
  const x = { ...(old || { id: 'c' + Date.now() }), n, m: val('#f-m'), ...y };
  if ($('#f-f')) { x.f = val('#f-f') || 'none'; if (x.f === 'none') delete x.f2; else x.f2 = 1; }
  if (edit) {
    Object.assign(x, { cue: val('#f-c') }); S.ex[editAt] = x;
  } else put(x);
  save(); go('upravit');
});
function put(x) { if (pickAt < 0) S.ex.push(x); else S.ex[pickAt] = x; }

const C = { y: 0, m: 0, sel: '', mv: false, msg: '' };
function calTo(k) { const d = parse(k); Object.assign(C, { y: d.getFullYear(), m: d.getMonth(), sel: k, mv: false, msg: '' }); }
function viewCal() {
  if (!C.sel) calTo(dkey(today()));
  const t = today(), lead = (new Date(C.y, C.m, 1).getDay() + 6) % 7, len = new Date(C.y, C.m + 1, 0).getDate(), sel = parse(C.sel), cur = S.log[C.sel] || {}, can = sel <= t && !C.mv, plan = isPlan(sel);
  let cells = '<span></span>'.repeat(lead);
  for (let n = 1; n <= len; n++) {
    const d = new Date(C.y, C.m, n), k = dkey(d), s = status(d), p = isPlan(d);
    cells += `<button data-a="cal" data-v="${k}" class="${s || (p ? 'plan' : '')} ${k === C.sel ? 'sel' : ''} ${+d === +t ? 'today' : ''}" aria-label="${long(d)}${s === 'done' ? ', odcvičeno' : s === 'miss' ? ', vynecháno' : p ? ', naplánováno' : ''}${s === 'miss' && S.log[k].note ? ', s poznámkou' : ''}" aria-pressed="${k === C.sel}">${n}<i>${s === 'done' ? '✓' : s === 'miss' ? '✕' : p ? '•' : ''}</i></button>`;
  }
  const miss = Object.keys(S.log).filter((k) => S.log[k].s === 'miss' && S.log[k].note && k.startsWith(C.y + '-' + pad(C.m + 1) + '-') && k !== C.sel).sort();
  app.innerHTML = `<div>${back()}<h1>Kalendář</h1></div>${warn()}
<div class="row sp">${sq('mon', 'Předchozí měsíc', 'prev', false, -1)}<span class="b" style="font-size:19px" aria-live="polite">${MES[C.m]} ${C.y}</span>${sq('mon', 'Další měsíc', 'next', false, 1)}</div>
<div><div class="cal m" style="margin-bottom:4px">${['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map((d) => `<span>${d}</span>`).join('')}</div><div class="cal">${cells}</div></div>
<div class="m">✓ odcvičeno, ✕ vynecháno, • naplánováno</div>
<div class="card col"><div class="row sp"><span class="b" style="font-size:19px">${long(sel)}</span><span>týden: ${weekText(sel)}</span></div>
${C.mv ? `<div role="status">${C.msg || 'Ťukni v kalendáři na den, kam chceš trénink přesunout.'}</div><button class="btn line" data-a="mvno">Nepřesouvat</button>` : ''}
${can ? `<div class="two"><button class="btn line done" data-a="mark" data-v="done" aria-pressed="${cur.s === 'done'}">Odcvičeno</button><button class="btn line miss" data-a="mark" data-v="miss" aria-pressed="${cur.s === 'miss'}">Vynecháno</button></div>` : ''}
${can && cur.s === 'miss' ? `<label class="b">Proč?<textarea id="note" rows="2" maxlength="500">${esc(cur.note)}</textarea></label>` : ''}
${sel > t && !C.mv ? `<div>${plan ? 'Naplánovaný trénink. Zapsat půjde, až ten den přijde.' : 'Na tenhle den není nic naplánováno.'}</div>` : ''}
${plan && !cur.s && !C.mv ? '<button class="btn" data-a="mv">Přesunout na jiný den</button>' : ''}</div>
${miss.length ? `<div class="card col"><div class="b">Proč se vynechalo</div>${miss.map((k) => `<div><span class="b">${parse(k).getDate()}. ${C.m + 1}.</span> ${esc(S.log[k].note)}</div>`).join('')}</div>` : ''}`;
}

function viewDone() {
  if (!doneInfo) return go('');
  document.body.className = 'dark';
  const t = today(), had = status(t) === 'done', w = weekDone(t) + (had ? 0 : 1), g = S.days.length;
  app.innerHTML = `<h1 style="font-size:58px;margin-top:40px">Hotovo.<br>Máš to za sebou.</h1><div style="font-size:20px">${series(doneInfo.r)}, ${plural(doneInfo.r * doneInfo.n, 'cvik', 'cviky', 'cviků')}, ${fmt(doneInfo.t)}.</div>
<div class="card" style="background:#22315A"><div class="b">${w >= g ? 'Tento týden splněno' : 'Tento týden ' + w + of(g)}</div><div class="bars" style="margin-top:12px">${Array.from({ length: g }, (_, i) => `<i class="${i < w ? 'on' : ''}"></i>`).join('')}</div></div>
<div class="bottom col"><button class="btn" data-a="tickoff">Odškrtnout v kalendáři</button><a class="link" style="align-self:center" href="#">Zpět na přehled</a></div>`;
}

// ---------- Ovládání ----------
const go = (h) => { if (location.hash.slice(1) === h) render(); else location.hash = h; };
const A = {
  start: startWorkout,
  install: () => Install.open(),
  pause: () => { W.resume = false; setRun(!W.run); },
  skip: () => { W.left = 0; if (W.i + 1 >= W.ph.length) finish(); else enter(W.i + 1); },
  quit: () => { W.resume = W.run; setRun(false); $('#dlg').showModal(); },
  stay: () => $('#dlg').close(),
  leave: () => { W.resume = false; stopWorkout(); go(''); },
  day: (v) => { calTo(v); go('kalendar'); },
  open: (v) => { open = open === +v ? -1 : +v; },
  step: (v) => { const [k, d] = v.split(','), [lo, hi, by] = LIMIT[k]; S.set[k] = Math.min(hi, Math.max(lo, S.set[k] + d * by)); save(); },
  rounds: (v) => { S.set.rounds = +v; save(); },
  wday: (v) => { const d = +v, on = S.days.includes(d); if (on && S.days.length === 1) return; S.days = on ? S.days.filter((x) => x !== d) : [...S.days, d]; save(); },
  move: (v) => { const [i, d] = v.split(',').map(Number), l = S.ex; [l[i], l[i + d]] = [l[i + d], l[i]]; save(); },
  swap: (v) => { pickAt = +v; go('vyber'); }, add: () => { pickAt = -1; go('vyber'); }, edit: (v) => { editAt = +v; go('cvik'); },
  del: (v) => { S.ex.splice(+v, 1); save(); },
  pick: (v) => { put({ ...LIB.find((x) => x.id === v) }); save(); go('upravit'); },
  mon: (v) => { const d = new Date(C.y, C.m + +v, 1); C.y = d.getFullYear(); C.m = d.getMonth(); },
  cal: (v) => {
    if (!C.mv) { C.sel = v; return; }
    const d = parse(v);
    if (isPlan(d) || status(d)) { C.msg = 'Na tenhle den už trénink je. Vyber jiný.'; return; }
    S.plan[C.sel] = false; S.plan[v] = true; C.sel = v; C.mv = false; C.msg = ''; save();
  },
  mv: () => { C.mv = true; C.msg = ''; }, mvno: () => { C.mv = false; },
  mark: (v) => { const o = S.log[C.sel] || {}; if (o.s === v) { if (o.note) S.log[C.sel] = { ...o, s: '' }; else delete S.log[C.sel]; } else S.log[C.sel] = { ...o, s: v }; save(); },
  video: () => { if (W) setRun(false); },
  export: async () => {
    const name = 'kettlebell-' + dkey(today()) + '.json', blob = new Blob([JSON.stringify({ aplikace: 'kettlebell', ...S }, null, 2)], { type: 'application/json' });
    const file = new File([blob], name, { type: blob.type }), touch = matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.canShare?.({ files: [file] })) { try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  import: () => $('#file').click(),
  impyes: () => { S = pending; pending = null; save(); render(); $('#imp').textContent = 'Data jsou načtená.'; },
  impno: () => { pending = null; $('#imp').textContent = ''; },
  tickoff: () => { const k = dkey(today()); S.log[k] = { ...S.log[k], s: 'done' }; save(); calTo(k); go('kalendar'); },
};
const RERENDER = new Set(['open', 'step', 'rounds', 'wday', 'move', 'del', 'mon', 'cal', 'mv', 'mvno', 'mark']);
app.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, v = b.dataset.v; A[a](v);
  if (RERENDER.has(a)) { render(); app.querySelector(`[data-a="${a}"][data-v="${v ?? ''}"]:not(:disabled)`)?.focus({ preventScroll: true }); }
});
let pending = null;
app.addEventListener('change', async (ev) => {
  if (ev.target.id !== 'file') return;
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  let o = null; try { if (f.size < 2e6) o = clean(JSON.parse(await f.text())); } catch {}
  if (!$('#imp')) return;
  if (!o) { $('#imp').innerHTML = '<div class="err">V souboru nejsou data z téhle aplikace.</div>'; return; }
  pending = o;
  $('#imp').innerHTML = `<div class="col"><div>V souboru je ${plural(o.ex.length, 'cvik', 'cviky', 'cviků')} a ${plural(Object.keys(o.log).length, 'zápis', 'zápisy', 'zápisů')} v kalendáři. Nahradí všechno, co je teď v telefonu.</div><div class="two"><button class="btn" data-a="impyes">Nahradit</button><button class="btn line" data-a="impno">Nechat být</button></div></div>`;
});
app.addEventListener('input', (ev) => {
  if (ev.target.id === 'note') { S.log[C.sel].note = ev.target.value; save(); }
  if (ev.target.id === 'sound') { S.set.sound = ev.target.checked; save(); }
});
const V = { '': viewHome, videa: viewVideos, nastaveni: viewSettings, upravit: viewEdit, vyber: viewPick, cvik: viewExercise, kalendar: viewCal, trenink: viewWorkout, hotovo: viewDone };
function render() {
  const h = location.hash.slice(1);
  if (h !== 'trenink' && W) stopWorkout();
  if (h !== 'trenink') Anim.stop();
  document.body.className = ''; (V[h] || viewHome)();
}
window.addEventListener('hashchange', () => { open = -1; if (location.hash !== '#kalendar') C.mv = false; render(); scrollTo(0, 0); });
render();

// Nová verze na webu: prohlížeč i aplikace na ploše drží starou v paměti, proto se při otevření zeptáme serveru.
// Během tréninku ani psaní se nic neobnovuje.
async function checkUpdate() {
  if (window.KB_DEMO || W || document.hidden || !['', '#', '#videa'].includes(location.hash)) return;
  try {
    const url = location.pathname, v = ((await (await fetch(url, { cache: 'no-store' })).text()).match(/APP_V = '(\w+)'/) || [])[1];
    if (!v || v === window.APP_V || sessionStorage.getItem('kettlebell.try') === v) return;
    sessionStorage.setItem('kettlebell.try', v);
    await fetch(url, { cache: 'reload' });
    if (!W) location.reload();
  } catch {}
}
document.addEventListener('visibilitychange', checkUpdate);
checkUpdate();
