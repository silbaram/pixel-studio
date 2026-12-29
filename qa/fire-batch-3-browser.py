"""The third bundle of the fire family, five fires, all confirmed, three of them also beside every version their effects already have: compare with the original, still and playing links, the same picture in the editor, work files, the way back, save, sheet, the fire and what is beside it as layers with a version each, and each chosen in every place. The big explosion is only there as separate layers, sixteen in its file."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, pair_file, two_ways, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "fire-batch-3"


def case(name, seed, first, frames, length, edition, label, layer, width, corner, close, stages, borders, source, search=None, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label, layer=layer, width=width, corner=corner, close=close, stages=stages, borders=borders, **{"fire": False, "layers": 1, "least": 60, **confirmed(source, layer[1:], search), **more})


def beside(base, called, *others, whole=None, label=None):
    """The same fire beside versions of other layers. Each of `others` is such a layer, its version and what the editor calls it.
    `whole` holds the two versions of the complete effect and `label` the name of the second."""
    parts = {"fire": (base["layer"], base["edition"], base["label"]), **{f"beside{i}": other for i, other in enumerate(others)}}
    made = {**base, "name": base["name"]+" · "+called, "pair": parts, "together": {"beside": [p for p in parts if p != "fire"]}, "pair_forms": ["none", "fire", "beside", "both"]}
    if not whole:
        return {**made, "kept": [version for _, version, _ in others]}
    return {**made, "whole": whole, "whole_label": label}


narrow, floor, soot = "좁은 흰 심", "밀려 깔리는 먼지", "기둥 위로 풀리는 그을음"
core, dust, lifted = ("-column", "slim-core", narrow), ("-sim-smoke", "skirting-dust", floor), ("-sim-smoke", "lifted-soot", soot)
both = ("-sim-smoke", "lifted-soot-dust", soot+"과 "+floor)
forked, trailing = ("-fire-puff", "forked-breath", "두 겹으로 갈라지는 불길"), ("-smoke-puff", "trailing-smoke", "불끝에서 풀리는 연기")
rolling, stacked = ("-plume", "rolling-fire", "한 덩이로 도는 불결"), ("-smoke", "stacked-smoke", "세 번 솟는 연기")
pillar = case("화염 기둥", 5, 64, [46, 64, 74], 150, "torn-column", "찢겨 무너지는 불기둥", "-pixels", 184, [92, 232], 448, [0, 12, 21, 30, 48, 63, 72, 81, 90, 120], [(0, 28), (24, 124), (21, 111), (2, 30), (1, 17)], "fire/flame-pillar", "flame pillar")
breath = case("화염 숨결", 6, 20, [8, 20, 32], 45, "licking-breath", "휘어 오르는 불끝", "-flame-tongue", 184, [32, 98], 576, [0, 6, 15, 24, 33, 42], [(1, 9), (0, 16)], "fire/fire-breath", "fire breath")
big = case("대폭발", 11, 12, [6, 12, 24], 216, "fanned-fire", "사방으로 뻗는 불길", "-fire", 360, [180, 262], 704, [0, 3, 6, 12, 18, 27, 45, 69, 129], [(12, 42), (18, 18), (3, 42), (4, 1), (2, 52), (8, 133), (1, 1)], "explosions/big-explosion", fire=True, layers=16, ways=True, heavy=True, links=23, plays=4)
torn = "찢겨 무너지는 불기둥"
effects = {
    "ring": case("불의 고리", 6, 28, [16, 28, 48], 117, "waving-ring", "높낮이가 이는 불의 고리", "-flame-tongue", 224, [112, 92], 864, [0, 9, 12, 15, 21, 30, 45, 60, 75, 99], [(0, 30), (0, 12), (14, 35)], "fire/fire-ring", "fire ring"),
    "pillar": pillar,
    "pillar-core": beside(pillar, "확정 흰 심", core, whole=("slim-core", "slim-core-torn"), label=narrow+"과 "+torn),
    "pillar-dust": beside(pillar, "확정 먼지", dust, whole=("skirting-dust", "skirting-dust-torn"), label=floor+"와 "+torn),
    "pillar-core-dust": beside(pillar, "확정 흰 심, 확정 먼지", core, dust, whole=("slim-core-dust", "slim-core-dust-torn"), label=narrow+", "+floor+"와 "+torn),
    "pillar-soot": beside(pillar, "확정 그을음", lifted, whole=("lifted-soot", "lifted-soot-torn"), label="풀리는 그을음과 "+torn),
    "pillar-soot-dust": beside(pillar, "확정 먼지와 그을음", both, whole=("lifted-soot-dust", "lifted-soot-dust-torn"), label="풀리는 그을음, "+floor+"와 "+torn),
    "pillar-core-soot": beside(pillar, "확정 흰 심, 확정 그을음", core, lifted, whole=("slim-core-soot", "slim-core-soot-torn"), label=narrow+", 풀리는 그을음과 "+torn),
    "pillar-core-soot-dust": beside(pillar, "확정 흰 심, 확정 먼지와 그을음", core, both, whole=("slim-core-soot-dust", "slim-core-soot-dust-torn"), label=narrow+", "+floor+", 풀리는 그을음과 "+torn),
    "breath": breath,
    "breath-forked": beside(breath, "확정 불길", forked, whole=("forked-breath", "forked-licking-breath"), label="두 겹으로 갈라지는 불길과 휘어 오르는 불끝"),
    "breath-smoke": beside(breath, "확정 연기", trailing, whole=("trailing-smoke", "licking-breath-smoke"), label="휘어 오르는 불끝과 풀리는 연기"),
    "breath-forked-smoke": beside(breath, "확정 불길, 확정 연기", forked, trailing, whole=("forked-breath-smoke", "forked-licking-breath-smoke"), label="두 겹으로 갈라지는 불길, 휘어 오르는 불끝과 풀리는 연기"),
    "fireball": case("파이어볼", 5, 13, [6, 13, 28], 36, "streaming-tail", "뒤로 풀리는 불꼬리", "-tail", 144, [104, 42], 352, [0, 6, 12, 18, 24, 33], [(49, 9), (55, 23), (0, 2), (5, 3)], "fire/fireball", "fireball", effect="pixelfx-fireball", fire=True),
    "big": big,
    "big-plume": beside(big, "확정 불결", rolling),
    "big-smoke": beside(big, "확정 연기", stacked),
    "big-plume-smoke": beside(big, "확정 불결, 확정 연기", rolling, stacked),
}


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # FIRE_BATCH=ring,fireball checks two effects, so all of them can run beside each other.
    wanted = os.getenv("FIRE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        if "ways" in case:
            two_ways(browser, base, tool, key, case)
        # The layer is the same whatever is beside it, so its file is looked at once.
        for kind, form in [("whole", "candidate"), *([] if "pair" in case else [("smoke", "candidate")]), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        for form in case.get("pair_forms", []):
            pair_file(browser, base, target, tool, key, case, form)
        print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet"+(", the fire and what is beside it with a version each" if "pair" in case else ""))
        # Those of the big explosion are the same layer with others beside it.
        if not key.startswith("big-"):
            chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
