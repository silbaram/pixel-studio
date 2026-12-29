"""Gray colours under review for the smoke preset 잿빛 기둥: compare, still and playing links, choose, return, save, reopen and export."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server
from second_draft_checks import drawn, playing_link
from smoke_masses_checks import capture, doc, errors, open_page, ready

draft = '#inspector [data-material-preset="ash-column-gray"]'
version = "#inspector .edition-control select"
fixture = json.loads((Path(__file__).parent.parent/"tests/fixtures/ash-column-original.json").read_text(encoding="utf-8"))
frames = [4, 18, 33, 42]
compared = """async ([name,seed,frames])=>{
  const {columnDrawing,candidate,original}=await import('/tools/ash-column/drawings.js');
  const drawing=columnDrawing(seed,name==='original'?original:candidate);
  return frames.map(n=>{const f=drawing.read(n);return trim(f.color,f.w)+trim(f.light,f.w);});
  function trim(plane,w){let s='';plane.forEach((v,i)=>{if(v)s+=(i%w)+','+Math.floor(i/w)+','+v+';';});return s;}
}"""


def compare_page(browser, base, target):
    page = open_page(browser, 1440, 1000)
    url = base+"/tools/ash-column/index.html"
    settle = lambda: page.wait_for_selector("#match[data-shape]")
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())")
    number = lambda key: int(page.get_attribute("#match", "data-"+key))
    controls = ("#seed", "#time", "#edition", "#zoom", "#glow", "#speed")
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in controls] == ["5", "18", "", "1", "0", "1"]
    assert page.locator("canvas").count() == 4 and page.locator("canvas").first.bounding_box()["width"] == 256
    assert "미확정" in page.inner_text("figure.draft figcaption") and "미확정" not in page.inner_text("figure:not(.draft) figcaption")
    capture(page, "ash-column-compare")
    for edition in ["", "mixed-sizes", "mixed-sizes-2"]:
        page.select_option("#edition", edition)
        for seed in [5, 9]:
            page.click(f'#presets button[value="{seed}"]')
            for frame in [4, 18, 33]:
                page.click(f'#frames button[value="{frame}"]')
                assert len(set(shots())) == 4 and number("shape") == 0 and number("colour") > 300, (edition, seed, frame)
        shades = page.evaluate("()=>[...document.querySelectorAll('[data-look]')].map(o=>[o.dataset.yellow,o.dataset.dark,o.dataset.bright].map(Number))")
        assert shades[0][0] > 15 and shades[1][0] == 0 and min(shades[1][1:]) > 5, shades
    # Nothing but the background before the first cell and after the last one.
    for frame in ["0", "49"]:
        page.fill("#time", frame)
        images = shots()
        assert images[:2] == images[2:] and number("shape") == number("colour") == 0
    for query in ["seed=5&frame=18", "seed=9&frame=36", "seed=1234&frame=22&edition=mixed-sizes-2&zoom=2&glow=1&gray=1&light=0"]:
        page.goto(url+"?"+query)
        settle()
        first = shots()
        page.reload()
        settle()
        wanted = {"edition": "", "zoom": "1", "glow": "0"} | dict(p.split("=") for p in query.split("&"))
        assert [page.input_value(s) for s in controls[:5]] == [wanted[k] for k in ("seed", "frame", "edition", "zoom", "glow")]
        assert page.url.endswith("?"+query) and shots() == first
        assert page.is_checked("#gray") == ("gray" in wanted) and page.is_checked("#light") == ("light" not in wanted)
    # The preset gives no light. With glow both do.
    for query, lit in [("seed=5&frame=18", False), ("seed=5&frame=18&glow=1", True)]:
        page.goto(url+"?"+query)
        settle()
        first = shots()
        page.uncheck("#light")
        assert [a != b for a, b in zip(first, shots())] == [lit]*4
    page.goto(url+"?seed=x&frame=999&edition=none")
    settle()
    assert [page.input_value(s) for s in controls[:3]] == ["5", "49", ""]
    # 50 frames and a pause of 14 at 30 fps.
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[],seen=new Set();
      let last=0;
      document.querySelector('#play').click();
      const watch=now=>{
        const n=time.valueAsNumber;
        if(starts.length===1)seen.add(n);
        if(n<last)starts.push(now);
        last=n;
        starts.length>2?done([(starts[2]-starts[0])/2000,seen.size]):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap[0]-64/30) < .07 and lap[1] >= 47, lap
    page.click("#play")
    settle()
    playing_link(page, url, settle, 17, 4)
    page.goto(url+"?seed=17&frame=18&edition=mixed-sizes-2")
    settle()
    with page.expect_download() as download:
        page.click("#review")
    file = Path(target)/"review.guided.json"
    download.value.save_as(file)
    page.goto(url+"?seed=9&frame=36")
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    settle()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "ash-column-compare-phone")
    page.close()
    print("PASS comparison page, same shapes, links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")
    return file


def fits(page):
    """Every button of the presets shows its whole name inside the panel."""
    return page.evaluate("""()=>{const root=document.querySelector('#inspector .material-picker'),edge=root.getBoundingClientRect();
      return [...root.querySelectorAll('button')].every(b=>{const r=b.getBoundingClientRect();
        return r.left>=edge.left-1&&r.right<=edge.right+1&&b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1;});}""")


def layer_editor(browser, base, target, review):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.click('[data-add-material="body"]')
    ready(page)
    assert page.locator("#inspector .draft-preset").count() == 0
    page.click("#undo")
    page.click('[data-add-material="smoke"]')
    ready(page)
    # The comparison is about the drawing from before the versions, so the layer is one saved then.
    start = doc(page)
    page.click('[data-material-preset="0"]')
    assert doc(page)["cues"][0]["options"] == fixture["presets"]["part-smoke"][0]["options"] | {"edition": "a-form"}
    del start["cues"][0]["options"]["edition"]
    before = Path(target)/"before.guided.json"
    before.write_text(json.dumps(start, ensure_ascii=False), encoding="utf-8")
    page.set_input_files("#document-file", before)
    page.wait_for_function("!vfxEasy.document.cues[0].options.edition")
    ready(page)
    assert doc(page) == start
    # The default smoke and the three presets are as they were. The new one says it is under review.
    names = [page.inner_text(f'#inspector [data-material-preset="{n}"]').strip() for n in range(3)]
    assert names == [p["name"] for p in fixture["presets"]["part-smoke"]], names
    assert "검토 중" in page.inner_text(draft) and "아직 확정한 프리셋이 아닙니다" in page.inner_text("#inspector .material-picker")
    page.locator(draft).scroll_into_view_if_needed()
    assert fits(page)
    seed = start["seed"]
    picture = lambda name: page.evaluate(compared, [name, seed, frames])
    page.click('[data-material-preset="0"]')
    ready(page)
    original = doc(page)
    assert original["cues"][0]["options"] == fixture["presets"]["part-smoke"][0]["options"]
    assert page.evaluate(drawn, frames) == picture("original")
    page.click(draft)
    ready(page)
    chosen = doc(page)
    back = json.loads(json.dumps(chosen))
    assert (back["cues"][0]["options"]["color"], back["cues"][0]["options"]["accentColor"]) == ("#8a8083", "#9eaad5")
    back["cues"][0]["options"].update({k: original["cues"][0]["options"][k] for k in ("color", "accentColor")})
    assert back == original
    now = page.evaluate(drawn, frames)
    assert now == picture("candidate") != picture("original")
    page.locator("#seek").evaluate("(el)=>{el.value=.6;el.dispatchEvent(new Event('input'))}")
    page.wait_for_timeout(200)
    capture(page, "ash-column-editor")
    # Back by the original preset, by undo, and to the start.
    page.click('[data-material-preset="0"]')
    ready(page)
    assert doc(page) == original and page.evaluate(drawn, frames) == picture("original")
    page.click("#undo")
    assert doc(page) == chosen
    page.click("#undo")
    assert doc(page) == original
    page.click('[data-material-preset="base"]')
    ready(page)
    assert doc(page) == start
    page.click(draft)
    page.select_option(version, "mixed-sizes-2")
    ready(page)
    mixed = doc(page)
    assert mixed["cues"][0]["options"] == chosen["cues"][0]["options"] | {"edition": "mixed-sizes-2"}
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == mixed
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/"column.guided.json"
    download.value.save_as(saved)
    assert json.loads(saved.read_text(encoding="utf-8")) == mixed

    sheets = {}
    for name in ["draft", "original"]:
        page.click(draft if name == "draft" else '[data-material-preset="0"]')
        ready(page)
        if not page.is_visible("#export-selected-particle"):
            page.click("#layer-export")
        with page.expect_download(timeout=60000) as download:
            page.click("#export-selected-particle")
        path = Path(target)/(name+".zip")
        download.value.save_as(path)
        with ZipFile(path) as archive:
            sheets[name] = {n: archive.read(n) for n in archive.namelist()}
    images = [n for n in sheets["draft"] if n.endswith(".png")]
    assert images and sheets["draft"].keys() == sheets["original"].keys()
    assert any(sheets["draft"][n] != sheets["original"][n] for n in images)

    page.click(draft)
    page.click("#save-my-material")
    page.fill("#preset-name", "회색 기둥 시험")
    page.click("#preset-submit")
    page.click('[data-material-preset="0"]')
    ready(page)
    page.click('#personal-presets [data-personal-preset="회색 기둥 시험"]')
    ready(page)
    # A personal preset also keeps the pattern seed it was saved with.
    own = doc(page)["cues"][-1]["options"]
    assert own.pop("patternSeed") == seed and own == chosen["cues"][0]["options"] | {"edition": "a-form"}, own

    # Reopen elsewhere: this work, the file from the comparison, and work from before this change.
    fresh = open_page(browser)
    fresh.goto(base+"/pages/easy.html?layers=1")
    fresh.wait_for_function("!!window.vfxEasy")
    stored = Path(target)/"stored.guided.json"
    stored.write_text(json.dumps(fixture["document"]["saved"], ensure_ascii=False), encoding="utf-8")
    for path in [saved, review, stored]:
        sent = json.loads(path.read_text(encoding="utf-8"))
        fresh.set_input_files("#document-file", path)
        fresh.wait_for_function("name=>vfxEasy.document.name===name&&vfxEasy.document.cues.length===1", arg=sent["name"])
        ready(fresh)
        assert doc(fresh) == sent, path.name
    assert json.loads(review.read_text(encoding="utf-8"))["seed"] == 17
    # On a narrow screen the row still fits.
    fresh.set_viewport_size({"width": 390, "height": 844})
    fresh.locator(draft).scroll_into_view_if_needed()
    assert fits(fresh)
    capture(fresh, "ash-column-editor-phone")
    fresh.close()
    page.close()
    print("PASS choose, original, undo, default, reload, save, reopen, sheet, personal preset, stored work")


def skill_editor(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    page.click("#open-materials")
    page.select_option("#material-mode", "add")
    page.click("#material-toggle")
    page.check('[data-material="smoke"] .material-pick input')
    page.click("#material-apply")
    page.wait_for_selector(draft)
    plain = doc(page)
    page.click(draft)
    chosen = doc(page)
    assert chosen["cues"][:-1] == plain["cues"][:-1] and chosen["cues"][-1]["options"]["color"] == "#8a8083"
    page.click('[data-material-preset="0"]')
    assert doc(page)["cues"][-1]["options"] == fixture["presets"]["part-smoke"][0]["options"] | {"edition": "a-form"}
    page.click("#undo")
    assert doc(page) == chosen
    page.wait_for_timeout(900)
    page.reload()
    page.wait_for_function("!!window.vfxEasy")
    assert doc(page) == chosen
    page.close()
    print("PASS choice in a skill, original, undo and reload")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    review = compare_page(browser, base, target)
    layer_editor(browser, base, target, review)
    skill_editor(browser, base)
    assert not errors, errors
