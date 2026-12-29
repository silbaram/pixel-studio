"""The two lists of the library, 완성 효과 and 개별 재료, and the two switches inside the second one, 즐겨찾기 and 내 재료. Looking around must not add a layer or lose a search."""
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


ALL="576종 · 모양 1,989가지"


def tab(selected,only=()):
    assert page.locator('#library-tabs [aria-selected="true"]').get_attribute("id")==selected
    assert page.locator('#library-tabs [tabindex="0"]').count()==1
    assert page.locator('#layer-browser [role="tabpanel"]:visible').count()==1
    assert page.is_visible("#"+page.get_attribute("#"+selected,"aria-controls"))
    if selected=="tab-materials":
        # One list: its search and everything that narrows it are always there.
        assert page.locator('#materials-panel [aria-pressed="true"]').evaluate_all("bs=>bs.map(b=>b.id)")==list(only)
        assert all(page.is_visible(at) for at in ("#material-query","#material-role","#material-family","#material-favorites","#open-my-materials"))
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
    tab("tab-materials")
    assert page.inner_text("#material-total")==ALL
    page.click("#tab-effects")
    tab("tab-effects")
    assert page.inner_text("#material-total")=="244종"
    page.click("#tab-materials")
    tab("tab-materials")
    # The basic materials stand first, each once, and are added from their own card.
    assert page.locator("#material-results [data-add-material]").evaluate_all("bs=>bs.map(b=>b.dataset.addMaterial)")==["smoke","body","trail","glow","wave","ring","beam","shards"]
    shot("tabs-materials")
    for width,height in [(1600,760),(1024,768),(768,850),(360,800),(320,640)]:
        page.set_viewport_size({"width":width,"height":height})
        tab("tab-materials")
        sizes=page.locator("#material-results .library-card").evaluate_all("bs=>bs.map(b=>[b.offsetWidth,b.offsetHeight])")
        assert all(abs(w-sizes[0][0])<=1 for w,h in sizes),sizes
        assert page.locator("#material-results").evaluate("e=>e.scrollWidth<=e.clientWidth+1"),(width,height)
        if width==360:
            shot("tabs-phone")
        if width<=768:
            page.locator('[data-add-material="beam"]').click(trial=True)
            page.locator("#open-materials").click(trial=True)
        page.click("#open-my-materials")
        tab("tab-materials",["open-my-materials"])
        assert page.is_visible("#material-results .saved-empty")
        page.click("#material-results .saved-empty button")
        tab("tab-materials")
        assert page.inner_text("#material-total")==ALL
    page.set_viewport_size({"width":1440,"height":960})
    page.press("#tab-materials","ArrowRight")
    tab("tab-effects")
    assert page.locator("#tab-effects").evaluate("b=>document.activeElement===b")
    page.fill("#finished-query","파이어볼")
    found=page.inner_text("#material-total")
    page.press("#tab-effects","End")
    tab("tab-materials")
    page.select_option("#material-family","fire")
    page.fill("#material-query","불")
    page.click("#material-pages button:last-child")
    before=page.locator("#material-results button").first.get_attribute("data-id")
    page.press("#tab-materials","Home")
    tab("tab-effects")
    assert page.input_value("#finished-query")=="파이어볼" and page.inner_text("#material-total")==found!="244종"
    page.press("#tab-effects","ArrowRight")
    tab("tab-materials")
    assert page.input_value("#material-query")=="불" and page.input_value("#material-family")=="fire"
    assert page.input_value("#material-pages select")=="1"
    assert page.locator("#material-results button").first.get_attribute("data-id")==before
    assert page.evaluate("vfxEasy.document.cues.length===0&&vfxEasy.historyLength===0")
    shot("tabs-catalog")
    page.fill("#material-query","")
    page.select_option("#material-family","")
    page.click("#open-materials")
    page.wait_for_selector("#material-editor[open]")
    page.click("#material-cancel")
    page.click('[data-add-material="beam"]')
    page.click('[data-material-preset="2"]')
    save(page,"보라 나선")
    page.click("#add-ground-ring")
    save(page,"긴 이름 "+"반짝이는 물결 "*6)
    original=page.evaluate("vfxEasy.document")
    # What was kept is in the one list, and the switch shows it alone.
    assert page.inner_text("#material-total")=="578종 · 모양 1,989가지"
    page.fill("#material-query","보라 나선")
    assert page.locator("#material-results [data-preset-name]").count()==1
    page.fill("#material-query","")
    page.click("#open-my-materials")
    tab("tab-materials",["open-my-materials"])
    assert page.locator("#material-results [data-preset-name]").count()==2 and page.locator("#material-results .library-card").count()==2
    shot("tabs-saved")
    page.fill("#material-query","광선 나선")
    assert page.inner_text("#material-total")=="1개"
    page.click('[data-preset-name="보라 나선"]')
    assert page.input_value("#preset-item")=="보라 나선"
    page.click("#preset-submit")
    assert page.evaluate("vfxEasy.document.cues.at(-1).options")==original["cues"][0]["options"]
    page.click("#undo")
    assert page.evaluate("vfxEasy.document")==original
    page.fill("#material-query","없는 재료")
    page.click("#material-results button")
    tab("tab-materials",["open-my-materials"])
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
    tab("tab-materials",["open-my-materials"])
    page.click('[data-preset-name="보라 나선"]')
    assert page.input_value("#preset-item")=="보라 나선"
    page.click("#preset-close")
    assert not errors,errors
    print("PASS both lists of the library, the one list of materials and its counts, keyboard navigation, responsive grid, filters and page, saved cards and cross-tab updates")
