"""Frost breath: the original and the version for bright backgrounds side by side, their two causes, still and playing links, choosing it in every place, going back, saving, exporting, and the files from its review."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server
from old_saves import OLD, open_work, versions, without_version
from second_draft_checks import drawn, playing_link
from smoke_masses_checks import capture, complete_effect, doc, errors, layer_editor, material_page, open_page, ready

title = "선명한 갈래"
version = "#inspector .edition-control select"
kinds = ["whole", "strands", "glow", "beam"]
case = dict(name="frost-breath", edition="clear-strands", label=title, editions=[("clear-strands", title)],
            parts=["ice/frost-breath#"+key for key in ("pixels", "glow", "rays")],
            search="frost breath", effect="pixelfx-ice-frost-breath")
# What it is for, what it costs, and that three layers belong together.
advice = ["밝은 배경용", "어두운 배경에서는 둘레의 빛이 줄어듭니다", "갈래(픽셀 무늬), 선형 광원, 발광의 세 재료"]
compared = """async ([kind,seed,edition,frames])=>{
  const drawing=(await import('/tools/frost-breath/drawings.js')).breathDrawing(kind,seed,edition);
  return frames.map(n=>{const f=drawing.read(n);return trim(f.color,f.w)+trim(f.light,f.w);});
  function trim(plane,w){let s='';plane.forEach((v,i)=>{if(v)s+=(i%w)+','+Math.floor(i/w)+','+v+';';});return s;}
}"""


def compare_page(browser, base):
    page = open_page(browser, 1440, 1000)
    url = base+"/tools/frost-breath/index.html"
    settle = lambda: page.wait_for_selector("#match[data-count]")
    where = lambda: (page.input_value("#seed"), page.input_value("#time"))
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())")
    causes = lambda key: page.evaluate("key=>[...document.querySelectorAll('[data-cause]')].map(o=>Number(o.dataset[key]))", key)
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#time", "#zoom", "#speed")] == ["11", "22", "1", "1"] and page.is_checked("#light")
    # The complete effect and three layers on two backgrounds for both versions, then the four causes on both.
    assert page.locator(".versions canvas").count() == 16 and page.locator("canvas").count() == 24
    assert page.locator("canvas").first.bounding_box()["width"] == 204
    assert "확정된 선택판" in page.inner_text(".versions") and "미확정" not in page.inner_text("main")
    for word in ["밝은 배경용", "어두운 배경에서는 둘레의 빛이 줄어듭니다", "세 재료가 함께 바뀝니다"]:
        assert word in page.inner_text("main"), word
    capture(page, "frost-breath-compare-full")
    for seed in [11, 17, 1234]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in [0, 9, 22, 35]:
            page.click(f'#frames button[value="{frame}"]')
            lit, count, lost = shots(), int(page.get_attribute("#match", "data-count")), causes("lost")
            page.uncheck("#light")
            plain, bare = shots(), causes("lost")
            page.check("#light")
            assert count > 300 and shots() == lit, (seed, frame, count)
            for i in range(8):
                # Whole, strands, glow, beam: the strands have no light, the lights nothing without it.
                assert lit[i] != lit[i+8] and (plain[i] != plain[i+8]) == (i < 4), (seed, frame, i)
                assert (lit[i] == plain[i]) == (i in (2, 3)), (seed, frame, i)
            # The outer two of the causes are the two versions themselves.
            assert [lit[16], lit[17]] == [lit[1], lit[0]] and [lit[22], lit[23]] == [lit[9], lit[8]], (seed, frame)
            # In a single frame the narrower light may add little. The averages are in the tests.
            assert lost[3] < min(lost[0], lost[1])*.75, (seed, frame, lost)
            # Without light only the colour counts. The packaged effect rounds a few cells the other way.
            assert abs(bare[0]-bare[1]) < 2 and abs(bare[2]-bare[3]) < 2 and bare[3] < bare[0]/2, (seed, frame, bare)
    for extra in ["", "&light=0", "&zoom=2", "&light=0&zoom=4", "&speed=0.25"]:
        page.goto(url+"?seed=17&frame=9"+extra)
        settle()
        before = shots()
        page.reload()
        settle()
        assert where() == ("17", "9") and page.url.endswith("?seed=17&frame=9"+extra) and shots() == before
        assert page.is_checked("#light") == ("light" not in extra) and page.input_value("#zoom") == (extra[-1] if "zoom" in extra else "1")
        if "zoom" in extra:
            assert page.locator("canvas").first.bounding_box()["width"] == {"2": 408, "4": 544}[extra[-1]]
            capture(page, "frost-breath-zoom"+extra[-1]+"-full")
    # Every link on the page opens its own scene.
    links = page.evaluate("()=>[...document.querySelectorAll('.scenes a')].map(a=>a.getAttribute('href'))")
    assert len(links) == 12
    for link in [l for l in links if "play" not in l]:
        page.goto(url+link)
        settle()
        assert page.url.endswith(link), link
    page.goto(url+"?seed=11&frame=0&play=1")
    page.wait_for_function("document.querySelector('#play').textContent==='Ⅱ 일시 정지'", timeout=60000)
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[],seen=new Set();
      let last=time.valueAsNumber;
      const watch=now=>{
        const n=time.valueAsNumber;
        if(starts.length>0)seen.add(n);
        if(n<last)starts.push(now);
        last=n;
        starts.length>3?done([(starts[3]-starts[0])/3000,seen.size]):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap[0]-1.2) < .05 and lap[1] == 36, lap
    page.click("#play")
    settle()
    playing_link(page, url, settle, 17, 4)
    for width in [1920, 1140, 820, 390]:
        page.set_viewport_size({"width": width, "height": 900})
        for scale in ["1", "2", "4"]:
            page.select_option("#zoom", scale)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, scale)
        page.select_option("#zoom", "1")
        capture(page, f"frost-breath-compare-{width}")
    page.close()
    print("PASS comparison, causes and links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def review_file(browser, base, target, kind):
    seed, frames = 17, [4, 15, 22]
    page = open_page(browser)
    page.goto(f"{base}/tools/frost-breath/index.html?seed={seed}&frame=9")
    page.wait_for_selector("#match[data-count]")
    with page.expect_download() as download:
        page.click(f'[data-review="{kind}"]')
    file = Path(target)/(kind+".guided.json")
    download.value.save_as(file)
    page.close()
    sent = json.loads(file.read_text(encoding="utf-8"))
    assert sent["seed"] == seed and [c["options"]["edition"] for c in sent["cues"]] == ["clear-strands"]

    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file", file)
    page.wait_for_function("vfxEasy.document.cues.length===1")
    ready(page)
    names = lambda: versions(page.locator(version))
    assert doc(page) == sent and page.input_value(version) == "clear-strands"
    assert names() == [title] and title in page.inner_text("#inspector .selected-title")
    later = page.evaluate(drawn, frames)
    assert later == page.evaluate(compared, [kind, seed, "clear-strands", frames])
    capture(page, "frost-breath-editor-"+kind)
    said = page.inner_text("#inspector .edition-control small")
    assert all(word in said for word in advice), said
    # The original is in no list. The same work from before there were versions has it, until the version is chosen there.
    old = without_version(sent)
    open_work(page, old)
    ready(page)
    assert page.input_value(version) == "" and names() == [OLD, title]
    plain = page.evaluate(drawn, frames)
    assert plain == page.evaluate(compared, [kind, seed, None, frames]) and plain != later
    page.select_option(version, "clear-strands")
    ready(page)
    assert doc(page) == sent and names() == [title] and page.evaluate(drawn, frames) == later
    page.click("#undo")
    ready(page)
    assert doc(page) == old and names() == [OLD, title] and page.evaluate(drawn, frames) == plain
    page.click("#undo")
    ready(page)
    assert doc(page) == sent and page.input_value(version) == "clear-strands"
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == sent and page.evaluate(drawn, frames) == later
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/(kind+"-saved.guided.json")
    download.value.save_as(saved)
    assert json.loads(saved.read_text(encoding="utf-8")) == sent
    if not page.is_visible("#export-selected-particle"):
        page.click("#layer-export")
    with page.expect_download(timeout=60000) as download:
        page.click("#export-selected-particle")
    sheet = Path(target)/(kind+".zip")
    download.value.save_as(sheet)
    with ZipFile(sheet) as archive:
        assert any(n.endswith(".png") for n in archive.namelist())
    page.evaluate("localStorage.clear()")
    page.close()


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    compare_page(browser, base)
    for kind in kinds:
        review_file(browser, base, target, kind)
    print("PASS the four files of the review: same picture as the comparison, the original of an old save, the version chosen there, undo, reload, save, sheet")
    material_page(browser, base, case)
    layer_editor(browser, base, case, target)
    complete_effect(browser, base, case)
    assert not errors, errors
