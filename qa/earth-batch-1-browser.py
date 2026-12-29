"""The first six of the earth: the stones and the cracks of the ground slam, the cracks of the heavy landing, the clods of the dirt explosion, the stones of the earth spike and the slabs of the quake. All six are looked at under the same conditions: the original, the new drawing and the picture without the layer, before both backgrounds, with and without light, at three scales, still and playing. The lists offer the cracks of both, chosen by hand as a material, as a layer and in the complete effect as well. The others are under review, so no list offers them. All files open in the editor with the same picture, go back to the original, and are saved, reopened and exported. Five more pages put them as layers beside the dust that is confirmed in the same effect, which stays in the list. The picture without the layer has no file there where the whole is the complete effect, and the page says why."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from second_draft_checks import playing_link
from smoke_compare_checks import SETTLED, bordering, cards, chosen_everywhere, one_round, state_of, work_file
from smoke_masses_checks import capture, errors, open_page

tool, reviewed = "earth-batch-1", " · 검토 중"


def case(name, tab, layer, edition, label, seeds, frames, length, view, stages, borders, links, more={}, **rest):
    """`view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest."""
    width, corner, close = view
    return dict(name=name, tab=tab, layer=layer, edition=edition, label=label if {**rest, **more}.get("state") else label+reviewed, seeds=seeds, frames=frames, length=length, width=width, corner=corner, close=close, stages=stages, borders=borders, links=links, **{"light": False, "together": False, "layers": 1, **rest, **more})


slam = dict(name="지면 강타", length=96, view=(272, [136, 154], 480), seeds=[5, 17, 53], stages=[3, 12, 18, 27, 36, 45, 60, 75])
landing = dict(name="무거운 착지", length=48, view=(164, [82, 30], 288), seeds=[14, 17, 5], stages=[3, 6, 12, 18, 24, 30, 36, 42])
dirt = dict(name="흙 폭발", length=108, view=(260, [128, 201], 528), seeds=[3, 17, 5], stages=[3, 9, 18, 27, 36, 45, 60, 75, 84])
spike = dict(name="대지 가시", length=102, view=(274, [137, 127], 528), seeds=[5, 17, 53], stages=[15, 18, 27, 42, 60, 66, 72, 84, 93])
quake = dict(name="지진", length=93, view=(264, [132, 71], 560), seeds=[12, 17, 5], stages=[9, 18, 27, 36, 48, 60, 69, 75])
split, underfoot = "한가운데서 갈라지는 지면", "발밑에서 갈라지는 지면"
stones = dict(slam, layer="-rock", edition="slam-stones", label="각지게 깨져 튀는 바위 조각", frames=[12, 27, 45], first=18, borders=[(17, 29), (53, 11), (9, 29), (5, 8)])
cracks = dict(slam, layer="-line", edition="slam-cracks", label=split, frames=[6, 27, 60], first=27, borders=[(16, 3), (53, 4), (5, 4)])
feet = dict(landing, layer="-line", edition="landing-cracks", label=underfoot, frames=[6, 24, 36], first=24, borders=[(14, 3), (15, 3), (30, 2)])
clods = dict(dirt, layer="-rock", edition="crumbling-clods", label="부스러지며 떨어지는 흙덩이", frames=[9, 27, 60], first=12, borders=[(5, 21), (2, 12), (17, 31)])
rubble = dict(spike, layer="-draw-rock", edition="spike-rubble", label="면이 보이는 바위 파편", frames=[18, 60, 84], first=60, borders=[(1, 25), (53, 20), (13, 27)])
slabs = dict(quake, layer="-draw-rock", edition="heaved-slabs", label="제각각 솟아 기운 땅 조각", frames=[18, 36, 69], first=27, borders=[(2, 29), (9, 6), (13, 28)])


def beside(own, layers, kept, left, based, links, checked, **more):
    """The same drawing in a file of all layers, beside what is confirmed."""
    tab = own["name"]+" · 확정된 먼지와"
    return case(**dict(own, name=tab, tab=tab, links=links, more=dict(together=True, layers=layers, kept=kept, left=left, based=based, checked=checked, **more)))


effects = {
    "stones": case(tab="지면 강타 · 바위 조각", links=23, offered=["달려 나가는 먼지", split], **stones),
    "cracks": case(tab="지면 강타 · 균열", links=24, state="approved", part="impacts/ground-slam#line", search="ground slam", listed=[split], offered=["달려 나가는 먼지", split], **cracks),
    "landing": case(tab="무거운 착지", links=22, state="approved", part="impacts/heavy-landing#line", search="heavy landing", listed=[underfoot], offered=["발밑에서 밀려난 먼지", underfoot], **feet),
    "clods": case(tab="흙 폭발", links=23, offered=["솟는 흙먼지", "떨어진 자리마다 이는 흙먼지", "솟는 흙먼지와 떨어진 자리마다 이는 흙먼지"], **clods),
    "rubble": case(tab="대지 가시", links=24, offered=["뚫고 나온 흙먼지"], **rubble),
    "slabs": case(tab="지진", links=23, offered=["갈라진 틈의 먼지"], **slabs),
    "slam": beside(stones, 16, ["rolling-front", "slam-cracks"], "확정된 먼지와 균열", "확정판 ‘달려 나가는 먼지’, 확정판 ‘한가운데서 갈라지는 지면’ 포함", 21, (52, 17, [161, 244], [133, 161])),
    "landed": beside(feet, 8, ["stamped-dust"], "확정된 먼지", "확정판 ‘발밑에서 밀려난 먼지’ 포함", 20, (13, 7, [43, 68], [62, 89]), state="approved", listed=[underfoot], offered=[underfoot]),
    "blast": beside(clods, 10, ["rising-dirt", "landing-dust"], "확정된 먼지", "확정판 ‘솟는 흙먼지’, 확정판 ‘떨어진 자리마다 이는 흙먼지’ 포함", 21, (22, 32, [172, 374], [155, 223])),
    "pierced": beside(rubble, 13, ["breach-dust"], "확정된 먼지", "확정판 ‘뚫고 나온 흙먼지’ 포함", 22, (37, 12, [414, 449], [368, 397])),
    "rift": beside(slabs, 9, ["rift-dust"], "확정된 먼지", "확정판 ‘갈라진 틈의 먼지’ 포함", 21, (12, 27, [369, 541], [366, 509])),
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
    together = case["together"]
    captions = [text.split("\n") for text in page.locator("figcaption:visible").all_inner_texts()]
    last = ["이 재료를 숨긴 그림", "전체에서 무엇이 달라지는지 보는 기준"]
    assert captions == [[case.get("left", "원본"), case.get("based", "지금 쓰이는 그림")], [case["label"].removesuffix(reviewed), state_of(page, case)], last], captions
    files = page.evaluate("()=>[...document.querySelectorAll('#files button')].map(b=>b.dataset.review)")
    # The picture on the right is no file, and that is said above the buttons.
    assert files == ["whole/candidate", "smoke/candidate", "whole/original", "smoke/original"], files
    assert "숨김" not in page.inner_text("#files") and ("그래서 받기 단추도 없습니다." in page.inner_text("#use")) == (not together) and ("전체 파일은 왼쪽도 "+case.get("left", "원본") in page.inner_text("#use")) == together
    assert ("오른쪽은 완성 효과에서" in page.inner_text("#about")) == (not together) and "48 이상 다른 칸" in page.inner_text("main") and "48 넘게" not in page.inner_text("main")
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
            # Where the clods of the complete effect fade, a few dots lie elsewhere than in its layers: tests/earth-batch-1.test.mjs.
            off = max(abs(a-b) for form in forms[:2] for a, b in zip(said_so(said)[form], told()[form]))
            assert off <= (16 if key == "clods" and frame >= 60 else 0), (seed, frame, said_so(said), told())
            assert said["whole/hidden"]["color"] > 0 and said["smoke/original"]["cells"] > 0, (seed, frame, said)
            assert said["smoke/candidate"]["light"] == said["whole/candidate"]["light"] == 0 and said["smoke/candidate"]["color"] > 25, (seed, frame, said)
    # The scene on which the independent check found the numbers of another picture.
    if case["together"]:
        seed, frame, *seen = case["checked"]
        page.goto(url+f"?effect={key}&seed={seed}&frame={frame}")
        settle()
        assert told() == said_so(counts()) == dict(zip(forms, seen)), (seed, frame, told(), counts())
        assert all(f"전체 안에서 어두운 배경 {dark}, 밝은 배경 {bright}" in page.inner_text(f'[data-form="{form}"] .numbers[data-kind="smoke"]') for form, (dark, bright) in zip(forms, seen))
        page.goto(url+f"?effect={key}&seed={case['seeds'][0]}&frame={case['first']}")
        settle()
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
    # EARTH_BATCH_1=stones:page,stones:files checks a half of one of them, so they can run beside each other.
    for wanted in os.getenv("EARTH_BATCH_1", ",".join(effects)).split(","):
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
