"""Exercise the live runtime on the studio server, including seeks and an overlay."""
import json
import os
from pathlib import Path
from browser_tools import chromium, studio_server

out = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT","artifacts/material-audit"))
out.mkdir(parents=True,exist_ok=True)
errors=[]
with studio_server() as base, chromium() as browser:
    page=browser.new_page(viewport={"width":1440,"height":960})
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.set_default_timeout(9000)
    page.goto(base+"/")
    page.click('#studio-tools summary')
    page.click('a[href="docs/material-audit/split.html"]')
    page.wait_for_selector("#parts .layer")
    def visible(selector):
        return page.locator(selector).evaluate(
            "c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)")
    def match():
        return page.locator("#compare").evaluate("e=>e.classList.contains('match')")
    assert page.inner_text("#title")=="낙뢰" and match() and visible("#mix")
    page.screenshot(path=out/"split-desktop.png")
    for source,total,key in [("lightning/lightning-strike",17,"bolt"),("explosions/big-explosion",22,"plume"),
        ("fire/fireball",8,"tail"),("ice/ice-lance",8,"rings"),("impacts/hit-spark",4,"pop")]:
        page.click(f'#tabs [data-id="{source}"]')
        assert page.locator(".layer").count()==total and match()
        page.click("#none")
        assert not visible("#mix") and visible("#original")
        page.click(f'.layer[data-key="{key}"] .solo')
        assert page.locator(".layer :checked").count()==1 and visible("#mix") and not match()
        assert page.locator("#caption").text_content()==page.locator(f'.layer[data-key="{key}"] .name').text_content()
        page.click("#all")
        assert match()
        page.select_option("#palette","violet")
        page.fill("#seed","89")
        page.locator("#seed").press("Tab")
        page.locator("#time").press("End")
        assert match()
        page.locator("#time").press("Home")
        assert match()
        page.click("#example")
        assert page.input_value("#extra") and not match(),source
        if source=="explosions/big-explosion":
            page.screenshot(path=out/"split-blast.png",full_page=True)
        page.select_option("#extra","")
        assert match()
    page.click('[data-id="lightning/lightning-strike"]')
    assert page.locator("#all-sources option").count()==244
    for source in ["fire/campfire","weather/aurora","moves/fireball-throw","transitions/diamond-wipe"]:
        page.select_option("#all-sources",source)
        page.wait_for_function("id=>document.querySelector('#sourceLink').getAttribute('href').endsWith(id)",arg=source)
        assert match() and page.locator('.layer').count()>=2
        page.click("#none")
        assert not visible("#mix")
        page.locator(".layer .solo").first.click()
        assert visible("#mix")
        page.click("#all")
        assert match()
    page.click('#tabs [data-id="lightning/lightning-strike"]')
    page.click("#example")
    page.locator('[data-key="veil"] input').uncheck()
    page.fill("#offset","26")
    page.locator("#offset").press("Tab")
    before=page.inner_text("#position")
    page.reload()
    page.wait_for_selector("#parts .layer")
    assert page.input_value("#offset")=="26" and page.inner_text("#position")==before
    assert page.locator(".layer :checked").count()==16 and not match()
    with page.expect_download() as dl:
        page.click("#save")
    dest=out/"split-selection.json"
    dl.value.save_as(dest)
    config=json.loads(dest.read_text(encoding="utf-8"))
    assert config["source"]=="lightning/lightning-strike" and len(config["parts"])==16
    assert config["overlay"]["key"]=="wave" and config["overlay"]["start"]==25
    page.click("#play")
    page.wait_for_function("p=>document.querySelector('#position').textContent!==p",arg=before)
    page.click("#play")
    page.click("#reset")
    assert page.inner_text("#count")=="17 / 17" and match()
    page.set_input_files("#file",dest)
    page.wait_for_function("document.querySelector('#file').files.length===0")
    assert page.input_value("#offset")=="26" and page.inner_text("#position")==before
    assert page.locator(".layer :checked").count()==16 and not match()
    page.set_input_files("#file",{"name":"bad.json","mimeType":"application/json","buffer":b'{}'})
    page.wait_for_selector("#error")
    assert page.input_value("#offset")=="26" and page.inner_text("#position")==before
    page.click("#reset")
    for width in [1280,960,881,768,390,320]:
        page.set_viewport_size({"width":width,"height":865})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        if width==390:
            page.screenshot(path=out/"split-mobile.png",full_page=True)
    page.goto(base+"/docs/material-audit/materials.html?id=lightning%2Flightning-strike%23낙뢰%20줄기")
    page.click("#detail a.live")
    page.wait_for_selector("#parts .layer")
    assert page.inner_text("#caption")=="낙뢰 줄기" and visible("#mix")
    page.click("#sourceLink")
    page.wait_for_selector("#detail a.live")
    assert page.inner_text("#detail h2")=="낙뢰"
    assert not errors,errors
    print("PASS original and expanded renderers, toggles, seeking, overlays, saved selection, deep links and layout")
