"""Check synchronised comparisons and native-size sources without touching saved work."""
from browser_tools import studio_server, chromium

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(base + "/tools/material-research/combinations/index.html")
    page.click('a[href="./compare.html"]')
    page.wait_for_selector('[data-material=fire][aria-pressed=true]')

    def image(selector):
        return page.locator(selector).evaluate("c=>c.toDataURL()")

    def pair():
        return image("#base"), image("#variant")

    def mark(f):
        page.click(f'#marks [value="{f}"]')
        assert page.input_value("#time") == str(f)

    def choose(m):
        page.click(f'[data-material={m}]')
        page.wait_for_selector(f'[data-material={m}][aria-pressed=true]')

    assert page.input_value("#display") == "mono"
    assert page.input_value("#zoom") == "1"
    assert page.input_value("#seed") == "53"
    assert page.inner_text("#play").endswith("재생")
    page.click("#reference summary")
    for material, last, example, source, offset in [
        ("fire", 35, 4, "fire/fireball", 0), ("ice", 21, 9, "ice/ice-shatter", 21),
        ("electric", 21, 12, "lightning/thunderclap", 4), ("smoke", 40, 20, "explosions/smoke-bomb", 29)
    ]:
        choose(material)
        assert page.url.endswith("#" + material)
        assert page.get_attribute("#time", "max") == str(last)
        assert page.input_value("#time") == str(example)
        assert page.inner_text("#sourceName") == source
        assert page.inner_text("#range").startswith(f"제품 {offset + example}번")
        assert page.locator("#source").evaluate("""c=>{
            const rgb=c.getContext('2d').getImageData(0,0,c.width,c.height).data
            return rgb.some((v,i)=>i%4===0 && v!==22)
        }""")
        left, right = pair()
        product = image("#source")
        assert left != right
        if material == "fire":
            assert page.is_visible("#fireModes")
            page.click("#inner")
            page.wait_for_selector('#inner[aria-pressed=true]')
            assert page.url.endswith('#fire-inner')
            assert page.input_value("#time") == str(example)
            assert image("#base") == left and image("#variant") not in (left, right)
            assert image("#source") == product
            mark(18)
            assert image("#base") == image("#variant")
            page.click("#full")
            page.wait_for_selector('#full[aria-pressed=true]')
            assert page.input_value("#time") == "18"
            assert image("#base") == image("#variant")
            mark(example)
            assert pair() == (left, right)
        else:
            assert not page.is_visible("#fireModes")
        if material in ("ice", "smoke"):
            page.select_option("#track", "1")
            assert page.inner_text("#sourceName") == ("ice/ice-spikes" if material == "ice" else "spawn/poof")
            assert pair() == (left, right) and image("#source") != product
            page.select_option("#track", "0")
        page.click("#next")
        assert page.input_value("#time") == str(example + 1)
        page.click("#prev")
        assert pair() == (left, right) and product == image("#source")
        mark(0)
        if material != "smoke":
            assert image("#base") == image("#variant")
        page.click("#prev")
        assert page.input_value("#time") == str(last)
        page.click("#next")
        assert page.input_value("#time") == "0"
        mark(example)
        assert pair() == (left, right) and product == image("#source")
        page.select_option("#display", "unlit")
        assert image("#base") != left
        page.select_option("#display", "color")
        page.select_option("#display", "mono")
        page.select_option("#seed", "79")
        assert image("#base") != left
        page.select_option("#seed", "53")
        assert pair() == (left, right) and image("#source") == product
    assert "smoke-bomb%23pixels" in page.get_attribute("#link", "href")
    for width in [320, 375, 451, 768, 811, 990, 1280]:
        page.set_viewport_size({"width": width, "height": 900})
        for zoom in ["2", "1"]:
            page.select_option("#zoom", zoom)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert page.eval_on_selector_all("#pair canvas", """cs=>cs.every(c=>
                 c.clientWidth===cs[0].clientWidth && c.clientWidth===c.width*Number(document.querySelector('#zoom').value))""")
            if zoom == "1":
                assert page.locator("#base").evaluate("c=>c.clientWidth===176 && c.clientHeight===144")
    page.reload()
    page.wait_for_selector('[data-material=smoke][aria-pressed=true]')
    choose("fire")
    page.click("#inner")
    page.wait_for_selector('#inner[aria-pressed=true]')
    page.reload()
    page.wait_for_selector('#inner[aria-pressed=true]')
    assert page.inner_text("#after").startswith("C")
    page.set_viewport_size({"width": 320, "height": 850})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.set_viewport_size({"width": 1280, "height": 900})
    mark(18)
    assert image("#base") == image("#variant")
    page.uncheck("#loop")
    page.click("#play")
    page.wait_for_function("document.querySelector('#time').value==='35'")
    page.wait_for_function("document.querySelector('#play').textContent.endsWith('재생')")
    page.check("#loop")
    page.click("#play")
    page.select_option("#speed", ".25")
    page.wait_for_function("Number(document.querySelector('#time').value)<18")
    page.click("#play")
    assert page.inner_text("#play").endswith("재생")
    assert not errors, errors
    print("PASS fire A/B/C, 3 burst comparisons, reference tracks, seeking, playback, filters and widths 320–1280")
