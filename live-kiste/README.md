# Techno Live-Kiste

Groovebox als Web-App, eigenständig und unabhängig von Setwerk. Reines HTML und JavaScript ohne Build-Schritt.

- `index.html`: Oberfläche
- `engine.js`: Sequencer, Mixer, Effekte
- `dsp.js`: Klangerzeugung, Tempo- und Takt-Erkennung, Time-Stretch
- `kits.js`: Messwerte der Song-Kits
- `sw.js`: Offline-Betrieb. Bei jeder Änderung den Namen in `C` ändern.

Songs und Beats liegen nur im Browser des jeweiligen Geräts. Schriften: SIL Open Font License, siehe `LICENSE-Schriften.txt`.

- `gate.js`: Zugang nur mit Setwerk-Konto oder persönlichem Link (nur die Prüfsumme steht im Code)
