"""Measures the pictures that check-leads.js loaded, and puts them on sheets to look at. check-leads.js runs it. It needs Pillow.

  python tools/measure-pictures.py measure <folder>   makes pixels.json, and small copies of the pictures
  python tools/measure-pictures.py sheets <folder>    makes sheet-in-1.jpg and sheet-by-hand-1.jpg from verdicts.json
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageStat

SMALL = (480, 480)
CELL = (320, 240)
LINE = 20
# So small that a clock in the picture does not show.
TINY = (16, 12)
ACROSS, DOWN = 6, 5


def measure(file):
    """How wide, how bright, how much light and dark, and how sharp. None when the file is no whole picture."""
    try:
        picture = Image.open(file).convert('RGB')
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        return None
    width = picture.width
    picture.thumbnail(SMALL)
    grey = picture.convert('L')
    light = ImageStat.Stat(grey)
    edges = ImageStat.Stat(grey.filter(ImageFilter.FIND_EDGES))
    picture.save(file, 'JPEG', quality=80)
    return {
        'width': width,
        'bright': round(light.mean[0]),
        'contrast': round(light.stddev[0]),
        'sharp': round(edges.mean[0], 1),
        'tiny': list(grey.resize(TINY, Image.Resampling.BOX).tobytes()),
    }


def measure_all(folder):
    out = folder / 'pixels.json'
    pixels = json.loads(out.read_text('utf8')) if out.exists() else {}
    looks = [json.loads(line) for line in read_lines(folder / 'looks.jsonl')]
    for look in looks:
        file = look.get('file')
        if look['look'] == 1 and file and file not in pixels:
            pixels[file] = measure(Path(file))
    out.write_text(json.dumps(pixels), 'utf8')


def read_lines(file):
    return file.read_text('utf8').splitlines() if file.exists() else []


def load_font():
    """The font of Pillow has no letters such as "ř"."""
    for name in ('arial.ttf', 'DejaVuSans.ttf'):
        try:
            return ImageFont.truetype(name, 14)
        except OSError:
            pass
    return ImageFont.load_default(14)


def draw_sheet(cameras, file):
    rows = -(-len(cameras) // ACROSS)
    sheet = Image.new('RGB', (ACROSS * CELL[0], rows * (CELL[1] + LINE)), 'white')
    draw = ImageDraw.Draw(sheet)
    font = load_font()
    for i, camera in enumerate(cameras):
        x, y = i % ACROSS * CELL[0], i // ACROSS * (CELL[1] + LINE)
        try:
            picture = Image.open(camera['picture'])
            picture.thumbnail(CELL)
            sheet.paste(picture, (x, y + LINE))
        except OSError:
            # A picture whose end got lost: the words stay, with an empty place under them.
            pass
        words = f'{camera["id"]} {camera.get("country") or ""} {camera.get("name") or ""}'
        draw.text((x + 3, y + 1), words[:42], fill='black', font=font)
    sheet.save(file, quality=82)


def draw_sheets(folder):
    verdicts = json.loads((folder / 'verdicts.json').read_text('utf8'))
    for old in folder.glob('sheet-*.jpg'):
        old.unlink()
    for verdict in ('in', 'by hand'):
        cameras = [one for one in verdicts if one['verdict'] == verdict and one.get('picture')]
        for start in range(0, len(cameras), ACROSS * DOWN):
            name = f'sheet-{verdict.replace(" ", "-")}-{start // (ACROSS * DOWN) + 1}.jpg'
            draw_sheet(cameras[start : start + ACROSS * DOWN], folder / name)


work, folder = sys.argv[1], Path(sys.argv[2])
measure_all(folder) if work == 'measure' else draw_sheets(folder)
