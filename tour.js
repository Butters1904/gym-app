// ---- Einführung: Der Trainer führt durch die echte App, mit Beispieldaten. Die eigenen Daten bleiben unberührt:
// Solange tour.on gesetzt ist, speichert save() nichts, danach kommt der eigene Stand zurück. Wird die App mittendrin geschlossen, ist auch nichts passiert.
//
// PFLEGE, bei jedem Update mitdenken:
// - Ändert sich ein Knopf oder eine Seite, hier Text und el (was markiert wird) anpassen. Der Browsertest läuft die ganze Einführung ab und meldet jeden Schritt, der nichts mehr findet.
// - Gibt es etwas Großes oder liegt etwas woanders, bekommt der Schritt neu: 'x.y.0' und bei Bedarf nt (Text für alle, die die App schon kennen, zum Beispiel „Das findest du jetzt hier“).
//   Wer aktualisiert, kann sich genau diese Schritte zeigen lassen. Neue Leute sehen immer die ganze Einführung. nurNeu: true heißt, der Schritt kommt nur nach dem Update.
// - test.js verlangt bei jeder Version x.y.0 mindestens einen neuen Schritt oder den Vermerk 'ohne Einführung' in CHANGES.
const tour = { on: false, steps: [], i: 0, miss: [] };

