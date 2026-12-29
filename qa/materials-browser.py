"""Check the material mixer, independent tracks and both export paths in Chrome."""
from base64 import b64encode
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from browser_tools import chromium, studio_server


def document():
    return page.evaluate("vfxEasy.document")


def screenshot(tab, name):
    if directory := os.environ.get("PIXEL_STUDIO_UI_REPORT"):
        folder = Path(directory)
        folder.mkdir(parents=True, exist_ok=True)
        tab.screenshot(path=folder / (name+".png"))


def download(selector, name):
    path = Path(temp) / name
    with page.expect_download(timeout=25000) as result:
        page.click(selector)
    result.value.save_as(path)
    return path


def ready(tab):
    tab.wait_for_function("""() => vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)
      && !document.querySelector('#scene-anchor').hidden""")


def visible_preview(tab):
    tab.wait_for_function("""() => {
      const c=document.querySelector('#material-canvas');
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return data.some((v,i)=>i%4!==3 && v>90);
    }""")


def check_width(tab):
    assert tab.evaluate("""() => {
      const dialog=document.querySelector('#material-editor');
      const list=document.querySelector('.material-layout');
      return document.documentElement.scrollWidth<=innerWidth && dialog.scrollWidth<=dialog.clientWidth
        && list.scrollWidth<=list.clientWidth && dialog.getBoundingClientRect().bottom<=innerHeight;
    }""")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    errors = []
    page = browser.new_page(viewport={"width":1440,"height":1000}, reduced_motion="reduce")
    page.set_default_timeout(10000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    page.goto(base+"/pages/easy.html?materials=1")
    visible_preview(page)
    original = document()
    assert page.locator(".material-pick input:checked").count()==6
    assert page.locator("#material-jumps button").all_text_contents()==["날아갈 때","맞았을 때","사라질 때"]
    check_width(page)
    page.click("#material-play")
    page.wait_for_function("Number(document.querySelector('#material-seek').value)>.35")
    page.click("#material-play")
    page.locator("#material-jumps button").nth(1).click()
    assert float(page.input_value("#material-seek"))>1.2
    page.click("#material-toggle")
    assert page.is_disabled("#material-apply")
    page.locator('[data-material="trail"] .material-shape').select_option("나선 리본")
    assert page.locator(".material-pick input:checked").count()==1
    page.select_option("#material-mode","add")
    page.click("#material-apply")
    assert document()["cues"][:-1]==original["cues"]
    assert document()["cues"][-1]["options"]["style"]=="나선 리본"
    page.click("#undo")
    assert document()==original
    page.click("#open-materials")
    page.click("#material-cancel")
    assert document()==original
    page.click("#open-materials")
    page.get_by_role("button",name="서리 결정").click()
    page.fill('[data-material="trail"] .material-color',"#35bcff")
    page.select_option('[data-material="shards"] .material-stage',"launch")
    page.select_option('[data-material="shards"] .material-stage',"impact")
    page.locator("#material-jumps button").first.click()
    page.fill("#material-name","서리 혜성")
    visible_preview(page)
    screenshot(page,"materials")
    page.click("#material-apply")
    ready(page)
    before = document()
    assert before["name"]=="서리 혜성"
    assert page.locator(".seq-clip").count()==6
    assert page.evaluate("vfxEasy.historyLength")==1
    assert page.evaluate("JSON.parse(localStorage.getItem('pixel-vfx-studio.easy.v1.previous'))")==original
    assert before["cues"][2]["options"]["color"]=="#35bcff"
    assert before["cues"][3]["options"]["style"]=="얼음 결정"
    page.select_option(".material-inspector select","별의 핵")
    ready(page)
    page.focus("#scene-anchor")
    page.keyboard.press("ArrowRight")
    ready(page)
    edited = document()
    assert edited["cues"][3]["offsetX"]==1 and edited["cues"][3]["options"]["style"]=="별의 핵"
    assert all(c==before["cues"][i] for i,c in enumerate(edited["cues"]) if i!=3)
    page.get_by_role("button",name="다른 효과로 교체").click()
    page.click("#picker-materials")
    assert page.locator(".material-pick input:checked").count()==1
    page.locator('[data-material="wave"] .material-pick').click()
    page.click("#material-apply")
    replacement=document()["cues"][3]
    assert replacement["effect"]=="part-wave"
    assert all(replacement[k]==v for k,v in edited["cues"][3].items() if k not in ("effect","options"))
    page.click("#undo")
    assert document()==edited
    page.get_by_role("button",name="쏠 때 효과 추가").click()
    page.click("#picker-parts")
    page.click("#picker-materials")
    assert page.locator(".material-pick input:checked").count()==1
    assert page.is_hidden("#material-mode")
    page.click("#material-apply")
    assert document()["cues"][-1]["phase"]=="launch" and document()["cues"][:-1]==edited["cues"]
    page.click("#undo")
    assert document()==edited

    page.click('#stage-list [data-cue-id="part-body-1"]')
    ready(page)
    page.wait_for_selector("#notice",state="hidden")
    page.evaluate("scrollTo(0,0)")
    screenshot(page,"material-stage")
    archive = download("#export-package","stage.zip")
    if directory := os.environ.get("PIXEL_STUDIO_UI_REPORT"):
        (Path(directory)/"frost-comet.zip").write_bytes(archive.read_bytes())
    with ZipFile(archive) as z:
        skill=json.loads(z.read(edited["id"]+".skill.json"))
        assert len(skill["bindings"])==6 and skill["bindings"][3]["offsetX"]==1
        assert skill["assets"][3]["project"]["params"]["material"]==edited["cues"][3]["options"]
    page.click('#stage-list [data-cue-id="part-glow-1"]')
    ready(page)
    glow=download("#export-selected-particle","light.zip")
    with ZipFile(glow) as z:
        assert json.loads(z.read("effect.guided.json"))["cues"]==[edited["cues"][1]]
        png=b64encode(z.read("atlas.png")).decode()
        assert page.evaluate("""async encoded=>{
          const img=new Image();
          img.src='data:image/png;base64,'+encoded;
          await img.decode();
          const c=document.createElement('canvas');
          c.width=img.width;c.height=img.height;
          const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
          return ctx.getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3 && v>0);
        }""",png)

    guided=browser.new_page()
    guided.on("dialog", lambda d: d.accept())
    guided.on("pageerror", lambda e: errors.append(str(e)))
    guided.goto(base+"/pages/guided.html")
    guided.set_input_files("#document-file",archive)
    guided.wait_for_function("vfxGuided.document.cues.length===6",timeout=10000)
    assert guided.evaluate("vfxGuided.document")==edited
    assert guided.locator('[data-cue-id="part-body-1"] [data-option-key="style"]').input_value()=="별의 핵"
    guided.close()

    mobile=browser.new_page(viewport={"width":390,"height":844},has_touch=True,reduced_motion="reduce")
    mobile.on("dialog",lambda d:d.accept())
    mobile.on("pageerror", lambda e: errors.append(str(e)))
    mobile.set_default_timeout(10000)
    mobile.goto(base+"/pages/easy.html")
    mobile.set_input_files("#document-file",archive)
    mobile.wait_for_function("vfxEasy.document.cues.length===6")
    assert mobile.evaluate("vfxEasy.document")==edited
    mobile.click("#open-materials")
    mobile.click("#material-switch")
    assert mobile.is_visible("#material-canvas")
    mobile.select_option("#material-mode","add")
    visible_preview(mobile)
    check_width(mobile)
    screenshot(mobile,"materials-mobile")
    mobile.set_viewport_size({"width":320,"height":640})
    check_width(mobile)
    mobile.click("#material-switch")
    assert mobile.is_visible("#material-list")
    check_width(mobile)
    mobile.click("#material-cancel")
    mobile.reload()
    mobile.wait_for_function("vfxEasy.document.cues.length===6")
    assert mobile.evaluate("vfxEasy.document")==edited
    assert not errors, errors
    print("PASS material selection, playback, independent edits, replace, undo, stage ZIP, glow atlas and mobile restore")
