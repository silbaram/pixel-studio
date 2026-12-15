"""VFX workspace acceptance path, using real material sprites, downloads and storage."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server

with studio_server() as base, chromium() as browser, TemporaryDirectory() as target:
    errors = []
    page = browser.new_page(viewport={"width": 1440, "height": 960}, accept_downloads=True)
    page.set_default_timeout(12000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")

    def doc():
        return page.evaluate("vfxEasy.document")

    def cursor():
        return page.evaluate("[vfxEasy.selectedId,vfxEasy.time,vfxEasy.historyLength]")

    def seek(at):
        page.locator("#seek").evaluate("""(el, at) => {
            el.value=at; el.dispatchEvent(new Event('input'));
        }""", at)

    def edit(label, value):
        control = page.locator('#inspector [aria-label="' + label + '"]')
        control.fill(str(value))
        control.press("Tab")

    def preview(part):
        page.locator('#material-results button[data-id="' + part + '"]').click()
        page.wait_for_selector("#sample-dialog[open]")
        assert page.locator("#sample-preview").evaluate("c=>c.width>0 && c.height>0")

    fire, smoke = "fire/campfire#flame-tongue", "fire/campfire#smoke-puff"
    assert "1,584종" in page.inner_text("#material-total") and "1,890" in page.inner_text("#material-total")
    assert page.is_disabled("#layer-save") and page.is_disabled("#layer-export")
    page.select_option("#material-family", "fire")
    page.fill("#material-query", "불꽃")
    preview(fire)
    assert page.is_hidden("#sample-replace")
    page.click("#sample-star")
    page.keyboard.press("Escape")
    assert not doc()["cues"] and cursor()[2] == 0
    page.click("#material-favorites")
    assert page.locator("#material-results button[data-id]").count() == 1
    preview(fire)
    page.click("#sample-add")
    page.wait_for_function("vfxEasy.playing && vfxEasy.time>0 && vfxEasy.stats?.colorPixels>0")
    first = doc()["cues"][0]
    assert cursor()[0] == first["id"]
    page.click("#material-favorites")
    page.select_option("#material-role", "smoke")
    page.fill("#material-query", "연기")
    seek(.2)
    before = cursor()
    preview(smoke)
    page.keyboard.press("Control+z")
    page.click("#sample-cancel")
    assert before == cursor() and doc()["cues"] == [first]
    preview(smoke)
    page.click("#sample-add")
    edit("시작을 늦추기 (초)", .12)
    first, second = doc()["cues"]
    assert first["delay"] == 0 and second["delay"] == .12
    assert cursor()[0] == second["id"] and "0.12초" in page.inner_text("#clip-readout")
    assert page.locator(".seq-clip").nth(1).evaluate("el=>parseFloat(el.style.left)>0")
    page.click("#undo")
    assert doc()["cues"][1]["delay"] == 0
    edit("시작을 늦추기 (초)", .12)
    page.click("#play")
    page.wait_for_function("vfxEasy.playing && vfxEasy.time>.12")
    seek(.25)
    saved = doc()
    page.click("#layer-solo")
    page.wait_for_function("document.querySelector('#scene-stats').textContent.includes('선택 레이어만')")
    assert page.evaluate("vfxEasy.stats.regions.length > 0 && vfxEasy.stats.regions.every(r=>r.id===vfxEasy.selectedId)")
    assert doc() == saved
    page.click("#layer-solo")

    # Preview and replace never insert a third cue or move the original.
    page.select_option("#material-role", "")
    page.fill("#material-query", "불꽃")
    preview(fire)
    page.click("#sample-replace")
    changed = doc()["cues"]
    assert len(changed) == 2 and changed[0] == first
    assert changed[1]["effect"] == first["effect"] and changed[1]["id"] == second["id"]
    assert changed[1]["delay"] == .12 and changed[1]["duration"] == second["duration"]
    page.click("#undo")
    assert doc() == saved

    # Editing nodes or keys must not jump to the representative frame.
    seek(.27)
    position = cursor()[:2]
    page.click(".advanced summary")
    page.click("#edit-nodes")
    page.click("#node-close")
    assert cursor()[:2] == position and doc() == saved
    page.click("#edit-nodes")
    page.fill('[data-node-option="opacity"]', ".65")
    page.click("#node-apply")
    assert cursor()[:2] == position and doc()["cues"][1]["options"]["opacity"] == .65
    page.locator(".layer-keys summary").click()
    edit("이동 X", 7)
    page.get_by_role("button", name="키 추가", exact=True).click()
    assert cursor()[:2] == position and doc()["cues"][1]["motion"][0]["x"] == 7
    page.click("#undo")
    page.click("#undo")
    assert doc() == saved

    page.fill("#document-name", "화염 폭발")
    page.click("#layer-save")
    assert page.input_value("#assembly-vfx-name") == "화염 폭발"
    page.click("#save-assembly-vfx")
    assert "이 브라우저" in page.inner_text("#assembly-vfx-status")
    page.click("#view-stored-vfx")
    page.wait_for_selector("#shelf-preview")
    assert page.inner_text("#shelf-title") == "화염 폭발"
    page.click("#layer-mode")
    page.wait_for_function("!!window.vfxEasy")
    saved = doc()
    with page.expect_download() as download:
        page.click("#save-document")
    original = Path(target) / download.value.suggested_filename
    download.value.save_as(original)
    assert original.name.endswith(".guided.json")
    page.click("#layer-export")
    with page.expect_download(timeout=60000) as download:
        page.click("#export-composite")
    with ZipFile(download.value.path()) as archive:
        assert any(name.endswith(".png") for name in archive.namelist())
    with page.expect_download(timeout=60000) as layer:
        page.click("#export-selected-particle")
    with ZipFile(layer.value.path()) as archive:
        assert any(name.endswith(".png") for name in archive.namelist())
    assert doc() == saved
    page.click("#layer-export")

    # Reuse a bundle from the existing shelf, without writing its layers back.
    page.evaluate("""async ([fire,smoke])=>{
        const {newBundle}=await import('/src/effects/material-parts/bundle.js');
        const {saveBundle}=await import('/studio/materials/storage.js');
        const bundle=newBundle(); bundle.name='모닥불';
        bundle.layers=[fire,smoke].map((id,i)=>({id,hidden:false,delay:i*3}));
        saveBundle(localStorage,bundle);
    }""", [fire, smoke])
    page.click("#open-library")
    page.click("#part-fav")
    assert page.locator("#part-grid button").count() == 1
    page.select_option("#part-saved", label="내 묶음 · 모닥불 · 2개")
    page.click("#part-apply")
    assert [c["delay"] for c in doc()["cues"]] == [0, .12, 0, .1]
    page.click("#undo")
    assert doc() == saved

    page.click("#layer-more summary")
    page.click("#create-vfx")
    page.fill("#creation-name", "파란 불꽃")
    page.uncheck("#creation-save")
    page.click("#node-apply")
    assert len(doc()["cues"]) == 3
    seek(.19)
    position = cursor()[:2]
    page.click(".advanced summary")
    page.click("#edit-nodes")
    page.fill('[data-node-option="color"]', "#44aaff")
    page.click("#node-apply")
    assert cursor()[:2] == position
    assert doc()["particleSources"][0]["document"]["emitters"][0]["options"]["color"] == "#44aaff"
    page.set_input_files("#document-file", original)
    page.wait_for_function("vfxEasy.document.cues.length===2")
    assert doc() == saved
    page.reload()
    page.wait_for_function("window.vfxEasy?.document.cues.length===2")
    assert doc() == saved
    page.set_viewport_size({"width": 390, "height": 844})
    page.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
    for control in ["#play", "#layer-save", "#layer-export"]:
        assert page.locator(control).evaluate("""el=>{
            const r=el.getBoundingClientRect();
            return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
        }"""), control
    page.click("#layer-save")
    page.locator("#save-assembly-vfx").click(trial=True)
    page.click("#layer-save")
    assert doc() == saved
    assert not errors, errors
    print("PASS layer palette, cancel, replace, fire + smoke, time, solo, shelf, sprites, bundle, particles, JSON and reload")
