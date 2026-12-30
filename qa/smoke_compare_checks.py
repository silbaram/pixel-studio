"""What the browser checks of the comparison pages of redrawn smoke have in common: the page with its links and its playback, and a work file of it in the editor.
`tool` is the folder of the page, and a case holds its effect:
seeds, frames and stages to look at, `corner` where the original stands in the picture of the page, `layers` its layers if it has no complete effect,
`air` for smoke that has no floor, with the rows it keeps `clear` of the floor if its threads hang lower than the discs did, `rises` for smoke that leaves it, `cloud` for a blast that does both, `least` how many cells have to differ, `keeps` the least share of its cells the layer keeps if that is not half of them, `whole` the versions of the complete effect if they are not the original and `edition`,
`offered` what the editor lists for the complete effect if it is not `label` alone, `part` the material of a confirmed one with `search` for what finds its complete effect, `layer` the end of the name of the smoke if it is not sim-smoke,
`borders` the scenes of a seed and a frame that reach the farthest, for a page that starts with the
place where the effect stands, `fits` the scales at which no card of it needs scrolling, `heavy` if its layers take as long as a frame, those of the original too,
`fire` for a page about fire, with whether its layer has light of its own, `haze` for smoke that has light round it in the original and keeps it, and `plain` the effect whose original an effect goes back to when the editor does not list the version it
is compared with, called `old_label`,
`before` the version the layer is compared with if it is not the original, `listed` what the editor lists for the layer, `unlisted` if the version the layer is compared with is not among them, `upper` how many rows over the floor the part of the layer stays that is not the same on both sides, for a layer that also holds dust on the floor, and `pair` two layers of it with a version each, `pair_forms` the files there are of them, `pair_frames` what to look at in them if the two are not seen at the same time and `pair_layers` how many layers those files have if there are more than have a version,
`measure` what the page counts of its layer if it is not the thin ends of a fire: `round` for how much of the outline is an arc, or `color` if only colours change and no cell,
`kept` the versions other layers of its file have on both sides, and `ways` if it has more layers than a file can hold. The page then shows what the file draws, and all of its layers on request.
`ends` frames near the end of the smoke, where the page has to tell a last trace from an empty frame.
`links` and `plays` say how many scenes the page links to if they are not the usual 17 and 3.
`earlier` is for a page of three pictures: the edition, the label and the versions of the complete effect of the one in the middle, which has files too, and `called` what the page calls the last one. `second` is the same for one more picture, between that and the last.
`moved` is for a layer whose light may be in another place, as much of it as before, and `weak` the scenes that hardly differ, with the least and the most cells that do."""
import json
from math import ceil
from pathlib import Path
from zipfile import ZipFile
from old_saves import OLD, open_work, select_layer, versions, without_version
from playback_checks import watch
from second_draft_checks import playing_link
from smoke_masses_checks import capture, complete_effect, doc, layer_editor, material_page, open_page, ready

version = "#inspector .edition-control select"
SETTLED = "main[data-counted]"
trim = "function trim(plane,w){let s='';plane.forEach((v,i)=>{if(v)s+=(i%w)+','+Math.floor(i/w)+','+v+';';});return s;}"
# The layer that has the version, as the editor draws it, and the same from the comparison page.
drawn = """async ([frames,index])=>{
  const {compileGuidedDocument}=await import('/src/core/guided-authoring.js');
  const {renderProject}=await import('/src/core/runtime.js');
  const {project}=compileGuidedDocument(vfxEasy.document).recipe.assets[index];
  return frames.map(n=>{const f=renderProject(project,n/30,{planesOnly:true}).frame;return trim(f.color,f.w)+trim(f.light,f.w);});
  """+trim+"}"
compared = """async ([tool,name,kind,seed,form,frames])=>{
  const drawing=(await import('/tools/'+tool+'/drawings.js')).impactDrawing(name,kind,seed,form);
  return frames.map(n=>{const f=drawing.read(n);return trim(f.color,f.w)+trim(f.light,f.w);});
  """+trim+"}"
