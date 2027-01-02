// ---- Immer hochkant: Das iPhone lässt Web-Apps die Drehung nicht sperren. Darum dreht sich die App selbst zurück, sobald das Handy quer liegt.
// Dann scrollt body statt des Fensters. Deshalb überall sY, sTo, sH, vW, vH und rectOf benutzen, nie scrollY, innerWidth und so weiter.
let spun = 0;
const sY = () => (spun ? document.body.scrollTop : window.scrollY), sH = () => (spun ? document.body.scrollHeight : document.documentElement.scrollHeight);
const vW = () => (spun ? window.innerHeight : window.innerWidth), vH = () => (spun ? window.innerWidth : window.innerHeight);
const sTo = (...a) => (spun ? document.body : window).scrollTo(...a);
function rectOf(e) {
  const r = e.getBoundingClientRect(); if (!spun) return r; const [l, t, b, q] = spun > 0 ? [window.innerHeight - r.bottom, r.left, r.right, window.innerHeight - r.top] : [r.top, window.innerWidth - r.right, window.innerWidth - r.left, r.bottom];
  return { left: l, top: t, bottom: b, right: q, width: q - l, height: b - t };
}
const IPHONE = /iPhone|iPod/.test(navigator.userAgent);
function spin() {
  if (!IPHONE) return; const a = window.orientation ?? screen.orientation?.angle ?? 0, n = Math.abs(a) === 90 || a === 270 ? (a === 90 ? 1 : -1) : 0, on = window.innerWidth > window.innerHeight ? n : 0, R = document.documentElement;
  if (on) { R.style.setProperty('--sw', window.innerHeight + 'px'); R.style.setProperty('--sh', window.innerWidth + 'px'); }
  if (on === spun) return; const y = sY(); spun = on; R.classList.toggle('spL', on > 0); R.classList.toggle('spR', on < 0); sTo(0, y); requestAnimationFrame(() => sTo(0, y));
}
['resize', 'orientationchange'].forEach((e) => window.addEventListener(e, () => { spin(); setTimeout(spin, 250); setTimeout(spin, 700); })); spin();
// Quer liegend stimmen die Fingerwege nicht. Tippen und Scrollen gehen weiter, Wischen und Ziehen erst wieder hochkant.
window.addEventListener('touchstart', (ev) => { if (spun) ev.stopPropagation(); }, { capture: true, passive: true });
screen.orientation?.lock?.('portrait')?.catch?.(() => {});

// ---- Startbildschirm: Begrüßung mit Profilbild, darunter Kacheln mit kleinen Vorschauen. Alles andere liegt eine Ebene tiefer.
// Kacheln: [Name, Erklärung für „Anpassen“, von selbst an?, gibt es sie gerade?]
const KACHELN = {
  woche: ['Diese Woche', 'Deine Flamme und wie viele Trainings noch fehlen', () => true, () => true],
  stat: ['Statistik', 'Was du in den letzten Wochen bewegt hast', () => true, () => true],
  fit: ['Erholung', 'Welche Muskeln noch müde sind', () => true, () => true],
  level: ['Trophäen', 'Dein Level und die XP bis zum nächsten', () => true, () => true],
  essen: ['Essen', 'Kalorien und Eiweiß von heute', () => true, () => foodOn(S)],
  trinken: ['Trinken', 'Mit einem Tipp ein Glas eintragen', () => true, () => foodOn(S)],
  supps: ['Supplements', 'Was du heute schon genommen hast', () => true, () => foodOn(S) && S.food.supps.some((s) => !s.gone)],
  ziel: ['Eigenes Ziel', 'Wie weit du bist', () => true, () => goalsOpen(S).length > 0],
  gewicht: ['Körpergewicht', 'Dein Gewicht und wohin es geht', () => false, () => true]
};
const kachelOn = (k) => S.settings.kacheln?.[k] ?? KACHELN[k][2]();
const gruss = (h = NOW().getHours()) => (h < 5 ? 'Noch wach' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend');
// Beim Öffnen kommt das Bild einmal kurz herein, danach bleibt alles ruhig
const HI_MS = 1100; let hiAt = Date.now(), hidAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hidAt = Date.now(); return; }
  if (!hidAt || Date.now() - hidAt < 30 * 6e4 || !S?.onboarded || S.active || tour.on || ui.sheet || ui.edit || ui.stack.length) return;
  ui.tab = 'heute'; hiAt = Date.now(); render(false);
});

