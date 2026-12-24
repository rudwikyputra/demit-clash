# Original character art, v2. Every unit: viewBox 0 0 200 220, feet near y=206.
O = "#190d2b"

# name: (light, base, dark)
MATS = {
    "skinA": ("#ffd9ae", "#e9a975", "#a9653f"),
    "skinB": ("#ffe0b8", "#f2b783", "#b8744a"),
    "skinC": ("#f3c592", "#cf8f5f", "#8c532f"),
    "green": ("#a6d96a", "#5d9c3c", "#2c5a22"),
    "olive": ("#7fb24e", "#45762e", "#213f1a"),
    "brown": ("#c98b4e", "#8a5529", "#4d2c12"),
    "wood": ("#f0bd72", "#bd7c3a", "#70411b"),
    "metal": ("#ffffff", "#bac5da", "#66708c"),
    "gold": ("#fff2a8", "#ffc93c", "#b97a0c"),
    "red": ("#ff8a75", "#df3f3c", "#8e1d2b"),
    "blue": ("#8fb8ff", "#4570d0", "#233c80"),
    "yellow": ("#fff0a0", "#ffc930", "#c57d0d"),
    "purple": ("#d79bf5", "#9048c2", "#4f2175"),
    "pink": ("#ffc4dc", "#f775ac", "#a93a70"),
    "teal": ("#8ee6cf", "#2a9c85", "#11574d"),
    "cream": ("#ffffff", "#f3ecdc", "#b4a68a"),
    "shroud": ("#ffffff", "#e6e8f8", "#9396c0"),
    "ghostface": ("#f0ffe9", "#c3e6c6", "#77a68a"),
    "tuyul": ("#d9ffd2", "#93d69a", "#46875b"),
    "hair": ("#5a3f55", "#2a1b30", "#0d0713"),
    "beard": ("#8d7a78", "#4f3f40", "#241a1d"),
    "fur": ("#a9607a", "#61334e", "#2a1328"),
    "belly": ("#d79a9d", "#9b5f73", "#5d3048"),
    "bone": ("#fffbe8", "#ecdcb4", "#a98f5f"),
    "orb": ("#ffffff", "#5fd8ff", "#1c74c4"),
    "dress": ("#ffffff", "#ebe8ff", "#9b93cf"),
    "black": ("#5b5470", "#2c2641", "#110d1f"),
}


def gradients():
    out = "".join(
        f'<radialGradient id="g-{k}" cx=".36" cy=".28" r=".85">'
        f'<stop offset="0" stop-color="{a}"/><stop offset=".48" stop-color="{b}"/>'
        f'<stop offset="1" stop-color="{c}"/></radialGradient>'
        for k, (a, b, c) in MATS.items()
    )
    for k, col in (("auraG", "#7dffb4"), ("auraY", "#ffd34d"), ("auraP", "#c07bff"), ("auraB", "#5fd8ff"), ("auraR", "#ff5d7a")):
        out += (f'<radialGradient id="g-{k}"><stop offset="0" stop-color="{col}" stop-opacity=".75"/>'
                f'<stop offset=".55" stop-color="{col}" stop-opacity=".28"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></radialGradient>')
    return out


def fill(m):
    return m if m.startswith("#") or m == "none" else f"url(#g-{m})"


def S(d, m, sw=5, extra=""):
    return (f'<path d="{d}" fill="{fill(m)}" stroke="{O}" stroke-width="{sw}" '
            f'stroke-linejoin="round" stroke-linecap="round" {extra}/>')


def F(d, color, op=1, extra=""):
    return f'<path d="{d}" fill="{fill(color)}" opacity="{op}" {extra}/>'


def L(d, color=O, w=4, op=1):
    return (f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" opacity="{op}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def C(x, y, r, m, sw=5, extra=""):
    st = f'stroke="{O}" stroke-width="{sw}"' if sw else ""
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill(m)}" {st} {extra}/>'


def E(x, y, rx, ry, m, sw=5, extra=""):
    st = f'stroke="{O}" stroke-width="{sw}"' if sw else ""
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill(m)}" {st} {extra}/>'


def eye(x, y, rx, ry, dx=0, dy=1, pr=5, white="#fff"):
    """Big cartoon eye: white, dark pupil, two glints."""
    return (E(x, y, rx, ry, white, 4)
            + C(x + dx, y + dy, pr, O, 0)
            + C(x + dx + pr * .38, y + dy - pr * .4, pr * .36, "#fff", 0)
            + C(x + dx - pr * .3, y + dy + pr * .42, pr * .16, "#fff", 0))


