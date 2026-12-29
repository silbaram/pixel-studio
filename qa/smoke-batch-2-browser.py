"""The second bundle of the smoke family, the ground dust of seven effects whose versions are confirmed: compare with the original, still and playing links, the scenes that reach the farthest, the same picture in the editor, work files, the way back, saving, sheets, playback at full speed, and each chosen in every place."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "smoke-batch-2"


def case(name, seed, first, frames, length, edition, label, width, corner, stages, part, search, close=640, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label, width=width, corner=corner, stages=stages, close=close, layers=1, **confirmed(*part.split("#"), search), **more)


effects = {
    "quake": case("지진", 12, 34, [12, 27, 39], 93, "rift-dust", "갈라진 틈의 먼지", 288, [144, 72], [0, 6, 12, 24, 39, 54, 72], "nature/quake#sim-smoke", "quake", borders=[(203, 50), (340, 65), (945, 35)]),
    "spike": case("대지 가시", 5, 20, [15, 24, 39], 102, "breach-dust", "뚫고 나온 흙먼지", 276, [138, 128], [0, 6, 12, 18, 24, 33, 48, 75], "nature/earth-spike#sim-smoke", "earth spike", least=100, borders=[(0, 25), (11, 40)]),
    "thorns": case("가시 지대", 8, 20, [18, 24, 33], 72, "trail-dust", "가시마다 이는 흙먼지", 232, [46, 76], [0, 6, 12, 18, 24, 33, 48, 66], "nature/thorns#sim-smoke", "thorns", least=150, borders=[(654, 37), (301, 33), (913, 36)]),
    "sweep": case("하단 휩쓸기", 10, 12, [9, 15, 24], 45, "wake-dust", "쓸려 가는 먼지", 208, [98, 62], [0, 3, 6, 12, 18, 24, 33, 42], "melee/spear-sweep#sim-smoke", "spear sweep", borders=[(753, 33), (657, 39)]),
    "slam": case("지면 강타", 5, 26, [12, 30, 48], 96, "rolling-front", "달려 나가는 먼지", 288, [144, 164], [0, 3, 6, 12, 27, 42, 60, 87], "impacts/ground-slam#sim-smoke", "ground slam", borders=[(947, 85), (640, 20), (102, 20), (80, 84)]),
    "strike": case("낙뢰", 5, 45, [33, 39, 45], 90, "scorch-haze", "그을린 자리의 잔연", 256, [128, 262], [0, 15, 24, 27, 33, 45, 60, 75], "lightning/lightning-strike#smoke", "lightning strike", close=320, rises=True, least=25, borders=[(214, 26), (422, 26)], fits="14"),
    "landing": case("무거운 착지", 14, 8, [6, 9, 15], 48, "stamped-dust", "발밑에서 밀려난 먼지", 176, [88, 36], [0, 3, 6, 9, 15, 21, 30, 42], "impacts/heavy-landing#sim-dust", "heavy landing", close=512, least=150, borders=[(324, 25), (20, 24)]),
}
with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # SMOKE_BATCH=quake,slam checks two effects, so all of them can run beside each other.
    wanted = os.getenv("SMOKE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        for kind, form in [("whole", "candidate"), ("smoke", "candidate"), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        print("PASS", case["name"], "3 work files: same picture as the comparison, the way back, reload, save, sheet")
        chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
