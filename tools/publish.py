"""Publishes the app to its own repository (github.com/ThatsSteve/AppGTElectric), from which GitHub Pages builds
the web version (.github/workflows/pages.yml).

The working copy stays in the Totem repository (app/totem-app); this script mirrors it into a separate folder that
is the clone of the app's repository, then commits and pushes. Left out: dependencies, builds and the archive.

Run:  python -I tools/publish.py "message" [destination folder, default Desktop/AppGTElectric]"""
import os, shutil, subprocess, sys

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REMOTE = 'https://github.com/ThatsSteve/AppGTElectric.git'
msg = sys.argv[1] if len(sys.argv) > 1 else 'Update the app'
DST = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.expanduser('~'), 'Desktop', 'AppGTElectric')
SKIP_DIRS = {'node_modules', '.expo', 'dist', 'dist-pages', 'web-build', '_archivio', '.git'}
SKIP_EXT = {'.tsbuildinfo'}

def git(*a, check=True):
    print('git', *a); return subprocess.run(['git', *a], cwd=DST, check=check)

def wanted(rel):
    parts = rel.replace('\\', '/').split('/')
    return not any(p in SKIP_DIRS for p in parts) and os.path.splitext(rel)[1] not in SKIP_EXT

os.makedirs(DST, exist_ok=True)
if not os.path.isdir(os.path.join(DST, '.git')):
    git('init', '-b', 'main'); git('remote', 'add', 'origin', REMOTE)

# copy every file of the app, and take away from the mirror what no longer exists in the app
keep = set()
for d, dirs, files in os.walk(SRC):
    dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
    for f in files:
        rel = os.path.relpath(os.path.join(d, f), SRC)
        if not wanted(rel): continue
        keep.add(rel); out = os.path.join(DST, rel)
        os.makedirs(os.path.dirname(out), exist_ok=True); shutil.copy2(os.path.join(d, f), out)
for d, dirs, files in os.walk(DST):
    dirs[:] = [x for x in dirs if x != '.git']
    for f in files:
        rel = os.path.relpath(os.path.join(d, f), DST)
        if rel not in keep: os.remove(os.path.join(d, f)); print('removed from the mirror', rel)

git('add', '-A')
if subprocess.run(['git', 'diff', '--cached', '--quiet'], cwd=DST).returncode == 0:
    print('Nothing changed.'); sys.exit(0)
git('commit', '-m', msg + '\n\nCo-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>')
git('push', '-u', 'origin', 'main')
print('Published. GitHub Pages: https://thatssteve.github.io/AppGTElectric/')
