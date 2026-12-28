// Reine Rechenlogik ohne Oberfläche. Wird von test.js geprüft.
const SCHEMA = 1;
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
    profile: { name: '' }, settings: { timer: false, timerSec: 120 },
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
  for (const [id, e] of Object.entries(s.custom)) {
    s.custom[id] = { ...e, id, name: String(e.name || 'Übung'), eq: EQUIP[e.eq] ? e.eq : 'ma', prim: (Array.isArray(e.prim) ? e.prim : []).filter((m) => GROUPS[m]), sec: (Array.isArray(e.sec) ? e.sec : []).filter((m) => GROUPS[m]), perSide: !!e.perSide, inc: num(e.inc) || 2.5 };
  }
  s.plans.forEach((p) => { p.perWeek = num(p.perWeek) >= 1 ? Math.min(7, Math.round(num(p.perWeek))) : null; p.days = arr(p.days); p.days.forEach((d) => { d.items = arr(d.items); }); });
  const fixSession = (x) => {
    x.entries = arr(x.entries); x.cardio = arr(x.cardio);
    x.entries.forEach((e) => { e.sets = arr(e.sets).map((t) => ({ ...t, w: num(t.w), r: num(t.r), warm: !!t.warm, done: !!t.done })); });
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
  const base = S.custom[id] || LIB[id] || { id, name: 'Gelöschte Übung', eq: 'ma', prim: [], sec: [], perSide: false, inc: 2.5 };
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
function muscleSets(S, list) {
  const m = {};
  list.forEach((x) => x.entries.forEach((e) => { const n = workSets(e).length, ex = getEx(S, e.ex); ex.prim.forEach((k) => (m[k] = (m[k] || 0) + n)); ex.sec.forEach((k) => (m[k] = (m[k] || 0) + n / 2)); }));
  return m;
}
function stats(S, p) {
  const list = sorted(S).filter((x) => x.date >= p.from && x.date <= p.to), str = list.filter(isStrength);
  return {
    list, count: str.length, minutes: str.reduce((a, x) => a + (x.minutes || 0), 0), volume: str.reduce((a, x) => a + volume(S, x), 0),
    sets: str.reduce((a, x) => a + x.entries.reduce((b, e) => b + workSets(e).length, 0), 0),
    cardio: list.reduce((a, x) => a + x.cardio.reduce((b, c) => b + (c.min || 0), 0), 0), km: list.reduce((a, x) => a + x.cardio.reduce((b, c) => b + (c.km || 0), 0), 0),
    muscles: muscleSets(S, str), records: records(S).filter((r) => r.date >= p.from && r.date <= p.to)
  };
}
// Übungen, die seit drei Trainings nicht vorankommen
function stagnant(S, from, to) {
  const ids = [...new Set(S.sessions.filter((x) => x.date >= from && x.date <= to).flatMap((x) => x.entries.map((e) => e.ex)))];
  return ids.filter((id) => { const h = history(S, id).filter((x) => x.session.date <= to); if (h.length < 4) return false; const l3 = h.slice(-3).map((x) => x.top), b = topOf(h.slice(0, -3).map((x) => x.top)); return !l3.some((t) => better(t, b)); });
}
const planMuscles = (S) => [...new Set((plan(S)?.days || []).flatMap((d) => d.items.flatMap((i) => getEx(S, i.ex).prim)))];

// ---- Trophäen: werden immer aus den Daten berechnet, nie einzeln gespeichert
function trophies(S) {
  const str = sorted(S).filter(isStrength), st = streak(S), out = [];
  const add = (group, id, name, have, need, date, unit) => out.push({ group, id, name, have, need, date: date || null, unit });
  [[4, '4 Wochen in Folge'], [12, '12 Wochen in Folge'], [26, 'Ein halbes Jahr in Folge'], [52, 'Ein ganzes Jahr in Folge']]
    .forEach(([n, t]) => add('serie', 's' + n, t, Math.min(st.n, n), n, st.reached[n] && addDays(st.reached[n], 6) > today() ? today() : st.reached[n] && addDays(st.reached[n], 6), 'Wochen'));
  [1, 10, 25, 50, 100, 250, 500].forEach((n) => add('fleiss', 't' + n, n === 1 ? 'Erstes Training' : n + ' Trainings', Math.min(str.length, n), n, str[n - 1]?.date, 'Trainings'));
  let v = 0; const cum = str.map((x) => ({ date: x.date, v: (v += volume(S, x)) }));
  [[1e4, '10 Tonnen bewegt'], [1e5, '100 Tonnen bewegt'], [5e5, '500 Tonnen bewegt'], [1e6, 'Eine Million Kilo bewegt']]
    .forEach(([n, t]) => add('fleiss', 'v' + n, t, Math.min(v, n), n, cum.find((c) => c.v >= n)?.date, 'kg'));
  for (const id of [...new Set(str.flatMap((x) => x.entries.map((e) => e.ex)))]) {
    const pts = history(S, id).map((h) => ({ date: h.session.date, t: topOf(h.sets, MIN_REPS) })).filter((p) => p.t); if (!pts.length) continue;
    const useReps = !pts[0].t.w, val = (p) => (useReps ? p.t.r : p.t.w), base = val(pts[0]); let max = 0;
    const seq = pts.map((p) => ({ date: p.date, pct: (max = Math.max(max, (val(p) / base - 1) * 100)) }));
    [10, 25, 50, 100].forEach((n) => add('kraft', `k${n}_${id}`, `+${n} % ${getEx(S, id).name}`, Math.min(max, n), n, seq.find((q) => q.pct >= n - 1e-9)?.date, '%'));
  }
  S.goals.forEach((g) => { const hit = history(S, g.ex).find((h) => h.sets.some((s) => (s.w || 0) >= g.w && s.r >= g.r)); const b = bestSet(S, g.ex); add('ziel', 'g' + g.id, `${getEx(S, g.ex).name}: ${g.w ? fmt(g.w) + ' kg × ' : ''}${g.r}`, Math.min(g.w ? b?.w || 0 : b?.r || 0, g.w || g.r), g.w || g.r, hit?.session.date, g.w ? 'kg' : 'Wdh.'); });
  return out;
}

// ---- Training starten und abschließen
function newSession(S, d, date) {
  const s = { id: uid(), date: date || today(), start: date ? +day(date) : +NOW(), end: null, minutes: null, dayId: d?.id || null, name: d?.name || 'Freies Training', entries: [], cardio: [], whoop: null };
  (d?.items || []).forEach((i) => s.entries.push(newEntry(S, i.ex, i.sets, i.reps, i.ss)));
  if (d?.cardio) s.cardio.push({ type: d.cardio.type, min: null, km: null, goal: d.cardio.min });
  return s;
}
const newEntry = (S, ex, n = 3, reps = 10, ss = false) => ({ ex, n, reps, ss: !!ss, pain: false, sets: Array.from({ length: n }, () => ({ w: null, r: null, warm: false, done: false })) });
function closeSession(S, s) {
  s.entries.forEach((e) => { e.sets = e.sets.filter((x) => x.done && x.r > 0); });
  s.entries = s.entries.filter((e) => e.sets.length); s.cardio = s.cardio.filter((c) => c.min > 0);
  return s.entries.length || s.cardio.length ? s : null;
}
