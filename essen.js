// ---- Ernährung: rechnen ohne Oberfläche. Werte pro 100 g in der Reihenfolge NK, null heißt: nicht bekannt.
// Lebensmittel: BLS 4.0 (Max Rubner-Institut, CC BY 4.0), Supermarkt-Produkte: Open Food Facts (ODbL).
// Richtwerte: DGE/ÖGE, abgerufen Januar 2027. Höchstmengen für Präparate: BfR 2024. Süßstoffe: EFSA.
const NK = 'ENERCC PROT625 FAT FASAT CHO SUGAR FIBT NACL WATER ALC POLYL FAPUN3 F20:5CN3 F22:6CN3 VITAA VITD VITE VITK THIA RIBF NIAEQ PANTAC VITB6 BIOT FOL VITB12 VITC K CA MG P FE ZN ID CU MN HIS ILE LEU LYS MET CYSTE PHE TYR THR TRP VAL KOFF'.split(' ');
const NI = Object.fromEntries(NK.map((k, i) => [k, i]));
// n Name, u Einheit, m/w Richtwert, max Höchstmenge in Präparaten, t wofür, f woher, p zu Präparaten
const NU = {
  VITAA: { n: 'Vitamin A', u: 'µg', m: 850, w: 700, t: 'Für Augen, Haut und Abwehr.', f: 'Steckt in Möhren, Süßkartoffeln, Spinat, Eiern und Käse.', p: 'Ein Präparat braucht man dafür fast nie. Zu viel ist ungesund, besonders in der Schwangerschaft.' },
  VITD: { n: 'Vitamin D', u: 'µg', m: 20, w: 20, max: 20, t: 'Für Knochen, Muskeln und Abwehr.', f: 'Das meiste bildet deine Haut in der Sonne. Essen liefert nur wenig, am ehesten fetter Fisch, Eier und Pilze. Deshalb ist der Balken hier fast immer kurz.', p: 'Von Oktober bis März reicht die Sonne in Deutschland dafür nicht, der Körper lebt dann vom Vorrat aus dem Sommer. Ob du ein Präparat brauchst, zeigt ein Bluttest.' },
  VITE: { n: 'Vitamin E', u: 'mg', m: 8, w: 8, max: 30, t: 'Schützt deine Zellen.', f: 'Steckt in Pflanzenölen, Nüssen und Samen.', p: 'Ein Präparat ist selten nötig.' },
  VITK: { n: 'Vitamin K', u: 'µg', m: 70, w: 60, max: 80, t: 'Für Blutgerinnung und Knochen.', f: 'Steckt in grünem Gemüse wie Spinat, Brokkoli und Salat.', p: 'Wer Blutverdünner nimmt, fragt vor einem Präparat den Arzt.' },
  THIA: { n: 'Vitamin B1', u: 'mg', m: 1.2, w: 1, t: 'Hilft, Essen in Energie umzuwandeln.', f: 'Steckt in Vollkorn, Haferflocken, Hülsenfrüchten und Schweinefleisch.' },
  RIBF: { n: 'Vitamin B2', u: 'mg', m: 1.4, w: 1.1, t: 'Hilft, Essen in Energie umzuwandeln.', f: 'Steckt in Milch, Quark, Joghurt, Eiern und Fleisch.' },
  NIAEQ: { n: 'Niacin (B3)', u: 'mg', m: 15, w: 12, max: 160, t: 'Für Energie und Nerven.', f: 'Steckt in Fleisch, Fisch, Erdnüssen und Vollkorn. Dein Körper macht es auch aus Eiweiß.' },
  PANTAC: { n: 'Pantothensäure (B5)', u: 'mg', m: 5, w: 5, t: 'Für den Energiestoffwechsel.', f: 'Steckt in fast allem, vor allem in Vollkorn, Eiern und Pilzen.' },
  VITB6: { n: 'Vitamin B6', u: 'mg', div: 1000, m: 1.6, w: 1.4, max: 0.9, t: 'Hilft, Eiweiß zu verarbeiten.', f: 'Steckt in Geflügel, Kartoffeln, Bananen und Lachs.', p: 'Zu viel B6 aus Präparaten kann auf Dauer den Nerven schaden.' },
  BIOT: { n: 'Biotin', u: 'µg', m: 40, w: 40, t: 'Für Haut, Haare und Stoffwechsel.', f: 'Steckt in Eiern, Haferflocken, Nüssen und Pilzen.', p: 'Hoch dosiert verfälscht es Blutwerte. Sag es vor einem Bluttest dem Arzt.' },
  FOL: { n: 'Folat', u: 'µg', m: 300, w: 300, max: 200, t: 'Für Zellteilung und Blutbildung.', f: 'Steckt in Blattsalat, Spinat, Brokkoli, Hülsenfrüchten und Orangen.', p: 'Wer schwanger werden möchte, nimmt Folsäure nach Absprache mit dem Arzt.' },
  VITB12: { n: 'Vitamin B12', u: 'µg', m: 4, w: 4, max: 25, t: 'Für Nerven und Blutbildung.', f: 'Steckt fast nur in Tierischem: Fleisch, Fisch, Eiern, Milch und Käse.', p: 'Dein Körper hat einen Vorrat für Jahre. Wer ganz ohne Tierisches isst, braucht aber auf Dauer ein Präparat.' },
  VITC: { n: 'Vitamin C', u: 'mg', m: 110, w: 95, max: 250, t: 'Für Abwehr und Bindegewebe. Hilft, Eisen aus Pflanzen aufzunehmen.', f: 'Steckt in Paprika, Brokkoli, Beeren, Kiwi und Orangen.', p: 'Mit einer Paprika am Tag bist du schon durch.' },
  K: { n: 'Kalium', u: 'mg', m: 4000, w: 4000, max: 500, t: 'Für Muskeln, Nerven und Blutdruck.', f: 'Steckt in Kartoffeln, Bananen, Hülsenfrüchten, Spinat und Nüssen.', p: 'Bei Nierenproblemen oder Blutdruckmitteln vorher zum Arzt.' },
  CA: { n: 'Kalzium', u: 'mg', m: 1000, w: 1000, max: 500, t: 'Für Knochen, Zähne und Muskelarbeit.', f: 'Steckt in Milch, Käse, Joghurt, Brokkoli und manchem Mineralwasser.' },
  MG: { n: 'Magnesium', u: 'mg', m: 350, w: 300, max: 250, t: 'Für Muskeln und Nerven.', f: 'Steckt in Haferflocken, Nüssen, Kernen, Vollkorn und Hülsenfrüchten.', p: 'Zu viel auf einmal führt zu Durchfall. Kleinere Mengen über den Tag sind besser.' },
  P: { n: 'Phosphor', u: 'mg', m: 550, w: 550, t: 'Für Knochen und Energie.', f: 'Steckt in allem mit viel Eiweiß. Ein Mangel ist sehr selten.' },
  FE: { n: 'Eisen', u: 'mg', m: 11, w: 16, max: 6, t: 'Bringt Sauerstoff zu den Muskeln.', f: 'Steckt in Haferflocken, Linsen, Kernen, Spinat und rotem Fleisch. Mit Vitamin C dazu nimmst du Pflanzen-Eisen besser auf, Kaffee und Tee bremsen es.', p: 'Eisentabletten bitte nur nach einem Bluttest beim Arzt. Zu viel Eisen schadet.' },
  ZN: { n: 'Zink', u: 'mg', m: 14, w: 8, max: 6.5, t: 'Für Abwehr, Haut und Eiweißaufbau.', f: 'Steckt in Rindfleisch, Käse, Haferflocken, Linsen und Kürbiskernen.' },
  ID: { n: 'Jod', u: 'µg', m: 150, w: 150, max: 100, t: 'Für die Schilddrüse.', f: 'Steckt in Seefisch, Milch und Eiern. Jodsalz aus dem eigenen Salzstreuer fehlt in dieser Rechnung.', p: 'Bei Schilddrüsen-Problemen vorher zum Arzt.' },
  CU: { n: 'Kupfer', u: 'mg', div: 1000, m: 1.25, w: 1.25, max: 1, t: 'Für Blutbildung und Nerven.', f: 'Steckt in Nüssen, Vollkorn, Hülsenfrüchten und Kakao.' },
  MN: { n: 'Mangan', u: 'mg', div: 1000, m: 2, w: 2, max: 0.5, t: 'Für Knochen und Stoffwechsel.', f: 'Steckt in Haferflocken, Vollkorn, Nüssen und Tee.' }
};
const VITS = ['VITAA', 'THIA', 'RIBF', 'NIAEQ', 'PANTAC', 'VITB6', 'BIOT', 'FOL', 'VITB12', 'VITC', 'VITD', 'VITE', 'VITK'], MINS = ['CA', 'FE', 'ID', 'K', 'CU', 'MG', 'MN', 'P', 'ZN'];
// Unverzichtbare Aminosäuren: Bedarf in mg pro kg Körpergewicht und Tag (WHO, FAO und UNU 2007)
const AMINO = { LEU: ['Leucin', 39, ['LEU'], 'Der Startknopf für den Muskelaufbau.'], ILE: ['Isoleucin', 20, ['ILE'], 'Gehört mit Leucin und Valin zu den BCAA.'], VAL: ['Valin', 26, ['VAL'], 'Gehört mit Leucin und Isoleucin zu den BCAA.'], LYS: ['Lysin', 30, ['LYS'], 'In Getreide eher knapp, in Fleisch, Milch und Hülsenfrüchten viel.'], MET: ['Methionin und Cystein', 15, ['MET', 'CYSTE'], 'In Hülsenfrüchten eher knapp, in Getreide, Eiern und Fisch viel.'], PHE: ['Phenylalanin und Tyrosin', 25, ['PHE', 'TYR'], 'Baustoff für Hormone und Botenstoffe.'], THR: ['Threonin', 15, ['THR'], 'Baustoff für Bindegewebe.'], TRP: ['Tryptophan', 4, ['TRP'], 'Daraus macht dein Körper Serotonin und Niacin.'], HIS: ['Histidin', 10, ['HIS'], 'Baustoff für Hämoglobin.'] };
// Süßstoffe: E-Nummer, Name, unbedenkliche Menge in mg pro kg und Tag (EFSA), erlaubte Höchstmenge in Getränken in mg pro Liter (EU)
const SWEET = { 950: ['Acesulfam-K', 15, 350], 951: ['Aspartam', 40, 600], 952: ['Cyclamat', 7, 250], 954: ['Saccharin', 9, 80], 955: ['Sucralose', 15, 300], 957: ['Thaumatin'], 959: ['Neohesperidin'], 960: ['Steviolglykoside (Stevia)', 4, 80], 961: ['Neotam'], 962: ['Aspartam-Acesulfam-Salz'], 969: ['Advantam'], 420: ['Sorbit'], 421: ['Mannit'], 953: ['Isomalt'], 964: ['Polyglycitol-Sirup'], 965: ['Maltit'], 966: ['Lactit'], 967: ['Xylit'], 968: ['Erythrit'], '?': ['Sorte nicht bekannt'] };
const POLYOL = ['420', '421', '953', '964', '965', '966', '967', '968'];
// Koffein in mg pro 100 ml für Grundgetränke (nach EFSA)
// Gemessene Durchschnitte in mg pro Liter, 92 Getränke aus deutschen Läden (BfR, MEAL-Studie). Nur Werte aus mindestens zwei Proben
const SWMG = { cola: { 950: 100, 951: 90, 952: 194, 955: 110 }, limo: { 950: 79, 951: 50, 952: 152, 954: 24, 955: 39, 960: 10 }, energy: { 950: 185 }, tee: { 950: 31, 955: 49, 960: 23 }, saft: { 952: 149, 954: 30, 955: 3 }, iso: { 952: 210, 954: 10 } };
const swArt = (n) => (/cola|coke|pepsi|mezzo|schwip|spezi/i.test(n) ? 'cola' : /energy|red bull|monster|rockstar/i.test(n) ? 'energy' : /eistee|ice tea|\btee\b/i.test(n) ? 'tee' : /iso(ton|getr|drink)|powerade|gatorade/i.test(n) ? 'iso' : /limo|fanta|sprite|7up|seven up|schweppes|ginger|tonic|lemon/i.test(n) ? 'limo' : /saft|schorle|nektar/i.test(n) ? 'saft' : null);
// Süßstoffe bekannter Getränke laut Zutatenliste auf deutschen Packungen, Stand 2026
const ZERO = { x09: ['952', '950', '951', '960'], x10: ['952', '950', '951'], x11: ['952', '950', '955'], x12: ['951', '950', '955'], x13: ['951', '950'], x14: ['952', '951', '950'], x15: ['951', '950'], x16: ['951', '950'] };
// In der Zutatenliste stehen Süßstoffe oft nur mit Namen
const SWTXT = [['950', /acesulfam/i], ['951', /aspart|aspert/i], ['952', /cyc?lamat/i], ['954', /sac+harin/i], ['955', /su[ck]ralose/i], ['960', /steviol|stevia/i], ['957', /thaumatin/i], ['959', /neohesperidin/i], ['961', /neotam/i], ['962', /aspartam-acesulfam/i], ['420', /sorbit/i], ['421', /mannit/i], ['953', /isomalt(?!ulose)/i], ['965', /maltit/i], ['966', /lactit/i], ['967', /xylit/i], ['968', /erythrit/i]];
const KOFF = { N410100: 45, N411100: 133, N414000: 27, N418000: 20, N630000: 23, N610100: 15, N330000: 11, N331000: 11, N019000: 5, x07: 32, x08: 32, x09: 10, x10: 12, x13: 11 };

