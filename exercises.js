// Muskelgruppen und eingebaute Übungen
const GROUPS = {
  brust: 'Brust', schultern: 'Schultern', trizeps: 'Trizeps', ruecken: 'Rücken', trapez: 'Nacken', unterer: 'Unterer Rücken',
  bizeps: 'Bizeps', unterarm: 'Unterarme', bauch: 'Bauch', quads: 'Oberschenkel', beinbeuger: 'Beinbeuger', po: 'Po', waden: 'Waden'
};
const EQUIP = { lh: 'Langhantel', kh: 'Kurzhanteln', ma: 'Maschine', ka: 'Kabelzug', kg: 'Körpergewicht' };
const INC = { lh: 2.5, kh: 2, ma: 2.5, ka: 2.5, kg: 2.5 };
// id: [Name, Gerät, Hauptmuskeln, Nebenmuskeln, Gewicht pro Seite?]
const LIB_RAW = {
  bankdruecken: ['Bankdrücken', 'lh', ['brust'], ['schultern', 'trizeps']],
  kh_bankdruecken: ['Kurzhantel-Bankdrücken', 'kh', ['brust'], ['schultern', 'trizeps']],
  schraegbank: ['Schrägbankdrücken', 'lh', ['brust', 'schultern'], ['trizeps']],
  kh_schraegbank: ['Kurzhantel-Schrägbank', 'kh', ['brust', 'schultern'], ['trizeps']],
  brustpresse: ['Brustpresse', 'ma', ['brust'], ['schultern', 'trizeps']],
  butterfly: ['Butterfly', 'ma', ['brust'], ['schultern']],
  kabel_fliegende: ['Fliegende am Kabel', 'ka', ['brust'], ['schultern'], 1],
  kh_fliegende: ['Kurzhantel-Fliegende', 'kh', ['brust'], ['schultern']],
  dips: ['Dips', 'kg', ['brust', 'trizeps'], ['schultern']],
  liegestuetze: ['Liegestütze', 'kg', ['brust'], ['trizeps', 'schultern']],
  schulterdruecken: ['Schulterdrücken', 'lh', ['schultern'], ['trizeps']],
  kh_schulterdruecken: ['Kurzhantel-Schulterdrücken', 'kh', ['schultern'], ['trizeps']],
  schulterpresse: ['Schulterpresse', 'ma', ['schultern'], ['trizeps']],
  seitheben: ['Seitheben', 'kh', ['schultern'], ['trapez']],
  kabel_seitheben: ['Seitheben am Kabel', 'ka', ['schultern'], [], 1],
  butterfly_reverse: ['Butterfly Reverse', 'ma', ['schultern'], ['trapez', 'ruecken']],
  face_pulls: ['Face Pulls', 'ka', ['schultern'], ['trapez']],
  shrugs: ['Shrugs', 'kh', ['trapez'], ['unterarm']],
  trizeps_kabel: ['Trizepsdrücken am Kabel', 'ka', ['trizeps'], []],
  trizeps_ueberkopf: ['Trizeps über Kopf am Kabel', 'ka', ['trizeps'], []],
  french_press: ['French Press', 'lh', ['trizeps'], []],
  enges_bank: ['Enges Bankdrücken', 'lh', ['trizeps'], ['brust', 'schultern']],
  klimmzuege: ['Klimmzüge', 'kg', ['ruecken'], ['bizeps', 'unterarm']],
  latzug: ['Latzug', 'ka', ['ruecken'], ['bizeps']],
  latzug_eng: ['Latzug, enger Griff', 'ka', ['ruecken'], ['bizeps']],
  latzug_einarmig: ['Latzug einarmig, Kabel oben', 'ka', ['ruecken'], ['bizeps'], 1],
  lat_maschine: ['Lat-Maschine', 'ma', ['ruecken'], ['bizeps']],
  ueberzuege: ['Überzüge am Kabel', 'ka', ['ruecken'], ['trizeps']],
  lh_rudern: ['Langhantelrudern', 'lh', ['ruecken'], ['trapez', 'bizeps', 'unterer']],
  kh_rudern: ['Kurzhantelrudern einarmig', 'kh', ['ruecken'], ['bizeps', 'trapez']],
  kabelrudern: ['Rudern am Kabel', 'ka', ['ruecken'], ['trapez', 'bizeps']],
  rudermaschine: ['Rudern an der Maschine', 'ma', ['ruecken'], ['trapez', 'bizeps']],
  tbar: ['T-Bar-Rudern', 'lh', ['ruecken'], ['trapez', 'bizeps', 'unterer']],
  kreuzheben: ['Kreuzheben', 'lh', ['unterer', 'ruecken', 'po'], ['beinbeuger', 'trapez', 'unterarm']],
  rueckenstrecker: ['Rückenstrecker', 'kg', ['unterer'], ['po', 'beinbeuger']],
  bizepscurls: ['Bizepscurls', 'kh', ['bizeps'], ['unterarm']],
  sz_curls: ['SZ-Curls', 'lh', ['bizeps'], ['unterarm']],
  hammercurls: ['Hammercurls', 'kh', ['bizeps', 'unterarm'], []],
  kabelcurls: ['Curls am Kabel', 'ka', ['bizeps'], ['unterarm']],
  preacher: ['Curls an der Maschine', 'ma', ['bizeps'], []],
  handgelenk: ['Handgelenkcurls', 'kh', ['unterarm'], []],
  kniebeuge: ['Kniebeuge', 'lh', ['quads', 'po'], ['beinbeuger', 'unterer']],
  beinpresse: ['Beinpresse', 'ma', ['quads'], ['po', 'beinbeuger']],
  hackenschmidt: ['Hackenschmidt', 'ma', ['quads'], ['po']],
  beinstrecker: ['Beinstrecker', 'ma', ['quads'], []],
  ausfallschritte: ['Ausfallschritte', 'kh', ['quads', 'po'], ['beinbeuger']],
  split_squats: ['Bulgarian Split Squats', 'kh', ['quads', 'po'], ['beinbeuger']],
  rdl: ['Rumänisches Kreuzheben', 'lh', ['beinbeuger', 'po'], ['unterer']],
  beinbeuger: ['Beinbeuger', 'ma', ['beinbeuger'], ['waden']],
  hip_thrusts: ['Hip Thrusts', 'lh', ['po'], ['beinbeuger']],
  abduktoren: ['Abduktoren', 'ma', ['po'], []],
  adduktoren: ['Adduktoren', 'ma', ['quads'], []],
  wadenheben: ['Wadenheben', 'ma', ['waden'], []],
  crunches: ['Crunches', 'kg', ['bauch'], []],
  crunch_maschine: ['Bauchmaschine', 'ma', ['bauch'], []],
  kabel_crunches: ['Crunches am Kabel', 'ka', ['bauch'], []],
  beinheben: ['Beinheben', 'kg', ['bauch'], []]
};
const LIB = {};
for (const [id, [name, eq, prim, sec, side]] of Object.entries(LIB_RAW)) LIB[id] = { id, name, eq, prim, sec, perSide: eq === 'kh' || !!side, inc: INC[eq] };
const CARDIO = ['Crosstrainer', 'Stairmaster', 'Laufen draußen', 'Laufband', 'Fahrrad', 'Rudergerät'];

