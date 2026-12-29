const VERSION = '1.13.0';
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let S = emptyState();
const ui = { tab: 'heute', stack: [], sheet: null, week: false, period: { kind: 'week', off: 0 }, openGroup: 0, edit: null, scroll: {} };
const PREVIEW = !!window.GYM_PREVIEW;
const save = () => Store.save(S);
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const dShort = (s) => `${day(s).getDate()}. ${MONTHS[day(s).getMonth()].slice(0, 3)}${s.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + s.slice(0, 4)}`;
const dNum = (s) => `${day(s).getDate()}.${day(s).getMonth() + 1}.`;
const dLong = (s) => `${DAYS[day(s).getDay()]}, ${day(s).getDate()}. ${MONTHS[day(s).getMonth()]}`;
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} Std. ${Math.round(m % 60) ? Math.round(m % 60) + ' Min.' : ''}`.trim() : `${Math.round(m)} Min.`);
const kg = (v) => (v >= 1e5 ? `${fmt(v / 1000, 0)} t` : `${fmt(v, 0)} kg`);
const tonnes = (v) => (v >= 1e4 ? `${fmt(v / 1000, v >= 1e5 ? 0 : 1)} t` : kg(v));

const pl = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b}`;

// ---------- Bausteine
const P = {
  lauch: '<path d="M12 22v-9M12 13c-1.500-3-4.500-4.500-6-9 3 .5 5 2.500 6 5.500M12 13c1.500-3 4.500-4.500 6-9-3 .5-5 2.500-6 5.500M12 9.500V3"/>',
  kranz: '<path d="M7 20c-3-3-4-8-2-12M17 20c3-3 4-8 2-12M5.500 15.500l-2 .5M4.500 11.500L3 10.500M6 7.500l-1-1.500M18.500 15.500l2 .5M19.500 11.500l1.500-1M18 7.500l1-1.500M9 21h6"/>',
  skull: '<path d="M12 3C7.600 3 5 6 5 9.800c0 2.300 1.100 3.800 2.500 4.800V18h9v-3.400c1.400-1 2.500-2.500 2.500-4.800C19 6 16.400 3 12 3zM9.300 11.300h.1M14.600 11.300h.1M10.500 18v2.500M13.500 18v2.500M11.200 14.300l.8-1.300.8 1.300"/>',
  share: '<path d="M12 3v12M7.500 7.500L12 3l4.500 4.500M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  gym: '<path d="M2 12h20M6 6v12M18 6v12M3.5 9v6M20.5 9v6"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5"/>', graph: '<path d="M3 18l6-7 4 4 8-9"/>',
  cup: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.5 4.500 3.800 4.800M17 6h3.500c0 3-1.500 4.500-3.800 4.800M12 15v5M8 20h8"/>', whistle: '<path d="M10 8h12v4h-5.200A6 6 0 1 1 10 8z"/><path d="M10 13.500h.01M13 4V2M17 4.500l1-1.500M9 4.500L8 3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  cam: '<path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.200"/>', dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', up: '<path d="M12 20V5M5 12l7-7 7 7"/>', eq: '<path d="M5 9h14M5 15h14"/>', heart: '<path d="M3 12h4l2.500-6 4 12 2.500-6h5"/>', chain: '<path d="M9 7H7a5 5 0 0 0 0 10h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8"/>', save: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'
};
const ic = (n, s = 24, w = 2) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === 'dots' ? 3 : w}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${P[n] || SY[n] || ''}</svg>`;
const FLAME = 'M12 2c1 4 6.5 6.5 6.5 12.3a6.5 6.5 0 0 1-13 0c0-2.6 1.1-4.3 2.4-5.8.4 1.9 1.2 2.7 2.2 3C9.7 8.3 10.2 4.7 12 2z';
const flame = (s, col, hole = 'var(--bg)') => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" style="flex:none"><path d="${FLAME}" fill="${col}"/>${s > 30 ? `<path d="M12 12.5c.5 1.700 2.600 2.600 2.600 4.700a2.600 2.600 0 0 1-5.200 0c0-1.900 2-2.700 2.600-4.700z" fill="${hole}"/>` : ''}</svg>`;
const flameLine = (s) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#7C848E" stroke-width="2" style="flex:none"><path d="${FLAME}"/></svg>`;
function fig(col, h, tap) {
  const w = Math.round(h * 170 / 396), one = (M, l) => `<svg role="img" aria-label="${l}" width="${w}" height="${h}" viewBox="15 0 170 396"><path d="${BODY}" fill="#41464D"/>${Object.entries(M).map(([k, d]) => `<path d="${d}" fill="${col[k] || '#6A727C'}"${tap ? ` data-a="mus" data-v="${k}" style="cursor:pointer"` : ''}/>`).join('')}</svg>`;
  return `<div style="display:flex;flex:none">${one(MF, 'Muskeln von vorne')}${one(MB, 'Muskeln von hinten')}</div>`;
}
const HIT = [null, '#93626B', '#BC4550', '#F0222E']; // leicht, halb, voll
const hitCol = (exs) => Object.fromEntries(Object.entries(hits(exs)).map(([m, v]) => [m, HIT[v]]));
const dayCol = (d) => hitCol((d?.items || []).map((i) => getEx(S, i.ex)));
const BACKM = ['lat_o', 'lat_u', 'rauten', 'rotatoren', 'trapez', 'trapez_m', 'trapez_u', 'schulter_h', 'unterer', 'trizeps_l', 'trizeps_s', 'po', 'huefte', 'beinbeuger', 'waden', 'soleus'];
// Ausschnitt der Figur, der zum Hauptmuskel passt: Arme und Unterschenkel werden herangezoomt
const VIEW = { arm: '116 88 64 64', unterarm: '130 124 64 64', bein: '34 172 132 132', wade: '40 276 120 120', unterer: '38 90 124 124', oben: '38 50 124 124', bauch: '50 98 100 100' };
const viewOf = (ex) => { const k = ex.prim[0] || '', a = areaOf(k); return { M: BACKM.includes(k) ? MB : MF, box: VIEW[k === 'unterer' ? 'unterer' : a === 'bizeps' || a === 'trizeps' ? 'arm' : a === 'unterarm' ? 'unterarm' : a === 'waden' ? 'wade' : ['quads', 'beinbeuger', 'po'].includes(a) ? 'bein' : a === 'bauch' ? 'bauch' : 'oben'] }; };
function mini(ex) {
  const { M, box } = viewOf(ex), h = hits([ex]);
  return `<svg class="mini" aria-hidden="true" viewBox="${box}"><path d="${BODY}" fill="#41464D"/>${Object.entries(M).map(([m, d]) => `<path d="${d}" fill="${HIT[h[m]] || '#6A727C'}"/>`).join('')}</svg>`;
}
// Die drei wichtigsten Muskeln des Tages, in der Reihenfolge, in der sie drankommen
const mainMuscles = (d) => { const c = {}; (d?.items || []).forEach((i) => { const h = {}; Object.entries(hits([getEx(S, i.ex)])).forEach(([m, v]) => { const k = areaOf(m); h[k] = Math.max(h[k] || 0, v); }); Object.entries(h).sort((x, y) => y[1] - x[1]).forEach(([k, v]) => { c[k] = (c[k] || 0) + (v === 3 ? i.sets : v === 2 ? i.sets / 2 : 0); }); }); const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]); return Object.keys(c).filter((m) => top.includes(m)); };
const avatar = (big) => { const p = Store.photos.profil; return p ? `<img src="${p}" alt="">` : esc((S.profile.name || 'G')[0].toUpperCase()); };
const RSYM = ['lauch', 'scheibe', 'gym', 'kranz', 'pose', 'skull'];
const crown = (L, big) => (L.lv >= 95 ? `<span class="crown${L.lv >= 100 ? ' dia' : ''}${big ? ' big' : ''}" aria-hidden="true"><svg viewBox="0 0 24 16" width="${big ? 44 : 24}" height="${big ? 30 : 16}"><path d="M2 14 1 3l6 5 5-7 5 7 6-5-1 11z" fill="currentColor" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>${L.lv >= 100 ? '<path d="M12 4l1.800 3L12 10l-1.800-3zM5 7l1.200 2L5 11 3.800 9zM19 7l1.200 2L19 11l-1.200-2z" fill="#fff" opacity=".85"/>' : ''}</svg></span>` : '');
const frameCls = () => { const f = S.look?.frame; return f && f !== 'schlicht' ? ` fr-${f}` : ''; };
const avaBtn = () => { const L = level(S), fresh = L.upAt && daysBetween(L.upAt, today()) <= 7 && L.rank > 0; return `<button class="ava${frameCls()}" data-a="go" data-v="profil" aria-label="Profil, Level ${L.lv}: ${esc(L.name)}">${crown(L)}${avatar()}<span class="lvb" aria-hidden="true">${L.lv}</span>${fresh ? `<span class="rks" aria-hidden="true">${ic(RSYM[L.rank], 14, 2.4)}</span>` : ''}</button>`; };
const head = (title, sub, right) => `<div class="head"><div class="grow"><h1>${title}</h1>${sub ? `<div class="mu sm">${sub}</div>` : ''}</div>${right ?? avaBtn()}</div>`;
const headBack = (title, right = '') => `<div class="head"><button class="back" data-a="back" aria-label="Zurück">${ic('back', 26)}</button><h1 class="grow" style="font-size:24px;line-height:28px">${title}</h1>${right}</div>`;
const press = (on) => `aria-pressed="${!!on}"`;
const exTxt = (s, ex) => (s ? setTxt(s, ex) : '');

// ---------- Medaillen: Form und Metall zeigen die Stufe, die Sterne die Seltenheit
const SY = {
  amboss: '<path d="M3 7h18c0 3-3 4.500-6 5v3l3 4.500H6L9 15v-3c-3-.5-6-2-6-5z"/>',
  scheibe: '<path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0zM9.500 12a2.500 2.500 0 1 0 5 0 2.500 2.500 0 0 0-5 0zM12 5.500h.1M12 18.500h.1M5.500 12h.1M18.500 12h.1"/>',
  pose: '<circle cx="12" cy="5" r="2.200"/><path d="M8.500 9.500L9.500 16.500h5l1-7zM8.500 10C6 10 4.200 9 3.800 6.300 3.500 4.800 4.800 4 5.800 4.800M15.500 10C18 10 19.800 9 20.200 6.300 20.500 4.800 19.200 4 18.200 4.800M10 16.500L9 21.500M14 16.500l1 5"/>',
  kettle: '<path d="M8.500 9.500a3.500 3.500 0 0 1 7 0M6 14.500a6 6 0 1 0 12 0c0-2.800-2-5-6-5s-6 2.200-6 5zM8.500 9.500L8 11M15.500 9.500l.5 1.500"/>',
  krone2: '<path d="M3 18h18M4 18l-1.500-9 5 3.500L12 5l4.500 7.500 5-3.500L20 18M12 21v-3"/>',
  stern: '<path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z"/>',
  titan: '<path d="M2 6v6M5 4.500v9M5 9h14M19 4.500v9M22 6v6M8.500 9l1.500 5 2 1.500 2-1.500 1.500-5M10 14.500L8 21.500M14 14.500l2 7"/>',
  phoenix: '<path d="M12 13c-1-4-5-7-10-8 .5 6 4 10 8 10.500L8 21l4-2.500 4 2.500-2-5.500c4-.5 7.500-4.500 8-10.500-5 1-9 4-10 8zM12 9.500c-2-2-1-3.500 0-6 1 2.500 2 4 0 6z"/>',
  ultra: '<path d="M12 2l2 5.500 5-2.500-2.500 5 5.500 2-5.500 2 2.500 5-5-2.500L12 22l-2-5.500-5 2.500 2.500-5L2 12l5.500-2L5 5l5 2.500zM12.800 8.500L10.500 12.300h3L11.200 16"/>',
  welle: '<path d="M2 8c3.300-4 6.700 4 10 0s6.700 4 10 0M2 13c3.300-4 6.700 4 10 0s6.700 4 10 0M2 18c3.300-4 6.700 4 10 0s6.700 4 10 0"/>', tacho: '<path d="M3.500 18a9.500 9.500 0 1 1 17 0zM12 14l4-5M6.500 13h.1M9 8.500h.1M17.500 13h.1"/>',
  lunge: '<path d="M12 3v8M12 11l-3 2.500M12 11l3 2.500M9 7c-4 1-6.500 6-6.500 11 0 3 6.500 2.500 6.500-1zM15 7c4 1 6.500 6 6.500 11 0 3-6.500 2.500-6.500-1z"/>', zahnrad: '<circle cx="12" cy="12" r="3"/><path d="M12 2.500v3.500M12 18v3.500M2.500 12H6M18 12h3.500M5.300 5.300l2.500 2.500M16.200 16.200l2.500 2.500M5.300 18.700l2.500-2.500M16.200 7.800l2.500-2.500M6 12a6 6 0 1 0 12 0 6 6 0 0 0-12 0z"/>',
  herzblitz: '<path d="M12 20.500C5 15.500 2.500 12 2.500 8.500A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9.500 1.500c0 3.500-2.500 7-9.500 12zM12.800 7.500L10 12h4l-2.500 4.500"/>',
  strasse: '<path d="M8 3L3.500 21M16 3l4.500 18M12 4v2.500M12 10v3M12 17v3.500"/>', tropfen: '<path d="M12 2.500c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10.500 8 7.500 12 2.500zM9 14.500a3 3 0 0 0 3 3"/>',
  fork: '<path d="M6 3v5a2.500 2.500 0 0 0 5 0V3M8.500 3v18M17 21v-7M17 14c-2.500-1-3-8 0-11z"/>', tree: '<path d="M12 2.500l4.500 6h-2.500l4 5.500h-3l4 4.500H5L9 14H6l4-5.500H7.500zM12 18.500V22"/>', firework: '<path d="M12 12V6M12 12l4.500-4M12 12l6 1M12 12l3.500 5M12 12l-3.500 5M12 12l-6 1M12 12L7.500 8M12 3v.1M18.500 5.500v.1M21 13.500v.1M17.500 20v.1M6.500 20v.1M3 13.500v.1M5.500 5.500v.1"/>', clover: '<path d="M12 12c-2-5-7-4.500-6-1.200.4 1.400 3 1.500 6 1.200zM12 12c2-5 7-4.500 6-1.200-.4 1.400-3 1.500-6 1.200zM12 12c-3.500-3-3.500-8.500 0-8.500S15.500 9 12 12zM12 12c0 4 1 7 3.500 9.500"/>', dash: '<path d="M9 13.500a6 6 0 1 0 12 0 6 6 0 0 0-12 0zM15 13.500l2-2.500M15 5v2.500M13 4h4M1.500 10h4M3 14h3M1.500 18h5"/>', plate: '<path d="M4 13h16a8 8 0 0 1-5 7H9a8 8 0 0 1-5-7zM8 9.500c-1.500-1.500 1.500-2.500 0-4.500M12 9.500c-1.500-1.500 1.500-2.500 0-4.500M16 9.500c-1.500-1.500 1.500-2.500 0-4.500"/>', crane: '<path d="M6 21.500V3M3 21.500h6M6 5h15M6 9l5-4M18 5v6M18 11a2.200 2.200 0 1 1-2.200 2.500M3 5h3"/>', rain: '<path d="M7 13a4 4 0 0 1-.5-8A5.500 5.500 0 0 1 17 6.500a3.300 3.300 0 0 1 0 6.500zM8 16.500L7 19M12.500 16.500l-1.500 4.500M17 16.500l-1 2.500"/>', dozen: '<path d="M5 5.500h.1M9.700 5.500h.1M14.400 5.500h.1M19 5.500h.1M5 12h.1M9.700 12h.1M14.400 12h.1M19 12h.1M5 18.500h.1M9.700 18.500h.1M14.400 18.500h.1M19 18.500h.1"/>', three: '<path d="M4 20.500v-6h4v6zM10 20.500v-11h4v11zM16 20.500v-16h4v16z"/>', wall: '<path d="M3 20h6v-5H3zM15 20h6v-5h-6zM3 15h4v-5H3zM17 15h4v-5h-4zM3 10h5V5H3zM16 10h5V5h-5zM12 21V7M9 10l3-3.500 3 3.500"/>', coffee: '<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10.500h2a2.500 2.500 0 0 1 0 5h-2M8 6c-1-1.300 1-1.700 0-3M12 6c-1-1.300 1-1.700 0-3"/>', leiter: '<path d="M7 2.500v19M17 2.500v19M7 6.500h10M7 11h10M7 15.500h10M7 20h10"/>', adler: '<path d="M12 8c-2-3-6-4.500-10-4 0 5 3 9 7.500 10L8 20.500l4-2.500 4 2.500-1.500-6.500C19 13 22 9 22 4c-4-.5-8 1-10 4zM12 8v5"/>', drache: '<path d="M12 2.500l7 8-7 8-7-8zM12 2.500v16M5 10.500h14M12 18.500c-2 1 2 2 0 3.500"/>', waage: '<path d="M12 4v16M7 20.500h10M4.500 6.500L12 5l7.500 1.500M4.500 6.500L2 13h5zM19.500 6.500L17 13h5zM2 13a2.500 2.500 0 0 0 5 0M17 13a2.500 2.500 0 0 0 5 0"/>', saeule: '<path d="M4 4h16M6 7h12M4 4l2 3M20 4l-2 3M8 7v11M12 7v11M16 7v11M6 18h12M4 21h16"/>', fels: '<path d="M3 20l3-9 5-2 3-5.500 5 6L21.500 20zM11 9l2 5-3 6M13 14l6-4.500"/>', kompass: '<path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0zM15.800 8.200l-2.200 5.400-5.400 2.200 2.200-5.400z"/>', karte: '<path d="M3 6l6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500"/>', buch: '<path d="M12 6.500C10 4.500 6 4 2.500 4.500v14C6 18 10 18.500 12 20.500c2-2 6-2.500 9.500-2v-14C18 4 14 4.500 12 6.500zM12 6.500v14"/>', biene: '<path d="M12 3l4 2.300v4.600l-4 2.300-4-2.300V5.300zM7.500 11.500l4 2.300v4.600l-4 2.300-4-2.300v-4.600zM16.500 11.500l4 2.300v4.600l-4 2.300-4-2.300v-4.600z"/>', pyramide: '<path d="M12 3l10 17H2zM12 3l3.500 17M7.500 11h8M4.700 15.500h12"/>', turm: '<path d="M9 21.500L10.500 9h3L15 21.500M7 21.500h10M8.500 9h7V5.500L12 2.500 8.500 5.500zM10 15h4M3 6.500l2.500.5M3 10l2.500-1M21 6.500l-2.500.5M21 10l-2.500-1"/>', schild: '<path d="M12 2.500v19M12 4.500h7L21.500 7 19 9.500h-7M12 11.500H5L2.500 14 5 16.500h7M9 21.500h6"/>', fluegel: '<path d="M3 16c6 1.500 13-1 18-11-1 8-5 14-12 14.500M3 16c2 2 4 3.300 6 3.500M9.500 15.800c1 .8 2 1.200 3.500 1.200M14 13.500c1 .8 2 1 3.300 1"/>',
  match: '<path d="M5 21l8-10M15 10.500a3 3 0 0 1-3-3.200C12 5.500 14 4.500 15 2c1 2.500 3 3.500 3 5.300a3 3 0 0 1-3 3.200z"/>', flame: `<path d="${FLAME}"/>`, eflame: `<path d="${FLAME}"/><path d="M12 12.500c.5 1.700 2.600 2.600 2.600 4.700a2.600 2.600 0 0 1-5.200 0c0-1.900 2-2.700 2.600-4.700z"/>`,
  camp: '<path d="M4 21l16-4M4 17l16 4M12 14.500a4 4 0 0 1-4-4.200C8 8 10.800 6.300 12 2.500c1.200 3.800 4 5.500 4 7.800a4 4 0 0 1-4 4.200z"/>', torch: '<path d="M8.500 12h7L13 21.500h-2zM12 12a3.500 3.500 0 0 1-3.500-3.700C8.500 6.300 11 5 12 1.800c1 3.200 3.500 4.500 3.500 6.500A3.500 3.500 0 0 1 12 12z"/>',
  volcano: '<path d="M2 21l6-11h8l6 11zM8 10c1.500 2 2.500 0 4 2s2.500 0 4-2M8.500 6L7 3M12 6V2M15.500 6L17 3"/>', sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200L19 19M19 5l-1.800 1.800M6.800 17.200L5 19"/>',
  shoe: '<path d="M3 7c1.500 2 3.500 2 5 1l5 4.500c2.500 1.300 8 .8 8 4.500v1.500H3zM3 15h18M10 11l1.500-1.500"/>', gym: P.gym, cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>', bar: '<path d="M1.500 12h21M5 5v14M8.500 7.500v9M19 5v14M15.500 7.500v9"/>',
  shield: '<path d="M12 2.500l8 3v6c0 5-4 8.500-8 10-4-1.500-8-5-8-10v-6zM8.500 12l2.500 2.500 4.500-5"/>', castle: '<path d="M4 21V8h3V5h2.500v3h5V5H17v3h3v13zM10 21v-5h4v5"/>', crown: '<path d="M3 7l4.500 4.500L12 4l4.500 7.500L21 7l-2 12H5z"/>',
  bell: '<path d="M8.500 9a4.500 4.500 0 1 1 7 0M8 9h8c2.500 2 3.500 4 3.500 6.500 0 2-.8 4-2 5.500h-11c-1.200-1.500-2-3.500-2-5.500C4.500 13 5.500 11 8 9z"/>', truck: '<path d="M4 18H2V6h11v12H9M13 10h5l4 4v4h-2M15.500 18H13"/><circle cx="6.500" cy="18" r="2.200"/><circle cx="17.800" cy="18" r="2.200"/>',
  stack: '<path d="M7 4h10v4H7zM5 8h14v4H5zM3.500 12h17v4h-17zM2 16h20v4.500H2z"/>', peak: '<path d="M2 20.500l7-12 4 6.500 2.500-4 6.500 9.500zM9 8.500V2l4.500 1.800L9 5.500"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  glass: '<path d="M6 3h12M6 21h12M7.500 3c0 5 4.500 6 4.500 9s-4.500 4-4.500 9M16.500 3c0 5-4.500 6-4.500 9s4.500 4 4.500 9"/>', watch: '<circle cx="12" cy="14" r="7.500"/><path d="M12 14v-4M9.500 2h5M12 2v4.500M18 8l1.500-1.500"/>', inf: '<path d="M12 12c-2-3-4-4.500-6-4.500a4.500 4.500 0 0 0 0 9c2 0 4-1.500 6-4.500s4-4.500 6-4.500a4.500 4.500 0 0 1 0 9c-2 0-4-1.500-6-4.500z"/>',
  heart: P.heart, stairs: '<path d="M2 20.500h5V16h5v-4.500h5V7h5M4 11l7-7M11 4H7M11 4v4"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 2.500 4 5.500 4 9s-1 6.500-4 9c-3-2.500-4-5.500-4-9s1-6.500 4-9z"/>',
  up: P.up, rocket: '<path d="M12 2c3.500 3 4.500 6.500 4.500 11h-9C7.500 8.500 8.500 5 12 2zM7.500 11L4 16.500l3.500-.5M16.500 11l3.500 5.500-3.500-.5M10 17l2 5 2-5"/><circle cx="12" cy="8.500" r="1.300"/>', star: '<path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.600L12 17.400l-5.900 3.200 1.200-6.600L2.500 9.400l6.600-.9z"/>', gem: '<path d="M6 4h12l4 6-10 11L2 10zM2 10h20M8.500 10L12 21l3.500-11L12 4z"/>',
  rise: '<path d="M2 19h20M6 19a6 6 0 0 1 12 0M12 3v5M9.500 5L12 2.500 14.500 5M4 10l2 2M20 10l-2 2"/>', moon: '<path d="M20.500 14.500A9 9 0 1 1 9.500 3.500a7.200 7.200 0 0 0 11 11z"/>', rings: '<circle cx="8.500" cy="12" r="5.500"/><circle cx="15.500" cy="12" r="5.500"/>', love: '<path d="M12 20.500C5 15.500 3 12 3 8.800A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9 1.800c0 3.200-2 6.700-9 11.700zM12 10v5M9.500 12.500h5"/>',
  body: '<circle cx="12" cy="4.500" r="2.300"/><path d="M4 9.500h16M12 9.500V15M12 15l-4 6.500M12 15l4 6.500"/>', bolt: '<path d="M13.500 2L5 13.500h6L10 22l9-12h-6z"/>', flag: '<path d="M5 22V3M5 4h14v9H5M9.500 4v9M14.500 4v9M5 8.500h14"/>', spark: '<path d="M12 9V2.500M12 21.500V15M9 12H2.500M21.500 12H15M9.800 9.800L5.500 5.500M18.500 18.500l-4.300-4.300M14.200 9.800l4.300-4.300M5.500 18.500l4.300-4.300"/>',
  laurel: '<path d="M7 3C3 8 3 16 9.500 21M17 3c4 5 4 13-2.500 18M4.500 9l3.500 1M4.500 14l4-.5M19.500 9L16 10M19.500 14l-4-.5M12 6.500l1.300 2.700 3 .4-2.200 2.100.5 3-2.600-1.400-2.600 1.400.5-3-2.200-2.100 3-.4z"/>', cup: P.cup, arm: '<path d="M4 20c-1-5 0-10 3-15l4-1 1 3.500-2.500 1.500c0 2 .5 3 1 4 3-2 8-1.500 9.500 2 1 3-1 5-4 5z"/>', aim: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
};
const poly = (n, R, k = 1, rot = -90) => { const p = []; for (let i = 0; i < (k === 1 ? n : 2 * n); i++) { const a = ((k === 1 ? i * 360 / n : i * 180 / n) + rot) * Math.PI / 180, q = k === 1 || i % 2 === 0 ? R : R * k; p.push(`${(36 + q * Math.cos(a)).toFixed(1)} ${(34 + q * Math.sin(a)).toFixed(1)}`); } return 'M' + p.join('L') + 'Z'; };
const SHAPE = { 0: 'M36 5a29 29 0 1 1 0 58 29 29 0 0 1 0-58z', 1: 'M36 5a29 29 0 1 1 0 58 29 29 0 0 1 0-58z', 2: poly(6, 31), 3: poly(12, 32, 0.88), 4: poly(8, 32, 0.8) };
const INK = ['#fff', '#2E1708', '#1B2126', '#3A2500', '#0B2A3A', '#FF4A52'];
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[['#F0444E', '#A8141C'], ['#E2A072', '#8C4F2A'], ['#F1F4F6', '#8D98A3'], ['#FFE17A', '#C98A0C'], ['#F2FCFF', '#79BCDD'], ['#34373C', '#040506']].map(([x, y], i) => `<linearGradient id="met${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${x}"/><stop offset=".55" stop-color="${y}"/><stop offset="1" stop-color="${x}"/></linearGradient>`).join('')}<clipPath id="rund"><circle cx="22" cy="22" r="21.500"/></clipPath></defs></svg>`);
// Noch nicht geholt: nur die Form der Stufe und ein Fragezeichen, das Symbol bleibt eine Überraschung
function medal(t, size = 76) {
  const T = t.ultra ? 5 : t.stufe, on = !!t.date, secret = !on && t.stufe > 0, fill = on ? `url(#met${T})` : t.ultra ? '#0A0B0D' : '#2B2F34', ink = on ? INK[T] : '#737C86', ex = (t.ex || t.mark) && getEx(S, t.ex || t.mark);
  // Bei Übungen zeigt die Medaille den ganzen trainierten Bereich, rund ausgeschnitten
  const v = ex && viewOf(ex), ar = ex && areaOf(ex.prim[0]), box = ex && (['bizeps', 'trizeps', 'unterarm'].includes(ar) ? '26 58 148 148' : v.box), keys = ex ? (['bizeps', 'trizeps', 'unterarm'].includes(ar) ? AREAS[ar][1] : ex.prim) : [];
  const sym = secret ? `<text x="36" y="46" text-anchor="middle" font-family="Archivo, sans-serif" font-size="34" font-weight="800" fill="${ink}">?</text>` : ex ? `<svg x="14" y="12" width="44" height="44" viewBox="0 0 44 44"><g clip-path="url(#rund)"><svg width="44" height="44" viewBox="${box}"><path d="${BODY}" fill="${ink}" opacity=".32"/><path d="${keys.map((m) => v.M[m] || '').join(' ')}" fill="${ink}"/></svg></g></svg>${t.zahl ? `<g><rect x="12" y="41" width="48" height="17" rx="4" fill="${ink}"/><text x="36" y="54.500" text-anchor="middle" font-family="Archivo, sans-serif" font-size="15" font-weight="800" fill="#fff">${t.zahl}</text></g>` : ''}` : `<g transform="translate(19.200 17) scale(1.400)" fill="none" stroke="${ink}" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${SY[t.icon] || SY.cup}</g>`;
  const stars = t.sterne ? Array.from({ length: t.sterne }, (_, i) => `<path transform="translate(${36 + (i - (t.sterne - 1) / 2) * 13} 69) scale(.5)" d="M0-9l2.700 5.600 6.200.8-4.500 4.300 1.100 6.100L0 4.900l-5.500 2.900 1.100-6.100L-8.900-2.600l6.200-.8z" fill="${on ? '#fff' : '#737C86'}"/>`).join('') : '';
  return `<svg class="medal" width="${size}" height="${size * 75 / 72}" viewBox="0 0 72 75" role="img" aria-label="${t.stufe ? tierName(t) + ', ' + RARE[t.sterne] : TIERS[0]}"><path d="${SHAPE[t.stufe]}" fill="${fill}" stroke="${t.ultra && on ? '#EB2833' : on ? 'none' : '#4A5058'}" stroke-width="${t.ultra && on ? 2.500 : 1.500}"/>${on ? `<path d="${SHAPE[t.stufe]}" fill="none" stroke="${t.ultra ? '#EB2833' : '#fff'}" stroke-opacity=".45" stroke-width="1.500" transform="translate(4.300 4.100) scale(.88)"/>` : ''}${sym}${stars}</svg>`;
}
const tierTxt = (t) => (t.stufe ? `${tierName(t)}, ${RARE[t.sterne]}` : TIERS[0]);
const progTxt = (x) => (x.unit === '' ? 'Noch nicht geschafft' : x.unit === '%' ? `bisher +${fmt(x.have, 0)} %` : x.unit === 'kg' && x.need >= 1e4 ? `${kg(x.have)} von ${kg(x.need)}` : `${fmt(x.have, 1)} von ${fmt(x.need)} ${x.unit}`);

