"""Check the generated comparison sheet, filters and Studio links."""
from pathlib import Path
from browser_tools import chromium, studio_server

out = Path("artifacts/material-quality/touchups")
errors = []
with studio_server() as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1050, "height": 870})
    page.set_default_timeout(15000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "/artifacts/material-quality/touchups/index.html")
    count = page.locator("article").count()
    assert count == 127
    assert page.evaluate("Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)")
    assert page.locator("img").count() == count * 2
    page.select_option("select", "타격")
    assert page.locator("article:visible").count() == 7
    page.select_option("select", "")
    for name, part in (("star", "arcane/magic-circle-cast#line"),
                       ("trail", "melee/sword-slash#draw-slash"),
                       ("impact", "impacts/ground-slam#ring"),
                       ("fragment", "nature/quake#draw-rock")):
        page.fill("input", part)
        card = page.locator("article:visible")
        assert card.count() == 1
        card.screenshot(path=out / (name + ".png"))
        if name == "star":
            with page.expect_popup() as opened:
                card.locator("a").click()
            tab = opened.value
            tab.wait_for_selector('#quality-dialog[aria-busy="false"]')
            assert tab.is_hidden("#quality-error")
            tab.close()
    page.fill("input", "")
    page.set_viewport_size({"width": 360, "height": 800})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print("PASS comparison sheet, filters, Studio deep link and mobile width")