def shadow(rx=52):
    return f'<ellipse cx="100" cy="206" rx="{rx}" ry="10" fill="#05020d" opacity=".42"/>'


def aura(m, rx=96, ry=104, cy=112):
    return E(100, cy, rx, ry, m, 0)


def spark(x, y, s, color="#fff6b0"):
    return F(f"M{x} {y - s}Q{x + s * .2} {y - s * .2} {x + s} {y}Q{x + s * .2} {y + s * .2} {x} {y + s}"
             f"Q{x - s * .2} {y + s * .2} {x - s} {y}Q{x - s * .2} {y - s * .2} {x} {y - s}z", color)


def hand(x, y, m="skinA", r=12):
    return C(x, y, r, m, 4.5) + L(f"M{x - 5} {y - 2}q5 -3 10 0M{x - 5} {y + 4}q5 -3 10 0", O, 2, .55)


# ------------------------------------------------------------------ penjaga
def hansip_legs():
    b = S("M72 168h24v32H62q0-14 10-16z", "black")
    b += S("M104 168h24v16q10 2 10 16h-34z", "black")
    b += L("M68 194h22M110 194h22", "#8d84a8", 3, .7)
    return b


def hansip():
    b = shadow(62) + hansip_legs()
    # torso
    b += S("M62 116q38-20 76 0l10 56q-48 16-96 0z", "green")
    b += F("M122 112q14 4 16 6l9 52q-9 4-20 6 8-30-5-64z", "#1f3f18", .45)
    b += L("M100 120v48", O, 3)
    b += "".join(C(106, y, 3.4, "gold", 2) for y in (130, 144, 158))
    b += S("M70 132h22v17q-11 6-22 0z", "olive", 3.5) + L("M70 137h22", O, 2.5)
    b += S("M110 132h22v17q-11 6-22 0z", "olive", 3.5) + L("M110 137h22", O, 2.5)
    b += S("M52 166q48 12 96 0l1 13q-49 14-98 0z", "brown", 4) + S("M90 168h20v15H90z", "gold", 3.5)
    # whistle cord
    b += L("M76 114q14 24 30 28", "#ffdf5e", 3) + S("M104 140h12v8h-12z", "metal", 3)
    # head
    b += C(48, 82, 12, "skinA") + C(152, 82, 12, "skinA")
    b += S("M50 70q0-34 50-34t50 34q4 56-50 56T50 70z", "skinA")
    b += F("M140 66q14 40-22 56 44-4 32-56z", "#8c4a2b", .3)
    b += L("M62 100q4 10 14 16M138 100q-4 10-14 16", "#8c4a2b", 2.5, .5)
    # eyes and brows
    b += eye(80, 78, 13, 14, 3, 2, 6) + eye(120, 78, 13, 14, -3, 2, 6)
    b += S("M60 60q20-10 38 6l-3 7q-18-9-36-4z", "hair", 3) + S("M140 60q-20-10-38 6l3 7q18-9 36-4z", "hair", 3)
    b += S("M88 92q12-10 24 0 2 10-12 10t-12-10z", "skinC", 3.5)
    # mouth then moustache
    b += S("M82 112q18 14 36 0-4 14-18 14t-18-14z", "#5b1424", 3.5) + F("M88 115h24l-3 5H91z", "#fff")
    b += S("M100 100q-12-8-26 2-10 8-22 0 4 18 26 16 14 0 22-9 8 9 22 9 22 2 26-16-12 8-22 0-14-10-26-2z", "hair", 4)
    # helmet
    b += S("M46 62q2-46 54-46t54 46q-54-18-108 0z", "green")
    b += F("M62 34q14-12 34-12-22 8-28 24z", "#e4ffb8", .7)
    b += S("M40 58q60-22 120 0l-4 12q-56-18-112 0z", "olive")
    b += S("M100 20l7 12 13 2-9 9 2 13-13-6-13 6 2-13-9-9 13-2z", "gold", 3)
    # baton arm
    b += S("M140 124q22 8 24 30l-18 6q-6-18-14-22z", "green", 4.5)
    b += S("M154 156l18-84q4-12 15-9t8 16l-23 82z", "wood")
    b += L("M178 78l-13 66", "#ffe2a8", 4, .8) + L("M160 138l19 4M158 146l19 4", "#7a3b12", 3)
    b += hand(162, 156)
    # pot lid shield
    b += S("M62 124q-24 6-30 26l20 8q4-14 16-20z", "green", 4.5)
    b += C(40, 154, 36, "metal") + C(40, 154, 27, "metal", 3)
    b += L("M20 138q10-14 28-13", "#fff", 5, .9) + C(40, 154, 10, "black", 4)
    b += L("M56 172l8-9M22 164l5 4", "#56607c", 3, .8)
    b += "".join(C(x, y, 2.6, "#59627d", 0) for x, y in [(40, 123), (71, 154), (40, 185), (9, 154)])
    return b