// ---------- Diagramme
function bars(items, unit, sel) {
  const W = 320, H = 118, n = items.length, max = Math.max(...items.map((i) => i.v), 1), sl = W / n, bw = Math.min(24, sl - 6), cur = sel ?? n - 1;
  const it = items[cur];
  return `<div data-chart="bars"><div class="sm"><span class="mu">${esc(it.long || it.l)}</span> <b class="b">${unit(it.v)}</b></div><svg class="chart" viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Balkendiagramm">${items.map((i, k) => { const h = i.v ? Math.max(4, (i.v / max) * (H - 8)) : 2, x = k * sl + (sl - bw) / 2; const r = Math.min(4, h); return `<path d="M${x} ${H}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${k === cur ? '#EB2833' : '#6A727C'}"/>${n <= 8 || k % 2 === 0 ? `<text x="${x + bw / 2}" y="${H + 16}" text-anchor="middle">${esc(i.l)}</text>` : ''}<rect data-a="bar" data-k="${k}" x="${k * sl}" y="0" width="${sl}" height="${H + 20}" fill="transparent"/>`; }).join('')}</svg></div>`;
}
function line(pts, unit, sel) {
  if (pts.length < 2) return `<p class="mu sm" style="margin-top:8px">${pts.length ? `Bisher ein Eintrag: ${unit(pts[0].v)}. Ab dem zweiten siehst du hier deine Kurve.` : 'Noch keine Einträge.'}</p>`;
  const W = 320, H = 120, vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi - lo) * 0.15 || hi * 0.05 || 1, a = lo - pad, b = hi + pad, t0 = +day(pts[0].date), t1 = +day(pts[pts.length - 1].date) || t0 + 1;
  const X = (p, i) => 6 + (t1 > t0 ? (+day(p.date) - t0) / (t1 - t0) : i / (pts.length - 1)) * (W - 12), Y = (v) => H - ((v - a) / (b - a)) * H, cur = sel ?? pts.length - 1, p = pts[cur];
  const xs = pts.map(X);
  return `<div data-chart="line"><div class="sm"><span class="mu">${p.lab || dShort(p.date)}</span> <b class="b">${unit(p.v, p)}</b></div><svg class="chart" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="Verlauf"><path d="M0 ${Y(hi)}H${W}M0 ${Y(lo)}H${W}" stroke="#3D4248"/><path d="${pts.map((q, i) => `${i ? 'L' : 'M'}${xs[i].toFixed(1)} ${Y(q.v).toFixed(1)}`).join('')}" fill="none" stroke="#EB2833" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${xs[cur]}" cy="${Y(p.v)}" r="5" fill="#EB2833" stroke="#2B2F34" stroke-width="2"/><text x="0" y="${H + 17}">${dShort(pts[0].date)}</text><text x="${W}" y="${H + 17}" text-anchor="end">${dShort(pts[pts.length - 1].date)}</text>${pts.map((q, i) => { const l = i ? (xs[i - 1] + xs[i]) / 2 : 0, r = i < pts.length - 1 ? (xs[i] + xs[i + 1]) / 2 : W; return `<rect data-a="bar" data-k="${i}" x="${l}" y="0" width="${Math.max(1, r - l)}" height="${H + 20}" fill="transparent"/>`; }).join('')}</svg></div>`;
}
const charts = {}; // merkt sich, wie ein Diagramm nach Antippen neu gezeichnet wird
const chart = (id, draw) => { charts[id] = draw; return `<div data-cid="${id}">${draw()}</div>`; };

