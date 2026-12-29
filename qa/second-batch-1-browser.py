"""The second drawings of five that were looked at and not confirmed: the dust and the cloud of the tornado, the clods of the dirt explosion, the head of the bolts and the wave of the magic circle, and two pages that put versions together. The original, the first drawing and the new one stand beside each other on the same seed and frame, before both backgrounds, with and without light, at three scales, still and playing. No list offers a first or a new one. What the page counts is counted once more from the pixels of its canvases. The files of all three open in the editor with the same picture, go back to the original, and are saved, reopened and exported."""
import os
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from second_draft_checks import playing_link
from smoke_compare_checks import SETTLED, bordering, cards, one_round, work_file
from smoke_masses_checks import capture, errors, open_page

tool, reviewed, forms = "second-batch-1", " · 검토 중", ["original", "first", "candidate"]


def case(tab, layer, first, title, seeds, frames, length, view, stages, borders, links, **rest):
    """`first` is the edition of the first drawing and `title` its name. `view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest."""
    width, corner, close = view
    return dict(name=tab, tab=tab, layer=layer, title=title, edition=first+"-2", label=title+" 2차"+reviewed, seeds=seeds, frames=frames, length=length, width=width, corner=corner, close=close, stages=stages, borders=borders, links=links,
                **{"layers": 1, "light": False, "earlier": dict(edition=first, label=title+reviewed, **rest.pop("before", {})), **rest})


# The slider of the editor goes by hundredths of a second, so every third frame is one to the point: the scenes are those.
tornado = dict(length=60, stages=[0, 9, 18, 27, 36, 45, 54, 57], borders=[(2, 6), (1, 37), (10, 44), (1, 0)])
dirt = dict(length=108, view=(260, [128, 201], 528), seeds=[22, 31, 3], frames=[24, 32, 60], stages=[3, 9, 18, 27, 36, 45, 60, 75, 84], borders=[(5, 21), (2, 12), (17, 31), (22, 32)], first_frame=32)
dust, cloud, clod = "발치에 쓸려 도는 흙먼지", "감겨 드는 구름 띠", "부스러지며 떨어지는 흙덩이"
effects = {
    "dust": case("회오리바람 · 흙먼지", "-solid", "swept-skirt", dust, [40, 13, 5], [8, 18, 37], view=(176, [88, 180], 352), links=25, first_frame=18, extra="covered", **tornado),
    "cloud": case("회오리바람 · 윗구름", "-crown", "coiled-cloud", cloud, [25, 34, 5], [8, 30, 41], view=(176, [88, 180], 512), links=25, first_frame=30, extra="covered", **tornado),
    "twister": case("회오리바람 · 둘 함께", "-crown", "coiled-cloud", cloud, [40, 25, 5], [8, 18, 37], view=(176, [88, 180], 512), links=24, first_frame=18, extra="covered", whole=("", "swept-skirt-2-coiled-cloud-2"), whole_label=f"{dust} 2차와 {cloud} 2차"+reviewed,
                    before=dict(whole=("", "swept-skirt-coiled-cloud"), whole_label=f"{dust}와 {cloud}"+reviewed), **tornado),
    "clods": case("흙 폭발", "-rock", "crumbling-clods", clod, links=18, offered=["솟는 흙먼지", "떨어진 자리마다 이는 흙먼지", "솟는 흙먼지와 떨어진 자리마다 이는 흙먼지"], **dirt),
    "blast": case("흙 폭발 · 확정된 먼지와", "-rock", "crumbling-clods", clod, links=18, layers=10, kept=["rising-dirt", "landing-dust"], left="확정된 먼지", based="확정판 ‘솟는 흙먼지’, 확정판 ‘떨어진 자리마다 이는 흙먼지’ 포함", **dirt),
    "bolt": case("방출 · 연속 마법탄", "-head", "pointed-bolt", "앞이 뾰족한 마법탄", [9, 39, 3], [6, 16, 27], 53, (236, [12, 92], 664), [3, 6, 9, 15, 18, 24, 27, 33], [(6, 26), (6, 28), (53, 24), (3, 2)], 19, first_frame=16, light=True),
    "surge": case("방출 · 마법진 발동", "-pixels", "floor-surge", "바닥을 훑는 빛 물결", [1, 46, 5], [47, 50, 57], 117, (200, [100, 192], 656), [30, 48, 51, 54, 57, 60, 75, 90], [(6, 46), (6, 50), (17, 47), (1, 60)], 19, first_frame=47, extra="cliffs"),
}
# What can be told of the layer in the whole, counted from the pixels of the canvas and the picture without the layer.
told = """async ([tool,name,seed,n])=>{
  const {around,backs,impactDrawing,picture}=await import('/tools/'+tool+'/drawings.js'),{left,top}=(await import('/tools/'+tool+'/views.js')).views[name][1];
  return Object.fromEntries(['original','first','candidate'].map(form=>{
    const {rest}=around(name,seed,form)(n),d=impactDrawing(name,'whole',seed,form);
    return [form,Object.keys(backs).map(back=>{
      const c=document.querySelector(`canvas[data-kind="whole"][data-form="${form}"][data-back="${back}"]`),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=picture(rest,back);
      const none=picture({w:1,h:1,color:new Uint32Array(1),light:new Uint32Array(1)},back);
      let n=0;
      for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
        const u=x-left+d.x,v=y-top+d.y,is=u>=0&&v>=0&&u<rest.w&&v<rest.h,i=(y*c.width+x)*4,j=(v*rest.w+u)*4;
        n+=[0,1,2].some(k=>Math.abs(a[i+k]-(is?b[j+k]:none[k]))>=48);
      }
      return n;
    })];
  }));
}"""


