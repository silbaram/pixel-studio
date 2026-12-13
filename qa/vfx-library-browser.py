"""Create an effect, reuse it in a different stage and recover the mixed ZIP in clean Chromium."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server


def capture(page, name):
    if os.environ.get("PIXEL_STUDIO_UI_REPORT"):
        output = Path(os.environ["PIXEL_STUDIO_UI_REPORT"])
        output.mkdir(exist_ok=True, parents=True)
        page.screenshot(path=output / (name + ".png"))


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    errors = []
    page = browser.new_page(viewport={"width": 1440, "height": 960})
    page.set_default_timeout(10000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/")
    page.get_by_role("link", name="스킬 제작", exact=True).click()
    page.click("#create-vfx")
    page.wait_for_selector("#node-editor[open]")
    page.fill("#creation-name", "푸른 폭발")
    page.locator('[data-node-option="color"]').fill("#44aaff")
    page.select_option("#node-tools select", "native-smoke")
    page.get_by_role("button", name="노드 추가", exact=True).click()
    page.fill('[data-node-option="delay"]', "0.15")
    page.locator('[data-node-option="delay"]').press("Tab")
    capture(page, "create")
    page.click("#node-apply")
    page.wait_for_function("vfxEasy.document.cues.length===2 && vfxEasy.stats?.colorPixels>0")
    initial = page.evaluate("vfxEasy.document.particleSources[0].document")
    assert initial["emitters"][0]["options"]["color"] == "#44aaff"
    assert initial["emitters"][1]["options"]["delay"] == .15
    page.goto(base + "/pages/advanced.html?lesson=ice")
    page.fill("#param-burstTime", "1.14")
    page.locator("#param-burstTime").press("Tab")
    page.click("#save-to-library")
    assert "보관 완료" in page.inner_text("#library-status"), page.inner_text("#library-status")
    # Both older source types share the shelf with layer/skill snapshots.
    page.goto(base + "/pages/shelf.html")
    for effect,kind in [("빙주 파열","고급 효과"),("푸른 폭발","파티클")]:
        page.locator("#shelf-list button").filter(has_text=effect).click()
        assert kind in page.inner_text("#shelf-kind")
        page.wait_for_function("""() => {
          const c=document.querySelector('#shelf-canvas');
          return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4!==3 && v>96);
        }""")
    page.click("#shelf-copy")
    page.wait_for_function("window.vfxEasy?.document.cues.length===1")
    assert page.evaluate("vfxEasy.document.scene.type")== "layers"
    assert page.evaluate("vfxEasy.document.particleSources[0].document.emitters")==initial["emitters"]
    page.goto(base + "/pages/easy.html")
    page.locator(".more summary").click()
    page.click("#empty-document")
    page.locator(".more summary").click()
    for stage, effect in [("쏠 때", "푸른 폭발"), ("맞았을 때", "빙주 파열")]:
        page.get_by_role("button", name=stage+" 효과 추가").click()
        page.locator("#library-picks button").filter(has_text=effect).click()
        page.wait_for_selector("#confirm-pick:enabled")
        capture(page, "picker")
        page.click("#confirm-pick")
    page.wait_for_function("vfxEasy.document.cues.length===2 && vfxEasy.stats?.colorPixels>0")
    page.click("#edit-nodes")
    assert page.input_value('[data-node-option="burstTime"]') == '1.14'
    page.fill('[data-node-option="burstTime"]', "1.08")
    page.click("#node-apply")
    page.wait_for_function("vfxEasy.document.sources[1].document.params.burstTime===1.08")
    expected = page.evaluate("vfxEasy.document")
    capture(page, "stage")
    with page.expect_download() as download:
        page.click("#export-package")
    archive = Path(target) / "stage.zip"
    download.value.save_as(archive)
    with ZipFile(archive) as zipped:
        recipe = zipped.read(expected["id"] + ".skill.json")
    with browser.new_context(viewport={"width": 390, "height": 844}) as fresh:
        mobile = fresh.new_page()
        mobile.set_default_timeout(10000)
        mobile.on("pageerror", lambda error: errors.append(str(error)))
        mobile.on("dialog", lambda dialog: dialog.accept())
        mobile.goto(base + "/pages/easy.html")
        mobile.set_input_files("#document-file", archive)
        mobile.wait_for_function("vfxEasy.document.sources?.length===2")
        assert mobile.evaluate("vfxEasy.document") == expected
        mobile.click("#create-vfx")
        assert mobile.locator("#node-editor").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
        mobile.wait_for_function("""() => {
          const canvas=document.querySelector('#node-canvas');
          const {data}=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
          return data.some((v,i)=>i%4!==3 && v>96);
        }""")
        capture(mobile, "mobile")
        mobile.click("#node-close")
        mobile.goto(base + "/pages/recipe.html")
        mobile.set_input_files("#recipe-file", {"name":"stage.skill.json","mimeType":"application/json","buffer":recipe})
        mobile.click("#trust-ok")
        mobile.wait_for_function("document.querySelector('#recipe-canvas').width===768")
        mobile.eval_on_selector("#scenario-seek", "s=>{s.value='1.9';s.dispatchEvent(new Event('input'))}")
        mobile.wait_for_function("vfxRecipe.stats?.colorPixels>0 && vfxRecipe.time===1.9")
    assert not errors, errors
    print("PASS Chromium VFX creation, reuse, advanced preset edits, clean ZIP restore and recipe playback")
