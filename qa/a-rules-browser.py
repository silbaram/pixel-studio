"""Check the seven A-style comparisons and their links back to the original studies."""
from browser_tools import chromium, studio_server


errors = []
links = set()
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1180, "height": 930}, device_scale_factor=1)
    page.on("pageerror", lambda e: errors.append(str(e)))
    home = base + "/docs/design-system/"
    page.goto(home + "index.html")
    page.click('a[href="./rules.html"]')
    canvases = page.locator("#proofs canvas")

    def images():
        return canvases.evaluate_all("els=>els.map(c=>c.toDataURL())")

    for key in ("shape", "shade", "edge", "white", "hold", "tail", "timing"):
        tab = f'#chapters a[href="#{key}"]'
        page.click(tab)
        page.wait_for_selector(tab + "[aria-current]")
        assert canvases.count() == 3 and page.is_hidden(".timeline")
        assert page.locator("#boundary").evaluate("e=>e.open") == (key == "edge")
        timing = key == "timing"
        assert page.is_visible('#beats [value="0"][aria-pressed=true]' if timing else '#sides [value="0"][aria-pressed=true]')
        assert page.locator("#starts tr").count() == 3
        assert all(page.locator(".focus").all_text_contents())
        for field in ("level", "scope", "exception", "test", "styleA", "styleB"):
            assert page.inner_text("#" + field)
        first = images()
        if key in ("white", "timing"):
            page.check("#mask")
            assert all(a != b for a, b in zip(first, images()))
            assert all("순백" in label for label in page.locator("figcaption b").all_text_contents())
            page.uncheck("#mask")
            assert images() == first
        page.click('#beats [value="2"]' if timing else '#sides [value="1"]')
        second = images()
        assert all(a != b for a, b in zip(first, second)), key
        page.select_option("#bg", "gray")
        assert page.url.endswith("?bg=gray#" + key)
        assert all(a != b for a, b in zip(images(), second)), key
        page.select_option("#bg", "dark")
        assert page.url.endswith("rules.html#" + key)
        assert images() == second
        links.update(page.locator("figcaption a").evaluate_all("els=>els.map(a=>a.href)"))

    assert page.locator(".chart:visible").count() == 3
    assert all("37.1%" in s for s in page.locator(".chart .energy").nth(1).all_text_contents())
    page.click('#beats [value="-2"]')
    assert "2,417" in page.locator(".pure").last.inner_text()
    page.locator(".plot input").last.press("ArrowRight")
    assert [int(v) for v in page.locator(".plot input").evaluate_all("els=>els.map(e=>e.value)")] == [14]*3
    page.click("#return")
    assert all("100.0%" in s for s in page.locator(".energy").all_text_contents())
    assert "791" in page.locator(".pure").last.inner_text()
    page.locator(".plot input").first.click()
    assert page.input_value("#time") == "22"
    page.click('#beats [value="1"]')
    assert all(f"{n}번" in label for n, label in zip([24, 30, 44], page.locator("figcaption b").all_text_contents()))
    page.check("#mask")
    page.click('#chapters a[href="#shape"]')
    page.wait_for_selector('#chapters a[href="#shape"][aria-current]')
    assert page.is_hidden("#beats") and not page.is_checked("#mask")
    with page.expect_download() as sheet:
        page.click('.guide a[download]')
    assert "07 정점과 감쇠" in sheet.value.path().read_text(encoding="utf-8")
    page.goto(home + "rules.html?bg=bright&zoom=6#edge")
    page.wait_for_selector('#chapters a[href="#edge"][aria-current]')
    assert page.input_value("#zoom") == "6" and page.input_value("#bg") == "bright"
    # Native canvas pixels stay unchanged. Every focal point must fall in the visible viewport.
    for z in (6, 2, 1):
        page.select_option("#zoom", str(z))
        assert canvases.evaluate_all("""(els,z)=>els.every((c,i)=>{
            const box=c.getBoundingClientRect(),p=c.parentElement.getBoundingClientRect();
            const [x,y]=[[132,119],[108,159],[147,183]][i];
            return c.width===264 && c.height===264 && box.width===264*z && box.height===264*z &&
                box.x+x*z>p.left && box.x+x*z<p.right && box.y+y*z>p.top && box.y+y*z<p.bottom;
        })""", z), z
        assert ("zoom=" in page.url) == (z != 1)
    page.goto(home + "rules.html?bg=bright#hold")
    page.wait_for_selector('#chapters a[href="#hold"][aria-current]')
    assert page.input_value("#bg") == "bright"
    page.click('#sides [value="1"]')
    before = images()
    page.select_option("#speed", ".25")
    page.click("#play")
    page.wait_for_function("Number(document.querySelector('#time').value)>=2")
    page.click("#play")
    page.locator("#time").fill("22")
    assert "25번" in page.locator("figcaption b").first.inner_text()
    page.click("#prev")
    assert "24번" in page.locator("figcaption b").first.inner_text()
    page.click("#next")
    assert page.input_value("#time") == "22"
    page.select_option("#speed", "1")
    page.click("#play")
    page.wait_for_selector("#next:disabled")
    assert page.input_value("#time") == "44"
    page.click("#return")
    assert page.is_hidden(".timeline") and images() == before
    page.click("#play")
    page.click('#chapters a[href="#edge"]')
    page.wait_for_selector('#chapters a[href="#edge"][aria-current]')
    assert page.is_hidden(".timeline")
    page.click("#play")
    page.click("#play")
    for width in (320, 390, 580, 581, 768, 900, 921, 960, 1180):
        page.set_viewport_size({"width": width, "height": 860})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
        assert canvases.evaluate_all("""els=>els.every(c=>{
            const box=c.getBoundingClientRect(), parent=c.closest("figure").getBoundingClientRect();
            return box.width===264 && box.height===264 && box.left>=parent.left && box.right<=parent.right;
        })"""), width
    page.goto(home + "rules.html?zoom=6#timing")
    page.wait_for_selector(".chart")
    for width in (320, 390, 620, 921, 1180):
        page.set_viewport_size({"width": width, "height": 860})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width

    for url in sorted(links):
        page.goto(url)
        key, n = url.split("#")[1].split("-")
        page.wait_for_function("n=>document.getElementById('time').value===n", arg=n, timeout=4000)
        if "strike.html" in url:
            assert page.locator('#groups [aria-pressed=true]').evaluate("e=>e.value") == key
        else:
            assert page.url == url, (url, page.url)
    page.goto(base + "/tools/material-research/index.html")
    page.click('a[href="../../docs/design-system/rules.html"]')
    page.wait_for_selector('#chapters a[href="#shape"][aria-current]')
    assert not errors, errors
    print(f"PASS A-4: seven pairs, timing, zoom, white, worksheet, playback, responsive layout, {len(links)} study links")
