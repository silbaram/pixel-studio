"""The second drawings of the splinters of the ice spikes and of the snow of the blizzard, beside the originals and the first drawings. Three pictures on the page in the clock of the original, still and playing links, what the page counts, the same picture in the editor before both backgrounds for the files of all three, the way back, reload, save and the sheet. The second ones are confirmed and chosen by hand in every place, and the first ones are in no list. While a file holds a version that takes the place of the correction of the splinters, the button of its strength is off, says why and keeps the number, in the editor, in the material library and in the dialog that adds a bundle. With the original, which only a work or a bundle saved without a version has, it works as before, and so do those of other layers with a version."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from old_saves import OLD, open_work, versions, without_version
from smoke_compare_checks import SETTLED, chosen_everywhere, compare_page, version, work_file
from smoke_masses_checks import capture, doc, errors, open_page, ready

tool, reviewed = "ice-second", " · 검토 중"


def case(name, source, layer, edition, label, first, seeds, opens, frames, length, view, stages, borders, least, links, plays, others=(), **more):
    """`source` is the effect, `first` is the edition and the label of the drawing in the middle. `view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest. `others` are what the complete effect offers for its other layers."""
    width, corner, close = view
    return dict(name=name, seeds=seeds, first=opens, frames=frames, length=length, edition=edition, label=label, layer=layer, part=source+"#"+layer[1:], listed=[label], offered=[label, *others], search=source.split("/")[1].replace("-", " "), width=width, corner=corner, close=close, stages=stages, borders=borders,
                least=least, links=links, plays=plays, layers=1, fire=False, measure="bright", earlier=dict(edition=first[0], label=first[1]+reviewed), **more)


effects = {
    "spikes": case("얼음 가시", "ice/ice-spikes", "-bits-draw", "heaped-splinters", "모로 서서 쌓이는 가시 부스러기", ("blade-splinters", "날이 선 가시 부스러기"), [3, 11, 947], 61, [43, 48, 61], 90, (266, [25, 98], 648),
                   [0, 15, 42, 45, 48, 60, 75, 87], [(11, 31), (11, 35), (8069, 27), (53, 63)], 200, 39, 4),
    # The first snow was a sixth to a third of the cells of the original. This one is a third at least.
    "blizzard": case("눈보라 소용돌이", "ice/blizzard-vortex", "-solid", "swept-mist", "바람에 감겨 흐르는 눈안개", ("snow-clumps", "휩쓸려 부서지는 눈덩이"), [17, 53, 8069], 24, [9, 24, 44], 60, (108, [55, 102], 416),
                     [0, 6, 15, 24, 33, 45, 57], [(17, 31), (44, 23), (11, 52)], 300, 40, 4, others=["끊기지 않고 감기는 바람 띠"], keeps=.34),
}
names = [e["name"] for e in effects.values()]
part, plain_part = "ice/ice-spikes#bits-draw", "explosions/big-explosion#fire"
note, choice, unused = "이 그림 버전은 윤곽까지 새로 그려서 보정 강도를 쓰지 않습니다.", ".edition-control select", "(이 버전에서는 안 씀)"


def counted(browser, base):
    """What the page counts of the three drawings on the scenes the review names, what it calls them, and the links between the two pages and the record."""
    page = open_page(browser, 1440, 1000)
    read = lambda key: page.evaluate("key=>['original','first','candidate'].map(form=>Number(document.querySelector(`[data-form=\"${form}\"] output[data-kind=\"smoke\"]`).dataset[key]))", key)
    for effect, seed, frame, wanted in (("spikes", 11, 32, dict(lost=[1, 3, 0])), ("spikes", 11, 31, dict(lost=[2, 3, 0])), ("spikes", 11, 35, dict(lost=[0, 3, 0])), ("spikes", 8069, 27, dict(lost=[1, 1, 0])), ("spikes", 3, 61, dict(lost=[0, 0, 0])),
                                        ("blizzard", 53, 9, dict(lump=[0, 29, 1])), ("blizzard", 8069, 44, dict(cells=[708, 85, 354]))):
        page.goto(f"{base}/tools/{tool}/compare.html?effect={effect}&seed={seed}&frame={frame}")
        page.wait_for_selector(SETTLED)
        for key, values in wanted.items():
            assert read(key) == values, (effect, seed, frame, key, read(key))
        assert ("그림 밖으로 잘린 칸" in page.inner_text('[data-form="first"]')) == (effect == "spikes")
        own = effects[effect]
        assert [text.split("\n") for text in page.locator("figcaption").all_inner_texts()] == [["원본", "지금 쓰이는 그림"], [own["earlier"]["label"].removesuffix(reviewed), "1차 · 확정하지 않음"],
                                                                                               [own["label"], "확정된 선택판"]], page.locator("figcaption").all_inner_texts()
    for start, link in ((f"{tool}/compare.html", "ice-batch-1/compare.html?effect=spikes"), (f"{tool}/compare.html", "ice-batch-1/compare.html?effect=blizzard"), ("ice-batch-1/compare.html?effect=blizzard", f"{tool}/compare.html"),
                        (f"{tool}/compare.html", "docs/design-system/ICE-SECOND.md")):
        page.goto(f"{base}/tools/{start}")
        page.wait_for_selector(SETTLED)
        target = page.evaluate("link=>[...document.links].map(a=>a.href).find(href=>href.endsWith(link))", link)
        assert target and page.request.get(target).ok, (start, link, target)
    page.close()
    print("PASS what the page counts of three drawings, its names, and the links between the two pages")