const SUPPS = [
  { id: 'vitd', n: 'Vitamin D', k: 'VITD', ie: 40 }, { id: 'b12', n: 'Vitamin B12', k: 'VITB12' }, { id: 'omega', n: 'Omega-3', k: 'OM3' }, { id: 'krea', n: 'Kreatin', k: 'KREA' },
  { id: 'mag', n: 'Magnesium', k: 'MG' }, { id: 'zink', n: 'Zink', k: 'ZN' }, { id: 'eisen', n: 'Eisen', k: 'FE' }, { id: 'vitc', n: 'Vitamin C', k: 'VITC' }, { id: 'fol', n: 'Folsäure', k: 'FOL' }, { id: 'jod', n: 'Jod', k: 'ID' }, { id: 'kalz', n: 'Kalzium', k: 'CA' }, { id: 'multi', n: 'Multivitamin' }
];
// Nährstoffe, die man bei Präparaten eintragen kann. OM3 sind EPA und DHA zusammen
const SUPK = { ...NU, OM3: { n: 'Omega-3 (EPA und DHA)', u: 'mg', m: 250, w: 250, t: 'Für Herz und Gehirn.', f: 'Steckt in Lachs, Hering und Makrele. Ein bis zwei Portionen fetter Fisch pro Woche reichen.', p: 'Wer keinen Fisch isst, kann Algenöl nehmen. Bei Herzkrankheiten oder Blutverdünnern vorher zum Arzt.' }, KREA: { n: 'Kreatin', u: 'g', t: 'Gut belegt für mehr Kraft bei kurzen, harten Sätzen.', f: 'Etwas steckt in Fleisch und Fisch.', p: 'Üblich sind 3 bis 5 g am Tag, jeden Tag gleich viel. Bei Nierenkrankheiten vorher zum Arzt.' } };