# The canvas of the comparison page, and the editor's for the same frame: how many cells
# the first has another colour in, and how many the second shows outside of the first.
kept = """([kind,form,back])=>{
  const c=document.querySelector(`canvas[data-kind="${kind}"][data-form="${form}"][data-back="${back}"]`),{width,height}=c;
  return {width,height,cells:[...new Uint32Array(c.getContext('2d').getImageData(0,0,width,height).data.buffer)]};
}"""
beside = """async ([{width,height,cells},left,top])=>{
  const {compileGuidedDocument}=await import('/src/core/guided-authoring.js');
  const canvas=document.querySelector('#easy-canvas'),{x,y}=compileGuidedDocument(vfxEasy.document).scenario.events[0].event;
  const now=new Uint32Array(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.buffer),ground=now[0];
  let differ=0,outside=0;
  now.forEach((v,i)=>{
    const u=i%canvas.width-x+left,w=Math.floor(i/canvas.width)-y+top;
    if(u<0||w<0||u>=width||w>=height)outside+=v!==ground;
    else differ+=v!==cells[w*width+u];
  });
  return [differ,outside];
}"""
# How many cells of a frame can be told from the ground: all that is drawn, and what the
# canvas of the comparison page shows of it, with the pixels a cell takes there.
# The part of the layer that is not the same on both sides: how many cells, how many of those
# are nearer to the floor than `least` rows, and the lowest row where the new one is dense. The
# lowest cell of the whole layer says nothing where dust lies on the floor below the smoke.
upper_part = """async ([tool,name,seed,n,least])=>{
  const {impactDrawing}=await import('/tools/'+tool+'/drawings.js');
  const [a,b]=['original','candidate'].map(form=>impactDrawing(name,'smoke',seed,form)),{w,color}=a.read(n),old=color.slice(),now=b.read(n).color;
  let cells=0,under=0,low=null;
  now.forEach((v,i)=>{
    if(v===old[i])return;
    const up=a.y-1-Math.floor(i/w);
    cells++;under+=up<least;
    if(v>>>24>=40)low=Math.min(low??up,up);
  });
  return {cells,under,low};
}"""
bordering = """async ([tool,name,seed,n])=>{
  const {backs,effects,impactDrawing,picture,packed}=await import('/tools/'+tool+'/drawings.js');
  return [...document.querySelectorAll('canvas')].map(c=>{
    const {kind,form,back}=c.dataset,{width,height}=c,ground=packed(backs[back]),drawn=kind==='whole'&&effects[name].ways?document.querySelector('#way').value:kind;
    const seen=data=>new Uint32Array(data.buffer).reduce((k,v)=>k+(v!==ground),0);
    return [[kind,form,back].join('/'),seen(picture(impactDrawing(name,drawn,seed,form).read(n),back)),seen(c.getContext('2d').getImageData(0,0,width,height).data),c.getBoundingClientRect().width/width];
  });
}"""
# How many pixels each picture is wider than its card, and where in the card the effect stands.
cards = """async ([tool,name,scale])=>{
  const views=(await import('/tools/'+tool+'/views.js')).views[name],{left}=views[scale]??views[1];
  return [...document.querySelectorAll('.stage')].map(card=>[card.scrollWidth-card.clientWidth,card.clientWidth,
    card.querySelector('canvas').getBoundingClientRect().left-card.getBoundingClientRect().left-card.clientLeft+(left+.5)*scale]);
}"""
# One round of the picture on screen, how many different frames it showed, and the longest wait between two of them.
one_round = """()=>new Promise(done=>{
  const time=document.querySelector('#time'),starts=[],seen=new Set();
  let last=time.valueAsNumber,at=0,longest=0;
  const watch=now=>{
    const n=time.valueAsNumber;
    if(starts.length===1)seen.add(n);
    if(n!==last){if(at&&starts.length)longest=Math.max(longest,now-at);at=now;}
    if(n<last)starts.push(now);
    last=n;
    starts.length>1?done([(starts[1]-starts[0])/1000,seen.size,Math.round(longest)]):requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
})"""


# One playback in the editor, with every picture that reached its canvas. The clock waits
# for the first picture, so the length counts from there.
play = """()=>new Promise(done=>{
  plays.drawn.length=0;
  document.querySelector('#play').click();
  requestAnimationFrame(function look(){
    if(vfxEasy.playing)requestAnimationFrame(look);
    else setTimeout(()=>done({drawn:plays.drawn,length:(performance.now()-plays.drawn[0][3])/1000}),120);
  });
})"""


# What a page of the later bundles says of the drawing in the middle: the words beside the title, those under its name, and what its
# file of the whole and its file of the layer are called. `approved` is one the lists offer. `apart` puts two of those together, and no
# list offers the complete effect with both. `whole` is one that only the complete effect offers. All others are under review.
STATES = {
    "approved": (None, "확정된 선택판", "선택판", "선택판"),
    "apart": ("재료는 확정 · 함께 쓰는 버전은 미확정", "재료는 확정된 선택판 · 함께 쓰는 버전은 편집기 목록에 없음", "검토판", "선택판"),
    "whole": ("완성 효과만 확정 · 재료 하나는 미확정", "완성 효과는 확정된 선택판 · 재료 하나는 편집기 목록에 없음", "선택판", "검토판"),
    None: ("검토 중 · 미확정", "검토 중 · 편집기 목록에는 없음", "검토판", "검토판"),
}


