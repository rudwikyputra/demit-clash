"""Latar lapangan dan ikon jurus, dari halaman visual v2."""
import math
import random

from art import C, E, F, L, O, S

W, H = 390, 600


def palm(x, y, k, lean=1):
    b = f'<g transform="translate({x} {y}) scale({k * lean} {k})">'
    b += L("M0 0q4-34 18-62", "#150d2e", 9)
    for d in ("M18-62q-30-12-46 10 22-10 46-4", "M18-62q-16-28-44-22 24 4 40 24", "M18-62q10-28 40-24-24 6-36 26",
              "M18-62q30-8 40 18-18-16-40-12", "M18-62q22 6 22 32-8-22-24-26"):
        b += F(d + "z", "#150d2e")
    return b + "</g>"


def house(x, y, w):
    b = F(f"M{x} {y}v-18l{w / 2} -16 {w / 2} 16v18z", "#1d1340")
    b += F(f"M{x - 6} {y - 16}l{w / 2 + 6} -20 {w / 2 + 6} 20-4 4-{w / 2 + 2}-16-{w / 2 + 2} 16z", "#110a27")
    for dx in (w * .2, w * .62):
        b += f'<rect class="lamp" x="{x + dx:.0f}" y="{y - 13}" width="{w * .18:.0f}" height="8" rx="2" fill="#ffcf66"/>'
    return b


def grave(x, y, k=1.0, a=0):
    return (f'<g transform="translate({x} {y}) rotate({a}) scale({k})">' + E(0, 1, 15, 4, "#0b0620", 0, 'opacity=".5"')
            + S("M-11 0v-20q11-14 22 0v20z", "#8c84b8", 3) + L("M-5-15h10M-5-9h8", "#3a3266", 2.5)
            + F("M3-24q7 4 7 10v14H4z", "#4a4278", .6) + "</g>")


def tuft(x, y, c, k=1.0):
    return (f'<path transform="translate({x:.0f} {y:.0f}) scale({k:.2f})" d="M-9 0q1-7 4-10 0 6 2 8 1-12 5-16 0 9 1 14 3-8 7-9-3 6-2 13z" '
            f'fill="{c}"/>')


def torch(x, y, k, delay):
    b = f'<g transform="translate({x} {y}) scale({k})">'
    b += E(0, 0, 40, 16, "auraY", 0, 'opacity=".55"') + C(0, -44, 30, "auraY", 0)
    b += S("M-4 0l1-38h6l1 38z", "wood", 3) + S("M-8-38h16l-3 8h-10z", "brown", 3)
    b += f'<g class="flame" style="animation-delay:-{delay}s">' + S("M0-66q14 14 9 23-3 7-9 7t-9-7q-4-9 9-23z", "#ff8a2a", 3) + F("M0-55q7 8 4 12-4 5-8 0-3-4 4-12z", "#ffe98a") + "</g>"
    return b + "</g>"


def bamboo(x, y, n, k=1.0):
    b = f'<g transform="translate({x} {y}) scale({k})">'
    b += L(f"M-4 -14H{n * 13}", "#70411b", 5) + L(f"M-4 -30H{n * 13}", "#70411b", 5)
    for i in range(n):
        h = 40 + (i % 3) * 5
        b += S(f"M{i * 13} 0v-{h}l4.500-7 4.500 7v{h}z", "wood", 3) + L(f"M{i * 13} -{h * .5:.0f}h9", "#70411b", 2)
    return b + "</g>"


def banana(x, y, flip=1, k=1.0):
    b = f'<g transform="translate({x} {y}) scale({flip * k} {k})">'
    for d, c in (("M0 0q-6-74 46-100 18 36-46 100z", "#1f5a3c"), ("M0 0q22-60 82-62-12 44-82 62z", "#2b7248"), ("M0 0q-28-40-14-92 28 30 14 92z", "#17462f")):
        b += S(d, c, 3.5)
    b += L("M2-4q14-56 40-90M4-4q34-40 70-54M-2-6q-14-40-12-80", "#78c48a", 2.5, .7)
    return b + "</g>"


