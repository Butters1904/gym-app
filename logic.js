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
    profile: { name: '' }, settings: { timer: false, timerSec: 120, reserve: false },
    custom: {}, meta: {}, plans: [], planId: null, goalLog: [],
    sessions: [], active: null, pauses: [], weights: [], goals: [], seen: {}, nextDayId: null, lastBackup: null, firstUse: today(),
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
  s.custom = obj(s.custom); s.meta = obj(s.meta); s.seen = obj(s.seen);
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
  return m && m.inc ? { ...base, inc: m.inc } : base;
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
    if (ex.eq === 'kg' && topW === 0) return { w: 0, r: s.r + 1 };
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
const entryVolume = (S, e) => workSets(e).reduce((a, s) => a + (s.w || 0) * s.r, 0) * (getEx(S, e.ex).perSide ? 2 : 1);
const volume = (S, x) => x.entries.reduce((a, e) => a + entryVolume(S, e), 0);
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
// ---- Pausen: Jeder Haken merkt sich die Uhrzeit (set.t). Pause = Zeit zwischen zwei Haken minus geschätzte Satzdauer.
const REP_SEC = 3;
// Schwere Übung für mehrere Muskeln oder Isolationsübung?
function heavy(ex) {
  const a = new Set(Object.entries(hits([ex])).filter((h) => h[1] > 1).map((h) => areaOf(h[0]))), p = areaOf(ex.prim[0]);
  return a.size >= 3 || (a.size === 2 && (['ruecken', 'quads', 'po', 'beinbeuger'].includes(p) || (p === 'schultern' && a.has('trizeps'))));
}
const REST = { true: { min: 120, max: 300 }, false: { min: 90, max: 240 } };
function restBefore(entry, set) {
  if (!set.t || set.warm) return null;
  const prev = entry.sets.filter((s) => s !== set && s.done && s.t && s.t <= set.t).sort((a, b) => b.t - a.t)[0]; if (!prev || prev.warm) return null;
  const sec = Math.round((set.t - prev.t) / 1000 - REP_SEC * (set.r || 0));
  return sec >= 10 && sec <= 900 ? sec : null; // kürzer: nur nachgehakt, länger: vergessen
}
function rests(S, list) {
  const out = [];
  list.forEach((x) => x.entries.forEach((e, i) => { if (e.ss || x.entries[i - 1]?.ss) return; const h = heavy(getEx(S, e.ex)); e.sets.forEach((s) => { const sec = s.done && restBefore(e, s); if (sec) out.push({ sec, heavy: h, date: x.date, ex: e.ex }); }); }));
  return out;
}
const mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
// Übungen, die seit drei Trainings nicht vorankommen
function stagnant(S, from, to) {
  const ids = [...new Set(S.sessions.filter((x) => x.date >= from && x.date <= to).flatMap((x) => x.entries.map((e) => e.ex)))];
  return ids.filter((id) => { const h = history(S, id).filter((x) => x.session.date <= to); if (h.length < 4) return false; const l3 = h.slice(-3).map((x) => x.top), b = topOf(h.slice(0, -3).map((x) => x.top)); return !l3.some((t) => better(t, b)); });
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

// ---- Trophäen: werden immer aus den Daten berechnet, nie einzeln gespeichert
// stufe: 1 Bronze, 2 Silber, 3 Gold, 4 Platin (0 = eigenes Ziel). sterne: wie selten innerhalb der Stufe, 1 bis 3
const TIERS = ['Eigenes Ziel', 'Bronze', 'Silber', 'Gold', 'Platin'], RARE = ['', 'normal', 'selten', 'sehr selten'];
const T_SERIE = [[2, 1, 1, 'Angezündet', 'match'], [4, 1, 3, 'Ein Monat Feuer', 'flame'], [8, 2, 1, 'Lagerfeuer', 'camp'], [12, 2, 3, 'Fackelträger', 'torch'], [26, 3, 1, 'Vulkan', 'volcano'], [52, 3, 3, 'Ein Jahr Sonne', 'sun']];
const T_COUNT = [[1, 1, 1, 'Erster Schritt', 'shoe'], [10, 1, 2, 'Kein Zufall mehr', 'gym'], [25, 1, 3, 'Stammgast', 'cal'], [50, 2, 1, 'Fünfzig', 'bar'], [100, 2, 3, 'Hundert', 'shield'], [250, 3, 2, 'Festung', 'castle'], [500, 3, 3, 'Das Gym bist du', 'crown']];
const T_VOL = [[1e4, 1, 1, '10 Tonnen', 'bell'], [1e5, 1, 3, '100 Tonnen', 'truck'], [5e5, 2, 3, '500 Tonnen', 'stack'], [1e6, 3, 2, 'Eine Million Kilo', 'peak']];
const T_HOURS = [[10, 1, 1, '10 Stunden', 'clock'], [50, 2, 1, '50 Stunden', 'glass'], [100, 2, 3, '100 Stunden', 'watch'], [250, 3, 2, '250 Stunden', 'inf']];
const T_CARDIO = [[2, 1, 1, 'Puls gefunden', 'heart'], [10, 2, 1, 'Treppen ohne Ende', 'stairs'], [50, 3, 1, 'Einmal um die Welt', 'globe']];
const T_REC = [[1, 1, 1, 'Erster Rekord', 'up'], [10, 1, 2, 'Rakete', 'rocket'], [50, 2, 2, 'Stern', 'star'], [100, 3, 1, 'Diamant', 'gem']];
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
  T_CARDIO.forEach(([n, a, b, t, i]) => add('fleiss', 'c' + n, a, b, t, `${n} Stunden Cardio insgesamt`, i, Math.floor(last(car) * 10) / 10, n, at(car, n), 'Stunden'));
  T_REC.forEach(([n, a, b, t, i]) => add('kraft', 'r' + n, a, b, t, n === 1 ? 'Dein erster echter Rekord' : `${n} Rekorde`, i, recs.length, n, recs[n - 1]?.date, 'Rekorde'));
  const doubled = [];
  for (const id of [...new Set(str.flatMap((x) => x.entries.map((e) => e.ex)))]) {
    const pts = history(S, id).map((h) => ({ date: h.session.date, t: topOf(h.sets, MIN_REPS) })).filter((p) => p.t); if (!pts.length) continue;
    const useReps = !pts[0].t.w, val = (p) => (useReps ? p.t.r : p.t.w), base = val(pts[0]); let max = 0;
    const seq = pts.map((p) => ({ date: p.date, pct: (max = Math.max(max, (val(p) / base - 1) * 100)) }));
    T_PCT.forEach(([n, a, b]) => { const d = seq.find((q) => q.pct >= n - 1e-9)?.date; if (n === 100 && d) doubled.push(d); add('kraft', `k${n}_${id}`, a, b, `${getEx(S, id).name} +${n}\u00a0%`, `${n} % mehr als bei deinem ersten Eintrag`, 'muskel', max, n, d, '%', id); });
  }
  const first = (f) => str.find(f)?.date, hour = (x) => new Date(x.start).getHours(), rs = {}; recs.forEach((r) => (rs[r.session] = (rs[r.session] || 0) + 1));
  const weeks = {}; str.forEach((x) => (weeks[weekStart(x.date)] ??= []).push(x));
  const round = Object.values(weeks).map((l) => ({ l, m: areaSets(S, l) })).find((w) => Object.keys(AREAS).every((g) => w.m[g] > 0));
  [['frueh', 1, 2, 'Frühaufsteher', 'Ein Training vor 8 Uhr gestartet', 'rise', first((x) => hour(x) < 8 && hour(x) >= 4)],
    ['spaet', 1, 2, 'Nachteule', 'Ein Training nach 21 Uhr gestartet', 'moon', first((x) => hour(x) >= 21)],
    ['doppel', 1, 3, 'Doppelschicht', 'Kraft und mindestens 20 Minuten Cardio in einem Training', 'rings', first((x) => x.cardio.reduce((q, c) => q + (c.min || 0), 0) >= 20)],
    ['zurueck', 1, 3, 'Wieder da', 'Nach einer Krankheitspause zurückgekommen', 'love', first((x) => S.pauses.some((p) => p.to && p.to <= x.date && p.from < p.to))],
    ['rundum', 2, 1, 'Rundum', 'In einer Woche alle Bereiche trainiert, von Brust bis Waden', 'body', round?.l[round.l.length - 1].date],
    ['drei', 2, 2, 'Blitzschlag', 'Drei Rekorde in einem Training', 'bolt', first((x) => rs[x.id] >= 3)],
    ['lang', 2, 2, 'Marathon', 'Mindestens zwei Stunden trainiert', 'flag', first((x) => x.minutes >= 120)],
    ['neujahr', 3, 1, 'Guter Vorsatz', 'Am 1. Januar trainiert', 'spark', first((x) => x.date.slice(5) === '01-01')]
  ].forEach(([id, a, b, t, d, i, date]) => add('moment', 'm_' + id, a, b, t, d, i, date ? 1 : 0, 1, date, ''));
  // Platin: alles andere der Sorte geholt
  const plat = (g, b, name, icon) => { const l = out.filter((x) => x.group === g), done = l.filter((x) => x.date); add(g, 'p_' + g, 4, b, name, 'Alle anderen Trophäen dieser Sorte geholt', icon, done.length, l.length, done.length === l.length ? done.map((x) => x.date).sort().pop() : null, 'Trophäen'); };
  plat('serie', 2, 'Ewiges Feuer', 'eflame'); plat('fleiss', 3, 'Unaufhaltsam', 'laurel'); plat('moment', 1, 'Alles erlebt', 'cup');
  add('kraft', 'p_kraft', 4, 2, 'Doppelte Kraft', 'Fünf Übungen verdoppelt', 'arm', doubled.length, 5, doubled.sort()[4], 'Übungen');
  S.goals.forEach((g) => { const hit = history(S, g.ex).find((h) => h.sets.some((s) => (s.w || 0) >= g.w && s.r >= g.r)), b = bestSet(S, g.ex); add('ziel', 'g' + g.id, 0, 0, `${getEx(S, g.ex).name}: ${g.w ? fmt(g.w) + '\u00a0kg\u00a0×\u00a0' : ''}${g.r}`, 'Dein eigenes Ziel', 'aim', g.w ? b?.w || 0 : b?.r || 0, g.w || g.r, hit?.session.date, g.w ? 'kg' : 'Wdh.'); });
  return out;
}

