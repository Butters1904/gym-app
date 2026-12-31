// ---- Heute mal anders: gleiche Muskeln wie im Plan, aber mit Übungen, die diese Leute wirklich gemacht haben.
// Quellen: veröffentlichte Pläne und Trainingsvideos (muscleandstrength.com, barbend.com, generationiron.com, setforset.com, fitnessvolt.com, bodybuilding.com, greatestphysiques.com).
// Pro Bereich steht das Wichtigste vorn. sets und reps sind an ihren Stil angelehnt, aber machbar.
const LEGENDS = [
  { id: 'arnold', name: 'Arnold Schwarzenegger', kurz: 'Arnold', stil: 'Viele Sätze, große Grundübungen', sets: 4, reps: 10, ex: {
    brust: ['bankdruecken', 'schraegbank', 'kh_fliegende', 'dips', 'kh_pullover', 'kabel_fliegende'], ruecken: ['klimmzuege', 'lh_rudern', 'tbar', 'kabelrudern', 'kh_rudern', 'kreuzheben', 'klimmzuege_unter'], schultern: ['umsetzen_druecken', 'military', 'arnold', 'seitheben', 'kh_reverse', 'aufrechtes_rudern', 'kabel_seitheben'],
    nacken: ['aufrechtes_rudern', 'lh_shrugs'], bizeps: ['cheat_curls', 'bizepscurls', 'konzentration', 'lh_curls'], trizeps: ['enges_bank', 'trizeps_kabel', 'french_press', 'kh_trizeps_ueberkopf'], unterarm: ['reverse_curls', 'handgelenk_lh'],
    quads: ['kniebeuge', 'beinpresse', 'ausfall_lh', 'beinstrecker'], beinbeuger: ['kreuzheben_gestreckt', 'beinbeuger', 'good_mornings'], waden: ['wadenheben_esel', 'wadenheben', 'wadenheben_sitz'], bauch: ['crunches', 'reverse_crunches'] } },
  { id: 'ronnie', name: 'Ronnie Coleman', kurz: 'Ronnie', stil: 'Schwere freie Gewichte, 10 bis 15 Wiederholungen', sets: 4, reps: 12, ex: {
    brust: ['bankdruecken', 'schraegbank', 'negativbank', 'kh_bankdruecken', 'kh_schraegbank', 'kh_fliegende'], ruecken: ['kreuzheben', 'lh_rudern', 'tbar', 'kh_rudern', 'kabelrudern', 'latzug'], schultern: ['military', 'kh_schulterdruecken', 'frontheben', 'seitheben', 'seitheben_ma'],
    nacken: ['shrugs', 'lh_shrugs'], bizeps: ['lh_curls', 'preacher', 'kabelcurls', 'spider_curls'], trizeps: ['french_press', 'enges_bank', 'kh_trizeps_ueberkopf', 'dips_ma'],
    quads: ['kniebeuge', 'beinpresse', 'hackenschmidt', 'frontkniebeuge', 'ausfall_geh', 'beinstrecker'], beinbeuger: ['kreuzheben_gestreckt', 'beinbeuger', 'beinbeuger_sitz', 'beinbeuger_steh'], waden: ['wadenheben_esel', 'wadenheben_sitz'], bauch: ['crunches'] } },
  { id: 'ruehl', name: 'Markus Rühl', kurz: 'Markus Rühl', stil: 'Maschinen und Kabel, 8 bis 15 Wiederholungen', sets: 4, reps: 12, ex: {
    brust: ['brustpresse', 'schraegbank_mp', 'kabel_fliegende', 'butterfly', 'liegestuetze_schraeg'], ruecken: ['latzug', 'lat_maschine', 'rudern_einarmig_ma', 'lh_rudern', 'kh_rudern'], schultern: ['kh_schulterdruecken', 'schulter_mp', 'seitheben', 'kabel_seitheben', 'frontheben', 'kh_reverse', 'butterfly_reverse', 'aufrechtes_rudern'],
    nacken: ['shrugs', 'shrugs_ma'], bizeps: ['bizepscurls', 'konzentration'], trizeps: ['enges_bank', 'trizeps_kabel'], quads: ['beinstrecker', 'beinpresse', 'hackenschmidt'], beinbeuger: ['beinbeuger'], waden: [], bauch: [] } },
  { id: 'urs', name: 'Urs Kalecinski', kurz: 'Urs', stil: 'Maschinen und Kabel, sauber und kontrolliert', sets: 3, reps: 10, ex: {
    brust: ['kh_schraegbank', 'schraegbank_ma', 'schraegbank_mp', 'kabel_fly_sitz', 'brustpresse_einarmig'], ruecken: ['klimmzuege', 'rudermaschine', 'high_row', 'lat_maschine', 'tbar_ma', 'ueberzuege', 'kabelrudern', 'latzug'], schultern: ['schulterpresse', 'kabel_seitheben', 'seitheben_schraeg', 'kabel_reverse'],
    bizeps: ['preacher', 'hammer_seil', 'sz_curls', 'scott_kh', 'curls_21', 'kabelcurls'], trizeps: ['trizeps_ueberkopf', 'trizeps_kabel', 'dips_trizeps', 'trizeps_unter'],
    quads: ['beinpresse', 'goblet', 'adduktoren'], beinbeuger: ['beinbeuger_sitz', 'rdl', 'beinbeuger'], po: ['hip_thrusts', 'kickback_ma', 'abduktoren'], waden: [], bauch: [] } },
  { id: 'haney', name: 'Lee Haney', kurz: 'Lee Haney', stil: 'Muskeln reizen, nicht zerstören. 6 bis 10 Wiederholungen', sets: 4, reps: 8, ex: {
    brust: ['bankdruecken', 'schraegbank', 'kh_schraegbank', 'kh_fliegende', 'dips', 'kabel_fliegende'], ruecken: ['latzug', 'lh_rudern', 'tbar', 'kabelrudern', 'latzug_eng', 'kh_rudern'], schultern: ['military', 'seitheben', 'aufrechtes_rudern'],
    nacken: ['aufrechtes_rudern'], bizeps: ['lh_curls', 'preacher', 'schraegbank_curls', 'konzentration'], trizeps: ['trizeps_kabel', 'french_press', 'kh_trizeps_ueberkopf', 'trizeps_unter'],
    quads: ['kniebeuge', 'beinpresse', 'beinstrecker'], beinbeuger: ['beinbeuger', 'kreuzheben_gestreckt'], waden: ['wadenheben', 'wadenheben_sitz'], bauch: ['beinheben', 'situps'] } },
  { id: 'heath', name: 'Phil Heath', kurz: 'Phil Heath', stil: 'Zum Schluss FST-7: 7 Sätze mit 30 bis 45 Sekunden Pause', sets: 3, reps: 10, fst: true, ex: {
    brust: ['kh_schraegbank', 'brustpresse', 'schraegbank_ma', 'butterfly', 'dips', 'kabel_unten'], ruecken: ['klimmzuege', 'tbar', 'lh_rudern', 'kh_rudern', 'klimmzuege_unter', 'ueberzuege'], schultern: ['schulter_mp', 'frontheben', 'aufrechtes_rudern', 'seitheben'],
    nacken: ['shrugs', 'lh_shrugs'], bizeps: ['sz_curls', 'hammercurls', 'konzentration', 'preacher'], trizeps: ['trizeps_kabel', 'enges_bank', 'french_press'],
    quads: ['frontkniebeuge', 'hackenschmidt', 'beinpresse', 'beinstrecker'], beinbeuger: ['kreuzheben_gestreckt', 'beinbeuger_sitz', 'beinbeuger'], waden: ['wadenheben', 'wadenheben_sitz'], bauch: [] } },
  { id: 'yates', name: 'Dorian Yates', kurz: 'Dorian Yates', stil: 'Ein leichterer Satz, dann einer bis ans Limit', sets: 2, reps: 8, ex: {
    brust: ['schraegbank', 'brustpresse', 'kh_schraeg_fliegende', 'kabel_fliegende'], ruecken: ['ueberzug_ma', 'latzug_unter', 'yates_row', 'rudern_einarmig_ma', 'rueckenstrecker', 'kreuzheben'], schultern: ['schulter_mp', 'seitheben', 'kabel_seitheben', 'butterfly_reverse', 'kh_reverse'],
    nacken: ['shrugs'], bizeps: ['schraegbank_curls', 'sz_curls', 'preacher', 'konzentration'], trizeps: ['trizeps_kabel', 'french_press', 'trizeps_einarmig'],
    quads: ['beinstrecker', 'beinpresse', 'hackenschmidt'], beinbeuger: ['beinbeuger', 'kreuzheben_gestreckt', 'beinbeuger_steh'], waden: ['wadenheben', 'wadenheben_sitz'], bauch: ['kabel_crunches', 'beinheben'] } }
];
const LEG_NEAR = { po: ['beinbeuger', 'quads'], nacken: ['schultern'], unterarm: ['bizeps'] };
// Baut den Tag um: gleiche Muskeln in gleicher Reihenfolge. Gibt es für einen Muskel keine belegte Übung, bleibt die aus dem Plan.
function legendDay(S, id, d) {
  const L = LEGENDS.find((x) => x.id === id), src = (d?.items || []).filter((i) => !i.opt).slice(0, 8); if (!L || !src.length) return null;
  const ban = new Set((S.coachAnswers?.avoid || []).flatMap((k) => CP_BAN[k] || [])), used = new Set(), areaCount = {};
  const next = (a) => (L.ex[a] || []).find((q) => LIB[q] && !used.has(q) && !ban.has(q));
  const items = src.map((i) => {
    const a = areaOf(getEx(S, i.ex).prim[0]); let q = next(a); for (const n of LEG_NEAR[a] || []) q ||= next(n);
    const ex = q || (used.has(i.ex) ? null : i.ex); if (!ex) return null; used.add(ex); areaCount[a] = (areaCount[a] || 0) + 1;
    const small = ['bauch', 'waden'].includes(a), Z = LIB[ex]?.zeit;
    return { ex, sets: q ? L.sets : i.sets, reps: q && !Z ? (small ? Math.max(L.reps, 12) : ex === 'kreuzheben' ? Math.min(L.reps, 8) : L.reps) : i.reps, ss: false, own: !q };
  }).filter(Boolean);
  // FST-7: die letzte passende Isolationsübung bekommt sieben kurze Sätze
  if (L.fst) { const k = items.map((q, i) => [q, i]).reverse().find(([q]) => !q.own && !heavy(getEx(S, q.ex))); if (k) { k[0].sets = 7; k[0].fst = true; } }
  return { L, day: { id: d.id, name: `${d.name} wie ${L.kurz}`, cardio: d.cardio || null, items } };
}
