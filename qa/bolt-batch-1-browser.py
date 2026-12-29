"""The first bundle of lightning, under review: a zap, the strikes of a coil, a charge, a thunderclap and the arc between two rods, and the first and the third once more beside their confirmed smoke. Compare with the original, still and playing links, the same picture in the editor, work files, the way back, save, sheet, and a file of the layers that have a version each."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import compare_page, pair_file, work_file
from smoke_masses_checks import errors
from version_names import listed

tool, reviewed = "bolt-batch-1", " · 검토 중"
wisp, haze = ("-sim-smoke", "contact-wisp", "풀리는 잔연"), ("-sim-smoke", "spent-haze", "맴도는 잔연")
# What the lists offer today is the second drawing of them, never one of these.
grip, root, fling, clap, climb = "빛까지 물고 있는 전류", "빛과 함께 식는 방전", "빛을 두른 채 뻗는 번개", "빛을 두른 채 내리친 번개", "빛을 이고 오르는 전류"


def case(name, edition, label, seed, first, frames, length, width, corner, close, stages, borders, layers=1, smoke=None, **more):
    """`borders` are the scenes that reach the farthest, and `smoke` the layer with a confirmed version on both sides."""
    parts = {"bolt": ("-stroke", edition, label+reviewed), **({"beside": smoke} if smoke else {})}
    return dict(name=name+(" · 확정 연기" if smoke else ""), seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label+reviewed, layer="-stroke", width=width, corner=corner,
                close=close, stages=stages, borders=borders, fire=True, measure="kept", layers=layers, least=60, links=19, pair=parts, shown="bolt",
                pair_forms=["none", "bolt", "beside", "both"] if smoke else ["none", "bolt"], **more)


zap = ("전기 타격", "gripping-arc", "물고 놓지 않는 전류", 3, 4, [3, 4, 5], 27, 142, [83, 58], 368, [0, 3, 6, 9, 15, 24], [(3, 0), (3, 2)])
charge = ("전기 충전", "flung-bolts", "뻗은 길에 남는 번개", 4, 52, [51, 52, 53], 81, 242, [125, 148], 632, [0, 30, 48, 51, 54, 60, 78], [(4, 63), (17, 63), (4, 49)], 13)
effects = {
    "zap": case(*zap, offered=listed["lightning/zap-hit"], listed=[grip]),
    "zap-smoke": case(*zap, smoke=wisp, offered=listed["lightning/zap-hit"], listed=[grip], whole=("contact-wisp", "gripping-arc-contact-wisp"), whole_label="물고 놓지 않는 전류와 풀리는 잔연"+reviewed),
    "coil": case("전기 코일", "rooted-bolt", "제자리에서 식는 방전", 4, 16, [15, 16, 18], 72, 216, [108, 158], 528, [0, 15, 18, 48, 51, 69], [(4, 14)], offered=[root], listed=[root]),
    "charge": case(*charge, offered=[fling], listed=[fling]),
    # It has no complete effect. The file of all its layers holds both versions.
    "charge-smoke": case(*charge, smoke=haze, kept=[haze[1]], offered=[fling], listed=[fling]),
    "thunder": case("천둥 파동", "clapped-bolts", "내리친 길에 남는 번개", 6, 7, [6, 7, 8], 57, 262, [132, 125], 560, [0, 3, 6, 9, 12, 30, 54], [(6, 47), (6, 4), (5, 43)], 15, offered=[clap], listed=[clap]),
    "spark": case("상승 전류", "climbing-arc", "모양을 이어 오르는 전류", 2, 36, [24, 33, 36], 60, 112, [54, 107], 288, [0, 15, 30, 42, 45, 57], [(17, 15), (2, 43), (2, 57), (2, 0)], offered=[climb], listed=[climb]),
}


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # BOLT_BATCH=zap,coil checks two pages, so all of them can run beside each other.
    wanted = os.getenv("BOLT_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        # The layer is the same whatever is beside it, so its file is looked at once.
        for kind, form in [("whole", "candidate"), *([] if "-" in key else [("smoke", "candidate")]), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        for form in case["pair_forms"] if "-" in key else []:
            pair_file(browser, base, target, tool, key, case, form)
        print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet"+(", the bolt and the smoke with a version each" if "-" in key else ""))
    assert not errors, errors
