"""Native-scale comparison and navigation between the two lightning impacts."""
from browser_tools import chromium, studio_server

with studio_server() as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1380, "height": 900}, device_scale_factor=1)
    page.set_default_timeout(18000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None)
    root = base + "/docs/design-system/"
    scene = root + "projectiles.html?view=core&route=bend&seed=5"

    def loaded():
        page.wait_for_selector("#marks button")
        assert page.get_attribute("#studies a[aria-current]", "data-view") == "core"
        assert page.is_hidden("#factor")
        assert page.input_value("#speed") == page.input_value("#zoom") == "1"
        assert page.input_value("#signal") == "42"
        assert "2차 · 기준작" in page.locator("figcaption b").first.inner_text()
        assert "중심광 보완 · 비교용" in page.locator("figcaption b").last.inner_text()

    def pair():
        return page.eval_on_selector_all("#panels canvas", "cs=>cs.map(c=>c.toDataURL())")

    def seek(n):
        page.eval_on_selector("#frame", "(e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))}", n)

    page.goto(root + "materials.html?axis=guide&seed=5#lightning")
    page.click("#shotHit")
    page.wait_for_selector("#ref:visible")
    assert page.input_value("#ref") == "lightning.hit"
    assert page.locator("#ref option").count() == 8
    assert page.input_value("#seed") == "5"
    for args in ["&backdrop=dark", "&backdrop=dark&target=1", "&backdrop=light", "&backdrop=light&target=1"]:
        page.goto(scene + args + "&frame=43")
        loaded()
        assert page.locator("canvas").first.evaluate("c=>c.clientWidth===428")
        initial = pair()
        assert len(set(initial)) == 2
        page.click('#related a[href*="ref=lightning.hit"]')
        page.wait_for_selector("#ref:visible")
        assert pair() == [initial[0]]
        assert page.input_value("#frame") == "43"
        assert page.input_value("#ref") == "lightning.hit"
        assert page.is_checked("#target") == ("target=1" in args)
        approved = {}
        for n in [42, 43, 44, 47, 51]:
            seek(n)
            approved[n] = pair()[0]
        seek(43)
        page.click('#studies a[data-view="core"]')
        loaded()
        page.click('#related a[href*="view=bolt"]')
        page.wait_for_selector("#factor:visible")
        assert pair()[1] == initial[0]
        assert "2차 · 기준작" in page.locator("figcaption b").last.inner_text()
        for n, reference in approved.items():
            seek(n)
            assert pair()[1] == reference
        seek(43)
        page.click('#studies a[data-view="core"]')
        loaded()
        assert pair() == initial
        for n in [41, 42, 43, 44, 45, 47, 51, 74]:
            seek(n)
            assert (len(set(pair())) == 2) == (42 <= n <= 44), n
            if n in approved:
                assert pair()[0] == approved[n]
        seek(43)
        for mode in ["ink", "mono"]:
            page.select_option("#mode", mode)
            assert len(set(pair())) == 1
        page.select_option("#mode", "color")
        page.select_option("#layer", "trail")
        assert len(set(pair())) == 1
        page.select_option("#layer", "all")
        assert pair() == initial
        page.goto(scene + args + "&range=focus")
        loaded()
        page.wait_for_function("""()=>{const n=+document.getElementById('frame').value;
            const last=window.lastFrame;window.lastFrame=n;return last>n}""")
        page.click("#play")
        page.select_option("#range", "full")
        page.uncheck("#repeat")
        page.wait_for_function("document.querySelector('#play').textContent==='처음부터'")
        assert page.locator("figcaption span").all_inner_texts() == ["소멸 완료"]*2

    page.goto(root + "catalog.html?id=lightning.hit&route=bend&seed=5&frame=43")
    page.wait_for_selector("#items a[aria-current]")
    assert page.inner_text("#focus") == "43번 보기"
    page.click('#links a[href*="view=core"]')
    loaded()
    assert page.input_value("#frame") == "43"
    page.click('#related a[href*="ref=lightning.hit"]')
    page.wait_for_selector("#ref:visible")
    page.uncheck("#repeat")
    page.click("#play")
    page.wait_for_function("document.querySelector('#play').textContent==='처음부터'")
    assert page.input_value("#frame") == "74"
    assert page.inner_text("figcaption span") == "소멸 완료"
    page.click('#studies a[data-view="core"]')
    loaded()
    page.set_viewport_size({"width": 320, "height": 840})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print("PASS 2nd vs core 41-45, 47, 51, 74, bright/dark, modes, isolated trail, loop, end, mobile")
