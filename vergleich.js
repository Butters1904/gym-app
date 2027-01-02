// ---- Du im Vergleich: echte Statistiken aus Deutschland und der Welt, nie andere App-Nutzer.
// Jede Zahl hat eine Quelle (VQ). Zwischen zwei Tabellenwerten wird gerade verbunden, außerhalb der Tabelle wird nichts erfunden.
const VQ = {
  cooper: 'Bankdrücken, eine Wiederholung, geteilt durchs Körpergewicht. Gemessen vom Cooper Institute (USA, 2013) bei Leuten, die zum Gesundheitscheck kamen, an einer Maschine. Dein Wert ist aus deinem besten Satz hochgerechnet.',
  ipf: 'Aus 809.986 Wettkampfstarts im Kraftdreikampf mit Dopingtests (van den Hoek u. a., 2024). Das sind trainierte Wettkämpfer, keine Durchschnittsmenschen. Dein Wert ist aus deinem besten Satz hochgerechnet und durch dein Körpergewicht geteilt.',
  push: 'Liegestütze in einer Minute, Tabelle vom Cooper Institute (2013). Männer: Teilnehmer eines Gesundheitsprogramms. Frauen: Soldatinnen der US-Armee.',
  rki: 'Robert Koch-Institut, Befragung GEDA 2014/2015: Anteil der Erwachsenen in Deutschland, die mindestens zweimal pro Woche ihre Muskeln trainieren.',
  rkiE: 'Robert Koch-Institut, Befragung GEDA 2014/2015: Anteil der Erwachsenen in Deutschland mit mindestens 2,5 Stunden Ausdauer pro Woche.',
  rkiB: 'Robert Koch-Institut, Befragung GEDA 2014/2015: Anteil der Erwachsenen in Deutschland mit mindestens 2,5 Stunden Ausdauer und zweimal Muskeltraining pro Woche.',
  dkv: 'DKV-Report 2023: Anteil der Erwachsenen in Deutschland, die nach eigener Angabe die Empfehlung fürs Muskeltraining erreichen.',
  eu: 'Bennie u. a., 2020: Befragung von 280.605 Erwachsenen in 28 Ländern Europas, Krafttraining an mindestens zwei Tagen pro Woche.',
  welt: 'Ren u. a., 2024: 21 Studien mit 2,6 Millionen Menschen, Muskeltraining mindestens zweimal pro Woche.',
  weltB: 'Garcia-Hermoso u. a., 2023: 3,3 Millionen Erwachsene in 32 Ländern, Empfehlung für Ausdauer und Muskeltraining zusammen.',
  dssv: 'DSSV Eckdaten 2026: 14,8 Prozent der Menschen in Deutschland trainieren in einem Fitnessstudio.',
  zeit: 'Statistisches Bundesamt, Zeitverwendungserhebung 2022: Sport und körperliche Bewegung, Personen ab 10 Jahren.',
  saetze: 'Übersichtsarbeit von Schoenfeld, Ogborn und Krieger, 2017. Muskelzuwachs in den Studien: unter 5 Sätzen pro Woche 5,4 Prozent, 5 bis 9 Sätze 6,6 Prozent, ab 10 Sätzen 9,8 Prozent.',
  selbst: 'Dein bester Satz von heute gegen den aus deinem ersten Training mit der Übung, beides auf eine Wiederholung hochgerechnet.'
};
const V_P19 = [95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15, 10, 5], V_P6 = [95, 80, 60, 40, 20, 5], V_P9 = [90, 80, 70, 60, 50, 40, 30, 20, 10], V_P5 = [95, 75, 50, 25, 5];
// [von, bis, Prozentränge, Werte]
const V_BANK = {
  m: [[0, 19, V_P6, [1.76, 1.34, 1.19, 1.06, .89, .76]],
    [20, 29, V_P19, [1.63, 1.48, 1.37, 1.32, 1.26, 1.22, 1.18, 1.14, 1.10, 1.06, 1.03, .99, .96, .93, .90, .88, .84, .80, .72]],
    [30, 39, V_P19, [1.35, 1.24, 1.17, 1.12, 1.08, 1.04, 1.01, .98, .96, .93, .90, .88, .86, .83, .81, .78, .75, .71, .65]],
    [40, 49, V_P19, [1.20, 1.10, 1.04, 1.00, .96, .93, .90, .88, .86, .84, .82, .80, .78, .76, .74, .72, .69, .65, .59]],
    [50, 59, V_P19, [1.05, .97, .93, .90, .87, .84, .81, .79, .77, .75, .73, .71, .70, .68, .66, .63, .60, .57, .53]],
    [60, 120, V_P19, [.94, .89, .84, .82, .79, .77, .74, .72, .70, .68, .67, .66, .65, .63, .60, .57, .56, .53, .49]]],
  w: [[0, 19, V_P6, [.88, .77, .65, .58, .53, .41]], [20, 29, V_P6, [1.01, .80, .70, .59, .51, .44]], [30, 39, V_P6, [.82, .70, .60, .53, .47, .39]],
    [40, 49, V_P6, [.77, .62, .54, .50, .43, .35]], [50, 59, V_P6, [.68, .55, .48, .44, .39, .31]], [60, 120, V_P6, [.72, .54, .47, .43, .38, .26]]]
};
const V_KDK = {
  bank: { m: [[12, 17, V_P9, [1.63, 1.49, 1.40, 1.32, 1.24, 1.17, 1.09, .99, .85]], [18, 35, V_P9, [1.96, 1.81, 1.71, 1.63, 1.56, 1.48, 1.40, 1.31, 1.19]], [36, 59, V_P9, [1.92, 1.77, 1.67, 1.59, 1.51, 1.44, 1.36, 1.26, 1.13]], [60, 79, V_P9, [1.60, 1.47, 1.38, 1.30, 1.23, 1.16, 1.09, 1.00, .88]]],
    w: [[18, 35, V_P9, [1.35, 1.20, 1.10, 1.03, .96, .90, .84, .77, .67]], [36, 59, V_P9, [1.28, 1.14, 1.04, .97, .90, .84, .77, .70, .62]], [60, 79, V_P9, [1.04, .93, .85, .77, .72, .67, .62, .56, .49]]] },
  knie: { m: [[12, 17, V_P9, [2.50, 2.30, 2.16, 2.04, 1.92, 1.80, 1.67, 1.52, 1.32]], [18, 35, V_P9, [2.83, 2.63, 2.50, 2.38, 2.28, 2.17, 2.06, 1.93, 1.75]], [36, 59, V_P9, [2.58, 2.38, 2.24, 2.13, 2.03, 1.92, 1.81, 1.67, 1.48]], [60, 79, V_P9, [2.16, 1.98, 1.85, 1.74, 1.62, 1.50, 1.38, 1.23, 1.04]]],
    w: [[18, 35, V_P9, [2.26, 2.07, 1.93, 1.82, 1.72, 1.62, 1.52, 1.40, 1.23]], [36, 59, V_P9, [2.05, 1.85, 1.73, 1.61, 1.51, 1.41, 1.30, 1.17, 1.01]], [60, 79, V_P9, [1.65, 1.48, 1.36, 1.26, 1.17, 1.08, .99, .87, .72]]] },
  heben: { m: [[12, 17, V_P9, [2.90, 2.69, 2.53, 2.41, 2.28, 2.15, 2.01, 1.85, 1.61]], [18, 35, V_P9, [3.25, 3.03, 2.87, 2.75, 2.63, 2.51, 2.40, 2.24, 2.03]], [36, 59, V_P9, [2.98, 2.75, 2.59, 2.46, 2.34, 2.22, 2.09, 1.95, 1.75]], [60, 79, V_P9, [2.64, 2.44, 2.27, 2.14, 2.02, 1.89, 1.75, 1.61, 1.42]]],
    w: [[18, 35, V_P9, [2.66, 2.45, 2.30, 2.17, 2.06, 1.94, 1.82, 1.68, 1.49]], [36, 59, V_P9, [2.51, 2.28, 2.13, 2.00, 1.88, 1.76, 1.64, 1.50, 1.32]], [60, 79, V_P9, [2.19, 1.98, 1.85, 1.71, 1.60, 1.49, 1.39, 1.27, 1.11]]] }
};
const V_LIEG = {
  m: [[20, 29, V_P5, [62, 44, 33, 24, 13]], [30, 39, V_P5, [52, 36, 27, 19, 9]], [40, 49, V_P5, [40, 29, 21, 13, 5]], [50, 59, V_P5, [39, 24, 15, 9.5, 3]], [60, 120, V_P5, [28, 22, 15, 7, 2]]],
  w: [[20, 29, V_P5, [42, 27, 18, 11, 6]], [30, 39, V_P5, [39.5, 19, 14, 9, 4]], [40, 49, V_P5, [20, 15, 11, 7, 1]]]
};
// Übung → Name im Satz und passende Tabellen
const V_LIFT = { bankdruecken: ['Bankdrücken', 'bank'], kniebeuge: ['Kniebeuge', 'knie'], low_bar: ['Kniebeuge', 'knie'], kreuzheben: ['Kreuzheben', 'heben'], sumo: ['Kreuzheben', 'heben'] };
// Prozentrang. über: höher als die Tabelle reicht. Darunter gibt es keinen Wert.
function vRank([, , ps, vs], x) {
  if (!(x > 0)) return null;
  if (x >= vs[0]) return { p: ps[0], over: true, next: null };
  for (let i = 1; i < vs.length; i++) if (x >= vs[i]) {
    const p = ps[i] + ((x - vs[i]) / (vs[i - 1] - vs[i])) * (ps[i - 1] - ps[i]), nx = Math.min(ps[0], Math.floor(p / 5) * 5 + 5);
    return { p: Math.floor(p + 1e-9), over: false, next: { p: nx, v: vAt(ps, vs, nx) } };
  }
  return null;
}
function vAt(ps, vs, p) { for (let i = 1; i < ps.length; i++) if (p >= ps[i]) return vs[i] + ((p - ps[i]) / (ps[i - 1] - ps[i])) * (vs[i - 1] - vs[i]); return vs[vs.length - 1]; }
const vAge = (S) => { const y = num(S.profile.born); return y && y > 1900 ? NOW().getFullYear() - y : null; };
const vSex = (S) => (['m', 'w'].includes(S.profile.sex) ? S.profile.sex : null);
const vWho = (sex) => (sex === 'w' ? 'Frauen' : 'Männer');
const vSpan = (a, b) => (!a ? `unter ${b + 1}` : b >= 100 ? `ab ${a}` : `von ${a} bis ${b}`);
const vReady = (S) => !!(vSex(S) && vAge(S) && bodyKg(S, today()));
const vPct = (n) => `${fmt(n, 1)}\u00a0%`;
// Kraft einer Übung im Vergleich. e: hochgerechnetes Maximum in kg oder Wiederholungen bei Liegestützen
function vLift(S, id, e, date, other = true) {
  const sex = vSex(S), age = vAge(S), bw = bodyKg(S, date), out = []; if (!sex || !age || !e) return out;
  const add = (row, x, src, wer, bei, own, step) => { const r = vRank(row, x); if (!r) return; out.push({ k: 'kraft', ex: id, own, p: r.p, over: r.over, big: `${r.over ? 'über ' : ''}${r.p}\u00a0%`, wer, bei, sub: `${wer} ${bei}`, next: r.next && own ? step(r.next) : '', src }); };
  if (id === 'liegestuetze') {
    V_LIEG[sex].forEach((r) => { const own = age >= r[0] && age <= r[1]; if (own || other) add(r, e, 'push', `der ${vWho(sex)} ${vSpan(r[0], r[1])}`, 'bei Liegestützen', own, (n) => { const d = Math.max(1, Math.ceil(n.v - e)); return `Noch ${d} mehr, dann sind es ${n.p}\u00a0%.`; }); });
    return out;
  }
  const L = V_LIFT[id]; if (!L || !bw) return out;
  const x = e / bw, step = (n) => { const d = Math.max(0.5, Math.ceil((n.v * bw - e) * 2) / 2); return `Noch ${fmt(d, 1)}\u00a0kg Maximalkraft, dann sind es ${n.p}\u00a0%.`; };
  if (L[1] === 'bank') V_BANK[sex].forEach((r) => { const own = age >= r[0] && age <= r[1]; if (own || other) add(r, x, 'cooper', `der ${vWho(sex)} ${vSpan(r[0], r[1])}`, `beim ${L[0]}`, own, step); });
  V_KDK[L[1]][sex].forEach((r) => { const own = age >= r[0] && age <= r[1]; if (own || (other && r[0] >= 18)) add(r, x, 'ipf', `der Wettkampf-Kraftdreikämpfer${sex === 'w' ? 'innen' : ''} ${vSpan(r[0], r[1])}`, L[1] === 'knie' ? 'bei der Kniebeuge' : `beim ${L[0]}`, own, step); });
  return out;
}
// Bester Satz je Übung, hochgerechnet. Bei mehr als 12 Wiederholungen wäre das zu ungenau.
const vBest = (S, id, sets) => (id === 'liegestuetze' ? Math.max(0, ...sets.filter((q) => !q.w).map((q) => q.r)) : Math.max(0, ...sets.filter((q) => q.w > 0 && q.r <= 12).map((q) => (q.r === 1 ? q.w : epley(q)))));
const V_IDS = [...Object.keys(V_LIFT), 'liegestuetze'];
// Kraft in einem Training
function vSession(S, s) { return s.entries.flatMap((e) => (V_IDS.includes(e.ex) ? vLift(S, e.ex, vBest(S, e.ex, workSets(e)), s.date) : [])); }
// Kraft allgemein: beste Werte der letzten 90 Tage
function vStrength(S) {
  const from = addDays(today(), -90);
  return V_IDS.flatMap((id) => { const h = history(S, id).filter((x) => x.session.date >= from); return h.length ? vLift(S, id, vBest(S, id, h.flatMap((x) => x.sets)), today()) : []; });
}
// Stärker als am Anfang: eigene Übungen, heute gegen das erste Mal
function vSelf(S, s) {
  return s.entries.map((e) => {
    const ex = getEx(S, e.ex), h = history(S, e.ex); if (ex.zeit || h.length < 3) return null;
    const first = h[0], b = vBest(S, '', workSets(e)), a = vBest(S, '', first.sets); if (!(a > 0) || !(b > 0) || daysBetween(first.session.date, s.date) < 14) return null;
    const pct = Math.round((b / a - 1) * 100); return pct >= 3 ? { k: 'selbst', ex: e.ex, name: ex.name, p: pct, big: `+${pct}\u00a0%`, lead: 'Stärker als am Anfang', sub: `${ex.name}, seit ${daysBetween(first.session.date, s.date) > 60 ? `${Math.round(daysBetween(first.session.date, s.date) / 30.4)} Monaten` : `${daysBetween(first.session.date, s.date)} Tagen`}`, src: 'selbst' } : null;
  }).filter(Boolean).sort((p, q) => q.p - p.p);
}
// Fleiß: wie oft, wie lange, wie viele Sätze
const V_RKI = { m: [[18, 29, 43.9, 35.8, 56.7], [30, 44, 28.5, 22.6, 44.8], [45, 64, 26.3, 21.1, 45.6], [65, 120, 32.2, 23.6, 48.3]], w: [[18, 29, 34.5, 25.8, 45.2], [30, 44, 21.1, 16.3, 38.8], [45, 64, 29.4, 22.7, 47.8], [65, 120, 26.4, 17.4, 36.5]] };
const V_RKIALL = { m: [31.2, 24.7, 48.0], w: [27.6, 20.5, 42.6] };
function vHabit(S) {
  const cut = addDays(today(), -28), l = S.sessions.filter((x) => x.date > cut && x.date <= today()); if (!l.length) return null;
  const first = sorted(S)[0].date, wk = Math.min(4, Math.max(1, Math.ceil((daysBetween(first, today()) + 1) / 7))), days = new Set(l.filter(isStrength).map((x) => x.date)).size;
  const card = l.reduce((a, x) => a + x.cardio.reduce((q, c) => q + (c.min || 0), 0), 0), min = l.reduce((a, x) => a + (x.minutes || 0), 0);
  return { perWeek: days / wk, cardio: card / wk, min: min / wk, wk, gym: l.some((x) => x.entries.some((e) => ['ma', 'ka', 'lh'].includes(getEx(S, e.ex).eq))) };
}
function vFacts(S) {
  const q = vHabit(S), out = [], sex = vSex(S), age = vAge(S), D = 'in Deutschland'; if (!q) return out;
  const add = (share, who, what, src, k) => { const p = Math.round((100 - share) * 10) / 10; out.push({ k, p, big: vPct(p), who, what, share: vPct(share), src }); };
  const row = sex && age ? V_RKI[sex].find((r) => age >= r[0] && age <= r[1]) : null, all = sex && V_RKIALL[sex];
  if (q.perWeek >= 2) {
    if (row) add(row[2], `der ${vWho(sex)} ${vSpan(row[0], row[1])} ${D}`, 'kraft2', 'rki', 'oft');
    if (all) add(all[0], `der ${vWho(sex)} ${D}`, 'kraft2', 'rki', 'oft');
    if (sex) add(sex === 'm' ? 39 : 41, `der ${vWho(sex)} ${D}`, 'kraft2', 'dkv', 'oft');
    add(17.3, 'der Erwachsenen in Europa', 'kraft2', 'eu', 'oft'); add(22.8, 'der Erwachsenen weltweit', 'kraft2', 'welt', 'oft');
    if (q.cardio >= 150) { if (row) add(row[3], `der ${vWho(sex)} ${vSpan(row[0], row[1])} ${D}`, 'beides', 'rkiB', 'oft'); if (all) add(all[1], `der ${vWho(sex)} ${D}`, 'beides', 'rkiB', 'oft'); add(17.1, 'der Erwachsenen weltweit', 'beides', 'weltB', 'oft'); }
  }
  if (q.cardio >= 150) { if (row) add(row[4], `der ${vWho(sex)} ${vSpan(row[0], row[1])} ${D}`, 'ausdauer', 'rkiE', 'oft'); if (all) add(all[2], `der ${vWho(sex)} ${D}`, 'ausdauer', 'rkiE', 'oft'); }
  if (q.gym) add(14.8, `der Menschen ${D}`, 'studio', 'dssv', 'oft');
  // Stunden: Schnitt in Deutschland 33 Minuten Sport am Tag (Männer 35, Frauen 31)
  const avg = (sex === 'm' ? 35 : sex === 'w' ? 31 : 33) * 7, who = sex ? `${vWho(sex)} ${D}` : `Menschen ${D}`;
  if (q.min > avg * 1.03) { const p = Math.round((q.min / avg - 1) * 100); out.push({ k: 'zeit', p, big: `+${p}\u00a0%`, what: 'woche', who, mine: Math.round(q.min), avg, src: 'zeit' }); }
  return out;
}
// Heute trainiert: an einem normalen Tag macht nur ein Drittel überhaupt Sport
function vDay(S, s) {
  const sex = vSex(S), share = sex === 'm' ? 32.4 : sex === 'w' ? 33.9 : 33.2, len = sex === 'm' ? 107 : sex === 'w' ? 93 : 99, who = `${sex ? vWho(sex) : 'Menschen'} in Deutschland`, p = Math.round((100 - share) * 10) / 10, out = [{ k: 'tag', p, big: vPct(p), what: 'heute', who: `der ${who}`, src: 'zeit' }];
  if ((s.minutes || 0) > len * 1.03) { const q = Math.round((s.minutes / len - 1) * 100); out.push({ k: 'zeit', p: q, big: `+${q}\u00a0%`, what: 'dauer', who, mine: s.minutes, avg: len, src: 'zeit' }); }
  return out;
}
function vSets(S) {
  const m = areaSets(S, S.sessions.filter((x) => x.date > addDays(today(), -7) && x.date <= today()));
  return Object.entries(m).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]).map(([a, n]) => ({ k: 'saetze', area: a, n, p: n >= 10 ? 9.8 : 6.6, big: n >= 10 ? '9,8\u00a0%' : '6,6\u00a0%', what: 'saetze', src: 'saetze' }));
}
const vHM = (m) => `${Math.floor(m / 60)}:${pad(Math.round(m % 60))} Std.`;
// Sätze: mehrere Fassungen, damit es nicht immer gleich klingt
const V_TXT = {
  kraft2: [(f) => `Zweimal pro Woche Krafttraining schaffen ${f.big} ${f.who} nicht. Du schon.`, (f) => `Du trainierst öfter als ${f.big} ${f.who}.`, (f) => `Nur ${f.share} ${f.who} machen zweimal pro Woche Krafttraining. Du gehörst dazu.`, (f) => `Fleißiger als ${f.big} ${f.who}: Du machst mindestens zweimal pro Woche Kraft.`, (f) => `${f.big} ${f.who} machen weniger Krafttraining als du.`],
  beides: [(f) => `Kraft und Ausdauer: Beides zusammen schaffen ${f.big} ${f.who} nicht. Du schon.`, (f) => `Nur ${f.share} ${f.who} schaffen Kraft und Ausdauer wie empfohlen. Du gehörst dazu.`, (f) => `Mit Kraft und Cardio machst du mehr als ${f.big} ${f.who}.`],
  ausdauer: [(f) => `Über 2,5 Stunden Cardio pro Woche. ${f.big} ${f.who} kommen da nicht hin.`, (f) => `Mehr Ausdauer als ${f.big} ${f.who}.`, (f) => `Nur ${f.share} ${f.who} machen so viel Cardio wie empfohlen. Du gehörst dazu.`],
  studio: [(f) => `Du gehst ins Studio. ${f.big} ${f.who} tun das nicht.`, (f) => `Nur ${f.share} ${f.who} trainieren im Fitnessstudio. Du gehörst dazu.`, (f) => `${f.big} ${f.who} trainieren in keinem Studio. Du schon.`],
  woche: [(f) => `Du trainierst ${vHM(f.mine)} pro Woche. Das sind ${f.p}\u00a0% mehr, als ${f.who} im Schnitt Sport machen.`, (f) => `${f.who} machen im Schnitt ${vHM(f.avg)} Sport pro Woche. Du liegst ${f.p}\u00a0% drüber.`, (f) => `${f.p}\u00a0% mehr Sport als der Schnitt: Du ${vHM(f.mine)} pro Woche, ${f.who} ${vHM(f.avg)}.`],
  dauer: [(f) => `${vHM(f.mine)} trainiert. Das ist ${f.p}\u00a0% länger als bei ${/^M.nner/.test(f.who) ? 'Männern' : /^Frauen/.test(f.who) ? 'Frauen' : 'Menschen'} in Deutschland an einem Tag mit Sport.`, (f) => `Wer in Deutschland Sport macht, kommt an dem Tag im Schnitt auf ${vHM(f.avg)}. Du: ${f.p}\u00a0% mehr.`],
  heute: [(f) => `An einem normalen Tag machen ${f.big} ${f.who} gar keinen Sport. Du warst heute trainieren.`, (f) => `Heute warst du aktiver als ${f.big} ${f.who} an einem normalen Tag.`, (f) => `Du hast heute trainiert. ${f.big} ${f.who} lassen den Sport an einem normalen Tag weg.`],
  saetze: [(f) => `${AREAS[f.area][0]}: ${fmt(f.n, 1)} Sätze in 7 Tagen. In Studien wuchsen Muskeln mit ${f.n >= 10 ? 'mindestens 10' : '5 bis 9'} Sätzen pro Woche um ${f.big}, mit weniger als 5 nur um 5,4\u00a0%.`, (f) => (f.n >= 10 ? `${AREAS[f.area][0]}: ${fmt(f.n, 1)} Sätze in 7 Tagen. Mit mindestens 10 pro Woche war der Zuwachs in Studien am größten: 9,8\u00a0%.` : `${AREAS[f.area][0]}: ${fmt(f.n, 1)} Sätze in 7 Tagen. Das brachte in Studien 6,6\u00a0% Zuwachs, ab 10 Sätzen waren es 9,8\u00a0%.`)]
};
const V_KRAFTTXT = [(f) => `Stärker als ${f.big} ${f.sub}.`, (f) => `Mit deiner Kraft schlägst du ${f.big} ${f.sub}.`, (f) => `Du hebst mehr als ${f.big} ${f.sub}.`, (f) => `${f.bei} heben ${f.big} ${f.wer} weniger als du.`];
const V_LIEGTXT = [(f) => `Stärker als ${f.big} ${f.sub}.`, (f) => `Du schaffst mehr als ${f.big} ${f.sub}.`, (f) => `${f.bei} schaffen ${f.big} ${f.wer} weniger als du.`];
const vList = (f) => (f.k === 'kraft' ? (f.ex === 'liegestuetze' ? V_LIEGTXT : V_KRAFTTXT).slice(f.over ? -1 : 0) : f.k === 'selbst' ? [(x) => `${x.name}: ${x.p}\u00a0% stärker als am Anfang.`, (x) => `Beim ersten Mal ${x.name} warst du ${Math.round((1 - 100 / (100 + x.p)) * 100)}\u00a0% schwächer als heute.`] : V_TXT[f.what]);
const vText = (f, seed = 0) => { const l = vList(f), t = l[Math.abs(seed) % l.length](f); return t[0].toUpperCase() + t.slice(1); };
// Alles, was es gerade über dich zu sagen gibt. Für „Du im Vergleich“ in der Statistik.
function vAll(S, s) {
  const last = s || sorted(S).filter(isStrength).pop(); if (!last) return [];
  const st = vStrength(S), own = st.filter((f) => f.own), rest = st.filter((f) => !f.own && f.p >= 50).sort((a, b) => b.p - a.p);
  return [...own, ...vFacts(S), ...vSets(S), ...rest, ...(last.date === today() ? vDay(S, last) : [])];
}
// Nach dem Training: oben die Kraft, darunter ein zweiter Vergleich zu einem anderen Thema. seed wechselt mit jedem Training.
function vFinish(S, s, seed) {
  const roll = (l, k) => (l.length ? l[Math.abs(k) % l.length] : null), kr = vSession(S, s), own0 = kr.filter((f) => f.own), good = own0.filter((f) => f.p >= 30), own = good.length ? good : own0, self = vSelf(S, s).slice(0, 3), day = s.date === today() ? vDay(S, s) : [];
  const main = roll(own, seed) || roll(self, seed) || roll(vStrength(S).filter((f) => f.own), seed) || roll(vFacts(S).filter((f) => f.k === 'oft'), seed) || roll(day, 0); if (!main) return null;
  const pool = [...kr.filter((f) => f.p >= 50), ...self, ...vFacts(S), ...day, ...vSets(S)].filter((f) => f.k !== main.k || (f.k === 'kraft' && f.ex !== main.ex));
  // Themen abwechseln, nicht nur Fakten: sonst käme das Thema mit den meisten Einträgen fast immer
  const kinds = [...new Set(pool.map((f) => f.k))], kind = roll(kinds, seed), second = kind && roll(pool.filter((f) => f.k === kind), seed >> 1);
  return { main, second };
}

