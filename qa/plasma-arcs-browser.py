"""The second drawing of the arcs of a plasma explosion, the confirmed one, beside the original and the first one. Three pictures on the page in the clock of the original, still and playing links, what the page counts of the rings, the same picture in the editor before both backgrounds for the files of all three, the way back, reload, save and the sheet, and the window of the page, which holds all of the arcs and their light. The confirmed one is chosen by hand in every place, and the first drawing is in no list. The page of the first drawing links here."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_compare_checks import SETTLED, chosen_everywhere, compare_page, work_file
from smoke_masses_checks import errors, open_page

tool, reviewed = "plasma-arcs", " · 검토 중"
first = dict(edition="relit-plasma", label="심에서 다시 켜지는 방전"+reviewed)
# On the seeds of the page the light of a frame is 87 to 112 in a hundred of the original up to the seventeenth and 66 to 104 after it. The first drawing has within three of that. tests/plasma-arcs-look.test.mjs holds that on every frame. The ones here are among those the shared check asks 94 to 106 of. Frames 11 and 19 of seed 35 are not: they have 89 and 90, and the first drawing 90 and 88. tests/plasma-approved.test.mjs holds those two.
case = dict(name="플라스마 폭발", seeds=[35, 4, 17], first=4, frames=[1, 3, 6], length=51, edition="parted-plasma", label="서로 갈라져 뻗는 방전", layer="-arc", width=230, corner=[115, 102], close=568,
            stages=[0, 3, 6, 9, 15, 21, 24, 48], borders=[(35, 0), (18, 11), (13, 9), (44, 5), (194, 8)], fire=True, measure="kept", moved=True, layers=1, least=60, earlier=first, links=31, plays=5,
            # What the lists offer, whichever of the three a file holds.
            part="explosions/plasma-explosion#arc", listed=["서로 갈라져 뻗는 방전"], offered=["서로 갈라져 뻗는 방전"], search="plasma explosion", effect="pixelfx-plasma-explosion")


def rings(browser, base):
    """The page counts what the rings hold in all three versions, on the scenes the review names, and links to the page of the first drawing, which links back."""
    page = open_page(browser, 1440, 1000)
    # The original holds 761 cells on frame 0 of seed 35 and 759 on frame 1. Those are its only two of 600 and more. The first drawing has five.
    for seed, frame, wanted in ((35, 0, (761, 714, 0)), (35, 1, (759, 724, 0)), (35, 3, (286, 729, 0)), (35, 4, (142, 740, 0)), (4, 8, (83, 414, 0)), (18, 4, None)):
        page.goto(f"{base}/tools/{tool}/compare.html?effect=plasma&seed={seed}&frame={frame}")
        page.wait_for_selector(SETTLED)
        found = page.evaluate("()=>['original','first','candidate'].map(form=>Number(document.querySelector(`[data-form=\"${form}\"] output[data-kind=\"smoke\"]`).dataset.ring))")
        assert found == list(wanted) if wanted else 0 < found[2] < 50, (seed, frame, found)
    assert [text.split("\n") for text in page.locator("figcaption").all_inner_texts()] == [["원본", "지금 쓰이는 그림"], [first["label"].removesuffix(reviewed), "첫 검토판 · 확정하지 않음"],
                                                                                           [case["label"], "확정된 선택판"]], page.locator("figcaption").all_inner_texts()
    for start, link in ((f"{tool}/compare.html", "bolt-batch-2/compare.html?effect=plasma"), ("bolt-batch-2/compare.html?effect=plasma", f"{tool}/compare.html"), (f"{tool}/compare.html", "docs/design-system/PLASMA-ARCS.md")):
        page.goto(f"{base}/tools/{start}")
        page.wait_for_selector(SETTLED)
        target = page.evaluate("link=>[...document.links].map(a=>a.href).find(href=>href.endsWith(link))", link)
        assert target and page.request.get(target).ok, (start, link, target)
    page.close()
    print("PASS the rings of three versions as the page counts them, its names, and the links between the two pages")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # PLASMA_ARCS=page or files checks a half of it, so both can run beside each other.
    half = os.getenv("PLASMA_ARCS", "")
    if half != "files":
        compare_page(browser, base, tool, "plasma", case, ["플라스마 폭발"])
        rings(browser, base)
    if half != "page":
        for kind, form in (("whole", "candidate"), ("whole", "first"), ("whole", "original"), ("smoke", "candidate"), ("smoke", "first")):
            work_file(browser, base, target, tool, "plasma", case, kind, form)
        print("PASS", case["name"], "work files of three versions: same picture as the comparison, the way back, reload, save, sheet")
        chosen_everywhere(browser, base, target, "plasma", case)
    assert not errors, errors
