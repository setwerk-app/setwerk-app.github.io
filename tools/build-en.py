#!/usr/bin/env python3
"""Builds en/index.html (English landing page) from index.html.
Run after every change to the German landing page:  python3 tools/build-en.py
Fails loudly if a German sentence is no longer found, so translations never go stale silently."""
import re, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
s = (ROOT / 'index.html').read_text()

T = [
('<html lang="de">', '<html lang="en">'),
('<title>Setwerk – DJ-Sets nach echter Mix-Theorie</title>', '<title>Setwerk – DJ sets built on real mixing theory</title>'),
('content="Setwerk plant DJ-Sets aus deiner Serato-, Rekordbox- oder Traktor-Bibliothek: Tonart, Tempo, Energiekurve – mit Mix-Coach, Live-Assistent und DJ-Schule. Kostenlos für Mac, Windows, Web und iPhone."',
 'content="Setwerk plans DJ sets from your Serato, Rekordbox or Traktor library: key, tempo and energy curve – with a mix coach, live assistant and DJ school. Free for Mac, Windows, web and iPhone."'),
('content="Setwerk – Sets, in denen jeder Übergang sitzt."', 'content="Setwerk – Sets where every transition lands."'),
('content="DJ-Sets nach echter Mix-Theorie – für Mac, Web und iPhone."', 'content="DJ sets built on real mixing theory – for Mac, Windows, web and iPhone."'),
('<nav><a href="#funktionen">Funktionen</a><a href="#download">Download</a><a href="#faq">Fragen</a><a href="https://github.com/setwerk-app/setwerk-app.github.io">GitHub</a><a href="en/" hreflang="en" title="English">🇬🇧 EN</a></nav>',
 '<nav><a href="#funktionen">Features</a><a href="#download">Download</a><a href="#faq">FAQ</a><a href="https://github.com/setwerk-app/setwerk-app.github.io">GitHub</a><a href="../" hreflang="de" title="Deutsch">🇩🇪 DE</a></nav>'),
('>Web-App öffnen →</a>', '>Open web app →</a>'),
('🎛️ Neu: <b>Gespielt-Verlauf, Englisch & Mix-Coach</b>', '🎛️ New: <b>Play history, English version & mix coach</b>'),
('<h1>Sets, in denen<br><span>jeder Übergang sitzt.</span></h1>', '<h1>Sets where<br><span>every transition lands.</span></h1>'),
('Setwerk plant DJ-Sets aus deiner Serato-, Rekordbox- oder Traktor-Bibliothek – nach echter Mix-Theorie: passende Tonarten, saubere Tempos und eine Energiekurve, die zum Abend passt.',
 'Setwerk plans DJ sets from your Serato, Rekordbox or Traktor library – based on real mixing theory: compatible keys, clean tempos and an energy curve that fits the night.'),
('⬇ Kostenlos herunterladen', '⬇ Download for free'),
('>Im Browser starten</a>', '>Start in your browser</a>'),
('<span>Kostenlos</span><span>Set-Builder ohne Anmeldung</span><span>Deine Daten bleiben auf deinem Gerät</span>', '<span>Free</span><span>Set builder without sign-up</span><span>Your data stays on your device</span>'),
('alt="Setwerk Startseite mit gespeicherten Sets, Library Health und nächstem Gig"', 'alt="Setwerk home screen"'),
('alt="Setwerk auf dem iPhone"', 'alt="Setwerk on iPhone"'),
('Funktioniert mit deiner Bibliothek aus', 'Works with your library from'),
('<div class="eyebrow">Funktionen</div><h2>Vom Crate zum fertigen Set –<br>in unter einer Minute.</h2>', '<div class="eyebrow">Features</div><h2>From crate to finished set –<br>in under a minute.</h2>'),
('Setwerk bewertet jeden einzelnen Übergang und erklärt dir, warum er funktioniert. Perfekt für Einsteiger – und schnell genug für Profis.',
 'Setwerk scores every single transition and explains why it works. Perfect for beginners – and fast enough for pros.'),
('<div class="eyebrow">Set-Builder</div>', '<div class="eyebrow">Set builder</div>'),
('<div class="eyebrow">Mix-Coach</div>', '<div class="eyebrow">Mix coach</div>'),
('<h3>Ein bewertetes Set in Sekunden</h3>', '<h3>A scored set in seconds</h3>'),
('Wähle Stimmung, Energiekurve und Länge – Setwerk durchsucht deine ganze Bibliothek nach den Tracks, die am besten zusammenpassen.',
 'Pick a mood, an energy curve and a length – Setwerk searches your whole library for the tracks that fit together best.'),
('<li>Flow-Score von 0–100, aufgeteilt in Tonarten, Tempo, Energie und Genre</li><li>„Die meisten Punkte verloren bei …“ – mit konkretem Tipp</li><li>7 Stimmungen, 5 Energiekurven, beliebig viele Crates kombinierbar</li>',
 '<li>Flow score from 0–100, split into keys, tempo, energy and genre</li><li>“Most points lost on …” – with a concrete tip</li><li>7 moods, 5 energy curves, combine as many crates as you like</li>'),
('alt="Set-Builder mit Flow-Score und Energiekurve"', 'alt="Set builder with flow score and energy curve"'),
('<h3>Jeder Übergang – Schritt für Schritt</h3>', '<h3>Every transition – step by step</h3>'),
('Zu jedem Übergang sagt dir Setwerk, wann du Track B startest, wie weit du pitchen musst und wann der Bass-Swap kommt.',
 'For every transition Setwerk tells you when to start track B, how far to pitch and when to swap the bass.'),
('<li>Länge in Takten und Sekunden, passend zu Tonart und Tempo</li><li>„Übergang anhören“ – tempo-angepasst, mit Bass-Swap</li><li>3 Ersatz-Tracks pro Slot, mit einem Klick getauscht</li>',
 '<li>Length in bars and seconds, matched to key and tempo</li><li>“Hear the transition” – tempo-matched, with bass swap</li><li>3 replacement tracks per slot, swapped with one click</li>'),
('alt="Mix-Tipp mit Zeitleiste und Alternativen"', 'alt="Mix tip with timeline and alternatives"'),
('<div class="eyebrow">Live-Assistent</div><h3>Was passt als Nächstes?</h3>', '<div class="eyebrow">Live assistant</div><h3>What fits next?</h3>'),
('Beim Auflegen sagst du Setwerk, was gerade läuft – und ob die Energie hoch, gleich oder runter soll. Sofort bekommst du die besten nächsten Tracks.',
 'While you play, tell Setwerk what is on – and whether the energy should go up, stay or come down. You instantly get the best next tracks.'),
('<li>Vorschläge nach Tonart, Tempo und Energierichtung</li><li>Verlauf der gespielten Tracks – danach als Set speichern</li><li>Funktioniert auch auf dem Handy neben dem Controller</li>',
 '<li>Suggestions by key, tempo and energy direction</li><li>History of played tracks – save it as a set afterwards</li><li>Works on your phone next to the controller</li>'),
('alt="Live-Assistent mit Vorschlägen"', 'alt="Live assistant with suggestions"'),
('<div class="eyebrow">Ganze Nacht planen</div><h3>Kapitel: Warm-up, Peak, Closing</h3>', '<div class="eyebrow">Plan the whole night</div><h3>Chapters: warm-up, peak, closing</h3>'),
('Plane einen ganzen Abend am Stück: jedes Kapitel mit eigener Stimmung und Kurve – und auch die Übergänge zwischen den Kapiteln sind echte Mixes.',
 'Plan a whole night in one go: every chapter with its own mood and curve – and the transitions between chapters are real mixes too.'),
('<li>Vorlagen für Club-Nacht, Party, Bar und Festival</li><li>Bis zu mehreren Stunden, auf die Minute geplant</li><li>Für jeden Gig mit einem Klick das passende Set</li>',
 '<li>Templates for club night, party, bar and festival</li><li>Several hours, planned to the minute</li><li>The right set for every gig with one click</li>'),
('alt="Set mit vier Kapiteln"', 'alt="Set with four chapters"'),
('<h4>Gigs & Packliste</h4><p>Termine planen, Set verknüpfen und vor dem Gig die Packliste abhaken – USB-Stick, Kopfhörer, Kabel.</p>',
 '<h4>Gigs & packing list</h4><p>Plan dates, link a set and tick off the packing list before the gig – USB stick, headphones, cables.</p>'),
('<p>Findet Duplikate, fehlende Tonarten und unordentliche Genres – und räumt mit einem Klick auf.</p>', '<p>Finds duplicates, missing keys and messy genres – and cleans up with one click.</p>'),
('<h4>DJ-Schule</h4><p>Beatmatching, Phrasing, EQ-Mixing, interaktives Camelot-Rad, Tap-Tempo und Pitch-Rechner.</p>', '<h4>DJ school</h4><p>Beatmatching, phrasing, EQ mixing, an interactive Camelot wheel, tap tempo and a pitch calculator.</p>'),
('<p>Filter nach Genre, BPM, Energie und Tonart – oder deine Serato-Crates übernehmen und zusammenführen.</p>', '<p>Filter by genre, BPM, energy and key – or import your Serato crates and merge them.</p>'),
('<h4>Energie aus dem Audio</h4><p>Verbinde deinen Musikordner: Setwerk misst die Energie jedes Tracks direkt aus der Datei.</p>', '<h4>Energy from the audio</h4><p>Connect your music folder: Setwerk measures the energy of every track straight from the file.</p>'),
('<h4>Gespielt-Verlauf</h4><p>Importiere deinen Serato- oder Traktor-Verlauf: meistgespielte Tracks, vergessene Favoriten – und beim Set-Bauen zuletzt Gespieltes meiden.</p>',
 '<h4>Play history</h4><p>Import your Serato or Traktor history: most played tracks, forgotten favourites – and skip recently played tracks when building a set.</p>'),
('<h4>Export überall hin</h4><p>Serato-Crate, Rekordbox-XML, M3U8 und eine PDF-Trackliste mit deinem eigenen Branding.</p>', '<h4>Export anywhere</h4><p>Serato crate, Rekordbox XML, M3U8 and a PDF track list with your own branding.</p>'),
('<p>App und Website gibt es auf Deutsch und Englisch – umschaltbar mit einem Klick.</p>', '<p>App and website in German and English – switch with one click.</p>'),
('alt="Gigs mit Packliste"', 'alt="Gigs with packing list"'),
('<figcaption>Gigs mit Countdown und Packliste</figcaption>', '<figcaption>Gigs with countdown and packing list</figcaption>'),
('alt="DJ-Schule mit Camelot-Rad"', 'alt="DJ school with Camelot wheel"'),
('<figcaption>DJ-Schule mit interaktivem Camelot-Rad</figcaption>', '<figcaption>DJ school with interactive Camelot wheel</figcaption>'),
('<figcaption>Library Health – Bibliothek aufräumen</figcaption>', '<figcaption>Library health – clean up your library</figcaption>'),
('<figcaption>Smart Crates & Serato-Crates zusammenführen</figcaption>', '<figcaption>Merge smart crates & Serato crates</figcaption>'),
('<div class="eyebrow">Download & Installation</div><h2>So installierst du Setwerk</h2>', '<div class="eyebrow">Download & installation</div><h2>How to install Setwerk</h2>'),
('Wähle dein Gerät. Die Anleitung führt dich Schritt für Schritt durch – inklusive der einen Sicherheitsabfrage, die macOS beim ersten Start zeigt.',
 'Pick your device. The guide walks you through step by step – including the one security prompt macOS shows on first launch.'),
('🍎 Mac – Installer <small style="opacity:.8">(empfohlen)</small>', '🍎 Mac – installer <small style="opacity:.8">(recommended)</small>'),
('🍎 Mac – Disk-Image', '🍎 Mac – disk image'),
('🌐 Android, Linux & Browser', '🌐 Android, Linux & browser'),
('<span>macOS 13 Ventura oder neuer</span>', '<span>macOS 13 Ventura or later</span>'),
('<span>ca. 230 KB</span><span>Version ', '<span>approx. 230 KB</span><span>Version '),
('<h3>Installer herunterladen</h3>\n        <p>Lade die Datei <b>Setwerk-macOS.pkg</b> herunter. Sie landet in deinem Ordner <b>Downloads</b>.</p>',
 '<h3>Download the installer</h3>\n        <p>Download <b>Setwerk-macOS.pkg</b>. It ends up in your <b>Downloads</b> folder.</p>'),
('⬇ Setwerk-macOS.pkg herunterladen', '⬇ Download Setwerk-macOS.pkg'),
('<h3>Doppelklick auf die Datei</h3>', '<h3>Double-click the file</h3>'),
('<p>Öffne <b>Setwerk-macOS.pkg</b> per Doppelklick. Beim ersten Mal zeigt macOS diese Meldung – <b>das ist normal</b>. Klicke auf <b>„Fertig“</b> (nicht auf „In den Papierkorb legen“).</p>',
 '<p>Open <b>Setwerk-macOS.pkg</b> with a double-click. The first time, macOS shows this message – <b>that is normal</b>. Click <b>“Done”</b> (not “Move to Trash”).</p>'),
('<b>„Setwerk-macOS.pkg“ wurde nicht geöffnet</b><p>Apple konnte nicht überprüfen, ob „Setwerk-macOS.pkg“ frei von Schadsoftware ist …</p><div class="btns"><span class="hl">Fertig</span><span>In den Papierkorb legen</span></div>',
 '<b>“Setwerk-macOS.pkg” Not Opened</b><p>Apple could not verify “Setwerk-macOS.pkg” is free of malware …</p><div class="btns"><span class="hl">Done</span><span>Move to Trash</span></div>'),
('<h3>„Trotzdem öffnen“ erlauben</h3>', '<h3>Allow “Open Anyway”</h3>'),
('<p>Öffne <b> Menü → Systemeinstellungen → Datenschutz & Sicherheit</b>. Scrolle ganz nach unten zu <b>Sicherheit</b> und klicke bei Setwerk auf <b>„Trotzdem öffnen“</b>. Bestätige mit deinem Mac-Passwort oder Touch ID.</p>',
 '<p>Open <b> menu → System Settings → Privacy & Security</b>. Scroll down to <b>Security</b> and click <b>“Open Anyway”</b> next to Setwerk. Confirm with your Mac password or Touch ID.</p>'),
('<div class="t">Datenschutz & Sicherheit</div><div class="crumb">Sicherheit</div><div class="row"><div><b>„Setwerk-macOS.pkg“ wurde blockiert,</b>um deinen Mac zu schützen.</div><span class="open">Trotzdem öffnen</span>',
 '<div class="t">Privacy & Security</div><div class="crumb">Security</div><div class="row"><div><b>“Setwerk-macOS.pkg” was blocked</b>to protect your Mac.</div><span class="open">Open Anyway</span>'),
('<h3>Installer durchklicken</h3>\n        <p>Der Installer startet: <b>Fortfahren → Installieren</b>, Mac-Passwort eingeben – fertig. Setwerk liegt jetzt im Ordner <b>Programme</b> und im Launchpad und <b>startet ab sofort ohne weitere Warnung</b>.</p>',
 '<h3>Click through the installer</h3>\n        <p>The installer starts: <b>Continue → Install</b>, enter your Mac password – done. Setwerk is now in <b>Applications</b> and Launchpad and <b>starts without any further warning</b>.</p>'),
('<span>ca. 240 KB</span>', '<span>approx. 240 KB</span>'),
('<h3>Disk-Image herunterladen</h3><p>Lade <b>Setwerk-macOS.dmg</b> herunter und öffne es per Doppelklick.</p>', '<h3>Download the disk image</h3><p>Download <b>Setwerk-macOS.dmg</b> and open it with a double-click.</p>'),
('⬇ Setwerk-macOS.dmg herunterladen', '⬇ Download Setwerk-macOS.dmg'),
('<h3>Auf „Programme“ ziehen</h3><p>Ziehe das Setwerk-Symbol auf den Ordner <b>Programme</b> im selben Fenster. Danach kannst du das Disk-Image auswerfen.</p>',
 '<h3>Drag to “Applications”</h3><p>Drag the Setwerk icon onto the <b>Applications</b> folder in the same window. Then you can eject the disk image.</p>'),
('<h3>Beim ersten Start erlauben</h3>', '<h3>Allow it on first launch</h3>'),
('<p>Starte Setwerk. macOS meldet, dass die App nicht überprüft werden kann – klicke auf <b>„Fertig“</b>. Dann <b>Systemeinstellungen → Datenschutz & Sicherheit → „Trotzdem öffnen“</b> und bestätigen.</p>',
 '<p>Start Setwerk. macOS says the app cannot be verified – click <b>“Done”</b>. Then <b>System Settings → Privacy & Security → “Open Anyway”</b> and confirm.</p>'),
('<div class="t">Datenschutz & Sicherheit</div><div class="crumb">Sicherheit</div><div class="row"><div><b>„Setwerk“ wurde blockiert,</b>um deinen Mac zu schützen.</div><span class="open">Trotzdem öffnen</span>',
 '<div class="t">Privacy & Security</div><div class="crumb">Security</div><div class="row"><div><b>“Setwerk” was blocked</b>to protect your Mac.</div><span class="open">Open Anyway</span>'),
('<p style="margin-top:14px">Für Profis geht es auch per Terminal:</p>', '<p style="margin-top:14px">Pros can also use Terminal:</p>'),
('data-copy="xattr">Kopieren</button>', 'data-copy="xattr">Copy</button>'),
('<span>iOS / iPadOS 16.4 oder neuer</span><span>Safari</span><span>kein App Store nötig</span>', '<span>iOS / iPadOS 16.4 or later</span><span>Safari</span><span>no App Store needed</span>'),
('<h3>Setwerk in Safari öffnen</h3><p>Öffne diese Seite auf deinem iPhone oder iPad in <b>Safari</b> und tippe auf den Button.</p>', '<h3>Open Setwerk in Safari</h3><p>Open this page on your iPhone or iPad in <b>Safari</b> and tap the button.</p>'),
('🌐 Setwerk in Safari öffnen', '🌐 Open Setwerk in Safari'),
('<h3>Teilen → „Zum Home-Bildschirm“</h3><p>Tippe unten auf das <b>Teilen-Symbol</b> (Quadrat mit Pfeil), scrolle und wähle <b>„Zum Home-Bildschirm“</b> – dann <b>„Hinzufügen“</b>.</p>',
 '<h3>Share → “Add to Home Screen”</h3><p>Tap the <b>share icon</b> (square with arrow), scroll and choose <b>“Add to Home Screen”</b> – then <b>“Add”</b>.</p>'),
('<span class="sym">⬆︎</span>Teilen</div><div class="bubble"><span class="sym">＋</span>Zum Home-Bildschirm</div><div class="bubble"><span class="sym">✓</span>Hinzufügen',
 '<span class="sym">⬆︎</span>Share</div><div class="bubble"><span class="sym">＋</span>Add to Home Screen</div><div class="bubble"><span class="sym">✓</span>Add'),
('<h3>Fertig – wie eine echte App</h3><p>Setwerk liegt jetzt mit eigenem Icon auf deinem Home-Bildschirm, startet im Vollbild und funktioniert auch <b>offline</b>.</p>',
 '<h3>Done – just like a real app</h3><p>Setwerk now has its own icon on your home screen, starts full screen and also works <b>offline</b>.</p>'),
('<span>Windows 10 oder 11</span><span>ohne Admin-Rechte</span><span>ca. 0,5 MB</span>', '<span>Windows 10 or 11</span><span>no admin rights</span><span>approx. 0.5 MB</span>'),
('<h3>Installer herunterladen</h3>\n        <p>Lade <b>Setwerk-Windows-Setup.exe</b> herunter. Sie landet in deinem Ordner <b>Downloads</b>.</p>',
 '<h3>Download the installer</h3>\n        <p>Download <b>Setwerk-Windows-Setup.exe</b>. It ends up in your <b>Downloads</b> folder.</p>'),
('⬇ Setwerk-Windows-Setup.exe herunterladen', '⬇ Download Setwerk-Windows-Setup.exe'),
('<h3>„Windows hat den PC geschützt“? Kein Problem.</h3>', '<h3>“Windows protected your PC”? No problem.</h3>'),
('<p>Beim ersten Start zeigt Windows diese blaue Meldung, weil Setwerk (noch) kein kostenpflichtiges Zertifikat hat. Klicke auf <b>„Weitere Informationen“</b> und dann auf <b>„Trotzdem ausführen“</b>.</p>',
 '<p>On first launch Windows shows this blue message because Setwerk has no paid certificate (yet). Click <b>“More info”</b> and then <b>“Run anyway”</b>.</p>'),
('>Der Computer wurde durch Windows geschützt</div>', '>Windows protected your PC</div>'),
('>Von Microsoft Defender SmartScreen wurde der Start einer unbekannten App verhindert …</div>', '>Microsoft Defender SmartScreen prevented an unrecognized app from starting …</div>'),
('>Weitere Informationen</div>', '>More info</div>'),
('>Trotzdem ausführen</span>', '>Run anyway</span>'),
('<h3>Installer durchklicken</h3>\n        <p><b>Weiter → Installieren → Fertigstellen</b>. Setwerk liegt danach im <b>Startmenü</b> (auf Wunsch auch auf dem Desktop). Admin-Rechte sind nicht nötig.</p>',
 '<h3>Click through the installer</h3>\n        <p><b>Next → Install → Finish</b>. Setwerk is then in the <b>Start menu</b> (and on the desktop if you like). No admin rights needed. The installer itself is in German.</p>'),
('<p style="font-size:14.5px">Hinweis: Setwerk nutzt die „Microsoft Edge WebView2-Runtime“. Bei Windows 11 ist sie schon dabei. Falls sie fehlt, öffnet der Installer automatisch die Download-Seite von Microsoft.</p>',
 '<p style="font-size:14.5px">Note: Setwerk uses the “Microsoft Edge WebView2 Runtime”, which comes with Windows 11. If it is missing, the installer opens Microsoft’s download page automatically.</p>'),
('<span>Chrome, Edge, Firefox oder Safari</span><span>Android · Linux · ChromeOS · jeder Browser</span>', '<span>Chrome, Edge, Firefox or Safari</span><span>Android · Linux · ChromeOS · any browser</span>'),
('<h3>Setwerk im Browser öffnen</h3><p>Setwerk läuft direkt im Browser – ohne Installation.</p>', '<h3>Open Setwerk in your browser</h3><p>Setwerk runs right in the browser – no installation.</p>'),
('🌐 Web-App öffnen</a>', '🌐 Open web app</a>'),
('<h3>Optional: als App installieren</h3><p>In <b>Chrome oder Edge</b> oben in der App auf <b>„⬇ App installieren“</b> klicken (oder das ⊕-Symbol in der Adressleiste). Auf <b>Android</b>: Menü ⋮ → <b>„App installieren“</b>. Danach startet Setwerk in einem eigenen Fenster und offline.</p>',
 '<h3>Optional: install as an app</h3><p>In <b>Chrome or Edge</b> click <b>“⬇ Install app”</b> at the top of the app (or the ⊕ icon in the address bar). On <b>Android</b>: menu ⋮ → <b>“Install app”</b>. Setwerk then starts in its own window and offline.</p>'),
('🔒 <b>Warum warnen macOS und Windows überhaupt?</b> Apple und Microsoft zeigen diese Meldung bei jeder App, die nicht über ein kostenpflichtiges Entwickler-Zertifikat signiert wurde. Setwerk ist quelloffen – den kompletten Code kannst du auf <a href="https://github.com/setwerk-app/setwerk-app.github.io">GitHub</a> einsehen. Die App funktioniert offline, nutzt kein Tracking und lädt deine Bibliothek und Musik nirgendwohin hoch.',
 '🔒 <b>Why do macOS and Windows warn at all?</b> Apple and Microsoft show this message for every app that is not signed with a paid developer certificate. You can read Setwerk’s complete code on <a href="https://github.com/setwerk-app/setwerk-app.github.io">GitHub</a>. The app works offline, uses no tracking and never uploads your library or music.'),
('<div class="eyebrow">Fragen & Antworten</div><h2>Gut zu wissen</h2>', '<div class="eyebrow">Questions & answers</div><h2>Good to know</h2>'),
('<summary>Was kostet Setwerk?</summary><p>Nichts. Setwerk ist kostenlos – ohne Testphase und ohne Abo. Den Set-Builder kannst du sofort nutzen; für DJ-Schule und „Meine Dateien“ meldest du dich kostenlos per E-Mail-Code an.</p>',
 '<summary>How much does Setwerk cost?</summary><p>Nothing. Setwerk is free – no trial, no subscription. You can use the set builder right away; for the DJ school and “My files” you sign in for free with an email code.</p>'),
('<summary>Wo werden meine Bibliothek und meine Sets gespeichert?</summary><p>Ausschließlich auf deinem Gerät. Setwerk lädt weder deine Bibliothek noch deine Musik irgendwohin hoch. Deine Musikdateien werden nur lokal abgespielt.</p>',
 '<summary>Where are my library and sets stored?</summary><p>Only on your device. Setwerk never uploads your library or your music. Your music files are only played locally.</p>'),
('<summary>Welche DJ-Software wird unterstützt?</summary><p>Import aus Serato DJ Pro (Datenbank, Crates oder der ganze <code>_Serato_</code>-Ordner), Rekordbox (XML-Export inkl. Playlists) und Traktor (<code>collection.nml</code> inkl. Playlists). Mixed-In-Key-Energiewerte aus den Kommentaren werden erkannt. Export als Serato-Crate, Rekordbox-XML, M3U8 und PDF.</p>',
 '<summary>Which DJ software is supported?</summary><p>Import from Serato DJ Pro (database, crates, history or the whole <code>_Serato_</code> folder), Rekordbox (XML export incl. playlists) and Traktor (<code>collection.nml</code> incl. playlists and history). Mixed In Key energy values in comments are recognised. Export as Serato crate, Rekordbox XML, M3U8 and PDF.</p>'),
('<summary>Ich bin Anfänger – hilft mir Setwerk?</summary><p>Genau dafür gibt es den Mix-Coach: Zu jedem Übergang zeigt Setwerk Start-Zeitpunkt, Pitch, Bass-Swap und Hinweise zur Tonart. In der DJ-Schule lernst du Beatmatching, Phrasing und harmonisches Mixen – mit interaktivem Camelot-Rad.</p>',
 '<summary>I am a beginner – will Setwerk help me?</summary><p>That is exactly what the mix coach is for: for every transition Setwerk shows the start point, pitch, bass swap and key hints. In the DJ school you learn beatmatching, phrasing and harmonic mixing – with an interactive Camelot wheel.</p>'),
('<summary>Brauche ich Internet?</summary><p>Nein. Nach dem ersten Öffnen funktioniert Setwerk offline. Internet brauchst du nur für die Anmeldung (DJ-Schule, Meine Dateien) und für Updates.</p>',
 '<summary>Do I need internet?</summary><p>No. After the first start Setwerk works offline. You only need internet to sign in (DJ school, My files) and for updates.</p>'),
('<summary>Wie bekomme ich Updates?</summary><p>Die Web-App und die iPhone-Version aktualisieren sich automatisch. Für die Mac-App lädst du einfach den neuesten Installer von dieser Seite – er ersetzt die alte Version, deine Daten bleiben erhalten.</p>',
 '<summary>How do I get updates?</summary><p>The web app and the iPhone version update automatically. For the Mac and Windows apps, simply download the latest installer from this page – it replaces the old version and keeps your data. The app tells you when a new version is out.</p>'),
('<h2>Dein nächstes Set wartet.</h2>', '<h2>Your next set is waiting.</h2>'),
('Importiere deine Bibliothek, wähle eine Stimmung – und hör dir jeden Übergang an, bevor du ihn spielst.', 'Import your library, pick a mood – and hear every transition before you play it.'),
('<span>Sets, in denen jeder Übergang sitzt.</span>', '<span>Sets where every transition lands.</span>'),
('<a href="app/">Web-App</a>', '<a href="app/">Web app</a>'),
('>Alle Versionen</a><a href="impressum/">Impressum</a><a href="datenschutz/">Datenschutz</a><a href="nutzungsbedingungen/">Nutzungsbedingungen</a>',
 '>All versions</a><a href="impressum/">Imprint</a><a href="datenschutz/">Privacy</a><a href="nutzungsbedingungen/">Terms</a> <span style="opacity:.6">(German)</span>'),
("b.textContent='Kopiert ✓';setTimeout(()=>b.textContent='Kopieren',1500)", "b.textContent='Copied ✓';setTimeout(()=>b.textContent='Copy',1500)"),
]
missing = [a for a, _ in T if a not in s]
if missing:
    sys.exit('Not found in index.html (update tools/build-en.py):\n- ' + '\n- '.join(m[:90] for m in missing))
