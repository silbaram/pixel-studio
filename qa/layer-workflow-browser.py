"""Layer authoring, reusable local timing, portable restore and variable-length practice."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
from browser_tools import chromium, studio_server

out=Path(os.environ.get("PIXEL_STUDIO_UI_REPORT","artifacts/material-audit"))
out.mkdir(parents=True,exist_ok=True)
with studio_server() as base, chromium() as browser, TemporaryDirectory() as tmp:
    errors=[]
    page=browser.new_page(viewport={"width":1440,"height":960},accept_downloads=True)
    page.set_default_timeout(15000)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("dialog",lambda d:d.accept())

    def doc():
        return page.evaluate("vfxEasy.document")
    def edit(label,value):
        control=page.locator('#inspector [aria-label="'+label+'"]')
        control.fill(str(value))
        control.press("Tab")
    def press(label):
        page.get_by_role("button",name=label,exact=True).click()
    def capture(name):
        page.screenshot(path=out/("layer-"+name+".png"),animations="disabled")
    def check_width():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")

    page.goto(base+"/")
    page.get_by_role("link",name="VFX 제작 시작").click()
    page.wait_for_function("()=>!!window.vfxEasy")
    assert doc()["scene"]["type"]=="layers" and not doc()["cues"]
    assert page.locator(".scene-bar").is_hidden()
    page.click("#open-library")
    for part in ["fire/campfire#flame-tongue","holy/heal#heart"]:
        page.locator('#part-grid button[data-id="'+part+'"]').click()
    page.click("#part-apply")
    page.wait_for_function("()=>vfxEasy.document.cues.length===2 && vfxEasy.stats?.colorPixels>0")
    first=doc()
    press("↓ 앞으로")
    assert doc()["cues"]==first["cues"][::-1]
    page.click("#undo")
    page.locator("#track-table .seq-name").first.click()
    press("레이어 복제")
    assert len(doc()["cues"])==3
    page.click("#undo")
    assert doc()==first
    page.locator("#track-table .seq-name").first.click()
    page.select_option('[aria-label="레이어 재생"]',"repeat")
    edit("반복 주기 (초)",.5)
    page.locator(".layer-keys summary").click()
    edit("이동 X",-10)
    press("키 추가")
    edit("키 위치 (%)",100)
    edit("이동 X",42)
    edit("불투명도 배수",.3)
    press("키 추가")
    cue=doc()["cues"][0]
    assert cue["cycle"]==.5 and [k["x"] for k in cue["motion"]]==[-10,42],cue
    assert page.input_value('[aria-label="키 위치 (%)"]')=="100", "saved key selection changed"
    edit("이동 X",40)
    press("키 갱신")
    assert [k["x"] for k in doc()["cues"][0]["motion"]]==[-10,40]
    edit("시작을 늦추기 (초)",.25)
    press("100%")
    assert abs(page.evaluate("vfxEasy.time")-.749)<.002, "key seek used an old delay"
    edit("시작을 늦추기 (초)",0)
    assert page.locator(".layer-key-mark").count()==2
    capture("keys")
    page.locator("#track-table .seq-name").nth(1).click()
    edit("시작을 늦추기 (초)",.12)
    original=doc()
    page.click("#layer-save")
    page.wait_for_function("()=>document.querySelector('#assembly-vfx-name').value===vfxEasy.document.name")
    page.fill("#assembly-vfx-name","별불")
    page.click("#save-assembly-vfx")
    assert "보관 완료" in page.inner_text("#assembly-vfx-status")
    page.click("#layer-export")
    with page.expect_download(timeout=45000) as download:
        page.click("#export-composite")
    archive=Path(tmp)/"layer.zip"
    download.value.save_as(archive)
    page.click("#skill-mode")
    page.wait_for_function("()=>!!window.vfxEasy")
    assert "scene" not in doc()
    assert doc()["cues"][0]["untilEnd"] and page.is_disabled("#flight-loop")
    page.select_option('[aria-label="레이어 재생"]',"once")
    assert page.is_enabled("#flight-loop")
    page.click("#flight-loop")
    assert doc()["cues"][0]["untilEnd"]
    assert page.is_disabled("#flight-loop") and "반복 중" in page.inner_text("#flight-loop")
    page.click("#undo")
    assert page.is_enabled("#flight-loop") and not doc()["cues"][0].get("untilEnd")
    page.click("#flight-loop")
    press("맞았을 때 효과 추가")
    page.locator("#library-picks button").filter(has_text="별불").click()
    page.wait_for_selector("#confirm-pick:enabled")
    capture("reuse")
    page.click("#group-vfx-assembly")
    assert len(doc()["cues"])==3
    assert all(c["trigger"]=="contact" for c in doc()["cues"][1:])
    assert [c["delay"] for c in doc()["cues"][1:]]==[0,.12]
    edit("묶음 시작 지연 (초)",.2)
    assert [c["delay"] for c in doc()["cues"][1:]]==[.2,.32]
    edit("시작을 늦추기 (초)",.25)
    assert page.input_value('[aria-label="묶음 시작 지연 (초)"]')=="0.25"
    edit("묶음 시작 지연 (초)",.4)
    assert [c["delay"] for c in doc()["cues"][1:]]==[.4,.47]
    saved=doc()
    page.click("#layer-mode")
    page.wait_for_function("()=>!!window.vfxEasy")
    assert original==doc()
    assert "VFX 제작" in page.title()
    page.set_viewport_size({"width":390,"height":844})
    check_width()
    page.evaluate("window.scrollTo(0,0)")
    capture("mobile")
    page.click("#skill-mode")
    page.wait_for_function("()=>!!window.vfxEasy")
    assert saved==doc()
    press("맞았을 때 효과 추가")
    page.locator("#library-picks button").filter(has_text="별불").click()
    page.click("#open-vfx-assembly")
    page.wait_for_function("()=>window.vfxEasy?.document.name==='별불'")
    assert doc()=={**original,"name":"별불"}
    page.click("#undo")
    assert original==doc()
    page.click("#skill-mode")
    page.wait_for_function("()=>!!window.vfxEasy")
    assert saved==doc()
    page.click("#practice-stage")
    page.wait_for_selector("#flight-settings:visible")
    for distance,seconds in [(60,"0.30"),(360,"1.80")]:
        for name,value in [("speed",200),("distance",distance)]:
            box=page.locator("#flight-"+name)
            box.fill(str(value))
            box.press("Tab")
        assert seconds in page.inner_text("#flight-time")
        page.click("#cast")
        page.wait_for_function("()=>document.querySelector('#stage-events').textContent.includes('명중')")
    page.select_option("#flight-result","cancel")
    page.click("#cast")
    page.wait_for_function("()=>document.querySelector('#stage-events').textContent.includes('중간 취소')")
    check_width()
    capture("practice")
    fresh=browser.new_page(viewport={"width":1440,"height":960})
    fresh.on("pageerror",lambda e:errors.append(str(e)))
    fresh.on("dialog",lambda d:d.accept())
    fresh.goto(base+"/pages/easy.html?layers=1")
    fresh.set_input_files("#document-file",archive)
    fresh.wait_for_function("()=>vfxEasy.document.cues.length===2 && vfxEasy.stats?.colorPixels>0")
    assert fresh.evaluate("vfxEasy.document")==original
    fresh.screenshot(path=out/"layer-editor.png")
    assert not errors,errors
    print("PASS layer editing, timing, groups, separate autosave, mobile, ZIP and practice")
