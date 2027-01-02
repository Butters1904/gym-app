# Gym

Web-App fürs iPhone. Läuft offline, alle Daten bleiben auf dem Handy.

## Aufs iPhone bringen
1. Auf github.com ein öffentliches Repository anlegen, zum Beispiel `gym`.
2. Den Inhalt dieses Ordners hochladen (Add file, Upload files). Im Repository liegt nur der Code, nie deine Trainingsdaten.
3. Settings, Pages, Branch `main`, Ordner `/ (root)`, Save. Nach ein paar Minuten steht dort die Adresse.
4. Die Adresse auf dem iPhone in Safari öffnen, Teilen, „Zum Home-Bildschirm“, „Als Web-App öffnen“ anlassen.
5. Ab dann nur noch das Icon benutzen. Safari und die App auf dem Startbildschirm haben getrennte Daten.

## Update
In `sw.js` und `app.js` dieselbe neue `VERSION` eintragen, Dateien hochladen, fertig. Die App meldet sich mit „Neue Version da“. Die Daten bleiben.

## Daten
`logic.js` beschreibt das Format (`emptyState`, `normalize`). Neue Felder dort ergänzen, nie alte löschen. Für Whoop sind `recovery` und `session.whoop` vorgesehen.

Prüfen: `node test.js`

## Einführung (tour.js)
Der Trainer führt neue Leute durch die echte App mit Beispieldaten. Sie gehört zu jedem Update dazu:
- Ändert sich ein Knopf, eine Seite oder ein Text, den die Einführung zeigt, dort mit anpassen.
- Bei großen Änderungen (neue Funktion, neues Layout, etwas liegt woanders) bekommt der Schritt `neu: 'x.y.0'` und bei Bedarf `nt` mit „Das findest du jetzt hier“. Nach dem Update bietet die App genau diese Schritte an. Neue Leute sehen immer die ganze Einführung.
- `node test.js` schlägt fehl, wenn eine Version `x.y.0` keinen neuen Schritt hat. Gibt es wirklich nichts zu zeigen, in `CHANGES` beim Eintrag `'ohne Einführung'` vermerken.

## Startbildschirm (home.js)
Begrüßung mit Profilbild und die Kacheln (`KACHELN`, `K`). Neue Kachel: in beiden eintragen, fertig. Die Übungen von heute liegen in der Ansicht `tag` in app.js.

## Essen (essen.js, essenui.js, lebensmittel.js)
`essen.js` rechnet, `essenui.js` zeigt an, `lebensmittel.js` enthält die Daten und wird erst beim Suchen geladen.
- Lebensmittel: Bundeslebensmittelschlüssel (BLS) 4.0, Max Rubner-Institut 2025, CC BY 4.0, DOI 10.25826/Data20251217-134202-0. Werte gerundet, häufige Lebensmittel mit einfachem Namen und Portionen.
- Markenprodukte: Open Food Facts, ODbL. Abfrage nur auf Knopfdruck oder mit Strichcode.
- Richtwerte stehen mit Quelle in `NU`, `AMINO` und `SWEET`. Ändert die DGE, das BfR oder die EFSA etwas, dort anpassen.
- Scanner: `scan/`, zxing-wasm 3.1.9, MIT-Lizenz.
- Gespeichert wird in `S.food`, genutzte Lebensmittel mit ihren Werten, damit alte Tage gleich bleiben.