// Beispieldaten: sechs Wochen Training mit einem einfachen Plan
function tourDemo() {
  const R = tour.real?.S, d = emptyState(), sets = { bankdruecken: [50, 8], brustpresse: [45, 10], seitheben: [8, 12], trizeps_kabel: [20, 12], latzug: [45, 10], kabelrudern: [45, 10], butterfly_reverse: [25, 12], sz_curls: [20, 10], beinpresse: [90, 10], beinstrecker: [35, 12], beinbeuger: [30, 12], wadenheben: [50, 12] };
  const days = [['Push', ['bankdruecken', 'brustpresse', 'seitheben', 'trizeps_kabel']], ['Pull', ['latzug', 'kabelrudern', 'butterfly_reverse', 'sz_curls']], ['Beine', ['beinpresse', 'beinstrecker', 'beinbeuger', 'wadenheben']]].map(([name, l], k) => ({ id: 'td' + k, name, cardio: null, items: l.map((ex) => ({ ex, sets: 3, reps: sets[ex][1], ss: false })) }));
  Object.assign(d, { onboarded: true, seenVersion: VERSION, dxHide: today(), lastBackup: new Date().toISOString(), plans: [{ id: 'tp', name: 'Push, Pull, Beine', perWeek: null, goal: 'beides', days }], planId: 'tp', weights: [{ date: addDays(today(), -40), kg: 78 }] });
  d.profile = { ...d.profile, name: R?.profile.name || '', sex: ['m', 'w'].includes(R?.profile.sex) ? R.profile.sex : 'm', born: R?.profile.born || NOW().getFullYear() - 27 };
  d.settings = { ...d.settings, warmHint: false, timer: false, reserve: false, los: false, drop: false, trainer: false };
  const from = period('week', -6).from;
  for (let n = 0; n < 18; n++) { const date = addDays(from, Math.floor(n / 3) * 7 + [0, 2, 4][n % 3]), g = days[n % 3], w = Math.floor(n / 3), at = +day(date) + 6 * 36e5; if (date >= today()) break;
    d.sessions.push({ id: 'ts' + n, date, start: at, end: at + 62 * 6e4, minutes: 62, dayId: g.id, name: g.name, cardio: [], entries: g.items.map((i) => ({ ex: i.ex, n: 3, reps: i.reps, sets: [0, 1, 2].map((k) => ({ w: sets[i.ex][0] + w * (getEx(d, i.ex).inc || 2.5) * (i.ex === 'seitheben' ? 0.5 : 1), r: i.reps, warm: false, done: true, t: at + k * 15e4 })) })) }); }
  d.statSeen = new Proxy({}, { get: (o, k) => (k === 'toJSON' ? undefined : true) }); d.look = { frame: 'schlicht', badges: [], seen: FRAMES.map(([id]) => id) };
  syncGoal(d); return d;
}
// Szenen: jede baut den nötigen Stand frisch auf, damit auch „Zurück“ und einzelne Kapitel klappen
const TS = {
  heute() { rest = null; ask = null; drawRest(); S = tourDemo(); ui.sheet = null; drawSheet(); Object.assign(ui, { tab: 'heute', stack: [], week: '', openGroup: 0, edit: null, alt: null, altN: 0, curE: null, dkMin: false, halt: null, dayId: null, period: { kind: 'week', off: -1 }, scroll: {} }); render(false); },
  training() { TS.heute(); A.begin({}); },
  uebung() { TS.training(); A.open({ g: 0 }); },
  satz() { TS.uebung(); A.check({ e: 0, j: 0 }); },
  besetzt() { TS.satz(); A.alt({ e: 1 }); },
  ende() { TS.satz(); openSheet('ende'); },
  fertig() { TS.satz(); finishNow(); },
  plan() { TS.heute(); ui.tab = 'plaene'; render(false); },
  eintrag() { TS.plan(); openSheet('item', { k: 0 }); },
  suche() { TS.plan(); push({ v: 'picker', for: 'plan' }); },
  muskel() { TS.suche(); A.musMode({}); },
  statistik() { TS.heute(); ui.tab = 'verlauf'; render(false); },
  trophaeen() { TS.heute(); ui.tab = 'trophaeen'; render(false); },
  profil() { TS.heute(); push({ v: 'profil' }); }
};
const tq = (s) => () => document.querySelector(s), tpn = (s) => () => document.querySelector(s)?.closest('.pn');
// t: Text. el: was markiert wird. vor: letzte Vorbereitung. tap: antippen geht weiter. frei: ausprobieren erlaubt. at: Szene. f: Szene immer neu aufbauen
const TOUR = [
  { id: 'training', name: 'Dein erstes Training', kurz: 'Gewicht eintragen, Pause, Gerät besetzt', steps: [
    { at: 'heute', el: tq('#app section.pn'), t: 'Das ist Heute. Hier steht, was dran ist. Rot sind die Muskeln, die du triffst.' },
    { at: 'heute', el: tq('.hl'), t: 'Deine Übungen für heute. Rechts steht dein Gewicht. Pfeil nach oben heißt: Heute geht mehr.' },
    { at: 'heute', el: tq('[data-a="begin"]'), tap: true, t: 'Genug geguckt. Starte dein Probetraining.' },
    { at: 'training', el: tq('.li[data-a="open"]'), tap: true, t: 'Tipp die Übung an, mit der du anfängst. Die Reihenfolge bestimmst du.' },
    { at: 'uebung', el: tq('#dock2 .dk-row'), frei: true, t: 'Hier steht, was du letztes Mal geschafft hast. Heute mehr? Tipp auf Plus. Probier’s aus.' },
    { at: 'uebung', el: tq('#dock2 [data-a="check"]'), tap: true, t: 'Satz gemacht? Dann drück hier. Mehr musst du im Training nicht tun.' },
    { at: 'satz', el: tq('#dock2 .dk-tm'), t: 'Deine Pause läuft von selbst mit. Zwei bis drei Minuten sind bei schweren Übungen gut.' },
    { at: 'satz', el: tq('[data-a="alt"][data-e="1"]'), tap: true, t: 'Gerät besetzt? Kein Drama. Tipp auf die Pfeile.' },
    { at: 'besetzt', el: tq('.alts'), tap: '[data-a="swap"]', t: 'Andere Übungen für dieselben Muskeln. Such dir eine aus. Dein Plan bleibt, das gilt nur heute.' },
    { at: 'satz', el: tq('#app > .btns'), t: 'Noch Lust? Hier nimmst du eine Übung oder Cardio dazu.' },
    { at: 'satz', el: tq('.wtop [data-a="finish"]'), tap: true, t: 'Keine Zeit mehr? Du musst nicht alles schaffen. Tipp auf Fertig.' },
    { at: 'ende', el: tq('.sheet [data-a="finishNow"]'), tap: true, t: 'Ich frage kurz nach. Aber klar, beenden geht immer.' },
    { at: 'fertig', el: tq('.vs'), t: 'Danach siehst du, was es gebracht hat, auch im Vergleich mit echten Statistiken. Das hier sind Beispielzahlen.' }
  ] },
  { id: 'plan', name: 'Plan und Übungen', kurz: 'Plan erstellen, Übungen finden und hinzufügen', steps: [
    { at: 'heute', el: tq('.tabs [data-v="plaene"]'), tap: true, t: 'Jetzt dein Plan. Tipp unten auf Pläne.' },
    { at: 'plan', el: tq('.gli[data-a="cpStart"]'), t: 'Noch keinen Plan? Ich stelle dir ein paar Fragen und baue dir einen.' },
    { at: 'plan', el: tq('#app > button.row[data-v="plaene"]'), t: 'Du hast schon einen? Unter „wechseln“ legst du deinen eigenen an oder nimmst eine fertige Vorlage.' },
    { at: 'plan', el: tq('.days'), t: 'Das sind deine Trainingstage. Mit dem Plus kommt ein neuer dazu.' },
    { at: 'plan', el: tq('.li[data-v="item"]'), tap: true, t: 'Jede Übung kannst du ändern. Tipp mal drauf.' },
    { at: 'eintrag', el: tq('.sheet > div'), t: 'Sätze, Wiederholungen, Reihenfolge. Optional heißt: Die darfst du im Training einfach weglassen.' },
    { at: 'plan', f: true, el: tq('.btns [data-v="picker"]'), tap: true, t: 'Und so kommt eine neue Übung dazu.' },
    { at: 'suche', el: () => [document.querySelector('input[type="search"]'), ...document.querySelectorAll('.chips.scroll')], t: `Über ${Math.floor((Object.keys(LIB).length - 1) / 10) * 10} Übungen. Such nach dem Namen, nach Körperteil oder nach Gerät.` },
    { at: 'suche', el: tq('[data-a="musMode"]'), tap: true, t: 'Mein Favorit: Such direkt nach dem Muskel.' },
    { at: 'muskel', el: () => document.querySelector('.f3')?.closest('.pn'), frei: true, t: 'Tipp einen Muskel an, zum Beispiel die Brust. Drehen geht auch.' },
    { at: 'muskel', el: tq('#results .li[data-a="pick"]'), vor: () => { const v = cur(); if (!v.mus?.length) { v.mm = true; v.mus = ['brust']; render(); } }, tap: true, t: 'Die besten Übungen stehen oben. Antippen, und sie ist im Plan. Das Fragezeichen erklärt sie dir.' },
    { at: 'suche', el: tq('[data-v="eigene"]'), t: 'Fehlt eine? Leg sie selbst an, gern mit Foto vom Gerät.' },
    { at: 'plan', f: true, el: () => [document.querySelector('.gli[data-v="ziel"], .gli[data-v="zielinfo"]'), document.querySelector('.gli[data-v="trainerinfo"]')], neu: '1.15.0', t: 'Hier setzt du dir ein Ziel mit Datum. Und wenn du mich einschaltest, passe ich Gewicht und Sätze laufend für dich an.' }
  ] },
  { id: 'statistik', name: 'Statistik und Trophäen', kurz: 'Fortschritt, Vergleich, Level', steps: [
    { at: 'heute', el: tq('.tabs [data-v="verlauf"]'), tap: true, t: 'Jetzt zum schönen Teil. Tipp auf Statistik.' },
    { at: 'statistik', el: tq('.seg.on-bg'), t: 'Woche, Monat, Jahr. Unter Trends siehst du, ob du stärker wirst.' },
    { at: 'statistik', el: tq('[data-v="vergleich"]'), neu: '1.15.0', t: 'Hier siehst du, wie stark und fleißig du bist, verglichen mit Deutschland und der Welt.' },
    { at: 'statistik', el: tq('.tabs [data-v="trophaeen"]'), tap: true, t: 'Und jetzt die Trophäen.' },
    { at: 'trophaeen', el: tq('#app'), oben: true, t: 'Jedes Training bringt XP, Level und Trophäen. Regelmäßig kommen zählt mehr als schwer heben.' }
  ] },
  { id: 'extras', name: 'Gut zu wissen', kurz: 'Krank, Erholung, Sicherung', steps: [
    { at: 'heute', el: tq('.hrow'), t: 'Die Flamme brennt, solange du jede Woche deine Trainings schaffst.' },
    { at: 'heute', el: tq('.seg.s3'), neu: '1.15.0', t: 'Unter „Erholt?“ siehst du, welche Muskeln noch müde sind.' },
    { at: 'heute', el: tq('.pills'), neu: '1.15.0', nt: 'Neu hier: „Heute mal anders“. Gleiche Muskeln, aber mit Übungen von Arnold, Ronnie und fünf weiteren.', t: 'Krank? Dann friert die Flamme ein. Kein Gym? Dann trainierst du ohne Geräte. Und „Heute mal anders“ bringt dir Übungen von Arnold und Co.' },
    { at: 'heute', el: tq('.head [data-v="profil"]'), tap: true, t: 'Letzte Station: dein Profil.' },
    { at: 'profil', el: tpn('[data-a="export"]'), t: 'Wichtig: Deine Daten liegen nur auf deinem Handy. Sicher sie ab und zu, sonst sind sie mit der App weg.' },
    { at: 'profil', el: tq('#tourrow'), neu: '1.16.0', nt: 'Die Einführung findest du jetzt hier im Profil. Du kannst sie jederzeit starten, auch nur ein Kapitel.', t: 'Was vergessen? Hier startest du mich jederzeit wieder, auch nur ein Kapitel.' }
  ] }
];
const tourVer = (v) => String(v || '0').split('.').reduce((a, n) => a * 1000 + +n, 0);
// Schritte, die seit einer Version neu sind
const tourNeu = (since) => TOUR.flatMap((c) => c.steps).filter((s) => s.neu && tourVer(s.neu) > tourVer(since));
// Der Trainer: eigenes kleines Gesicht mit Kappe und Pfeife
const TRAINER = '<svg class="tr-a" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#3D4248"/><path d="M10 64c1-12 10-17 22-17s21 5 22 17z" fill="#D9202A"/><path d="M26 42h12v8c0 3-12 3-12 0z" fill="#D9A07C"/><path d="M18 27c0 13 6 20 14 20s14-7 14-20z" fill="#EDB893"/><path d="M19 32c0 11 6 15.500 13 15.500S45 43 45 32c-2 5-5 6.500-13 6.500S21 37 19 32z" fill="#4A3328"/><path d="M27.500 41.500c3 2.200 6 2.200 9 0" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="26.500" cy="31" r="1.900" fill="#1F2225"/><circle cx="37.500" cy="31" r="1.900" fill="#1F2225"/><path d="M16.500 26C16.500 16 23 11 32 11s15.500 5 15.500 15z" fill="#EB2833"/><path d="M15 25.500h34c4 0 6.500 1.500 7 4-8-1.500-33-1.500-41 0z" fill="#B3141D"/><path d="M25 50l7 6 7-6" stroke="#fff" stroke-width="1.600" fill="none"/><rect x="28.500" y="55" width="8" height="5" rx="2.500" fill="#FFD166"/></svg>';

