#!/usr/bin/env python3
"""Non-regression checks for the standalone Chroniques de Valdris 3D build."""
from html.parser import HTMLParser
from pathlib import Path
import base64
import json
import re
import struct
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]
HTML_PATH = ROOT / "chroniques_de_valdris_3d.html"
INDEX_PATH = ROOT / "index.html"
APP_HTML_PATH = ROOT / "app.html"
SRC = ROOT / "src"
MODELS_DIR = ROOT / "public" / "models"
EXPECTED_MODELS = 40


class IdParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []

    def handle_starttag(self, tag, attrs):
        self.ids.extend(value for key, value in attrs if key == "id")


def node_check(source, label):
    with tempfile.NamedTemporaryFile("w", suffix=".mjs", encoding="utf-8", delete=False) as handle:
        handle.write(source)
        path = Path(handle.name)
    try:
        result = subprocess.run(["node", "--check", str(path)], text=True, capture_output=True)
        if result.returncode:
            print(result.stderr or result.stdout, flush=True)
            raise subprocess.CalledProcessError(result.returncode, result.args)
    finally:
        path.unlink(missing_ok=True)
    print(f"node --check: {label}: OK", flush=True)


def main():
    html = HTML_PATH.read_text(encoding="utf-8")
    index = INDEX_PATH.read_text(encoding="utf-8")
    assert html.lstrip().lower().startswith("<!doctype html>"), "DOCTYPE HTML absent"
    assert "chroniques_de_valdris_3d.html" in index, "index.html ne pointe pas vers le jeu"
    assert APP_HTML_PATH.is_file(), "app.html absent"

    scripts = re.findall(r"<script\b[^>]*>([\s\S]*?)</script>", html, re.I)
    assert len(scripts) >= 2, "Scripts intégrés introuvables"
    prefix = "window.__VALDRIS_GLB_B64__="
    model_script = next((item.strip() for item in scripts if item.strip().startswith(prefix)), None)
    assert model_script, "Données des modèles 3D introuvables"
    models = json.loads(model_script[len(prefix):].rstrip().removesuffix(";"))
    assert len(models) == EXPECTED_MODELS, f"{EXPECTED_MODELS} GLB attendus, {len(models)} trouvés"

    disk_models = {p.stem for p in MODELS_DIR.glob("*.glb")}
    assert set(models) == disk_models, "Écart entre public/models/*.glb et les GLB intégrés"

    for name, encoded in models.items():
        raw = base64.b64decode(encoded, validate=True)
        assert len(raw) >= 12, f"GLB trop court: {name}"
        magic, version, declared_length = struct.unpack_from("<III", raw)
        assert magic == 0x46546C67, f"Signature GLB invalide: {name}"
        assert version == 2, f"Version GLB invalide: {name}"
        assert declared_length == len(raw), f"Taille GLB incohérente: {name}"

    app_scripts = [item for item in scripts if item.strip() and not item.strip().startswith(prefix)]
    assert len(app_scripts) == 1, f"Un seul script de jeu attendu, trouvé: {len(app_scripts)}"
    app_script = app_scripts[0]

    static_html = re.sub(r"<script\b[^>]*>[\s\S]*?</script>", "", html, flags=re.I)
    parser = IdParser()
    parser.feed(static_html)
    assert len(parser.ids) == len(set(parser.ids)), "Identifiant HTML statique dupliqué"

    js_files = sorted(SRC.glob("*.js"))
    assert len(js_files) >= 10, f"Modules JS manquants dans src/: {len(js_files)}"
    for path in js_files:
        node_check(path.read_text(encoding="utf-8"), str(path.relative_to(ROOT)))
    node_check(app_script, "HTML autonome")

    print(
        f"Validation réussie: {len(models)} GLB v2, "
        f"{len(parser.ids)} IDs HTML uniques, {len(js_files)} modules ES vérifiés."
    )


if __name__ == "__main__":
    main()
