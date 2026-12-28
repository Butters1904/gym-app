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
