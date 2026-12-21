"""Exercise creator trials on an isolated origin. Never write test votes to Studio."""
import json
from browser_tools import chromium, studio_server

errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1220, "height": 925}, device_scale_factor=1)
    page.set_default_timeout(7000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    home = base + "/docs/design-system/"
    url = home + "trials.html"
    page.goto(home + "rules.html#shade")
    page.click("#trialLink")
    page.wait_for_selector('#studies a[href="#smoke-shade"][aria-current]')
    cards = page.locator("#cards canvas")

    def images():
        return cards.evaluate_all("els=>els.map(c=>c.toDataURL())")

    def check_layout():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), page.viewport_size
        assert cards.evaluate_all("""els=>els.every(c=>{
            const r=c.getBoundingClientRect(), p=c.parentElement.getBoundingClientRect();
            return r.left>=p.left-.5 && r.right<=p.right+.5 && r.top>=p.top-.5 && r.bottom<=p.bottom+.5;
        })""")

    assert cards.count() == 3
    assert page.input_value("#time") == "67"
    initial = images()
    assert len(set(initial)) == 3
    page.check("#diff")
    masked = images()
    assert initial[0] == masked[0] and initial[1] != masked[1]
    page.uncheck("#diff")
    assert images() == initial
    page.select_option("#zoom", "6")
    assert cards.evaluate_all("els=>els.every(c=>c.getBoundingClientRect().width===c.width*6)")
    page.select_option("#zoom", "1")
    for width in (320, 390, 760, 876, 940, 1180):
        page.set_viewport_size({"width": width, "height": 900})
        check_layout()
    page.select_option("#bg", "bright")
    page.select_option("#seed", "17")
    assert images() != initial
    page.click("#ranges button:nth-child(2)")
    assert page.input_value("#time") == "101"
    page.reload()
    page.wait_for_selector("#cards canvas")
    assert page.input_value("#bg") == "bright" and page.input_value("#seed") == "17"
    assert page.input_value("#time") == "101"
    page.uncheck("#repeat")
    page.click("#run")
    page.wait_for_selector("#next:disabled")
    assert page.input_value("#time") == "149"
    page.click("#mark")
    assert page.input_value("#time") == "101"
    page.click("#prev")
    assert page.input_value("#time") == "100"
    page.click("#next")

    # Review state is scoped to the full comparison condition.
    page.fill('[name="note"]', 'QA smoke')
    page.select_option("#candidate", "1")
    assert page.input_value('[name="note"]') == ""
    page.click("#ranges button:first-child")
    assert page.input_value("#candidate") == "1" and "2" in page.inner_text("#save")
    page.click("#ranges button:nth-child(2)")
    assert page.input_value("#candidate") == "1"
    page.select_option("#candidate", "0")
    assert page.input_value('[name="note"]') == "QA smoke"
    assert page.locator("#fields select").count() == 6
    for s in page.locator("#fields select").all():
        s.select_option(index=1)
    page.click("#save")
    assert page.inner_text("#count") == "1건"
    page.select_option("#bg", "dark")
    assert page.input_value('[name="note"]') == ""
    page.click("#cross")
    page.wait_for_selector('#studies a[href="#ice-shade"][aria-current]')
    assert page.locator('[name="precision"]').count() == 1
    assert page.input_value("#time") == "10"
    page.go_back()
    page.wait_for_selector('#studies a[href="#smoke-shade"][aria-current]')
    assert page.input_value("#time") == "101" and page.input_value("#bg") == "dark"
    page.go_forward()
    page.wait_for_selector('#studies a[href="#ice-shade"][aria-current]')
    assert page.input_value("#time") == "10"
    page.reload()
    page.click("#records summary")
    page.click("#history button")
    assert page.input_value('[name="note"]') == "QA smoke"
    assert page.input_value("#bg") == "bright" and page.input_value("#time") == "101"
    page.fill('[name="note"]', 'QA updated')
    page.click("#save")
    with page.expect_download() as result:
        page.click("#export")
    data = json.loads(result.value.path().read_text(encoding="utf-8"))
    assert len(data["entries"]) == 1 and data["type"] == "creator-review"
    row = data["entries"][0]
    assert row["slug"] == "smoke-shade" and row["seed"] == 17 and row["range"] == 1
    assert row["answers"]["note"] == "QA updated" and row["answers"]["cartoon"]
    assert row["answers"]["recognition"] and row["answers"]["similarity"] and row["answers"]["natural"]
    # Follow actual controls to all comparisons and seek away, then back.
    page.goto(url)
    page.wait_for_selector("#cards canvas")
    visited = set()
    for material in ("smoke", "ice", "strike"):
        page.click(f'#materials a[href^="#{material}-"]')
        page.wait_for_selector(f'#materials a[href^="#{material}-"][aria-current]')
        for link in page.locator("#studies a").evaluate_all("els=>els.map(a=>a.hash)"):
            page.click(f'#studies a[href="{link}"]')
            page.wait_for_selector(f'#studies a[href="{link}"][aria-current]')
            visited.add(link)
            stills = images()
            assert len(stills) in (2, 3) and len(set(stills)) > 1, link
            page.locator("#time").press("Home")
            page.click("#mark")
            assert images() == stills, link
            if link.endswith(("-peak", "-decay")):
                assert page.is_visible("#energy")
                page.click('#beats button:nth-child(3)')
                assert len(set(images())) == 1
                page.click('#beats button:nth-child(4)')
                assert len(set(images())) == 2
            if link == "#ice-density":
                assert page.locator('[name="density"]').count() == 1
            if link == "#ice-anchor":
                assert page.locator('[name="slip"]').count() == 1
    assert len(visited) == 21
    page.goto(url+"?zoom=6&bg=arena#strike-peak")
    page.wait_for_selector("#cards canvas")
    for width in (320, 390, 768, 876, 1180):
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    page.click("#evidence")
    page.wait_for_selector('#chapters a[href="#timing"][aria-current]')
    assert not errors, errors
    print("PASS A-5: 21 trials, seek, light timing, backgrounds, zoom, review, reload, JSON, layouts")
