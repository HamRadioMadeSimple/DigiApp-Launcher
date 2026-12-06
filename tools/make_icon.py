#!/usr/bin/env python3
"""Redraws the gold radio-tower icon:  icon.ico, icon.png and icon_small.png in the project folder,
and the "DigiApp Launcher - Edit" icon (the same icon with a pencil badge):  icon_edit.ico, icon_edit.png.

    python3 tools/make_icon.py          (needs Pillow:  pip install pillow)
"""
import math
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GOLD_TOP, GOLD_BOT, EDGE, INK = (255, 226, 110), (222, 158, 0), (110, 72, 0), (24, 28, 40)


def render(size, pencil=False):
    ss = 4
    S = size * ss
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    grad = Image.new('RGBA', (S, S))
    gd = ImageDraw.Draw(grad)
    for y in range(S):
        t = y / (S - 1)
        gd.line([(0, y), (S, y)], fill=tuple(int(GOLD_TOP[i] + (GOLD_BOT[i] - GOLD_TOP[i]) * t) for i in range(3)) + (255,))
    m, r = S * 0.03, S * 0.22
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([m, m, S - m, S - m], r, fill=255)
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([m, m, S - m, S - m], r, outline=EDGE, width=max(int(S * 0.035), ss))

    small = size <= 24
    lw = S * (0.085 if small else 0.06)
    cx, cy = S * 0.5, S * 0.36
    base_y, half, top_y = S * 0.86, S * (0.17 if small else 0.15), cy + S * 0.04
    d.line([(cx, top_y), (cx - half, base_y)], fill=INK, width=int(lw))
    d.line([(cx, top_y), (cx + half, base_y)], fill=INK, width=int(lw))
    if not small:
        for f in (0.45, 0.75):
            y = top_y + (base_y - top_y) * f
            d.line([(cx - half * f, y), (cx + half * f, y)], fill=INK, width=int(lw * 0.75))
    br = S * (0.085 if small else 0.07)
    d.ellipse([cx - br, cy - br, cx + br, cy + br], fill=INK)
    ww = int(S * (0.075 if small else 0.055))
    for rr in ([0.24] if small else [0.18, 0.29]):
        R = S * rr
        box = [cx - R, cy - R, cx + R, cy + R]
        d.arc(box, 145, 215, fill=INK, width=ww)
        d.arc(box, -35, 35, fill=INK, width=ww)
    if pencil:
        draw_pencil(d, S)
    return img.resize((size, size), Image.LANCZOS)


def draw_pencil(d, S):
    """White round badge, bottom right, with a pencil on the diagonal - the Edit icon. (Bottom right, so it
    doesn't clash with the shortcut arrow Windows puts bottom left.)"""
    b0, b1 = S * 0.52, S * 0.99
    d.ellipse([b0, b0, b1, b1], fill=(255, 255, 255, 255), outline=INK, width=int(S * 0.02))
    c = (b0 + b1) / 2
    R = (b1 - b0) / 2
    ux, uy = math.cos(math.radians(-45)), math.sin(math.radians(-45))    # along the pencil (up-right)
    px, py = -uy, ux                                                     # across it
    hw = R * 0.17                                                        # half its width

    def pt(a, b):                                                        # a along, b across, from the centre
        return (c + ux * a + px * b, c + uy * a + py * b)
    tip, wood, ferrule, end = -R * 0.66, -R * 0.36, R * 0.40, R * 0.62
    d.polygon([pt(wood, -hw), pt(ferrule, -hw), pt(ferrule, hw), pt(wood, hw)], fill=(242, 168, 20), outline=INK)
    d.polygon([pt(ferrule, -hw), pt(end, -hw), pt(end, hw), pt(ferrule, hw)], fill=(214, 86, 86), outline=INK)
    d.polygon([pt(wood, -hw), pt(wood, hw), pt(tip, 0)], fill=(238, 206, 160), outline=INK)
    d.polygon([pt(tip + R * 0.12, -hw * 0.4), pt(tip + R * 0.12, hw * 0.4), pt(tip, 0)], fill=INK)


def main():
    sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]
    imgs = [render(s) for s in sizes]
    imgs[-1].save(os.path.join(ROOT, 'icon.ico'), format='ICO', sizes=[(s, s) for s in sizes], append_images=imgs[:-1])
    render(512).save(os.path.join(ROOT, 'icon.png'))
    render(64).save(os.path.join(ROOT, 'icon_small.png'))
    edits = [render(s, pencil=True) for s in sizes]
    edits[-1].save(os.path.join(ROOT, 'icon_edit.ico'), format='ICO', sizes=[(s, s) for s in sizes],
                   append_images=edits[:-1])
    render(512, pencil=True).save(os.path.join(ROOT, 'icon_edit.png'))
    print('Wrote icon.ico, icon.png, icon_small.png, icon_edit.ico, icon_edit.png')


if __name__ == '__main__':
    main()
