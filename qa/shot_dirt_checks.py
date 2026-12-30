"""Shared by the cannon shot and dirt explosion checks: compare the original, the taller frame and the candidate, open still and playing links, take the work files, and choose the candidate in every place."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server
from old_saves import OLD, open_work, versions, without_version
from second_draft_checks import drawn, playing_link
from smoke_masses_checks import capture, complete_effect, doc, errors, layer_editor, material_page, open_page, ready

version = "#inspector .edition-control select"
compared = """async ([name,kind,seed,form,frames])=>{
  const drawing=(await import('/tools/shot-dirt/drawings.js')).shotDrawing(name,kind,seed,form);
  return frames.map(n=>{const f=drawing.read(n);return trim(f.color,f.w)+trim(f.light,f.w);});
  function trim(plane,w){let s='';plane.forEach((v,i)=>{if(v)s+=(i%w)+','+Math.floor(i/w)+','+v+';';});return s;}
}"""
SETTLED = "main[data-counted]"


def compare_page(browser, base, case):
    page, url = open_page(browser, 1440, 1000), f"{base}/tools/shot-dirt/{case['page']}.html"
    settle = lambda: page.wait_for_selector(SETTLED)
    shots = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('canvas')].map(c=>[[c.dataset.kind,c.dataset.form,c.dataset.back].join('/'),c.toDataURL()]))")
    numbers = lambda key: page.evaluate("key=>Object.fromEntries([...document.querySelectorAll('.numbers')].map(o=>[o.dataset.kind+'/'+o.parentElement.dataset.form,Number(o.dataset[key])]))", key)
    forms, lone, length = case["forms"], case["lone"], case["length"]
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#time", "#zoom", "#speed")] == [str(case["seeds"][0]), str(case["first"]), "1", "1"]
    assert page.locator("canvas").count() == len(forms)*4 and page.locator("canvas").first.bounding_box()["width"] == case["width"]
    assert "확정된 선택판" in page.inner_text(".versions") and not any(w in page.inner_text("main") for w in ("후보", "미확정", "검토 중"))
    capture(page, case["page"]+"-compare-full")
    for seed in case["seeds"][:4]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in case["frames"]:
            page.click(f'#frames button[value="{frame}"]')
            settle()
            now = shots()
            for back in ("dark", "bright"):
                assert len({now[f"{lone}/{form}/{back}"] for form in ("original", "candidate")}) == 2, (seed, frame, back)
                assert now[f"whole/original/{back}"] != now[f"whole/candidate/{back}"], (seed, frame, back)
            case["still"](page, seed, frame, now, numbers)
    # The art stays out of what the light switch changes, and the other way round.
    page.uncheck("#light")
    bare = shots()
    page.check("#light")
    lit = shots()
    assert bare[f"{lone}/candidate/dark"] == lit[f"{lone}/candidate/dark"]
    for extra in ["", "&light=0", "&zoom=2", "&light=0&zoom=4", "&speed=0.25", *case["extras"]]:
        link = f"?seed={case['seeds'][1]}&frame={case['frames'][1]}{extra}"
        page.goto(url+link)
        settle()
        before = shots()
        page.reload()
        settle()
        assert page.url.endswith(link) and shots() == before and page.is_checked("#light") == ("light" not in extra), extra
        if "zoom" in extra:
            assert page.locator("canvas").first.bounding_box()["width"] == case["close" if extra[-1] == "4" else "double"]
            capture(page, case["page"]+"-zoom"+extra[-1]+"-full")
    links = page.evaluate("()=>[...document.querySelectorAll('.scenes a')].map(a=>a.getAttribute('href'))")
    assert len(links) >= 14 and sum("play=1" in l for l in links) == 4
    for link in [l for l in links if "play" not in l]:
        page.goto(url+link)
        settle()
        assert page.url.endswith(link), link
    page.goto(url+f"?seed={case['seeds'][0]}&frame=0&play=1")
    page.wait_for_function("document.querySelector('#play').textContent==='Ⅱ 일시 정지'", timeout=60000)
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[],seen=new Set();
      let last=time.valueAsNumber;
      const watch=now=>{
        const n=time.valueAsNumber;
        if(starts.length===1)seen.add(n);
        if(n<last)starts.push(now);
        last=n;
        starts.length>1?done([(starts[1]-starts[0])/1000,seen.size]):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap[0]-length/30) < .1 and lap[1] >= length-4, lap
    page.click("#play")
    settle()
    playing_link(page, url, settle, case["seeds"][1], 5)
    for width in [1920, 1140, 820, 390]:
        page.set_viewport_size({"width": width, "height": 900})
        for scale in ["1", "2", "4"]:
            page.select_option("#zoom", scale)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, scale)
        page.select_option("#zoom", "1")
        capture(page, f"{case['page']}-compare-{width}")
    page.close()
    print("PASS", case["page"], "comparison and links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def review_file(browser, base, target, case, kind, form):
    """A work file of the comparison page: the same picture in the editor, the other drawing and back, undo, reload, save, sheet. The original
    is in no list. It is there in the file of the original, and for the others in the same work without a version, saved before there were any."""
    # The ball has left the picture before frame 15.
    seed, frames = case["seeds"][1], [4, 6, 11] if kind == "ball" else case["frames"][1:4]
    page = open_page(browser)
    page.goto(f"{base}/tools/shot-dirt/{case['page']}.html?seed={seed}&frame=9")
    page.wait_for_selector(SETTLED)
    with page.expect_download() as download:
        page.click(f'[data-review="{kind}/{form}"]')
    file = Path(target)/(kind+form+".guided.json")
    download.value.save_as(file)
    page.close()
    sent = json.loads(file.read_text(encoding="utf-8"))
    options = sent["cues"][0]["options"]
    assert sent["seed"] == seed and options.get("edition") == (case["edition"] if form == "candidate" else None)
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file", file)
    page.wait_for_function("vfxEasy.document.cues.length===1")
    ready(page)
    assert doc(page) == sent and page.input_value(version) == options.get("edition", "")
    choice, listed = page.locator(version), case.get("offered", [case["label"]]) if kind == "whole" else [case["label"]]
    assert versions(choice) == [*([] if form == "candidate" else [OLD]), *listed]
    now = page.evaluate(drawn, frames)
    assert now == page.evaluate(compared, [case["name"], kind, seed, form, frames])
    capture(page, f"{case['page']}-editor-{kind}-{form}")
    if form == "candidate":
        old = without_version(sent)
        open_work(page, old)
        ready(page)
        plain = page.evaluate(drawn, frames)
        assert versions(choice) == [OLD, *listed] and page.input_value(version) == "" and plain != now
        page.select_option(version, case["edition"])
        ready(page)
        assert doc(page) == sent and versions(choice) == listed and page.evaluate(drawn, frames) == now
        page.click("#undo")
        ready(page)
        assert doc(page) == old and versions(choice) == [OLD, *listed] and page.evaluate(drawn, frames) == plain
        page.click("#undo")
        ready(page)
        assert doc(page) == sent and page.input_value(version) == case["edition"]
    else:
        page.select_option(version, case["edition"])
        ready(page)
        assert doc(page)["cues"][0]["options"]["edition"] == case["edition"] and versions(choice) == listed and page.evaluate(drawn, frames) != now
        page.click("#undo")
        ready(page)
        assert doc(page) == sent and versions(choice) == [OLD, *listed]
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == sent and page.evaluate(drawn, frames) == now
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/(kind+form+"-saved.guided.json")
    download.value.save_as(saved)
    assert json.loads(saved.read_text(encoding="utf-8")) == sent
    if not page.is_visible("#export-selected-particle"):
        page.click("#layer-export")
    with page.expect_download(timeout=60000) as download:
        page.click("#export-selected-particle")
    sheet = Path(target)/(kind+form+".zip")
    download.value.save_as(sheet)
    with ZipFile(sheet) as archive:
        assert any(n.endswith(".png") for n in archive.namelist())
    page.evaluate("localStorage.clear()")
    page.close()


def run(case):
    with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
        compare_page(browser, base, case)
        for kind, form in case["files"]:
            review_file(browser, base, target, case, kind, form)
        print("PASS", len(case["files"]), "work files: same picture as the comparison, original and back, reload, save, sheet")
        for extra in case.get("also", []):
            extra(browser, base, case)
        material_page(browser, base, dict(case, parts=case["parts"][:1]))
        layer_editor(browser, base, case, target)
        complete_effect(browser, base, case)
        assert not errors, errors