// ---------- Bildschirme
// Ganze Bereiche werden zusammengefasst: „Schultern“ statt aller Teile, sonst „Brust oben, Mitte“
const bundle = (keys) => Object.values(AREAS).map(([n, l]) => { const m = l.filter((k) => keys.includes(k)); return !m.length ? null : m.length === l.length ? n : m.length === 1 ? GROUPS[m[0]] : `${n} (${m.map((k) => PART[k]).join(', ')})`; }).filter(Boolean).join(', ');
const legend = (h, none) => [[3, 'voll'], [2, 'halb'], [1, 'leicht'], ...(none ? [[0, 'gar nicht']] : [])].map(([v, l]) => [v, l, Object.keys(GROUPS).filter((m) => (h[m] || 0) === v)]).filter((q) => q[2].length).map(([v, l, m]) => `<div class="sm hit"><i style="background:${HIT[v] || '#6A727C'}"></i><span class="${v ? '' : 'mu'}"><b class="b">${l}</b> ${bundle(m)}</span></div>`).join('');
const lv = (f, k) => (f.prim.includes(k) ? 3 : f.sec.includes(k) ? 2 : f.ter.includes(k) ? 1 : 0);
const views = {
  start() {
    const n = ui.obDays;
    if (ui.cp) return cpView();
    if (!ui.obStep) return `<div class="hero">${flame(92, '#EB2833')}<h1 style="margin-top:18px">Dein Gym. Deine Regeln.</h1><p class="mu" style="margin-top:6px">Na ja. Die Regeln macht der Trainer.</p></div>
      ${PREVIEW ? '<div class="pn sm">Das ist die Vorschau zum Ausprobieren. Trag hier noch keine echten Daten ein, die bleiben nur in der fertigen App auf deinem Startbildschirm sicher.</div>' : ''}
      <label for="obname">Wie heißt du?</label><input id="obname" type="text" autocomplete="off" value="${esc(S.profile.name)}" data-i="name">
      <div class="lab">Wie willst du starten?</div>
      <button class="opt pri" data-a="cpStart">${ic('whistle', 26)}<span class="grow"><b>Der Trainer baut mir einen Plan</b><span>Ein paar kurze Fragen, dann steht dein Plan</span></span>${ic('next', 20)}</button>
      <button class="opt" data-a="ownPlan" data-k="eintragen">${ic('list', 26)}<span class="grow"><b>Ich habe schon einen Plan</b><span>Du trägst deine Tage und Übungen ein</span></span>${ic('next', 20)}</button>
      <button class="opt" data-a="ownPlan">${ic('plus', 26)}<span class="grow"><b>Ich baue selbst einen</b><span>Leer anfangen und Übungen aussuchen</span></span>${ic('next', 20)}</button>
      <button class="txt" style="margin-top:8px" data-a="obNext">Fertige Vorlagen ansehen</button>
      <button class="txt" data-a="import">Ich habe schon eine Sicherung</button>`;
    return `<div class="head"><button class="back" data-a="obBack" aria-label="Zurück">${ic('back', 26)}</button><h1 class="grow">Dein Plan</h1></div><p class="mu" style="margin-top:6px">Der Trainer schlägt vor. Ändern kannst du alles, jederzeit.</p><div class="lab">Trainings pro Woche</div><div class="seg on-bg">${[2, 3, 4, 5].map((k) => `<button data-a="obDays" data-n="${k}" ${press(n === k)}>${k}</button>`).join('')}</div>${tplCards(n)}<button class="btn out" style="margin-top:14px" data-a="ownPlan">Ich baue selbst einen</button>`;
  },
  heute() {
    const d = nextDay(S), st = streak(S), pause = activePause(S), a = S.active, done = S.sessions.some((x) => x.date === today() && isStrength(x));
    const seven = muscleSets(S, S.sessions.filter((x) => x.date > addDays(today(), -7) && x.date <= today()), true);
    const col7 = Object.fromEntries(Object.entries(seven).filter(([, v]) => v > 0).map(([k, v]) => [k, HIT[v >= 6 ? 3 : v >= 2 ? 2 : 1]]));
    const week = areaSets(S, S.sessions.filter((x) => x.date > addDays(today(), -7) && x.date <= today())), miss = planAreas(S).filter((m) => (week[m] || 0) < 1), mm = mainMuscles(d);
    const goalN = Math.min(st.goal, 7);
    return `${head(DAYS[NOW().getDay()], `${NOW().getDate()}. ${MONTHS[NOW().getMonth()]}`)}
      <button class="row" style="width:100%;margin-top:14px;gap:10px" data-a="tab" data-v="trophaeen"><span class="fl" style="width:46px">${flame(st.goal && !pause ? Math.round(28 + 18 * Math.min(1, st.done / st.goal)) : 42, pause ? 'var(--ice)' : st.goal && st.done > st.goal ? '#4DA3FF' : st.n || st.done ? '#EB2833' : '#6A727C')}</span><span class="grow"><span class="b" style="display:block;font-size:19px;line-height:23px">${st.n ? pl(st.n, 'Woche', 'Wochen') + ' in Folge' : 'Zünd die Flamme an'}</span><span class="mu sm">${pause ? 'Eingefroren, bis du fit bist' : st.goal ? `Diese Woche ${st.done} von ${st.goal}${st.done > st.goal ? ', mehr als geplant' : st.done === st.goal ? ', Ziel geschafft' : ''}` : 'Leg zuerst einen Plan an'}</span></span><span style="display:flex;gap:2px">${Array.from({ length: goalN }, (_, i) => (i < st.done ? flame(24, pause ? 'var(--ice)' : '#EB2833') : flameLine(24))).join('')}</span></button>
      ${strip()}${epNote()}
      ${d ? `<section class="pn" style="display:flex;gap:14px;padding:14px 14px 14px 8px"><button data-a="sheet" data-v="muskeln" data-d="${ui.week ? '7' : d.id}" aria-label="Muskeln groß ansehen">${fig(ui.week ? col7 : dayCol(d), 182)}</button><div class="grow" style="display:flex;flex-direction:column">
        ${ui.week ? `<h2>Rückblick</h2><div class="mu sm" style="margin-top:4px">${miss.length ? 'Noch nicht trainiert' : 'Alles aus deinem Plan war dran.'}</div><div class="b" style="font-size:15px;line-height:20px;margin-top:2px">${miss.slice(0, 5).map((m) => AREAS[m][0]).join(', ')}</div>`
        : `<button data-a="pickDay" style="display:flex;align-items:center;gap:4px" aria-label="Anderen Tag wählen"><h2 style="font-size:${d.name.length > 11 ? 19 : d.name.length > 8 ? 23 : 28}px;line-height:32px;overflow-wrap:anywhere">${esc(d.name)}</h2>${ic('down', 20)}</button><div class="mu sm" style="margin-top:2px">${done ? 'Als Nächstes dran' : 'Heute dran'}</div><div class="b" style="font-size:15px;line-height:20px;margin-top:2px">${mm.slice(0, 3).map((m) => AREAS[m][0]).join('<br>')}</div>`}
        <div class="seg" style="margin-top:auto"><button data-a="week" data-v="" ${press(!ui.week)}>${done ? 'Plan' : 'Heute'}</button><button data-a="week" data-v="1" ${press(ui.week)}>7 Tage</button></div></div></section>
      <div style="margin-top:6px">${d.items.map((i0, hk) => { if (skipFor(d).includes(i0.ex)) return ''; const sw = swapsFor(d), id = sw[i0.ex] || i0.ex, i = { ...i0, ex: id }, ex = getEx(S, id), t = target(S, id, i.reps, i.sets), alts = !a && ui.halt === i0.ex ? similar(S, id, d.items.map((q) => sw[q.ex] || q.ex)) : null; return `<button class="li" ${a ? '' : `data-sw="h:${hk}" `}data-a="go" data-v="uebung" data-id="${esc(id)}">${mini(ex)}<span class="grow"><span class="n" style="display:block">${esc(ex.name)}</span><span class="mu xs">${sw[i0.ex] ? `statt ${esc(getEx(S, i0.ex).name)}, nur heute` : t.last ? 'zuletzt ' + exTxt(t.last, ex) : 'noch nie gemacht'}</span></span>${a ? '' : `<span class="swapic${alts ? ' on' : ''}" data-a="hAlt" data-id="${esc(i0.ex)}" role="button" aria-label="Ähnliche Übungen für ${esc(ex.name)}">${SWAPIC}</span>`}${t.top ? `<span style="color:var(--soft);display:flex" title="${t.mode === 'up' ? 'Mehr als letztes Mal' : 'Gleiches Gewicht'}">${t.mode === 'back' ? '' : ic(t.mode === 'up' ? 'up' : 'eq', 18, 3)}</span><b class="b r" style="min-width:64px;font-size:17px">${t.top.w ? fmt(t.top.w) + ' kg' : t.top.r + (ex.zeit ? ' Sek.' : ' Wdh.')}</b>` : `<span class="mu sm">${i.sets} × ${i.reps}${ex.zeit ? ' Sek.' : ''}</span>`}</button>${alts ? `<div class="mu sm b" style="margin:2px 0 0 4px">Ausweichen auf ein anderes Gerät, nur heute</div><div class="alts">${sw[i0.ex] ? `<div class="alt"><span class="altno">↩</span>${mini(getEx(S, i0.ex))}<span class="grow"><span class="n" style="display:block">${esc(getEx(S, i0.ex).name)}</span><span class="mu xs">aus deinem Plan</span></span><button class="link b" data-a="hSwap" data-from="${esc(i0.ex)}" data-id="${esc(i0.ex)}">Zurück</button></div>` : ''}${alts.map((x, k) => `<div class="alt"><span class="altno">${k + 1}</span>${mini(x)}<span class="grow"><span class="n" style="display:block">${esc(x.name)}</span><span class="mu xs">${EQUIP[x.eq]}</span></span><button class="link b" data-a="hSwap" data-from="${esc(i0.ex)}" data-id="${esc(x.id)}">Tauschen</button></div>`).join('')}</div>` : ''}`; }).join('') || '<p class="mu" style="margin-top:14px">Für diesen Tag sind noch keine Übungen eingetragen.</p>'}${!a && skipFor(d).length ? `<div class="li" style="min-height:52px"><span class="grow mu sm">Heute weggelassen: ${skipFor(d).map((x) => esc(getEx(S, x).name)).join(', ')}</span><button class="link b" data-a="hBack">Zurückholen</button></div>` : ''}${extraFor(d).map((id) => { const ex = getEx(S, id); return `<div class="li">${mini(ex)}<span class="grow"><span class="n" style="display:block">${esc(ex.name)}</span><span class="mu xs">heute dazu</span></span><button class="back" style="margin:0 -10px 0 0;color:var(--mu)" data-a="addX" data-id="${esc(id)}" aria-label="${esc(ex.name)} wieder rausnehmen">${ic('x', 20)}</button></div>`; }).join('')}
      ${d.cardio ? `<div class="li"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45">${ic('heart', 24)}</span><span class="grow n">${esc(d.cardio.type)}</span><b class="b">${fmt(d.cardio.min)} Min.</b></div>` : ''}${S.plusCardio?.date === today() && !a ? `<div class="li"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45">${ic('heart', 24)}</span><span class="grow"><span class="n" style="display:block">${esc(S.plusCardio.type)}</span><span class="mu xs">heute dazu</span></span><b class="b">${fmt(S.plusCardio.min)} Min.</b><button class="back" style="margin:0 -10px 0 0;color:var(--mu)" data-a="plusX" aria-label="Cardio wieder rausnehmen">${ic('x', 20)}</button></div>` : ''}</div>` : `<div class="pn"><h2>Kein Plan</h2><p class="mu" style="margin-top:4px">Leg einen an, dann weiß die App, was dran ist.</p><button class="btn pri" style="margin-top:14px" data-a="tab" data-v="plaene">Zum Plan</button></div>`}
      <div class="row" style="margin-top:8px;gap:10px"><span class="mu" style="display:flex">${ic('whistle', 22)}</span><span class="grow sm">${esc(Coach.home(S, d))}</span>${pause || a ? '' : `<button class="out xs b" style="height:44px;padding:0 12px;border-radius:12px;text-align:center" data-a="sheet" data-v="krank">Krank oder<br>Schmerzen?</button>`}</div>
      ${a || pause || !d ? '' : `<button class="btn gr" style="height:46px;font-size:15px;margin-top:12px" data-a="go" data-v="picker" data-for="today">${ic('plus', 18)}Übung dazu</button>`}${a ? '' : `<div class="btns">${pause || S.plusCardio?.date === today() ? '' : `<button class="btn gr" style="height:46px;font-size:15px" data-a="sheet" data-v="dazu">${ic('plus', 18)}Cardio dazu</button>`}<button class="btn gr" style="height:46px;font-size:15px" data-a="sheet" data-v="cardio">${ic('heart', 18)}Nur Cardio</button></div>`}
      <div class="dockbar">${a ? `<button class="btn pri" data-a="resume">Weiter trainieren <span id="clock">${clock()}</span></button>` : pause ? '<button class="btn ice" data-a="fit">Ich bin wieder fit</button>' : `<button class="btn pri" data-a="begin" ${d && d.items.length ? '' : 'disabled style="opacity:.4"'}>${done ? 'Noch ein Training starten' : 'Training starten'}</button><button class="txt" style="margin-top:6px" data-a="bwStart">Kein Gym, zum Beispiel im Urlaub? Training ohne Geräte</button>`}</div>`;
  },
  plaene() {
    const p = plan(S); if (!p) return `${head('Dein Plan')}<p class="mu" style="margin-top:8px">Noch kein Plan. Der Trainer hilft dir.</p><button class="btn pri" style="margin-top:12px" data-a="cpStart">${ic('whistle', 20)}Trainer baut mir einen Plan</button>${tplCards(ui.obDays)}<button class="btn out" style="margin-top:14px" data-a="ownPlan">Eigenen Plan bauen</button>`;
    const d = p.days.find((x) => x.id === ui.dayId) || nextDay(S) || p.days[0], nx = nextDay(S), n = p.days.length;
    ui.dayId = d?.id;
    return `${head('Dein Plan')}
      <button class="row" style="width:100%;margin-top:4px;min-height:44px;gap:6px" data-a="sheet" data-v="plaene"><span class="b grow" style="overflow-wrap:anywhere">${esc(p.name)}</span><span class="sm mu">wechseln</span>${ic('down', 18)}</button>
      <button class="cpbtn" data-a="cpStart">${ic('whistle', 18)}Mit dem Trainer neu erstellen</button>
      <div class="row" style="gap:8px;font-size:15px">${flame(22, '#EB2833')}<span>${!n ? 'Leg deinen ersten Trainingstag an' : goalNow(S) === n ? `${pl(n, 'Tag', 'Tage')} im Plan, also ${pl(n, 'Training', 'Trainings')} pro Woche` : `${pl(n, 'Tag', 'Tage')} im Wechsel, ${pl(goalNow(S), 'Training', 'Trainings')} pro Woche`}</span></div>
      <button class="row" style="gap:8px;font-size:15px;min-height:44px" data-a="sheet" data-v="zielart"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EB2833" stroke-width="2" aria-hidden="true">${SY.aim}</svg><span>Ziel: <b class="b">${GOALS[goalOf(p)][0]}</b></span><span class="sm mu">ändern</span></button>
      <div class="days">${p.days.map((x) => `<button data-a="day" data-id="${x.id}" ${press(x === d)}>${esc(x.name)}<span>${x === nx ? 'dran' : pl(x.items.length, 'Übung', 'Übungen')}</span></button>`).join('')}${n < 7 ? `<button class="plus" data-a="addDay" aria-label="Trainingstag hinzufügen">${ic('plus', 22)}</button>` : ''}</div>
      ${d ? `<div class="pn row between" style="padding:12px 8px 12px 16px"><button class="grow" data-a="sheet" data-v="tag"><h2 style="overflow-wrap:anywhere">${esc(d.name)}</h2><span class="mu" style="font-size:15px;display:flex;align-items:center;gap:6px;margin-top:4px">Tag bearbeiten ${ic('next', 16)}</span></button><button data-a="sheet" data-v="muskeln" data-d="${d.id}" aria-label="Muskeln groß ansehen">${fig(dayCol(d), 120)}</button></div>
      <div style="margin-top:6px">${d.items.map((i, k) => { const ex = getEx(S, i.ex); return `<button class="li" data-sw="p:${k}" data-a="sheet" data-v="item" data-k="${k}">${mini(ex)}<span class="grow n">${esc(ex.name)}${i.ss && d.items[k + 1] ? '<span class="mu xs" style="display:block;font-weight:500">Supersatz mit der nächsten</span>' : ''}${i.opt ? '<span class="mu xs" style="display:block;font-weight:500">optional</span>' : ''}</span><span class="mu">${i.sets} × ${i.reps}${ex.zeit ? ' Sek.' : ''}</span></button>`; }).join('')}
      ${d.cardio ? `<button class="li" data-a="sheet" data-v="tagcardio"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45">${ic('heart')}</span><span class="grow n">${esc(d.cardio.type)}</span><span class="mu">${fmt(d.cardio.min)} Min.</span></button>` : ''}</div>
      <div class="btns"><button class="btn pri" data-a="go" data-v="picker" data-for="plan">${ic('plus', 20)}Übung</button>${d.cardio ? '' : `<button class="btn out" data-a="sheet" data-v="tagcardio">${ic('heart', 20)}Cardio</button>`}</div>` : ''}`;
  },
  verlauf() {
    const { kind, off } = ui.period, p = period(kind, off), s = stats(S, p), prev = stats(S, period(kind, off - 1)), late = p.to < today() || p.to === today();
    const title = kind === 'week' ? (off === 0 ? 'Diese Woche' : off === -1 ? 'Letzte Woche' : `${dNum(p.from)} bis ${dNum(p.to)}`) : kind === 'month' ? `${MONTHS[day(p.from).getMonth()]} ${p.from.slice(0, 4)}` : p.from.slice(0, 4);
    const run = off === 0 && !late && kind !== 'year', pq = period(kind, -1), same = run ? stats(S, { from: pq.from, to: addDays(pq.from, daysBetween(p.from, today())) }) : null, until = kind === 'week' ? `Vorwoche bis ${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][day(today()).getDay()]}` : `Vormonat bis zum ${day(today()).getDate()}.`;
    const cmp = (a, b, f, k) => { if (late && b) return `<div class="mu xs">davor ${f(b)}</div>`; if (!run || !k) return ''; const c = k === 'records' ? same.records.length : same[k]; if (!a && !c) return ''; return `<div class="xs ${a > c ? 'upc' : a < c ? 'dnc' : 'mu'}">${a > c ? '▲' : a < c ? '▼' : '='} ${until}: ${f(c)}</div>`; };
    const series = kind === 'year' ? Array.from({ length: 12 }, (_, i) => { const q = { from: `${p.from.slice(0, 4)}-${pad(i + 1)}-01`, to: `${p.from.slice(0, 4)}-${pad(i + 1)}-31` }; return { l: MONTHS[i].slice(0, 1), long: MONTHS[i], v: stats(S, q).volume }; })
      : Array.from({ length: kind === 'week' ? 8 : 6 }, (_, i) => { const q = period(kind, off - (kind === 'week' ? 7 : 5) + i); return { l: kind === 'week' ? dNum(q.from) : MONTHS[day(q.from).getMonth()].slice(0, 3), long: kind === 'week' ? 'Woche ab ' + dNum(q.from) : MONTHS[day(q.from).getMonth()], v: stats(S, q).volume }; });
    const ms = Object.entries(ui.fine ? s.fine : s.muscles).sort((a, b) => b[1] - a[1]), mx = Math.max(...ms.map((m) => m[1]), 1), zero = planAreas(S).filter((m) => !s.muscles[m]), nm = (m) => (ui.fine ? GROUPS[m] : AREAS[m][0]);
    const tile = (v, l, c, k) => `${k ? `<button class="tap" data-a="go" data-v="zahl" data-id="${k}">` : '<div>'}<div class="v">${v}</div><div class="mu sm">${l}${k ? ' ›' : ''}</div>${c}${k ? '</button>' : '</div>'}`;
    return `${head('Verlauf', '', `<div class="row" style="gap:10px"><button class="iconb" data-a="shareOpen" aria-label="Übersicht zum Teilen">${ic('share', 22)}</button>${avaBtn()}</div>`)}<div class="seg on-bg" style="margin-top:12px">${[['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr']].map(([k, l]) => `<button data-a="kind" data-v="${k}" ${press(k === kind)}>${l}</button>`).join('')}</div>
      <div class="row between" style="margin-top:8px"><button class="back" data-a="shift" data-n="-1" aria-label="Davor">${ic('back')}</button><h3>${title}</h3><button class="back" style="margin:0 -14px 0 0;${off === 0 ? 'opacity:.25' : ''}" data-a="shift" data-n="1" ${off === 0 ? 'disabled' : ''} aria-label="Danach">${ic('next')}</button></div>
      <div class="pn" style="margin-top:4px;background:#fff;color:var(--bg)"><div class="row b" style="gap:8px">${ic('whistle', 22)}${{ week: 'Wochenfazit', month: 'Monatsfazit', year: 'Jahresrückblick' }[kind]}</div>${Coach.recap(S, p).map((t) => `<p style="margin-top:6px">${esc(t)}</p>`).join('')}</div>
      ${calendar(p)}
      <div class="tiles">${tile(kind === 'week' ? `${s.count} von ${goalFor(S, p.from)}` : s.count, 'Trainings', cmp(s.count, prev.count, fmt, 'count'), 'count')}${tile(dur(s.minutes), 'trainiert', cmp(s.minutes, prev.minutes, dur, 'minutes'), 'minutes')}${tile(kg(s.volume), 'bewegt', cmp(s.volume, prev.volume, kg, 'volume'), 'volume')}${tile(s.records.length, s.records.length === 1 ? 'Rekord' : 'Rekorde', cmp(s.records.length, prev.records.length, fmt, 'records'), 'records')}${s.cardio ? tile(dur(s.cardio), 'Cardio', s.km ? `<div class="mu xs">${fmt(s.km)} km</div>` : '') : ''}${tile(s.sets, 'Sätze', '')}</div>
      <div class="pn"><h3>Bewegtes Gewicht</h3>${chart('vol', (k) => bars(series, kg, k ?? (kind === 'year' ? (off === 0 ? NOW().getMonth() : 11) : undefined)))}</div>
      ${s.rests.length >= 3 ? restCard(s, prev, kind, off) : ''}
      ${off === 0 ? ppCard() : ''}
      ${ms.length ? `<div class="pn"><div class="row between"><h3>Sätze pro Muskel</h3><button class="link" style="color:var(--mu)" data-a="fine">${ui.fine ? 'Kurz' : 'Genauer'}</button></div><div style="margin-top:6px">${ms.map(([m, v]) => `<div class="mb"><span>${nm(m)}</span><i><b style="width:${(v / mx) * 100}%"></b></i><span class="r b">${fmt(v, 1)}</span></div>`).join('')}</div>${zero.length ? `<p class="mu sm" style="margin-top:6px">Gar nicht dran: ${zero.map((m) => AREAS[m][0]).join(', ')}</p>` : ''}</div>` : ''}
      ${s.records.length ? `<div class="pn"><h3>Rekorde</h3>${s.records.slice().reverse().slice(0, ui.allRec ? 999 : 6).map((r) => `<button class="li" data-a="go" data-v="uebung" data-id="${esc(r.ex)}">${mini(getEx(S, r.ex))}<span class="grow"><span class="n" style="display:block">${esc(getEx(S, r.ex).name)}</span><span class="mu xs">${dShort(r.date)}, vorher ${exTxt(r.from, getEx(S, r.ex))}</span></span><b class="b">${r.w ? fmt(r.w) + ' kg' : r.r + ' Wdh.'}</b></button>`).join('')}${s.records.length > 6 && !ui.allRec ? `<button class="txt" data-a="allRec">Alle ${s.records.length} zeigen</button>` : ''}</div>` : ''}
      <div style="margin-top:10px">${[['trainings', 'Alle Trainings', 'list'], ['uebungen', 'Meine Übungen', 'gym'], ['gewicht', 'Körpergewicht', 'graph']].map(([v, l, i]) => `<button class="li" data-a="go" data-v="${v}">${ic(i)}<span class="grow n">${l}</span>${ic('next', 20)}</button>`).join('')}<button class="li" data-a="sheet" data-v="nachtrag">${ic('plus')}<span class="grow n">Training nachtragen</span>${ic('next', 20)}</button></div>`;
  },
  trophaeen() {
    const t = trophies(S).filter((x) => x.date || !x.ultra), st = streak(S), base = (x) => x.id.slice(x.id.indexOf('_') + 1), got = t.filter((x) => x.date), open = ui.tt ? ui.tt === 'offen' : !got.length;
    // Bei Übungen nur die höchste geholte Stufe zeigen und beim Nächsten die, die am weitesten sind
    const ex = t.filter((x) => x.ex), exGot = ex.filter((x) => x.date && !ex.some((y) => y.date && base(y) === base(x) && y.need > x.need));
    const exNext = ex.filter((x) => !x.date && !ex.some((y) => !y.date && base(y) === base(x) && y.need < x.need)).sort((p, q) => q.have / q.need - p.have / p.need).slice(0, 5);
    const cell = (x) => `<button class="tcell" data-a="sheet" data-v="trophy" data-id="${esc(x.id)}">${medal(x, 78)}<span>${esc(x.name)}</span></button>`;
    const row = (x) => `<button class="trow" data-a="sheet" data-v="trophy" data-id="${esc(x.id)}">${medal(x, 58)}<span class="grow"><span class="b" style="display:block;overflow-wrap:anywhere">${esc(x.name)}</span><span class="sm" style="display:block">${esc(x.desc)}</span><span class="mu xs" style="display:block;margin-top:2px">${tierTxt(x)}${x.unit === '' ? '' : ', ' + progTxt(x)}</span>${x.unit === '' ? '' : `<i class="prog" style="display:block"><b style="width:${(x.have / x.need) * 100}%"></b></i>`}</span></button>`;
    const G = [['ultra', 'Ultra'], ['legende', 'Legenden'], ['serie', 'Flamme'], ['marke', 'Kraftmarken'], ['kraft', 'Kraft'], ['cardio', 'Cardio'], ['fleiss', 'Fleiß'], ['moment', 'Besondere Momente']], goals = t.filter((x) => x.group === 'ziel');
    const best = (l) => l.sort((p, q) => p.stufe - q.stufe || p.sterne - q.sterne);
    const near = t.filter((x) => !x.date && x.unit && x.stufe < 4 && x.stufe && x.have > 0 && (!x.ex || exNext.includes(x))).sort((p, q) => q.have / q.need - p.have / p.need).slice(0, 3);
    // Von jeder Reihe erst nur die nächste zeigen, sonst wird die Liste zu lang
    const row1 = (x) => x.mark || (/^[a-z]+\d/.test(x.id) ? x.id.replace(/\d.*/, '') : null), nextOnly = (l) => (ui.allT ? l : l.filter((x) => !row1(x) || !l.some((y) => row1(y) === row1(x) && y.need < x.need)));
    const body = open
      ? `${near.length ? `<h3 style="margin-top:20px">Fast geschafft</h3>${near.map(row).join('')}` : ''}${G.map(([g, n]) => { const l = [...nextOnly(t.filter((x) => x.group === g && !x.ex && !x.date)), ...(g === 'kraft' ? exNext : [])].filter((x) => !near.includes(x)); return l.length ? `<h3 style="margin-top:24px">${n}</h3>${l.map(row).join('')}` : ''; }).join('')}<button class="btn gr" style="margin-top:16px" data-a="allT">${ui.allT ? 'Nur die nächsten zeigen' : 'Alle zeigen'}</button>`
      : got.length ? G.map(([g, n]) => { const l = best([...t.filter((x) => x.group === g && !x.ex && x.date), ...(g === 'kraft' ? exGot : [])]); return l.length ? `<h3 style="margin-top:24px">${n}</h3><div class="tgrid">${l.map(cell).join('')}</div>` : ''; }).join('') : '<p class="mu" style="margin-top:18px">Noch keine. Die erste gibt es nach dem ersten Training.</p>';
    return `${head('Trophäen')}${levelCard()}<div class="pn row">${flame(56, activePause(S) ? 'var(--ice)' : st.n ? '#EB2833' : '#6A727C', 'var(--pn)')}<div class="grow"><h2>${pl(st.n, 'Woche', 'Wochen')} in Folge</h2><div class="mu sm" style="margin-top:2px">${st.best > st.n ? `Dein Rekord: ${pl(st.best, 'Woche', 'Wochen')}` : st.n ? 'Das ist dein Rekord.' : 'Schaff dein Wochenziel, dann brennt sie.'}</div></div></div>
      <div class="tsum">${[1, 2, 3, 4].map((k) => `<div>${medal({ stufe: k, sterne: 0, icon: 'cup', date: 1 }, 40)}<b class="b">${got.filter((x) => x.stufe === k).length}</b><span class="mu xs">${TIERS[k]}</span></div>`).join('')}</div>
      <div class="seg on-bg" style="margin-top:16px"><button data-a="tt" data-v="geholt" ${press(!open)}>Geholt</button><button data-a="tt" data-v="offen" ${press(open)}>Zu holen</button></div>
      <p class="mu sm" style="margin-top:10px">${open ? 'Hier steht, was du dafür tun musst. Das Symbol siehst du erst, wenn du sie hast.' : 'Je mehr Sterne, desto seltener.'}</p>
      ${body}
      <div class="row between" style="margin-top:28px"><h3>Eigene Ziele</h3><button class="link" data-a="sheet" data-v="ziel">Ziel setzen</button></div>${goals.length ? goals.map(row).join('') : '<p class="mu sm">Zum Beispiel 35er Kurzhanteln auf der Schrägbank, achtmal.</p>'}`;
  },
  profil() {
    const p = Store.photos.profil, b = S.lastBackup;
    return `${headBack('Profil')}<div style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:10px"><button class="ava big${frameCls()}" data-a="photo" data-key="profil" aria-label="Profilbild wählen">${crown(level(S), true)}${avatar()}</button><button class="link" data-a="photo" data-key="profil">${p ? 'Bild ändern' : 'Bild wählen'}</button></div>${levelCard()}${lookCard()}
      <label for="pname">Name</label><input id="pname" type="text" autocomplete="off" value="${esc(S.profile.name)}" data-i="name">
      <div class="pn"><h3>Sicherung</h3><p class="mu sm" style="margin-top:4px">${b ? `Zuletzt gesichert: ${dShort(b.slice(0, 10))}.` : 'Noch nie gesichert.'} Deine Daten liegen nur auf diesem Handy. Löschst du die App vom Startbildschirm, sind sie ohne Sicherung weg.</p>
        <button class="btn pri" style="margin-top:12px" data-a="export">${ic('save', 20)}Alles sichern</button><button class="btn out" style="margin-top:8px" data-a="import">Datei einspielen</button><p class="mu xs" style="margin-top:10px">Dieselbe Datei kannst du Claude im Chat geben, damit er dein Training auswertet. Auch Pläne von Claude spielst du hier ein.</p>${ui.undo ? '<button class="txt" data-a="undo">Letztes Einspielen rückgängig machen</button>' : ''}</div>
      <div class="pn"><button class="row between" style="width:100%;min-height:44px" role="switch" aria-checked="${S.settings.timer}" data-a="timer"><span><span class="b" style="display:block">Pausentimer</span><span class="mu sm">Läuft nach jedem Satz los</span></span><span class="sw"></span></button>${S.settings.timer ? `<div class="row between" style="margin-top:10px"><span class="mu">Pause</span><div class="step"><button data-a="tsec" data-n="-15" aria-label="Kürzer">−</button><b style="min-width:64px">${mmss(S.settings.timerSec)}</b><button data-a="tsec" data-n="15" aria-label="Länger">+</button></div></div>` : ''}
        <button class="row between" style="width:100%;min-height:44px;margin-top:14px" role="switch" aria-checked="${S.settings.reserve}" data-a="reserve"><span><span class="b" style="display:block">Nach Reserve fragen</span><span class="mu sm">Wie viele wären noch gegangen? Kannst du immer überspringen</span></span><span class="sw"></span></button>
        <button class="row between" style="width:100%;min-height:44px;margin-top:14px" role="switch" aria-checked="${S.settings.warmHint !== false}" data-a="warmHint"><span><span class="b" style="display:block">Aufwärm-Hinweis</span><span class="mu sm">Bei schweren Übungen schlägt der Trainer zwei leichte Sätze vor. Wegtippen geht immer</span></span><span class="sw"></span></button></div>
      <button class="link mu xs" style="display:block;margin:18px auto 0" data-a="go" data-v="neues">Version ${VERSION}, was ist neu?</button>`;
  },
  picker(v) {
    const q = (v.q || '').toLowerCase().split(/[^a-zäöüß0-9]+/).filter(Boolean), g = v.g, here = pickedIds(v), words = (t) => t.toLowerCase().split(/[^a-zäöüß0-9]+/), hit = (e) => { const w = [...words(e.name), ...e.prim.flatMap((m) => words(GROUPS[m]))]; return q.every((x) => w.some((y) => y.startsWith(x))); };
    const all = [...Object.values(S.custom).filter((e) => !e.gone), ...Object.values(LIB)].filter((e) => (!q.length || hit(e)) && (!g || e.prim.some((m) => areaOf(m) === g)) && (!v.eq || e.eq === v.eq)).filter((e) => !v.favs || S.fav[e.id]).sort((a, b) => (!!S.fav[b.id] - !!S.fav[a.id]) || (!!S.custom[b.id] - !!S.custom[a.id]) || a.name.localeCompare(b.name, 'de'));
    return `${headBack('Übung wählen', '<button class="link b" data-a="back">Fertig</button>')}
      <input type="search" placeholder="Suchen, zum Beispiel obere Brust" aria-label="Übung suchen" value="${esc(v.q || '')}" data-i="q" style="margin-top:10px">
      <div class="chips scroll" style="margin-top:10px"><button data-a="grp" data-v="" ${press(!g && !v.favs)}>Alle</button><button data-a="favs" ${press(v.favs)}>★ Favoriten</button>${Object.entries(AREAS).map(([k, [l]]) => `<button data-a="grp" data-v="${k}" ${press(g === k)}>${l}</button>`).join('')}</div>
      <div class="chips scroll" style="margin-top:8px"><button data-a="eqf" data-v="" ${press(!v.eq)}>Jedes Gerät</button>${Object.entries(EQUIP).map(([k, n]) => `<button data-a="eqf" data-v="${k}" ${press(v.eq === k)}>${n}</button>`).join('')}</div>
      <button class="btn gr" style="margin-top:10px;height:46px;font-size:15px" data-a="musMode" aria-expanded="${!!v.mm}">${ic('gym', 18)}${v.mm ? 'Muskelsuche schließen' : 'Nach Muskel suchen'}</button>
      ${v.mm ? musPicker(v) : ''}
      <button class="li" style="margin-top:8px" data-a="go" data-v="eigene"><span class="mini" style="display:flex;align-items:center;justify-content:center">${ic('cam', 22)}</span><span class="grow n">Eigene Übung anlegen</span>${ic('next', 20)}</button>
      <div id="results">${v.mm && v.mus?.length ? rankList(v, here) : all.map((e) => `<button class="li" data-a="pick" data-id="${esc(e.id)}" ${press(here.includes(e.id))}>${mini(e)}<span class="grow"><span class="n" style="display:block">${esc(e.name)}</span><span class="mu xs">${EQUIP[e.eq]}</span></span>${S.fav[e.id] ? '<span class="favmini" aria-label="Favorit">★</span>' : ''}${HOW[e.id] ? `<span class="info" data-a="go" data-v="uebung" data-id="${esc(e.id)}" role="button" aria-label="Was ist ${esc(e.name)}?">?</span>` : ''}${here.includes(e.id) ? `<span style="color:var(--soft);display:flex">${ic('check', 24, 3)}</span>` : `<span class="mu" style="display:flex">${ic('plus', 22)}</span>`}</button>`).join('') || `<p class="mu" style="margin-top:14px">Nichts gefunden. Leg sie als eigene Übung an.</p>`}</div>`;
  },
  eigene(v) {
    v.f ??= v.id ? { ...S.custom[v.id], prim: [...S.custom[v.id].prim], sec: [...S.custom[v.id].sec], ter: [...(S.custom[v.id].ter || [])] } : { name: '', eq: 'ma', prim: [], sec: [], ter: [], perSide: false, inc: 2.5 };
    v.photo ??= v.id ? Store.photos['ex_' + v.id] || '' : '';
    const f = v.f;
    return `${headBack(v.id ? 'Übung ändern' : 'Eigene Übung')}<button style="width:100%;margin-top:12px" data-a="photo" data-key="form">${v.photo ? `<img class="shot" src="${v.photo}" alt="Foto vom Gerät">` : `<span class="shot empty">${ic('cam', 30)}Foto vom Gerät</span>`}</button>
      <label for="ename">Name</label><input id="ename" type="text" autocomplete="off" placeholder="Latzug einarmig, Kabel oben" value="${esc(f.name)}" data-i="ename">
      <div class="lab" style="margin-bottom:2px">Welche Muskeln trainiert sie?</div><p class="mu sm" style="margin-bottom:10px">Tipp auf die Figur oder die Namen. Einmal heißt voll, zweimal halb, dreimal leicht.</p><div style="display:flex;justify-content:center">${fig(hitCol([f]), 300, true)}</div><div class="mus">${Object.values(AREAS).map(([n, l]) => `<div><span class="mu sm">${n}</span><div class="chips">${l.map((k) => `<button data-a="mus" data-v="${k}" ${press(lv(f, k))} aria-label="${GROUPS[k]}" ${lv(f, k) ? `style="background:${HIT[lv(f, k)]}"` : ''}>${PART[k][0].toUpperCase() + PART[k].slice(1)}${lv(f, k) ? `, ${['', 'leicht', 'halb', 'voll'][lv(f, k)]}` : ''}</button>`).join('')}</div></div>`).join('')}</div>
      <div class="lab">Womit?</div><div class="chips">${Object.entries(EQUIP).map(([k, l]) => `<button data-a="eq" data-v="${k}" ${press(f.eq === k)}>${l}</button>`).join('')}</div>
      <button class="row between" style="width:100%;min-height:52px;margin-top:14px" role="switch" aria-checked="${f.perSide}" data-a="side"><span><span class="b" style="display:block">Gewicht pro Seite</span><span class="mu sm">Für einarmige Übungen und Kurzhanteln</span></span><span class="sw"></span></button>
      <button class="btn pri" style="margin-top:18px" data-a="saveEx">Speichern</button>${v.id ? '<button class="txt danger" style="margin-top:6px" data-a="delEx">Übung löschen</button>' : ''}`;
  },
  uebung(v) {
    const ex = getEx(S, v.id), h = history(S, v.id), b = bestSet(S, v.id), bw = ex.eq === 'kg' && !h.some((x) => x.top.w), photo = Store.photos['ex_' + v.id], note = S.meta[v.id]?.note || '';
    return `${headBack(esc(ex.name), `<button class="favbtn${S.fav[v.id] ? ' on' : ''}" data-a="fav" data-id="${esc(v.id)}" aria-pressed="${!!S.fav[v.id]}" aria-label="Favorit">${STAR}</button>${S.custom[v.id] ? `<button class="link" data-a="go" data-v="eigene" data-id="${esc(v.id)}">Ändern</button>` : ''}`)}
      ${photo ? `<button style="width:100%;margin-top:12px" data-a="photo" data-key="ex_${esc(v.id)}"><img class="shot" src="${photo}" alt="Foto vom Gerät"></button>` : ''}
      <div class="pn row between" style="padding:12px 8px 12px 16px"><div class="grow"><div class="mu sm">Bestleistung</div><div style="font-size:24px;line-height:30px;font-weight:800">${b ? exTxt(b, ex).replace(/Wiederholung(en)?/, 'Wdh.') : 'Noch keine'}</div>${h.length ? `<div class="sm" style="margin-top:2px">Zuletzt: <b>${exTxt(h[h.length - 1].top, ex)}</b></div>` : ''}<div class="mu sm" style="margin-top:4px">${EQUIP[ex.eq]}${ex.perSide ? ', Gewicht pro Seite' : ''}</div>${legend(hits([ex]))}</div><button data-a="sheet" data-v="muskeln" data-id="${esc(v.id)}" aria-label="Muskeln groß ansehen">${fig(hitCol([ex]), 178)}</button></div>
      ${stuckNow(v.id) ? tipChip(v.id, stuckNow(v.id)) : ''}
      ${HOW[v.id] ? `<div class="pn how"><h3>So geht's</h3><p style="margin-top:6px">${esc(HOW[v.id])}</p></div>` : ''}
      ${(() => { const q = sinceStart(S, v.id); return q ? `<div class="pn row between"><span><b class="b">Seit Start</b><span class="mu sm" style="display:block">seit ${dShort(q.from)}, bester Satz hochgerechnet</span></span><b style="font-size:26px;line-height:32px;white-space:nowrap" class="${q.pct > 0 ? 'upc' : q.pct < 0 ? 'dnc' : ''}">${q.pct > 0 ? '+' : ''}${q.pct} %</b></div>` : ''; })()}
      <div class="pn"><h3>Schwerster Satz</h3>${chart('ex', (k) => line(h.map((x) => ({ date: x.session.date, v: bw ? x.top.r : x.top.w || 0, t: x.top })), (n, p) => (p ? exTxt(p.t, ex) : fmt(n) + (bw ? (ex.zeit ? ' Sek.' : ' Wdh.') : ' kg')), k))}</div>
      ${(() => { const l = rests(S, S.sessions).filter((x) => x.ex === v.id).slice(-12), ex8 = l.filter((x) => x.exact).length, sd = S.sessions.flatMap((x) => x.entries.filter((e) => e.ex === v.id).flatMap((e) => e.sets.map(setSec).filter(Boolean))).slice(-12); return l.length ? `<div class="pn row between"><span><b class="b">Pause im Schnitt</b><span class="mu sm" style="display:block">Empfohlen ${heavy(ex) ? '2 bis 5' : '1:30 bis 3'} Minuten${ex8 ? `, ${ex8 === l.length ? 'genau gemessen' : `${ex8} von ${l.length} genau`}` : ', geschätzt'}${sd.length ? `. Satz dauert ${mmss(Math.round(mean(sd)))}` : ''}</span></span><b style="font-size:20px">${mmss(Math.round(mean(l.map((x) => x.sec))))}</b></div>` : ''; })()}
      ${(() => { const l = sorted(S).flatMap((x) => x.entries.filter((e) => e.ex === v.id).flatMap(workSets)).filter((x) => x.rir != null).slice(-12); return l.length ? `<div class="pn row between"><span><b class="b">Reserve im Schnitt</b><span class="mu sm" style="display:block">Letzte ${pl(l.length, 'Satz', 'Sätze')}, gut sind ${heavy(ex) ? '1 bis 2' : '0 bis 2'}</span></span><b style="font-size:20px">${fmt(Math.round(mean(l.map((x) => x.rir)) * 10) / 10)}</b></div>` : ''; })()}
      <label for="note">Notiz</label><textarea id="note" placeholder="Zum Beispiel: Sitz auf Stufe 4" data-i="note" data-id="${esc(v.id)}">${esc(note)}</textarea>
      <button class="btn pri" style="margin-top:12px" data-a="logEx" data-id="${esc(v.id)}">${ic('plus', 20)}${S.active ? 'Ins laufende Training' : 'Jetzt Sätze eintragen'}</button>
      <div class="pn"><h3>Plus und Minus im Training</h3><p class="mu sm" style="margin-top:4px">${ex.eq === 'kg' ? 'Gilt fürs Zusatzgewicht. Dein Körpergewicht rechnet die App selbst dazu, wenn du es unter Verlauf, Körpergewicht einträgst.' : ex.perSide ? 'So viel kommt pro Tippen dazu, pro Hand oder Seite.' : 'So viel kommt pro Tippen dazu oder weg.'}</p>
        <div class="row" style="gap:8px;margin-top:10px"><span class="pmprev">− ${fmt(ex.inc)} kg</span><span class="pmprev">+ ${fmt(ex.inc)} kg</span></div>
        <div class="chips" style="margin-top:10px">${[1, 1.25, 2, 2.5, 5].map((n) => `<button style="padding:0 11px" data-a="inc" data-n="${n}" ${press(ex.inc === n)}>${fmt(n)} kg</button>`).join('')}</div></div>
      <div class="btns">${photo ? '' : `<button class="btn out" data-a="photo" data-key="ex_${esc(v.id)}">${ic('cam', 20)}Foto</button>`}<button class="btn out" data-a="sheet" data-v="ziel" data-ex="${esc(v.id)}">Ziel setzen</button></div>
      ${h.length ? `<h3 style="margin-top:22px">Letzte Male</h3>${h.slice(-12).reverse().map((x) => `<button class="li" data-a="editS" data-id="${x.session.id}"><span class="mu" style="min-width:64px">${dShort(x.session.date)}</span><span class="grow b sm">${x.sets.map((s) => (s.w ? fmt(s.w) + ' × ' : '') + s.r).join(', ')}</span></button>`).join('')}` : ''}`;
  },
  uebungen() {
    const ids = usedEx(S).filter((id) => LIB[id] || S.custom[id]).filter((id) => !S.custom[id]?.gone || history(S, id).length).sort((a, b) => getEx(S, a).name.localeCompare(getEx(S, b).name, 'de'));
    return `${headBack('Meine Übungen')}<div style="margin-top:8px">${ids.map((id) => { const e = getEx(S, id), b = bestSet(S, id); return `<button class="li" data-a="go" data-v="uebung" data-id="${esc(id)}">${mini(e)}<span class="grow n">${esc(e.name)}</span><span class="mu sm">${b ? exTxt(b, e) : ''}</span></button>`; }).join('') || '<p class="mu">Noch keine.</p>'}</div>`;
  },
  trainings() {
    const l = sorted(S).reverse(); let m = '';
    return `${headBack('Alle Trainings', `<button class="back" style="margin:0 -10px 0 0" data-a="sheet" data-v="nachtrag" aria-label="Training nachtragen">${ic('plus')}</button>`)}${l.slice(0, v_limit()).map((x) => { const k = `${MONTHS[day(x.date).getMonth()]} ${x.date.slice(0, 4)}`, h = k !== m ? `<h3 style="margin-top:18px">${(m = k)}</h3>` : ''; const c = x.cardio.map((q) => `${q.type} ${fmt(q.min)} Min.`).join(', '); return `${h}<button class="li" data-a="editS" data-id="${x.id}"><span class="grow"><span class="n" style="display:block">${esc(x.entries.length ? x.name : 'Cardio')}</span><span class="mu xs">${dLong(x.date)}${x.minutes && x.entries.length ? ', ' + dur(x.minutes) : ''}${c ? ', ' + esc(c) : ''}</span></span>${x.entries.length ? `<b class="b">${kg(volume(S, x))}</b>` : ''}${ic('next', 20)}</button>`; }).join('') || '<p class="mu" style="margin-top:14px">Noch kein Training eingetragen.</p>'}${l.length > v_limit() ? '<button class="txt" data-a="more">Mehr zeigen</button>' : ''}`;
  },
  zahl(v) {
    const k = v.id, kd = v.kd || 'week', f = { count: (n) => pl(n, 'Training', 'Trainings'), minutes: dur, volume: kg, records: (n) => pl(n, 'Rekord', 'Rekorde') }[k], name = { count: 'Trainings', minutes: 'Trainingszeit', volume: 'Bewegtes Gewicht', records: 'Rekorde' }[k], val = (st) => (k === 'records' ? st.records.length : st[k]);
    const N = { day: 14, week: 12, month: 12, year: 5 }[kd], first = sorted(S)[0]?.date;
    const per = (i) => (kd === 'day' ? (() => { const d = addDays(today(), i - N + 1); return { from: d, to: d }; })() : period(kd, i - N + 1));
    const pts = Array.from({ length: N }, (_, i) => { const q = per(i), st = stats(S, q); return { date: q.from, v: val(st), lab: kd === 'day' ? dShort(q.from) : kd === 'week' ? 'Woche ab ' + dNum(q.from) : kd === 'month' ? `${MONTHS[day(q.from).getMonth()]} ${q.from.slice(0, 4)}` : q.from.slice(0, 4) }; }).filter((p, i, l) => !first || p.date >= (kd === 'day' ? first : per(0).from) || l.slice(0, i + 1).some((q) => q.v));
    const all = stats(S, { from: '2000-01-01', to: today() }), str = all.list.filter(isStrength), best = Math.max(0, ...pts.map((p) => p.v)), cur = pts[pts.length - 1]?.v || 0, avg = pts.length ? pts.reduce((q, p) => q + p.v, 0) / pts.length : 0;
    const word = { day: 'Tag', week: 'Woche', month: 'Monat', year: 'Jahr' }[kd];
    const t = (x, l) => `<div><div class="v">${x}</div><div class="mu sm">${l}</div></div>`;
    return `${headBack(name)}<div class="seg on-bg" style="margin-top:12px">${[['day', 'Tag'], ['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr']].map(([q, l]) => `<button data-a="zkd" data-v="${q}" ${press(q === kd)}>${l}</button>`).join('')}</div>
      <div class="pn"><h3>Pro ${word}</h3>${chart('zahl', (s) => line(pts, (n) => f(Math.round(n)), s))}</div>
      <div class="tiles">${t(f(Math.round(cur)), kd === 'day' ? 'heute' : `diese${kd === 'week' ? ' Woche' : kd === 'month' ? 'n Monat' : 's Jahr'}`)}${t(f(Math.round(avg)), `im Schnitt pro ${word}`)}${t(f(Math.round(best)), { day: 'bester Tag', week: 'beste Woche', month: 'bester Monat', year: 'bestes Jahr' }[kd])}${t(f(Math.round(val(all))), 'insgesamt')}</div>
      ${k !== 'count' && k !== 'records' && str.length ? `<div class="pn row between"><span class="mu">Im Schnitt pro Training</span><b class="b">${f(Math.round(all[k] / str.length))}</b></div>` : ''}
      ${!str.length ? '<p class="mu" style="margin-top:14px">Noch keine Trainings. Nach dem ersten siehst du hier mehr.</p>' : k === 'records' ? recList() : extraStats(k, str, f) + (k === 'volume' ? totalBox(all.volume) : '')}`;
  },
  trainer() { return ui.cp ? cpView() : views.plaene(); },
  neues() {
    return `${headBack('Was ist neu')}${CHANGES.map(([v, l], k) => `<div class="pn"><div class="row between"><h3>Version ${v}</h3>${k === 0 ? '<span class="mu xs">aktuell</span>' : ''}</div><ul class="chg">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}`;
  },
  teilen(v) {
    const kd = v.kd || 'week';
    return `${headBack('Übersicht teilen')}<div class="seg on-bg" style="margin-top:12px">${[['week', 'Diese Woche'], ['month', 'Dieser Monat']].map(([q, l]) => `<button data-a="shareKd" data-v="${q}" ${press(q === kd)}>${l}</button>`).join('')}</div>
      ${ui.shareUrl ? `<img class="shareimg" src="${ui.shareUrl}" alt="Übersicht als Bild">` : '<p class="mu" style="margin-top:20px">Bild wird gebaut …</p>'}
      <button class="btn pri" style="margin-top:16px" data-a="shareGo">${ic('share', 20)}Teilen</button><p class="mu sm" style="margin-top:8px;text-align:center">Geht als Bild raus, zum Beispiel in eure WhatsApp-Gruppe. Deine Daten bleiben auf dem Handy.</p>`;
  },
  gewicht() {
    const w = [...S.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
    return `${headBack('Körpergewicht')}<div class="pn">${chart('kg', (k) => line(w.map((x) => ({ date: x.date, v: x.kg })), (n) => fmt(n, 1) + ' kg', k))}</div><button class="btn pri" style="margin-top:14px" data-a="sheet" data-v="gewicht">Gewicht eintragen</button>${progPhotos()}<div style="margin-top:10px">${w.slice().reverse().map((x) => `<div class="li"><span class="grow">${dLong(x.date)}</span><b class="b">${fmt(x.kg, 1)} kg</b><button class="back" style="margin:0 -10px 0 0;color:var(--mu)" data-a="delW" data-id="${x.date}" aria-label="Eintrag löschen">${ic('x', 20)}</button></div>`).join('')}</div>`;
  },
  training() {
    const s = W(), ed = ui.edit; if (!s) { ui.stack.pop(); return screen(); }
    const gs = groups(s);
    const top = ed ? `<button class="back" data-a="editBack" aria-label="Abbrechen">${ic('x')}</button><h3 class="grow">${ed.isNew ? 'Nachtragen' : 'Bearbeiten'}</h3><button class="pri b" style="height:44px;padding:0 18px;border-radius:12px" data-a="editSave">Speichern</button>`
      : `<button class="back" data-a="back" aria-label="Zurück, das Training läuft weiter">${ic('down', 26)}</button><div class="grow"><h3 style="overflow-wrap:anywhere">${esc(s.name)}</h3><div class="mu sm" id="clock" style="font-variant-numeric:tabular-nums">${clock()}</div></div><button class="pri b" style="height:44px;padding:0 18px;border-radius:12px" data-a="finish">Fertig</button>`;
    return `<div class="wtop">${top}</div>
      ${ed ? `<div class="row"><div class="grow"><label for="edate" style="margin-top:8px">Datum</label><input id="edate" type="date" max="${today()}" value="${s.date}" data-i="edate"></div><div style="width:120px"><label for="emin" style="margin-top:8px">Minuten</label><input id="emin" type="text" inputmode="numeric" value="${s.minutes ?? ''}" data-i="emin"></div></div>` : ''}
      ${gs.map((g, gi) => group(s, g, gi)).join('')}
      ${s.cardio.map((c, k) => `<div class="ex"><div class="row" style="min-height:52px"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45;background:var(--bg)">${ic('heart')}</span><span class="grow n b">${esc(c.type)}</span>${c.min ? `<b class="b">${fmt(c.min)} Min.${c.km ? ', ' + fmt(c.km) + ' km' : ''}</b>` : `<span class="mu">Ziel ${fmt(c.goal || 20)} Min.</span>`}<button class="link" data-a="sheet" data-v="cardioin" data-k="${k}">${c.min ? 'Ändern' : 'Eintragen'}</button></div></div>`).join('')}
      <div class="btns"><button class="btn gr" data-a="go" data-v="picker" data-for="session">${ic('plus', 20)}Übung</button><button class="btn gr" data-a="sheet" data-v="cardioin">${ic('heart', 20)}Cardio</button></div>
      ${ed ? (ed.isNew ? '' : '<button class="txt danger" style="margin-top:8px" data-a="delS">Training löschen</button>') : '<button class="txt danger" style="margin-top:8px" data-a="sheet" data-v="verwerfen">Training verwerfen</button>'}`;
  },
  fertig(v) {
    const L = level(S), B = level(S, v.id), up = L.lv > B.lv, rankUp = L.rank > B.rank, gain = L.ep - B.ep, news = newUnlocks(B);
    const s = S.sessions.find((x) => x.id === v.id); if (!s) return views.heute(); const st = streak(S), recs = records(S).filter((r) => r.session === s.id), t = trophies(S).filter((x) => x.date && !v.before.includes(x.id));
    return `<div class="hero" style="padding-top:4vh">${flame(84, '#EB2833')}<h1 style="margin-top:12px">${rankUp ? `Neuer Rang: ${esc(L.name)}` : up ? `Level ${L.lv}` : st.done >= st.goal && st.goal ? 'Wochenziel geschafft' : 'Training erledigt'}</h1><p class="mu" style="margin-top:4px">${st.goal ? `Diese Woche ${st.done} von ${st.goal}` : ''}</p></div>
      <div class="pn row" style="background:#fff;color:var(--bg)">${ic('whistle', 26)}<span class="grow b">${esc(Coach.finish(S, s, recs))}</span></div>
      <div class="tiles"><div><div class="v">${dur(s.minutes || 0)}</div><button class="link mu" style="min-height:32px" data-a="sheet" data-v="dauer" data-id="${s.id}">Dauer ändern</button></div><div><div class="v">${kg(volume(S, s))}</div><div class="mu sm">bewegt</div>${versus(s)}</div></div>
      <div style="margin-top:12px">${vcard(L)}</div><p class="mu sm" style="text-align:center;margin-top:6px">${gain > 0 ? `+${fmt(gain)} EP${doubleDay(s.date) ? ', doppelt am Wochenende' : ''}` : ''}</p>
      ${news.length ? `<div class="pn info2"><b>Neu freigeschaltet: ${news.map(esc).join(', ')}</b><p class="mu sm" style="margin-top:4px">Im Profil unter „Aussehen“ kannst du ${news.length === 1 ? 'ihn' : 'sie'} einsetzen.</p></div>` : ''}
      ${finBox(s)}
      ${recs.length ? `<div class="pn"><h3>Rekorde</h3>${recs.map((r) => `<div class="li">${mini(getEx(S, r.ex))}<span class="grow n">${esc(getEx(S, r.ex).name)}</span><b class="b">${exTxt(r, getEx(S, r.ex))}</b></div>`).join('')}</div>` : ''}
      ${t.length ? `<div class="pn"><h3>${t.length === 1 ? 'Neue Trophäe' : 'Neue Trophäen'}</h3>${t.map((x) => `<div class="li">${medal(x, 52)}<span class="grow"><span class="n" style="display:block">${esc(x.name)}</span><span class="mu xs">${tierTxt(x)}</span></span></div>`).join('')}</div>` : ''}
      <button class="btn pri" style="margin-top:20px" data-a="home">Weiter</button>`;
  }
};
// Gesamtzähler seit dem ersten Training, immer unten auf „Bewegtes Gewicht“
function totalBox(t) {
  const m = milestone(t);
  return `<div class="pn info2"><h3>Seit deinem ersten Training</h3><div class="v" style="font-size:30px;line-height:36px;margin-top:4px">${tonnes(t)}</div><p style="margin-top:4px">${esc(compare(t, Math.floor(t / 997)))}</p>${m.next ? `<p class="mu sm" style="margin-top:8px">Nächste Marke: ${esc(m.next[1])}, noch ${tonnes(m.next[0] - t)}.</p><i class="prog" style="display:block;margin-top:8px"><b style="width:${Math.round((t / m.next[0]) * 100)}%"></b></i>` : ''}</div>`;
}
// Rekorde: die letzten der Reihe nach
function recList() {
  const l = records(S).slice(-20).reverse();
  return l.length ? `<div class="pn"><h3>Zuletzt</h3>${l.map((r) => `<div class="li">${mini(getEx(S, r.ex))}<span class="grow"><span class="n" style="display:block">${esc(getEx(S, r.ex).name)}</span><span class="mu xs">${dShort(r.date)}, vorher ${exTxt(r.from, getEx(S, r.ex))}</span></span><b class="b">${exTxt(r, getEx(S, r.ex))}</b></div>`).join('')}</div>` : '<p class="mu" style="margin-top:14px">Noch keine Rekorde. Den ersten gibt es, sobald du eine Übung mit mehr Gewicht schaffst als je zuvor.</p>';
}
// Drücken und Ziehen in den letzten vier Wochen
function ppCard() {
  const { push, pull } = pushPull(S, sorted(S).filter((x) => x.date >= addDays(today(), -27))); if (push + pull < 12) return '';
  const r = pull ? push / pull : 9, txt = r > 1.5 ? 'Deutlich mehr Drücken als Ziehen. Viele Trainer raten, mindestens so viel zu ziehen wie zu drücken, das schont die Schultern. Ein, zwei Rückenübungen mehr gleichen das aus.' : r < 0.67 ? 'Viel mehr Ziehen als Drücken. Das ist nicht schlimm, Brust und Trizeps könnten aber etwas mehr vertragen.' : 'Ausgeglichen. So bleiben Brust, Schultern und Rücken im Gleichgewicht.';
  return `<div class="pn"><h3>Drücken vs. Ziehen</h3><p class="mu sm" style="margin-top:2px">Sätze in den letzten vier Wochen</p><div class="pp" style="margin-top:10px"><b style="flex:${push || 0.001}">Drücken ${push}</b><i style="flex:${pull || 0.001}">${pull} Ziehen</i></div><div class="row between mu xs" style="margin-top:4px"><span>Brust, Schultern, Trizeps</span><span>Rücken, Bizeps</span></div><p style="margin-top:8px">${txt}</p></div>`;
}
// Was ist neu: zeigt nach einem Update kurz die Änderungen, im Profil alle
const CHANGES = [
  ['1.13.0', ['Kein Gym? Auf „Heute“ ein Training ohne Geräte starten, dein Plan läuft danach normal weiter', 'Muscle-ups als neue Übung', 'Aufwärm-Hinweis bei schweren Übungen, im Profil abschaltbar', 'Die Flamme auf „Heute“ wächst mit der Woche und wird blau, wenn du mehr machst als geplant', 'Neues Level-System: 100 Level mit EP, sechs Ränge von Lauch bis Markus Rühl', 'EP für Training, Serie, Wochenziel, Rekorde und Trophäen. Wer stark ist, steigt schneller auf', 'Doppelte EP am ersten Wochenende im Monat, mal 1,5 mit Cardio', 'Visitenkarte mit Rang, ab Level 50 immer düsterer', 'Krone ab Level 95, Diamantkrone bei 100', 'Absteigen nach zwei Wochen ohne Training, Pause friert ein', 'Rahmen und bis zu drei Abzeichen im Profil unter „Aussehen“', 'Klimmzüge am Stück: 10, 20 und 30', '„Drücken vs. Ziehen“ beschriftet']],
  ['1.12.0', ['Der Trainer baut dir einen Plan: ein paar Fragen zu Zielen, Schwerpunkt, Zeit und Erfahrung', 'Ziele mischen, bis zu drei: Muskeln, Bühne, Kraft, Abnehmen, Bauch, Ausdauer, Fit', 'Knie, Rücken oder Schulter schonen und Übungen weglassen', 'Unter „Pläne“ jederzeit „Mit dem Trainer neu erstellen“']],
  ['1.11.0', ['„Los“ vor jedem Satz: Pausen und Satzdauer werden jetzt genau gemessen', 'Pausen pro Übung und Wechselzeit im Verlauf', 'Nach dem Training: Wie schwer war das eigentlich? Mit Vergleichen', 'Gesamtzähler mit Marken unter „Bewegtes Gewicht“', 'Drücken und Ziehen, Rekorde pro Monat, Vergleich zur Vorwoche', '„Seit Start“ auf der Übungsseite nach drei Monaten', 'Übersicht zum Teilen im Verlauf', 'Diese Seite: Was ist neu']],
  ['1.10.0', ['Figur mit Seitenansicht und Zoom', 'Training startet mit einem Satz, Bestwert als Vorschlag', 'Plus und Minus für Wiederholungen', 'Auf „Heute“ nach links wischen: nur für heute raus', 'Dips im Push-Tag']],
  ['1.9.0', ['Muskelsuche mit drehbarer Figur', 'Favoriten mit Stern', 'Level von Lauch bis Markus Rühl', 'Legenden-Trophäen mit echten Sprüchen', 'Fortschrittsfotos beim Körpergewicht']],
  ['1.8.0', ['Statistik-Seiten zum Antippen: Trainings, Zeit, Gewicht']],
  ['1.7.0', ['Beschreibung zu jeder Übung', 'Optionale Übungen', 'Wischen zum Entfernen', 'Ausweichen auf ein anderes Gerät', 'Übung nur für heute dazu']]
];
// Übersicht als Bild (1080 × 1350), gezeichnet auf dem Handy
async function shareCanvas(kd) {
  try { await document.fonts.load('800 60px Archivo'); } catch {}
  const p = period(kd, 0), st = stats(S, p), sk = streak(S), L = level(S), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#15171A'; g.fillRect(0, 0, W, H); g.fillStyle = '#F0222E'; g.fillRect(0, 0, W, 14);
  const F = (w, z) => `${w} ${z}px Archivo, -apple-system, sans-serif`, txt = (t, x, y, f, col = '#fff', al = 'left') => { g.font = f; g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); };
  const nm = S.profile?.name ? `${S.profile.name}s ` : 'Meine ';
  txt(kd === 'week' ? `${nm}Woche` : `${nm}${MONTHS[day(p.from).getMonth()]}`, 80, 150, F(800, 84));
  txt(kd === 'week' ? `${dShort(p.from)} bis ${dShort(p.to)}` : p.from.slice(0, 4), 80, 210, F(500, 38), '#9AA1AA');
  const cells = [[kd === 'week' ? `${st.count} von ${goalFor(S, p.from)}` : String(st.count), 'Trainings'], [dur(st.minutes), 'trainiert'], [tonnes(st.volume), 'bewegt'], [String(st.sets), 'Sätze'], [String(st.records.length), st.records.length === 1 ? 'Rekord' : 'Rekorde'], [`${sk.n}`, sk.n === 1 ? 'Woche in Folge' : 'Wochen in Folge']];
  cells.forEach(([v, l], i) => { const x = 80 + (i % 2) * 470, y = 300 + Math.floor(i / 2) * 230; g.fillStyle = '#22252A'; g.beginPath(); g.roundRect(x, y, 440, 200, 28); g.fill(); txt(v, x + 36, y + 110, F(800, v.length > 9 ? 56 : 72)); txt(l, x + 36, y + 160, F(600, 34), '#9AA1AA'); });
  const cmpT = compare(st.volume, p.from.length + st.count * 3);
  if (cmpT) { g.font = F(700, 40); g.fillStyle = '#FFC93C'; g.textAlign = 'left'; const words = cmpT.split(' '); let ln = '', y = 1060; words.forEach((w) => { if (g.measureText(ln + w).width > 920) { g.fillText(ln.trim(), 80, y); ln = ''; y += 52; } ln += w + ' '; }); g.fillText(ln.trim(), 80, y); }
  try { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(bannerSVG(L)); await im.decode(); g.save(); g.beginPath(); g.roundRect(80, 1170, 920, 150, 24); g.clip(); g.drawImage(im, 80, 1170 - 21, 920, 307 * 0.62); g.restore(); } catch {}
  txt(`Level ${L.lv}`, 120, 1238, F(800, 46)); txt(L.name, 120, 1286, F(700, 34), '#E6E6E6'); txt('Gym-App', W - 80, 1340, F(600, 26), '#6A727C', 'right');
  return c;
}
const shareBuild = async () => { ui.shareC = await shareCanvas(cur().kd || 'week'); ui.shareUrl = ui.shareC.toDataURL('image/png'); render(); };
// Fragebogen: Der Trainer baut den Plan. Eine Frage pro Seite, große Knöpfe, alles für jeden gleich.
const CP_STEPS = 7;
function cpView() {
  const c = ui.cp, q = c.a, st = c.step, opt = (act, v, on, title, sub, icon) => `<button class="opt" data-a="${act}" data-v="${v}" aria-pressed="${on}">${icon ? ic(icon, 24) : ''}<span class="grow"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="tick">${on ? ic('check', 18, 3) : ''}</span></button>`;
  const top = `<div class="head"><button class="back" data-a="cpBack" aria-label="Zurück">${ic('back', 26)}</button><div class="grow"><div class="mu xs">${st < CP_STEPS - 1 ? `Frage ${st + 1} von ${CP_STEPS - 1}` : 'Dein Plan'}</div><i class="prog" style="display:block;margin-top:6px"><b style="width:${Math.round(((st + 1) / CP_STEPS) * 100)}%"></b></i></div></div>`;
  const next = (okk, label = 'Weiter') => `<button class="btn pri" style="margin-top:22px" data-a="cpNext" ${okk ? '' : 'disabled'}>${label}</button>`;
  if (st === 0) return `${top}<h1 class="cpq">Was willst du erreichen?</h1><p class="mu">Bis zu drei. Der Trainer mischt daraus deinen Plan.</p>${CP_GOALS.map(([k, l]) => opt('cpGoal', k, q.goals.includes(k), l, { muskeln: 'Mehr Muskeln, sichtbar mehr Form', buehne: 'Bodybuilding, so viel Muskel wie möglich', kraft: 'Schwerer heben, egal wie es aussieht', abnehmen: 'Fett verlieren, Muskeln behalten', bauch: 'Starker, sichtbarer Bauch', ausdauer: 'Mehr Puste, länger durchhalten', fit: 'Gesund bleiben, wenig Zeit' }[k])).join('')}${next(q.goals.length)}`;
  if (st === 1) return `${top}<h1 class="cpq">Was soll besonders wachsen?</h1><p class="mu">Bis zu drei, oder alles gleich.</p>${opt('cpFocus', '', !q.focus.length, 'Alles gleich', 'Ausgewogen von Kopf bis Fuß')}<div class="cpgrid">${CP_FOCUS.map(([k, l]) => `<button class="chipbig" data-a="cpFocus" data-v="${k}" aria-pressed="${q.focus.includes(k)}">${l}</button>`).join('')}</div>${next(true)}`;
  if (st === 2) return `${top}<h1 class="cpq">Wie oft und wie lange?</h1><div class="lab">Trainings pro Woche</div><div class="seg on-bg">${[2, 3, 4, 5, 6].map((k) => `<button data-a="cpDays" data-n="${k}" ${press(q.days === k)}>${k}</button>`).join('')}</div><div class="lab">Zeit pro Training</div><div class="seg on-bg">${[[45, '45 Min.'], [60, '1 Std.'], [75, 'Länger']].map(([k, l]) => `<button data-a="cpMins" data-n="${k}" ${press(q.mins === k)}>${l}</button>`).join('')}</div><p class="mu sm" style="margin-top:10px">Lieber ehrlich als ehrgeizig. Ein Plan, den du durchziehst, schlägt jeden perfekten Plan.</p>${next(true)}`;
  if (st === 3) return `${top}<h1 class="cpq">Wie lange trainierst du schon?</h1>${CP_LEVEL.map(([k, l, sub]) => opt('cpLevel', k, q.level === k, l, sub)).join('')}${next(q.level)}`;
  if (st === 4) return `${top}<h1 class="cpq">Wo trainierst du?</h1>${CP_WHERE.map(([k, l, sub]) => opt('cpWhere', k, q.where === k, l, sub)).join('')}${next(q.where)}`;
  if (st === 5) return `${top}<h1 class="cpq">Was soll der Trainer weglassen?</h1><p class="mu">Tipp an, was nicht geht. Sonst einfach weiter.</p><div class="cpgrid">${CP_AVOID.map(([k, l]) => `<button class="chipbig" data-a="cpAvoid" data-v="${k}" aria-pressed="${q.avoid.includes(k)}">${l}</button>`).join('')}</div>${next(true, 'Plan bauen')}`;
  const p = c.plan || (c.plan = coachPlan(q));
  return `${top}<h1 class="cpq">${esc(p.name)}</h1><div class="pn" style="background:#fff;color:var(--bg)"><div class="row b" style="gap:8px">${ic('whistle', 22)}Warum so</div>${p.why.map((t) => `<p style="margin-top:6px">${esc(t)}</p>`).join('')}</div>
    ${p.days.map((d) => `<div class="pn"><h3>${esc(d.name)}</h3>${d.items.map((i) => `<div class="li" style="min-height:52px">${mini(getEx(S, i.ex))}<span class="grow n">${esc(getEx(S, i.ex).name)}</span><span class="mu sm" style="white-space:nowrap">${i.sets} × ${i.reps}${getEx(S, i.ex).zeit ? ' Sek.' : ''}</span></div>`).join('')}${d.cardio ? `<div class="li" style="min-height:52px"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45">${ic('heart', 22)}</span><span class="grow n">${esc(d.cardio.type)}</span><span class="mu sm">${d.cardio.min} Min.</span></div>` : ''}</div>`).join('')}
    <button class="btn pri" style="margin-top:18px" data-a="cpUse">Plan übernehmen</button><button class="txt" data-a="cpRedo">Antworten ändern</button><p class="mu xs" style="text-align:center;margin-top:6px">Danach kannst du jede Übung tauschen, löschen oder dazunehmen.</p>`;
}
const cpGo = (st) => { ui.cp.step = st; if (st < CP_STEPS - 1) ui.cp.plan = null; render(false); scrollTo(0, 0); };
const cpToggle = (l, v, max) => { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else { if (l.length >= max) return toast(`Höchstens ${max}. Tipp eins an, um es abzuwählen.`); l.push(v); } render(); };
// Abschluss: Wie schwer war das eigentlich? Und eine neue Marke seit Start, wenn eine geknackt wurde
const seedOf = (s) => [...String(s.id)].reduce((q, c) => q + c.charCodeAt(0), 0);
function finBox(s) {
  const v = volume(S, s); if (v < 17) return '';
  const mus = {}; s.entries.forEach((e) => { const ar = getEx(S, e.ex).prim[0] && areaOf(getEx(S, e.ex).prim[0]); if (ar) mus[ar] = (mus[ar] || 0) + entryVolume(S, e, s.date); });
  const top = Object.entries(mus).sort((p, q) => q[1] - p[1])[0], all = sorted(S).filter(isStrength).filter((x) => byTime(x, s) <= 0 || x.id === s.id).reduce((q, x) => q + volume(S, x), 0), was = milestone(all - v).done, now = milestone(all).done;
  return `<div class="pn info2"><div class="row" style="gap:10px"><span style="color:#FFC93C;display:flex">${ic('gym', 24)}</span><b class="grow">${esc(compare(v, seedOf(s)))}</b></div>${top && top[1] > 0 && Object.keys(mus).length > 1 ? `<p class="mu sm" style="margin-top:6px">Am meisten ${esc(AREAS[top[0]][0])}: ${kg(top[1])}. ${esc(compare(top[1], seedOf(s) + 1))}</p>` : ''}${now && now !== was ? `<p class="b" style="margin-top:10px;color:#FFC93C">Neue Marke: Seit deinem ersten Training hast du ${tonnes(all)} bewegt. Mehr als ${esc(now[1])}.</p>` : ''}</div>`;
}
// Abschlussbild: Vergleich mit dem letzten Training desselben Tages
function versus(s) {
  const o = sorted(S).filter((x) => x.id !== s.id && byTime(x, s) < 0 && isStrength(x) && x.dayId === s.dayId).pop(); if (!s.dayId || !o || !volume(S, o) || !volume(S, s)) return '';
  const d = Math.round(volume(S, s) - volume(S, o)); return `<div class="b sm" style="margin-top:2px">${d ? `${kg(Math.abs(d))} ${d > 0 ? 'mehr' : 'weniger'}` : 'Genauso viel'} ${d ? 'als' : 'wie'} letztes Mal</div>`;
}
// Mehr Statistik auf den Detailseiten: in Abschnitten, je nach Kennzahl
function extraStats(k, str, f) {
  const val = (x) => (k === 'count' ? 1 : k === 'minutes' ? x.minutes || 0 : volume(S, x));
  const rows = (l, fmtv) => { const mx = Math.max(...l.map((q) => q[1]), 1); return l.map(([n, v]) => `<div class="mb wide"><span>${esc(n)}</span><i><b style="width:${(v / mx) * 100}%"></b></i><span class="r b">${fmtv(v)}</span></div>`).join(''); };
  const box = (h, body, sub) => `<div class="pn"><h3>${h}</h3>${sub ? `<p class="mu sm" style="margin-top:2px">${sub}</p>` : ''}<div style="margin-top:8px">${body}</div></div>`;
  const byName = {}; str.forEach((x) => { const n = x.name || 'Freies Training'; (byName[n] ??= []).push(val(x)); });
  const nm = Object.entries(byName).map(([n, l]) => [n, k === 'count' ? l.length : l.reduce((a, b) => a + b, 0) / l.length]).sort((p, q) => q[1] - p[1]);
  const wd = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], w = wd.map(() => []); str.forEach((x) => w[(day(x.date).getDay() + 6) % 7].push(val(x)));
  const wdl = wd.map((n, i) => [n, k === 'count' ? w[i].length : w[i].length ? w[i].reduce((a, b) => a + b, 0) / w[i].length : 0]);
  const h = (x) => new Date(x.start).getHours(), slots = [['Morgens, bis 11 Uhr', (x) => h(x) < 11], ['Mittags, 11 bis 15 Uhr', (x) => h(x) >= 11 && h(x) < 15], ['Nachmittags, 15 bis 18 Uhr', (x) => h(x) >= 15 && h(x) < 18], ['Abends, ab 18 Uhr', (x) => h(x) >= 18]];
  const sl = slots.map(([n, t]) => { const l = str.filter(t).map(val); return [n, k === 'count' ? l.length : l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0]; }).filter((q) => q[1]);
  const top = [...str].sort((p, q) => val(q) - val(p)).slice(0, 3);
  const rf = (v) => { v = Math.round(v); return k === 'count' ? fmt(v) : k === 'minutes' ? (v < 60 ? `${v} Min.` : `${Math.floor(v / 60)}:${pad(v % 60)} Std.`) : v >= 1e4 ? `${fmt(v / 1000, 1)} t` : kg(v); };
  const mus = {}; if (k === 'volume') str.forEach((x) => x.entries.forEach((e) => { const ex = getEx(S, e.ex), ar = ex.prim[0] && areaOf(ex.prim[0]); if (ar) mus[ar] = (mus[ar] || 0) + entryVolume(S, e, x.date); }));
  const ml = Object.entries(mus).filter((q) => q[1] > 0).sort((p, q) => q[1] - p[1]).map(([m, v]) => [AREAS[m][0], v]);
  return [
    ml.length ? box('Nach Muskeln', rows(ml, rf), 'Insgesamt bewegt, nach dem Hauptmuskel der Übung') : '',
    box(k === 'count' ? 'Nach Trainingstag' : 'Pro Training, nach Tag', rows(nm, rf), k === 'count' ? '' : 'Durchschnitt je Trainingstag aus deinem Plan'),
    box('Nach Wochentag', rows(wdl, rf), k === 'count' ? 'An welchen Tagen du am meisten trainierst' : 'Durchschnitt pro Training'),
    sl.length > 1 ? box('Nach Uhrzeit', rows(sl, rf), k === 'count' ? 'Wann du meistens startest' : 'Durchschnitt pro Training, nach Startzeit') : '',
    k === 'count' ? '' : box(k === 'minutes' ? 'Längste Trainings' : 'Schwerste Trainings', top.map((x) => `<button class="li" data-a="go" data-v="trainings"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SY[k === 'minutes' ? 'clock' : 'bell']}</svg><span class="grow"><span class="n" style="display:block">${esc(x.name || 'Training')}</span><span class="mu xs">${dShort(x.date)}</span></span><b class="b">${f(Math.round(val(x)))}</b></button>`).join(''))
  ].join('');
}
// Muskelsuche: Figur zum Drehen (vorne, Seite, hinten, Seite) und Zoomen
const FACES = ['Vorne', 'Seite', 'Hinten', 'Seite'];
const faceOf = (deg) => { const k = Math.round(deg / 90); return { i: ((k % 4) + 4) % 4, local: deg - k * 90 }; };
function fig3d(col, h, v) {
  const w = Math.round(h * 170 / 396), p = (M, keys) => keys.map((k) => `<path d="${M[k]}" fill="${col[k] || '#6A727C'}" data-a="pmus" data-v="${k}"/>`).join('');
  const one = (M, l) => `<svg role="img" aria-label="${l}" width="${w}" height="${h}" viewBox="15 0 170 396"><path d="${BODY}" fill="#41464D"/>${p(M, Object.keys(M))}</svg>`;
  const side = (flip) => `<svg role="img" aria-label="Seite, Muskel antippen" width="${w}" height="${h}" viewBox="15 0 170 396"><g${flip ? ' transform="translate(200 0) scale(-1 1)"' : ''}><path d="${BODY_S}" fill="#41464D"/>${p(MS, Object.keys(MS).filter((k) => !ARMKEYS.includes(k)))}<path d="${ARM_S}" fill="#41464D" stroke="#2B2F34" stroke-width="1.6"/>${p(MS, ARMKEYS)}</g></svg>`;
  const f = faceOf(v.rot || 0), z = v.z || 1;
  return `<div class="f3" style="height:${h}px"><div class="f3z" style="transform:translate(${v.px || 0}px,${v.py || 0}px) scale(${z})"><div class="f3in" style="width:${w}px;height:${h}px;transform:rotateY(${f.local}deg)">${[one(MF, 'Vorderseite, Muskel antippen'), side(false), one(MB, 'Rückseite, Muskel antippen'), side(true)].map((s, k) => `<div class="f3x${k === f.i ? ' on' : ''}">${s}</div>`).join('')}</div></div></div>`;
}
function musPicker(v) {
  const sel = v.mus || [], col = Object.fromEntries(sel.map((m) => [m, '#F0222E'])), f = faceOf(v.rot || 0);
  return `<div class="pn" style="text-align:center;padding-left:8px;padding-right:8px"><p class="mu sm">Wisch zur Seite zum Drehen. Mit zwei Fingern zoomen. Tipp bis zu drei Muskeln an.</p><div style="margin-top:8px">${fig3d(col, 340, v)}</div>
    <div class="f3bar"><button data-a="turn" data-n="-1" aria-label="Nach links drehen">${ic('back', 20)}</button><b class="f3name">${FACES[f.i]}</b><button data-a="turn" data-n="1" aria-label="Nach rechts drehen" style="transform:scaleX(-1)">${ic('back', 20)}</button><span class="grow"></span><button data-a="zoom" data-n="-1" aria-label="Kleiner" ${(v.z || 1) <= 1 ? 'disabled' : ''}>−</button><button data-a="zoom" data-n="1" aria-label="Größer" ${(v.z || 1) >= 3 ? 'disabled' : ''}>+</button></div>
    ${sel.length ? `<div class="chips" style="justify-content:center;margin-top:10px">${sel.map((m) => `<button data-a="pmus" data-v="${m}" aria-pressed="true">${esc(GROUPS[m])} ✕</button>`).join('')}<button data-a="musClear">Alle weg</button></div>` : ''}</div>`;
}
function rankList(v, here) {
  const r = rankFor(S, v.mus).filter((x) => !v.eq || x.e.eq === v.eq), H = { 3: 'Trifft den Muskel voll', 2: 'Trifft ihn halb', 1: 'Nur nebenbei' };
  let last = 0, n = 0;
  return r.map((x) => { const head = x.best !== last ? `<h3 style="margin-top:16px">${H[x.best]}</h3>` : ''; last = x.best; n++; const e = x.e;
    return `${head}<button class="li" data-a="pick" data-id="${esc(e.id)}" ${press(here.includes(e.id))}><span class="altno">${n}</span>${mini(e)}<span class="grow"><span class="n" style="display:block">${esc(e.name)}</span><span class="mu xs">${EQUIP[e.eq]}${TOP.includes(e.id) ? ', Top-Übung' : ''}</span></span>${S.fav[e.id] ? '<span class="favmini">★</span>' : ''}${HOW[e.id] ? `<span class="info" data-a="go" data-v="uebung" data-id="${esc(e.id)}" role="button" aria-label="Was ist ${esc(e.name)}?">?</span>` : ''}${here.includes(e.id) ? `<span style="color:var(--soft);display:flex">${ic('check', 24, 3)}</span>` : `<span class="mu" style="display:flex">${ic('plus', 22)}</span>`}</button>`; }).join('') || '<p class="mu" style="margin-top:14px">Keine Übung gefunden.</p>';
}
// Fortschrittsfotos: bleiben nur auf dem Handy, zwei antippen zum Vergleichen
function progPhotos() {
  const l = Object.keys(Store.photos).filter((k) => k.startsWith('prog_')).sort(), sel = (ui.cmp || []).filter((k) => l.includes(k)), d = (k) => k.slice(5, 15);
  return `<div class="pn" style="margin-top:14px"><div class="row between"><h3>Fortschrittsfotos</h3><button class="link b" data-a="progAdd">${ic('cam', 18)} Foto</button></div>
    <p class="mu sm" style="margin-top:2px">${l.length < 2 ? 'Mach ab und zu ein Foto, am besten immer gleich: gleiches Licht, gleiche Pose.' : 'Tipp zwei Fotos an, dann siehst du sie nebeneinander.'} Die Fotos bleiben auf deinem Handy und stecken nur in deiner eigenen Sicherung.</p>
    ${sel.length === 2 ? `<div class="cmp">${sel.map((k) => `<figure><img src="${Store.photos[k]}" alt="Foto vom ${dShort(d(k))}"><figcaption>${dShort(d(k))}</figcaption></figure>`).join('')}</div><p class="mu sm" style="text-align:center;margin-top:4px">${Math.abs(daysBetween(d(sel[0]), d(sel[1])))} Tage dazwischen</p>` : ''}
    ${l.length ? `<div class="thumbs">${l.slice().reverse().map((k) => `<button data-a="progSel" data-id="${k}" aria-pressed="${sel.includes(k)}"><img src="${Store.photos[k]}" alt=""><span>${dShort(d(k))}</span></button>`).join('')}</div>` : ''}
    ${sel.length === 1 ? `<button class="txt danger" data-a="progDel" data-id="${sel[0]}">Markiertes Foto löschen</button>` : ''}</div>`;
}
// Level-Karte: Name, Fortschritt bis zum nächsten
// Was ist seit „vorher“ freigeschaltet? Wird nur einmal gezeigt.
function newUnlocks(B) { const T = trophies(S), L = level(S), seen = (S.look ??= { frame: 'schlicht', badges: [], seen: [] }).seen ??= []; const n = FRAMES.filter(([id, , ok]) => id !== 'schlicht' && ok(L, T) && !seen.includes(id)).map(([id, nm]) => (seen.push(id), `Rahmen „${nm}“`)); if (n.length) save(); return n; }
// Kleiner Hinweis auf „Heute“: Doppel-EP und Abstiegszone. Nur wenn es was zu sagen gibt.
function epNote() {
  const L = level(S), nd = nextDouble(today()), dd = nd ? daysBetween(today(), nd) : 99;
  if (L.losing) return `<button class="li epn" data-a="sheet" data-v="ep"><span style="color:#FF6B6B;display:flex">${ic('down', 22)}</span><span class="grow"><b class="b">Du verlierst EP</b><span class="mu sm" style="display:block">${fmt(L.losing)} EP weg. Ein Training stoppt das sofort.</span></span></button>`;
  if (L.warn) return `<button class="li epn" data-a="sheet" data-v="ep"><span style="color:#FFC93C;display:flex">${ic('down', 22)}</span><span class="grow"><b class="b">Abstiegszone</b><span class="mu sm" style="display:block">Noch ${pl(L.warn, 'Tag', 'Tage')}, dann gehen jede Woche ${EP.decay} EP weg.</span></span></button>`;
  if (doubleDay(today()) || dd <= 3) return `<button class="li epn" data-a="sheet" data-v="ep"><span style="color:#FFC93C;display:flex">${ic('stern', 22)}</span><span class="grow"><b class="b">${doubleDay(today()) ? 'Heute doppelte EP' : `Doppelte EP ${dd === 1 ? 'ab morgen' : `in ${dd} Tagen`}`}</b><span class="mu sm" style="display:block">Erstes Wochenende im Monat, jedes Training zählt doppelt.</span></span></button>`;
  return '';
}
// Aufwärm-Hinweis: nur bei schweren Übungen, nur vor dem ersten Satz, mit einem Tipp weg
function warmTip(s, e, i, ex) {
  if (S.settings.warmHint === false || ui.edit || e.warmed || e.pain || !heavy(ex) || ex.eq === 'kg' || e.sets.some((x) => x.warm || x.done)) return '';
  const w = suggest(s, e, 0).w; if (!w || w < 30) return '';
  const a = Math.round((w * 0.5) / 2.5) * 2.5, b = Math.round((w * 0.7) / 2.5) * 2.5;
  return `<div class="wtip"><span class="grow sm"><b>Erst aufwärmen:</b> ${fmt(a)} kg × 10, dann ${fmt(b)} kg × 5</span><button class="link b" data-a="warmAdd" data-e="${i}" data-w="${w}">Einfügen</button><button class="back" style="margin:0 -8px 0 0;color:var(--mu)" data-a="warmX" data-e="${i}" aria-label="Hinweis weg">${ic('x', 18)}</button></div>`;
}
// Visitenkarte: breites Banner mit Rang, Level und bis zu drei Abzeichen. Bis Level 49 eher sportlich, ab 50 immer düsterer.
function bannerSVG(L) {
  const lv = L.lv, r = L.rank, st = L.stage, dark = lv >= 50;
  const BG = [['#5A6067', '#3B4046'], ['#2F4258', '#1B2735'], ['#A51E28', '#5A0E14'], dark ? ['#2A1A08', '#0B0703'] : ['#6B4714', '#2E1E09'], ['#2A2B30', '#08080A'], ['#120608', '#000000']][r];
  const gold = '#E8B64A', red = '#FF2A35', W = 360, H = 120, x0 = 262;
  let m = '';
  if (r === 0) m = `<g transform="translate(${x0 + 6} 22) rotate(18)" stroke="#9AA0A6" stroke-width="3" fill="none" stroke-linecap="round"><path d="M14 70V34"/><path d="M14 34c-6-8-14-12-22-26 9 2 16 8 20 18M14 34c6-8 12-14 16-28-8 4-13 10-15 20" stroke="#8FA88A"/><path d="M8 76h12" stroke="#B5BAC0"/></g>`;
  if (r === 1) m = `<g fill="none" stroke="#7E9BBB" stroke-width="5" opacity=".9"><circle cx="${x0 + 34}" cy="60" r="34"/><circle cx="${x0 + 34}" cy="60" r="9"/></g><g stroke="#ffffff" opacity=".05" stroke-width="10">${[0, 1, 2, 3, 4].map((k) => `<path d="M${120 + k * 50} 130L${190 + k * 50} -10"/>`).join('')}</g>`;
  if (r === 2) m = `<g stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".92"><path d="M${x0} 30l58 58M${x0 + 58} 30l-58 58"/></g><g fill="#fff">${[[x0 - 4, 26], [x0 + 54, 84], [x0 + 54, 26], [x0 - 4, 84]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="12" rx="3" transform="rotate(45 ${x + 6} ${y + 6})"/>`).join('')}</g><path d="M${x0 - 30} 8v58M${x0 - 30} 10l34 10-34 12z" fill="#FFD9DC" stroke="#FFD9DC" stroke-width="2" stroke-linejoin="round" opacity=".85"/>`;
  if (r === 3) m = `<g fill="${gold}" opacity="${dark ? 0.9 : 1}">${Array.from({ length: 9 }, (_, k) => { const t = Math.PI * (0.62 + k * 0.1); return `<ellipse cx="${x0 + 34 + Math.cos(t) * 38}" cy="${62 + Math.sin(t) * 38}" rx="5" ry="10" transform="rotate(${(t * 180) / Math.PI + 90} ${x0 + 34 + Math.cos(t) * 38} ${62 + Math.sin(t) * 38})"/><ellipse cx="${x0 + 34 - Math.cos(t) * 38}" cy="${62 + Math.sin(t) * 38}" rx="5" ry="10" transform="rotate(${-(t * 180) / Math.PI - 90} ${x0 + 34 - Math.cos(t) * 38} ${62 + Math.sin(t) * 38})"/>`; }).join('')}</g><text x="${x0 + 34}" y="70" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="22" fill="${gold}">${lv}</text>${dark ? `<g stroke="${red}" stroke-width="1.6" fill="none" opacity=".7"><path d="M236 120l10-24 10 6 8-22M330 0l-8 22 10 10-12 20"/></g>` : ''}`;
  if (r === 4) m = `<g opacity=".25" stroke="#C9CED6" stroke-width="2">${Array.from({ length: 12 }, (_, k) => `<path d="M${x0 + 34} 62L${x0 + 34 + Math.cos(k * 0.52) * 140} ${62 + Math.sin(k * 0.52) * 140}"/>`).join('')}</g>${lv >= 70 ? `<circle cx="${x0 + 10}" cy="90" r="60" fill="#6B2FA0" opacity=".35" filter="url(#bl)"/><g fill="none" stroke="#8A8F98" stroke-width="3" opacity=".7">${[0, 1, 2, 3, 4, 5].map((k) => `<ellipse cx="${200 + k * 14}" cy="${14 + k * 4}" rx="8" ry="4" transform="rotate(${k % 2 ? 90 : 0} ${200 + k * 14} ${14 + k * 4})"/>`).join('')}</g>` : ''}<g transform="translate(${x0 - 6} 6) scale(4.2)" fill="none" stroke="#E6E9EE" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${SY.pose}</g>`;
  if (r === 5) m = `<circle cx="${x0 + 34}" cy="58" r="64" fill="${red}" opacity="${lv >= 90 ? 0.4 : 0.25}" filter="url(#bl)" class="${lv >= 90 ? 'pulse' : ''}"/>${lv >= 85 ? `<g fill="${red}" opacity=".55">${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${232 + k * 20} 96c-6-10 2-16 4-26 3 8 9 14 4 26z"/>`).join('')}</g>` : ''}<g stroke="#D9D9D9" stroke-width="5" stroke-linecap="round"><path d="M${x0 - 4} 104l76-76M${x0 + 72} 104l-76-76"/></g><g transform="translate(${x0 + 2} 14) scale(2.7)" fill="#0B0B0B" stroke="#F2F2F2" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${P.skull}</g>${lv >= 100 ? `<g transform="translate(${x0 + 14} -2) scale(1.7)"><path d="M2 14 1 3l6 5 5-7 5 7 6-5-1 11z" fill="#9FE4FF" stroke="#fff" stroke-width=".8"/></g>` : ''}`;
  const frame = st >= 2 || lv >= 100 ? `<rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="12" fill="none" stroke="${lv >= 100 ? gold : r >= 3 ? gold : '#ffffff'}" stroke-opacity="${lv >= 100 ? 0.9 : 0.35}" stroke-width="${lv >= 100 ? 2.5 : 1.5}"/>` : '';
  const glow = st >= 3 ? `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#gl)"/>` : '';
  return `<svg class="bsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="bg${r}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BG[0]}"/><stop offset="1" stop-color="${BG[1]}"/></linearGradient><radialGradient id="gl" cx=".8" cy=".5" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><filter id="bl"><feGaussianBlur stdDeviation="14"/></filter></defs><rect width="${W}" height="${H}" rx="16" fill="url(#bg${r})"/>${glow}${m}${frame}</svg>`;
}
function vcard(L, opts = {}) {
  const T = trophies(S), b = (S.look?.badges || []).map((id) => T.find((t) => t.id === id && t.date)).filter(Boolean);
  return `<button class="vcard r${L.rank}${L.lv >= 50 ? ' dark' : ''}" data-a="sheet" data-v="ep" aria-label="Level ${L.lv}, ${esc(L.name)}. Antippen für Erklärung">${bannerSVG(L)}<span class="bt"><span class="bn">${esc(S.profile.name || 'Du')}</span><span class="br">${esc(L.name)}, Level ${L.lv}</span>${b.length ? `<span class="bb">${b.map((t) => medal(t, 28)).join('')}</span>` : ''}</span>${opts.noBar ? '' : `<span class="bep"><i><b style="width:${Math.round(L.pct * 100)}%"></b></i><span>${L.lv < LV_MAX ? `${fmt(L.ep - epFor(L.lv))} von ${fmt(epFor(L.lv + 1) - epFor(L.lv))} EP` : 'Ganz oben'}</span></span>`}</button>`;
}
function levelCard() {
  const L = level(S);
  return `<div style="margin-top:12px">${vcard(L)}</div>${L.warn ? `<p class="mu sm warnz" style="margin-top:8px">Abstiegszone: noch ${pl(L.warn, 'Tag', 'Tage')}, dann gehen jede Woche ${EP.decay} EP weg.</p>` : L.losing ? `<p class="sm dnc" style="margin-top:8px">Länger nicht trainiert: ${fmt(L.losing)} EP weg. Ein Training stoppt das.</p>` : ''}`;
}
// Aussehen: Rahmen und Abzeichen selbst wählen
function lookCard() {
  const L = level(S), T = trophies(S), got = T.filter((t) => t.date).sort((p, q) => (q.stufe || 0) - (p.stufe || 0) || (p.date < q.date ? 1 : -1)), sel = S.look?.badges || [], fr = S.look?.frame || 'schlicht';
  return `<div class="pn"><h3>Aussehen</h3><p class="mu sm" style="margin-top:2px">Rahmen und Abzeichen schaltest du mit Level und Trophäen frei. Tipp an, was du zeigen willst.</p>
    <div class="lab" style="margin-top:12px">Rahmen</div><div class="frames">${FRAMES.map(([id, n, ok, how]) => { const on = ok(L, T); return `<button class="frm" data-a="setFrame" data-id="${id}" ${on ? '' : 'disabled'} aria-pressed="${fr === id}"><span class="ava fr-${id}">${avatar()}</span><span class="xs">${n}</span>${on ? '' : `<span class="xs mu">${how}</span>`}</button>`; }).join('')}</div>
    <div class="lab">Abzeichen, bis zu drei</div>${got.length ? `<div class="badges">${got.slice(0, 30).map((t) => `<button class="bdg" data-a="setBadge" data-id="${t.id}" aria-pressed="${sel.includes(t.id)}" aria-label="${esc(t.name)}">${medal(t, 40)}<span class="xs">${esc(t.name)}</span></button>`).join('')}</div>` : '<p class="mu sm">Hol dir deine erste Trophäe, dann kannst du sie hier zeigen.</p>'}</div>`;
}
// Kalender: je kräftiger das Rot, desto mehr Gewicht wurde an dem Tag bewegt
function calendar(p) {
  const m = ui.cal || (p.to > today() ? today() : p.to).slice(0, 7), first = m + '-01', n = +period('month', 0, first).to.slice(8), lead = (day(first).getDay() + 6) % 7, by = {};
  S.sessions.forEach((x) => (by[x.date] ??= []).push(x));
  const vol = (l) => l.reduce((a, x) => a + volume(S, x), 0), max = Math.max(...Object.values(by).map(vol), 1), next = m < today().slice(0, 7);
  const cells = Array.from({ length: n }, (_, i) => { const d = `${m}-${pad(i + 1)}`, l = by[d], str = l?.some(isStrength), v = l ? vol(l) / max : 0, sick = pausedIn(S, d, d) && d <= today(), car = l?.some((x) => x.cardio.length);
    return `<button data-a="calDay" data-v="${d}" ${d > today() ? 'disabled' : ''} class="${str ? 'on' : ''} ${sick && !str ? 'ice' : ''} ${d === today() ? 'now' : ''}" ${str ? `style="background:${HIT[v > 0.66 ? 3 : v > 0.33 ? 2 : 1]}"` : ''} aria-label="${dLong(d)}${str ? ', trainiert' : ''}${car ? ', Cardio' : ''}">${i + 1}${car ? '<i></i>' : ''}</button>`; }).join('');
  return `<div class="pn"><div class="row between"><button class="back" data-a="calM" data-n="-1" aria-label="Monat davor">${ic('back')}</button><h3>${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}</h3><button class="back" style="margin:0 -14px 0 0;${next ? '' : 'opacity:.25'}" data-a="calM" data-n="1" data-m="${m}" ${next ? '' : 'disabled'} aria-label="Monat danach">${ic('next')}</button></div><div class="cal" data-m="${m}">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((x) => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(lead)}${cells}</div><p class="mu xs" style="margin-top:8px">Je kräftiger das Rot, desto mehr Gewicht. Der Punkt steht für Cardio.</p></div>`;
}
// Karte mit den gemessenen Pausen, Verlauf über die letzten Wochen oder Monate
function restCard(s, prev, kind, off) {
  const avg = (l) => mean(l.map((x) => x.sec)), m = (v) => (v ? mmss(Math.round(v)) : '–'), hv = s.rests.filter((x) => x.heavy), is = s.rests.filter((x) => !x.heavy), a = avg(s.rests), b = avg(prev.rests), d = b ? Math.round(a - b) : 0;
  const n = kind === 'week' ? 8 : 6, k2 = kind === 'year' ? 'month' : kind, pts = Array.from({ length: n }, (_, i) => { const p = period(k2, (kind === 'year' ? 0 : off) - (n - 1) + i); return { date: p.from, v: avg(stats(S, p).rests) }; }).filter((x) => x.v);
  return `<div class="pn"><div class="row between"><h3>Pausen</h3><button class="link" style="color:var(--mu)" data-a="sheet" data-v="pausen">Warum?</button></div><div class="row" style="margin-top:6px;gap:20px"><div><b style="font-size:22px;line-height:27px">${m(a)}</b><div class="mu xs">im Schnitt</div></div><div><b class="b">${m(avg(hv))}</b><div class="mu xs">schwere Übungen</div></div><div><b class="b">${m(avg(is))}</b><div class="mu xs">kleine Übungen</div></div></div>${b && Math.abs(d) >= 5 ? `<div class="sm mu" style="margin-top:6px">${Math.abs(d)} Sekunden ${d < 0 ? 'kürzer' : 'länger'} als davor</div>` : ''}<p style="margin-top:8px">${esc(Coach.restVerdict(s.rests))}</p>${pts.length > 1 ? '<div style="height:12px"></div>' + chart('rest', (k) => line(pts, (v) => mmss(Math.round(v)), k)) : ''}${restRows(s)}</div>`;
}
// Pause pro Übung (nur mit mindestens zwei Pausen) und Wechsel zwischen Übungen
function restRows(s) {
  const by = {}; s.rests.forEach((x) => (by[x.ex] ??= []).push(x.sec)); const l = Object.entries(by).filter((q) => q[1].length >= 2).map(([id, q]) => [getEx(S, id).name, mean(q)]).sort((p, q) => q[1] - p[1]).slice(0, 8), mx = Math.max(...l.map((q) => q[1]), 1);
  const sw = switches(S, s.list.filter(isStrength)), ex = s.rests.filter((x) => x.exact).length;
  return `${l.length ? `<h3 style="margin-top:16px">Pro Übung</h3><div style="margin-top:6px">${l.map(([n, v]) => `<div class="mb wide"><span>${esc(n)}</span><i><b style="width:${(v / mx) * 100}%"></b></i><span class="r b">${mmss(Math.round(v))}</span></div>`).join('')}</div>` : ''}${sw.length ? `<div class="row between" style="margin-top:12px"><span class="mu">Wechsel zur nächsten Übung</span><b class="b">${mmss(Math.round(mean(sw.map((x) => x.sec))))}</b></div>` : ''}<p class="mu xs" style="margin-top:8px">${ex ? `${ex} von ${s.rests.length} Pausen genau mit „Los“ gemessen, der Rest geschätzt.` : 'Geschätzt. Genau wird es, wenn du vor jedem Satz auf „Los“ tippst.'}</p>`;
}
const v_limit = () => ui.limit || 40;
// Vorschläge vom Trainer: jeder Plan mit seinen Tagen, Muskeln und auf Wunsch allen Übungen
const tplDay = (k) => ({ items: D[k][1].map(([ex, sets, reps]) => ({ ex, sets, reps })) });
const tplCards = (n) => `<div class="seg on-bg" style="margin-top:12px" role="group" aria-label="Trainings pro Woche">${[2, 3, 4, 5].map((k) => `<button data-a="tplN" data-n="${k}" ${press(n === k)}>${k}×</button>`).join('')}</div>${TEMPLATES[n].map((t, i) => { const open = ui.tplOpen === `${n}-${i}`; return `<div class="pn tpl"><h3>${t.name}</h3><div class="mu sm" style="margin-top:2px">${t.why}</div><div class="tdays ${t.days.length === 5 ? 'five' : ''}">${t.days.map((d) => `<div>${fig(dayCol(tplDay(d)), 84)}<span>${D[d][0]}</span></div>`).join('')}</div>${open ? t.days.map((d) => `<div style="margin-top:12px"><b class="b">${D[d][0]}</b>${D[d][1].map(([ex, s, r]) => `<div class="row between sm mu" style="line-height:24px"><span>${LIB[ex].name}</span><span>${s} × ${r}</span></div>`).join('')}</div>`).join('') : ''}<div class="btns"><button class="btn out" style="height:46px;font-size:16px" data-a="tplOpen" data-v="${n}-${i}" aria-expanded="${open}">${open ? 'Zuklappen' : 'Ansehen'}</button><button class="btn pri" style="height:46px;font-size:16px" data-a="tpl" data-n="${n}" data-k="${i}">Nehmen</button></div></div>`; }).join('')}`;

// Eine einzige Hinweiszeile auf der Startseite, das Wichtigste zuerst
function recapDue() {
  const t = today(), sun = day(t).getDay() === 0, has = (p) => S.sessions.some((x) => x.date >= p.from && x.date <= p.to);
  const c = [['year', t.slice(5) === '12-31' ? 0 : t.slice(5) <= '01-31' ? -1 : null], ['month', addDays(t, 1).slice(8) === '01' ? 0 : t.slice(8) <= '07' ? -1 : null], ['week', sun ? 0 : -1]];
  for (const [k, o] of c) { if (o === null) continue; const p = period(k, o); if (!S.seen[k + p.from] && has(p)) return { k, o, p }; }
  return null;
}
function strip() {
  const r = recapDue(), item = (a, icon, t, extra = '') => `<button class="strip" data-a="${a}" ${extra}>${icon}<span class="grow b" style="font-size:15px">${t}</span>${ic('next', 20)}</button>`;
  if (r) return item('recap', ic('whistle', 22), { week: 'Dein Wochenfazit ist da', month: 'Dein Monatsfazit ist da', year: 'Dein Jahresrückblick ist da' }[r.k], `data-k="${r.k}" data-o="${r.o}"`);
  if (S.sessions.length >= 3 && !PREVIEW && (!S.lastBackup || daysBetween(S.lastBackup.slice(0, 10), today()) >= 14)) return item('go', ic('save', 22), 'Sichere deine Daten', 'data-v="profil"');
  const lw = S.weights.map((w) => w.date).sort().pop(); if (lw && daysBetween(lw, today()) >= 7) return item('sheet', ic('graph', 22), 'Trag dein Körpergewicht ein', 'data-v="gewicht"');
  return '';
}

// ---------- Training
const W = () => (ui.edit ? ui.edit.s : S.active);
const groups = (s) => { const g = []; s.entries.forEach((e, i) => { if (i && s.entries[i - 1].ss) g[g.length - 1].push(i); else g.push([i]); }); return g; };
const clock = () => { if (!S.active) return ''; const t = Math.max(0, Math.floor((+NOW() - S.active.start) / 1000)), h = Math.floor(t / 3600); return `${h ? h + ':' : ''}${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`; };
const mmss = (s) => `${Math.floor(s / 60)}:${pad(s % 60)}`;
function suggest(s, e, i) {
  const x = e.sets[i], t = target(S, e.ex, e.reps, e.n, s), ex = getEx(S, e.ex);
  if (x.warm) return { w: t.top?.w ? Math.max(ex.inc, Math.round((t.top.w * 0.5) / ex.inc) * ex.inc) : ex.eq === 'kg' ? 0 : null, r: 10 };
  const before = e.sets.slice(0, i).filter((q) => !q.warm && q.done).pop();
  if (before) return { w: before.w, r: before.r };
  const b = bestSet(S, e.ex);
  if (b) return { w: b.w, r: b.r };
  return { w: t.sets[0]?.w ?? (ex.eq === 'kg' ? 0 : null), r: e.reps };
}
function group(s, g, gi) {
  const open = ui.openGroup === gi, es = g.map((i) => s.entries[i]);
  return `<section class="ex ${open ? 'open' : ''} ${es.every((e) => entryDone(e)) ? 'full' : ''}" data-g="${gi}">${g.length > 1 ? `<div class="row mu xs" style="gap:6px;padding-top:6px">${ic('chain', 16)}Supersatz, im Wechsel</div>` : ''}${g.map((i) => entry(s, i, open, gi)).join(open && g.length > 1 ? '<div style="height:12px"></div>' : '')}</section>`;
}
function entry(s, i, open, gi) {
  const e = s.entries[i], ex = getEx(S, e.ex), done = e.sets.filter((x) => x.done).length, photo = Store.photos['ex_' + e.ex], note = S.meta[e.ex]?.note;
  const skip = e.opt && !done, goalN = Math.max(e.n || 1, 1), work = e.sets.filter((x) => x.done && !x.warm).length, bar = e.pain ? 'Abgebrochen' : skip ? 'optional' : work >= goalN && e.sets.every((x) => x.done) ? ic('check', 22, 3) : `${work} von ${goalN}`;
  const hd = `<button class="li" data-sw="t:${i}" data-a="open" data-g="${gi}" aria-expanded="${open}">${photo ? `<img class="mini" src="${photo}" alt="">` : mini(ex).replace('class="mini"', 'class="mini" style="background:var(--bg)"')}<span class="grow n">${esc(ex.name)}</span>${!ui.edit && !done ? `<span class="swapic${ui.alt === i ? ' on' : ''}" data-a="alt" data-e="${i}" data-g="${gi}" role="button" aria-label="Ähnliche Übungen für ${esc(ex.name)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13M14 4.500L17.500 8 14 11.500M20 16H7M10 12.500L6.500 16 10 19.500"/></svg></span>` : ''}<span class="bar">${bar}</span></button>`;
  if (!open) return hd;
  const optRow = skip && !ui.edit ? `<div class="row between" style="margin:2px 0 6px;gap:8px"><span class="mu sm">Optional</span><button class="link b" style="white-space:nowrap" data-a="eDel" data-e="${i}">Heute weglassen</button></div>` : '';
  const t = target(S, e.ex, e.reps, e.n, s), last = t.lastSets, nxt = ui.edit ? -1 : e.sets.findIndex((x) => !x.done); let k = 0;
  const goal = t.mode === 'first' ? `Erstes Mal. Setz die Marke: ${e.n} × ${e.reps}${ex.zeit ? ' Sekunden' : ''}.` : t.mode === 'back' ? 'Nach der Pause: gleiches Gewicht, sauber.' : t.mode === 'up' ? `Heute mehr: ${exTxt(t.top, ex)}` : t.top.w ? `${fmt(t.top.w)} kg halten, mehr Wiederholungen` : `Heute mehr: ${exTxt(t.top, ex)}`;
  const alts = !ui.edit && !done && ui.alt === i ? similar(S, e.ex, s.entries.map((q) => q.ex)) : null;
  const altBox = ui.edit || done ? '' : `${alts ? `<div class="mu sm b" style="margin:2px 0 0">Ausweichen auf ein anderes Gerät, nur heute</div>` : ''}${alts ? `<div class="alts">${alts.map((x, k) => `<div class="alt"><span class="altno">${k + 1}</span>${mini(x)}<span class="grow"><span class="n" style="display:block">${esc(x.name)}</span><span class="mu xs">${EQUIP[x.eq]}</span></span><button class="link b" data-a="swap" data-e="${i}" data-id="${esc(x.id)}">Tauschen</button></div>`).join('')}</div>` : ''}`;
  return `${hd}${optRow}${altBox}${photo ? `<img class="shot" style="margin:6px 0 8px" src="${photo}" alt="Foto vom Gerät">` : ''}${ui.edit ? '' : `<div class="b" style="font-size:15px">${goal}</div>${stuckNow(e.ex) ? tipChip(e.ex, stuckNow(e.ex)) : ''}`}${note ? `<div class="mu sm" style="margin-top:2px">${esc(note)}</div>` : ''}
    ${warmTip(s, e, i, ex)}
    ${e.pain ? '<p class="mu sm" style="margin-top:8px">Wegen Schmerzen abgebrochen. Richtig so. Bleibt es, lass es ansehen.</p>' : `<div class="sets"><span class="h">Satz</span><span class="h">Letztes Mal</span><span class="h" style="text-align:center">${ex.perSide ? (ex.eq === 'kh' ? 'kg/Hand' : 'kg/Seite') : ex.eq === 'kg' ? '+ kg' : 'kg'}</span><span class="h" style="text-align:center">${ex.zeit ? 'Sek.' : 'Wdh.'}</span><span></span>
    ${e.sets.map((x, j) => { const sg = suggest(s, e, j), l = x.warm ? null : last[k]; if (!x.warm) k++; const id = `${i}-${j}`; return `<button class="no ${x.warm ? 'w' : ''}" data-a="warm" data-e="${i}" data-j="${j}" aria-label="${x.warm ? 'Aufwärmsatz' : 'Satz ' + k}, antippen zum Umschalten">${x.warm ? 'A' : k}</button><span class="mu sm">${x.warm ? 'Aufwärmen' : l ? `${l.w ? fmt(l.w) + ' × ' : ''}${l.r}` : '–'}</span><input type="text" inputmode="decimal" id="w${id}" data-i="w" data-e="${i}" data-j="${j}" class="${x.done ? 'ok' : ''}" aria-label="Gewicht" value="${x.w != null ? fmt(x.w).replace('.', '') : ''}" placeholder="${sg.w != null ? fmt(sg.w).replace('.', '') : ''}"><input type="text" inputmode="numeric" id="r${id}" data-i="r" data-e="${i}" data-j="${j}" class="${x.done ? 'ok' : ''}" aria-label="Wiederholungen" value="${x.r ?? ''}" placeholder="${sg.r ?? ''}">${!x.done && !x.s && !ui.edit ? `<button class="ck los" data-a="los" data-e="${i}" data-j="${j}" aria-label="Satz starten">Los</button>` : `<button class="ck${!x.done && x.s ? ' run' : ''}" data-a="check" data-e="${i}" data-j="${j}" ${press(x.done)} aria-label="${x.done ? 'Satz geschafft, antippen zum Ändern' : 'Satz fertig'}">${ic('check', 24, 3)}</button>`}${j === nxt ? `<div class="pm"><button data-a="pm" data-e="${i}" data-j="${j}" data-n="-1" aria-label="${fmt(ex.inc)} Kilo weniger">− ${fmt(ex.inc)} kg</button><button data-a="pm" data-e="${i}" data-j="${j}" data-n="1" aria-label="${fmt(ex.inc)} Kilo mehr">+ ${fmt(ex.inc)} kg</button><button data-a="pmr" data-e="${i}" data-j="${j}" data-n="-1" aria-label="${ex.zeit ? '5 Sekunden' : 'Eine Wiederholung'} weniger">− ${ex.zeit ? '5 Sek.' : '1 Wdh.'}</button><button data-a="pmr" data-e="${i}" data-j="${j}" data-n="1" aria-label="${ex.zeit ? '5 Sekunden' : 'Eine Wiederholung'} mehr">+ ${ex.zeit ? '5 Sek.' : '1 Wdh.'}</button></div>` : ''}`; }).join('')}</div>`}
    ${e.pain || ui.edit || (e.sets.length && !e.sets[e.sets.length - 1].done) ? '' : `<button class="btn gr addset" data-a="addSet" data-e="${i}">${ic('plus', 18)}Satz ${e.sets.filter((x) => !x.warm).length + 1} dazu${e.sets.filter((x) => !x.warm).length < (e.n || 0) ? `<span class="mu sm" style="font-weight:600">&nbsp;· Plan ${e.n}</span>` : ''}</button>`}
    <div class="row between" style="margin-top:4px;gap:4px">${e.pain ? `<button class="link" data-a="pain" data-e="${i}">Doch weitermachen</button>` : `${e.sets.length && !e.sets[e.sets.length - 1].done ? `<button class="link" data-a="rmSet" data-e="${i}">− Satz</button>` : ''}`}<button class="link" data-a="sheet" data-v="entry" data-e="${i}">Mehr</button></div>`;
}
const redrawTraining = () => { if (cur().v === 'training') render(); };

// ---------- Pausentimer
let rest = null;
function startRest() { rest = { end: Date.now() + S.settings.timerSec * 1000, rang: false }; drawRest(); }
function drawRest() {
  let el = $('#rest'); if (!rest) { el?.remove(); return; }
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left < -20) { rest = null; el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'rest'; el.className = 'rest'; el.innerHTML = `<span></span><button data-a="restX" aria-label="Timer schließen">${ic('x', 20, 3)}</button>`; document.body.append(el); }
  el.firstChild.textContent = left > 0 ? mmss(left) : 'Weiter!'; el.classList.toggle('zero', left <= 0);
  if (left <= 0 && !rest.rang) { rest.rang = true; beep(); }
}
// ---------- Frage nach der Reserve (nur wenn im Profil eingeschaltet)
let ask = null;
function drawAsk() {
  $('#ask')?.remove(); if (!ask || !S.active || cur().v !== 'training') return;
  const el = document.createElement('div'); el.id = 'ask'; el.className = 'ask' + (rest ? ' up' : '');
  el.innerHTML = `<div class="row between"><span><b style="display:block">Wie viele wären noch gegangen?</b><span class="sm">${esc(ask.ex.name)}, Satz ${ask.n}</span></span><button class="x" data-a="askX" aria-label="Überspringen">${ic('x', 20, 3)}</button></div><div class="opts">${[['0', 'Keine'], ['1', '1'], ['2', '2'], ['3', '3 oder mehr']].map(([n, t]) => `<button data-a="rir" data-n="${n}">${t}</button>`).join('')}</div>`;
  document.body.append(el);
}
let actx; const beep = () => { try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); [0, 0.22].forEach((t) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.15, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + t + 0.18); o.connect(g).connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.2); }); } catch {} };
setInterval(() => { const c = $('#clock'); if (c && S.active) c.textContent = clock(); if (rest) drawRest(); }, 500);

// ---------- Einblendungen
// ---------- Tipp bei Stillstand
const entryDone = (e) => e.pain || (e.sets.length && e.sets.every((x) => x.done) && e.sets.filter((x) => x.done && !x.warm).length >= Math.max(e.n || 1, 1));
const fullEntry = (e) => e.sets.some((x) => x.done && !x.warm) && !e.sets.some((x) => !x.done && !x.warm);
const stuckNow = (id) => { const p = plateau(S, id, S.active?.entries.some((e) => e.ex === id && fullEntry(e)) ? S.active : null); return p.n >= STUCK ? p : null; };
const tipChip = (id, p) => `<button class="tip" data-a="sheet" data-v="tipp" data-id="${esc(id)}">${ic('whistle', 20)}<span class="grow">${p.n} Mal ohne Steigerung</span><b>Tipp</b></button>`;
let bt; function banner(f) { if (!f) return; clearTimeout(bt); $('#pop').innerHTML = `<div class="banner ${f.tone} ${f.lvl ? 'l' + f.lvl : ''}" ${f.tip ? `data-a="sheet" data-v="tipp" data-id="${esc(f.tip)}"` : 'data-a="popX"'} role="status">${ic('whistle', 30)}<div class="grow"><div class="b sm">${esc(f.head)}</div><div class="t">${esc(f.text)}</div></div></div>`; bt = setTimeout(() => ($('#pop').innerHTML = ''), f.tone === 'ok' ? 2200 : f.tip ? 9000 : 5200); }
let tt; function toast(t) { clearTimeout(tt); $('#pop').innerHTML = `<div class="toast" role="status">${esc(t)}</div>`; tt = setTimeout(() => ($('#pop').innerHTML = ''), 3600); }

// ---------- Neue Trophäe: groß im Bild, eine nach der anderen, die beste zuletzt
const earned = () => new Set(trophies(S).filter((t) => t.date).map((t) => t.id));
function reveal(before) { const n = trophies(S).filter((t) => t.date && !before.has(t.id)).sort((a, b) => (a.stufe || 2.5) - (b.stufe || 2.5) || a.sterne - b.sterne); if (n.length) { ui.reveal = { list: n.slice(-6), i: 0 }; drawReveal(); } }
function drawReveal() {
  const r = ui.reveal, el = $('#reveal'); if (!r || r.i >= r.list.length) { ui.reveal = null; el.innerHTML = ''; document.body.classList.toggle('lock', !!ui.sheet); return; }
  const t = r.list[r.i], more = r.list.length - r.i - 1; document.body.classList.add('lock');
  el.innerHTML = `<div class="reveal t${t.ultra ? 0 : t.stufe}" role="dialog" aria-modal="true" aria-label="Neue Trophäe"><div class="rays" aria-hidden="true"></div><div class="pop">${medal(t, 210)}</div><div class="txts"><p class="b">${t.stufe ? `${tierName(t)}-Trophäe, ${RARE[t.sterne]}` : 'Eigenes Ziel erreicht'}</p><h1 style="margin-top:6px;overflow-wrap:anywhere">${esc(t.name)}</h1><p class="mu" style="margin-top:6px">${esc(t.desc)}</p><p class="row" style="margin-top:18px;justify-content:center;gap:8px">${ic('whistle', 20)}<span>${esc(Coach.trophy(t))}</span></p></div><button class="btn pri" data-a="revealNext">${more ? `Weiter, noch ${more}` : 'Weiter'}</button></div>`;
}

// ---------- Blätter von unten
const stepper = (a, v, l) => `<div class="row between" style="margin-top:12px"><span class="b">${l}</span><div class="step"><button data-a="${a}" data-n="-1" aria-label="${l} weniger">−</button><b>${v}</b><button data-a="${a}" data-n="1" aria-label="${l} mehr">+</button></div></div>`;
const curDay = () => plan(S)?.days.find((d) => d.id === ui.dayId);
const exSelect = (sel) => `<select id="gex" aria-label="Übung">${usedEx(S).filter((id) => LIB[id] || S.custom[id]).sort((a, b) => getEx(S, a).name.localeCompare(getEx(S, b).name, 'de')).map((id) => `<option value="${esc(id)}" ${id === sel ? 'selected' : ''}>${esc(getEx(S, id).name)}</option>`).join('')}</select>`;
const cardioForm = (c, btn) => `<div class="chips">${[...new Set([...CARDIO, c.type])].map((t) => `<button data-a="ctype" data-v="${esc(t)}" ${press(t === c.type)}>${esc(t)}</button>`).join('')}</div><div class="row"><div class="grow"><label for="cmin">Minuten</label><input id="cmin" type="text" inputmode="numeric" value="${c.min ?? ''}" placeholder="20"></div>${c.noKm ? '' : `<div class="grow"><label for="ckm">Kilometer</label><input id="ckm" type="text" inputmode="decimal" value="${c.km != null ? fmt(c.km) : ''}" placeholder="wenn du magst"></div>`}</div><button class="btn pri" style="margin-top:16px" data-a="${btn}">Eintragen</button>`;
const sheets = {
  krank: () => `<h2>Krank oder Schmerzen?</h2><p class="mu" style="margin-top:6px">Dann gibt es keine Diskussion: Pause. Deine Flamme friert ein und geht nicht aus.</p><button class="btn ice" style="margin-top:16px" data-a="pause" data-v="krank">Ich bin krank</button><button class="btn ice" style="margin-top:8px" data-a="pause" data-v="schmerzen">Ich habe Schmerzen</button><p class="mu sm" style="margin-top:12px">Starke Schmerzen, oder sie bleiben? Dann geh zum Arzt.</p><button class="txt" data-a="close">Doch nicht, ich trainiere</button>`,
  tage: () => `<h2>Was machst du heute?</h2><div style="margin-top:8px">${plan(S).days.map((d) => `<button class="li" data-a="setDay" data-id="${d.id}">${fig(dayCol(d), 52)}<span class="grow n">${esc(d.name)}</span>${d === nextDay(S) ? ic('check', 22, 3) : ''}</button>`).join('')}<button class="li" data-a="free">${ic('plus')}<span class="grow n">Freies Training ohne Plan</span></button></div>`,
  plaene: () => `<h2>Deine Pläne</h2><div style="margin-top:8px">${S.plans.map((p) => `<button class="li" data-a="usePlan" data-id="${p.id}"><span class="grow"><span class="n" style="display:block">${esc(p.name)}</span><span class="mu xs">${pl(p.days.length, 'Tag', 'Tage')}</span></span>${p.id === S.planId ? ic('check', 22, 3) : ''}</button>`).join('')}</div><label for="planname">Name des aktuellen Plans</label><input id="planname" type="text" autocomplete="off" value="${esc(plan(S)?.name)}" data-i="planname">${plan(S)?.days.length ? stepper('perWeek', goalNow(S), 'Trainings pro Woche') : ''}<button class="btn gr" style="margin-top:14px" data-a="sheet" data-v="vorlagen">Vorschläge vom Trainer</button><button class="btn gr" style="margin-top:8px" data-a="ownPlan">Eigenen Plan bauen</button>${S.plans.length > 1 ? '<button class="txt danger" style="margin-top:4px" data-a="delPlan">Aktuellen Plan löschen</button>' : ''}`,
  vorlagen: () => `<h2>Vorschläge vom Trainer</h2><p class="mu" style="margin-top:4px">Wie oft willst du pro Woche trainieren?</p>${tplCards(ui.obDays)}<p class="mu sm" style="margin-top:12px">Dein jetziger Plan bleibt gespeichert.</p>`,
  tag: () => { const p = plan(S), d = curDay(), i = p.days.indexOf(d); return `<h2>Tag bearbeiten</h2><label for="dayname">Name</label><input id="dayname" type="text" autocomplete="off" value="${esc(d.name)}" data-i="dayname"><div class="btns"><button class="btn gr" data-a="moveDay" data-n="-1" ${i ? '' : 'disabled style="opacity:.4"'}>Nach vorne</button><button class="btn gr" data-a="moveDay" data-n="1" ${i < p.days.length - 1 ? '' : 'disabled style="opacity:.4"'}>Nach hinten</button></div><button class="txt danger" style="margin-top:8px" data-a="delDay">Tag löschen</button><button class="btn pri" style="margin-top:8px" data-a="close">Fertig</button>`; },
  item: () => { const d = curDay(), k = +ui.sheet.k, i = d.items[k]; if (!i) return ''; const nx = d.items[k + 1]; return `<h2 style="overflow-wrap:anywhere">${esc(getEx(S, i.ex).name)}</h2>${stepper('iSets', i.sets, 'Sätze')}${stepper('iReps', i.reps, getEx(S, i.ex).zeit ? 'Sekunden' : 'Wiederholungen')}${nx ? `<button class="row between" style="width:100%;min-height:52px;margin-top:12px" role="switch" aria-checked="${!!i.ss}" data-a="iSS"><span class="grow"><span class="b" style="display:block">Supersatz</span><span class="mu sm">Im Wechsel mit ${esc(getEx(S, nx.ex).name)}</span></span><span class="sw"></span></button>` : ''}<button class="row between" style="width:100%;min-height:52px;margin-top:4px" role="switch" aria-checked="${!!i.opt}" data-a="iOpt"><span class="grow"><span class="b" style="display:block">Optional</span><span class="mu sm">Im Training mit einem Tipp weglassen, ohne Ärger vom Trainer</span></span><span class="sw"></span></button><div class="btns"><button class="btn gr" data-a="iMove" data-n="-1" ${k ? '' : 'disabled style="opacity:.4"'}>Nach oben</button><button class="btn gr" data-a="iMove" data-n="1" ${nx ? '' : 'disabled style="opacity:.4"'}>Nach unten</button></div><button class="btn gr" style="margin-top:8px" data-a="go" data-v="uebung" data-id="${esc(i.ex)}">Verlauf und Notiz</button><button class="txt danger" style="margin-top:6px" data-a="iDel">Aus dem Tag nehmen</button><button class="btn pri" style="margin-top:4px" data-a="close">Fertig</button>`; },
  tagcardio: () => { const d = curDay(); ui.sheet.c ??= { type: d.cardio?.type || CARDIO[0], min: d.cardio?.min ?? 20, noKm: true }; return `<h2 style="margin-bottom:14px">Cardio für ${esc(d.name)}</h2>${cardioForm(ui.sheet.c, 'dayCardio')}${d.cardio ? '<button class="txt danger" data-a="dayCardioX">Cardio entfernen</button>' : ''}`; },
  cardio: () => { ui.sheet.c ??= { type: S.lastCardio || CARDIO[0], min: null, km: null }; return `<h2 style="margin-bottom:14px">Cardio heute</h2>${cardioForm(ui.sheet.c, 'soloCardio')}`; },
  cardioin: () => { const c = W().cardio[ui.sheet.k]; ui.sheet.c ??= { type: c?.type || S.lastCardio || CARDIO[0], min: c?.min ?? null, km: c?.km ?? null }; return `<h2 style="margin-bottom:14px">Cardio</h2>${cardioForm(ui.sheet.c, 'sessCardio')}${c ? '<button class="txt danger" data-a="sessCardioX">Entfernen</button>' : ''}`; },
  entry: () => { const i = +ui.sheet.e, s = W(), e = s.entries[i]; if (!e) return ''; return `<h2 style="overflow-wrap:anywhere">${esc(getEx(S, e.ex).name)}</h2>${HOW[e.ex] ? `<p class="mu" style="margin-top:6px">${esc(HOW[e.ex])}</p>` : ''}<button class="btn gr" style="margin-top:14px" data-a="warmSet" data-e="${i}">Aufwärmsatz davor</button><button class="btn gr" style="margin-top:8px" data-a="go" data-v="uebung" data-id="${esc(e.ex)}">Verlauf, Notiz und Foto</button>${s.entries[i + 1] ? `<button class="btn gr" style="margin-top:8px" data-a="eSS" data-e="${i}">${e.ss ? 'Supersatz lösen' : 'Supersatz mit der nächsten'}</button>` : ''}<button class="btn gr" style="margin-top:8px" data-a="eLater" data-e="${i}" ${s.entries[i + 1] ? '' : 'disabled hidden'}>Später machen</button><button class="btn ice" style="margin-top:8px" data-a="pain" data-e="${i}">${e.pain ? 'Doch weitermachen' : 'Schmerzen, Übung abbrechen'}</button><button class="txt danger" style="margin-top:6px" data-a="eDel" data-e="${i}">Übung entfernen</button>`; },
  ende: () => { const n = S.active.entries.reduce((a, e) => a + (e.pain || (e.opt && !e.sets.some((x) => x.done)) ? 0 : e.sets.filter((x) => !x.done && !x.warm).length), 0); return `<h2>Noch ${pl(n, 'Satz', 'Sätze')} offen</h2><p class="mu" style="margin-top:6px">Der Trainer sieht das. Wirklich schon fertig?</p><button class="btn pri" style="margin-top:16px" data-a="close">Ich mache weiter</button><button class="btn gr" style="margin-top:8px" data-a="finishNow">Training beenden</button>`; },
  verwerfen: () => `<h2>Training verwerfen?</h2><p class="mu" style="margin-top:6px">Alles, was du heute eingetragen hast, ist dann weg.</p><button class="btn pri" style="margin-top:16px" data-a="discard">Verwerfen</button><button class="txt" data-a="close">Behalten</button>`,
  ziel: () => `<h2>Eigenes Ziel</h2><label for="gex">Übung</label>${exSelect(ui.sheet.ex)}<div class="row"><div class="grow"><label for="gw">Gewicht in kg</label><input id="gw" type="text" inputmode="decimal" placeholder="35"></div><div class="grow"><label for="gr">Wiederholungen</label><input id="gr" type="text" inputmode="numeric" placeholder="8"></div></div><p class="mu sm" style="margin-top:8px">Bei Kurzhanteln das Gewicht pro Hand. Ohne Zusatzgewicht lass das Feld leer.</p><button class="btn pri" style="margin-top:14px" data-a="addGoal">Ziel setzen</button>`,
  muskeln: () => {
    const q = ui.sheet, x = q.id && getEx(S, q.id), dy = !x && q.d !== '7' && plan(S)?.days.find((k) => k.id === q.d); let h;
    if (x) h = hits([x]); else if (dy) h = hits(dy.items.map((i) => getEx(S, i.ex))); else { const m = muscleSets(S, S.sessions.filter((k) => k.date > addDays(today(), -7) && k.date <= today()), true); h = Object.fromEntries(Object.entries(m).filter((e) => e[1] > 0).map(([k, v]) => [k, v >= 6 ? 3 : v >= 2 ? 2 : 1])); }
    return `<h2 style="overflow-wrap:anywhere">${esc(x ? x.name : dy ? dy.name : 'Letzte 7 Tage')}</h2><div style="display:flex;justify-content:center;margin:12px 0 8px">${fig(Object.fromEntries(Object.entries(h).map(([m, v]) => [m, HIT[v]])), 330)}</div>${legend(h, true)}<button class="btn gr" style="margin-top:16px" data-a="close">Schließen</button>`;
  },
  tagInfo: () => {
    const d = ui.sheet.d, l = sorted(S).filter((x) => x.date === d);
    if (!l.length) return `<h2>${dLong(d)}</h2><p class="mu" style="margin-top:6px">${pausedIn(S, d, d) ? 'Pause wegen Krankheit oder Schmerzen.' : 'Kein Training.'}</p><button class="btn gr" style="margin-top:16px" data-a="sheet" data-v="nachtrag" data-d="${d}">Training nachtragen</button><button class="txt" data-a="close">Schließen</button>`;
    return `<h2>${dLong(d)}</h2>${l.map((x) => `<div style="margin-top:14px"><div class="row between"><div class="grow"><h3>${esc(x.entries.length ? x.name : 'Cardio')}</h3><div class="mu sm">${[x.minutes ? dur(x.minutes) : '', x.entries.length ? kg(volume(S, x)) + ' bewegt' : ''].filter(Boolean).join(', ')}</div></div>${x.entries.length ? fig(hitCol(x.entries.map((e) => getEx(S, e.ex))), 120) : ''}</div>${x.entries.map((e) => { const ex = getEx(S, e.ex), w = workSets(e); return `<div class="li">${mini(ex)}<span class="grow"><span class="n" style="display:block">${esc(ex.name)}</span><span class="mu xs">${w.map((s) => (s.w ? fmt(s.w) + ' × ' : '') + s.r).join(', ')}</span></span></div>`; }).join('')}${x.cardio.map((c) => `<div class="li"><span class="mini" style="display:flex;align-items:center;justify-content:center;color:#FF3B45;background:var(--bg)">${ic('heart')}</span><span class="grow n">${esc(c.type)}</span><span>${fmt(c.min)} Min.${c.km ? ', ' + fmt(c.km) + ' km' : ''}</span></div>`).join('')}<button class="btn gr" style="margin-top:8px;height:46px" data-a="editS" data-id="${x.id}">Bearbeiten</button></div>`).join('')}<button class="txt" style="margin-top:4px" data-a="close">Schließen</button>`;
  },
  zielart: () => {
    const p = plan(S), g = goalOf(p), ch = planReps(S, p.days, g);
    return `<h2>Ziel des Plans</h2><div style="margin-top:8px">${Object.entries(GOALS).map(([k, [n, d]]) => `<button class="li" data-a="setZiel" data-v="${k}" ${press(k === g)}><span class="grow"><span class="n" style="display:block">${n}</span><span class="mu sm">${d}</span></span>${k === g ? ic('check', 22, 3) : ''}</button>`).join('')}</div>
      <p class="mu sm" style="margin-top:12px">Muskeln wachsen mit leichten und schweren Gewichten. Für die Maximalkraft zählt vor allem schwer. Eintragen kannst du immer, was du willst.</p>
      ${ch.length ? `<h3 style="margin-top:16px">Das würde sich ändern</h3>${ch.map((q) => `<div class="row between" style="min-height:38px;gap:10px"><span class="grow" style="overflow-wrap:anywhere">${esc(getEx(S, q.i.ex).name)} <span class="mu xs">${esc(q.d.name)}</span></span><b class="b" style="flex:none">${q.from} auf ${q.to}</b></div>`).join('')}<button class="btn pri" style="margin-top:12px" data-a="useZiel">Wiederholungen übernehmen</button><button class="btn gr" style="margin-top:8px" data-a="close">Meine behalten</button>` : `<p class="b" style="margin-top:14px">Deine Wiederholungen passen schon.</p><button class="btn gr" style="margin-top:12px" data-a="close">Fertig</button>`}`;
  },
  swDel: () => {
    const { k, n } = ui.sheet, e = k === 't' ? W()?.entries[n] : k === 'h' ? nextDay(S)?.items[n] : curDay()?.items[n]; if (!e) return '';
    const done = k === 't' ? e.sets.filter((x) => x.done && !x.warm).length : 0;
    return `<h2 style="overflow-wrap:anywhere">${esc(getEx(S, e.ex).name)} entfernen?</h2><p class="mu" style="margin-top:6px">${k === 'h' ? 'Nur für heute. Dein Plan bleibt, wie er ist. Unten kannst du sie zurückholen.' : k === 't' ? (done ? `Du hast schon ${pl(done, 'Satz', 'Sätze')} eingetragen. Die sind dann weg.` : 'Nur aus dem Training heute. Dein Plan bleibt, wie er ist.') : `Aus dem Tag „${esc(curDay().name)}“ in deinem Plan.`}</p><button class="btn pri" style="margin-top:16px" data-a="swYes">Entfernen</button><button class="btn gr" style="margin-top:8px" data-a="close">Abbrechen</button>`;
  },
  tipp: () => {
    const id = ui.sheet.id, p = stuckNow(id), ex = getEx(S, id); if (!p) return `<h2>${esc(ex.name)}</h2><p style="margin-top:8px">Du kommst voran. Hier braucht es keinen Tipp.</p><button class="btn gr" style="margin-top:16px" data-a="close">Schließen</button>`;
    const [t, ...more] = Coach.tips(S, id, p);
    return `<h2>${esc(ex.name)}</h2><p class="mu" style="margin-top:4px">${p.n} Trainings in Folge ohne Steigerung. Bestwert: ${exTxt(p.top, ex)}.</p>
      <div class="tipbox"><div class="row" style="gap:10px">${ic('whistle', 26)}<b class="grow" style="font-size:19px">${t.head}</b></div><p style="margin-top:8px">${t.text}</p></div>
      <ul class="src"><li>${t.why}<span>${t.src}</span></li></ul>
      ${more.length ? `<h3 style="margin-top:16px">Hilft das nicht</h3>${more.map((x) => `<details class="more"><summary>${x.head}</summary><p>${x.text}</p><p class="mu sm" style="margin-top:4px">${x.why} ${x.src}.</p></details>`).join('')}` : ''}
      <button class="btn gr" style="margin-top:16px" data-a="close">Alles klar</button>`;
  },
  pausen: () => `<h2>Wie lange Pause?</h2><p style="margin-top:8px"><b class="b">Schwere Übungen</b> wie Bankdrücken, Rudern oder Kreuzheben: 2 bis 5 Minuten.</p><p style="margin-top:6px"><b class="b">Kleine Übungen</b> wie Curls oder Seitheben: etwa 1:30 bis 3 Minuten.</p>
    <h3 style="margin-top:18px">Was die Forschung sagt</h3><ul class="src"><li>Trainierte Männer wurden mit 3 Minuten Pause stärker und bauten mehr Muskeln auf als mit 1 Minute.<span>Schoenfeld und andere, 2016</span></li><li>Beim Kraftzuwachs lagen 3 und 5 Minuten vor 1 Minute.<span>De Salles und andere, 2010</span></li><li>Für den Muskelaufbau lohnt es sich, länger als 60 Sekunden zu warten. Über 90 Sekunden fand die Auswertung kaum noch Unterschiede.<span>Singer und andere, 2024, neun Studien</span></li></ul>
    <p class="mu sm" style="margin-top:12px">Die Grenzen sind Richtwerte, keine Gesetze. Gemessen wird die Zeit zwischen zwei Haken, minus etwa 3 Sekunden pro Wiederholung. Aufwärmsätze und Supersätze zählen nicht.</p><button class="btn gr" style="margin-top:16px" data-a="close">Schließen</button>`,
  dazu: () => { ui.sheet.c ??= { type: S.plusCardio?.type || S.lastCardio || CARDIO[0], min: 20, noKm: true }; return `<h2>Cardio dazu</h2><p class="mu" style="margin:4px 0 14px">Kommt heute mit in dein Training. Die echte Zeit trägst du danach ein.</p>${cardioForm(ui.sheet.c, 'plusCardio').replace('Eintragen</button>', 'Dazunehmen</button>')}`; },
  trophy: () => { const x = trophies(S).find((q) => q.id === ui.sheet.id); if (!x) return ''; return `<div style="text-align:center">${medal(x, 150)}<h2 style="margin-top:12px;overflow-wrap:anywhere">${esc(x.name)}</h2><p class="b" style="margin-top:4px">${tierTxt(x)}</p><p class="mu" style="margin-top:6px">${esc(x.desc)}</p>${x.quote && x.date ? `<p class="quote">„${esc(x.quote)}“<span>${esc(x.who)}</span></p>` : ''}${x.date ? `<p style="margin-top:10px">Geholt am ${dShort(x.date)}</p>` : `<p style="margin-top:10px">${progTxt(x)}</p>${x.stufe ? '<p class="mu sm" style="margin-top:4px">Das Symbol siehst du, wenn du sie hast.</p>' : ''}<div class="prog" style="margin-top:8px"><b style="width:${(x.have / x.need) * 100}%"></b></div>`}</div><button class="btn gr" style="margin-top:18px" data-a="close">Schließen</button>${x.group === 'ziel' ? `<button class="txt danger" data-a="sheet" data-v="zielweg" data-id="${esc(x.id.slice(1))}">Ziel löschen</button>` : ''}`; },
  zielweg: () => `<h2>Ziel löschen?</h2><button class="btn pri" style="margin-top:16px" data-a="delGoal" data-id="${esc(ui.sheet.id)}">Löschen</button><button class="txt" data-a="close">Behalten</button>`,
  gewicht: () => `<h2>Körpergewicht</h2><label for="bw">Heute in kg</label><input id="bw" type="text" inputmode="decimal" placeholder="${fmt([...S.weights].sort((a, b) => (a.date < b.date ? -1 : 1)).pop()?.kg ?? 80, 1)}"><button class="btn pri" style="margin-top:16px" data-a="addW">Eintragen</button>`,
  dauer: () => `<h2>Dauer ändern</h2><label for="dm">Minuten</label><input id="dm" type="text" inputmode="numeric" value="${S.sessions.find((x) => x.id === ui.sheet.id)?.minutes ?? ''}"><button class="btn pri" style="margin-top:16px" data-a="setDur" data-id="${esc(ui.sheet.id)}">Speichern</button>`,
  nachtrag: () => `<h2>Training nachtragen</h2><p class="mu" style="margin-top:6px">Zählt ganz normal für die Flamme.</p><label for="nd">Wann war das?</label><input id="nd" type="date" max="${today()}" value="${ui.sheet.d || addDays(today(), -1)}"><div class="lab">Was hast du gemacht?</div>${(plan(S)?.days || []).map((d) => `<button class="btn gr" style="margin-top:8px" data-a="late" data-id="${d.id}">${esc(d.name)}</button>`).join('')}<button class="btn gr" style="margin-top:8px" data-a="late">Etwas anderes</button>`,
  neu: () => `<h2>Neu in Version ${VERSION}</h2><ul class="chg">${CHANGES[0][1].map((x) => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn pri" style="margin-top:18px" data-a="close">Alles klar</button><button class="txt" data-a="neuAll">Alle Änderungen ansehen</button>`,
  ep: () => { const L = level(S), ev = Object.entries(L.events).sort((p, q) => (p[0] < q[0] ? 1 : -1)).slice(0, 6);
    return `<h2>Level ${L.lv}: ${esc(L.name)}</h2><p class="mu" style="margin-top:4px">${L.lv < LV_MAX ? `Noch ${fmt(L.toNext)} EP bis Level ${L.lv + 1}.${L.nextName ? ` ${esc(L.nextName)} ab Level ${L.nextRankLv}.` : ''}` : 'Ganz oben. Mehr geht nicht.'}</p>
      <div class="pn" style="margin-top:12px"><h3>So gibt es EP</h3><div class="eprow"><span>Training</span><b>${EP.training}</b></div><div class="eprow"><span>Mit Cardio ab 15 Minuten</span><b>× 1,5</b></div><div class="eprow"><span>Pro Woche in Folge</span><b>+10 %, bis 50 %</b></div><div class="eprow"><span>Wochenziel geschafft</span><b>${EP.weekGoal}</b></div><div class="eprow"><span>Neuer Rekord</span><b>${EP.record}</b></div><div class="eprow"><span>Trophäe Bronze, Silber, Gold</span><b>200, 500, 1.000</b></div><div class="eprow"><span>Platin, versteckte Ultra</span><b>2.500, 5.000</b></div><div class="eprow"><span>Erstes Wochenende im Monat</span><b>doppelt</b></div>
      <p class="mu sm" style="margin-top:8px">Kraft-Trophäen wie 100 Kilo Bank zählen 2,5-fach. Jede Trophäe gibt es nur einmal. Wer stärker wird, steigt schneller auf.</p></div>
      <div class="pn"><h3>Absteigen</h3><p class="sm" style="margin-top:4px">Zwei Wochen ohne Training passiert nichts. Danach gehen jede Woche ${EP.decay} EP weg, aber nie tiefer als an den Anfang des Rangs davor. Eine eingetragene Pause, zum Beispiel krank oder Urlaub, friert alles ein. Trophäen bleiben immer.</p></div>
      ${ev.length ? `<div class="pn"><h3>Zuletzt</h3>${ev.map(([d, l]) => `<div class="eprow"><span>${dShort(d)}: ${[...new Set(l.map((e) => e.why))].join(', ')}</span><b>+${fmt(l.reduce((q, e) => q + e.ep, 0))}</b></div>`).join('')}</div>` : ''}<button class="btn pri" style="margin-top:14px" data-a="close">Alles klar</button>`; },
  einspielen: () => { const x = ui.sheet.data; return `<h2>Sicherung einspielen?</h2><p class="mu" style="margin-top:6px">${x.erstellt ? `Vom ${dShort(iso(new Date(x.erstellt)))}: ` : ''}${pl(x.state.sessions.length, 'Training', 'Trainings')}, ${pl(x.state.plans.length, 'Plan', 'Pläne')}, ${pl(Object.keys(x.fotos).length, 'Bild', 'Bilder')}.</p>${S.sessions.length ? `<p style="margin-top:8px">Das ersetzt die ${pl(S.sessions.length, 'Eintragung', 'Trainings')} auf diesem Handy. Du kannst es im Profil rückgängig machen.</p>` : ''}<button class="btn pri" style="margin-top:16px" data-a="importNow">Einspielen</button><button class="txt" data-a="close">Abbrechen</button>`; }
};
function drawSheet() {
  const L = $('#layer'); document.body.classList.toggle('lock', !!ui.sheet);
  if (!ui.sheet) { L.innerHTML = ''; return; }
  const html = sheets[ui.sheet.v](), box = L.querySelector('.sheet>div');
  if (box && L.dataset.v === ui.sheet.v) box.innerHTML = html; else { L.dataset.v = ui.sheet.v; L.innerHTML = `<div class="sheet" data-a="shade" role="dialog" aria-modal="true"><div>${html}</div></div>`; }
}
const openSheet = (v, data = {}) => { ui.sheet = { v, ...data }; drawSheet(); };
const closeSheet = () => { ui.sheet = null; drawSheet(); };

// ---------- Zeichnen und Navigation
const cur = () => (!S.onboarded ? { v: 'start' } : ui.stack[ui.stack.length - 1] || { v: ui.tab });
const screen = () => { const c = cur(); return views[c.v](c); };
function render(keep = true) {
  const y = scrollY, app = $('#app'); app.innerHTML = screen(); const c = cur(), isTab = S.onboarded && !ui.stack.length;
  app.style.paddingBottom = (rest || ask) && c.v === 'training' ? (rest && ask ? '230px' : ask ? '170px' : '110px') : ''; drawAsk(); app.className = isTab ? (c.v === 'heute' ? 'dock' : '') : 'bare';
  $('#nav').innerHTML = isTab ? `<nav class="tabs" aria-label="Hauptmenü">${[['heute', 'Heute', 'gym'], ['plaene', 'Pläne', 'list'], ['verlauf', 'Verlauf', 'graph'], ['trophaeen', 'Trophäen', 'cup']].map(([v, l, i]) => `<button data-a="tab" data-v="${v}" ${ui.tab === v ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('')}</nav>` : '';
  scrollTo(0, keep ? y : 0);
}
function push(v) { const c = cur(); c === ui.stack[ui.stack.length - 1] ? (c.y = scrollY) : (ui.scroll[ui.tab] = scrollY); ui.stack.push(v); closeSheet(); render(false); }
function pop() { ui.stack.pop(); render(false); const c = cur(); scrollTo(0, ui.stack.length ? c.y || 0 : ui.scroll[ui.tab] || 0); }
const pickedIds = (v) => (v.for === 'session' ? W().entries.map((e) => e.ex) : v.for === 'today' ? [...(nextDay(S)?.items.map((i) => swapsFor(nextDay(S))[i.ex] || i.ex) || []), ...extraFor(nextDay(S))] : curDay()?.items.map((i) => i.ex) || []);
const keepChips = () => { const all = () => [...document.querySelectorAll('.chips.scroll')], l = all().map((q) => q.scrollLeft); render(); all().forEach((q, i) => (q.scrollLeft = l[i] || 0)); };
const isMain = (id) => { const e = getEx(S, id); return e.eq !== 'kg' && heavy(e); };
const firstReps = (id, list) => { const ex = getEx(S, id); return ex.zeit ? 30 : goalReps(ex, goalOf(plan(S)), isMain(id) && !list.some((q) => isMain(q.ex)), 10); };
function togglePick(v, id) {
  if (v.for === 'today') { const b = todayBox(), k = b.add.indexOf(id); if (nextDay(S).items.some((i) => (b.map[i.ex] || i.ex) === id)) return toast('Die ist heute schon dran.'); if (k < 0) b.add.push(id); else b.add.splice(k, 1); save(); return; }
  if (v.for === 'session') { const s = W(), i = s.entries.findIndex((e) => e.ex === id); if (i < 0) { s.entries.push(newEntry(S, id, 3, firstReps(id, s.entries))); ui.openGroup = groups(s).length - 1; } else if (!s.entries[i].sets.some((x) => x.done)) { if (i) s.entries[i - 1].ss = false; s.entries.splice(i, 1); } else return toast('Da hast du schon Sätze eingetragen.'); }
  else { const it = curDay().items, i = it.findIndex((x) => x.ex === id); if (i < 0) it.push({ ex: id, sets: 3, reps: firstReps(id, it), ss: false }); else it.splice(i, 1); }
  save();
}
const useTemplate = (n, k) => { const t = TEMPLATES[n][k], p = { id: uid(), name: t.name, perWeek: t.days.length === n ? null : n, days: t.days.map((d) => ({ id: uid(), name: D[d][0], cardio: null, items: D[d][1].map(([ex, sets, reps, opt]) => ({ ex, sets, reps, ss: false, ...(opt ? { opt: true } : {}) })) })) }; p.goal = 'beides'; planReps(S, p.days, p.goal).forEach((q) => (q.i.reps = q.to)); S.plans.push(p); S.planId = p.id; S.nextDayId = null; ui.dayId = null; syncGoal(S); };
const val = (id) => $('#' + id)?.value.trim() ?? '';
const nope = (id) => { const e = $('#' + id); if (!e) return; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); e.focus(); };
const keepCardio = () => { if (ui.sheet?.c) { ui.sheet.c.min = num(val('cmin')); if ($('#ckm')) ui.sheet.c.km = num(val('ckm')); } };
const readCardio = () => { keepCardio(); const c = ui.sheet.c; if (!c.min || c.min <= 0) { nope('cmin'); return null; } S.lastCardio = c.type; return { type: c.type, min: Math.min(c.min, 1000), km: c.km > 0 ? c.km : null }; };

function finishNow() {
  const had = earned(), before = [...had], a = S.active, s = closeSession(S, a); rest = null; drawRest();
  if (!s) { S.active = null; save(); ui.stack = []; closeSheet(); render(false); return toast('Nichts eingetragen, nichts gespeichert.'); }
  s.end = +NOW(); s.minutes = Math.max(1, Math.round((s.end - s.start) / 6e4)); S.sessions.push(s); S.active = null; S.nextDayId = null; S.plusCardio = null; save();
  ui.stack = [{ v: 'fertig', id: s.id, before }]; closeSheet(); render(false); $('#pop').innerHTML = ''; reveal(had);
}
async function exportFile() {
  if (PREVIEW) return toast('Sichern geht erst in der fertigen App auf deinem Startbildschirm.');
  const name = `Gym-Sicherung-${today()}.json`, was = S.lastBackup; S.lastBackup = new Date().toISOString();
  const f = new File([JSON.stringify(Store.pack(S))], name, { type: 'application/json' });
  const ok = () => { save(); render(); toast('Gesichert. Leg die Datei in deine iCloud-Dateien.'); };
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return ok(); } catch (e) { if (e.name === 'AbortError') { S.lastBackup = was; return; } } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); ok();
}
function pickFile(accept, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.remove(); }; document.body.append(i); i.click(); }

const A = {
  tab: (d) => { if (ui.tab === d.v && !ui.stack.length) return scrollTo({ top: 0, behavior: 'smooth' }); ui.tab = d.v; ui.stack = []; if (d.v === 'verlauf') ui.period.off = 0; render(false); },
  go: (d) => push({ v: d.v, id: d.id, for: d.for }), back: pop, home: () => { ui.stack = []; ui.tab = 'heute'; render(false); },
  sheet: (d) => openSheet(d.v, { ...d }), close: closeSheet, shade: () => closeSheet(), popX: () => ($('#pop').innerHTML = ''),
  bar: (d, el) => { const h = el.closest('[data-cid]'); h.innerHTML = charts[h.dataset.cid](+d.k); },
  // Start
  obDays: (d) => { ui.obDays = +d.n; render(); }, obNext: () => { ui.obStep = 1; render(false); }, obBack: () => { ui.obStep = 0; render(false); },
  tpl: (d) => { useTemplate(+d.n, +d.k); S.onboarded = true; save(); closeSheet(); render(false); }, tplN: (d) => { ui.obDays = +d.n; ui.sheet ? drawSheet() : render(); }, tplOpen: (d) => { ui.tplOpen = ui.tplOpen === d.v ? null : d.v; ui.sheet ? drawSheet() : render(); },
  zkd: (d) => { cur().kd = d.v; render(); },
  fav: (d) => { if (S.fav[d.id]) delete S.fav[d.id]; else S.fav[d.id] = true; save(); render(); },
  favs: () => { cur().favs = !cur().favs; if (cur().favs) cur().g = ''; keepChips(); },
  musMode: () => { cur().mm = !cur().mm; render(); },
  pmus: (d) => { const v = cur(); v.mus ??= []; const i = v.mus.indexOf(d.v); if (i >= 0) v.mus.splice(i, 1); else { if (v.mus.length >= 3) { v.mus.shift(); toast('Höchstens drei Muskeln, der erste fliegt raus.'); } v.mus.push(d.v); } render(); },
  musClear: () => { cur().mus = []; render(); },
  turn: (d) => { const v = cur(); v.rot = Math.round((v.rot || 0) / 90) * 90 + 90 * +d.n; render(); },
  zoom: (d) => { const v = cur(); v.z = Math.min(3, Math.max(1, (v.z || 1) + 0.5 * +d.n)); if (v.z === 1) v.px = v.py = 0; render(); },
  progAdd: () => pickFile('image/*', async (f) => { try { const u = await shrink(f, 1000); await Store.photo(`prog_${today()}_${uid()}`, u); render(); toast('Foto gespeichert.'); } catch (e) { toast(e.message); } }),
  progSel: (d) => { const s = ui.cmp || []; ui.cmp = s.includes(d.id) ? s.filter((k) => k !== d.id) : [...s, d.id].slice(-2); render(); },
  progDel: async (d) => { await Store.photo(d.id, null); ui.cmp = []; render(); toast('Foto gelöscht.'); },
  shareOpen: () => { ui.shareUrl = null; push({ v: 'teilen' }); shareBuild(); },
  shareKd: (d) => { cur().kd = d.v; ui.shareUrl = null; render(); shareBuild(); },
  shareGo: async () => { if (!ui.shareC) return; const b = await new Promise((r) => ui.shareC.toBlob(r, 'image/png')), f = new File([b], `Gym-${today()}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) {} return; }
    const u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = f.name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Bild gespeichert.'); },
  neuAll: () => { closeSheet(); push({ v: 'neues' }); },
  cpStart: () => { const last = S.coachAnswers || {}; ui.cp = { step: 0, a: { goals: [...(last.goals || [])], focus: [...(last.focus || [])], days: last.days || ui.obDays || 3, mins: last.mins || 60, level: last.level || null, where: last.where || null, avoid: [...(last.avoid || [])] } }; closeSheet(); if (S.onboarded) push({ v: 'trainer' }); render(false); scrollTo(0, 0); },
  cpBack: () => { if (ui.cp.step > 0) return cpGo(ui.cp.step - 1); ui.cp = null; if (S.onboarded) pop(); else render(false); },
  cpNext: () => cpGo(ui.cp.step + 1), cpRedo: () => cpGo(0),
  cpGoal: (d) => cpToggle(ui.cp.a.goals, d.v, 3), cpFocus: (d) => (d.v ? cpToggle(ui.cp.a.focus, d.v, 3) : ((ui.cp.a.focus = []), render())), cpAvoid: (d) => cpToggle(ui.cp.a.avoid, d.v, 9),
  cpDays: (d) => { ui.cp.a.days = +d.n; render(); }, cpMins: (d) => { ui.cp.a.mins = +d.n; render(); },
  cpLevel: (d) => { ui.cp.a.level = d.v; render(); setTimeout(() => ui.cp?.step === 3 && cpGo(4), 180); }, cpWhere: (d) => { ui.cp.a.where = d.v; render(); setTimeout(() => ui.cp?.step === 4 && cpGo(5), 180); },
  cpUse: () => { const p = ui.cp.plan; if (!p) return; S.coachAnswers = { ...ui.cp.a }; delete p.why; S.plans.push(p); S.planId = p.id; S.nextDayId = null; ui.dayId = null; S.onboarded = true; syncGoal(S); ui.cp = null; save(); ui.stack = []; ui.tab = 'plaene'; render(false); scrollTo(0, 0); toast('Plan übernommen. Viel Spaß beim ersten Training.'); },
  setFrame: (d) => { (S.look ??= { frame: 'schlicht', badges: [], seen: [] }).frame = d.id; save(); render(); },
  setBadge: (d) => { const l = ((S.look ??= { frame: 'schlicht', badges: [], seen: [] }).badges ??= []), i = l.indexOf(d.id); if (i >= 0) l.splice(i, 1); else { if (l.length >= 3) return toast('Höchstens drei. Tipp eins an, um es abzuwählen.'); l.push(d.id); } save(); render(); },
  bwStart: () => { const q = S.coachAnswers || {}, p = coachPlan({ goals: q.goals?.length ? q.goals : ['muskeln'], focus: q.focus || [], days: 3, mins: 45, level: q.level || 'mittel', where: 'kg', avoid: q.avoid || [] }), n = S.sessions.filter((x) => String(x.dayId).startsWith('bw_')).length % 3, d = { ...p.days[n], id: 'bw_' + n, name: `Ohne Geräte ${'ABC'[n]}`, cardio: null };
    S.active = newSession(S, d); ui.halt = null; ui.openGroup = 0; save(); push({ v: 'training' }); },
  allT: () => { ui.allT = !ui.allT; render(); },
  setZiel: (d) => { plan(S).goal = d.v; save(); drawSheet(); render(); }, useZiel: () => { planReps(S, plan(S).days, goalOf(plan(S))).forEach((q) => (q.i.reps = q.to)); save(); closeSheet(); render(); toast('Übernommen.'); },
  perWeek: (d) => { const p = plan(S), n = Math.min(7, Math.max(1, goalNow(S) + +d.n)); p.perWeek = n === p.days.length ? null : n; syncGoal(S); save(); drawSheet(); render(); },
  ownPlan: () => { const p = { id: uid(), name: 'Mein Plan', days: [{ id: uid(), name: 'Tag 1', cardio: null, items: [] }] }; S.plans.push(p); S.planId = p.id; S.onboarded = true; ui.dayId = p.days[0].id; syncGoal(S); save(); ui.tab = 'plaene'; ui.stack = []; closeSheet(); render(false); },
  week: (d) => { ui.week = !!d.v; render(); },
  recap: (d) => { const p = period(d.k, +d.o); S.seen[d.k + p.from] = 1; save(); ui.period = { kind: d.k, off: +d.o }; ui.tab = 'verlauf'; render(false); },
  pickDay: () => openSheet('tage'), setDay: (d) => { S.nextDayId = d.id; save(); closeSheet(); render(); },
  swYes: () => { if (ui.sheet.k === 'h') { const e = nextDay(S).items[ui.sheet.n], b = todayBox(); if (e && !b.skip.includes(e.ex)) b.skip.push(e.ex); save(); closeSheet(); render(); return toast(`${getEx(S, e.ex).name} ist heute raus.`); } const { k, n } = ui.sheet, l = k === 't' ? W().entries : curDay().items; if (n) l[n - 1].ss = false; const [e] = l.splice(n, 1); if (k === 't') { ui.alt = null; ui.openGroup = Math.max(0, Math.min(ui.openGroup, groups(W()).length - 1)); } save(); closeSheet(); render(); toast(`${getEx(S, e.ex).name} entfernt.`); },
  alt: (d) => { ui.alt = ui.alt === +d.e ? null : +d.e; if (ui.alt != null) ui.openGroup = groups(W()).findIndex((g) => g.includes(+d.e)); render(); },
  swap: (d) => { const s = W(), e = s.entries[d.e]; if (e.sets.some((x) => x.done)) return toast('Da hast du schon Sätze eingetragen.'); const from = getEx(S, e.ex).name; e.ex = d.id; e.sets.forEach((x) => { x.w = null; x.r = null; }); ui.alt = null; save(); render(); toast(`${from} getauscht gegen ${getEx(S, d.id).name}. Nur für heute.`); },
  logEx: (d) => { const fresh = !S.active; S.active ??= newSession(S, null); const s = S.active; let i = s.entries.findIndex((e) => e.ex === d.id); if (i < 0) { s.entries.push(newEntry(S, d.id, 3, firstReps(d.id, s.entries))); i = s.entries.length - 1; } ui.openGroup = groups(s).findIndex((g) => g.includes(i)); save(); ui.stack = [{ v: 'training' }]; render(false); if (fresh) toast('Freies Training gestartet. Gewicht vom letzten Mal steht schon drin.'); },
  addX: (d) => { const b = todayBox(); b.add = b.add.filter((x) => x !== d.id); save(); render(); },
  hBack: () => { todayBox().skip = []; save(); render(); toast('Wieder alle drin.'); },
  hAlt: (d) => { ui.halt = ui.halt === d.id ? null : d.id; render(); },
  hSwap: (d) => { const day = nextDay(S); todayBox(); if (d.id === d.from) delete S.swapToday.map[d.from]; else S.swapToday.map[d.from] = d.id; ui.halt = null; save(); render(); toast(d.id === d.from ? 'Wieder wie im Plan.' : `Heute ${getEx(S, d.id).name} statt ${getEx(S, d.from).name}.`); },
  begin: () => { const day = nextDay(S), sw = swapsFor(day); S.active = newSession(S, day); const sk = skipFor(day); S.active.entries = S.active.entries.filter((e, k, l) => { if (!sk.includes(e.ex)) return true; if (k && l[k - 1]) l[k - 1].ss = false; return false; }); S.active.entries.forEach((e) => { if (sw[e.ex]) { e.ex = sw[e.ex]; } }); extraFor(day).forEach((id) => S.active.entries.push(newEntry(S, id, 3, firstReps(id, S.active.entries)))); ui.halt = null; ui.openGroup = 0; save(); push({ v: 'training' }); }, free: () => { S.active ??= newSession(S, null); save(); push({ v: 'training' }); },
  resume: () => push({ v: 'training' }),
  pause: (d) => { S.pauses.push({ from: today(), to: null, grund: d.v }); save(); closeSheet(); render(); }, fit: () => { const p = activePause(S); p.to = today(); save(); render(); toast('Willkommen zurück. Heute ohne Rekordjagd.'); },
  soloCardio: () => { const c = readCardio(); if (!c) return; const s = newSession(S, null, today()); s.start = +NOW(); s.name = 'Cardio'; s.minutes = c.min; s.cardio = [c]; const had = earned(); S.sessions.push(s); save(); closeSheet(); render(); toast(Coach.finish(S, s, [])); reveal(had); },
  plusCardio: () => { const c = readCardio(); if (!c) return; S.plusCardio = { date: today(), type: c.type, min: c.min }; save(); closeSheet(); render(); toast('Ist drin. Startet mit deinem Training.'); }, plusX: () => { S.plusCardio = null; save(); render(); },
  ctype: (d) => { keepCardio(); ui.sheet.c.type = d.v; drawSheet(); },
  // Plan
  day: (d) => { ui.dayId = d.id; render(); }, addDay: () => { const p = plan(S), d = { id: uid(), name: 'Tag ' + (p.days.length + 1), cardio: null, items: [] }; p.days.push(d); if (p.perWeek && p.perWeek <= p.days.length) p.perWeek = null; ui.dayId = d.id; syncGoal(S); save(); render(); },
  moveDay: (d) => { const l = plan(S).days, i = l.indexOf(curDay()), j = i + +d.n; [l[i], l[j]] = [l[j], l[i]]; save(); drawSheet(); render(); },
  delDay: () => { const p = plan(S); p.days = p.days.filter((x) => x.id !== ui.dayId); ui.dayId = null; syncGoal(S); save(); closeSheet(); render(); },
  usePlan: (d) => { S.planId = d.id; S.nextDayId = null; ui.dayId = null; syncGoal(S); save(); closeSheet(); render(); }, delPlan: () => { S.plans = S.plans.filter((p) => p.id !== S.planId); S.planId = S.plans[0].id; ui.dayId = null; syncGoal(S); save(); closeSheet(); render(); },
  iSets: (d) => { const i = curDay().items[ui.sheet.k]; i.sets = Math.min(12, Math.max(1, i.sets + +d.n)); save(); drawSheet(); render(); }, iReps: (d) => { const i = curDay().items[ui.sheet.k]; i.reps = Math.min(100, Math.max(1, i.reps + +d.n * (getEx(S, i.ex).zeit ? 5 : 1))); save(); drawSheet(); render(); },
  iOpt: () => { const i = curDay().items[ui.sheet.k]; if (i.opt) delete i.opt; else i.opt = true; save(); drawSheet(); render(); },
  iSS: () => { const i = curDay().items[ui.sheet.k]; i.ss = !i.ss; save(); drawSheet(); render(); }, iMove: (d) => { const l = curDay().items, i = +ui.sheet.k, j = i + +d.n; [l[i], l[j]] = [l[j], l[i]]; ui.sheet.k = j; save(); drawSheet(); render(); },
  iDel: () => { curDay().items.splice(+ui.sheet.k, 1); save(); closeSheet(); render(); },
  dayCardio: () => { const c = readCardio(); if (!c) return; curDay().cardio = { type: c.type, min: c.min }; save(); closeSheet(); render(); }, dayCardioX: () => { curDay().cardio = null; save(); closeSheet(); render(); },
  grp: (d) => { cur().g = d.v; keepChips(); }, eqf: (d) => { cur().eq = d.v; keepChips(); }, pick: (d) => { togglePick(cur(), d.id); const x = $('.chips.scroll').scrollLeft; render(); $('.chips.scroll').scrollLeft = x; },
  // Eigene Übung
  mus: (d) => { const f = cur().f; if (!f) return; const n = { 0: 3, 3: 2, 2: 1, 1: 0 }[lv(f, d.v)]; for (const k of ['prim', 'sec', 'ter']) f[k] = f[k].filter((m) => m !== d.v); if (n) f[['', 'ter', 'sec', 'prim'][n]].push(d.v); render(); }, eq: (d) => { const f = cur().f; f.eq = d.v; f.inc = INC[d.v]; if (d.v === 'kh') f.perSide = true; render(); }, side: () => { const f = cur().f; f.perSide = !f.perSide; render(); },
  saveEx: async () => { const v = cur(), f = v.f; if (!f.name.trim()) return nope('ename'); if (!f.prim.length) return toast('Mindestens ein Muskel muss auf voll stehen.'); const id = v.id || 'c' + uid(); S.custom[id] = { ...f, id, name: f.name.trim() }; await Store.photo('ex_' + id, v.photo || null); save(); ui.stack.pop(); const c = cur(); if (!v.id && c.v === 'picker') togglePick(c, id); render(false); toast('Gespeichert.'); },
  delEx: () => { const v = cur(); if (history(S, v.id).length) S.custom[v.id].gone = true; else { delete S.custom[v.id]; Store.photo('ex_' + v.id, null); } S.plans.forEach((p) => p.days.forEach((d) => (d.items = d.items.filter((i) => i.ex !== v.id)))); save(); ui.stack = ui.stack.filter((x) => x.id !== v.id); render(false); toast('Gelöscht. Alte Trainings bleiben erhalten.'); },
  photo: (d) => pickFile('image/*', async (f) => { try { const u = await shrink(f, d.key === 'profil' ? 320 : 900); if (d.key === 'form') cur().photo = u; else await Store.photo(d.key, u); render(); } catch (e) { toast(e.message); } }),
  inc: (d) => { const v = cur(); (S.meta[v.id] ??= {}).inc = +d.n; save(); render(); },
  // Training
  open: (d) => { ui.openGroup = ui.openGroup === +d.g ? -1 : +d.g; render(); },
  warm: (d) => { const x = W().entries[d.e].sets[d.j]; x.warm = !x.warm; save(); render(); }, addSet: (d) => { W().entries[d.e].sets.push({ w: null, r: null, warm: false, done: false }); save(); render(); }, rmSet: (d) => { W().entries[d.e].sets.pop(); save(); render(); },
  warmSet: (d) => { const e = W().entries[d.e], k = e.sets.findIndex((x) => !x.warm); e.sets.splice(k < 0 ? e.sets.length : k, 0, { w: null, r: null, warm: true, done: false }); save(); closeSheet(); render(); },
  eSS: (d) => { const e = W().entries[d.e]; e.ss = !e.ss; ui.openGroup = groups(W()).findIndex((g) => g.includes(+d.e)); save(); closeSheet(); render(); },
  eLater: (d) => { const l = W().entries, i = +d.e; if (i) l[i - 1].ss = false; const [e] = l.splice(i, 1); e.ss = false; l.push(e); l[l.length - 2].ss = false; ui.openGroup = Math.min(ui.openGroup, groups(W()).length - 1); save(); closeSheet(); render(); },
  eDel: (d) => { const l = W().entries, i = +d.e; if (i) l[i - 1].ss = false; l.splice(i, 1); save(); closeSheet(); render(); },
  pain: (d) => { const e = W().entries[d.e]; e.pain = !e.pain; save(); closeSheet(); render(); if (e.pain) banner({ tone: 'hart', head: 'Schluss mit der Übung', text: 'Kein Gewicht ist das wert. Mach weiter, was nicht wehtut.' }); },
  pm: (d) => { // Die folgenden offenen Sätze gehen mit
    const s = W(), e = s.entries[d.e], ex = getEx(S, e.ex), warm = e.sets[d.j].warm, l = e.sets.map((x, j) => ({ x, j })).filter(({ x, j }) => j === +d.j || (j > +d.j && !x.done && !x.warm && !warm)).map((o) => ({ ...o, w: (num(val(`w${d.e}-${o.j}`)) ?? suggest(s, e, o.j).w ?? 0) + d.n * ex.inc }));
    l.forEach(({ x, j, w }) => { x.w = Math.min(2000, Math.max(0, Math.round(w * 100) / 100)); $(`#w${d.e}-${j}`).value = fmt(x.w).replace('.', ''); }); save();
  },
  pmr: (d) => { const s = W(), e = s.entries[d.e], ex = getEx(S, e.ex), x = e.sets[d.j], step = ex.zeit ? 5 : 1, r = (num(val(`r${d.e}-${d.j}`)) ?? suggest(s, e, +d.j).r ?? 0) + d.n * step; x.r = Math.min(1000, Math.max(1, Math.round(r))); $(`#r${d.e}-${d.j}`).value = x.r; save(); },
  los: (d) => { const x = W().entries[d.e].sets[d.j]; x.s = Date.now(); rest = null; drawRest(); save(); render(); },
  check: (d) => {
    const s = W(), e = s.entries[d.e], x = e.sets[d.j], id = `${d.e}-${d.j}`; if (x.done) { x.done = false; delete x.t; delete x.rir; if (ask?.x === x) ask = null; save(); return render(); }
    const sg = suggest(s, e, +d.j), ex = getEx(S, e.ex), w = num(val('w' + id)) ?? sg.w, r = num(val('r' + id)) ?? sg.r;
    if (w == null && ex.eq !== 'kg') return nope('w' + id); if (!r || r <= 0) return nope('r' + id);
    x.w = Math.min(Math.max(0, w || 0), 2000); x.r = Math.min(Math.round(r), 1000); x.done = true; document.activeElement?.blur?.(); if (!ui.edit) x.t = Date.now();
    if (!ui.edit) { let f = Coach.feedback(S, judge(S, s, e, +d.j)); const p = restBefore(e, x), sup = e.ss || s.entries[d.e - 1]?.ss; if ((!f || f.tone === 'ok') && p && !sup && !e.said) { const c = Coach.rest(p, ex); if (c) { f = c; e.said = true; } } const p4 = (!f || f.tone !== 'gut') && fullEntry(e) && !e.tipped && stuckNow(e.ex); if (p4) { e.tipped = true; f = { tone: 'hart', tip: e.ex, head: `${p4.n} Mal ohne Steigerung`, text: `${Coach.tips(S, e.ex, p4)[0].head}. Tipp mich an.` }; } banner(f); if (S.settings.timer) { startRest(); try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch {} } ask = S.settings.reserve && !x.warm ? { x, ex, n: e.sets.slice(0, +d.j + 1).filter((q) => !q.warm).length, last: !e.sets.slice(+d.j + 1).some((q) => !q.warm) } : null; }
    const gs = groups(s), g = gs[ui.openGroup]; if (g && g.every((i) => entryDone(s.entries[i]))) { const n = gs.findIndex((q, k) => k > ui.openGroup && q.some((i) => !entryDone(s.entries[i]))); if (n > 0) ui.openGroup = n; }
    save(); render();
  },
  sessCardio: () => { const c = readCardio(); if (!c) return; const l = W().cardio, k = ui.sheet.k; if (k != null && l[k]) l[k] = { ...l[k], ...c }; else l.push(c); save(); closeSheet(); render(); }, sessCardioX: () => { W().cardio.splice(+ui.sheet.k, 1); save(); closeSheet(); render(); },
  finish: () => (S.active.entries.some((e) => !e.pain && !(e.opt && !e.sets.some((x) => x.done)) && e.sets.some((x) => !x.done && !x.warm)) ? openSheet('ende') : finishNow()), finishNow, discard: () => { S.active = null; rest = null; drawRest(); save(); ui.stack = []; closeSheet(); render(false); },
  setDur: (d) => { const m = num(val('dm')); if (!m || m <= 0) return nope('dm'); S.sessions.find((x) => x.id === d.id).minutes = Math.round(m); save(); closeSheet(); render(); }, restX: () => { rest = null; drawRest(); },
  // Verlauf
  tt: (d) => { ui.tt = d.v; render(); }, fine: () => { ui.fine = !ui.fine; render(); }, allRec: () => { ui.allRec = true; render(); }, calM: (d) => { ui.cal = period('month', +d.n, $('.cal').dataset.m + '-15').from.slice(0, 7); render(); }, calDay: (d) => openSheet('tagInfo', { d: d.v }),
  kind: (d) => { ui.allRec = false; ui.cal = null; ui.period = { kind: d.v, off: 0 }; render(); }, shift: (d) => { ui.cal = null; ui.period.off = Math.min(0, ui.period.off + +d.n); render(); }, more: () => { ui.limit = v_limit() + 60; render(); },
  editS: (d) => { if (ui.edit) return; const s = S.sessions.find((x) => x.id === d.id); if (!s) return; ui.edit = { s: JSON.parse(JSON.stringify(s)), isNew: false }; ui.openGroup = -1; push({ v: 'training' }); },
  late: (d) => { const date = val('nd'); if (!date || date > today()) return nope('nd'); const s = newSession(S, plan(S)?.days.find((x) => x.id === d.id) || null, date); s.minutes = 60; ui.edit = { s, isNew: true }; ui.openGroup = 0; push({ v: 'training' }); },
  editBack: () => { ui.edit = null; pop(); },
  editSave: () => { const { s, isNew } = ui.edit, c = closeSession(S, s); if (!c) return toast('Hak mindestens einen Satz ab.'); const had = earned(); if (isNew) S.sessions.push(c); else S.sessions = S.sessions.map((x) => (x.id === c.id ? c : x)); ui.edit = null; save(); pop(); toast('Gespeichert.'); reveal(had); },
  delS: () => { const id = ui.edit.s.id; ui.edit = null; S.sessions = S.sessions.filter((x) => x.id !== id); save(); pop(); toast('Training gelöscht.'); },
  addW: () => { const k = num(val('bw')); if (!k || k < 20 || k > 400) return nope('bw'); S.weights = S.weights.filter((w) => w.date !== today()); S.weights.push({ date: today(), kg: Math.round(k * 10) / 10 }); save(); closeSheet(); render(); toast('Eingetragen.'); }, delW: (d) => { S.weights = S.weights.filter((w) => w.date !== d.id); save(); render(); },
  addGoal: () => { const w = num(val('gw')) || 0, r = num(val('gr')) || 0; if (!w && !r) return nope('gw'); S.goals.push({ id: uid(), ex: val('gex'), w, r: Math.max(1, Math.round(r || 1)) }); save(); closeSheet(); render(); toast('Ziel steht. Jetzt liefer.'); }, delGoal: (d) => { S.goals = S.goals.filter((g) => g.id !== d.id); save(); closeSheet(); render(); },
  // Profil
  warmHint: () => { S.settings.warmHint = S.settings.warmHint === false; save(); render(); },
  warmAdd: (d) => { const e = W().entries[d.e], w = num(d.w); e.sets.unshift({ w: Math.round((w * 0.7) / 2.5) * 2.5, r: 5, warm: true, done: false }, ); e.sets.unshift({ w: Math.round((w * 0.5) / 2.5) * 2.5, r: 10, warm: true, done: false }); e.warmed = true; save(); render(); },
  warmX: (d) => { W().entries[d.e].warmed = true; save(); render(); },
  reserve: () => { S.settings.reserve = !S.settings.reserve; ask = null; save(); render(); },
  rir: (d) => { const q = ask; ask = null; drawAsk(); if (!q || !S.active) return; q.x.rir = +d.n; save(); banner(Coach.reserve(+d.n, q.ex, q.last)); }, askX: () => { ask = null; drawAsk(); },
  timer: () => { S.settings.timer = !S.settings.timer; save(); render(); }, tsec: (d) => { S.settings.timerSec = Math.min(600, Math.max(15, S.settings.timerSec + +d.n)); save(); render(); }, export: exportFile,
  import: () => pickFile('.json,application/json', async (f) => { try { const x = readBackup(await f.text()); if (x.plan) { const p = addPlanFile(S, x.plan); S.onboarded = true; save(); ui.stack = []; ui.tab = 'plaene'; ui.dayId = null; render(false); return toast(`Plan „${p.name}“ ist drin.`); } openSheet('einspielen', { data: x }); } catch (e) { toast(e.message); } }),
  importNow: async () => { const x = ui.sheet.data; x.state.onboarded = true; await Store.replace(x.state, x.fotos, S.sessions.length > 0); S = x.state; ui.undo = !!(await Store.undo()); ui.stack = []; ui.tab = 'heute'; ui.dayId = null; closeSheet(); render(false); toast('Alles wieder da.'); },
  undo: async () => { const u = await Store.undo(); if (!u) return; const st = normalize(u.state); await Store.replace(st, u.photos, false); S = st; await Store.dropUndo(); ui.undo = false; render(); toast('Zurückgeholt.'); },
  revealNext: () => { ui.reveal.i++; drawReveal(); },
  reload: () => { ui.sw?.postMessage('update'); }
};
const I = {
  name: (v) => { S.profile.name = v.trim(); }, q: (v) => { cur().q = v; const t = document.createElement('div'); t.innerHTML = views.picker(cur()); $('#results').innerHTML = t.querySelector('#results').innerHTML; }, ename: (v) => { cur().f.name = v; },
  note: (v, d) => { (S.meta[d.id] ??= {}).note = v; }, planname: (v) => { if (v.trim()) plan(S).name = v.trim(); }, dayname: (v) => { if (v.trim()) curDay().name = v.trim(); },
  w: (v, d) => { const x = W().entries[d.e].sets[d.j], n = num(v); x.w = n == null ? null : Math.min(Math.max(0, n), 2000); }, r: (v, d) => { const x = W().entries[d.e].sets[d.j], n = num(v); x.r = n == null ? null : Math.min(Math.round(Math.max(0, n)), 1000); },
  edate: (v) => { if (v && v <= today()) { W().date = v; W().start = +day(v); } }, emin: (v) => { W().minutes = num(v); }
};
const STAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z"/></svg>';
const SWAPIC = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13M14 4.500L17.500 8 14 11.500M20 16H7M10 12.500L6.500 16 10 19.500"/></svg>';
const extraFor = (d) => (S.swapToday && S.swapToday.date === today() && S.swapToday.dayId === d?.id ? S.swapToday.add || [] : []);
const todayBox = () => { const day = nextDay(S); if (!S.swapToday || S.swapToday.date !== today() || S.swapToday.dayId !== day.id) S.swapToday = { date: today(), dayId: day.id, map: {}, add: [], skip: [] }; S.swapToday.add ??= []; S.swapToday.skip ??= []; return S.swapToday; };
const skipFor = (d) => (S.swapToday && S.swapToday.date === today() && S.swapToday.dayId === d?.id ? S.swapToday.skip || [] : []);
const swapsFor = (d) => (S.swapToday && S.swapToday.date === today() && S.swapToday.dayId === d?.id ? S.swapToday.map : {});
// Figur: ein Finger dreht (oder schiebt, wenn gezoomt), zwei Finger zoomen
let fr = null;
const fApply = (v, el) => { const f = faceOf(v.rot || 0), inn = el.querySelector('.f3in'); el.querySelector('.f3z').style.transform = `translate(${v.px || 0}px,${v.py || 0}px) scale(${v.z || 1})`; inn.style.transform = `rotateY(${f.local}deg)`; inn.querySelectorAll('.f3x').forEach((x, k) => x.classList.toggle('on', k === f.i)); const n = document.querySelector('.f3name'); if (n) n.textContent = FACES[f.i]; };
const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
document.addEventListener('touchstart', (ev) => { const el = ev.target.closest('.f3'); if (!el) return; const v = cur(), t = ev.touches; if (t.length === 2) fr = { el, pinch: dist(t), z0: v.z || 1, moved: true }; else if (!fr) fr = { el, x: t[0].clientX, y: t[0].clientY, rot0: v.rot || 0, px0: v.px || 0, py0: v.py || 0, lock: null, moved: false }; }, { passive: true });
document.addEventListener('touchmove', (ev) => { if (!fr) return; const v = cur(), t = ev.touches;
  if (fr.pinch && t.length === 2) { ev.preventDefault(); v.z = Math.min(3, Math.max(1, fr.z0 * dist(t) / fr.pinch)); if (v.z === 1) v.px = v.py = 0; fApply(v, fr.el); return; }
  if (fr.pinch) return; const dx = t[0].clientX - fr.x, dy = t[0].clientY - fr.y;
  if ((v.z || 1) > 1) { if (Math.hypot(dx, dy) > 6) fr.moved = true; if (!fr.moved) return; ev.preventDefault(); const lim = 160 * ((v.z || 1) - 1); v.px = Math.max(-lim, Math.min(lim, fr.px0 + dx)); v.py = Math.max(-lim * 1.6, Math.min(lim * 1.6, fr.py0 + dy)); fApply(v, fr.el); return; }
  if (fr.lock === null && Math.hypot(dx, dy) > 8) fr.lock = Math.abs(dx) > Math.abs(dy); if (!fr.lock) return; ev.preventDefault(); fr.moved = true;
  v.rot = fr.rot0 + dx * 0.7; fr.el.querySelector('.f3in').style.transition = 'none'; fApply(v, fr.el); }, { passive: false });