def state_of(page, case):
    """The words under the name of the drawing. What the page says of its state everywhere else has to be the same, and what it says of the way to come to it."""
    state = case.get("state")
    badge, under, whole, layer = STATES[state]
    assert page.is_visible("#state") == bool(badge) and (not badge or page.inner_text("#state") == badge), page.inner_text("#state")
    buttons = [page.inner_text(f'[data-review="{kind}/candidate"]') for kind in ("whole", "smoke")]
    assert [text.rsplit(" · ", 1)[1] for text in buttons] == [whole+" 파일 받기", layer+" 파일 받기"], buttons
    drawn = page.evaluate("()=>[...document.querySelectorAll('[data-form=candidate] canvas')].map(c=>c.getAttribute('aria-label').split(',')[0])")
    assert drawn == [layer]*2+[whole]*2, drawn
    use, name = page.inner_text("#use"), case["whole_label"] if state == "whole" else case["label"].removesuffix(" · 검토 중")
    assert (f"그림 버전에서 ‘{name}’" in use and "새로 추가하면 확정한 버전으로 시작합니다." in use) == bool(state) != (f"‘{name}’" in use and "검토 중이라 그림 버전 목록에 나오지 않습니다." in use), use
    assert ("둘을 함께 쓴 완성 효과는 목록에 없고" in use) == (state == "apart"), use
    assert ("완성 효과만 확정했습니다." in use and "하나로는 목록에 없고 아래 재료 파일로 엽니다." in use) == (state == "whole"), use
    main = page.inner_text("main")
    assert "검토 중" not in main if state == "approved" else "확정된 선택판" in main if state == "whole" else main.count("확정된 선택판") == (state == "apart"), state
    return under


def left_side(page, tool, key, case):
    """What stands on the left is called the original only if the files the page gives are that, through and through. Else the page says which version it is,
    on the picture, on the button and in the name of the file, and whether that one is confirmed or under review."""
    versions, called = {}, {}
    for kind in ("whole", "smoke"):
        with page.expect_download() as download:
            page.click(f'[data-review="{kind}/original"]')
        called[kind] = download.value.suggested_filename
        cues = json.loads(Path(download.value.path()).read_text(encoding="utf-8"))["cues"]
        versions[kind] = [[cue["effect"], cue["options"]["edition"]] for cue in cues if cue["options"].get("edition")]
        assert ("-original-" in called[kind]) == (not versions[kind]) and called[kind].endswith(f"-{kind}-seed{page.input_value('#seed')}.guided.json"), called
    buttons = {kind: page.inner_text(f'[data-review="{kind}/original"]') for kind in versions}
    said = {kind: page.inner_text(f'[data-form="original"] [data-label="{kind}"]') for kind in versions}
    named = page.evaluate("""async files=>{
      const {draftsFor,editionsFor}=await import('/src/effects/material-parts/editions.js'),plain=label=>label.replace(/ · 검토 중$/,'');
      return Object.fromEntries(Object.entries(files).map(([kind,list])=>[kind,list.map(([effect,edition])=>{
        const confirmed=editionsFor(effect).find(e=>e.id===edition);
        return (confirmed?'확정판':'검토판')+' ‘'+plain((confirmed??draftsFor(effect).find(e=>e.id===edition)).label)+'’';
      })]));
    }""", versions)
    for kind, held in versions.items():
        assert ("원본 파일" in buttons[kind]) == (not held), buttons
        name = buttons[kind].split(" · ", 1)[1].removesuffix(" 파일 받기")
        assert held == [] or name in said[kind] and name != "원본", (buttons, said)
    if page.locator("#base").count():
        title, note = page.inner_text("#base"), page.inner_text("#based")
        assert (title == "원본" and note == "지금 쓰이는 그림") == (not versions["whole"]), (title, note)
        assert not versions["whole"] or title in buttons["whole"] and all(n in note for n in named["whole"]), (title, note, named)
    else:
        assert not versions["whole"] and not versions["smoke"]
    # A frame is only said to be empty if it is, and a trace is counted.
    for frame in [*case.get("ends", []), case["length"]-1]:
        page.locator("#time").fill(str(frame))
        page.wait_for_selector(SETTLED)
        cells = page.evaluate("""async ([tool,name,seed,n])=>{
          const {impactDrawing}=await import('/tools/'+tool+'/drawings.js');
          return ['original','candidate'].map(form=>impactDrawing(name,'smoke',seed,form).read(n).color.reduce((sum,v)=>sum+(v>>>24>0),0));
        }""", [tool, key, int(page.input_value("#seed")), frame])
        for form, count in zip(("original", "candidate"), cells):
            words = page.inner_text(f'[data-form="{form}"] .numbers[data-kind="smoke"]')
            assert ("색이 있는 칸이 없습니다" in words) == (count == 0) or "fire" in case and "없습니다" not in words, (frame, form, count, words)
            assert "아주 옅습니다" not in words or f"색이 있는 칸 {count}개" in words, (frame, form, count, words)
        if "ends" in case:
            print("    frame", frame, "coloured cells left and right", *cells)
    return called