def bocah():
    skin = "skinB"
    b = shadow(46)
    b += S("M76 172h16l-2 30H76z", skin, 4.5) + S("M110 172h16l4 30h-16z", skin, 4.5)
    b += S("M66 198h30v10H66z", "red", 4) + S("M108 198h30v10h-30z", "red", 4)
    b += S("M114 184l12-4 3 9-12 4z", "#f4d2a2", 2.5) + L("M118 184l6 6", "#b98a5c", 2)
    b += S("M70 154h62l8 32h-32l-7-15-7 15H62z", "blue")
    b += S("M72 120q28-14 56 0l16 22-14 8-2-2v20H74v-20l-2 2-14-8z", "yellow")
    b += F("M75 140h52v7H75zM74 156h54v7H74z", "#e0552f", .9)
    b += S("M112 150h14v14h-14z", "blue", 3) + C(117, 150, 5, "#9aa0b6", 2.5) + C(124, 152, 4, "#7d8298", 2.5)
    # head
    b += C(46, 84, 11, skin, 4.5)
    b += S("M50 70q4-34 46-34t50 36q2 50-46 52T50 70z", skin)
    b += F("M136 68q10 36-24 52 40-6 34-48z", "#a0603a", .28)
    b += S("M50 68q-4-30 22-38l4 12 12-16 6 14 16-12 2 14q28 4 32 30-18-20-44-18t-50 14z", "hair", 4.5)
    b += S("M54 52q4-38 46-38t44 36q-44-18-90 2z", "red")
    b += S("M136 40q30-6 44 14-22 4-40-2z", "#b02634", 4.5)
    b += S("M86 32q14-10 28 0v10H86z", "cream", 3)
    b += F("M66 36q10-16 30-18-18 8-22 22z", "#ffd0c4", .8)
    # one eye open, one squinting to aim
    b += eye(83, 82, 15, 17, 4, 1, 7)
    b += L("M108 84q12-10 26 0", O, 5.5) + L("M106 66q14-8 30 2", O, 5) + L("M66 64q16-10 32-4", O, 5)
    b += S("M80 102q20 20 44-2-4 22-22 22t-22-20z", "#6d1328", 4)
    b += S("M104 112q10-4 16 2 2 14-10 12t-6-14z", "pink", 3)
    b += F("M86 104l6 3v8l-7-3z", "#fff")
    b += E(64, 100, 9, 5, "#ff6f7e", 0, 'opacity=".55"') + E(136, 98, 9, 5, "#ff6f7e", 0, 'opacity=".55"')
    b += L("M70 94h.1M76 97h.1M126 94h.1M131 91h.1", "#a8603a", 3)
    # slingshot
    b += L("M166 178v-34M166 146q-20-6-20-34M166 146q20-6 20-34", O, 17)
    b += L("M166 178v-34M166 146q-20-6-20-34M166 146q20-6 20-34", "#b9763b", 9)
    b += L("M162 172v-24M149 122q3 12 12 18", "#f0c184", 3)
    b += L("M146 114L118 134L186 114", "#ff7a55", 5)
    b += C(118, 134, 10, "#8d93a8", 4) + C(115, 131, 3, "#e8ecf7", 0)
    b += S("M126 138q-10 12-30 6l6-14q12 6 16-2z", skin, 4.5) + hand(118, 143, skin, 10)
    b += S("M132 142q18 6 28 14l-8 14q-12-10-24-12z", "yellow", 4.5) + hand(166, 166, skin, 12)
    return b


def flowers(points, color, center="#ffd34d"):
    out = ""
    for x, y in points:
        out += "".join(C(x + dx, y + dy, 3.6, color, 0) for dx, dy in [(0, -4.5), (4.3, -1.4), (2.7, 3.6), (-2.7, 3.6), (-4.3, -1.4)])
        out += C(x, y, 2.4, center, 0)
    return out


