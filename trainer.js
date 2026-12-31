// ---- Trainer-Modus, zum Einschalten im Profil. Er richtet sich nach dem, was du wirklich trainiert hast, und passt an:
// 1. Doppelte Progression: erst Wiederholungen bis zum Ziel, dann Gewicht drauf (das macht target() schon).
// 2. Stillstand: drei Trainings einer Übung ohne höhere geschätzte Maximalkraft (Epley) → einmal etwa 10 % leichter, dann neu aufbauen.
// 3. Leichte Woche: nach fünf normalen Wochen eine Woche mit etwa halben Sätzen bei gleichem Gewicht
//    (Bell u. a. 2023: weniger Volumen, Gewicht halten, damit sich Gelenke und Nerven erholen).
// 4. Sätze pro Muskel: Muskeln aus dem Plan unter 10 Sätzen in der Vorwoche bekommen einen Satz mehr (Schoenfeld 2017: 10 bis 20 pro Woche).
// 5. Erholung: liegt später ein Wert von Whoop vor (S.recovery: Liste mit { date, score }) und ist er rot (unter 34 %), kommt kein Gewicht drauf.
// 6. Reserve: Waren beim letzten Mal in allen Sätzen noch 3 Wiederholungen drin, geht es zwei Stufen hoch statt einer (Zourdos u. a. 2016).
// 7. Eigene Ziele: Liegst du hinter dem Plan, bekommt die Übung einen Satz mehr.
// Ohne Einschalten ändert sich nichts.
const TR_STALL = 3, TR_CYCLE = 6, TR_RED = 34, TR_MINSETS = 10;
const trOn = (S) => !!S.settings?.trainer;
const trRecovery = (S, date) => num((S.recovery || []).find((x) => x.date === date)?.score);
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
  if (t.mode === 'up' && topW > 0) {
    const l = t.lastSets, easy = l.length > 1 && l.every((q) => q.rir != null && q.rir >= 3), w = topW + inc * 2;
    if (easy && w <= topW * 1.1) { const sets = t.sets.map((q) => (q.w === t.top.w ? { ...q, w } : q)); return { ...t, sets, top: topOf(sets) }; }
  }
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
  let added = 0;
  goalsOpen(S).forEach(({ g, s: z }) => { if (added || z.st !== 'hinten') return; const e = s.entries.find((q) => q.ex === g.ex); if (e) { e.n = (e.n || 3) + 1; e.trPlus = true; added++; } });
  const last = stats(S, period('week', -1, s.date)).muscles, need = planAreas(S).filter((a) => (last[a] || 0) < TR_MINSETS);
  need.forEach((a) => { if (added >= 2) return; const e = s.entries.find((q) => !q.trPlus && !q.opt && getEx(S, q.ex).prim.some((m) => areaOf(m) === a)); if (e) { e.n = (e.n || 3) + 1; e.trPlus = true; added++; } });
  return s;
}
// Übersicht: Was der Trainer gerade sieht und macht
function trReport(S) {
  const out = [], areas = planAreas(S), wk = stats(S, period('week', -1)).muscles, had = stats(S, period('week', -1)).count > 0;
  const c = S.trainerSince ? Math.floor(daysBetween(period('week', 0, S.trainerSince).from, period('week', 0).from) / 7) % TR_CYCLE : 0, toLight = TR_CYCLE - 1 - c;
  out.push(trDeload(S) ? ['Leichte Woche', 'Diese Woche halbe Sätze bei gleichem Gewicht. Gelenke und Nerven erholen sich, danach geht es wieder hoch.'] : ['Leichte Woche', `In ${toLight} ${toLight === 1 ? 'Woche' : 'Wochen'}. Bis dahin steigerst du dich normal.`]);
  const low = had ? areas.filter((a) => (wk[a] || 0) < TR_MINSETS).sort((a, b) => (wk[a] || 0) - (wk[b] || 0)) : [], hi = had ? areas.filter((a) => (wk[a] || 0) > 20) : [];
  if (!had) out.push(['Sätze pro Muskel', 'Aus der letzten Woche gibt es noch keine Trainings. Sobald eine Woche voll ist, gleicht der Trainer schwache Muskeln aus.']);
  else if (low.length) out.push(['Sätze pro Muskel', `Letzte Woche unter ${TR_MINSETS} Sätzen: ${low.slice(0, 4).map((a) => `${AREAS[a][0]} (${fmt(wk[a] || 0, 1)})`).join(', ')}. Dafür gibt es in deinen Trainings bis zu zwei Sätze mehr.`]);
  else out.push(['Sätze pro Muskel', `Letzte Woche hatte jeder Muskel aus deinem Plan mindestens ${TR_MINSETS} Sätze. So bleibt es.`]);
  if (hi.length) out.push(['Viel Volumen', `Letzte Woche über 20 Sätze: ${hi.map((a) => AREAS[a][0]).join(', ')}. Mehr bringt meist nur noch wenig.`]);
  const ids = [...new Set((plan(S)?.days || []).flatMap((d) => d.items.map((i) => i.ex)))], st = ids.filter((id) => trStalled(S, id));
  if (st.length) out.push(['Stillstand', `${st.slice(0, 3).map((id) => getEx(S, id).name).join(', ')}: drei Trainings ohne Fortschritt. Beim nächsten Mal etwa 10\u00a0% leichter, dann baust du neu auf.`]);
  return out;
}
