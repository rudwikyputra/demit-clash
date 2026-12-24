"""Ubah gambar Python (art.py, scenery.py) jadi string SVG buat dipake game."""
import json
import pathlib

import art
import scenery

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "src" / "ui" / "art.gen.ts"


def main() -> None:
    fog = art.E(60, 176, 100, 16, "#c9b8f5", 0, 'opacity=".16"') + art.E(290, 166, 120, 14, "#c9b8f5", 0, 'opacity=".14"')
    front = scenery.banana(-8, 612, 1, 1.0) + scenery.banana(398, 612, -1, 1.05)
    consts = {
        "GRADIENTS": art.gradients(),
        "UNIT_ART": {k: f() for k, f in art.UNITS.items()},
        "SCENERY": scenery.scenery() + fog + front,
        "SKILL_ICONS": {k: scenery.icon(k) for k in ("beku", "tameng", "meteor")},
    }
    lines = ["// Dibikin otomatis sama tools/export_art.py. Jangan diedit langsung."]
    lines += [f"export const {name} = {json.dumps(value)};" for name, value in consts.items()]
    OUT.write_text("\n".join(lines) + "\n")
    print(OUT.stat().st_size)


if __name__ == "__main__":
    main()