def emak_body(m="purple", fl="#ffd9f2"):
    b = S("M76 188h18v16H70q0-10 6-11z", "skinA", 4) + S("M106 188h18l8 16h-26z", "skinA", 4)
    b += S("M66 202h30v8H66z", "teal", 3.5) + S("M104 202h32v8h-32z", "teal", 3.5)
    b += S("M68 118q32-16 64 0l24 74q-56 18-112 0z", m)
    b += F("M118 114q14 3 16 8l20 66q-12 6-28 8 8-42-8-82z", "#2a0a45", .35)
    b += flowers([(78, 142), (103, 134), (124, 156), (88, 166), (65, 182), (110, 184), (139, 180)], fl)
    b += L("M84 188q4-22 2-38M116 190q0-20-6-34", "#2a0a45", 2.5, .45)
    return b


def curlers():
    out = ""
    for x, y, a in [(62, 44, -40), (100, 24, 0), (138, 44, 40)]:
        out += (f'<g transform="rotate({a} {x} {y})">' + S(f"M{x - 17} {y - 9}h34q8 9 0 18h-34q-8-9 0-18z", "pink", 4)
                + L(f"M{x - 7} {y - 7}v14M{x + 3} {y - 7}v14M{x + 12} {y - 7}v14", "#a93a70", 2.6) + "</g>")
    return out


def emak_head(roll=True):
    b = C(150, 90, 22, "hair") if roll else ""
    b += S("M52 74q2-40 48-40t48 40q2 52-48 52T52 74z", "skinA")
    b += F("M138 70q10 36-24 52 40-6 34-50z", "#8c4a2b", .28)
    b += S("M50 90q-12-60 50-60t50 60q-10-10-12-32-30 10-70-4-4 22-18 36z", "hair")
    b += L("M70 40q16-10 34-8", "#8a6a86", 4, .9)
    if roll:
        b += curlers()
    b += eye(80, 82, 13, 13, 3, 2, 5) + eye(120, 82, 13, 13, -3, 2, 5)
    b += S("M62 62l34 13-2 8q-16-8-34-12z", "hair", 3) + S("M138 62l-34 13 2 8q16-8 34-12z", "hair", 3)
    b += L("M94 94q6 6 12 0", "#9a5230", 3.5)
    b += S("M76 106q24-14 48 0 0 18-24 18t-24-18z", "#66101f", 4) + F("M82 106q18-8 36 0l-2 6H84z", "#fff")
    b += E(100, 118, 11, 5, "pink", 0)
    b += E(68, 98, 9, 5, "#ff5d6d", 0, 'opacity=".5"') + E(132, 98, 9, 5, "#ff5d6d", 0, 'opacity=".5"')
    b += C(51, 100, 6, "gold", 3) + C(149, 100, 6, "gold", 3)
    return b


def broom():
    b = '<g transform="rotate(16 164 130)">'
    b += L("M164 70v112", O, 14) + L("M164 70v112", "#bd7c3a", 7) + L("M161 80v96", "#f0bd72", 2.5)
    fan = "M164 74"
    tips = "".join(f"M164 74L{164 + dx} {18 + abs(dx) // 3}" for dx in (-30, -23, -16, -9, -2, 5, 12, 19, 26, 33))
    b += L(tips, O, 8.5) + L(tips, "#e8bd58", 4) + L("M164 74L150 30M164 74L177 34", "#fff0a8", 2)
    b += S("M153 68h22v14h-22z", "red", 4)
    return b + "</g>"


def sandal(x, y, a):
    return (f'<g transform="rotate({a} {x} {y})">' + E(x, y, 15, 29, "teal", 4.5) + E(x, y - 2, 10, 22, "#e9fff8", 0)
            + L(f"M{x - 9} {y + 2}L{x} {y - 15}L{x + 9} {y + 2}", "#df3f3c", 5) + "</g>")


def emak():
    b = shadow(60) + emak_body() + emak_head()
    b += S("M132 126q24 6 30 26l-16 8q-8-18-22-20z", "purple", 4.5) + broom() + hand(160, 152)
    b += S("M68 126q-30-2-36-34l18-5q6 20 26 22z", "purple", 4.5) + sandal(34, 66, -24) + hand(40, 90)
    return b


