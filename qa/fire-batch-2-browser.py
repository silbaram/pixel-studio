"""The second bundle of the fire family, three fires and two smokes inside another layer, all confirmed, the fires also over a smoke that has a version of its own: compare with the original, still and playing links, the same picture in the editor, work files, the way back, save, sheet, the fire and the smoke as two layers with a version each, and each chosen in every place. The big explosion is only there as separate layers, sixteen in its file."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, pair_file, two_ways, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "fire-batch-2"


def case(name, seed, first, frames, length, edition, label, layer, width, corner, close, stages, borders, source, search=None, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label, layer=layer, width=width, corner=corner, close=close, stages=stages, borders=borders, **{"fire": False, "layers": 1, "least": 60, **confirmed(source, layer[1:], search), **more})


def over(base, smoke, **more):
    """The same fire over a smoke with a version of its own. `smoke` is that layer, its version and what the editor calls it."""
    return {**base, "name": base["name"]+" · 확정 연기", "pair": {"fire": (base["layer"], base["edition"], base["label"]), "smoke": smoke}, "pair_forms": ["none", "fire", "smoke", "both"], **more}


burst, oily, stacked = "터지고 말리는 연기", "기름 먹은 검은 연기", "세 번 솟는 연기"
grenade = case("소형 폭발", 6, 53, [53, 57, 63], 126, "spitting-fire", "짧게 튀는 불길", "-solid", 288, [148, 152], 608, [0, 30, 48, 51, 54, 57, 63, 72, 90], [(7, 4), (66, 56), (70, 55), (1, 49), (314, 54)], "explosions/grenade", "grenade")
barrel = case("폭발 통", 8, 30, [30, 36, 45], 156, "drum-fire", "통에서 솟는 불기둥", "-solid", 300, [150, 204], 608, [0, 15, 24, 27, 30, 36, 45, 60, 90], [(26, 68), (23, 119), (43, 64), (1, 25)], "explosions/barrel-explosion", "barrel explosion")
big = case("대폭발", 11, 28, [15, 28, 44], 216, "rolling-fire", "한 덩이로 도는 불결", "-plume", 360, [180, 262], 704, [0, 6, 15, 27, 45, 69, 96, 129], [(2, 56), (8, 134), (18, 46), (1, 1)], "explosions/big-explosion",
           fire=True, measure="color", layers=16, ways=True, heavy=True, links=23, plays=4)
effects = {
    "grenade": grenade,
    "grenade-smoke": over(grenade, ("-sim-smoke", "burst-smoke", burst), whole=("burst-smoke", "spitting-fire-smoke"), whole_label="짧게 튀는 불길과 말리는 연기"),
    "barrel": barrel,
    "barrel-smoke": over(barrel, ("-sim-smoke", "oily-smoke", oily), whole=("oily-smoke", "drum-fire-smoke"), whole_label="통에서 솟는 불기둥과 검은 연기"),
    "big": big,
    "big-smoke": over(big, ("-smoke", "stacked-smoke", stacked), kept=["stacked-smoke"]),
    "jetpack": case("추진 불꽃", 30, 24, [10, 24, 48], 60, "driven-smoke", "아래로 밀려 퍼지는 연기", "-solid", 144, [72, 60], 352, [0, 9, 18, 27, 39, 51, 57], [(150, 5), (0, 9), (101, 36), (28, 28)], "scifi/jetpack", "jetpack", measure="round"),
    "shadow": case("그림자 불꽃", 12, 36, [12, 36, 60], 72, "violet-wisps", "감겨 오르는 보랏빛 연기", "-solid", 144, [72, 112], 384, [0, 12, 24, 36, 48, 60, 69], [(41, 36), (63, 23), (7, 40), (41, 1)], "shadow/shadow-flames", "shadow flames", measure="round"),
}


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # FIRE_BATCH=jetpack,shadow checks two effects, so all of them can run beside each other.
    wanted = os.getenv("FIRE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        if "ways" in case:
            two_ways(browser, base, tool, key, case)
        # The layer is the same with a new smoke beside it, so its file is looked at once.
        for kind, form in [("whole", "candidate"), *([] if "pair" in case else [("smoke", "candidate")]), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        for form in case.get("pair_forms", []):
            pair_file(browser, base, target, tool, key, case, form)
        print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet"+(", the fire and the smoke with a version each" if "pair" in case else ""))
        # That of the big explosion is the same layer with a smoke beside it.
        if key != "big-smoke":
            chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
