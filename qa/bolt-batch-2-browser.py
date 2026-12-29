"""The second bundle of lightning: the small currents of a charge, a thunderclap, an electric pulse, a plasma explosion and an electrified body. That of the thunderclap is confirmed and chosen in every place, and the others are under review. For the plasma the lists offer another drawing, which plasma-arcs-browser.py looks at. Two pictures on every page, still and playing links, the same picture in the editor before both backgrounds for the files of both, the way back, reload, save and sheet, and a file of the layers for every choice of the versions beside the current: eight with a bolt and a smoke, four with one of them."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, pair_file, work_file
from smoke_masses_checks import errors
from version_names import listed

tool, reviewed = "bolt-batch-2", " · 검토 중"
flung, clapped = ("-stroke", "flung-bolts-lit", "빛을 두른 채 뻗는 번개"), ("-stroke", "clapped-bolts-lit", "빛을 두른 채 내리친 번개")
parted = "서로 갈라져 뻗는 방전"
haze, dying = ("-sim-smoke", "spent-haze", "맴도는 잔연"), ("-sim-smoke", "dying-charge", "꺼진 장치의 연기")


def case(name, layer, edition, label, seeds, first, frames, length, view, stages, borders, layers=1, bolt=None, smoke=None, source=None, **more):
    """`source` is the effect of a confirmed one. `view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest. `bolt` and `smoke` are confirmed versions of other layers, on both sides."""
    width, corner, close = view
    mark = "" if source else reviewed
    if source:
        more.update(part=source+"#"+layer[1:], listed=[label])
    others = {key: value for key, value in (("bolt", bolt), ("smoke", smoke)) if value}
    parts, forms = ["rest", *others], {}
    for n in range(2**len(parts) if others else 0):
        chosen = [part for i, part in enumerate(parts) if n >> i & 1]
        forms["none" if not chosen else "both" if len(chosen) == len(parts) else "-".join(chosen)] = chosen
    called = {"bolt": "확정 줄기", "smoke": "확정 연기"}
    return dict(name=name+("".join([" · ", ", ".join(called[key] for key in others)]) if others else ""), seeds=seeds, first=first, frames=frames, length=length, edition=edition, label=label+mark,
                layer=layer, width=width, corner=corner, close=close, stages=stages, borders=borders, fire=True, measure="kept", moved=True, layers=layers,
                pair={"rest": (layer, edition, label+mark), **others}, shown="rest", pair_forms=[*forms], together=forms, **({"kept": [value[1] for value in others.values()]} if others and layers > 1 else {}), **{"links": 19, "least": 60, **more})


charge = ("전기 충전", "-crackle", "clinging-sparks", "손끝에 물리는 잔전류", [4, 17, 53], 41, [40, 41, 45], 81, (274, [136, 152], 400), [0, 18, 30, 42, 45, 57, 60, 78], [(4, 63), (17, 63), (6, 63), (18, 35)], 13)
# The original leaves out other frames on other seeds. On these the frames looked at have something, and so has the one a file opens on.
thunder = ("천둥 파동", "-crackle", "fading-sparks", "식으며 사그라드는 잔전류", [6, 3, 11], 11, [19, 24, 26], 57, (274, [136, 126], 288), [0, 6, 12, 15, 18, 24, 30, 54], [(6, 4), (2, 42), (9, 44), (1, 4)], 15)
pulse = ("전자기 파동", "-stroke-arc", "crawling-arcs", "껍질을 타고 식는 전류", [33, 17, 53], 14, [14, 16, 48], 96, (160, [80, 96], 576), [0, 9, 12, 15, 18, 30, 48, 93], [(1, 13), (1, 48), (1, 22), (17, 32)])
effects = {
    # A small arc on the core is some thirty cells.
    "charge": case(*charge, least=35, links=23),
    # It has no complete effect. The file of all its layers holds the versions.
    "charge-bolt": case(*charge, bolt=flung, pair_frames=[41, 52, 58], least=35, links=23),
    "charge-smoke": case(*charge, smoke=haze, pair_frames=[41, 56, 58], least=35, links=23),
    "charge-both": case(*charge, bolt=flung, smoke=haze, pair_frames=[41, 52, 58], least=35, links=23),
    "thunder": case(*thunder, least=15, links=22, source="lightning/thunderclap"),
    "thunder-bolt": case(*thunder, bolt=clapped, pair_frames=[7, 19, 24], least=15, links=22, source="lightning/thunderclap"),
    "pulse": case(*pulse, offered=listed.get("scifi/emp-blast", [dying[2]]), links=23),
    "pulse-smoke": case(*pulse, smoke=dying, offered=listed.get("scifi/emp-blast", [dying[2]]), whole=(dying[1], "crawling-arcs-dying-charge"), whole_label="껍질을 타고 식는 전류와 꺼진 장치의 연기"+reviewed, links=23),
    "plasma": case("플라스마 폭발", "-arc", "relit-plasma", "심에서 다시 켜지는 방전", [7, 17, 53], 6, [5, 6, 11], 51, (230, [115, 102], 568), [0, 3, 6, 9, 15, 21, 24, 48], [(7, 11), (4, 11), (18, 11), (13, 9)], links=23, listed=[parted], offered=[parted]),
    "body": case("감전", "-crackle", "gripping-sparks", "몸에 물리는 감전 전류", [5, 17, 53], 4, [1, 5, 13], 60, (90, [42, 62], 288), [0, 3, 6, 21, 42, 57], [(4, 14), (4, 9), (12, 51), (1, 0)], 5, links=20),
}


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # BOLT_BATCH=charge:page,charge:files checks a half of one of them, so all of them can run beside each other.
    for wanted in os.getenv("BOLT_BATCH", ",".join(effects)).split(","):
        key, _, half = wanted.partition(":")
        case = effects[key]
        if half != "files":
            compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        if half != "page":
            # The layer is the same whatever is beside it, so its file is looked at once.
            for kind, form in [("whole", "candidate"), *([] if "-" in key else [("smoke", "candidate")]), ("whole", "original")]:
                work_file(browser, base, target, tool, key, case, kind, form)
            for form in case["pair_forms"]:
                pair_file(browser, base, target, tool, key, case, form)
            print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet"+(f", {len(case['pair_forms'])} files of the layers with a version each" if case["pair_forms"] else ""))
            # The layer is the same beside the bolt, so it is chosen by hand once.
            if "part" in case and "-" not in key:
                chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