def ustaz():
    skin = "skinC"
    b = aura("auraG", 99, 108) + shadow(52)
    b += S("M76 192h20v14H68q0-10 8-10z", "brown", 4) + S("M104 192h20l10 14h-30z", "brown", 4)
    b += S("M68 150h64l8 46q-40 10-80 0z", "teal")
    b += L("M84 152l-4 46M116 152l4 46M100 152v49M66 166h69M62 182h76", "#bff3e4", 2.4, .75)
    b += S("M70 118q30-14 60 0l18 36-18 9-4-9v10H74v-10l-4 9-18-9z", "cream")
    b += F("M118 114q12 6 14 10l12 30-10 6-6-8-2 12h-10q10-24 2-50z", "#8d7c58", .25)
    b += L("M100 122v40", "#b4a68a", 3) + "".join(C(100, y, 3, "gold", 1.5) for y in (132, 144, 156))
    b += L("M88 118q12 12 24 0", "#b4a68a", 3)
    # head, beard, cap
    b += C(52, 82, 10, skin, 4.5) + C(148, 82, 10, skin, 4.5)
    b += S("M54 70q2-34 46-34t46 34q2 48-46 48T54 70z", skin)
    b += S("M58 86q2 56 42 56t42-56q-8 18-20 22-22-12-44 0-12-4-20-22z", "beard")
    b += L("M80 122q6 12 14 14M120 122q-6 12-14 14M100 126v12", "#b9a9a6", 2.5, .6)
    b += L("M68 74q10-12 24-2M108 72q14-10 24 2", O, 5.5)
    b += L("M70 64q10-10 24-4M106 60q14-6 24 4", "#4f3f40", 5)
    b += S("M90 82q10-8 20 0 2 14-10 14T90 82z", "skinC", 3)
    b += S("M76 102q10-6 24 2 14-8 24-2-8 12-24 6-16 6-24-6z", "beard", 3)
    b += L("M88 112q12 9 24 0", "#ffe9d6", 4)
    b += E(68, 90, 9, 5, "#ff6f7e", 0, 'opacity=".45"') + E(132, 90, 9, 5, "#ff6f7e", 0, 'opacity=".45"')
    b += S("M54 58q0-40 46-40t46 40q-46-14-92 0z", "cream")
    b += L("M60 44q40-14 80 0M76 26q4 12 0 22M100 20v26M124 26q-4 12 0 22", "#b4a68a", 2.5, .8)
    # tasbih and healing marks
    for x, y in [(142, 156), (151, 162), (158, 172), (159, 184), (152, 192), (142, 193), (134, 186), (132, 175)]:
        b += C(x, y, 5.6, "wood", 3)
    b += hand(139, 158, skin, 12) + hand(61, 162, skin, 12)
    for x, y, k in [(28, 70, 1.3), (174, 52, 1), (30, 150, .9), (178, 112, .8)]:
        b += (f'<g transform="translate({x} {y}) scale({k})">' + S("M-5-13h10v8h8v10h-8v8h-10v-8h-8v-10h8z", "#7dffb4", 3.5) + "</g>")
    b += spark(46, 36, 9, "#d8ffe9") + spark(160, 90, 7, "#d8ffe9")
    return b


# ------------------------------------------------------------------ hantu
def pocong_shape():
    b = S("M100 36q-16-8-14-28 10 8 13 8 3-12 18-12-9 13-7 32z", "shroud", 4.5)
    b += S("M100 32q54 2 52 64 0 20-12 30 10 40-18 66-6 16-22 16t-22-16q-28-26-18-66-12-10-12-30-2-62 52-64z", "shroud")
    b += F("M134 122q10 38-20 68-4 12-14 16 30 2 38-14 24-28 12-70z", "#6d70a8", .45)
    b += L("M62 140q20 14 34 14M138 150q-16 12-30 14M76 180q14 6 28 2", "#8b8ebd", 3.5)
    b += S("M56 118q44 22 88 0l2 13q-46 24-92 0z", "#cfd2ee", 4) + S("M72 178q28 14 56 0l-2 13q-26 14-52 0z", "#cfd2ee", 4)
    b += S("M86 30q14 8 28 0l2 9q-16 10-32 0z", "#cfd2ee", 4)
    b += L("M74 156l6 10M82 152l6 10M122 100l12 4", "#8c7452", 3, .75)
    return b


def pocong():
    b = aura("auraP", 88, 100, 110) + shadow(40) + '<g transform="translate(0 -8)">' + pocong_shape()
    b += S("M64 84q0-32 36-32t36 32q0 34-36 34T64 84z", "ghostface", 4.5)
    b += E(83, 80, 16, 17, "#4b3566", 0, 'opacity=".55"') + E(118, 82, 14, 15, "#4b3566", 0, 'opacity=".55"')
    b += eye(83, 80, 13, 14, 2, 1, 6, "#fffbe0") + eye(118, 82, 10, 11, -2, 1, 3.5, "#fffbe0")
    b += L("M68 62q14-4 28 4M108 70q12-8 24-4", O, 4.5)
    b += S("M80 100q22 8 42-4-2 20-20 20t-22-16z", "#4a1438", 4)
    b += F("M86 102l8 2-2 9zM100 104l8-1-4 9zM113 101l6-3-1 10z", "#fffbe0")
    b += L("M128 100q6 2 6 10", "#8fd4ff", 3.5)
    b += "</g>"
    b += L("M46 186q-12 6-16 18M154 186q12 6 16 18M62 204l-6 8M138 204l6 8", "#cbb8ff", 5, .9)
    b += spark(34, 60, 8, "#d9c2ff") + spark(170, 96, 10, "#d9c2ff")
    return b