// ---- Training starten und abschließen
function newSession(S, d, date) {
  const s = { id: uid(), date: date || today(), start: date ? +day(date) : +NOW(), end: null, minutes: null, dayId: d?.id || null, name: d?.name || 'Freies Training', entries: [], cardio: [], whoop: null };
  (d?.items || []).forEach((i) => s.entries.push(newEntry(S, i.ex, i.sets, i.reps, i.ss)));
  const plus = !date && S.plusCardio?.date === s.date ? S.plusCardio : null;
  if (plus) s.cardio.push({ type: plus.type, min: null, km: null, goal: plus.min });
  if (d?.cardio) s.cardio.push({ type: d.cardio.type, min: null, km: null, goal: d.cardio.min });
  return s;
}
const newEntry = (S, ex, n = 3, reps = 10, ss = false) => ({ ex, n, reps, ss: !!ss, pain: false, sets: Array.from({ length: n }, () => ({ w: null, r: null, warm: false, done: false })) });
function closeSession(S, s) {
  s.entries.forEach((e) => { e.sets = e.sets.filter((x) => x.done && x.r > 0); });
  s.entries = s.entries.filter((e) => e.sets.length); s.cardio = s.cardio.filter((c) => c.min > 0);
  return s.entries.length || s.cardio.length ? s : null;
}
