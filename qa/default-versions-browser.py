"""Which drawing a new effect starts with, in the real pages: an effect with a settled A drawing, one with a single confirmed version, one with several, one that is only there as materials, and work saved before versions. For each the preview before it is added, the version in the list, another one and back by undo and by the reset button, save, open again, and the sheet of the file against the engine. The original is in no list. `DEFAULT_VERSIONS=folder` keeps the screens."""
import json
import os
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, finished_card, studio_server
from smoke_masses_checks import doc, errors, open_page, ready



def script(name):
    spec = spec_from_file_location(name.replace("-", "_"), Path(__file__).with_name(name+".py"))
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


sheets, drawn = script("sheet-size-browser"), script("later-approved-browser").drawn
version = "#inspector .edition-control select"
# effect, its default, another confirmed version
samples = [("pixelfx-moves-sword-combo", "blazing-finish", "three-weights"),
           ("pixelfx-moves-rocket-launcher", "piercing-blast", "sagging-rocket"),
           ("pixelfx-impacts-hit-flash", "spreading-shock", None),
           ("pixelfx-fire-flame-pillar", "slim-core-soot-dust-torn", "slim-core")]
# Every picture of the preview in the library.
watch = """(()=>{const put=CanvasRenderingContext2D.prototype.putImageData;window.shown=[];
window.hash=a=>{const v=new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4);let h=2166136261;for(const p of v)h=Math.imul(h^p,16777619);return h>>>0;};
CanvasRenderingContext2D.prototype.putImageData=function(image,...at){if(this.canvas.id==='sample-preview')shown.push(hash(image.data));return put.call(this,image,...at);};})()"""
# The pictures the preview goes through, drawn from the default and from the bare effect.
expected = """async([effect,seed,count])=>{
  const {createDefaultCue,createGuidedCue,createCatalogCueProject}=await import('/src/core/guided-authoring.js'),{compileProject,renderProject}=await import('/src/core/runtime.js');
  return [createDefaultCue,createGuidedCue].map(make=>{
    const project=createCatalogCueProject(make(effect),seed),compiled=compileProject(project),out=[];
    for(let n=0;n<Math.min(count,Math.round(project.duration*30));n++)out.push(hash(renderProject(project,(n+.5)/30,{pass:'composite',background:'#101722',compiled}).rgba));
    return out;
  });
}"""
fresh = """async([effect,edition])=>{
  const {createGuidedCue}=await import('/src/core/guided-authoring.js'),{setEdition}=await import('/src/effects/material-parts/editions.js');
  const cue=createGuidedCue(effect);setEdition(cue.options,edition??undefined);return cue.options;
}"""


def fresh_page(browser):
    page = open_page(browser)
    page.add_init_script(watch)
    return page


def shot(page, name):
    if folder := os.getenv("DEFAULT_VERSIONS"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(folder)/(name+".png"))


def editor(page, base, layers=True):
    page.goto(base+"/pages/easy.html"+("?layers=1" if layers else ""))
    page.wait_for_function("!!window.vfxEasy")


def labels(page):
    return page.locator(version+" option").all_inner_texts()


def saved(page, target, name):
    with page.expect_download() as item:
        page.click("#save-document")
    path = Path(target)/(name+".guided.json")
    item.value.save_as(path)
    return path


def reopen(page, base, path, count, layers=True):
    page.evaluate("localStorage.clear()")
    editor(page, base, layers)
    page.set_input_files("#document-file", path)
    page.wait_for_function("d=>JSON.stringify(vfxEasy.document)===d", arg=json.dumps(json.loads(path.read_text(encoding="utf-8")), ensure_ascii=False, separators=(",", ":")))
    assert doc(page) == json.loads(path.read_text(encoding="utf-8")) and len(doc(page)["cues"]) == count


def option(page, layer):
    return next(cue for cue in doc(page)["cues"] if cue["id"] == layer)["options"]


