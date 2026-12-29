"""The first five of the water: the wave that breaks and its foam, the column of the geyser, the jet that springs back after a splash and the stream of the water jet. All five are looked at under the same conditions: the original, the new drawing and the picture without the layer, before both backgrounds, with and without light, at three scales, still and playing. The lists offer the wave and the stream, chosen by hand as a material, as a layer and in the complete effect as well, and the wave with its foam in the complete effect alone. The others are under review, so no list offers them. All files open in the editor with the same picture, go back to the original, and are saved, reopened and exported. One more page puts the foam beside the wave. The picture without the layer has no file, and the page says why."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from second_draft_checks import playing_link
from smoke_compare_checks import SETTLED, bordering, cards, chosen_everywhere, one_round, state_of, work_file
from smoke_masses_checks import capture, errors, open_page

tool, reviewed = "water-batch-1", " · 검토 중"


def case(name, tab, layer, edition, label, seeds, frames, length, view, stages, borders, links, **more):
    """`view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest."""
    width, corner, close = view
    return dict(name=name, tab=tab, layer=layer, edition=edition, label=label if more.get("state") == "approved" else label+reviewed, seeds=seeds, frames=frames, length=length, width=width, corner=corner, close=close, stages=stages, borders=borders, links=links, layers=1, **more)


body, jet, both = "속이 파여 말리는 파도", "끝이 갈라지는 물줄기", "속이 파여 말리는 파도와 뜯겨 넘어가는 거품"
wave = dict(seeds=[6, 17, 53], length=96, borders=[(1, 5), (7, 50), (13, 57), (1, 37)])
burst = dict(stages=[0, 36, 39, 45, 51, 57, 66, 81], frames=[41, 50, 56], first=44, light=False, **wave)
effects = {
    "wave": case("부서지는 파도", "부서지는 파도 · 몸통", "-body", "hollow-wave", body, state="approved", part="water/wave-crash#body", search="wave crash", listed=[body], offered=[body, both], frames=[18, 30, 38], view=(220, [110, 76], 480), stages=[0, 9, 18, 24, 30, 36, 42, 51, 66, 90], links=27, first=30, light=False, **wave),
    "foam": case("부서지는 파도", "부서지는 파도 · 거품", "-billow", "torn-foam", "뜯겨 넘어가는 거품", offered=[body, both], view=(220, [110, 76], 464), links=25, **burst),
    "column": case("간헐천", "간헐천", "-column", "surging-column", "갈래로 치솟는 물기둥", [4, 17, 53], [40, 60, 86], 150, (188, [94, 140], 384), [0, 33, 36, 39, 45, 60, 78, 90, 96, 120], [(15, 63), (6, 67), (17, 65), (1, 6)], 27, first=50, light=True),
    "spring": case("물 튀김", "물 튀김", "-jet", "necked-jet", "목이 잘록한 솟는 물줄기", [3, 17, 53], [16, 18, 22], 75, (150, [75, 80], 320), [0, 12, 15, 18, 21, 24, 30, 45], [(2, 37), (1, 0), (7, 29), (1, 5)], 26, first=18, light=True),
    "stream": case("물 분사", "물 분사", "-pixels", "frayed-stream", jet, [3, 17, 53], [3, 12, 25], 30, (196, [24, 24], 688), [0, 3, 9, 15, 21, 27], [(1, 0), (1, 13), (5, 2)], 30, first=8, light=False, state="approved", part="water/water-jet#pixels", search="water jet", listed=[jet], offered=[jet]),
    # Beside the version of the other layer. What stands on the left goes back to the original too, which `plain` draws.
    "both": case("부서지는 파도 · 둘 함께", "부서지는 파도 · 둘 함께", "-billow", "torn-foam", "뜯겨 넘어가는 거품", state="whole", part="water/wave-crash#billow", search="wave crash", listed=[], offered=[body, both], view=(220, [110, 76], 480), links=21, whole=("hollow-wave", "hollow-wave-torn-foam"), whole_label=both,
                 plain="foam", left="확정된 파도 몸통", based="확정판 ‘"+body+"’ 포함", **burst),
}


def page_of(browser, base, key, case):
    page, url = open_page(browser, 1440, 1000), f"{base}/tools/{tool}/compare.html"
    settle = lambda: page.wait_for_selector(SETTLED)
    # With several windows open Chrome now and then gives a canvas back with a few pixels wrong, though the page
    # handed it the same numbers. So a picture counts once it was read the same twice in a row.
    shots = lambda: page.evaluate("""()=>{const read=c=>{let was=c.toDataURL();for(let n=0;n<5;n++){const now=c.toDataURL();if(now===was)return now;was=now;}throw Error('never read the same twice')};
      return Object.fromEntries([...document.querySelectorAll('canvas')].map(c=>[[c.dataset.kind,c.dataset.form,c.dataset.back].join('/'),read(c)]))}""")
    counts = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.numbers')].map(o=>[o.dataset.kind+'/'+o.parentElement.dataset.form,Object.fromEntries(Object.entries(o.dataset).map(([k,v])=>[k,Number(v)]))]))")
    forms = ["original", "candidate", "hidden"]
    page.goto(url)
    settle()
    assert page.locator("#effects button").all_inner_texts() == [e["tab"] for e in effects.values()]
    page.click(f'#effects button[value="{key}"]')
    settle()
    assert page.url.endswith(f"?effect={key}&seed={case['seeds'][0]}&frame={case['first']}")
    assert page.locator("canvas:visible").count() == 4*len(forms) and page.locator("canvas").first.bounding_box()["width"] == case["width"]
    # What the page says of the drawing is true: a list offers it, or none does.
    captions = [text.split("\n") for text in page.locator("figcaption:visible").all_inner_texts()]
    last = ["이 재료를 숨긴 그림", "전체에서 무엇이 달라지는지 보는 기준"]
    assert captions == [[case.get("left", "원본"), case.get("based", "지금 쓰이는 그림")], [case["label"].removesuffix(reviewed), state_of(page, case)], last], captions
    files = page.evaluate("()=>[...document.querySelectorAll('#files button')].map(b=>b.dataset.review)")
    # The picture on the right is no file, and that is said above the buttons.
    assert files == ["whole/candidate", "smoke/candidate", "whole/original", "smoke/original"], files
    assert "숨김" not in page.inner_text("#files") and "그래서 받기 단추도 없습니다." in page.inner_text("#use")
    assert ("오른쪽은 완성 효과에서" in page.inner_text("#about")) == (key != "both") and "48 이상 다른 칸" in page.inner_text("main") and "48 넘게" not in page.inner_text("main")
    capture(page, f"{tool}-{key}-compare-full")
    for seed in case["seeds"]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in case["frames"]:
            page.locator("#time").fill(str(frame))
            settle()
            now, said = shots(), counts()
            for kind in ("smoke", "whole"):
                for back in ("dark", "bright"):
                    assert len({now[f"{kind}/{form}/{back}"] for form in forms}) == len(forms), (seed, frame, kind, back)
            assert said["whole/hidden"]["color"] > 0 and said["smoke/original"]["cells"] > 0, (seed, frame, said)
            assert said["smoke/candidate"]["light"] == said["whole/candidate"]["light"] == 0 and said["smoke/candidate"]["color"] > 40, (seed, frame, said)
    # The light is the original's on both sides, and none is left where the layer is hidden.
    page.click(f'#presets button[value="{case["seeds"][0]}"]')
    page.locator("#time").fill(str(case["first"]))
    settle()
    page.uncheck("#light")
    bare = shots()
    page.check("#light")
    lit = shots()
    for form in forms:
        assert (bare[f"smoke/{form}/dark"] != lit[f"smoke/{form}/dark"]) == (case["light"] and form != "hidden"), form
    # What is on screen stays in the link.
    for extra in ["", "&light=0", "&zoom=2", "&light=0&zoom=4", "&speed=0.25"]:
        link = f"?effect={key}&seed={case['seeds'][1]}&frame={case['frames'][1]}{extra}"
        page.goto(url+link)
        settle()
        still = shots()
        page.reload()
        settle()
        assert page.url.endswith(link) and shots() == still and page.is_checked("#light") == ("light" not in extra), extra
        assert page.locator("canvas").first.bounding_box()["width"] == (case["close"] if extra.endswith("4") else case["width"]*2 if "zoom" in extra else case["width"]), extra
        if "zoom" in extra:
            capture(page, f"{tool}-{key}-zoom{extra[-1]}-full")
    links = page.evaluate("()=>[...document.querySelectorAll('.scenes a')].map(a=>a.getAttribute('href'))")
    assert len(links) == case["links"] and sum("play=1" in l for l in links) == 3 and all(l.startswith(f"?effect={key}&") for l in links), len(links)
    for link in [l for l in links if "play" not in l]:
        page.goto(url+link)
        settle()
        assert page.url.endswith(link), link
    page.goto(url+f"?effect={key}&seed={case['seeds'][0]}&frame=0&play=1")
    page.wait_for_function("document.querySelector('#play').textContent==='Ⅱ 일시 정지'", timeout=60000)
    seconds, seen, longest = page.evaluate(one_round)
    assert abs(seconds-case["length"]/30) < .1 and seen >= case["length"]-3 and longest < 120, (seconds, seen, longest)
    page.click("#play")
    settle()
    playing_link(page, url, settle, case["seeds"][1], 5, "", f"effect={key}&")
    for seed, frame in case["borders"]:
        page.goto(url+f"?effect={key}&seed={seed}&frame={frame}")
        settle()
        found = page.evaluate(bordering, [tool, key, seed, frame])
        for canvas, drawn_cells, shown_cells, size in found:
            assert shown_cells == drawn_cells and size == 1, (seed, frame, canvas, drawn_cells, shown_cells, size)
    for width in [1920, 1140, 820, 740, 390]:
        page.set_viewport_size({"width": width, "height": 900})
        for scale in ["1", "2", "4"]:
            page.select_option("#zoom", scale)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, scale)
            for over, room, stands in page.evaluate(cards, [tool, key, int(scale)]):
                assert 0 < stands < room, (width, scale, over, room, stands)
        page.select_option("#zoom", "1")
    capture(page, f"{tool}-{key}-compare-390")
    page.close()
    print("PASS", case["tab"], "comparison and", len(links), "links, one round", round(seconds, 3), "s,", seen, "of", case["length"], "frames seen, longest wait", longest, "ms")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # WATER_BATCH_1=wave:page,wave:files checks a half of one of them, so they can run beside each other.
    for wanted in os.getenv("WATER_BATCH_1", ",".join(effects)).split(","):
        key, _, half = wanted.partition(":")
        case = effects[key]
        if half != "files":
            page_of(browser, base, key, case)
        if half != "page":
            for kind, form in (("whole", "candidate"), ("smoke", "candidate"), ("whole", "original")):
                work_file(browser, base, target, tool, key, case, kind, form)
            print("PASS", case["tab"], "work files: same picture as the comparison, the way back, reload, save and sheet")
            # One that is confirmed is chosen by hand as well, without a file.
            if "part" in case:
                chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
