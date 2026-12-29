"""Exercise library navigation, actual frame output and local material reuse."""
import json
import os
from pathlib import Path
from browser_tools import chromium, studio_server

out=Path(os.environ.get("PIXEL_STUDIO_UI_REPORT","artifacts/material-audit"))
out.mkdir(parents=True,exist_ok=True)
errors=[]
with studio_server() as base,chromium() as browser:
    page=browser.new_page(viewport={"width":1440,"height":960})
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.set_default_timeout(8000)
    page.goto(base+"/")
    page.click("#studio-tools summary")
    page.click('a[href="pages/materials.html"]')
    page.wait_for_selector('#grid .card')
    def visible():
        return page.locator("#canvas").evaluate("c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)")
    def cards():
        return page.locator(".card").count()
    def card(id):
        return page.locator(f'.card[data-id="{id}"]')
    def shot(name):
        page.mouse.move(1,1)
        page.screenshot(path=out/(name+".png"),animations="disabled")
    assert cards()==24 and visible()
    assert '1,584종' in page.inner_text("#count") and '1,890개' in page.inner_text("#count")
    page.locator("#browse-pages button").last.click()
    assert page.locator("#browse-pages select").input_value()=="1"
    page.locator("#browse-pages button").first.click()
    assert page.evaluate("performance.getEntriesByType('resource').some(r=>r.name.endsWith('material-parts.png'))")
    shot('library-desktop')
    bolt=card("lightning/lightning-strike#bolt")
    bolt.locator(".favorite").click()
    page.click("#favorites")
    assert cards()==1 and page.inner_text("#favCount")=="1"
    page.reload()
    page.wait_for_selector(".card")
    assert page.inner_text("#favCount")=="1"
    page.select_option("#mode","solo")
    assert cards()==24
    page.select_option("#source","explosions/big-explosion")
    assert cards()==10
    page.fill("#search","폭발 링")
    assert cards()==1 and page.inner_text("#title")=="연쇄 고리"
    page.click('[data-role="trail"]')
    assert cards()==0
    page.click("#showAll")
    page.select_option("#sort","name")
    page.fill("#search","ice rings")
    assert cards()==1
    page.click(".card-open")
    assert page.inner_text("#title")=="냉기 고리" and visible()
    page.click("#add")
    page.click("#reset")
    bolt.locator(".quick").click()
    card("explosions/big-explosion#wave").locator(".quick").click()
    assert page.inner_text("#total")=="3" and visible()
    page.locator(".layer .up").last.click()
    assert page.locator(".layer").nth(1).get_attribute("data-id")=="explosions/big-explosion#wave"
    page.locator('.layer input[type="checkbox"]').last.uncheck()
    delay=page.locator('.layer input[type="number"]').nth(1)
    delay.fill("5")
    delay.press("Tab")
    assert delay.input_value()=="5"
    page.select_option("#timing","original")
    page.click("#undo")
    assert page.input_value("#timing")=="active"
    page.locator('.layer input[type="checkbox"]').last.check()
    page.fill("#name","서리와 벼락")
    page.click("#save")
    assert page.inner_text("#savedCount")=="1"
    page.evaluate("scrollTo(0,0)")
    shot("library-bundle")
    page.click("#play")
    before=page.inner_text("#position")
    page.wait_for_function("p=>document.querySelector('#position').textContent!==p",arg=before)
    page.click("#play")
    with page.expect_download() as dl:
        page.click("#export")
    path=out/"saved-materials.json"
    dl.value.save_as(path)
    doc=json.loads(path.read_text(encoding="utf-8"))
    assert doc["name"]=="서리와 벼락" and len(doc["layers"])==3
    page.reload()
    page.wait_for_selector(".card")
    assert page.inner_text("#total")=="3" and page.input_value("#name")==doc["name"]
    page.click("#clear")
    page.click("#shelf")
    page.locator("#items .primary").click()
    assert page.inner_text("#total")=="3" and delay.input_value()=="5"
    page.click("#clear")
    page.set_input_files("#file",path)
    page.wait_for_selector(".layer")
    assert page.inner_text("#total")=="3"
    page.set_input_files("#file",{"name":"bad.json","mimeType":"application/json","buffer":b"{}"})
    page.wait_for_selector("#notice.error")
    assert page.inner_text("#total")=="3"
    page.click("#clear")
    page.goto(base+"/docs/material-audit/split.html?source=lightning/lightning-strike&parts=bolt")
    page.wait_for_selector("#parts .layer")
    page.click("#example")
    with page.expect_download() as dl:
        page.click("#save")
    selection=out/"selection-from-split.json"
    dl.value.save_as(selection)
    page.click("#libraryLink")
    page.wait_for_selector("#grid .card")
    assert page.inner_text("#title")=="낙뢰 줄기"
    page.set_input_files("#file",selection)
    page.wait_for_selector(".layer")
    assert page.input_value("#timing")=="original" and delay.input_value()=="23"
    assert page.inner_text("#total")=="2"
    assert page.inner_text("#position").startswith("30 /")
    page.click("#shelf")
    page.locator("#items .append").click()
    assert page.inner_text("#total")=="3"
    page.click("#undo")
    assert page.inner_text("#total")=="2"
    page.click("#clear")
    for w in [1440,1180,1024,861,768,390,320]:
        page.set_viewport_size({"width":w,"height":850})
        if w<=860:
            page.click("#browse")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),w
        if w==390:
            shot("library-mobile")
        if w<=860:
            page.locator(".card-open").first.click()
            assert visible() and page.evaluate("document.documentElement.scrollWidth<=innerWidth"),w
            page.click("#add")
            if w==390:
                shot("library-mobile-preview")
            page.click("#clear")
    assert not errors,errors
    print("PASS materials catalog, thumbnails, filters, favorite, preview, three sources, local storage, JSON, split import and mobile")
