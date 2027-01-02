# Setwerk – Entwicklungs-Logbuch

Gedächtnis für die tägliche Weiterentwicklung: was erledigt ist, was als Nächstes kommt, was offen ist.
Jeder Durchlauf arbeitet auf einem eigenen Branch `claude/JJJJ-MM-TT-kurzbeschreibung` und öffnet einen Pull Request gegen `main`. Finn entscheidet über das Mergen.

## Pflichtschritte (Kurzfassung)
- Änderungen in `app/` → `VERSION` in `app/sw.js` hochzählen (aktuell: `setwerk-app-v38`).
- Neue Dateien in `app/` → auch in die `SHELL`-Liste von `app/sw.js` (sonst nicht offline verfügbar).
- Nach jeder Änderung in `app/` (nach dem Hochzählen in `sw.js`): `python3 tools/build-version.py` → schreibt `app/version.json`. Darüber holen sich Mac- und Windows-App das Update automatisch. Neue Dateien in `app/` in die Liste in `tools/build-version.py` eintragen (die Build-Skripte nutzen dieselbe Liste).
- Änderungen an `index.html` → `python3 tools/build-en.py`.
- Neue Texte → englische Übersetzung in `app/i18n.js` (Wörterbuch, Zahlen als `{n}`).
- `APP_VERSION` (app/extra.js), Releases, Installer, `config.js` und Rechtstexte nicht anfassen.

## Für nächstes Release
- (noch nichts)
- Hinweis: Update-Hinweis in Mac/Windows vergleicht jetzt mit max(Shell-Version, geladene Web-Version) – so nervt ein unveränderter Mac-Installer nicht mit „Neue Version“.

## Releases
- **2.0.0** (2026-12-25; zuerst als 1.7.0 vorbereitet, Finn hat das GitHub-Release als „2.0.0“ veröffentlicht → Version angeglichen; auf Finns Wunsch: „merge das, release das“): alle PRs #8–#21 gemergt. Setwerk Pro, Must-Plays/Pins/Nicht-spielen, Wünsche & No-Gos pro Gig + Wunschliste vom Gastgeber, Set-Uhrzeiten + Set-Länge, Track-Editor mit Tap-Tempo, Live: Fremder Track + Tastatur, Brücken im Set, Kalender-Export, barrierefreie Tabs. `APP_VERSION` 2.0.0, „Neu in Setwerk“-Text (DE/EN), Versionsangaben auf der Website. Der nie veröffentlichte 1.6.0-Entwurf ist darin aufgegangen.
- **1.6.0** (vorbereitet 2026-12-03, auf Finns Wunsch): Übergangs-Check, Brücken-Tracks, Barrierefreiheit, fehlende englische Übersetzungen. `APP_VERSION` 1.6.0, „Neu in Setwerk“-Text, Versionsangaben auf der Website.

## Erledigt
### 2027-01-02 – 📚 Bibliothek: alle Tracks & sortierbar
- Vorher zeigte die Tabelle nur die ersten 600 Tracks. Jetzt **virtuelles Scrollen**: nur die sichtbaren Zeilen (+15 Puffer) stehen im DOM, Abstandszeilen oben/unten (`.vpad`); Zeilenhöhe wird einmal gemessen. Getestet mit 20.000 Tracks (≈ 30 Zeilen im DOM, Render ≈ 0,4 s).
- **Spalten sortierbar** per Klick auf die Überschrift (aufsteigend ▲ → absteigend ▼ → aus), `aria-sort`, Tastatur-bedienbar, Sortierung wird gemerkt (`setwerk.libSort`). Tonart sortiert nach Camelot (1A, 1B, 2A …), ohne Tonart ans Ende. Kopfzeile bleibt beim Scrollen stehen.
- `libListIds()` liefert die ganze gefilterte/sortierte Liste → Track-Editor „Speichern & nächster“ und „Bibliothek abspielen“ laufen jetzt durch alle Tracks, nicht nur die gezeichneten. BPM-Bereich ohne `Math.min(...)` (kein Stack-Überlauf bei riesigen Libraries).

### 2027-01-01 – 📱 Trackliste im Set auf dem Handy kompakter
- Auf schmalen Bildschirmen (≤ 600 px) zeigt jede Set-Zeile nur noch **▶ und ⋯**; ⋯ klappt 📌 ↑ ↓ ⇄ ✕ in großen Tipp-Knöpfen auf (`aria-expanded`, Fokus springt auf 📌). Der offene Zustand bleibt beim Neuzeichnen erhalten (`trOpen`), auch wenn der Track mit ↑/↓ wandert.
- Geschlossen passt die Zeile in zwei Zeilen statt drei (BPM, Tonart, Energie und ▶ ⋯ in einer Reihe). Desktop unverändert.

### 2026-12-31 – 🌙 Kapitelplanung: verschieben & Uhrzeiten
- Kapitel-Editor (Set-Builder → „In Kapiteln planen“): Reihenfolge per **Ziehen am ⠿** (Maus) oder mit **↑ ↓** (Handy, Tastatur – Fokus bleibt auf dem Knopf), Hinweis per Toast.
- Unter jeder Zeile: **„🕙 Peak ab 2:00 · bis 3:30“** (ab Set-Beginn) bzw. mit Uhrzeit **„ab 00:00 · bis 01:30“**, sobald oben der optionale **„🕙 Set-Beginn“** gesetzt ist; Summenzeile mit „22:00–02:00“.
- Der Set-Beginn (`state.chStart`, gespeichert) wird beim Bauen mit Kapiteln als Set-Beginn übernommen → Uhrzeiten in Trackliste/PDF stimmen sofort.

### 2026-12-30 – 🩹 Set reparieren: ⇄ Tracks tauschen
- Das Fenster „Ganzes Set reparieren“ hat jetzt oben zwei Modi: **„🌉 Brücken einfügen – Set wird länger“** und **„⇄ Tracks tauschen – Länge bleibt gleich“** (Standard: Brücken, wenn es welche gibt, sonst Tauschen).
- Tauschen (`swapPlan`): prüft für jeden schwachen Übergang beide beteiligten Plätze, sucht im Pool (ohne „Nicht spielen“, ohne doppelte Songs) den Track mit dem besten schwächeren Nachbar-Übergang; Bedingung: mind. +8 gegenüber dem schwachen Übergang und besser als der jetzige Track. **Gepinnte Tracks und Must-Plays werden nie getauscht**; benachbarte Plätze werden nicht doppelt geplant.
- Anzeige „⇄ raus: … → rein: …“, alter → neuer Wert, Häkchen; ein ↶ Rückgängig macht alles zurück. DE/EN, Desktop + Handy getestet.

