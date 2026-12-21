"""Exercise the A-3 study through the same controls used for a visual review."""
import json
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1180, "height": 900})
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(base + "/docs/design-system/index.html")
    page.click('nav a[href$="/ice.html"]')
    page.wait_for_selector('#cues [value="edge"][aria-pressed="true"]')
    url = base + "/tools/material-research/ice.html"

    def images(selector="#views canvas"):
        return page.eval_on_selector_all(selector, "cs=>cs.map(c=>c.toDataURL())")

    def pick(group, value):
        page.click(f'#{group} [value="{value}"]')

    def wait_end(n):
        page.wait_for_function("""end=>document.querySelector('#time').value===end&&
            document.querySelector('#play').innerText.includes('재생')""", arg=str(n))

    assert page.url == url and page.input_value("#time") == "30"
    assert page.eval_on_selector_all("#views canvas", "cs=>cs.length===3&&cs.every(c=>c.width===264&&c.height===112)")
    at30 = images()
    for key, count in (("face", "456"), ("edge", "699"), ("rim", "860"), ("light", "12,997"),
                       ("glint", "47"), ("back", "414"), ("flash", "0")):
        pick("cues", key)
        assert page.url == f"{url}#{key}-30"
        a, b, diff = images()
        assert a == at30[0] and (a == b) == (key == "flash") and a != diff
        assert page.inner_text("#views figure:last-child span") == count + " px"
    assert "41~42" in page.inner_text("#notes")
    pick("marks", 41)
    assert "1,588" in page.inner_text("#values")
    pick("cues", "face")
    assert images()[0] == images()[1]
    pick("marks", 43)
    assert "1,068" in page.inner_text("#values")
    pick("modes", "layers")
    assert "2,687" in page.inner_text("#values") and len(set(images())) == 3
    layers = images()
    page.reload()
    page.wait_for_selector('#modes [value="layers"][aria-pressed="true"]')
    assert images() == layers
    pick("marks", 67)
    assert "큰 파편만" in page.inner_text("#views") and "0 px" in page.inner_text("#views")
    page.goto(url + "#edges")
    page.wait_for_function("document.querySelector('#samples canvas').width===40")
    crops = images("#samples canvas")
    assert len(set(crops)) == 3 and images() == at30
    assert page.eval_on_selector_all("#samples canvas", "cs=>cs.every(c=>c.clientWidth===240&&c.clientHeight===216)")
    backdrops = set()
    for kind in ("bright", "arena", "gray", "dark"):
        page.select_option("#background", kind)
        backdrops.add(images()[0])
        assert (images("#samples canvas") == crops) == (kind == "dark")
    assert len(backdrops) == 4
    page.select_option("#zoom", "2")
    assert page.locator("#views canvas:visible").count() == 2
    assert page.eval_on_selector_all("#views canvas:visible", "cs=>cs.every(c=>c.clientWidth===528&&c.clientHeight===224&&getComputedStyle(c).imageRendering==='pixelated')")
    page.check("#diff")
    assert images() == at30 and page.locator("#views canvas:visible").count() == 3
    for value, first, last in (("rise", 0, 14), ("stand", 15, 36), ("break", 37, 66), ("tail", 67, 89)):
        page.select_option("#range", value)
        assert page.input_value("#time") == str(first)
        page.click("#prev")
        assert page.input_value("#time") == str(last)
        page.click("#next")
        assert page.input_value("#time") == str(first)
    pick("marks", 18)
    assert page.input_value("#range") == "all"
    page.check("#repeat")
    page.select_option("#speed", ".5")
    page.select_option("#range", "stand")
    page.click("#play")
    page.wait_for_function("Number(document.querySelector('#time').value)>30")
    page.wait_for_function("Number(document.querySelector('#time').value)<23")
    page.click("#play")
    page.uncheck("#repeat")
    page.goto(url + "#original-7")
    page.wait_for_selector("#watch")
    assert not page.is_visible("#reading") and not page.is_visible("#cues")
    assert page.locator("#views canvas:visible").count() == 1 and page.input_value("#range") == "trial"
    for key, end in (("trial", 51), ("all", 89)):
        pick("watch", key)
        assert page.input_value("#zoom") == page.input_value("#speed") == "1"
        wait_end(end)
    page.click("#review summary")
    for name in ("rise", "stand", "shatter", "reason"):
        page.fill(f'#review input[name="{name}"]', name)
    page.select_option("#review select", "판단 보류")
    with page.expect_download() as event:
        page.click("#review button")
    download = event.value
    assert download.suggested_filename == "ice-spikes-review.json"
    record = json.loads(download.path().read_text(encoding="utf-8"))
    assert record["study"] == "A-3" and record["source"] == "ice/ice-spikes"
    assert record["seed"] == 5 and record["fps"] == 30
    assert record["answers"]["preference"] == "판단 보류" and record["answers"]["stand"] == "stand"
    download.delete()
    page.goto(url + "#edge-90")
    page.wait_for_selector("#cues")
    assert images() == at30
    page.goto(url + "?zoom=6#glitter-30")
    page.wait_for_selector('#textures [value="glitter"][aria-pressed="true"]')
    assert page.is_visible("#cropInfo")
    assert page.eval_on_selector_all("#views canvas", "cs=>cs.every(c=>c.width===44&&c.height===56&&c.clientWidth===264&&c.clientHeight===336)")
    assert len(set(images())) == 3
    assert "184칸 · 56.6%" in page.inner_text("#views") and "14칸 · 4.3%" in page.inner_text("#views")
    assert "265 / 119 / 107" in page.inner_text("#values")
    pick("marks", 18)
    assert "196칸 · 55.1%" in page.inner_text("#views")
    pick("marks", 43)
    assert len(set(images())) == 1 and "18번" in page.inner_text("#notes")
    pick("marks", 30)
    page.select_option("#zoom", "1")
    pick("textures", "facets")
    assert "636칸" in page.inner_text("#values") and "638칸" in page.inner_text("#values")
    assert page.url.endswith("#facets-30")
    page.select_option("#glitter", "native")
    assert "456칸" in page.inner_text("#values")
    assert images()[0] == at30[0]
    page.select_option("#glitter", "positive")
    assert "622칸" in page.inner_text("#values") and page.url.endswith("#facets-30-positive")
    page.reload()
    page.wait_for_selector("#glitter")
    assert page.input_value("#glitter") == "positive"
    assert "622칸" in page.inner_text("#values")
    pick("textures", "silhouette")
    assert len(set(images())) == 3 and page.inner_text("#views").count("3,247 px") == 3
    pick("textures", "rimtone")
    assert "중간색 0개" in page.inner_text("#values") and "제거 648개" in page.inner_text("#values")
    assert "872칸" in page.inner_text("#views")
    page.goto(url + "?background=bright#rimtone-30")
    page.wait_for_selector("#textures")
    assert page.input_value("#background") == "bright" and len(set(images())) == 3
    page.goto(url + "#motion")
    page.wait_for_selector("#motionRows tr:nth-child(6)")
    ratios = page.inner_text("#motionRows")
    assert "1.99%" in ratios and "87.53%" in ratios and "1.61%" in ratios
    page.click("#motion summary")
    page.click("#motion summary")
    assert page.locator("#motionRows tr").count() == 6
    pick("modes", "detail")
    pick("textures", "facets")
    page.select_option("#range", "stand")
    page.click("#play")
    wait_end(36)
    pick("marks", 30)
    for width in (320, 390, 768, 960, 1180):
        page.set_viewport_size({"width": width, "height": 880})
        for mode in ("original", "layers", "compare", "detail"):
            pick("modes", mode)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, mode)
            assert page.eval_on_selector_all("#views canvas:visible", "cs=>cs.every(c=>c.clientWidth===264&&c.clientHeight===112)")
        page.select_option("#zoom", "2")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.select_option("#zoom", "1")
    page.goto(base + "/tools/material-research/index.html")
    page.click('nav a[href$="/ice.html"]')
    page.wait_for_selector("#marks button")
    assert page.url == url
    assert not errors, errors
    print("PASS ice 7 cues, 4 detail comparisons, motion, layers, crops, backgrounds, review, playback and layout")