def switched_off(button, held, strength=None):
    """The button is off with a note that can be read, or on without one."""
    page = button.page
    if not held:
        assert button.is_enabled() and button.get_attribute("aria-describedby") is None and button.get_attribute("title") is None
        return
    said = page.locator("#"+button.get_attribute("aria-describedby"))
    text = said.inner_text()
    assert button.is_disabled() and said.is_visible() and text.startswith(note) and (f"저장된 {strength}%는 지우지 않고 그대로 둡니다." in text) == bool(strength), text
    box, room = said.bounding_box(), page.viewport_size["width"]
    assert box["width"] > 60 and box["x"] >= 0 and box["x"]+box["width"] <= room, (box, room)


def strength_in_the_editor(browser, base, target):
    """The file of each of the two versions with 40 %. The button is off. In the same work from before there were versions the original has the 40 %, there it can be set, and undo brings all of it back."""
    prints = """async quality=>{
      const {compileGuidedDocument}=await import('/src/core/guided-authoring.js'),{renderProject}=await import('/src/core/runtime.js'),doc=structuredClone(vfxEasy.document);
      if(quality)doc.cues[0].options.quality.strength=quality;
      const {project}=compileGuidedDocument(doc).recipe.assets[0];
      return [43,52,60,70].map(n=>[...renderProject(project,n/30,{planesOnly:true}).frame.color].filter(Boolean).join()).join('|');
    }"""
    for form in ("first", "candidate"):
        page = open_page(browser)
        page.goto(f"{base}/tools/{tool}/compare.html?effect=spikes&seed=17&frame=48")
        page.wait_for_selector(SETTLED)
        with page.expect_download() as download:
            page.click(f'[data-review="smoke/{form}"]')
        sent = json.loads(Path(download.value.path()).read_text(encoding="utf-8"))
        sent["cues"][0]["options"]["quality"]["strength"] = 40
        edition = sent["cues"][0]["options"]["edition"]
        file = Path(target)/f"strength-{form}.guided.json"
        file.write_text(json.dumps(sent, ensure_ascii=False), encoding="utf-8")
        page.goto(base+"/pages/easy.html?layers=1")
        page.wait_for_function("!!window.vfxEasy")
        page.set_input_files("#document-file", str(file))
        page.wait_for_function("vfxEasy.document.cues.length===1")
        ready(page)
        button, title = page.locator("#layer-quality"), page.locator("#inspector .selected-title")
        assert page.input_value(version) == edition
        switched_off(button, True, 40)
        assert "보정 40% (원본에서만)" in title.inner_text()
        # It really has nothing to change: another strength is the same picture.
        assert page.evaluate(prints, 40) == page.evaluate(prints, 90)
        capture(page, f"{tool}-strength-editor-{form}")
        # A press does nothing, with the mouse or from the keyboard.
        button.click(force=True)
        button.evaluate("el=>{el.focus();el.click();}")
        assert not page.locator("#quality-dialog").count() and doc(page) == sent
        confirmed = [effects["spikes"]["label"]]
        assert versions(page.locator(version)) == [*confirmed, *([effects["spikes"]["earlier"]["label"]] if form == "first" else [])]
        open_work(page, without_version(sent))
        ready(page)
        assert versions(page.locator(version)) == [OLD, *confirmed]
        switched_off(button, False)
        assert "보정 40%" in title.inner_text() and "원본에서만" not in page.inner_text("#inspector") and not page.locator(".quality-held").count()
        old = page.evaluate(prints, None)
        assert old == page.evaluate(prints, 40) != page.evaluate(prints, 90)
        button.click()
        page.wait_for_selector('#quality-dialog[aria-busy="false"]')
        assert page.input_value("#quality-strength") == "40"
        page.locator("#quality-strength").evaluate("el=>{el.value=75;el.dispatchEvent(new Event('input'))}")
        page.click("#quality-apply")
        ready(page)
        assert doc(page)["cues"][0]["options"]["quality"]["strength"] == 75 and page.evaluate(prints, None) != old
        page.click("#undo")
        page.click("#undo")
        ready(page)
        assert doc(page) == sent and page.input_value(version) == edition
        switched_off(button, True, 40)
        page.wait_for_timeout(900)
        page.reload()
        ready(page)
        assert doc(page) == sent
        switched_off(button, True, 40)
        page.set_viewport_size({"width": 390, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.evaluate("localStorage.clear()")
        page.close()
    print("PASS the strength in the editor: off with both versions, kept, in use with the original of an old save, undo, reload")


def strength_in_the_library(browser, base):
    """The same for a bundle with that layer in the material library, as a row and alone, and in the dialog that adds a saved bundle to a work. A layer whose version leaves the correction in place can still be set."""
    page = open_page(browser)
    page.goto(base+"/pages/materials.html")
    page.wait_for_selector("#single-quality", state="attached")
    page.evaluate("""async ([own,other])=>{
      const {newBundle}=await import('/src/effects/material-parts/bundle.js'),{saveBundle}=await import('/studio/materials/storage.js');
      const quality=strength=>({version:'enhanced-v2',strength});
      // The second is the same from before the layer had a version, which is the only way to its original.
      for(const [name,edition] of [['보정 시험',{edition:'heaped-splinters'}],['버전 이전 묶음',{}]])
        saveBundle(localStorage,{...newBundle(),name,timing:'original',layers:[{id:own,hidden:false,delay:0,...edition,quality:quality(40)},{id:other,hidden:false,delay:0,edition:'fanned-fire',quality:quality(60)}]});
    }""", [part, plain_part])
    page.reload()
    page.click("#shelf")
    page.locator("#items .line", has_text="보정 시험").locator("button.primary").click()
    rows = page.locator("#layers .layer")
    page.wait_for_function("()=>document.querySelectorAll('#layers .layer').length===2")
    own, other = (page.locator(f'#layers .layer[data-id="{p}"]') for p in (part, plain_part))
    assert rows.count() == 2
    switched_off(own.locator(".adjust-quality"), True, 40)
    switched_off(other.locator(".adjust-quality"), False)
    assert "보정 40% "+unused in own.locator(".pick").inner_text() and unused not in other.inner_text()
    label = effects["spikes"]["label"]
    assert versions(own.locator(choice)) == [label]
    own.locator(".pick").click()
    switched_off(page.locator("#single-quality"), True, 40)
    capture(page, f"{tool}-strength-library")
    page.click("#shelf")
    page.locator("#items .line", has_text="버전 이전 묶음").locator("button.primary").click()
    page.wait_for_function("p=>document.querySelector(`#layers .layer[data-id=\"${p}\"] .edition-control select`)?.value===''", arg=part)
    assert versions(own.locator(choice)) == [OLD, label]
    switched_off(own.locator(".adjust-quality"), False)
    # Another bundle shows all of itself. The layer alone is one press away.
    own.locator(".pick").click()
    switched_off(page.locator("#single-quality"), False)
    assert not page.locator(".quality-held").count() and "보정 40%" in page.inner_text("#single-quality")
    page.click("#single-quality")
    page.wait_for_selector('#quality-dialog[aria-busy="false"]')
    assert page.input_value("#quality-strength") == "40"
    page.click("#quality-close")
    # The version takes the strength out of use here too, and undo gives it back.
    own.locator(choice).select_option("heaped-splinters")
    assert versions(own.locator(choice)) == [label]
    switched_off(own.locator(".adjust-quality"), True, 40)
    page.click("#undo")
    assert versions(own.locator(choice)) == [OLD, label]
    switched_off(own.locator(".adjust-quality"), False)
    page.click("#undo")
    switched_off(own.locator(".adjust-quality"), True, 40)
    other.locator(".pick").click()
    switched_off(page.locator("#single-quality"), False)
    assert "보정 60%" in page.inner_text("#single-quality") and page.locator(".quality-held").count() == 1
    for width in (1440, 390):
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    page.set_viewport_size({"width": 1440, "height": 960})
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.click("#open-library")
    page.select_option("#part-saved", label="내 묶음 · 보정 시험 · 2개")
    lines = page.locator("#part-list > div")
    assert lines.count() == 2
    switched_off(lines.nth(0).locator(".adjust-quality"), True, 40)
    switched_off(lines.nth(1).locator(".adjust-quality"), False)
    # The list is a small window that scrolls, so the note has to be right under the button.
    button, said = (lines.nth(0).locator(s).bounding_box() for s in (".adjust-quality", ".quality-held"))
    assert 0 <= said["y"]-button["y"]-button["height"] < 14, (button, said)
    capture(page, f"{tool}-strength-dialog")
    assert versions(lines.nth(0).locator(choice)) == [label]
    page.select_option("#part-saved", label="내 묶음 · 버전 이전 묶음 · 2개")
    assert lines.count() == 2 and versions(lines.nth(0).locator(choice)) == [OLD, label]
    switched_off(lines.nth(0).locator(".adjust-quality"), False)
    assert not page.locator("#part-list .quality-held").count() and lines.nth(0).locator(".adjust-quality").inner_text() == "보정 40%"
    page.select_option("#part-saved", label="내 묶음 · 보정 시험 · 2개")
    page.click("#part-apply")
    page.wait_for_function("vfxEasy.document.cues.length===2")
    assert [[c["options"]["edition"], c["options"]["quality"]["strength"]] for c in doc(page)["cues"]] == [["heaped-splinters", 40], ["fanned-fire", 60]]
    # The fire of the big explosion has a version and a grade over it, and that one goes on.
    for cue in doc(page)["cues"]:
        page.locator(f'.seq-row[data-track="{cue["id"]}"] .seq-name').click()
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=cue["id"])
        switched_off(page.locator("#layer-quality"), cue["options"]["edition"] == "heaped-splinters", 40)
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS the strength in the material library, alone and in a bundle, and in the dialog, beside a layer whose correction goes on")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # ICE_SECOND=spikes:page,blizzard:files,editor checks a part of it, so several can run beside each other.
    others = dict(counts=lambda: counted(browser, base), editor=lambda: strength_in_the_editor(browser, base, target), library=lambda: strength_in_the_library(browser, base))
    for wanted in os.getenv("ICE_SECOND", ",".join([*effects, *others])).split(","):
        key, _, half = wanted.partition(":")
        if key in others:
            others[key]()
            continue
        own = effects[key]
        if half != "files":
            compare_page(browser, base, tool, key, own, names)
        if half != "page":
            for kind, form in (("whole", "candidate"), ("whole", "first"), ("whole", "original"), ("smoke", "candidate"), ("smoke", "first")):
                work_file(browser, base, target, tool, key, own, kind, form)
            print("PASS", own["name"], "work files of three versions: same picture as the comparison, the way back, reload, save, sheet")
            chosen_everywhere(browser, base, target, key, own)
    assert not errors, errors