def compare_page(browser, base, tool, key, case, names):
    page, url = open_page(browser, 1440, 1000), f"{base}/tools/{tool}/compare.html"
    settle = lambda: page.wait_for_selector(SETTLED)
    shots = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('canvas')].map(c=>[[c.dataset.kind,c.dataset.form,c.dataset.back].join('/'),c.toDataURL()]))")
    forms = ["original", *(["first"] if "earlier" in case else []), *(["second"] if "second" in case else []), "candidate"]
    counts = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.numbers')].map(o=>[o.dataset.kind+'/'+o.parentElement.dataset.form,Object.fromEntries(Object.entries(o.dataset).map(([k,v])=>[k,Number(v)]))]))")
    page.goto(url)
    settle()
    # Without a choice the page opens on the first effect. The buttons lead to the others.
    assert page.locator("#effects button").all_inner_texts() == names
    page.click(f'#effects button[value="{key}"]')
    settle()
    assert page.url.endswith(f"?effect={key}&seed={case['seeds'][0]}&frame={case['first']}") and page.locator("canvas").count() == 4*len(forms)
    assert page.locator("canvas").first.bounding_box()["width"] == case["width"]
    # Which of the three is confirmed is said where its picture is.
    said, confirmed = page.inner_text("main"), "part" in case
    assert confirmed == ("확정된 선택판" in said) != ("검토 중 · 미확정" in said) == page.is_visible("#state")
    # Where the picture on the left is a first drawing that no list offers, the page says so of that one alone.
    # The first drawing in the middle is called that wherever it is named, and nothing else is under review then.
    review, old = [line for line in said.splitlines() if "검토" in (line.replace("첫 검토판", "") if "earlier" in case else line)], case.get("old_label", "")
    assert review == ([f"검토판 ‘{old.removesuffix(' · 검토 중')}’ 포함"] if old.endswith(" · 검토 중") else []) if confirmed else review, review
    assert page.locator("#files button").first.inner_text() == f"{'16층 전체' if 'ways' in case else '전체'} · {'선택판' if confirmed else case.get('called', '검토판')} 파일 받기"
    capture(page, f"{tool}-{key}-compare-full")
    for seed in case["seeds"]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in case["frames"]:
            page.locator("#time").fill(str(frame))
            settle()
            now, said = shots(), counts()
            for kind in ("smoke", "whole"):
                for back in ("dark", "bright"):
                    assert now[f"{kind}/original/{back}"] != now[f"{kind}/candidate/{back}"], (seed, frame, kind, back)
                    assert len({now[f"{kind}/{form}/{back}"] for form in forms}) == len(forms), (seed, frame, kind, back)
            old, new = said["smoke/original"], said["smoke/candidate"]
            if "fire" in case:
                measure = case.get("measure", "thin")
                assert "share" not in new and new["cells"] > old["cells"]*case.get("keeps", .5) and new[measure] > 0, (seed, frame, old, new)
                assert measure != "color" or new["cells"] == old["cells"], (seed, frame, old, new)
                assert "light" not in new or (new["light"] > 0 and 94 <= new["amount"] <= 106 and new["strayed"] < 3 if "moved" in case else new["light"] == 0) and new["color"] > 0, (seed, frame, old, new)
            elif "air" in case:
                assert "share" not in new and new["low"] >= min(old["low"]-8, case.get("clear", old["low"])), (seed, frame, old, new)
            elif "rises" in case:
                assert new["share"] > 55 and new["gap"] <= 2, (seed, frame, old, new)
            elif "cloud" in case:
                assert new["share"] >= old["share"]-6 and new["gap"] <= old["gap"], (seed, frame, old, new)
            else:
                assert new["share"] > 80 and (new["share"] >= old["share"] or new["share"] > 95) and new["gap"] <= 4 and new["gap"] <= old["gap"], (seed, frame, old, new)
            if "upper" in case:
                changed = page.evaluate(upper_part, [tool, key, seed, frame, case["upper"]])
                assert changed["cells"] > 100 and changed["under"] == 0 and changed["low"] >= case["upper"], (seed, frame, changed)
            least, most = case.get("weak", {}).get((seed, frame), (case.get("least", 500)+1, float("inf")))
            assert least <= said["whole/candidate"]["color"] <= most and (said["whole/candidate"]["light"] > 0) == ("moved" in case), (seed, frame, said["whole/candidate"])
    # The smoke has no light of its own, and some fires have, as long as they are hot. The
    # `haze` round cold air is light of the original, on both sides the same.
    if "fire" in case:
        page.locator("#time").fill(str(case["first"]))
        settle()
    page.uncheck("#light")
    bare = shots()
    page.check("#light")
    lit = shots()
    assert all((bare[f"smoke/{form}/dark"] != lit[f"smoke/{form}/dark"]) == case.get("haze", case.get("fire", False)) for form in ("original", "candidate"))
    # What is on screen stays in the link.
    for extra in ["", "&light=0", "&zoom=2", "&light=0&zoom=4", "&speed=0.25"]:
        link = f"?effect={key}&seed={case['seeds'][1]}&frame={case['frames'][1]}{extra}"
        page.goto(url+link)
        settle()
        still = shots()
        page.reload()
        settle()
        assert page.url.endswith(link) and shots() == still and page.is_checked("#light") == ("light" not in extra), extra
        wide = case["close"] if extra.endswith("4") else case["width"]*2 if "zoom" in extra else case["width"]
        assert page.locator("canvas").first.bounding_box()["width"] == wide, extra
        if "zoom" in extra:
            capture(page, f"{tool}-{key}-zoom{extra[-1]}-full")
    links = page.evaluate("()=>[...document.querySelectorAll('.scenes a')].map(a=>a.getAttribute('href'))")
    assert len(links) == case.get("links", 17) and sum("play=1" in l for l in links) == case.get("plays", 3) and all(l.startswith(f"?effect={key}&") for l in links)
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
    called = left_side(page, tool, key, case)
    # Nothing of the scenes that reach the farthest is outside of the picture at its natural size.
    for seed, frame in case.get("borders", []):
        page.goto(url+f"?effect={key}&seed={seed}&frame={frame}")
        settle()
        found = page.evaluate(bordering, [tool, key, seed, frame])
        assert sum(drawn_cells for _, drawn_cells, _, _ in found) > 0, (seed, frame)
        for canvas, drawn_cells, shown_cells, size in found:
            assert shown_cells == drawn_cells and size == 1, (seed, frame, canvas, drawn_cells, shown_cells, size)
    # At 740 the cards of the largest scale are as narrow as they get beside each other.
    for width in [1920, 1140, 820, 740, 390]:
        page.set_viewport_size({"width": width, "height": 900})
        for scale in ["1", "2", "4"]:
            page.select_option("#zoom", scale)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, scale)
            if "borders" in case:
                for over, room, stands in page.evaluate(cards, [tool, key, int(scale)]):
                    assert 0 < stands < room and (over <= 0 or scale not in case.get("fits", "")), (width, scale, over, room, stands)
        page.select_option("#zoom", "1")
    capture(page, f"{tool}-{key}-compare-390")
    page.close()
    print("PASS", case["name"], "comparison and links, one round", round(seconds, 3), "s,", seen, "of", case["length"], "frames seen, longest wait", longest, "ms, left", called["whole"])