const fStart = () => ({ log: [], items: {}, meals: [], supps: [], water: {}, hide: {} });
function foodNorm(x) {
  const o = { ...fStart(), ...(x && typeof x === 'object' && !Array.isArray(x) ? x : {}) }, arr = (v) => (Array.isArray(v) ? v.filter((q) => q && typeof q === 'object') : []), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  for (const k of ['log', 'meals', 'supps']) o[k] = arr(o[k]); for (const k of ['items', 'water', 'hide']) o[k] = obj(o[k]);
  for (const [id, f] of Object.entries(o.items)) { if (!f || !Array.isArray(f.v)) { delete o.items[id]; continue; } f.id = id; f.n = String(f.n || 'Ohne Namen'); f.v = NK.map((_, i) => num(f.v[i])); f.p = (Array.isArray(f.p) ? f.p : []).filter((q) => Array.isArray(q) && num(q[1]) > 0); f.sw = (Array.isArray(f.sw) ? f.sw : []).map(String).filter((e) => SWEET[e]); }
  o.supps.forEach((s) => { s.v = obj(s.v); s.n = String(s.n || 'Präparat'); });
  o.log = o.log.filter((e) => /^\d{4}-\d\d-\d\d$/.test(e.d) && ((e.f && o.items[e.f] && num(e.g) > 0) || (e.s && o.supps.some((s) => s.id === e.s)))); o.log.forEach((e) => { if (e.f) { e.g = num(e.g); if (!MEALS[e.m]) e.m = 's'; } else e.q = num(e.q) || 1; });
  o.meals.forEach((m) => { m.items = arr(m.items).filter((i) => o.items[i.f]); });
  for (const k of Object.keys(o.water)) o.water[k] = num(o.water[k]) || 0;
  return o;
}
const MEALS = { f: 'Frühstück', m: 'Mittag', a: 'Abend', s: 'Zwischendurch' };
const mealNow = (h = NOW().getHours()) => (h >= 4 && h < 11 ? 'f' : h >= 11 && h < 15 ? 'm' : h >= 17 && h < 22 ? 'a' : 's');

// ---- Suche
const foldT = (t) => String(t).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/é|è/g, 'e').replace(/broccoli/g, 'brokkoli');
const wordsT = (t) => foldT(t).split(/[^a-z0-9]+/).filter(Boolean);
let FDB = null; // wird beim ersten Suchen aus lebensmittel.js gebaut
function foodDb(K, T, H) {
  const ks = K.split(' '), map = ks.map((k) => NI[k]), raw = new Map();
  T.split('\n').forEach((l) => { const a = l.indexOf(';'), b = l.indexOf(';', a + 1); raw.set(l.slice(0, a), [l.slice(a + 1, b), l.slice(b + 1)]); });
  const top = new Map(H.split('\n').map((l) => { const [c, n, syn, p] = l.split('|'); return [c, { n, syn, p: p ? p.split(';').map((q) => { const i = q.lastIndexOf(' '); return [q.slice(0, i), +q.slice(i + 1)]; }) : [] }]; }));
  const list = [...raw].map(([id, [n]]) => { const h = top.get(id), nm = h ? h.n : n; return { id, n: nm, off: n, top: !!h, w: wordsT(nm), x: h ? [...wordsT(h.syn), ...wordsT(n)] : [], r: /tiefgefroren|glutenfrei|Konserve|eiweißarm|Grundbrät|Innereien/.test(n) ? 1 : 0 }; });
  const get = (id) => { const q = raw.get(id); if (!q) return null; const h = top.get(id), v = NK.map(() => null); q[1].split(',').forEach((x, i) => { v[map[i]] = x === '' ? null : +x; });
    if (KOFF[id] != null) v[NI.KOFF] = KOFF[id]; else if (id[0] !== 'N' && id[0] !== 'x') v[NI.KOFF] = 0;
    const name = h ? h.n : q[0], sw = ZERO[id] || /Süßungsmittel|Süßstoff|zuckerfrei/i.test(q[0] + name) ? ZERO[id] || ['?'] : []; return { id, n: name, src: id[0] === 'x' ? 'mittel' : 'bls', v, p: h ? h.p : [], sw, ml: isDrink(id, q[0]), fz: freeSugar(id, q[0], v) }; };
  return { list, get, n: raw.size, top };
}
const isDrink = (id, n) => /^[NP]/.test(id) ? !/pulver/i.test(n) : /^x(0[6-9]|1\d)$/.test(id) || (/^M1[1-3]/.test(id) || /^M(150|182|17)/.test(id) || /^M2[A-Z0-9]/.test(id)) && /milch|kefir|ayran|drink|getränk|shake/i.test(n) && !/pulver|sahne|quark|kondens|^(Sahne)?joghurt/i.test(n) || /(drink|saft|nektar)( |$)/i.test(n) && /^[HCFG]/.test(id);
// Freier Zucker (zugesetzt, aus Honig und Saft) ist nirgends gemessen. Diese Schätzung zieht ab, was von Natur aus in Milch, Obst und Gemüse steckt.
function freeSugar(id, n, v) {
  const s = v[NI.SUGAR]; if (s == null) return null; const sweet = /gesüßt|gezuckert|Zucker|Honig|Konfitüre|Sirup/i.test(n) && !/ungesüßt|ungezuckert/i.test(n), c = id[0], r = (x) => Math.max(0, Math.round(x * 10) / 10);
  if (c === 'F') return /saft|nektar|sirup/i.test(n) || sweet ? s : 0;
  if (c === 'M') return sweet || /shake/i.test(n) ? r(s - 5) : 0;
  if (c === 'C' || c === 'H' || c === 'G' || c === 'K') return sweet || /saft$/i.test(n) ? s : 0;
  if (c === 'B' || c === 'E' || c === 'T' || c === 'U' || c === 'V' || c === 'W' || c === 'Q') return 0;
  if (c === 'N') return /mit (Kondens)?milch/i.test(n) && !/zucker|gesüßt/i.test(n) ? 0 : s;
  if (c === 'P') return /wein (trocken|halbtrocken|lieblich)|^(Pilsner|Lager)/i.test(n) ? 0 : s;
  if (c === 'D' || c === 'S' || c === 'R') return s;
  if (c === 'x') return id === 'x05' || id === 'x06' ? r(s - 4.5) : id === 'x07' ? s : 0;
  return /^Y[89]/.test(id) || sweet ? r(s - 4) : /ketchup/i.test(n) ? s : 0;
}
const near1 = (a, b) => { if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i >= Math.min(a.length, b.length)) return true; const r = (x, k) => x.slice(k); return r(a, i + 1) === r(b, i + 1) || r(a, i) === r(b, i + 1) || r(a, i + 1) === r(b, i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && r(a, i + 2) === r(b, i + 2)); };
function foodSearch(db, q, used = {}, max = 40) {
  const t = wordsT(q); if (!t.length) return [];
  const hit = (e, soft) => { let s = 0; for (const x of t) { const d = e.w.indexOf(x); if (d === 0) s += 0; else if (d > 0) s += 1; else if (e.w.some((w, i) => w.startsWith(x) && (s += (i ? 2.5 : 1.5) + Math.min(2, (w.length - x.length) * 0.25), true))) ; else if (e.x.some((w) => w === x)) s += 2; else if (x.length > 2 && e.x.some((w) => w.startsWith(x))) s += 3; else if (x.length > 3 && (e.w.some((w) => w.includes(x)) || e.x.some((w) => w.includes(x)))) s += 5; else if (soft && x.length > 4 && [...e.w, ...e.x].some((w) => near1(w, x) || (w.length > x.length && near1(w.slice(0, x.length), x)))) s += 6; else return null; } return s + (e.top ? 0 : 6) + e.r * 3 + Math.min(4, e.w.length * 0.35) - Math.min(4, used[e.id] || 0); };
  const run = (soft) => db.list.map((e) => [hit(e, soft), e]).filter((x) => x[0] !== null).sort((a, b) => a[0] - b[0] || a[1].n.length - b[1].n.length);
  let l = run(false); if (!l.length) l = run(true); return l.slice(0, max).map((x) => x[1]);
}

