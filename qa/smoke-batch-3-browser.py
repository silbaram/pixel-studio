"""The third bundle of the smoke family, the smoke of five explosions whose versions are confirmed: compare with the original, still and playing links, the same picture in the editor, work files, the way back, saving, sheets, playback at full speed, and each chosen in every place. Two of the five are only there as separate layers."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, two_ways, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "smoke-batch-3"


def case(name, seed, first, frames, length, edition, label, width, corner, stages, source, search=None, layer="sim-smoke", layers=1, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label, width=width, corner=corner, stages=stages, close=640, layers=layers, layer="-"+layer, cloud=True, **confirmed(source, layer, search), **more)


effects = {
    "grenade": case("소형 폭발", 6, 64, [60, 72, 84], 126, "burst-smoke", "터지고 말리는 연기", 286, [148, 144], [0, 30, 48, 51, 57, 72, 90, 111], "explosions/grenade", "grenade"),
    "nuke": case("대형 구름 폭발", 5, 24, [15, 36, 54], 270, "base-surge", "바닥을 훑는 폭풍 먼지", 400, [200, 284], [0, 3, 9, 24, 48, 75, 150, 240], "explosions/nuke", layers=13, heavy=True),
    "meteor": case("운석 낙하", 9, 40, [27, 42, 57], 150, "falling-smoke", "꼬리에서 이어지는 연기", 276, [156, 206], [0, 12, 21, 27, 42, 60, 84, 120], "fire/meteor", "meteor"),
    "big": case("대폭발", 11, 30, [15, 33, 60], 216, "stacked-smoke", "세 번 솟는 연기", 360, [180, 260], [0, 6, 15, 33, 60, 90], "explosions/big-explosion", layer="smoke", layers=16, ways=True, heavy=True),
    "barrel": case("폭발 통", 8, 42, [33, 48, 63], 156, "oily-smoke", "기름 먹은 검은 연기", 300, [150, 204], [0, 15, 27, 33, 48, 66, 90, 120], "explosions/barrel-explosion", "barrel explosion"),
}
with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # SMOKE_BATCH=nuke,big checks two effects, so all of them can run beside each other.
    wanted = os.getenv("SMOKE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        if "ways" in case:
            two_ways(browser, base, tool, key, case)
        for kind, form in [("whole", "candidate"), ("smoke", "candidate"), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        print("PASS", case["name"], "3 work files: same picture as the comparison, the way back, reload, save, sheet")
        chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