// Profilbild mit Ring: So voll ist dein Level
function hiAva() {
  const L = noRank() ? null : level(S), R = 57, U = 2 * Math.PI * R, pic = Store.photos.profil;
  return `<div class="hi-a"><button class="ava hi-p${frameCls()}" data-a="go" data-v="profil" aria-label="Profil${L ? `, Level ${L.lv}: ${esc(L.name)}` : ''}">${L ? crown(L, true) : ''}${avatar()}</button>
    ${L ? `<svg class="hi-r" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="hiGr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF2D55"/><stop offset="1" stop-color="#FF8A3D"/></linearGradient></defs><circle cx="60" cy="60" r="${R}" stroke="rgba(255,255,255,.1)"/><circle class="hi-v" cx="60" cy="60" r="${R}" stroke="url(#hiGr)" style="--u:${U.toFixed(1)}" stroke-dasharray="${U.toFixed(1)}" stroke-dashoffset="${(U * (1 - Math.max(0.02, L.pct))).toFixed(1)}"/></svg><span class="hi-l" aria-hidden="true">${L.lv}</span>` : ''}
    ${pic ? '' : `<button class="hi-c" data-a="photo" data-key="profil" aria-label="Profilbild wählen">${ic('cam', 18)}</button>`}</div>`;
}

