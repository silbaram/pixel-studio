"""Check the four ring profiles in the editor, on disk, and against the native player."""
from pathlib import Path
import json
import os
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server


def capture(name):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True,exist_ok=True)
        page.screenshot(path=Path(folder)/(name+".png"))


def cue():
    return page.evaluate("vfxEasy.document.cues.at(-1)")


def pick(key):
    page.click('[data-ring-preset="'+key+'"]')
    page.wait_for_function("vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


def width(selector):
    assert page.locator(selector).evaluate("e=>e.scrollWidth<=e.clientWidth+1"),selector


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    page=browser.new_page(viewport={"width":1440,"height":960},reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("dialog",lambda d:d.accept())
    page.set_default_timeout(18000)
    page.goto(base+"/pages/easy.html?layers=1")
    page.click("#add-ground-ring")
    page.select_option(".material-inspector select","앞쪽 절반")
    initial=cue()
    for i,travel in enumerate(["바깥으로","안쪽으로","퍼졌다 모이기"]):
        page.click(f'[data-material-preset="{i}"]')
        assert cue()["options"]["expansion"]==travel and cue()["options"]["style"]=="앞쪽 절반"
        assert "profile" not in cue()["options"]
    pick("base")
    assert cue()==initial
    for key,n in [("blast-v1",17),("frost-v1",23),("slam-v1",19),("shadow-v1",12)]:
        pick(key)
        selected=cue()
        assert selected["effect"]=="part-ring" and selected["duration"]==n/30
        assert selected["options"]["profile"]==key and selected["options"]["style"]=="앞쪽 절반"
        assert selected["id"]==initial["id"]
        assert page.locator('[data-ring-preset="'+key+'"]').get_attribute("aria-pressed")=="true"
    pick("base")
    assert cue()==initial
    page.select_option(".material-inspector select","전체 고리")
    pick("frost-v1")
    capture("frost-preset")
    page.select_option('#inspector [aria-label="고리 진행"]','퍼졌다 모이기')
    page.fill('#inspector [aria-label="강조 색상"]','#dd88fe')
    assert cue()["options"]["profile"]=="frost-v1"
    page.click('[data-material-preset="1"]')
    assert "profile" not in cue()["options"]
    page.click("#undo")
    assert cue()["options"]["profile"]=="frost-v1" and cue()["options"]["accentColor"]=="#dd88fe"
    page.fill('#inspector [data-option-key="count"]',"3")
    page.fill('#inspector [data-option-key="radius"]',"121")
    edited=cue()
    pick("blast-v1")
    page.click("#undo")
    assert cue()==edited
    page.reload()
    page.wait_for_selector(".ring-picker")
    assert cue()==edited
    page.set_viewport_size({"width":360,"height":800})
    width("html")
    width(".ring-picker")
    page.locator(".ring-picker").scroll_into_view_if_needed()
    page.wait_for_function("vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")
    capture("ring-picker-phone")
    page.set_viewport_size({"width":1440,"height":960})
    page.click("#layer-export")
    with page.expect_download(timeout=30000) as download:
        page.click("#export-selected-particle")
    path=Path(temp)/"ring.zip"
    download.value.save_as(path)
    with ZipFile(path) as z:
        assert json.loads(z.read("effect.guided.json"))["cues"]==[edited]
        assert "atlas.png" in z.namelist()
    page.goto(base+"/pages/easy.html")
    page.get_by_role("button",name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.click("#picker-materials")
    page.click("#material-toggle")
    page.click('[data-material="ring"] .material-pick')
    page.click("#material-apply")
    pick("slam-v1")
    assert cue()["trigger"]=="contact" and cue()["options"]["profile"]=="slam-v1"
    page.goto(base+"/tools/ground-rings/index.html")
    for i,n in enumerate((17,23,19,12)):
        page.locator("#presets button").nth(i).click()
        assert str(n if i!=3 else n-2)+" / "+str(n) in page.inner_text("#summary")
        page.click("#start")
        assert page.input_value("#frame")=="0"
        page.click("#peak")
        assert int(page.input_value("#frame"))>0
        page.click("#end")
        assert int(page.input_value("#frame"))==n-1
        for actor in (False,True):
            page.set_checked("#actor",actor)
            for bright in (True,False):
                page.set_checked("#bright",bright)
                assert page.evaluate("document.querySelector('#reference').toDataURL()===document.querySelector('#result').toDataURL()")
                page.click("#play")
                page.wait_for_function("Number(document.querySelector('#frame').value)<"+str(n-1))
                page.click("#play")
                page.click("#end")
    page.click("#diff")
    assert "13 px" in page.inner_text("#metric")
    assert page.evaluate("document.querySelector('#reference').toDataURL()!==document.querySelector('#result').toDataURL()")
    capture("ring-difference")
    page.locator("#presets button").nth(1).click()
    page.uncheck("#highlight")
    page.click("#peak")
    capture("ring-comparison")
    page.set_viewport_size({"width":360,"height":800})
    width("html")
    assert not errors,errors
    print("PASS ring presets, undo, reload, atlas, skill, 4 native comparisons, backgrounds, actor and mobile")
