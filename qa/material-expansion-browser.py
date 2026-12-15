"""Exercise new source classes across library, assembly and advanced workspace."""
from pathlib import Path
import os
from browser_tools import chromium,studio_server

out=Path(os.environ.get("PIXEL_STUDIO_UI_REPORT","artifacts/material-audit"))
out.mkdir(parents=True,exist_ok=True)
with studio_server() as base,chromium() as browser:
    page=browser.new_page(viewport={"width":1440,"height":960})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("dialog",lambda d:d.accept())
    page.set_default_timeout(18000)
    page.goto(base+"/pages/materials.html")
    page.wait_for_selector("#grid .card")
    assert page.locator("#category option").count()==22
    assert page.locator("#source option").count()==245
    assert page.locator("#browse-pages option").count()==66
    page.select_option("#browse-pages select","65")
    assert page.locator(".card").count()==24
    page.locator('.card .quick').last.click()
    assert page.inner_text("#total")=="1"
    page.locator('.card .quick').last.click()
    page.select_option("#category","fire")
    assert page.locator("#source option").count()==13
    page.select_option("#source","fire/campfire")
    assert page.locator(".card").count()==11
    page.locator('.card[data-id="fire/campfire#flame-tongue"] .quick').click()
    page.select_option("#category","holy")
    page.select_option("#source","holy/heal")
    page.locator('.card[data-id="holy/heal#heart"] .quick').click()
    assert page.inner_text("#total")=="2"
    page.fill("#name","모닥불과 치유")
    page.click("#save")
    page.click("#send-stage")
    page.wait_for_selector("#part-library[open]")
    page.select_option("#part-category","weather")
    assert page.locator("#part-grid button").count()==17
    assert "옵션 포함 24개" in page.inner_text("#part-count")
    page.fill("#part-search","aurora")
    assert page.locator("#part-grid button").count()==2
    page.locator('[data-id="weather/aurora#plane-light"]').click()
    page.click("#part-new")
    page.wait_for_function("()=>vfxEasy.stats?.regions.length>0 && vfxEasy.document.cues.length===3")
    assert page.evaluate("vfxEasy.document.cues[2].duration") == 12
    page.locator("#seek").fill("11.9")
    page.wait_for_function("()=>vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.document.cues[2].id) && vfxEasy.time>11")
    page.reload()
    page.wait_for_function("()=>window.vfxEasy?.document.cues.length===3")
    page.goto(base+"/pages/materials.html?part=moves/fireball-throw%23cue-fireball")
    page.wait_for_selector("#grid .card")
    assert page.inner_text("#title")=="파이어볼"
    assert page.locator('.card[data-id="moves/fireball-throw#cue-fireball"] .card-open').get_attribute("aria-pressed")=="true"
    page.goto(base+"/pages/materials.html?source=weather/aurora")
    page.wait_for_selector("#grid .card")
    page.locator(".card-open").first.click()
    assert page.locator("#grid .card").count()==2
    page.click("#send-advanced")
    page.wait_for_selector("#part-library[open]")
    page.click("#part-new")
    page.click("#confirm-ok")
    page.wait_for_selector("#confirm-dialog[open]")
    page.click("#confirm-ok")
    page.wait_for_function("()=>vfxStudio.project.duration===12 && vfxStudio.currentStats.colorPixels>0")
    assert page.evaluate("vfxStudio.project.fps")==21
    page.click("#advanced-library")
    page.select_option("#part-saved",label="내 묶음 · 모닥불과 치유 · 2개")
    page.click("#part-apply")
    page.wait_for_function("()=>vfxStudio.project.composition?.inputs.length===3")
    page.goto(base+"/pages/materials.html?source=fire/campfire")
    page.wait_for_selector("#grid .card")
    page.locator('.card[data-id="fire/campfire#flame-tongue"] .card-open').click()
    page.mouse.move(0,0)
    page.screenshot(path=out/"material-expansion.png",animations="disabled")
    for width in [1024,768,390,320]:
        page.set_viewport_size({"width":width,"height":840})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
    assert not errors,errors
    print("PASS 244 sources, category and last page, saved expanded layers, full 12s preview and advanced FPS, child cues and mobile")
