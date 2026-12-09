"""Packs the app into one zip for the developers: the Expo project as it is, without dependencies or builds, with
the documents they need (README.md, CONTROLS.md, CHANGELOG.md, docs/). The file list is tools/files.py, the same as
the public mirror.

Run:  python -I tools/pack.py [destination folder, default the Desktop]
Then, on the receiving side:  unzip, cd totem-gt-electric, npm ci, npx expo start."""
import datetime, os, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from files import app_files

ROOT = 'totem-gt-electric'
dest = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.expanduser('~'), 'Desktop')
name = f'TotemGTElectric-app-{datetime.date.today().isoformat()}.zip'
out = os.path.join(dest, name)
files = app_files()
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for full, rel in files:
        z.write(full, f'{ROOT}/{rel}')
size = os.path.getsize(out)
print(f'{len(files)} files, {size / 1e6:.1f} MB: {out}')
