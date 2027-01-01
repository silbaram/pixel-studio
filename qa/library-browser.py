"""Run the library checks in order, or set LIBRARY to comma-separated names.
Use LIBRARY_SHOTS to keep screenshots in a separate directory.
"""
import os
from tempfile import TemporaryDirectory

from browser_tools import chromium, studio_server
from library_checks.common import faults
from library_checks.catalog import addresses, effects, cards, shapes, alike, favorites, links
from library_checks.lighting import lights, rays, beam, comet, flash
from library_checks.elements import water, volt, ice, burn, pearl
from library_checks.symbols import drift, loot, glyph, tar
from library_checks.impacts import blade, moves, blow, rock, chip, ring
from library_checks.atmosphere import dust, fume, billow, scorch, cloud
from library_checks.trails import flung, trace
from library_checks.particles import puffs, room, row
from library_checks.editing import solo, replace, time, flight, switch, export, skill


PARTS = {f.__name__: f for f in (
    addresses, effects, cards, shapes, lights, rays, water, volt, ice, drift, loot, glyph,
    beam, blade, moves, blow, dust, fume, burn, rock, chip, puffs, room, row, comet, pearl,
    flung, scorch, cloud, flash, trace, tar, ring, billow, alike, favorites, solo, replace,
    time, flight, switch, export, links, skill,
)}


if __name__ == "__main__":
    chosen = [n for n in os.getenv("LIBRARY", "").split(",") if n] or list(PARTS)
    with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as folder:
        for name in chosen:
            PARTS[name](browser, base, folder)
            assert not faults, faults
    print("PASS library:", ", ".join(chosen))
