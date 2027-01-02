// Reine Rechenlogik ohne Oberfläche. Wird von test.js geprüft.
const SCHEMA = 3;
const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const fmt = (n, d = 2) => (n == null ? '–' : Number(n).toLocaleString('de-DE', { maximumFractionDigits: d }));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = (s) => new Date(s + 'T12:00:00');
const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const weekStart = (s) => addDays(s, -((day(s).getDay() + 6) % 7));
let NOW = () => new Date();
const today = () => iso(NOW());

function emptyState() {
  return {
    schema: SCHEMA, onboarded: false,
    profile: { name: '' }, settings: { timer: false, timerSec: 120, reserve: false, warmHint: true, los: false, drop: false, trainer: false, essen: true },
    custom: {}, meta: {}, plans: [], planId: null, goalLog: [],
    fav: {}, sessions: [], active: null, pauses: [], weights: [], goals: [], seen: {}, nextDayId: null, lastBackup: null, firstUse: today(),
    food: { log: [], items: {}, meals: [], supps: [], water: {}, hide: {} }, // Essen, Trinken, Supplements, siehe essen.js
    recovery: [] // Platz für Whoop: { date, score, quelle }
  };
}
// Bringt jeden gespeicherten oder eingespielten Stand auf die aktuelle Form. Neue Versionen ergänzen hier nur, sie löschen nichts.
function normalize(raw) {
  const s = Object.assign(emptyState(), raw && typeof raw === 'object' ? raw : {});
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  s.profile = { ...emptyState().profile, ...obj(s.profile) };
  s.settings = { ...emptyState().settings, ...obj(s.settings) };
  if (typeof foodNorm === 'function') s.food = foodNorm(s.food);
  s.custom = obj(s.custom); s.meta = obj(s.meta); s.seen = obj(s.seen); s.fav = obj(s.fav);
  for (const k of ['plans', 'goalLog', 'sessions', 'pauses', 'weights', 'goals', 'recovery']) s[k] = arr(s[k]);
  const mus = (l) => newMuscles(l, raw?.schema || 1);
  for (const [id, e] of Object.entries(s.custom)) {
    s.custom[id] = { ...e, id, name: String(e.name || 'Übung'), eq: EQUIP[e.eq] ? e.eq : 'ma', prim: mus(e.prim), sec: mus(e.sec), ter: mus(e.ter), perSide: !!e.perSide, inc: num(e.inc) || 2.5 };
  }
  s.plans.forEach((p) => { p.perWeek = num(p.perWeek) >= 1 ? Math.min(7, Math.round(num(p.perWeek))) : null; p.days = arr(p.days); p.days.forEach((d) => { d.items = arr(d.items); }); });
  const fixSession = (x) => {
    x.entries = arr(x.entries); x.cardio = arr(x.cardio);
    x.entries.forEach((e) => { e.sets = arr(e.sets).map((t) => ({ ...t, w: num(t.w), r: num(t.r), warm: !!t.warm, done: !!t.done, ...(t.rir != null ? { rir: Math.min(3, Math.max(0, Math.round(num(t.rir)) || 0)) } : {}) })); });
    return x;
  };
  s.sessions = s.sessions.filter((x) => /^\d{4}-\d\d-\d\d$/.test(x.date)).map(fixSession);
  if (s.active) fixSession(s.active);
  s.weights = s.weights.filter((w) => /^\d{4}-\d\d-\d\d$/.test(w.date) && num(w.kg));
  if (!s.plans.some((p) => p.id === s.planId)) s.planId = s.plans[0]?.id ?? null;
  s.schema = SCHEMA;
  return s;
}

const getEx = (S, id) => {
  const base = S.custom[id] || LIB[id] || { id, name: 'Gelöschte Übung', eq: 'ma', prim: [], sec: [], ter: [], perSide: false, inc: 2.5 };
  const m = S.meta[id];
  if (!m) return base;
  return { ...base, ...(m.inc ? { inc: m.inc } : {}), ...(typeof m.side === 'boolean' ? { perSide: m.side } : {}) };
};
const plan = (S) => S.plans.find((p) => p.id === S.planId) || null;
const isStrength = (x) => x.entries.some((e) => workSets(e).length);
const workSets = (e) => e.sets.filter((s) => s.done && !s.warm && s.r > 0);
const topOf = (sets, minReps = 1) => sets.filter((s) => s.r >= minReps).reduce((a, s) => (!a || (s.w || 0) > (a.w || 0) || ((s.w || 0) === (a.w || 0) && s.r > a.r) ? s : a), null);
const byTime = (a, b) => (a.date === b.date ? (a.start || 0) - (b.start || 0) : a.date < b.date ? -1 : 1);
const sorted = (S) => [...S.sessions].sort(byTime);
// Mit „vor“ zählen nur Trainings, die vor diesem Training lagen (wichtig beim Nachtragen und Bearbeiten)
const history = (S, exId, vor) => sorted(S).filter((x) => !vor || (x.id !== vor.id && byTime(x, vor) < 0)).flatMap((x) => {
  const sets = x.entries.filter((e) => e.ex === exId).flatMap(workSets);
  return sets.length ? [{ session: x, sets, top: topOf(sets) }] : [];
});

// ---- Pausen, Wochenziel, Flamme
const activePause = (S) => S.pauses.find((p) => !p.to) || null;
// So viele Trainings wie Tage im Plan, außer es ist eine eigene Zahl gesetzt (z. B. drei Tage im Wechsel, viermal pro Woche)
const goalNow = (S) => { const p = plan(S); return p && p.days.length ? p.perWeek || p.days.length : 0; };
function syncGoal(S) {
  const from = weekStart(today()), goal = goalNow(S), last = S.goalLog[S.goalLog.length - 1];
  if (last && last.from === from) last.goal = goal;
  else if (!last || last.goal !== goal) S.goalLog.push({ from, goal });
}
const goalFor = (S, wk) => { let g = S.goalLog[0]?.goal ?? goalNow(S); for (const l of S.goalLog) if (l.from <= wk) g = l.goal; return g; };
const pausedIn = (S, from, to) => S.pauses.some((p) => p.from <= to && (p.to || today()) >= from);
function streak(S) {
  const str = sorted(S).filter(isStrength), cur = weekStart(today());
  const per = {};
  str.forEach((x) => { const w = weekStart(x.date); per[w] = (per[w] || 0) + 1; });
  let n = 0, best = 0; const reached = {};
  if (str.length) {
    for (let w = weekStart(str[0].date); w <= cur; w = addDays(w, 7)) {
      const goal = goalFor(S, w), done = per[w] || 0;
      if (goal && done >= goal) { n++; if (n > best) { best = n; reached[n] = w; } }
      else if (w !== cur && !pausedIn(S, w, addDays(w, 6))) n = 0;
    }
  }
  return { n, best, reached, done: per[cur] || 0, goal: goalNow(S), frozen: !!activePause(S) };
}

// ---- Was ist als Nächstes dran?
function nextDay(S) {
  const p = plan(S); if (!p || !p.days.length) return null;
  const picked = p.days.find((d) => d.id === S.nextDayId); if (picked) return picked;
  const last = sorted(S).filter((x) => isStrength(x) && p.days.some((d) => d.id === x.dayId)).pop();
  return last ? p.days[(p.days.findIndex((d) => d.id === last.dayId) + 1) % p.days.length] : p.days[0];
}

// ---- Ziel für heute
function target(S, exId, reps, nSets, vor) {
  const ex = getEx(S, exId), h = history(S, exId, vor), last = h[h.length - 1];
  nSets = nSets || 3; reps = reps || 10;
  if (!last) return { mode: 'first', sets: Array.from({ length: nSets }, () => ({ w: ex.eq === 'kg' ? 0 : null, r: reps })), top: null, last: null, lastSets: [] };
  const L = last.sets, top = last.top, topW = top.w || 0;
  const recent = h.slice(-5).map((x) => x.top.w || 0), avg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const min = Math.max(topW, Math.floor(avg / ex.inc) * ex.inc);
  const back = S.pauses.some((p) => p.to && p.to > last.session.date && p.from <= (vor?.date || today())) || daysBetween(last.session.date, vor?.date || today()) > 21;
  const atTop = L.filter((s) => (s.w || 0) === topW), hit = atTop.every((s) => s.r >= reps);
  const mode = back ? 'back' : hit ? 'up' : 'same';
  const sets = Array.from({ length: nSets }, (_, i) => {
    const s = L[i] || L[L.length - 1], w = s.w || 0, isTop = w === topW;
    if (mode === 'back') return { w, r: s.r };
    if (ex.eq === 'kg' && topW === 0) return { w: 0, r: s.r + (ex.zeit ? 5 : 1) };
    if (mode === 'up') return isTop ? { w: Math.max(topW + ex.inc, min), r: reps } : { w, r: s.r };
    return { w: isTop ? min : w, r: s.r < reps ? s.r + 1 : s.r };
  });
  return { mode, sets, top: topOf(sets), last: top, lastSets: L, min };
}

