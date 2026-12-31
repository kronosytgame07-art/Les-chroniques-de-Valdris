#!/usr/bin/env python3
"""Deterministic, idempotent assembler for the standalone Valdris HTML game."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
HTML_PATH = ROOT / "chroniques_de_valdris_3d.html"
CORE_PATH = ROOT / "src" / "valdris-core.js"
RUNTIME_PATH = ROOT / "src" / "valdris-runtime.js"
MODULE_RE = re.compile(r'(<script\b[^>]*type=["\']module["\'][^>]*>)([\s\S]*?)(</script>)', re.I)
MARKER_RE = re.compile(r'/\*\s*(VALDRIS[^*]+?)\s*\*/')
REQUIRED = {
    "VALDRIS LANDSCAPE-ONLY ORIENTATION GATE",
    "VALDRIS COMMANDER 3D PREVIEW",
    "VALDRIS CITY PROGRESSION",
    "VALDRIS ECONOMY & REAL-TIME BUILD QUEUE",
    "VALDRIS REQUIRED BUILDINGS: town-hall milestones and army training",
    "VALDRIS MIXED ARMIES AND COMMANDER-LED FORMATIONS",
    "VALDRIS RECURRING WORLD EVENTS, SANCTUARY PURPOSE AND 3D QUALITY",
    "VALDRIS CARTOON FANTASY ART PASS — retain original GLB maps and rigs",
    "VALDRIS TECHNOLOGY TREE — five permanent unit upgrade levels",
}

def marker_counts(source):
    counts = {}
    for match in MARKER_RE.finditer(source):
        name = match.group(1).strip()
        counts[name] = counts.get(name, 0) + 1
    return counts

def main():
    html = HTML_PATH.read_text(encoding="utf-8")
    core = CORE_PATH.read_text(encoding="utf-8")
    runtime = RUNTIME_PATH.read_text(encoding="utf-8")
    counts = marker_counts(runtime)
    if set(counts) != REQUIRED or any(value != 1 for value in counts.values()):
        raise SystemExit("Runtime source invalide : chaque module VALDRIS doit être présent une seule fois.")

    match = MODULE_RE.search(html)
    if not match:
        raise SystemExit("Balise script type=module introuvable.")
    current = match.group(2)
    marker = "/* VALDRIS LANDSCAPE-ONLY ORIENTATION GATE */"
    start = current.find(marker)
    if start < 0:
        raise SystemExit("Point d'assemblage runtime introuvable dans le HTML.")

    core_marker = "/* CORE SOURCE BEGIN */"
    core_start = current.find(core_marker)
    if core_start < 0:
        core_start = current.find("const ou=[")
    if core_start < 0 or core_start >= start:
        raise SystemExit("Point de départ du cœur de jeu introuvable.")
    three_bundle = current[:core_start]
    if not core.startswith(core_marker) or "const ou=[" not in core:
        raise SystemExit("Source du cœur de jeu invalide.")
    runtime_start = runtime.find(marker)
    assembled = three_bundle + core + runtime[runtime_start:]
    result = html[:match.start(2)] + assembled + html[match.end(2):]

    output_counts = marker_counts(assembled)
    if set(output_counts) != REQUIRED or any(value != 1 for value in output_counts.values()):
        raise SystemExit("Assemblage invalide : marqueurs absents ou dupliqués.")
    if result != html:
        HTML_PATH.write_text(result, encoding="utf-8", newline="")
    print("Valdris HTML assemblé de façon déterministe.")

if __name__ == "__main__":
    main()
