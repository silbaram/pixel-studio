"""Check the seven smoke references and their links in the shared player."""
from browser_tools import chromium, studio_server


with studio_server() as base, chromium() as browser:
    p = browser.new_page(viewport={"width": 1280, "height": 960}, device_scale_factor=1)
    p.set_default_timeout(16000)
    errors = []
    p.on("pageerror", lambda err: errors.append(str(err)))
    url = base + "/docs/design-system/smoke-study.html"
    cases = {
        "ground": ("full", "left", 16), "air": ("full", "right", 21),
        "trail": ("second", "right", 47), "burst": ("third", "right", 34),
        "camp": ("second", "right", 146), "torch": ("second", "right", 72),
        "jet": ("full", "right", 278),
    }
    p.goto(url + "?seed=5")
    p.wait_for_selector("#scenes [aria-current]")
    assert p.input_value("#step") == "guide"
    assert set(p.locator("#guides a").evaluate_all("as=>as.map(a=>a.dataset.guide)")) == set(cases)
    for width in (1280, 320):
        p.set_viewport_size({"width": width, "height": 900})
        for view, (pair, chosen, mark) in cases.items():
            p.click(f"#scenes [data-view={view}]")
            p.wait_for_selector(f"#scenes [data-view={view}][aria-current]")
            assert p.input_value("#step") == "guide"
            assert p.input_value("#speed") == p.input_value("#zoom") == "1"
            assert p.locator(f"#guides [data-guide={view}][aria-current]").count() == 1
            p.click(f"#marks [data-frame='{mark}']")
            p.select_option("#backdrop", "light")
            p.select_option("#mode", "mono" if width == 320 else "color")
            p.select_option("#layer", "smoke" if width == 320 else "all")
            expected = p.evaluate("left.toDataURL()")
            p.click(f"#links [data-step={pair}]")
            assert p.input_value("#frame") == str(mark) and p.input_value("#seed") == "5"
            assert p.locator(f"#{chosen}Label.chosen").count() == 1
            assert p.evaluate(chosen + ".toDataURL()") == expected
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            p.reload()
            p.wait_for_selector(f"#links [data-step={pair}][aria-current]")
            assert p.evaluate(chosen + ".toDataURL()") == expected
            p.click("#links [data-step=guide]")
            assert not p.is_visible("#right") and p.evaluate("left.toDataURL()") == expected
            if width == 1280:
                p.uncheck("#repeat")
                p.click("#restart")
                p.wait_for_function("Number(frame.value)>1 && frame.value!==frame.max")
                p.wait_for_function("frame.value===frame.max && play.textContent==='다시 재생'")
                p.check("#repeat")
                p.click("#next")
                assert p.input_value("#frame") == "0"
        print(width, "seven roles, selected panels and deep links match")
    p.goto(url + "?view=burst&step=guide&seed=5&backdrop=light&frame=34")
    p.wait_for_selector("#source[href]")
    assert p.locator("#links [data-step=baseline]").count() == 1
    for a in p.locator("header a, #rules a, #source, #links a").all():
        assert p.request.get(a.evaluate("a=>a.href")).ok
    p.click("#source")
    p.wait_for_function("document.querySelector('#picker')?.value==='single'")
    assert p.input_value("#frame") == "70" and p.input_value("#backdrop") == "light"
    p.click("footer a[href*='step=baseline']")
    p.wait_for_selector("#rightLabel.chosen")
    assert p.input_value("#step") == "baseline"
    p.click("#rules [data-step=reactive]")
    p.wait_for_selector("#leftLabel.chosen")
    assert p.input_value("#step") == "reactive" and "실험" in p.inner_text("#status")
    assert not errors, errors
    print("PASS smoke guide, fire scope, shot offset and contact experiment")
