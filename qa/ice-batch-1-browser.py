"""The first bundle of ice: the pieces a frozen body bursts into, the splinters of ice spikes, of a shattered block and of a fallen icicle, and the snow of a blizzard. The first and the third are confirmed and chosen in every place, and the others are in no list. For the spikes and the blizzard the lists offer the second drawing, of qa/ice-second-browser.py. Two pictures on every page, still and playing links, the same picture in the editor before both backgrounds for the files of both, the way back, reload, save and sheet, and the four files with the confirmed frost of the nova, where each version is chosen and taken back by itself. The splinters of the spikes have a style in the original, whose strength stays in the file."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from old_saves import open_work, without_version
from smoke_compare_checks import chosen_everywhere, compare_page, pair_file, version, work_file
from smoke_masses_checks import doc, errors, open_page, ready

tool, reviewed = "ice-batch-1", " · 검토 중"


def case(name, layer, edition, label, seeds, first, frames, length, view, stages, borders, least, links, layers=1, source=None, **more):
    """`source` is the effect of a confirmed one. `view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest."""
    width, corner, close = view
    mark = "" if source else reviewed
    if source:
        more.update(part=source+"#"+layer[1:])
    return dict(name=name, seeds=seeds, first=first, frames=frames, length=length, edition=edition, label=label+mark, layer=layer, width=width, corner=corner, close=close,
                stages=stages, borders=borders, least=least, links=links, layers=layers, fire=False, measure="bright",
                pair={"rest": (layer, edition, label+mark), "nova": ("frost-nova-sim-vapour", "creeping-frost", "바닥을 기는 냉기")}, shown="rest", pair_forms=["none", "rest", "nova", "both"], **more)


# What the lists offer where the drawing of this page is in none, and what the complete effect offers for its other layers.
def later(label, *others):
    return dict(listed=[label], offered=[label, *others])


effects = {
    "freeze": case("빙결", "-line", "cut-edges", "그늘진 단면으로 갈라지는 조각", [5, 17, 53], 77, [76, 78, 84], 120, (154, [78, 92], 384), [0, 30, 75, 78, 81, 90, 99, 117], [(11, 101), (5, 76)], 400, 23, 12, "ice/freeze"),
    "spikes": case("얼음 가시", "-bits-draw", "blade-splinters", "날이 선 가시 부스러기", [3, 17, 53], 48, [43, 48, 60], 90, (266, [25, 98], 648), [0, 15, 42, 45, 48, 60, 75, 87], [(53, 63), (3, 43), (11, 30)], 300, 26, **later("모로 서서 쌓이는 가시 부스러기")),
    # A clump is a sixth to a third of the disc it stands for, and can be seen.
    "blizzard": case("눈보라 소용돌이", "-solid", "snow-clumps", "휩쓸려 부서지는 눈덩이", [17, 3, 53], 24, [9, 24, 46], 60, (108, [55, 102], 416), [0, 6, 15, 24, 33, 45, 57], [(5, 10), (11, 20), (53, 34)], 300, 28, keeps=.15, **later("바람에 감겨 흐르는 눈안개", "끊기지 않고 감기는 바람 띠")),
    "shatter": case("얼음 파열", "-bits-draw", "cube-chips", "모서리가 남은 얼음 부스러기", [6, 17, 53], 26, [23, 32, 52], 84, (219, [62, 96], 440), [0, 9, 21, 24, 30, 45, 60, 78], [(6, 21), (5, 49)], 200, 25, source="ice/ice-shatter", search="ice shatter"),
    "icicle": case("고드름 낙하", "-bits-draw", "icicle-stubs", "토막 난 고드름 부스러기", [4, 17, 53], 33, [30, 36, 50], 78, (150, [75, 106], 416), [0, 18, 30, 33, 42, 54, 69], [(11, 43), (4, 18), (4, 29)], 90, 26, offered=["재제작 · 결을 따라 부서지는 고드름"]),
}


def style_kept(browser, base, target):
    """The strength of the style is turned down in the file of the new drawing. The picture is the same, the number is saved, and in the same work without the version, from before there were any, the original has that strength."""
    page = open_page(browser)
    page.goto(f"{base}/tools/{tool}/compare.html?effect=spikes&seed=17&frame=48")
    page.wait_for_selector("main[data-counted]")
    with page.expect_download() as download:
        page.click('[data-review="smoke/candidate"]')
    sent = json.loads(Path(download.value.path()).read_text(encoding="utf-8"))
    was = sent["cues"][0]["options"]["quality"]
    prints = """async docs=>{
      const {compileGuidedDocument,parseGuidedDocument}=await import('/src/core/guided-authoring.js'),{renderProject}=await import('/src/core/runtime.js');
      return docs.map(doc=>{const {project}=compileGuidedDocument(parseGuidedDocument(JSON.stringify(doc))).recipe.assets[0];return [43,52,60,70].map(n=>[...renderProject(project,n/30,{planesOnly:true}).frame.color].filter(Boolean).join()).join('|');});
    }"""
    weaker = json.loads(json.dumps(sent))
    weaker["cues"][0]["options"]["quality"] = dict(was, strength=40)
    file = Path(target)/"spikes-weaker.guided.json"
    file.write_text(json.dumps(weaker, ensure_ascii=False), encoding="utf-8")
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file", str(file))
    page.wait_for_function("vfxEasy.document.cues.length===1")
    ready(page)
    assert doc(page)["cues"][0]["options"]["quality"]["strength"] == 40 and page.input_value(version) == "blade-splinters"
    open_work(page, without_version(weaker))
    ready(page)
    plain = doc(page)
    assert plain["cues"][0]["options"]["quality"]["strength"] == 40 and page.input_value(version) == "" and page.is_enabled("#layer-quality")
    page.click("#undo")
    ready(page)
    assert doc(page) == weaker and page.input_value(version) == "blade-splinters" and page.is_disabled("#layer-quality")
    full = json.loads(json.dumps(plain))
    full["cues"][0]["options"]["quality"] = was
    new, new_weaker, old_weaker, old = page.evaluate(prints, [sent, weaker, plain, full])
    assert new == new_weaker and len({new, old_weaker, old}) == 3
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS 얼음 가시 the strength of the style stays in the file and works in an old save with the original")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # ICE_BATCH=freeze:page,freeze:files checks a half of one of them, so they can run beside each other.
    for wanted in os.getenv("ICE_BATCH", ",".join(effects)).split(","):
        key, _, half = wanted.partition(":")
        case = effects[key]
        if half != "files":
            compare_page(browser, base, tool, key, case, [e["name"] for e in effects.values()])
        if half != "page":
            for kind, form in (("whole", "candidate"), ("smoke", "candidate"), ("whole", "original")):
                work_file(browser, base, target, tool, key, case, kind, form)
            for form in case["pair_forms"]:
                pair_file(browser, base, target, tool, key, case, form)
            if key == "spikes":
                style_kept(browser, base, target)
            print("PASS", case["name"], "work files: same picture as the comparison, the way back, reload, save, sheet, 4 files with the confirmed frost of the nova")
            if "part" in case:
                chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
