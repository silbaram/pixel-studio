"""Library to assembly transfer, real render worker, editing and saved bundle reuse."""
import os
from pathlib import Path
from browser_tools import chromium,studio_server

out=Path(os.environ.get("PIXEL_STUDIO_UI_REPORT","artifacts/material-audit"))
out.mkdir(parents=True,exist_ok=True)
errors=[]
with studio_server() as base,chromium() as browser:
    page=browser.new_page(viewport={"width":1440,"height":960},accept_downloads=True)
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.on("dialog",lambda dialog:dialog.accept())
    page.set_default_timeout(10000)
    def shot(name):
        page.mouse.move(0,0)
        page.screenshot(path=out/(name+".png"),animations="disabled")
    def cues():
        return page.evaluate("vfxEasy.document.cues")
    def ready():
        page.wait_for_function("() => vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId)")
    def change(label,value):
        ctrl=page.locator('#inspector [aria-label="'+label+'"]')
        ctrl.fill(value)
        ctrl.press("Tab")
    def check_size():
        assert page.locator('#part-library').evaluate("d=>d.scrollWidth<=d.clientWidth+1 && d.getBoundingClientRect().right<=innerWidth")
    page.goto(base+"/pages/materials.html")
    bolt=page.locator('.card[data-id="lightning/lightning-strike#bolt"]')
    bolt.locator(".favorite").click()
    bolt.locator(".quick").click()
    page.locator('.card[data-id="ice/ice-lance#rings"] .quick').click()
    delay=page.locator('.layer input[type="number"]').last
    delay.fill("7")
    delay.press("Tab")
    page.fill("#name","눈보라")
    page.click("#save")
    page.click("#send-stage")
    page.wait_for_selector("#part-library[open]")
    assert len(cues())==1 and page.locator("#part-list>div").count()==2
    assert page.locator("#part-grid button").count()==24
    assert '1,584종' in page.inner_text('#part-count') and '1,890개' in page.inner_text('#part-count')
    assert page.locator("#part-preview").evaluate("c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)")
    check_size()
    shot("stage-library")
    page.click('#part-play')
    page.wait_for_function("()=>Number(document.querySelector('#part-time').value)>1")
    page.click('#part-play')
    page.click("#part-apply")
    ready()
    original=cues()
    assert len(original)==3 and original[-1]["delay"]==7/30
    assert original[-2]["effect"]=="extracted-lightning-strike-bolt"
    assert original[-2]["options"]["quality"]=={"version":"enhanced-v2","strength":100}
    assert "quality" not in original[-1]["options"]
    page.click("#undo")
    assert len(cues())==1
    page.click("#open-library")
    page.click("#part-fav")
    assert page.locator("#part-grid button").count()==1
    page.click("#part-fav")
    # An oversized selection can be trimmed or opened as its own assembly.
    for i in range(16):
        page.locator("#part-grid button").nth(i).click()
    assert page.is_disabled("#part-apply") and page.is_enabled("#part-new")
    assert len(cues())==1
    page.click("#part-clear")
    page.fill("#part-search","ice rings")
    assert page.locator("#part-grid button").count()==1
    page.click("#part-grid button")
    page.click("#part-close")
    assert len(cues())==1
    page.click("#open-library")
    page.select_option("#part-saved",label="내 묶음 · 눈보라 · 2개")
    page.click("#part-new")
    ready()
    assert len(cues())==2 and page.evaluate("vfxEasy.document.scene.type")=="burst"
    assert page.evaluate("JSON.parse(localStorage.getItem('pixel-vfx-studio.easy.v1.previous')).cues.length")==1
    assert page.evaluate("vfxEasy.document.name")=="눈보라"
    change("배치 배율","0.85")
    change("회전 (°)","12")
    change("가로 위치","13")
    change("세로 위치","-6")
    change("시작을 늦추기 (초)","0.2")
    change("보이는 시간 (초)","1.2")
    page.locator('#inspector [aria-label="재생 속도"]').fill("1.5")
    page.locator('#inspector [aria-label="재료 색상"]').fill("#ff2222")
    ready()
    a,b=cues()
    assert a["placement"]["scale"]==.85 and a["placement"]["rotation"]==12
    assert a["offsetX"]==13 and a["offsetY"]==-6 and a["delay"]==.2 and a["duration"]==1.2
    assert a["options"]["speed"]==1.5 and a["options"]["color"]=="#ff2222"
    assert b["options"]["color"]=="#ffffff"
    page.locator(".seq-delay").first.press("ArrowRight")
    page.locator(".seq-duration").first.press("ArrowRight")
    assert cues()[0]["delay"]==.21 and cues()[0]["duration"]==1.21
    ready()
    page.evaluate("scrollTo(0,0)")
    shot("stage-library-edited")
    before=cues()
    with page.expect_download() as download:
        page.click("#save-document")
    path=out/"stage-library-project.json"
    download.value.save_as(path)
    page.reload()
    ready()
    assert before==cues()
    page.get_by_role("button",name="다른 효과로 교체").click()
    page.click("#picker-library")
    page.fill("#part-search","fireball body")
    page.locator('#part-grid button[data-id="fire/fireball#body"]').click()
    page.click("#part-apply")
    ready()
    assert len(cues())==2 and cues()[0]["effect"]=="extracted-fireball-body"
    assert cues()[0]["options"]["quality"]["strength"]==100
    assert cues()[0]["delay"]==.21 and cues()[0]["placement"]["scale"]==.85
    page.set_input_files("#document-file",path)
    page.wait_for_function("()=>vfxEasy.document.cues[0].effect==='extracted-lightning-strike-bolt'")
    assert cues()==before
    page.click('#play')
    page.wait_for_function("()=>vfxEasy.playing && vfxEasy.time>.25")
    page.click("#open-library")
    for width in [768,390,320]:
        page.set_viewport_size({"width":width,"height":844})
        check_size()
        if width==390:
            page.locator('#part-grid button').first.click()
            shot("stage-library-mobile")
    page.click("#part-close")
    page.goto(base+"/pages/materials.html?part=ice/ice-lance%23spear")
    page.click("#send-stage")
    page.wait_for_selector("#part-library[open]")
    assert page.locator("#part-list>div").count()==1
    page.select_option("#part-stage","launch")
    page.click("#part-apply")
    ready()
    assert cues()[-1]["effect"]=="extracted-ice-lance-spear" and cues()[-1]["phase"]=="launch"
    page.set_viewport_size({"width":1440,"height":960})
    page.goto(base+"/pages/materials.html?part=fire/fireball%23tail")
    page.click("#send-advanced")
    page.wait_for_selector("#part-library[open]")
    assert page.locator("#part-list>div").count()==1
    assert "advanced.html" in page.url
    assert "보정 100%" in page.inner_text("#part-list")
    page.click("#part-close")
    page.wait_for_function("()=>window.vfxStudio?.layers.length")
    page.click("#advanced-library")
    for i in range(8):
        page.locator("#part-grid button").nth(i).click()
    assert page.is_disabled("#part-apply") and page.is_enabled("#part-new")
    page.locator("#part-grid button").nth(8).click()
    assert page.is_disabled("#part-apply") and page.is_disabled("#part-new")
    page.select_option("#part-saved",label="내 묶음 · 눈보라 · 2개")
    check_size()
    shot("advanced-library")
    page.click("#part-apply")
    page.wait_for_function("()=>vfxStudio.project.composition?.inputs.length===3")
    page.wait_for_selector("#material-color")
    page.fill("#material-color","#33ff00")
    for key,value in (("x","16"),("angle","7"),("scale","0.8"),("timeScale","1.5")):
        page.fill("#layer-"+key,value)
        page.locator("#layer-"+key).press("Tab")
    current=page.evaluate("vfxStudio.project")
    assert current["layers"]["part1"]["x"]==16 and current["layers"]["part1"]["angle"]==7
    assert current["layers"]["part1"]["scale"]==.8 and current["layers"]["part1"]["timeScale"]==1.5
    assert current["composition"]["inputs"][1]["project"]["params"]["settings"]["color"]=="#33ff00"
    assert current["composition"]["inputs"][1]["project"]["params"]["settings"]["quality"]["strength"]==100
    assert "quality" not in current["composition"]["inputs"][2]["project"]["params"]["settings"]
    assert current["composition"]["inputs"][2]["project"]["params"]["settings"]["color"]=="#ffffff"
    page.click("#advanced-library")
    page.select_option("#part-saved",label="내 묶음 · 눈보라 · 2개")
    page.click("#part-new")
    page.click("#confirm-ok")
    page.wait_for_function("()=>vfxStudio.project.name==='눈보라' && vfxStudio.layers.length===2 && vfxStudio.currentStats.colorPixels>0")
    shot("advanced-materials")
    page.click("#undo-project")
    page.wait_for_function("()=>vfxStudio.layers.length===3")
    assert page.evaluate("vfxStudio.project")==current
    with page.expect_download() as download:
        page.click("#save-project")
    saved=out/"advanced-library-project.vfx.json"
    download.value.save_as(saved)
    page.click("#material-original")
    page.set_input_files("#project-file",saved)
    page.click("#confirm-ok")
    page.wait_for_function("()=>vfxStudio.project.composition?.inputs[1].project.params.settings.color==='#33ff00'")
    assert page.evaluate("vfxStudio.project")==current
    page.goto(base+"/pages/easy.html?library=1")
    page.wait_for_selector("#part-library[open]")
    assert page.locator("#part-grid button").count()==24
    assert "?library" not in page.url
    assert not errors,errors
    print("PASS stage + advanced library transfer, saved bundle, new, replace, undo, timing, transforms, playback, files and mobile")
