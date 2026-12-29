"""Edit the timeline and transformed placements with real browser pointer events."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server


def capture(page, name):
    if out := os.environ.get("PIXEL_STUDIO_UI_REPORT"):
        folder = Path(out)
        folder.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=folder / (name + ".png"))


def drag(selector, dx, dy, cancel=False):
    control = page.locator(selector)
    control.scroll_into_view_if_needed()
    box = control.bounding_box()
    x, y = box["x"] + box["width"]/2, box["y"] + box["height"]/2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x+dx, y+dy, steps=8)
    if cancel:
        page.keyboard.press("Escape")
    page.mouse.up()


def cue():
    return page.evaluate("vfxEasy.document.cues.find(c=>c.id===vfxEasy.selectedId)")


def ready():
    page.wait_for_function("""() => vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId)
                            && !document.querySelector('#scene-anchor').hidden""")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    page = browser.new_page(viewport={"width":1440,"height":1000})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_default_timeout(8000)
    page.goto(base + "/pages/easy.html")
    ready()
    # New projectiles loop until contact. Switch to a finite clip for trim,
    # truncation and duration handles, then start a clean undo history.
    assert cue()["untilEnd"] and page.locator(".seq-duration").count()==0
    page.select_option('[aria-label="레이어 재생"]',"once")
    page.reload()
    ready()
    assert not cue().get("untilEnd") and page.locator(".seq-duration").count()==1
    original = cue()
    page.focus("#scene-anchor")
    for _ in range(3):
        page.keyboard.press("ArrowRight")
    assert cue()["offsetX"] == 3 and page.evaluate("vfxEasy.historyLength") == 1
    page.click("#undo")
    ready()
    assert cue() == original
    bar = ".seq-delay"
    width = page.locator(".seq-ruler").bounding_box()["width"]
    drag(bar, width*.1, 0)
    assert abs(cue()["delay"]-.25) <= .01, cue()
    assert page.evaluate("vfxEasy.historyLength") == 1
    assert page.locator(".seq-clip.truncated").count() == 1
    drag(".seq-duration", -width*.2, 0)
    assert abs(cue()["duration"]-.7) <= .01, cue()
    before = cue()
    drag(".seq-trim", width*.04, 0)
    assert abs(cue()["duration"]+cue()["delay"]-before["duration"]-before["delay"]) < 1e-6
    assert cue()["delay"] > before["delay"]
    page.click("#undo")
    assert cue() == before
    drag(bar, 50, 0, cancel=True)
    assert cue() == before and page.evaluate("vfxEasy.historyLength") == 2
    page.locator(bar).press("ArrowRight")
    assert abs(cue()["delay"]-before["delay"]-.01) < .0001
    page.click("#undo")
    page.click("#track-zoom")
    assert page.locator(".seq-ruler").bounding_box()["width"] > width*1.8
    page.click("#track-zoom")
    page.locator(".seq-ruler").click(position={"x":width*.2,"y":8})
    assert abs(page.evaluate("vfxEasy.time")-.5)<.01
    ready()
    bounds = page.locator("#easy-canvas").bounding_box()
    scale = bounds["width"]/768
    drag("#scene-anchor", 48*scale, -30*scale)
    ready()
    assert abs(cue()["offsetX"]-48)<=2 and abs(cue()["offsetY"]+30)<=2, cue()
    assert page.evaluate("vfxEasy.time") == .5
    assert page.evaluate("vfxEasy.historyLength") == 3
    assert page.evaluate("vfxEasy.stats.regions[0].y") == 260+cue()["offsetY"]
    drag(".size-handle", 30, 22)
    ready()
    assert cue()["placement"]["scale"]>1.3
    drag(".turn-handle", 37, 15)
    ready()
    assert 5 < cue()["placement"]["rotation"] < 140
    before = cue()
    drag("#scene-anchor", -50, 15, cancel=True)
    assert cue() == before and page.evaluate("vfxEasy.historyLength") == 5
    page.click("#pivot-tool")
    drag("#scene-anchor", 10, 4)
    ready()
    assert cue()["placement"]["pivotX"] != 0
    assert page.evaluate("vfxEasy.historyLength") == 6
    page.click("#zoom-more")
    assert page.locator("#easy-canvas").bounding_box()["width"] > bounds["width"]*1.45
    before = cue()
    drag("#scene-anchor", -30*scale, 15*scale)
    ready()
    assert abs(cue()["offsetX"]-before["offsetX"]+20)<=2, cue()
    page.click("#zoom-fit")
    page.click("#handles")
    assert page.locator("#scene-anchor").is_hidden()
    page.click("#handles")
    ready()
    moved = cue()
    page.reload()
    ready()
    assert cue() == moved
    # Build a multi-row scene with an event-relative impact.
    for stage, piece in [("맞았을 때","flash"), ("사라질 때","smoke"), ("쏠 때","embers")]:
        page.get_by_role("button",name=stage+" 효과 추가").click()
        page.click("#picker-parts")
        page.fill("#material-query",piece)
        page.click(f'#material-results [data-add="{piece}"]')
        page.wait_for_selector("#picker",state="hidden")
    assert page.locator(".seq-clip").count()==4
    drag('[data-phase="impact"] .seq-delay',37,0)
    assert cue()["delay"]>0 and cue()["trigger"]=="contact"
    assert page.evaluate("vfxEasy.time")>1.2
    ready()
    expected = page.evaluate("vfxEasy.document")
    assert expected["cues"][0] == moved
    page.locator('[data-phase="travel"] .seq-name').click()
    ready()
    assert cue() == moved
    page.wait_for_selector("#notice",state="hidden")
    page.evaluate("window.scrollTo(0,0)")
    capture(page, "timeline")
    with page.expect_download() as event:
        page.click("#export-package")
    archive = Path(temp)/"stage.zip"
    event.value.save_as(archive)
    with ZipFile(archive) as z:
        recipe = json.loads(z.read(expected["id"] + ".skill.json"))
        assert recipe["bindings"][0]["placement"] == moved["placement"]
        assert recipe["bindings"][1]["delay"] == expected["cues"][1]["delay"]
    fresh = browser.new_page(viewport={"width":390,"height":844}, has_touch=True)
    fresh.on("pageerror", lambda e: errors.append(str(e)))
    fresh.on("dialog", lambda dialog: dialog.accept())
    fresh.goto(base+"/pages/easy.html")
    fresh.set_input_files("#document-file", archive)
    fresh.wait_for_function("vfxEasy.document.cues.length===4 && vfxEasy.stats?.regions.length>0")
    assert fresh.evaluate("vfxEasy.document") == expected
    assert fresh.evaluate("document.documentElement.scrollWidth<=innerWidth")
    fresh.locator("#timeline").scroll_into_view_if_needed()
    fresh.wait_for_selector("#notice",state="hidden")
    capture(fresh,"timeline-mobile")
    assert not errors, errors
    print("PASS stage timeline, trim, gesture history, pivot, zoom, rotation and transformed ZIP restore")
