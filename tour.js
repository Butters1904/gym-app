// ---- Einführung: Der Trainer führt durch die echte App, mit Beispieldaten. Die eigenen Daten bleiben unberührt:
// Solange tour.on gesetzt ist, speichert save() nichts, danach kommt der eigene Stand zurück. Wird die App mittendrin geschlossen, ist auch nichts passiert.
//
// PFLEGE, bei jedem Update mitdenken:
// - Ändert sich ein Knopf oder eine Seite, hier Text und el (was markiert wird) anpassen. Der Browsertest läuft die ganze Einführung ab und meldet jeden Schritt, der nichts mehr findet.
// - Gibt es etwas Großes oder liegt etwas woanders, bekommt der Schritt neu: 'x.y.0' und bei Bedarf nt (Text für alle, die die App schon kennen, zum Beispiel „Das findest du jetzt hier“).
//   Wer aktualisiert, kann sich genau diese Schritte zeigen lassen. Neue Leute sehen immer die ganze Einführung. nurNeu: true heißt, der Schritt kommt nur nach dem Update.
// - test.js verlangt bei jeder Version x.y.0 mindestens einen neuen Schritt oder den Vermerk 'ohne Einführung' in CHANGES.
const tour = { on: false, steps: [], i: 0, miss: [] };

