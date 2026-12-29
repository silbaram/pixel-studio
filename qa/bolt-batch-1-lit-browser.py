"""The second drawing of the first bundle of lightning, confirmed, beside the original and the first drawing. The light of a bolt lies on the new bolt here. Three pictures on every page, still and playing links, the same picture in the editor for the files of all three versions, the way back, save, sheet, a file of the layers that have a version each, and each confirmed one chosen in every place."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, pair_file, work_file
from smoke_masses_checks import errors
from version_names import listed

tool, reviewed = "bolt-batch-1-lit", " · 검토 중"
wisp, haze = ("-sim-smoke", "contact-wisp", "풀리는 잔연"), ("-sim-smoke", "spent-haze", "맴도는 잔연")


def case(name, edition, label, was, seed, first, frames, length, width, corner, close, stages, borders, layers=1, smoke=None, source=None, search=None, **more):
    """`source` is the effect of a confirmed one, and `search` what finds its complete effect. `was` is the label of the first drawing, `borders` are the scenes that reach the farthest, and `smoke` the layer with a confirmed version on both sides."""
    mark = "" if source else reviewed
    parts = {"bolt": ("-stroke", edition+"-lit", label+mark), **({"beside": smoke} if smoke else {})}
    earlier = dict(edition=edition, label=was+reviewed)
    if "whole" in more:
        old, labels = more["whole"], more.pop("whole_labels")
        earlier.update(whole=(old, f"{edition}-{old}"), whole_label=labels[0]+reviewed)
        more.update(whole=(old, f"{edition}-lit-{old}"), whole_label=labels[1]+mark)
    if source:
        # What the lists offer, whichever of the three a file holds. A file of all layers has the bolt as one of them.
        more.update(part=source+"#stroke", listed=[label], offered=listed.get(source, [label]), **({"search": search} if search else {}))
    return dict(name=name+(" · 확정 연기" if smoke else ""), seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition+"-lit", label=label+mark, layer="-stroke", width=width, corner=corner,
                close=close, stages=stages, borders=borders, fire=True, measure="kept", layers=layers, least=60, pair=parts, shown="bolt", earlier=earlier, called="보완판", moved=True,
                pair_forms=["none", "bolt", "beside", "both"] if smoke else ["none", "bolt"], **{"links": 19, **more})


zap = ("전기 타격", "gripping-arc", "빛까지 물고 있는 전류", "물고 놓지 않는 전류", 3, 4, [3, 4, 5], 27, 142, [83, 58], 368, [0, 3, 6, 9, 15, 24], [(3, 0), (3, 2)])
charge = ("전기 충전", "flung-bolts", "빛을 두른 채 뻗는 번개", "뻗은 길에 남는 번개", 4, 52, [51, 52, 53], 81, 242, [125, 148], 632, [0, 30, 48, 51, 54, 60, 78], [(4, 63), (17, 63), (4, 49)], 13)
grip = dict(source="lightning/zap-hit", search="zap hit", links=20)
effects = {
    "zap": case(*zap, **grip),
    "zap-smoke": case(*zap, **grip, smoke=wisp, whole="contact-wisp", whole_labels=["물고 놓지 않는 전류와 풀리는 잔연", "빛까지 물고 있는 전류와 풀리는 잔연"]),
    "coil": case("전기 코일", "rooted-bolt", "빛과 함께 식는 방전", "제자리에서 식는 방전", 4, 16, [15, 16, 18], 72, 216, [108, 158], 528, [0, 15, 18, 48, 51, 69], [(4, 14)], source="lightning/tesla-coil", search="tesla coil"),
    "charge": case(*charge, source="lightning/charge-up"),
    # It has no complete effect. The file of all its layers holds both versions.
    "charge-smoke": case(*charge, smoke=haze, kept=[haze[1]], source="lightning/charge-up"),
    "thunder": case("천둥 파동", "clapped-bolts", "빛을 두른 채 내리친 번개", "내리친 길에 남는 번개", 6, 7, [6, 7, 8], 57, 262, [132, 125], 560, [0, 3, 6, 9, 12, 30, 54], [(6, 47), (6, 4), (23, 4), (23, 11)], 15, source="lightning/thunderclap"),
    # On frame 30 of seed 53 the new arc lies almost on the original one. Frame 33 shows it clearly.
    "spark": case("상승 전류", "climbing-arc", "빛을 이고 오르는 전류", "모양을 이어 오르는 전류", 2, 36, [30, 33, 36], 60, 112, [54, 107], 288, [0, 15, 30, 42, 45, 57], [(17, 15), (2, 43), (2, 57), (2, 0)], weak={(53, 30): (20, 110)}, source="lightning/spark-arc", search="spark arc", links=20),
}


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # BOLT_BATCH=zap,coil checks two pages, so all of them can run beside each other.
    wanted = os.getenv("BOLT_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        # The layer is the same whatever is beside it, so its file is looked at once.
        for kind, form in [("whole", "candidate"), ("whole", "first"), *([] if "-" in key else [("smoke", "candidate"), ("smoke", "first")]), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        for form in case["pair_forms"] if "-" in key else []:
            pair_file(browser, base, target, tool, key, case, form)
        print("PASS", case["name"], "work files of three versions: same picture as the comparison, the way back, reload, save, sheet"+(", the bolt and the smoke with a version each" if "-" in key else ""))
        # The bolt of the zap is the same layer with the smoke beside it, so only the version of both is chosen a second time.
        if "part" in case:
            chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
