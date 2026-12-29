// ---- Trainer baut den Plan: aus Zielen, Schwerpunkt, Tagen, Dauer, Erfahrung, Ort und dem, was weg soll.
// Feste Regeln, kein Internet. Grundlage: jeder Muskel möglichst zweimal pro Woche (Schoenfeld 2016),
// etwa 10 bis 20 Sätze pro Muskel und Woche (Schoenfeld 2017), schwere Grundübung mit 3 bis 6 Wiederholungen für Kraft,
// beim Abnehmen Krafttraining behalten und Cardio dazu.
const CP_GOALS = [['muskeln', 'Muskeln aufbauen'], ['buehne', 'Auf die Bühne'], ['kraft', 'Mehr Kraft'], ['abnehmen', 'Abnehmen'], ['bauch', 'Bauch und Sixpack'], ['ausdauer', 'Ausdauer'], ['fit', 'Fit und gesund']];
const CP_FOCUS = [['brust', 'Brust'], ['ruecken', 'Rücken'], ['schultern', 'Schultern'], ['arme', 'Arme'], ['bauch', 'Bauch'], ['beine', 'Beine'], ['po', 'Po'], ['waden', 'Waden']];
const CP_AVOID = [['knie', 'Knie schonen'], ['ruecken', 'Rücken schonen'], ['schulter', 'Schulter schonen'], ['kniebeuge', 'Keine Kniebeuge'], ['kreuzheben', 'Kein Kreuzheben'], ['klimmzuege', 'Keine Klimmzüge'], ['dips', 'Keine Dips'], ['ausfall', 'Keine Ausfallschritte']];
const CP_LEVEL = [['neu', 'Neu dabei', 'Weniger als ein halbes Jahr'], ['mittel', 'Schon eine Weile', 'Ein halbes bis zwei Jahre'], ['lang', 'Schon lange', 'Mehr als zwei Jahre']];
const CP_WHERE = [['gym', 'Im Fitnessstudio', 'Mit Maschinen, Kabeln und Hanteln'], ['kh', 'Zuhause mit Kurzhanteln', 'Kurzhanteln und eine Bank'], ['kg', 'Ohne Geräte', 'Nur mit dem eigenen Körper']];
// Übungen pro Bewegung, die beste zuerst. Neue fangen an Maschinen an, die sind leichter zu lernen.
const CP_POOL = {
  squat: ['kniebeuge', 'hackenschmidt', 'beinpresse', 'pendulum', 'goblet', 'kniebeuge_kg'],
  squatNew: ['beinpresse', 'hackenschmidt', 'goblet', 'kniebeuge', 'kniebeuge_kg'],
  hingeNew: ['rdl_kh', 'hip_thrusts', 'rdl', 'hip_thrust_ma', 'pull_through', 'glute_bridge'],
  vPullNew: ['latzug', 'lat_maschine', 'latzug_neutral', 'latzug_einarmig', 'klimmzuege_negativ', 'kh_pullover', 'klimmzuege'],
  single: ['split_kh', 'ausfall_rueck', 'step_ups', 'split_squats', 'ausfallschritte'],
  hinge: ['rdl', 'kreuzheben', 'rdl_kh', 'hip_thrusts', 'hip_thrust_ma', 'pull_through', 'kb_swings', 'rdl_einbeinig', 'glute_bridge'],
  glute: ['hip_thrusts', 'hip_thrust_ma', 'kickback_ma', 'po_kickbacks', 'glute_bridge', 'hip_thrust_ein'],
  hamIso: ['beinbeuger_sitz', 'beinbeuger', 'nordic', 'rdl_einbeinig'],
  quadIso: ['beinstrecker', 'beinstrecker_ein', 'goblet', 'wandsitzen'],
  abd: ['abduktoren', 'abduktion_kabel'],
  calf: ['wadenheben', 'wadenheben_sitz', 'wadenheben_kh', 'wadenheben_kg'],
  hPush: ['kh_bankdruecken', 'bankdruecken', 'brustpresse', 'floor_press', 'liegestuetze'],
  incline: ['kh_schraegbank', 'schraegbank_ma', 'schraegbank', 'liegestuetze_erhoeht'],
  chestIso: ['kabel_fliegende', 'butterfly', 'kabel_unten', 'kh_fliegende', 'liegestuetze_schraeg'],
  vPush: ['kh_schulterdruecken', 'schulterpresse', 'landmine_press', 'pike_pushups'],
  lateral: ['kabel_seitheben', 'seitheben', 'seitheben_ma'],
  rear: ['butterfly_reverse', 'face_pulls', 'kh_reverse', 'invertiertes_rudern', 'band_pull_aparts'],
  vPull: ['latzug', 'klimmzuege', 'lat_maschine', 'latzug_einarmig', 'latzug_neutral', 'kh_pullover', 'klimmzuege_neutral', 'klimmzuege_negativ'],
  hPull: ['kabelrudern', 'rudern_brust_ein', 'rudermaschine', 'kh_rudern', 'tbar_ma', 'lh_rudern', 'invertiertes_rudern'],
  biceps: ['bayesian', 'curls_aufgelegt', 'kabelcurls', 'bizepscurls', 'preacher', 'sz_curls', 'klimmzuege_unter'],
  brach: ['hammercurls', 'hammer_seil'],
  triceps: ['trizeps_ueberkopf', 'trizeps_seil', 'kh_trizeps_ueberkopf', 'trizeps_kabel', 'dips_trizeps', 'liegestuetze_eng', 'bank_dips'],
  back: ['rueckenstrecker', 'rueckenstrecker_ma', 'superman', 'bird_dog'],
  abs: ['kabel_crunches', 'beinheben', 'crunch_maschine', 'ab_wheel', 'reverse_crunches', 'dead_bug', 'plank', 'pallof']
};
const CP_DAYS = {
  gkA: ['Ganzkörper A', ['squat', 'hPush', 'vPull', 'hinge', 'lateral', 'triceps', 'abs']],
  gkB: ['Ganzkörper B', ['hinge', 'incline', 'hPull', 'single', 'vPush', 'biceps', 'calf']],
  gkC: ['Ganzkörper C', ['squat', 'hPush', 'vPull', 'glute', 'rear', 'biceps', 'abs']],
  okA: ['Oberkörper A', ['hPush', 'hPull', 'vPush', 'vPull', 'lateral', 'triceps', 'biceps', 'rear']],
  ukA: ['Unterkörper A', ['squat', 'hinge', 'single', 'hamIso', 'quadIso', 'calf', 'abs']],
  okB: ['Oberkörper B', ['incline', 'vPull', 'hPull', 'chestIso', 'lateral', 'biceps', 'triceps', 'rear']],
  ukB: ['Unterkörper B', ['hinge', 'squat', 'glute', 'hamIso', 'abd', 'calf', 'abs']],
  push: ['Push', ['hPush', 'incline', 'vPush', 'lateral', 'chestIso', 'triceps', 'triceps']],
  pull: ['Pull', ['vPull', 'hPull', 'vPull', 'rear', 'biceps', 'brach', 'hPull']],
  beine: ['Beine', ['squat', 'hinge', 'single', 'hamIso', 'quadIso', 'calf', 'abs']]
};
const CP_SPLIT = { 2: ['gkA', 'gkB'], 3: ['gkA', 'gkB', 'gkC'], 4: ['okA', 'ukA', 'okB', 'ukB'], 5: ['okA', 'ukA', 'push', 'pull', 'beine'], 6: ['push', 'pull', 'beine', 'push', 'pull', 'beine'] };
const CP_SPLITNAME = { 2: 'Ganzkörper', 3: 'Ganzkörper', 4: 'Oberkörper, Unterkörper', 5: 'Oben, unten, Push, Pull, Beine', 6: 'Push, Pull, Beine zweimal' };
const CP_FOCUSPAT = { brust: ['chestIso', 'incline'], ruecken: ['hPull', 'vPull'], schultern: ['lateral', 'rear'], arme: ['biceps', 'triceps'], bauch: ['abs'], beine: ['quadIso', 'hamIso'], po: ['glute', 'abd'], waden: ['calf'] };
const CP_COMPOUND = ['squat', 'squatNew', 'single', 'hinge', 'hingeNew', 'vPullNew', 'hPush', 'incline', 'vPush', 'vPull', 'hPull'];
// Was bei welchem Häkchen rausfliegt
const CP_BAN = {
  knie: ['kniebeuge', 'frontkniebeuge', 'kniebeuge_kg', 'sissy_squats', 'pistol', 'split_kh', 'split_squats', 'ausfall_rueck', 'ausfallschritte', 'step_ups', 'pendulum', 'goblet', 'wandsitzen', 'beinstrecker'],
  ruecken: ['kniebeuge', 'kreuzheben', 'rdl', 'good_mornings', 'lh_rudern', 'kb_swings', 'rdl_kh', 'rdl_einbeinig', 'ab_wheel'],
  schulter: ['bankdruecken', 'dips_trizeps', 'kh_schulterdruecken', 'schulterpresse', 'pike_pushups', 'aufrechtes_rudern', 'trizeps_ueberkopf', 'kh_trizeps_ueberkopf', 'bank_dips'],
  kniebeuge: ['kniebeuge', 'frontkniebeuge'], kreuzheben: ['kreuzheben'], klimmzuege: ['klimmzuege', 'klimmzuege_neutral', 'klimmzuege_negativ', 'klimmzuege_unter'], dips: ['dips', 'dips_trizeps', 'bank_dips'], ausfall: ['split_kh', 'split_squats', 'ausfall_rueck', 'ausfallschritte']
};
// Gleiche Bewegung, anderes Gerät: nicht zweimal am selben Tag
const CP_FAM = { hip_thrusts: 'ht', hip_thrust_ma: 'ht', hip_thrust_ein: 'ht', glute_bridge: 'ht', rdl: 'rdl', rdl_kh: 'rdl', rdl_einbeinig: 'rdl', kreuzheben: 'rdl', beinbeuger: 'bb', beinbeuger_sitz: 'bb', seitheben: 'sh', kabel_seitheben: 'sh', seitheben_ma: 'sh', latzug: 'lz', lat_maschine: 'lz', latzug_neutral: 'lz', latzug_einarmig: 'lz', klimmzuege: 'kz', klimmzuege_neutral: 'kz', klimmzuege_negativ: 'kz', klimmzuege_unter: 'kz', kabelrudern: 'ru', rudermaschine: 'ru', rudern_brust_ein: 'ru', kh_rudern: 'ru', tbar_ma: 'ru', lh_rudern: 'ru', kh_bankdruecken: 'bd', bankdruecken: 'bd', brustpresse: 'bd', floor_press: 'bd', kh_schraegbank: 'sb', schraegbank_ma: 'sb', schraegbank: 'sb' };
// Was an welchem Tag dazukommen darf: Bizeps an Zug-Tage, Trizeps an Drück-Tage
const CP_ONLY = { push: ['chestIso', 'incline', 'lateral', 'triceps', 'abs'], pull: ['hPull', 'vPull', 'rear', 'biceps', 'abs'] };
function coachPlan(a) {
  const goals = a.goals?.length ? a.goals : ['muskeln'], has = (g) => goals.includes(g), n = Math.min(6, Math.max(2, a.days || 3)), lvl = a.level || 'neu', where = a.where || 'gym';
  const ban = new Set((a.avoid || []).flatMap((k) => CP_BAN[k] || []));
  const ok = (id) => LIB[id] && !ban.has(id) && (where === 'gym' || (where === 'kh' ? ['kh', 'kg'] : ['kg']).includes(LIB[id].eq)) && !(where === 'kh' && /klimm/.test(id)) && !(where === 'gym' && id === 'kh_pullover');
  const cardio = has('abnehmen') || has('ausdauer'), stage = has('buehne'), strong = has('kraft'), size = has('muskeln') || stage;
  let cap = { 45: 5, 60: 6, 75: 7 }[a.mins || 60] || 6; if (lvl === 'neu') cap = Math.min(cap, 5); if (cardio) cap -= 1; if (stage && cap < 8 && (a.mins || 60) >= 60) cap += 1; if (has('fit') && !size && !strong) cap = Math.min(cap, 5); if (n >= 5) cap = Math.min(cap, 6);
  const used = {}, pick = (pat, fams) => { const pool = CP_POOL[lvl === 'neu' && ['squat', 'hinge', 'vPull'].includes(pat) ? pat + 'New' : pat].filter(ok); if (!pool.length) return null; const k = used[pat] || 0, span = CP_COMPOUND.includes(pat) ? pool.length : Math.min(2, pool.length);
    for (let t = 0; t < pool.length; t++) { const id = pool[(k + t) % (t < span ? span : pool.length)]; if (!fams.has(CP_FAM[id] || id)) { used[pat] = k + 1; return id; } } return null; };
  const focusPats = (a.focus || []).flatMap((f) => CP_FOCUSPAT[f] || []);
  const days = CP_SPLIT[n].map((key, di) => {
    const [name, slots] = CP_DAYS[key];
    let list = slots.slice(0, cap);
    // Schwerpunkt: eine Übung mehr dafür an Tagen, die dazu passen (Oberkörper-Muster an Oberkörper-Tagen und umgekehrt)
    const legDay = slots.includes('squat') || slots.includes('hinge'), upDay = slots.includes('hPush') || slots.includes('vPull') || slots.includes('incline');
    focusPats.forEach((p) => { if (CP_ONLY[key.replace(/\d/, '')] && !CP_ONLY[key].includes(p)) return; const leg = ['quadIso', 'hamIso', 'glute', 'abd', 'calf'].includes(p); if ((leg && legDay) || (!leg && p !== 'abs' && upDay) || (p === 'abs' && di % 2 === 0)) if (list.filter((q) => q === p).length < (CP_COMPOUND.includes(p) ? 2 : 1) && list.length < cap + 1) list.push(p); });
    if (has('bauch') && !list.includes('abs')) { if (list.length < cap + 1) list.push('abs'); else { const k = list.map((q, i) => [q, i]).reverse().find(([q]) => !CP_COMPOUND.includes(q) && !focusPats.includes(q)); if (k) list[k[1]] = 'abs'; else list.push('abs'); } }
    const want = list.length; list = [...list, ...slots.slice(cap)]; // fällt eine Bewegung weg, rückt die nächste nach
    const seen = new Set(), items = [];
    // Reicht es trotzdem nicht (zum Beispiel ohne Geräte und ohne Klimmzüge), helfen Rumpf und Rücken aus
    list = [...list, 'back', 'abs', 'glute', 'calf'];
    list.forEach((pat, k) => { if (items.length >= (k >= list.length - 4 ? Math.min(want, 4) : want)) return; const id = pick(pat, seen); if (!id || seen.has(CP_FAM[id] || id)) return; seen.add(CP_FAM[id] || id);
      const comp = CP_COMPOUND.includes(pat), first = !items.some((x) => CP_COMPOUND.includes(x.pat)) && comp, ex = LIB[id];
      let sets = lvl === 'neu' ? (comp ? 3 : 2) : lvl === 'lang' && k < 1 ? 4 : 3, reps;
      if (ex.zeit) reps = 30; else if (pat === 'abs') reps = 12; else if (pat === 'calf') reps = 12;
      else if (comp) reps = strong && first && ex.eq !== 'kg' ? (size ? 5 : 4) : strong && !size ? 6 : 10; else reps = 12;
      if (strong && first && ex.eq !== 'kg') sets = lvl === 'neu' ? 3 : 4;
      if (focusPats.includes(pat) && !comp) sets += 1;
      if (ex.eq === 'kg' && comp && !ex.zeit) reps = /klimm/.test(id) ? 6 : Math.max(reps, 8);
      if (pat === 'single') reps = Math.max(reps, 8);
      if (['kreuzheben', 'sumo', 'trapbar', 'rack_pulls'].includes(id)) { reps = strong ? 5 : 6; sets = Math.min(sets, lvl === 'neu' ? 2 : 3); } // schwer heben nur mit wenigen Wiederholungen, sonst leidet die Technik
      items.push({ pat, ex: id, sets: Math.min(sets, 5), reps, ss: false });
    });
    return { id: uid(), name: n === 6 && di >= 3 ? `${name} 2` : name, cardio: cardio ? { type: where === 'gym' ? (has('ausdauer') ? 'Rudergerät' : 'Crosstrainer') : 'Laufen draußen', min: has('ausdauer') ? 25 : lvl === 'neu' ? 15 : 20 } : null, items: items.map(({ pat, ...x }) => x) };
  });
  const goal = strong && !size && !cardio ? 'kraft' : strong ? 'beides' : 'muskeln';
  const why = [`${n} Tage ${CP_SPLITNAME[n]}: ${n <= 3 ? 'jedes Mal der ganze Körper, so kommt jeder Muskel mehrmals pro Woche dran.' : 'jeder Muskel zweimal pro Woche, das bringt am meisten.'}`];
  if (strong) why.push('Kraft: Die erste Grundübung am Tag ist schwer, mit 4 bis 6 Wiederholungen und langen Pausen.');
  if (size) why.push(stage ? 'Bühne: viele Sätze, dazu Isolationsübungen, damit jeder Muskel voll ausgearbeitet wird.' : 'Muskeln: meist 8 bis 12 Wiederholungen, nah ans Ende, aber sauber.');
  if (has('abnehmen')) why.push('Abnehmen: Krafttraining bleibt, damit die Muskeln bleiben. Cardio am Ende hilft. Das Meiste macht aber die Ernährung, also ein kleines Kalorienminus.');
  if (has('ausdauer')) why.push('Ausdauer: 25 Minuten Cardio nach dem Krafttraining.');
  if (has('bauch')) why.push('Bauch: an jedem Tag eine Bauchübung. Sichtbar wird das Sixpack erst mit wenig Körperfett, also hängt viel an der Ernährung.');
  if (has('fit')) why.push('Fit und gesund: kurz und regelmäßig. Zwei bis drei Mal pro Woche reichen dafür schon.');
  if (a.focus?.length) why.push(`Schwerpunkt ${a.focus.map((f) => CP_FOCUS.find((q) => q[0] === f)[1]).join(', ')}: dafür gibt es extra Übungen und Sätze.`);
  if (lvl === 'neu') why.push('Für den Anfang weniger Sätze und mehr Maschinen. Steigern kommt von allein.');
  if (['knie', 'ruecken', 'schulter'].some((k) => a.avoid?.includes(k))) why.push('Übungen, die das Gelenk stark belasten, sind raus. Bei Schmerzen bitte vorher ärztlich abklären lassen.');
  const SH = { muskeln: 'Muskelaufbau', buehne: 'Bühne', kraft: 'Kraft', abnehmen: 'Abnehmen', bauch: 'Bauch', ausdauer: 'Ausdauer', fit: 'Fitness' }, gn = goals.map((g) => SH[g]);
  return { id: uid(), name: `${gn.length > 1 ? gn.slice(0, -1).join(', ') + ' und ' + gn[gn.length - 1] : gn[0]}, ${n} Tage`, perWeek: null, goal, made: { ...a, goals }, why, days };
}