def two_ways(browser, base, tool, key, case):
    """An effect of more layers than a file holds: the page opens on what the file draws, and shows all of its layers only on request."""
    page, url = open_page(browser, 1440, 1000), f"{base}/tools/{tool}/compare.html"
    settle = lambda: page.wait_for_selector(SETTLED)
    link = f"?effect={key}&seed={case['seeds'][1]}&frame={case['frames'][1]}"
    # What each canvas holds, and whether that is what the drawing of that name gives.
    held = """async ([tool,name,seed,n,way,[left,top]])=>{
      const {backs,impactDrawing,picture,packed}=await import('/tools/'+tool+'/drawings.js');
      return [...document.querySelectorAll('canvas')].map(c=>{
        const {kind,form,back}=c.dataset,{width,height}=c,d=impactDrawing(name,kind==='whole'?way:kind,seed,form),f=d.read(n);
        const cells=new Uint32Array(picture(f,back).buffer),ground=packed(backs[back]),shown=new Uint32Array(c.getContext('2d').getImageData(0,0,width,height).data.buffer);
        let apart=0,some=0;
        shown.forEach((v,i)=>{
          const u=i%width-left+d.x,w=Math.floor(i/width)-top+d.y,is=u<0||w<0||u>=f.w||w>=f.h?ground:cells[w*f.w+u];
          apart+=v!==is;some+=v!==ground;
        });
        return [[kind,form,back].join('/'),apart,some];
      });
    }"""
    def seen(way):
        settle()
        assert page.input_value("#way") == way and page.is_visible("#way")
        said = page.locator('[data-label="whole"]').all_inner_texts()
        assert len(said) == 2 and all(("16층" in line, "22재료" in line) == (way == "file", way == "whole") for line in said), said
        found = page.evaluate(held, [tool, key, case["seeds"][1], case["frames"][1], way, case["corner"]])
        assert len(found) == 8 and all(apart == 0 < some for _, apart, some in found), (way, found)
        return page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('canvas')].map(c=>[[c.dataset.kind,c.dataset.form,c.dataset.back].join('/'),c.toDataURL()]))")

    def files():
        texts = []
        for form in ("candidate", "original"):
            with page.expect_download() as download:
                page.click(f'[data-review="whole/{form}"]')
            sent = json.loads(Path(download.value.path()).read_text(encoding="utf-8"))
            assert len(sent["cues"]) == case["layers"] == 16
            sent.pop("id")
            texts.append(sent)
        return texts
    page.goto(url+link)
    file, sent = seen("file"), files()
    assert page.url.endswith(link)
    page.select_option("#way", "whole")
    whole = seen("whole")
    assert page.url.endswith(link+"&view=whole") and all((file[k] != whole[k]) == k.startswith("whole") for k in file)
    page.reload()
    assert seen("whole") == whole and files() == sent
    capture(page, f"{tool}-{key}-all-layers-full")
    page.select_option("#way", "file")
    assert seen("file") == file and page.url.endswith(link)
    # No other effect has a second picture, whatever a link asks for.
    page.goto(url+"?effect=grenade&view=whole")
    settle()
    assert not page.is_visible("#way") and "view" not in page.url
    page.close()
    print("PASS", case["name"], "two pictures of the whole: the file of 16 layers first, all 22 on request, the same work files from both")


