#!/usr/bin/env python3
"""Deterministic assembler for the standalone Valdris HTML."""
from pathlib import Path
from collections import Counter
import hashlib
import re
import sys

ROOT = Path(__file__).resolve().parent
HTML_PATH = ROOT / "chroniques_de_valdris_3d.html"
SRC = ROOT / "src"
CORE_PATH = SRC / "game-core.js"
MODULE_DIR = SRC / "modules"

MODULE_FILES = [
    ("orientation_gate.js", ["VALDRIS LANDSCAPE-ONLY ORIENTATION GATE"]),
    ("city_progression_economy.js", [
        "VALDRIS CITY PROGRESSION",
        "VALDRIS ECONOMY & REAL-TIME BUILD QUEUE",
    ]),
    ("required_buildings.js", ["VALDRIS REQUIRED BUILDINGS: town-hall milestones and army training"]),
    ("mixed_armies.js", ["VALDRIS MIXED ARMIES AND COMMANDER-LED FORMATIONS"]),
    ("world_events.js", ["VALDRIS RECURRING WORLD EVENTS, SANCTUARY PURPOSE AND 3D QUALITY"]),
    ("cartoon_pass.js", ["VALDRIS CARTOON FANTASY ART PASS — retain original GLB maps and rigs"]),
    ("tech_tree.js", ["VALDRIS TECHNOLOGY TREE — five permanent unit upgrade levels"]),
    ("commander_3d.js", ["VALDRIS COMMANDER 3D PREVIEW"]),
]
EXPECTED_MARKERS = {name for _, names in MODULE_FILES for name in names}
MARKER_RE = re.compile(r"/\*\s*(VALDRIS [^*]+?)\s*\*/")
SCRIPT_RE = re.compile(r"<script\b([^>]*)>([\s\S]*?)</script>", re.I)
CORE_ANCHOR = "const ou=["
PREVIEW_ANCHOR = "const mounted=new WeakSet();"
COMMANDER_MODELS = (
    'const cmdModels={aldric:"hero_paladin",sylvara:"unit_archer",valkor:"hero_paladin",'
    'seraia:"hero_morwenna",gromm:"hero_malakor"};'
)
COMMANDER_TINTS = (
    'const cmdTints={aldric:0xe6c47b,sylvara:0x58bd8a,valkor:0x65bce0,'
    'seraia:0xb77be8,gromm:0xb88b63};'
)

def get_module_script(html):
    matches = [m for m in SCRIPT_RE.finditer(html)
               if re.search(r'\btype=["\']module["\']', m.group(1), re.I)]
    if len(matches) != 1:
        raise SystemExit(f"Module script attendu: 1, trouvé: {len(matches)}")
    m = matches[0]
    return m.start(2), m.end(2), m.group(2)

def extract_commander_preview(app):
    pos = app.find(PREVIEW_ANCHOR)
    if pos < 0:
        raise SystemExit("Rendu 3D du commandant introuvable pendant la migration")
    start = app.rfind("(()=>{", 0, pos)
    end = app.find("})();", pos)
    if start < 0 or end < 0:
        raise SystemExit("Limites du rendu 3D du commandant introuvables")
    end += len("})();")
    preview = app[start:end]
    if "function mountCommanderPreview" not in preview:
        raise SystemExit("Le bloc de rendu commandant est incomplet")
    if COMMANDER_MODELS not in preview:
        preview = preview.replace(PREVIEW_ANCHOR,
                                  PREVIEW_ANCHOR + "\n " + COMMANDER_MODELS + "\n " + COMMANDER_TINTS, 1)
    return app[:start] + app[end:], "/* VALDRIS COMMANDER 3D PREVIEW */\n" + preview + "\n"