def scenery():
    rnd = random.Random(7)
    s = ['<defs>'
         '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140b33"/><stop offset=".6" stop-color="#3a2370"/><stop offset="1" stop-color="#7d4a94"/></linearGradient>'
         '<linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f3560"/><stop offset=".3" stop-color="#55456b"/><stop offset=".48" stop-color="#7d6257"/><stop offset=".62" stop-color="#8d7446"/><stop offset=".8" stop-color="#6d7b3c"/><stop offset="1" stop-color="#3e5a2c"/></linearGradient>'
         '<radialGradient id="warm"><stop offset="0" stop-color="#ffd27a" stop-opacity=".42"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>'
         '<radialGradient id="cold"><stop offset="0" stop-color="#a88bff" stop-opacity=".34"/><stop offset="1" stop-color="#a88bff" stop-opacity="0"/></radialGradient>'
         '</defs>']
    s.append(f'<rect width="{W}" height="170" fill="url(#sky)"/>')
    for _ in range(34):
        s.append(C(rnd.randint(6, W - 6), rnd.randint(6, 96), rnd.choice([.8, 1, 1.4]), "#fff", 0, f'opacity="{rnd.uniform(.3, .9):.2f}"'))
    # moon
    s.append(C(300, 52, 62, "cream", 0, 'opacity=".10"') + C(300, 52, 42, "cream", 0, 'opacity=".16"') + C(300, 52, 28, "#fdf3cf", 0))
    s.append(C(290, 45, 6, "#e6d8a8", 0) + C(309, 62, 8, "#e6d8a8", 0) + C(312, 40, 3.500, "#e6d8a8", 0))
    for x, y, k in [(230, 66, 1), (345, 84, .8), (60, 40, .9)]:
        s.append(F(f"M{x - 34 * k} {y}q{6 * k}-{14 * k} {20 * k}-{9 * k} {10 * k}-{14 * k} {26 * k}-{4 * k} {20 * k}-{4 * k} {22 * k} {13 * k}z", "#5a3d8e", .75))
    # hills, village, trees
    s.append(F("M0 140q50-48 104-22 40-36 96-10 60-30 104 2 42-22 86-6v66H0z", "#26184f"))
    s.append(house(232, 140, 46) + house(286, 134, 56) + house(348, 142, 40))
    s.append(palm(196, 138, .8) + palm(372, 136, 1.05, -1) + palm(146, 134, .6, -1))
    # beringin tree on the hantu side
    s.append(F("M24 150q6-34 2-56h28q-2 30 10 56-12-8-18 2-8-12-22-2z", "#120a28"))
    s.append(F("M-20 84q-4-36 34-40 4-30 44-24 30-12 42 16 30 4 20 34 4 24-30 22-16 20-42 8-24 16-40-4-30 6-28-12z", "#1a1038"))
    s.append(L("M2 88v34M16 92v46M66 90v40M80 86v52M94 88v28M106 80v30", "#1a1038", 3))
    s.append('<g class="eyes-blink">' + C(32, 66, 2.600, "#ffe04a", 0) + C(42, 66, 2.600, "#ffe04a", 0) + "</g>")
    # field
    s.append(f'<path d="M0 150q60-14 130-8 70-10 140 0 60-6 120 6V{H}H0z" fill="url(#soil)"/>')
    s.append(L("M0 150q60-14 130-8 70-10 140 0 60-6 120 6", "#a58ad0", 3, .5))
    # soft patches, no tiles
    for x, y, rx, ry, c, op in [(90, 220, 80, 26, "#2c2450", .45), (300, 280, 90, 24, "#6a5788", .35), (195, 362, 190, 30, "#b08a58", .55),
                                (110, 372, 70, 14, "#c9a36a", .45), (290, 356, 76, 12, "#c9a36a", .4), (80, 460, 78, 28, "#566f33", .55),
                                (310, 500, 90, 32, "#87944a", .4), (190, 570, 150, 34, "#2f4a24", .55)]:
        s.append(E(x, y, rx, ry, c, 0, f'opacity="{op}"'))
    s.append('<ellipse cx="195" cy="520" rx="230" ry="150" fill="url(#warm)"/><ellipse cx="195" cy="220" rx="220" ry="100" fill="url(#cold)"/>')
    # pebbles, cracks, grass
    for _ in range(90):
        x, y = rnd.uniform(4, W - 4), rnd.uniform(168, H - 8)
        s.append(E(f"{x:.0f}", f"{y:.0f}", f"{rnd.uniform(1.2, 3.4):.1f}", f"{rnd.uniform(.8, 2):.1f}", rnd.choice(["#2a1f3f", "#c3a7a0", "#3d2f28"]), 0, 'opacity=".45"'))
    for _ in range(46):
        y = rnd.uniform(400, H - 6)
        x = rnd.uniform(4, W - 4)
        s.append(tuft(x, y, rnd.choice(["#96b554", "#6f9440", "#4d7a33"]), rnd.uniform(.55, 1.05)))
    for _ in range(18):
        s.append(tuft(rnd.uniform(4, W - 4), rnd.uniform(172, 318), rnd.choice(["#6a5c93", "#524a78"]), rnd.uniform(.5, .85)))
    s.append(L("M52 204l12 7-4 9M322 232l-10 8 6 6M150 278l14 4 3 9M258 186l8 9", "#241a3d", 2, .6))
    # graves along the hantu edges
    for x, y, k, a in [(22, 196, .9, -8), (368, 190, .85, 9), (16, 262, 1.05, 6), (374, 270, 1, -7), (118, 166, .6, 4), (262, 164, .6, -5)]:
        s.append(grave(x, y, k, a))
    s.append(C(346, 332, 9, "bone", 2.500) + C(343, 331, 2.200, O, 0) + C(350, 331, 2.200, O, 0))
    # path torches and fences
    s.append(torch(14, 392, .95, .2) + torch(376, 392, .95, .7))
    s.append(bamboo(-6, 512, 4, .85) + bamboo(352, 512, 4, .85))
    return "".join(s)


def icon(kind):
    base = {"beku": "#2a78ab", "tameng": "#9a6f1e", "meteor": "#a5344a"}[kind]
    b = f'<svg viewBox="0 0 48 48" class="ico" aria-hidden="true">' + C(24, 24, 22, base, 3)
    if kind == "beku":
        d = "".join(f"M24 24l{14 * math.cos(math.pi * i / 3 - math.pi / 2):.1f} {14 * math.sin(math.pi * i / 3 - math.pi / 2):.1f}" for i in range(6))
        b += L(d, "#eafcff", 3.500) + C(24, 24, 4, "#eafcff", 0)
    elif kind == "tameng":
        b += S("M24 9l13 5v9q-1 12-13 17-12-5-13-17v-9z", "gold", 3) + L("M24 17v15M17 24h14", O, 3.500)
    else:
        b += L("M37 8L14 25M41 17L27 30M28 7L13 19", "#ffb347", 4) + C(19, 31, 10, "#ff7b39", 3) + C(17, 29, 3.500, "#ffd166", 0)
    return b + "</svg>"