// ---- Eigene Ziele mit Datum: { id, ex, w, r, by, e0, d0 }
// e: hochgerechnetes Maximum in kg, ohne Gewicht die Wiederholungen
const gVal = (S, g, s) => (g.w ? (s.r === 1 ? s.w || 0 : epley(s)) : s.r);
const gNeed = (g) => (g.w ? (g.r === 1 ? g.w : epley({ w: g.w, r: g.r })) : g.r);
function gBest(S, g, from) { const l = history(S, g.ex).filter((h) => !from || h.session.date >= from).flatMap((h) => h.sets).filter((s) => !g.w || s.w > 0); return l.length ? Math.max(...l.map((s) => gVal(S, g, s))) : 0; }
function goalState(S, g) {
  const need = gNeed(g), hit = history(S, g.ex).find((h) => h.sets.some((s) => (s.w || 0) >= g.w && s.r >= g.r)), now = gBest(S, g, addDays(today(), -60)) || gBest(S, g), e0 = num(g.e0) ?? Math.min(now, need), span = Math.max(0.01, need - e0);
  const p = hit ? 1 : Math.max(0, Math.min(0.99, (now - e0) / span)), out = { need, now, hit: hit?.session.date || null, p, left: Math.max(0, need - now), by: g.by || null };
  if (!g.by || hit) return { ...out, st: hit ? 'geschafft' : now ? 'offen' : 'neu' };
  const d0 = g.d0 || today(), all = Math.max(1, daysBetween(d0, g.by)), gone = Math.max(0, daysBetween(d0, today())), t = Math.min(1, gone / all), days = daysBetween(today(), g.by), soll = e0 + span * t;
  const perMonth = days > 0 ? (need - now) / (days / 30.4) : 0, rate = now ? (perMonth / now) * 100 : 0;
  // Die ersten zwei Wochen zählt nichts als Rückstand, danach mit etwas Luft
  const st = !now ? 'neu' : days < 0 ? 'vorbei' : now >= need ? 'bereit' : gone < 14 || now >= soll - Math.max(need * 0.015, 0.5) ? (now > soll + span * 0.15 && gone >= 14 ? 'vorne' : 'kurs') : 'hinten';
  return { ...out, st, days, soll, perMonth, rate };
}
const G_ST = { geschafft: 'Geschafft', offen: 'Läuft', neu: 'Noch kein Satz', vorbei: 'Datum vorbei', bereit: 'Du bist bereit', vorne: 'Vor dem Plan', kurs: 'Auf Kurs', hinten: 'Etwas hinten' };
// Zwischenziele: höchstens sechs, gleichmäßig bis zum Datum, in echtem Gewicht für die Wiederholungen des Ziels
function goalSteps(S, g, inc) {
  const s = goalState(S, g); if (!g.by || !s.now || s.hit || s.days < 21 || s.left <= 0) return [];
  const n = Math.min(6, Math.max(2, Math.round(s.days / 30))), f = g.w ? (g.r === 1 ? 1 : 1 + Math.min(g.r, 12) / 30) : 1, out = [];
  for (let i = 1; i <= n; i++) { const e = s.now + (s.need - s.now) * (i / n), w = i === n ? (g.w || g.r) : g.w ? Math.floor(e / f / inc) * inc : Math.floor(e); if (!out.length || out[out.length - 1].w !== w || i === n) out.push({ date: addDays(today(), Math.round((s.days * i) / n)), w }); }
  return out.filter((q, i, l) => i === l.length - 1 || q.w < l[l.length - 1].w);
}
const goalsOpen = (S) => S.goals.filter((g) => (LIB[g.ex] || S.custom[g.ex])).map((g) => ({ g, s: goalState(S, g) })).filter((x) => !x.s.hit).sort((a, b) => (a.g.by || '9999') < (b.g.by || '9999') ? -1 : 1);

// ---- Erholung, geschätzt nach Zeit und Sätzen. Nur eine Anzeige.
// Je mehr Sätze ein Muskel bekommen hat, desto länger braucht er: 2 Sätze etwa 36 Stunden, 8 und mehr 72 (Studien: 48 bis 72 Stunden nach hartem Training).
function recoveryMap(S, at = +NOW()) {
  const out = {}, eat = typeof foodRecover === 'function' ? foodRecover(S, iso(new Date(at))).f : 1; // zu wenig Essen bremst ein wenig
  S.sessions.filter((x) => x.date >= addDays(iso(new Date(at)), -5) && isStrength(x)).forEach((x) => {
    const end = x.end || (x.start || +day(x.date)) + (x.minutes || 60) * 6e4, h = (at - end) / 36e5;
    const m = muscleSets(S, [x], false);
    Object.entries(m).forEach(([k, n]) => { if (n < 1) return; const need = Math.min(72, 24 + n * 6) * eat, f = Math.max(0, 1 - Math.max(0, h) / need); if (f > 0 && f > (out[k]?.f || 0)) out[k] = { f, ready: end + need * 36e5, n }; });
  });
  return out;
}