// Eine Kachel: oben Zeichen und Name, darunter groß die Zahl, unten die kleine Vorschau. c ist ihre Farbe, sie leuchtet leicht in der Ecke.
const kachel = (c, act, icon, name, big, sub, viz = '', cls = '') => `<button class="ka ${cls}" style="--k:${c}" ${act}><span class="ka-n"><i class="ka-i">${icon}</i>${name}</span><span class="ka-b">${big}</span><span class="ka-s">${sub}</span>${viz ? `<span class="ka-v">${viz}</span>` : ''}</button>`;
const kBar = (p) => `<i class="ka-g"><b style="width:${Math.max(p > 0 ? 4 : 0, Math.min(100, Math.round(p * 100)))}%"></b></i>`;
const kSeg = (n, of) => `<span class="ka-d">${Array.from({ length: of }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
const kRing = (l) => `<svg class="ka-o" viewBox="0 0 64 64" aria-hidden="true">${l.map(([p, c], i) => { const r = 28 - i * 9, u = 2 * Math.PI * r; return `<circle cx="32" cy="32" r="${r}" stroke="${c}" opacity=".18"/>${p > 0 ? `<circle cx="32" cy="32" r="${r}" stroke="${c}" stroke-linecap="round" stroke-dasharray="${u.toFixed(1)}" stroke-dashoffset="${(u * (1 - Math.min(1, Math.max(0.02, p)))).toFixed(1)}" transform="rotate(-90 32 32)"/>` : ''}`; }).join('')}</svg>`;
function kLine(v) {
  const lo = Math.min(...v), hi = Math.max(...v), W = 140, H = 34, x = (i) => 4 + (i * (W - 8)) / (v.length - 1), y = (q) => (hi === lo ? H / 2 : H - 5 - ((q - lo) / (hi - lo)) * (H - 10)), e = v.length - 1, p = `M${v.map((q, i) => `${x(i).toFixed(1)} ${y(q).toFixed(1)}`).join('L')}`;
  return `<svg class="ka-l" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${p}L${x(e)} ${H}L4 ${H}Z" fill="var(--k)" opacity=".16"/><path d="${p}" fill="none" stroke="var(--k)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x(e)}" cy="${y(v[e])}" r="3.6" fill="#fff"/></svg>`;
}
const KI = (n) => ic(n, 18, 2.3), KE = (n) => eic(n, 18);
const K = {
  woche() {
    const st = streak(S), p = activePause(S), g = Math.min(st.goal, 7), full = st.goal && st.done >= st.goal;
    const fl = Array.from({ length: g }, (_, i) => (i < st.done ? flame(22, p ? 'var(--ice)' : full ? tierOf(st.n)[2] : '#FFC93C') : flameLine(22))).join('');
    return kachel(p ? '#9CC7EA' : '#FF7A2A', 'data-a="tab" data-v="trophaeen"', flame(18, 'currentColor'), 'Diese Woche', p ? 'Pause' : st.goal ? `${st.done} von ${st.goal}` : 'Kein Plan',
      p ? 'Deine Flamme ist eingefroren' : !st.goal ? 'Leg zuerst einen an' : st.n ? `${pl(st.n, 'Woche', 'Wochen')} in Folge` : full ? 'Woche geschafft' : st.done ? 'Gut angefangen' : 'Leg los', fl ? `<span class="ka-f">${fl}</span>` : '', 'kw');
  },
  stat() {
    const c = '#FF5A5F', act = 'data-a="tab" data-v="verlauf"'; if (!S.sessions.some(isStrength)) return kachel(c, act, KI('graph'), 'Statistik', 'Noch leer', 'Nach dem ersten Training geht es los');
    const w = Array.from({ length: 6 }, (_, k) => stats(S, period('week', k - 5))), useV = w.some((q) => q.volume > 0), v = w.map((q) => (useV ? q.volume : q.sets)), m = Math.max(...v, 1), at = v[5] || !v[4] ? 5 : 4, n = v[at], wk = at === 5 ? 'diese Woche' : 'letzte Woche';
    return kachel(c, act, KI('graph'), 'Statistik', useV ? (n >= 10000 ? `${fmt(Math.round(n / 100) / 10, 1)}\u00a0t` : `${fmt(Math.round(n))}\u00a0kg`) : pl(n, 'Satz', 'Sätze'), useV ? `${wk} bewegt` : wk, `<span class="ka-c">${v.map((q, k) => `<i style="height:${Math.max(10, Math.round((q / m) * 100))}%"${k === at ? ' class="on"' : ''}></i>`).join('')}</span>`);
  },
  fit() {
    const c = '#34D17A', r = recAreas(recoveryMap(S)), act = 'data-a="sheet" data-v="muskeln" data-d="fit"', all = Object.keys(AREAS).length;
    return kachel(c, act, KI('heart'), 'Erholung', r.length ? `${all - r.length} von ${all} fit` : 'Alles fit', r.length ? `${r.slice(0, 2).map((q) => AREAS[q.a][0]).join(', ')}${r.length > 2 ? ` und ${r.length - 2} mehr` : ''} noch müde` : S.sessions.length ? 'Du kannst alles trainieren' : 'Bereit für dein erstes Training', kSeg(all - r.length, all));
  },
  level() {
    const c = '#F2C14E', act = 'data-a="tab" data-v="trophaeen"'; if (noRank()) return kachel(c, act, KI('cup'), 'Trophäen', 'Level 1', 'Deinen Rang bekommst du nach dem ersten Training');
    const L = level(S); return kachel(c, act, KI('cup'), 'Trophäen', `Level ${L.lv}`, L.lv < LV_MAX ? `noch ${fmt(L.toNext)} XP bis ${L.lv + 1}` : 'Mehr geht nicht', kBar(L.pct));
  },
  essen() {
    const x = eatDay(S, today()), n = foodNeed(S);
    return kachel('#FFB340', 'data-a="tab" data-v="essen"', KE('apfel'), 'Essen', `${kcalT(x.kcal)}<small> kcal</small>`, n ? `von ${kcalT(n.kcal)}<br>${Math.round(x.prot)} von ${n.prot}\u00a0g Eiweiß` : `${Math.round(x.prot)}\u00a0g Eiweiß heute`, n ? kRing([[x.kcal / n.kcal, '#FFB340'], [x.prot / n.prot, '#5AA2F5']]) : '', 'ring');
  },
  trinken() {
    const x = eatDay(S, today()), g = drinkNeed(S, today()).all, p = Math.min(1, x.drink / g);
    return kachel('#5CB8FF', 'data-a="tab" data-v="essen"', KI('tropfen'), 'Trinken', mlT(x.drink), `von ${mlT(g)}`, '', 'wasser').replace('</button>', `<i class="ka-w" style="height:${Math.round(p * 64)}%"><svg viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10Q50 0 100 10T200 10T300 10T400 10V20H0Z"/></svg></i><span class="ka-p" role="button" data-a="hGlas" aria-label="Ein Glas mit 250 Milliliter eintragen">${ic('plus', 22, 2.6)}</span></button>`);
  },
  supps() {
    const l = S.food.supps.filter((s) => !s.gone), x = eatDay(S, today()), on = l.filter((s) => x.sup.some((r) => r.s.id === s.id)), off = l.filter((s) => !on.includes(s));
    return kachel('#3ED6B5', 'data-a="go" data-v="esupps"', KE('pille'), 'Supplements', `${on.length} von ${l.length}`, off.length ? `${esc(off[0].n)}${off.length > 1 ? ` und ${off.length - 1} mehr fehlen` : ' fehlt'} noch` : 'Heute alles genommen', kSeg(on.length, l.length));
  },
  ziel() {
    const l = goalsOpen(S), { g, s: z } = l.find((q) => q.g.by) || l[0], late = z.st === 'hinten' || z.st === 'vorbei';
    return kachel(late ? '#FFB340' : '#34D17A', `data-a="sheet" data-v="zielinfo" data-id="${esc(g.id)}"`, `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true">${SY.aim}</svg>`, 'Dein Ziel', g.w ? `${fmt(g.w)}\u00a0kg` : `${g.r}\u00a0Wdh.`, `${esc(getEx(S, g.ex).name)}<br>${goalLeft(g, z)}${g.by && !z.hit ? `, Ziel ${byTxt(g.by)}` : ''}`, kBar(z.p));
  },
  gewicht() {
    const c = '#B79BFF', w = [...S.weights].sort((a, b) => (a.date < b.date ? -1 : 1)).filter((x) => num(x.kg)), e = w[w.length - 1]; if (!e) return kachel(c, 'data-a="sheet" data-v="gewicht"', KI('graph'), 'Körpergewicht', 'Eintragen', 'Dann zählen Klimmzüge und Co. richtig mit');
    const a = w.filter((x) => x.date <= addDays(today(), -28)).pop() || w[0], df = e.kg - a.kg;
    return kachel(c, 'data-a="go" data-v="gewicht"', KI('graph'), 'Körpergewicht', `${fmt(e.kg, 1)}\u00a0kg`, a === e ? `vom ${dShort(e.date)}` : Math.abs(df) < 0.05 ? `gleich wie am ${dShort(a.date)}` : `${sgn(df)}\u00a0kg seit ${dShort(a.date)}`, w.length > 1 ? kLine(w.slice(-10).map((x) => x.kg)) : '');
  }
};