def same_picture(browser, base, tool, key, case, file, form):
    """The canvas of the comparison page and the editor's with the work file, cell by cell: whole effect, both backgrounds, frames of every stage."""
    # The slider goes by hundredths of a second, so every third frame is a frame to the point.
    # Layers only change with the frame, so theirs may be others.
    seed, frames = case["seeds"][1], case["stages"]
    page, seen = open_page(browser, 1440, 1000), {}
    for frame in frames:
        page.goto(f"{base}/tools/{tool}/compare.html?effect={key}&seed={seed}&frame={frame}")
        page.wait_for_selector(SETTLED)
        for back in ("dark", "bright"):
            seen[frame, back] = page.evaluate(kept, ["whole", form, back])
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file", file)
    page.wait_for_function(f"vfxEasy.document.cues.length==={case['layers']}")
    ready(page)
    if page.evaluate("vfxEasy.playing"):
        page.click("#play")
    for back, value in (("dark", "#101722"), ("bright", "#d8dce3")):
        page.select_option("#background", value)
        for frame in frames:
            page.evaluate("at=>{const s=document.querySelector('#seek');s.value=at;s.dispatchEvent(new Event('input'))}", ceil(round(frame/30*100, 6))/100)
            page.wait_for_timeout(120)
            assert int(page.evaluate("vfxEasy.time")*30+1e-6) == frame, frame
            apart = page.evaluate(beside, [seen[frame, back], *case["corner"]])
            assert apart == [0, 0], (key, form, back, frame, apart)
    page.evaluate("localStorage.clear()")
    page.close()


def editor_playback(page, case, original=None):
    """The whole effect in the editor at its own speed. Another program can hold up a round, so a few are allowed and the best counts.
    Where the original takes as long as a frame too, it is played as well, and the new one may not lose more than it does."""
    def rounds(slow, most):
        page.uncheck("#loop")
        if page.evaluate("vfxEasy.playing"):
            page.click("#play")
        page.wait_for_timeout(300)
        found = []
        while len(found) < most and (not found or min(found)[0] > 0):
            run = page.evaluate(play)
            gap = max(b[3]-a[3] for a, b in zip(run["drawn"], run["drawn"][1:]))
            lost = set(range(case["length"]))-{int(d[0]*30+1e-6) for d in run["drawn"]}
            found.append((len(lost), round(gap), len(run["drawn"])))
            assert abs(run["length"]-.12-case["length"]/30) < slow, run["length"]
        return found
    now = rounds(*((1, 2) if "heavy" in case else (.1, 4)))
    print("    editor, whole effect: pictures lost, longest gap in ms, pictures drawn", now)
    if "heavy" not in case:
        assert min(now)[0] == 0, now
        return
    original()
    before = rounds(1, 2)
    print("    the original beside it", before)
    assert min(now)[0] <= min(before)[0]+6, (before, now)