def page_of(browser, base, key, case):
    page, url = open_page(browser, 1440, 1000), f"{base}/tools/{tool}/compare.html"
    settle = lambda: page.wait_for_selector(SETTLED)
    # A picture counts once it was read the same twice in a row: with several windows open Chrome now and then gives a canvas back with a few pixels wrong.
    shots = lambda: page.evaluate("""()=>{const read=c=>{let was=c.toDataURL();for(let n=0;n<5;n++){const now=c.toDataURL();if(now===was)return now;was=now;}throw Error('never read the same twice')};
      return Object.fromEntries([...document.querySelectorAll('canvas')].map(c=>[[c.dataset.kind,c.dataset.form,c.dataset.back].join('/'),read(c)]))}""")
    counts = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.numbers')].map(o=>[o.dataset.kind+'/'+o.parentElement.dataset.form,Object.fromEntries(Object.entries(o.dataset).map(([k,v])=>[k,Number(v)]))]))")
    page.goto(url)
    settle()
    assert page.locator("#effects button").all_inner_texts() == [e["tab"] for e in effects.values()], page.locator("#effects button").all_inner_texts()
    page.click(f'#effects button[value="{key}"]')
    settle()
    assert page.url.endswith(f"?effect={key}&seed={case['seeds'][0]}&frame={case['first_frame']}"), page.url
    assert page.locator("canvas:visible").count() == 4*len(forms) and page.locator("canvas").first.bounding_box()["width"] == case["width"]
    # No picture is said to be confirmed, and each says which one it is.
    captions, main = [text.split("\n") for text in page.locator("figcaption:visible").all_inner_texts()], page.inner_text("main")
    assert captions == [[case.get("left", "원본"), case.get("based", "지금 쓰이는 그림")], [case["title"], "1차 · 확정하지 않음"], [case["title"]+" 2차", "검토 중 · 편집기 목록에는 없음"]], captions
    assert page.inner_text("#state") == "검토 중 · 미확정" and page.is_visible("#state") and "선택판" not in main and "추천" not in main
    assert "모두 확정하지 않아 그림 버전 목록에 나오지 않습니다." in page.inner_text("#use") and "48 이상 다른 칸" in main
    files = page.evaluate("()=>[...document.querySelectorAll('#files button')].map(b=>b.dataset.review)")
    assert files == ["whole/candidate", "smoke/candidate", "whole/original", "smoke/original", "whole/first", "smoke/first"], files
    capture(page, f"{tool}-{key}-compare-full")
    for seed in case["seeds"]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in case["frames"]:
            page.locator("#time").fill(str(frame))
            settle()
            now, said, seen = shots(), counts(), page.evaluate(told, [tool, key, seed, frame])
            for kind in ("smoke", "whole"):
                for back in ("dark", "bright"):
                    assert len({now[f"{kind}/{form}/{back}"] for form in forms}) == len(forms), (seed, frame, kind, back)
            for form in forms:
                own = said["smoke/"+form]
                assert [own["wholeDark"], own["wholeBright"]] == seen[form], (seed, frame, form, own, seen[form])
                assert own["light"] == said["whole/"+form]["light"] == 0 and own["cells"] > 0, (seed, frame, form)
                words = page.inner_text(f'[data-form="{form}"] .numbers[data-kind="smoke"]')
                assert (f"가려진 칸 {own['covered']:.0f}" in words, f"곧게 선 모서리 {own['cliffs']:.0f}" in words) == (case.get("extra") == "covered", case.get("extra") == "cliffs"), words
                assert own["light"] == 0 and (own["color"] > 25) == (form != "original"), (seed, frame, form, own)
    page.click(f'#presets button[value="{case["seeds"][0]}"]')
    page.locator("#time").fill(str(case["first_frame"]))
    settle()
    page.uncheck("#light")
    bare = shots()
    page.check("#light")
    lit = shots()
    for form in forms:
        assert (bare[f"smoke/{form}/dark"] != lit[f"smoke/{form}/dark"]) == case["light"], form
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
    assert len(links) == case["links"] and sum("play=1" in l for l in links) == 4 and all(l.startswith(f"?effect={key}&") for l in links), len(links)
    for link in [l for l in links if "play" not in l]:
        page.goto(url+link)
        settle()
        assert page.url.endswith(link), link
    # Any other seed that is typed in is drawn and stays in the link.
    page.fill("#seed", "918273")
    page.locator("#seed").press("Enter")
    settle()
    assert "&seed=918273&" in page.url and len(set(shots().values())) >= 8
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
    # The record and the pages of the first look are there.
    for target in page.evaluate("()=>[...document.links].map(a=>a.href).filter(h=>/SECOND-BATCH-1|batch-1.compare/.test(h)&&!h.includes('second-batch-1/'))"):
        assert page.request.get(target).ok, target
    page.close()
    print("PASS", case["tab"], "comparison and", len(links), "links, one round", round(seconds, 3), "s,", seen, "of", case["length"], "frames seen, longest wait", longest, "ms")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # SECOND_BATCH_1=dust:page,dust:files checks a half of one of them, so they can run beside each other.
    for wanted in os.getenv("SECOND_BATCH_1", ",".join(effects)).split(","):
        key, _, half = wanted.partition(":")
        case = effects[key]
        if half != "files":
            page_of(browser, base, key, case)
        if half != "page":
            for kind, form in (("whole", "candidate"), ("smoke", "candidate"), ("whole", "first"), ("smoke", "first"), ("whole", "original")):
                work_file(browser, base, target, tool, key, case, kind, form)
            print("PASS", case["tab"], "work files: same picture as the comparison, the way back, reload, save and sheet")
    assert not errors, errors
