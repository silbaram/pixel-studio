"""The first five of the magic: what winds into a charged hand, what turns round the orb, the head of the bolts and the two waves that are let go. All five are looked at under the same conditions: the original, the new drawing and the picture without the layer, before both backgrounds, with and without light, at three scales, still and playing. The lists offer the strands and the orbits, chosen by hand as a material, as a layer and in the complete effect as well, and the pulse in the complete effect alone. The others are under review, so no list offers them. All files open in the editor with the same picture, go back to the original, and are saved, reopened and exported. The picture without the layer is the complete effect with the calls of that layer passed over, which is no file, and the page says so."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from second_draft_checks import playing_link
from smoke_compare_checks import SETTLED, bordering, cards, chosen_everywhere, one_round, state_of, work_file
from smoke_masses_checks import capture, errors, open_page

tool, reviewed = "magic-batch-1", " · 검토 중"


def case(name, tab, layer, edition, label, seeds, frames, length, view, stages, borders, links, **rest):
    """`view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest."""
    width, corner, close = view
    # One that only the complete effect offers is still under review as a layer.
    if rest.get("state") == "whole":
        rest = dict(rest, whole=("", edition), whole_label=label, listed=[], offered=[label])
    return dict(name=name, tab=tab, layer=layer, edition=edition, label=label if rest.get("state") == "approved" else label+reviewed, seeds=seeds, frames=frames, length=length, width=width, corner=corner, close=close, stages=stages, borders=borders, links=links, **{"light": False, "layers": 1, **rest})


# The slider of the editor goes by hundredths of a second, so every third frame is one to the point: the scenes are those.
trails, strands = "꼬리를 끄는 궤도", "감겨 모이는 마력 줄기"
effects = {
    "strands": case("주문 충전", "모임 · 주문 충전", "-ring-at", "gathered-strands", strands, [5, 17, 53], [3, 15, 36], 48, (140, [64, 80], 288), [3, 6, 9, 15, 21, 27, 36, 45], [(5, 4), (17, 4), (5, 28), (1, 16)], 23, first=8, light=True, state="approved", part="arcane/spell-charge#ring-at", search="spell charge", listed=[strands], offered=[strands]),
    "orbits": case("마력 구체", "순환 · 마력 구체", "-ring", "orbit-trails", trails, [6, 17, 5], [9, 21, 51], 72, (108, [54, 108], 272), [3, 9, 21, 30, 39, 51, 60, 69], [(6, 0), (6, 44), (6, 40)], 21, first=20, light=True, effect="pixelfx-arcane-orb", state="approved", part="arcane/arcane-orb#ring", search="arcane orb", listed=[trails], offered=[trails]),
    "bolt": case("연속 마법탄", "방출 · 연속 마법탄", "-head", "pointed-bolt", "앞이 뾰족한 마법탄", [3, 17, 5], [6, 18, 27], 53, (236, [12, 92], 664), [3, 6, 9, 15, 18, 24, 27, 33], [(6, 26), (6, 28), (53, 24), (3, 2)], 24, first=18, light=True),
    "pulse": case("마력 폭발", "방출 · 마력 폭발", "-ring", "torn-pulse", "찢기며 번지는 파동", [9, 17, 5], [9, 21, 33], 54, (208, [104, 132], 544), [3, 9, 12, 15, 21, 27, 33, 39], [(17, 22), (4, 22), (9, 8)], 23, first=12, state="whole", part="arcane/mana-burst#ring", search="mana burst"),
    "surge": case("마법진 발동", "방출 · 마법진 발동", "-pixels", "floor-surge", "바닥을 훑는 빛 물결", [6, 17, 5], [48, 54, 57], 117, (200, [100, 192], 656), [30, 48, 51, 54, 57, 60, 75, 90], [(6, 46), (6, 50), (17, 47)], 22, first=50),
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
    # What can be told in the whole, counted from the pixels of the canvases themselves: beside the one without the layer.
    told = lambda: page.evaluate("""()=>Object.fromEntries(['original','candidate'].map(form=>[form,['dark','bright'].map(back=>{
      const read=form=>{const c=document.querySelector(`canvas[data-kind="whole"][data-form="${form}"][data-back="${back}"]`);return c.getContext('2d').getImageData(0,0,c.width,c.height).data;},a=read(form),b=read('hidden');
      let n=0;for(let i=0;i<a.length;i+=4)n+=[0,1,2].some(k=>Math.abs(a[i+k]-b[i+k])>=48);return n;})]))""")
    said_so = lambda said: {form: [int(said["smoke/"+form][key]) for key in ("wholeDark", "wholeBright")] for form in forms[:2]}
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
    assert captions == [["원본", "지금 쓰이는 그림"], [case["label"].removesuffix(reviewed), state_of(page, case)], last], captions
    files = page.evaluate("()=>[...document.querySelectorAll('#files button')].map(b=>b.dataset.review)")
    # The picture on the right is no file, and that is said above the buttons.
    assert files == ["whole/candidate", "smoke/candidate", "whole/original", "smoke/original"], files
    assert "숨김" not in page.inner_text("#files") and "그래서 받기 단추도 없습니다." in page.inner_text("#use")
    assert "오른쪽은 완성 효과에서" in page.inner_text("#about") and "48 이상 다른 칸" in page.inner_text("main") and "48 넘게" not in page.inner_text("main")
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
            assert said_so(said) == told(), (seed, frame, said_so(said), told())
            assert said["whole/hidden"]["color"] > 0 and said["smoke/original"]["cells"] > 0, (seed, frame, said)
            assert said["smoke/candidate"]["light"] == said["whole/candidate"]["light"] == 0 and said["smoke/candidate"]["color"] > 25, (seed, frame, said)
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
    # MAGIC_BATCH_1=strands:page,strands:files checks a half of one of them, so they can run beside each other.
    for wanted in os.getenv("MAGIC_BATCH_1", ",".join(effects)).split(","):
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
