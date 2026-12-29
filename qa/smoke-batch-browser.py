"""The first bundle of the smoke family, eight effects whose versions are confirmed: compare with the original, still and playing links, the same picture in the editor, work files, the way back, saving, sheets, playback at full speed, and each chosen in every place. The flame pillar comes a second time with its narrow core on both sides."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import chosen_everywhere, compare_page, work_file
from smoke_masses_checks import errors
from version_names import confirmed

tool = "smoke-batch"


def case(name, seed, first, frames, length, edition, label, width, corner, stages, part, search=None, close=640, layers=1, **more):
    return dict(name=name, seeds=[seed, 17, 53], first=first, frames=frames, length=length, edition=edition, label=label, width=width, corner=corner, stages=stages, close=close, layers=layers, **confirmed(part, "sim-smoke", search), **more)


pillar = dict(seed=5, first=30, frames=[24, 30, 42], length=150, edition="skirting-dust", label="밀려 깔리는 먼지", width=184, corner=[92, 232], stages=[0, 15, 18, 24, 30, 42, 60, 99], part="fire/flame-pillar", search="flame pillar", least=100)
effects = {
    "smite": case("천벌", 9, 27, [20, 27, 40], 84, "struck-dust", "꽂혀 퍼지는 먼지", 224, [112, 148], [0, 15, 18, 24, 30, 42, 60], "holy/smite", search="smite", least=100),
    "cleave": case("강한 베기", 5, 24, [16, 24, 34], 57, "cleft-dust", "갈라 밀리는 먼지", 208, [68, 96], [0, 9, 12, 18, 24, 36, 48], "melee/heavy-cleave", search="heavy cleave"),
    "pillar": case("화염 기둥", **pillar),
    "charge": case("전기 충전", 4, 62, [56, 60, 64], 81, "spent-haze", "맴도는 잔연", 272, [124, 148], [0, 30, 51, 54, 60, 62, 69, 75], "lightning/charge-up", close=480, layers=13, air=True, least=60),
    "zap": case("전기 타격", 3, 14, [9, 13, 16], 27, "contact-wisp", "풀리는 잔연", 160, [80, 56], [0, 3, 6, 9, 12, 15, 21], "lightning/zap-hit", search="zap hit", close=384, air=True, least=15),
    "chain": case("연쇄 번개", 3, 24, [18, 26, 34], 54, "link-wisps", "마디마다 풀리는 잔연", 248, [40, 82], [0, 6, 12, 18, 24, 36, 45], "lightning/chain-lightning", search="chain lightning", air=True, least=30),
    "root": case("뿌리 속박", 7, 62, [57, 62, 67], 81, "loosened-dust", "풀려 흩어지는 흙먼지", 128, [64, 78], [0, 30, 54, 57, 60, 66, 75], "nature/root-snare", search="root snare", close=512, least=150),
    "statue": case("석화", 3, 80, [74, 80, 90], 114, "settling-dust", "가라앉는 돌가루", 120, [60, 64], [0, 45, 66, 69, 72, 80, 90, 102], "status/petrified", close=480, layers=9, least=150),
    # As a complete effect it holds both changes in one version, and goes back to the core.
    "pillar-core": case("화염 기둥 · 좁은 흰 심", **pillar, whole=["slim-core", "slim-core-dust"], whole_label="좁은 흰 심과 밀려 깔리는 먼지"),
}
with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # SMOKE_BATCH=smite,zap checks two effects, so all of them can run beside each other.
    wanted = os.getenv("SMOKE_BATCH", ",".join(effects)).split(",")
    for key, case in [(key, effects[key]) for key in wanted]:
        compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        for kind, form in [("whole", "candidate"), ("smoke", "candidate"), ("whole", "original")]:
            work_file(browser, base, target, tool, key, case, kind, form)
        print("PASS", case["name"], "3 work files: same picture as the comparison, the way back, reload, save, sheet")
        # The two of the pillar together are a version of the complete effect alone.
        chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