const frEnd = (ev) => { if (!fr || ev.touches.length) return; const f = fr, v = cur(); fr = null; if (!f.moved) return; swiped = Date.now(); if (f.lock) { const inn = f.el.querySelector('.f3in'); inn.style.transition = ''; v.rot = Math.round((v.rot || 0) / 90) * 90; fApply(v, f.el); setTimeout(render, 280); } else render(); };
document.addEventListener('touchend', frEnd); document.addEventListener('touchcancel', frEnd);
// Nach links wischen zum Entfernen, mit Rückfrage
let sw = null, swiped = 0;
document.addEventListener('touchstart', (ev) => { const el = ev.target.closest('[data-sw]'); if (!el || ev.touches.length > 1) return; const p = ev.touches[0]; sw = { el, x: p.clientX, y: p.clientY, dx: 0, lock: null }; }, { passive: true });
document.addEventListener('touchmove', (ev) => { if (!sw) return; const p = ev.touches[0], dx = p.clientX - sw.x, dy = p.clientY - sw.y; if (sw.lock === null && Math.hypot(dx, dy) > 10) sw.lock = Math.abs(dx) > Math.abs(dy) * 1.3; if (!sw.lock) return; ev.preventDefault(); sw.dx = Math.max(-140, Math.min(0, dx)); sw.el.style.transform = `translateX(${sw.dx}px)`; sw.el.classList.toggle('swon', sw.dx < -80); }, { passive: false });
const swEnd = () => { if (!sw) return; const s = sw; sw = null; s.el.style.transition = 'transform .18s'; s.el.style.transform = ''; setTimeout(() => { s.el.style.transition = ''; s.el.classList.remove('swon'); }, 200); if (s.lock) swiped = Date.now(); if (s.dx < -80) { const [k, v] = s.el.dataset.sw.split(':'); openSheet('swDel', { k, n: +v }); } };
document.addEventListener('touchend', swEnd); document.addEventListener('touchcancel', swEnd);
document.addEventListener('click', (ev) => { if (Date.now() - swiped < 400) return; const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return; if (el.dataset.a === 'shade' && ev.target !== el) return; A[el.dataset.a]?.(el.dataset, el); });
document.addEventListener('input', (ev) => { const d = ev.target.dataset; if (d.i && I[d.i]) { I[d.i](ev.target.value, d); if (d.i !== 'q' && d.i !== 'ename') save(); } });
document.addEventListener('change', (ev) => { if (['planname', 'dayname'].includes(ev.target.dataset.i)) render(); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.target.blur(); if (ev.key === 'Escape' && ui.sheet) closeSheet(); });
let shownDay = today(); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (shownDay !== today()) { shownDay = today(); if (S.onboarded && !ui.sheet && !ui.edit && !ui.stack.length) render(); } });

(async () => {
  ui.obDays = 3;
  try { S = await Store.load(); } catch { S = emptyState(); Store.ok = false; }
  if (S.onboarded) syncGoal(S);
  ui.undo = !!(await Store.undo().catch(() => null)); if (S.active) ui.stack = [{ v: 'training' }];
  if (S.seenVersion !== VERSION) { const show = S.seenVersion || S.sessions.length; S.seenVersion = VERSION; if (S.onboarded) save(); if (show && S.onboarded && !S.active) setTimeout(() => openSheet('neu'), 600); }
  render(false); if (!Store.ok && !PREVIEW) toast('Dieser Browser erlaubt kein Speichern. Öffne die App vom Startbildschirm.');
  if (!PREVIEW && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    let had = !!navigator.serviceWorker.controller;
    const offer = (w) => { ui.sw = w; if (had) $('#pop').innerHTML = '<div class="toast row"><span class="grow">Neue Version da. Deine Daten bleiben.</span><button class="b" style="min-height:32px" data-a="reload">Laden</button></div>'; else w.postMessage('update'); };
    navigator.serviceWorker.register('sw.js').then((r) => { if (r.waiting) offer(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
  }
})();