def ears(cx, cy, w, m):
    b = S(f"M{cx - w + 6} {cy - 8}q-34-28-42-22 0 40 44 44z", m)
    b += S(f"M{cx + w - 6} {cy - 8}q34-28 42-22 0 40-44 44z", m)
    b += F(f"M{cx - w - 2} {cy - 4}q-20-16-27-15 2 24 27 28z", "#e2708f", .55)
    b += F(f"M{cx + w + 2} {cy - 4}q20-16 27-15-2 24-27 28z", "#e2708f", .55)
    return b


def orb(x, y, r):
    b = C(x, y, r * 2.1, "auraB", 0) + C(x, y, r, "orb", 4.5)
    b += F(f"M{x + r * .15} {y - r * .7}l{-r * .6} {r * .85}h{r * .45}l{-r * .2} {r * .65}l{r * .72} {-r * .98}h{-r * .46}z", "#fff")
    b += spark(x + r * 1.4, y - r, 6, "#d5f6ff") + spark(x - r * 1.3, y + r * .8, 5, "#d5f6ff")
    return b


def tuyul():
    m = "tuyul"
    b = shadow(46)
    b += S("M78 174q-6 16-14 26h-4q-2 10 8 8h22q0-18 8-30z", m, 4.5) + S("M106 174q2 18 12 26l-2 8h26q8-4-4-12-8-10-10-24z", m, 4.5)
    b += S("M76 136q24-12 48 0l8 38H68z", m)
    b += L("M100 150v4M92 140q8 4 16 0", "#46875b", 3.5)
    b += S("M68 164h64l6 26-26-4-12-14-12 14-26 4z", "#e8963a") + L("M70 172h60", "#a8561a", 3)
    b += ears(100, 94, 50, m)
    b += S("M50 94q0-52 50-52t50 52q0 46-50 46T50 94z", m)
    b += F("M136 80q14 36-20 56 42-8 34-52z", "#2e6a45", .35)
    b += L("M70 64q10-14 30-14", "#efffe9", 7, .9) + L("M110 46q2-12 10-14M100 43q-2-10 4-18", O, 3)
    b += eye(80, 92, 17, 19, 4, 3, 8, "#fff6a8") + eye(122, 90, 16, 18, -4, 3, 8, "#fff6a8")
    b += S("M60 66l38 14-4 8q-18-10-36-14z", m, 3.5) + S("M142 62l-38 18 4 8q18-12 36-18z", m, 3.5)
    b += S("M68 112q32 18 66-4-4 30-32 30t-34-26z", "#4a0f2e", 4.5)
    b += F("M76 116l8 4-2 10zM96 122h9l-5 11zM116 118l9-4-2 12z", "#fff")
    b += E(101, 133, 13, 5, "pink", 0)
    b += E(62, 108, 9, 5, "#3d8a5c", 0, 'opacity=".6"') + E(140, 106, 9, 5, "#3d8a5c", 0, 'opacity=".6"')
    b += S("M122 142q22 4 30 14l-10 12q-12-10-24-10z", m, 4.5) + S("M76 142q-20 6-24 24l14 4q4-14 18-16z", m, 4.5)
    b += orb(160, 168, 19) + hand(144, 180, m, 11) + hand(60, 170, m, 11)
    return b


