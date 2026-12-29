"""The burning fuel at the end of the flamethrower's jet, under review, alone and beside the confirmed tongues, the confirmed smoke and both: compare with the original, still and playing links, the same picture in the editor, work files, the way back, save, sheet, and the file of all six layers with a version each."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import compare_page, pair_file, work_file
from smoke_masses_checks import errors
from version_names import listed

tool, reviewed, tip = "jet-tip", " · 검토 중", "끝에서 말려 넘어가는 불"
tongues, smoke = ("-flame-tongue", "varied-tongues", "크고 작은 불끝"), ("-smoke-puff", "curled-smoke", "되말리는 매연")


def case(called, *others, whole=None, label=None):
    """`others` are the layers with a version on both sides, and `whole` the two versions of the complete effect with `label` for the second."""
    parts = {"fire": ("-fire-puff", "curling-tip", tip+reviewed), **{f"beside{i}": other for i, other in enumerate(others)}}
    made = dict(name="화염 분사"+called, seeds=[3, 17, 53], first=24, frames=[12, 24, 36], length=48, edition="curling-tip", label=tip+reviewed, layer="-fire-puff",
                width=208, corner=[40, 72], close=560, stages=[0, 9, 18, 27, 36, 45], borders=[(3, 24), (53, 0), (17, 32)], fire=True, layers=1, least=60, links=19, offered=listed["fire/flamethrower"],
                pair=parts, pair_layers=6, together={"beside": [p for p in parts if p != "fire"]}, pair_forms=["none", "fire", "beside", "both"] if others else ["none", "fire"])
    return {**made, **({"whole": whole, "whole_label": label+reviewed} if whole else {})}


effects = {
    "tip": case(""),
    "tip-tongues": case(" · 확정 불끝", tongues, whole=("varied-tongues", "varied-tongues-curling-tip"), label="크고 작은 불끝과 "+tip),
    "tip-smoke": case(" · 확정 연기", smoke, whole=("curled-smoke", "curled-smoke-curling-tip"), label="되말리는 매연과 "+tip),
    "tip-both": case(" · 확정 불끝, 확정 연기", tongues, smoke, whole=("varied-tongues-smoke", "varied-tongues-smoke-curling-tip"), label="크고 작은 불끝, 되말리는 매연과 "+tip),
}


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # FIRE_BATCH=tip,tip-both checks two pages, so all of them can run beside each other.
    wanted = os.getenv("FIRE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        # The layer is the same whatever is beside it, so its file is looked at once.
        for kind, form in [("whole", "candidate"), *([("smoke", "candidate")] if key == "tip" else []), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        for form in case["pair_forms"]:
            pair_file(browser, base, target, tool, key, case, form)
        print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet, the six layers with a version each")
    assert not errors, errors