// ---- Rekorde
const better = (a, b) => (a.w || 0) > (b.w || 0) || ((a.w || 0) === (b.w || 0) && a.r > b.r);
const MIN_REPS = 4;
// Bewertet einen gerade abgehakten Satz. Gibt null oder { type, pct } zurück.
function judge(S, session, entry, idx) {
  const set = entry.sets[idx]; if (!set.done || set.warm || !set.r || entry.pain) return null;
  const ex = getEx(S, entry.ex), h = history(S, entry.ex, session); if (!h.length) return null;
  const prevBest = topOf(h.flatMap((x) => x.sets), MIN_REPS);
  const others = session.entries.filter((e) => e.ex === entry.ex).flatMap((e) => e.sets.filter((s) => s !== set && s.done && !s.warm));
  const w = set.w || 0, bw = ex.eq === 'kg' && w === 0;
  const bestW = Math.max(prevBest ? prevBest.w || 0 : 0, ...others.filter((s) => s.r >= MIN_REPS).map((s) => s.w || 0));
  if (prevBest && !bw && w > bestW) return set.r < MIN_REPS ? { type: 'joke', set, ex } : { type: 'record', set, ex, pct: prevBest.w ? (w / prevBest.w - 1) * 100 : 5 };
  if (prevBest && bw && !prevBest.w) { const br = Math.max(prevBest.r, ...others.map((s) => s.r)); if (set.r > br) return { type: 'record', set, ex, pct: (set.r / prevBest.r - 1) * 100 / 3, reps: true }; }
  const last = h[h.length - 1], i = entry.sets.slice(0, idx + 1).filter((s) => !s.warm).length - 1, ref = last.sets[i];
  const t = target(S, entry.ex, entry.reps, entry.n, session);
  if (t.mode !== 'back' && ref && !bw && w < (ref.w || 0)) return { type: 'weak', set, ex, ref };
  if (ref && w === (ref.w || 0) && set.r > ref.r) return { type: 'rep', set, ex, plus: set.r - ref.r };
  return null;
}
// Alle echten Rekorde in zeitlicher Reihenfolge
function records(S) {
  const best = {}, out = [];
  for (const x of sorted(S)) for (const id of [...new Set(x.entries.map((e) => e.ex))]) {
    const t = topOf(x.entries.filter((e) => e.ex === id).flatMap(workSets), MIN_REPS); if (!t) continue;
    const b = best[id], bw = getEx(S, id).eq === 'kg';
    if (!b) best[id] = t;
    else if ((t.w || 0) > (b.w || 0) || (bw && !t.w && !b.w && t.r > b.r)) { out.push({ ex: id, date: x.date, session: x.id, w: t.w || 0, r: t.r, from: b }); best[id] = t; }
    else if (better(t, b)) best[id] = t;
  }
  return out;
}
const bestSet = (S, id) => topOf(history(S, id).flatMap((h) => h.sets), MIN_REPS);

// ---- Statistik
// Bei Körpergewichtsübungen zählt dein eingetragenes Körpergewicht mit, plus Zusatzgewicht
const bodyKg = (S, date) => { const l = S.weights.filter((x) => num(x.kg)).sort((p, q) => (p.date < q.date ? -1 : 1)); return num((l.filter((x) => x.date <= date).pop() || l[0])?.kg) || 0; };
// Anteil des Körpergewichts, der bei der Übung wirklich bewegt wird. Liegestütze nach Messungen mit Kraftmessplatte
// (Ebben 2011, Suprak 2011), der Rest nach Körpersegment-Tabellen gerundet. Bauch, Halten und Kleinkram zählen kein Körpergewicht.
const BWF = { klimmzuege: 0.95, klimmzuege_unter: 0.95, klimmzuege_neutral: 0.95, klimmzuege_negativ: 0.95, muscle_ups: 0.95, scapula_klimmzuege: 0.95,
  dips: 0.95, dips_trizeps: 0.95, bank_dips: 0.55, liegestuetze: 0.64, liegestuetze_eng: 0.64, scapula_liegestuetze: 0.64, liegestuetze_erhoeht: 0.74,
  liegestuetze_schraeg: 0.5, pike_pushups: 0.7, handstand: 0.9, invertiertes_rudern: 0.6, tisch_rudern: 0.55, kniebeuge_kg: 0.8, pistol: 0.8, sissy_squats: 0.8,
  wadenheben_kg: 1, nordic: 0.6, ghr: 0.6, hip_thrust_ein: 0.6, glute_bridge: 0.5, rueckenstrecker: 0.5, rueckenstrecker_rund: 0.5 };
