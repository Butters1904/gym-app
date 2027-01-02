// Prüft die Rechenlogik: node test.js
const fs = require('fs'), assert = require('assert');
const src = ['muscles', 'exercises', 'howto', 'logic', 'vergleich', 'legenden', 'coachplan', 'trainer', 'levels', 'essen', 'coach'].map((f) => fs.readFileSync(__dirname + '/' + f + '.js', 'utf8')).join('\n');
const L = new Function(src + '\nreturn {trOn,trDeload,trStalled,trPrepare,areaOf,kurve,kurven,epley,fit,curve,weekSets,strongTime,comeback,statsUnlocked,kurveNext,coachPlan,CP_GOALS,CP_FOCUS,CP_AVOID,CP_POOL,CP_BAN,areaSets,compare,milestone,pushPull,sinceStart,switches,level,rankFor,RANKS,epFor,lvOf,doubleDay,EP,station,similar,HOW,planReps,goalOf,AREAS,getEx,plateau,addDays,emptyState,normalize,syncGoal,streak,nextDay,target,judge,records,trophies,stats,period,volume,stagnant,weekStart,Coach,setNow:(d)=>{NOW=()=>new Date(d)},today,bestSet,closeSession,newSession,hits,rests,restBefore,heavy,LIB,GROUPS,MF,MB,areaOf,TEMPLATES,D};')();
let n = 0; const t = (name, f) => { f(); n++; console.log('ok  ' + name); };
const mk = (goal = 3) => { const S = L.emptyState(); S.plans = [{ id: 'p', name: 'P', days: Array.from({ length: goal }, (_, i) => ({ id: 'd' + i, name: 'T' + i, items: [{ ex: 'bankdruecken', sets: 3, reps: 8 }] })) }]; S.planId = 'p'; S.goalLog = [{ from: '2026-01-05', goal }]; return S; };
let k = 0; const add = (S, date, sets, ex = 'bankdruecken', dayId = 'd0') => { const s = { id: 's' + k++, date, start: +new Date(date + 'T12:00'), dayId, name: '', minutes: 60, entries: [{ ex, n: 3, reps: 8, sets: sets.map(([w, r, warm]) => ({ w, r, warm: !!warm, done: true })) }], cardio: [] }; S.sessions.push(s); return s; };
const live = (S, ex, sets) => { const s = { id: 'live', date: L.today(), start: 1, entries: [{ ex, n: 3, reps: 8, sets: sets.map(([w, r]) => ({ w, r, warm: false, done: true })) }], cardio: [] }; return L.judge(S, s, s.entries[0], sets.length - 1); };