// Vorlagen vom Trainer: [Übung, Sätze, Wiederholungen]
const D = {
  push: ['Push', [['bankdruecken', 4, 8], ['kh_schulterdruecken', 3, 10], ['kh_schraegbank', 3, 10], ['seitheben', 4, 15], ['trizeps_kabel', 3, 12]]],
  pull: ['Pull', [['klimmzuege', 3, 8], ['lh_rudern', 4, 8], ['latzug_einarmig', 3, 10], ['face_pulls', 3, 15], ['bizepscurls', 3, 12]]],
  beine: ['Beine', [['kniebeuge', 4, 8], ['rdl', 3, 10], ['beinpresse', 3, 12], ['beinbeuger', 3, 12], ['wadenheben', 4, 15], ['beinheben', 3, 12]]],
  gk1: ['Ganzkörper A', [['kniebeuge', 3, 8], ['bankdruecken', 3, 8], ['lh_rudern', 3, 8], ['seitheben', 3, 15], ['crunch_maschine', 3, 15]]],
  gk2: ['Ganzkörper B', [['kreuzheben', 3, 5], ['kh_schulterdruecken', 3, 10], ['latzug', 3, 10], ['beinpresse', 3, 12], ['bizepscurls', 3, 12]]],
  gk3: ['Ganzkörper C', [['beinpresse', 3, 10], ['kh_schraegbank', 3, 10], ['kabelrudern', 3, 10], ['beinbeuger', 3, 12], ['trizeps_kabel', 3, 12]]],
  ok1: ['Oberkörper 1', [['bankdruecken', 4, 8], ['lh_rudern', 4, 8], ['kh_schulterdruecken', 3, 10], ['latzug', 3, 10], ['trizeps_kabel', 3, 12]]],
  uk1: ['Unterkörper 1', [['kniebeuge', 4, 8], ['rdl', 3, 10], ['beinstrecker', 3, 12], ['wadenheben', 4, 15], ['beinheben', 3, 12]]],
  ok2: ['Oberkörper 2', [['kh_schraegbank', 4, 10], ['klimmzuege', 4, 8], ['seitheben', 4, 15], ['kabelrudern', 3, 10], ['bizepscurls', 3, 12]]],
  uk2: ['Unterkörper 2', [['kreuzheben', 3, 5], ['beinpresse', 4, 10], ['beinbeuger', 3, 12], ['hip_thrusts', 3, 10], ['crunch_maschine', 3, 15]]],
  brust_tri: ['Brust, Trizeps', [['bankdruecken', 4, 8], ['kh_schraegbank', 3, 10], ['butterfly', 3, 12], ['trizeps_kabel', 3, 12], ['dips', 3, 10]]],
  ruecken_bi: ['Rücken, Bizeps', [['klimmzuege', 4, 8], ['lh_rudern', 4, 8], ['latzug_einarmig', 3, 10], ['bizepscurls', 3, 12], ['hammercurls', 3, 12]]],
  schultern_bauch: ['Schultern, Bauch', [['kh_schulterdruecken', 4, 10], ['seitheben', 4, 15], ['butterfly_reverse', 3, 15], ['shrugs', 3, 12], ['crunch_maschine', 3, 15], ['beinheben', 3, 12]]],
  brust: ['Brust', [['bankdruecken', 4, 8], ['kh_schraegbank', 4, 10], ['brustpresse', 3, 10], ['butterfly', 3, 12]]],
  ruecken: ['Rücken', [['kreuzheben', 3, 5], ['klimmzuege', 3, 8], ['lh_rudern', 4, 8], ['latzug_einarmig', 3, 10], ['kabelrudern', 3, 10]]],
  schultern: ['Schultern', [['kh_schulterdruecken', 4, 10], ['seitheben', 4, 15], ['butterfly_reverse', 3, 15], ['shrugs', 3, 12]]],
  arme: ['Arme', [['sz_curls', 3, 10], ['trizeps_kabel', 3, 12], ['hammercurls', 3, 12], ['trizeps_ueberkopf', 3, 12], ['beinheben', 3, 12]]]
};
// Hat ein Plan weniger Tage als Trainings pro Woche, laufen die Tage im Wechsel weiter
const PPL = ['push', 'pull', 'beine'];
const TEMPLATES = {
  2: [{ name: 'Ganzkörper', why: 'Bei zwei Trainings muss jedes Mal alles ran.', days: ['gk1', 'gk2'] },
    { name: 'Oberkörper, Unterkörper', why: 'Einmal oben, einmal unten.', days: ['ok1', 'uk1'] }],
  3: [{ name: 'Push, Pull, Beine', why: 'Drücken, ziehen, Beine. Jeder Tag hat seinen Schwerpunkt.', days: PPL },
    { name: 'Ganzkörper', why: 'Jeder Muskel kommt öfter pro Woche dran.', days: ['gk1', 'gk2', 'gk3'] },
    { name: 'Oben, unten, alles', why: 'Oberkörper, Unterkörper und einmal der ganze Körper.', days: ['ok1', 'uk1', 'gk2'] }],
  4: [{ name: 'Push, Pull, Beine', why: 'Drei Tage im Wechsel, viermal pro Woche. Nach Beine geht es mit Push weiter.', days: PPL },
    { name: 'Oberkörper, Unterkörper', why: 'Jeder Muskel zweimal pro Woche.', days: ['ok1', 'uk1', 'ok2', 'uk2'] },
    { name: 'Vierer-Split', why: 'Ein bis zwei Muskeln pro Tag, dafür gründlich.', days: ['brust_tri', 'ruecken_bi', 'beine', 'schultern_bauch'] }],
  5: [{ name: 'Push, Pull, Beine', why: 'Drei Tage im Wechsel, fünfmal pro Woche.', days: PPL },
    { name: 'Push, Pull, Beine, oben, unten', why: 'Fünf verschiedene Tage, fast alles zweimal pro Woche.', days: ['push', 'pull', 'beine', 'ok2', 'uk2'] },
    { name: 'Fünfer-Split', why: 'Jeder Muskel hat seinen eigenen Tag.', days: ['brust', 'ruecken', 'beine', 'schultern', 'arme'] }]
};
