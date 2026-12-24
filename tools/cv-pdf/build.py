#!/usr/bin/env python3
"""Build the Dutch and English cv pdf in cv/ from template.html.

Needs Pillow, fontTools with brotli, and Chrome or Chromium (set CHROME to its path if needed).
The text lives in template.html (Dutch, with the English in data-en): change it there too when the cv page changes.
"""
import os, shutil, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUTPUTS = {'nl': 'Thijs-Zoontjes-cv.pdf', 'en': 'Thijs-Zoontjes-cv-en.pdf'}

with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    # fixed weights: a variable font ends up badly embedded in a pdf
    for weight in (400, 600, 750):
        font = TTFont(ROOT / 'journey' / 'vendor' / 'bricolage.woff2')
        axes = {a.axisTag: a.defaultValue for a in font['fvar'].axes}
        axes['wght'] = weight
        static = instantiateVariableFont(font, axes)
        static.flavor = None
        static.save(tmp / f'b{weight}.ttf')

    # head-and-shoulders crop of the cut-out on a soft background
    cut = Image.open(ROOT / 'cv' / 'img' / 'thijs.webp').convert('RGBA')
    side = 470
    left = int(cut.width * 0.57 - side / 2)
    person = cut.crop((left, -30, left + side, side - 30))
    top, bottom = (255, 214, 196), (196, 205, 250)
    ramp = Image.new('RGBA', (1, side))
    for y in range(side):
        t = y / (side - 1)
        ramp.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,))
    back = ramp.resize((side, side))
    back.alpha_composite(person)
    back.convert('RGB').save(tmp / 'portrait.jpg', quality=92)

    for slug in ('impostrich', 'sunrise-alarm', 'securesets', 'geowimble', 'tunebeat', 'visdag',
                 'stowmark', 'scribeloft', 'crimpnest', 'towerlit'):
        icon = Image.open(ROOT / 'journey' / 'img' / slug / 'icon.webp').convert('RGBA')
        flat = Image.new('RGBA', icon.size, (255, 255, 255, 255))
        flat.alpha_composite(icon)
        flat.convert('RGB').resize((180, 180), Image.LANCZOS).save(tmp / f'{slug}.jpg', quality=90)

    chrome = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
    if not chrome:
        sys.exit('Chrome not found: set CHROME=/path/to/chrome')
    template = (HERE / 'template.html').read_text(encoding='utf-8')
    for lang, name in OUTPUTS.items():
        page = tmp / f'cv-{lang}.html'
        page.write_text(template.replace('<html lang="nl">', f'<html lang="{lang}">', 1), encoding='utf-8')
        out = ROOT / 'cv' / name
        subprocess.run([chrome, '--headless', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer',
                        '--allow-file-access-from-files', f'--print-to-pdf={out}', page.as_uri()],
                       check=True, capture_output=True)
        print(out)