def migrate_sources(html):
    _, _, app = get_module_script(html)
    clean_app, commander = extract_commander_preview(app)
    core_start = clean_app.find(CORE_ANCHOR)
    if core_start < 0:
        raise SystemExit("Début du cœur du jeu introuvable")
    markers = list(MARKER_RE.finditer(clean_app))
    if not markers:
        raise SystemExit("Aucun marqueur de module VALDRIS trouvé")
    sections = {}
    counts = Counter()
    for i, marker in enumerate(markers):
        name = marker.group(1).strip()
        counts[name] += 1
        end = markers[i + 1].start() if i + 1 < len(markers) else len(clean_app)
        sections[name] = clean_app[marker.start():end]
    source_markers = EXPECTED_MARKERS - {"VALDRIS COMMANDER 3D PREVIEW"}
    if set(counts) != source_markers:
        raise SystemExit("Marqueurs sources absents ou inconnus pendant la migration")
    SRC.mkdir(parents=True, exist_ok=True)
    MODULE_DIR.mkdir(parents=True, exist_ok=True)
    CORE_PATH.write_text(clean_app[core_start:markers[0].start()], encoding="utf-8")
    for filename, names in MODULE_FILES:
        if filename == "commander_3d.js":
            module_content = commander
        else:
            module_content = "".join(sections[name] for name in names)
        (MODULE_DIR / filename).write_text(module_content, encoding="utf-8")

def source_paths():
    return [CORE_PATH] + [MODULE_DIR / filename for filename, _ in MODULE_FILES]

def assemble(html):
    paths = source_paths()
    present = [p.exists() for p in paths]
    if not any(present):
        migrate_sources(html)
    elif not all(present):
        missing = [str(p.relative_to(ROOT)) for p, ok in zip(paths, present) if not ok]
        raise SystemExit("Sources partielles; migration interrompue: " + ", ".join(missing))
    _, _, app = get_module_script(html)
    core_start = app.find(CORE_ANCHOR)
    if core_start < 0:
        raise SystemExit("Préfixe Three.js / cœur du jeu introuvable")
    vendor_prefix = app[:core_start]
    core = CORE_PATH.read_text(encoding="utf-8")
    modules = [(MODULE_DIR / filename).read_text(encoding="utf-8")
               for filename, _ in MODULE_FILES]
    rebuilt = vendor_prefix + core + "".join(modules)
    counts = Counter(m.group(1).strip() for m in MARKER_RE.finditer(rebuilt))
    if set(counts) != EXPECTED_MARKERS or any(value != 1 for value in counts.values()):
        raise SystemExit("Chaque module VALDRIS doit apparaître exactement une fois")
    return rebuilt

def main():
    if not HTML_PATH.exists():
        raise SystemExit("chroniques_de_valdris_3d.html introuvable")
    original = HTML_PATH.read_text(encoding="utf-8")
    glb_matches = [m.group(2) for m in SCRIPT_RE.finditer(original)
                   if m.group(2).strip().startswith("window.__VALDRIS_GLB_B64__=")]
    if len(glb_matches) != 1:
        raise SystemExit("Bloc Base64 des modèles GLB absent ou dupliqué")
    glb_hash = hashlib.sha256(glb_matches[0].encode("utf-8")).hexdigest()
    start, end, _ = get_module_script(original)
    rebuilt = assemble(original)
    output = original[:start] + rebuilt + original[end:]
    glb_after = [m.group(2) for m in SCRIPT_RE.finditer(output)
                 if m.group(2).strip().startswith("window.__VALDRIS_GLB_B64__=")]
    if len(glb_after) != 1 or hashlib.sha256(glb_after[0].encode("utf-8")).hexdigest() != glb_hash:
        raise SystemExit("Le bloc GLB a été modifié pendant l'assemblage")
    if "--check" in sys.argv:
        if output != original:
            raise SystemExit("HTML non synchronisé avec les sources: exécuter python3 build_valdris.py")
        print("Assemblage vérifié; HTML déjà synchronisé.")
        return 0
    if output != original:
        HTML_PATH.write_text(output, encoding="utf-8")
    digest = hashlib.sha256(output.encode("utf-8")).hexdigest()
    print(f"Valdris assemblé: {len(MODULE_FILES)} fichiers gameplay; SHA-256 {digest}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