for a, b in T:
    s = s.replace(a, b)

# Newsletter is German-only (Brevo double opt-in mails are German) → drop it on the English page
s = re.sub(r'<section id="newsletter".*?</section>\n', '', s, flags=re.S)
s = re.sub(r'<script>\n\(function\(\)\{var nl=window\.SETWERK_NEWSLETTER.*?</script>\n', '', s, flags=re.S)
s = s.replace('<script src="config.js?v=5"></script>\n', '')

# Relative paths: the page lives one folder deeper; the web app opens in English
def fix(m):
    attr, url = m.group(1), m.group(2)
    if re.match(r'^(https?:|#|mailto:|tel:|\.\./|data:)', url):
        return m.group(0)
    if url.startswith('app/'):
        url = 'app/?lang=en' if url == 'app/' else url
    return f'{attr}="../{url}"'
s = re.sub(r'\b(href|src)="([^"]*)"', fix, s)
s = s.replace('href="../en/"', 'href="./"')

out = ROOT / 'en' / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(s)
left = re.findall(r'[A-ZÄÖÜa-zäöüß]*[äöüß][a-zäöüß]*', re.sub(r'<style>.*?</style>|<script>.*?</script>', '', s, flags=re.S))
print(f'✓ {out.relative_to(ROOT)} written · remaining umlaut words: {sorted(set(left))[:20]}')
