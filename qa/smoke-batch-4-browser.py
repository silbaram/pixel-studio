"""The fourth bundle of the smoke family, the smoke of five shots and flights, four of them confirmed and that of the gun that fires on and on under review: compare with the original, the scenes that reach the farthest, still and playing links, the same picture in the editor, work files, the way back, saving, sheets, playback at full speed, and each confirmed one chosen in every place."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "smoke-batch-4"


def case(name, seed, first, frames, length, edition, label, width, corner, close, stages, borders, source=None, search=None, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label if source else label+" · 검토 중", width=width, corner=corner, close=close, stages=stages, borders=borders, layers=1, layer="-cloud", air=True, **(confirmed(source, "cloud", search) if source else {}), **more)


effects = {
    "shotgun": case("넓은 발사광", 5, 16, [9, 24, 39], 96, "rolling-blast", "밀려 구르는 포연", 232, [116, 82], 640, [0, 3, 6, 15, 27, 42, 60, 84], [(151, 33), (192, 42), (4, 3)], "projectiles/muzzle-shotgun", "shotgun blast"),
    "pistol": case("짧은 발사광", 3, 14, [6, 15, 24], 54, "hooked-wisp", "갈고리로 말리는 연기", 104, [52, 66], 416, [0, 3, 6, 12, 18, 27, 36, 45], [(156, 22), (568, 22), (50, 12)], "projectiles/muzzle-pistol", "pistol shot", least=40),
    "missile": case("유도 비행", 8, 46, [18, 45, 60], 114, "hanging-trail", "궤적에 걸린 연기", 320, [160, 120], 640, [0, 9, 18, 30, 36, 48, 66, 90], [(32, 76), (35, 52), (8, 0)], "projectiles/homing-missile", "homing missile"),
    "flare": case("신호 섬광", 2, 60, [24, 60, 90], 150, "lit-plume", "불빛을 머금은 연기", 152, [76, 226], 608, [0, 9, 24, 27, 45, 75, 108, 132], [(2, 28), (2, 96), (17, 0)], "projectiles/flare", "signal flare", least=150),
    "smg": case("연속 발사광", 6, 12, [3, 12, 21], 30, "drifting-haze", "이어지는 연무", 112, [56, 66], 448, [0, 3, 6, 9, 15, 21, 27], [(3, 7), (86, 14), (5, 4), (12, 7)], least=100),
}
with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # SMOKE_BATCH=pistol,smg checks two effects, so all of them can run beside each other.
    wanted = os.getenv("SMOKE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        for kind, form in [("whole", "candidate"), ("smoke", "candidate"), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        print("PASS", case["name"], "3 work files: same picture as the comparison, the way back, reload, save, sheet")
        if "part" in case:
            chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