// ---- Open Food Facts: Antwort in unser Format bringen
const OFFV = { ENERCC: ['energy-kcal', 1], PROT625: ['proteins', 1], FAT: ['fat', 1], FASAT: ['saturated-fat', 1], CHO: ['carbohydrates', 1], SUGAR: ['sugars', 1], FIBT: ['fiber', 1], NACL: ['salt', 1], ALC: ['alcohol', 0.79], POLYL: ['polyols', 1], FAPUN3: ['omega-3-fat', 1], VITAA: ['vitamin-a', 1e6], VITD: ['vitamin-d', 1e6], VITE: ['vitamin-e', 1e3], VITK: ['vitamin-k', 1e6], THIA: ['vitamin-b1', 1e3], RIBF: ['vitamin-b2', 1e3], NIAEQ: ['vitamin-pp', 1e3], PANTAC: ['pantothenic-acid', 1e3], VITB6: ['vitamin-b6', 1e6], BIOT: ['biotin', 1e6], FOL: ['vitamin-b9', 1e6], VITB12: ['vitamin-b12', 1e6], VITC: ['vitamin-c', 1e3], K: ['potassium', 1e3], CA: ['calcium', 1e3], MG: ['magnesium', 1e3], P: ['phosphorus', 1e3], FE: ['iron', 1e3], ZN: ['zinc', 1e3], ID: ['iodine', 1e6], CU: ['copper', 1e6], MN: ['manganese', 1e6], KOFF: ['caffeine', 1e3] };
function packG(t) { const m = String(t || '').toLowerCase().replace(/,/g, '.').match(/(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|dl|l)\b/); if (!m) return null; return { g: +m[2] * { kg: 1000, g: 1, ml: 1, cl: 10, dl: 100, l: 1000 }[m[3]], n: +m[1] || 1, ml: /l$/.test(m[3]) }; }
function plausible(v) { const g = (k) => v[NI[k]] || 0, kc = v[NI.ENERCC]; if (kc == null || v[NI.PROT625] == null || v[NI.CHO] == null || v[NI.FAT] == null) return false; if (kc < 0 || kc > 920 || g('PROT625') + g('CHO') + g('FAT') > 106 || g('SUGAR') > g('CHO') + 1.5 || g('FASAT') > g('FAT') + 1) return false; const c = 4 * g('PROT625') + 4 * g('CHO') + 9 * g('FAT') + 2 * g('FIBT') + 7 * g('ALC'), lo = 4 * g('PROT625') + 1.5 * g('CHO') + 9 * g('FAT') - 15; return kc <= c * 1.25 + 15 && kc >= lo * 0.8 - 10; }
function offFood(p) {
  if (!p) return null; const q = p.nutriments || {}, brand = (Array.isArray(p.brands) ? p.brands[0] : String(p.brands || '').split(',')[0] || '').replace(/^[a-z]{2}:/, '').replace(/-/g, ' ').trim(), name = String(p.product_name_de || p.product_name || '').replace(/\s+/g, ' ').trim(); if (!name) return null;
  const v = NK.map((k) => { const o = OFFV[k]; if (!o) return null; const x = num(q[o[0] + '_100g']); return x == null || x < 0 ? null : +(x * o[1]).toPrecision(4); });
  if (v[NI.ENERCC] == null && num(q['energy_100g']) != null) v[NI.ENERCC] = Math.round(num(q['energy_100g']) / 4.184);
  if (!plausible(v)) return null;
  const pk = packG(p.quantity), sv = packG(p.serving_size), ml = pk?.ml || !!sv?.ml || (!pk && v[0] < 70 && /\b(cola|limo|limonade|energy|red bull|drink|saft|schorle|wasser|eistee|ice tea|bier|tee)\b/i.test(name)), ports = []; if (sv && sv.g > 0 && sv.g < 1500) ports.push(['Portion', sv.g]); if (pk && pk.g > 0 && pk.g <= 3000 && (!sv || pk.g !== sv.g)) ports.push([ml ? (pk.g < 400 ? 'Dose' : 'Flasche') : 'Packung', pk.g]);
  const add = Array.isArray(p.additives_tags) ? p.additives_tags : null, sw = add ? [...new Set(add.map((a) => (String(a).match(/^en:e(\d{3})/) || [])[1]).filter((e) => e && SWEET[e]))] : [], zut = `${p.ingredients_text_de || ''} ${p.ingredients_text || ''}`; SWTXT.forEach(([e, r]) => { if (r.test(zut) && !sw.includes(e)) sw.push(e); });
  const full = (brand && !foldT(name).includes(foldT(brand)) ? `${name}, ${brand.replace(/\b\w/g, (c) => c.toUpperCase())}` : name).slice(0, 70), s = v[NI.SUGAR], kc0 = v[0], milk = kc0 < 160 && !/milka|schoko|choco|eis\b|drink mandel|hafer|soja|mandel/i.test(name) && /joghurt|jogurt|yogh?urt|quark|skyr|milch|milk|kefir|pudding|protein drink|käse/i.test(name + (p.categories_tags || '')), nat = (p.categories_tags || []).some?.((c) => /^en:(fruits|vegetables|nuts|frozen-fruits|frozen-vegetables|legumes|cheeses|plain-)/.test(c)) && !/saft|juice|nektar|schoko/i.test(name);
  return { id: 'p' + p.code, n: full, src: 'off', code: String(p.code), v, p: ports, sw, swOk: !!add, ml, fz: s == null ? null : nat ? 0 : milk ? Math.max(0, Math.round((s - 4.7) * 10) / 10) : s };
}
// Gleiche Produkte nur einmal zeigen
const offUnique = (l) => { const seen = {}; return l.filter((f) => { const k = wordsT(f.n).sort().join(' '); if (seen[k]) return false; seen[k] = 1; return true; }); };

