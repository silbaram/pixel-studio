"""Inspect synchronized original and diagnostic smoke views in Chrome."""
import json
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1150, "height": 940})
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "/docs/design-system/index.html")
    page.click('nav a[href$="/smoke.html"]')
    page.wait_for_selector('#marks button')
    url = base + "/tools/material-research/smoke.html"

    def frames():
        return page.eval_on_selector_all("canvas", "els=>els.map(c=>c.toDataURL())")

    def choose(name):
        page.click(f'#modes button[value="{name}"]')

    def mark(n):
        page.click(f'#marks button[value="{n}"]')
        assert page.input_value("#time") == str(n)

    assert page.url == url and page.input_value("#time") == "67"
    assert page.eval_on_selector_all("canvas", "cs=>cs.length===3&&cs.every(c=>c.width===260&&c.height===176)")
    tone = frames()
    assert tone[1] != tone[2] and "100.4" in page.inner_text("#note")
    choose("depth")
    layers = frames()
    assert layers[0] == tone[1] and len(set(layers)) == 3
    assert "4,186" in page.inner_text("#note")
    choose("light")
    assert frames()[0] == frames()[1] == tone[0]
    mark(29)
    flash = frames()
    assert len(set(flash)) == 3 and "8,090" in page.inner_text("#values")
    mark(41)
    assert frames()[0] == frames()[1] and "가산광 0 px" in page.inner_text("#values")
    page.click("#prev")
    assert "가산광 4 px" in page.inner_text("#values")
    page.click("#next")
    assert page.url == url + "#light-41"
    page.reload()
    page.wait_for_selector('#modes [value="light"][aria-pressed="true"]')
    assert page.input_value("#time") == "41"
    choose("fade")
    mark(84)
    assert "7,024" in page.inner_text("#note")
    mark(105)
    assert "3,916" in page.inner_text("#note")
    mark(120)
    late = frames()
    assert "4,795" in page.inner_text("#views")
    mark(145)
    assert len(set(frames())) == 1 and late[1] == frames()[0] != late[2]

    page.select_option("#range", "23")
    assert page.input_value("#time") == "23"
    page.select_option("#range", "41")
    page.click("#prev")
    assert page.input_value("#time") == "67"
    page.click("#next")
    assert page.input_value("#time") == "41"
    page.click("#play")
    page.wait_for_function("document.querySelector('#time').value==='67'")
    page.wait_for_function("document.querySelector('#play').innerText.includes('재생')")
    choose("tone")
    assert frames() == tone
    page.check("#repeat")
    page.select_option("#speed", ".5")
    page.click("#play")
    page.wait_for_function("Number(document.querySelector('#time').value)>55")
    page.wait_for_function("Number(document.querySelector('#time').value)<50")
    page.click("#play")
    mark(29)
    assert page.input_value("#range") == "0"
    page.focus("#time")
    page.keyboard.press("End")
    assert page.input_value("#time") == "149"
    page.goto(url + "#depth-67")
    page.wait_for_selector('#modes [value="depth"][aria-pressed="true"]')
    assert frames() == layers
    page.goto(url + "#light-150")
    page.wait_for_selector('#modes [value="tone"][aria-pressed="true"]')
    assert frames() == tone

    choose("probe")
    assert page.url == url + "#surface-67"
    assert page.locator("#views canvas:visible").count() == 3
    for key, count in (("surface", "5,655"), ("shade", "5,507"), ("order", "3,084"),
                       ("radius", "278"), ("rim", "1,582"), ("lower", "5,080"),
                       ("far", "1,855"), ("late", "0")):
        page.select_option("#probe", key)
        a, b, diff = frames()
        assert a == tone[0] and (a == b) == (key == "late") and diff != a
        assert page.inner_text("#views figure:last-child span") == count + " px"
        assert page.url == url + "#" + key + "-67"
    mark(105)
    assert "8,649" in page.inner_text("#note")
    page.select_option("#probe", "rim")
    snapshot = frames()
    page.reload()
    page.wait_for_selector('#modes [value="probe"][aria-pressed="true"]')
    assert frames() == snapshot and page.input_value("#probe") == "rim"
    assert "2,553" in page.inner_text("#note") and "8 이상 4개" in page.inner_text("#note")
    scenes = set()
    for background in ("bright", "gray", "arena", "dark"):
        page.select_option("#background", background)
        scenes.add(frames()[0])
        if background == "bright":
            assert "3,949" in page.inner_text("#note") and "8 이상 165개" in page.inner_text("#note")
        if background == "gray":
            assert "3,542" in page.inner_text("#note") and "8 이상 0개" in page.inner_text("#note")
    assert len(scenes) == 4 and frames() == snapshot
    page.select_option("#zoom", "2")
    assert page.locator("canvas:visible").count() == 2
    assert page.eval_on_selector_all("canvas:visible", "cs=>cs.every(c=>c.clientWidth===520&&c.clientHeight===352&&getComputedStyle(c).imageRendering==='pixelated')")
    assert frames() == snapshot
    page.check("#diff")
    assert page.locator("canvas:visible").count() == 3
    for key, start, end in (("intro", 0, 40), ("growth", 41, 83), ("84", 84, 149)):
        page.select_option("#range", key)
        assert page.input_value("#time") == str(start)
        page.click("#prev")
        assert page.input_value("#time") == str(end)
    assert "큰 연기 덩어리가 없습니다" in page.inner_text("#note")
    page.goto(url + "#original-23")
    page.wait_for_selector('#modes [value="original"][aria-pressed="true"]')
    assert page.input_value("#range") == "23"
    assert page.locator("canvas:visible").count() == 1
    assert not page.is_visible("#reading") and not page.is_visible("#marks")
    page.select_option("#speed", ".25")
    page.select_option("#zoom", "2")
    for key, end in (("23", 67), ("84", 149)):
        page.click(f'#watch [value="{key}"]')
        assert page.input_value("#zoom") == page.input_value("#speed") == "1"
        page.wait_for_function("n=>document.querySelector('#time').value===n&&document.querySelector('#play').innerText.includes('재생')", arg=str(end))
    page.click("#review summary")
    for name in ("intro", "growth", "fade", "reason"):
        page.fill(f'#review input[name="{name}"]', name)
    page.select_option("#review select", "판단 보류")
    with page.expect_download() as event:
        page.click("#review button")
    download = event.value
    assert download.suggested_filename == "smoke-review.json"
    record = json.loads(download.path().read_text(encoding="utf-8"))
    assert record["answers"]["preference"] == "판단 보류" and record["answers"]["fade"] == "fade"
    assert record["seed"] == 5 and record["fps"] == 30
    download.delete()
    mark_url = url + "#radius-67"
    page.goto(mark_url)
    page.wait_for_selector('#modes [value="probe"][aria-pressed="true"]')
    for width in (320, 390, 768, 960, 1180):
        page.set_viewport_size({"width": width, "height": 880})
        for name in ("light", "tone", "depth", "fade", "original", "probe"):
            choose(name)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, name)
            assert page.eval_on_selector_all("canvas:visible", "cs=>cs.every(c=>c.clientWidth===260&&c.clientHeight===176)")
        page.select_option("#zoom", "2")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.select_option("#zoom", "1")
    assert not errors, errors
    print("PASS smoke native passes, 8 probes, zoom, backdrops, phase ranges, review download, links and layout")