// Die große Kachel: was dran ist, mit Muskeln und Startknopf
function trainKachel() {
  const d = nextDay(S), a = S.active, pause = activePause(S), done = S.sessions.some((x) => x.date === today() && isStrength(x));
  if (!d && !a) return `<section class="ka wide" style="--k:#FF3B45"><div class="grow"><span class="ka-n"><i class="ka-i">${KI('gym')}</i>Training</span><h2>Kein Plan</h2><p class="mu sm" style="margin-top:4px">Leg einen an, dann weiß die App, was dran ist.</p></div><button class="btn pri" data-a="tab" data-v="plaene">Zum Plan</button></section>`;
  const sk = d ? skipFor(d) : [], n = d ? d.items.filter((i) => !sk.includes(i.ex)).length + extraFor(d).length : 0, mm = mainMuscles(d).slice(0, 3).map((m) => AREAS[m][0]).join(', '), nm = a ? a.name : d.name;
  const btn = a ? `<button class="btn pri" data-a="resume">Weiter trainieren <span id="clock">${clock()}</span></button>` : pause ? `<button class="btn ice" data-a="fit">${pause.grund === 'urlaub' ? 'Ich bin zurück' : 'Ich bin wieder fit'}</button>` : `<button class="btn ${done ? 'gr' : 'pri'}" data-a="begin" ${d.items.length ? '' : 'disabled style="opacity:.4"'}>${done ? 'Noch ein Training starten' : 'Training starten'}</button>`;
  return `<section class="ka wide" style="--k:#FF3B45"><button class="ka-t" ${a ? 'data-a="resume"' : 'data-a="go" data-v="tag"'} aria-label="${a ? 'Zum laufenden Training' : `${esc(nm)} ansehen und ändern`}"><span class="grow"><span class="ka-n"><i class="ka-i"${done && !a ? ' style="--k:#34D17A"' : ''}>${done && !a ? ic('check', 18, 3) : KI('gym')}</i>${done && !a ? 'Geschafft. Als Nächstes' : `${a ? 'Dein Training läuft' : pause ? 'Nach deiner Pause' : 'Heute dran'}`}</span><span class="ka-h"${nm.length > 12 ? ' style="font-size:24px;line-height:29px"' : ''}>${esc(nm)}</span>${a ? '' : `<span class="ka-m">${mm}</span><span class="ka-s">${n ? pl(n, 'Übung', 'Übungen') : 'Noch keine Übungen'}${d.cardio ? ` und ${esc(d.cardio.type)}` : ''}${ic('next', 15)}</span>`}</span>${d ? fig(dayCol(d), 118) : ''}</button>${btn}</section>`;
}
const neuHier = () => (!S.tour && !S.sessions.length && !S.active ? `<div class="pn row tro2"><button class="row grow" data-a="tour">${TRAINER}<span class="grow"><b>Neu hier?</b><span class="mu sm" style="display:block">Ich zeig dir die App in drei Minuten</span></span></button><button class="back" style="margin-right:-8px" data-a="tourNo" aria-label="Ausblenden">${ic('x', 18)}</button></div>` : '');
// Hinweise kommen einzeln: erst wenn der oberste weg ist, zeigt sich der nächste. So bleibt der Startbildschirm ruhig.
function homeView() {
  const nm = (S.profile.name || '').trim(), l = Object.keys(KACHELN).filter((k) => KACHELN[k][3]() && kachelOn(k)), hi = Date.now() - hiAt < HI_MS && !tour.on, g = gruss();
  return `<div class="hi${hi ? ' hi-in' : ''}"><header class="hi-h">${hiAva()}<h1${nm.length > 14 ? ' class="lang"' : ''}>${g}${nm ? `, ${esc(nm)}` : ''}${g === 'Noch wach' ? '?' : ''}</h1><p class="mu">${DAYS[NOW().getDay()]}, ${NOW().getDate()}. ${MONTHS[NOW().getMonth()]}</p></header>
    ${neuHier()}<div class="kas">${trainKachel()}</div>${epNote() || dxBanner() || statNote() || strip()}
    <div class="kas">${l.map((k) => K[k]()).join('')}</div>
    <button class="link mu sm" style="display:block;margin:16px auto 0;min-height:44px;color:var(--mu)" data-a="sheet" data-v="kacheln">Kacheln anpassen</button></div>`;
}
const HS = { kacheln: () => `<h2>Kacheln anpassen</h2><p class="mu sm" style="margin-top:4px">Was willst du auf dem Startbildschirm sehen?</p><div style="margin-top:6px">${Object.entries(KACHELN).filter(([k, q]) => q[3]()).map(([k, q]) => `<button class="row between" style="width:100%;min-height:58px;gap:14px" role="switch" aria-checked="${kachelOn(k)}" data-a="kachelSet" data-k="${k}"><span><span class="b" style="display:block">${q[0]}</span><span class="mu sm">${q[1]}</span></span><span class="sw"></span></button>`).join('')}</div><button class="btn pri" style="margin-top:14px" data-a="close">Fertig</button>` };
const HA = {
  kachelSet: (d) => { (S.settings.kacheln ||= {})[d.k] = !kachelOn(d.k); save(); drawSheet(); render(); },
  hGlas: () => { S.food.water[today()] = (S.food.water[today()] || 0) + 250; save(); buzz(); render(); }
};
