"""Compare the eight references, legacy columns, isolated changes and new pairs."""
from urllib.parse import parse_qs, urlparse
from browser_tools import chromium, studio_server


with studio_server() as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page.set_default_timeout(18000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None)
    root = base + "/docs/design-system/"
    path = root + "projectiles.html?"

    def open_view(qs):
        page.goto(path + qs)
        page.wait_for_selector("#marks button")
        assert page.input_value("#zoom") == page.input_value("#speed") == "1"
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

    def pair():
        return page.eval_on_selector_all("#panels canvas", "cs=>cs.map(c=>c.toDataURL())")

    def go(n):
        page.eval_on_selector("#frame", "(e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))}", n)

    for scene in ["lightning.flight", "lightning.expire", "ice.flight", "ice.expire", "ice.cancel",
                  "lightning.cancel", "ice.hit", "lightning.hit"]:
        for route in ["normal", "bend"]:
            at = (36 if route == "normal" else 42)
            n = at-1 if scene.endswith("flight") else at+1
            page.goto(root + f"catalog.html?id={scene}&route={route}&seed=17&frame={n}&mode=mono")
            page.wait_for_selector("#items a[aria-current]")
            assert page.input_value("#route") == route
            assert page.locator("#picker option").count() == 35
            expected = page.locator("#scene").evaluate("e=>e.toDataURL()")
            page.click("#links a")
            page.wait_for_selector("#ref:visible")
            assert page.input_value("#ref") == scene
            assert pair() == [expected]
            assert "기준작" in page.inner_text("figcaption b")
            page.click("#atlas")
            page.wait_for_selector("#items a[aria-current]")
            assert page.input_value("#route") == route and page.input_value("#picker") == scene
            page.click("#links a:nth-child(2)")
            page.wait_for_selector("#marks button")
            approved = int(scene.startswith("ice.") or scene in ("lightning.cancel", "lightning.hit"))
            assert pair()[approved] == expected
            assert "기준작" in page.locator("figcaption b").nth(approved).inner_text()

    open_view("view=guide&ref=ice.cancel&route=bend&signal=18&frame=19&seed=5")
    saved = pair()[0]
    page.click("#atlas")
    page.wait_for_selector("#links a")
    assert page.inner_text("#focus") == "19번 보기"
    assert page.locator("#scene").evaluate("e=>e.toDataURL()") == saved
    page.click("#links a")
    page.wait_for_selector("#ref:visible")
    assert page.input_value("#signal") == "18" and pair()[0] == saved
    page.click("#last")
    page.click("#atlas")
    page.wait_for_selector("#links a")
    page.click("#focus")
    assert page.input_value("#frame") == "43"

    for view, old, side in [("recall", "cancel", 0), ("bolt", "hit", 0), ("shatter", "hit", 1)]:
        for seed in [5, 17, 53, 79]:
            for route in ["normal", "bend"]:
                for index, at in enumerate([7, 18, 42 if route == "bend" else 36]):
                    bg = "light" if (seed+index) % 3 else "dark"
                    mode = ("color", "ink", "mono")[index]
                    qs = f"&seed={seed}&route={route}&signal={at}&backdrop={bg}&mode={mode}&target=1"
                    open_view(f"view={view}&frame={at-1}" + qs)
                    assert len(set(pair())) == 1
                    page.click("#next")
                    page.click("#next")
                    left, right = pair()
                    if view != "shatter" or mode == "color":
                        assert left != right
                    assert "2차 · 기준작" in page.locator("figcaption b").last.inner_text()
                    if seed == 5 and index == 1:
                        page.reload()
                        page.wait_for_selector("#marks button")
                        assert pair() == [left, right]
                        open_view(f"view={old}&frame={at+1}" + qs)
                        assert pair()[side] == left
                        open_view(f"view={view}&frame={at+1}" + qs)
                    page.select_option("#layer", "trail")
                    assert page.is_disabled("#target")
                    go(at+3 if view != "recall" else at+1)
                    assert (len(set(pair())) == 1) == (view == "bolt")
                    go(at+32)
                    assert page.locator("figcaption span").all_inner_texts() == ["소멸 완료"] * 2

        args = {"recall": "seed=5&route=bend&signal=18&frame=19", "bolt": "seed=5&route=bend&frame=43",
                "shatter": "seed=53&frame=39"}[view]
        open_view("view=" + view + "&target=1&backdrop=light&" + args)
        original, final = pair()
        assert original != final
        if view != "recall":
            page.select_option("#factor", "glow")
            start, softened = pair()
            assert start == original
            page.select_option("#factor", "after")
            assert pair() == [softened, final]
            page.select_option("#factor", "shape")
            assert pair()[0] == original
            page.select_option("#factor", "both")
            assert pair() == [original, final]
        else:
            page.click("#iceCancel")
            page.wait_for_selector("#marks button")
            assert pair()[0] == final
            assert "기준작" in page.locator("figcaption b").last.inner_text()
            page.click("#iceCancel")
            page.wait_for_selector("#marks button")
            assert pair()[0] == original
        page.set_viewport_size({"width": 320, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.set_viewport_size({"width": 1440, "height": 900})
        open_view("view=" + view + "&" + args.split("&frame")[0] + "&backdrop=light&target=1&range=focus")
        assert page.locator("canvas").first.evaluate("c=>c.clientWidth") == 428
        page.wait_for_function("""()=>{const n=+document.querySelector('#frame').value;
            const old=window.previous;window.previous=n;return old>n}""")
        page.click("#play")
        assert "frame" in parse_qs(urlparse(page.url).query)
        page.select_option("#range", "full")
        page.uncheck("#repeat")
        page.wait_for_function("document.querySelector('#play').textContent==='처음부터'")
        assert page.locator("figcaption span").all_inner_texts() == ["소멸 완료"] * 2
    assert not errors, errors
    print("PASS 8 approvals, legacy pairs, 72 comparison inputs, factors, 320px, native speed, loop and stop")
