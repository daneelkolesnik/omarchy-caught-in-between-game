#!/usr/bin/env python3
"""Packs the game into a zip that plays on any computer: unpack it, open index.html in Chrome.
usage: tools/package.py <three.min.js> <out.zip> [language, uk by default]"""
import pathlib, sys, zipfile
root = pathlib.Path(__file__).resolve().parent.parent
three, out, lang = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), (sys.argv[3:] or ['uk'])[0]
page = (root / 'index.html').read_text()
def swap(old, new):
    global page
    assert page.count(old) == 1, f'index.html has changed: {old}'
    page = page.replace(old, new)
swap('<html lang="en">', f'<html lang="{lang}" data-lang="{lang}" data-standalone>')
swap('<script src="../three.min.js"></script>', '<script src="three.min.js"></script>')
readme = '''МІЖ ДВОХ ВОГНІВ: ЛОРДИ

1. Розпакуй увесь архів: правою кнопкою по файлу, "Видобути все" (Extract All).
   Прямо з архіву гра не запуститься.
2. Відкрий розпаковану теку й двічі клацни index.html. Потрібен Chrome або Edge.
   Якщо відкриється інший браузер: правою кнопкою по index.html, "Відкрити за допомогою", Chrome.

Інтернет не потрібен. Війна зберігається сама, у цьому браузері.
Не перейменовуй і не переноси теку посеред війни, бо збереження прив'язане до її місця.
Якщо гра гальмує, вибери на початковому екрані низьку графіку.
Мову можна змінити на початковому екрані. Керування: клавіша "?" там само.
'''
out.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    top = 'CaughtInBetween-Lords/'
    z.writestr(top + 'index.html', page)
    z.writestr(top + 'README.txt', '\ufeff' + readme.replace('\n', '\r\n'))
    z.write(three, top + 'three.min.js')
    for folder in ('css', 'fonts', 'js'):
        for f in sorted((root / folder).rglob('*')):
            if f.is_file(): z.write(f, top + f.relative_to(root).as_posix())
print(out, f'{out.stat().st_size / 1e6:.1f} MB')
