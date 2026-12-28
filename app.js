const VERSION = '1.1.0';
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let S = emptyState();
const ui = { tab: 'heute', stack: [], sheet: null, week: false, period: { kind: 'week', off: 0 }, openGroup: 0, edit: null, scroll: {} };
const PREVIEW = !!window.GYM_PREVIEW;
const save = () => Store.save(S);
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const dShort = (s) => `${day(s).getDate()}. ${MONTHS[day(s).getMonth()].slice(0, 3)}${s.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + s.slice(0, 4)}`;
const dNum = (s) => `${day(s).getDate()}.${day(s).getMonth() + 1}.`;
const dLong = (s) => `${DAYS[day(s).getDay()]}, ${day(s).getDate()}. ${MONTHS[day(s).getMonth()]}`;
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} Std. ${Math.round(m % 60) ? Math.round(m % 60) + ' Min.' : ''}`.trim() : `${Math.round(m)} Min.`);
const kg = (v) => (v >= 1e5 ? `${fmt(v / 1000, 0)} t` : `${fmt(v, 0)} kg`);
const pl = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b}`;

// ---------- Bausteine
const P = {
  gym: '<path d="M2 12h20M6 6v12M18 6v12M3.5 9v6M20.5 9v6"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5"/>', graph: '<path d="M3 18l6-7 4 4 8-9"/>',
  cup: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.5 4.500 3.800 4.800M17 6h3.500c0 3-1.500 4.500-3.800 4.800M12 15v5M8 20h8"/>', whistle: '<path d="M10 8h12v4h-5.200A6 6 0 1 1 10 8z"/><path d="M10 13.500h.01M13 4V2M17 4.500l1-1.500M9 4.500L8 3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  cam: '<path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.200"/>', dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', up: '<path d="M12 20V5M5 12l7-7 7 7"/>', eq: '<path d="M5 9h14M5 15h14"/>', heart: '<path d="M3 12h4l2.500-6 4 12 2.500-6h5"/>', chain: '<path d="M9 7H7a5 5 0 0 0 0 10h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8"/>', save: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'
};
const ic = (n, s = 24, w = 2) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === 'dots' ? 3 : w}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${P[n]}</svg>`;
const FLAME = 'M12 2c1 4 6.5 6.5 6.5 12.3a6.5 6.5 0 0 1-13 0c0-2.6 1.1-4.3 2.4-5.8.4 1.9 1.2 2.7 2.2 3C9.7 8.3 10.2 4.7 12 2z';
const flame = (s, col, hole = 'var(--bg)') => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" style="flex:none"><path d="${FLAME}" fill="${col}"/>${s > 30 ? `<path d="M12 12.5c.5 1.700 2.600 2.600 2.600 4.700a2.600 2.600 0 0 1-5.200 0c0-1.900 2-2.700 2.600-4.700z" fill="${hole}"/>` : ''}</svg>`;
const flameLine = (s) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#7C848E" stroke-width="2" style="flex:none"><path d="${FLAME}"/></svg>`;
function fig(col, h) {
  const w = Math.round(h * 170 / 396), one = (M, l) => `<svg role="img" aria-label="${l}" width="${w}" height="${h}" viewBox="15 0 170 396"><path d="${BODY}" fill="#41464D"/>${Object.entries(M).map(([k, d]) => `<path d="${d}" fill="${col[k] || '#6A727C'}"/>`).join('')}</svg>`;
  return `<div style="display:flex;flex:none">${one(MF, 'Muskeln von vorne')}${one(MB, 'Muskeln von hinten')}</div>`;
}
const reds = (list) => Object.fromEntries(list.map((k) => [k, '#EB2833']));
const LEGS = ['quads', 'beinbeuger', 'po', 'waden'], BACKM = ['ruecken', 'unterer', 'trizeps', 'po', 'beinbeuger', 'waden', 'trapez'];
function mini(ex) {
  const p = ex.prim, k = p[0], M = BACKM.includes(k) ? MB : MF, box = k === 'waden' ? '34 268 132 132' : LEGS.includes(k) ? '34 172 132 132' : k === 'unterer' ? '38 90 124 124' : '38 50 124 124';
  return `<svg class="mini" aria-hidden="true" viewBox="${box}"><path d="${BODY}" fill="#6A727C"/><path d="${p.map((m) => M[m] || '').join(' ')}" fill="#FF3B45"/></svg>`;
}
const dayMuscles = (d) => [...new Set((d?.items || []).flatMap((i) => { const e = getEx(S, i.ex); return [...e.prim, ...e.sec]; }))];
// Die drei wichtigsten Muskeln des Tages, in der Reihenfolge, in der sie drankommen
const mainMuscles = (d) => { const c = {}; (d?.items || []).forEach((i) => { const e = getEx(S, i.ex); e.prim.forEach((m) => (c[m] = (c[m] || 0) + i.sets)); e.sec.forEach((m) => (c[m] = (c[m] || 0) + i.sets / 2)); }); const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]); return Object.keys(c).filter((m) => top.includes(m)); };
const avatar = (big) => { const p = Store.photos.profil; return p ? `<img src="${p}" alt="">` : esc((S.profile.name || 'G')[0].toUpperCase()); };
const head = (title, sub, right) => `<div class="head"><div class="grow"><h1>${title}</h1>${sub ? `<div class="mu sm">${sub}</div>` : ''}</div>${right ?? `<button class="ava" data-a="go" data-v="profil" aria-label="Profil">${avatar()}</button>`}</div>`;
const headBack = (title, right = '') => `<div class="head"><button class="back" data-a="back" aria-label="Zurück">${ic('back', 26)}</button><h1 class="grow" style="font-size:24px;line-height:28px">${title}</h1>${right}</div>`;
const press = (on) => `aria-pressed="${!!on}"`;
const exTxt = (s, ex) => (s ? setTxt(s, ex) : '');

// ---------- Diagramme
function bars(items, unit, sel) {
  const W = 320, H = 118, n = items.length, max = Math.max(...items.map((i) => i.v), 1), sl = W / n, bw = Math.min(24, sl - 6), cur = sel ?? n - 1;
  const it = items[cur];
  return `<div data-chart="bars"><div class="sm"><span class="mu">${esc(it.long || it.l)}</span> <b class="b">${unit(it.v)}</b></div><svg class="chart" viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Balkendiagramm">${items.map((i, k) => { const h = i.v ? Math.max(4, (i.v / max) * (H - 8)) : 2, x = k * sl + (sl - bw) / 2; const r = Math.min(4, h); return `<path d="M${x} ${H}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${k === cur ? '#EB2833' : '#6A727C'}"/>${n <= 8 || k % 2 === 0 ? `<text x="${x + bw / 2}" y="${H + 16}" text-anchor="middle">${esc(i.l)}</text>` : ''}<rect data-a="bar" data-k="${k}" x="${k * sl}" y="0" width="${sl}" height="${H + 20}" fill="transparent"/>`; }).join('')}</svg></div>`;
}
function line(pts, unit, sel) {
  if (pts.length < 2) return `<p class="mu sm" style="margin-top:8px">${pts.length ? `Bisher ein Eintrag: ${unit(pts[0].v)}. Ab dem zweiten siehst du hier deine Kurve.` : 'Noch keine Einträge.'}</p>`;
  const W = 320, H = 120, vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi - lo) * 0.15 || hi * 0.05 || 1, a = lo - pad, b = hi + pad, t0 = +day(pts[0].date), t1 = +day(pts[pts.length - 1].date) || t0 + 1;
  const X = (p, i) => 6 + (t1 > t0 ? (+day(p.date) - t0) / (t1 - t0) : i / (pts.length - 1)) * (W - 12), Y = (v) => H - ((v - a) / (b - a)) * H, cur = sel ?? pts.length - 1, p = pts[cur];
  const xs = pts.map(X);
  return `<div data-chart="line"><div class="sm"><span class="mu">${dShort(p.date)}</span> <b class="b">${unit(p.v, p)}</b></div><svg class="chart" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="Verlauf"><path d="M0 ${Y(hi)}H${W}M0 ${Y(lo)}H${W}" stroke="#3D4248"/><path d="${pts.map((q, i) => `${i ? 'L' : 'M'}${xs[i].toFixed(1)} ${Y(q.v).toFixed(1)}`).join('')}" fill="none" stroke="#EB2833" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${xs[cur]}" cy="${Y(p.v)}" r="5" fill="#EB2833" stroke="#2B2F34" stroke-width="2"/><text x="0" y="${H + 17}">${dShort(pts[0].date)}</text><text x="${W}" y="${H + 17}" text-anchor="end">${dShort(pts[pts.length - 1].date)}</text>${pts.map((q, i) => { const l = i ? (xs[i - 1] + xs[i]) / 2 : 0, r = i < pts.length - 1 ? (xs[i] + xs[i + 1]) / 2 : W; return `<rect data-a="bar" data-k="${i}" x="${l}" y="0" width="${Math.max(1, r - l)}" height="${H + 20}" fill="transparent"/>`; }).join('')}</svg></div>`;
}
const charts = {}; // merkt sich, wie ein Diagramm nach Antippen neu gezeichnet wird
const chart = (id, draw) => { charts[id] = draw; return `<div data-cid="${id}">${draw()}</div>`; };

