"""Share qa/browser_tools.py with checks also launched directly by file path."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
try:
    from browser_tools import chromium, studio_server
finally:
    sys.path.pop(0)

__all__ = ["chromium", "studio_server"]