def kuntilanak():
    b = aura("auraR", 98, 106, 104) + E(100, 208, 34, 7, "#05020d", 0, 'opacity=".35"')
    b += S("M100 16q62 0 60 78-2 50 30 76-28 14-42-6 2 22-14 30-6-16-18-10l-32 0q-12-6-18 10-16-8-14-30-14 20-42 6 32-26 30-76-2-78 60-78z", "hair")
    b += L("M52 70q-4 50-22 90M150 66q4 56 24 92M64 40q-14 22-10 60", "#7c5b82", 3.5, .8)
    b += S("M76 122q24-12 48 0l30 76q-12-6-18 6-12-14-20 4-8-14-16-2-8-12-16 2-8-18-20-4-6-12-18-6z", "dress")
    b += F("M112 130l28 66q-10-4-14 2l-20-64z", "#6a5fb0", .35)
    b += L("M88 140l-10 52M104 150l2 44", "#9b93cf", 3)
    b += S("M60 78q0-40 40-40t40 40q0 52-40 52T60 78z", "ghostface", 4.5)
    b += S("M58 82q-2-54 42-54t44 54q-18-8-28-34-18 30-58 34z", "hair")
    b += E(82, 84, 14, 15, "#8a2450", 0, 'opacity=".5"') + E(119, 84, 14, 15, "#8a2450", 0, 'opacity=".5"')
    b += eye(82, 84, 11, 12, 2, 1, 4.5, "#fff") + eye(119, 84, 11, 12, -2, 1, 4.5, "#fff")
    b += L("M68 66q12-2 24 8M132 66q-12-2-24 8", O, 4.5)
    b += E(100, 110, 13, 17, "#5a0d2c", 4.5) + F("M90 100q10-6 20 0l-3 5-4-4-3 5-3-5-4 4z", "#fff") + E(100, 120, 7, 5, "pink", 0)
    b += L("M76 98q-2 8 0 14", "#8fd4ff", 3.5)
    # frangipani in the hair
    b += "".join(f'<ellipse cx="146" cy="36" rx="7" ry="12" fill="#fff8e0" stroke="{O}" stroke-width="3" transform="rotate({a} 146 48)"/>' for a in (0, 72, 144, 216, 288))
    b += C(146, 48, 6, "gold", 0)
    # claws
    b += S("M78 134q-28 4-36 24l12 10q8-18 28-18z", "dress", 4.5) + S("M122 134q28 4 36 24l-12 10q-8-18-28-18z", "dress", 4.5)
    b += S("M44 156q-14 2-16 18l8-6-2 14 9-10 3 11 8-20z", "ghostface", 3.5)
    b += S("M156 156q14 2 16 18l-8-6 2 14-9-10-3 11-8-20z", "ghostface", 3.5)
    b += L("M22 84q-12 22 0 44M10 72q-18 34 0 68M178 84q12 22 0 44M190 72q18 34 0 68", "#ff8fc0", 5, .9)
    return b


def genderuwo():
    b = aura("auraR", 100, 104, 112) + shadow(86)
    b += S("M60 168h32v40H46q0-18 14-20z", "fur") + S("M108 168h32v20q14 2 14 20h-46z", "fur")
    b += L("M52 202v6M64 202v6M136 202v6M148 202v6", "#ecdcb4", 4.5)
    b += S("M100 26l16 12 18-10 6 22 24 2-6 22 20 14-12 17 16 21-10 14q2 50-72 52-74-2-72-52l-10-14 16-21-12-17 20-14-6-22 24-2 6-22 18 10z", "fur")
    b += E(100, 154, 42, 30, "belly", 0) + L("M100 138v34M78 152q22 10 44 0", "#4d2440", 3.5, .8)
    b += L("M58 120l8 10-10 2M144 122l-8 10 10 2M84 182l4 9M116 182l-4 9", "#2a1328", 3.5)
    b += S("M40 106q-44 30-30 78 4 20 24 18t20-22q-8-24 8-46z", "fur") + S("M160 106q44 30 30 78-4 20-24 18t-20-22q8-24-8-46z", "fur")
    b += S("M14 186l-4 20 10-12 4 16 8-16 8 12 2-20z", "fur", 4) + S("M186 186l4 20-10-12-4 16-8-16-8 12-2-20z", "fur", 4)
    b += F("M8 204l2 10 6-9zM22 208l3 9 4-10zM192 204l-2 10-6-9zM178 208l-3 9-4-10z", "bone")
    b += S("M60 46q-30-8-28-42 12 22 42 24z", "bone", 4.5) + S("M140 46q30-8 28-42-12 22-42 24z", "bone", 4.5)
    b += L("M42 24l10-6M50 34l10-6M158 24l-10-6M150 34l-10-6", "#a98f5f", 3)
    b += S("M54 78q4-28 46-20 42-8 46 20 10 56-46 58-56-2-46-58z", "belly")
    b += C(80, 84, 22, "auraY", 0) + C(120, 84, 22, "auraY", 0)
    b += eye(80, 84, 13, 12, 2, 2, 5, "#ffe04a") + eye(120, 84, 13, 12, -2, 2, 5, "#ffe04a")
    b += S("M56 60l42 18-4 10q-20-12-42-16z", "fur", 4) + S("M144 60l-42 18 4 10q20-12 42-16z", "fur", 4)
    b += S("M86 96q14-10 28 0 0 14-14 14T86 96z", "#3c1a30", 3.5) + C(93, 102, 3, O, 0) + C(107, 102, 3, O, 0)
    b += S("M70 114q30 16 60 0-2 22-30 22t-30-22z", "#3c0a1c", 4.5)
    b += S("M76 130l5-22 9 24zM124 130l-5-22-9 24z", "bone", 3)
    b += F("M92 118l5 7 4-7zM104 119l4 6 4-7z", "#fff")
    return b


