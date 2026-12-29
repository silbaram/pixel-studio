"""The first four of the wind: the dust at the foot of the tornado and the cloud on top of it, the air at the feet in the leaf storm and the bands of the blizzard. All four are looked at under the same conditions: the original, the new drawing and the picture without the layer, before both backgrounds, with and without light, at three scales, still and playing. The lists offer the air of the leaf storm and the bands of the blizzard, chosen by hand as a material, as a layer and in the complete effect as well. The others are under review, so no list offers them. All files open in the editor with the same picture, go back to the original, and are saved, reopened and exported. Two more pages put the cloud beside the new dust and the bands beside the snow that is confirmed. The lists offer each of the last two, and no complete effect with both. The picture without the layer has no file, and the page says why."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from second_draft_checks import playing_link
from smoke_compare_checks import SETTLED, bordering, cards, chosen_everywhere, one_round, state_of, work_file
from smoke_masses_checks import capture, errors, open_page

tool, reviewed = "wind-batch-1", " · 검토 중"


def case(name, tab, layer, edition, label, seeds, frames, length, view, stages, borders, links, **more):
    """`view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest."""
    width, corner, close = view
    return dict(name=name, tab=tab, layer=layer, edition=edition, label=label if more.get("state") else label+reviewed, seeds=seeds, frames=frames, length=length, width=width, corner=corner, close=close, stages=stages, borders=borders, links=links, layers=1, **more)


mist, bands, air = "바람에 감겨 흐르는 눈안개", "끊기지 않고 감기는 바람 띠", "발밑을 쓸고 도는 바람"
tornado = dict(seeds=[4, 17, 5], frames=[8, 24, 37], length=60, stages=[0, 9, 18, 27, 36, 45, 54, 57], borders=[(2, 6), (1, 37), (10, 44), (1, 0)], first=20, light=False)
blizzard = dict(seeds=[17, 53, 5], frames=[8, 24, 37], length=60, stages=[0, 9, 18, 27, 36, 45, 54, 57], borders=[(9, 1), (15, 21), (12, 32), (1, 0)], first=16, light=False, listed=[bands], offered=[mist, bands])
effects = {
    "dust": case("회오리바람", "회오리바람 · 흙먼지", "-solid", "swept-skirt", "발치에 쓸려 도는 흙먼지", view=(176, [88, 180], 352), links=30, **tornado),
    "cloud": case("회오리바람", "회오리바람 · 윗구름", "-crown", "coiled-cloud", "감겨 드는 구름 띠", view=(176, [88, 180], 512), links=30, **tornado),
    # Beside the version of the other layer. What stands on the left goes back to the original too, which `plain` draws.
    "twister": case("회오리바람 · 둘 함께", "회오리바람 · 둘 함께", "-crown", "coiled-cloud", "감겨 드는 구름 띠", view=(176, [88, 180], 512), links=27, whole=("swept-skirt", "swept-skirt-coiled-cloud"), whole_label="발치에 쓸려 도는 흙먼지와 감겨 드는 구름 띠"+reviewed,
                    plain="cloud", old_label="발치에 쓸려 도는 흙먼지"+reviewed, left="흙먼지 검토판", based="검토판 ‘발치에 쓸려 도는 흙먼지’ 포함", **tornado),
    "eddy": case("나뭇잎 폭풍", "나뭇잎 폭풍", "-swirl", "floor-eddy", air, [5, 17, 53], [6, 30, 45], 72, (120, [60, 88], 320), [0, 9, 18, 27, 36, 45, 54, 63, 69], [(2, 59), (1, 42), (1, 8), (1, 0)], 29, first=20, light=False, state="approved", part="nature/leaf-storm#swirl", search="leaf storm", listed=[air], offered=[air]),
    "gusts": case("눈보라 소용돌이", "눈보라 소용돌이 · 바람 띠", "-streaks", "long-gusts", bands, view=(120, [60, 104], 416), links=30, state="approved", part="ice/blizzard-vortex#streaks", search="blizzard vortex", **blizzard),
    # Beside the snow that is confirmed. The editor offers each of them, and no complete effect with both.
    "snow": case("눈보라 소용돌이 · 확정된 눈안개와", "눈보라 소용돌이 · 확정된 눈안개와", "-streaks", "long-gusts", bands, view=(120, [60, 104], 416), links=27, state="apart", whole=("swept-mist", "swept-mist-long-gusts"), whole_label="바람에 감겨 흐르는 눈안개와 끊기지 않고 감기는 바람 띠"+reviewed,
                 left="확정된 눈안개", based="확정판 ‘"+mist+"’ 포함", **blizzard),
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
    assert ("오른쪽은 완성 효과에서" in page.inner_text("#about")) == (key not in ("twister", "snow")) and "48 이상 다른 칸" in page.inner_text("main") and "48 넘게" not in page.inner_text("main")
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
    # WIND_BATCH_1=dust:page,dust:files checks a half of one of them, so they can run beside each other.
    for wanted in os.getenv("WIND_BATCH_1", ",".join(effects)).split(","):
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
