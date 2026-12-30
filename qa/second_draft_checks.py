"""Take the file of a drawing under review from its comparison page, open it, choose the confirmed version, see the original in an old save, go back, save, reload, reopen and export. The billow check also takes the playing link from here."""
import json
from pathlib import Path
from zipfile import ZipFile
from old_saves import OLD, open_work, versions, without_version

version = "#inspector .edition-control select"

# The layer of the document as the editor draws it, or the same drawing as the comparison page reads it.
drawn = """async frames=>{
  const {compileGuidedDocument}=await import('/src/core/guided-authoring.js');
  const {renderProject}=await import('/src/core/runtime.js');
  const {project}=compileGuidedDocument(vfxEasy.document).recipe.assets[0];
  return frames.map(n=>{const f=renderProject(project,n/project.fps,{planesOnly:true}).frame;return trim(f.color,f.w)+trim(f.light,f.w);});
  function trim(plane,w){let s='';plane.forEach((v,i)=>{if(v)s+=(i%w)+','+Math.floor(i/w)+','+v+';';});return s;}
}"""
compared = """async ([name,seed,edition,frames])=>{
  const drawing=(await import('/tools/smoke-masses/drawings.js')).smokeDrawing(name,'whole',seed,edition);
  return frames.map(n=>{const f=drawing.read(n);return trim(f.color,f.w)+trim(f.light,f.w);});
  function trim(plane,w){let s='';plane.forEach((v,i)=>{if(v)s+=(i%w)+','+Math.floor(i/w)+','+v+';';});return s;}
}"""


def review_file(browser, base, target, case):
    """`case`: page and wait (the comparison, and what it shows once drawn), name and kind, edition and label of a confirmed version to choose, editions of all confirmed ones, draft and its title, frames, and the caller's own open_page, doc, ready and capture."""
    open_page, doc, ready = case["open_page"], case["doc"], case["ready"]
    seed, frames, title = 17, case["frames"], case["title"]
    page = open_page(browser)
    page.goto(f"{base}{case['page']}?seed={seed}&frame={frames[0]}")
    page.wait_for_selector(case["wait"])
    with page.expect_download() as download:
        page.click(f'[data-review="{case["draft"]}"]')
    file = Path(target)/(case["draft"]+"-review.guided.json")
    download.value.save_as(file)
    page.close()
    sent = json.loads(file.read_text(encoding="utf-8"))
    assert sent["seed"] == seed and [c["options"]["edition"] for c in sent["cues"]] == [case["draft"]]

    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file", file)
    page.wait_for_function("vfxEasy.document.cues.length===1")
    ready(page)
    names = lambda: versions(page.locator(version))
    assert doc(page) == sent and page.input_value(version) == case["draft"]
    # The layer that has it is the only place that names it.
    listed = case.get("offered", [label for _, label in case["editions"]])
    assert names() == [*listed, title], names()
    assert title in page.inner_text("#inspector .selected-title")
    pictures, plain = {}, without_version(sent)

    def shows(edition, there):
        """The layer has this version and the list names these. It is drawn as on the comparison page, and the same as whenever it was there before."""
        ready(page)
        assert doc(page)["cues"][0]["options"].get("edition", "") == page.input_value(version) == edition and names() == there, (edition, names())
        now = page.evaluate(drawn, frames)
        assert now == page.evaluate(compared, [case["kind"], seed, edition or None, frames]) == pictures.setdefault(edition, now), edition

    shows(case["draft"], [*listed, title])
    page.select_option(version, case["edition"])
    shows(case["edition"], listed)
    page.click("#undo")
    shows(case["draft"], [*listed, title])
    # The original is in no list. The same work from before there were versions has it, until one is chosen there.
    open_work(page, plain)
    shows("", [OLD, *listed])
    page.select_option(version, case["edition"])
    shows(case["edition"], listed)
    page.click("#undo")
    shows("", [OLD, *listed])
    assert doc(page) == plain
    page.click("#undo")
    shows(case["draft"], [*listed, title])
    assert doc(page) == sent and len({"".join(p) for p in pictures.values()}) == 3
    case["capture"](page, case["draft"]+"-editor")
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == sent and page.evaluate(drawn, frames) == pictures[case["draft"]]
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/(case["draft"]+"-saved.guided.json")
    download.value.save_as(saved)
    assert json.loads(saved.read_text(encoding="utf-8")) == sent
    sheets = {}
    for edition in [case["draft"], case["edition"]]:
        if edition != case["draft"]:
            page.select_option(version, edition)
        ready(page)
        if not page.is_visible("#export-selected-particle"):
            page.click("#layer-export")
        with page.expect_download(timeout=60000) as download:
            page.click("#export-selected-particle")
        path = Path(target)/(case["draft"]+edition+".zip")
        download.value.save_as(path)
        with ZipFile(path) as archive:
            sheets[edition] = {n: archive.read(n) for n in archive.namelist() if n.endswith(".png")}
        assert sheets[edition]
    assert any(sheets[case["draft"]][n] != sheets[case["edition"]].get(n) for n in sheets[case["draft"]])

    fresh = open_page(browser)
    fresh.goto(base+"/pages/easy.html?layers=1")
    fresh.wait_for_function("!!window.vfxEasy")
    fresh.set_input_files("#document-file", saved)
    fresh.wait_for_function("vfxEasy.document.cues.length===1")
    ready(fresh)
    assert doc(fresh) == sent and fresh.evaluate(drawn, frames) == pictures[case["draft"]]
    fresh.close()
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS", case["draft"], "under review: file, same picture as the comparison, a confirmed version, the original of an old save, undo, reload, save, reopen, sheet")


def playing_link(page, url, settle, seed, frame, extra="", first=""):
    """A link may also hold the speed and start by itself. Stopping gives a still link again."""
    playing = "document.querySelector('#play').textContent==='Ⅱ 일시 정지'"
    query = f"?{first}seed={seed}&frame={frame}{extra}&speed=0.5&play=1"
    page.goto(url+query)
    page.wait_for_function(playing, timeout=60000)
    assert page.input_value("#speed") == "0.5" and page.url.endswith(query)
    page.reload()
    page.wait_for_function(playing, timeout=60000)
    page.wait_for_function(f"document.querySelector('#time').valueAsNumber>{frame}")
    page.click("#play")
    settle()
    assert "play" not in page.url and "speed=0.5" in page.url and int(page.input_value("#time")) > frame
    still = page.url
    page.reload()
    settle()
    assert page.url == still and page.input_value("#speed") == "0.5" and page.inner_text("#play") == "▶ 재생"