t('Woche beginnt montags, auch über Neujahr', () => { assert.equal(L.weekStart('2026-12-28'), '2026-12-28'); assert.equal(L.weekStart('2027-01-03'), '2026-12-28'); });
t('Flamme zählt volle Wochen, laufende Woche bricht nicht', () => { L.setNow('2026-02-03T10:00'); const S = mk(2); for (const d of ['2026-01-12', '2026-01-14', '2026-01-19', '2026-01-22', '2026-01-26', '2026-01-31']) add(S, d, [[80, 8]]); assert.equal(L.streak(S).n, 3); add(S, '2026-02-02', [[80, 8]]); assert.equal(L.streak(S).n, 3); add(S, '2026-02-03', [[80, 8]]); assert.equal(L.streak(S).n, 4); });
t('Verpasste Woche löscht die Flamme, Pause friert sie ein', () => { L.setNow('2026-02-02T10:00'); const S = mk(1); add(S, '2026-01-12', [[80, 8]]); add(S, '2026-01-26', [[80, 8]]); assert.equal(L.streak(S).n, 1); S.pauses = [{ from: '2026-01-20', to: '2026-01-22' }]; assert.equal(L.streak(S).n, 2); });
t('Planänderung gilt sofort, alte Wochen behalten ihr Ziel', () => { L.setNow('2026-01-27T10:00'); const S = mk(3); for (const d of ['2026-01-19', '2026-01-20', '2026-01-21']) add(S, d, [[80, 8]]); S.plans[0].days.push({ id: 'd9', name: 'x', items: [] }); L.syncGoal(S); assert.equal(L.streak(S).n, 1); assert.equal(L.streak(S).goal, 4); S.plans[0].days.length = 1; L.syncGoal(S); add(S, '2026-01-26', [[80, 8]]); assert.equal(L.streak(S).n, 2); });
t('Nach Tag 0 kommt Tag 1, nach dem letzten wieder der erste', () => { L.setNow('2026-01-27T10:00'); const S = mk(3); assert.equal(L.nextDay(S).id, 'd0'); add(S, '2026-01-20', [[80, 8]], undefined, 'd0'); assert.equal(L.nextDay(S).id, 'd1'); add(S, '2026-01-22', [[80, 8]], undefined, 'd2'); assert.equal(L.nextDay(S).id, 'd0'); });
t('Ziel: alle geschafft heißt mehr Gewicht', () => { L.setNow('2026-01-27T10:00'); const S = mk(); add(S, '2026-01-24', [[80, 8], [80, 8], [80, 9]]); const x = L.target(S, 'bankdruecken', 8, 3); assert.equal(x.mode, 'up'); assert.deepEqual(x.sets[0], { w: 82.5, r: 8 }); });
t('Ziel: nicht geschafft heißt gleiches Gewicht, mehr Wiederholungen', () => { const S = mk(); add(S, '2026-01-24', [[80, 8], [80, 7], [80, 6]]); const x = L.target(S, 'bankdruecken', 8, 3); assert.equal(x.mode, 'same'); assert.deepEqual(x.sets.map((s) => [s.w, s.r]), [[80, 8], [80, 8], [80, 7]]); });
t('Ziel: Pyramide steigert nur den Topsatz', () => { const S = mk(); add(S, '2026-01-24', [[24, 12], [28, 10], [32, 8]], 'kh_bankdruecken'); assert.deepEqual(L.target(S, 'kh_bankdruecken', 8, 3).sets.map((s) => s.w), [24, 28, 34]); });
t('Ziel: nach schwachem Tag gilt der Durchschnitt', () => { const S = mk(); for (const d of ['10', '13', '16', '19']) add(S, '2026-01-' + d, [[80, 6]]); add(S, '2026-01-24', [[60, 6]]); assert.equal(L.target(S, 'bankdruecken', 8, 1).sets[0].w, 75); });
t('Ziel: nach Krankheit keine Steigerung und kein Schimpfen', () => { const S = mk(); add(S, '2026-01-20', [[80, 8]]); S.pauses = [{ from: '2026-01-21', to: '2026-01-26' }]; assert.equal(L.target(S, 'bankdruecken', 8, 3).mode, 'back'); assert.equal(live(S, 'bankdruecken', [[60, 8]]), null); });
t('Rekord ab vier Wiederholungen, darunter gibt es einen Spruch', () => { const S = mk(); add(S, '2026-01-24', [[80, 8]]); assert.equal(live(S, 'bankdruecken', [[90, 4]]).type, 'record'); assert.equal(live(S, 'bankdruecken', [[90, 3]]).type, 'joke'); assert.equal(live(S, 'bankdruecken', [[70, 8]]).type, 'weak'); assert.equal(live(S, 'bankdruecken', [[80, 9]]).type, 'rep'); assert.equal(live(S, 'bankdruecken', [[80, 8]]), null); assert.equal(live(S, 'bankdruecken', [[85, 5], [85, 5]]), null); assert.equal(live(S, 'kniebeuge', [[85, 5]]), null); });
t('Rekordliste ignoriert Versuche unter vier und Aufwärmsätze', () => { const S = mk(); add(S, '2026-01-10', [[80, 8]]); add(S, '2026-01-12', [[100, 2], [82.5, 5]]); add(S, '2026-01-14', [[90, 8, true], [82.5, 6]]); const r = L.records(S); assert.equal(r.length, 1); assert.equal(r[0].w, 82.5); assert.equal(L.bestSet(S, 'bankdruecken').r, 6); });
t('Klimmzüge ohne Zusatzgewicht zählen nach Wiederholungen', () => { const S = mk(); add(S, '2026-01-10', [[0, 6]], 'klimmzuege'); assert.equal(live(S, 'klimmzuege', [[0, 7]]).type, 'record'); assert.equal(live(S, 'klimmzuege', [[5, 5]]).type, 'record'); assert.equal(L.target(S, 'klimmzuege', 8, 1).sets[0].r, 7); });
t('Kurzhanteln zählen doppelt beim bewegten Gewicht', () => { const S = mk(); assert.equal(L.volume(S, add(S, '2026-01-10', [[30, 10]], 'kh_bankdruecken')), 600); assert.equal(L.volume(S, add(S, '2026-01-10', [[30, 10], [20, 10, true]])), 300); });
t('Trophäen: Fortschritt in Prozent und eigenes Ziel', () => { const S = mk(); add(S, '2026-01-10', [[80, 8]]); add(S, '2026-01-20', [[88, 6]]); S.goals = [{ id: 'g', ex: 'bankdruecken', w: 88, r: 6 }, { id: 'h', ex: 'bankdruecken', w: 100, r: 8 }]; const T = Object.fromEntries(L.trophies(S).map((x) => [x.id, x.date])); assert.equal(T.k10_bankdruecken, '2026-01-20'); assert.equal(T.k25_bankdruecken, null); assert.equal(T.gg, '2026-01-20'); assert.equal(T.gh, null); assert.equal(T.t1, '2026-01-10'); });
t('Stagnation nach drei Trainings ohne Fortschritt', () => { const S = mk(); for (const d of ['10', '12', '14', '16']) add(S, '2026-01-' + d, [[80, 8]]); assert.deepEqual(L.stagnant(S, '2026-01-01', '2026-01-31'), ['bankdruecken']); add(S, '2026-01-18', [[80, 9]]); assert.deepEqual(L.stagnant(S, '2026-01-01', '2026-01-31'), []); });
t('Fazit für Woche, Monat und Jahr läuft in jedem Zustand', () => { for (const S of [mk(), L.emptyState()]) for (const kind of ['week', 'month', 'year']) for (const o of [0, -1]) assert.ok(L.Coach.recap(S, L.period(kind, o)).length); L.setNow('2026-02-01T18:00'); const S = mk(2); add(S, '2026-01-27', [[80, 8]]); const r = L.Coach.recap(S, L.period('week', 0)); assert.match(r[0], /1 von 2\. Eins fehlt/); });
t('Monate mit 31 Tagen und Jahreswechsel', () => { assert.deepEqual(L.period('month', -1, '2026-03-31'), { kind: 'month', from: '2026-02-01', to: '2026-02-28' }); assert.equal(L.period('month', 1, '2026-12-28').from, '2027-01-01'); });
t('Kaputte und alte Daten werden lesbar gemacht', () => { for (const x of [null, 5, 'x', {}, { sessions: [{ date: 'x' }, { date: '2026-01-01' }], plans: 3, custom: [], active: { entries: [{ ex: 'weg', sets: [{ w: '80,5', r: '8', done: 1 }] }] } }]) { const s = L.normalize(x); assert.ok(Array.isArray(s.sessions)); L.streak(s); L.trophies(s); if (s.active) assert.equal(s.active.entries[0].sets[0].w, 80.5); } });
t('Sicherung und Einspielen ergeben denselben Stand', () => { const S = mk(); add(S, '2026-01-10', [[80, 8]]); S.meta.bankdruecken = { note: 'Sitz 4' }; assert.deepEqual(L.normalize(JSON.parse(JSON.stringify(S))), JSON.parse(JSON.stringify(L.normalize(S)))); });
t('Essen: Tage zusammenzählen, Bedarf, Hinweise, Süßstoffe', () => {
  const db = fs.readFileSync(__dirname + '/lebensmittel.js', 'utf8'), X = new Function(src + db + '\nreturn {emptyState,normalize,foodDb,foodSearch,BLS_K,BLS_T,BLS_H,NI,NK,eatDay,foodNeed,foodHints,sweetList,aminoList,foodAvg,goodDays,nutrList,VITS,MINS,offFood,plausible,bestFoods,recoveryMap,foodRecover,foodRecap,period,realNeed,suppStat,drinkNeed,setNow:(d)=>{NOW=()=>new Date(d)},today,addDays,drinkGoal,AMINO,SWEET,NU,freeSugar};')();
  X.setNow('2026-11-18T20:00'); const D = X.foodDb(X.BLS_K, X.BLS_T, X.BLS_H), find = (q) => X.foodSearch(D, q)[0]?.n; assert.ok(D.n > 7100); assert.equal(X.NK.length, X.BLS_K.split(' ').length + 1);
  for (const [q, n] of [['magerquark', 'Magerquark'], ['banane', 'Banane'], ['whey', 'Whey-Proteinpulver'], ['cola zero', 'Coca-Cola Zero'], ['fanta zero', 'Fanta Zero'], ['cola ohne zucker', 'Cola ohne Zucker'], ['hafer flocken', 'Haferflocken'], ['brokoli', 'Brokkoli, gekocht'], ['skyr', 'Skyr, natur']]) assert.equal(find(q), n);
  assert.equal(X.foodSearch(D, 'xyzqwert').length, 0); for (const e of D.list) { const f = D.get(e.id); assert.equal(f.v.length, X.NK.length); assert.ok(f.v.every((x) => x === null || (x >= 0 && Number.isFinite(x))), e.n); if (f.fz != null) assert.ok(f.fz <= (f.v[X.NI.SUGAR] || 0) + 0.01, 'Zucker ' + e.n); }
  for (const [, h] of D.top) h.p.forEach((p) => assert.ok(p[0] && p[1] > 0, h.n));
  const S = X.emptyState(); Object.assign(S.profile, { sex: 'm', born: 1998, cm: 180, akt: 1, ziel: 'auf' }); S.weights = [{ date: '2026-11-01', kg: 80 }]; S.goalLog = [{ from: '2026-01-05', goal: 3 }];
  const n = X.foodNeed(S); assert.equal(n.bmr, 10 * 80 + 6.25 * 180 - 5 * 28 + 5); assert.ok(n.diff > 0 && n.diff <= 360); assert.equal(n.prot, 128); assert.equal(n.hi, 176); assert.ok(Math.abs(n.prot * 4 + n.carb * 4 + n.fat * 9 - n.kcal) < 15);
  S.profile.ziel = 'ab'; assert.ok(X.foodNeed(S).diff < 0 && X.foodNeed(S).diff >= -510 && X.foodNeed(S).kcal >= X.foodNeed(S).bmr); S.profile.born = 2012; assert.equal(X.foodNeed(S).diff, 0); S.profile.born = 1998; S.weights[0].kg = 60; assert.equal(X.foodNeed(S).goal, 'halt'); S.weights[0].kg = 80; S.profile.ziel = 'auf';
  const put = (d, id, g, m = 'm') => { S.food.items[id] ??= D.get(id); S.food.log.push({ id: 'x' + S.food.log.length, d, t: 0, m, f: id, g }); };
  for (let i = 1; i <= 12; i++) { const d = X.addDays('2026-11-18', -i); put(d, 'E401032', 700); put(d, 'N330000', 1000, 's'); put(d, 'B314000', 200, 'f'); put(d, 'N331000', 1500, 's'); } S.food.items.N331000.sw = ['952', '950'];
  const g = X.goodDays(S, '2026-11-01', '2026-11-17'), a = X.foodAvg(S, g); assert.equal(g.length, 12); assert.ok(a.frei > 100); const h = X.foodHints(S).map((x) => x.k); for (const k of ['zucker', 'protw', 'b12', 'sonne', 'ballast']) if (k !== 'ballast') assert.ok(h.includes(k), k + ' fehlt in ' + h); assert.ok(h.some((k) => k[0] === 'n' && X.NU[k.slice(1)]));
  X.foodHints(S).forEach((x) => { assert.ok(x.t && x.more && !/undefined|NaN|null/.test(x.t + x.more), x.t); });
  const sw = X.sweetList(S, g); assert.equal(sw.find((x) => x.e === '952').mgDay, 375); assert.ok(Math.abs(sw.find((x) => x.e === '952').p - 375 / 560) < 0.001);
  const sc = sw.find((x) => x.e === '952'); assert.equal(sc.estDay, 291); assert.ok(sc.pe < sc.p);
  const dn = X.drinkNeed(S); assert.deepEqual([dn.base, dn.plus], [1750, 0]); S.sessions.push({ id: 'd1', date: X.today(), start: 1, minutes: 90, cardio: [{ type: 'Crosstrainer', min: 30 }], entries: [{ ex: 'bankdruecken', sets: [{ w: 80, r: 8, done: true }] }] }); assert.deepEqual([X.drinkNeed(S).plus, X.drinkNeed(S).min], [850, 90]); S.sessions.pop(); assert.equal(X.drinkNeed(X.emptyState()).all, 1500);
  assert.ok(X.foodRecover(S).f > 1); assert.ok(X.foodRecap(S, X.period('week', -1)).length); S.food.hide.zucker = '2026-12-01'; assert.ok(!X.foodHints(S).some((x) => x.k === 'zucker'));
  assert.deepEqual(X.normalize(JSON.parse(JSON.stringify(S))).food, JSON.parse(JSON.stringify(X.normalize(S).food))); assert.deepEqual(X.normalize({ food: 7 }).food, X.emptyState().food); assert.equal(X.normalize({ food: { log: [{ d: 'x' }, { d: '2026-01-01', f: 'weg', g: 5 }], items: { a: 1 } } }).food.log.length, 0);
  const o = X.offFood({ code: '4001', product_name: 'Cola Zero', brands: 'xx:coca-cola', quantity: '6 x 330 ml', nutriments: { 'energy-kcal_100g': 0.3, proteins_100g: 0, carbohydrates_100g: 0, fat_100g: 0, sugars_100g: 0, salt_100g: 0.02, 'vitamin-c_100g': 0.01 }, additives_tags: ['en:e150d', 'en:e951', 'en:e950'] }); assert.deepEqual(o.sw, ['951', '950']); assert.ok(o.ml); assert.deepEqual(X.offFood({ code: '5', product_name: 'Fanta Zero', quantity: '1 l', ingredients_text_de: 'Süßungsmittel (Natriumcyclamat, Acesulfam K, Sucralose)', additives_tags: ['en:e955'], nutriments: { 'energy-kcal_100g': 3, proteins_100g: 0, carbohydrates_100g: 0.5, fat_100g: 0 } }).sw.sort(), ['950', '952', '955']); assert.equal(o.p[0][1], 330); assert.equal(o.v[X.NI.VITC], 10); assert.equal(X.offFood({ code: '1', product_name: 'Quatsch', nutriments: { 'energy-kcal_100g': 900, proteins_100g: 2, carbohydrates_100g: 3, fat_100g: 1 } }), null);
  for (const k of [...X.VITS, ...X.MINS]) assert.ok(X.bestFoods(D, k).length >= 5, k);
  S.food.supps = [{ id: 'e', n: 'Eisen', v: { FE: 14 }, re: 'tag' }]; S.food.log.push({ id: 'q', d: '2026-11-14', s: 'e', q: 1 }); const q0 = { id: 'k', n: 'Kreatin', v: { KREA: 5 }, re: 'tag' }; S.food.supps.push(q0); for (let i = 1; i <= 40; i++) if (i !== 10) S.food.log.push({ id: 'k' + i, d: X.addDays('2026-11-18', -i), s: 'k', q: 1 }); const ks = X.suppStat(S, q0); assert.deepEqual([ks.hit, ks.of, ks.run, ks.best, ks.krea.n], [28, 29, 9, 30, 26]); assert.deepEqual([X.suppStat(S, S.food.supps[0]).hit, X.suppStat(S, S.food.supps[0]).of], [1, 4]); assert.equal(X.suppStat(S, { id: 'nix', v: {}, re: 'tag' }).of, 0); const w0 = { id: 'w', v: {}, re: 'woche' }; S.food.log.push({ id: 'w1', d: '2026-11-04', s: 'w' }, { id: 'w2', d: '2026-11-11', s: 'w' }); assert.deepEqual([X.suppStat(S, w0).hit, X.suppStat(S, w0).of], [2, 2]); const hs = X.foodHints(S).map((x) => x.k); assert.ok(hs.includes('se') && hs.includes('oe'));
});
console.log(`${n} Prüfungen bestanden`);
{ // Nachtragen vergleicht nur mit früheren Trainings
  L.setNow('2026-01-27T10:00'); const S = mk(); add(S, '2026-01-20', [[80, 8]]); add(S, '2026-01-26', [[90, 8]]);
  assert.equal(L.target(S, 'bankdruecken', 8, 1, { id: 'neu', date: '2026-01-23', start: 0 }).last.w, 80); console.log('ok  Nachtragen vergleicht nur mit früheren Trainings');
}
{ // Push, Pull, Beine viermal pro Woche: Ziel 4, Tage im Wechsel
  L.setNow('2026-01-27T10:00'); const S = mk(3); S.plans[0].perWeek = 4; L.syncGoal(S); assert.equal(L.streak(S).goal, 4);
  add(S, '2026-01-20', [[80, 8]], undefined, 'd2'); assert.equal(L.nextDay(S).id, 'd0'); S.plans[0].perWeek = null; L.syncGoal(S); assert.equal(L.streak(S).goal, 3); assert.equal(L.normalize(S).plans[0].perWeek, null);
  for (const [n, list] of Object.entries(L.TEMPLATES)) for (const x of list) { assert.ok(x.days.length <= +n); x.days.forEach((d) => assert.ok(L.D[d])); }
  console.log('ok  Drei Tage im Wechsel, viermal pro Woche');
}
{ // Drei Stufen: voll, halb, leicht
  const h = L.hits([L.LIB.klimmzuege]); assert.deepEqual([h.lat_o, h.bizeps_l, h.trapez_m, h.brust], [3, 2, 1, undefined]); assert.equal(L.hits([L.LIB.klimmzuege, L.LIB.lh_rudern]).trapez_m, 3);
  for (const e of Object.values(L.LIB)) { const all = [...e.prim, ...e.sec, ...e.ter]; assert.ok(e.prim.length, e.id); assert.equal(new Set(all).size, all.length, e.id); all.forEach((m) => assert.ok(L.GROUPS[m], e.id)); }
  const alt = L.normalize({ custom: { c1: { name: 'Alt', eq: 'ma', prim: ['ruecken'], sec: ['schultern'] } } }); assert.deepEqual(alt.custom.c1, { id: 'c1', name: 'Alt', eq: 'ma', prim: ['lat_o', 'lat_u', 'rauten', 'rotatoren'], sec: ['schulter_v', 'schulter_s', 'schulter_h'], ter: [], perSide: false, inc: 2.5 }); assert.deepEqual(L.normalize(JSON.parse(JSON.stringify(alt))).custom, alt.custom); assert.deepEqual(L.normalize({ schema: 2, custom: { c1: { name: 'Neu', prim: ['brust'], sec: ['bizeps'] } } }).custom.c1.prim, ['brust', 'brust_unten']); assert.deepEqual(L.normalize({ schema: 3, custom: { c1: { name: 'Neu', prim: ['brust'] } } }).custom.c1.prim, ['brust']); assert.equal(L.hits([L.LIB.hammercurls]).brachialis, 3);
  for (const m of Object.keys(L.GROUPS)) { assert.ok(Object.values(L.LIB).some((e) => e.prim.includes(m)), 'keine Übung für ' + m); assert.ok(L.MF[m] || L.MB[m], 'nicht gezeichnet: ' + m); assert.ok(L.areaOf(m), m); } console.log('ok  Muskeln in drei Stufen, alte eigene Übungen bleiben lesbar');
}
{ // Trophäen: Stufen, Seltenheit, Platin
  L.setNow('2026-03-02T10:00'); const S = mk(1); for (let i = 0; i < 6; i++) add(S, L.weekStart(new Date(Date.UTC(2026, 0, 12 + 7 * i, 12)).toISOString().slice(0, 10)), [[80 + 10 * i, 8]]);
  const T = L.trophies(S), by = Object.fromEntries(T.map((x) => [x.id, x])); assert.equal(new Set(T.map((x) => x.id)).size, T.length); assert.ok(by.s2.date && by.s4.date && !by.s8.date); assert.equal(by.s4.stufe, 1); assert.equal(by.r1.date, '2026-01-19'); assert.equal(by.p_serie.have, Object.values(by).filter((x) => x.group === 'serie' && x.stufe < 4 && x.date).length); assert.equal(by.p_serie.date, null);
  assert.ok(T.every((x) => x.stufe >= 0 && x.stufe <= 4 && x.sterne <= 3 && x.icon && x.desc && x.have <= x.need));
  assert.equal(L.trophies(L.emptyState()).filter((x) => x.date).length, 0); console.log('ok  Trophäen mit Stufe und Seltenheit, Platin erst ganz am Ende');
}
{ // Pausen
  const S = mk(), t0 = 1e12, s = add(S, '2026-01-10', [[80, 8], [80, 8], [80, 8], [80, 8]]); s.entries[0].sets.forEach((x, i) => (x.t = t0 + [0, 204e3, 208e3, 3e6][i]));
  assert.deepEqual(L.rests(S, [s]).map((x) => x.sec), [172]); // 204 s minus 8 × 4 s (schwere Übung); zu kurz und vergessen (über 30 Min.) zählen nicht
  s.entries[0].sets[1].s = t0 + 150e3; assert.deepEqual(L.rests(S, [s]).map((x) => [x.sec, x.exact]), [[150, true]]); delete s.entries[0].sets[1].s; // mit „Los“ genau
  s.entries[0].sets[3].t = t0 + 208e3 + 1500e3; assert.equal(L.rests(S, [s]).length, 2); s.entries[0].sets[3].t = t0 + 3e6; // langes Quatschen zählt mit
  s.entries[0].sets[0].warm = true; assert.equal(L.rests(S, [s]).length, 0); s.entries[0].sets[0].warm = false; s.entries[0].ss = true; assert.equal(L.rests(S, [s]).length, 0);
  for (const [id, w] of [['bankdruecken', 1], ['kreuzheben', 1], ['latzug', 1], ['schulterdruecken', 1], ['kniebeuge', 1], ['bizepscurls', 0], ['hammercurls', 0], ['seitheben', 0], ['butterfly', 0], ['beinstrecker', 0], ['trizeps_kabel', 0], ['wadenheben', 0]]) assert.equal(L.heavy(L.LIB[id]), !!w, id);
  console.log('ok  Pausen werden aus den Haken berechnet');
}
{ // Reserve
  const S = mk(); assert.equal(S.settings.reserve, false); const s = add(S, '2026-01-10', [[80, 8], [80, 8]]); s.entries[0].sets[0].rir = 2;
  const N = L.normalize(JSON.parse(JSON.stringify(S))); assert.equal(N.sessions.at(-1).entries[0].sets[0].rir, 2); assert.ok(!('rir' in N.sessions.at(-1).entries[0].sets[1]));
  for (const id of ['kreuzheben', 'bizepscurls']) for (const r of [0, 1, 2, 3]) for (const z of [true, false]) assert.ok(L.Coach.reserve(r, L.getEx(S, id), z).text);
  assert.equal(L.Coach.reserve(0, L.getEx(S, 'kreuzheben'), true).tone, 'hart'); assert.equal(L.Coach.reserve(0, L.getEx(S, 'bizepscurls'), true).tone, 'ok');
  console.log('ok  Reserve: standardmäßig aus, bleibt in der Sicherung, Trainer unterscheidet schwer und klein');
}
{ // Stillstand und Tipps
  const mkS = (ex, sets, n, gap = 3) => { const S = mk(); S.sessions = []; let d = '2026-01-05'; for (let i = 0; i < n; i++) { const s = add(S, d, sets); s.entries[0].ex = ex; d = L.addDays(d, gap); } L.setNow(d + 'T10:00'); return S; };
  let S = mkS('klimmzuege', [[0, 8], [0, 7], [0, 6]], 3); assert.equal(L.plateau(S, 'klimmzuege').n, 3);
  S = mkS('klimmzuege', [[0, 8], [0, 7], [0, 6]], 4); assert.equal(L.plateau(S, 'klimmzuege').n, 4); assert.match(L.Coach.tips(S, 'klimmzuege', L.plateau(S, 'klimmzuege'))[0].text, /5 Sätze mit 4/);
  S.sessions[3].entries[0].sets[2].r = 7; assert.equal(L.plateau(S, 'klimmzuege').n, 1); // mehr Wiederholungen insgesamt ist eine Steigerung
  S = mkS('bankdruecken', [[80, 8], [80, 8]], 5); S.sessions[2].entries[0].sets.forEach((x) => (x.w = 60)); assert.equal(L.plateau(S, 'bankdruecken').n, 4); // leichter Tag zählt nicht
  S = mkS('bankdruecken', [[80, 8]], 6, 25); assert.equal(L.plateau(S, 'bankdruecken').n, 1); // lange Pausen
  for (const id of Object.keys(L.LIB)) for (const [w, r] of [[0, 1], [0, 8], [0, 30], [10, 12], [100, 3], [2.5, 8]]) for (const n of [4, 7, 12]) { const S = mkS(id, [[w, r], [w, r]], n), p = L.plateau(S, id), T = L.Coach.tips(S, id, p); assert.ok(p.n === n && T.length && T.every((x) => x && x.head && x.why && x.src && !/NaN|undefined|Infinity/.test(JSON.stringify(x))), id + w + r + n + JSON.stringify(T)); }
  console.log('ok  Stillstand ab dem vierten Mal, Tipps für jede Übung');
}
{ // Ziel des Plans, Übungsliste
  const S = mk(), day1 = (k) => ({ name: k, items: L.D[k][1].map(([ex, sets, reps]) => ({ ex, sets, reps })) }), q = (g) => Object.fromEntries(L.planReps(S, [day1('push')], g).map((x) => [x.i.ex, x.to]));
  assert.deepEqual(q('beides'), { bankdruecken: 6 }); assert.deepEqual(q('muskeln'), {}); assert.equal(q('kraft').kh_schulterdruecken, 6); assert.equal(L.goalOf({}), 'beides');
  assert.deepEqual(L.planReps(S, [day1('pull')], 'beides'), []); // Kreuzheben ist schon schwer
  const E = Object.values(L.LIB), names = E.map((e) => e.name); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []); assert.ok(E.length >= 200, 'nur ' + E.length);
  for (const e of E) { const m = [...e.prim, ...e.sec, ...e.ter]; assert.ok(e.prim.length && m.every((k) => L.GROUPS[k]) && new Set(m).size === m.length, e.id); }
  assert.equal(L.LIB.plank.zeit, true); assert.equal(L.LIB.kh_pullover.perSide, false);
  console.log('ok  Ziel des Plans,', E.length, 'Übungen ohne Dopplungen');
}
{ // Neue Trophäen
  L.setNow('2026-12-29T10:00'); const S = mk(); S.sessions = []; let d = '2026-09-01'; for (let i = 0; i < 5; i++) { add(S, d, [[100, 8]]); d = L.addDays(d, 3); } add(S, d, [[102.5, 8]]); S.weights = [{ date: '2026-09-01', kg: 100 }];
  const c = add(S, '2026-12-25', [[0, 11]]); c.entries[0].ex = 'klimmzuege';
  const by = Object.fromEntries(L.trophies(S).map((x) => [x.id, x])); assert.equal(by.m_mauer.date, d); assert.ok(by.x100_bankdruecken.date && !by.x120_bankdruecken.date && by.b_bankdruecken.date && !by.b_kniebeuge.date && by.m_weihnacht.date && by.u10.date && !by.u20.date); assert.equal(by.u20.have, 11);
  S.sessions.push({ id: 'cc', date: '2026-12-27', start: 1, name: 'Cardio', entries: [], cardio: [{ type: 'Fahrrad', min: 65 }] }); const C = Object.fromEntries(L.trophies(S).map((x) => [x.id, x])); assert.ok(C.l60.date === '2026-12-27' && !C.l120.date && !C.cm5.date); for (let i = 1; i < 6; i++) S.sessions.push({ id: 'cd' + i, date: '2026-11-0' + i, start: 1, name: 'Cardio', entries: [], cardio: [{ type: 'Fahrrad', min: 60 }] }); const C2 = Object.fromEntries(L.trophies(S).map((x) => [x.id, x])); assert.equal(C2.cm5.date, '2026-11-05'); assert.ok(!C2.cm10.date && !C2.c10.date);
  for (const m of ['05', '06', '07', '09']) for (let i = 1; i < 11; i++) S.sessions.push({ id: 'u' + m + i, date: `2026-${m}-${String(i).padStart(2, '0')}`, start: 1, name: 'Cardio', entries: [], cardio: [{ type: 'Fahrrad', min: m === '06' && i === 1 ? 60 : 125 }] });
  const U = (x) => L.trophies(x).find((q) => q.id === 'u_cardio'); assert.equal(U(S).have, 1); S.sessions.find((x) => x.id === 'u061').cardio[0].min = 125; assert.equal(U(S).date, '2026-07-10'); assert.equal(U(S).stufe, 4); assert.equal(L.trophies(S).filter((q) => q.ultra).length, 3); add(S, '2026-12-20', [[180, 2]]).entries[0].ex = 'kniebeuge'; assert.ok(!L.trophies(S).find((q) => q.id === 'u_total').have); add(S, '2026-12-21', [[220, 1]]).entries[0].ex = 'kreuzheben'; assert.equal(L.trophies(S).find((q) => q.id === 'u_total').date, '2026-12-21');
  const T = L.trophies(L.emptyState()); assert.equal(new Set(T.map((x) => x.name)).size, T.length); assert.equal(new Set(T.map((x) => x.icon)).size, T.length); assert.equal(T.filter((x) => x.date).length, 0); console.log('ok ', T.length, 'Trophäen, jede mit eigenem Symbol');
}
{ const miss = Object.keys(L.LIB).filter((id) => !L.HOW[id] || L.HOW[id].length < 15), extra = Object.keys(L.HOW).filter((id) => !L.LIB[id]); assert.deepEqual([miss, extra], [[], []]); console.log('ok  Jede Übung hat eine Beschreibung'); }
{ const S = mk(); S.sessions = []; const s = add(S, '2026-03-01', [[0, 10], [10, 5]]); s.entries[0].ex = 'dips'; assert.equal(L.volume(S, s), 50); S.weights = [{ date: '2026-02-01', kg: 80 }]; assert.equal(L.volume(S, s), 76 * 10 + 86 * 5); s.entries[0].ex = 'liegestuetze'; assert.equal(Math.round(L.volume(S, s)), Math.round(51.2 * 10 + 61.2 * 5)); s.entries[0].ex = 'crunches'; assert.equal(L.volume(S, s), 50); s.entries[0].ex = 'kh_rudern'; assert.equal(L.volume(S, s), 100); S.meta.kh_rudern = { side: false }; assert.equal(L.volume(S, s), 50); console.log('ok  Körpergewicht anteilig (Dips 95 %, Liegestütze 64 %, Bauch 0), pro Hand umstellbar'); }
{ const S = mk(); const l = L.similar(S, 'klimmzuege').map((e) => e.id); assert.equal(l.length, 3); assert.ok(l.every((id) => !/klimm/.test(id)) && l.some((id) => /latzug|lat_/.test(id)), l.join()); console.log('ok  Ähnliche Übungen zu Klimmzügen:', l.join(', ')); }
{ const S = mk(); assert.equal(L.level(S).name, 'Lauch'); assert.equal(L.level(S).lv, 1); assert.equal(L.lvOf(L.epFor(25)), 25); assert.equal(L.lvOf(L.epFor(100) + 9e9), 100); assert.ok(L.epFor(2) >= 150 && L.epFor(2) <= 250);
  assert.ok(L.doubleDay('2027-01-02') && L.doubleDay('2027-01-03') && !L.doubleDay('2027-01-09') && !L.doubleDay('2026-11-01') && L.doubleDay('2026-11-07'));
  const r = L.rankFor(S, ['brust_oben']).slice(0, 5).map((x) => x.e.id); assert.ok(r.includes('kh_schraegbank'), r.join()); assert.equal(L.rankFor(S, ['brust_oben'])[0].best, 3);
  const T = L.trophies(L.emptyState()).filter((x) => x.group === 'legende'); assert.equal(T.length, 7); assert.ok(T.filter((x) => x.quote).every((x) => x.who));
  console.log('ok  Level, Muskelsuche, Legenden:', r.join(', ')); }
{ const v = [17, 350, 4200, 98000, 1e6].map((k) => L.compare(k, 3)); assert.ok(v.every((x) => x && !/einen eine |einen leere |undefined|NaN/.test(x)), v.join(' | '));
  for (let sd = 0; sd < 40; sd++) for (const k of [20, 999, 5500, 64000]) assert.ok(L.compare(k, sd).length > 10);
  assert.equal(L.milestone(1200).next[1], 'ein VW Golf'); assert.equal(L.milestone(50000).done[0], 45000);
  const S = mk(); add(S, '2026-01-10', [[80, 8], [80, 8]]); const pp = L.pushPull(S, S.sessions); assert.equal(pp.push, 2); assert.equal(pp.pull, 0);
  console.log('ok  Vergleiche, Marken, Drücken und Ziehen:', v[2]); }
{ // Trainer baut den Plan
  const G = L.CP_GOALS.map((g) => g[0]), all = Object.values(L.CP_POOL).flat(); all.forEach((id) => assert.ok(L.getEx(mk(), id), 'fehlt: ' + id));
  let n = 0;
  for (const where of ['gym', 'kh', 'kg']) for (const level of ['neu', 'mittel', 'lang']) for (let days = 2; days <= 6; days++) for (const mins of [45, 60, 75])
    for (const goals of [...G.map((g) => [g]), ['buehne', 'kraft'], ['bauch', 'abnehmen'], ['muskeln', 'kraft', 'abnehmen'], ['ausdauer', 'bauch']]) for (const avoid of [[], ['knie', 'ruecken'], ['schulter', 'klimmzuege', 'dips']]) {
      const focus = n % 3 ? [] : ['po', 'arme'], p = L.coachPlan({ goals, focus, days, mins, level, where, avoid }); n++;
      const ban = new Set(avoid.flatMap((k) => L.CP_BAN[k]));
      assert.equal(p.days.length, days);
      p.days.forEach((d) => { assert.ok(d.items.length >= (where === 'kg' ? 3 : 4), `${where} ${level} ${days} ${goals} ${avoid}: ${d.name} hat ${d.items.length}`); assert.equal(new Set(d.items.map((i) => i.ex)).size, d.items.length);
        d.items.forEach((i) => { const ex = L.getEx(mk(), i.ex); assert.ok(ex && !ban.has(i.ex)); assert.ok(where === 'gym' || (where === 'kh' ? ['kh', 'kg'] : ['kg']).includes(ex.eq), i.ex); assert.ok(i.sets >= 2 && i.sets <= 5 && i.reps >= 4); }); });
      if (where === 'gym' && level !== 'neu' && days >= 3 && goals.includes('muskeln') && !goals.includes('abnehmen') && !goals.includes('ausdauer')) { const S = mk(), fake = { entries: p.days.flatMap((d) => d.items.map((i) => ({ ex: i.ex, sets: Array.from({ length: i.sets }, () => ({ w: 10, r: 10, done: true })) }))), cardio: [], date: '2026-01-01' };
        const a = {}; fake.entries.forEach((e) => { const ar = L.areaOf(L.getEx(S, e.ex).prim[0]); a[ar] = (a[ar] || 0) + e.sets.length; }); for (const m of ['brust', 'ruecken', 'quads', 'schultern']) assert.ok(a[m] >= 4 && a[m] <= (m === "ruecken" ? 28 : 22), `${m}: ${a[m]} Sätze bei ${days} Tagen ${mins} Min ${avoid}`); }
    }
  const ex = L.coachPlan({ goals: ['buehne', 'kraft'], focus: ['schultern'], days: 4, mins: 75, level: 'lang', where: 'gym', avoid: [] });
  console.log('ok  Trainer baut Pläne,', n, 'Kombinationen geprüft. Beispiel:', ex.name, '|', ex.days.map((d) => d.name + ': ' + d.items.map((i) => `${i.ex} ${i.sets}x${i.reps}`).join(', ')).join(' || '));
}
{ // Level: Tempo, Abstieg, Pause
  const sim = (weeks, heavy) => { const S = mk(4); const end = L.addDays(new Date().toISOString().slice(0, 10), -1); for (let w = weeks; w >= 1; w--) for (let d = 0; d < 4; d++) { const dt = L.addDays(end, -w * 7 + d * 2 + 1); if (dt > end) continue; const kg = heavy ? 60 + (weeks - w) * 0.6 : 40; add(S, dt, [[kg, 8], [kg, 8], [kg, 8]], ['bankdruecken', 'kreuzheben', 'kniebeuge', 'klimmzuege'][d], 'd' + d); } S.goalLog = [{ from: '2020-01-06', goal: 4 }]; return L.level(S); };
  const a = sim(52, false), b = sim(78, true);
  console.log('ok  Level-Tempo: 1 Jahr nur regelmäßig = Level', a.lv, a.name, '| 1,5 Jahre stark =', b.lv, b.name);
  assert.ok(a.lv >= 25 && a.lv <= 60, 'regelmäßig 1 Jahr: ' + a.lv);
  const S = mk(); for (let i = 0; i < 40; i++) add(S, L.addDays('2026-08-01', i * 2), [[60, 8]]); const d0 = L.level(S); assert.ok(d0.losing > 0 || d0.lost > 0, 'Abstieg fehlt');
  S.pauses = [{ from: '2026-09-25', to: null }]; const d1 = L.level(S); assert.equal(d1.losing, 0); assert.ok(d1.ep >= d0.ep);
  console.log('ok  Abstieg nach Schonfrist:', d0.losing, 'EP weg; mit Pause eingefroren');
}
{ const S = mk(); S.sessions = []; for (let i = 0; i < 8; i++) { const s = add(S, L.addDays(L.today(), -7 * (8 - i)), [[60 + i * 2.5, 8]]); s.entries[0].ex = 'bankdruecken'; }
  const k = L.kurve(S, 'bankdruecken'); assert.ok(k, 'Kurve frei'); assert.ok(Math.abs(k.perMonth - 2.5 * (1 + 8 / 30) * 30.44 / 7) < 0.01, k.perMonth); assert.ok(k.r2 > 0.99);
  const S2 = mk(); S2.sessions = []; for (let i = 0; i < 5; i++) add(S2, L.addDays(L.today(), -7 * (6 - i)), [[60, 8]]); assert.equal(L.kurve(S2, S2.sessions[0].entries[0].ex), null);
  assert.equal(Math.round(L.epley({ w: 100, r: 20 }) * 10), Math.round(100 * 1.4 * 10)); console.log('ok  Kraftkurve: Epley, Regression, frei ab 6 Trainings über 4 Wochen'); }
{ const S = mk(); S.sessions = []; [[60, 8], [62.5, 8], [62.5, 7], [62.5, 6], [62.5, 7]].forEach((x, i) => add(S, L.addDays(L.today(), -7 * (5 - i)), [x, x, x]));
  assert.equal(L.target(S, 'bankdruecken', 8, 3).mode, 'same', 'ohne Trainer kein Neuaufbau');
  S.settings.trainer = true; S.trainerSince = L.addDays(L.today(), -35 + 7);
  assert.ok(L.trStalled(S, 'bankdruecken'), 'drei Trainings ohne Fortschritt');
  const t = L.target(S, 'bankdruecken', 8, 3); assert.equal(t.mode, 'reset'); assert.equal(t.sets[0].w, 57.5);
  const s = { id: 'neu', date: L.today(), start: Date.now(), entries: [{ ex: 'bankdruecken', n: 3, reps: 8, sets: [] }], cardio: [] }; L.trPrepare(S, s); assert.equal(S.trReset.bankdruecken, L.today());
  const S2 = mk(); S2.sessions = []; add(S2, L.addDays(L.today(), -7), [[60, 8], [60, 8], [60, 8]]); S2.settings.trainer = true;
  S2.trainerSince = L.addDays(L.today(), -35); assert.ok(L.trDeload(S2), 'sechste Woche ist leicht');
  const d = L.target(S2, 'bankdruecken', 8, 4); assert.equal(d.mode, 'deload'); assert.equal(d.sets.length, 2); assert.equal(d.sets[0].w, 60);
  S2.trainerSince = L.addDays(L.today(), -14); assert.ok(!L.trDeload(S2)); assert.equal(L.target(S2, 'bankdruecken', 8, 3).mode, 'up');
  S2.recovery = [{ date: L.today(), score: 20 }]; assert.equal(L.target(S2, 'bankdruecken', 8, 3).mode, 'hold'); assert.equal(L.target(S2, 'bankdruecken', 8, 3).sets[0].w, 60);
  console.log('ok  Trainer: Neuaufbau bei Stillstand, leichte Woche, rote Erholung hält das Gewicht'); }
