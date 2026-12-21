"""Check the visual category strip, preview tooling and narrow-screen browsing."""
from browser_tools import chromium, studio_server

errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1360, "height": 900}, reduced_motion="reduce")
    page.set_default_timeout(7000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "/pages/materials.html")
    page.wait_for_selector("#grid .card")
    assert page.locator("#guide").get_attribute("href") == "../docs/design-system/catalog.html"

    groups = page.locator("#groups button")
    assert groups.count() == page.locator("#category option").count() - 1 == 21
    page.click("#next-group")
    page.wait_for_function("document.querySelector('#groups').scrollLeft > 0")
    page.click("#previous-group")
    page.wait_for_function("document.querySelector('#groups').scrollLeft === 0")
    groups.first.focus()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Enter")
    assert page.input_value("#category") == "ice"
    page.click("#reset")
    for tile in groups.all():
        category = tile.get_attribute("data-category")
        tile.click()
        assert page.input_value("#category") == category
        assert tile.get_attribute("aria-pressed") == "true"
        assert page.inner_text("#count").startswith(tile.locator("small").inner_text())
        assert page.locator("#grid .card").first.get_attribute("data-id").startswith(category + "/")
        page.wait_for_function("""() => {
            const art = document.querySelector('#groups [aria-pressed=true] .sprite');
            return art && !!art.style.backgroundImage;
        }""")
    groups.last.click()
    assert page.input_value("#category") == ""
    page.select_option("#category", "fire")
    assert page.locator("#groups [aria-pressed=true]").get_attribute("data-category") == "fire"
    page.click("#reset")
    page.keyboard.press("/")
    assert page.evaluate("document.activeElement.id") == "search"
    page.fill("#search", "ice rings")
    page.locator(".card-open").click()
    assert page.inner_text("#title") == "냉기 고리"
    page.click("#reset")

    page.locator(".card-open").first.click()
    frame = page.input_value("#time")
    original = page.locator("#canvas").evaluate("c=>c.toDataURL()")
    page.click("#next")
    assert page.input_value("#time") != frame
    page.click("#prev")
    assert page.input_value("#time") == frame
    page.select_option("#render-mode", "mono")
    assert page.locator("#canvas").evaluate("""c=>{
        const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        for(let i=0;i<d.length;i+=4)if(d[i]!==d[i+1]||d[i]!==d[i+2])return false;
        return true;
    }""")
    page.click("#background")
    assert page.locator("#stage.light.mono").count() == 1
    page.click("#expand")
    assert page.is_visible("#wide #viewer")
    assert page.evaluate("document.activeElement.id") == "play"
    page.keyboard.press("Space")
    page.wait_for_function("n=>document.querySelector('#time').value !== n", arg=frame)
    page.keyboard.press("Space")
    page.locator("#time").fill(frame)
    page.keyboard.press("ArrowRight")
    assert page.input_value("#time") != frame
    page.keyboard.press("ArrowLeft")
    page.keyboard.press("Escape")
    page.wait_for_selector("#dock #canvas")
    page.select_option("#render-mode", "color")
    assert page.locator("#canvas").evaluate("c=>c.toDataURL()") == original
    page.click("#add")
    page.keyboard.press("f")
    page.wait_for_selector("#wide #canvas")
    assert page.inner_text("#wide-title") == "재료 묶음"
    page.click("#collapse")
    page.wait_for_selector("#dock #canvas")
    assert page.inner_text("#total") == "1"

    for width in (1440, 1140, 1011, 900, 861, 800, 620, 390, 360, 320):
        page.set_viewport_size({"width": width, "height": 850})
        if width <= 860:
            page.click("#browse")
        if width <= 1010:
            page.click("#filters-toggle")
        if width > 860:
            assert page.evaluate("""() => Math.abs(
                document.querySelector('#sort').getBoundingClientRect().y -
                document.querySelector('#browse-pages').getBoundingClientRect().y
            ) < 6"""), width
        for name in ("category", "source", "mode"):
            assert page.locator("#" + name).bounding_box()["width"] >= 86, (width, name)
        page.select_option("#category", "water")
        if width <= 1010:
            page.click("#filters-toggle")
            assert page.is_hidden("#selectors") and page.inner_text("#filters-toggle b") == "1"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        page.click("#reset")
        page.locator(".card-open").first.click()
        page.click("#expand")
        assert page.evaluate("document.querySelector('#wide').scrollWidth <= document.querySelector('#wide').clientWidth"), width
        page.keyboard.press("Escape")
        page.wait_for_selector("#dock #canvas")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    assert not errors, errors
    print("PASS 21 categories, filter sync, playback, monochrome, wide view, bundle, keyboard and 10 viewport widths")
