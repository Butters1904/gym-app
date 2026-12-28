// Speicher auf dem Gerät (IndexedDB) und Sicherungsdatei
const Store = {
  db: null, photos: {}, ok: false,
  open() {
    return new Promise((res) => {
      let q; try { q = indexedDB.open('gym', 1); } catch { return res(false); }
      q.onupgradeneeded = () => { for (const n of ['state', 'photos']) if (!q.result.objectStoreNames.contains(n)) q.result.createObjectStore(n); };
      q.onsuccess = () => { this.db = q.result; this.db.onversionchange = () => this.db.close(); res(true); };
      q.onerror = q.onblocked = () => res(false);
    });
  },
  tx(store, mode, fn) { return new Promise((res, rej) => { const t = this.db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => res(r?.result); t.onerror = t.onabort = () => rej(t.error); }); },
  async load() {
    this.ok = await this.open(); if (!this.ok) return emptyState();
    const raw = await this.tx('state', 'readonly', (s) => s.get('main'));
    const keys = await this.tx('photos', 'readonly', (s) => s.getAllKeys()), vals = await this.tx('photos', 'readonly', (s) => s.getAll());
    keys.forEach((k, i) => (this.photos[k] = vals[i]));
    // Vor einer Umstellung des Formats bleibt der alte Stand als Kopie liegen
    if (raw && raw.schema !== SCHEMA) await this.tx('state', 'readwrite', (s) => s.put(raw, 'vor-schema-' + SCHEMA));
    try { navigator.storage?.persist?.(); } catch {}
    return normalize(raw);
  },
  save(state) { if (!this.ok) return Promise.resolve(); const copy = JSON.parse(JSON.stringify(state)); return this.tx('state', 'readwrite', (s) => s.put(copy, 'main')).catch(() => toast('Speichern hat nicht geklappt. Sichere deine Daten im Profil.')); },
  async photo(key, data) { if (data) this.photos[key] = data; else delete this.photos[key]; if (this.ok) await this.tx('photos', 'readwrite', (s) => (data ? s.put(data, key) : s.delete(key))); },
  pack(state) { return { format: 'gym-sicherung', schema: SCHEMA, app: VERSION, erstellt: new Date().toISOString(), hinweis: 'w = Gewicht in kg (bei perSide pro Hand oder Seite), r = Wiederholungen, warm = Aufwärmsatz, minutes = Trainingsdauer, t = Uhrzeit des Hakens in Millisekunden, daraus ergeben sich die Pausen', uebungen: Object.fromEntries(usedEx(state).map((id) => { const e = getEx(state, id); return [id, { name: e.name, geraet: EQUIP[e.eq], muskeln: e.prim, halb: e.sec, leicht: e.ter || [], proSeite: e.perSide }]; })), daten: state, fotos: this.photos }; },
  // Vor dem Einspielen bleibt der bisherige Stand als Kopie liegen und kann zurückgeholt werden
  async replace(state, photos, keepUndo) {
    if (this.ok) {
      if (keepUndo) await this.tx('state', 'readwrite', (s) => s.put({ state: JSON.parse(JSON.stringify(S)), photos: { ...this.photos } }, 'undo'));
      await this.tx('photos', 'readwrite', (s) => { s.clear(); for (const [k, v] of Object.entries(photos)) s.put(v, k); });
    }
    this.photos = { ...photos }; await this.save(state);
  },
  undo() { return this.ok ? this.tx('state', 'readonly', (s) => s.get('undo')) : Promise.resolve(null); },
  dropUndo() { return this.ok ? this.tx('state', 'readwrite', (s) => s.delete('undo')) : null; }
};
const usedEx = (s) => [...new Set([...s.sessions.flatMap((x) => x.entries.map((e) => e.ex)), ...s.plans.flatMap((p) => p.days.flatMap((d) => d.items.map((i) => i.ex))), ...Object.keys(s.custom)])];

function readBackup(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('Das ist keine Sicherungsdatei. Wähle die Datei, die mit „Gym-Sicherung“ anfängt.'); }
  if (j.format === 'gym-plan' && j.plan) return { plan: j.plan };
  if (j.format !== 'gym-sicherung' || !j.daten) throw new Error('Das ist keine Sicherungsdatei. Wähle die Datei, die mit „Gym-Sicherung“ anfängt.');
  if (j.schema > SCHEMA) throw new Error('Die Sicherung kommt aus einer neueren Version. Aktualisiere zuerst die App.');
  const fotos = {}; for (const [k, v] of Object.entries(j.fotos || {})) if (typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) fotos[k] = v;
  return { state: normalize(j.daten), fotos, erstellt: j.erstellt };
}
// Plan-Datei einspielen, z. B. ein Plan aus dem Chat mit Claude
function addPlanFile(S, p) {
  const byName = (n) => [...Object.values(S.custom), ...Object.values(LIB)].find((e) => e.name.toLowerCase() === String(n).toLowerCase());
  const mm = (l) => [...new Set((l || []).flatMap((m) => (GROUPS[m] ? [m] : newMuscles([m], 1))))];
  const days = (p.days || []).map((d) => ({ id: uid(), name: String(d.name || 'Tag'), cardio: d.cardio && d.cardio.type ? { type: String(d.cardio.type), min: num(d.cardio.min) || 20 } : null, items: (d.items || []).map((i) => {
    let ex = (S.custom[i.ex] || LIB[i.ex]) ? i.ex : byName(i.name)?.id;
    if (!ex) { ex = 'c' + uid(); const eq = EQUIP[i.eq] ? i.eq : 'ma'; S.custom[ex] = { id: ex, name: String(i.name || 'Übung'), eq, prim: mm(i.muskeln), sec: mm(i.halb), ter: mm(i.leicht), perSide: !!i.perSide || eq === 'kh', inc: INC[eq] }; }
    return { ex, sets: Math.min(12, Math.max(1, num(i.sets) || 3)), reps: Math.min(100, Math.max(1, num(i.reps) || 10)), ss: !!i.ss, ...(i.optional || i.opt ? { opt: true } : {}) };
  }) }));
  const np = { id: uid(), name: String(p.name || 'Neuer Plan'), perWeek: num(p.perWeek) || null, goal: GOALS[p.ziel] ? p.ziel : 'beides', days }; S.plans.push(np); S.planId = np.id; S.nextDayId = null; syncGoal(S); return np;
}
function shrink(file, max) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const sq = max <= 320, k = sq ? 1 : Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      if (sq) { const s = Math.min(im.width, im.height); c.width = c.height = max; c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, max, max); }
      else { c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); }
      URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.8)); };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Das Bild lässt sich nicht öffnen.')); }; im.src = u;
  });
}
