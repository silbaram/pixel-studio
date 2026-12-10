"""Check the shipped screens, keyboard navigation and narrow-screen editor actions."""
import json
import os
from pathlib import Path
from browser_tools import chromium, studio_server

screens = ["index", "advanced", "particles", "easy", "guided", "recipe", "skeleton", "components", "combat", "guide"]
output = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT", "artifacts/workspace-ui"))
output.mkdir(parents=True, exist_ok=True)
checks = []

with studio_server() as base, chromium() as browser:
    for width, height in [(320, 710), (390, 844), (768, 900), (1024, 768), (1440, 900)]:
        with browser.new_context(viewport={"width":width,"height":height}, reduced_motion="reduce") as context:
            for name in screens:
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                path = "/" if name=="index" else "/docs/QUICK-START-KO.html" if name=="guide" else "/pages/"+name+".html"
                page.goto(base+path+("?lesson=ice" if name=="advanced" else ""),wait_until="networkidle")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), (width,name,"horizontal overflow")
                assert page.locator("h1").count() and page.title(), name
                if name=="index":
                    for image in page.locator(".ice-frames img").all():
                        assert image.evaluate("img=>img.complete && img.naturalWidth===144")
                    lesson=page.get_by_role("link",name="첫 효과 만들기")
                    for _ in range(5):
                        page.keyboard.press("Tab")
                        if lesson.evaluate("e=>e===document.activeElement"):
                            break
                    assert lesson.evaluate("e=>e.matches(':focus-visible') && getComputedStyle(e).outlineStyle!=='none'")
                    if width in [390,1440]: page.screenshot(path=output/f"home-{width}.png")
                    page.keyboard.press("Enter")
                    page.wait_for_url("**/advanced.html?lesson=ice")
                if name=="advanced":
                    for id in ["open-project","save-project","export-open"]:
                        button=page.locator("#"+id)
                        box=button.bounding_box()
                        assert box and box["x"]>=0 and box["x"]+box["width"]<=width+1, (width,id,box)
                        assert button.evaluate("e=>parseFloat(getComputedStyle(e).fontSize)>=12") and button.inner_text().strip()
                        button.click(trial=True)
                    if width in [390,1440]: page.screenshot(path=output/f"editor-{width}.png")
                    page.click('#ice-lesson a[href="#param-burstTime"]')
                    page.fill("#param-burstTime","1.14")
                    page.locator("#param-burstTime").press("Tab")
                    page.wait_for_function("vfxStudio.project.params.burstTime===1.14")
                    page.click("#export-open")
                    page.locator("#export-atlas").click(trial=True)
                if name=="skeleton":
                    assert page.locator("#preview").evaluate("e=>e.getBoundingClientRect().right<=innerWidth+1")
                if name=="particles" and width in [390,1440]:
                    page.screenshot(path=output/f"particles-{width}.png")
                assert not errors, (name,errors)
                checks.append([width,name])
                page.close()
    report={"browser":browser.version,"testedViewportsAndScreens":checks}
    (output/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(f"PASS {len(checks)} screen/viewport checks, keyboard lesson entry and editor actions")
