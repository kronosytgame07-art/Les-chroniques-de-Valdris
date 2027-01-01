#!/usr/bin/env python3
"""Deterministic assembler for the standalone Chroniques de Valdris 3D HTML."""
from pathlib import Path
import base64
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parent
DIST_HTML = ROOT / "dist" / "app.html"
OUT_HTML = ROOT / "chroniques_de_valdris_3d.html"
MODELS_DIR = ROOT / "public" / "models"
MARKER = '<script type="module" crossorigin>'


def assemble():
    if not DIST_HTML.is_file():
        raise SystemExit(
            f"{DIST_HTML.relative_to(ROOT)} introuvable. Exécutez d'abord: npx vite build --mode singlefile"
        )
    glb_files = sorted(MODELS_DIR.glob("*.glb"))
    if not glb_files:
        raise SystemExit("Aucun modèle .glb trouvé dans public/models/")

    glbs = {}
    for p in glb_files:
        glbs[p.stem] = base64.b64encode(p.read_bytes()).decode("ascii")

    html = DIST_HTML.read_text(encoding="utf-8")
    if MARKER not in html:
        raise SystemExit(f"Marqueur Vite introuvable dans {DIST_HTML.relative_to(ROOT)}: {MARKER}")

    inject = "<script>window.__VALDRIS_GLB_B64__=" + json.dumps(glbs, sort_keys=True, separators=(",", ":")) + ";</script>\n"
    return html.replace(MARKER, inject + MARKER, 1), len(glbs)


def main():
    output, count = assemble()
    if "--check" in sys.argv:
        if not OUT_HTML.is_file():
            raise SystemExit("chroniques_de_valdris_3d.html introuvable")
        current = OUT_HTML.read_text(encoding="utf-8")
        if current != output:
            raise SystemExit("HTML non synchronisé avec dist/app.html + public/models/: exécuter python3 build_valdris.py")
        print(f"Assemblage vérifié ({count} GLB intégrés); HTML synchronisé.")
        return 0

    OUT_HTML.write_text(output, encoding="utf-8")
    digest = hashlib.sha256(output.encode("utf-8")).hexdigest()
    print(f"Valdris assemblé: {count} GLB v2 intégrés; SHA-256 {digest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
