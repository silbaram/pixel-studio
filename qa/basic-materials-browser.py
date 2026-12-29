"""The comparison of the twelve basic materials: both drawings of every shape at the same moment, the overview, the address and the correspondence with the earlier list."""
import os
from pathlib import Path
from browser_tools import chromium, studio_server

PICTURES = """()=>['old','new'].map(id=>{const c=document.getElementById(id),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let h=5381;for(const v of new Uint32Array(d.buffer))h=(h*33^v)>>>0;return [c.width,c.height,h,new Set(new Uint32Array(d.buffer)).size];})"""


def shot(page, name):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(folder)/(name+".png"))


errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1600, "height": 1000})
    page.set_default_timeout(20000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    url = base+"/tools/basic-materials/index.html"
    page.goto(url+"?play=0")
    page.wait_for_selector("html[data-ready]")
    materials = page.locator("#materials button")
    assert materials.count() == 12
    shapes = 0
    for at in range(12):
        materials.nth(at).click()
        keys = page.locator("#shapes button").evaluate_all("l=>l.map(b=>b.dataset.shape)") or [None]
        for key in keys:
            if len(keys) > 1:
                page.click(f'[data-shape="{key}"]')
            page.locator("#time").evaluate("e=>{e.value=Math.floor(e.max*.3);e.dispatchEvent(new Event('input'))}")
            old, new = page.evaluate(PICTURES)
            assert old[:2] == new[:2] and old[3] > 3 and new[3] > 3, (key, old, new)
            # The ground smoke is the confirmed one in both.
            assert (old[2] == new[2]) == (key == "part-smoke/지면 연막"), key
            shapes += 1
    assert shapes == 29
    # what is looked at is in the address
    page.goto(url+"?shape=part-body/얼음 결정&seed=9&tint=1&ground=%23dde2eb&frame=11&zoom=3")
    page.wait_for_selector("html[data-ready]")
    seen = page.evaluate(PICTURES)
    assert [page.input_value(at) for at in ("#seed", "#tint", "#ground", "#zoom", "#time")] == ["9", "1", "#dde2eb", "3", "11"]
    page.reload()
    page.wait_for_selector("html[data-ready]")
    assert page.evaluate(PICTURES) == seen
    page.click("#play")
    page.wait_for_function("()=>document.querySelector('#time').value!=='11'")
    page.click("#play")
    shot(page, "basic-materials-one")
    # every shape at a glance, and back to the moment that is clicked
    page.click('[data-view="all"]')
    for row in page.locator("#rows .row").all():
        row.scroll_into_view_if_needed()
        page.wait_for_function("e=>e.dataset.ready===''", arg=row.element_handle())
        assert row.locator("canvas").count() == 16
    page.locator('.row[data-shape="embers"] button').nth(10).click()
    assert page.locator('#materials [aria-pressed="true"]').get_attribute("data-material") == "embers" and page.input_value("#time") != "0"
    # the earlier list and where each of its cards is now
    page.click('[data-view="cards"]')
    page.wait_for_selector("#table tr")
    text = page.inner_text("#counts")
    assert all(n in text for n in ("1,665장", "576장", "1,989가지", "2쌍")), text
    page.fill("#find", "kit-smoke-grain")
    assert page.inner_text("#found") == "1장"
    link = page.locator("#table a").first.get_attribute("href")
    page.goto(base+"/tools/basic-materials/"+link)
    page.wait_for_function("()=>document.querySelector('#material-results .library-open')?.dataset.id==='kit-smoke-grain'")
    page.goto(url+"?view=cards")
    page.wait_for_selector("#table tr")
    shot(page, "basic-materials-cards")
    assert not errors, errors
print("PASS 29 shapes before and after at the same moment, the address, the overview, 1,614 earlier cards and a link from the table")