// Ein paar Lebensmittel für die Beispieldaten, aus lebensmittel.js kopiert
const DEMO_T=`C133000;Hafer Flocken;348,13.2,6.65,1.34,53.3,.74,11,.00495,10.1,0,0,.112,0,0,0,0,.8,2.1,.562,.028,4.17,1.09,98,20,92.8,0,0,382,44,121,325,4.44,3.64,.791,410,4930,.3,.61,1.13,.5,.24,.39,.78,.57,.53,.19,.81
M113200;H-Milch fettarm, 1,5 % Fett, ultrahocherhitzt;44,3.16,1.45,1.01,4.21,4.21,0,.0928,86.3,0,0,.00521,0,0,16,0,.047,.8,0,.11,1.18,.711,44,4.88,3.2,.764,1,161,116,11.1,95.5,.017,.32,8.3,5.9,2.3,.1,.18,.34,.29,.09,0,.17,.17,.15,.048,.22
F503100;Banane roh;79,1.32,.4,.0729,15.9,13.9,2,.0013,74.4,.15,0,.0516,0,.00235,4,0,.665,.3,.134,.04,1,.35,255,2.5,14,0,11,334,6,28,22,.4,.18,3,104,460,.077,.038,.085,.057,.009,.002,.034,.021,.038,.018,.057
V416182;Hähnchen Brustfilet, gebraten ohne Fett (Pfanne);137,30.8,1.59,.36,0,0,0,.147,66.9,0,0,.0311,.00321,.00361,3.3,.15,.59,5,.152,.137,26.9,2.81,287,2.7,5.5,.09,2.7,522,6.1,34.1,271,.795,.842,,30.2,14.1,1.05,1.46,2.4,2.74,.877,.394,1.23,1.25,2.57,.377,1.54
C352032;Reis poliert, gekocht;117,3.3,.35,.04,24.8,.1,.61,.0244,67.5,0,0,.004,0,0,0,0,.018,0,.029,.001,.803,.16,12,1,21,0,0,31.6,24,13.7,40.2,.141,.92,4.08,94.7,253,.055,.109,.213,.093,.055,.035,.126,.084,.09,.029,.158
G312132;Broccoli gekocht;33,3.3,.5,.0981,2.5,1.6,2.73,.015,92.2,0,.3,.146,0,0,25,0,2,154,.04,.06,1.02,.28,74.5,3.5,41,0,90,212,35,14,65,.6,.4,2,32,208,.052,.107,.132,.124,.041,,.099,,.099,.031,.14
B101000;Vollkornbrot;210,7.16,1.01,.12,38,.817,10,1.2,42,0,0,.0416,0,0,0,0,.433,.798,.223,.086,3.3,.31,168,4,34.8,0,0,278,25.2,57,181,1.84,1.6,0,200,1490,.158,.234,.447,.229,.112,.149,.313,.178,.216,.084,.301
M711100;Körniger Frischkäse < 10 % Fett i. Tr.;73,11.8,1.2,.771,3,3,0,.5,82.7,0,0,.01,,,11,0,0,16.1,.03,.23,3.4,.41,40,4.5,26,.7,4.21,120,100,10,170,.07,.5,14,26,4,.3,.6,1.1,.9,.3,0,.6,.6,.4,.2,.8
G543100;Gemüsepaprika rot, roh;36,1.02,.2,.0323,6.19,6.19,2.2,.00312,92.1,0,0,.0244,0,0,233,0,3.88,4.8,.07,.06,.733,.27,338,3.3,54,0,160,211,8,14.1,22.9,.377,.187,3,58,117,.022,.036,.058,.049,.013,.021,.034,.023,.041,.014,.046
M710100;Skyr, Frischkäse < 10 % Fett i. Tr.;64,10.3,.84,.47,3.19,3.14,.18,.0832,83.8,0,0,0,0,0,1.5,0,.024,1.55,.04,.27,2.6,.36,54,2.45,12.5,0,0,142,128,11.3,152,.041,.46,20.4,13,3.3,.324,.616,1.28,.982,.296,.082,.612,.602,.528,.156,.749
N331000;Colagetränk koffeinhaltig, mit Süßungsmitteln;0,0,0,0,0,0,0,.002,101,.002,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,17,.001,.001,0,1,2,0,0,0,0,0,0,0,0,0,0,0
E111132;Hühnerei gekocht;144,14.1,9.6,2.6,.34,.34,0,.375,75.4,0,0,.14,0,.065,254,2.3,1.56,8,.08,.47,3.45,1.08,67.7,15.6,87,2,0,141,55,14,210,1.97,1.32,52,59,40,.3,.774,1.13,.847,.436,.316,.758,.53,.619,.202,.954
Q120000;Olivenöl;899,0,99.9,12,0,0,0,.00372,.106,0,0,.7,0,0,19,0,20.2,58,0,0,0,0,0,,0,0,0,1.31,.232,.81,2.5,.132,.0447,.133,4.62,1.39,0,0,0,0,0,0,0,0,0,0,0
H210100;Mandel süß;544,22.3,46.6,4.01,3.87,3.63,10,.00518,5.3,0,0,.04,0,0,10,0,23.9,0,.22,1.22,5.89,.58,24,70,45,0,1,676,84.9,218,555,3.11,3.16,1.08,902,1810,.52,.88,1.46,.58,.27,.38,1.16,.62,.61,.17,1.14
S539900;Vollmilchschokolade;555,6.34,35.1,21.1,52,51.4,2.52,.185,.92,0,0,.12,.03,0,14.8,1.91,.386,7.49,.092,.382,1.89,.75,0,8.9,13.5,.79,1,411,196,53.1,200,2.79,1.06,25.5,296,322,.164,.296,.544,.422,.101,.0278,.28,.18,.308,.0932,.385
X740433;Eierteigwaren mit Bologneser Sauce;164,8.3,8,2.5,13.9,1.6,1.2,.522,65,0,0,.28,0,0,85,.16,1.2,7,.05,.08,3.4,.17,80,1,9,1,5,198,77,19,102,1,1.43,5,120,160,.285,.41,.69,.61,.173,.121,.39,.31,.35,.088,.45
F603600;Orangensaft;41,.75,0,0,8.5,8.5,.31,.005,88.9,.021,,0,0,0,3,0,.08,.06,.068,.008,.437,.17,27.5,.7,19,0,39.9,137,20,10,16,.1,.03,1,24,20,.0033,.0066,.012,.0088,.0033,.0044,.0077,.0033,.0077,.0022,.0099
N330000;Colagetränk koffeinhaltig;41,0,0,0,10.3,10.3,0,.002,90.3,.002,0,0,0,0,0,0,,0,0,0,0,0,0,0,0,0,0,1,1,0,15,.001,.001,0,0,2,,,,,,,,,,,
T410082;Lachs gebraten ohne Fett (Pfanne);208,23.6,12.6,2.7,0,0,0,.0848,64,0,0,2.91,.784,1.25,0,4,2.1,.7,.14,.338,14.1,1,550,4,53.6,4.4,0,421,14,26.2,261,.255,.4,6,49,50,.606,1.09,1.83,2.14,.712,.273,.95,.784,1.08,.309,1.27`, DEMO_H=`C133000|Haferflocken|hafer porridge|Portion 50;große Portion 100;EL 10
M113200|Milch, 1,5 %|fettarme milch|Glas 200;Schuss 30
F503100|Banane|obst|Stück 120
V416182|Hähnchenbrust, gebraten|hühnchen huhn geflügel chicken filet|Portion 150;Filet 180
C352032|Reis, gekocht|weißer reis basmati|Portion 180;Tasse 150
G312132|Brokkoli, gekocht|broccoli|Portion 150
B101000|Vollkornbrot|brot|Scheibe 50
M711100|Körniger Frischkäse, mager|hüttenkäse cottage cheese|Becher 200
G543100|Paprika, rot|gemüsepaprika|Stück 150
M710100|Skyr, natur|isländisch joghurt quark|Becher 150;halber großer Becher 200;großer Becher 400
N331000|Cola ohne Zucker|cola zero light coca pepsi|Glas 250;Dose 330;Flasche 500
E111132|Ei, gekocht|eier hühnerei|Stück 55
Q120000|Olivenöl|öl|EL 10;TL 4
H210100|Mandeln|nüsse nuss|Handvoll 30
S539900|Milchschokolade|schokolade|Riegel 17;halbe Tafel 50;Tafel 100
X740433|Nudeln mit Bolognese|spaghetti pasta hack|Portion 400
F603600|Orangensaft|saft|Glas 200
N330000|Cola|coca pepsi|Glas 250;Dose 330;Flasche 500
T410082|Lachs, gebraten|fisch lachsfilet|Filet 130`;
const DEMO_K='ENERCC PROT625 FAT FASAT CHO SUGAR FIBT NACL WATER ALC POLYL FAPUN3 F20:5CN3 F22:6CN3 VITAA VITD VITE VITK THIA RIBF NIAEQ PANTAC VITB6 BIOT FOL VITB12 VITC K CA MG P FE ZN ID CU MN HIS ILE LEU LYS MET CYSTE PHE TYR THR TRP VAL';
function tourFood(d) {
  const db = foodDb(DEMO_K, DEMO_T, DEMO_H), day1 = [['f', 'C133000', 80], ['f', 'M113200', 250], ['f', 'F503100', 120], ['f', 'F603600', 200], ['m', 'V416182', 150], ['m', 'C352032', 220], ['m', 'G312132', 150], ['m', 'Q120000', 15], ['s', 'M710100', 200], ['s', 'N331000', 330], ['s', 'H210100', 40], ['s', 'S539900', 40], ['s', 'N330000', 330], ['a', 'B101000', 100], ['a', 'M711100', 200], ['a', 'G543100', 150], ['a', 'E111132', 110], ['a', 'X740433', 400], ['a', 'T410082', 130]];
  day1.forEach(([, id], i) => { const f = db.get(id); d.food.items[id] = { ...f, ...(id === 'N331000' ? { sw: ['951', '950'] } : {}), u: 20 - i, l: today() }; });
  for (let n = 34; n >= 0; n--) { const dt = addDays(today(), -n); day1.forEach(([m, f, g], i) => { if (n === 0 && m !== 'f' && m !== 'm') return; if (n && (i * 3 + n) % 7 === 3) return; if ((id => id === 'T410082' ? n % 4 : id === 'X740433' ? n % 2 : id === 'N330000' ? n % 3 : 0)(f)) return; d.food.log.push({ id: `tf${n}_${i}`, d: dt, t: 0, m, f, g: Math.round(g * (0.95 + ((i * 3 + n * 5) % 7) / 20)) }); }); d.food.water[dt] = n ? 1250 + (n % 3) * 250 : 750; }
  d.food.supps = [{ id: 'tv', art: 'vitd', n: 'Vitamin D', v: { VITD: 20 }, re: 'tag' }, { id: 'tk', art: 'krea', n: 'Kreatin', v: { KREA: 5 }, re: 'tag' }];
  for (let n = 20; n >= 0; n--) { d.food.log.push({ id: 'sv' + n, d: addDays(today(), -n), t: 0, s: 'tv', q: 1 }); if (n) d.food.log.push({ id: 'sk' + n, d: addDays(today(), -n), t: 0, s: 'tk', q: 1 }); }
  Object.assign(d.profile, { cm: 180, akt: 0, ziel: 'auf' });
}
// Beispieldaten: sechs Wochen Training mit einem einfachen Plan
function tourDemo() {
  const R = tour.real?.S, d = emptyState(), sets = { bankdruecken: [50, 8], brustpresse: [45, 10], seitheben: [8, 12], trizeps_kabel: [20, 12], latzug: [45, 10], kabelrudern: [45, 10], butterfly_reverse: [25, 12], sz_curls: [20, 10], beinpresse: [90, 10], beinstrecker: [35, 12], beinbeuger: [30, 12], wadenheben: [50, 12] };
  const days = [['Push', ['bankdruecken', 'brustpresse', 'seitheben', 'trizeps_kabel']], ['Pull', ['latzug', 'kabelrudern', 'butterfly_reverse', 'sz_curls']], ['Beine', ['beinpresse', 'beinstrecker', 'beinbeuger', 'wadenheben']]].map(([name, l], k) => ({ id: 'td' + k, name, cardio: null, items: l.map((ex) => ({ ex, sets: 3, reps: sets[ex][1], ss: false })) }));
  Object.assign(d, { onboarded: true, seenVersion: VERSION, dxHide: today(), lastBackup: new Date().toISOString(), plans: [{ id: 'tp', name: 'Push, Pull, Beine', perWeek: null, goal: 'beides', days }], planId: 'tp', weights: [{ date: addDays(today(), -40), kg: 78 }] });
  d.profile = { ...d.profile, name: R?.profile.name || '', sex: ['m', 'w'].includes(R?.profile.sex) ? R.profile.sex : 'm', born: R?.profile.born || NOW().getFullYear() - 27 };
  d.settings = { ...d.settings, warmHint: false, timer: false, reserve: false, los: false, drop: false, trainer: false };
  const from = period('week', -6).from;
  for (let n = 0; n < 18; n++) { const date = addDays(from, Math.floor(n / 3) * 7 + [0, 2, 4][n % 3]), g = days[n % 3], w = Math.floor(n / 3), at = +day(date) + 6 * 36e5; if (date >= today()) break;
    d.sessions.push({ id: 'ts' + n, date, start: at, end: at + 62 * 6e4, minutes: 62, dayId: g.id, name: g.name, cardio: [], entries: g.items.map((i) => ({ ex: i.ex, n: 3, reps: i.reps, sets: [0, 1, 2].map((k) => ({ w: sets[i.ex][0] + w * (getEx(d, i.ex).inc || 2.5) * (i.ex === 'seitheben' ? 0.5 : 1), r: i.reps, warm: false, done: true, t: at + k * 15e4 })) })) }); }
  d.statSeen = new Proxy({}, { get: (o, k) => (k === 'toJSON' ? undefined : true) }); d.look = { frame: 'schlicht', badges: [], seen: FRAMES.map(([id]) => id) };
  tourFood(d); syncGoal(d); return d;
}
// Szenen: jede baut den nötigen Stand frisch auf, damit auch „Zurück“ und einzelne Kapitel klappen
const TS = {
  heute() { rest = null; ask = null; drawRest(); S = tourDemo(); ui.sheet = null; drawSheet(); Object.assign(ui, { tab: 'heute', stack: [], week: '', openGroup: 0, edit: null, alt: null, altN: 0, curE: null, dkMin: false, halt: null, dayId: null, period: { kind: 'week', off: -1 }, scroll: {}, ed: null, ez: '1' }); render(false); },
  tag() { TS.heute(); push({ v: 'tag' }); },
  training() { TS.heute(); A.begin({}); },
  uebung() { TS.training(); A.open({ g: 0 }); },
  satz() { TS.uebung(); A.check({ e: 0, j: 0 }); },
  besetzt() { TS.satz(); A.alt({ e: 1 }); },
  ende() { TS.satz(); openSheet('ende'); },
  fertig() { TS.satz(); finishNow(); },
  plan() { TS.heute(); ui.tab = 'plaene'; render(false); },
  eintrag() { TS.plan(); openSheet('item', { k: 0 }); },
  suche() { TS.plan(); push({ v: 'picker', for: 'plan' }); },
  muskel() { TS.suche(); A.musMode({}); },
  essen() { TS.heute(); ui.tab = 'essen'; render(false); },
  esuche() { TS.essen(); A.eAdd({}); },
  emenge() { TS.esuche(); openFood(fItem(S, 'C133000')); },
  esuppst() { TS.essen(); push({ v: 'esuppst', id: 'tk' }); },
  statistik() { TS.heute(); ui.tab = 'verlauf'; render(false); },
  trophaeen() { TS.heute(); ui.tab = 'trophaeen'; render(false); },
  profil() { TS.heute(); push({ v: 'profil' }); }
};
const tq = (s) => () => document.querySelector(s), tpn = (s) => () => document.querySelector(s)?.closest('.pn');
// t: Text. el: was markiert wird. vor: letzte Vorbereitung. tap: antippen geht weiter. frei: ausprobieren erlaubt. at: Szene. f: Szene immer neu aufbauen
const TOUR = [
  { id: 'training', name: 'Dein erstes Training', kurz: 'Gewicht eintragen, Pause, Gerät besetzt', steps: [
    { at: 'heute', el: tq('.hi-a'), neu: '1.18.0', nt: 'Neu: dein Startbildschirm. Der Ring um dein Bild zeigt, wie weit es bis zum nächsten Level ist. Tipp aufs Bild und du bist im Profil.', t: 'Das ist dein Startbildschirm. Der Ring um dein Bild zeigt, wie weit es bis zum nächsten Level ist.' },
    { at: 'heute', el: tq('.ka-t'), tap: true, neu: '1.18.0', nt: 'Deine Übungen liegen jetzt hinter dieser Kachel. Tipp sie an.', t: 'Hier steht, was heute dran ist. Rot sind die Muskeln, die du triffst. Tipp die Kachel an.' },
    { at: 'tag', el: tq('.hl'), t: 'Deine Übungen für heute. Rechts steht dein Gewicht. Pfeil nach oben heißt: Heute geht mehr.' },
    { at: 'tag', el: tq('[data-a="begin"]'), tap: true, t: 'Genug geguckt. Starte dein Probetraining.' },
    { at: 'training', el: tq('.li[data-a="open"]'), tap: true, t: 'Tipp die Übung an, mit der du anfängst. Die Reihenfolge bestimmst du.' },
    { at: 'uebung', el: tq('#dock2 .dk-row'), frei: true, t: 'Hier steht, was du letztes Mal geschafft hast. Heute mehr? Tipp auf Plus. Probier’s aus.' },
    { at: 'uebung', el: tq('#dock2 [data-a="check"]'), tap: true, t: 'Satz gemacht? Dann drück hier. Mehr musst du im Training nicht tun.' },
    { at: 'satz', el: tq('#dock2 .dk-tm'), t: 'Deine Pause läuft von selbst mit. Zwei bis drei Minuten sind bei schweren Übungen gut.' },
    { at: 'satz', el: tq('[data-a="alt"][data-e="1"]'), tap: true, t: 'Gerät besetzt? Kein Drama. Tipp auf die Pfeile.' },
    { at: 'besetzt', el: tq('.alts'), tap: '[data-a="swap"]', t: 'Andere Übungen für dieselben Muskeln. Such dir eine aus. Dein Plan bleibt, das gilt nur heute.' },
    { at: 'satz', el: tq('#app > .btns'), t: 'Noch Lust? Hier nimmst du eine Übung oder Cardio dazu.' },
    { at: 'satz', el: tq('.wtop [data-a="finish"]'), tap: true, t: 'Keine Zeit mehr? Du musst nicht alles schaffen. Tipp auf Fertig.' },
    { at: 'ende', el: tq('.sheet [data-a="finishNow"]'), tap: true, t: 'Ich frage kurz nach. Aber klar, beenden geht immer.' },
    { at: 'fertig', el: tq('.vs'), t: 'Danach siehst du, was es gebracht hat, auch im Vergleich mit echten Statistiken. Das hier sind Beispielzahlen.' }
  ] },
  { id: 'plan', name: 'Plan und Übungen', kurz: 'Plan erstellen, Übungen finden und hinzufügen', steps: [
    { at: 'heute', el: tq('.tabs [data-v="plaene"]'), tap: true, t: 'Jetzt dein Plan. Tipp unten auf Pläne.' },
    { at: 'plan', el: tq('.gli[data-a="cpStart"]'), t: 'Noch keinen Plan? Ich stelle dir ein paar Fragen und baue dir einen.' },
    { at: 'plan', el: tq('#app > button.row[data-v="plaene"]'), t: 'Du hast schon einen? Unter „wechseln“ legst du deinen eigenen an oder nimmst eine fertige Vorlage.' },
    { at: 'plan', el: tq('.days'), t: 'Das sind deine Trainingstage. Mit dem Plus kommt ein neuer dazu.' },
    { at: 'plan', el: tq('.li[data-v="item"]'), tap: true, t: 'Jede Übung kannst du ändern. Tipp mal drauf.' },
    { at: 'eintrag', el: tq('.sheet > div'), t: 'Sätze, Wiederholungen, Reihenfolge. Optional heißt: Die darfst du im Training einfach weglassen.' },
    { at: 'plan', f: true, el: tq('.btns [data-v="picker"]'), tap: true, t: 'Und so kommt eine neue Übung dazu.' },
    { at: 'suche', el: () => [document.querySelector('input[type="search"]'), ...document.querySelectorAll('.chips.scroll')], t: `Über ${Math.floor((Object.keys(LIB).length - 1) / 10) * 10} Übungen. Such nach dem Namen, nach Körperteil oder nach Gerät.` },
    { at: 'suche', el: tq('[data-a="musMode"]'), tap: true, t: 'Mein Favorit: Such direkt nach dem Muskel.' },
    { at: 'muskel', el: () => document.querySelector('.f3')?.closest('.pn'), frei: true, t: 'Tipp einen Muskel an, zum Beispiel die Brust. Drehen geht auch.' },
    { at: 'muskel', el: tq('#results .li[data-a="pick"]'), vor: () => { const v = cur(); if (!v.mus?.length) { v.mm = true; v.mus = ['brust']; render(); } }, tap: true, t: 'Die besten Übungen stehen oben. Antippen, und sie ist im Plan. Das Fragezeichen erklärt sie dir.' },
    { at: 'suche', el: tq('[data-v="eigene"]'), t: 'Fehlt eine? Leg sie selbst an, gern mit Foto vom Gerät.' },
    { at: 'plan', f: true, el: () => [document.querySelector('.gli[data-v="ziel"], .gli[data-v="zielinfo"]'), document.querySelector('.gli[data-v="trainerinfo"]')], neu: '1.15.0', t: 'Hier setzt du dir ein Ziel mit Datum. Und wenn du mich einschaltest, passe ich Gewicht und Sätze laufend für dich an.' }
  ] },
  { id: 'essen', name: 'Essen und Trinken', kurz: 'Kalorien, Eiweiß, Nährstoffe', steps: [
    { at: 'heute', el: tq('.tabs [data-v="essen"]'), tap: true, neu: '1.17.0', nt: 'Neu in der Leiste unten: Essen. Hier trägst du ein, was du isst und trinkst.', t: 'Muskeln brauchen auch Futter. Tipp unten auf Essen.' },
    { at: 'essen', el: tq('.eh'), neu: '1.17.0', t: 'Der Ring zeigt deine Kalorien, daneben stehen Eiweiß, Kohlenhydrate und Fett. Für Muskeln zählt vor allem das Eiweiß.' },
    { at: 'essen', el: tq('.dockbar .row'), tap: '[data-a="eAdd"]', neu: '1.17.0', nt: 'Hier trägst du etwas ein. Der Knopf daneben scannt Strichcodes.', t: 'Hier trägst du etwas ein. Der Knopf daneben scannt Strichcodes. Tipp auf „Eintragen“.' },
    { at: 'esuche', el: () => document.querySelector('[data-i="eq"]')?.closest('.row'), neu: '1.17.0', t: 'Such dein Essen, über 7.000 Lebensmittel sind drin. Markenprodukte findest du im Supermarkt-Verzeichnis oder mit dem Scanner.' },
    { at: 'esuche', el: tq('#eres .li'), tap: true, t: 'Was du öfter isst, steht gleich hier. Tipp es an.' },
    { at: 'emenge', el: tq('.sheet > div'), t: 'Menge einstellen, eintragen, fertig. Unter „Alle Nährwerte“ siehst du jede Kleinigkeit.' },
    { at: 'essen', f: true, el: () => document.querySelector('.ewat')?.closest('.tc'), neu: '1.17.0', t: 'Trinken geht mit einem Tippen. Dein Ziel richtet sich nach deinem Gewicht und steigt, wenn du trainiert hast.' },
    { at: 'essen', el: () => document.querySelector('.esup')?.closest('.tc'), neu: '1.17.0', t: 'Kreatin, Vitamin D und Co. hakst du hier ab. Anlegen kannst du sie weiter unten unter „Supplements“.' },
    { at: 'esuppst', f: true, el: () => document.querySelector('.ecal')?.closest('.tc'), neu: '1.17.0', t: 'Zu jedem gibt es eine Statistik: wie regelmäßig du es nimmst. Vergessene Tage trägst du mit einem Tippen nach.' },
    { at: 'essen', f: true, el: () => ['enaehr', 'eamino', 'esuess'].map((v) => document.querySelector(`.glist [data-v="${v}"]`)), neu: '1.17.0', t: 'Hier siehst du, was drinsteckt: Vitamine, Aminosäuren, Zucker und sogar, welche Süßstoffe du hattest.' },
    { at: 'essen', el: tq('.glist [data-v="ebedarf"]'), neu: '1.17.0', t: 'Und hier rechne ich aus, was du brauchst, zum Aufbauen oder Abnehmen. Willst du das alles nicht, schalt es im Profil aus.' }
  ] },
  { id: 'statistik', name: 'Statistik und Trophäen', kurz: 'Fortschritt, Vergleich, Level', steps: [
    { at: 'heute', el: tq('.tabs [data-v="verlauf"]'), tap: true, t: 'Jetzt zum schönen Teil. Tipp auf Statistik.' },
    { at: 'statistik', el: tq('.seg.on-bg'), t: 'Woche, Monat, Jahr. Unter Trends siehst du, ob du stärker wirst.' },
    { at: 'statistik', el: tq('[data-v="vergleich"]'), neu: '1.15.0', t: 'Hier siehst du, wie stark und fleißig du bist, verglichen mit Deutschland und der Welt.' },
    { at: 'statistik', el: tq('.tabs [data-v="trophaeen"]'), tap: true, t: 'Und jetzt die Trophäen.' },
    { at: 'trophaeen', el: tq('#app'), oben: true, t: 'Jedes Training bringt XP, Level und Trophäen. Regelmäßig kommen zählt mehr als schwer heben.' }
  ] },
  { id: 'extras', name: 'Gut zu wissen', kurz: 'Krank, Erholung, Sicherung', steps: [
    { at: 'heute', el: tq('.kw'), t: 'Die Flamme brennt, solange du jede Woche deine Trainings schaffst.' },
    { at: 'heute', el: tq('[data-v="kacheln"]'), neu: '1.18.0', t: 'Zu viele Kacheln? Oder fehlt dir eine? Hier suchst du aus, was du sehen willst.' },
    { at: 'tag', el: tq('.seg.s3'), neu: '1.15.0', t: 'Unter „Erholt?“ siehst du, welche Muskeln noch müde sind.' },
    { at: 'tag', el: tq('.pills'), neu: '1.15.0', nt: 'Neu hier: „Heute mal anders“. Gleiche Muskeln, aber mit Übungen von Arnold, Ronnie und fünf weiteren.', t: 'Krank? Dann friert die Flamme ein. Kein Gym? Dann trainierst du ohne Geräte. Und „Heute mal anders“ bringt dir Übungen von Arnold und Co.' },
    { at: 'heute', el: tq('.hi-p'), tap: true, t: 'Letzte Station: dein Profil. Tipp auf dein Bild.' },
    { at: 'profil', el: tpn('[data-a="export"]'), t: 'Wichtig: Deine Daten liegen nur auf deinem Handy. Sicher sie ab und zu, sonst sind sie mit der App weg.' },
    { at: 'profil', el: tq('#tourrow'), neu: '1.16.0', nt: 'Die Einführung findest du jetzt hier im Profil. Du kannst sie jederzeit starten, auch nur ein Kapitel.', t: 'Was vergessen? Hier startest du mich jederzeit wieder, auch nur ein Kapitel.' }
  ] }
];
const tourVer = (v) => String(v || '0').split('.').reduce((a, n) => a * 1000 + +n, 0);
// Schritte, die seit einer Version neu sind
const tourNeu = (since) => TOUR.flatMap((c) => c.steps).filter((s) => s.neu && tourVer(s.neu) > tourVer(since));
// Der Trainer: eigenes kleines Gesicht mit Kappe und Pfeife
const TRAINER = '<svg class="tr-a" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#3D4248"/><path d="M10 64c1-12 10-17 22-17s21 5 22 17z" fill="#D9202A"/><path d="M26 42h12v8c0 3-12 3-12 0z" fill="#D9A07C"/><path d="M18 27c0 13 6 20 14 20s14-7 14-20z" fill="#EDB893"/><path d="M19 32c0 11 6 15.500 13 15.500S45 43 45 32c-2 5-5 6.500-13 6.500S21 37 19 32z" fill="#4A3328"/><path d="M27.500 41.500c3 2.200 6 2.200 9 0" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="26.500" cy="31" r="1.900" fill="#1F2225"/><circle cx="37.500" cy="31" r="1.900" fill="#1F2225"/><path d="M16.500 26C16.500 16 23 11 32 11s15.500 5 15.500 15z" fill="#EB2833"/><path d="M15 25.500h34c4 0 6.500 1.500 7 4-8-1.500-33-1.500-41 0z" fill="#B3141D"/><path d="M25 50l7 6 7-6" stroke="#fff" stroke-width="1.600" fill="none"/><rect x="28.500" y="55" width="8" height="5" rx="2.500" fill="#FFD166"/></svg>';

