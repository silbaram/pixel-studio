"""Exercise the scene presets and edits through the real worker and downloads."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server


def capture(tab, name):
    if directory := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        folder = Path(directory)
        folder.mkdir(parents=True, exist_ok=True)
        tab.screenshot(path=folder / (name+".png"))


def work():
    return page.evaluate("vfxEasy.document")


def ready(tab):
    tab.wait_for_function("""() => vfxEasy.stats?.regions.some(r=>!r.empty) && !vfxEasy.state.rejected.length""")


def open_type(kind):
    page.click("#open-scene")
    page.click(f'#scene-choices [data-type="{kind}"]')


def apply_type():
    page.click("#type-apply")
    page.wait_for_selector("#scene-picker", state="hidden")
    ready(page)


def download(kind, selector="#export-package"):
    with page.expect_download(timeout=25000) as event:
        page.click(selector)
    archive = Path(temp) / (kind+".zip")
    event.value.save_as(archive)
    if directory := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        (Path(directory) / (kind+".zip")).write_bytes(archive.read_bytes())
    return archive


def timing(key,value):
    page.fill("#scene-"+key, str(value))
    page.press("#scene-"+key,"Tab")
    ready(page)
    assert work()["scene"][key]==value


def check_layout(tab):
    assert tab.evaluate("""() => {
      const d=document.querySelector('#scene-picker');
      return document.documentElement.scrollWidth<=innerWidth && (!d.open ||
        (d.scrollWidth<=d.clientWidth+1 && d.getBoundingClientRect().right<=innerWidth));
    }""")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    errors=[]
    page=browser.new_page(viewport={"width":1440,"height":1000},reduced_motion="reduce")
    page.set_default_timeout(12000)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("dialog",lambda dialog:dialog.accept())
    page.goto(base+"/pages/easy.html?types=area")
    page.wait_for_function("""() => {
      const c=document.querySelector('#type-canvas');
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4!=3&&v>100);
    }""")
    initial=work()
    assert page.locator("#scene-choices button").count()==4
    capture(page,"type-picker")
    page.click("#type-play")
    page.wait_for_function("Number(document.querySelector('#type-seek').value)>1.15")
    page.keyboard.press("Escape")
    assert work()==initial and page.evaluate("vfxEasy.historyLength") == 0
    open_type("burst")
    apply_type()
    assert work()["scene"]["type"]=="burst"
    assert page.is_hidden("#scene-target") and page.inner_text("#scene-origin")=="중심"
    assert page.evaluate("vfxEasy.recipe.scenarios[0].events[1].at")==0
    timing("duration",.55)
    download("burst")
    page.click("#undo")
    page.click("#undo")
    assert work()==initial and not page.is_hidden("#scene-target")

    open_type("area")
    apply_type()
    timing("duration",1.35)
    page.click("#scene-jump")
    ready(page)
    assert 1.35 < page.evaluate("vfxEasy.time") < 2
    area=work()
    assert page.locator('[data-phase="impact"] .seq-name small').first.inner_text()=="펼쳐질 때"
    download("area")
    page.click("#open-materials")
    page.select_option("#material-mode","add")
    page.click("#material-toggle")
    page.click('[data-material="glow"] .material-pick')
    assert page.locator('[data-material="glow"] .material-stage option:checked').inner_text()=="예고할 때"
    sample=page.locator('[data-material="glow"] .material-thumb').evaluate('c=>c.toDataURL()')
    page.click("#material-apply")
    assert work()["cues"][-1]["duration"]==1.35
    assert page.locator('#inspector .selected-title .material-thumb').evaluate('c=>c.toDataURL()')==sample
    page.click("#undo")
    assert work()==area

    open_type("sustain")
    page.click("#scene-keep")
    apply_type()
    assert work()["name"]==area["name"] and work()["id"]==area["id"]
    for old,new in zip(area["cues"],work()["cues"]):
        assert all(new.get(k)==v for k,v in old.items() if k not in ("attachment","reason"))
    assert work()["cues"][2]["attachment"]=="follow"
    page.click("#undo")
    assert work()==area
    open_type("sustain")
    apply_type()
    assert page.locator(".seq-echo").count()==2
    page.click("#scene-jump")
    assert 1 < page.evaluate("vfxEasy.time") < 2
    timing("duration",6)
    timing("interval",.75)
    assert page.inner_text("#scene-key")=="맥동 8회"
    assert page.locator(".seq-pulse").count()==14
    page.click("#create-vfx")
    assert page.locator('#creation-stage option:checked').inner_text()=="반복할 때"
    page.click("#node-close")
    page.get_by_role("button",name="끝날 때 효과 추가").click()
    page.click("#picker-parts")
    page.click("#picker-materials")
    page.click("#material-apply")
    assert work()["cues"][-1]["reason"]=="completed"
    page.click("#undo")
    page.evaluate("scrollTo(0,0)")
    page.click("#scene-jump")
    ready(page)
    expected=work()
    page.wait_for_selector("#notice",state="hidden")
    capture(page,"sustain")
    archive=download("sustain")
    with ZipFile(archive) as z:
        recipe=z.read(expected["id"]+".skill.json")
        assert json.loads(recipe)==page.evaluate("vfxEasy.recipe")
        assert json.loads(z.read(expected["id"]+".guided.json"))==expected
    page.reload()
    ready(page)
    assert work()==expected and page.input_value("#scene-duration")=="6"
    # The last contact is scheduled at 3s, but the effect would only start after release.
    timing("duration",3.2)
    timing("interval",1)
    for cue in ("part-wave-1","part-shards-2"):
        page.locator('#stage-list [data-cue-id="'+cue+'"]').click()
        field=page.locator('#inspector [aria-label="시작을 늦추기 (초)"]')
        if not field.is_visible():
            page.locator("#inspector .advanced summary").click()
        field.fill(".3")
        field.press("Tab")
        assert next(c for c in work()["cues"] if c["id"]==cue)["delay"]==.3
    page.eval_on_selector("#seek","s=>{s.value='2.8';s.dispatchEvent(new Event('input'))}")
    page.click("#scene-jump")
    assert .3<page.evaluate("vfxEasy.time")<1
    page.wait_for_function("vfxEasy.state?.impacts.some(c=>c.phase==='impact')")
    for _ in range(4):
        page.click("#undo")
    assert work()==expected
    page.click('#stage-list [data-cue-id="part-wave-1"]')
    with ZipFile(download("sustain-wave","#export-selected-particle")) as z:
        assert json.loads(z.read("effect.guided.json"))["scene"]==expected["scene"]

    mobile=browser.new_page(viewport={"width":390,"height":844},has_touch=True,reduced_motion="reduce")
    mobile.set_default_timeout(12000)
    mobile.on("pageerror",lambda e:errors.append(str(e)))
    mobile.on("dialog",lambda d:d.accept())
    mobile.goto(base+"/pages/easy.html")
    mobile.set_input_files("#document-file",archive)
    mobile.wait_for_function("vfxEasy.document.scene?.type==='sustain'")
    assert mobile.evaluate("vfxEasy.document")==expected
    check_layout(mobile)
    mobile.click("#open-scene")
    mobile.click('[data-type="burst"]')
    mobile.wait_for_function("""() => {
      const c=document.querySelector('#type-canvas');
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return data.some((v,i)=>i%4===0 && v>150 && v>data[i+2]*1.4);
    }""")
    check_layout(mobile)
    capture(mobile,"types-mobile")
    mobile.set_viewport_size({"width":320,"height":640})
    check_layout(mobile)
    mobile.click("#type-cancel")
    mobile.goto(base+"/pages/guided.html")
    mobile.set_input_files("#document-file",archive)
    mobile.wait_for_function("vfxGuided.document.scene?.type==='sustain'")
    assert mobile.evaluate("vfxGuided.document")==expected
    mobile.goto(base+"/pages/recipe.html")
    mobile.set_input_files("#recipe-file",{"name":"sustain.skill.json","mimeType":"application/json","buffer":recipe})
    mobile.click("#trust-ok")
    mobile.wait_for_function("document.querySelector('#recipe-canvas').width===768")
    mobile.eval_on_selector("#scenario-seek","s=>{s.value='5.5';s.dispatchEvent(new Event('input'))}")
    mobile.wait_for_function("vfxRecipe.time===5.5 && vfxRecipe.stats?.colorPixels>0")
    assert not errors,errors
    print("PASS burst, area, sustain, timing, pulse, reuse, undo, mobile, ZIP and recipe preview")