def one(browser, base, target, effect, first, other):
    page = fresh_page(browser)
    editor(page, base)
    page.click(finished_card(page, effect))
    if page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"):
        page.click("#sample-play")
    page.wait_for_function("shown.length>24", timeout=40000)
    shot(page, "picker-"+first)
    seen = page.evaluate("shown")
    new, bare = page.evaluate(expected, [effect, doc(page)["seed"], 999])
    assert set(seen) <= set(new) and not set(seen) <= set(bare), (effect, len(set(seen)-set(new)))
    page.click("#sample-add")
    ready(page)
    layer = page.evaluate("vfxEasy.selectedId")
    base_options = page.evaluate(fresh, [effect, first])
    assert option(page, layer) == base_options and base_options["edition"] == first, effect
    names = labels(page)
    assert page.input_value(version) == first and page.locator(version+" option:checked").inner_text().endswith(" (기본)"), names
    assert sum(name.endswith(" (기본)") for name in names) == 1 and not any("원본" in name or "이전 저장본" in name or "검토" in name for name in names), names
    shot(page, "editor-"+first)
    was, picture = doc(page), page.evaluate(drawn, layer)
    if other:
        page.select_option(version, other)
        ready(page)
        assert option(page, layer)["edition"] == other and page.evaluate(drawn, layer) != picture and len(labels(page)) == len(names)
        page.click("#undo")
        ready(page)
        assert doc(page) == was and page.input_value(version) == first and page.evaluate(drawn, layer) == picture
        page.select_option(version, other)
        ready(page)
        # The other one is kept with the file as well.
        path = saved(page, target, "other")
        reopen(page, base, path, 1)
        assert page.input_value(version) == other and option(page, layer)["edition"] == other
        reset = page.locator("#inspector button", has_text="이 효과 옵션을 기본값으로")
        if not reset.is_visible():
            page.click("#inspector details.advanced > summary")
        reset.click()
        ready(page)
        assert option(page, layer) == base_options and page.input_value(version) == first and page.evaluate(drawn, layer) == picture
    path = saved(page, target, "new")
    reopen(page, base, path, 1)
    assert page.input_value(version) == first and page.evaluate(drawn, layer) == picture
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert option(page, layer) == base_options and page.evaluate(drawn, layer) == picture
    pack, _ = sheets.download(page, "#export-selected-particle", target, first+".zip")
    with ZipFile(pack) as archive:
        atlas, guided = json.loads(archive.read("atlas.json")), json.loads(archive.read("effect.guided.json"))
        cells = sheets.pixels(page, archive.read("atlas.png"), atlas["frames"])[1]
    assert cells == page.evaluate(sheets.single) and guided["cues"][0]["options"]["edition"] == first, effect
    page.close()
    return f"{len(set(seen))} pictures of the preview, {len(cells)} of the sheet, {len(names)} versions"


def skill(browser, base, target):
    """The other editor adds and replaces with the same drawing."""
    page = fresh_page(browser)
    editor(page, base, False)
    count = len(doc(page)["cues"])
    for button, effect, first in [("맞았을 때 효과 추가", "pixelfx-moves-rocket-launcher", "piercing-blast"), ("다른 효과로 교체", "pixelfx-moves-holy-smite", "bevelled-hammer")]:
        page.get_by_role("button", name=button, exact=True).click()
        page.select_option("#effect-scope", "all")
        page.click(f'#effect-grid [data-effect="{effect}"]')
        page.wait_for_function("vfxEasy.picker.ready")
        page.click("#confirm-pick")
        page.wait_for_function("e=>vfxEasy.document.cues.find(c=>c.id===vfxEasy.selectedId)?.effect===e", arg=effect)
        cue = next(c for c in doc(page)["cues"] if c["id"] == page.evaluate("vfxEasy.selectedId"))
        assert cue["options"]["edition"] == first and page.input_value(version) == first and len(doc(page)["cues"]) == count+1, cue
    page.evaluate("localStorage.clear()")
    page.close()


def material(browser, base):
    """Materials with several versions, added one after the other from the tab of the materials."""
    page = fresh_page(browser)
    editor(page, base)
    for part, first, other in [("explosions/smoke-bomb#pixels", "rolling-lumps-2", "rolling-lumps"), ("fire/flame-pillar#sim-smoke", "lifted-soot-dust", "lifted-soot"),
                               ("explosions/small-explosion#sim-smoke", "curling-smoke-4", "curling-smoke")]:
        page.fill("#material-query", part)
        page.click(f'#material-results [data-id="{part}"]')
        page.click("#sample-add")
        ready(page)
        layer = page.evaluate("vfxEasy.selectedId")
        assert page.input_value(version) == first and option(page, layer)["edition"] == first and not any("원본" in name for name in labels(page)), labels(page)
        picture = page.evaluate(drawn, layer)
        page.select_option(version, other)
        ready(page)
        assert option(page, layer)["edition"] == other and page.evaluate(drawn, layer) != picture
        page.click("#undo")
        ready(page)
        assert page.input_value(version) == first and page.evaluate(drawn, layer) == picture
    page.evaluate("localStorage.clear()")
    page.close()


