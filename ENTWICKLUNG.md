# Setwerk – Entwicklungs-Logbuch

Gedächtnis für die tägliche Weiterentwicklung: was erledigt ist, was als Nächstes kommt, was offen ist.
Jeder Durchlauf arbeitet auf einem eigenen Branch `claude/JJJJ-MM-TT-kurzbeschreibung` und öffnet einen Pull Request gegen `main`. Finn entscheidet über das Mergen.

## Pflichtschritte (Kurzfassung)
- Änderungen in `app/` → `VERSION` in `app/sw.js` hochzählen (aktuell: `setwerk-app-v7`).
- Neue Dateien in `app/` → auch in die `SHELL`-Liste von `app/sw.js` (sonst nicht offline verfügbar).
- Neue Dateien in `app/` → auch in `mac/build.sh` und `win/build-win.sh` eintragen (die Desktop-Apps bringen die Web-App fest eingebaut mit).
- Änderungen an `index.html` → `python3 tools/build-en.py`.
- Neue Texte → englische Übersetzung in `app/i18n.js` (Wörterbuch, Zahlen als `{n}`).
- `APP_VERSION` (app/extra.js), Releases, Installer, `config.js` und Rechtstexte nicht anfassen.

## Für nächstes Release
- 🔀 **Übergangs-Check** im Live-Tab: zwei beliebige Tracks prüfen, Mix-Tipp, Hörprobe, Brücken-Tracks.
- ♿ Barrierefreiheit: sichtbarer Tastatur-Fokus, „Zum Inhalt springen“, Navigation mit `aria-current`, Toasts für Screenreader, weniger Animation bei „Bewegung reduzieren“.
- Fehlende englische Übersetzungen ergänzt („Nichts gefunden“, „▶ Übergang anhören“, „beat-angepasst, mit Bass-Swap“).

## Erledigt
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

## Ideenliste (nächste Durchläufe)
- **Set-Builder:** „Track festpinnen“ (Slot bleibt beim Neu-Würfeln), Pflicht-Tracks/„Must-Plays“ für Gigs.
- **Live:** Tastaturkürzel für die Vorschläge (1–9), Pfeiltasten in den Such-Dropdowns (Live + Übergangs-Check).
- **Übergangs-Check:** Brücke direkt als Set (A → Brücke → B) übernehmen; Verlauf der letzten Checks.
- **Kapitelplanung:** Kapitel per Drag & Drop umsortieren, Uhrzeit-Anzeige ab Gig-Beginn.
- **Library Health:** Tracks ohne BPM/Key auflisten und gezielt nachbearbeiten.
- **Gigs:** .ics-Export für den Kalender (offline, kein Dienst nötig).
- **Design/Mobil:** Trackliste auf dem Handy kompakter (Aktionen in ein Menü), Set-Ansicht mit fixierter Export-Leiste.
- **Barrierefreiheit:** Tabs als echte `tablist` mit Pfeiltasten, Kontrast der `muted`-Farbe prüfen, Fokus nach Tabwechsel.
- **Performance:** Bibliothekstabelle virtualisieren (große Libraries > 10.000 Tracks).

## Offene Baustellen / Beobachtungen
- Serato-Crate-Export: Playwright meldet als Dateiname nur „download“ (auf `main` genauso) – im echten Browser prüfen, ob der Dateiname gesetzt wird.
- Ganzseiten-Screenshots zeigen den klebenden Header mitten im Bild – nur ein Screenshot-Effekt, kein App-Fehler.
