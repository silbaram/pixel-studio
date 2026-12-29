"""The first bundle of the fire family, five effects, all confirmed, three of them also over a smoke that has a version of its own: compare with the original, still and playing links, the same picture in the editor, work files, the way back, save, sheet, the fire and the smoke as two layers with a version each, and each chosen in every place."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, pair_file, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "fire-batch"


def case(name, seed, first, frames, length, edition, label, layer, lit, width, corner, close, stages, borders, source, search, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label, layer=layer, fire=lit, width=width, corner=corner, close=close, stages=stages,
                borders=borders, layers=1, least=60, **confirmed(source, layer[1:], search), **more)


def over(base, name, versions, label, smoke, **more):
    """The same fire over a smoke with a version of its own. `smoke` is that layer, its version and what the editor calls it."""
    return {**base, "name": base["name"]+" · "+name, "whole": versions, "whole_label": label, "pair": {"fire": (base["layer"], base["edition"], base["label"]), "smoke": smoke}, **more}


curled = ["말려 오르는 연기", "말려 오르는 연기 4차"]
blast = case("지면 폭발", 7, 12, [6, 12, 21], 162, "torn-fire", "찢겨 오르는 불길", "-sim-fire", True, 256, [128, 200], 640, [0, 3, 9, 15, 24, 36, 60, 120], [(54, 30), (3, 33), (44, 9), (85, 48), (56, 72)], "explosions/small-explosion", "explosion", effect="pixelfx-small-explosion")
missile = case("유도탄", 8, 42, [39, 45, 54], 114, "flung-fire", "한쪽으로 튀는 불꽃", "-sim-fire", True, 320, [160, 124], 416, [0, 18, 33, 36, 42, 51, 66, 90], [(59, 42), (89, 60), (3, 45), (41, 96)], "projectiles/homing-missile", "homing missile")
meteor = case("운석", 9, 32, [15, 27, 36], 150, "streaming-fire", "꼬리를 끄는 불덩이", "-pixels", False, 272, [156, 200], 704, [0, 9, 18, 21, 30, 42, 78, 126], [(13, 3), (68, 3), (1, 33), (15, 19), (27, 72)], "fire/meteor", "meteor")
effects = {
    "blast": blast,
    "blast-1": over(blast, "연기 1차", ("curling-smoke", "torn-fire-curling"), "찢겨 오르는 불길과 말려 오르는 연기", ("-sim-smoke", "curling-smoke", curled[0])),
    "blast-4": over(blast, "연기 4차", ("curling-smoke-4", "torn-fire-curling-4"), "찢겨 오르는 불길과 말려 오르는 연기 4차", ("-sim-smoke", "curling-smoke-4", curled[1])),
    "missile": missile,
    "missile-trail": over(missile, "확정 연기", ("hanging-trail", "flung-fire-trail"), "한쪽으로 튀는 불꽃과 궤적에 걸린 연기", ("-cloud", "hanging-trail", "궤적에 걸린 연기")),
    "meteor": meteor,
    "meteor-smoke": over(meteor, "확정 연기", ("falling-smoke", "streaming-fire-smoke"), "꼬리를 끄는 불덩이와 꼬리에서 이어지는 연기", ("-sim-smoke", "falling-smoke", "꼬리에서 이어지는 연기")),
    "breath": case("화염 숨결", 6, 24, [6, 24, 39], 45, "forked-breath", "두 겹으로 갈라지는 불길", "-fire-puff", True, 180, [30, 96], 608, [0, 6, 15, 24, 33, 42], [(3, 18), (43, 18), (5, 30), (1, 12)], "fire/fire-breath", "fire breath"),
    "tornado": case("화염 회오리", 4, 24, [9, 24, 45], 60, "whirling-fire", "감겨 도는 불길", "-pixels", False, 144, [72, 138], 288, [0, 9, 18, 27, 39, 51, 57], [(24, 54), (2, 12), (1, 6), (53, 36)], "fire/fire-tornado", "fire tornado"),
}


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # FIRE_BATCH=breath,tornado checks two effects, so all of them can run beside each other.
    wanted = os.getenv("FIRE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        # The layer is the same in all three of an effect, so its file is looked at once.
        for kind, form in [("whole", "candidate"), *([] if "whole" in case else [("smoke", "candidate")]), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        for form in ["fire", "smoke", "both"] if "pair" in case else []:
            pair_file(browser, base, target, tool, key, case, form)
        print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet"+(", two layers with a version each" if "pair" in case else ""))
        chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