// ---- Auswerten
const fItem = (S, id) => S.food.items[id];
const sumFoods = (rows) => { // rows: [{f, g}]
  const v = NK.map(() => 0), kn = NK.map(() => 0); let kc = 0; rows.forEach(({ f, g }) => { const w = Math.max(1, (f.v[0] || 0) * g / 100); kc += w; NK.forEach((_, i) => { if (f.v[i] != null) { v[i] += f.v[i] * g / 100; kn[i] += w; } }); }); return { v, known: kn.map((x) => (kc ? x / kc : 1)) };
};
function eatDay(S, d) {
  const all = S.food.log.filter((e) => e.d === d), rows = all.filter((e) => e.f).map((e) => ({ e, f: fItem(S, e.f), g: e.g })).filter((r) => r.f), sup = all.filter((e) => e.s).map((e) => ({ e, s: S.food.supps.find((q) => q.id === e.s) })).filter((r) => r.s), { v, known } = sumFoods(rows);
  const sv = {}; sup.forEach(({ e, s }) => Object.entries(s.v).forEach(([k, x]) => { sv[k] = (sv[k] || 0) + (num(x) || 0) * (e.q || 1); }));
  const drink = (S.food.water[d] || 0) + rows.filter((r) => r.f.ml && !(r.f.v[NI.ALC] > 0.5)).reduce((q, r) => q + r.g, 0), frei = rows.reduce((q, r) => q + (r.f.fz ?? r.f.v[NI.SUGAR] ?? 0) * r.g / 100, 0);
  return { d, rows, sup, v, known, sv, drink, frei, kcal: v[0], prot: v[NI.PROT625] };
}
const foodOn = (S) => S.settings.essen !== false;
const ageOf = (S) => (num(S.profile.born) ? NOW().getFullYear() - num(S.profile.born) : null);
const AKT = [['Ich sitze viel', 'Büro, Schule, Auto', 1.4], ['Gemischt', 'Sitzen, dazwischen stehen und gehen', 1.6], ['Viel auf den Beinen', 'Verkauf, Gastro, Pflege', 1.8], ['Körperlich schwer', 'Bau, Landwirtschaft', 2]];
const ZIEL = { auf: 'Muskeln aufbauen', halt: 'Gewicht halten', ab: 'Abnehmen' };
// Kalorien und Ziele. Grundumsatz nach Mifflin und St Jeor, Alltag als PAL nach DGE, dazu 0,06 je Training pro Woche (die DGE rechnet 0,3 für etwa fünf)
function foodNeed(S) {
  const kg = bodyKg(S, today()), cm = num(S.profile.cm), age = ageOf(S); if (!kg || !cm || !age) return null;
  const sex = S.profile.sex, bmr = 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : sex === 'w' ? -161 : -78), tr = Math.min(7, goalNow(S) || 0), pal = AKT[S.profile.akt ?? 0][2] + Math.min(0.3, 0.06 * tr), calc = bmr * pal, hold = num(S.food.hold) || calc, bmi = kg / (cm / 100) ** 2;
  let goal = S.profile.ziel || 'auf', block = ''; if (goal === 'ab' && age < 18) { goal = 'halt'; block = 'Unter 18 rechne ich kein Abnehmen aus. Das gehört zu einem Arzt.'; } else if (goal === 'ab' && bmi < 20) { goal = 'halt'; block = 'Für deine Größe wiegst du schon wenig. Darum rechne ich dir kein Minus aus.'; }
  const diff = goal === 'auf' ? Math.min(350, hold * 0.12) : goal === 'ab' ? -Math.min(500, hold * 0.18) : 0, kcal = Math.round(Math.max(bmr, hold + diff) / 10) * 10, pk = Math.min(kg, 30 * (cm / 100) ** 2), lo = Math.round(1.6 * pk), hi = Math.round(2.2 * pk), prot = goal === 'ab' ? Math.round(2 * pk) : lo;
  const fat = Math.round(kcal * 0.3 / 9), carb = Math.round((kcal - prot * 4 - fat * 9) / 4);
  return { kcal, bmr: Math.round(bmr), pal, calc: Math.round(calc), hold: Math.round(hold), diff: diff ? Math.round(kcal - hold) : 0, goal, block, kg, bmi, age, tr, prot, lo, hi, fat, carb, zucker: Math.round(kcal * 0.1 / 4), sat: Math.round(kcal * 0.1 / 9), ownHold: !!num(S.food.hold) };
}
// Trinken: Die DGE nennt je nach Alter, wie viel ml pro Kilo und Tag aus Getränken kommen sollen (Getränke in ml, dazu das Gewicht, für das die Tabelle gilt).
// Beim Sport kommt dazu, was man ausschwitzt: 0,5 Liter pro Stunde Krafttraining, 0,7 Liter pro Stunde Cardio (ACSM: 0,4 bis 0,8 Liter pro Stunde bei Ausdauer, TK: 0,5 bis 1 Liter bei Freizeitsport)
const DRINK = [[19, 1530, 61], [25, 1470, 67], [51, 1410, 65], [65, 1230, 66], [999, 1310, 66]];
function drinkNeed(S, d = today()) {
  const kg = bodyKg(S, d), cm = num(S.profile.cm), age = ageOf(S) || 30, [, ml, ref] = DRINK.find((x) => age < x[0]), w = kg && cm ? Math.min(kg, 30 * (cm / 100) ** 2) : kg, base = w ? Math.min(2500, Math.max(1300, ml * w / ref)) : 1500; let kraft = 0, aus = 0;
  S.sessions.filter((x) => x.date === d).forEach((x) => { const c = (x.cardio || []).reduce((q, y) => q + (num(y.min) || 0), 0), all = num(x.minutes) || 0; aus += c; kraft += isStrength(x) ? Math.max(20, (all || 60 + c) - c) : 0; });
  if (d === today() && S.active?.start) kraft += Math.min(180, Math.max(0, (+NOW() - S.active.start) / 6e4));
  const r = (x) => Math.round(x / 50) * 50, b = r(base), plus = Math.min(2000, r(Math.min(kraft, 240) / 60 * 500 + Math.min(aus, 240) / 60 * 700)); return { base: b, plus, all: b + plus, min: Math.round(kraft + aus), kg: !!w };
}
const drinkGoal = (S, d = today()) => drinkNeed(S, d).all;
const refOf = (S, k) => { const n = SUPK[k]; if (!n || n.m == null) return null; const s = S.profile.sex; if (k === 'FE' && s === 'w' && (ageOf(S) || 30) > 51) return 14; return s === 'm' ? n.m : s === 'w' ? n.w : Math.max(n.m, n.w); };
// Ein Tag zählt für Schnitte erst, wenn ungefähr alles eingetragen ist
function goodDay(S, d, n = foodNeed(S)) { const x = eatDay(S, d); return x.rows.length >= 2 && x.kcal >= (n ? n.kcal * 0.6 : 1200); }
const goodDays = (S, from, to) => { const n = foodNeed(S), have = [...new Set(S.food.log.filter((e) => e.f && e.d >= from && e.d <= to).map((e) => e.d))]; return have.filter((d) => goodDay(S, d, n)).sort(); };
function foodAvg(S, days) {
  if (!days.length) return null; const l = days.map((d) => eatDay(S, d)), n = l.length, v = NK.map((_, i) => l.reduce((q, x) => q + x.v[i], 0) / n), tot = l.reduce((q, x) => q + Math.max(1, x.kcal), 0), known = NK.map((_, i) => l.reduce((q, x) => q + x.known[i] * Math.max(1, x.kcal), 0) / tot), sv = {};
  l.forEach((x) => Object.entries(x.sv).forEach(([k, a]) => { sv[k] = (sv[k] || 0) + a / n; })); return { n, v, known, sv, drink: l.reduce((q, x) => q + x.drink, 0) / n, frei: l.reduce((q, x) => q + x.frei, 0) / n, kcal: v[0], prot: v[NI.PROT625] };
}
// Vitamine und Mineralstoffe gegen den Richtwert. food und supp getrennt, known: Anteil des Essens, für den der Wert bekannt ist
function nutrList(S, a, keys) {
  return keys.map((k) => { const n = NU[k], div = n.div || 1, food = a.v[NI[k]] / div, supp = a.sv[k] || 0, ref = refOf(S, k), known = a.known[NI[k]]; return { k, n: n.n, u: n.u, food, supp, have: food + supp, ref, p: (food + supp) / ref, known, est: (known > 0.3 ? food / known : food) + supp }; });
}
function omega(a) { return { food: (a.v[NI['F20:5CN3']] + a.v[NI['F22:6CN3']]) * 1000, supp: a.sv.OM3 || 0, known: a.known[NI['F22:6CN3']] }; }
function aminoList(S, a) { const kg = bodyKg(S, today()) || 75, pr = a.v[NI.PROT625] || 0; return Object.entries(AMINO).map(([k, [n, mg, ks, t]]) => ({ k, n, t, have: ks.reduce((q, x) => q + a.v[NI[x]], 0), ref: mg * kg / 1000 })).map((x) => ({ ...x, p: x.have / x.ref, pr })); }
// Für wie viel vom Eiweiß die Aminosäuren bekannt sind
const aminoKnown = (S, days) => { let a = 0, b = 0; days.forEach((d) => eatDay(S, d).rows.forEach((r) => { const p = (r.f.v[NI.PROT625] || 0) * r.g / 100; b += p; if (r.f.v[NI.LEU] != null) a += p; })); return b ? a / b : 0; };
// Süßstoffe: welche, woraus, wie viel. Die genaue Menge steht auf keiner Packung, bei Getränken kennt man aber die erlaubte Höchstmenge
function sweetList(S, days) {
  const out = {}; let mlAll = 0; days.forEach((d) => eatDay(S, d).rows.forEach((r) => { if (!r.f.sw?.length) return; if (r.f.ml) mlAll += r.g; r.f.sw.forEach((e) => { const o = (out[e] ??= { e, n: SWEET[e][0], adi: SWEET[e][1] || null, poly: POLYOL.includes(e), from: {}, mg: 0, est: 0, estOk: true, open: false, days: new Set() }); const q = (o.from[r.f.id] ??= { n: r.f.n, g: 0, t: 0, ml: r.f.ml }); q.g += r.g; q.t++; o.days.add(d); const lim = SWEET[e][2]; if (r.f.ml && lim) { o.mg += lim * r.g / 1000; const m = SWMG[swArt(r.f.n)]?.[e]; if (m) o.est += Math.min(m, lim) * r.g / 1000; else o.estOk = false; } else if (!o.poly && e !== '?') o.open = true; }); }));
  const kg = bodyKg(S, today()) || 70, n = Math.max(1, days.length); return Object.values(out).map((o) => ({ ...o, days: o.days.size, from: Object.values(o.from).sort((a, b) => b.g - a.g), mgDay: o.mg / n, p: o.adi && o.mg ? o.mg / n / (o.adi * kg) : null, estDay: o.estOk && o.est ? o.est / n : null, pe: o.adi && o.estOk && o.est ? o.est / n / (o.adi * kg) : null })).sort((a, b) => (a.e === '?') - (b.e === '?') || a.poly - b.poly || b.days - a.days);
}
// Woher kommt es? Anteile je Lebensmittel
function foodFrom(S, days, get, max = 5) { const m = {}; days.forEach((d) => eatDay(S, d).rows.forEach((r) => { const x = get(r.f) * r.g / 100; if (x > 0) { const o = (m[r.f.id] ??= { id: r.f.id, n: r.f.n, v: 0, t: 0 }); o.v += x; o.t++; } })); const l = Object.values(m).sort((a, b) => b.v - a.v), all = l.reduce((q, x) => q + x.v, 0); return l.slice(0, max).map((x) => ({ ...x, p: all ? x.v / all : 0 })); }
const suppLast = (S, id) => S.food.log.filter((e) => e.s === id).map((e) => e.d).sort().pop() || null;
// Wie regelmäßig ein Supplement genommen wurde. Gezählt wird ab dem ersten Eintrag, höchstens 30 Tage oder 5 Wochen zurück
function suppStat(S, s) {
  const T = today(), ds = [...new Set(S.food.log.filter((e) => e.s === s.id && e.d <= T).map((e) => e.d))].sort(), set = new Set(ds), first = ds[0] || null, out = { first, all: ds.length, set, run: 0, best: 0, hit: 0, of: 0, unit: 'tag' }; if (!first) return out;
  let r = 0, prev = null; ds.forEach((d) => { r = prev && daysBetween(prev, d) === 1 ? r + 1 : 1; out.best = Math.max(out.best, r); prev = d; }); out.run = daysBetween(prev, T) <= 1 ? r : 0;
  if (s.re === 'woche') { out.unit = 'woche'; for (let i = 0; i < 5; i++) { const p = period('week', -i); if (p.to < first) break; const h = ds.some((d) => d >= p.from && d <= p.to); if (i === 0 && !h) continue; out.of++; if (h) out.hit++; } }
  else { const from = first > addDays(T, -29) ? first : addDays(T, -29), end = set.has(T) ? T : addDays(T, -1); out.hit = ds.filter((d) => d >= from).length; out.of = Math.max(out.hit, daysBetween(from, end) + 1); }
  // Kreatin: Mit 3 g am Tag dauert es rund vier Wochen, bis die Speicher in den Muskeln voll sind
  if (s.v.KREA > 0) out.krea = { g: s.v.KREA, n: ds.filter((d) => d > addDays(T, -28)).length, low: s.v.KREA < 3 };
  return out;
}
// Echter Verbrauch aus Essen und Gewichtsverlauf: 1 kg Körpergewicht entspricht rund 7700 kcal. Erst ab drei Wochen mit genug Daten
function realNeed(S) {
  const w = S.weights.filter((x) => num(x.kg) && x.date >= addDays(today(), -42)).sort((a, b) => (a.date < b.date ? -1 : 1)); if (w.length < 4) return null; const from = w[0].date, to = w[w.length - 1].date, span = daysBetween(from, to); if (span < 20) return null;
  const g = goodDays(S, from, addDays(to, -1)); if (g.length < span * 0.7) return null; const X = w.map((x) => daysBetween(from, x.date)), Y = w.map((x) => num(x.kg)), mx = X.reduce((a, b) => a + b, 0) / X.length, my = Y.reduce((a, b) => a + b, 0) / Y.length, sl = X.reduce((q, x, i) => q + (x - mx) * (Y[i] - my), 0) / X.reduce((q, x) => q + (x - mx) ** 2, 0);
  const eat = foodAvg(S, g).kcal, kcal = Math.round((eat - sl * 7700) / 10) * 10, c = foodNeed(S); if (!c || kcal < c.bmr || kcal > c.calc * 1.5) return null; return { kcal, eat: Math.round(eat), perWeek: sl * 7, days: g.length, span };
}
// Einfluss aufs Erholen: bewusst klein und nur, wenn mindestens zwei der letzten drei Tage gut eingetragen sind
function foodRecover(S, d = today()) {
  if (!S.food || !foodOn(S)) return { f: 1, why: [] }; const n = foodNeed(S); if (!n) return { f: 1, why: [] }; const g = goodDays(S, addDays(d, -3), addDays(d, -1)); if (g.length < 2) return { f: 1, why: [] }; const a = foodAvg(S, g), why = [];
  if (a.prot < 1.2 * Math.min(n.kg, n.lo / 1.6)) why.push('wenig Eiweiß'); if (a.kcal < n.hold - 500) why.push('zu wenig Kalorien'); return { f: 1 + 0.1 * why.length, why };
}

