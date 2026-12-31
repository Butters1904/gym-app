// Der Trainer: alle Sprüche und Rückblicke
const lastPick = {};
const pick = (key, list) => { let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === lastPick[key]) i = (i + 1) % list.length; lastPick[key] = i; return list[i]; };
const daily = (list, salt = 0) => list[(daysBetween('2026-01-01', today()) + salt) % list.length];
const setTxt = (s, ex) => `${s.w ? `${fmt(s.w)}\u00a0kg${ex.eq === 'kh' ? ' pro\u00a0Hand' : ''}\u00a0×\u00a0` : ''}${s.r}${ex.zeit ? (s.r === 1 ? ' Sekunde' : ' Sekunden') : s.w ? '' : s.r === 1 ? ' Wiederholung' : ' Wiederholungen'}`;

const workSetsN = (h) => h[h.length - 1]?.sets.length || 3;

const Coach = {
  home(S, d) {
    if (activePause(S)) return 'Pause ist Pause. Werd gesund, dann geht es weiter.';
    if (!d) return 'Ohne Plan kein Training. Leg einen an.';
    if (!d.items.length) return 'Ein leerer Tag trainiert nichts. Trag Übungen ein.';
    const st = streak(S), hist = d.items.map((i) => ({ i, t: target(S, i.ex, i.reps, i.sets) })).find((x) => x.t.last && x.t.last.w);
    if (!hist) { const f = getEx(S, d.items[0].ex).name; return daily([`Erstes Mal ${f}: Was du heute schaffst, ist ab dann dein Minimum.`, `Heute setzt du die Marke bei ${f}. Nächstes Mal mindestens so viel.`]); }
    const n = getEx(S, hist.i.ex).name, w = fmt(hist.t.min);
    if (hist.t.mode === 'back') return 'Du warst weg. Heute sauber wieder rein, ohne Rekordjagd.';
    if (typeof trDeload === 'function' && trDeload(S)) return 'Leichte Woche. Weniger Sätze, gleiches Gewicht. Danach bist du stärker.';
    if (typeof goalsOpen === 'function') {
      const q = goalsOpen(S).find((x) => x.g.by && d.items.some((i) => i.ex === x.g.ex)), gn = q && getEx(S, q.g.ex).name, gw = q && (q.g.w ? `${fmt(q.g.w)} kg` : `${q.g.r} Wiederholungen`);
      if (q && q.s.st === 'bereit') return `${gn}: Die Kraft für ${gw} ist da. Heute ausgeruht probieren?`;
      if (q && q.s.st === 'hinten') return S.settings.trainer ? `${gn}: Für ${gw} fehlt gerade Tempo. Heute mache ich dir einen Satz mehr.` : `${gn}: Für ${gw} fehlt gerade etwas Tempo. Heute zählt jeder Satz.`;
      if (q && ['kurs', 'vorne'].includes(q.s.st) && daysBetween('2026-01-01', today()) % 2 === 0) return `${gn} ist heute dran. Du bist auf Kurs für ${gw}.`;
    }
    if (hist.t.mode === 'reset') return `${getEx(S, hist.i.ex).name} steht still. Heute etwas leichter, dann baust du neu auf.`;
    const left = Math.max(0, st.goal - st.done), days = 7 - ((day(today()).getDay() + 6) % 7);
    if (left && left >= days && st.n) return `Noch ${left} Trainings, noch ${days} ${days === 1 ? 'Tag' : 'Tage'}. Die Flamme wartet nicht.`;
    return daily([`${n}: Unter ${w} kg gehst du nicht nach Hause.`, `${w} kg bei ${n} hast du schon geschafft. Das ist heute das Minimum.`, 'Schlecht geschlafen? Die Hantel weiß davon nichts.', `Letztes Mal ${w} kg bei ${n}. Weniger gibt es heute nicht.`, 'Keine Lust ist kein Grund. Fang an.']);
  },
  feedback(S, f) {
    if (!f) return null;
    const x = setTxt(f.set, f.ex);
    if (f.type === 'record') {
      const lvl = f.pct >= 10 ? 3 : f.pct >= 4 ? 2 : 1;
      if (lvl >= 2 && /bankdruecken|spoto/.test(f.ex.id) && Math.random() < 0.5) return { lvl, tone: 'gut', head: 'Neuer Rekord', text: `${x}. „Light weight, baby!“, wie Ronnie Coleman sagen würde.` };
      if (lvl >= 2 && /kreuzheben|sumo|trapbar/.test(f.ex.id) && Math.random() < 0.5) return { lvl, tone: 'gut', head: 'Neuer Rekord', text: `${x}. „Yeah buddy!“ Ronnie Coleman wäre stolz.` };
      return { lvl, tone: 'gut', head: 'Neuer Rekord', text: pick('r' + lvl, {
        1: [`${x}. Respekt, du Maschine.`, `${x}. Sauber. Das war ernst.`, `${x}. Genau so. Weiter.`],
        2: [`Was war das denn bitte? ${x}. Du Maschine!`, `${x}. Hat das jemand gefilmt? Du Tier!`, `${x}. Oh mein Gott, bist du stark geworden!`],
        3: [`${x}. Das Gym gehört heute dir, du absolute Maschine!`, `${x}. Einer muss dem Studio sagen, dass die Gewichte ausgehen!`, `${x}. Ich bin sprachlos. Und das passiert mir nie!`]
      }[lvl]) };
    }
    if (f.type === 'joke') return { tone: 'hart', head: 'Zählt nicht', text: pick('j', f.set.r === 1
      ? ['Eine Wiederholung? Das war ein Versuch, kein Rekord. Bild dir nichts drauf ein.', 'Einmal hochgezittert. Fühl dich nicht stark, komm mit vier wieder.']
      : [`${f.set.r} Wiederholungen? Das hat nichts zu bedeuten. Rekord gibt es ab vier.`, `${f.set.r} Stück? Das nenne ich anfassen, nicht drücken. Vier, dann reden wir.`, `${fmt(f.set.w)} kg für ${f.set.r}. Süß. Rekorde fangen bei vier an.`]) };
    if (f.type === 'weak') return { tone: 'hart', head: 'Weniger als letztes Mal', text: pick('w', [`Letztes Mal ${fmt(f.ref.w)} kg. Und heute ${fmt(f.set.w)}? Nächster Satz richtig.`, `${fmt(f.set.w)} kg? ${fmt(f.ref.w)} hast du schon geschafft. Leg drauf.`, `Das kannst du besser, das steht schwarz auf weiß: ${fmt(f.ref.w)} kg.`]) };
    if (f.type === 'rep') return { tone: 'ok', head: f.plus === 1 ? 'Eine mehr als letztes Mal' : `${f.plus} mehr als letztes Mal`, text: pick('p', ['Geht doch.', 'Na also. Weiter so.', 'So sieht Fortschritt aus.']) };
    return null;
  },
  finish(S, s, recs) {
    if (!s.entries.length) return 'Cardio erledigt. Das Herz ist auch ein Muskel.';
    if (recs.length >= 2) return `${recs.length} Rekorde in einem Training. Du Maschine. Nächstes Mal will ich das wieder sehen.`;
    if (recs.length) return 'Rekord geholt. Genau dafür bist du hier.';
    return daily(['Erledigt. Mehr wollte ich nicht hören.', 'Gut. Kein Rekord, aber du warst da.', 'Fertig. Iss was, schlaf, komm wieder.'], S.sessions.length);
  },
  trophy(t) {
    if (t.quote) return `„${t.quote}“ ${t.who}`;
    if (t.ultra) return 'Die stand nirgends. Die kennt fast keiner. Ich verneige mich, und das mache ich sonst nie.';
    return { 0: 'Du hast es dir vorgenommen und geliefert. So geht das.', 1: pick('t1', ['Bronze. Ein Anfang. Werd nicht bequem.', 'Schön. Jetzt will ich Silber sehen.', 'Verdient. Weiter.']), 2: pick('t2', ['Silber. Langsam nehme ich dich ernst.', 'Das schaffen nicht viele. Respekt.']), 3: pick('t3', ['Gold. Du bist eine Maschine, und das sage ich nicht oft.', 'Gold! Häng dir das an die Wand.']), 4: 'Platin. Ich habe dir nichts mehr beizubringen. Fast nichts.' }[t.stufe];
  },
  // Kommentar zur Pause, nur bei Ausreißern und höchstens einmal pro Übung
  rest(sec, ex) {
    const h = heavy(ex), z = REST[h], t = mmss(sec);
    if (sec < 60) return { tone: 'hart', head: `Nur ${t} Pause`, text: h ? pick('ps', ['Zu kurz. Für schwere Sätze brauchst du zwei bis fünf Minuten, sonst fehlt dir die Kraft.', 'Hetz nicht. Mit längerer Pause schaffst du mehr Wiederholungen, und die zählen.']) : 'Unter einer Minute verschenkst du etwas. Nimm dir anderthalb.' };
    if (sec > z.max + 60) return { tone: 'hart', head: `${t} Pause`, text: h ? pick('pl', ['Bis fünf Minuten ist alles gut. Danach wird nur noch die Hantel kalt.', 'Lange Pause ist erlaubt. Das hier war ein Urlaub.']) : pick('pi', [`${t} für ${ex.name}? Das ist kein Training, das ist ein Kaffeekränzchen.`, 'Bei der Übung reichen zwei Minuten. Der Rest ist Quatschen.']) };
    return null;
  },
  // Kommentar zur Reserve (nur mit dem Schalter im Profil): 0 = nichts ging mehr, 3 = drei oder mehr
  reserve(rir, ex, letzter) {
    if (rir >= 3) return { tone: 'hart', head: 'Drei oder mehr übrig', text: pick('re3', ['Dann war das Aufwärmen. Leg Gewicht drauf.', 'Und warum hast du dann aufgehört? Nächstes Mal schwerer.']) };
    if (heavy(ex)) return rir === 0 ? { tone: 'hart', head: 'Alles rausgeholt', text: pick('reh', ['Ego-Tag, was? Einmal ist in Ordnung. Sonst lässt du bei schweren Übungen eine oder zwei drin.', 'Mutig. Bei schweren Übungen reicht mir knapp davor.']) } : { tone: 'ok', head: `${rir === 1 ? 'Eine' : 'Zwei'} übrig`, text: 'Genau richtig für eine schwere Übung.' };
    if (rir === 0) return { tone: 'ok', head: 'Alles rausgeholt', text: pick('re0', ['So will ich das sehen.', 'Nichts übrig. Sauber.']) };
    return letzter && rir === 2 ? { tone: 'hart', head: 'Zwei übrig', text: 'Im letzten Satz einer kleinen Übung darfst du bis zum Ende gehen.' } : { tone: 'ok', head: `${rir === 1 ? 'Eine' : 'Zwei'} übrig`, text: 'Passt. Knapp davor reicht.' };
  },
  // Tipps bei Stillstand, passend zur Übung und zu den eigenen Zahlen. Der erste ist der wichtigste; hilft er nicht, rückt der nächste nach.
  tips(S, id, p) {
    const ex = getEx(S, id), hv = heavy(ex), { w, r } = { w: p.top.w || 0, r: p.top.r }, h = history(S, id), n0 = Math.max(1, workSetsN(h)), out = [];
    const pull = ['klimmzuege', 'klimmzuege_unter', 'klimmzuege_neutral'].includes(id), area = areaOf(ex.prim[0]), from = addDays(today(), -27), list = S.sessions.filter((x) => x.date >= from), first = sorted(S)[0]?.date || today();
    const weeks = Math.min(4, Math.max(1, (daysBetween(first, today()) + 1) / 7)), wk = Math.round((areaSets(S, list)[area] || 0) / weeks);
    const ps = mean(rests(S, S.sessions).filter((x) => x.ex === id).slice(-8).map((x) => x.sec)), rv = h.flatMap((x) => x.sets).filter((x) => x.rir != null).slice(-6), min = REST[hv].min;
    if (ps && ps < min) out.push({ head: 'Länger Pause machen', text: `Du machst hier im Schnitt ${mmss(Math.round(ps))}. Nimm dir mindestens ${mmss(min)}, dann geht im nächsten Satz mehr.`, why: 'Trainierte Männer wurden mit 3 Minuten Pause stärker als mit 1 Minute.', src: 'Schoenfeld und andere, 2016' });
    if (rv.length >= 3 && mean(rv.map((x) => x.rir)) >= 2.5) out.push({ head: 'Näher ans Ende gehen', text: 'Du hörst oft auf, wenn noch drei gehen. Mach weiter, bis nur noch eine oder zwei drin sind.', why: 'Je näher am Ende, desto mehr Muskelaufbau. Für reine Kraft war der Unterschied klein.', src: 'Robinson und andere, 2024, 55 Studien' });
    if (pull) {
      const many = { head: 'Mehr Sätze, weniger pro Satz', text: `Mach ${Math.max(5, n0 + 2)} Sätze mit ${Math.max(1, Math.floor(r / 2))}, statt jeden bis zum Ende. Nach drei bis vier Wochen testest du wieder, wie viele am Stück gehen.`, why: 'So steigert das US Marine Corps Klimmzüge: viele Sätze, höchstens halb so viele wie dein Maximum, selten bis zum Ende.', src: 'Klimmzug-Leitfaden des US Marine Corps, 2016' };
      const neg = { head: 'Langsam ablassen', text: 'Häng am Schluss einen Satz dran: hochspringen und etwa fünf Sekunden lang ablassen, drei- bis fünfmal.', why: 'Hilft, wenn normale kaum gehen. In einer Untersuchung über zwölf Wochen kam am Ende dasselbe raus wie mit normalen Klimmzügen, nur langsamer. Viele brachen sie aber ab.', src: 'Eric Martin, California State University Monterey Bay' };
      const kg = { head: 'Gewicht dranhängen', text: `Mach die ersten zwei Sätze mit ${fmt(ex.inc)} bis ${fmt(ex.inc * 2)} kg am Gürtel, danach normal weiter.`, why: 'Schweres Training steigert die Maximalkraft mehr als leichtes.', src: 'Schoenfeld und andere, 2017' };
      out.push(...(r <= 4 ? [many, neg] : r >= 12 ? [kg, many] : [many, kg]));
    } else if (ex.zeit) {
      if (r >= 60) out.push({ head: 'Schwerer statt länger', text: `${r} Sekunden sind stark. Mach es schwerer, zum Beispiel mit Gewicht oder einer härteren Variante, und halt dafür kürzer.`, why: 'Für Kraft bringt mehr Widerstand mehr als lange leichte Belastung.', src: 'Schoenfeld und andere, 2017' });
    } else if (ex.eq === 'kg' && !w) {
      if (r >= 15) out.push({ head: 'Schwerer statt mehr', text: `${r} am Stück sind viel. Nimm Gewicht dazu oder eine schwerere Variante, bei der nur 8 bis 12 gehen.`, why: 'Für Kraft bringt mehr Widerstand mehr als viele leichte Wiederholungen. Muskeln wachsen mit beidem.', src: 'Schoenfeld und andere, 2017' });
    } else {
      const one = w * (1 + r / 30), big = Math.floor((one / (1 + 5 / 30)) * 0.98 / ex.inc) * ex.inc, back = [...BACKLIFTS, 'rdl', 'kreuzheben_gestreckt', 'good_mornings'].includes(id), jump = w ? Math.round((ex.inc / w) * 100) : 0;
      if (jump > 5) out.push({ head: 'Erst Wiederholungen, dann Gewicht', text: `Von ${fmt(w)} auf ${fmt(w + ex.inc)} kg sind es gleich ${jump} %. Bleib bei ${fmt(w)} kg, bis in jedem Satz ${r + 2} gehen. Dann hoch.`, why: 'Mehr Wiederholungen oder mehr Gewicht: Beides brachte in acht Wochen fast gleich viel.', src: 'Plotkin und andere, 2022' });
      if (hv && !back && r >= 7 && big > w) out.push({ head: 'Ein schwerer Satz zuerst', text: `Fang nach dem Aufwärmen mit ${fmt(big)} kg für etwa 5 an, wenn die Technik sitzt. Danach deine normalen Sätze.`, why: 'Schweres Training steigert die Maximalkraft mehr als leichtes.', src: 'Schoenfeld und andere, 2017' });
      if (jump <= 5) out.push({ head: 'Erst Wiederholungen, dann Gewicht', text: `Bleib bei ${fmt(w)} kg und hol dir in einem Satz eine Wiederholung mehr. Nächstes Mal im zweiten. Gehen überall ${r + 1}, kommt Gewicht drauf.`, why: 'Mehr Wiederholungen oder mehr Gewicht: Beides brachte in acht Wochen fast gleich viel.', src: 'Plotkin und andere, 2022' });
    }
    if (wk < 12) out.push({ head: 'Ein Satz mehr', text: `${AREAS[area][0]}: zuletzt etwa ${wk} ${wk === 1 ? 'Satz' : 'Sätze'} pro Woche. Mach hier ${n0 + 1} statt ${n0}.`, why: 'Mehr Sätze pro Woche brachten etwas mehr Kraft. Der Unterschied war klein, aber messbar.', src: 'Ralston und andere, 2017, neun Studien' });
    if (p.n >= 6 || !out.length) out.push({ head: 'Übung eine Zeit lang tauschen', text: 'Nimm für vier bis sechs Wochen eine ähnliche Übung für denselben Muskel, dann komm zurück.', why: 'Geplanter Wechsel kann Kraft und Muskeln helfen. Ständig wild zu wechseln bremst eher.', src: 'Kassiano und andere, 2022' });
    // Das Ziel des Plans entscheidet über die Reihenfolge
    const goal = goalOf(plan(S)), rank = (q) => (q.head.startsWith('Länger Pause') || q.head.startsWith('Näher ans') ? 0 : goal === 'kraft' && q.head.startsWith('Ein schwerer') ? 1 : goal === 'muskeln' && q.head === 'Ein Satz mehr' ? 1 : goal === 'muskeln' && q.head.startsWith('Ein schwerer') ? 3 : 2);
    out.sort((q, z) => rank(q) - rank(z));
    const k = Math.floor((p.n - STUCK) / 2) % out.length; return [...out.slice(k), ...out.slice(0, k)].slice(0, 3);
  },
  restVerdict(l) {
    const hv = mean(l.filter((x) => x.heavy).map((x) => x.sec)), is = mean(l.filter((x) => !x.heavy).map((x) => x.sec));
    if (hv && hv < 120) return `Bei schweren Übungen nur ${mmss(Math.round(hv))}. Nimm dir zwei bis fünf Minuten, dann schaffst du mehr.`;
    if (hv && hv <= 300) return `${mmss(Math.round(hv))} bei schweren Übungen. Genau richtig, lange Pausen sind da kein Faulsein.${is && is > 240 ? ' Bei den kleinen Übungen darfst du aber schneller weitermachen.' : ''}`;
    if (hv) return `${mmss(Math.round(hv))} bei schweren Übungen. Schadet nicht, bringt über fünf Minuten aber kaum noch etwas. Du kämst schneller nach Hause.`;
    if (is && is < 60) return 'Unter einer Minute ist auch bei kleinen Übungen zu kurz.';
    return is ? 'Passt so für kleine Übungen.' : '';
  },
  // Fazit für Woche, Monat oder Jahr: ein paar kurze Sätze
  recap(S, p) {
    const s = stats(S, p), running = p.to >= today() && !(p.to === today()), prev = stats(S, period(p.kind, -1, p.from)), out = [];
    const word = { week: 'Woche', month: 'Monat', year: 'Jahr' }[p.kind], paused = pausedIn(S, p.from, p.to);
    if (!s.count) return [paused ? 'Du warst krank. Das zählt nicht gegen dich.' : running ? `Noch kein Training ${p.kind === 'week' ? 'diese Woche' : 'in diesem Zeitraum'}. Worauf wartest du?` : 'Kein einziges Training. Dazu sage ich nichts.'];
    const N = (n) => `${n} ${n === 1 ? 'Training' : 'Trainings'}`;
    if (p.kind === 'week') {
      const g = goalFor(S, p.from);
      if (s.count >= g) out.push(s.count > g && g ? `${N(s.count)} bei einem Ziel von ${g}. Übererfüllt. Stark.` : `${s.count} von ${g}. Ziel erreicht, die Flamme brennt.`);
      else if (running) out.push(`${s.count} von ${g}. Die Woche läuft noch, also los.`);
      else out.push(paused ? `${s.count} von ${g}. Du warst krank, die Flamme bleibt eingefroren.` : `${s.count} von ${g}. ${g - s.count === 1 ? 'Eins fehlt' : `${g - s.count} fehlen`}. Das akzeptiere ich nicht noch mal.`);
    } else {
      const d = prev.count ? s.count - prev.count : null;
      out.push(`${N(s.count)}${d === null || running ? '' : d > 0 ? `, ${d} mehr als im ${word} davor. Gut.` : d < 0 ? `, ${-d} weniger als im ${word} davor. Erklär mir das.` : `, genau wie im ${word} davor`}${d === null || running || d === 0 ? '.' : ''}`);
    }
    if (s.records.length) { const r = s.records.reduce((a, b) => ((b.from.w ? b.w / b.from.w : 1) > (a.from.w ? a.w / a.from.w : 1) ? b : a)); out.push(`${s.records.length === 1 ? 'Ein Rekord' : s.records.length + ' Rekorde'}, der größte: ${getEx(S, r.ex).name} mit ${setTxt(r, getEx(S, r.ex))}.`); }
    if (!running) {
      const next = { week: 'Nächste Woche', month: 'Nächsten Monat', year: 'Nächstes Jahr' }[p.kind];
      const stuck = stagnant(S, p.from, p.to)[0], weak = planAreas(S).map((m) => [m, s.muscles[m] || 0]).sort((a, b) => a[1] - b[1])[0];
      const full = p.kind !== 'week' || s.count >= goalFor(S, p.from);
      if (p.kind === 'week' && weak && weak[1] < 6 && full) out.push(`${AREAS[weak[0]][0]}: ${weak[1] ? `nur ${fmt(weak[1], 1)} Sätze` : 'kein einziger Satz'}. ${next} machst du da mehr.`);
      else if (stuck) out.push(`${getEx(S, stuck).name}: vier Trainings ohne Steigerung. Mein Tipp dazu steht in der Übung.`);
      else if (p.kind !== 'week' && weak && full) out.push(`Am wenigsten kam ${AREAS[weak[0]][0]} dran, mit ${fmt(weak[1], 1)} Sätzen. ${next} mehr davon.`);
      else if (full) out.push(`${next} genauso. Nur schwerer.`);
    }
    return out;
  }
};