# ------------------------------------------------------------------ fusion
def emak_ronda():
    b = aura("auraY", 100, 108) + shadow(70)
    # kentongan carried on the back
    b += '<g transform="rotate(-24 48 110)">' + S("M30 46q18-14 36 0v128q-18 14-36 0z", "wood") + S("M42 72q6-6 12 0v68q-6 6-12 0z", "#4a2408", 3.5) + L("M34 58q14 8 28 0M34 164q14 8 28 0", "#7a3b12", 3.5) + "</g>"
    b += emak_body("red", "#ffe9a8")
    # sarung sash and pot-lid armour
    b += S("M66 124l18-6 56 62-20 14z", "teal", 4.5) + L("M78 126l-12 8M94 143l-12 10M110 160l-12 11M126 176l-12 10", "#bff3e4", 3)
    b += S("M54 184q46 14 92 0l2 10q-48 16-96 0z", "gold", 4)
    b += emak_head(roll=False)
    b += S("M48 58q4-44 52-44t52 44q-52-16-104 0z", "green") + S("M42 54q58-20 116 0l-4 13q-54-18-108 0z", "olive")
    b += S("M100 12l8 14 15 2-11 10 3 15-15-8-15 8 3-15-11-10 15-2z", "gold", 3.5)
    b += S("M132 126q24 6 30 26l-16 8q-8-18-22-20z", "red", 4.5) + broom() + hand(160, 152)
    b += C(52, 138, 16, "metal") + C(52, 138, 6, "black", 3) + L("M42 132q6-7 14-5", "#fff", 3.5)
    b += S("M60 142q-24 8-22 28l18 2q0-12 14-16z", "red", 4.5) + C(36, 168, 27, "metal") + C(36, 168, 9, "black", 3.5) + L("M20 155q10-11 24-8", "#fff", 4.5)
    b += spark(24, 36, 13) + spark(184, 112, 10) + spark(168, 188, 8) + spark(12, 110, 8)
    return b


def pocil():
    skin = "tuyul"
    b = aura("auraP", 100, 108) + shadow(36) + '<g transform="translate(0 -12)">'
    b += S("M100 52q-14-8-12-30 9 8 12 8 3-13 17-13-9 14-7 35z", "shroud", 4.5)
    b += ears(100, 96, 46, skin)
    b += S("M100 46q52 2 50 62 0 18-12 26 8 34-16 56-6 18-22 18t-22-18q-24-22-16-56-12-8-12-26-2-60 50-62z", "shroud")
    b += F("M134 130q6 30-18 56-4 14-14 18 28 2 36-18 18-24 8-58z", "#6d70a8", .45)
    b += S("M58 102q0-40 42-40t42 40q0 36-42 36t-42-36z", skin, 4.5)
    b += eye(82, 96, 16, 17, 3, 2, 8, "#fff6a8") + eye(120, 96, 16, 17, -3, 2, 8, "#fff6a8")
    b += L("M64 74l30 10M138 74l-30 10", O, 5)
    b += S("M76 116q26 14 50-2-4 26-26 26t-24-24z", "#4a0f2e", 4)
    b += F("M84 120l8 3-2 9zM108 122l9-4-2 11z", "#fff")
    b += S("M62 140q38 20 76 0l2 12q-40 22-80 0z", "#cfd2ee", 4) + S("M76 188q24 12 48 0l-2 12q-22 12-44 0z", "#cfd2ee", 4)
    b += orb(100, 168, 17) + hand(74, 170, skin, 11) + hand(126, 170, skin, 11)
    b += "</g>"
    b += L("M44 176q-18 8-24 26M156 176q18 8 24 26M62 202l-10 12M138 202l10 12", "#d8b0ff", 5.5)
    b += spark(30, 50, 10, "#e4c6ff") + spark(172, 66, 8, "#e4c6ff")
    return b


UNITS = {
    "hansip": hansip, "bocah": bocah, "emak": emak, "ustaz": ustaz,
    "pocong": pocong, "tuyul": tuyul, "kunti": kuntilanak, "gende": genderuwo,
    "ronda": emak_ronda, "pocil": pocil,
}


def symbols():
    return "".join(f'<symbol id="u-{k}" viewBox="0 0 200 220" overflow="visible">{f()}</symbol>' for k, f in UNITS.items())
