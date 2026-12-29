"""The second five of the ice: the wake and the vapour of the ice lance, the large flakes of the snowflake burst, the edges of the shattered block and the vapour round the frozen body. All five are looked at under the same conditions: the original, the new drawing and the picture without the layer, before both backgrounds, with and without light, at three scales, still and playing. The flakes keep their original, and their page has no new drawing and no file of one. The lists offer the wake and both vapours, chosen by hand as a material, as a layer and in the complete effect as well. The edges are under review, so no list offers them. All files open in the editor with the same picture, go back to the original, and are saved, reopened and exported. Three more pages put a new drawing beside a version of another layer of the same effect. The file without the layer is opened as well."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from second_draft_checks import playing_link
from smoke_compare_checks import SETTLED, bordering, cards, chosen_everywhere, one_round, state_of, work_file
from smoke_masses_checks import capture, doc, errors, open_page, ready

tool, reviewed, as_shown = "ice-batch-2", " · 검토 중", ("freeze", "cuts")
chips = "모서리가 남은 얼음 부스러기"
wake, chill, foot = "갈래로 찢겨 흐르는 서리", "말려 떨어지는 냉기", "발치로 깔리는 냉기"


def case(name, tab, layer, edition, label, seeds, frames, length, view, stages, borders, links, **more):
    """`view` is the width of the picture, where the effect stands in it and the width close to it. `borders` are the scenes that reach the farthest."""
    width, corner, close = view
    return dict(name=name, tab=tab, layer=layer, edition=edition, label=label if more.get("state") else label+reviewed, seeds=seeds, frames=frames, length=length, width=width, corner=corner, close=close, stages=stages, borders=borders, links=links,
                layers=more.pop("layers", 1), **more)


lance = dict(seeds=[13, 17, 53], length=24, view=(166, [148, 27], 448), stages=[0, 3, 9, 15, 21], borders=[(10, 5), (8, 3), (16, 3)])
shatter = dict(seeds=[6, 17, 53], length=84, view=(219, [62, 96], 440), stages=[0, 9, 21, 24, 30, 45, 60, 78], borders=[(1, 21), (9, 47), (19, 48)])
freeze = dict(seeds=[5, 17, 53], length=120, view=(154, [78, 92], 384), stages=[0, 9, 30, 60, 75, 78, 81, 90, 99, 117], borders=[(10, 98), (1, 76), (18, 100)])
effects = {
    "wake": case("얼음 창", "얼음 창 · 서리 잔상", "-wake", "torn-wake", wake, frames=[6, 12, 18], links=29, first=6, light=True, state="approved", part="ice/ice-lance#wake", search="ice lance", listed=[wake], offered=[wake, chill], **lance),
    "mist": case("얼음 창", "얼음 창 · 냉기 입자", "-mist", "curled-chill", chill, frames=[12, 15, 20], links=28, first=12, light=True, state="approved", part="ice/ice-lance#mist", search="ice lance", listed=[chill], offered=[wake, chill], **lance),
    "flake": case("눈꽃 파열", "눈꽃 파열 · 조각 입자", "-sim-flake", None, "", [8, 17, 53], [14, 20, 28], 96, (130, [65, 113], 368), [0, 6, 15, 30, 45, 60, 90], [(1, 5), (16, 5)], 21, first=14, light=False, kept_original=True),
    "shatter": case("얼음 파열", "얼음 파열 · 조각의 테", "-line", "slab-edges", "두께가 보이는 얼음 단면", frames=[23, 33, 48], links=25, first=27, light=False, offered=[chips], **shatter),
    "freeze": case("빙결", "빙결 · 냉기", "-sim-vapour", "foot-chill", foot, frames=[30, 84, 94], links=27, first=84, light=True, layers=12, state="approved", part="ice/freeze#sim-vapour", listed=[foot], offered=[foot], **freeze),
    # Beside a version of another layer. What stands on the left goes back to the original too, which `plain` draws.
    "lance": case("얼음 창 · 둘 함께", "얼음 창 · 둘 함께", "-mist", "curled-chill", chill, frames=[12, 15, 20], links=26, state="apart", listed=[chill], offered=[wake, chill], first=6, light=True, whole=("torn-wake", "torn-wake-curled-chill"), whole_label="갈래로 흐르는 서리와 말려 떨어지는 냉기"+reviewed,
                  plain="mist", left="확정된 잔상", based="확정판 ‘"+wake+"’ 포함", **lance),
    "chips": case("얼음 파열 · 확정된 부스러기와", "얼음 파열 · 확정된 부스러기와", "-line", "slab-edges", "두께가 보이는 얼음 단면", frames=[23, 33, 48], links=21, first=27, light=False, whole=("cube-chips", "cube-chips-slab-edges"), whole_label="모서리가 남은 부스러기와 두께가 보이는 단면"+reviewed,
                  offered=[chips], left="확정된 부스러기", based="확정판 ‘"+chips+"’ 포함", **shatter),
    "cuts": case("빙결 · 확정된 조각과", "빙결 · 확정된 조각과", "-sim-vapour", "foot-chill", foot, frames=[30, 84, 94], links=23, first=84, light=True, layers=12, state="approved", listed=[foot], offered=[foot], kept=["cut-edges"], left="확정된 조각", based="확정판 ‘그늘진 단면으로 갈라지는 조각’ 포함", **freeze),
}


def page_of(browser, base, key, case):
    page, url = open_page(browser, 1440, 1000), f"{base}/tools/{tool}/compare.html"
    settle = lambda: page.wait_for_selector(SETTLED)
    shots = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('canvas')].map(c=>[[c.dataset.kind,c.dataset.form,c.dataset.back].join('/'),c.toDataURL()]))")
    counts = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.numbers')].map(o=>[o.dataset.kind+'/'+o.parentElement.dataset.form,Object.fromEntries(Object.entries(o.dataset).map(([k,v])=>[k,Number(v)]))]))")
    original_kept, forms = "kept_original" in case, ["original", "hidden"] if "kept_original" in case else ["original", "candidate", "hidden"]
    page.goto(url)
    settle()
    assert page.locator("#effects button").all_inner_texts() == [e["tab"] for e in effects.values()]
    page.click(f'#effects button[value="{key}"]')
    settle()
    assert page.url.endswith(f"?effect={key}&seed={case['seeds'][0]}&frame={case['first']}")
    assert page.locator("canvas:visible").count() == 4*len(forms) and page.locator("canvas").first.bounding_box()["width"] == case["width"]
    # What the page says of the drawing is true: a list offers it, none does, or there is none.
    captions = [text.split("\n") for text in page.locator("figcaption:visible").all_inner_texts()]
    last = ["이 재료를 숨긴 그림", "전체에서 무엇이 달라지는지 보는 기준"]
    assert captions == [[case.get("left", "원본"), case.get("based", "지금 쓰이는 그림")], *([] if original_kept else [[case["label"].removesuffix(reviewed), state_of(page, case)]]), last], captions
    assert not original_kept or page.is_visible("#state") and page.inner_text("#state") == "원본 유지 · 새 그림 없음" and "확정된 선택판" not in page.inner_text("main")
    files = page.evaluate("()=>[...document.querySelectorAll('#files button')].map(b=>b.dataset.review)")
    assert files == [*([] if original_kept else ["whole/candidate", "smoke/candidate"]), "whole/original", "smoke/original", "whole/hidden"], files
    # What the file without the layer is stands on its button and above it. Only the frozen body has
    # no complete effect, so only there the file is the picture on the right.
    button, guide = page.inner_text('[data-review="whole/hidden"]'), page.inner_text("#use")
    assert button.endswith("숨김 · 화면과 같은 파일 받기" if key in as_shown else "숨김 · 개별 층 참고용 파일 받기"), button
    assert ("‘숨김’ 파일은 오른쪽 전체 그림과 칸마다 같습니다." in guide, "‘숨김’ 파일은 오른쪽 그림과 같지 않습니다." in guide) == (key in as_shown, key not in as_shown), guide
    assert ("오른쪽은 완성 효과에서" in page.inner_text("#about")) == (key in ("wake", "mist", "shatter")) and "48 이상 다른 칸" in page.inner_text("main") and "48 넘게" not in page.inner_text("main")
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
            if not original_kept:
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
            assert shown_cells == drawn_cells and (size == 1 or original_kept and "candidate" in canvas), (seed, frame, canvas, drawn_cells, shown_cells, size)
    for width in [1920, 1140, 820, 740, 390]:
        page.set_viewport_size({"width": width, "height": 900})
        for scale in ["1", "2", "4"]:
            page.select_option("#zoom", scale)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, scale)
            assert page.is_visible('[data-form="candidate"]') != original_kept
            for over, room, stands in page.evaluate(cards, [tool, key, int(scale)]):
                assert room == 0 and original_kept or 0 < stands < room, (width, scale, over, room, stands)
        page.select_option("#zoom", "1")
    capture(page, f"{tool}-{key}-compare-390")
    page.close()
    print("PASS", case["tab"], "comparison and", len(links), "links, one round", round(seconds, 3), "s,", seen, "of", case["length"], "frames seen, longest wait", longest, "ms")


def without_layer(browser, base, target, key, case):
    """The file of the whole effect without the layer: every other layer is there with the picture it has in the original."""
    seed, page = case["seeds"][1], open_page(browser)
    page.goto(f"{base}/tools/{tool}/compare.html?effect={key}&seed={seed}&frame={case['frames'][0]}")
    page.wait_for_selector(SETTLED)
    with page.expect_download() as download:
        page.click('[data-review="whole/hidden"]')
    file = Path(target)/f"{key}-hidden.guided.json"
    download.value.save_as(file)
    sent, count = json.loads(file.read_text(encoding="utf-8")), page.evaluate("""async ([tool,name])=>{
      const {effects,iceBundle}=await import('/tools/'+tool+'/drawings.js');
      return iceBundle(name,1).layers.length;
    }""", [tool, key])
    assert len(sent["cues"]) == count-1 and not any(cue["effect"].endswith(case["layer"]) for cue in sent["cues"]) and "숨김" in sent["name"], (key, len(sent["cues"]), count)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file", file)
    page.wait_for_function(f"vfxEasy.document.cues.length==={count-1}")
    ready(page)
    assert doc(page) == sent
    apart = page.evaluate("""async ([tool,name,seed,frames])=>{
      const {layersDocument}=await import('/tools/'+tool+'/drawings.js'),{compileGuidedDocument}=await import('/src/core/guided-authoring.js'),{renderProject}=await import('/src/core/runtime.js');
      const print=doc=>Object.fromEntries(compileGuidedDocument(doc).recipe.assets.map(({project},i)=>[doc.cues[i].effect,frames.map(n=>{const f=renderProject(project,n/30,{planesOnly:true}).frame;return f.color.join()+f.light.join();}).join()]));
      const now=print(vfxEasy.document),all=print(layersDocument(name,seed,'original'));
      return Object.keys(all).filter(effect=>now[effect]!==all[effect]);
    }""", [tool, key, seed, case["stages"][1::3]])
    assert len(apart) == 1 and apart[0].endswith(case["layer"]), apart
    # The colours of the opened file against the picture on the right of the page, on both backgrounds:
    # the same cell by cell for the frozen body, and not for the others, as the page says.
    differs = page.evaluate("""async ([tool,name,seed,frames])=>{
      const {backs,iceDrawing,picture}=await import('/tools/'+tool+'/drawings.js'),{compileGuidedDocument}=await import('/src/core/guided-authoring.js'),{prepareRecipePreview}=await import('/src/core/skill-recipe.js');
      const {recipe,scenario}=compileGuidedDocument(vfxEasy.document),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event,drawing=iceDrawing(name,'whole',seed,'hidden');
      let count=0;
      for(const n of frames)for(const back of Object.keys(backs)){
        const file=show(scenario.id,n/30,{...recipe.preview,pass:'composite',background:backs[back]}),f=drawing.read(n),[a,b]=[file.rgba,picture(f,back)].map(v=>new Uint32Array(v.buffer,v.byteOffset,v.length>>2));
        for(let v=0;v<file.height;v++)for(let u=0;u<file.width;u++){const i=u-x+drawing.x,j=v-y+drawing.y;count+=a[v*file.width+u]!==(i<0||j<0||i>=f.w||j>=f.h?a[0]:b[j*f.w+i]);}
      }
      return count;
    }""", [tool, key, seed, case["frames"]])
    assert (differs == 0) == (key in as_shown), (key, differs)
    page.evaluate("localStorage.clear()")
    page.close()


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    # ICE_BATCH_2=wake:page,wake:files checks a half of one of them, so they can run beside each other.
    for wanted in os.getenv("ICE_BATCH_2", ",".join(effects)).split(","):
        key, _, half = wanted.partition(":")
        case = effects[key]
        if half != "files":
            page_of(browser, base, key, case)
        if half != "page":
            for kind, form in (("whole", "original"), ("smoke", "original")) if "kept_original" in case else (("whole", "candidate"), ("smoke", "candidate"), ("whole", "original")):
                work_file(browser, base, target, tool, key, case, kind, form)
            without_layer(browser, base, target, key, case)
            print("PASS", case["tab"], "work files: same picture as the comparison, the way back, reload, save and sheet, and the one without the layer,", "which is the picture too" if key in as_shown else "which the page calls a reference")
            # One that is confirmed is chosen by hand as well, without a file.
            if "part" in case:
                chosen_everywhere(browser, base, target, key, case)
    assert not errors, errors
