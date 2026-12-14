"""Exercise primary navigation, the two independent drafts and legacy entry links."""
from pathlib import Path
import os
from browser_tools import chromium, studio_server

out = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT", "artifacts/workspace-ui"))
out.mkdir(parents=True, exist_ok=True)
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1440, "height": 920})
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def document():
        page.wait_for_function("()=>!!window.vfxEasy")
        return page.evaluate("vfxEasy.document")

    def draft(name):
        page.fill("#document-name", name)
        page.press("#document-name", "Tab")
        assert document()["name"] == name
        return document()

    def home():
        page.locator(".studio-logo").click()
        page.wait_for_selector(".start")

    page.goto(base+"/")
    assert page.is_hidden("#recent") and page.is_hidden("#studio-tools .tool-links")
    page.click("#studio-tools summary")
    page.keyboard.press("Escape")
    assert page.is_hidden("#studio-tools .tool-links")
    page.click(".start")
    assert document()["scene"]["type"]=="layers" and not document()["cues"]
    page.click("#shelf-mode")
    page.wait_for_selector("#first-vfx")
    assert page.is_hidden("#shelf-preview") and page.inner_text("h1").startswith("내 VFX")
    page.click("#first-vfx")
    assert not document()["cues"]
    page.goto(base+"/pages/easy.html?layers=1&shelf=1")
    page.wait_for_selector("#picker[open]")
    assert page.inner_text("#picker-title")=="내 VFX" and page.is_hidden("#picker .picker-preview")
    page.click("#effect-grid a")
    assert page.is_hidden("#picker")
    home()
    # Examples must never overwrite or append to a draft on first click.
    for i in range(5):
        page.locator(".examples-grid a").nth(i).click()
        page.wait_for_selector("#confirm-pick:enabled")
        assert not document()["cues"] and page.is_hidden("#effect-grid")
        if i<4:
            page.keyboard.press("Escape")
            assert not document()["cues"]
            home()
    page.click("#confirm-pick")
    vfx=draft("저장한 꽃")
    assert len(vfx["cues"])==1
    edits=page.evaluate("vfxEasy.historyLength")
    page.click("#layer-mode")
    assert document()==vfx and page.evaluate("vfxEasy.historyLength")==edits>0
    page.click("#layer-save")
    page.fill("#assembly-vfx-name", "테스트 꽃")
    page.click("#save-assembly-vfx")
    assert "보관 완료" in page.inner_text("#assembly-vfx-status")
    page.click("#skill-mode")
    assert document()["cues"]
    skill=draft("시험 스킬")
    page.click("#skill-saved")
    page.fill("#effect-search","없는 효과")
    assert page.is_visible("#effect-grid button")
    page.click("#effect-grid button")
    page.locator("#library-picks button").filter(has_text="테스트 꽃").click()
    page.wait_for_selector("#confirm-pick:enabled")
    page.keyboard.press("Escape")
    assert document()==skill and page.is_visible('#skill-mode[aria-current="page"]')
    home()
    assert page.inner_text("#recent-vfx strong")==vfx["name"]
    assert page.inner_text("#recent-skill strong")==skill["name"]
    page.screenshot(path=out/"home-resume.png")
    page.click("#recent-vfx")
    assert document()==vfx
    home()
    page.click("#recent-skill")
    assert document()==skill
    page.click("#combat-mode")
    page.wait_for_selector("#flight-settings:visible")
    assert skill["name"] in page.inner_text("#stage-name")
    page.click("#skill-mode")
    assert document()==skill
    home()
    page.click("#shelf-mode")
    page.wait_for_selector("#shelf-list button")
    assert "테스트 꽃" in page.inner_text("#shelf-list")
    assert "내 VFX" in page.title()
    page.screenshot(path=out/"home-shelf.png")
    page.click("#layer-mode")
    assert document()==vfx and "VFX 제작" in page.title()
    # Keep old bookmarks working independently from the primary navigation.
    page.goto(base+"/easy.html?create=impact")
    page.wait_for_selector("#node-editor[open]")
    assert document()==skill
    page.goto(base+"/pages/easy.html?layers=1&library=1")
    page.wait_for_selector("#part-library[open]")
    assert document()==vfx
    page.goto(base+"/pages/easy.html?layers=1&example=invalid")
    assert document()==vfx and page.is_hidden("#picker")
    page.evaluate("localStorage.setItem('pixel-vfx-studio.layers.v1','broken')")
    home()
    assert page.is_hidden("#recent-vfx") and page.is_visible("#recent-skill")
    assert not errors,errors
    print("PASS home, five previews, separate drafts, saved picker, combat handoff and old links")
