#!/bin/bash
# Testet das Auto-Update der Mac-App (läuft im GitHub-Workflow auf einem Mac, geht aber auch lokal).
#   tools/test-autoupdate.sh [Pfad/zu/Setwerk.app]
# 1. Baut eine Test-„Website“ mit Web-Version 9999 und einer Markierung in extra.js.
# 2. Startet Setwerk mit dieser Test-Adresse → das Update muss geladen und aktiviert werden.
# 3. Zweite Test-Website (Web-Version 10000) mit manipulierter Datei → das Update muss abgelehnt werden.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="${1:-$ROOT/mac/build/Setwerk.app}"
BIN="$APP/Contents/MacOS/Setwerk"
STORE="$HOME/Library/Application Support/Setwerk/WebUpdates"
TMP="$(mktemp -d)"
SHOTS="${SHOTS:-$TMP}"
trap 'defaults delete io.github.setwerk UpdateURL 2>/dev/null || true; pkill -f "$BIN" 2>/dev/null || true' EXIT

mkfeed() { # $1 = Ordner, $2 = Web-Version
  mkdir -p "$1"; cp -R "$ROOT/app" "$ROOT/icons" "$ROOT/config.js" "$1/"
  echo "/* e2e-update-marker-$2 */" >> "$1/app/extra.js"
  python3 "$ROOT/tools/build-version.py" --root "$1" --web "$2"
}
run_app() { # startet Setwerk, wartet $1 Sekunden, Screenshot $2, beendet
  "$BIN" & local pid=$!
  sleep "$1"
  kill -0 "$pid" || { echo "✗ Setwerk ist abgestürzt"; exit 1; }
  screencapture -x "$SHOTS/$2.png" 2>/dev/null || true
  kill "$pid"; wait "$pid" 2>/dev/null || true
}

rm -rf "$STORE"
echo "▸ Test 1: Update wird geladen"
mkfeed "$TMP/feed1" 9999
defaults write io.github.setwerk UpdateURL "file://$TMP/feed1/app/"
run_app 20 autoupdate-1-download
[ "$(cat "$STORE/current")" = "v9999" ] || { echo "✗ current zeigt nicht auf v9999"; ls -la "$STORE" || true; exit 1; }
grep -q "e2e-update-marker-9999" "$STORE/v9999/extra.js" || { echo "✗ neue extra.js fehlt"; exit 1; }
for f in index.html i18n.js mixcheck.js config.js version.json vendor/jspdf.umd.min.js icons/icon-192.png; do
  [ -f "$STORE/v9999/$f" ] || { echo "✗ $f fehlt im Update"; exit 1; }
done
echo "✓ Update v9999 geladen und aktiviert"

echo "▸ Test 2: Neustart nutzt das Update (und läuft offline weiter)"
defaults write io.github.setwerk UpdateURL "file://$TMP/gibt-es-nicht/app/"
run_app 10 autoupdate-2-restart
[ "$(cat "$STORE/current")" = "v9999" ] || { echo "✗ Update nach Neustart verloren"; exit 1; }
echo "✓ Neustart ohne Netz: Update bleibt aktiv"

echo "▸ Test 3: manipulierte Datei wird abgelehnt"
mkfeed "$TMP/feed2" 10000
echo "// manipuliert" >> "$TMP/feed2/app/i18n.js"   # nach dem Erzeugen von version.json → Prüfsumme falsch
defaults write io.github.setwerk UpdateURL "file://$TMP/feed2/app/"
run_app 15 autoupdate-3-tampered
[ "$(cat "$STORE/current")" = "v9999" ] || { echo "✗ manipuliertes Update wurde aktiviert"; exit 1; }
[ ! -d "$STORE/v10000" ] || { echo "✗ v10000 wurde angelegt"; exit 1; }
ls "$STORE" | grep -q '^tmp-' && { echo "✗ halbes Update liegt noch herum"; exit 1; }
echo "✓ Manipuliertes Update abgelehnt, alte Version bleibt"
rm -rf "$STORE"
echo "✓ Alle Auto-Update-Tests bestanden"
