/* Setwerk – Sprache (Deutsch / English)
   Die App ist auf Deutsch geschrieben. Ist Englisch gewählt, übersetzt diese Datei alle angezeigten Texte live:
   Wörterbuch (Zahlen als {n}), ein paar Muster für Texte mit Namen, Datumsformat und PDF-Export.
   Sprache: ?lang=en / ?lang=de, sonst gespeicherte Wahl, sonst Systemsprache. */
(function(){
const KEY='setwerk.lang';
let lang=null;
try{const q=new URLSearchParams(location.search).get('lang');if(q==='en'||q==='de'){localStorage.setItem(KEY,q);lang=q}else lang=localStorage.getItem(KEY)}catch(_){}
if(!lang)lang=/^de\b/i.test(navigator.language||'de')?'de':'en';
window.SETWERK_LANG=lang;
window.setLang=l=>{try{localStorage.setItem(KEY,l)}catch(_){};const u=new URL(location.href);u.searchParams.delete('lang');location.replace(u.toString())};
window.tr=s=>s;
if(lang!=='en')return;
document.documentElement.lang='en';

/* ---------- Wörterbuch: Deutsch → English ({n} = Zahl) ---------- */
const D=new Map(Object.entries({
// Live-Kiste
'Melde dich an, um die Live-Kiste zu nutzen':'Sign in to use the Live-Kiste','Live-Kiste öffnen':'Open Live-Kiste','Live-Kiste im Browser öffnen':'Open Live-Kiste in your browser','Beats bauen und live spielen':'Build beats and play live',
'Eine Techno-Groovebox im Browser: Beats bauen, eigene Songs und Vocals drüberlegen, mit Effekten und Drops live spielen.':'A techno groovebox in your browser: build beats, layer your own songs and vocals, and play live with effects and drops.',
'Kostenlos mit deinem Setwerk-Konto. Am besten auf einem Tablet im Querformat. Songs und Beats bleiben nur auf deinem Gerät.':'Free with your Setwerk account. Works best on a tablet in landscape (the groovebox itself is in German). Songs and beats stay on your device only.',
// Gig-Wünsche & No-Gos
'⭐ Wunschliste':'⭐ Wish list','– kommt garantiert ins Set dieses Gigs':'– guaranteed in this gig’s set','🚫 No-Gos':'🚫 No-gos','– läuft bei diesem Gig nie':'– never plays at this gig',
'Wunsch-Track suchen …':'Search wish track …','Wunsch-Track für diesen Gig suchen':'Search wish track for this gig','No-Go-Track suchen …':'Search no-go track …','No-Go-Track für diesen Gig suchen':'Search no-go track for this gig',
'Gilt zusätzlich zu den Listen im Set-Builder, sobald du für diesen Gig ein Set baust. Wird mit „Gig speichern“ übernommen.':'Applies on top of the Set Builder lists whenever you build a set for this gig. Saved with “Save gig”.',
'⭐ {n} Wunsch':'⭐ {n} wish','⭐ {n} Wünsche':'⭐ {n} wishes','🚫 {n} No-Go':'🚫 {n} no-go','🚫 {n} No-Gos':'🚫 {n} no-gos','Wünsche:':'Wishes:','No-Gos:':'No-gos:','Wunsch':'Wish','No-Go':'No-go',
// Set-Uhrzeiten
'{n} Tracks · {n}:{n}–{n}:{n} · {n} min · Flow-Score {n}/{n}':'{n} tracks · {n}:{n}–{n}:{n} · {n} min · flow score {n}/{n}',
'🕙 Beginn':'🕙 Start','Uhrzeit entfernen – wieder Minuten ab Set-Start zeigen':'Remove time – show minutes from set start again','Uhrzeit entfernen':'Remove time',
'Uhrzeit eintragen → Trackliste und PDF zeigen, wann welcher Track läuft':'Enter a time → tracklist and PDF show when each track plays',
'Anhören':'Listen','Gespeichert':'Saved','Keine Änderungen':'No changes','Speichern & nächster':'Save & next','💾 Speichern':'💾 Save',
'⚠️ Ohne BPM kommt dieser Track in kein Set. Trag das Tempo ein oder tippe es mit.':'⚠️ Without BPM this track never makes it into a set. Enter the tempo or tap along.',
'Halbes Tempo (z. B. {n} → {n})':'Half tempo (e.g. {n} → {n})','Doppeltes Tempo (z. B. {n} → {n})':'Double tempo (e.g. {n} → {n})',
'🥁 Im Takt tippen':'🥁 Tap along to the beat','Im Takt tippen':'Tap along to the beat','Leertaste oder T geht auch':'Space or T works too',
'Mindestens {n} Schläge – nach {n} Sekunden Pause beginnt die Messung neu.':'At least {n} beats – after a {n}-second pause the measurement starts over.',
'Weiter tippen …':'Keep tapping …','Weiter tippen … ({n}/{n})':'Keep tapping … ({n}/{n})','Schläge':'beats','wird übernommen':'applied','{n} Schläge · wird übernommen':'{n} beats · applied',
'Tonart wählen (Camelot)':'Pick key (Camelot)','z. B. {n}':'e.g. {n}',
'BPM bitte zwischen {n} und {n}':'BPM must be between {n} and {n}','Tonart nicht erkannt – z. B. {n}A, Am oder F#m':'Key not recognised – e.g. {n}A, Am or F#m',
'BPM, Tonart, Genre bearbeiten · Tap-Tempo':'Edit BPM, key, genre · tap tempo','Track bearbeiten':'Edit track',
'Ohne BPM kommt der Track in kein Set – jetzt eintragen':'Without BPM the track never makes it into a set – add it now','⚠️ BPM':'⚠️ BPM',
'🎧 Läuft ein Track, den du nicht hast?':'🎧 Playing a track you don\'t have?',
'Zum Beispiel beim DJ vor dir oder beim B2B: Tempo und Tonart reichen – Setwerk sucht passende Anschluss-Tracks aus deiner Bibliothek.':'E.g. the DJ before you or a B2B: tempo and key are enough – Setwerk finds matching follow-up tracks from your library.',
'🥁 Tippen':'🥁 Tap','Im Takt tippen (mind. {n}×)':'Tap along to the beat (at least {n}×)','Halbes Tempo':'Half tempo','Doppeltes Tempo':'Double tempo',
'? unbekannt':'? unknown','Name':'Name','optional, z. B. „Track vom Opener“':'optional, e.g. “opener\'s track”','Als „läuft gerade“ setzen':'Set as “now playing”',
'Fremder Track':'Unknown track','LÄUFT GERADE · 🎧 NICHT IN DEINER BIBLIOTHEK':'NOW PLAYING · 🎧 NOT IN YOUR LIBRARY','✏️ Ändern':'✏️ Change',
'BPM bitte zwischen {n} und {n} – oder im Takt tippen':'BPM must be between {n} and {n} – or tap along',
'🎧 Fremder Track gesetzt – hier sind deine Anschluss-Tracks':'🎧 Unknown track set – here are your follow-up tracks',
'📨 Wunschliste vom Gastgeber':'📨 Request list from the host','📨 Formular herunterladen':'📨 Download form','📥 Antwort importieren':'📥 Import reply',
'Formular herunterladen und dem Brautpaar/Gastgeber schicken (läuft ohne Internet). Die Antwort-Datei hier importieren – Setwerk findet die Songs in deiner Bibliothek.':'Download the form and send it to the couple/host (works offline). Import the reply file here – Setwerk finds the songs in your library.',
'Wunschliste':'Request-list','📨 Formular gespeichert – jetzt dem Gastgeber schicken (z. B. per WhatsApp oder E-Mail)':'📨 Form saved – now send it to the host (e.g. via WhatsApp or email)',
'📥 Wunschliste importieren':'📥 Import request list','📂 Datei wählen':'📂 Choose file','…oder Text hier einfügen':'…or paste the text here','Antwort als Text einfügen':'Paste reply as text',
'nicht in deiner Bibliothek':'not in your library','⭐ Wünsche':'⭐ Requests','🚫 No-Gos':'🚫 No-gos','💬 Momente':'💬 Moments','Momente':'Moments',
'Nicht gefundene Songs und Momente kommen in die Notizen des Gigs – so hast du sie beim Vorbereiten im Blick.':'Songs not found and moments go into the gig notes – so you have them in view while preparing.',
'✓ In den Gig übernehmen':'✓ Add to gig','Wünsche, nicht in der Bibliothek':'Requests not in library','No-Gos, nicht in der Bibliothek':'No-gos not in library',
'Keine Setwerk-Wunschliste erkannt':'No Setwerk request list found','Datei zu groß':'File too large',
'📨 {n} Wünsche und {n} No-Gos übernommen':'📨 {n} requests and {n} no-gos added','📨 {n} Wünsche und {n} No-Gos übernommen · {n} nicht in der Bibliothek (siehe Notizen)':'📨 {n} requests and {n} no-gos added · {n} not in library (see notes)','📨 {n} Wünsche und {n} No-Gos übernommen · {n} auf der Einkaufsliste':'📨 {n} requests and {n} no-gos added · {n} on the shopping list','⭐ {n} Wünsche übernommen':'⭐ {n} requests added','🛒 {n} Songs fehlen noch':'🛒 {n} songs still missing',
'⭐ {n}/{n} Wünsche gefunden · 🚫 {n}/{n} No-Gos gefunden':'⭐ {n}/{n} requests found · 🚫 {n}/{n} no-gos found',
'⏱ Länge':'⏱ Length','−{n} min':'−{n} min','+{n} min':'+{n} min','Ende um':'End at','Set-Länge anpassen':'Adjust set length',
'Set um ca. {n} Minuten kürzen – die schwächsten Übergänge fliegen raus':'Shorten the set by about {n} minutes – the weakest transitions go first',
'Set um ca. {n} Minuten verlängern – passende Tracks werden eingefügt':'Extend the set by about {n} minutes – matching tracks are added',
'Set um ca. {n} Minuten verlängern':'Extend the set by about {n} minutes',
'Länger spielen? Ende eintragen – Setwerk füllt auf oder kürzt.':'Playing longer? Enter the end time – Setwerk fills up or trims.',
'Länger spielen oder früher Schluss? Setwerk füllt passend auf oder kürzt.':'Playing longer or finishing early? Setwerk fills up with matching tracks or trims.',
'⏱ Passt schon – die Länge stimmt.':'⏱ All good – the length already fits.',
'⏱ Keine passenden Tracks mehr in der Quelle':'⏱ No more matching tracks in the source',
'⏱ Nichts zu kürzen – Pins und Must-Plays bleiben drin':'⏱ Nothing to trim – pins and must-plays stay in',
'⏱ +{n} Tracks ab Platz {n} eingefügt · ↶ Rückgängig':'⏱ +{n} tracks added from slot {n} · ↶ Undo',
'⏱ +{n} Tracks ab Platz {n} eingefügt · Ende ca. {n}:{n} · ↶ Rückgängig':'⏱ +{n} tracks added from slot {n} · ends approx. {n}:{n} · ↶ Undo',
'⏱ {n} Tracks entfernt – die schwächsten Übergänge zuerst · ↶ Rückgängig':'⏱ {n} tracks removed – weakest transitions first · ↶ Undo',
'⏱ {n} Tracks entfernt – die schwächsten Übergänge zuerst · Ende ca. {n}:{n} · ↶ Rückgängig':'⏱ {n} tracks removed – weakest transitions first · ends approx. {n}:{n} · ↶ Undo',
'⚠️ Nur {n} von {n} Tracks gefunden':'⚠️ Only {n} of {n} tracks found',
'⚠️ Nur {n} von {n} Tracks entfernt – Pins und Must-Plays bleiben drin':'⚠️ Only {n} of {n} tracks removed – pins and must-plays stay in',
'✓ im Plan':'✓ on schedule','Geplanter Beginn dieses Tracks':'Planned start of this track',
// Nicht spielen
'🚫 Nicht spielen':'🚫 Do not play','– kommen nie ins Set':'– never go into a set','Nicht spielen':'Do not play','Track suchen, der nie laufen soll …':'Search a track that should never play …','Nicht-spielen-Track suchen':'Search do-not-play track',
'Gilt überall: Set bauen, Alternativen ⇄, Set-Doktor, Live-Assistent und Brücken-Tracks. Praktisch für ausgenudelte Hits, Tracks mit schlechter Qualität oder Songs, die der Veranstalter nicht will. Auch direkt im Set über ⇄ → „🚫 Nie wieder“.':'Applies everywhere: building sets, alternatives ⇄, Set Doctor, Live assistant and bridge tracks. Handy for overplayed hits, low-quality files or songs the promoter does not want. Also right in the set via ⇄ → “🚫 Never again”.',
'🚫 Nie wieder':'🚫 Never again','Track kommt auf die Nicht-spielen-Liste und wird durch den besten Ersatz getauscht':'Puts the track on the do-not-play list and swaps in the best replacement',
// Must-Plays & Pins
'⭐ Must-Plays':'⭐ Must-plays','– kommen garantiert ins Set':'– guaranteed to be in the set','Must-Plays':'Must-plays','Must-Play':'Must-play',
'Track suchen und hinzufügen …':'Search and add a track …','Must-Play suchen':'Search must-play','Treffer':'Results','Kein Track gefunden':'No track found','ohne BPM':'no BPM','Entfernen':'Remove',
'Setwerk setzt sie dorthin, wo ihre Energie zur Kurve passt, und baut die Übergänge drumherum. Im fertigen Set hält 📌 einen Track beim Neu-Würfeln an seinem Platz.':'Setwerk places them where their energy fits the curve and builds the transitions around them. In the finished set, 📌 keeps a track in its slot when you re-roll.',
'Dieser Track hat keine BPM – erst in der Bibliothek ergänzen':'This track has no BPM – add it in the library first',
'Angepinnt':'Pinned','Lösen':'Unpin','Anpinnen – bleibt beim Neu-Würfeln an diesem Platz':'Pin – stays in this slot when you re-roll',
'⚠️ {n} Must-Play(s) passen nicht ins Set – Set länger machen':'⚠️ {n} must-play(s) do not fit into the set – make the set longer',
'🎲 Neu gewürfelt – {n} angepinnte Tracks bleiben an ihrem Platz':'🎲 Re-rolled – {n} pinned tracks stay in their slot',
// Kalender & Tastatur
'📆 Kalender':'📆 Calendar','Termin mit Erinnerung in deinen Kalender (Apple, Google, Outlook)':'Add the date with reminders to your calendar (Apple, Google, Outlook)',
'📆 Alle in den Kalender ({n})':'📆 All to calendar ({n})','📆 Kalender-Datei erstellt – öffnen, um den Termin zu übernehmen':'📆 Calendar file created – open it to add the event',
'📆 {n} Gigs als Kalender-Datei exportiert':'📆 {n} gigs exported as a calendar file',
'⌨️ Tastatur:':'⌨️ Keyboard:','= Vorschlag übernehmen ·':'= take suggestion ·','= letzten zurück ·':'= undo last ·','= Suche':'= search',
'↶ Letzten zurücknehmen':'↶ Undo last track','Letzten gespielten Track zurücknehmen (Taste ⌫)':'Take back the last played track (key ⌫)',
'Track suchen, der gerade läuft':'Search the track that is playing now',
'Noch kein Set – in Setwerk unter Gigs auf „Set bauen“ klicken.':'No set yet – click “Build set” under Gigs in Setwerk.','Notizen:':'Notes:','Packliste offen:':'Packing list open:','Packliste komplett ✓':'Packing list complete ✓',
'Morgen:':'Tomorrow:','Set & Packliste checken':'check set & packing list','In 3 Stunden:':'In 3 hours:',
// Setwerk Pro
'✨ Setwerk Pro':'✨ Setwerk Pro','🩺 Set-Doktor':'🩺 Set Doctor','🎛️ Booth-Modus':'🎛️ Booth mode','📸 Set-Story':'📸 Set story',
'Set-Doktor':'Set Doctor','Booth-Modus':'Booth mode','Set-Story':'Set story',
'Kostenlos mit Konto – Anmeldung per Code aus der E-Mail, kein Passwort.':'Free with an account – sign in with a code from your email, no password.',
'Freigeschaltet mit deinem Konto. Alles läuft lokal auf deinem Gerät.':'Unlocked with your account. Everything runs locally on your device.',
'Optimiert dein Set mit einem Klick: bessere Reihenfolge, schwache Übergänge ersetzt, Flow-Score rauf.':'Optimises your set in one click: better order, weak transitions replaced, flow score up.',
'Die Großansicht fürs DJ-Pult: was läuft, was kommt, wie du mixt – gut lesbar im dunklen Club.':'The big view for the DJ booth: what is playing, what comes next, how to mix – easy to read in a dark club.',
'Dein Set als Bild für Instagram & Co.: Energiekurve, Trackliste, Flow-Score.':'Your set as an image for Instagram & co.: energy curve, tracklist, flow score.',
'ist Teil von Setwerk Pro':'is part of Setwerk Pro',
'✓ Kostenlos – du brauchst nur ein Konto':'✓ Free – all you need is an account',
'✓ Anmeldung per Code aus der E-Mail, kein Passwort':'✓ Sign in with a code from your email, no password',
'✓ Deine Bibliothek und Musik bleiben auf deinem Gerät':'✓ Your library and music stay on your device',
'👤 Kostenlos anmelden':'👤 Sign in for free','Später':'Later',
'Setwerk sucht die beste Reihenfolge für dein Set und ersetzt schwache Übergänge durch passendere Tracks aus deiner Quelle. Die Energiekurve bleibt, Kapitel bleiben getrennt.':'Setwerk finds the best order for your set and replaces weak transitions with better-fitting tracks from your source. The energy curve stays, chapters stay separate.',
'Reihenfolge optimieren':'Optimise order','Schwache Übergänge durch bessere Tracks ersetzen':'Replace weak transitions with better tracks','Ersten und letzten Track behalten':'Keep first and last track',
'🩺 Set untersuchen':'🩺 Examine set','🩺 Nochmal untersuchen':'🩺 Examine again','✅ Übernehmen':'✅ Apply','⏳ Untersuche …':'⏳ Examining …',
'✅ Dein Set ist schon top – der Set-Doktor hat nichts Besseres gefunden.':'✅ Your set is already great – the Set Doctor found nothing better.',
'{n} Tracks umgestellt':'{n} tracks reordered','{n} Tracks ersetzt':'{n} tracks replaced','Tracks umgestellt':'tracks reordered','Tracks ersetzt':'tracks replaced',
'🔑 Key-Clashes: {n} →':'🔑 Key clashes: {n} →','⏱ Große Tempo-Sprünge: {n} →':'⏱ Big tempo jumps: {n} →',
'🩺 Set-Doktor: Flow-Score {n} → {n} · mit ↶ Rückgängig zurück':'🩺 Set Doctor: flow score {n} → {n} · ↶ Undo reverts it',
'LÄUFT GERADE':'NOW PLAYING','ALS NÄCHSTES':'UP NEXT','DANACH':'AFTER THAT','Nächster Track ▶':'Next track ▶','◀ Zurück':'◀ Back',
'🏁 Letzter Track – gleich ist Schluss.':'🏁 Last track – almost done.','Set-Uhr starten':'Start set clock','Booth-Modus beenden':'Exit booth mode',
'{n} Takte':'{n} bars','überblenden · Bass-Swap nach {n} Takten':'blend · bass swap after {n} bars',
'Gleiches Tempo – nur Beats übereinanderlegen':'Same tempo – just line up the beats',
'Leertaste / → = nächster Track · ← = zurück · Esc = beenden · Bildschirm bleibt an':'Space / → = next track · ← = back · Esc = exit · screen stays on',
'Dein Set als Bild im Story-Format (1080×1920) – für Instagram, TikTok oder WhatsApp. Wird auf deinem Gerät erzeugt.':'Your set as an image in story format (1080×1920) – for Instagram, TikTok or WhatsApp. Created on your device.',
'Trackliste zeigen':'Show tracklist','Aus, wenn du deine Track-IDs nicht verraten willst.':'Turn off if you do not want to give away your track IDs.',
'DJ-Name, Event und Akzentfarbe kommen aus „Branding für PDF“ unter dem Set.':'DJ name, event and accent colour come from “Branding for PDF” below the set.',
'⬇ Bild speichern':'⬇ Save image','📤 Teilen':'📤 Share','📸 Set-Story gespeichert':'📸 Set story saved','Vorschau der Set-Story':'Set story preview',
'MEIN SET':'MY SET','Mein Set':'My set','ENERGIEKURVE':'ENERGY CURVE','TRACKLISTE':'TRACKLIST','weitere Tracks':'more tracks','Geplant mit Setwerk':'Planned with Setwerk',
// Übergangs-Check: Brücken im Set & Verlauf
'🌉 Brücke suchen':'🌉 Find bridge','Kein Treffer.':'No match.','Weitere Aktionen: anpinnen, verschieben, Alternativen, entfernen':'More actions: pin, move, alternatives, remove','Track suchen: Titel oder Artist':'Search track: title or artist','Kein passender Track gefunden':'No matching track found','✗ Nicht zuordnen':'✗ Leave unmatched','von dir gewählt':'chosen by you','Anderen Track aus deiner Bibliothek wählen':'Choose another track from your library','✎ Ändern':'✎ Change','🔎 Zuordnen':'🔎 Match','Falsch erkannt? Mit „✎ Ändern“ wählst du selbst den richtigen Track. Nicht gefundene Wünsche kommen auf die 🛒 Einkaufsliste des Gigs, Momente in die Notizen.':'Wrong match? Use “✎ Change” to pick the right track yourself. Requests not found go on the gig’s 🛒 shopping list, moments into the notes.','Einkaufsliste':'Shopping list','Wünsche von':'Requests from','1 Wunsch ist jetzt in deiner Bibliothek':'1 request is now in your library','Wünsche sind jetzt in deiner Bibliothek':'requests are now in your library','⭐ Als Wünsche übernehmen':'⭐ Add as requests','1 Song fehlt noch':'1 song still missing','Songs fehlen noch':'songs still missing','⬇ Einkaufsliste':'⬇ Shopping list','📋 Kopieren':'📋 Copy','Einkaufsliste leeren':'Clear shopping list','Leeren?':'Clear?','🛒 Einkaufsliste gespeichert':'🛒 Shopping list saved','📋 Einkaufsliste kopiert':'📋 Shopping list copied','🛒 Einkaufsliste geleert':'🛒 Shopping list cleared','Wünsche übernommen':'requests added','Ganzes Set reparieren':'Repair whole set','🩹 Ganzes Set reparieren':'🩹 Repair whole set','🩹 1 schwacher Übergang':'🩹 1 weak transition','Für jeden schwachen Übergang einen passenden Brücken-Track vorschlagen':'Suggest a matching bridge track for every weak transition','Für die schwachen Übergänge gibt es in deiner Bibliothek leider keinen Brücken-Track, der es deutlich besser macht. Tipp: ⇄ Alternativen im Set ausprobieren.':'Unfortunately your library has no bridge track that clearly improves the weak transitions. Tip: try ⇄ alternatives in the set.','Brücken einfügen':'Insert bridges','🌉 Brücken einfügen':'🌉 Insert bridges','Set wird länger':'Set gets longer','⇄ Tracks tauschen':'⇄ Swap tracks','Länge bleibt gleich':'Length stays the same','Tracks tauschen':'Swap tracks','kein Tausch':'no swap','raus:':'out:','rein:':'in:','Art der Reparatur':'Type of repair','Für die schwachen Übergänge gibt es in deiner Bibliothek leider keinen Brücken-Track, der es deutlich besser macht.':'Unfortunately your library has no bridge track that clearly improves the weak transitions.','Für die schwachen Übergänge gibt es in deiner Bibliothek leider keinen Track zum Tauschen, der es deutlich besser macht.':'Unfortunately your library has no track to swap in that clearly improves the weak transitions.','Für jeden schwachen Übergang einen Brücken-Track oder einen besser passenden Track vorschlagen':'Suggest a bridge track or a better-fitting track for every weak transition','keine Brücke':'no bridge','Nichts ausgewählt':'Nothing selected','Brücken-Tracks und Mix-Tipp für diesen Übergang':'Bridge tracks and mix tip for this transition',
'🌉 Im Set einfügen':'🌉 Insert into set','← Zurück zum Set':'← Back to set','Dieser Übergang ist':'This transition is','in deinem aktuellen Set.':'in your current set.','Nr. {n}':'No. {n}',
'Diese Tracks passen zu beiden – ein Klick setzt die Brücke im Set zwischen A und B:':'These tracks fit both – one click puts the bridge between A and B in your set:',
'🕘 Zuletzt geprüft:':'🕘 Recently checked:','Verlauf leeren':'Clear history',
// Kopf & Navigation
'Setwerk – DJ-Set-Planer':'Setwerk – DJ set planner',
'Sets, in denen jeder Übergang sitzt.':'Sets where every transition lands.',
'⬇ App installieren':'⬇ Install app','👤 Anmelden':'👤 Sign in','Set-Builder':'Set builder','Bibliothek':'Library','Dateien':'Files','DJ-Schule':'DJ school',
'Konto':'Account',
'deine@email.de':'your@email.com',
'ZEIT':'TIME','ARTIST – TITEL':'ARTIST – TITLE','{n} Tracks · {n} min · Flow-Score {n}/{n}':'{n} tracks · {n} min · flow score {n}/{n}','Erstellt mit Setwerk · Seite {n}/{n}':'Made with Setwerk · page {n}/{n}',
// Home
'Guten Morgen':'Good morning','Hallo':'Hello','Guten Abend':'Good evening','⚡ Set bauen':'⚡ Build set',
'Tipp: Trag deinen DJ-Namen ein – er erscheint hier und auf deinen PDF-Tracklisten.':'Tip: Enter your DJ name – it appears here and on your PDF track lists.',
'Gespeicherte Sets':'Saved sets','Tracks in der Bibliothek':'Tracks in library','Ø Set-Score':'Avg. set score','Kommende Gigs':'Upcoming gigs',
'Set generieren':'Generate set','Stimmung wählen – Set in Sekunden':'Pick a mood – set in seconds','Bibliothek importieren':'Import library',
'Live-Assistent':'Live assistant','Was passt als Nächstes?':'What fits next?','Gig anlegen':'Add gig','Termin, Set & Packliste':'Date, set & packing list',
'Letzte Sets':'Recent sets','Alle anzeigen →':'Show all →','Noch keine Sets gespeichert.':'No saved sets yet.','Bau dein erstes Set und speichere es.':'Build your first set and save it.',
'Tipp des Tages:':'Tip of the day:','📬 Updates, neue Funktionen & Video-Tutorials per E-Mail':'📬 Updates, new features & video tutorials by email (in German)',
'Anmelden':'Sign up','Datenschutz':'Privacy','Verbessern →':'Improve →','Tonart':'Key','Energie-Daten':'Energy data','Braucht Aufmerksamkeit':'Needs attention',
'Nächster Gig':'Next gig','Alle Gigs →':'All gigs →','Kein Gig geplant.':'No gig planned.','Impressum':'Imprint','Nutzungsbedingungen':'Terms',
'Mit der Anmeldung willigst du in den Empfang von Update-Infos per E-Mail ein (Versand über Brevo, ab {n} Jahren). Bestätigungsmail (Double-Opt-in), abmelden jederzeit mit einem Klick.':
 'By signing up you agree to receive update news by email (sent via Brevo, age {n}+). Confirmation email (double opt-in), unsubscribe any time with one click.',
'Spiel im Warm-up ruhiger, als du denkst. Der Floor muss erst warm werden – der Peak kommt später.':'Play the warm-up calmer than you think. The floor needs to warm up first – the peak comes later.',
'Starte neue Tracks immer auf der „Eins“ einer Phrase (alle {n} oder {n} Takte). Dann wirkt jeder Übergang geplant.':'Always start new tracks on the “one” of a phrase (every {n} or {n} bars). Then every transition feels planned.',
'Nie zwei Basslines gleichzeitig: Bass von Track B erst beim Bass-Swap reindrehen.':'Never two basslines at once: only bring in track B’s bass at the bass swap.',
'Energie-Boost-Trick: Ein Wechsel um +{n} auf dem Camelot-Rad (z. B. {n}A → {n}A) hebt die Stimmung spürbar.':'Energy boost trick: moving +{n} on the Camelot wheel (e.g. {n}A → {n}A) noticeably lifts the mood.',
'Pack immer einen zweiten USB-Stick ein. Sticks gehen genau dann kaputt, wenn man sie braucht.':'Always pack a second USB stick. Sticks break exactly when you need them.',
'Gain so einstellen, dass die Pegelanzeige im grünen/gelben Bereich bleibt – rot klingt verzerrt und schadet der Anlage.':'Set the gain so the meter stays green/yellow – red sounds distorted and harms the sound system.',
'Leute gehen zur Bar? Kurz Energie rausnehmen oder etwas Bekanntes spielen – dann wieder aufbauen.':'People heading to the bar? Take the energy down briefly or play something familiar – then build up again.',
'Bereite mehr Tracks vor, als du brauchst. Die {n} Alternativen pro Slot (⇄) sind dein Plan B.':'Prepare more tracks than you need. The {n} alternatives per slot (⇄) are your plan B.',
'Bei großen Tempo-Sprüngen: lieber kurz und knackig wechseln ({n} Takte) oder per Echo-Out, statt lange zu überblenden.':'For big tempo jumps: switch short and sharp ({n} bars) or use an echo-out instead of a long blend.',
// Sets & Verlauf
'Deine Set-Historie – öffnen, weiter bearbeiten, exportieren. Der Name lässt sich direkt anklicken und ändern.':'Your set history – open, keep editing, export. Click the name to rename it.',
'Noch keine gespeicherten Sets.':'No saved sets yet.','Bau im Set-Builder ein Set und klick auf':'Build a set in the set builder and click','💾 Set speichern':'💾 Save set',
'Öffnen':'Open','Duplizieren':'Duplicate','Löschen?':'Delete?','Klicken zum Umbenennen':'Click to rename','Score':'Score',
'🕘 Gespielt':'🕘 Played','Verlauf löschen':'Clear history','Sessions':'Sessions','gespielte Tracks':'tracks played','verschiedene Songs':'different songs','nie gespielt':'never played',
'🔥 Meistgespielt':'🔥 Most played','💎 Vergessene Favoriten':'💎 Forgotten favourites','Mindestens {n}× gespielt, aber seit über {n} Monaten nicht mehr.':'Played at least {n}×, but not for over {n} months.',
'Keine – du spielst deine Favoriten regelmäßig.':'None – you play your favourites regularly.','Als Crate speichern':'Save as crate','Entfernen':'Remove','Datum unbekannt':'Date unknown',
'Wirklich löschen?':'Really delete?','Abspielen':'Play',
'Importiere deinen Verlauf und sieh, was du wann gespielt hast. Setwerk kann dann beim Set-Bauen zuletzt gespielte Tracks meiden.':'Import your history and see what you played when. Setwerk can then skip recently played tracks when building a set.',
'Serato DJ Pro:':'Serato DJ Pro:','den Ordner':'import the folder','(oder den ganzen':'(or the whole','-Ordner) unter „Bibliothek“ importieren.':'folder) under “Library”.',
'Traktor:':'Traktor:','die Dateien':'import the files','aus':'from','importieren.':'.','Der Verlauf bleibt nur auf diesem Gerät.':'The history stays on this device only.',
'{n} gespielte Tracks sind nicht in deiner Setwerk-Bibliothek und fließen nicht in die Statistik ein.':'{n} played tracks are not in your Setwerk library and are not counted.',
// Gigs
'Neuer Gig':'New gig','Plane deine Bookings – Setwerk baut dir das passende Set und hakt mit dir die Packliste ab.':'Plan your bookings – Setwerk builds the right set and ticks off the packing list with you.',
'Name / Anlass':'Name / occasion','Datum':'Date','Beginn':'Start','Set-Länge (min)':'Set length (min)','Ort':'Venue','Stimmung':'Mood','Energiekurve':'Energy curve',
'Notizen (Wünsche, Kontakt, Technik vor Ort)':'Notes (requests, contact, equipment on site)','Gig speichern':'Save gig','Zurücksetzen':'Reset',
'Klick auf „Set bauen“: Setwerk nimmt Länge, Stimmung und Kurve des Gigs und verknüpft das gespeicherte Set.':'Click “Build set”: Setwerk uses the gig’s length, mood and curve and links the saved set.',
'Keine kommenden Gigs. Leg links deinen nächsten an.':'No upcoming gigs. Add your next one on the left.','z. B. Geburtstag Connor':'e.g. Connor’s birthday','Club / Location, Stadt':'Club / venue, city',
'z. B. Gastgeber wünscht {n}er-Hits, DDJ-FLX{n} vor Ort, Ansprechpartner: …':'e.g. host wants {n}s hits, DDJ-FLX{n} on site, contact: …',
'⚡ Set für diesen Gig':'⚡ Set for this gig','Set öffnen':'Open set','🎒 Packliste {n}/{n}':'🎒 Packing list {n}/{n}','Packliste':'Packing list','Bearbeiten':'Edit','Vergangen':'Past',
'heute':'today','morgen':'tomorrow','gestern':'yesterday','in {n} Tagen':'in {n} days','vor {n} Tagen':'{n} days ago',
'Set exportiert & auf USB-Stick (plus Ersatz-Stick)':'Set exported & on USB stick (plus a spare)','Kopfhörer + Adapter (3,5 ↔ 6,3 mm)':'Headphones + adapter (3.5 ↔ 6.3 mm)',
'Kabel: Cinch, Klinke, ggf. XLR':'Cables: RCA, jack, XLR if needed','Laptop-Netzteil & Mehrfachsteckdose':'Laptop charger & power strip','Alle Tracks offline – nicht auf Streaming verlassen':'All tracks offline – don’t rely on streaming',
'Notfall-Playlist (z. B. auf dem Handy)':'Emergency playlist (e.g. on your phone)','Trackliste/PDF griffbereit':'Track list/PDF at hand','Gehörschutz':'Ear protection',
'Ansprechpartner, Ankunftszeit & Soundcheck geklärt':'Contact, arrival time & soundcheck sorted','Technik vor Ort geklärt (Controller, CDJs, Mixer, Monitor?)':'Equipment on site sorted (controller, CDJs, mixer, monitor?)',
// Moods & curves
'🎲 Offen':'🎲 Open','🌊 Deep & hypnotisch':'🌊 Deep & hypnotic','🖤 Dunkel & treibend':'🖤 Dark & driving','☀️ Euphorisch':'☀️ Euphoric','🕺 Groovy & funky':'🕺 Groovy & funky',
'💫 Melodisch & emotional':'💫 Melodic & emotional','🍹 Chill / Lounge':'🍹 Chill / lounge','Offen':'Open','Deep & hypnotisch':'Deep & hypnotic','Dunkel & treibend':'Dark & driving','Euphorisch':'Euphoric',
'Melodisch & emotional':'Melodic & emotional','Chill / Lounge':'Chill / lounge',
'Stetiger Aufbau':'Steady build','Wellen':'Waves','Sunset / Cooldown':'Sunset / cooldown','Der klassische Club-Bogen':'The classic club arc','Opener / Warm-up-Slot':'Opener / warm-up slot',
'Hoch einsteigen, oben bleiben':'Start high, stay high','Spannung, Breaks, neue Peaks':'Tension, breaks, new peaks','Closing & Afterhour':'Closing & after-hours',
// Builder
'Quelle':'Source','– mehrere Crates anhaken zum Kombinieren':'– tick several crates to combine','Gesamte Bibliothek':'Whole library','Crates filtern …':'Filter crates …',
'Noch keine Crates – im Tab „Crates“ anlegen oder Serato-Crates importieren.':'No crates yet – create them in the “Crates” tab or import Serato crates.',
'Smart Crates':'Smart crates','Zusammengeführt':'Merged','Serato-Crates':'Serato crates','Rekordbox-Playlists':'Rekordbox playlists','Traktor-Playlists':'Traktor playlists',
'🌙 Ganze Nacht in Kapiteln planen':'🌙 Plan the whole night in chapters','Länge:':'Length:','Ø Spielzeit/Track':'Avg. time/track','Start-BPM':'Start BPM','auto':'auto',
'🕘 Zuletzt Gespieltes meiden':'🕘 Skip recently played','Aus':'Off','letzte Session':'last session','letzte {n} Sessions':'last {n} sessions','letzte {n} Tage':'last {n} days',
'Ziel: ca. {n} Tracks':'Target: approx. {n} tracks','FLOW-SCORE':'FLOW SCORE','Spielzeit':'Play time','gebaut in':'built in','🔑 Tonarten':'🔑 Keys','⚡ Energie':'⚡ Energy',
'Die meisten Punkte verloren bei:':'Most points lost on:','Die meisten Punkte verloren bei: Genre.':'Most points lost on: genre.','Die meisten Punkte verloren bei: Tonarten.':'Most points lost on: keys.',
'Die meisten Punkte verloren bei: Tempo.':'Most points lost on: tempo.','Die meisten Punkte verloren bei: Energie.':'Most points lost on: energy.',
'Viele Genre-Wechsel – im Set-Builder nur passende Crates als Quelle anhaken.':'Many genre changes – tick only matching crates as the source in the set builder.',
'{n} Key-Clashes':'{n} key clashes','{n} Key-Clash':'{n} key clash','{n} große Tempo-Sprünge':'{n} big tempo jumps','{n} großer Tempo-Sprung':'{n} big tempo jump',
'┄ Ziel-Energiekurve':'┄ Target energy curve','━ Dein Set':'━ Your set','Punktfarbe = Camelot-Tonart':'Dot colour = Camelot key','Trackliste':'Track list',
'↶ Rückgängig':'↶ Undo','▶ Set abspielen':'▶ Play set','🎲 Neu würfeln':'🎲 Reshuffle','nach oben':'move up','nach unten':'move down','{n} Alternativen für diesen Slot':'{n} alternatives for this slot','entfernen':'remove',
'Relativ (Dur/Moll)':'Relative (major/minor)','Perfekt':'Perfect','Harmonisch':'Harmonic','Energie-Boost +{n}':'Energy boost +{n}','Energie −{n}':'Energy −{n}','Halbton-Boost':'Semitone boost',
'Diagonal':'Diagonal','Key-Clash':'Key clash','Key unbekannt':'Key unknown','gewählt':'selected','Genre-Wechsel':'Genre change',
'Energie {n}→{n} (Ziel {n})':'Energy {n}→{n} (target {n})','🎧 Mix-Tipp · {n} Takte ({n}:{n})':'🎧 Mix tip · {n} bars ({n}:{n})',
'Starte Track B ca.':'Start track B about','vor dem Ende von A – das ist bei':'before the end of A – that is at','in Track A.':'in track A.','vor dem Ende von A.':'before the end of A.',
'B startet':'B starts','A ist raus':'A is out','Takt {n}:':'Bar {n}:','Takt {n}: Bass-Swap':'Bar {n}: bass swap','Takt {n}–{n}:':'Bars {n}–{n}:',
'B auf der „Eins“ einer neuen Phrase starten. Bass von B ganz raus (Low-EQ links), Lautstärke von B langsam hochziehen.':'Start B on the “one” of a new phrase. B’s bass fully out (low EQ left), slowly bring up B’s volume.',
'– Bass von A raus, Bass von B rein. Genau auf der Eins, nie beide Bässe gleichzeitig.':'– A’s bass out, B’s bass in. Exactly on the one, never both basses at once.',
'A mit dem Fader oder einem Hochpass-Filter ausblenden.':'Fade out A with the fader or a high-pass filter.',
'⏱ Track B von {n} auf':'⏱ Pitch track B from {n} to','pitchen (':'(','). Das ist viel – lieber Track A über ein paar Takte langsam angleichen oder per Echo-Out wechseln.':'). That is a lot – better adjust track A slowly over a few bars or switch with an echo-out.',
'⏱ Beide Tracks laufen im gleichen Tempo – nur noch die Beats übereinanderlegen (Sync oder Jogwheel).':'⏱ Both tracks run at the same tempo – just line up the beats (sync or jog wheel).',
'Halftime/Double-Time: B läuft im Verhältnis {n}:{n} – das passt rhythmisch.':'Half-time/double-time: B runs at a {n}:{n} ratio – rhythmically that works.',
'Kurzer Wechsel:':'Quick switch:','B auf der Eins starten – am besten auf einen Break von A oder direkt auf den Drop von B.':'Start B on the one – ideally on a break of A or right on B’s drop.',
'Nach {n} Takten':'After {n} bars','Bass tauschen und A zügig rausnehmen – oder A mit Echo/Delay „ausklingen“ lassen.':'swap the bass and take A out quickly – or let A “ring out” with echo/delay.',
'🔑 Die Tonarten passen – du kannst lange überblenden, Melodien klingen zusammen harmonisch.':'🔑 The keys match – you can blend for a long time, melodies sound harmonic together.',
'🔑 Tonarten passen nur bedingt – Melodien nicht zu lange übereinanderlegen.':'🔑 The keys only partly match – don’t layer melodies for too long.',
'Tonarten beißen sich!':'Keys clash!','Melodien nicht überlagern – über die Drums wechseln (Intro/Outro ohne Melodie) oder Key-Shift nutzen.':'Don’t layer melodies – switch over the drums (intro/outro without melody) or use key shift.',
'Energie-Boost:':'Energy boost:','Die Tonart steigt um zwei Stufen – wirkt wie ein Lift, ideal vor einem Höhepunkt.':'The key rises two steps – feels like a lift, ideal before a peak.',
'⚡ Energie springt nach oben – lass B auf dem Drop einsetzen, das gibt Druck.':'⚡ Energy jumps up – bring B in on the drop for impact.',
'🌙 Energie fällt deutlich – lange, weiche Blende mit Filter, damit die Tanzfläche nicht abreißt.':'🌙 Energy drops clearly – long, soft blend with a filter so the dance floor doesn’t break.',
'Tipp: Unter „Bibliothek“ den Musikordner verbinden, dann kannst du dir den Übergang anhören.':'Tip: Connect your music folder under “Library” to listen to the transition.',
'🎧 Übergang anhören':'🎧 Hear transition','⏹ Stopp':'⏹ Stop','Ersatz für Slot {n} – aktuell':'Replacement for slot {n} – currently','Punkte. Rangfolge nach Passung zu Vorgänger und Nachfolger:':'points. Ranked by fit with previous and next track:','Einsetzen':'Insert',
'Export':'Export','⬇ M{n}U{n}-Playlist':'⬇ M{n}U{n} playlist','⬇ Rekordbox-XML':'⬇ Rekordbox XML','⬇ Serato-Crate':'⬇ Serato crate','⬇ PDF-Trackliste':'⬇ PDF track list',
'Branding für PDF':'Branding for PDF','DJ-Name':'DJ name','DJ Name':'DJ name','Set-Titel':'Set title','Event / Datum':'Event / date','Akzentfarbe':'Accent colour','Logo (PNG/JPG)':'Logo (PNG/JPG)','Kein Logo':'No logo',
'Rekordbox:':'Rekordbox:','Einstellungen → Erweitert → rekordbox xml → Datei wählen, dann die Playlist in der Seitenleiste unter „rekordbox xml“ importieren.':'Preferences → Advanced → rekordbox xml → choose file, then import the playlist from the sidebar under “rekordbox xml”.',
'Serato schließen, die':'Close Serato, copy the','-Datei nach':'file to','kopieren (bei Tracks auf einer externen Festplatte:':'(for tracks on an external drive:',
'auf dieser Platte) und Serato neu starten. Alternativ die M{n}U{n} einfach in Seratos Crate-Leiste ziehen.':'on that drive) and restart Serato. Or simply drag the M{n}U{n} into Serato’s crate panel.',
'M{n}U{n} in den Playlists-Bereich ziehen.':'Drag the M{n}U{n} into the playlists area.','Musik/_Serato_/Subcrates/':'Music/_Serato_/Subcrates/',
'Jedes Kapitel bekommt eigene Stimmung und Kurve – die Übergänge zwischen den Kapiteln werden ganz normal gemixt.':'Every chapter gets its own mood and curve – transitions between chapters are mixed as usual.','Jedes Kapitel bekommt eigene Stimmung und Kurve – die Übergänge zwischen den Kapiteln werden ganz normal gemixt. Reihenfolge ändern: am ⠿ ziehen oder mit ↑ ↓.':'Each chapter gets its own mood and curve – transitions between chapters are mixed as usual. Change the order: drag the ⠿ or use ↑ ↓.','🕙 Set-Beginn':'🕙 Set start','(optional)':'(optional)','Ziehen zum Verschieben':'Drag to move','(ab Set-Beginn)':'(from set start)',
'🏙 Club-Nacht · {n} h':'🏙 Club night · {n} h','🎉 Geburtstag/Party · {n} h':'🎉 Birthday/party · {n} h','🍸 Bar/Lounge · {n} h':'🍸 Bar/lounge · {n} h','🎪 Festival-Slot · {n} h':'🎪 Festival slot · {n} h',
'Kurve':'Curve','Min':'Min','+ Kapitel':'+ Chapter','gesamt · ca. {n} Tracks':'total · approx. {n} tracks','Kapitel {n}':'Chapter {n}','🌙 {n} Kapitel':'🌙 {n} chapters',
'Warm-up':'Warm-up','Aufbau':'Build-up','Peak':'Peak','Closing':'Closing','Dinner':'Dinner','Party':'Party','Ausklang':'Wind-down','Opener':'Opener','Afterhour':'After-hours',
'Zu wenige Tracks mit BPM in der Quelle':'Too few tracks with BPM in the source','Zu wenige passende Tracks':'Too few matching tracks','Kapitel':'Chapter',
// Live
'Beim Auflegen: Sag Setwerk, was gerade läuft – du bekommst sofort die besten nächsten Tracks.':'While playing: tell Setwerk what is on – you instantly get the best next tracks.',
'Vorschläge kommen aus der Quelle im Set-Builder ({n} Tracks).':'Suggestions come from the source in the set builder ({n} tracks).','Gespielt ({n})':'Played ({n})','Als Set übernehmen':'Save as set','Leeren':'Clear',
'Noch nichts gespielt.':'Nothing played yet.','Wähle links den Track, der gerade läuft':'Pick the track that is playing now on the left','Such oben links nach dem aktuellen Track.':'Search for the current track at the top left.',
'Track suchen: Titel, Artist, {n}A, {n} …':'Search track: title, artist, {n}A, {n} …','LÄUFT GERADE':'NOW PLAYING','Wohin soll die Energie?':'Where should the energy go?',
'⬇ Runterfahren':'⬇ Bring down','⏱ Set-Ende':'⏱ Set end','Set spontan um 15 Minuten verlängern':'Extend the set by 15 minutes','Set-Ende entfernen':'Remove set end','Wann ist dein Set zu Ende? Setwerk zeigt dir die Restzeit und wie viele Tracks noch reinpassen.':'When does your set end? Setwerk shows the time left and how many tracks still fit.','Verlängern? Oder jetzt den letzten Track ausspielen. 🙏':'Extend? Or play out the last track now. 🙏','🏁 Letzter Track! Such dir einen Closer, den alle kennen – danach ist Schluss.':'🏁 Last track! Pick a closer everyone knows – then it’s over.','🏁 Endspurt. Wie willst du enden?':'🏁 Final stretch. How do you want to finish?','🔥 Mit Knall enden':'🔥 End with a bang','🌙 Sanft ausklingen':'🌙 Fade out gently','Letzter Track!':'Last track!','Endspurt.':'Final stretch.','Wie willst du enden?':'How do you want to finish?','Such dir einen Closer, den alle kennen – danach ist Schluss.':'Pick a closer everyone knows – then it’s over.','➡ Halten':'➡ Hold','⬆ Hochfahren':'⬆ Lift','⚡ Peak':'⚡ Peak','Passt als Nächstes':'Fits next','Als Nächstes ✓':'Next ✓','Energie +{n}':'Energy +{n}','Energie -{n}':'Energy -{n}','Energie ±{n}':'Energy ±{n}',
'Für den Live-Assistenten brauchst du eine Bibliothek.':'You need a library for the live assistant.','Noch keine Bibliothek.':'No library yet.',
// Library
'Importiere deine':'Import your','-Collection (Datei → Collection im XML-Format exportieren), deine':'collection (File → Export Collection in xml format), your','oder deine':'or your',
'-Datenbank':'database','Musik/_Serato_/database V{n}':'Music/_Serato_/database V{n}','. Alles bleibt lokal in deinem Browser.':'. Everything stays local in your browser.',
'Datei hierher ziehen oder klicken':'Drag a file here or click',
'rekordbox.xml · collection.nml · Serato „database V{n}“ · Serato .crate-Dateien · ganzer _Serato_-Ordner · Verlauf (Serato .session, Traktor history_*.nml)':'rekordbox.xml · collection.nml · Serato “database V{n}” · Serato .crate files · whole _Serato_ folder · history (Serato .session, Traktor history_*.nml)',
'📁 Ordner importieren (z. B. _Serato_)':'📁 Import folder (e.g. _Serato_)','Demo-Bibliothek laden':'Load demo library','Bibliothek leeren':'Clear library','Wirklich leeren? Nochmal klicken':'Really clear? Click again',
'Tracks < {n} BPM als Double-Time':'Tracks < {n} BPM as double-time','nur Club-Genres':'club genres only','immer':'always','nie':'never',
'Serato & Co. erkennen schnelle Tracks oft im halben Tempo (z. B. {n} statt {n} BPM)':'Serato & co. often detect fast tracks at half tempo (e.g. {n} instead of {n} BPM)',
'Energie fehlt? Setwerk liest „Energy N“ aus Kommentaren (z. B. Mixed In Key) oder schätzt sie aus BPM + Genre. Du kannst sie in der Tabelle anpassen.':'Missing energy? Setwerk reads “Energy N” from comments (e.g. Mixed In Key) or estimates it from BPM + genre. You can adjust it in the table.',
'Suchen: Titel, Artist, Genre, {n}A, {n} …':'Search: title, artist, genre, {n}A, {n} …','Titel':'Title','Key':'Key','Energie':'Energy','Dauer':'Duration','aus Tag':'from tag','geschätzt':'estimated','gemessen':'measured','manuell':'manual',
'Genre gepflegt':'Genre set','Tonart vorhanden':'Key present','BPM vorhanden':'BPM present','Echte Energie-Daten (Tag, Audio oder manuell)':'Real energy data (tag, audio or manual)','Aufräumen':'Clean up',
'🏷 Genre-Schreibweisen vereinheitlichen ({n})':'🏷 Unify genre spellings ({n})','👤 Artist-Namen bereinigen ({n})':'👤 Clean up artist names ({n})','👯 Duplikate anzeigen ({n})':'👯 Show duplicates ({n})','⚠️ Unvollständige Tracks anzeigen ({n})':'⚠️ Show incomplete tracks ({n})',
'Beispiel: „Trance“ / „trance“ → „Trance“ · „Nu Disco“ / „Nu-Disco“ → „Nu Disco“ · „Deep House“ / „Deep-House“ → „Deep House“':'Example: “Trance” / “trance” → “Trance” · “Nu Disco” / “Nu-Disco” → “Nu Disco” · “Deep House” / “Deep-House” → “Deep House”',
'🎵 Musikordner verbinden':'🎵 Connect music folder','– optional':'– optional','📁 Ordner wählen':'📁 Choose folder',
'Wähle den Ordner mit deinen Musikdateien. Sie werden nur lokal abgespielt und nie hochgeladen. Danach: Vorhören, „Übergang anhören“ und Energie aus dem Audio messen.':'Choose the folder with your music files. They are only played locally and never uploaded. Then: preview, “hear transition” and measure energy from the audio.',
'⚡ Energie aus Audio messen':'⚡ Measure energy from audio','Genres':'Genres','BPM-Bereich':'BPM range','mit Tonart':'with key','Energie geschätzt':'energy estimated','{n} Tracks':'{n} tracks',
'Noch keine Tracks.':'No tracks yet.','Starte mit „Bibliothek importieren“ oder lade die Demo.':'Start with “Import library” or load the demo.','Bibliothek ist leer – zuerst importieren oder Demo laden.':'Library is empty – import first or load the demo.',
'{n} Audiodateien · {n} Tracks verbunden':'{n} audio files · {n} tracks connected','Duplikate':'Duplicates','Unvollständig':'Incomplete','Behalten':'Keep',
// Crates
'Neue Smart Crate':'New smart crate','Filtert automatisch nach Genre, BPM, Energie und Tonart – und bleibt aktuell, wenn du neu importierst.':'Filters automatically by genre, BPM, energy and key – and stays up to date when you import again.',
'Name':'Name','Genre enthält (Komma-getrennt, leer = alle)':'Genre contains (comma-separated, empty = all)','BPM von':'BPM from','bis':'to','Energie von':'Energy from','Tonart (Camelot – leer = alle)':'Key (Camelot – empty = all)',
'Live-Treffer:':'Live matches:','Crate speichern':'Save crate','🔗 Crates zusammenführen':'🔗 Merge crates','Hake mindestens {n} Crates an – egal ob Smart Crate, Serato, Rekordbox oder Traktor.':'Tick at least {n} crates – smart crate, Serato, Rekordbox or Traktor.',
'Deine Smart Crates':'Your smart crates','Klick auf „Set bauen“, um direkt aus einer Crate zu planen.':'Click “Build set” to plan straight from a crate.','Noch keine Smart Crates. Leg links deine erste an.':'No smart crates yet. Create your first on the left.',
'Aus deiner DJ-Software':'From your DJ software','Serato-Crates (':'Serato crates (','oder den ganzen':'or the whole',
'-Ordner), Rekordbox- und Traktor-Playlists werden beim Import automatisch übernommen. Importiere zuerst die Bibliothek, damit die Tracks gefunden werden.':'folder), Rekordbox and Traktor playlists are taken over automatically on import. Import the library first so the tracks can be found.',
'Noch keine Crates importiert. In „Bibliothek“ .crate-Dateien oder den _Serato_-Ordner hineinziehen.':'No crates imported yet. Drag .crate files or the _Serato_ folder into “Library”.',
'z. B. Peak Techno {n}+':'e.g. Peak Techno {n}+','techno, acid':'techno, acid','Alle Tracks':'All tracks','Bearbeiten ✎':'Edit ✎','Neu zusammenführen':'Merge','Originale löschen':'Delete originals',
'Name der neuen Crate':'Name of the new crate','Auswahl aufheben':'Clear selection','{n} Einträge':'{n} entries','nicht in der Bibliothek':'not in the library','Zusammenführen':'Merge',
// Player
'Ganzer Song':'Full song','Vorschau {n} s':'Preview {n} s','Zurück':'Back','Play/Pause (Leertaste)':'Play/pause (space)','Weiter':'Next','Ganzer Song oder {n}-Sekunden-Vorschau':'Full song or {n}-second preview','Lautstärke':'Volume','Schließen':'Close',
'🎵 Song nicht verbunden':'🎵 Song not connected','🎵 Keine Songs aus dem Set verbunden':'🎵 No songs from the set connected','Setwerk spielt':'Setwerk plays','deine eigenen Musikdateien':'your own music files',
'ab. Verbinde dafür einmal deinen Musikordner – deine Musik bleibt dabei auf deinem Gerät.':'. Connect your music folder once – your music stays on your device.',
'ab. Diese Datei wurde in deinem Musikordner nicht gefunden.':'. This file was not found in your music folder.','📁 Musikordner verbinden':'📁 Connect music folder','📂 Dateien in „Meine Dateien“ ablegen':'📂 Add files to “My files”','Abbrechen':'Cancel',
'Tipp: Wähle den Ordner, in dem deine Tracks liegen (z. B. deinen Serato-Musikordner). Setwerk ordnet die Dateien automatisch über den Dateinamen zu.':'Tip: Choose the folder with your tracks (e.g. your Serato music folder). Setwerk matches the files automatically by file name.',
'Ganze Songs':'Full songs','Vorschau: {n} Sekunden pro Song':'Preview: {n} seconds per song',
// Account & files
'Melde dich an, um „Meine Dateien“ zu nutzen':'Sign in to use “My files”','Lege Musik, PDFs, Rider und Notizen ab. Die Dateien selbst bleiben trotzdem nur auf diesem Gerät.':'Store music, PDFs, riders and notes. The files themselves still stay on this device only.',
'✓ Kostenlos':'✓ Free','✓ Kein Passwort – Anmeldung per Code aus der E-Mail':'✓ No password – sign in with a code from the email','✓ Set-Builder, Bibliothek & Live bleiben ohne Konto nutzbar':'✓ Set builder, library & live stay usable without an account',
'👤 Mit E-Mail anmelden':'👤 Sign in with email','👤 Anmelden oder registrieren':'👤 Sign in or register','Der Anmeldedienst ist gerade nicht erreichbar. Prüf deine Internetverbindung – klappt es dann immer noch nicht, liegt es an uns: bitte später nochmal versuchen.':'The sign-in service can’t be reached right now. Check your internet connection – if it still doesn’t work, the problem is on our side: please try again later.','👤 Konto erstellen':'👤 Create account','Einloggen':'Sign in','👤 Einloggen':'👤 Sign in','Passwort (mind. 8 Zeichen)':'Password (at least 8 characters)','Passwort wiederholen':'Repeat password','Passwort':'Password','Neues Passwort (mind. 8 Zeichen)':'New password (at least 8 characters)','Passwort anzeigen':'Show password','✓ Registrieren in einer Minute – mit E-Mail und Passwort':'✓ Register in a minute – with email and password','Registrieren':'Register','Konto erstellen':'Create account','Kostenlos: DJ-Schule, „Meine Dateien“, Setwerk Pro und die Live-Kiste – und deine Sets und Gigs sind auf allen Geräten gleich.':'Free: DJ school, “My files”, Setwerk Pro and the Live Box – and your sets and gigs stay the same on all your devices.','Willkommen zurück! Melde dich mit E-Mail und Passwort an.':'Welcome back! Sign in with your email and password.','Passwort vergessen? Mit Code per E-Mail anmelden':'Forgot your password? Sign in with a code by email','📬 Mit Code anmelden':'📬 Sign in with a code','Passwort vergessen oder noch keins? Du bekommst einen Anmelde-Code per E-Mail. Danach kannst du unter „Dein Konto“ ein neues Passwort festlegen.':'Forgot your password or don’t have one yet? We’ll email you a sign-in code. Afterwards you can set a new password under “Your account”.','← Zurück':'← Back','📬 E-Mail bestätigen':'📬 Confirm your email','🔑 Passwort festlegen oder ändern':'🔑 Set or change password','Passwort speichern':'Save password','Das Passwort braucht mindestens 8 Zeichen.':'Your password needs at least 8 characters.','Die Passwörter stimmen nicht überein.':'The passwords don’t match.','Bitte dein Passwort eingeben.':'Please enter your password.','Diese E-Mail ist schon registriert – melde dich an.':'This email is already registered – please sign in.','Zu viele Versuche – bitte kurz warten.':'Too many attempts – please wait a moment.','Bitte bestätige zuerst deine E-Mail-Adresse (Link oder Code in der Mail).':'Please confirm your email address first (link or code in the email).','E-Mail oder Passwort falsch. Noch kein Passwort? Nutze „Passwort vergessen“.':'Wrong email or password. No password yet? Use “Forgot your password”.','Wird erstellt …':'Creating …','Anmelden …':'Signing in …','🔑 Passwort gespeichert – ab jetzt kannst du dich damit anmelden':'🔑 Password saved – you can now sign in with it','Melde dich an, um die DJ-Schule zu nutzen':'Sign in to use the DJ school','Lektionen, Camelot-Rad, Werkzeuge und dein Lernfortschritt – auf all deinen Geräten.':'Lessons, Camelot wheel, tools and your progress – on all your devices.',
'Anmeldung wird geprüft …':'Checking sign-in …','👤 Mit E-Mail anmelden ':'👤 Sign in with email',
'Mit deinem Konto nutzt du die DJ-Schule und „Meine Dateien“ – und dein Fortschritt, deine Sets und Gigs sind auf allen Geräten gleich. Kein Passwort: du bekommst einen Code per E-Mail.':'With your account you can use the DJ school and “My files” – and your progress, sets and gigs are the same on all devices. No password: you get a code by email.',
'Ich bin mindestens {n} Jahre alt und akzeptiere die':'I am at least {n} years old and accept the','. Die':'. I have read the','Datenschutzerklärung':'privacy policy','habe ich zur Kenntnis genommen.':'(German).',
'Deine Musik und Dateien werden nie hochgeladen. Du kannst dein Konto jederzeit selbst löschen.':'Your music and files are never uploaded. You can delete your account yourself at any time.','Code senden':'Send code','Wird gesendet …':'Sending …',
'Bitte bestätige Alter und Nutzungsbedingungen.':'Please confirm your age and the terms.','Bitte eine gültige E-Mail-Adresse eingeben.':'Please enter a valid email address.',
'📬 Code eingeben':'📬 Enter code','Wir haben dir eine E-Mail an':'We sent an email to','geschickt.':'.','← Andere E-Mail':'← Other email','Code':'Code','Code ungültig oder abgelaufen.':'Code invalid or expired.',
'Gib den Code aus der Mail ein – oder klick einfach auf „Jetzt anmelden“. Keine Mail? Schau im Spam-/Werbung-Ordner nach.':'Enter the code from the email. No email? Check your spam folder.',
'Eine Mail wurde gerade schon verschickt – bitte kurz warten und im Spam-Ordner nachsehen.':'An email was just sent – please wait a moment and check your spam folder.',
'👤 Dein Konto':'👤 Your account','Abgeglichen werden DJ-Schule-Fortschritt, Sets, Gigs, Smart Crates und Branding. Deine Bibliothek und deine Dateien bleiben nur auf diesem Gerät.':'Synced: DJ school progress, sets, gigs, smart crates and branding. Your library and your files stay on this device only.',
'Zuletzt abgeglichen:':'Last synced:','Abmelden':'Sign out','Konto löschen':'Delete account','Wirklich löschen? Nochmal klicken':'Really delete? Click again','Wird gelöscht …':'Deleting …','☁️ Jetzt abgleichen':'☁️ Sync now','Fertig':'Done',
'Meine Dateien':'My files','Musik, PDFs, Bilder und Notizen – gespeichert':'Music, PDFs, images and notes – stored','nur auf diesem Gerät':'on this device only','. Nichts wird hochgeladen.':'. Nothing is uploaded.',
'{n} Dateien · {n} KB':'{n} files · {n} KB','{n} Dateien · {n} MB':'{n} files · {n} MB','{n} Datei · {n} KB':'{n} file · {n} KB','{n} Datei · {n} MB':'{n} file · {n} MB','frei: ca. {n} GB':'free: approx. {n} GB','frei: ca. {n} MB':'free: approx. {n} MB',
'Dateien hierher ziehen oder klicken':'Drag files here or click','MP{n}, WAV, AIFF, FLAC, M{n}A · PDF · Bilder · Text':'MP{n}, WAV, AIFF, FLAC, M{n}A · PDF · images · text','📁 Ganzen Ordner ablegen':'📁 Add whole folder','🗒️ Neue Notiz':'🗒️ New note',
'Alle':'All','🎵 Musik':'🎵 Music','🖼️ Bilder':'🖼️ Images','📝 Notizen':'📝 Notes','Noch keine Dateien. Leg Musik, Rider, Setlisten oder Notizen ab.':'No files yet. Add music, riders, set lists or notes.','Dateien suchen …':'Search files …',
'Notiz':'Note','Speichern':'Save','Titel der Notiz':'Note title','Löschen':'Delete','Herunterladen':'Download','Öffnen ↗':'Open ↗','mit Bibliothek verbunden':'linked to library',
// What's new & install
'Los geht’s':'Let’s go','Version {n}.{n}':'Version {n}.{n}','Setwerk installieren':'Install Setwerk','Alles klar':'Got it',
'🗑️ Konto jederzeit selbst löschen (unter „Konto“)':'🗑️ Delete your account yourself any time (under “Account”)','🔒 Mehr Datenschutz: alle Bibliotheken kommen jetzt direkt von Setwerk statt von fremden Servern':'🔒 More privacy: all libraries now come straight from Setwerk instead of third-party servers',
'📄 Neue Nutzungsbedingungen und überarbeitete Datenschutzerklärung':'📄 New terms of use and revised privacy policy',
'🎵 Musik-Player: ganze Songs anhören – mit Play/Pause, Zurück/Weiter, Zeitleiste und Lautstärke':'🎵 Music player: listen to full songs – with play/pause, back/next, timeline and volume',
'▶ „Set abspielen“ spielt dein ganzes Set in Reihenfolge (ganzer Song oder {n}-s-Vorschau)':'▶ “Play set” plays your whole set in order (full song or {n}-s preview)','⌨️ Medientasten und Leertaste steuern den Player':'⌨️ Media keys and space bar control the player',
'📬 Newsletter-Anmeldung in der App':'📬 Newsletter sign-up in the app','🔐 DJ-Schule und „Meine Dateien“ jetzt mit Anmeldung (kostenlos, per E-Mail-Code)':'🔐 DJ school and “My files” now with sign-in (free, by email code)',
'📁 Meine Dateien: Musik, PDFs und Notizen lokal ablegen – Musik wird automatisch mit der Bibliothek verbunden':'📁 My files: store music, PDFs and notes locally – music is linked to the library automatically',
'🎓 DJ-Schule mit Fortschritt: Lektionen abhaken':'🎓 DJ school with progress: tick off lessons','👤 Optionales Konto: Anmeldung per E-Mail-Code, Fortschritt, Sets & Gigs auf allen Geräten':'👤 Optional account: sign in by email code, progress, sets & gigs on all devices',
'🌙 E-Mail-Felder im dunklen Design':'🌙 Email fields in dark design','🪟 Setwerk gibt es jetzt auch für Windows (Installer)':'🪟 Setwerk is now available for Windows (installer)','🔔 Update-Hinweise direkt in der App':'🔔 Update notices right in the app',
'📬 Newsletter für neue Funktionen und Videos':'📬 Newsletter for new features and videos','🎵 Doppelte Songs landen nie zweimal im Set':'🎵 Duplicate songs never end up twice in a set','📱 Besseres Layout auf dem Handy':'📱 Better layout on phones',
'🏠 Home-Dashboard':'🏠 Home dashboard','🎧 Mix-Coach für jeden Übergang':'🎧 Mix coach for every transition','⇄ {n} Alternativen pro Slot + Rückgängig':'⇄ {n} alternatives per slot + undo','🎚️ Live-Assistent':'🎚️ Live assistant',
'🌙 Ganze Nacht in Kapiteln':'🌙 Whole night in chapters','📅 Gigs mit Packliste':'📅 Gigs with packing list','🩺 Library Health':'🩺 Library health','🎓 DJ-Schule mit Camelot-Rad':'🎓 DJ school with Camelot wheel',
'🕘 Gespielt-Verlauf: Serato- und Traktor-Verlauf importieren, meistgespielte Tracks und vergessene Favoriten':'🕘 Play history: import Serato and Traktor history, most played tracks and forgotten favourites',
'🔁 Set-Builder kann zuletzt gespielte Tracks meiden':'🔁 Set builder can skip recently played tracks','🇬🇧 Setwerk gibt es jetzt auch auf Englisch':'🇬🇧 Setwerk is now available in English',
'Tippe unten auf':'Tap','Teilen':'Share','und dann auf':'and then','„Zum Home-Bildschirm“':'“Add to Home Screen”','Wähle in der Menüleiste':'In the menu bar choose','Ablage → Zum Dock hinzufügen …':'File → Add to Dock …',
'Oder lade die':'Or download the','native Mac-App':'native Mac app','Download & Anleitung':'Download & guide','Öffne Setwerk in':'Open Setwerk in','oder':'or','und klicke rechts in der Adressleiste auf das Installieren-Symbol ⊕.':'and click the install icon ⊕ on the right of the address bar.',
'🎉 Neue Version {n}.{n} verfügbar':'🎉 New version {n}.{n} available','Jetzt laden':'Download now','Neue Version verfügbar':'New version available',
// DJ school
'Die Grundlagen, kurz und praktisch – passend zu dem, was Setwerk dir in jedem Mix-Tipp anzeigt.':'The basics, short and practical – matching what Setwerk shows in every mix tip.','Dein Fortschritt: {n}/{n} Lektionen':'Your progress: {n}/{n} lessons',
'☁️ wird mit deinem Konto abgeglichen':'☁️ synced with your account','Lektion verstanden':'Lesson understood','Stark! Lektion abgehakt ✅':'Great! Lesson done ✅',
'{n} · Beatmatching – zwei Tracks im gleichen Takt':'{n} · Beatmatching – two tracks in sync','Damit zwei Tracks zusammen klingen, müssen sie':'For two tracks to sound good together, they must run','gleich schnell':'at the same speed',
'laufen (gleiche BPM) und ihre Kicks müssen':'(same BPM) and their kicks must hit','gleichzeitig':'at the same time','kommen.':'.','So geht’s:':'How it works:',
'Starte Track B im Kopfhörer. Gleiche mit dem Pitch-Fader das Tempo an (Setwerk sagt dir im Mix-Tipp genau, wie viel Prozent). Dann schiebst du B mit dem Jogwheel, bis die Kicks deckungsgleich sind. Läuft B davon, minimal nachpitchen.':'Start track B in your headphones. Match the tempo with the pitch fader (the mix tip tells you exactly how many percent). Then nudge B with the jog wheel until the kicks line up. If B drifts, adjust the pitch slightly.',
'💡 Sync-Button ist kein Schummeln – aber übe es auch ohne. Dann bist du sicher, wenn Sync mal danebenliegt.':'💡 The sync button isn’t cheating – but practise without it too. Then you’re safe when sync gets it wrong.',
'{n} · Phrasing – auf der Eins mixen':'{n} · Phrasing – mixing on the one','Elektronische Musik ist in':'Electronic music is built in','Takten':'bars',
'gebaut: {n} Schläge = {n} Takt, {n} Takte = kleiner Abschnitt,':': {n} beats = {n} bar, {n} bars = small section,','{n} oder {n} Takte = eine Phrase':'{n} or {n} bars = one phrase',
'. An Phrasengrenzen passiert etwas – Break, Drop, neue Elemente.':'. At phrase boundaries something happens – break, drop, new elements.','Regel:':'Rule:',
'Starte Track B immer auf der „Eins“ einer neuen Phrase von Track A. Dann fallen die Höhepunkte beider Tracks zusammen und der Übergang wirkt geplant statt zufällig.':'Always start track B on the “one” of a new phrase of track A. Then the highlights of both tracks line up and the transition feels planned instead of random.',
'💡 Zähl mit: „{n}-{n}-{n}-{n}, {n}-{n}-{n}-{n}, …“ bis {n} oder {n}. Nach ein paar Mixen hörst du die Phrasen von allein. Der Takte-Rechner unten sagt dir, wie lang {n} oder {n} Takte bei deinem Tempo dauern.':'💡 Count along: “{n}-{n}-{n}-{n}, {n}-{n}-{n}-{n}, …” up to {n} or {n}. After a few mixes you hear the phrases by yourself. The bar calculator below tells you how long {n} or {n} bars last at your tempo.',
'{n} · EQ-Mixing & Bass-Swap':'{n} · EQ mixing & bass swap','Zwei Basslines gleichzeitig = Matsch. Deshalb:':'Two basslines at once = mud. So:','Bass von B raus':'B’s bass out',
', wenn du ihn startest. In der Mitte des Übergangs tauschst du auf der Eins:':' when you start it. In the middle of the transition you swap on the one:','A-Bass raus, B-Bass rein':'A’s bass out, B’s bass in','– das ist der Bass-Swap.':'– that’s the bass swap.',
'Mitten und Höhen kannst du langsamer übergeben. Zum Schluss nimmst du A mit dem Fader oder einem Hochpass-Filter raus.':'Mids and highs can be handed over more slowly. Finally you take A out with the fader or a high-pass filter.',
'💡 Jeder Mix-Tipp in Setwerk zeigt dir den genauen Takt für den Bass-Swap. Mit verbundenem Musikordner kannst du ihn dir sogar vorher anhören.':'💡 Every mix tip in Setwerk shows the exact bar for the bass swap. With a connected music folder you can even listen to it beforehand.',
'{n} · Harmonisches Mixen mit dem Camelot-Rad':'{n} · Harmonic mixing with the Camelot wheel','Jede Tonart hat einen Platz auf dem':'Every key has a place on the','Camelot-Rad':'Camelot wheel',
'(z. B. {n}A = a-Moll, {n}B = C-Dur). Tracks, die nah beieinander liegen, klingen zusammen harmonisch.':'(e.g. {n}A = A minor, {n}B = C major). Tracks that are close to each other sound harmonic together.','Sichere Wechsel:':'Safe moves:',
'gleiche Zahl ({n}A→{n}A), ±{n} ({n}A→{n}A oder {n}A), gleiche Zahl anderer Buchstabe ({n}A→{n}B).':'same number ({n}A→{n}A), ±{n} ({n}A→{n}A or {n}A), same number other letter ({n}A→{n}B).',
'+{n} ({n}A→{n}A) hebt die Stimmung spürbar.':'+{n} ({n}A→{n}A) noticeably lifts the mood.','💡 Klick unten im Rad auf eine Tonart – Setwerk zeigt dir alle passenden.':'💡 Click a key in the wheel below – Setwerk shows all matching ones.',
'{n} · Energie lesen & ein Set aufbauen':'{n} · Reading energy & building a set','Ein gutes Set ist eine':'A good set is a','Reise':'journey',
': Niemand will {n} Stunden nur Vollgas. Starte ruhiger als du denkst (Warm-up), baue auf, setze Höhepunkte und gib dem Floor auch mal eine Pause.':': nobody wants {n} hours of full throttle. Start calmer than you think (warm-up), build up, set highlights and give the floor a break now and then.',
'Lies die Tanzfläche:':'Read the dance floor:','Wird’s voller und lauter → Energie hoch. Leute gehen zur Bar → kurz zurücknehmen oder etwas Bekanntes spielen.':'Getting fuller and louder → energy up. People go to the bar → pull back briefly or play something familiar.',
'💡 Der':'💡 The','hilft dir genau dabei: Sag, ob es hoch, gleich oder runter gehen soll.':'helps you with exactly that: say whether it should go up, stay or come down.',
'{n} · Gig-Vorbereitung':'{n} · Gig preparation','Vorher:':'Before:','Technik vor Ort klären (welcher Controller/CDJs?), Set exportieren, auf zwei USB-Sticks ziehen, Musik offline verfügbar machen.':'Check the equipment on site (which controller/CDJs?), export the set, copy it to two USB sticks, make the music available offline.',
'Vor Ort:':'On site:','Früh da sein, Kopfhörer und Pegel checken, Gain so einstellen, dass die Anzeige nicht ins Rote geht.':'Arrive early, check headphones and levels, set the gain so the meter doesn’t go into the red.',
'💡 Leg deinen Termin unter':'💡 Add your date under','an – dort gibt’s eine abhakbare Packliste.':'– there is a packing list to tick off.',
'Camelot-Rad – klick eine Tonart':'Camelot wheel – click a key','{n} Tracks in deiner Bibliothek sind in {n}A.':'{n} tracks in your library are in {n}A.','{n} Tracks in deiner Bibliothek sind in {n}B.':'{n} tracks in your library are in {n}B.',
'Werkzeuge':'Tools','👆 Tap-Tempo':'👆 Tap tempo','Im Takt auf den Button tippen (oder Leertaste), um die BPM zu bestimmen.':'Tap the button in time (or press space) to find the BPM.','⏱ Takte-Rechner':'⏱ Bar calculator','Takte':'Bars',
'Minuten:Sekunden':'Minutes:seconds','🎚 Pitch-Rechner':'🎚 Pitch calculator','Track A (läuft)':'Track A (playing)','Track B (neu)':'Track B (new)','Pitch für Track B':'Pitch for track B','Tippen …':'Tap …',
// Toasts
'Gig gespeichert':'Gig saved','Crate gespeichert':'Crate saved','Bitte einen Namen vergeben':'Please enter a name','Bitte Name und Datum angeben':'Please enter name and date','Umbenannt':'Renamed','Energie neu geschätzt':'Energy re-estimated',
'Keine passenden Dateien gefunden':'No matching files found','Zuerst eine Bibliothek importieren':'Import a library first','Tipp: Ohne eigene Bibliothek kannst du die Demo laden':'Tip: Without your own library you can load the demo','Mindestens {n} Tracks':'At least {n} tracks',
'Gespielte Tracks als Set übernommen':'Played tracks saved as set','Keine verbundenen Tracks':'No connected tracks','Keine verbundenen Dateien im Set':'No connected files in the set','Beide Dateien müssen verbunden sein':'Both files must be connected','Bass-Swap!':'Bass swap!',
'Datei nicht verbunden – unter „Bibliothek“ den Musikordner verbinden':'File not connected – connect your music folder under “Library”','Unter „Bibliothek“ → „Musikordner verbinden“':'Under “Library” → “Connect music folder”',
'Setwerk ist installiert 🎉':'Setwerk is installed 🎉','Abgemeldet – deine Dateien bleiben auf diesem Gerät gespeichert':'Signed out – your files stay stored on this device','☁️ Abgeglichen':'☁️ Synced','☁️ Daten aus deinem Konto geladen':'☁️ Data loaded from your account',
'Keine Internetverbindung – Anmeldung gerade nicht möglich':'No internet connection – sign-in not possible right now','Hinweis: Speichern im Browser nicht möglich (zu groß?)':'Note: saving in the browser failed (too big?)','PDF-Bibliothek nicht geladen (offline?)':'PDF library not loaded (offline?)',
'🗑️ Konto und Online-Daten gelöscht – lokale Daten bleiben auf diesem Gerät':'🗑️ Account and online data deleted – local data stays on this device','Verlauf gelöscht':'History cleared','Crate angelegt – zu finden unter „Crates“':'Crate created – find it under “Crates”',
'Verlauf zu groß für den Speicher – ältere Sessions löschen':'History too big for storage – delete older sessions','Verlauf wird beim Bauen nicht berücksichtigt':'History is ignored when building','{n} zuletzt gespielte Tracks werden gemieden':'{n} recently played tracks will be skipped',
'Importiere zuerst deinen Serato- oder Traktor-Verlauf (Bibliothek)':'Import your Serato or Traktor history first (Library)','🕘 Verlauf importiert: {n} gespielte Tracks':'🕘 History imported: {n} tracks played',
'{n} Genres vereinheitlicht':'{n} genres unified','{n} Artist-Namen bereinigt':'{n} artist names cleaned up','{n} Duplikate entfernt':'{n} duplicates removed','{n} Tracks und importierte Crates entfernt':'{n} tracks and imported crates removed',
'{n} Demo-Tracks geladen':'{n} demo tracks loaded','Bibliothek geleert.':'Library cleared.','Demo-Bibliothek geladen. Jetzt Stimmung wählen und':'Demo library loaded. Now pick a mood and','Set bauen':'Build set',
'Ganze Songs':'Full songs','Sicher? Nochmal klicken':'Sure? Click again',
// Übergangs-Check (Live)
'✨ Setwerk Pro – kostenlos mit Konto: Set-Doktor, Booth-Modus fürs DJ-Pult und Set-Story zum Teilen':'✨ Setwerk Pro – free with an account: Set Doctor, booth mode for the DJ desk and Set Story to share',
'⭐ Must-Plays, 📌 festgepinnte Tracks und 🚫 „Nicht spielen“-Liste im Set-Builder':'⭐ Must-plays, 📌 pinned tracks and 🚫 “never play” list in the set builder',
'🎉 Wünsche & No-Gos pro Gig – und 📨 Wunschliste vom Gastgeber als Formular zum Verschicken':'🎉 Requests & no-gos per gig – and 📨 a request form to send to the host',
'🕙 Set mit echten Uhrzeiten und ⏱ Set-Länge anpassen (−15 / +15 / +30 min, „Ende um …“)':'🕙 Sets with real clock times and ⏱ adjustable set length (−15 / +15 / +30 min, “end at …”)',
'✏️ BPM, Tonart und Genre selbst bearbeiten – mit 🥁 Tap-Tempo':'✏️ Edit BPM, key and genre yourself – with 🥁 tap tempo',
'🎧 Live-Assistent: „Fremder Track“ für den DJ vor dir, Tastaturkürzel 1–9':'🎧 Live assistant: “unknown track” for the DJ before you, keyboard shortcuts 1–9',
'🌉 Brücken-Tracks direkt im Set einfügen, 📆 Gigs in den Kalender':'🌉 Insert bridge tracks right in the set, 📆 add gigs to your calendar',
'♿ Bessere Bedienung mit Tastatur und Screenreader, besserer Kontrast':'♿ Better keyboard and screen reader support, better contrast',
'🔀 Übergangs-Check im Live-Tab: zwei beliebige Tracks prüfen – mit Bewertung, Mix-Tipp und Hörprobe':'🔀 Transition check in the Live tab: test any two tracks – with rating, mix tip and preview',
'🌉 Brücken-Tracks: Setwerk findet Tracks, die zwischen zwei schwer mixbaren Tracks vermitteln':'🌉 Bridge tracks: Setwerk finds tracks that connect two tracks that are hard to mix',
'💾 Daten sichern & wiederherstellen: Bibliothek, Sets und Gigs als Datei (Bibliothek → Daten sichern)':'💾 Back up & restore: library, sets and gigs as a file (Library → Back up data)',
'♿ Bessere Bedienung mit Tastatur und Screenreader':'♿ Better keyboard and screen reader support',
'🔀 Übergangs-Check':'🔀 Transition check',
'Passen zwei Tracks zusammen? Wähle, was läuft und was kommen soll – Setwerk bewertet den Übergang und zeigt dir, wie du ihn mixt.':'Do two tracks go together? Pick what’s playing and what comes next – Setwerk rates the transition and shows you how to mix it.',
'TRACK A · LÄUFT':'TRACK A · PLAYING','TRACK B · KOMMT':'TRACK B · UP NEXT','Anderen Track wählen':'Choose another track','A und B tauschen':'Swap A and B',
'Nichts gefunden':'Nothing found','▶ Übergang anhören':'▶ Hear transition','beat-angepasst, mit Bass-Swap':'beat-matched, with bass swap',
'✅ Passt hervorragend – du kannst lange überblenden.':'✅ Excellent match – you can blend for a long time.',
'👍 Passt gut – mit etwas Vorsicht mixen.':'👍 Good match – mix with a little care.',
'⚠️ Schwieriger Übergang – kurz und knackig wechseln oder einen Brücken-Track dazwischen spielen.':'⚠️ Tricky transition – switch short and sharp, or play a bridge track in between.',
'⚡ Energie {n}→{n}':'⚡ Energy {n}→{n}',
'🌉 Brücken-Tracks':'🌉 Bridge tracks','Diese Tracks passen zu beiden – spiel einen davon zwischen A und B:':'These tracks fit both – play one of them between A and B:',
'Als B prüfen':'Check as B','Prüfen':'Check','Beste Partner für':'Best partners for',
'🎚️ A im Live-Assistenten starten':'🎚️ Start A in the live assistant','🔁 Andere Partner für A':'🔁 Other partners for A',
'Tipp: Wähle nur Track A – dann schlägt dir Setwerk die besten Partner vor.':'Tip: Pick only track A – Setwerk will suggest the best partners.',
'Track A läuft jetzt im Live-Assistenten':'Track A is now playing in the live assistant',
// Tipps unter dem Flow-Score
'Tausche Tracks mit rot markiertem Key-Clash über ⇄ gegen eine der Alternativen.':'Swap tracks with a red key clash for one of the alternatives via ⇄.',
'Große BPM-Sprünge glätten – oder Start-BPM setzen und Quelle auf ein Genre eingrenzen.':'Smooth out big BPM jumps – or set a start BPM and narrow the source to one genre.',
'Die Energie folgt der Kurve nicht ganz – andere Energiekurve wählen oder die Energie-Werte in der Bibliothek prüfen.':'The energy doesn’t quite follow the curve – pick another energy curve or check the energy values in your library.',
// Umzug auf setwerk-app.de
'🏠 Setwerk ist umgezogen:':'🏠 Setwerk has moved:','✅ Deine Daten sind übertragen. Öffne Setwerk ab jetzt unter der neuen Adresse.':'✅ Your data has been transferred. From now on, open Setwerk at the new address.',
'Nimm deine Bibliothek, Sets und Gigs mit einem Klick mit. Die Daten gehen direkt in deinem Browser rüber, nichts wird hochgeladen.':'Take your library, sets and gigs with you in one click. The data moves directly inside your browser, nothing is uploaded.',
'Zu setwerk-app.de':'Go to setwerk-app.de','📦 Daten mitnehmen':'📦 Take my data along','📦 Daten werden übertragen …':'📦 Transferring data …',
'Dieses Fenster schließt sich gleich von selbst.':'This window will close by itself in a moment.','📦 Schon mal Setwerk benutzt?':'📦 Used Setwerk before?',
'Setwerk hat jetzt eine eigene Adresse. Wenn du es vorher unter setwerk-app.github.io benutzt hast, hol deine Bibliothek, Sets und Gigs mit einem Klick hierher.':'Setwerk now has its own address. If you used it before at setwerk-app.github.io, bring your library, sets and gigs over here in one click.',
'📦 Daten holen':'📦 Get my data','Nein danke':'No thanks','Verbinde mit der alten Adresse …':'Connecting to the old address …',
'Keine alten Daten gefunden. Falls du eine Sicherungsdatei hast: Bibliothek → Daten sichern → Wiederherstellen.':'No old data found. If you have a backup file: Library → Back up data → Restore.',
'📦 Daten von der alten Adresse übernehmen?':'📦 Take over data from the old address?',
// Daten sichern
'💾 Daten sichern':'💾 Back up data','– Bibliothek, Sets, Gigs & Crates als Datei':'– library, sets, gigs & crates as a file',
'Zum Umziehen auf ein anderes Gerät oder als Sicherheitskopie. Die Datei bleibt bei dir. Musikdateien sind nicht enthalten.':'To move to another device or as a safety copy. The file stays with you. Music files are not included.',
'Noch keine Sicherung erstellt.':'No backup created yet.','💾 Sichern':'💾 Back up','📥 Wiederherstellen':'📥 Restore','💾 Sicherung gespeichert':'💾 Backup saved',
'Diese Datei ist keine Setwerk-Sicherung':'This file is not a Setwerk backup','📥 Sicherung wiederherstellen?':'📥 Restore backup?','Sicherung vom':'Backup from',
'⚠️ Deine aktuellen Daten in Setwerk werden dabei':'⚠️ Your current data in Setwerk will be','ersetzt':'replaced','Abbrechen':'Cancel','Wiederherstellen':'Restore',
'Wiederherstellen fehlgeschlagen – zu wenig Speicher im Browser?':'Restore failed – not enough storage in the browser?','✅ Sicherung wiederhergestellt':'✅ Backup restored',
// Mix-Vorschau
'🎧 Als Mix anhören: das ganze Set am Stück – mit Übergängen und Bass-Swap wie im Mix-Coach':'🎧 Listen as a mix: the whole set in one go – with transitions and bass swaps like in the mix coach',
'🔄 Mac & Windows aktualisieren sich jetzt automatisch, sobald du online bist':'🔄 Mac & Windows now update automatically whenever you’re online',
'🎧 Als Mix anhören':'🎧 Listen as a mix','Das ganze Set als durchgehenden Mix anhören – mit Übergängen wie im Mix-Coach':'Listen to the whole set as a continuous mix – with transitions like in the mix coach',
'Mix-Vorschau':'Mix preview','Bass getauscht':'Bass swapped','Bass-Swap kommt':'Bass swap coming','nächster Übergang in {n}:{n}':'next transition in {n}:{n}',
'{n} Takte':'{n} bars','🎧 Mix-Vorschau zu Ende':'🎧 Mix preview finished','Modus gilt ab der nächsten Mix-Vorschau':'Mode applies from the next mix preview',
'🎧 Mix-Vorschau: {n} Tracks':'🎧 Mix preview: {n} tracks','ca. {n} min':'approx. {n} min','{n} ohne Datei übersprungen':'{n} without a file skipped',
'Übergang':'Transition',
// Auto-Update
'Update bereit':'Update ready','Neue Version':'New version','Neue Version ist geladen – klicken zum Neuladen. Deine Daten bleiben erhalten.':'New version downloaded – click to reload. Your data stays.',
'Neue Setwerk-Version zum Herunterladen':'New Setwerk version to download','Update geladen – oben auf „Update bereit“ klicken':'Update downloaded – click “Update ready” at the top',
'✨ Setwerk ist jetzt auf dem neuesten Stand':'✨ Setwerk is now up to date',
// Barrierefreiheit
'Zum Inhalt springen':'Skip to content','Hauptnavigation':'Main navigation',
}));
// Kapitelvorlagen, PDF & sonstige einzelne Wörter
['Warm-up','Peak','Closing'].forEach(w=>D.set(w,w));

/* ---------- Muster für Texte mit Namen ---------- */
const NOTE={c:'C',d:'D',e:'E',f:'F',g:'G',a:'A',h:'B',b:'B♭'};
function keyName(s){const m=s.match(/^([a-hA-H])(is|es|s)?-(Dur|Moll)$/);if(!m)return null;let n=NOTE[m[1].toLowerCase()];if(m[2]==='is')n+='♯';else if(m[2]==='es'||m[2]==='s')n=(m[1].toLowerCase()==='h'?'B':n)+'♭';return n+(m[3]==='Dur'?' major':' minor')}
const RX=[
 [/^Für „(.+)“: Antwort-Datei des Gastgebers wählen – oder den kopierten Text einfügen\.$/,m=>`For “${m[1]}”: choose the host’s reply file – or paste the copied text.`],
 [/^⚠️ Die Datei gehört zum Gig „(.+)“ – sie wird trotzdem hier übernommen\.$/,m=>`⚠️ The file belongs to the gig “${m[1]}” – it will be added here anyway.`],
 [/^Von (.+?) · (⭐ .+)$/,m=>`From ${m[1]} · ${T(m[2])}`],
 [/^📨 Wunschliste vom Gastgeber · (.+)$/,m=>`📨 Request list from the host · ${m[1]}`],
 [/^⭐ „(.+)“ steht auf der Wunschliste$/,m=>`⭐ “${m[1]}” is on the wish list`],
 [/^🚫 „(.+)“ ist ein No-Go für diesen Gig$/,m=>`🚫 “${m[1]}” is a no-go for this gig`],
 [/^Wunsch (.+) entfernen$/,m=>`Remove wish ${m[1]}`],[/^No-Go (.+) entfernen$/,m=>`Remove no-go ${m[1]}`],
 [/^(\d{1,2}:\d{2}) – ca\. (\d{1,2}:\d{2}) · Zeiten in der Trackliste und im PDF sind jetzt Uhrzeiten$/,m=>`${m[1]} – approx. ${m[2]} · times in the tracklist and PDF are now clock times`],
 [/^🕙 (\d{1,2}:\d{2}) · ⏱ (\d+) min (hinter|vor) Plan$/,m=>`🕙 ${m[1]} · ⏱ ${m[2]} min ${m[3]==='hinter'?'behind':'ahead of'} schedule`],
 [/^🕙 (\d{1,2}:\d{2}) · ✓ im Plan$/,m=>`🕙 ${m[1]} · ✓ on schedule`],
 [/^🚫 „(.+)“ kommt nie mehr ins Set$/,m=>`🚫 “${m[1]}” will never go into a set again`],
 [/^Nicht spielen (.+) entfernen$/,m=>`Remove ${m[1]} from do-not-play`],
 [/^⭐ „(.+)“ ist jetzt Must-Play$/,m=>`⭐ “${m[1]}” is now a must-play`],
 [/^Must-Play (.+) entfernen$/,m=>`Remove must-play ${m[1]}`],
 [/^↶ „(.+)“ zurückgenommen$/,m=>`↶ “${m[1]}” taken back`],
 [/^▶ (\d): „(.+)“ läuft jetzt$/,m=>`▶ ${m[1]}: “${m[2]}” is playing now`],
 [/^🌉 „(.+)“ eingefügt · Übergänge jetzt (\d+) und (\d+) · ↶ Rückgängig im Set$/,m=>`🌉 “${m[1]}” inserted · transitions now ${m[2]} and ${m[3]} · ↶ Undo in the set`],
 [/^🩹 (\d+) schwache Übergänge$/,m=>`🩹 ${m[1]} weak transitions`],
 [/^Übergang (\d+) → (\d+)$/,m=>`Transition ${m[1]} → ${m[2]}`],
 [/^Für einen schwachen Übergang gibt es einen besser passenden Track zum Austauschen\. Gepinnte Tracks und Must-Plays bleiben, wo sie sind\.$/,()=>`There is a better-fitting track to swap in for one weak transition. Pinned tracks and must-plays stay where they are.`],
 [/^Für (\d+) schwache Übergänge gibt es einen besser passenden Track zum Austauschen\. Gepinnte Tracks und Must-Plays bleiben, wo sie sind\.$/,m=>`There are better-fitting tracks to swap in for ${m[1]} weak transitions. Pinned tracks and must-plays stay where they are.`],
 [/^(\d+) Tracks? getauscht · Set-Länge bleibt gleich · ↶ Rückgängig jederzeit möglich$/,m=>`${m[1]} track${m[1]==='1'?'':'s'} swapped · set length stays the same · ↶ undo anytime`],
 [/^🩹 (\d+) Tracks? getauscht · Set-Score (\d+) → (\d+)(?: · noch (\d+) schwach)? · ↶ Rückgängig im Set$/,m=>`🩹 ${m[1]} track${m[1]==='1'?'':'s'} swapped · set score ${m[2]} → ${m[3]}${m[4]?` · ${m[4]} still weak`:''} · ↶ Undo in the set`],
 [/^Für einen schwachen Übergang hat Setwerk einen Brücken-Track gefunden, der zwischen beiden Tracks vermittelt\. Hak ab, was rein soll\.$/,()=>`Setwerk found a bridge track for one weak transition that connects both tracks. Tick what should go in.`],
 [/^Für (\d+) schwache Übergänge hat Setwerk einen Brücken-Track gefunden, der zwischen beiden Tracks vermittelt\. Hak ab, was rein soll\.$/,m=>`Setwerk found bridge tracks for ${m[1]} weak transitions that connect both tracks. Tick what should go in.`],
 [/^\+(\d+) Tracks? · Set wird ca\. (\d+) min länger · ↶ Rückgängig jederzeit möglich$/,m=>`+${m[1]} track${m[1]==='1'?'':'s'} · set gets about ${m[2]} min longer · ↶ undo anytime`],
 [/^🩹 (\d+) Brücken? eingefügt · Set-Score (\d+) → (\d+)(?: · noch (\d+) schwach)? · ↶ Rückgängig im Set$/,m=>`🩹 ${m[1]} bridge${m[1]==='1'?'':'s'} inserted · set score ${m[2]} → ${m[3]}${m[4]?` · ${m[4]} still weak`:''} · ↶ Undo in the set`],
 [/^🔒 (.+)$/,m=>{const x=T(m[1]);return x===m[1]?null:'🔒 '+x}],
 [/^Track (\d+)\/(\d+) · noch ca\. (.+)$/,m=>`Track ${m[1]}/${m[2]} · approx. ${m[3]} left`],
 [/^(.+) ist Teil von Setwerk Pro$/,m=>`${T(m[1])} is part of Setwerk Pro`],
 [/^· (.+)$/,m=>{const x=T(m[1]);return x===m[1]?null:'· '+x}],
 [/^((?:\d+[AB]|\?)→(?:\d+[AB]|\?)) (.+)$/,m=>{const x=T(m[2]);return x===m[2]?null:`${m[1]} ${x}`}],
 [/^Kapitel (\d+): (.+)$/,m=>`Chapter ${m[1]}: ${T(m[2])}`],
 [/^(\d+[AB]): (.+)$/,m=>`${m[1]}: ${T(m[2])}`],
 [/^(.+) · (\d+ Kapitel)$/,m=>`${T(m[1])} · ${T(m[2])}`],
 [/^Crate „(.+)“ (erstellt|gespeichert)$/,m=>`Crate “${m[1]}” ${m[2]==='erstellt'?'created':'saved'}`],
 [/^Set „(.+)“ gespeichert$/,m=>`Set “${m[1]}” saved`],
 [/^👋 Angemeldet als (.+)$/,m=>`👋 Signed in as ${m[1]}`],
 [/^Weitere Aktionen für (.+)$/,m=>`More actions for ${m[1]}`],
 [/^↕ „(.+)“ ist jetzt Kapitel (\d+)$/,m=>`↕ “${m[1]}” is now chapter ${m[2]}`],
 [/^gesamt(?: · (\S+)–(\S+))? · ca\. (\d+) Tracks$/,m=>`total${m[1]?` · ${m[1]}–${m[2]}`:''} · about ${m[3]} tracks`],
 [/^ab (\S+)$/,m=>`from ${m[1]}`],[/^ab (\S+) · bis (\S+)$/,m=>`from ${m[1]} · until ${m[2]}`],[/^ab (\S+) \(ab Set-Beginn\) · bis (\S+)$/,m=>`from ${m[1]} (from set start) · until ${m[2]}`],
 [/^Kapitel (.+) löschen$/,m=>`Delete chapter ${m[1]}`],[/^(.+) nach oben$/,m=>`Move ${m[1]} up`],[/^(.+) nach unten$/,m=>`Move ${m[1]} down`],
 [/^⏳ Noch (.+?) h$/,m=>`⏳ ${m[1]} h left`],[/^⏳ Noch (\d+) min$/,m=>`⏳ ${m[1]} min left`],
 [/^· ca\. (\d+) Tracks?$/,m=>`· about ${m[1]} track${m[1]==='1'?'':'s'}`],
 [/^⏰ Zeit ist um(?: – seit (.+))?$/,m=>`⏰ Time's up${m[1]?` – ${m[1]} over`:''}`],
 [/^📅 Ende vom Gig „(.+)“: (\d{2}:\d{2})$/,m=>`📅 End of gig “${m[1]}”: ${m[2]}`],
 [/^⏱ Set-Ende (\d{2}:\d{2}) gesetzt$/,m=>`⏱ Set end ${m[1]} set`],
 [/^⏱ Verlängert – neues Ende (\d{2}:\d{2})$/,m=>`⏱ Extended – new end ${m[1]}`],
 [/^🏁 (\d{2}:\d{2}) · Zeit ist um$/,m=>`🏁 ${m[1]} · time's up`],[/^🏁 (\d{2}:\d{2}) · Set passt$/,m=>`🏁 ${m[1]} · set fits`],
 [/^🏁 (\d{2}:\d{2}) · Set (\d+) min zu lang$/,m=>`🏁 ${m[1]} · set ${m[2]} min too long`],[/^🏁 (\d{2}:\d{2}) · noch (\d+) min Platz$/,m=>`🏁 ${m[1]} · ${m[2]} min to spare`],
 [/^Ende um (\d{2}:\d{2}) \(im Live-Tab eingestellt\)$/,m=>`End at ${m[1]} (set in the Live tab)`],
 [/^🎉 Willkommen bei Setwerk, (.+)!$/,m=>`🎉 Welcome to Setwerk, ${m[1]}!`],
 [/^Import fertig: (\d+) neue Tracks, (\d+) Crates\/Playlists(.*)$/,m=>`Import done: ${m[1]} new tracks, ${m[2]} crates/playlists${m[3].replace(/(\d+) übersprungen/,'$1 skipped')}`],
 [/^(.+): (\d+) neu, (\d+) aktualisiert(.*)$/,m=>`${m[1]}: ${m[2]} new, ${m[3]} updated${m[4]}`],
 [/^Letzte Sicherung: (.+)$/,m=>`Last backup: ${m[1]}`],
 [/^Fehler: (.+)$/,m=>`Error: ${m[1]}`],[/^Abgleich fehlgeschlagen: (.+)$/,m=>`Sync failed: ${m[1]}`],
 [/^Senden fehlgeschlagen: (.+)$/,m=>`Sending failed: ${m[1]}`],[/^Löschen fehlgeschlagen – schreib mir: (.+)$/,m=>`Deleting failed – write to me: ${m[1]}`],
 [/^Gespielt (.+)$/,m=>`Played ${m[1]}`],[/^Aus deinem (.+)-Verlauf · nur auf diesem Gerät gespeichert\.$/,m=>`From your ${m[1].replace(' & ',' & ')} history · stored on this device only.`],
 [/^(\d+) Tracks gemessen(.*)$/,m=>`${m[1]} tracks measured${m[2].replace('abgebrochen','stopped')}`],
 [/^(\d+) Audiodateien gefunden · (\d+) Tracks verbunden$/,m=>`${m[1]} audio files found · ${m[2]} tracks connected`],
 [/^(\d+) Dateien? (abgelegt|hinzugefügt)(.*)$/,m=>`${m[1]} file(s) added${m[3]}`],
 [/^„(.+)“ – $/,m=>`“${m[1]}” – `],
 [/^(.+): keine gespielten Tracks gefunden$/,m=>`${m[1]}: no played tracks found`],[/^(.+): keine Einträge im Traktor-Verlauf$/,m=>`${m[1]}: no entries in the Traktor history`],
 [/^(.+): Serato-Smart-Crates enthalten nur Regeln – leg sie hier als Smart Crate neu an$/,m=>`${m[1]}: Serato smart crates only contain rules – recreate them here as a smart crate`],
 [/^✨ Neu in Setwerk (.+)$/,m=>`✨ New in Setwerk ${m[1]}`],
 [/^Setwerk – (.+)$/,m=>{const x=T(m[1]);return x===m[1]?null:`Setwerk – ${x}`}],
];
const NUM=/\d+(?:[.,]\d+)?/g;
function T(c){ // übersetzt einen getrimmten Text oder gibt ihn unverändert zurück
  if(D.has(c))return D.get(c);
  const nums=[];const tp=c.replace(NUM,x=>{nums.push(x);return'{n}'});
  if(nums.length&&D.has(tp)){let i=0;return D.get(tp).replace(/\{n\}/g,()=>nums[i++]??'')}
  const k=keyName(c);if(k)return k;
  for(const[re,f]of RX){const m=c.match(re);if(m){const r=f(m);if(r!=null)return r}}
  if(c.includes(' · ')){const ps=c.split(' · '),t=ps.map(T);if(t.some((x,i)=>x!==ps[i]))return t.join(' · ')}
  if(/^(.+) → (.+)$/.test(c)&&!/[AB] → \d/.test(c)){const ps=c.split(' → '),t=ps.map(T);if(t.some((x,i)=>x!==ps[i]))return t.join(' → ')}
  return c;
}
function trText(s){if(!s||!/[A-Za-zÄÖÜäöüß]/.test(s))return s;const lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0],core=s.trim().replace(/\s+/g,' ');const r=T(core);return r===core?s:lead+r+trail}
window.tr=trText;

/* ---------- DOM live übersetzen ---------- */
const ATTR=['placeholder','title','aria-label','alt'];
function doNode(n){
  if(n.nodeType===3){const p=n.parentNode;if(p&&(p.nodeName==='SCRIPT'||p.nodeName==='STYLE'))return;const v=n.nodeValue,t=trText(v);if(t!==v)n.nodeValue=t;return}
  if(n.nodeType!==1||n.nodeName==='SCRIPT'||n.nodeName==='STYLE')return;
  for(const a of ATTR){if(n.hasAttribute&&n.hasAttribute(a)){const v=n.getAttribute(a),t=trText(v);if(t!==v)n.setAttribute(a,t)}}
  const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let x;
  while(x=w.nextNode()){if(x.nodeType===3)doNode(x);else for(const a of ATTR){if(x.hasAttribute(a)){const v=x.getAttribute(a),t=trText(v);if(t!==v)x.setAttribute(a,t)}}}
}
new MutationObserver(ms=>{for(const m of ms){
  if(m.type==='characterData')doNode(m.target);
  else if(m.type==='attributes'){const v=m.target.getAttribute(m.attributeName),t=trText(v);if(v&&t!==v)m.target.setAttribute(m.attributeName,t)}
  else m.addedNodes.forEach(doNode);
}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR});
if(document.title)document.title=trText(document.title);
addEventListener('DOMContentLoaded',()=>{doNode(document.body);document.title=trText(document.title)}); // Parser legt lange Texte manchmal stückweise an → einmal komplett nachziehen

/* ---------- Datum & Zahlen auf Englisch ---------- */
for(const fn of['toLocaleDateString','toLocaleTimeString','toLocaleString']){const o=Date.prototype[fn];Date.prototype[fn]=function(l,opt){return o.call(this,(!l||/^de/.test(l))?'en-GB':l,opt)}}
{const o=Number.prototype.toLocaleString;Number.prototype.toLocaleString=function(l,opt){return o.call(this,(!l||/^de/.test(l))?'en-GB':l,opt)}}

/* ---------- PDF-Export ---------- */
addEventListener('DOMContentLoaded',()=>{
  const J=window.jspdf&&window.jspdf.jsPDF;if(!J||J.__tr)return;
  const W=function(...a){const d=new J(...a);
    const t=d.text.bind(d);d.text=(x,...r)=>t(Array.isArray(x)?x.map(trText):trText(x),...r);
    const sp=d.splitTextToSize.bind(d);d.splitTextToSize=(x,...r)=>sp(trText(x),...r);return d};
  W.__tr=true;W.API=J.API;window.jspdf.jsPDF=W;
});
})();

/* ---------- Sprachumschalter in der Kopfzeile ---------- */
addEventListener('DOMContentLoaded',()=>{
  const nav=document.querySelector('header nav');if(!nav)return;
  const b=document.createElement('button');b.className='btn sm';b.id='langBtn';
  const en=window.SETWERK_LANG==='en';
  b.textContent=en?'🇩🇪 DE':'🇬🇧 EN';b.title=en?'Switch to German':'Auf Englisch umschalten';
  b.onclick=()=>window.setLang(en?'de':'en');
  nav.before(b);
});