function tourStart(id, since) {
  if (tour.on) return; if (S.active) return toast('Mach erst dein Training fertig. Danach zeig ich dir alles.');
  clearTimeout(bt); clearTimeout(tt); $('#pop').innerHTML = ''; if (ui.sheet) closeSheet();
  tour.real = { S, ui: { ...ui, stack: [...ui.stack], scroll: { ...ui.scroll } }, y: scrollY }; tour.on = true; tour.miss = []; tour.neu = !!since; tour.i = -1; tour.card = null;
  if (since) { tour.steps = tourNeu(since).map((s) => ({ ...s, t: s.nt || s.t, tap: false, frei: false, f: true })); tour.ch = null; }
  else tourKap(id && id !== 'alles' ? id : 'training', true);
  tour.solo = !!id && id !== 'alles';
  document.body.classList.add('touring'); document.body.insertAdjacentHTML('beforeend', '<div id="tour" role="dialog" aria-label="Einführung mit dem Trainer"><div class="tr-h"></div><div class="tr-c" aria-live="polite"></div></div>');
  if (since || id) tourGo(0, 'start'); else { TS.heute(); tourCard('intro'); }
  tour.raf = requestAnimationFrame(tourTick);
}
function tourKap(id) { tour.ch = TOUR.find((c) => c.id === id); tour.steps = tour.ch.steps.filter((s) => !s.nurNeu); }
function tourEnd(done) {
  if (!tour.on) return; cancelAnimationFrame(tour.raf); clearTimeout(tour.wait); document.querySelector('#tour')?.remove(); document.body.classList.remove('touring');
  rest = null; ask = null; drawRest(); const R = tour.real; S = R.S; Object.keys(ui).forEach((k) => delete ui[k]); Object.assign(ui, R.ui); tour.on = false; tour.real = null; tour.card = null;
  S.tour = { v: VERSION, am: today(), ganz: !!(done || S.tour?.ganz) }; save(); $('#pop').innerHTML = ''; ui.sheet = null; drawSheet(); drawAsk(); render(false); scrollTo(0, done ? 0 : R.y);
  if (!S.onboarded) scrollTo(0, 0); if (ui.sw) swToast(); else if (!done && S.onboarded) toast('Alles klar. Die Einführung findest du jederzeit im Profil.');
}
const tourEls = (s) => { const e = s.el(); return (Array.isArray(e) ? e : [e]).filter((x) => x && x.getClientRects().length); };
// how: start und back bauen die Szene neu auf, next nur, wenn das Ziel noch nicht da ist
function tourGo(i, how = 'next') {
  clearTimeout(tour.wait); if (i >= tour.steps.length) return tourCard(tour.neu || tour.solo ? 'ende' : 'kapitel'); if (i < 0) return;
  tour.card = null; tour.i = i; const s = tour.steps[i], build = () => { try { TS[s.at](); } catch (e) { tour.miss.push(`${s.at}: ${e.message}`); } };
  clearTimeout(bt); clearTimeout(tt); $('#pop').innerHTML = '';
  if (how !== 'next' || s.f || !tourEls(s).length) build();
  s.vor?.(); if (!tourEls(s).length) { tour.miss.push(s.t); return tourGo(i + (how === 'back' ? -1 : 1), how); } // nie hängen bleiben
  tourScroll(s); tourDraw();
}
function tourScroll(s) {
  if (s.oben) return scrollTo(0, 0); const e = tourEls(s), a = e[0]; let p = a, fix = false; while (p && p !== document.body) { if (getComputedStyle(p).position === 'fixed') fix = true; p = p.parentElement; }
  if (fix) { if (a.closest('.sheet')) a.scrollIntoView({ block: 'nearest' }); return; }
  const r = tourRect(s), h = r.b - r.t, room = innerHeight - 250, y = scrollY + r.t - (h > room ? 90 : Math.max(90, (innerHeight - h) / 2 - 110)); scrollTo(0, Math.max(0, y));
}
function tourRect(s) { const l = tourEls(s).map((e) => e.getBoundingClientRect()); return { l: Math.min(...l.map((r) => r.left)), t: Math.min(...l.map((r) => r.top)), r: Math.max(...l.map((r) => r.right)), b: Math.max(...l.map((r) => r.bottom)) }; }
// Markierung folgt dem Ziel, auch wenn sich die Seite noch bewegt
function tourTick() {
  if (!tour.on) return; tour.raf = requestAnimationFrame(tourTick); const box = document.querySelector('#tour'), h = box?.firstChild, c = box?.lastChild; if (!c) return;
  if (tour.card) { h.className = 'tr-h voll'; c.classList.add('mid'); c.style.top = ''; return; } c.classList.remove('mid');
  const s = tour.steps[tour.i]; if (!s || !tourEls(s).length) return; const H = innerHeight, r = tourRect(s), pad = 6; if (s.oben) { r.t = 0; r.b = H * 0.55; }
  const t = Math.max(4, r.t - pad), b = Math.min(H - 4, r.b + pad), l = Math.max(4, r.l - pad), w = Math.min(innerWidth - 4, r.r + pad) - l, ch = c.offsetHeight, key = [t, b, l, w, ch, H].map(Math.round).join(); if (key === tour.key) return; tour.key = key;
  h.className = `tr-h${s.tap ? ' tap' : ''}`; h.style.cssText = `top:${t}px;left:${l}px;width:${w}px;height:${Math.max(0, b - t)}px`;
  const safe = parseFloat(getComputedStyle(c).getPropertyValue('--st')) || 0, lo = Math.max(10, safe + 8), hi = H - ch - 12, below = b + 14, above = t - 14 - ch;
  c.style.top = `${below <= hi ? below : above >= lo ? above : r.t + r.b > H ? lo : hi}px`;
}
function tourDraw() {
  const s = tour.steps[tour.i], n = tour.steps.length, c = document.querySelector('#tour .tr-c'); tour.key = '';
  c.innerHTML = `<div class="tr-r">${TRAINER}<p>${esc(s.t)}</p><button class="tr-x" data-t="x" aria-label="Einführung beenden">${ic('x', 18, 3)}</button></div>
    <div class="tr-f"><i class="tr-p" role="img" aria-label="Schritt ${tour.i + 1} von ${n}"><b style="width:${Math.round(((tour.i + 1) / n) * 100)}%"></b></i>${tour.i ? '<button class="tr-b" data-t="back">Zurück</button>' : ''}${s.tap ? '<button class="tr-b" data-t="do">Mach du</button>' : `<button class="tr-n" data-t="next">${tour.neu && tour.i === n - 1 ? 'Fertig' : 'Weiter'}</button>`}</div>`;
}
function tourCard(kind) {
  tour.card = kind; clearTimeout(bt); clearTimeout(tt); $('#pop').innerHTML = ''; const c = document.querySelector('#tour .tr-c'), nm = tour.real.S.profile.name.trim(), neu = !tour.real.S.onboarded, k = TOUR.indexOf(tour.ch), nx = TOUR[k + 1];
  const big = (h, p, b) => `<div class="tr-big">${TRAINER}<h2>${h}</h2><p>${p}</p>${b}</div>`;
  if (kind === 'intro') c.innerHTML = big(`Moin${nm ? ' ' + esc(nm) : ''}!`, 'Ich bin dein Trainer. Ich zeig dir die App, und du machst gleich ein Probetraining. Alles nur Beispieldaten, gespeichert wird nichts.', `<button class="btn pri" data-t="alles">Los geht’s</button><div class="tr-l">${TOUR.map((q, i) => `<button data-t="kap" data-id="${q.id}"><span>${i + 1}</span><span class="grow"><b>${q.name}</b><small>${q.kurz}</small></span></button>`).join('')}</div><button class="txt" data-t="x">Später</button>`);
  else if (kind === 'kapitel' && nx) c.innerHTML = big(k === 0 ? 'Das war’s schon' : 'Sitzt', k === 0 ? 'Mehr brauchst du im Training nicht. Zeig ich dir noch den Rest?' : `Als Nächstes: ${nx.name}.`, `<button class="btn pri" data-t="kap" data-id="${nx.id}" data-weiter="1">${esc(nx.name)}</button><button class="txt" data-t="ende">Reicht mir, danke</button>`);
  else c.innerHTML = tour.neu ? big('Das war alles', 'Jetzt kennst du die neuen Sachen.', '<button class="btn pri" data-t="ende">Alles klar</button>') : big(neu ? 'Jetzt bist du dran' : 'Fertig', neu ? 'Als Nächstes brauchst du einen Plan. Ich baue dir einen, oder du trägst deinen ein.' : 'Deine eigenen Daten sind wieder da. Die Einführung findest du jederzeit im Profil.', `<button class="btn pri" data-t="ende">${neu ? 'Plan aussuchen' : 'Los geht’s'}</button>`);
}
function tourAct(a, d) {
  const s = tour.steps[tour.i];
  if (a === 'x') return tourEnd(false); if (a === 'ende') return tourEnd(true); if (a === 'next') return tourGo(tour.i + 1); if (a === 'back') return tourGo(tour.i - 1, 'back'); if (a === 'do') return tourTap(s);
  if (a === 'alles') { tourKap('training'); tour.solo = false; return tourGo(0, 'start'); }
  if (a === 'kap') { tourKap(d.id); tour.solo = !d.weiter; return tourGo(0, 'start'); }
}
function tourTap(s, target) {
  const box = tourEls(s)[0], sel = typeof s.tap === 'string' ? s.tap : null, hit = sel && target?.closest('.alt')?.querySelector(sel); tour.pass = true; (hit || (sel ? box.querySelector(sel) : box)).click(); tour.pass = false; buzz();
  const n = tour.i + 1; tour.wait = setTimeout(() => tour.on && tourGo(n), 60);
}
// Solange die Einführung läuft, geht nur, was sie gerade zeigt
const tourIn = (ev) => { const s = !tour.card && tour.steps[tour.i]; return s && tourEls(s).some((e) => e.contains(ev.target)) ? s : null; };
function tourHit(ev) {
  const b = ev.target.closest('#tour [data-t]'); if (b) return tourAct(b.dataset.t, b.dataset);
  const s = tourIn(ev); if (s?.tap) return tourTap(s, ev.target);
  if (!tour.card && !ev.target.closest('#tour')) { const c = document.querySelector('#tour .tr-c'); c.classList.remove('hey'); void c.offsetWidth; c.classList.add('hey'); }
}
window.addEventListener('click', (ev) => { if (!tour.on || tour.pass || tourIn(ev)?.frei) return; ev.stopPropagation(); ev.preventDefault(); tourHit(ev); }, true);
// Auf dem iPhone meldet Safari ein Tippen auf Text oft nicht als Klick. Darum zählt hier der Finger selbst.
let tf = null;
const tourTouch = (n, ev) => {
  if (!tour.on) return; if (tourIn(ev)?.frei) return; ev.stopPropagation(); const sc = ev.target.closest?.('.tr-c'), t = ev.changedTouches?.[0];
  if (n === 'touchstart') tf = ev.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  else if (n === 'touchmove' || n === 'wheel') { if (tf && t && Math.hypot(t.clientX - tf.x, t.clientY - tf.y) > 12) tf = null; if (ev.cancelable && !(sc && sc.scrollHeight > sc.clientHeight)) ev.preventDefault(); }
  else if (n === 'touchend') { if (ev.cancelable) ev.preventDefault(); if (tf) { tf = null; tourHit(ev); } }
};
['touchstart', 'touchmove', 'touchend', 'wheel'].forEach((n) => window.addEventListener(n, (ev) => tourTouch(n, ev), { capture: true, passive: false }));
window.addEventListener('keydown', (ev) => { if (tour.on && ev.key === 'Escape') { ev.stopPropagation(); tourEnd(false); } }, true);
