"""Run with Python and the same Chrome fixture as a-catalog-browser.py."""
from urllib.parse import parse_qs, urlparse
from browser_tools import chromium, studio_server


with studio_server() as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1440, "height": 920}, device_scale_factor=1)
    page.set_default_timeout(14000)
    root = base + "/docs/design-system/"
    path = root + "projectiles.html?"
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None)

    def frames():
        return page.eval_on_selector_all("#panels canvas", "cs=>cs.map(c=>c.toDataURL())")

    def move(selector, value):
        page.eval_on_selector(selector, "(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))}", value)

    def opened(view):
        page.wait_for_selector("#marks button")
        assert page.get_attribute("#chapters a[aria-current]", "data-view") == view
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.input_value("#speed") == page.input_value("#zoom") == "1"

    for material in ["lightning", "ice"]:
        page.goto(root + "catalog.html?id=" + material + ".orb&seed=17&mode=mono&frame=20")
        page.click('#links a[href*="projectiles.html"]')
        opened(material)
        assert page.input_value("#seed") == "17" and page.input_value("#mode") == "mono"
        assert page.locator("canvas").first.evaluate("c=>c.clientWidth") == 428
        page.goto(path + "view=" + material + "&frame=35&seed=53")
        opened(material)
        assert len(frames()) == 3 and len(set(frames())) == 1
        page.click("#next")
        at_signal = frames()
        assert len(set(at_signal)) == 3
        page.click("#prev")
        page.click("#next")
        assert frames() == at_signal
        page.select_option("#route", "bend")
        assert page.input_value("#signal") == page.input_value("#frame") == "42"
        move("#signal", 17)
        assert page.input_value("#frame") == "17"
        page.click("#prev")
        early = frames()
        page.click("#last")
        move("#frame", 16)
        assert frames() == early and len(set(early)) == 1
        page.fill("#seed", "79")
        page.click("#seeds button")
        assert frames() != early
        page.check("#target")
        complete = frames()
        page.select_option("#layer", "trail")
        assert page.is_disabled("#target") and frames() != complete
        trail = frames()
        page.reload()
        opened(material)
        assert frames() == trail
        page.select_option("#layer", "all")
        assert frames() == complete
        move("#frame", 46)
        assert page.locator("figcaption span").last.inner_text() == "소멸 완료"
        page.select_option("#layer", "front")
        page.select_option("#zoom", "2")
        assert page.locator("canvas").first.evaluate("c=>c.clientWidth") == 856
        page.set_viewport_size({"width": 320, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.select_option("#zoom", "1")
        opened(material)
        page.set_viewport_size({"width": 1440, "height": 920})

    for seed in [5, 17, 53, 79]:
        for route, n in [("normal", 36), ("bend", 42)]:
            page.goto(path + f"view=hit&route={route}&seed={seed}&target=1&frame={n}")
            opened("hit")
            assert len(set(frames())) == 2
            for bg in ["light", "dark"]:
                page.select_option("#backdrop", bg)
                seen = set()
                for mode in ["color", "ink", "mono"]:
                    page.select_option("#mode", mode)
                    pair = frames()
                    assert len(set(pair)) == 2
                    seen.add(tuple(pair))
                assert len(seen) == 3
            assert page.evaluate("""[...document.querySelectorAll('canvas')].every(c=>{
                const px=c.getContext('2d').getImageData(0,0,c.width,c.height).data
                for(let i=0;i<px.length;i+=4)if(px[i]!==px[i+1]||px[i]!==px[i+2])return false
                return true
            })""")
            for view in ["expire", "cancel"]:
                page.click(f'a[data-view="{view}"]')
                opened(view)
                assert page.input_value("#frame") == str(n)
                assert page.input_value("#route") == route and page.input_value("#seed") == str(seed)
                assert len(set(frames())) == 2
            page.click('a[data-view="flight"]')
            opened("flight")
            assert page.locator("#frame").get_attribute("max") == str(n-1)
            assert page.input_value("#frame") == str(n-1)
            assert page.locator("#play").inner_text() == "처음부터"

    for view, seed, args in [
        ("lightning", 5, "&route=bend&signal=18&range=focus&backdrop=light"),
        ("ice", 79, "&route=bend&signal=25&range=focus&mode=mono"),
        ("flight", 53, "&route=bend&mode=ink"),
        ("hit", 17, "&backdrop=light&target=1&repeat=0"),
    ]:
        page.goto(path + f"view={view}&seed={seed}" + args)
        opened(view)
        assert "frame" not in parse_qs(urlparse(page.url).query)
        if view == "hit":
            page.wait_for_function("document.querySelector('#play').textContent==='처음부터'")
            assert page.input_value("#frame") == "68"
            assert page.locator("figcaption span").all_inner_texts() == ["소멸 완료"] * 2
            page.click("#play")
        else:
            page.wait_for_function("""()=>{const f=document.querySelector('#frame')
                const prev=window.previousFrame
                window.previousFrame=+f.value
                return prev>+f.value}""")
        page.click("#play")
        assert page.locator("#play").inner_text() in ("재생", "처음부터")
        assert parse_qs(urlparse(page.url).query)["frame"] == [page.input_value("#frame")]
    for name, view in [("ice-guide.html#orb", "ice"), ("materials.html?axis=trail#lightning", "hit")]:
        page.goto(root + name)
        page.click('header a[href*="projectiles.html"]')
        opened(view)
    assert not errors, errors
    print("PASS projectile navigation, 4 seeds, 2 paths, 3 modes, layers, overlays, signal, playback and fit")
