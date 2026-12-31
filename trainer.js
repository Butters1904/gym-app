// ---- Trainer-Modus, zum Einschalten im Profil. Er richtet sich nach dem, was du wirklich trainiert hast, und passt an:
// 1. Doppelte Progression: erst Wiederholungen bis zum Ziel, dann Gewicht drauf (das macht target() schon).
// 2. Stillstand: drei Trainings einer Übung ohne höhere geschätzte Maximalkraft (Epley) → einmal etwa 10 % leichter, dann neu aufbauen.
// 3. Leichte Woche: nach fünf normalen Wochen eine Woche mit etwa halben Sätzen bei gleichem Gewicht
//    (Bell u. a. 2023: weniger Volumen, Gewicht halten, damit sich Gelenke und Nerven erholen).
// 4. Sätze pro Muskel: Muskeln aus dem Plan unter 10 Sätzen in der Vorwoche bekommen einen Satz mehr (Schoenfeld 2017: 10 bis 20 pro Woche).
// 5. Erholung: liegt später ein Wert von Whoop vor (S.recovery = { date, score }) und ist er rot (unter 34 %), kommt kein Gewicht drauf.
// Ohne Einschalten ändert sich nichts.
const TR_STALL = 3, TR_CYCLE = 6, TR_RED = 34, TR_MINSETS = 10;
const trOn = (S) => !!S.settings?.trainer;
const trRecovery = (S, date) => (S.recovery && S.recovery.date === date && typeof S.recovery.score === 'number' ? S.recovery.score : null);
function trDeload(S, date = today()) {
  if (!trOn(S) || !S.trainerSince) return false;
  const wk = Math.floor(daysBetween(period('week', 0, S.trainerSince).from, period('week', 0, date).from) / 7);
  return wk > 0 && wk % TR_CYCLE === TR_CYCLE - 1;
}
function trStalled(S, exId, vor) {
  const ex = getEx(S, exId); if (!ex || ex.zeit) return false;
  const since = S.trReset?.[exId], h = history(S, exId, vor).filter((x) => !since || x.session.date > since);
  if (h.length < TR_STALL + 1 || !(h[h.length - 1].top.w > 0)) return false;
  const e1 = (x) => epley(x.top), best = Math.max(...h.slice(0, -TR_STALL).map(e1));
  return Math.max(...h.slice(-TR_STALL).map(e1)) <= best;
}
const targetBase = target;
target = function (S, exId, reps, nSets, vor) {
  const t = targetBase(S, exId, reps, nSets, vor);
  if (!trOn(S) || t.mode === 'first' || t.mode === 'back') return t;
  const ex = getEx(S, exId), date = vor?.date || today(), topW = t.last?.w || 0, inc = ex.inc || 2.5;
  const reset = S.trReset?.[exId] === date || (!vor && trStalled(S, exId));
  if (reset && topW > 0) { const w = Math.max(inc, Math.round((topW * 0.9) / inc) * inc); const sets = t.sets.map(() => ({ w, r: reps || 10 })); return { ...t, mode: 'reset', sets, top: topOf(sets) }; }
  if (trDeload(S, date)) { const n = Math.max(2, Math.ceil((nSets || 3) / 2)); const sets = Array.from({ length: n }, () => ({ w: topW, r: t.last?.r || reps || 10 })); return { ...t, mode: 'deload', sets, top: topOf(sets) }; }
  const rec = trRecovery(S, date);
  if (rec !== null && rec < TR_RED && t.mode === 'up') { const sets = t.lastSets.slice(0, t.sets.length).map((s) => ({ w: s.w, r: s.r })); while (sets.length < t.sets.length) sets.push({ ...sets[sets.length - 1] }); return { ...t, mode: 'hold', sets, top: topOf(sets) }; }
  return t;
};
// Beim Start eines Trainings: Stillstand merken, leichte Woche und fehlende Sätze in die Einträge schreiben.
function trPrepare(S, s) {
  if (!trOn(S) || !s) return s;
  S.trReset ??= {};
  s.entries.forEach((e) => { if (trStalled(S, e.ex, s)) S.trReset[e.ex] = s.date; });
  if (trDeload(S, s.date)) { s.trDeload = true; s.entries.forEach((e) => { e.n = Math.max(2, Math.ceil((e.n || 3) / 2)); }); return s; }
  const last = stats(S, period('week', -1, s.date)).muscles, need = planAreas(S).filter((a) => (last[a] || 0) < TR_MINSETS);
  let added = 0;
  need.forEach((a) => { if (added >= 2) return; const e = s.entries.find((q) => !q.trPlus && !q.opt && getEx(S, q.ex).prim.some((m) => areaOf(m) === a)); if (e) { e.n = (e.n || 3) + 1; e.trPlus = true; added++; } });
  return s;
}