// ---------- Bildschirme
const views = {
  start() {
    const n = ui.obDays;
    if (!ui.obStep) return `<div class="hero">${flame(92, '#EB2833')}<h1 style="margin-top:18px">Dein Gym. Deine Regeln.</h1><p class="mu" style="margin-top:6px">Na ja. Die Regeln macht der Trainer.</p></div>
      ${PREVIEW ? '<div class="pn sm">Das ist die Vorschau zum Ausprobieren. Trag hier noch keine echten Daten ein, die bleiben nur in der fertigen App auf deinem Startbildschirm sicher.</div>' : ''}
      <label for="obname">Wie heißt du?</label><input id="obname" type="text" autocomplete="off" value="${esc(S.profile.name)}" data-i="name">
      <div class="lab">Wie oft gehst du pro Woche?</div><div class="seg on-bg">${[2, 3, 4, 5].map((k) => `<button data-a="obDays" data-n="${k}" ${press(n === k)}>${k}</button>`).join('')}</div>
      <button class="btn pri" style="margin-top:24px" data-a="obNext">Weiter</button>
      <button class="txt" style="margin-top:8px" data-a="import">Ich habe schon eine Sicherung</button>`;
    return `<div class="head"><button class="back" data-a="obBack" aria-label="Zurück">${ic('back', 26)}</button><h1 class="grow">Dein Plan</h1></div><p class="mu" style="margin-top:6px">Der Trainer schlägt vor. Ändern kannst du alles, jederzeit.</p><div class="lab" style="margin-bottom:0">Trainings pro Woche</div>${tplCards(n)}<button class="btn out" style="margin-top:14px" data-a="ownPlan">Ich baue selbst einen</button>`;
  },
  heute() {
    const d = nextDay(S), st = streak(S), pause = activePause(S), a = S.active, done = S.sessions.some((x) => x.date === today() && isStrength(x));
    const seven = muscleSets(S, S.sessions.filter((x) => x.date > addDays(today(), -7) && x.date <= today()));
    const col7 = Object.fromEntries(Object.entries(seven).filter(([, v]) => v > 0).map(([k, v]) => [k, v >= 6 ? '#EB2833' : '#96323A']));
    const miss = planMuscles(S).filter((m) => !seven[m]), mm = mainMuscles(d);
    const goalN = Math.min(st.goal, 7);
    return `${head(DAYS[NOW().getDay()], `${NOW().getDate()}. ${MONTHS[NOW().getMonth()]}`)}
      <button class="row" style="width:100%;margin-top:14px;gap:10px" data-a="tab" data-v="trophaeen">${flame(42, pause ? 'var(--ice)' : st.n || st.done ? '#EB2833' : '#6A727C')}<span class="grow"><span class="b" style="display:block;font-size:19px;line-height:23px">${st.n ? pl(st.n, 'Woche', 'Wochen') + ' in Folge' : 'Zünd die Flamme an'}</span><span class="mu sm">${pause ? 'Eingefroren, bis du fit bist' : st.goal ? `Diese Woche ${st.done} von ${st.goal}` : 'Leg zuerst einen Plan an'}</span></span><span style="display:flex;gap:2px">${Array.from({ length: goalN }, (_, i) => (i < st.done ? flame(24, pause ? 'var(--ice)' : '#EB2833') : flameLine(24))).join('')}</span></button>
      ${strip()}
      ${d ? `<section class="pn" style="display:flex;gap:14px;padding:14px 14px 14px 8px">${fig(ui.week ? col7 : reds(dayMuscles(d)), 182)}<div class="grow" style="display:flex;flex-direction:column">
        ${ui.week ? `<h2>Rückblick</h2><div class="mu sm" style="margin-top:4px">${miss.length ? 'Noch nicht trainiert' : 'Alles aus deinem Plan war dran.'}</div><div class="b" style="font-size:15px;line-height:20px;margin-top:2px">${miss.slice(0, 5).map((m) => GROUPS[m]).join(', ')}</div>`
        : `<button data-a="pickDay" style="display:flex;align-items:center;gap:4px" aria-label="Anderen Tag wählen"><h2 style="font-size:${d.name.length > 11 ? 19 : d.name.length > 8 ? 23 : 28}px;line-height:32px;overflow-wrap:anywhere">${esc(d.name)}</h2>${ic('down', 20)}</button><div class="mu sm" style="margin-top:2px">${done ? 'Als Nächstes dran' : 'Heute dran'}</div><div class="b" style="font-size:15px;line-height:20px;margin-top:2px">${mm.slice(0, 3).map((m) => GROUPS[m]).join('<br>')}</div>`}
        <div class="seg" style="margin-top:auto"><button data-a="week" data-v="" ${press(!ui.week)}>${done ? 'Plan' : 'Heute'}</button><button data-a="week" data-v="1" ${press(ui.week)}>7 Tage</button></div></div></section>
      <div style="margin-top:6px">${d.items.map((i) => { const ex = getEx(S, i.ex), t = target(S, i.ex, i.reps, i.sets); return `<button class="li" data-a="go" data-v="uebung" data-id="${esc(i.ex)}">${mini(ex)}<span class="grow"><span class="n" style="display:block">${esc(ex.name)}</span><span class="mu xs">${t.last ? 'zuletzt ' + exTxt(t.last, ex) : 'noch nie gemacht'}</span></span>${t.top ? `<span style="color:var(--soft);display:flex" title="${t.mode === 'up' ? 'Mehr als letztes Mal' : 'Gleiches Gewicht'}">${t.mode === 'back' ? '' : ic(t.mode === 'up' ? 'up' : 'eq', 18, 3)}</span><b class="b r" style="min-width:64px;font-size:17px">${t.top.w ? fmt(t.top.w) + ' kg' : t.top.r + ' Wdh.'}</b>` : `<span class="mu sm">${i.sets} × ${i.reps}</span>`}</button>`; }).join('') || '<p class="mu" style="margin-top:14px">Für diesen Tag sind noch keine Übungen eingetragen.</p>'}
      ${d.cardio ? `<div class="li"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45">${ic('heart', 24)}</span><span class="grow n">${esc(d.cardio.type)}</span><b class="b">${fmt(d.cardio.min)} Min.</b></div>` : ''}</div>` : `<div class="pn"><h2>Kein Plan</h2><p class="mu" style="margin-top:4px">Leg einen an, dann weiß die App, was dran ist.</p><button class="btn pri" style="margin-top:14px" data-a="tab" data-v="plaene">Zum Plan</button></div>`}
      <div class="row" style="margin-top:8px;gap:10px"><span class="mu" style="display:flex">${ic('whistle', 22)}</span><span class="grow sm">${esc(Coach.home(S, d))}</span>${pause || a ? '' : `<button class="out xs b" style="height:44px;padding:0 12px;border-radius:12px;text-align:center" data-a="sheet" data-v="krank">Krank oder<br>Schmerzen?</button>`}</div>
      <button class="txt" data-a="sheet" data-v="cardio">Nur Cardio eintragen</button>
      <div class="dockbar">${a ? `<button class="btn pri" data-a="resume">Weiter trainieren <span id="clock">${clock()}</span></button>` : pause ? '<button class="btn ice" data-a="fit">Ich bin wieder fit</button>' : `<button class="btn pri" data-a="begin" ${d && d.items.length ? '' : 'disabled style="opacity:.4"'}>${done ? 'Noch ein Training starten' : 'Training starten'}</button>`}</div>`;
  },
  plaene() {
    const p = plan(S); if (!p) return `${head('Dein Plan')}<p class="mu" style="margin-top:8px">Noch kein Plan. Der Trainer hilft dir.</p>${tplCards(ui.obDays)}<button class="btn out" style="margin-top:14px" data-a="ownPlan">Eigenen Plan bauen</button>`;
    const d = p.days.find((x) => x.id === ui.dayId) || nextDay(S) || p.days[0], nx = nextDay(S), n = p.days.length;
    ui.dayId = d?.id;
    return `${head('Dein Plan')}
      <button class="row" style="width:100%;margin-top:4px;min-height:44px;gap:6px" data-a="sheet" data-v="plaene"><span class="b grow" style="overflow-wrap:anywhere">${esc(p.name)}</span><span class="sm mu">wechseln</span>${ic('down', 18)}</button>
      <div class="row" style="gap:8px;font-size:15px">${flame(22, '#EB2833')}<span>${!n ? 'Leg deinen ersten Trainingstag an' : goalNow(S) === n ? `${pl(n, 'Tag', 'Tage')} im Plan, also ${pl(n, 'Training', 'Trainings')} pro Woche` : `${pl(n, 'Tag', 'Tage')} im Wechsel, ${pl(goalNow(S), 'Training', 'Trainings')} pro Woche`}</span></div>
      <div class="days">${p.days.map((x) => `<button data-a="day" data-id="${x.id}" ${press(x === d)}>${esc(x.name)}<span>${x === nx ? 'dran' : pl(x.items.length, 'Übung', 'Übungen')}</span></button>`).join('')}${n < 7 ? `<button class="plus" data-a="addDay" aria-label="Trainingstag hinzufügen">${ic('plus', 22)}</button>` : ''}</div>
      ${d ? `<div class="pn row between" style="padding:12px 8px 12px 16px"><button class="grow" data-a="sheet" data-v="tag"><h2 style="overflow-wrap:anywhere">${esc(d.name)}</h2><span class="mu" style="font-size:15px;display:flex;align-items:center;gap:6px;margin-top:4px">Tag bearbeiten ${ic('next', 16)}</span></button>${fig(reds(dayMuscles(d)), 104)}</div>
      <div style="margin-top:6px">${d.items.map((i, k) => { const ex = getEx(S, i.ex); return `<button class="li" data-a="sheet" data-v="item" data-k="${k}">${mini(ex)}<span class="grow n">${esc(ex.name)}${i.ss && d.items[k + 1] ? '<span class="mu xs" style="display:block;font-weight:500">Supersatz mit der nächsten</span>' : ''}</span><span class="mu">${i.sets} × ${i.reps}</span></button>`; }).join('')}
      ${d.cardio ? `<button class="li" data-a="sheet" data-v="tagcardio"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45">${ic('heart')}</span><span class="grow n">${esc(d.cardio.type)}</span><span class="mu">${fmt(d.cardio.min)} Min.</span></button>` : ''}</div>
      <div class="btns"><button class="btn pri" data-a="go" data-v="picker" data-for="plan">${ic('plus', 20)}Übung</button>${d.cardio ? '' : `<button class="btn out" data-a="sheet" data-v="tagcardio">${ic('heart', 20)}Cardio</button>`}</div>` : ''}`;
  },
  verlauf() {
    const { kind, off } = ui.period, p = period(kind, off), s = stats(S, p), prev = stats(S, period(kind, off - 1)), late = p.to < today() || p.to === today();
    const title = kind === 'week' ? (off === 0 ? 'Diese Woche' : off === -1 ? 'Letzte Woche' : `${dNum(p.from)} bis ${dNum(p.to)}`) : kind === 'month' ? `${MONTHS[day(p.from).getMonth()]} ${p.from.slice(0, 4)}` : p.from.slice(0, 4);
    const cmp = (a, b, f) => (late && b ? `<div class="mu xs">davor ${f(b)}</div>` : '');
    const series = kind === 'year' ? Array.from({ length: 12 }, (_, i) => { const q = { from: `${p.from.slice(0, 4)}-${pad(i + 1)}-01`, to: `${p.from.slice(0, 4)}-${pad(i + 1)}-31` }; return { l: MONTHS[i].slice(0, 1), long: MONTHS[i], v: stats(S, q).volume }; })
      : Array.from({ length: kind === 'week' ? 8 : 6 }, (_, i) => { const q = period(kind, off - (kind === 'week' ? 7 : 5) + i); return { l: kind === 'week' ? dNum(q.from) : MONTHS[day(q.from).getMonth()].slice(0, 3), long: kind === 'week' ? 'Woche ab ' + dNum(q.from) : MONTHS[day(q.from).getMonth()], v: stats(S, q).volume }; });
    const ms = Object.entries(s.muscles).sort((a, b) => b[1] - a[1]), mx = Math.max(...ms.map((m) => m[1]), 1), zero = planMuscles(S).filter((m) => !s.muscles[m]);
    const tile = (v, l, c) => `<div><div class="v">${v}</div><div class="mu sm">${l}</div>${c}</div>`;
    return `${head('Verlauf')}<div class="seg on-bg" style="margin-top:12px">${[['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr']].map(([k, l]) => `<button data-a="kind" data-v="${k}" ${press(k === kind)}>${l}</button>`).join('')}</div>
      <div class="row between" style="margin-top:8px"><button class="back" data-a="shift" data-n="-1" aria-label="Davor">${ic('back')}</button><h3>${title}</h3><button class="back" style="margin:0 -14px 0 0;${off === 0 ? 'opacity:.25' : ''}" data-a="shift" data-n="1" ${off === 0 ? 'disabled' : ''} aria-label="Danach">${ic('next')}</button></div>
      <div class="pn" style="margin-top:4px;background:#fff;color:var(--bg)"><div class="row b" style="gap:8px">${ic('whistle', 22)}${{ week: 'Wochenfazit', month: 'Monatsfazit', year: 'Jahresrückblick' }[kind]}</div>${Coach.recap(S, p).map((t) => `<p style="margin-top:6px">${esc(t)}</p>`).join('')}</div>
      <div class="tiles">${tile(kind === 'week' ? `${s.count} von ${goalFor(S, p.from)}` : s.count, 'Trainings', cmp(s.count, prev.count, fmt))}${tile(dur(s.minutes), 'trainiert', cmp(s.minutes, prev.minutes, dur))}${tile(kg(s.volume), 'bewegt', cmp(s.volume, prev.volume, kg))}${tile(s.records.length, s.records.length === 1 ? 'Rekord' : 'Rekorde', cmp(1, prev.records.length, fmt))}${s.cardio ? tile(dur(s.cardio), 'Cardio', s.km ? `<div class="mu xs">${fmt(s.km)} km</div>` : '') : ''}${tile(s.sets, 'Sätze', '')}</div>
      <div class="pn"><h3>Bewegtes Gewicht</h3>${chart('vol', (k) => bars(series, kg, k ?? (kind === 'year' ? (off === 0 ? NOW().getMonth() : 11) : undefined)))}</div>
      ${ms.length ? `<div class="pn"><h3>Sätze pro Muskel</h3><div style="margin-top:6px">${ms.map(([m, v]) => `<div class="mb"><span>${GROUPS[m]}</span><i><b style="width:${(v / mx) * 100}%"></b></i><span class="r b">${fmt(v, 1)}</span></div>`).join('')}</div>${zero.length ? `<p class="mu sm" style="margin-top:6px">Gar nicht dran: ${zero.map((m) => GROUPS[m]).join(', ')}</p>` : ''}</div>` : ''}
      ${s.records.length ? `<div class="pn"><h3>Rekorde</h3>${s.records.slice().reverse().slice(0, ui.allRec ? 999 : 6).map((r) => `<button class="li" data-a="go" data-v="uebung" data-id="${esc(r.ex)}">${mini(getEx(S, r.ex))}<span class="grow"><span class="n" style="display:block">${esc(getEx(S, r.ex).name)}</span><span class="mu xs">${dShort(r.date)}, vorher ${exTxt(r.from, getEx(S, r.ex))}</span></span><b class="b">${r.w ? fmt(r.w) + ' kg' : r.r + ' Wdh.'}</b></button>`).join('')}${s.records.length > 6 && !ui.allRec ? `<button class="txt" data-a="allRec">Alle ${s.records.length} zeigen</button>` : ''}</div>` : ''}
      <div style="margin-top:10px">${[['trainings', 'Alle Trainings', 'list'], ['uebungen', 'Meine Übungen', 'gym'], ['gewicht', 'Körpergewicht', 'graph']].map(([v, l, i]) => `<button class="li" data-a="go" data-v="${v}">${ic(i)}<span class="grow n">${l}</span>${ic('next', 20)}</button>`).join('')}<button class="li" data-a="sheet" data-v="nachtrag">${ic('plus')}<span class="grow n">Training nachtragen</span>${ic('next', 20)}</button></div>`;
  },
  trophaeen() {
    const t = trophies(S), st = streak(S), got = t.filter((x) => x.date && !(x.group === 'kraft' && t.some((y) => y.date && y.group === 'kraft' && y.need > x.need && y.id.split('_').slice(1).join('_') === x.id.split('_').slice(1).join('_')))).sort((a, b) => (a.date < b.date ? 1 : -1)), open = t.filter((x) => !x.date && x.group !== 'ziel');
    const nextUp = ['serie', 'fleiss', 'kraft'].flatMap((g) => { const l = open.filter((x) => x.group === g); if (g === 'fleiss') return [l.find((x) => x.id[0] === 't'), l.find((x) => x.id[0] === 'v')].filter(Boolean); return l.sort((a, b) => b.have / b.need - a.have / a.need).slice(0, g === 'kraft' ? 3 : 1); });
    const goals = t.filter((x) => x.group === 'ziel');
    const row = (x) => `<div class="tro ${x.date ? 'y' : ''}"><span class="c">${ic(x.group === 'serie' ? 'cup' : x.group === 'kraft' ? 'up' : x.group === 'ziel' ? 'check' : 'gym', 22)}</span><div class="grow"><div class="b" style="overflow-wrap:anywhere">${esc(x.name)}</div>${x.date ? `<div class="mu sm">${dShort(x.date)}</div>` : `<div class="mu sm">${x.unit === 'kg' && x.need >= 1e4 ? `${kg(x.have)} von ${kg(x.need)}` : x.unit === '%' ? `bisher +${fmt(x.have, 0)} %` : `${fmt(x.have)} von ${fmt(x.need)} ${x.unit}`}</div><div class="prog"><b style="width:${Math.min(100, (x.have / x.need) * 100)}%"></b></div>`}</div></div>`;
    return `${head('Trophäen')}<div class="pn row">${flame(56, activePause(S) ? 'var(--ice)' : st.n ? '#EB2833' : '#6A727C', 'var(--pn)')}<div class="grow"><h2>${pl(st.n, 'Woche', 'Wochen')} in Folge</h2><div class="mu sm" style="margin-top:2px">${st.best > st.n ? `Dein Rekord: ${pl(st.best, 'Woche', 'Wochen')}` : st.n ? 'Das ist dein Rekord.' : 'Schaff dein Wochenziel, dann brennt sie.'}</div></div></div>
      <div class="row between" style="margin-top:20px"><h3>Eigene Ziele</h3><button class="link" data-a="sheet" data-v="ziel">Ziel setzen</button></div>${goals.map((g) => `<button style="width:100%" data-a="sheet" data-v="zielweg" data-id="${g.id.slice(1)}">${row(g)}</button>`).join('') || '<p class="mu sm">Zum Beispiel 35er Kurzhanteln auf der Schrägbank, achtmal.</p>'}
      <h3 style="margin-top:20px">Als Nächstes</h3>${nextUp.map(row).join('')}
      <h3 style="margin-top:20px">${got.length ? `Geholt: ${got.filter((x) => x.group !== 'ziel').length}` : 'Noch keine geholt'}</h3>${got.filter((x) => x.group !== 'ziel').map(row).join('') || '<p class="mu sm">Die erste gibt es nach dem ersten Training.</p>'}`;
  },
  profil() {
    const p = Store.photos.profil, b = S.lastBackup;
    return `${headBack('Profil')}<div style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:10px"><button class="ava big" data-a="photo" data-key="profil" aria-label="Profilbild wählen">${avatar()}</button><button class="link" data-a="photo" data-key="profil">${p ? 'Bild ändern' : 'Bild wählen'}</button></div>
      <label for="pname">Name</label><input id="pname" type="text" autocomplete="off" value="${esc(S.profile.name)}" data-i="name">
      <div class="pn"><h3>Sicherung</h3><p class="mu sm" style="margin-top:4px">${b ? `Zuletzt gesichert: ${dShort(b.slice(0, 10))}.` : 'Noch nie gesichert.'} Deine Daten liegen nur auf diesem Handy. Löschst du die App vom Startbildschirm, sind sie ohne Sicherung weg.</p>
        <button class="btn pri" style="margin-top:12px" data-a="export">${ic('save', 20)}Alles sichern</button><button class="btn out" style="margin-top:8px" data-a="import">Datei einspielen</button><p class="mu xs" style="margin-top:10px">Dieselbe Datei kannst du Claude im Chat geben, damit er dein Training auswertet. Auch Pläne von Claude spielst du hier ein.</p>${ui.undo ? '<button class="txt" data-a="undo">Letztes Einspielen rückgängig machen</button>' : ''}</div>
      <div class="pn"><button class="row between" style="width:100%;min-height:44px" role="switch" aria-checked="${S.settings.timer}" data-a="timer"><span><span class="b" style="display:block">Pausentimer</span><span class="mu sm">Läuft nach jedem Satz los</span></span><span class="sw"></span></button>${S.settings.timer ? `<div class="row between" style="margin-top:10px"><span class="mu">Pause</span><div class="step"><button data-a="tsec" data-n="-15" aria-label="Kürzer">−</button><b style="min-width:64px">${mmss(S.settings.timerSec)}</b><button data-a="tsec" data-n="15" aria-label="Länger">+</button></div></div>` : ''}</div>
      <p class="mu xs" style="text-align:center;margin-top:18px">Version ${VERSION}</p>`;
  },
  picker(v) {
    const q = (v.q || '').toLowerCase(), g = v.g, here = pickedIds(v);
    const all = [...Object.values(S.custom).filter((e) => !e.gone), ...Object.values(LIB)].filter((e) => (!q || e.name.toLowerCase().includes(q)) && (!g || e.prim.includes(g))).sort((a, b) => (!!S.custom[b.id] - !!S.custom[a.id]) || a.name.localeCompare(b.name, 'de'));
    return `${headBack('Übung wählen', '<button class="link b" data-a="back">Fertig</button>')}
      <input type="search" placeholder="Suchen" aria-label="Übung suchen" value="${esc(v.q || '')}" data-i="q" style="margin-top:10px">
      <div class="chips scroll" style="margin-top:10px"><button data-a="grp" data-v="" ${press(!g)}>Alle</button>${Object.entries(GROUPS).map(([k, l]) => `<button data-a="grp" data-v="${k}" ${press(g === k)}>${l}</button>`).join('')}</div>
      <button class="li" style="margin-top:8px" data-a="go" data-v="eigene"><span class="mini" style="display:flex;align-items:center;justify-content:center">${ic('cam', 22)}</span><span class="grow n">Eigene Übung anlegen</span>${ic('next', 20)}</button>
      <div id="results">${all.map((e) => `<button class="li" data-a="pick" data-id="${esc(e.id)}" ${press(here.includes(e.id))}>${mini(e)}<span class="grow"><span class="n" style="display:block">${esc(e.name)}</span><span class="mu xs">${EQUIP[e.eq]}</span></span>${here.includes(e.id) ? `<span style="color:var(--soft);display:flex">${ic('check', 24, 3)}</span>` : `<span class="mu" style="display:flex">${ic('plus', 22)}</span>`}</button>`).join('') || `<p class="mu" style="margin-top:14px">Nichts gefunden. Leg sie als eigene Übung an.</p>`}</div>`;
  },
  eigene(v) {
    v.f ??= v.id ? { ...S.custom[v.id], prim: [...S.custom[v.id].prim] } : { name: '', eq: 'ma', prim: [], perSide: false, inc: 2.5 };
    v.photo ??= v.id ? Store.photos['ex_' + v.id] || '' : '';
    const f = v.f;
    return `${headBack(v.id ? 'Übung ändern' : 'Eigene Übung')}<button style="width:100%;margin-top:12px" data-a="photo" data-key="form">${v.photo ? `<img class="shot" src="${v.photo}" alt="Foto vom Gerät">` : `<span class="shot empty">${ic('cam', 30)}Foto vom Gerät</span>`}</button>
      <label for="ename">Name</label><input id="ename" type="text" autocomplete="off" placeholder="Latzug einarmig, Kabel oben" value="${esc(f.name)}" data-i="ename">
      <div class="lab">Welche Muskeln trainiert sie?</div><div class="row between" style="gap:8px;margin-left:-8px">${fig(reds(f.prim), 196)}<div class="chips mus">${Object.entries(GROUPS).map(([k, l]) => `<button data-a="mus" data-v="${k}" ${press(f.prim.includes(k))}>${l}</button>`).join('')}</div></div>
      <div class="lab">Womit?</div><div class="chips">${Object.entries(EQUIP).map(([k, l]) => `<button data-a="eq" data-v="${k}" ${press(f.eq === k)}>${l}</button>`).join('')}</div>
      <button class="row between" style="width:100%;min-height:52px;margin-top:14px" role="switch" aria-checked="${f.perSide}" data-a="side"><span><span class="b" style="display:block">Gewicht pro Seite</span><span class="mu sm">Für einarmige Übungen und Kurzhanteln</span></span><span class="sw"></span></button>
      <button class="btn pri" style="margin-top:18px" data-a="saveEx">Speichern</button>${v.id ? '<button class="txt danger" style="margin-top:6px" data-a="delEx">Übung löschen</button>' : ''}`;
  },
  uebung(v) {
    const ex = getEx(S, v.id), h = history(S, v.id), b = bestSet(S, v.id), bw = ex.eq === 'kg' && !h.some((x) => x.top.w), photo = Store.photos['ex_' + v.id], note = S.meta[v.id]?.note || '';
    return `${headBack(esc(ex.name), S.custom[v.id] ? `<button class="link" data-a="go" data-v="eigene" data-id="${esc(v.id)}">Ändern</button>` : '')}
      ${photo ? `<button style="width:100%;margin-top:12px" data-a="photo" data-key="ex_${esc(v.id)}"><img class="shot" src="${photo}" alt="Foto vom Gerät"></button>` : ''}
      <div class="pn row between" style="padding:12px 8px 12px 16px"><div class="grow"><div class="mu sm">Bestleistung</div><div style="font-size:24px;line-height:30px;font-weight:800">${b ? exTxt(b, ex) : 'Noch keine'}</div><div class="mu sm" style="margin-top:4px">${EQUIP[ex.eq]}${ex.perSide ? ', Gewicht pro Seite' : ''}</div></div>${fig({ ...Object.fromEntries(ex.sec.map((m) => [m, '#96323A'])), ...reds(ex.prim) }, 104)}</div>
      <div class="pn"><h3>Schwerster Satz</h3>${chart('ex', (k) => line(h.map((x) => ({ date: x.session.date, v: bw ? x.top.r : x.top.w || 0, t: x.top })), (n, p) => (p ? exTxt(p.t, ex) : fmt(n) + (bw ? ' Wdh.' : ' kg')), k))}</div>
      <label for="note">Notiz</label><textarea id="note" placeholder="Zum Beispiel: Sitz auf Stufe 4" data-i="note" data-id="${esc(v.id)}">${esc(note)}</textarea>
      <div class="row between" style="margin-top:14px"><span class="b">Steigerung</span><div class="chips">${[1, 1.25, 2, 2.5, 5].map((n) => `<button style="padding:0 11px" data-a="inc" data-n="${n}" ${press(ex.inc === n)}>${fmt(n)}</button>`).join('')}</div></div>
      <div class="btns">${photo ? '' : `<button class="btn out" data-a="photo" data-key="ex_${esc(v.id)}">${ic('cam', 20)}Foto</button>`}<button class="btn out" data-a="sheet" data-v="ziel" data-ex="${esc(v.id)}">Ziel setzen</button></div>
      ${h.length ? `<h3 style="margin-top:22px">Letzte Male</h3>${h.slice(-12).reverse().map((x) => `<button class="li" data-a="editS" data-id="${x.session.id}"><span class="mu" style="min-width:64px">${dShort(x.session.date)}</span><span class="grow b sm">${x.sets.map((s) => (s.w ? fmt(s.w) + ' × ' : '') + s.r).join(', ')}</span></button>`).join('')}` : ''}`;
  },
  uebungen() {
    const ids = usedEx(S).filter((id) => LIB[id] || S.custom[id]).filter((id) => !S.custom[id]?.gone || history(S, id).length).sort((a, b) => getEx(S, a).name.localeCompare(getEx(S, b).name, 'de'));
    return `${headBack('Meine Übungen')}<div style="margin-top:8px">${ids.map((id) => { const e = getEx(S, id), b = bestSet(S, id); return `<button class="li" data-a="go" data-v="uebung" data-id="${esc(id)}">${mini(e)}<span class="grow n">${esc(e.name)}</span><span class="mu sm">${b ? exTxt(b, e) : ''}</span></button>`; }).join('') || '<p class="mu">Noch keine.</p>'}</div>`;
  },
  trainings() {
    const l = sorted(S).reverse(); let m = '';
    return `${headBack('Alle Trainings', `<button class="back" style="margin:0 -10px 0 0" data-a="sheet" data-v="nachtrag" aria-label="Training nachtragen">${ic('plus')}</button>`)}${l.slice(0, v_limit()).map((x) => { const k = `${MONTHS[day(x.date).getMonth()]} ${x.date.slice(0, 4)}`, h = k !== m ? `<h3 style="margin-top:18px">${(m = k)}</h3>` : ''; const c = x.cardio.map((q) => `${q.type} ${fmt(q.min)} Min.`).join(', '); return `${h}<button class="li" data-a="editS" data-id="${x.id}"><span class="grow"><span class="n" style="display:block">${esc(x.entries.length ? x.name : 'Cardio')}</span><span class="mu xs">${dLong(x.date)}${x.minutes && x.entries.length ? ', ' + dur(x.minutes) : ''}${c ? ', ' + esc(c) : ''}</span></span>${x.entries.length ? `<b class="b">${kg(volume(S, x))}</b>` : ''}${ic('next', 20)}</button>`; }).join('') || '<p class="mu" style="margin-top:14px">Noch kein Training eingetragen.</p>'}${l.length > v_limit() ? '<button class="txt" data-a="more">Mehr zeigen</button>' : ''}`;
  },
  gewicht() {
    const w = [...S.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
    return `${headBack('Körpergewicht')}<div class="pn">${chart('kg', (k) => line(w.map((x) => ({ date: x.date, v: x.kg })), (n) => fmt(n, 1) + ' kg', k))}</div><button class="btn pri" style="margin-top:14px" data-a="sheet" data-v="gewicht">Gewicht eintragen</button><div style="margin-top:10px">${w.slice().reverse().map((x) => `<div class="li"><span class="grow">${dLong(x.date)}</span><b class="b">${fmt(x.kg, 1)} kg</b><button class="back" style="margin:0 -10px 0 0;color:var(--mu)" data-a="delW" data-id="${x.date}" aria-label="Eintrag löschen">${ic('x', 20)}</button></div>`).join('')}</div>`;
  },
  training() {
    const s = W(), ed = ui.edit; if (!s) { ui.stack.pop(); return screen(); }
    const gs = groups(s);
    const top = ed ? `<button class="back" data-a="editBack" aria-label="Abbrechen">${ic('x')}</button><h3 class="grow">${ed.isNew ? 'Nachtragen' : 'Bearbeiten'}</h3><button class="pri b" style="height:44px;padding:0 18px;border-radius:12px" data-a="editSave">Speichern</button>`
      : `<button class="back" data-a="back" aria-label="Zurück, das Training läuft weiter">${ic('down', 26)}</button><div class="grow"><h3 style="overflow-wrap:anywhere">${esc(s.name)}</h3><div class="mu sm" id="clock" style="font-variant-numeric:tabular-nums">${clock()}</div></div><button class="pri b" style="height:44px;padding:0 18px;border-radius:12px" data-a="finish">Fertig</button>`;
    return `<div class="wtop">${top}</div>
      ${ed ? `<div class="row"><div class="grow"><label for="edate" style="margin-top:8px">Datum</label><input id="edate" type="date" max="${today()}" value="${s.date}" data-i="edate"></div><div style="width:120px"><label for="emin" style="margin-top:8px">Minuten</label><input id="emin" type="text" inputmode="numeric" value="${s.minutes ?? ''}" data-i="emin"></div></div>` : ''}
      ${gs.map((g, gi) => group(s, g, gi)).join('')}
      ${s.cardio.map((c, k) => `<div class="ex"><div class="row" style="min-height:52px"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45;background:var(--bg)">${ic('heart')}</span><span class="grow n b">${esc(c.type)}</span>${c.min ? `<b class="b">${fmt(c.min)} Min.${c.km ? ', ' + fmt(c.km) + ' km' : ''}</b>` : `<span class="mu">Ziel ${fmt(c.goal || 20)} Min.</span>`}<button class="link" data-a="sheet" data-v="cardioin" data-k="${k}">${c.min ? 'Ändern' : 'Eintragen'}</button></div></div>`).join('')}
      <div class="btns"><button class="btn gr" data-a="go" data-v="picker" data-for="session">${ic('plus', 20)}Übung</button><button class="btn gr" data-a="sheet" data-v="cardioin">${ic('heart', 20)}Cardio</button></div>
      ${ed ? (ed.isNew ? '' : '<button class="txt danger" style="margin-top:8px" data-a="delS">Training löschen</button>') : '<button class="txt danger" style="margin-top:8px" data-a="sheet" data-v="verwerfen">Training verwerfen</button>'}`;
  },
  fertig(v) {
    const s = S.sessions.find((x) => x.id === v.id); if (!s) return views.heute(); const st = streak(S), recs = records(S).filter((r) => r.session === s.id), t = trophies(S).filter((x) => x.date && !v.before.includes(x.id));
    return `<div class="hero" style="padding-top:4vh">${flame(84, '#EB2833')}<h1 style="margin-top:12px">${st.done >= st.goal && st.goal ? 'Wochenziel geschafft' : 'Training erledigt'}</h1><p class="mu" style="margin-top:4px">${st.goal ? `Diese Woche ${st.done} von ${st.goal}` : ''}</p></div>
      <div class="pn row" style="background:#fff;color:var(--bg)">${ic('whistle', 26)}<span class="grow b">${esc(Coach.finish(S, s, recs))}</span></div>
      <div class="tiles"><div><div class="v">${dur(s.minutes || 0)}</div><button class="link mu" style="min-height:32px" data-a="sheet" data-v="dauer" data-id="${s.id}">Dauer ändern</button></div><div><div class="v">${kg(volume(S, s))}</div><div class="mu sm">bewegt</div></div></div>
      ${recs.length ? `<div class="pn"><h3>Rekorde</h3>${recs.map((r) => `<div class="li">${mini(getEx(S, r.ex))}<span class="grow n">${esc(getEx(S, r.ex).name)}</span><b class="b">${exTxt(r, getEx(S, r.ex))}</b></div>`).join('')}</div>` : ''}
      ${t.length ? `<div class="pn"><h3>${t.length === 1 ? 'Neue Trophäe' : 'Neue Trophäen'}</h3>${t.map((x) => `<div class="tro y"><span class="c">${ic('cup', 22)}</span><b class="b grow">${esc(x.name)}</b></div>`).join('')}</div>` : ''}
      <button class="btn pri" style="margin-top:20px" data-a="home">Weiter</button>`;
  }
};
const v_limit = () => ui.limit || 40;
// Vorschläge vom Trainer: jeder Plan mit seinen Tagen, Muskeln und auf Wunsch allen Übungen
const tplDay = (k) => ({ items: D[k][1].map(([ex, sets, reps]) => ({ ex, sets, reps })) });
const tplCards = (n) => `<div class="seg on-bg" style="margin-top:12px" role="group" aria-label="Trainings pro Woche">${[2, 3, 4, 5].map((k) => `<button data-a="tplN" data-n="${k}" ${press(n === k)}>${k}×</button>`).join('')}</div>${TEMPLATES[n].map((t, i) => { const open = ui.tplOpen === `${n}-${i}`; return `<div class="pn tpl"><h3>${t.name}</h3><div class="mu sm" style="margin-top:2px">${t.why}</div><div class="tdays ${t.days.length === 5 ? 'five' : ''}">${t.days.map((d) => `<div>${fig(reds(dayMuscles(tplDay(d))), 84)}<span>${D[d][0]}</span></div>`).join('')}</div>${open ? t.days.map((d) => `<div style="margin-top:12px"><b class="b">${D[d][0]}</b>${D[d][1].map(([ex, s, r]) => `<div class="row between sm mu" style="line-height:24px"><span>${LIB[ex].name}</span><span>${s} × ${r}</span></div>`).join('')}</div>`).join('') : ''}<div class="btns"><button class="btn out" style="height:46px;font-size:16px" data-a="tplOpen" data-v="${n}-${i}" aria-expanded="${open}">${open ? 'Zuklappen' : 'Ansehen'}</button><button class="btn pri" style="height:46px;font-size:16px" data-a="tpl" data-n="${n}" data-k="${i}">Nehmen</button></div></div>`; }).join('')}`;

// Eine einzige Hinweiszeile auf der Startseite, das Wichtigste zuerst
function recapDue() {
  const t = today(), sun = day(t).getDay() === 0, has = (p) => S.sessions.some((x) => x.date >= p.from && x.date <= p.to);
  const c = [['year', t.slice(5) === '12-31' ? 0 : t.slice(5) <= '01-31' ? -1 : null], ['month', addDays(t, 1).slice(8) === '01' ? 0 : t.slice(8) <= '07' ? -1 : null], ['week', sun ? 0 : -1]];
  for (const [k, o] of c) { if (o === null) continue; const p = period(k, o); if (!S.seen[k + p.from] && has(p)) return { k, o, p }; }
  return null;
}
function strip() {
  const r = recapDue(), item = (a, icon, t, extra = '') => `<button class="strip" data-a="${a}" ${extra}>${icon}<span class="grow b" style="font-size:15px">${t}</span>${ic('next', 20)}</button>`;
  if (r) return item('recap', ic('whistle', 22), { week: 'Dein Wochenfazit ist da', month: 'Dein Monatsfazit ist da', year: 'Dein Jahresrückblick ist da' }[r.k], `data-k="${r.k}" data-o="${r.o}"`);
  if (S.sessions.length >= 3 && !PREVIEW && (!S.lastBackup || daysBetween(S.lastBackup.slice(0, 10), today()) >= 14)) return item('go', ic('save', 22), 'Sichere deine Daten', 'data-v="profil"');
  const lw = S.weights.map((w) => w.date).sort().pop(); if (lw && daysBetween(lw, today()) >= 7) return item('sheet', ic('graph', 22), 'Trag dein Körpergewicht ein', 'data-v="gewicht"');
  return '';
}

// ---------- Training
const W = () => (ui.edit ? ui.edit.s : S.active);
const groups = (s) => { const g = []; s.entries.forEach((e, i) => { if (i && s.entries[i - 1].ss) g[g.length - 1].push(i); else g.push([i]); }); return g; };
const clock = () => { if (!S.active) return ''; const t = Math.max(0, Math.floor((+NOW() - S.active.start) / 1000)), h = Math.floor(t / 3600); return `${h ? h + ':' : ''}${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`; };
const mmss = (s) => `${Math.floor(s / 60)}:${pad(s % 60)}`;
function suggest(s, e, i) {
  const x = e.sets[i], t = target(S, e.ex, e.reps, e.n, s), ex = getEx(S, e.ex);
  if (x.warm) return { w: t.top?.w ? Math.max(ex.inc, Math.round((t.top.w * 0.5) / ex.inc) * ex.inc) : ex.eq === 'kg' ? 0 : null, r: 10 };
  const k = e.sets.slice(0, i).filter((q) => !q.warm).length, before = e.sets.slice(0, i).filter((q) => !q.warm).pop();
  if (t.mode === 'first') return { w: before?.w ?? t.sets[0].w, r: before?.r ?? e.reps };
  return t.sets[k] || t.sets[t.sets.length - 1];
}
function group(s, g, gi) {
  const open = ui.openGroup === gi, es = g.map((i) => s.entries[i]);
  return `<section class="ex ${open ? 'open' : ''} ${es.every((e) => e.sets.length && e.sets.every((x) => x.done)) ? 'full' : ''}" data-g="${gi}">${g.length > 1 ? `<div class="row mu xs" style="gap:6px;padding-top:6px">${ic('chain', 16)}Supersatz, im Wechsel</div>` : ''}${g.map((i) => entry(s, i, open, gi)).join(open && g.length > 1 ? '<div style="height:12px"></div>' : '')}</section>`;
}
function entry(s, i, open, gi) {
  const e = s.entries[i], ex = getEx(S, e.ex), done = e.sets.filter((x) => x.done).length, photo = Store.photos['ex_' + e.ex], note = S.meta[e.ex]?.note;
  const bar = e.pain ? 'Abgebrochen' : done === e.sets.length && done ? ic('check', 22, 3) : `${done} von ${e.sets.length}`;
  const hd = `<button class="li" data-a="open" data-g="${gi}" aria-expanded="${open}">${photo ? `<img class="mini" src="${photo}" alt="">` : mini(ex).replace('class="mini"', 'class="mini" style="background:var(--bg)"')}<span class="grow n">${esc(ex.name)}</span><span class="bar">${bar}</span></button>`;
  if (!open) return hd;
  const t = target(S, e.ex, e.reps, e.n, s), last = t.lastSets; let k = 0;
  const goal = t.mode === 'first' ? `Erstes Mal. Setz die Marke: ${e.n} × ${e.reps}.` : t.mode === 'back' ? 'Nach der Pause: gleiches Gewicht, sauber.' : t.mode === 'up' ? `Heute mehr: ${exTxt(t.top, ex)}` : t.top.w ? `${fmt(t.top.w)} kg halten, mehr Wiederholungen` : `Heute mehr: ${exTxt(t.top, ex)}`;
  return `${hd}${photo ? `<img class="shot" style="margin:6px 0 8px" src="${photo}" alt="Foto vom Gerät">` : ''}${ui.edit ? '' : `<div class="b" style="font-size:15px">${goal}</div>`}${note ? `<div class="mu sm" style="margin-top:2px">${esc(note)}</div>` : ''}
    ${e.pain ? '<p class="mu sm" style="margin-top:8px">Wegen Schmerzen abgebrochen. Richtig so. Bleibt es, lass es ansehen.</p>' : `<div class="sets"><span class="h">Satz</span><span class="h">Letztes Mal</span><span class="h" style="text-align:center">${ex.perSide ? (ex.eq === 'kh' ? 'kg/Hand' : 'kg/Seite') : ex.eq === 'kg' ? '+ kg' : 'kg'}</span><span class="h" style="text-align:center">Wdh.</span><span></span>
    ${e.sets.map((x, j) => { const sg = suggest(s, e, j), l = x.warm ? null : last[k]; if (!x.warm) k++; const id = `${i}-${j}`; return `<button class="no ${x.warm ? 'w' : ''}" data-a="warm" data-e="${i}" data-j="${j}" aria-label="${x.warm ? 'Aufwärmsatz' : 'Satz ' + k}, antippen zum Umschalten">${x.warm ? 'A' : k}</button><span class="mu sm">${x.warm ? 'Aufwärmen' : l ? `${l.w ? fmt(l.w) + ' × ' : ''}${l.r}` : '–'}</span><input type="text" inputmode="decimal" id="w${id}" data-i="w" data-e="${i}" data-j="${j}" class="${x.done ? 'ok' : ''}" aria-label="Gewicht" value="${x.w != null ? fmt(x.w).replace('.', '') : ''}" placeholder="${sg.w != null ? fmt(sg.w).replace('.', '') : ''}"><input type="text" inputmode="numeric" id="r${id}" data-i="r" data-e="${i}" data-j="${j}" class="${x.done ? 'ok' : ''}" aria-label="Wiederholungen" value="${x.r ?? ''}" placeholder="${sg.r ?? ''}"><button class="ck" data-a="check" data-e="${i}" data-j="${j}" ${press(x.done)} aria-label="Satz geschafft">${ic('check', 24, 3)}</button>`; }).join('')}</div>`}
    <div class="row between" style="margin-top:4px;gap:4px">${e.pain ? `<button class="link" data-a="pain" data-e="${i}">Doch weitermachen</button>` : `<button class="link" data-a="addSet" data-e="${i}">+ Satz</button>${e.sets.length ? `<button class="link" data-a="rmSet" data-e="${i}">− Satz</button>` : ''}`}<button class="link" data-a="sheet" data-v="entry" data-e="${i}">Mehr</button></div>`;
}
const redrawTraining = () => { if (cur().v === 'training') render(); };

// ---------- Pausentimer
let rest = null;
function startRest() { rest = { end: Date.now() + S.settings.timerSec * 1000, rang: false }; drawRest(); }
function drawRest() {
  let el = $('#rest'); if (!rest) { el?.remove(); return; }
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left < -20) { rest = null; el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'rest'; el.className = 'rest'; el.innerHTML = `<span></span><button data-a="restX" aria-label="Timer schließen">${ic('x', 20, 3)}</button>`; document.body.append(el); }
  el.firstChild.textContent = left > 0 ? mmss(left) : 'Weiter!'; el.classList.toggle('zero', left <= 0);
  if (left <= 0 && !rest.rang) { rest.rang = true; beep(); }
}
let actx; const beep = () => { try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); [0, 0.22].forEach((t) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.15, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + t + 0.18); o.connect(g).connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.2); }); } catch {} };
setInterval(() => { const c = $('#clock'); if (c && S.active) c.textContent = clock(); if (rest) drawRest(); }, 500);

// ---------- Einblendungen
let bt; function banner(f) { if (!f) return; clearTimeout(bt); $('#pop').innerHTML = `<div class="banner ${f.tone} ${f.lvl ? 'l' + f.lvl : ''}" data-a="popX" role="status">${ic('whistle', 30)}<div class="grow"><div class="b sm">${esc(f.head)}</div><div class="t">${esc(f.text)}</div></div></div>`; bt = setTimeout(() => ($('#pop').innerHTML = ''), f.tone === 'ok' ? 2200 : 5200); }
let tt; function toast(t) { clearTimeout(tt); $('#pop').innerHTML = `<div class="toast" role="status">${esc(t)}</div>`; tt = setTimeout(() => ($('#pop').innerHTML = ''), 3600); }

// ---------- Blätter von unten
const stepper = (a, v, l) => `<div class="row between" style="margin-top:12px"><span class="b">${l}</span><div class="step"><button data-a="${a}" data-n="-1" aria-label="${l} weniger">−</button><b>${v}</b><button data-a="${a}" data-n="1" aria-label="${l} mehr">+</button></div></div>`;
const curDay = () => plan(S)?.days.find((d) => d.id === ui.dayId);
const exSelect = (sel) => `<select id="gex" aria-label="Übung">${usedEx(S).filter((id) => LIB[id] || S.custom[id]).sort((a, b) => getEx(S, a).name.localeCompare(getEx(S, b).name, 'de')).map((id) => `<option value="${esc(id)}" ${id === sel ? 'selected' : ''}>${esc(getEx(S, id).name)}</option>`).join('')}</select>`;
const cardioForm = (c, btn) => `<div class="chips">${[...new Set([...CARDIO, c.type])].map((t) => `<button data-a="ctype" data-v="${esc(t)}" ${press(t === c.type)}>${esc(t)}</button>`).join('')}</div><div class="row"><div class="grow"><label for="cmin">Minuten</label><input id="cmin" type="text" inputmode="numeric" value="${c.min ?? ''}" placeholder="20"></div>${c.noKm ? '' : `<div class="grow"><label for="ckm">Kilometer</label><input id="ckm" type="text" inputmode="decimal" value="${c.km != null ? fmt(c.km) : ''}" placeholder="wenn du magst"></div>`}</div><button class="btn pri" style="margin-top:16px" data-a="${btn}">Eintragen</button>`;
const sheets = {
  krank: () => `<h2>Krank oder Schmerzen?</h2><p class="mu" style="margin-top:6px">Dann gibt es keine Diskussion: Pause. Deine Flamme friert ein und geht nicht aus.</p><button class="btn ice" style="margin-top:16px" data-a="pause" data-v="krank">Ich bin krank</button><button class="btn ice" style="margin-top:8px" data-a="pause" data-v="schmerzen">Ich habe Schmerzen</button><p class="mu sm" style="margin-top:12px">Starke Schmerzen, oder sie bleiben? Dann geh zum Arzt.</p><button class="txt" data-a="close">Doch nicht, ich trainiere</button>`,
  tage: () => `<h2>Was machst du heute?</h2><div style="margin-top:8px">${plan(S).days.map((d) => `<button class="li" data-a="setDay" data-id="${d.id}">${fig(reds(dayMuscles(d)), 52)}<span class="grow n">${esc(d.name)}</span>${d === nextDay(S) ? ic('check', 22, 3) : ''}</button>`).join('')}<button class="li" data-a="free">${ic('plus')}<span class="grow n">Freies Training ohne Plan</span></button></div>`,
  plaene: () => `<h2>Deine Pläne</h2><div style="margin-top:8px">${S.plans.map((p) => `<button class="li" data-a="usePlan" data-id="${p.id}"><span class="grow"><span class="n" style="display:block">${esc(p.name)}</span><span class="mu xs">${pl(p.days.length, 'Tag', 'Tage')}</span></span>${p.id === S.planId ? ic('check', 22, 3) : ''}</button>`).join('')}</div><label for="planname">Name des aktuellen Plans</label><input id="planname" type="text" autocomplete="off" value="${esc(plan(S)?.name)}" data-i="planname">${plan(S)?.days.length ? stepper('perWeek', goalNow(S), 'Trainings pro Woche') : ''}<button class="btn gr" style="margin-top:14px" data-a="sheet" data-v="vorlagen">Vorschläge vom Trainer</button><button class="btn gr" style="margin-top:8px" data-a="ownPlan">Eigenen Plan bauen</button>${S.plans.length > 1 ? '<button class="txt danger" style="margin-top:4px" data-a="delPlan">Aktuellen Plan löschen</button>' : ''}`,
  vorlagen: () => `<h2>Vorschläge vom Trainer</h2><p class="mu" style="margin-top:4px">Wie oft willst du pro Woche trainieren?</p>${tplCards(ui.obDays)}<p class="mu sm" style="margin-top:12px">Dein jetziger Plan bleibt gespeichert.</p>`,
  tag: () => { const p = plan(S), d = curDay(), i = p.days.indexOf(d); return `<h2>Tag bearbeiten</h2><label for="dayname">Name</label><input id="dayname" type="text" autocomplete="off" value="${esc(d.name)}" data-i="dayname"><div class="btns"><button class="btn gr" data-a="moveDay" data-n="-1" ${i ? '' : 'disabled style="opacity:.4"'}>Nach vorne</button><button class="btn gr" data-a="moveDay" data-n="1" ${i < p.days.length - 1 ? '' : 'disabled style="opacity:.4"'}>Nach hinten</button></div><button class="txt danger" style="margin-top:8px" data-a="delDay">Tag löschen</button><button class="btn pri" style="margin-top:8px" data-a="close">Fertig</button>`; },
  item: () => { const d = curDay(), k = +ui.sheet.k, i = d.items[k]; if (!i) return ''; const nx = d.items[k + 1]; return `<h2 style="overflow-wrap:anywhere">${esc(getEx(S, i.ex).name)}</h2>${stepper('iSets', i.sets, 'Sätze')}${stepper('iReps', i.reps, 'Wiederholungen')}${nx ? `<button class="row between" style="width:100%;min-height:52px;margin-top:12px" role="switch" aria-checked="${!!i.ss}" data-a="iSS"><span class="grow"><span class="b" style="display:block">Supersatz</span><span class="mu sm">Im Wechsel mit ${esc(getEx(S, nx.ex).name)}</span></span><span class="sw"></span></button>` : ''}<div class="btns"><button class="btn gr" data-a="iMove" data-n="-1" ${k ? '' : 'disabled style="opacity:.4"'}>Nach oben</button><button class="btn gr" data-a="iMove" data-n="1" ${nx ? '' : 'disabled style="opacity:.4"'}>Nach unten</button></div><button class="btn gr" style="margin-top:8px" data-a="go" data-v="uebung" data-id="${esc(i.ex)}">Verlauf und Notiz</button><button class="txt danger" style="margin-top:6px" data-a="iDel">Aus dem Tag nehmen</button><button class="btn pri" style="margin-top:4px" data-a="close">Fertig</button>`; },
  tagcardio: () => { const d = curDay(); ui.sheet.c ??= { type: d.cardio?.type || CARDIO[0], min: d.cardio?.min ?? 20, noKm: true }; return `<h2 style="margin-bottom:14px">Cardio für ${esc(d.name)}</h2>${cardioForm(ui.sheet.c, 'dayCardio')}${d.cardio ? '<button class="txt danger" data-a="dayCardioX">Cardio entfernen</button>' : ''}`; },
  cardio: () => { ui.sheet.c ??= { type: S.lastCardio || CARDIO[0], min: null, km: null }; return `<h2 style="margin-bottom:14px">Cardio heute</h2>${cardioForm(ui.sheet.c, 'soloCardio')}`; },
  cardioin: () => { const c = W().cardio[ui.sheet.k]; ui.sheet.c ??= { type: c?.type || S.lastCardio || CARDIO[0], min: c?.min ?? null, km: c?.km ?? null }; return `<h2 style="margin-bottom:14px">Cardio</h2>${cardioForm(ui.sheet.c, 'sessCardio')}${c ? '<button class="txt danger" data-a="sessCardioX">Entfernen</button>' : ''}`; },
  entry: () => { const i = +ui.sheet.e, s = W(), e = s.entries[i]; if (!e) return ''; return `<h2 style="overflow-wrap:anywhere">${esc(getEx(S, e.ex).name)}</h2><button class="btn gr" style="margin-top:14px" data-a="warmSet" data-e="${i}">Aufwärmsatz davor</button><button class="btn gr" style="margin-top:8px" data-a="go" data-v="uebung" data-id="${esc(e.ex)}">Verlauf, Notiz und Foto</button>${s.entries[i + 1] ? `<button class="btn gr" style="margin-top:8px" data-a="eSS" data-e="${i}">${e.ss ? 'Supersatz lösen' : 'Supersatz mit der nächsten'}</button>` : ''}<button class="btn gr" style="margin-top:8px" data-a="eLater" data-e="${i}" ${s.entries[i + 1] ? '' : 'disabled hidden'}>Später machen</button><button class="btn ice" style="margin-top:8px" data-a="pain" data-e="${i}">${e.pain ? 'Doch weitermachen' : 'Schmerzen, Übung abbrechen'}</button><button class="txt danger" style="margin-top:6px" data-a="eDel" data-e="${i}">Übung entfernen</button>`; },
  ende: () => { const n = S.active.entries.reduce((a, e) => a + (e.pain ? 0 : e.sets.filter((x) => !x.done && !x.warm).length), 0); return `<h2>Noch ${pl(n, 'Satz', 'Sätze')} offen</h2><p class="mu" style="margin-top:6px">Der Trainer sieht das. Wirklich schon fertig?</p><button class="btn pri" style="margin-top:16px" data-a="close">Ich mache weiter</button><button class="btn gr" style="margin-top:8px" data-a="finishNow">Training beenden</button>`; },
  verwerfen: () => `<h2>Training verwerfen?</h2><p class="mu" style="margin-top:6px">Alles, was du heute eingetragen hast, ist dann weg.</p><button class="btn pri" style="margin-top:16px" data-a="discard">Verwerfen</button><button class="txt" data-a="close">Behalten</button>`,
  ziel: () => `<h2>Eigenes Ziel</h2><label for="gex">Übung</label>${exSelect(ui.sheet.ex)}<div class="row"><div class="grow"><label for="gw">Gewicht in kg</label><input id="gw" type="text" inputmode="decimal" placeholder="35"></div><div class="grow"><label for="gr">Wiederholungen</label><input id="gr" type="text" inputmode="numeric" placeholder="8"></div></div><p class="mu sm" style="margin-top:8px">Bei Kurzhanteln das Gewicht pro Hand. Ohne Zusatzgewicht lass das Feld leer.</p><button class="btn pri" style="margin-top:14px" data-a="addGoal">Ziel setzen</button>`,
  zielweg: () => `<h2>Ziel löschen?</h2><button class="btn pri" style="margin-top:16px" data-a="delGoal" data-id="${esc(ui.sheet.id)}">Löschen</button><button class="txt" data-a="close">Behalten</button>`,
  gewicht: () => `<h2>Körpergewicht</h2><label for="bw">Heute in kg</label><input id="bw" type="text" inputmode="decimal" placeholder="${fmt([...S.weights].sort((a, b) => (a.date < b.date ? -1 : 1)).pop()?.kg ?? 80, 1)}"><button class="btn pri" style="margin-top:16px" data-a="addW">Eintragen</button>`,
  dauer: () => `<h2>Dauer ändern</h2><label for="dm">Minuten</label><input id="dm" type="text" inputmode="numeric" value="${S.sessions.find((x) => x.id === ui.sheet.id)?.minutes ?? ''}"><button class="btn pri" style="margin-top:16px" data-a="setDur" data-id="${esc(ui.sheet.id)}">Speichern</button>`,
  nachtrag: () => `<h2>Training nachtragen</h2><p class="mu" style="margin-top:6px">Zählt ganz normal für die Flamme.</p><label for="nd">Wann war das?</label><input id="nd" type="date" max="${today()}" value="${addDays(today(), -1)}"><div class="lab">Was hast du gemacht?</div>${(plan(S)?.days || []).map((d) => `<button class="btn gr" style="margin-top:8px" data-a="late" data-id="${d.id}">${esc(d.name)}</button>`).join('')}<button class="btn gr" style="margin-top:8px" data-a="late">Etwas anderes</button>`,
  einspielen: () => { const x = ui.sheet.data; return `<h2>Sicherung einspielen?</h2><p class="mu" style="margin-top:6px">${x.erstellt ? `Vom ${dShort(iso(new Date(x.erstellt)))}: ` : ''}${pl(x.state.sessions.length, 'Training', 'Trainings')}, ${pl(x.state.plans.length, 'Plan', 'Pläne')}, ${pl(Object.keys(x.fotos).length, 'Bild', 'Bilder')}.</p>${S.sessions.length ? `<p style="margin-top:8px">Das ersetzt die ${pl(S.sessions.length, 'Eintragung', 'Trainings')} auf diesem Handy. Du kannst es im Profil rückgängig machen.</p>` : ''}<button class="btn pri" style="margin-top:16px" data-a="importNow">Einspielen</button><button class="txt" data-a="close">Abbrechen</button>`; }
};
function drawSheet() {
  const L = $('#layer'); document.body.classList.toggle('lock', !!ui.sheet);
  if (!ui.sheet) { L.innerHTML = ''; return; }
  const html = sheets[ui.sheet.v](), box = L.querySelector('.sheet>div');
  if (box && L.dataset.v === ui.sheet.v) box.innerHTML = html; else { L.dataset.v = ui.sheet.v; L.innerHTML = `<div class="sheet" data-a="shade" role="dialog" aria-modal="true"><div>${html}</div></div>`; }
}
const openSheet = (v, data = {}) => { ui.sheet = { v, ...data }; drawSheet(); };
const closeSheet = () => { ui.sheet = null; drawSheet(); };

// ---------- Zeichnen und Navigation
const cur = () => (!S.onboarded ? { v: 'start' } : ui.stack[ui.stack.length - 1] || { v: ui.tab });
const screen = () => { const c = cur(); return views[c.v](c); };
function render(keep = true) {
  const y = scrollY, app = $('#app'); app.innerHTML = screen(); const c = cur(), isTab = S.onboarded && !ui.stack.length;
  app.style.paddingBottom = rest && c.v === 'training' ? '110px' : ''; app.className = isTab ? (c.v === 'heute' ? 'dock' : '') : 'bare';
  $('#nav').innerHTML = isTab ? `<nav class="tabs" aria-label="Hauptmenü">${[['heute', 'Heute', 'gym'], ['plaene', 'Pläne', 'list'], ['verlauf', 'Verlauf', 'graph'], ['trophaeen', 'Trophäen', 'cup']].map(([v, l, i]) => `<button data-a="tab" data-v="${v}" ${ui.tab === v ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('')}</nav>` : '';
  scrollTo(0, keep ? y : 0);
}
function push(v) { const c = cur(); c === ui.stack[ui.stack.length - 1] ? (c.y = scrollY) : (ui.scroll[ui.tab] = scrollY); ui.stack.push(v); closeSheet(); render(false); }
function pop() { ui.stack.pop(); render(false); const c = cur(); scrollTo(0, ui.stack.length ? c.y || 0 : ui.scroll[ui.tab] || 0); }
const pickedIds = (v) => (v.for === 'session' ? W().entries.map((e) => e.ex) : curDay()?.items.map((i) => i.ex) || []);
function togglePick(v, id) {
  if (v.for === 'session') { const s = W(), i = s.entries.findIndex((e) => e.ex === id); if (i < 0) { s.entries.push(newEntry(S, id)); ui.openGroup = groups(s).length - 1; } else if (!s.entries[i].sets.some((x) => x.done)) { if (i) s.entries[i - 1].ss = false; s.entries.splice(i, 1); } else return toast('Da hast du schon Sätze eingetragen.'); }
  else { const it = curDay().items, i = it.findIndex((x) => x.ex === id); if (i < 0) it.push({ ex: id, sets: 3, reps: 10, ss: false }); else it.splice(i, 1); }
  save();
}
const useTemplate = (n, k) => { const t = TEMPLATES[n][k], p = { id: uid(), name: t.name, perWeek: t.days.length === n ? null : n, days: t.days.map((d) => ({ id: uid(), name: D[d][0], cardio: null, items: D[d][1].map(([ex, sets, reps]) => ({ ex, sets, reps, ss: false })) })) }; S.plans.push(p); S.planId = p.id; S.nextDayId = null; ui.dayId = null; syncGoal(S); };
const val = (id) => $('#' + id)?.value.trim() ?? '';
const nope = (id) => { const e = $('#' + id); if (!e) return; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); e.focus(); };
const keepCardio = () => { if (ui.sheet?.c) { ui.sheet.c.min = num(val('cmin')); if ($('#ckm')) ui.sheet.c.km = num(val('ckm')); } };
const readCardio = () => { keepCardio(); const c = ui.sheet.c; if (!c.min || c.min <= 0) { nope('cmin'); return null; } S.lastCardio = c.type; return { type: c.type, min: Math.min(c.min, 1000), km: c.km > 0 ? c.km : null }; };

function finishNow() {
  const before = trophies(S).filter((t) => t.date).map((t) => t.id), a = S.active, s = closeSession(S, a); rest = null; drawRest();
  if (!s) { S.active = null; save(); ui.stack = []; closeSheet(); render(false); return toast('Nichts eingetragen, nichts gespeichert.'); }
  s.end = +NOW(); s.minutes = Math.max(1, Math.round((s.end - s.start) / 6e4)); S.sessions.push(s); S.active = null; S.nextDayId = null; save();
  ui.stack = [{ v: 'fertig', id: s.id, before }]; closeSheet(); render(false);
}
async function exportFile() {
  if (PREVIEW) return toast('Sichern geht erst in der fertigen App auf deinem Startbildschirm.');
  const name = `Gym-Sicherung-${today()}.json`, was = S.lastBackup; S.lastBackup = new Date().toISOString();
  const f = new File([JSON.stringify(Store.pack(S))], name, { type: 'application/json' });
  const ok = () => { save(); render(); toast('Gesichert. Leg die Datei in deine iCloud-Dateien.'); };
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return ok(); } catch (e) { if (e.name === 'AbortError') { S.lastBackup = was; return; } } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); ok();
}
function pickFile(accept, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.remove(); }; document.body.append(i); i.click(); }

const A = {
  tab: (d) => { if (ui.tab === d.v && !ui.stack.length) return scrollTo({ top: 0, behavior: 'smooth' }); ui.tab = d.v; ui.stack = []; if (d.v === 'verlauf') ui.period.off = 0; render(false); },
  go: (d) => push({ v: d.v, id: d.id, for: d.for }), back: pop, home: () => { ui.stack = []; ui.tab = 'heute'; render(false); },
  sheet: (d) => openSheet(d.v, { ...d }), close: closeSheet, shade: () => closeSheet(), popX: () => ($('#pop').innerHTML = ''),
  bar: (d, el) => { const h = el.closest('[data-cid]'); h.innerHTML = charts[h.dataset.cid](+d.k); },
  // Start
  obDays: (d) => { ui.obDays = +d.n; render(); }, obNext: () => { ui.obStep = 1; render(false); }, obBack: () => { ui.obStep = 0; render(false); },
  tpl: (d) => { useTemplate(+d.n, +d.k); S.onboarded = true; save(); closeSheet(); render(false); }, tplN: (d) => { ui.obDays = +d.n; ui.sheet ? drawSheet() : render(); }, tplOpen: (d) => { ui.tplOpen = ui.tplOpen === d.v ? null : d.v; ui.sheet ? drawSheet() : render(); },
  perWeek: (d) => { const p = plan(S), n = Math.min(7, Math.max(1, goalNow(S) + +d.n)); p.perWeek = n === p.days.length ? null : n; syncGoal(S); save(); drawSheet(); render(); },
  ownPlan: () => { const p = { id: uid(), name: 'Mein Plan', days: [{ id: uid(), name: 'Tag 1', cardio: null, items: [] }] }; S.plans.push(p); S.planId = p.id; S.onboarded = true; ui.dayId = p.days[0].id; syncGoal(S); save(); ui.tab = 'plaene'; ui.stack = []; closeSheet(); render(false); },
  week: (d) => { ui.week = !!d.v; render(); },
  recap: (d) => { const p = period(d.k, +d.o); S.seen[d.k + p.from] = 1; save(); ui.period = { kind: d.k, off: +d.o }; ui.tab = 'verlauf'; render(false); },
  pickDay: () => openSheet('tage'), setDay: (d) => { S.nextDayId = d.id; save(); closeSheet(); render(); },
  begin: () => { S.active = newSession(S, nextDay(S)); ui.openGroup = 0; save(); push({ v: 'training' }); }, free: () => { S.active ??= newSession(S, null); save(); push({ v: 'training' }); },
  resume: () => push({ v: 'training' }),
  pause: (d) => { S.pauses.push({ from: today(), to: null, grund: d.v }); save(); closeSheet(); render(); }, fit: () => { const p = activePause(S); p.to = today(); save(); render(); toast('Willkommen zurück. Heute ohne Rekordjagd.'); },
  soloCardio: () => { const c = readCardio(); if (!c) return; const s = newSession(S, null, today()); s.start = +NOW(); s.name = 'Cardio'; s.minutes = c.min; s.cardio = [c]; S.sessions.push(s); save(); closeSheet(); render(); toast(Coach.finish(S, s, [])); },
  ctype: (d) => { keepCardio(); ui.sheet.c.type = d.v; drawSheet(); },
  // Plan
  day: (d) => { ui.dayId = d.id; render(); }, addDay: () => { const p = plan(S), d = { id: uid(), name: 'Tag ' + (p.days.length + 1), cardio: null, items: [] }; p.days.push(d); if (p.perWeek && p.perWeek <= p.days.length) p.perWeek = null; ui.dayId = d.id; syncGoal(S); save(); render(); },
  moveDay: (d) => { const l = plan(S).days, i = l.indexOf(curDay()), j = i + +d.n; [l[i], l[j]] = [l[j], l[i]]; save(); drawSheet(); render(); },
  delDay: () => { const p = plan(S); p.days = p.days.filter((x) => x.id !== ui.dayId); ui.dayId = null; syncGoal(S); save(); closeSheet(); render(); },
  usePlan: (d) => { S.planId = d.id; S.nextDayId = null; ui.dayId = null; syncGoal(S); save(); closeSheet(); render(); }, delPlan: () => { S.plans = S.plans.filter((p) => p.id !== S.planId); S.planId = S.plans[0].id; ui.dayId = null; syncGoal(S); save(); closeSheet(); render(); },
  iSets: (d) => { const i = curDay().items[ui.sheet.k]; i.sets = Math.min(12, Math.max(1, i.sets + +d.n)); save(); drawSheet(); render(); }, iReps: (d) => { const i = curDay().items[ui.sheet.k]; i.reps = Math.min(100, Math.max(1, i.reps + +d.n)); save(); drawSheet(); render(); },
  iSS: () => { const i = curDay().items[ui.sheet.k]; i.ss = !i.ss; save(); drawSheet(); render(); }, iMove: (d) => { const l = curDay().items, i = +ui.sheet.k, j = i + +d.n; [l[i], l[j]] = [l[j], l[i]]; ui.sheet.k = j; save(); drawSheet(); render(); },
  iDel: () => { curDay().items.splice(+ui.sheet.k, 1); save(); closeSheet(); render(); },
  dayCardio: () => { const c = readCardio(); if (!c) return; curDay().cardio = { type: c.type, min: c.min }; save(); closeSheet(); render(); }, dayCardioX: () => { curDay().cardio = null; save(); closeSheet(); render(); },
  grp: (d) => { cur().g = d.v; const x = $('.chips.scroll').scrollLeft; render(); $('.chips.scroll').scrollLeft = x; }, pick: (d) => { togglePick(cur(), d.id); const x = $('.chips.scroll').scrollLeft; render(); $('.chips.scroll').scrollLeft = x; },
  // Eigene Übung
  mus: (d) => { const p = cur().f.prim, i = p.indexOf(d.v); i < 0 ? p.push(d.v) : p.splice(i, 1); render(); }, eq: (d) => { const f = cur().f; f.eq = d.v; f.inc = INC[d.v]; if (d.v === 'kh') f.perSide = true; render(); }, side: () => { const f = cur().f; f.perSide = !f.perSide; render(); },
  saveEx: async () => { const v = cur(), f = v.f; if (!f.name.trim()) return nope('ename'); if (!f.prim.length) return toast('Tipp mindestens einen Muskel an.'); const id = v.id || 'c' + uid(); S.custom[id] = { ...f, id, name: f.name.trim(), sec: f.sec || [] }; await Store.photo('ex_' + id, v.photo || null); save(); ui.stack.pop(); const c = cur(); if (!v.id && c.v === 'picker') togglePick(c, id); render(false); toast('Gespeichert.'); },
  delEx: () => { const v = cur(); if (history(S, v.id).length) S.custom[v.id].gone = true; else { delete S.custom[v.id]; Store.photo('ex_' + v.id, null); } S.plans.forEach((p) => p.days.forEach((d) => (d.items = d.items.filter((i) => i.ex !== v.id)))); save(); ui.stack = ui.stack.filter((x) => x.id !== v.id); render(false); toast('Gelöscht. Alte Trainings bleiben erhalten.'); },
  photo: (d) => pickFile('image/*', async (f) => { try { const u = await shrink(f, d.key === 'profil' ? 320 : 900); if (d.key === 'form') cur().photo = u; else await Store.photo(d.key, u); render(); } catch (e) { toast(e.message); } }),
  inc: (d) => { const v = cur(); (S.meta[v.id] ??= {}).inc = +d.n; save(); render(); },
  // Training
  open: (d) => { ui.openGroup = ui.openGroup === +d.g ? -1 : +d.g; render(); },
  warm: (d) => { const x = W().entries[d.e].sets[d.j]; x.warm = !x.warm; save(); render(); }, addSet: (d) => { W().entries[d.e].sets.push({ w: null, r: null, warm: false, done: false }); save(); render(); }, rmSet: (d) => { W().entries[d.e].sets.pop(); save(); render(); },
  warmSet: (d) => { const e = W().entries[d.e], k = e.sets.findIndex((x) => !x.warm); e.sets.splice(k < 0 ? e.sets.length : k, 0, { w: null, r: null, warm: true, done: false }); save(); closeSheet(); render(); },
  eSS: (d) => { const e = W().entries[d.e]; e.ss = !e.ss; ui.openGroup = groups(W()).findIndex((g) => g.includes(+d.e)); save(); closeSheet(); render(); },
  eLater: (d) => { const l = W().entries, i = +d.e; if (i) l[i - 1].ss = false; const [e] = l.splice(i, 1); e.ss = false; l.push(e); l[l.length - 2].ss = false; ui.openGroup = Math.min(ui.openGroup, groups(W()).length - 1); save(); closeSheet(); render(); },
  eDel: (d) => { const l = W().entries, i = +d.e; if (i) l[i - 1].ss = false; l.splice(i, 1); save(); closeSheet(); render(); },
  pain: (d) => { const e = W().entries[d.e]; e.pain = !e.pain; save(); closeSheet(); render(); if (e.pain) banner({ tone: 'hart', head: 'Schluss mit der Übung', text: 'Kein Gewicht ist das wert. Mach weiter, was nicht wehtut.' }); },
  check: (d) => {
    const s = W(), e = s.entries[d.e], x = e.sets[d.j], id = `${d.e}-${d.j}`; if (x.done) { x.done = false; save(); return render(); }
    const sg = suggest(s, e, +d.j), ex = getEx(S, e.ex), w = num(val('w' + id)) ?? sg.w, r = num(val('r' + id)) ?? sg.r;
    if (w == null && ex.eq !== 'kg') return nope('w' + id); if (!r || r <= 0) return nope('r' + id);
    x.w = Math.min(Math.max(0, w || 0), 2000); x.r = Math.min(Math.round(r), 1000); x.done = true; document.activeElement?.blur?.();
    if (!ui.edit) { banner(Coach.feedback(S, judge(S, s, e, +d.j))); if (S.settings.timer) { startRest(); try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch {} } }
    const gs = groups(s), g = gs[ui.openGroup]; if (g && g.every((i) => s.entries[i].pain || s.entries[i].sets.every((q) => q.done))) { const n = gs.findIndex((q, k) => k > ui.openGroup && q.some((i) => !s.entries[i].pain && s.entries[i].sets.some((z) => !z.done))); if (n > 0) ui.openGroup = n; }
    save(); render();
  },
  sessCardio: () => { const c = readCardio(); if (!c) return; const l = W().cardio, k = ui.sheet.k; if (k != null && l[k]) l[k] = { ...l[k], ...c }; else l.push(c); save(); closeSheet(); render(); }, sessCardioX: () => { W().cardio.splice(+ui.sheet.k, 1); save(); closeSheet(); render(); },
  finish: () => (S.active.entries.some((e) => !e.pain && e.sets.some((x) => !x.done && !x.warm)) ? openSheet('ende') : finishNow()), finishNow, discard: () => { S.active = null; rest = null; drawRest(); save(); ui.stack = []; closeSheet(); render(false); },
  setDur: (d) => { const m = num(val('dm')); if (!m || m <= 0) return nope('dm'); S.sessions.find((x) => x.id === d.id).minutes = Math.round(m); save(); closeSheet(); render(); }, restX: () => { rest = null; drawRest(); },
  // Verlauf
  allRec: () => { ui.allRec = true; render(); }, kind: (d) => { ui.allRec = false; ui.period = { kind: d.v, off: 0 }; render(); }, shift: (d) => { ui.period.off = Math.min(0, ui.period.off + +d.n); render(); }, more: () => { ui.limit = v_limit() + 60; render(); },
  editS: (d) => { if (ui.edit) return; const s = S.sessions.find((x) => x.id === d.id); if (!s) return; ui.edit = { s: JSON.parse(JSON.stringify(s)), isNew: false }; ui.openGroup = -1; push({ v: 'training' }); },
  late: (d) => { const date = val('nd'); if (!date || date > today()) return nope('nd'); const s = newSession(S, plan(S)?.days.find((x) => x.id === d.id) || null, date); s.minutes = 60; ui.edit = { s, isNew: true }; ui.openGroup = 0; push({ v: 'training' }); },
  editBack: () => { ui.edit = null; pop(); },
  editSave: () => { const { s, isNew } = ui.edit, c = closeSession(S, s); if (!c) return toast('Hak mindestens einen Satz ab.'); if (isNew) S.sessions.push(c); else S.sessions = S.sessions.map((x) => (x.id === c.id ? c : x)); ui.edit = null; save(); pop(); toast('Gespeichert.'); },
  delS: () => { const id = ui.edit.s.id; ui.edit = null; S.sessions = S.sessions.filter((x) => x.id !== id); save(); pop(); toast('Training gelöscht.'); },
  addW: () => { const k = num(val('bw')); if (!k || k < 20 || k > 400) return nope('bw'); S.weights = S.weights.filter((w) => w.date !== today()); S.weights.push({ date: today(), kg: Math.round(k * 10) / 10 }); save(); closeSheet(); render(); toast('Eingetragen.'); }, delW: (d) => { S.weights = S.weights.filter((w) => w.date !== d.id); save(); render(); },
  addGoal: () => { const w = num(val('gw')) || 0, r = num(val('gr')) || 0; if (!w && !r) return nope('gw'); S.goals.push({ id: uid(), ex: val('gex'), w, r: Math.max(1, Math.round(r || 1)) }); save(); closeSheet(); render(); toast('Ziel steht. Jetzt liefer.'); }, delGoal: (d) => { S.goals = S.goals.filter((g) => g.id !== d.id); save(); closeSheet(); render(); },
  // Profil
  timer: () => { S.settings.timer = !S.settings.timer; save(); render(); }, tsec: (d) => { S.settings.timerSec = Math.min(600, Math.max(15, S.settings.timerSec + +d.n)); save(); render(); }, export: exportFile,
  import: () => pickFile('.json,application/json', async (f) => { try { const x = readBackup(await f.text()); if (x.plan) { const p = addPlanFile(S, x.plan); S.onboarded = true; save(); ui.stack = []; ui.tab = 'plaene'; ui.dayId = null; render(false); return toast(`Plan „${p.name}“ ist drin.`); } openSheet('einspielen', { data: x }); } catch (e) { toast(e.message); } }),
  importNow: async () => { const x = ui.sheet.data; x.state.onboarded = true; await Store.replace(x.state, x.fotos, S.sessions.length > 0); S = x.state; ui.undo = !!(await Store.undo()); ui.stack = []; ui.tab = 'heute'; ui.dayId = null; closeSheet(); render(false); toast('Alles wieder da.'); },
  undo: async () => { const u = await Store.undo(); if (!u) return; const st = normalize(u.state); await Store.replace(st, u.photos, false); S = st; await Store.dropUndo(); ui.undo = false; render(); toast('Zurückgeholt.'); },
  reload: () => { ui.sw?.postMessage('update'); }
};
const I = {
  name: (v) => { S.profile.name = v.trim(); }, q: (v) => { cur().q = v; const t = document.createElement('div'); t.innerHTML = views.picker(cur()); $('#results').innerHTML = t.querySelector('#results').innerHTML; }, ename: (v) => { cur().f.name = v; },
  note: (v, d) => { (S.meta[d.id] ??= {}).note = v; }, planname: (v) => { if (v.trim()) plan(S).name = v.trim(); }, dayname: (v) => { if (v.trim()) curDay().name = v.trim(); },
  w: (v, d) => { const x = W().entries[d.e].sets[d.j], n = num(v); x.w = n == null ? null : Math.min(Math.max(0, n), 2000); }, r: (v, d) => { const x = W().entries[d.e].sets[d.j], n = num(v); x.r = n == null ? null : Math.min(Math.round(Math.max(0, n)), 1000); },
  edate: (v) => { if (v && v <= today()) { W().date = v; W().start = +day(v); } }, emin: (v) => { W().minutes = num(v); }
};
document.addEventListener('click', (ev) => { const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return; if (el.dataset.a === 'shade' && ev.target !== el) return; A[el.dataset.a]?.(el.dataset, el); });
document.addEventListener('input', (ev) => { const d = ev.target.dataset; if (d.i && I[d.i]) { I[d.i](ev.target.value, d); if (d.i !== 'q' && d.i !== 'ename') save(); } });
document.addEventListener('change', (ev) => { if (['planname', 'dayname'].includes(ev.target.dataset.i)) render(); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.target.blur(); if (ev.key === 'Escape' && ui.sheet) closeSheet(); });
let shownDay = today(); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (shownDay !== today()) { shownDay = today(); if (S.onboarded && !ui.sheet && !ui.edit && !ui.stack.length) render(); } });

(async () => {
  ui.obDays = 3;
  try { S = await Store.load(); } catch { S = emptyState(); Store.ok = false; }
  if (S.onboarded) syncGoal(S);
  ui.undo = !!(await Store.undo().catch(() => null)); if (S.active) ui.stack = [{ v: 'training' }];
  render(false); if (!Store.ok && !PREVIEW) toast('Dieser Browser erlaubt kein Speichern. Öffne die App vom Startbildschirm.');
  if (!PREVIEW && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    let had = !!navigator.serviceWorker.controller;
    const offer = (w) => { ui.sw = w; if (had) $('#pop').innerHTML = '<div class="toast row"><span class="grow">Neue Version da. Deine Daten bleiben.</span><button class="b" style="min-height:32px" data-a="reload">Laden</button></div>'; else w.postMessage('update'); };
    navigator.serviceWorker.register('sw.js').then((r) => { if (r.waiting) offer(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
  }
})();