def work_file(browser, base, target, tool, key, case, kind, form):
    """A file of the comparison page in the editor: the same picture, the one it is compared with and back, reload, save, reopen, sheet.
    No list offers the original. It comes with the same work from before the layer had a version."""
    if form in ("first", "second"):
        case = dict(case, **case["earlier" if form == "first" else "second"])
    seed, frames = case["seeds"][1], case["frames"]
    page = open_page(browser)
    page.goto(f"{base}/tools/{tool}/compare.html?effect={key}&seed={seed}&frame={frames[0]}")
    page.wait_for_selector(SETTLED)
    with page.expect_download() as download:
        page.click(f'[data-review="{kind}/{form}"]')
    file = Path(target)/f"{key}-{kind}-{form}.guided.json"
    download.value.save_as(file)
    page.close()
    sent = json.loads(file.read_text(encoding="utf-8"))
    count = case["layers"] if kind == "whole" else 1
    kept_versions = case.get("kept", []) if count > 1 else []
    assert all(sum(cue["options"].get("edition") == v for cue in sent["cues"]) == 1 for v in kept_versions)
    named = [i for i, cue in enumerate(sent["cues"]) if cue["options"].get("edition") not in [None, *kept_versions]]
    # The two versions the file has and goes back to. Most go back to the original.
    old, new = case["whole"] if kind == "whole" and "whole" in case else (case.get("before", ""), case["edition"])
    label = case.get("whole_label", case["label"]) if kind == "whole" else case["label"]
    assert sent["seed"] == seed and len(sent["cues"]) == count and [sent["cues"][i]["options"]["edition"] for i in named] == [v for v in [old if form == "original" else new] if v]
    index = named[0] if named else next(i for i, cue in enumerate(sent["cues"]) if count == 1 or cue["effect"].endswith(case.get("layer", "-sim-smoke")))
    if kind == "whole":
        same_picture(browser, base, tool, key, case, file, form)
    # Several layers have the smoke as one of them, so its picture is that of the layer.
    seen = "smoke" if count > 1 else kind
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.evaluate(watch)
    page.set_input_files("#document-file", file)
    page.wait_for_function(f"vfxEasy.document.cues.length==={count}")
    if count > 1:
        page.locator(f'.seq-row[data-track="{sent["cues"][index]["id"]}"] .seq-name').click()
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=sent["cues"][index]["id"])
    ready(page)
    assert doc(page) == sent
    now = page.evaluate(drawn, [frames, index])
    # What the editor lists for it without this file. A version under review is not in
    # that list, only in the one of a layer that holds it.
    known = "offered" if kind == "whole" else "listed"
    listed = case[known] if known in case else [case["label"]] if "part" in case else []
    assert now == page.evaluate(compared, [tool, key, seen, seed, form, frames]), (key, kind, form)
    capture(page, f"{tool}-{key}-editor-{kind}-{form}")
    choice, layer, old_work = page.locator(version), sent["cues"][index]["id"], without_version(sent, index)

    def leave():
        """To the drawing this one is compared with."""
        if way:
            page.select_option(version, way)
        else:
            open_work(page, old_work, layer)
        ready(page)

    def back(work):
        page.click("#undo")
        select_layer(page, layer)
        ready(page)
        assert doc(page) == work
    # A version under review that this one is compared with is not in the list either.
    way, there = (old, [key, seen, seed, "original"]) if "plain" not in case or kind == "smoke" and "unlisted" not in case else ("", [case["plain"], seen, seed, "original"])
    if form != "original":
        assert page.input_value(version) == new
        assert versions(choice) == [*listed, *([] if label in listed else [label])]
        leave()
        plain = page.evaluate(drawn, [frames, index])
        assert doc(page)["cues"][index]["options"].get("edition", "") == way and plain == page.evaluate(compared, [tool, *there, frames]) != now
        if not way:
            # Where the only version is under review the original has nothing beside it, and there is no list.
            assert doc(page) == old_work and (versions(choice) == [OLD, *listed] if listed else choice.count() == 0)
            if label in listed:
                # The old save gets the version, and undo gives it back its drawing.
                page.select_option(version, new)
                ready(page)
                assert doc(page) == sent and versions(choice) == listed and page.evaluate(drawn, [frames, index]) == now
                back(old_work)
                assert versions(choice) == [OLD, *listed] and page.evaluate(drawn, [frames, index]) == plain
        back(sent)
        assert page.input_value(version) == new
        if kind == "whole":
            editor_playback(page, case, leave)
            if "heavy" in case:
                back(sent)
    else:
        kept_too = [case["old_label"]] if kind == "whole" and "old_label" in case else []
        # Without any other drawing there is nothing to choose.
        assert versions(choice) == [*([] if old else [OLD]), *listed, *kept_too] if listed or kept_too else choice.count() == 0
    page.wait_for_timeout(900)
    page.reload()
    page.wait_for_function(f"window.vfxEasy?.document.cues.length==={count}")
    assert doc(page) == sent and page.evaluate(drawn, [frames, index]) == now
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/f"{key}-{kind}-{form}-saved.guided.json"
    download.value.save_as(saved)
    assert json.loads(saved.read_text(encoding="utf-8")) == sent
    if not page.is_visible("#export-selected-particle"):
        page.click("#layer-export")
    with page.expect_download(timeout=60000) as download:
        page.click("#export-selected-particle")
    sheet = Path(target)/f"{key}-{kind}-{form}.zip"
    download.value.save_as(sheet)
    with ZipFile(sheet) as archive:
        assert any(n.endswith(".png") for n in archive.namelist())
    page.evaluate("localStorage.clear()")
    page.close()


