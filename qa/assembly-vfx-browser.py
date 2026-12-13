"""Save the full editor document, then reuse or edit a copy without linking the shelf."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server

out = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT", "artifacts/material-audit"))
out.mkdir(parents=True, exist_ok=True)
errors = []
with studio_server() as base, chromium() as browser, TemporaryDirectory() as tmp:
    page = browser.new_page(viewport={"width":1440, "height":960}, accept_downloads=True)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_default_timeout(20000)

    def document():
        return page.evaluate("vfxEasy.document")

    def choose():
        page.get_by_role("button", name="맞았을 때 효과 추가").click()
        page.fill("#effect-search", "치유의 불꽃")
        page.locator('#library-picks button').filter(has_text="조립 2줄").click()

    page.goto(base+"/pages/easy.html?library=1")
    page.wait_for_selector("#part-library[open]")
    for part in ["fire/campfire#flame-tongue", "holy/heal#heart"]:
        page.locator('#part-grid button[data-id="'+part+'"]').click()
    page.click("#part-new")
    page.wait_for_function("()=>vfxEasy.document.cues.length===2 && vfxEasy.stats?.regions.length")
    for row in range(2):
        page.locator("#stage-list .cue").nth(row).click()
        delay=page.locator('#inspector [aria-label="시작을 늦추기 (초)"]')
        delay.fill("0.6")
        delay.press("Tab")
    original = document()
    assert all(cue["delay"]==0.6 for cue in original["cues"])
    page.click("#save-assembly summary")
    page.wait_for_function("()=>document.querySelector('#assembly-vfx-name').value===vfxEasy.document.name")
    page.fill("#assembly-vfx-name","치유의 불꽃")
    page.click("#save-assembly-vfx")
    assert "보관 완료" in page.inner_text("#assembly-vfx-status")
    assert page.input_value("#assembly-vfx-name")=="치유의 불꽃"
    assert document() == original
    page.locator("#save-assembly").screenshot(path=out/"assembly-vfx-save.png")
    page.locator(".more summary").click()
    page.click("#new-document")
    page.locator(".more summary").click()
    destination = document()
    assert len(destination["cues"]) == 1
    # Opening the panel queues a toggle event. Input before its delivery must survive.
    page.click("#save-assembly summary")
    page.wait_for_function("()=>document.querySelector('#assembly-vfx-name').value===vfxEasy.document.name")
    value=page.evaluate("""() => new Promise(resolve => {
        const panel=document.querySelector('#save-assembly'), name=document.querySelector('#assembly-vfx-name');
        panel.addEventListener('toggle',()=>resolve(name.value),{once:true});
        panel.querySelector('summary').click();
        name.value='빠르게 입력한 이름';
        name.dispatchEvent(new Event('input',{bubbles:true}));
    })""")
    assert value=="빠르게 입력한 이름", value
    page.fill("#assembly-vfx-name","치유의 불꽃")
    page.click("#save-assembly-vfx")
    assert "다른 이름" in page.inner_text("#assembly-vfx-status")
    choose()
    page.click("#cancel-pick")
    assert document() == destination
    choose()
    page.wait_for_selector("#confirm-pick:enabled")
    assert "fps" in page.inner_text("#candidate-status")
    assert "내 VFX 1개" in page.inner_text("#effect-results")
    page.screenshot(path=out/"assembly-vfx-picker.png")
    history=page.evaluate("vfxEasy.historyLength")
    page.evaluate("""() => {
        window.saveItem = Storage.prototype.setItem;
        Storage.prototype.setItem = () => { throw new DOMException('full','QuotaExceededError'); };
    }""")
    page.click("#confirm-pick")
    assert "저장 공간" in page.inner_text("#assembly-action-error")
    assert document()==destination and page.evaluate("vfxEasy.historyLength")==history
    page.evaluate("() => {Storage.prototype.setItem=window.saveItem; delete window.saveItem;}")
    page.click("#confirm-pick")
    page.wait_for_function("()=>vfxEasy.document.cues.length===2 && vfxEasy.stats?.colorPixels>0")
    assert page.evaluate("vfxEasy.time")>=1.8-1e-8
    combined = document()
    assert combined["sources"][0]["document"]["schema"].endswith("/frame-source@1")
    assert combined["cues"][1]["trigger"]=="contact"
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.locator("#library-picks button").first.click()
    page.wait_for_selector("#confirm-pick:enabled")
    assert page.is_hidden("#expand-vfx-assembly")
    page.click("#confirm-pick")
    assert document()==combined
    page.click("#undo")
    page.click("#undo")
    assert document()==destination
    choose()
    page.click("#expand-vfx-assembly")
    assert len(document()["cues"])==3
    assert document()["cues"][0]==destination["cues"][0]
    page.click("#undo")
    assert document()==destination
    choose()
    page.click("#open-vfx-assembly")
    assert document()=={**original,"name":"치유의 불꽃"}
    page.fill("#document-name","다른 조립")
    page.locator("#document-name").press("Tab")
    page.click("#undo")
    page.click("#undo")
    assert document()==destination
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("()=>window.vfxEasy?.document.cues.length===1")
    page.set_viewport_size({"width":390,"height":844})
    choose()
    page.wait_for_selector("#confirm-pick:enabled")
    assert page.locator("#picker").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
    page.screenshot(path=out/"assembly-vfx-mobile.png")
    page.click("#confirm-pick")
    assert document()==combined
    choose()
    page.click("#forget-vfx")
    assert page.locator("#library-picks button").count()==0
    page.click("#cancel-pick")
    assert document()==combined
    page.reload()
    page.wait_for_function("()=>window.vfxEasy?.document.cues.length===2")
    assert document()==combined
    with page.expect_download() as download:
        page.click("#export-package")
    archive=Path(tmp)/"mixed.zip"
    download.value.save_as(archive)
    fresh=browser.new_page()
    fresh.on("pageerror", lambda error: errors.append(str(error)))
    fresh.on("dialog", lambda dialog: dialog.accept())
    fresh.goto(base+"/pages/easy.html")
    fresh.set_input_files("#document-file", archive)
    fresh.wait_for_function("()=>vfxEasy.document.sources?.length===1")
    assert fresh.evaluate("vfxEasy.document")==combined
    assert not errors, errors
    print("Saved assembly passed preview, reuse, undo, edit, delete, mobile, ZIP round-trip")
