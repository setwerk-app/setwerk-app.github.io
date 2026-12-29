#!/usr/bin/env python3
"""Setwerk – Update-Verzeichnis für die Mac- und Windows-App.

Schreibt app/version.json: Web-Version, nötige App-Version und alle Dateien, die die Desktop-Apps
eingebaut haben (mit Größe und SHA-256). Die Mac-/Windows-App lädt diese Datei, wenn sie online ist,
und holt sich eine neuere Web-App automatisch. Ohne Netz läuft die zuletzt geladene oder eingebaute Version.

  python3 tools/build-version.py                 app/version.json neu schreiben (nach jeder Änderung in app/)
  python3 tools/build-version.py --check         nur prüfen, ob app/version.json aktuell ist (CI)
  python3 tools/build-version.py --copy-to DIR   Web-App-Dateien + version.json nach DIR kopieren (Build-Skripte)
  python3 tools/build-version.py --root DIR --web N   (nur für Tests) Verzeichnis für eine Kopie der Website schreiben

Die Web-Version ist die Zahl aus VERSION in app/sw.js (setwerk-app-v8 → 8). Sie wird bei jeder
Änderung in app/ ohnehin hochgezählt – damit bekommen auch die Desktop-Apps das Update.
"""
import argparse, glob, hashlib, json, os, re, shutil, sys

# Pfad in der Desktop-App  ←  Pfad auf der Website (relativ zum Hauptordner)
def file_list(root):
    files = [(n, 'app/' + n) for n in ('index.html', 'extra.js', 'account.js', 'player.js', 'history.js',
                                       'mixcheck.js', 'mixplay.js', 'backup.js', 'umzug.js', 'pro.js', 'tasten.js', 'tap.js', 'wunsch.js', 'kiste.js', 'i18n.js', 'manifest.webmanifest')]
    files.append(('config.js', 'config.js'))
    files += [('vendor/' + os.path.basename(p), 'app/vendor/' + os.path.basename(p))
              for p in sorted(glob.glob(os.path.join(root, 'app', 'vendor', '*.js')))]
    files += [('icons/' + os.path.basename(p), 'icons/' + os.path.basename(p))
              for p in sorted(glob.glob(os.path.join(root, 'icons', '*.png')))]
    # Live-Kiste (eigene Groovebox-App) – in der Desktop-App unter live-kiste/, ohne ihren Service Worker
    files += [('live-kiste/' + os.path.basename(p), 'live-kiste/' + os.path.basename(p))
              for p in sorted(glob.glob(os.path.join(root, 'live-kiste', '*')))
              if os.path.isfile(p) and os.path.basename(p) not in ('sw.js', 'README.md')]
    return files

# Ab dieser Mac-/Windows-App-Version gibt es das automatische Update. Nur erhöhen, wenn eine neue
# Web-App etwas braucht, das ältere Apps nicht können – die bekommen dann den Hinweis auf den Installer.
MIN_SHELL = '1.6.0'

def build(root, web=None):
    sw = open(os.path.join(root, 'app', 'sw.js'), encoding='utf-8').read()
    m = re.search(r"VERSION\s*=\s*'setwerk-app-v(\d+)'", sw)
    if not m: sys.exit('VERSION in app/sw.js nicht gefunden')
    extra = open(os.path.join(root, 'app', 'extra.js'), encoding='utf-8').read()
    av = re.search(r"APP_VERSION='([\d.]+)'", extra)
    out = {'web': int(web if web is not None else m.group(1)), 'app': av.group(1) if av else '', 'minShell': MIN_SHELL, 'files': []}
    for path, src in file_list(root):
        data = open(os.path.join(root, src), 'rb').read()
        out['files'].append({'path': path, 'url': src, 'size': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
    return out

def dump(v): return json.dumps(v, ensure_ascii=False, indent=1) + '\n'

def main():
    try: sys.stdout.reconfigure(encoding='utf-8')  # Windows-Konsole kann sonst kein „✓“
    except Exception: pass
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--copy-to')
    ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument('--web', type=int)
    a = ap.parse_args()
    v = build(a.root, a.web)
    target = os.path.join(a.root, 'app', 'version.json')
    if a.check:
        cur = open(target, encoding='utf-8').read() if os.path.exists(target) else ''
        if cur != dump(v):
            sys.exit('app/version.json ist nicht aktuell – bitte „python3 tools/build-version.py“ ausführen und committen.')
        print('✓ app/version.json ist aktuell (Web-Version %d)' % v['web']); return
    if a.copy_to:
        for f in v['files']:
            dst = os.path.join(a.copy_to, f['path'])
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(os.path.join(a.root, f['url']), dst)
        open(os.path.join(a.copy_to, 'version.json'), 'w', encoding='utf-8').write(dump(v))
        print('✓ %d Dateien + version.json nach %s kopiert (Web-Version %d)' % (len(v['files']), a.copy_to, v['web'])); return
    open(target, 'w', encoding='utf-8').write(dump(v))
    print('✓ app/version.json geschrieben (Web-Version %d, %d Dateien)' % (v['web'], len(v['files'])))

if __name__ == '__main__':
    main()
