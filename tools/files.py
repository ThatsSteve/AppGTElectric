"""The files of the app that leave Totem's repository: for the public mirror (publish.py) and for the package sent
to the developers (pack.py). One list, so the two never differ.

Left out: dependencies (npm ci rebuilds them), builds, caches, the archive of earlier sources, local settings of
the coding assistant, and empty files. Added under docs/: the method, the diary and the design tokens, which in
Totem's repository live one folder up (app/METODO.md, app/DIARIO.md, app/kit/tokens.json)."""
import os

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'node_modules', '.expo', 'dist', 'dist-pages', 'web-build', '_archivio', '.git', '.claude', '__pycache__'}
SKIP_EXT = {'.tsbuildinfo', '.pyc'}
DOCS = {'docs/METODO.md': '../METODO.md', 'docs/DIARIO.md': '../DIARIO.md', 'docs/tokens.json': '../kit/tokens.json'}

def wanted(rel, full):
    parts = rel.split('/')
    return not any(p in SKIP_DIRS for p in parts) and os.path.splitext(rel)[1] not in SKIP_EXT and os.path.getsize(full) > 0

def app_files():
    """(absolute source path, path inside the package with forward slashes), sorted."""
    out = []
    for d, dirs, files in os.walk(APP):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        for f in files:
            full = os.path.join(d, f); rel = os.path.relpath(full, APP).replace(os.sep, '/')
            if wanted(rel, full): out.append((full, rel))
    for rel, src in DOCS.items():
        full = os.path.normpath(os.path.join(APP, src))
        if os.path.isfile(full): out.append((full, rel))
    return sorted(out, key=lambda x: x[1])
