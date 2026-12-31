"""Compatibility entry point; all assembly logic lives in build_valdris.py."""
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parents[2]
runpy.run_path(str(ROOT / "build_valdris.py"), run_name="__main__")