// ---- Trainer-Hinweise: erst Essen, dann Präparate, nie eine Diagnose
const QPROT = [['Magerquark', 250, 30], ['Skyr', 200, 20], ['Hähnchenbrust', 150, 46], ['Körnigem Frischkäse', 200, 27], ['Thunfisch aus der Dose', 140, 32]];
const grund = (S) => (S.profile.ziel === 'ab' ? 'So bleiben beim Abnehmen die Muskeln.' : 'So kann dein Körper Muskeln aufbauen.');
function foodHints(S, at = NOW()) {
  const out = [], T = today(), n = foodNeed(S), add = (k, prio, t, more, go) => { const h = S.food.hide[k]; if (h && h > T) return; out.push({ k, prio, t, more, go }); }, tod = eatDay(S, T), h = at.getHours();
  if (n && tod.rows.length && h >= 14 && tod.prot < n.prot * 0.85) { const miss = Math.round(n.prot - tod.prot), own = Object.values(S.food.items).filter((f) => f.v[NI.PROT625] >= 9 && f.v[0] && f.v[NI.PROT625] * 4 / f.v[0] > 0.45 && !/pulver/i.test(f.n)).sort((a, b) => (b.u || 0) - (a.u || 0))[0], s = own ? [own.n, Math.round(Math.min(500, Math.min(miss, 40) / own.v[NI.PROT625] * 100) / 10) * 10] : QPROT[+T.slice(-2) % QPROT.length];
    add('prot', 1, `Noch ${miss} g Eiweiß bis zu deinem Ziel. ${own ? `Zum Beispiel ${s[1]} g ${own.n}.` : `${s[1]} g ${s[0]} ${s[0] === 'Thunfisch aus der Dose' || s[0] === 'Magerquark' || s[0] === 'Skyr' || s[0] === 'Körnigem Frischkäse' ? 'bringen' : 'bringen'} etwa ${s[2]} g.`.replace('Körnigem', 'Körniger')}`, grund(S), 'estat'); }
  const days = goodDays(S, addDays(T, -14), addDays(T, -1)), a = days.length >= 5 ? foodAvg(S, days) : null;
  if (a && n) {
    if (a.kcal < n.bmr) add('wenig', 2, `Du isst im Schnitt nur ${fmt(Math.round(a.kcal / 10) * 10)} kcal am Tag. Das ist weniger, als dein Körper schon im Liegen braucht.`, 'Auf Dauer kostet das Muskeln, Kraft und Erholung. Iss mehr, oder prüf, ob du alles eingetragen hast. Wenn dir das Essen schwerfällt, sprich mit jemandem darüber, zum Beispiel mit deinem Hausarzt.');
    else if (n.goal === 'auf' && a.kcal < n.hold - 150) add('mehr', 3, `Zum Aufbauen fehlen dir im Schnitt ${fmt(Math.round((n.kcal - a.kcal) / 10) * 10)} kcal am Tag.`, 'Mit einem kleinen Plus baust du leichter auf. Nüsse, Haferflocken, Nudeln oder ein Glas Milch machen es einfach.', 'estat');
    if (a.prot < n.lo * 0.85) add('protw', 3, `Im Schnitt ${Math.round(a.prot)} g Eiweiß am Tag, dein Ziel sind ${n.prot} g.`, 'Am einfachsten klappt es mit etwas Eiweiß zu jeder Mahlzeit: Quark, Eier, Fleisch, Fisch, Tofu oder Linsen.', 'estat');
    if (a.frei > n.zucker * 1.15) { const top = foodFrom(S, days, (f) => f.fz ?? f.v[NI.SUGAR] ?? 0, 1)[0]; add('zucker', 4, `Im Schnitt etwa ${Math.round(a.frei)} g zugesetzter Zucker am Tag. Empfohlen sind höchstens ${n.zucker} g.`, `${top ? `Am meisten kommt von: ${top.n}. ` : ''}Schon kleine Tausche helfen: Wasser oder Schorle statt Limo, Naturjoghurt mit Obst statt Fruchtjoghurt.`, 'esuess'); }
    if (a.known[NI.FIBT] > 0.7 && a.v[NI.FIBT] < 20) add('ballast', 6, `Nur etwa ${Math.round(a.v[NI.FIBT])} g Ballaststoffe am Tag. Gut sind 30 g.`, 'Vollkornbrot statt Weißbrot, Haferflocken, Linsen, Gemüse und Obst mit Schale. Steigere langsam und trink genug.', 'enaehr');
    if (a.v[NI.NACL] > 9) add('salz', 7, `Etwa ${fmt(Math.round(a.v[NI.NACL] * 10) / 10)} g Salz am Tag. Empfohlen sind höchstens 6 g.`, 'Das meiste steckt in Brot, Wurst, Käse und Fertigessen.', 'enaehr');
    if (a.v[NI.ALC] > 12) add('alk', 6, 'Alkohol bremst Erholung und Muskelaufbau.', 'Am besten für dich ist kein Alkohol, sagt auch die Deutsche Gesellschaft für Ernährung.');
    nutrList(S, a, [...VITS, ...MINS]).filter((x) => !['VITD', 'ID', 'CU', 'MN', 'P', 'K', 'BIOT', 'PANTAC'].includes(x.k) && x.known > 0.7 && x.est < x.ref * 0.7).sort((p, q) => p.est / p.ref - q.est / q.ref).slice(0, 3).forEach((x, i) => add('n' + x.k, 5 + i, `${x.n} könnte knapp sein: im Schnitt etwa ${fmtN(x.est)} von ${fmtN(x.ref)} ${x.u} am Tag.`, `${NU[x.k].f} ${NU[x.k].p || 'Klappt das mit dem Essen nicht, kann ein Präparat helfen. Frag im Zweifel deinen Arzt.'}`, 'enaehr'));
    const o = omega(a); if (o.known > 0.6 && o.food + o.supp < 125) add('omega', 8, 'Wenig Omega-3 aus Fisch in den letzten zwei Wochen.', `${SUPK.OM3.f} ${SUPK.OM3.p}`, 'enaehr');
    const tier = days.some((d) => eatDay(S, d).rows.some((r) => /^(M|E1|T|U|V|W)/.test(r.f.id) || (r.f.v[NI.VITB12] || 0) > 0.1 || r.f.src === 'off')); if (!tier && days.length >= 7 && !S.food.supps.some((s) => s.v.VITB12)) add('b12', 2, 'Du isst gerade gar nichts Tierisches. Dann fehlt auf Dauer Vitamin B12.', 'Aus Pflanzen bekommst du es nicht zuverlässig. Die Deutsche Gesellschaft für Ernährung rät bei veganem Essen zu einem Präparat. Dein Vorrat hält lange, aber nicht ewig.', 'esupps');
    const m = +T.slice(5, 7); if ((m >= 10 || m <= 3) && !S.food.supps.some((s) => s.v.VITD)) add('sonne', 9, 'Winterzeit: Deine Haut macht gerade kaum Vitamin D.', `${NU.VITD.p} Raus ans Tageslicht hilft trotzdem, für Schlaf und Laune.`, 'enaehr');
    const sw = sweetList(S, days).filter((x) => x.p > 0.8)[0]; if (sw) add('suess', 5, `Viele Getränke mit ${sw.n}.`, 'Im ungünstigsten Fall kommst du nah an die Menge, die als unbedenklich gilt. Wechsel öfter mit Wasser ab.', 'esuess');
  }
  S.food.supps.filter((s) => s.re && !s.gone).forEach((s) => { const l = suppLast(S, s.id), d = l ? daysBetween(l, T) : null, lim = { tag: 2, woche: 9 }[s.re] || 2; if (d != null && d > lim) add('s' + s.id, 4, `${s.n} hast du vor ${d} Tagen zuletzt eingetragen.`, 'Ein paar Tage Pause sind nicht schlimm. Hol nichts doppelt nach, mach einfach normal weiter.', 'esupps'); });
  S.food.supps.filter((s) => !s.gone).forEach((s) => { const over = Object.entries(s.v).find(([k, x]) => SUPK[k]?.max && x > SUPK[k].max * 1.01); if (over && suppLast(S, s.id) >= addDays(T, -7)) add('o' + s.id, 6, `${s.n === SUPK[over[0]].n ? '' : s.n + ': '}${fmtN(over[1])} ${SUPK[over[0]].u} ${SUPK[over[0]].n} sind mehr, als das Bundesinstitut für Risikobewertung für ein Präparat am Tag empfiehlt (${fmtN(SUPK[over[0]].max)} ${SUPK[over[0]].u}).`, 'Hat dein Arzt es so verordnet, passt das. Sonst lass es einmal prüfen.', 'esupps'); });
  return out.sort((x, y) => x.prio - y.prio);
}
const fmtN = (x) => (x == null ? '–' : fmt(x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x) : x >= 1 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100, 2));
// Fazit über einen Zeitraum, höchstens drei Sätze
function foodRecap(S, p) {
  if (!S.food || !foodOn(S)) return []; const to = p.to < today() ? p.to : addDays(today(), -1), days = goodDays(S, p.from, to), need = p.kind === 'week' ? 3 : 7; if (days.length < need) return []; const a = foodAvg(S, days), n = foodNeed(S), out = [];
  out.push(n ? `Essen: im Schnitt ${Math.round(a.prot)} g Eiweiß am Tag. ${a.prot >= n.prot * 0.97 ? 'Ziel geschafft, stark.' : a.prot >= n.prot * 0.85 ? `Fast am Ziel von ${n.prot} g.` : `Dein Ziel sind ${n.prot} g, da geht noch was.`}` : `Essen: im Schnitt ${fmt(Math.round(a.kcal))} kcal und ${Math.round(a.prot)} g Eiweiß am Tag.`);
  if (n && a.frei > n.zucker * 1.15) out.push(`Zucker war etwas viel, etwa ${Math.round(a.frei)} g am Tag.`); else if (n && a.frei <= n.zucker && days.length >= need + 1) out.push('Zucker im grünen Bereich.');
  return out;
}
// Gute Quellen für einen Nährstoff, aus den häufigsten Lebensmitteln, je übliche Portion
function bestFoods(db, k, max = 8) { const i = k === 'OM3' ? null : NI[k], div = NU[k]?.div || 1, l = []; for (const [id, h] of db.top) { if (/^[DSPWXYxQ]/.test(id) || /saft|iso|kokos|pommes|pulver|gekocht, mit/i.test(h.n) || /, roh$/.test(h.n) && !/^[FGH]/.test(id) || !h.p.length) continue; const f = db.get(id), x = k === 'OM3' ? ((f.v[NI['F20:5CN3']] || 0) + (f.v[NI['F22:6CN3']] || 0)) * 1000 : (f.v[i] || 0) / div, p = h.p[0]; if (x > 0) l.push({ id, n: h.n, p, v: x * p[1] / 100 }); } return l.sort((a, b) => b.v - a.v).slice(0, max); }