def whole(browser, base, target, source, title, parts):
    """All materials of an effect that has no entry of its own: once from the list of the editor and once from the page of the materials."""
    page = fresh_page(browser)
    editor(page, base)
    page.click("#open-library")
    page.wait_for_selector("#part-library[open]")
    entries = [name for name in page.locator("#part-saved option").all_inner_texts() if name.startswith("효과 전체 · ")]
    assert len(entries) == 10, entries
    entry = next(name for name in entries if name == f"효과 전체 · {title} · {parts}개")
    page.select_option("#part-saved", label=entry)
    assert "원본" not in " ".join(page.locator("#part-list .edition-control option").all_inner_texts())
    shot(page, "whole-"+source.split("/")[1])
    page.click("#part-apply")
    page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=parts, timeout=60000)
    ready(page)
    work = doc(page)
    rule = page.evaluate("""async source=>{const {pickWhole}=await import('/studio/materials/revisions.js');return pickWhole(source).layers.map(l=>[l.id,l.edition??null]);}""", source)
    held = [[cue["effect"], cue["options"].get("edition")] for cue in work["cues"]]
    assert [e for _, e in held] == [e for _, e in rule] and any(e for _, e in rule) and all(cue["delay"] == 0 and cue["enabled"] for cue in work["cues"]), held
    # The same layers without their versions: those that nobody redrew are the same, the others are not.
    changed = page.evaluate("""async()=>{const {compileGuidedDocument}=await import('/src/core/guided-authoring.js'),{renderProject}=await import('/src/core/runtime.js');
      const now=vfxEasy.document,bare=structuredClone(now);for(const c of bare.cues)delete c.options.edition;const [a,b]=[now,bare].map(d=>compileGuidedDocument(d).recipe.assets);
      return a.map(({project},i)=>{const old=b[i].project;if(old.duration!==project.duration||old.fps!==project.fps)return 'time';for(let n=0;n<project.duration*project.fps;n+=5)if(hash(renderProject(project,n/project.fps).rgba)!==hash(renderProject(old,n/old.fps).rgba))return true;return false;});}""")
    assert changed == [bool(e) for _, e in rule], (rule, changed)
    path = saved(page, target, "whole")
    reopen(page, base, path, parts)
    assert doc(page) == work
    page.click("#undo")
    page.evaluate("localStorage.clear()")
    page.goto(base+"/pages/materials.html?part="+source.replace("/", "%2F")+"%23"+rule[0][0].split("#")[1])
    page.wait_for_selector("#whole")
    if not page.is_visible("#whole"):
        page.fill("#search", title)
        page.wait_for_timeout(500)
        page.locator("[data-id^='"+source+"#']").first.click()
    assert page.inner_text("#whole") == f"효과 전체 담기 · {parts}개 재료", page.inner_text("#whole")
    shot(page, "materials-"+source.split("/")[1])
    page.click("#whole")
    page.wait_for_function("n=>document.querySelectorAll('.layer[data-id]').length===n", arg=parts)
    shot(page, "materials-whole-"+source.split("/")[1])
    assert "원본" not in " ".join(page.locator(".edition-control option").all_inner_texts())
    page.click("#undo")
    page.wait_for_function("document.querySelectorAll('.layer[data-id]').length===0")
    page.close()
    return sum(map(bool, changed))


