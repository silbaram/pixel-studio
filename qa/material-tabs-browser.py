"""Changing a material source must not add a layer or lose a catalog search."""
import os
from pathlib import Path
from browser_tools import chromium, studio_server


def shot(name):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True,exist_ok=True)
        path=Path(folder)/(name+".png")
        if name=="tabs-phone":
            page.evaluate("scrollTo(0,0)")
            page.screenshot(path=path,full_page=True)
        else:
            page.locator("#layer-browser").screenshot(path=path)


def tab(selected):
    assert page.locator('#material-tabs [aria-selected="true"]').get_attribute("id")==selected
    assert page.locator('#material-tabs [tabindex="0"]').count()==1
    assert page.locator('#layer-browser [role="tabpanel"]:visible').count()==1
    assert page.is_visible("#"+page.get_attribute("#"+selected,"aria-controls"))
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert page.locator("#layer-browser").evaluate("e=>e.scrollWidth<=e.clientWidth+1")


def save(target,name):
    target.click("#save-my-material")
    target.fill("#preset-name",name)
    target.click("#preset-submit")
    target.wait_for_selector("#preset-dialog",state="hidden")


errors=[]
with studio_server(isolated=True) as base,chromium() as browser:
    url=base+"/pages/easy.html?layers=1"
    context=browser.new_context(viewport={"width":1440,"height":960},reduced_motion="reduce")
    page=context.new_page()
    page.set_default_timeout(11000)
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(url)
    page.wait_for_function("!!window.vfxEasy")
    tab("tab-basic")
    assert page.inner_text("#material-total")=="7종"
    assert page.is_hidden("#material-query") and page.is_hidden("#material-favorites")
    assert page.locator("#base-materials [data-add-material]").count()==7
    shot("tabs-basic")
    for width,height in [(1600,760),(1024,768),(768,850),(360,800),(320,640)]:
        page.set_viewport_size({"width":width,"height":height})
        tab("tab-basic")
        sizes=page.locator("#base-materials [data-add-material]").evaluate_all("bs=>bs.map(b=>[b.offsetWidth,b.offsetHeight])")
        assert all(abs(w-sizes[0][0])<=1 and abs(h-sizes[0][1])<=1 for w,h in sizes),sizes
        assert page.locator("#base-materials").evaluate("e=>e.clientHeight+2>=e.scrollHeight"),(width,height)
        if width==360:
            shot("tabs-phone")
        if width<=768:
            page.locator('[data-add-material="beam"]').click(trial=True)
            page.locator("#open-materials").click(trial=True)
        page.click("#tab-catalog")
        tab("tab-catalog")
        page.click("#open-my-materials")
        tab("open-my-materials")
        assert page.is_visible("#saved-material-results .saved-empty")
        page.click("#saved-material-results button")
    page.set_viewport_size({"width":1440,"height":960})
    page.press("#tab-basic","ArrowRight")
    tab("tab-catalog")
    assert page.locator("#tab-catalog").evaluate("b=>document.activeElement===b")
    page.select_option("#material-family","fire")
    page.fill("#material-query","fire")
    page.click("#material-pages button:last-child")
    before=page.locator("#material-results button").first.get_attribute("data-id")
    page.press("#tab-catalog","End")
    tab("open-my-materials")
    page.press("#open-my-materials","Home")
    tab("tab-basic")
    page.click("#tab-catalog")
    assert page.input_value("#material-query")=="fire" and page.input_value("#material-family")=="fire"
    assert page.input_value("#material-pages select")=="1"
    assert page.locator("#material-results button").first.get_attribute("data-id")==before
    assert page.evaluate("vfxEasy.document.cues.length===0&&vfxEasy.historyLength===0")
    shot("tabs-catalog")
    page.click("#tab-basic")
    page.click("#open-materials")
    page.wait_for_selector("#material-editor[open]")
    page.click("#material-cancel")
    page.click('[data-add-material="beam"]')
    page.click('[data-material-preset="2"]')
    save(page,"보라 나선")
    page.click("#add-ground-ring")
    save(page,"긴 이름 "+"반짝이는 물결 "*6)
    original=page.evaluate("vfxEasy.document")
    page.click("#open-my-materials")
    tab("open-my-materials")
    assert page.locator("#saved-material-results [data-preset-name]").count()==2
    shot("tabs-saved")
    page.fill("#saved-material-query","광선 나선")
    assert page.inner_text("#material-total")=="1개"
    page.click('[data-preset-name="보라 나선"]')
    assert page.input_value("#preset-item")=="보라 나선"
    page.click("#preset-submit")
    assert page.evaluate("vfxEasy.document.cues.at(-1).options")==original["cues"][0]["options"]
    page.click("#undo")
    assert page.evaluate("vfxEasy.document")==original
    page.fill("#saved-material-query","없는 재료")
    page.click("#saved-material-results .saved-empty button")
    assert page.inner_text("#material-total")=="2개"
    other=page.context.new_page()
    other.goto(url)
    other.wait_for_function("!!window.vfxEasy")
    save(other,"다른 탭의 광선")
    page.wait_for_selector('[data-preset-name="다른 탭의 광선"]')
    other.close()
    assert page.evaluate("vfxEasy.document")==original
    page.set_viewport_size({"width":360,"height":800})
    page.click('[aria-controls="layer-browser"]')
    tab("open-my-materials")
    page.click('[data-preset-name="보라 나선"]')
    assert page.input_value("#preset-item")=="보라 나선"
    page.click("#preset-close")
    assert not errors,errors
    print("PASS material tabs, keyboard navigation, responsive grid, catalog filters and page, saved cards and cross-tab updates")