const bwShare = (ex) => (!ex || ex.eq !== 'kg' ? 0 : ex.id in BWF ? BWF[ex.id] : LIB[ex.id] ? 0 : 1);
const needsBody = (ex) => bwShare(ex) > 0;
// Einseitig: erst die eine Seite, dann die andere. Der Satz dauert doppelt so lange.
const uni = (ex) => !!ex && /einarmig|einbeinig|einhändig|split squat|ausfallschritt|step-up/i.test(ex.name);
const entryVolume = (S, e, date = today()) => { const ex = getEx(S, e.ex); if (ex.zeit) return 0; const b = bodyKg(S, date) * bwShare(ex); return workSets(e).reduce((a, s) => a + (b + (s.w || 0)) * s.r + (s.drops || []).reduce((q, d) => q + (b + (d.w || 0)) * (d.r || 0), 0), 0) * (ex.perSide ? 2 : 1); };
const volume = (S, x) => x.entries.reduce((a, e) => a + entryVolume(S, e, x.date), 0);
function period(kind, offset = 0, ref = today()) {
  const d = day(ref);
  if (kind === 'week') { const from = addDays(weekStart(ref), offset * 7); return { kind, from, to: addDays(from, 6) }; }
  if (kind === 'month') { const a = new Date(d.getFullYear(), d.getMonth() + offset, 1, 12), b = new Date(a.getFullYear(), a.getMonth() + 1, 0, 12); return { kind, from: iso(a), to: iso(b) }; }
  const y = d.getFullYear() + offset; return { kind, from: `${y}-01-01`, to: `${y}-12-31` };
}
// Voll trainiert zählt einen Satz, halb einen halben. Leicht zählt nur für die Figur (leicht = true).
function muscleSets(S, list, leicht) {
  const m = {};
  list.forEach((x) => x.entries.forEach((e) => { const n = workSets(e).length, ex = getEx(S, e.ex); ex.prim.forEach((k) => (m[k] = (m[k] || 0) + n)); ex.sec.forEach((k) => (m[k] = (m[k] || 0) + n / 2)); if (leicht) (ex.ter || []).forEach((k) => (m[k] = (m[k] || 0) + n / 5)); }));
  return m;
}
function stats(S, p) {
  const list = sorted(S).filter((x) => x.date >= p.from && x.date <= p.to), str = list.filter(isStrength);
  return {
    list, count: str.length, minutes: str.reduce((a, x) => a + (x.minutes || 0), 0), volume: str.reduce((a, x) => a + volume(S, x), 0),
    sets: str.reduce((a, x) => a + x.entries.reduce((b, e) => b + workSets(e).length, 0), 0),
    cardio: list.reduce((a, x) => a + x.cardio.reduce((b, c) => b + (c.min || 0), 0), 0), km: list.reduce((a, x) => a + x.cardio.reduce((b, c) => b + (c.km || 0), 0), 0),
    muscles: areaSets(S, str), fine: muscleSets(S, str), rests: rests(S, str), records: records(S).filter((r) => r.date >= p.from && r.date <= p.to)
  };
}
// ---- Ziel des Plans: Kraft, Muskelaufbau oder beides. Es schlägt nur Wiederholungen vor, geändert wird erst auf Knopfdruck.
const GOALS = {
  beides: ['Beides', 'Die erste schwere Übung am Tag mit 4 bis 6 Wiederholungen, der Rest mit 8 bis 12.'],
  kraft: ['Kraft', 'Alle schweren Übungen mit 4 bis 6 Wiederholungen und langen Pausen.'],
  muskeln: ['Muskelaufbau', 'Alles mit etwa 8 bis 12 Wiederholungen, nah ans Ende.']
};
const goalOf = (p) => (GOALS[p?.goal] ? p.goal : 'beides');
const BACKLIFTS = ['kreuzheben', 'sumo', 'rack_pulls', 'trapbar'];
function goalReps(ex, goal, strong, cur) {
  if (ex.zeit || ex.eq === 'kg' || BACKLIFTS.includes(ex.id) || areaOf(ex.prim[0]) === 'bauch') return cur;
  if (heavy(ex)) return goal === 'kraft' || (goal === 'beides' && strong) ? (cur >= 4 && cur <= 6 ? cur : 6) : cur >= 8 && cur <= 12 ? cur : 10;
  return cur >= 8 && cur <= (goal === 'kraft' ? 12 : 15) ? cur : 12;
}
// Welche Wiederholungen würden sich ändern? Der erste schwere Platz am Tag gehört der Kraft.
function planReps(S, days, goal) {
  return days.flatMap((d) => { let strong = true; return d.items.map((i) => { const ex = getEx(S, i.ex), h = heavy(ex) && ex.eq !== 'kg', to = goalReps(ex, goal, strong && h, i.reps); if (h) strong = false; return { d, i, from: i.reps, to }; }); }).filter((q) => q.from !== q.to);
}
// ---- Pausen: Jeder Haken merkt sich die Uhrzeit (set.t). Pause = Zeit zwischen zwei Haken minus geschätzte Satzdauer.
const REP_SEC = 3;
// Schwere Übung für mehrere Muskeln oder Isolationsübung?
function heavy(ex) {
  const a = new Set(Object.entries(hits([ex])).filter((h) => h[1] > 1).map((h) => areaOf(h[0]))), p = areaOf(ex.prim[0]);
  return a.size >= 3 || (a.size === 2 && (['ruecken', 'quads', 'po', 'beinbeuger'].includes(p) || (p === 'schultern' && a.has('trizeps'))));
}
const REST = { true: { min: 120, max: 300 }, false: { min: 90, max: 240 } };
// Sekunden pro Wiederholung, wenn kein „Los“ getippt wurde: schwere Grundübungen dauern länger
const repSec = (ex) => (!ex ? REP_SEC : ex.zeit ? 1 : heavy(ex) ? 4 : REP_SEC);
// Mit „Los“ (set.s) ist die Pause genau: Haken des Satzes davor bis „Los“. Sonst Haken bis Haken minus geschätzte Satzdauer.
// Quatschen zählt mit. Nur über 30 Minuten ist es sicher vergessenes Abhaken.
function restBefore(entry, set, exact) {
  if (!set.t || set.warm) return null;
  const prev = entry.sets.filter((s) => s !== set && s.done && s.t && s.t <= set.t).sort((a, b) => b.t - a.t)[0]; if (!prev || prev.warm) return null;
  const sec = set.s && set.s >= prev.t ? Math.round((set.s - prev.t) / 1000) : Math.round((set.t - prev.t) / 1000 - repSec(LIB[entry.ex]) * (set.r || 0) * (uni(LIB[entry.ex] || { name: entry.name || '' }) ? 2 : 1));
  if (exact) exact.v = !!(set.s && set.s >= prev.t);
  return sec >= 10 && sec <= 1800 ? sec : null;
}
// Dauer eines Satzes, nur mit „Los“
const setSec = (x) => (x.s && x.t && x.t > x.s ? Math.round((x.t - x.s) / 1000) : null);
// Wechsel: letzter Haken einer Übung bis zum ersten Satz der nächsten (nicht bei Supersätzen)
function switches(S, list) {
  const out = [];
  list.forEach((x) => x.entries.forEach((e, i) => { const n = x.entries[i + 1]; if (!n || e.ss) return; const a = e.sets.filter((q) => q.done && q.t).map((q) => q.t), f = n.sets.filter((q) => q.done && q.t).sort((p, q) => p.t - q.t)[0]; if (!a.length || !f) return;
    const sec = Math.round(((f.s || f.t - repSec(LIB[n.ex]) * (f.r || 0) * (uni(LIB[n.ex]) ? 2 : 1) * 1000) - Math.max(...a)) / 1000); if (sec >= 10 && sec <= 1800) out.push({ sec, date: x.date }); }));
  return out;
}
function rests(S, list) {
  const out = [];
  list.forEach((x) => x.entries.forEach((e, i) => { if (e.ss || x.entries[i - 1]?.ss) return; const h = heavy(getEx(S, e.ex)); e.sets.forEach((s) => { const xa = {}, sec = s.done && restBefore(e, s, xa); if (sec) out.push({ sec, heavy: h, date: x.date, ex: e.ex, exact: xa.v }); }); }));
  return out;
}
const mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
// Stillstand: wie viele Trainings in Folge ohne Steigerung (das Training mit dem Bestwert zählt mit).
// Steigerung heißt mehr Gewicht, mehr Wiederholungen im besten Satz oder mehr Wiederholungen insgesamt bei diesem Gewicht.
// Leichte Tage zählen nicht. Nach mehr als drei Wochen Pause fängt es neu an.
const STUCK = 4;
function plateau(S, id, live, to) {
  const h = history(S, id).filter((x) => !to || x.session.date <= to).map((x) => ({ date: x.session.date, sets: x.sets }));
  if (live) { const z = live.entries.filter((e) => e.ex === id && !e.pain).flatMap(workSets); if (z.length) h.push({ date: live.date, sets: z }); }
  let m = null, n = 0, prev = null, pushed = false;
  for (const x of h) {
    const top = topOf(x.sets), sum = (g) => x.sets.filter((q) => (q.w || 0) >= g).reduce((q, y) => q + y.r, 0), fresh = !m || daysBetween(prev, x.date) > 21; prev = x.date;
    if (!fresh && (top.w || 0) < (m.top.w || 0) * 0.9) continue;
    if (fresh || better(top, m.top)) { m = { top, sum: sum(top.w || 0) }; n = 1; pushed = !fresh; }
    else if (sum(m.top.w || 0) > m.sum) { m.sum = sum(m.top.w || 0); n = 1; pushed = true; }
    else n++;
  }
  return { n, top: m?.top || null, pushed };
}
function stagnant(S, from, to) {
  const ids = [...new Set(S.sessions.filter((x) => x.date >= from && x.date <= to).flatMap((x) => x.entries.map((e) => e.ex)))];
  return ids.filter((id) => plateau(S, id, null, to).n >= STUCK);
}
// Ähnliche Übungen an einem ANDEREN Gerät: hilft, wenn Stange, Kabel oder Maschine besetzt sind.
// Gerät: Klimmzugstange, Barren, Kabelturm, Langhantel, Kurzhanteln, Boden oder die jeweilige Maschine.
function station(e) {
  if (e.eq === 'ka') return 'kabel';
  if (e.eq === 'lh' || e.eq === 'kh') return e.eq;
  if (e.eq === 'ma') return 'ma:' + e.name.toLowerCase().replace(/ (einarmig|einbeinig)|,.*| \(.*/g, '').replace(/^(curls|rudern|latzug|seitheben|wadenheben|butterfly) .*/, '$1');
  if (/klimmz|chin|toes_to_bar|dead_hang|scapula_klimm|seitheben_hang|^knieheben$/.test(e.id)) return 'stange';
  if (/dips|knieheben_stuetz|^beinheben$|l_sit/.test(e.id)) return 'barren';
  return 'boden';
}
function similar(S, id, skip = [], n = 3, eq = null) {
  const ex = getEx(S, id), h = hits([ex]), main = areaOf(ex.prim[0]), home = station(ex);
  const score = (e) => { const g = hits([e]), ks = new Set([...Object.keys(h), ...Object.keys(g)]); let lo = 0, hi = 0; ks.forEach((k) => { lo += Math.min(h[k] || 0, g[k] || 0); hi += Math.max(h[k] || 0, g[k] || 0); }); return (hi ? lo / hi : 0) + (areaOf(e.prim[0]) === main ? 0.25 : 0) + (e.prim.some((m) => ex.prim.includes(m)) ? 0.25 : 0) - (!!e.zeit !== !!ex.zeit ? 1 : 0); };
  const all = [...Object.values(S.custom).filter((e) => !e.gone), ...Object.values(LIB)].filter((e) => e.id !== id && !skip.includes(e.id) && station(e) !== home && (!eq || e.eq === eq)).map((e) => ({ e, s: score(e), st: station(e) })).sort((p, q) => q.s - p.s);
  const out = [], used = new Set();
  for (const x of all) { if (out.length >= n) break; if (!used.has(x.st)) { out.push(x.e); used.add(x.st); } }
  for (const x of all) { if (out.length >= n) break; if (!out.includes(x.e)) out.push(x.e); }
  return out;
}
// Wie stark ein Muskel getroffen wird: 3 = voll, 2 = halb, 1 = leicht. Bei mehreren Übungen zählt der stärkste Reiz.
function hits(exs) { const h = {}; exs.forEach((e) => [[e.ter || [], 1], [e.sec, 2], [e.prim, 3]].forEach(([l, v]) => l.forEach((m) => (h[m] = Math.max(h[m] || 0, v))))); return h; }
// Sätze pro Bereich, z. B. Rücken: zählt pro Übung nur den am stärksten getroffenen Muskel des Bereichs
function areaSets(S, list) {
  const m = {};
  list.forEach((x) => x.entries.forEach((e) => { const n = workSets(e).length, h = {}; Object.entries(hits([getEx(S, e.ex)])).forEach(([k, v]) => { const a = areaOf(k); h[a] = Math.max(h[a] || 0, v); }); Object.entries(h).forEach(([a, v]) => { if (v > 1) m[a] = (m[a] || 0) + (v === 3 ? n : n / 2); }); }));
  return m;
}
const planAreas = (S) => [...new Set((plan(S)?.days || []).flatMap((d) => d.items.flatMap((i) => getEx(S, i.ex).prim.map(areaOf))))];

// ---- Muskelsuche: beste Übungen für bis zu drei Muskeln, die beste zuerst
const TOP = ['latzug_einarmig', 'rudern_brust_ein', 'high_row', 'ueberzuege', 'ueberzuege_seil', 'ueberzug_ma', 'rueckenstrecker_rund', 'preacher', 'hammer_scott', 'bayesian', 'kh_schraegbank', 'kh_bankdruecken', 'kabel_fly_sitz', 'brustpresse', 'butterfly', 'kabel_reverse', 'beinbeuger_sitz', 'lat_maschine', 'kabel_seitheben', 'hackenschmidt', 'pendulum', 'trizeps_ueberkopf', 'face_pulls', 'wadenheben'];
function rankFor(S, mus) {
  const all = [...Object.values(S.custom).filter((e) => !e.gone), ...Object.values(LIB)];
  const lvl = (e, m) => (e.prim.includes(m) ? 3 : e.sec.includes(m) ? 2 : (e.ter || []).includes(m) ? 1 : 0);
  return all.map((e) => { const ls = mus.map((m) => lvl(e, m)), best = Math.max(...ls); return { e, best, score: ls.reduce((a, b) => a + b, 0) * 10 + (TOP.includes(e.id) ? 4 : 0) + (S.fav[e.id] ? 3 : 0) - e.prim.filter((m) => !mus.includes(m)).length }; })
    .filter((x) => x.best > 0).sort((p, q) => q.best - p.best || q.score - p.score || p.e.name.localeCompare(q.e.name, 'de'));
}
// ---- Vergleiche: wie schwer ist das eigentlich? Ungefähre, gerundete Gewichte
const OBJ = [
  [9, 'ein Dackel', 'einen Dackel', 'Dackel'], [15, 'ein Fahrrad', 'ein Fahrrad', 'Fahrräder'], [17, 'ein Kasten Bier', 'einen Kasten Bier', 'Kästen Bier'], [20, 'ein Autorad', 'ein Autorad', 'Autoräder'],
  [25, 'ein Sack Zement', 'einen Sack Zement', 'Säcke Zement'], [30, 'ein Labrador', 'einen Labrador', 'Labradore'], [35, 'ein Deutscher Schäferhund', 'einen Deutschen Schäferhund', 'Deutsche Schäferhunde'], [40, 'ein voller Dönerspieß', 'einen vollen Dönerspieß', 'volle Dönerspieße'],
  [45, 'ein Wolf', 'einen Wolf', 'Wölfe'], [63, 'ein volles 50-Liter-Bierfass', 'ein volles 50-Liter-Bierfass', 'volle 50-Liter-Bierfässer'], [65, 'ein Kühlschrank', 'einen Kühlschrank', 'Kühlschränke'], [70, 'eine Waschmaschine', 'eine Waschmaschine', 'Waschmaschinen'],
  [80, 'ein Strandkorb', 'einen Strandkorb', 'Strandkörbe'], [85, 'ein Riesenkänguru', 'ein Riesenkänguru', 'Riesenkängurus'], [90, 'ein Sofa', 'ein Sofa', 'Sofas'], [100, 'ein Pandabär', 'einen Pandabären', 'Pandabären'],
  [110, 'eine Vespa', 'eine Vespa', 'Vespas'], [130, 'ein Wildschwein', 'ein Wildschwein', 'Wildschweine'], [150, 'ein Sumo-Ringer', 'einen Sumo-Ringer', 'Sumo-Ringer'], [160, 'ein Rothirsch', 'einen Rothirsch', 'Rothirsche'],
  [180, 'ein Gorilla', 'einen Gorilla', 'Gorillas'], [190, 'ein Löwe', 'einen Löwen', 'Löwen'], [200, 'ein Delfin', 'einen Delfin', 'Delfine'], [210, 'ein Rasentraktor', 'einen Rasentraktor', 'Rasentraktoren'],
  [220, 'ein Tiger', 'einen Tiger', 'Tiger'], [230, 'ein Motorrad', 'ein Motorrad', 'Motorräder'], [240, 'eine volle Badewanne', 'eine volle Badewanne', 'volle Badewannen'], [250, 'ein Klavier', 'ein Klavier', 'Klaviere'],
  [280, 'ein Getränkeautomat', 'einen Getränkeautomaten', 'Getränkeautomaten'], [300, 'ein Grizzlybär', 'einen Grizzlybären', 'Grizzlybären'], [320, 'ein Rundballen Heu', 'einen Rundballen Heu', 'Rundballen Heu'], [340, 'eine Harley', 'eine Harley', 'Harleys'],
  [350, 'ein Zebra', 'ein Zebra', 'Zebras'], [450, 'ein Eisbär', 'einen Eisbären', 'Eisbären'], [480, 'ein Konzertflügel', 'einen Konzertflügel', 'Konzertflügel'], [500, 'ein Elch', 'einen Elch', 'Elche'],
  [520, 'ein Salzwasserkrokodil', 'ein Salzwasserkrokodil', 'Salzwasserkrokodile'], [550, 'ein Kamel', 'ein Kamel', 'Kamele'], [600, 'ein Pferd', 'ein Pferd', 'Pferde'], [620, 'ein Trabi', 'einen Trabi', 'Trabis'],
  [700, 'eine Milchkuh', 'eine Milchkuh', 'Milchkühe'], [750, 'ein Geldautomat', 'einen Geldautomaten', 'Geldautomaten'], [770, 'ein Formel-1-Auto', 'ein Formel-1-Auto', 'Formel-1-Autos'], [800, 'ein VW Käfer', 'einen VW Käfer', 'VW Käfer'],
  [850, 'ein Kaltblutpferd', 'ein Kaltblutpferd', 'Kaltblutpferde'], [880, 'ein Bison', 'einen Bison', 'Bisons'], [900, 'ein Smart', 'einen Smart', 'Smarts'], [1000, 'ein Weißer Hai', 'einen Weißen Hai', 'Weiße Haie'],
  [1050, 'eine Giraffe', 'eine Giraffe', 'Giraffen'], [1100, 'ein alter VW Bulli', 'einen alten VW Bulli', 'alte VW Bullis'], [1150, 'ein Walross', 'ein Walross', 'Walrosse'], [1200, 'ein Wohnwagen', 'einen Wohnwagen', 'Wohnwagen'],
  [1300, 'ein VW Golf', 'einen VW Golf', 'VW Golf'], [1500, 'ein Nilpferd', 'ein Nilpferd', 'Nilpferde'], [1550, 'ein Porsche 911', 'einen Porsche 911', 'Porsche 911'], [1800, 'ein Taxi', 'ein Taxi', 'Taxis'],
  [2000, 'ein voller Whirlpool', 'einen vollen Whirlpool', 'volle Whirlpools'], [2100, 'ein Elektro-SUV', 'einen Elektro-SUV', 'Elektro-SUVs'], [2300, 'ein Nashorn', 'ein Nashorn', 'Nashörner'], [2500, 'ein großer Geländewagen', 'einen großen Geländewagen', 'große Geländewagen'],
  [3000, 'ein Hinkelstein', 'einen Hinkelstein', 'Hinkelsteine'], [3500, 'ein Transporter', 'einen Transporter', 'Transporter'], [4000, 'ein Asiatischer Elefant', 'einen Asiatischen Elefanten', 'Asiatische Elefanten'], [5000, 'ein Orca', 'einen Orca', 'Orcas'],
  [5300, 'ein Rettungswagen', 'einen Rettungswagen', 'Rettungswagen'], [6000, 'ein Elefantenbulle', 'einen Elefantenbullen', 'Elefantenbullen'], [7000, 'ein großer Traktor', 'einen großen Traktor', 'große Traktoren'], [8000, 'ein T-Rex', 'einen T-Rex', 'T-Rex'],
  [9000, 'ein Triceratops', 'einen Triceratops', 'Triceratops'], [12000, 'ein Linienbus', 'einen Linienbus', 'Linienbusse'], [13700, 'die Glocke Big Ben', 'die Glocke Big Ben', 'Glocken wie Big Ben'], [14000, 'ein Reisebus', 'einen Reisebus', 'Reisebusse'],
  [15000, 'ein Müllwagen', 'einen Müllwagen', 'Müllwagen'], [16000, 'ein Feuerwehrauto', 'ein Feuerwehrauto', 'Feuerwehrautos'], [19000, 'ein Walhai', 'einen Walhai', 'Walhaie'], [21000, 'ein Bagger', 'einen Bagger', 'Bagger'],
  [24000, 'die Petersglocke im Kölner Dom', 'die Petersglocke im Kölner Dom', 'Petersglocken aus dem Kölner Dom'], [30000, 'ein Buckelwal', 'einen Buckelwal', 'Buckelwale'], [35000, 'ein Brachiosaurus', 'einen Brachiosaurus', 'Brachiosaurier'], [38000, 'eine Straßenbahn', 'eine Straßenbahn', 'Straßenbahnen'],
  [40000, 'ein voll beladener Sattelzug', 'einen voll beladenen Sattelzug', 'voll beladene Sattelzüge'], [42000, 'ein leerer Airbus A320', 'einen leeren Airbus A320', 'leere Airbus A320'], [45000, 'ein Pottwal', 'einen Pottwal', 'Pottwale'], [60000, 'ein Finnwal', 'einen Finnwal', 'Finnwale'],
  [78000, 'ein Space Shuttle', 'ein Space Shuttle', 'Space Shuttles'], [80000, 'ein ICE-Triebkopf', 'einen ICE-Triebkopf', 'ICE-Triebköpfe'], [110000, 'eine große Dampflok', 'eine große Dampflok', 'große Dampfloks'], [150000, 'ein Blauwal', 'einen Blauwal', 'Blauwale'],
  [180000, 'eine leere Boeing 747', 'eine leere Boeing 747', 'leere Boeing 747'], [225000, 'die Freiheitsstatue', 'die Freiheitsstatue', 'Freiheitsstatuen'], [277000, 'ein leerer Airbus A380', 'einen leeren Airbus A380', 'leere Airbus A380'], [400000, 'ein voll beladener Jumbojet', 'einen voll beladenen Jumbojet', 'voll beladene Jumbojets'],
  [420000, 'die Raumstation ISS', 'die Raumstation ISS', 'Raumstationen wie die ISS'], [635000, 'die Christusstatue in Rio', 'die Christusstatue in Rio', 'Christusstatuen in Rio'], [2900000, 'eine Saturn-V-Rakete beim Start', 'eine Saturn-V-Rakete', 'Saturn-V-Raketen'], [7300000, 'der ganze Eiffelturm aus Stahl', 'den ganzen Eiffelturm', 'Eiffeltürme']
];
const nice = (n) => (n < 10 ? Math.round(n * 2) / 2 : Math.round(n)).toLocaleString('de-DE');
// Ein Vergleich für ein Gewicht, mit wechselnden Sätzen. seed sorgt dafür, dass nicht immer derselbe kommt.
function compare(kgv, seed = 0) {
  if (!kgv || kgv < 17) return '';
  let c = OBJ.filter(([w]) => kgv / w >= 1 && kgv / w <= 12); if (!c.length) c = OBJ.filter(([w]) => kgv / w >= 1).slice(-1); if (!c.length) return '';
  // Mit einer Schrittweite, die keinen gemeinsamen Teiler mit der Anzahl hat, kommt jeder Vergleich einmal dran, bevor sich etwas wiederholt
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), step = [7, 11, 13, 1].find((q) => gcd(q, c.length) === 1), [w, nom, acc, many] = c[(Math.abs(Math.round(seed)) * step) % c.length], n = kgv / w;
  if (n < 1.25) return `So schwer wie ${nom}.`;
  return [`Das sind ${nice(n)} ${many}.`, `Du hast ${nice(n)}-mal ${acc} gestemmt.`, `So viel wiegen ${nice(n)} ${many}.`][Math.abs(Math.round(seed / 3)) % 3];
}
// Gesamtzähler: welche Marke hast du zuletzt überholt, welche kommt als nächste?
function milestone(total) { const m = OBJ.filter(([w]) => w >= 1000); return { done: m.filter(([w]) => total >= w).pop() || null, next: m.find(([w]) => total < w) || null }; }
// ---- Drücken und Ziehen: Arbeitssätze nach Hauptmuskel der Übung
const PUSH = ['brust_oben', 'brust', 'brust_unten', 'schulter_v', 'schulter_s', 'trizeps_l', 'trizeps_s'], PULL = ['lat_o', 'lat_u', 'rauten', 'trapez', 'schulter_h', 'bizeps_k', 'bizeps_l', 'brachialis'];
function pushPull(S, list) {
  let push = 0, pull = 0;
  list.filter(isStrength).forEach((x) => x.entries.forEach((e) => { const p = getEx(S, e.ex).prim[0], n = workSets(e).length; if (PUSH.includes(p)) push += n; else if (PULL.includes(p)) pull += n; }));
  return { push, pull };
}
// Live im Training: wie viel Kilo heute gedrückt, gezogen und insgesamt bewegt
function livePP(S, s) {
  let push = 0, pull = 0, all = 0;
  s.entries.forEach((e) => { const v = entryVolume(S, e, s.date), p = getEx(S, e.ex).prim[0]; all += v; if (PUSH.includes(p)) push += v; else if (PULL.includes(p)) pull += v; });
  return { push, pull, all };
}
// ---- Fortschritt seit Start: erst nach drei Monaten, in denen die Übung durchgehend dabei war
const e1 = (t) => (t.w ? t.w * (1 + Math.min(t.r, 12) / 30) : t.r);
function sinceStart(S, id) {
  const h = history(S, id); if (h.length < 8) return null;
  const first = h[0].session.date, last = h[h.length - 1].session.date; if (daysBetween(first, today()) < 90 || daysBetween(last, today()) > 35) return null;
  for (let i = 1; i < h.length; i++) if (daysBetween(h[i - 1].session.date, h[i].session.date) > 35) return null;
  const a = Math.max(...h.slice(0, 3).map((x) => e1(x.top))), b = Math.max(...h.slice(-3).map((x) => e1(x.top))); if (!a) return null;
  return { pct: Math.round((b / a - 1) * 100), from: first };
}
// ---- Trophäen: werden immer aus den Daten berechnet, nie einzeln gespeichert
// stufe: 1 Bronze, 2 Silber, 3 Gold, 4 Platin (0 = eigenes Ziel). sterne: wie selten innerhalb der Stufe, 1 bis 3
const TIERS = ['Eigenes Ziel', 'Bronze', 'Silber', 'Gold', 'Platin'], RARE = ['', 'normal', 'selten', 'sehr selten'];
const tierName = (t) => (t.ultra ? 'Ultra' : TIERS[t.stufe]);
const T_SERIE = [[2, 1, 1, 'Angezündet', 'match'], [4, 1, 3, 'Ein Monat Feuer', 'flame'], [8, 2, 1, 'Lagerfeuer', 'camp'], [12, 2, 3, 'Fackelträger', 'torch'], [26, 3, 1, 'Vulkan', 'volcano'], [52, 3, 3, 'Ein Jahr Sonne', 'sun']];
const T_COUNT = [[1, 1, 1, 'Erster Schritt', 'shoe'], [10, 1, 2, 'Kein Zufall mehr', 'gym'], [25, 1, 3, 'Stammgast', 'cal'], [50, 2, 1, 'Fünfzig', 'bar'], [100, 2, 3, 'Hundert', 'shield'], [250, 3, 2, 'Festung', 'castle'], [500, 3, 3, 'Das Gym bist du', 'crown']];
const T_VOL = [[1e5, 1, 3, '100 Tonnen', 'truck'], [5e5, 2, 3, '500 Tonnen', 'stack'], [1e6, 3, 2, 'Eine Million Kilo', 'peak']];
const T_HOURS = [[50, 1, 3, '50 Stunden', 'glass'], [100, 2, 3, '100 Stunden', 'watch'], [250, 3, 2, '250 Stunden', 'inf']];
const T_CARDIO = [[10, 1, 1, 'Puls gefunden', 'heart'], [50, 2, 1, 'Treppen ohne Ende', 'stairs'], [100, 3, 1, 'Einmal um die Welt', 'globe'], [250, 4, 2, 'Herz aus Platin', 'herzblitz']];
const T_CMON = [[5, 1, 2, 'Warmgelaufen', 'welle'], [10, 2, 2, 'Dauerläufer', 'tacho'], [15, 3, 2, 'Lunge aus Stahl', 'lunge'], [20, 4, 3, 'Cardiomaschine', 'zahnrad']];
const T_REC = [[1, 1, 1, 'Erster Rekord', 'up'], [10, 1, 2, 'Rakete', 'rocket'], [50, 2, 2, 'Stern', 'star'], [100, 3, 1, 'Diamant', 'gem']];
const T_SETS = [[1000, 1, 3, '1.000 Sätze', 'biene'], [5000, 2, 3, '5.000 Sätze', 'pyramide'], [1e4, 3, 2, '10.000 Sätze', 'turm']];
const T_ART = [[25, 1, 3, 'Entdecker', 'kompass'], [50, 2, 2, 'Kartograf', 'karte'], [100, 3, 2, 'Lexikon', 'buch']];
const T_KM = [[42, 1, 3, 'Marathonstrecke', 'schild'], [250, 3, 1, 'Zugvogel', 'fluegel']];
const T_PULL = [[10, 1, 3, 'Zehn Klimmzüge', 'leiter'], [20, 2, 3, 'Zwanzig Klimmzüge', 'drache'], [30, 3, 3, 'Adler', 'adler']];
// Kraftmarken: feste Gewichte bei den großen Übungen. Eine saubere Wiederholung reicht.
const T_MARK = [
  ['bankdruecken', ['bankdruecken', 'spoto_press'], [80, 100, 120, 140]],
  ['kniebeuge', ['kniebeuge', 'low_bar', 'box_squats'], [100, 140, 180, 220]],
  ['kreuzheben', ['kreuzheben', 'sumo'], [140, 180, 200, 240]],
  ['schulterdruecken', ['schulterdruecken', 'military'], [50, 70, 90]],
  ['lh_rudern', ['lh_rudern', 'pendlay', 'lh_rudern_unter'], [80, 100, 120]],
  ['kh_schraegbank', ['kh_schraegbank'], [30, 40, 50]]
];
const MARK_STAR = { 4: [[1, 2], [2, 2], [3, 1], [3, 3]], 3: [[1, 3], [2, 3], [3, 2]] };
const T_PCT = [[10, 1, 1], [25, 1, 3], [50, 2, 2], [100, 3, 2]];
function trophies(S) {
  const all = sorted(S), str = all.filter(isStrength), st = streak(S), out = [], recs = records(S);
  const add = (group, id, stufe, sterne, name, desc, icon, have, need, date, unit, ex) => out.push({ group, id, stufe, sterne, name, desc, icon, have: Math.min(have, need), need, date: date || null, unit, ex });
  // Summe über die Zeit: wann wurde n erreicht?
  const sum = (list, f) => { let v = 0; return list.map((x) => ({ date: x.date, v: (v += f(x)) })); }, last = (c) => c[c.length - 1]?.v || 0, at = (c, n) => c.find((x) => x.v >= n)?.date;
  T_SERIE.forEach(([n, a, b, t, i]) => { const w = st.reached[n] && addDays(st.reached[n], 6); add('serie', 's' + n, a, b, t, `${n} Wochen in Folge dein Wochenziel geschafft`, i, st.n, n, w && w > today() ? today() : w, 'Wochen'); });
  T_COUNT.forEach(([n, a, b, t, i]) => add('fleiss', 't' + n, a, b, t, n === 1 ? 'Dein erstes Training' : `${n} Trainings`, i, str.length, n, str[n - 1]?.date, 'Trainings'));
  const vol = sum(str, (x) => volume(S, x)), hrs = sum(str, (x) => (x.minutes || 0) / 60), car = sum(all, (x) => x.cardio.reduce((q, c) => q + (c.min || 0), 0) / 60);
  T_VOL.forEach(([n, a, b, t, i]) => add('fleiss', 'v' + n, a, b, t, `Insgesamt ${n >= 1e6 ? 'eine Million Kilo' : n / 1000 + ' Tonnen'} bewegt`, i, last(vol), n, at(vol, n), 'kg'));
  T_HOURS.forEach(([n, a, b, t, i]) => add('fleiss', 'h' + n, a, b, t, `Insgesamt ${n} Stunden Krafttraining`, i, Math.floor(last(hrs)), n, at(hrs, n), 'Stunden'));
  T_CARDIO.forEach(([n, a, b, t, i]) => add('cardio', 'c' + n, a, b, t, `${n} Stunden Cardio insgesamt`, i, Math.floor(last(car) * 10) / 10, n, at(car, n), 'Stunden'));
  // Cardio im selben Kalendermonat: zählt der beste Monat, geholt am Tag, an dem es so weit war
  const mon = {}; let bestM = 0; const cm = all.map((x) => { const k = x.date.slice(0, 7); mon[k] = (mon[k] || 0) + x.cardio.reduce((q, c) => q + (c.min || 0), 0) / 60; bestM = Math.max(bestM, mon[k]); return { date: x.date, v: bestM }; });
  T_CMON.forEach(([n, a, b, t, i]) => add('cardio', 'cm' + n, a, b, t, `${n} Stunden Cardio in einem Monat`, i, Math.floor(last(cm) * 10) / 10, n, at(cm, n), 'Stunden'));
  // Ultra: drei Monate in Folge 20 Stunden. Schwarz, zählt als Platin mit.
  const prevM = (k) => addDays(k + '-01', -1).slice(0, 7), full = {}; { const h = {}; all.forEach((x) => { const k = x.date.slice(0, 7); h[k] = (h[k] || 0) + x.cardio.reduce((q, c) => q + (c.min || 0), 0) / 60; if (h[k] >= 20 && !full[k]) full[k] = x.date; }); }
  const run = (k) => { let n = 0; while (full[k]) { n++; k = prevM(k); } return n; }, runs = Object.keys(full).sort().map((k) => ({ date: full[k], v: run(k) }));
  const ultra = (...x) => { add('ultra', ...x); out[out.length - 1].ultra = true; }; // versteckt, bis man sie hat
  ultra('u_cardio', 4, 3, 'Ohne Ende', '20 Stunden Cardio im Monat, drei Monate hintereinander', 'ultra', Math.max(0, ...runs.map((x) => x.v)), 3, at(runs, 3), 'Monaten');
  T_REC.forEach(([n, a, b, t, i]) => add('kraft', 'r' + n, a, b, t, n === 1 ? 'Dein erster echter Rekord' : `${n} Rekorde`, i, recs.length, n, recs[n - 1]?.date, 'Rekorde'));
  const nSets = sum(str, (x) => x.entries.reduce((q, e) => q + workSets(e).length, 0)), km = sum(all, (x) => x.cardio.reduce((q, c) => q + (c.km || 0), 0)), known = new Set(), art = str.map((x) => { x.entries.forEach((e) => workSets(e).length && known.add(e.ex)); return { date: x.date, v: known.size }; });
  T_SETS.forEach(([n, a, b, t, i]) => add('fleiss', 'n' + n, a, b, t, `Insgesamt ${n.toLocaleString('de-DE')} Sätze ohne Aufwärmen`, i, last(nSets), n, at(nSets, n), 'Sätze'));
  T_ART.forEach(([n, a, b, t, i]) => add('fleiss', 'a' + n, a, b, t, `${n} verschiedene Übungen ausprobiert`, i, last(art), n, at(art, n), 'Übungen'));
  T_KM.forEach(([n, a, b, t, i]) => add('cardio', 'w' + n, a, b, t, `${n} Kilometer Cardio insgesamt`, i, last(km), n, at(km, n), 'km'));
  // Klimmzüge am Stück, große Gewichte und das eigene Körpergewicht
  const top = (ids, f) => { let v = 0; return str.map((x) => ({ date: x.date, v: (v = Math.max(v, ...x.entries.filter((e) => !e.pain && ids(e.ex)).flatMap((e) => workSets(e).map((q) => f(q, x))))) })); };
  const pulls = top((id) => ['klimmzuege', 'klimmzuege_unter', 'klimmzuege_neutral'].includes(id), (q) => q.r);
  T_PULL.forEach(([n, a, b, t, i]) => add('kraft', 'u' + n, a, b, t, `${n} saubere Klimmzüge am Stück`, i, last(pulls), n, at(pulls, n), 'Klimmzügen'));
  T_MARK.forEach(([id, ids, list]) => { const c = top((e) => ids.includes(e), (q) => q.w || 0), nm = id === 'kreuzheben' ? 'Kreuzheben' : getEx(S, id).name, hand = LIB[id].eq === 'kh' ? ' pro Hand' : ''; list.forEach((n, k) => { const [a, b] = MARK_STAR[list.length][k]; add('marke', `x${n}_${id}`, a, b, `${n} kg ${nm}`, `${n} kg${hand}, eine saubere Wiederholung reicht`, 'x' + n + id, last(c), n, at(c, n), 'kg'); Object.assign(out[out.length - 1], { mark: id, zahl: n }); }); });
  const big = T_MARK.slice(0, 3).map(([, ids]) => top((e) => ids.includes(e), (q) => q.w || 0)), total = str.map((x, k) => ({ date: x.date, v: big.every((q) => q[k].v) ? big.reduce((q, y) => q + y[k].v, 0) : 0 }));
  ultra('u_total', 4, 3, 'Titan', 'Zusammen 500 kg bei Bankdrücken, Kniebeuge und Kreuzheben', 'titan', last(total), 500, at(total, 500), 'kg');
  const w104 = st.reached[104] && addDays(st.reached[104], 6); ultra('u_serie', 4, 3, 'Phönix', '104 Wochen in Folge dein Wochenziel geschafft. Zwei volle Jahre.', 'phoenix', st.n, 104, w104 && w104 > today() ? today() : w104, 'Wochen');
  const W = [...S.weights].sort((p, q) => (p.date < q.date ? -1 : 1)), bodyAt = (d) => num((W.filter((x) => x.date <= d).pop() || W[0])?.kg);
  [['bankdruecken', 1, 2, 2, 'Dich selbst gedrückt', 'dein Körpergewicht beim Bankdrücken', 'waage'], ['kniebeuge', 1.5, 3, 1, 'Säule', 'das Anderthalbfache deines Körpergewichts bei der Kniebeuge', 'saeule'], ['kreuzheben', 2, 3, 2, 'Fels', 'das Doppelte deines Körpergewichts beim Kreuzheben', 'fels']].forEach(([id, k, a, b, t, d, i]) => {
    const need = W.length ? Math.round(num(W[W.length - 1].kg) * k * 2) / 2 : 1, best = last(top((e) => e === id, (q) => q.w || 0)), rel = W.length ? at(top((e) => e === id, (q, x) => (q.w || 0) / bodyAt(x.date)), k) : null;
    add('kraft', 'b_' + id, a, b, t, `Schaff ${d}${W.length ? '' : '. Trag dafür dein Körpergewicht ein'}`, i, W.length ? (rel ? need : Math.min(best, need - 0.5)) : 0, need, rel, W.length ? 'kg' : '');
  });
  const doubled = [];
  for (const id of [...new Set(str.flatMap((x) => x.entries.map((e) => e.ex)))]) {
    const pts = history(S, id).map((h) => ({ date: h.session.date, t: topOf(h.sets, MIN_REPS) })).filter((p) => p.t); if (!pts.length) continue;
    const useReps = !pts[0].t.w, val = (p) => (useReps ? p.t.r : p.t.w), base = val(pts[0]); let max = 0;
    const seq = pts.map((p) => ({ date: p.date, pct: (max = Math.max(max, (val(p) / base - 1) * 100)) }));
    T_PCT.forEach(([n, a, b]) => { const d = seq.find((q) => q.pct >= n - 1e-9)?.date; if (n === 100 && d) doubled.push(d); add('kraft', `k${n}_${id}`, a, b, `${getEx(S, id).name} +${n}\u00a0%`, `${n} % mehr als bei deinem ersten Eintrag`, 'muskel', max, n, d, '%', id); });
  }
  const first = (f) => str.find(f)?.date, hour = (x) => new Date(x.start).getHours(), rs = {}; recs.forEach((r) => (rs[r.session] = (rs[r.session] || 0) + 1));
  const top2 = (list) => { let v = 0; return list.map((x) => ({ date: x.date, v: (v = Math.max(v, ...x.cardio.map((c) => c.min || 0))) })); };
  const setsOf = (x) => x.entries.reduce((q, e) => q + workSets(e).length, 0), days = new Set(str.map((x) => x.date));
  const wall = [...new Set(str.flatMap((x) => x.entries.map((e) => e.ex)))].map((id) => { let n = 0; for (const h of history(S, id)) { const p = plateau(S, id, null, h.session.date); if (n >= STUCK && p.n === 1 && p.pushed) return h.session.date; n = p.n; } return null; }).filter(Boolean).sort()[0];
  const weeks = {}; str.forEach((x) => (weeks[weekStart(x.date)] ??= []).push(x));
  const round = Object.values(weeks).map((l) => ({ l, m: areaSets(S, l) })).find((w) => Object.keys(AREAS).every((g) => w.m[g] > 0));
  [['frueh', 1, 2, 'Frühaufsteher', 'Ein Training vor 8 Uhr gestartet', 'rise', first((x) => hour(x) < 8 && hour(x) >= 4)],
    ['spaet', 1, 2, 'Nachteule', 'Ein Training nach 21 Uhr gestartet', 'moon', first((x) => hour(x) >= 21)],
    ['doppel', 1, 3, 'Doppelschicht', 'Kraft und mindestens 20 Minuten Cardio in einem Training', 'rings', first((x) => x.cardio.reduce((q, c) => q + (c.min || 0), 0) >= 20)],
    ['zurueck', 1, 3, 'Wieder da', 'Nach einer Krankheitspause zurückgekommen', 'love', first((x) => S.pauses.some((p) => p.to && p.to <= x.date && p.from < p.to))],
    ['rundum', 2, 1, 'Rundum', 'In einer Woche alle Bereiche trainiert, von Brust bis Waden', 'body', round?.l[round.l.length - 1].date],
    ['drei', 2, 2, 'Blitzschlag', 'Drei Rekorde in einem Training', 'bolt', first((x) => rs[x.id] >= 3)],
    ['lang', 2, 2, 'Marathon', 'Mindestens zwei Stunden trainiert', 'flag', first((x) => x.minutes >= 120)],
    ['neujahr', 3, 1, 'Guter Vorsatz', 'Am 1. Januar trainiert', 'spark', first((x) => x.date.slice(5) === '01-01')],
    ['mittag', 1, 2, 'Mittagspause', 'Ein Training zwischen 11 und 13 Uhr gestartet', 'fork', first((x) => hour(x) === 11 || hour(x) === 12)],
    ['kaffee', 1, 2, 'Kaffeepause', 'Zehnmal 3 bis 5 Minuten Pause in einem Training', 'coffee', first((x) => rests(S, [x]).filter((q) => q.sec >= 180 && q.sec <= 300).length >= 10)],
    ['kurz', 1, 3, 'Kurz und hart', 'Mindestens 12 Sätze in höchstens 40 Minuten', 'dash', first((x) => x.minutes > 0 && x.minutes <= 40 && setsOf(x) >= 12)],
    ['reihe', 1, 3, 'Dreierpack', 'An drei Tagen hintereinander trainiert', 'three', first((x) => days.has(addDays(x.date, -1)) && days.has(addDays(x.date, -2)))],
    ['mauer', 2, 1, 'Durch die Mauer', 'Eine Übung nach mindestens vier Trainings Stillstand wieder gesteigert', 'wall', wall],
    ['satt', 2, 1, 'Nimmersatt', 'Mindestens 25 Sätze in einem Training', 'plate', first((x) => setsOf(x) >= 25)],
    ['zwoelf', 2, 2, 'Ein Dutzend', 'Zwölf Trainings in einem Kalendermonat', 'dozen', str.find((x) => str.filter((y) => y.date.slice(0, 7) === x.date.slice(0, 7) && byTime(y, x) <= 0).length >= 12)?.date],
    ['kran', 2, 3, 'Kran', 'Mehr als 10 Tonnen in einem Training bewegt', 'crane', first((x) => volume(S, x) >= 1e4)],
    ['freitag', 2, 3, 'Glückspilz', 'An einem Freitag, dem 13. trainiert', 'clover', first((x) => x.date.endsWith('-13') && day(x.date).getDay() === 5)],
    ['weihnacht', 3, 1, 'Keine Plätzchen', 'Zwischen dem 24. und 26. Dezember trainiert', 'tree', first((x) => ['12-24', '12-25', '12-26'].includes(x.date.slice(5)))],
    ['silvester', 3, 1, 'Letzter Satz des Jahres', 'An Silvester trainiert', 'firework', first((x) => x.date.slice(5) === '12-31')],
    ['regen', 3, 2, 'Rekordregen', 'Fünf Rekorde in einem Training', 'rain', first((x) => rs[x.id] >= 5)]
  ].forEach(([id, a, b, t, d, i, date]) => add('moment', 'm_' + id, a, b, t, d, i, date ? 1 : 0, 1, date, ''));
  [[60, 2, 1, 'Eine Stunde durch', 'Eine Stunde Cardio am Stück', 'tropfen'], [120, 3, 2, 'Zwei Stunden durch', 'Zwei Stunden Cardio am Stück', 'strasse']].forEach(([n, a, b, t, d, i]) => { const c = top2(all); add('cardio', 'l' + n, a, b, t, d, i, last(c), n, at(c, n), 'Minuten'); });
  // Legenden: echte Sprüche von Ronnie Coleman und Arnold Schwarzenegger, Markus Rühl ohne Zitat
  const legend = (id, a, b, name, desc, icon, have, need, date, unit, quote, who) => { add('legende', 'leg_' + id, a, b, name, desc, icon, have, need, date, unit); Object.assign(out[out.length - 1], { quote, who }); };
  const best = (ids, minR) => top((e) => ids.includes(e), (q) => (q.r >= minR ? q.w || 0 : 0));
  const bench = best(['bankdruecken', 'spoto_press', 'kh_bankdruecken'], 5), dl = best(['kreuzheben', 'sumo'], 1), legs = top((e) => ['beinpresse', 'hackenschmidt', 'kniebeuge'].includes(e), (q) => (q.r >= 8 ? q.w || 0 : 0));
  legend('light', 2, 3, 'Light weight, baby!', '100 kg Bankdrücken für mindestens 5 saubere Wiederholungen', 'pose', last(bench), 100, at(bench, 100), 'kg', 'Light weight, baby!', 'Ronnie Coleman');
  legend('buddy', 3, 2, 'Yeah buddy!', '200 kg Kreuzheben, eine saubere Wiederholung reicht', 'scheibe', last(dl), 200, at(dl, 200), 'kg', 'Yeah buddy!', 'Ronnie Coleman');
  legend('peanut', 3, 1, 'Ain\u2019t nothin\u2019 but a peanut', '250 kg an Beinpresse, Hackenschmidt oder Kniebeuge, 8 saubere Wiederholungen', 'amboss', last(legs), 250, at(legs, 250), 'kg', 'Ain\u2019t nothin\u2019 but a peanut!', 'Ronnie Coleman');
  const heavyDay = str.map((x) => ({ date: x.date, v: volume(S, x) })), hd = (() => { let v = 0; return heavyDay.map((x) => ({ date: x.date, v: (v = Math.max(v, x.v)) })); })();
  legend('heavy', 2, 2, 'Heavy-ass weights', 'Mindestens 20 Tonnen in einem einzigen Training bewegt', 'kettle', Math.floor(last(hd)), 2e4, at(hd, 2e4), 'kg', 'Everybody wants to be a bodybuilder, but nobody wants to lift no heavy-ass weights.', 'Ronnie Coleman');
  const zero = sum(str, (x) => x.entries.reduce((q, e) => q + e.sets.filter((z) => z.done && !z.warm && z.rir === 0).length, 0));
  legend('reps', 2, 1, 'Die letzten Wiederholungen', '50 Sätze bis ganz zum Ende. Zählt nur mit „Nach Reserve fragen“ im Profil', 'arm2', last(zero), 50, at(zero, 50), 'Sätzen', 'The last three or four reps is what makes the muscle grow.', 'Arnold Schwarzenegger'); out[out.length - 1].ex = 'bizepscurls';
  const sh = (() => { const r = []; Object.values(weeks).forEach((wl) => { const m = areaSets(S, wl).schultern || 0; r.push({ date: wl[wl.length - 1].date, v: m }); }); r.sort((p, q) => (p.date < q.date ? -1 : 1)); let v = 0; return r.map((x) => ({ date: x.date, v: (v = Math.max(v, x.v)) })); })();
  legend('ruehl', 3, 2, 'Schultern wie Rühl', '25 Sätze Schultern in einer Woche. Markus Rühl hatte einige der breitesten Schultern im Bodybuilding', 'breit', Math.floor(last(sh)), 25, at(sh, 25), 'Sätzen', '', ''); out[out.length - 1].ex = 'seitheben';
  // Platin: alles andere der Sorte geholt
  const plat = (g, b, name, icon) => { const l = out.filter((x) => x.group === g), done = l.filter((x) => x.date); add(g, 'p_' + g, 4, b, name, 'Alle anderen Trophäen dieser Sorte geholt', icon, done.length, l.length, done.length === l.length ? done.map((x) => x.date).sort().pop() : null, 'Trophäen'); };
  plat('serie', 2, 'Ewiges Feuer', 'eflame'); plat('fleiss', 3, 'Unaufhaltsam', 'laurel'); plat('moment', 1, 'Alles erlebt', 'cup'); plat('legende', 3, 'Mr. Olympia', 'krone2');
  add('kraft', 'p_kraft', 4, 2, 'Doppelte Kraft', 'Fünf Übungen verdoppelt', 'arm', doubled.length, 5, doubled.sort()[4], 'Übungen');
  S.goals.forEach((g) => { const hit = history(S, g.ex).find((h) => h.sets.some((s) => (s.w || 0) >= g.w && s.r >= g.r)), b = bestSet(S, g.ex); add('ziel', 'g' + g.id, 0, 0, `${getEx(S, g.ex).name}: ${g.w ? fmt(g.w) + '\u00a0kg\u00a0×\u00a0' : ''}${g.r}`, 'Dein eigenes Ziel', 'aim', g.w ? b?.w || 0 : b?.r || 0, g.w || g.r, hit?.session.date, g.w ? 'kg' : 'Wdh.'); });
  return out;
}

