"""The sixth and the seventh bundle of the smoke family, the vapour of five effects and the falling dust of two, all confirmed but the first haze of the firework, three of them also with the confirmed version of another layer beside it: compare with what was there, the scenes that reach the farthest, still and playing links, the same picture in the editor, work files, the way back, saving, sheets, the smoke and the confirmed version as two layers, and each chosen in every place."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, pair_file, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "smoke-batch-6"


def case(name, seed, first, frames, length, edition, label, layer, width, corner, close, stages, borders, source=None, search=None, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label if source else label+" · 검토 중", layer=layer, width=width, corner=corner, close=close, stages=stages, borders=borders,
                **{"layers": 1, "air": True, "least": 60, **(confirmed(source, layer[1:], search) if source else {}), **more})


def over(base, name, versions, called, other=None, **more):
    """The same smoke in a complete effect with another version in it. `other` is the layer of that one, the version and what the editor calls it, if it is not the smoke itself."""
    made = {**base, "name": base["name"]+" · "+name, "whole": versions, "whole_label": called, **more}
    return {**made, "shown": "smoke", "pair": {"fire": other, "smoke": (made["layer"], made["edition"], made["label"])}} if other else made


# The dust of the thorns coming out is gone when that of their going starts. The narrow glow of the snowflake is another one before the 13th frame only.
frost = case("서리 파동", 4, 24, [9, 24, 40, 84], 102, "creeping-frost", "바닥을 기는 냉기", "-sim-vapour", 276, [138, 104], 1056, [0, 9, 15, 24, 39, 57, 84, 99], [(18, 37), (1, 13), (13, 37)], "ice/frost-nova", "frost nova", haze=True)
dirt = case("흙 폭발", 3, 26, [18, 26, 34], 108, "landing-dust", "떨어진 자리마다 이는 흙먼지", "-sim-dust", 260, [130, 204], 1024, [0, 9, 15, 21, 27, 33, 42, 90], [(1, 25), (32, 77), (6, 29), (1, 1)], "explosions/dirt-explosion", "dirt explosion")
sunken = case("가시 지대", 8, 50, [50, 54, 60], 72, "sunken-dust", "가라앉는 흙먼지", "-sim-dust", 232, [44, 66], 688, [0, 18, 42, 45, 48, 54, 60, 69], [(19, 37), (6, 17), (1, 29), (2, 13)], "nature/thorns", "thorns")
burst = case("불꽃놀이", 9, 36, [14, 36, 60], 108, "petal-haze", "꽃잎처럼 번지는 연무", "-sim-vapour", 208, [104, 104], 352, [0, 6, 15, 24, 36, 51, 69, 90], [(37, 65), (1, 13), (8, 69)], clear=-80, offered=["꽃잎처럼 번지는 연무 2차"], listed=["꽃잎처럼 번지는 연무 2차"])
again = dict(confirmed("explosions/firework-burst", "sim-vapour", "firework burst"), edition="petal-haze-2", label="꽃잎처럼 번지는 연무 2차", first=40, frames=[14, 40, 60])
effects = {
    "frost": frost,
    "frost-glow": over(frost, "확정 발광", ("narrow-glow", "narrow-glow-frost"), "좁은 발광과 바닥을 기는 냉기", ("-snowflake", "narrow-glow", "좁은 발광")),
    # The way up of the burst is below where it stands, in the air. The thread there is denser than the discs were.
    # The three without a complete effect are files with all of their layers.
    "shatter": case("빙결 파열", 14, 50, [43, 50, 62], 99, "broken-chill", "깨지며 빠지는 냉기", "-sim-vapour", 168, [88, 88], 544, [0, 21, 42, 45, 51, 60, 72, 87], [(27, 65), (0, 43), (2, 73)], "spawn/shatter-death", layers=9, haze=True),
    "burst": burst,
    # The haze drawn a second time, against the original and against the first drawing. Where it bursts the two are still alike.
    "burst-2": {**burst, "name": "불꽃놀이 · 2차", **again},
    "burst-first": over({**burst, **again}, "1차와 2차", ("petal-haze", "petal-haze-2"), "꽃잎처럼 번지는 연무 2차", frames=[20, 40, 60], before="petal-haze", plain="burst", old_label="꽃잎처럼 번지는 연무 · 검토 중", unlisted=True),
    "rocket": case("야자수 불꽃놀이", 12, 48, [14, 48, 66], 114, "hung-haze", "하늘에 걸린 연무", "-sim-vapour", 284, [142, 284], 288, [0, 6, 15, 30, 36, 48, 66, 90], [(15, 101), (2, 53), (12, 93), (9, 9)], "explosions/firework-rocket", layers=10),
    "warp": case("전송 등장", 3, 16, [12, 16, 26], 90, "parted-mist", "좌우로 갈라지는 냉기", "-sim-vapour", 224, [112, 152], 640, [0, 3, 6, 12, 15, 21, 33, 54], [(0, 11), (1, 13)], "scifi/warp-in", layers=14, haze=True),
    "dirt": dirt,
    "dirt-rising": over(dirt, "확정 솟는 먼지", ("rising-dirt", "rising-dirt-landing"), "솟는 흙먼지와 떨어진 자리마다 이는 흙먼지", ("-sim-smoke", "rising-dirt", "솟는 흙먼지")),
    "sunken": sunken,
    "sunken-trail": over(sunken, "확정 솟을 때 먼지", ("trail-dust", "trail-dust-sunken"), "가시마다 이는 흙먼지와 가라앉는 흙먼지", ("-sim-smoke", "trail-dust", "가시마다 이는 흙먼지"), pair_frames=[18, 50, 60]),
}
with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # SMOKE_BATCH=frost,warp checks two effects, so all of them can run beside each other.
    wanted = os.getenv("SMOKE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        # The layer is the same with another version beside it, so its file is looked at once.
        for kind, form in [("whole", "candidate"), *([] if "whole" in case and "before" not in case else [("smoke", "candidate")]), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        for form in ["fire", "smoke", "both"] if "pair" in case else []:
            pair_file(browser, base, target, tool, key, case, form)
        print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet"+(", two layers with a version each" if "pair" in case else ""))
        # The first haze is not in the list, and the page of both has the second one again.
        if key not in ("burst", "burst-first"):
            chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
