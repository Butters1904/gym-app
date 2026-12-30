// ---- Level mit EP: 100 Level, sechs Ränge. Dranbleiben zählt am meisten, Rekorde und Trophäen bringen etwas dazu.
// Wer nur regelmäßig geht, braucht etwa drei Jahre bis Level 100, wer dazu stark ist eher anderthalb.
const RANKS = [[1, 'Lauch'], [10, 'Anfänger'], [25, 'Disco-Pumper'], [40, 'Ronnie Coleman'], [60, 'Mini-Arnold'], [80, 'Markus Rühl']];
const LV_MAX = 100, LV_A = 187.4, LV_B = 12.595;
const epFor = (lv) => Math.round(LV_A * (lv - 1) + LV_B * (lv - 1) ** 2); // EP, die man für dieses Level insgesamt braucht
const lvOf = (ep) => { let l = 1; while (l < LV_MAX && ep >= epFor(l + 1)) l++; return l; };
const rankOf = (lv) => { let i = 0; RANKS.forEach(([m], k) => { if (lv >= m) i = k; }); return i; };
const stageOf = (lv) => { const r = rankOf(lv), a = RANKS[r][0], b = (RANKS[r + 1]?.[0] ?? LV_MAX + 1) - 1; return Math.min(3, 1 + Math.floor(((lv - a) / (b - a + 1)) * 3)); };
const TROPHY_EP = { 1: 200, 2: 500, 3: 1000, 4: 2500 }, ULTRA_EP = 5000, STRONG = ['marke', 'kraft', 'legende'], STRONG_X = 2.5; // Kraft-Trophäen zählen mehr: Stärke wird belohnt
// Ab NEU zählt Dranbleiben mehr als Rekorde: weniger für Rekorde und Kraft-Trophäen, mehr für Wochen in Folge, dazu ein Bonus alle 4 Wochen.
// Was davor war, bleibt wie es war, damit niemand Level verliert.
const NEU = '2026-12-30', SERIE_EP = 300;
const EP = { recordNeu: 25, recordMax: 2, training: 100, cardioOnly: 50, record: 50, weekGoal: 150, decay: 250, grace: 14 };
// Doppel-EP: das erste Wochenende im Monat (erster Samstag und der Sonntag danach)
function doubleDay(d) { const x = day(d), wd = x.getDay(); if (wd !== 6 && wd !== 0) return false; const sat = new Date(x); if (wd === 0) sat.setDate(sat.getDate() - 1); return sat.getMonth() === x.getMonth() ? sat.getDate() <= 7 : false; }
function nextDouble(from) { for (let i = 0; i < 40; i++) { const d = addDays(from, i); if (doubleDay(d)) return d; } return null; }
const pausedDay = (S, d) => S.pauses.some((p) => p.from <= d && (p.to || today()) >= d);
let LVC = { k: null, v: null };
// Alles wird aus den Daten berechnet, also zählen alte Trainings und Trophäen sofort mit. skip lässt ein Training weg (für „vorher“).
function level(S, skip) {
  const key = `${S.sessions.length}|${S.sessions[S.sessions.length - 1]?.id}|${S.pauses.length}|${S.weights.length}|${today()}|${skip || ''}`;
  if (!skip && LVC.k === key) return LVC.v;
  const list = sorted(S).filter((x) => x.id !== skip), S2 = skip ? { ...S, sessions: S.sessions.filter((x) => x.id !== skip) } : S;
  const ev = {}; const at = (d) => (ev[d] ??= []);
  // Wochenziel und Serie pro Woche
  const per = {}; list.filter(isStrength).forEach((x) => { const w = weekStart(x.date); per[w] = (per[w] || 0) + 1; });
  const weeks = Object.keys(per).sort(), first = list[0]?.date, streakAt = {};
  if (first) { let n = 0; for (let w = weekStart(first); w <= weekStart(today()); w = addDays(w, 7)) { streakAt[w] = n; const g = goalFor(S2, w); if (g && (per[w] || 0) >= g) n++; else if (w !== weekStart(today()) && !pausedIn(S2, w, addDays(w, 6))) n = 0; } }
  const cnt = {};
  list.forEach((x) => {
    const w = weekStart(x.date), dbl = doubleDay(x.date) ? 2 : 1, cm = x.cardio.reduce((q, c) => q + (c.min || 0), 0);
    if (isStrength(x)) {
      const mult = (1 + Math.min(x.date >= NEU ? 1 : 0.5, 0.1 * (streakAt[w] || 0))) * (cm >= 15 ? 1.5 : 1) * dbl;
      at(x.date).push({ ep: Math.round(EP.training * mult), why: 'Training', id: x.id });
      cnt[w] = (cnt[w] || 0) + 1; const g = goalFor(S2, w); if (g && cnt[w] === g) { at(x.date).push({ ep: EP.weekGoal, why: 'Wochenziel' }); const n = (streakAt[w] || 0) + 1; if (x.date >= NEU && n % 4 === 0) at(x.date).push({ ep: SERIE_EP, why: `${n} Wochen in Folge` }); }
    } else if (cm >= 15) at(x.date).push({ ep: EP.cardioOnly * dbl, why: 'Cardio', id: x.id });
  });
  const recBy = {}; records(S2).forEach((r) => { recBy[r.session] = (recBy[r.session] || 0) + 1; const neu = r.date >= NEU; if (recBy[r.session] <= (neu ? EP.recordMax : 4)) at(r.date).push({ ep: (neu ? EP.recordNeu : EP.record) * (doubleDay(r.date) ? 2 : 1), why: 'Rekord' }); });
  trophies(S2).filter((t) => t.date).forEach((t) => at(t.date).push({ ep: Math.round((t.ultra ? ULTRA_EP : TROPHY_EP[t.stufe] || 200) * (STRONG.includes(t.group) && t.date < NEU ? STRONG_X : 1)), why: 'Trophäe', t: t.id }));
  // Durchgehen, Tag für Tag mit Ereignissen. Dazwischen: Schonfrist, dann Abstieg, höchstens bis zum Anfang des Rangs davor.
  let ep = 0, last = null, rank = 0, upAt = first || today(), lost = 0;
  const decay = (d) => { if (!last) return; let off = 0; for (let x = addDays(last, 1); x < d; x = addDays(x, 1)) if (!pausedDay(S2, x)) off++;
    const weeksOff = Math.floor((off - EP.grace) / 7); if (weeksOff <= 0) return; const r = rankOf(lvOf(ep)), floor = epFor(RANKS[Math.max(0, r - 1)][0]), nEp = Math.max(Math.min(ep, floor), ep - weeksOff * EP.decay); lost += ep - nEp; ep = nEp; };
  Object.keys(ev).sort().forEach((d) => { const train = ev[d].some((e) => e.id); if (train) { decay(d); last = d; } ev[d].forEach((e) => (ep += e.ep)); const r = rankOf(lvOf(ep)); if (r > rank) upAt = d; rank = r; });
  const before = ep; decay(addDays(today(), 1)); const losingNow = before - ep;
  let off = 0; if (last) for (let x = addDays(last, 1); x <= today(); x = addDays(x, 1)) if (!pausedDay(S2, x)) off++;
  const lv = lvOf(ep), r = rankOf(lv), nx = lv < LV_MAX ? epFor(lv + 1) : epFor(LV_MAX), cur = epFor(lv);
  const v = { ep, lv, i: r, rank: r, name: RANKS[r][1], stage: stageOf(lv), nextName: RANKS[r + 1]?.[1] || null, nextRankLv: RANKS[r + 1]?.[0] || null,
    toNext: lv < LV_MAX ? nx - ep : 0, pct: lv < LV_MAX ? (ep - cur) / (nx - cur) : 1, upAt, off, losing: losingNow, lost, warn: off >= 10 && off < EP.grace + 7 ? EP.grace + 7 - off : 0, events: ev };
  if (!skip) LVC = { k: key, v };
  return v;
}
// Freischaltbare Rahmen fürs Profilbild. Standard ist schlicht, man wählt selbst.
const FRAMES = [
  ['schlicht', 'Schlicht', () => true, ''],
  ['feuer', 'Feuer', (L) => L.lv >= 25, 'ab Level 25'],
  ['gold', 'Gold', (L, T) => T.some((t) => t.date && t.stufe >= 3), 'mit einer Gold-Trophäe'],
  ['platin', 'Platin', (L, T) => T.some((t) => t.date && t.stufe >= 4), 'mit einer Platin-Trophäe'],
  ['blut', 'Blutrot', (L) => L.lv >= 50, 'ab Level 50'],
  ['nebel', 'Lila Nebel', (L) => L.lv >= 70, 'ab Level 70'],
  ['inferno', 'Inferno', (L) => L.lv >= 90, 'ab Level 90'],
  ['diamant', 'Diamant', (L) => L.lv >= 100, 'bei Level 100']
];
