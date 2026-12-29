"""The fifth bundle of the smoke family, all confirmed, the smoke of seven effects that keep giving it off, and the soot over the flame pillar, six of them also with another version beside it: compare with what was there, the scenes that reach the farthest, still and playing links, the same picture in the editor, work files, the way back, saving, sheets, the smoke and the other version as two layers, and each chosen in every place."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, pair_file, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "smoke-batch-5"


def case(name, seed, first, frames, length, edition, label, layer, width, corner, close, stages, borders, source, search=None, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label, layer=layer, width=width, corner=corner, close=close, stages=stages, borders=borders, **{"layers": 1, "air": True, "least": 60, **confirmed(source, layer[1:], search), **more})


def over(base, name, versions, called, other=None, **more):
    """The same smoke in a complete effect with another version in it. `other` is the layer of that one, the version and what the editor calls it."""
    made = {**base, "name": base["name"]+" · "+name, "whole": versions, "whole_label": called, **more}
    return {**made, "shown": "smoke", "pair": {"fire": other, "smoke": (made["layer"], made["edition"], made["label"])}} if other else made


# Some threads hang lower than the discs did. None comes down to the floor, which the tests look at in every frame.
narrow, dust = "좁은 흰 심", "밀려 깔리는 먼지"
forked, whirling = "두 겹으로 갈라지는 불길", "감겨 도는 불길"
breath = case("화염 숨결", 6, 24, [6, 24, 38], 45, "trailing-smoke", "불끝에서 풀리는 연기", "-smoke-puff", 192, [34, 100], 624, [0, 6, 15, 24, 33, 42], [(1, 9), (1, 0), (43, 18), (5, 30)], "fire/fire-breath", "fire breath")
jet = case("화염 분사", 3, 12, [14, 28, 42], 48, "curled-smoke", "되말리는 매연", "-smoke-puff", 208, [40, 72], 560, [0, 9, 18, 27, 36, 45], [(9, 17), (1, 1), (29, 29), (18, 36)], "fire/flamethrower", "flamethrower")
tornado = case("화염 회오리", 4, 24, [10, 24, 43], 60, "wound-smoke", "감겨 풀리는 연기", "-smoke-puff", 152, [76, 142], 384, [0, 9, 18, 27, 39, 51, 57], [(2, 33), (1, 5), (16, 0)], "fire/fire-tornado", "fire tornado", clear=60)
soot = case("화염 기둥", 5, 54, [38, 62, 90], 150, "lifted-soot", "기둥 위로 풀리는 그을음", "-sim-smoke", 184, [92, 236], 512, [0, 21, 36, 54, 72, 90, 108], [(21, 109), (1, 29), (1, 17), (26, 123)], "fire/flame-pillar", "flame pillar", clear=12, upper=12)
summon = case("소환 등장", 9, 40, [34, 48, 70], 138, "ringed-smoke", "마법진 둘레로 번지는 연기", "-sim-smoke", 192, [96, 104], 672, [0, 15, 33, 42, 54, 66, 87, 114], [(10, 49), (4, 89), (14, 15), (35, 45)], "spawn/summon-rise", "summon rise", links=28, plays=6, ends=[124, 125])
with_dust = "기둥 위로 풀리는 그을음과 밀려 깔리는 먼지"
dusty = dict(edition="lifted-soot-dust", label=with_dust, before="skirting-dust")
effects = {
    "breath": breath,
    "breath-fire": over(breath, "확정 불", ("forked-breath", "forked-breath-smoke"), forked+"과 풀리는 연기", ("-fire-puff", "forked-breath", forked)),
    "jet": jet,
    "jet-tongues": over(jet, "확정 불끝", ("varied-tongues", "varied-tongues-smoke"), "크고 작은 불끝과 되말리는 매연", ("-flame-tongue", "varied-tongues", "크고 작은 불끝")),
    "tornado": tornado,
    "tornado-fire": over(tornado, "확정 불", ("whirling-fire", "whirling-fire-smoke"), whirling+"과 풀리는 연기", ("-pixels", "whirling-fire", whirling)),
    "summon": summon,
    # The same drawing before its end was mended, which no list offers, against what it is now.
    "summon-first": over(summon, "1차와 끝 비교", ("ringed-smoke-first", "ringed-smoke"), "마법진 둘레로 번지는 연기", first=118, frames=[118, 121, 124], before="ringed-smoke-first",
                         stages=[96, 108, 111, 114, 117, 120, 123, 126], plain="summon", old_label="마법진 둘레로 번지는 연기 · 1차 · 검토 중", unlisted=True, links=20, plays=3),
    "portal": case("소환문", 6, 40, [30, 46, 62], 114, "portal-breath", "문이 뱉는 연기", "-sim-smoke", 220, [110, 116], 704, [0, 15, 30, 42, 57, 69, 87], [(20, 48), (1, 33), (14, 24), (1, 5)], "spawn/spawn-portal", "spawn portal"),
    "dissolve": case("연소 소멸", 16, 50, [30, 42, 62], 108, "ember-smoke", "타며 풀리는 연기", "-sim-smoke", 112, [56, 108], 288, [0, 15, 30, 42, 54, 66, 87], [(14, 97), (1, 13), (10, 12)], "spawn/dissolve-burn", layers=11, clear=2),
    "emp": case("전자기 파동", 33, 30, [26, 36, 66], 96, "dying-charge", "꺼진 장치의 연기", "-sim-smoke", 164, [82, 98], 224, [0, 15, 24, 36, 51, 63, 75], [(8, 24), (8, 48), (1, 13)], "scifi/emp-blast", "emp blast", least=30),
    "soot": soot,
    "soot-dust": over(soot, "확정 먼지", ("skirting-dust", "lifted-soot-dust"), with_dust, **dusty),
    "soot-core": over(soot, "확정 흰 심", ("slim-core", "slim-core-soot"), "좁은 흰 심과 기둥 위로 풀리는 그을음", ("-column", "slim-core", narrow)),
    "soot-core-dust": over(soot, "확정 흰 심과 먼지", ("slim-core-dust", "slim-core-soot-dust"), "좁은 흰 심, 밀려 깔리는 먼지와 풀리는 그을음", ("-column", "slim-core", narrow), **dusty),
}
with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # SMOKE_BATCH=breath,jet checks two effects, so all of them can run beside each other.
    wanted = os.getenv("SMOKE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        # The layer is the same with another version beside it, so its file is looked at once.
        for kind, form in [("whole", "candidate"), *([] if "whole" in case and "before" not in case else [("smoke", "candidate")]), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        for form in ["fire", "smoke", "both"] if "pair" in case else []:
            pair_file(browser, base, target, tool, key, case, form)
        print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet"+(", two layers with a version each" if "pair" in case else ""))
        # The one with its first end is the same version again.
        if key != "summon-first":
            chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