// ---- Training starten und abschließen
function newSession(S, d, date) {
  const s = { id: uid(), date: date || today(), start: date ? +day(date) : +NOW(), end: null, minutes: null, dayId: d?.id || null, name: d?.name || 'Freies Training', entries: [], cardio: [], whoop: null };
  (d?.items || []).forEach((i) => s.entries.push(newEntry(S, i.ex, i.sets, i.reps, i.ss, i.opt)));
  const plus = !date && S.plusCardio?.date === s.date ? S.plusCardio : null;
  if (plus) s.cardio.push({ type: plus.type, min: null, km: null, goal: plus.min });
  if (d?.cardio) s.cardio.push({ type: d.cardio.type, min: null, km: null, goal: d.cardio.min });
  return s;
}
const newEntry = (S, ex, n = 3, reps = 10, ss = false, opt = false) => ({ ex, n, reps, ss: !!ss, ...(opt ? { opt: true } : {}), pain: false, sets: [{ w: null, r: null, warm: false, done: false }] });
function closeSession(S, s) {
  s.entries.forEach((e) => { e.sets = e.sets.filter((x) => x.done && x.r > 0); });
  s.entries = s.entries.filter((e) => e.sets.length); s.cardio = s.cardio.filter((c) => c.min > 0);
  return s.entries.length || s.cardio.length ? s : null;
}

