#!/usr/bin/env python3
"""Non-regression checks for the standalone Valdris build."""
from collections import Counter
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
SRC = ROOT / "src"
EXPECTED_MODELS = 40
EXPECTED_MARKERS = {
    "VALDRIS LANDSCAPE-ONLY ORIENTATION GATE",
    "VALDRIS CITY PROGRESSION",
    "VALDRIS ECONOMY & REAL-TIME BUILD QUEUE",
    "VALDRIS REQUIRED BUILDINGS: town-hall milestones and army training",
    "VALDRIS MIXED ARMIES AND COMMANDER-LED FORMATIONS",
    "VALDRIS RECURRING WORLD EVENTS, SANCTUARY PURPOSE AND 3D QUALITY",
    "VALDRIS CARTOON FANTASY ART PASS — retain original GLB maps and rigs",
    "VALDRIS TECHNOLOGY TREE — five permanent unit upgrade levels",
    "VALDRIS COMMANDER 3D PREVIEW",
}
REQUIRED_JPEGS = [
    "8017A33F-2E64-4A66-8915-D19B5A083D3C.jpeg",
    "5EE51035-AAC7-4EE3-81D4-55E47E45A0AB.jpeg",
    "87060AF3-D0D1-4C43-8F37-667F94D5C7A9.jpeg",
]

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

    scripts = re.findall(r"<script\b[^>]*>([\s\S]*?)</script>", html, re.I)
    assert len(scripts) >= 2, "Scripts intégrés introuvables"
    prefix = "window.__VALDRIS_GLB_B64__="
    model_script = next((item.strip() for item in scripts if item.strip().startswith(prefix)), None)
    assert model_script, "Données des modèles 3D introuvables"
    models = json.loads(model_script[len(prefix):].rstrip().removesuffix(";"))
    assert len(models) == EXPECTED_MODELS, f"{EXPECTED_MODELS} GLB attendus, {len(models)} trouvés"

    app_scripts = [item for item in scripts if item.strip() and not item.strip().startswith(prefix)]
    assert len(app_scripts) == 1, f"Un seul script de jeu attendu, trouvé: {len(app_scripts)}"
    app_script = app_scripts[0]
    for name, encoded in models.items():
        raw = base64.b64decode(encoded, validate=True)
        assert len(raw) >= 12, f"GLB trop court: {name}"
        magic, version, declared_length = struct.unpack_from("<III", raw)
        assert magic == 0x46546C67, f"Signature GLB invalide: {name}"
        assert version == 2, f"Version GLB invalide: {name}"
        assert declared_length == len(raw), f"Taille GLB incohérente: {name}"

    model_match = re.search(r"const ou=\[([^\]]+)\],ar=new Map", app_script)
    assert model_match, "Registre des modèles utilisés introuvable"
    used_models = json.loads("[" + model_match.group(1) + "]")
    assert len(used_models) == len(set(used_models)), "Modèle dupliqué dans le registre"
    assert set(used_models) == set(models), "Écart entre modèles utilisés et modèles GLB intégrés"

    static_html = re.sub(r"<script\b[^>]*>[\s\S]*?</script>", "", html, flags=re.I)
    parser = IdParser()
    parser.feed(static_html)
    assert len(parser.ids) == len(set(parser.ids)), "Identifiant HTML statique dupliqué"
    referenced_ids = set(re.findall(r"""getElementById\(['"]([^'"]+)['"]\)""", app_script))
    dynamic_ids = set(re.findall(r"""\bid=["']([^"']+)["']""", app_script))
    missing_ids = sorted(referenced_ids - (set(parser.ids) | dynamic_ids))
    assert not missing_ids, "Identifiants HTML manquants: " + ", ".join(missing_ids)

    for filename in REQUIRED_JPEGS:
        assert filename in html, f"Planche BD non référencée: {filename}"
        assert (ROOT / filename).is_file(), f"Fichier BD absent: {filename}"
    style_count = len(re.findall(r"<style\b", html, re.I))
    assert style_count == 3, f"Trois feuilles de style attendues, trouvé: {style_count}"

    markers = Counter(re.findall(r"/\*\s*(VALDRIS [^*]+?)\s*\*/", app_script))
    assert set(markers) == EXPECTED_MARKERS, "Liste des modules VALDRIS incorrecte"
    duplicates = sorted(name for name, count in markers.items() if count != 1)
    assert not duplicates, "Modules VALDRIS dupliqués: " + ", ".join(duplicates)

    index_scripts = re.findall(r"<script\b[^>]*>([\s\S]*?)</script>", index, re.I)
    for number, script in enumerate(index_scripts, 1):
        if script.strip():
            node_check(script, f"index.html inline script {number}")
    node_check((ROOT / "valdris_progression_rules.js").read_text(encoding="utf-8"), "Valdris progression rules")
    source_files = [SRC / "game-core.js"] + sorted((SRC / "modules").glob("*.js"))
    assert len(source_files) == 9, f"9 sources JavaScript attendues, trouvé: {len(source_files)}"
    for path in source_files:
        assert path.is_file(), f"Source absente: {path.relative_to(ROOT)}"
        node_check(path.read_text(encoding="utf-8"), str(path.relative_to(ROOT)))
    node_check(app_script, "HTML autonome")

    print(
        f"Validation réussie: {len(models)} GLB v2, "
        f"{len(parser.ids)} IDs HTML uniques, 3 planches BD, "
        f"{len(markers)} modules uniques."
    )

if __name__ == "__main__":
    main()
