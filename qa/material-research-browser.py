"""The research view reads original simulations and never edits Studio storage."""
import csv

from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1160, "height": 920})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(str(r.status)+" "+r.url) if r.status >= 400 else None)
    page.set_default_timeout(7000)
    url = base+"/tools/material-research/index.html"
    page.goto(url)
    page.wait_for_selector("#work")
    text = page.inner_text
    assert text("#count") == "1,890개"
    assert text("#key") == "lightning/lightning-strike#bolt"
    assert page.locator("#list button").count() == 18
    with page.expect_download() as task:
        page.click("a[download]")
    with task.value.path().open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    assert len(rows) == len({r["재료 ID"] for r in rows}) == 1890
    assert sum(r["추가 판독"] == "필요" for r in rows) == 647
    assert page.locator("#library").get_attribute("href").endswith("lightning%2Flightning-strike%23bolt")
    image = lambda selector: page.eval_on_selector(selector, "c=>c.toDataURL()")
    original = image("#original")
    single = image("#single")
    assert single != original
    page.click("#next")
    assert image("#original") != original
    page.click("#prev")
    assert image("#original") == original and image("#single") == single
    page.check("#bright")
    assert image("#single") != single
    page.uncheck("#bright")
    page.click("#play")
    page.wait_for_function("ref=>document.querySelector('#original').toDataURL() !== ref", arg=original)
    page.click("#play")
    page.click("#poster")
    assert image("#single") == single
    page.select_option("#family","electric")
    assert text("#count") == "71개"
    page.fill("#query","없는검색어")
    assert text("#count") == "0개" and not page.is_visible("#detail")
    page.click("[type=reset]")
    page.select_option("#method","review")
    assert text("#count") == "647개"
    page.locator("#pages button").last.click()
    assert "추가 판독" in text("#reason")
    page.goto(url+"?part=water%2Fwaterfall%23sheet")
    page.wait_for_selector("#work")
    assert text("#key") == "water/waterfall#sheet"
    assert text("#material") == "물"
    page.click("#library")
    page.wait_for_url("**/pages/materials.html?part=*")
    page.wait_for_selector('.card[data-id="water/waterfall#sheet"]')
    page.goto(url+"?family=wind")
    page.wait_for_selector("#work")
    assert text("#count") == "8개"
    page.click("#list button:has-text('나뭇잎 폭풍')")
    assert text("#topic") == "식물·생물" and text("#material") == "바람"
    for width in (1160, 881, 640, 375, 320):
        page.set_viewport_size({"width": width, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
        assert page.evaluate("""[...document.querySelectorAll('canvas')].every(c=>{
          const r=c.getBoundingClientRect(), b=c.parentElement.getBoundingClientRect();
          return r.width>0 && r.height>0 && r.width<=b.width+1 && r.height<=b.height+1;
        })"""), width
    assert not errors, errors
    print("Material research search, playback, seek, filters, deep links and mobile layouts passed.")