def pair_file(browser, base, target, tool, key, case, form):
    """The fire, or the core of one, and the smoke as two layers of one file. Each has its own version, and taking back one leaves the other.
    `pair` says for both the end of its name, its version and what the editor calls it. `shown` is the one that is the layer of the page.
    There can be a third layer. `together` then says which of them a form of the file has the versions of."""
    seed, frames, shown = case["seeds"][1], case.get("pair_frames", case["frames"]), case.get("shown", "fire")
    page = open_page(browser)
    page.goto(f"{base}/tools/{tool}/compare.html?effect={key}&seed={seed}&frame={frames[0]}")
    page.wait_for_selector(SETTLED)
    with page.expect_download() as download:
        page.click(f'[data-review="pair/{form}"]')
    file = Path(target)/f"{key}-{form}-pair.guided.json"
    download.value.save_as(file)
    sent = json.loads(file.read_text(encoding="utf-8"))
    parts = {part: next(i for i, cue in enumerate(sent["cues"]) if cue["effect"].endswith(end)) for part, (end, _, _) in case["pair"].items()}
    # The layer of the page may have a version before the new one, which is confirmed.
    before = {part: case.get("before", "") if part == shown else "" for part in parts}
    held = {**{part: [part] for part in parts}, "none": [], "both": [*parts], **case.get("together", {})}[form]
    chosen = {part: edition if part in held else before[part] for part, (_, edition, _) in case["pair"].items()}
    names = {part: named for part, (_, _, named) in case["pair"].items()}
    count = 16 if "ways" in case else case.get("pair_layers", len(parts))
    assert len(sent["cues"]) == count and sum("edition" in cue["options"] for cue in sent["cues"]) == sum(map(bool, chosen.values()))
    assert {part: sent["cues"][i]["options"].get("edition", "") for part, i in parts.items()} == chosen
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file", file)
    page.wait_for_function(f"vfxEasy.document.cues.length==={count}")
    ready(page)
    assert doc(page) == sent

    def look():
        return {part: page.evaluate(drawn, [frames, i]) for part, i in parts.items()}
    now = look()
    assert now[shown] == page.evaluate(compared, [tool, key, "smoke", seed, "candidate" if shown in held else "original", frames])
    for part, i in parts.items():
        if chosen[part] == before[part]:
            continue
        page.locator(f'.seq-row[data-track="{sent["cues"][i]["id"]}"] .seq-name').click()
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=sent["cues"][i]["id"])
        choice = page.locator(version)
        assert page.input_value(version) == chosen[part] and names[part] in versions(choice) and OLD not in versions(choice)
        if before[part]:
            page.select_option(version, before[part])
        else:
            # The original of this layer alone: the same work from before it had a version. It has a list if a version is confirmed.
            open_work(page, without_version(sent, i), sent["cues"][i]["id"])
            assert choice.count() == 0 or versions(choice)[0] == OLD
        ready(page)
        plain = look()
        assert plain[part] != now[part], (key, form, part)
        for other in [other for other in parts if other != part]:
            assert plain[other] == now[other], (key, form, part, other)
            assert doc(page)["cues"][parts[other]]["options"].get("edition", "") == chosen[other]
        page.click("#undo")
        ready(page)
        assert doc(page) == sent
    page.wait_for_timeout(900)
    page.reload()
    page.wait_for_function(f"window.vfxEasy?.document.cues.length==={count}")
    assert doc(page) == sent and look() == now
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/f"{key}-{form}-pair-saved.guided.json"
    download.value.save_as(saved)
    assert json.loads(saved.read_text(encoding="utf-8")) == sent
    page.evaluate("localStorage.clear()")
    page.close()


def chosen_everywhere(browser, base, target, key, case):
    """A confirmed version chosen by hand, without a file of the comparison: on the page of the materials, as a layer and as the complete effect. One of the complete effect alone is only chosen there."""
    chosen = dict(case, name=key, parts=[case["part"]], editions=[("", label) for label in case.get("listed", [case["label"]])])
    if "whole" not in case or "before" in case:
        material_page(browser, base, chosen)
        layer_editor(browser, base, chosen, target)
    if "search" in case:
        both = dict(edition=case["whole"][1], label=case["whole_label"]) if "whole" in case else {}
        effect = case["part"].split("#")[0]
        complete_effect(browser, base, dict(chosen, effect=case.get("effect", "pixelfx-"+effect.replace("/", "-")), **both))