// ---------- Trends: Statistiken, die erst mit genug Daten etwas aussagen
const SGROUPS = { brust: ['Brust', ['brust']], ruecken: ['Rücken', ['ruecken', 'nacken']], schultern: ['Schultern', ['schultern']], arme: ['Arme', ['bizeps', 'trizeps', 'unterarm']], beine: ['Beine', ['quads', 'beinbeuger', 'po', 'waden']], bauch: ['Bauch', ['bauch']] };
const groupOfArea = (a) => Object.keys(SGROUPS).find((g) => SGROUPS[g][1].includes(a));
const exMatch = (ex, f = {}) => !!ex && !ex.zeit && (!f.g || f.g === 'alle' || ex.prim.some((m) => SGROUPS[f.g]?.[1].includes(areaOf(m)))) && (!f.e || f.e === 'alle' || ex.eq === f.e);
// Geschätzte Maximalkraft (1RM) nach Epley: Gewicht × (1 + Wiederholungen ÷ 30). Über 12 Wiederholungen wird die Formel ungenau, darum zählen sie wie 12.
const epley = (s) => (s.w || 0) * (1 + Math.min(s.r, 12) / 30);
// Pro Training der beste Satz. Ohne Zusatzgewicht zählen die Wiederholungen.
function curve(S, id) {
  const h = history(S, id), byW = h.some((x) => x.sets.some((s) => s.w > 0));
  const pts = h.map((x) => { const b = x.sets.reduce((a, s) => { const v = byW ? epley(s) : s.r; return !a || v > a.v ? { v, set: s } : a; }, null); return { date: x.session.date, v: Math.round(b.v * 10) / 10, set: b.set }; }).filter((p) => p.v > 0);
  return { pts, byW };
}
// Lineare Regression (kleinste Quadrate), x in Tagen. R² sagt, wie gut die Gerade zu den Punkten passt.
function fit(pts) {
  const x0 = +day(pts[0].date), xs = pts.map((p) => Math.round((+day(p.date) - x0) / 864e5)), ys = pts.map((p) => p.v), mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; });
  const b = sxx ? sxy / sxx : 0, a = my - b * mx, r2 = sxx && syy ? (sxy * sxy) / (sxx * syy) : 0;
  return { a, b, r2, perMonth: b * 30.44, xs };
}
const K_MIN = 6, K_DAYS = 28, K_WEEKS = 12;
// Kraftkurve: frei ab 6 Trainings mit der Übung über mindestens 4 Wochen. Gerechnet wird über die letzten 12 Wochen.
function kurve(S, id) {
  const { pts: all, byW } = curve(S, id); if (all.length < K_MIN || daysBetween(all[0].date, all[all.length - 1].date) < K_DAYS) return null;
  let pts = all.filter((p) => p.date >= addDays(today(), -K_WEEKS * 7)); if (pts.length < 4) pts = all.slice(-K_MIN);
  const f = fit(pts), now = f.a + f.b * f.xs[f.xs.length - 1];
  return { id, all, pts, byW, ...f, now, pct: now ? (f.perMonth / now) * 100 : 0, from: pts[0].date, to: pts[pts.length - 1].date };
}
const doneIds = (S) => [...new Set(S.sessions.flatMap((x) => x.entries.filter((e) => workSets(e).length).map((e) => e.ex)))];
const kurven = (S, f) => doneIds(S).filter((id) => exMatch(getEx(S, id), f)).map((id) => kurve(S, id)).filter(Boolean).sort((p, q) => q.all.length - p.all.length);
// Wie weit ist die Übung, die der Kraftkurve am nächsten ist?
function kurveNext(S, f) {
  let best = null;
  doneIds(S).filter((id) => exMatch(getEx(S, id), f)).forEach((id) => { const { pts } = curve(S, id); if (!pts.length) return; const span = daysBetween(pts[0].date, pts[pts.length - 1].date), p = Math.min(1, pts.length / K_MIN) * 0.7 + Math.min(1, span / K_DAYS) * 0.3; if (!best || p > best.p) best = { id, n: pts.length, span, p }; });
  return best;
}
// Sätze pro Muskelgruppe und Woche, Schnitt der letzten 4 Wochen. Mitarbeitende Muskeln zählen halb.
function weekSets(S, f = {}) {
  const from = addDays(today(), -27), list = S.sessions.filter((x) => x.date >= from && x.date <= today()).map((x) => ({ ...x, entries: x.entries.filter((e) => !f.e || f.e === 'alle' || getEx(S, e.ex).eq === f.e) }));
  const a = areaSets(S, list), g = {}; Object.entries(a).forEach(([k, v]) => { const gr = groupOfArea(k); if (gr) g[gr] = (g[gr] || 0) + v / 4; });
  return g;
}
const weekSetsOpen = (S) => { const f = sorted(S).find(isStrength); return f ? Math.max(0, 14 - daysBetween(f.date, today())) : 14; };
// Starke Zeit: Leistung pro Training = beste geschätzte Maximalkraft geteilt durch deinen Bestwert davor, Schnitt über alle Übungen.
const ZEITEN = [['Morgens', 0, 11], ['Mittags', 11, 15], ['Nachmittags', 15, 18], ['Abends', 18, 24]];
function strongTime(S) {
  const str = sorted(S).filter(isStrength), best = {}, rows = [];
  str.forEach((x) => { const sc = []; x.entries.forEach((e) => { const t = topOf(workSets(e)); if (!t || !t.w) return; const v = epley(t); if (best[e.ex]) sc.push(v / best[e.ex]); best[e.ex] = Math.max(best[e.ex] || 0, v); });
    const d = new Date(x.start), h = d.getHours(); if (sc.length && !(h === 0 && d.getMinutes() === 0)) rows.push({ h, v: mean(sc) }); });
  const need = 15 - rows.length; if (need > 0) return { lock: need };
  const avg = mean(rows.map((r) => r.v)), wins = ZEITEN.map(([name, a, b]) => { const l = rows.filter((r) => r.h >= a && r.h < b); return { name, n: l.length, pct: l.length ? (mean(l.map((r) => r.v)) / avg - 1) * 100 : 0 }; }).filter((w) => w.n >= 4);
  if (wins.length < 2) return { lock: 0, same: true, n: rows.length };
  return { wins, best: wins.reduce((a, w) => (w.pct > a.pct ? w : a)), n: rows.length };
}
// Comeback: nach der letzten Pause von mindestens 2 Wochen. Wie viele Trainings mit der Übung, bis du wieder 97 % deines alten Bestwerts schaffst?
function comeback(S) {
  const str = sorted(S).filter(isStrength); let g = null;
  for (let i = 1; i < str.length; i++) { const d = daysBetween(str[i - 1].date, str[i].date); if (d >= 14) g = { i, d }; }
  if (!g) return { lock: 'pause' }; const after = str.slice(g.i); if (after.length < 2) return { lock: 'after' };
  const pre = {}; str.slice(0, g.i).filter((x) => daysBetween(x.date, str[g.i - 1].date) <= 28).forEach((x) => x.entries.forEach((e) => { const t = topOf(workSets(e)); if (t && t.w) pre[e.ex] = Math.max(pre[e.ex] || 0, epley(t)); }));
  const list = Object.entries(pre).map(([id, v]) => { let n = 0, hit = null; after.forEach((x) => { if (hit) return; const t = topOf(x.entries.filter((e) => e.ex === id).flatMap(workSets)); if (!t || !t.w) return; n++; if (epley(t) >= v * 0.97) hit = n; }); return { id, n, hit }; }).filter((q) => q.n);
  if (!list.length) return { lock: 'after' };
  const got = list.filter((q) => q.hit);
  return { days: g.d, back: str[g.i].date, list, avg: got.length ? mean(got.map((q) => q.hit)) : null, open: list.length - got.length };
}
// Welche Statistiken sind frei? Die großen bekommen beim ersten Mal eine Nachricht.
const STAT_BIG = ['kurve', 'rank', 'zeit', 'comeback'];
function statsUnlocked(S) {
  const k = kurven(S, {}).length, z = strongTime(S), c = comeback(S);
  return { kurve: k >= 1, rank: k >= 3, saetze: weekSetsOpen(S) === 0, zeit: !z.lock && !z.same, comeback: !c.lock };
}
