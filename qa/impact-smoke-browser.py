"""The smoke of the thunderclap, under review, and of the hammer smash and the boulder, both confirmed: compare with the original, still and playing links, the same picture in the editor, work files, the original and back, saving, sheets, playback at full speed, and the confirmed ones chosen in every place."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import compare_page, work_file
from smoke_masses_checks import complete_effect, errors, layer_editor, material_page

tool = "impact-smoke"
# Seed, frames to look at, and the length in frames. The numbers of the diagnosis first.
effects = {
    "thunder": dict(name="천둥 파동", seeds=[6, 17, 53], first=20, frames=[13, 20, 25], length=57, edition="winding-haze", label="감기는 잔연 · 검토 중", width=288, close=640, layers=15, corner=[144, 152], stages=[0, 6, 13, 15, 21, 27, 39, 51]),
    "hammer": dict(name="내려치기", seeds=[9, 17, 53], first=30, frames=[16, 30, 37], length=60, edition="slam-dust", label="눌려 번지는 먼지", width=224, close=640, layers=1, corner=[96, 92], stages=[0, 6, 15, 21, 27, 39, 51],
                   part="melee/hammer-smash#sim-smoke", search="hammer smash", effect="pixelfx-melee-hammer-smash"),
    "boulder": dict(name="바위 낙하", seeds=[11, 17, 53], first=38, frames=[24, 30, 38], length=69, edition="carried-dust", label="쏠려 솟는 먼지", width=248, close=640, layers=1, corner=[24, 104], stages=[0, 6, 15, 21, 27, 39, 51],
                    part="nature/boulder#sim-smoke", search="boulder", effect="pixelfx-nature-boulder"),
}
with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # IMPACT_SMOKE=thunder checks one effect, so the three can run beside each other.
    wanted = os.getenv("IMPACT_SMOKE", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        for kind, form in [("whole", "candidate"), ("smoke", "candidate"), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        print("PASS", case["name"], "3 work files: same picture as the comparison, original and back, reload, save, sheet")
        if "part" in case:
            chosen = dict(case, name=key, parts=[case["part"]], editions=[(case["edition"], case["label"])])
            material_page(browser, base, chosen)
            layer_editor(browser, base, chosen, target)
            complete_effect(browser, base, chosen)
    assert not errors, errors
