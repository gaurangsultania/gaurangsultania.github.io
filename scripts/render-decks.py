#!/usr/bin/env python3
"""Turn every PDF in public/assets into slide images for the case study pages.

Run it after adding or replacing a PDF, and commit the result:

    python3 scripts/render-decks.py

Needs poppler (pdftoppm) and Pillow. Until it has run for a new PDF, the site
falls back to the browser's own PDF viewer.
"""
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'public' / 'assets'
OUT = ASSETS / 'decks'
MANIFEST = ROOT / 'src' / 'data' / 'decks.json'
WIDTH = 1600

decks = {}
shutil.rmtree(OUT, ignore_errors=True)

for pdf in sorted(ASSETS.glob('*.pdf')):
    slug = re.sub(r'[^a-z0-9]+', '-', pdf.stem.lower()).strip('-')
    folder = OUT / slug
    folder.mkdir(parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(
            ['pdftoppm', '-png', '-scale-to-x', str(WIDTH), '-scale-to-y', '-1', str(pdf), f'{tmp}/p'],
            check=True,
        )
        # pdftoppm pads page numbers, so names sort in page order
        pages = sorted(Path(tmp).glob('*.png'))
        for n, page in enumerate(pages, 1):
            with Image.open(page) as im:
                size = im.size
                im.convert('RGB').save(folder / f'{n:02d}.webp', quality=82, method=6)
    decks[pdf.name] = {'dir': slug, 'pages': len(pages), 'width': size[0], 'height': size[1]}
    print(f'{pdf.name}: {len(pages)} slides')

MANIFEST.write_text(json.dumps(decks, indent=2, ensure_ascii=False) + '\n')