### 2026-12-29 – 🥁 Live-Kiste auch in der Mac-/Windows-App
- Die Live-Kiste-Dateien (`live-kiste/*` außer `sw.js`/`README.md`) stehen jetzt in der Dateiliste von `tools/build-version.py` → sie stecken in künftigen Installern **und kommen per Auto-Update in schon installierte Apps** (Updater laden `../<url>` und legen Unterordner an).
- `kiste.js` öffnet die Live-Kiste jetzt auch in der Desktop-App als Vollbild in Setwerk (vorher: Link in den Browser). Schließen über „← Setwerk“: Nachricht wird über die Quelle (iframe) geprüft statt über den Origin (setwerk:// in der Mac-App).
- `gate.js`: Supabase-Skript-Fallback `../vendor/…` (Desktop-Ordneraufbau), Rücksprung-Adresse für Mails in der Desktop-App = setwerk-app.de. `index.html`: Rechtstexte als feste Adressen, Service Worker nur über http(s). Mac-Shell: MIME-Typen für woff2/txt (greift ab dem nächsten Mac-Build).
- Live-Kiste-Cache-Name auf `live-kiste-20261229a` geändert.
- **Fix (gleicher Tag):** iframe lädt `../live-kiste/index.html` statt des Ordners – Mac-Scheme-Handler und WebView2-Virtual-Host liefern für Ordner kein index.html (Finn sah nur ein ✕). Test jetzt mit einem Server ohne Ordner-Index (`scratchpad/desk/strict.py`).

### 2026-12-29 – Anmeldung: verständliche Meldung statt „Failed to fetch“
- Befund: `hyxwzicmvqbxhokkbkbm.supabase.co` liefert NXDOMAIN – das Supabase-Projekt ist pausiert oder gelöscht (erklärt auch die ausbleibenden Code-/Bestätigungs-Mails). **Finn muss es im Supabase-Dashboard wiederherstellen („Restore project“).** config.js bleibt unverändert.
- Netzwerkfehler bei Einloggen/Registrieren/Code/Passwort zeigen jetzt einen klaren Hinweis (DE/EN) statt der technischen Meldung.

### 2026-12-29 – Downloads direkt von setwerk-app.de
- Problem: Das GitHub-Release „2.0.0“ wurde ohne Dateien veröffentlicht → `releases/latest/download/…` lieferte 404, die Download-Knöpfe gingen ins Leere.
- Lösung: Installer liegen jetzt in `download/` – Version 2.0.0 (Mac + Windows aus dem erfolgreichen Build von PR #31, inkl. Auto-Update-Test). Links in `index.html`, `en/index.html`, `README.md` zeigen auf `https://setwerk-app.de/download/…`.
- Bei einem künftigen Release die Dateien in `download/` ersetzen (oder wieder auf GitHub-Releases umstellen, sobald dort Dateien hängen).

### 2026-12-29 – ♿ Fokus in Fenstern & 🏁 Set-Ende im Booth-Modus
- **Alle Fenster** (`.modal`, auch `#installHelp` per `hidden`, und der Booth-Modus) bekommen zentral in `extra.js` `role=dialog`, `aria-modal` und eine Überschrift als `aria-labelledby`; der Fokus springt beim Öffnen ins Fenster, **Tab/Shift+Tab bleiben drin**, und nach dem Schließen kehrt er zum auslösenden Knopf zurück (auch wenn der Knopf beim Neuzeichnen ersetzt wurde – Wiederfinden über `data-*`/`id`).
- **Booth-Modus:** Ist im Live-Tab „⏱ Ende um“ gesetzt, zeigt die Kopfzeile „🏁 01:00 · Set passt“ / „Set 12 min zu lang“ / „noch 8 min Platz“ / „Zeit ist um“ (Restzeit vs. restliche Set-Länge, ±5 min = passt), aktualisiert sich jede Sekunde.

### 2026-12-28 – ⏱ Set-Ende im Live-Assistenten
- Neue Karte **„⏱ Set-Ende“** im Live-Tab: „Ende um“ eintragen (oder per Knopf das Ende des heutigen Gigs übernehmen: Beginn + Länge; nach Mitternacht zählt der Gig vom Vortag bis 8 Uhr).
- Zeigt **„⏳ Noch 1:49 h · ca. 27 Tracks“** (Trackanzahl aus der Durchschnittslänge der gespielten Tracks, sonst Minuten pro Track aus dem Set-Builder) und aktualisiert sich alle 20 s.
- Letzte 20 min: **„🏁 Endspurt“** mit „🔥 Mit Knall enden“ / „🌙 Sanft ausklingen“ (setzt die Energie-Richtung der Vorschläge); letzte 5 min: „Letzter Track!“; danach „⏰ Zeit ist um – seit X min“.
- **+15 min** verlängert spontan, ✕ entfernt das Ende. Gespeichert in `state.live.end`. Basiert auf PR #28.

### 2026-12-27 – Wunschliste: selbst zuordnen & 🛒 Einkaufsliste
- Import-Fenster: jede Zeile hat **„✎ Ändern“** bzw. bei nicht gefundenen Songs **„🔎 Zuordnen“** – Suchfeld mit den 6 besten Treffern aus der Bibliothek (Enter nimmt den ersten, Escape schließt), „✗ Nicht zuordnen“. Gewählte Treffer sind als „von dir gewählt“ markiert.
- Nicht gefundene Wünsche landen nicht mehr in den Notizen, sondern als `g.wishMissing` auf der **🛒 Einkaufsliste** in der Gig-Karte (Wunschliste-Bereich): „⬇ Einkaufsliste“ (.txt mit ☐), „📋 Kopieren“, „✕“ (mit Rückfrage) leeren.
- Wird ein fehlender Song später gekauft und importiert, erkennt die Gig-Karte das automatisch: **„✅ 1 Wunsch ist jetzt in deiner Bibliothek · ⭐ Als Wünsche übernehmen“**.
- No-Gos ohne Treffer und Momente kommen weiter in die Notizen. Basiert auf PR #27 (Branch `claude/2026-12-26-set-reparieren`).

### 2026-12-26 – 🩹 Ganzes Set reparieren
- Im Set-Builder erscheint unter „⏱ Länge“ die Leiste **„🩹 N schwache Übergänge · Ganzes Set reparieren“**, sobald ein Übergang unter 65 liegt.
- Fenster: für jeden schwachen Übergang der beste Brücken-Track (mit den echten Energie-Zielen des Sets nachgerechnet, mind. +8 Punkte, kein Song doppelt, „Nicht spielen“ wird beachtet), alter → neuer Wert, Häkchen zum Abwählen, Hinweis „+N Tracks · ca. X min länger“.
- „Brücken einfügen“ fügt alles in einem Schritt ein (Kapitel, Energie-Ziele, Pool werden mitgezogen) – ein ↶ Rückgängig macht alles zurück. Einfügen-Logik als `insertAt()` mit dem einzelnen „🌉 Im Set einfügen“ geteilt.
- Fenster mit Escape schließbar, Fokus kehrt zurück. DE/EN, Desktop + Handy getestet.
### 2026-12-27 – Reels 12–14
- `marketing/reels/12-echo-out.html` (Tipp: Echo-Out in 4 Schritten + Übergangs-Check/Brücken), `13-warmup-peak.html` (Tipp: Warm-up vs. Peak-Time, 3 Fehler + Energiekurven „Stetiger Aufbau“/„Peak Time“), `14-wunschliste.html` (Feature: Wunschliste vom Brautpaar → Must-Plays/No-Gos).
- Captions, Hashtags und Posting-Plan (Di 29.12./Mi–Do 30./31.12./Sa 2.1.) in `marketing/TEXTE.md`. App-Code unverändert.

### 2026-12-25 – Anmelden mit Passwort & Registrieren
- Konto-Fenster mit zwei Reitern **Einloggen / Registrieren** (E-Mail + Passwort, Auge zum Anzeigen, Wiederholung, Alter/AGB-Haken beim Registrieren).
- Registrieren über `signUp`; ist in Supabase „Confirm email“ an, folgt der Schritt „E-Mail bestätigen“ (Code `type:'signup'` oder Link).
- „Passwort vergessen? Mit Code per E-Mail anmelden“ = bisheriger Code-Login als Rückfall. Bestehende Konten melden sich so an und legen unter „Dein Konto → 🔑 Passwort festlegen“ ein Passwort fest (`updateUser`).
- Offen (nur Finn, Supabase-Dashboard): Authentication → Providers → Email: „Confirm email“ an lassen; Vorlage „Confirm signup“ um `{{ .Token }}` ergänzen. Datenschutzerklärung erwähnt evtl. nur den Code-Login → auf Wunsch anpassen.

### 2026-12-25 – Live-Kiste in Setwerk (auf Finns Wunsch)
- Neuer Ordner `live-kiste/`: eigenständige Groovebox (eigener Service Worker, eigenes Manifest). Wird außerhalb dieses Repos gebaut, hier nicht von Hand ändern.
- Zugang nur mit Setwerk-Konto (`live-kiste/gate.js`, gleiche Supabase-Sitzung) oder über Finns persönlichen Link. Im Code steht davon nur die SHA-256-Prüfsumme.
- Neue Datei `app/kiste.js` (SHELL + `tools/build-version.py`): Tab „Live-Kiste“, Kachel auf Home, Vollbild-Fenster. In der Mac-/Windows-App öffnet sie sich im Browser.
- `app/sw.js` löscht die Caches `live-kiste-*` nicht mehr mit. SW v25, Englisch in `app/i18n.js`.
- Offen: Datenschutzerklärung und Nutzungsbedingungen nennen als Konto-Funktionen bisher nur DJ-Schule und „Meine Dateien“.

### 2026-12-25 – Wunschliste vom Gastgeber (Branch `claude/2026-12-25-wunschliste`, gestapelt auf #20)
- Neue Datei `app/wunsch.js` (SHELL + `tools/build-version.py`). Gig-Karte → „📨 Wunschliste vom Gastgeber“ (aufklappbar, bleibt nach dem Neuzeichnen offen).
- **📨 Formular herunterladen**: eigenständige HTML-Datei (DE/EN nach App-Sprache, Setwerk-Optik, kein Internet, keine externen Dateien, Gig-Name/Datum/DJ-Name escaped). Gastgeber trägt Name, Wünsche, No-Gos und besondere Momente ein → „Antwort-Datei speichern“ lädt `…setwerk.json` herunter; zusätzlich Text zum Kopieren, falls Download nicht klappt.
- **📥 Antwort importieren**: Datei wählen oder Text einfügen. Abgleich mit der Bibliothek (`matchLine`): normalisiert (Akzente, „(… Mix)“, feat./&/x), „Artist – Titel“ in beiden Reihenfolgen, „von/by“, Nummerierung, Präfix-Toleranz; Schwelle 0,72 und Titel ≥ 0,6. Vorschau mit Häkchen, dann „In den Gig übernehmen“ → `g.must`/`g.ban` (ohne Doppelte, Wunsch schlägt No-Go), nicht gefundene Songs + Momente in die Gig-Notizen (keine doppelten Einträge bei erneutem Import).
- Englisch in `app/i18n.js` (Wörterbuch + Muster), CSS in `app/index.html`, SW v23.
- Getestet: Playwright Desktop + Handy, DE + EN; Formular ohne externe Verweise, leeres Formular → Hinweis, Antwort-Download, Import per Datei und per Text, 3/5 Wünsche + 1/2 No-Gos korrekt (inkl. Kleinschreibung, vertauscht, „von“), Fremdsongs unerkannt, doppelter Import ohne Dubletten, ungültige Datei → Hinweis, Gig-Set enthält Wünsche und keine No-Gos; Regression (Set, 4 Exporte, Live, Übergangs-Check, Tabs, Fremder Track, Track-Editor, Länge, Must/Ban/Uhrzeiten/Gig-Wünsche/Brücken/Kalender/Pro) ohne Fehler.

### 2026-12-24 – Barrierefreie Tabs + Kontrast (Branch `claude/2026-12-24-tabs-barrierefrei`, gestapelt auf #19)
- Hauptnavigation ist jetzt eine echte ARIA-Tableiste: `role=tablist/tab/tabpanel`, `aria-selected`, `aria-controls`/`aria-labelledby`, Roving-Tabindex (nur der aktive Tab ist per Tab-Taste erreichbar). ←/→ (mit Umlauf), Pos1/Ende wechseln den Tab; auf dem Handy scrollt die Leiste mit.
- Ein zentraler Klick-Handler (`selectTab`) für alle Tabs, auch für den nachträglich eingefügten Tab „Dateien“ (account.js ruft `tabsInit()`). `goTab()` (Knöpfe auf der Seite, z. B. Home-Aktionen, „Set bauen“ in Crates) setzt den Fokus ins neue Panel, damit Screenreader und Tastatur dort weitermachen.
- `--muted` von #8b93a7 auf #98a0b3: Kontrast jetzt ≥ 5 : 1 auf allen Flächen (vorher 4,3 : 1 auf `--line`).
- SW v22, version.json. Keine neuen Texte.
- Getestet: Playwright Desktop + Handy, DE + EN; Rollen/IDs, Pfeiltasten/Umlauf/Pos1/Ende, Tab verlässt die Leiste, Klick, goTab-Fokus, Hash-Links, Tab „Dateien“; Regression (Set, 4 Exporte, Live, Übergangs-Check, Fremder Track, Track-Editor, Länge, Must/Ban/Uhrzeiten/Gig-Wünsche/Brücken/Kalender/Pro) ohne Fehler.

### 2026-12-23 – Live: Fremder Track (Branch `claude/2026-12-23-fremder-track`, gestapelt auf #18)
- Live-Assistent, linke Karte: aufklappbar „🎧 Läuft ein Track, den du nicht hast?“ – BPM (Feld, 🥁 Tippen ab 4 Schlägen, ½/×2), Tonart (Camelot-Auswahl oder „? unbekannt“), Energie 1–10, optional Name. „Als ‚läuft gerade‘ setzen“ macht daraus den aktuellen Track (`state.live.cur='ext'`, Werte in `state.live.ext`, bleibt nach Neuladen).
- Vorschläge, Energie-Richtung und Tasten 1–9 funktionieren wie bei eigenen Tracks (`liveCur()` liefert einen virtuellen Track). Der fremde Track landet nicht in „Gespielt“ und nicht in „Als Set übernehmen“; ↶ geht zum letzten eigenen Track zurück; „✏️ Ändern“ öffnet das Formular wieder.
- i18n: neues Muster für Pills mit unbekannter Tonart („?→6A Key unbekannt“ → „Key unknown“), englische Texte, SW v21.
- Getestet: Playwright Desktop + Handy (Touch), DE + EN; Tippen, ½/×2, ohne BPM kein Setzen, Vorschläge sinnvoll (8A/126 → 8A/7A um 124–129), Taste 1, unbekannte Tonart, Ändern, Rückgängig, Neuladen; Regression (Set, 4 Exporte, Live, Übergangs-Check, Track-Editor, Länge, Must/Ban/Uhrzeiten/Gig-Wünsche/Brücken/Kalender/Pro) ohne Fehler.

### 2026-12-22 – Track bearbeiten + Tap-Tempo (Branch `claude/2026-12-22-tap-tempo`, gestapelt auf #17)
- Neue Datei `app/tap.js` (in SHELL + `tools/build-version.py`): ✏️ in jeder Zeile der Bibliothek öffnet einen Editor für **BPM, Tonart, Genre**. Tracks ohne BPM zeigen in der BPM-Spalte den Knopf „⚠️ BPM“ – vorher fielen sie stillschweigend aus jedem Set.
- **🥁 Tap-Tempo**: im Takt tippen (Knopf per Pointer, Leertaste oder T), ab 4 Schlägen BPM aus bis zu 16 Schlägen, nach 2 s Pause Neustart; Wert landet direkt im BPM-Feld. **½ / ×2** für Half-/Double-Time. Mit verbundenem Musikordner „▶ Anhören“ zum Mittippen.
- Tonart als Text (8A, Am, F#m, 4d … über `parseKey`) oder per Camelot-Raster (12×2, auf dem Handy 6 Spalten), Genre mit Vorschlägen aus der Bibliothek. Prüfung: BPM 40–250, unbekannte Tonart → Hinweis.
- „Speichern & nächster“ springt zum nächsten Track der aktuell gefilterten Liste – zusammen mit Library Health → „Unvollständige Tracks anzeigen“ schnell durcharbeiten.
- Manuelle Werte merken sich `t.man`; `mergeTracks` behält sie bei einem neuen Import. Geschätzte Energie wird mit dem neuen BPM neu geschätzt.
- Englisch in `app/i18n.js`, SW v20, version.json.
- Getestet: Playwright Desktop + Handy (Touch), DE + EN; Tap per Pointer/Leertaste, ½/×2, Camelot-Raster, F#m → 11A, ungültige Werte, Esc, Re-Import behält Werte, Filter + „Speichern & nächster“, Track danach im Set nutzbar; Regression (Set, 4 Exporte, Live, Übergangs-Check, Länge, Must/Ban/Uhrzeiten/Gig-Wünsche/Brücken/Kalender/Pro) ohne Fehler.

### 2026-12-21 – Set-Länge anpassen (Branch `claude/2026-12-21-set-laenge`, gestapelt auf #15)
- Neue Zeile „⏱ Länge“ unter „🕙 Beginn“ in der Set-Ansicht: **−15 min**, **+15 min**, **+30 min** und – sobald eine Beginn-Uhrzeit gesetzt ist – **„Ende um“** (Uhrzeit; über Mitternacht klappt). Für den Fall „Spiel bitte noch eine halbe Stunde“ oder „wir machen früher Schluss“, ohne das Set neu zu würfeln.
- Verlängern (`setLenGrow`): endet das Set mit einem Cooldown, kommen die neuen Tracks vor den Cooldown (nach dem letzten Peak), sonst ans Ende. Auswahl greedy nach Übergangs-Score, Energie-Ziel (hält das Niveau bzw. führt zum nächsten Track hin), Stimmung des Kapitels; kein gleicher Artist direkt hintereinander, keine Songs doppelt, No-Gos (global + Gig) nie. Quelle = aktuelle Quelle, notfalls ganze Bibliothek. Energieziele und Kapitelgrenzen werden mitgeführt.
- Kürzen (`setLenShrink`): entfernt nacheinander den Track, dessen Wegfall den besten neuen Übergang ergibt. Erster/letzter Track, 📌 Pins und ⭐ Must-Plays bleiben, Kapitel behalten mindestens 2 Tracks.
- Rückgängig speichert jetzt auch Energieziele und Kapitel (`pushUndo`/`popUndo`, alte Einträge bleiben lesbar).
- Englisch in `app/i18n.js`, SW v19, version.json.
- Getestet: Playwright Desktop + Handy, DE + EN; +30/−15/Undo, Pins/Must-Plays bleiben, No-Gos nie, „Ende um“ über Mitternacht, Kapitel-Sets; Regression (Set, 4 Exporte, Live, Übergangs-Check, Must/Ban/Uhrzeiten/Gig-Wünsche/Brücken/Kalender/Pro) ohne Fehler.

### 2026-12-20 – Reels Woche (Branch `claude/2026-12-20-reels`)
- Drei neue Reels in `marketing/reels/`: `9-phrasing` (Tipp: 32 Takte, auf der Eins der Phrase starten), `10-gig-tasche` (Tipp: DJ-Tasche + Gig-Packliste aus dem Gigs-Tab), `11-pro` (Feature: Set-Doktor, Booth-Modus, Set-Story). Captions, Hashtags und Posting-Plan (Di/Do/Sa) in `marketing/TEXTE.md`. Kein App-Code geändert.

### 2026-12-20 – Wünsche & No-Gos pro Gig (Branch `claude/2026-12-20-gig-wuensche`, baut auf PR #14 auf)
- Gig-Formular: **„⭐ Wunschliste“** und **„🚫 No-Gos“** mit derselben Such-Komponente wie im Set-Builder. Die Komponente `TL` ist jetzt ganz generisch (`get`/`set`/`pair`/`persist` je Liste); das Formular arbeitet auf `gDraft`, „Gig speichern“ schreibt `gig.must`/`gig.ban`.
- Gig-Kontext: `banned(gigId)` = globale Nicht-spielen-Liste + No-Gos des Gigs, `mustIds(gigId)` = globale Must-Plays + Wünsche. `generate()` setzt während des Bauens `genGig` (Wrapper um `genCore`), danach gilt der Gig des offenen Sets. Damit greifen die Gig-Listen beim Set bauen, Neu würfeln, in den Alternativen ⇄, beim Set-Doktor, im Live-Assistenten und bei Brücken – aber nur, solange ein Set dieses Gigs offen ist; normale Sets bleiben unberührt.
- Gig-Karte zeigt „⭐ 3 Wünsche · 🚫 2 No-Gos“, der Kalender-Eintrag (.ics) listet Wünsche und No-Gos mit Artist – Titel. ⭐-Badge in der Trackliste auch für Gig-Wünsche.
- SW v18.
- Getestet: Playwright DE + EN, Desktop + Handy: Formular (Pfeiltasten, Exklusivität Wunsch ↔ No-Go, globale Listen unberührt), Speichern/Bearbeiten/Reload, 4 Gig-Builds ohne No-Go und mit allen Wünschen, Alternativen + Live ohne No-Gos, normales Set ohne Gig-Listen (39 gesperrt im Gig-Set, 0 im normalen), .ics-Inhalt; dazu alle Tests von #10–#14 + Pro + Regression (Set, 4 Exporte, Live, Übergangs-Check, A11y) ohne Fehler.

### 2026-12-19 – Set-Uhrzeiten & Zeitplan im Booth-Modus (Branch `claude/2026-12-19-set-uhrzeiten`, baut auf PR #13 auf)
- Set-Builder: Feld **„🕙 Beginn“** über der Trackliste (`state.set.start = 'HH:MM'`). Mit Beginn zeigen Tracks und Kapitel echte Uhrzeiten (auch über Mitternacht), daneben „Beginn – ca. Ende“; ✕ schaltet zurück auf Minuten ab Set-Start. Helfer `startMin()`, `clockOf()`, `slotTime(i)` in `app/index.html`.
- Beginn bleibt bei „Neu würfeln“ und „Set bauen“ erhalten, wird in gespeicherten Sets mitgespeichert (`extra.js`) und bei „Set bauen“ für einen Gig automatisch aus der Gig-Uhrzeit übernommen.
- **PDF:** Spalte „Zeit“ mit Uhrzeiten, Kopfzeile mit „23:20–00:20“ (Englisch inkl. Wörterbuch-Eintrag).
- **Booth-Modus (Pro):** Pille mit geplanter Uhrzeit des laufenden Tracks und Abgleich mit der echten Uhr: „✓ im Plan“ (±2 min), „⏱ n min hinter/vor Plan“ (farbig), aktualisiert sich jede Sekunde; nur wenn die Abweichung unter 3 h liegt.
- SW v17.
- Getestet: Playwright DE + EN, Desktop + Handy: Zeiten 23:20 … 00:16, Info-Zeile, PDF-Text (mit pypdf geprüft), Neu würfeln/Set bauen behalten Beginn, Speichern + Öffnen, Löschen, Kapitel (22:00 / 22:20), Gig (21:30), Booth (10 min hinter / im Plan / 10 min vor); dazu alle Tests von #10–#13 + Pro + Regression (Set, 4 Exporte, Live, Übergangs-Check, A11y) ohne Fehler.

### 2026-12-18 – Sammel-Branch (#10 + #11 + #12) & „Nicht spielen“-Liste (Branch `claude/2026-12-18-sammel-nicht-spielen`)
- **Sammel-Branch:** main + PR #10 (Must-Plays/Pins) + #11 (Kalender/Tastatur) + #12 (Brücken im Set/Verlauf) zusammengeführt, Konflikte gelöst (ENTWICKLUNG.md, i18n.js: beide Seiten behalten; sw.js: höchste Version; version.json neu erzeugt). Alle Einzeltests der drei PRs + Regression laufen zusammen grün. Wird dieser PR gemergt, können #10–#12 geschlossen werden.
- **🚫 „Nicht spielen“-Liste** (Set-Builder, eingeklappt unter den Must-Plays):
  - Gleiche Such-Komponente wie die Must-Plays (der Must-Play-Code ist jetzt eine generische Track-Liste `TL` für `must` und `ban`; ein Track steht höchstens auf einer Liste).
  - Gebannte Tracks kommen nirgends mehr vor: `sourceTracks()` filtert sie (Set bauen, Live-Assistent), dazu Alternativen ⇄, Set-Doktor-Ersatz, Brücken- und Partner-Vorschläge im Übergangs-Check. Gespeichert in `state.ban` (localStorage → Backup/Sync).
  - Im Set: ⇄ → **„🚫 Nie wieder“** bannt den Track und tauscht ihn gegen den besten Ersatz (mit Rückgängig; der Track bleibt auf der Liste).
- Handy: Alternativen-Liste (⇄) zweizeilig statt zusammengequetscht.
- SW v16.
- Getestet: Playwright DE + EN, Desktop + Handy: 0 gebannte Tracks in 6 Builds, in allen Alternativen und im Live-Assistenten; Must ↔ Ban exklusiv; „Nie wieder“ + Rückgängig; Reload; dazu alle Tests von #10/#11/#12 + Pro + Regression (Set, 4 Exporte, Live, Übergangs-Check, A11y) ohne Fehler.

### 2026-12-17 – Brücken direkt im Set & Verlauf im Übergangs-Check (Branch `claude/2026-12-17-bruecken-im-set`)
- Alles in `app/mixcheck.js` (+ CSS in `app/index.html`), damit es nicht mit den offenen PRs #10/#11 kollidiert.
- **🌉 Brücke suchen im Set:** Übergänge unter 65 Punkten bekommen in der Trackliste einen Knopf. Er öffnet den Übergangs-Check mit A und B vorausgewählt (`renderSet` wird wie in pro.js umhüllt, Knöpfe per DOM ergänzt).
- **Im Set einfügen:** Stehen A und B direkt hintereinander im aktuellen Set, zeigt der Check „Dieser Übergang ist Nr. n in deinem Set“ + „← Zurück zum Set“, und jeder Brücken-Track hat „🌉 Im Set einfügen“ (nur wenn er noch nicht im Set ist).
  - Einfügen mit `pushUndo()`, Pool, Energieziele (Mittelwert) und Kapitelgrenzen werden mitgeführt (Brücke an einer Kapitelgrenze gehört zum vorderen Kapitel).
  - Danach zurück zum Set, neuer Track kurz grün markiert, Toast mit den beiden neuen Übergangs-Scores.
  - Brücken-Tracks haben jetzt auch ▶ zum Probehören.
- **🕘 Zuletzt geprüft:** die letzten 8 Paare mit Score als Chips unter den Slots (bis zu 6 sichtbar), Klick stellt den Check wieder her, ✕ leert. Gespeichert unter eigenem Schlüssel `setwerk.mcHist` (nur Gerät, nicht Teil von Backup/Sync).
- SW v15 (v13 in PR #10, v14 in PR #11 – beim Mergen die höchste Nummer behalten und `python3 tools/build-version.py` laufen lassen).
- Getestet: Playwright DE + EN, Desktop + Handy: Knopf nur an schwachen Übergängen, Einfügen (z. B. 11 → 58 + 48), Reihenfolge A/B bleibt, Rückgängig, Kapitelgrenze (Summen stimmen), Verlauf inkl. Reload & Leeren; Regression (Set, 4 Exporte, Live, Übergangs-Check, A11y) und Pro ohne Fehler.

### 2026-12-16 – Gigs in den Kalender & Tastatur im Live-Assistenten (Branch `claude/2026-12-16-kalender-tastatur`)
- **📆 Kalender-Export** (`app/extra.js`, Gigs): Knopf „📆 Kalender“ an jedem Gig, oben „📆 Alle in den Kalender (n)“ für alle kommenden Gigs.
  - .ics nach RFC 5545, komplett lokal erzeugt: CRLF, Zeilen ≤ 75 Bytes (UTF-8-sicher gefaltet), Sonderzeichen escaped, stabile UID (`gig-id@setwerk-app.de`) → erneutes Importieren aktualisiert den Termin statt ihn zu verdoppeln.
  - Beginn „schwebend“ (Ortszeit wie eingetragen), Ende = Beginn + Länge (auch über Mitternacht). Ort, Beschreibung mit Stimmung/Kurve/Länge, verknüpftem Set + Flow-Score, Notizen, offenen Packlisten-Punkten. Zwei Erinnerungen: 1 Tag und 3 Stunden vorher.
  - Inhalt der Datei auf Englisch, wenn die App auf Englisch läuft (`window.tr`).
- **⌨️ Tastatur** (neue Datei `app/tasten.js`):
  - Live-Assistent: `1`–`9` übernimmt Vorschlag 1–9 (Nummern-Badges an den Vorschlägen), `⌫` nimmt den letzten Track zurück (neuer Knopf „↶ Letzten zurücknehmen“), `/` springt in die Suche. Nicht aktiv beim Tippen, bei offenen Dialogen, im Booth-Modus oder mit Strg/⌘/Alt.
  - Such-Listen im Live-Assistenten und Übergangs-Check: ↑/↓ wählt (mit Umbruch, `aria-activedescendant`), Enter übernimmt, Esc leert. Live-Suche jetzt mit `role=listbox/option` und Label.
  - Tastatur-Hinweis und Badges auf Touch-Geräten ausgeblendet.
- SW v14 (v13 ist in PR #10 – beim Mergen in sw.js/version.json die höhere Nummer behalten und `python3 tools/build-version.py` laufen lassen).
- Getestet: Playwright DE + EN, Desktop + Handy; .ics mit Python-`icalendar` geparst (Mitternacht 23:00 + 2 h → 01:00, Komma/Semikolon/Zeilenumbruch, Emoji, lange Namen, 2 Alarme); Tastatur: `/`, Pfeiltasten + Enter, `3`, `⌫`, Ziffern im Eingabefeld ignoriert, Esc, Übergangs-Check mit Umbruch, Dialog blockiert; Regression (Set, 4 Exporte, Live, Übergangs-Check, A11y) und Pro ohne Fehler.
### 2026-12-14 – Must-Plays & Tracks festpinnen (Branch `claude/2026-12-14-must-plays`)
- Set-Builder, neuer Abschnitt **„⭐ Must-Plays“** über „Set bauen“: Track suchen (Titel/Artist, Pfeiltasten + Enter, Esc leert), als Chip anzeigen, ✕ entfernt. Gespeichert in `state.must` (localStorage, damit auch in Backup/Sync). Tracks ohne BPM werden abgelehnt.
- `generate()` plant jetzt zuerst alle Kapitel (Länge + Energieziel), setzt feste Plätze und baut dann drumherum:
  - Must-Plays kommen auf den Platz mit der kleinsten Abweichung Energie ↔ Kurve (+ Stimmung des Kapitels, nicht direkt neben anderen festen Tracks, ungern ganz am Anfang/Ende). Sie zählen auch, wenn sie nicht in der gewählten Quelle sind.
  - `buildSeq()` kennt `fixed` (Platz → Track) und `reserved`; der Beam plant schon auf den nächsten festen Track hin (Lookahead), damit der Übergang *in* den Must-Play passt.
  - Passen nicht alle ins Set → Hinweis „Set länger machen“.
- **📌 Anpinnen** pro Track im Set: Pin wandert mit ↑/↓, „🎲 Neu würfeln“ lässt angepinnte Tracks an ihrem Platz und würfelt den Rest neu. Markierung ⭐/📌 in der Trackliste.
- Set-Doktor (Pro) respektiert beides: angepinnte Tracks bleiben stehen, Must-Plays werden nie ersetzt.
- Handy: Track-Zeilen im Set brechen jetzt um (6 Knöpfe passten nicht mehr).
- Getestet: Playwright DE + EN, Desktop + Handy; Must-Plays landen energiegerecht (z. B. Energie 10 auf Ziel 9,8), Pins bleiben über 4× Neu würfeln + nach Verschieben, Kapitelmodus, zu kurzes Set (Warnung), Reload; Regression (Set, 4 Exporte, Live, Übergangs-Check, A11y) und Pro ohne Fehler.
### 2026-12-13 – Setwerk Pro (Branch `claude/2026-12-13-setwerk-pro`)
- Neue Datei `app/pro.js`: Karte „✨ Setwerk Pro“ unter der Energiekurve im Set-Builder. Freigeschaltet, sobald man angemeldet ist (`loginGate()`); ohne Anmeldung zeigen die Knöpfe 🔒 und öffnen einen Hinweis mit „Kostenlos anmelden“. Ohne Supabase-Konfiguration ist Pro für alle offen.
- **🩺 Set-Doktor**: Simulated Annealing über die Reihenfolge (nur innerhalb eines Kapitels, erster/letzter Track optional fest), danach Ersatz schwacher Übergänge (< 62) durch bessere Tracks aus der Quelle, ohne Doppelte. Zeigt Score vorher/nachher, umgestellte/ersetzte Tracks, Key-Clashes und Tempo-Sprünge; „Übernehmen“ mit Rückgängig. Test: zufällig gemischtes Demo-Set 67–83 → 93.
- **🎛️ Booth-Modus**: Vollbild fürs DJ-Pult (Wake Lock): läuft gerade / als nächstes mit Score, Mix-Tipp in Takten, Pitch-Prozent, Tonart-Hinweis; danach 3 Tracks, Mini-Energiekurve, Set-Uhr. Leertaste/→, ←, Esc. Auf dem Handy einspaltig mit festen Knöpfen unten.
- **📸 Set-Story**: 1080×1920-Bild (Canvas, lokal) mit DJ-Name/Event aus dem PDF-Branding, Kennzahlen, Energiekurve in Key-Farben, Trackliste (abschaltbar, passt sich der Platzhöhe an), Fuß „setwerk-app.de“. Speichern oder Teilen (Web Share).
- Englisch in `app/i18n.js`, CSS in `app/index.html`, `pro.js` in SHELL + `tools/build-version.py`, SW v12.
- Getestet: Playwright Desktop + Handy, DE + EN (keine deutschen Reste), gesperrt/angemeldet, Login-Knopf, Regression (Set, M3U8/Rekordbox/Serato/PDF, Live, Übergangs-Check, A11y) ohne Fehler.
- Ideen für später: Pro-Teaser auf der Website, Set-Doktor mit „Energie-Ziel ändern“, Booth-Modus mit Live-Assistent koppeln.

### 2026-12-03 – Übergangs-Check & Barrierefreiheit (Branch `claude/2026-12-03-uebergangs-check`)
- Neue Datei `app/mixcheck.js`: Karte „🔀 Übergangs-Check“ unter dem Live-Assistenten.
  - Track A und B per Suche wählen (Enter nimmt den ersten Treffer), ⇄ tauscht A und B.
  - Bewertung mit derselben Formel wie im Set-Builder (`trans()`), Note, Pillen für Tonart/BPM/Energie/Genre, vollständiger Mix-Tipp (`mixTip()`).
  - Nur A gewählt → die 6 besten Partner aus der ganzen Bibliothek.
  - Score unter 75 → bis zu 3 **Brücken-Tracks**, die zu A und B passen (Maximum des schwächeren Übergangs), nur wenn sie besser als der direkte Übergang sind.
  - „Übergang anhören“ bei verbundenem Musikordner: `playBlend` in `extra.js` dafür zu `playBlendPair(a,b,x,label)` verallgemeinert (Set-Ansicht unverändert).
  - „A im Live-Assistenten starten“ übernimmt Track A als „Läuft gerade“.
  - Bewusst im Live-Tab und nicht in der DJ-Schule, weil die DJ-Schule eine Anmeldung braucht.
- Barrierefreiheit in `app/index.html`: `:focus-visible`-Rahmen, Skip-Link, `aria-label` für die Navigation, `aria-current="page"` am aktiven Tab, Toast mit `role="status"`, `prefers-reduced-motion`.
- Getestet mit Playwright (Desktop 1400px + iPhone 390px, DE + EN): keine Konsolenfehler; Set bauen, Export M3U8/Rekordbox/Serato/PDF, Mix-Tipp und Live-Assistent wie vorher.

### 2026-12-03 – Nachtrag: mixcheck.js in Mac-/Windows-Build (Branch `claude/2026-12-03-build-mixcheck`)
- `mac/build.sh` und `win/build-win.sh` kopieren die Web-App-Dateien einzeln; `mixcheck.js` fehlte dort. Ohne den Fix hätte der nächste Mac-/Windows-Build den Übergangs-Check nicht enthalten.
- Stand: Mac- und Windows-Version sind weiterhin 1.5.0 (ohne Übergangs-Check). Sie bekommen die Neuerungen erst mit dem nächsten Release, das Finn freigibt.

### 2026-12-04 – Auto-Update für Mac & Windows, Update-Symbol, Build-Workflow (Branch `claude/2026-12-03-release-1.6.0`)
- `tools/build-version.py` schreibt `app/version.json` (Web-Version aus `sw.js`, `minShell`, Dateien mit Größe + SHA-256) und kopiert für die Build-Skripte die Dateien (eine Liste für alles).
- Windows (`win/Setwerk/WebUpdater.cs`, `Program.cs`) und Mac (`WebUpdater` in `mac/Setwerk.swift`): online `version.json` laden, neuere Version komplett laden + prüfen, erst dann aktivieren (`WebUpdates/vN` + Zeiger `current`). Offline: zuletzt geladene oder eingebaute Version. Nur Abruf von setwerk-app.github.io, keine Daten raus. Test-Adresse: Windows `SETWERK_UPDATE_URL`, Mac `defaults write io.github.setwerk UpdateURL …` (auch `file://`).
- App-Seite: Update-Symbol in der Kopfzeile („Update bereit“ → Klick lädt neu; „Neue Version“ → Installer nötig), Toast nach dem Update.
- `.github/workflows/build.yml`: baut Mac (macos-latest) und Windows, testet Auto-Update (laden, Neustart offline, manipulierte Datei abgelehnt), legt per Hand gestartet einen Release-Entwurf an.
- Windows-Build lokal geprüft (kompiliert, Installer 672 KB). Mac-Build nur über den Workflow bzw. auf Finns Mac.

### 2026-12-04 – Mix-Vorschau („🎧 Als Mix anhören“)
- Neue Datei `app/mixplay.js`: spielt das ganze Set als durchgehenden Mix (Web Audio). Übergänge nach `mixTip()`: B startet tempo-angepasst, Lautstärke rein, Bass-Swap in der Mitte, A raus; danach pitcht B über 16 Takte aufs Originaltempo zurück. Jeder Track läuft mind. 16 Takte allein.
- Modus über den Player-Knopf: „Ganzer Song“ (Übergang am Outro) oder „Vorschau“ (ca. 45 s pro Track). Player-Knöpfe (Pause/Weiter/Schließen, Leertaste) steuern den Mix. Tracks ohne Datei werden übersprungen.
- Getestet mit künstlichen WAV-Dateien in Chromium: Übergang, Bass-Swap, Rück-Pitch, keine Fehler.
- Nebenbei: 3 fehlende englische Tipps unter dem Flow-Score ergänzt.

### 2026-12-04 – Daten sichern & wiederherstellen (Branch `claude/2026-12-04-daten-sichern`, baut auf PR #3 auf)
- Neue Datei `app/backup.js`: Karte „💾 Daten sichern“ in der Bibliothek. Sichert alle `setwerk.*`-Einträge (Bibliothek, Crates, Sets, Gigs, Kapitel, Verlauf, DJ-Schule, Sprache) als `setwerk-backup-JJJJ-MM-TT.json`; Wiederherstellen mit Vorschau (Anzahl Tracks/Sets/Gigs/Crates) und Bestätigung. Nicht enthalten: Anmeldung, Musikdateien.
- Getestet (DE+EN): sichern → Daten löschen → wiederherstellen → alles wieder da; falsche Datei wird abgelehnt.

### 2026-12-04 – Umzug auf setwerk-app.de vorbereitet (Branch `claude/2026-12-04-domain-umzug`)
- Hinweis: PR #4 („Daten sichern“) wurde in den Release-Branch statt in `main` gemergt – `backup.js` ist deshalb erst mit diesem PR auf `main`.
- Neue Datei `app/umzug.js`, Absender/Empfänger per `postMessage` zwischen zwei Fenstern (nur `https://setwerk-app.github.io` ↔ `https://setwerk-app.de`, Herkunft wird geprüft). Nichts geht über einen Server.
  - Alte Adresse: sobald GitHub umleitet (Prüfung `version.json?umzug-check` mit `redirect:'manual'`, nur eigene Adresse), Hinweis „🏠 Setwerk ist umgezogen“ + „📦 Daten mitnehmen“ → öffnet die neue Adresse, die die Daten abholt.
  - Neue Adresse: bei leerer Bibliothek „📦 Schon mal Setwerk benutzt? → Daten holen“ → öffnet kurz die alte Adresse (Popup schließt sich selbst). Ohne alte Daten: Hinweis auf Sicherungsdatei.
  - Übernahme immer mit Vorschau (Anzahl Tracks/Sets/Gigs/Crates) und Bestätigung – dieselbe wie beim Wiederherstellen (`setwerkShowRestore` in `backup.js`).
- `app/sw.js`: Leitet GitHub die alte Adresse um, liefert der Service Worker dort weiter die gespeicherte App aus (sonst wären die Daten unerreichbar). Wirkt nur bei Geräten, die vor dem Umschalten einmal die neue Version geladen haben → **nach dem Merge ein paar Tage warten, dann umschalten**.
- Getestet mit lokalem HTTPS-Nachbau beider Adressen (Chromium, Host-Mapping, Umleitung per Schalter): alle drei Wege (mitnehmen, holen, nichts da) + DE/EN + Handy, keine Konsolenfehler; Regressionstest (Set, 4 Exporte, Live, Übergangs-Check) unverändert.
- Tipp für Tests: Playwright mit `--host-resolver-rules` braucht `env -u HTTPS_PROXY …`, sonst geht der Browser über den Proxy ins echte Netz.

### 2026-12-11 – Fünf neue Reels für Instagram/TikTok (Branch `claude/2026-12-11-insta-reels`)
- `marketing/reels/`: 1 Übergangs-Check, 2 Als Mix anhören, 3 Camelot in 15 Sekunden (Tipp), 4 Bass-Swap in 3 Schritten (Tipp), 5 Kostenlos & privat. Szenen als HTML mit `render(t)` (wie `marketing/video.html`), gemeinsame Optik in `common.css`/`common.js`, Abschluss-Szene mit setwerk-app.de.
- `marketing/reels/render.js`: rendert alle (oder einzelne) Reels per Playwright + ffmpeg zu MP4 1080×1920, 30 fps; `--preview 1,5,9` für Standbilder. Videos landen in `marketing/reels/video/` (nicht im Git).
- Captions + Hashtags + Reihenfolge in `marketing/TEXTE.md`; Links dort auf setwerk-app.de umgestellt.

### 2026-12-11 – Links auf setwerk-app.de (Branch `claude/2026-12-11-links-setwerk-app-de`)
- Domain ist live (CNAME von Finn gesetzt, alte Adresse leitet um). Umgestellt: Website DE/EN (og:image, hreflang), `SITE_URL` in `app/extra.js`, Mac-Download-Link in `app/index.html`, README, Anleitung (HTML), `download/`, Admin-Seite + Mac-Admin-App, Windows-Installer (Link auf der Fertig-Seite, „Info“-Adresse).
- Bewusst **nicht** umgestellt: Auto-Update-Feed der Mac-/Windows-App (`defaultFeed`/`DefaultFeed`, bleibt `setwerk-app.github.io` – funktioniert über die Umleitung und auch dann noch, falls die Domain einmal ausläuft), Umzugs-Code (`umzug.js`, `sw.js`), GitHub-Repo-/API-Adressen, Ordnerbaum in der Anleitung.
- Offen: `docs/Setwerk-Anleitung.pdf` ist noch Stand 1.4.1 mit alter Adresse – beim nächsten Anleitungs-Update neu erzeugen. Supabase: `https://setwerk-app.de/**` als Redirect-URL (Finn).

### 2026-12-13 – Drei neue Reels (Branch `claude/2026-12-13-reels`)
- `marketing/reels/`: 6 Energiekurve (Tipp: Warm-up → Peak → Cooldown, die 5 Kurven aus dem Set-Builder), 7 Tempo-Sprung (Tipp: 3 %/6 %-Faustregel, schrittweise, Echo-Out, Halftime; echter Mix-Tipp-Text aus `mixTip()`), 8 Live-Assistent (Feature: Suche, Richtung Halten → Peak, „Als Nächstes ✓“, „Als Set übernehmen“; Werte aus der Demo-Bibliothek).
- Captions, Hashtags, englische Kurzfassung und Posting-Plan (Di/Do/Sa) in `marketing/TEXTE.md` unter „Reels Woche 2026-12-13“.

## Übergabe für die nächste Sitzung (Stand 2026-12-04)
- **PR #3** (1.6.0: Auto-Update Mac/Windows, Mix-Vorschau, Update-Symbol, Build-Workflow) – alle Checks grün, wartet auf Finns Merge. Danach: Actions → „Mac & Windows bauen“ → Run workflow mit Haken „Release-Entwurf“ → Entwurf prüfen → Publish.
- **PR „Daten sichern“** baut auf PR #3 auf → erst PR #3 mergen.
- **Eigene Domain: `setwerk-app.de`** (bei united-domains; setwerk.de war schon an jemand anderen vergeben). DNS fertig: 4 A-Einträge @ → 185.199.108–111.153, CNAME www → setwerk-app.github.io, TXT `_github-pages-challenge-setwerk-app` – in der GitHub-Organisation verifiziert (2026-12-04). Die Seite zeigt noch GitHubs 404, bis umgeschaltet ist.
  1. ✅ DNS + Verifizierung.
  2. PR „Umzug“ (`umzug.js`) mergen, dann **einige Tage warten**, damit wiederkehrende Nutzer den neuen Service Worker haben.
  3. Finn: Repo → Settings → Pages → Custom domain `setwerk-app.de` → Save, danach „Enforce HTTPS“ (Zertifikat kann bis ~1 h dauern). Die Pages-API ist aus der Claude-Sitzung gesperrt.
  4. Dann `CNAME`-Datei, GitHub Pages Custom Domain + HTTPS, Links in index.html/README/docs anpassen (`tools/build-en.py`!). `WebUpdater.defaultFeed` (Mac/Win) erst mit einem späteren Installer umstellen – Weiterleitung reicht.
  5. Finn erinnern: neue Domain in Supabase als erlaubte Redirect-URL eintragen; Impressum/Datenschutz nur auf ausdrücklichen Wunsch ändern.

## Ideenliste (nächste Durchläufe)
- **Gigs:** Wunschliste – Einkaufsliste mit Kauf-Links (Beatport/Bandcamp-Suche als reine Links, ohne Dienst) – nur nach Rückfrage bei Finn.
- **Kapitelplanung:** Kapitel-Grenzen in der Set-Ansicht verschieben (Track ins Nachbarkapitel).
- **Gigs:** Gig-Termin als QR-Code/Link teilen (offline, ohne Dienst).
- **Design/Mobil:** Set-Ansicht auf dem Handy mit fixierter Export-Leiste; Bibliothekszeilen ebenfalls mit ⋯-Menü.
- **Bibliothek:** Mehrfachauswahl (mehrere Tracks auf einmal in eine Crate / „Nicht spielen“).

## Offene Baustellen / Beobachtungen
- Serato-Crate-Export: Playwright meldet als Dateiname nur „download“ (auf `main` genauso) – im echten Browser prüfen, ob der Dateiname gesetzt wird.
- Ganzseiten-Screenshots zeigen den klebenden Header mitten im Bild – nur ein Screenshot-Effekt, kein App-Fehler.