def old(browser, base, target):
    """Work without a version opens as it was. Its drawing is named, and is gone from the list as soon as another is chosen."""
    page = fresh_page(browser)
    for effect, first in [("pixelfx-explosions-dirt-explosion", "rising-dirt-landing"), ("pixelfx-moves-sword-combo", "blazing-finish")]:
        editor(page, base)
        page.click(finished_card(page, effect))
        page.click("#sample-add")
        ready(page)
        work = doc(page)
        del work["cues"][0]["options"]["edition"]
        path = Path(target)/"before.guided.json"
        path.write_text(json.dumps(work, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        reopen(page, base, path, 1)
        ready(page)
        layer = work["cues"][0]["id"]
        bare = page.evaluate(expected, [effect, work["seed"], 30])
        assert bare[0] != bare[1]
        assert page.input_value(version) == "" and labels(page)[0] == "이전 저장본의 그림" and not any("원본" in name for name in labels(page)), labels(page)
        shot(page, "old-"+first)
        picture = page.evaluate(drawn, layer)
        page.select_option(version, first)
        ready(page)
        assert "이전 저장본의 그림" not in labels(page) and option(page, layer)["edition"] == first and page.evaluate(drawn, layer) != picture
        page.click("#undo")
        ready(page)
        assert doc(page) == work and page.input_value(version) == "" and page.evaluate(drawn, layer) == picture
        again = saved(page, target, "old")
        assert json.loads(again.read_text(encoding="utf-8")) == work
        page.evaluate("localStorage.clear()")
    page.close()


def guided(browser, base):
    page = fresh_page(browser)
    page.goto(base+"/pages/guided.html")
    # The four Studio effects of the example have no versions.
    page.select_option("#effect-inspect", "pixelfx-fire-flame-pillar")
    page.click("#effect-add-selected")
    page.wait_for_function("document.querySelector('[data-cue-id^=pixelfx-fire-flame-pillar] .edition-control select')?.value==='slim-core-soot-dust-torn'")
    names = page.locator(".edition-control option").all_inner_texts()
    assert names and not any("원본" in name for name in names) and page.locator("[id^=archive]").count() == 0, names
    shot(page, "guided")
    page.locator(".edition-control select").first.scroll_into_view_if_needed()
    box = page.locator(".edition-control select").first.bounding_box()
    assert box["width"] > 300 and box["height"] < 60, box
    shot(page, "guided-version")
    page.close()


def room(browser, base):
    """The comparison keeps the original beside the confirmed version, and links from before still open."""
    page = fresh_page(browser)
    page.goto(base+"/tools/approved-compare/index.html")
    page.wait_for_function("document.querySelectorAll('.card.ready').length>3")
    assert page.locator(".card").count() == 313 and page.locator("#stats strong").all_inner_texts() == ["244", "313"]
    assert page.locator("#kind option[value=only]").count() == 0
    shot(page, "room")
    for link, seed, frame, shown in [("base-surge", 5, 0, None), ("piercing-blast", 1, 37, None), ("splintering-darts", 3, 36, None), ("original-scifi-scanner", 7, 40, "scanning-relief")]:
        page.goto(base+f"/tools/approved-compare/index.html?id={link}&seed={seed}&frame={frame}")
        page.wait_for_function("f=>!document.querySelector('#play').disabled&&document.querySelector('#right').width>1&&document.querySelector('#frame').textContent.startsWith('F'+f+' ')", arg=frame, timeout=30000)
        assert (shown or link) in page.inner_text("#scope"), page.inner_text("#scope")
        assert page.evaluate("()=>['#left','#right'].map(id=>{const c=document.querySelector(id);return new Set(new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)).size;})")[1] > 3
        if link != "original-scifi-scanner":
            shot(page, "room-"+link)
    page.close()


if __name__ == "__main__":
    with TemporaryDirectory() as target, studio_server(isolated=True) as base, chromium() as browser:
        only = os.getenv("DEFAULT_VERSIONS_ONLY", "").split(",") if os.getenv("DEFAULT_VERSIONS_ONLY") else None
        jobs = [(effect, lambda s=(effect, first, other): one(browser, base, target, *s)) for effect, first, other in samples]
        jobs += [("skill", lambda: skill(browser, base, target)), ("material", lambda: material(browser, base)), ("nuke", lambda: whole(browser, base, target, "explosions/nuke", "대형 구름 폭발", 13)),
                 ("old", lambda: old(browser, base, target)), ("guided", lambda: guided(browser, base)), ("room", lambda: room(browser, base))]
        for name, job in jobs:
            if only and name not in only:
                continue
            print("PASS", name, job() or "", flush=True)
    assert not errors, errors