function tourStart(id, since) {
  if (tour.on) return; if (S.active) return toast('Mach erst dein Training fertig. Danach zeig ich dir alles.');
  clearTimeout(bt); clearTimeout(tt); $('#pop').innerHTML = ''; if (ui.sheet) closeSheet();
  tour.real = { S, ui: { ...ui, stack: [...ui.stack], scroll: { ...ui.scroll } }, y: sY() }; tour.on = true; tour.miss = []; tour.neu = !!since; tour.i = -1; tour.card = null;
  if (since) { tour.steps = tourNeu(since).map((s) => ({ ...s, t: s.nt || s.t, tap: false, frei: false, f: true })); tour.ch = null; }
  else tourKap(id && id !== 'alles' ? id : 'training', true);
  tour.solo = !!id && id !== 'alles';
  document.body.classList.add('touring'); document.body.insertAdjacentHTML('beforeend', '<div id="tour" role="dialog" aria-label="Einführung mit dem Trainer"><div class="tr-h"></div><div class="tr-c" aria-live="polite"></div></div>');
  if (since || id) tourGo(0, 'start'); else { TS.heute(); tourCard('intro'); }
  tour.raf = requestAnimationFrame(tourTick);
}
function tourKap(id) { tour.ch = TOUR.find((c) => c.id === id); tour.steps = tour.ch.steps.filter((s) => !s.nurNeu); }
function tourEnd(done) {
  if (!tour.on) return; cancelAnimationFrame(tour.raf); clearTimeout(tour.wait); document.querySelector('#tour')?.remove(); document.body.classList.remove('touring');
  rest = null; ask = null; drawRest(); const R = tour.real; S = R.S; Object.keys(ui).forEach((k) => delete ui[k]); Object.assign(ui, R.ui); tour.on = false; tour.real = null; tour.card = null;
  S.tour = { v: VERSION, am: today(), ganz: !!(done || S.tour?.ganz) }; save(); $('#pop').innerHTML = ''; ui.sheet = null; drawSheet(); drawAsk(); render(false); sTo(0, done ? 0 : R.y);
  if (!S.onboarded) sTo(0, 0); if (ui.sw) swToast(); else if (!done && S.onboarded) toast('Alles klar. Die Einführung findest du jederzeit im Profil.');
}
const tourEls = (s) => { const e = s.el(); return (Array.isArray(e) ? e : [e]).filter((x) => x && x.getClientRects().length); };
// how: start und back bauen die Szene neu auf, next nur, wenn das Ziel noch nicht da ist
function tourGo(i, how = 'next') {
  clearTimeout(tour.wait); if (i >= tour.steps.length) return tourCard(tour.neu || tour.solo ? 'ende' : 'kapitel'); if (i < 0) return;
  tour.card = null; tour.i = i; const s = tour.steps[i], build = () => { try { TS[s.at](); } catch (e) { tour.miss.push(`${s.at}: ${e.message}`); } };
  clearTimeout(bt); clearTimeout(tt); $('#pop').innerHTML = '';
  if (how !== 'next' || s.f || !tourEls(s).length) build();
  s.vor?.(); if (!tourEls(s).length) { tour.miss.push(s.t); return tourGo(i + (how === 'back' ? -1 : 1), how); } // nie hängen bleiben
  tourScroll(s); tourDraw();
}
function tourScroll(s) {
  if (s.oben) return sTo(0, 0); const e = tourEls(s), a = e[0]; let p = a, fix = false; while (p && p !== document.body) { if (getComputedStyle(p).position === 'fixed') fix = true; p = p.parentElement; }
  if (fix) { if (a.closest('.sheet')) a.scrollIntoView({ block: 'nearest' }); return; }
  const r = tourRect(s), h = r.b - r.t, room = vH() - 250, y = sY() + r.t - (h > room ? 90 : Math.max(90, (vH() - h) / 2 - 110)); sTo(0, Math.max(0, y));
}
function tourRect(s) { const l = tourEls(s).map(rectOf); return { l: Math.min(...l.map((r) => r.left)), t: Math.min(...l.map((r) => r.top)), r: Math.max(...l.map((r) => r.right)), b: Math.max(...l.map((r) => r.bottom)) }; }
// Markierung folgt dem Ziel, auch wenn sich die Seite noch bewegt
function tourTick() {
  if (!tour.on) return; tour.raf = requestAnimationFrame(tourTick); const box = document.querySelector('#tour'), h = box?.firstChild, c = box?.lastChild; if (!c) return;
  if (tour.card) { h.className = 'tr-h voll'; c.classList.add('mid'); c.style.top = ''; return; } c.classList.remove('mid');
  const s = tour.steps[tour.i]; if (!s || !tourEls(s).length) return; const H = vH(), r = tourRect(s), pad = 6; if (s.oben) { r.t = 0; r.b = H * 0.55; }
  const t = Math.max(4, r.t - pad), b = Math.min(H - 4, r.b + pad), l = Math.max(4, r.l - pad), w = Math.min(vW() - 4, r.r + pad) - l, ch = c.offsetHeight, key = [t, b, l, w, ch, H].map(Math.round).join(); if (key === tour.key) return; tour.key = key;
  h.className = `tr-h${s.tap ? ' tap' : ''}`; h.style.cssText = `top:${t}px;left:${l}px;width:${w}px;height:${Math.max(0, b - t)}px`;
  const safe = parseFloat(getComputedStyle(c).getPropertyValue('--st')) || 0, lo = Math.max(10, safe + 8), hi = H - ch - 12, below = b + 14, above = t - 14 - ch;
  c.style.top = `${below <= hi ? below : above >= lo ? above : r.t + r.b > H ? lo : hi}px`;
}
function tourDraw() {
  const s = tour.steps[tour.i], n = tour.steps.length, c = document.querySelector('#tour .tr-c'); tour.key = '';
  c.innerHTML = `<div class="tr-r">${TRAINER}<p>${esc(s.t)}</p><button class="tr-x" data-t="x" aria-label="Einführung beenden">${ic('x', 18, 3)}</button></div>
    <div class="tr-f"><i class="tr-p" role="img" aria-label="Schritt ${tour.i + 1} von ${n}"><b style="width:${Math.round(((tour.i + 1) / n) * 100)}%"></b></i>${tour.i ? '<button class="tr-b" data-t="back">Zurück</button>' : ''}${s.tap ? '<button class="tr-b" data-t="do">Mach du</button>' : `<button class="tr-n" data-t="next">${tour.neu && tour.i === n - 1 ? 'Fertig' : 'Weiter'}</button>`}</div>`;
}
function tourCard(kind) {
  tour.card = kind; clearTimeout(bt); clearTimeout(tt); $('#pop').innerHTML = ''; const c = document.querySelector('#tour .tr-c'), nm = tour.real.S.profile.name.trim(), neu = !tour.real.S.onboarded, k = TOUR.indexOf(tour.ch), nx = TOUR[k + 1];
  const big = (h, p, b) => `<div class="tr-big">${TRAINER}<h2>${h}</h2><p>${p}</p>${b}</div>`;
  if (kind === 'intro') c.innerHTML = big(`Moin${nm ? ' ' + esc(nm) : ''}!`, 'Ich bin dein Trainer. Ich zeig dir die App, und du machst gleich ein Probetraining. Alles nur Beispieldaten, gespeichert wird nichts.', `<button class="btn pri" data-t="alles">Los geht’s</button><div class="tr-l">${TOUR.map((q, i) => `<button data-t="kap" data-id="${q.id}"><span>${i + 1}</span><span class="grow"><b>${q.name}</b><small>${q.kurz}</small></span></button>`).join('')}</div><button class="txt" data-t="x">Später</button>`);
  else if (kind === 'kapitel' && nx) c.innerHTML = big(k === 0 ? 'Das war’s schon' : 'Sitzt', k === 0 ? 'Mehr brauchst du im Training nicht. Zeig ich dir noch den Rest?' : `Als Nächstes: ${nx.name}.`, `<button class="btn pri" data-t="kap" data-id="${nx.id}" data-weiter="1">${esc(nx.name)}</button><button class="txt" data-t="ende">Reicht mir, danke</button>`);
  else c.innerHTML = tour.neu ? big('Das war alles', 'Jetzt kennst du die neuen Sachen.', '<button class="btn pri" data-t="ende">Alles klar</button>') : big(neu ? 'Jetzt bist du dran' : 'Fertig', neu ? 'Als Nächstes brauchst du einen Plan. Ich baue dir einen, oder du trägst deinen ein.' : 'Deine eigenen Daten sind wieder da. Die Einführung findest du jederzeit im Profil.', `<button class="btn pri" data-t="ende">${neu ? 'Plan aussuchen' : 'Los geht’s'}</button>`);
}
function tourAct(a, d) {
  const s = tour.steps[tour.i];
  if (a === 'x') return tourEnd(false); if (a === 'ende') return tourEnd(true); if (a === 'next') return tourGo(tour.i + 1); if (a === 'back') return tourGo(tour.i - 1, 'back'); if (a === 'do') return tourTap(s);
  if (a === 'alles') { tourKap('training'); tour.solo = false; return tourGo(0, 'start'); }
  if (a === 'kap') { tourKap(d.id); tour.solo = !d.weiter; return tourGo(0, 'start'); }
}
function tourTap(s, target) {
  const box = tourEls(s)[0], sel = typeof s.tap === 'string' ? s.tap : null, hit = sel && target?.closest('.alt')?.querySelector(sel); tour.pass = true; (hit || (sel ? box.querySelector(sel) : box)).click(); tour.pass = false; buzz();
  const n = tour.i + 1; tour.wait = setTimeout(() => tour.on && tourGo(n), 60);
}
// Solange die Einführung läuft, geht nur, was sie gerade zeigt
const tourIn = (ev) => { const s = !tour.card && tour.steps[tour.i]; return s && tourEls(s).some((e) => e.contains(ev.target)) ? s : null; };
function tourHit(ev) {
  const b = ev.target.closest('#tour [data-t]'); if (b) return tourAct(b.dataset.t, b.dataset);
  const s = tourIn(ev); if (s?.tap) return tourTap(s, ev.target);
  if (!tour.card && !ev.target.closest('#tour')) { const c = document.querySelector('#tour .tr-c'); c.classList.remove('hey'); void c.offsetWidth; c.classList.add('hey'); }
}
window.addEventListener('click', (ev) => { if (!tour.on || tour.pass || tourIn(ev)?.frei) return; ev.stopPropagation(); ev.preventDefault(); tourHit(ev); }, true);
// Auf dem iPhone meldet Safari ein Tippen auf Text oft nicht als Klick. Darum zählt hier der Finger selbst.
let tf = null;
const tourTouch = (n, ev) => {
  if (!tour.on) return; if (tourIn(ev)?.frei) return; ev.stopPropagation(); const sc = ev.target.closest?.('.tr-c'), t = ev.changedTouches?.[0];
  if (n === 'touchstart') tf = ev.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  else if (n === 'touchmove' || n === 'wheel') { if (tf && t && Math.hypot(t.clientX - tf.x, t.clientY - tf.y) > 12) tf = null; if (ev.cancelable && !(sc && sc.scrollHeight > sc.clientHeight)) ev.preventDefault(); }
  else if (n === 'touchend') { if (ev.cancelable) ev.preventDefault(); if (tf) { tf = null; tourHit(ev); } }
};
['touchstart', 'touchmove', 'touchend', 'wheel'].forEach((n) => window.addEventListener(n, (ev) => tourTouch(n, ev), { capture: true, passive: false }));
window.addEventListener('keydown', (ev) => { if (tour.on && ev.key === 'Escape') { ev.stopPropagation(); tourEnd(false); } }, true);
