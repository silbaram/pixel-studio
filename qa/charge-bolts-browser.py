"""The third drawing of the bolts a charge throws out, under review beside the original and the two drawings before it, of which the second is confirmed and in the list. Four pictures on every page in the clock of the original, still and playing links, the same picture in the editor before both backgrounds, the way back, reload, save and the sheet of all four files, and the window of the page, which holds all of the bolts and their light."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import SETTLED, compare_page, pair_file, work_file
from smoke_masses_checks import errors, open_page

tool, reviewed, haze = "charge-bolts", " · 검토 중", ("-sim-smoke", "spent-haze", "맴도는 잔연")
labels = {"flung-bolts": "뻗은 길에 남는 번개", "flung-bolts-lit": "빛을 두른 채 뻗는 번개", "flung-bolts-burst": "손끝에서 터져 뻗는 번개"}


def case(smoke=None):
    # Only the second one is in the list, whichever of the four a file holds.
    first, second, last = [dict(edition=edition, label=label+("" if edition == "flung-bolts-lit" else reviewed)) for edition, label in labels.items()]
    pair = {"bolt": ("-stroke", last["edition"], last["label"]), **({"beside": smoke} if smoke else {})}
    # The scenes that reach the farthest: where the haze is widest, the first frame of the burst, and the light of seed 99 that went out of the window of the page before.
    return dict(name="전기 충전"+(" · 확정 연기" if smoke else ""), seeds=[4, 17, 53], first=52, frames=[50, 52, 54], length=81, **last, layer="-stroke", width=246, corner=[127, 150], close=688,
                stages=[0, 30, 48, 51, 54, 60, 78], borders=[(4, 63), (17, 63), (4, 49), (99, 49), (65, 49)], fire=True, measure="kept", layers=13, least=60, pair=pair, shown="bolt",
                earlier=first, second=second, called="새 후보", moved=True, pair_forms=["none", "bolt", "beside", "both"], links=27, plays=4, offered=[second["label"]], listed=[second["label"]], **({"kept": [smoke[1]]} if smoke else {}))


def captions(browser, base, key):
    """The page says of each of the four what it is, and how to choose the one that is confirmed."""
    page = open_page(browser, 1440, 1000)
    page.goto(f"{base}/tools/{tool}/compare.html?effect={key}")
    page.wait_for_selector(SETTLED)
    assert [text.split("\n") for text in page.locator("figcaption").all_inner_texts()] == [
        ["원본 번개 · 확정 연기", "확정판 ‘맴도는 잔연’ 포함"] if "-" in key else ["원본", "지금 쓰이는 그림"], [labels["flung-bolts"], "첫 검토판 · 확정하지 않음"],
        [labels["flung-bolts-lit"], "직전 보완판 · 선택 버전으로 확정"], [labels["flung-bolts-burst"], "검토 중 · 편집기 목록에는 없음"]], page.locator("figcaption").all_inner_texts()
    said = page.inner_text("#use")
    assert f"그림 버전에서 ‘{labels['flung-bolts-lit']}’를 고릅니다" in said and f"첫 검토판 ‘{labels['flung-bolts']}’와 새 후보 ‘{labels['flung-bolts-burst']}’는 확정하지 않아" in said, said
    page.close()


effects = {"charge": case(), "charge-smoke": case(haze)}


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # CHARGE_BOLTS=charge:page or charge:files checks a half of one of them, so all four can run beside each other.
    for wanted in os.getenv("CHARGE_BOLTS", ",".join(effects)).split(","):
        key, _, half = wanted.partition(":")
        case = effects[key]
        if half != "files":
            compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
            captions(browser, base, key)
        if half != "page":
            # The layer is the same with the smoke beside it, so its files are looked at once.
            for kind in ["whole", *([] if "-" in key else ["smoke"])]:
                for form in ["candidate", "second", "first", *(["original"] if kind == "whole" else [])]:
                    work_file(browser, base, target, tool, key, case, kind, form)
            for form in case["pair_forms"] if "-" in key else []:
                pair_file(browser, base, target, tool, key, case, form)
            print("PASS", case["name"], "work files of four versions: same picture as the comparison, the way back, reload, save, sheet"+(", the bolts and the smoke with a version each" if "-" in key else ""))
    assert not errors, errors