// ---- Vergleich, Ziele, Erholung, Legenden
{
  const X = new Function(src + '\nreturn {vRank,V_BANK,V_KDK,V_LIEG,vAll,vText,vList,vFinish,vStrength,vFacts,vReady,vDay,vSets,VQ,V_TXT,goalState,goalSteps,recoveryMap,LEGENDS,legendDay,LIB,emptyState,normalize,trReport,trPrepare,newSession,today,addDays,compare,OBJ,D,areaOf,getEx,goalsOpen,setNow:(d)=>{NOW=()=>new Date(d)}};')();
  // Tabellen: gleich lang und fallend
  for (const T of [X.V_BANK, ...Object.values(X.V_KDK), X.V_LIEG]) for (const sx of ['m', 'w']) T[sx].forEach((r) => { assert.equal(r[2].length, r[3].length); r[3].slice(1).forEach((v, i) => assert.ok(v < r[3][i], r.join())); });
  const row = X.V_BANK.m[1]; assert.equal(X.vRank(row, 1.06).p, 50); assert.equal(X.vRank(row, 1.63).over, true); assert.equal(X.vRank(row, 0.5), null); assert.equal(X.vRank(row, 1.12).p, 57);
  const S = X.emptyState(); S.profile = { name: 'T', sex: 'm', born: new Date().getFullYear() - 27 }; S.weights = [{ date: X.today(), kg: 80 }]; S.settings.trainer = true; S.trainerSince = X.addDays(X.today(), -20);
  S.plans = [{ id: 'p', name: 'P', days: ['dv_pull', 'dv_push', 'dv_beine', 'dv_ok', 'arme', 'schultern_bauch', 'uk2'].map((k) => ({ id: k, name: X.D[k][0], items: X.D[k][1].map(([ex, sets, reps, opt]) => ({ ex, sets, reps, opt: !!opt })) })) }]; S.planId = 'p';
  let id = 0; const put = (ago, l, min = 80, card = 0) => S.sessions.push({ id: 'x' + id++, date: X.addDays(X.today(), -ago), start: +new Date(X.addDays(X.today(), -ago) + 'T08:00'), minutes: min, dayId: 'a', name: '', entries: l.map(([ex, w, r, n = 4]) => ({ ex, n, reps: r, sets: Array.from({ length: n }, () => ({ w, r, warm: false, done: true })) })), cardio: card ? [{ type: 'Laufband', min: card }] : [] });
  for (let k = 27; k >= 0; k -= 2) put(k, [['bankdruecken', 60 + (27 - k), 8], ['kreuzheben', 130, 5], ['kniebeuge', 110, 6], ['liegestuetze', 0, 35, 2], ['latzug', 50 + (27 - k), 10]], 125, 60);
  const all = X.vAll(S), txt = new Set(all.flatMap((f) => X.vList(f).map((g) => g(f)))); for (const q of txt) assert.ok(!/undefined|NaN|null|Infinity/.test(q), q); assert.ok(txt.size >= 100, 'nur ' + txt.size + ' Vergleiche');
  all.forEach((f) => { assert.ok(X.VQ[f.src], f.src); assert.ok(/\d.*%/.test(f.big), f.big); });
  const seen = S.sessions.map((s, i) => { const q = X.vFinish(S, s, i); assert.equal(q.main.k, 'kraft'); return X.vText(q.main, i) + X.vText(q.second, i); }); assert.ok(new Set(seen).size >= 12, 'zu viele Wiederholungen: ' + new Set(seen).size);
  const N = X.emptyState(); N.sessions = [S.sessions[S.sessions.length - 1]]; assert.ok(X.vFinish(N, N.sessions[0], 3).main); assert.equal(X.vStrength(N).length, 0);
  console.log(`ok  Vergleiche: ${txt.size} verschiedene Sätze für einen Nutzer, alle mit Quelle`);
  // Gewichtsvergleiche: in 20 Trainings mit gleichem Gewicht keine Wiederholung
  for (const w of [6000, 9500, 14000]) { const l = Array.from({ length: 12 }, (_, i) => X.compare(w, i).replace(/[\d.,]+/g, '')); assert.equal(new Set(l).size, 12, w + ''); } assert.ok(X.OBJ.length >= 90); X.OBJ.forEach((o) => assert.equal(o.length, 4));
  // Ziele
  const g = { id: 'g', ex: 'bankdruecken', w: 140, r: 1, by: X.addDays(X.today(), 120), d0: X.addDays(X.today(), -30), e0: 100 }, z = X.goalState(S, g); assert.equal(z.need, 140); assert.ok(['kurs', 'vorne'].includes(z.st), z.st); assert.ok(z.p > 0 && z.p < 1);
  assert.equal(X.goalState(S, { ...g, by: X.addDays(X.today(), 10), d0: X.addDays(X.today(), -90), e0: 60 }).st, 'hinten'); assert.equal(X.goalState(S, { ...g, w: 80, r: 8 }).st, 'geschafft'); assert.equal(X.goalState(S, { ...g, ex: 'beinpresse' }).st, 'neu');
  const st = X.goalSteps(S, g, 2.5); assert.ok(st.length >= 2 && st[st.length - 1].w === 140); st.slice(1).forEach((q, i) => assert.ok(q.w > st[i].w));
  S.goals = [{ ...g, by: X.addDays(X.today(), 10), d0: X.addDays(X.today(), -90), e0: 60 }]; const ns = X.trPrepare(S, X.newSession(S, { id: 'd', name: 'T', items: [{ ex: 'bankdruecken', sets: 3, reps: 8 }] })); assert.equal(ns.entries[0].n, 4); assert.ok(ns.entries[0].trPlus); assert.ok(X.trReport(S).length >= 2);
  console.log('ok  Eigene Ziele: Kurs, Zwischenziele, Trainer hilft nach');
  // Erholung: frisch rot, nach drei Tagen erholt
  const E = X.emptyState(), now = Date.now(); E.sessions = [{ ...S.sessions[S.sessions.length - 1], date: X.today(), start: now - 3 * 36e5, end: now - 36e5 }]; const m0 = X.recoveryMap(E, now); assert.ok(m0.brust.f > 0.9); assert.equal(Object.keys(X.recoveryMap(E, now + 72 * 36e5)).length, 0); assert.ok(X.recoveryMap(E, now + 24 * 36e5).brust.f < m0.brust.f);
  // Legenden: genau sieben, nur Übungen, die es gibt, gleiche Muskelbereiche
  assert.deepEqual(X.LEGENDS.map((l) => l.id), ['arnold', 'ronnie', 'ruehl', 'urs', 'haney', 'heath', 'yates']);
  X.LEGENDS.forEach((l) => Object.entries(l.ex).forEach(([a, q]) => q.forEach((e) => assert.ok(X.LIB[e], l.id + ' ' + e))));
  X.LEGENDS.forEach((l) => S.plans[0].days.forEach((d) => { const q = X.legendDay(S, l.id, d), ids = q.day.items.map((i) => i.ex); assert.equal(new Set(ids).size, ids.length, l.id + d.id); assert.ok(ids.length >= Math.min(4, d.items.filter((i) => !i.opt).length), l.id + ' ' + d.id + ' ' + ids); assert.equal(q.day.id, d.id); assert.ok(q.day.items.some((i) => !i.own), l.id + ' ' + d.id); const n = q.day.items.reduce((s, i) => s + i.sets, 0); assert.ok(n <= 32, l.id + ' ' + d.id + ' ' + n); }));
  console.log('ok  Erholung und „Heute mal anders“ mit sieben Vorbildern');
}

// ---- Einführung: Wer etwas Großes ändert, muss sie anpassen
{
  const T = new Function('window', 'VERSION', src + '\n' + fs.readFileSync(__dirname + '/tour.js', 'utf8') + '\nreturn {TOUR,TS,tourNeu,tourVer};')({ addEventListener() {} }, '0');
  const app = fs.readFileSync(__dirname + '/app.js', 'utf8'), ver = app.match(/VERSION = '([^']+)'/)[1], newest = app.slice(app.indexOf('const CHANGES = [')).split('\n')[1];
  T.TOUR.forEach((c) => { assert.ok(c.id && c.name && c.kurz); c.steps.forEach((s) => { assert.ok(T.TS[s.at], 'Szene fehlt: ' + s.at); assert.ok(s.t.length <= 190, 'Zu lang: ' + s.t); assert.equal(typeof s.el, 'function'); }); });
  assert.ok(newest.includes(`'${ver}'`), 'Neueste Änderung und VERSION passen nicht zusammen');
  if (ver.endsWith('.0')) assert.ok(T.TOUR.some((c) => c.steps.some((s) => s.neu === ver)) || /ohne Einführung/.test(newest), `Version ${ver}: Einführung in tour.js anpassen (neu: '${ver}') oder in CHANGES 'ohne Einführung' vermerken`);
  assert.equal(T.tourNeu(ver).length, 0); assert.ok(T.tourNeu('1.14.9').length >= 5); assert.ok(T.tourVer('1.16.0') > T.tourVer('1.9.9'));
  console.log(`ok  Einführung: ${T.TOUR.reduce((a, c) => a + c.steps.length, 0)} Schritte in ${T.TOUR.length} Kapiteln, passt zur Version ${ver}`);
}
