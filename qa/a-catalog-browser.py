"""Live navigation, camera and selected compositions at native display scale."""
from urllib.parse import parse_qs, urlparse
from browser_tools import chromium, studio_server


with studio_server() as base, chromium() as browser:
    p = browser.new_page(viewport={"width": 1280, "height": 960}, device_scale_factor=1)
    p.set_default_timeout(16000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("response", lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None)
    root = base+"/docs/design-system/"
    path = root+"catalog.html"
    p.goto(root+"index.html")
    p.click(".catalog-entry a")
    p.wait_for_selector("#items a[aria-current]")
    ids = p.eval_on_selector_all("#picker option", "opts=>opts.map(o=>o.value)")
    assert len(set(ids)) == len(ids) == 35
    assert p.locator("#groups a").count() == 4
    assert p.locator("#pairs tr").count() == 4
    assert p.locator("#keep a").count() == 3

    def show(id, qs=""):
        p.goto(path+"?id="+id+qs)
        p.wait_for_selector("#items a[aria-current]")
        assert p.input_value("#picker") == id
        assert p.locator("#items a[aria-current]").get_attribute("data-ref") == id

    def pixels(sel="#scene"):
        return p.locator(sel).evaluate("c=>c.toDataURL()")

    def fits():
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), p.url

    details = []
    for i, id in enumerate(ids):
        seed = (5, 17, 53, 79)[i % 4]
        show(id, f"&seed={seed}")
        assert p.input_value("#speed") == p.input_value("#zoom") == "1"
        assert p.evaluate("scene.clientWidth===scene.width")
        p.wait_for_function("Number(frame.value)>1")
        p.click("#focus")
        n = p.input_value("#frame")
        source = pixels()
        assert p.evaluate("""() => {
            const data=scene.getContext('2d').getImageData(0,0,scene.width,scene.height).data;
            return new Set(new Uint32Array(data.buffer)).size>1;
        }"""), id
        p.select_option("#backdrop", "light")
        assert pixels() != source
        p.select_option("#mode", "ink")
        p.select_option("#mode", "mono")
        assert p.evaluate("""() => {
            const data=scene.getContext('2d').getImageData(0,0,scene.width,scene.height).data;
            return data.every((v,i)=>i%4>1||v===data[i+1]);
        }"""), id
        p.select_option("#speed", "0.5")
        p.select_option("#zoom", "2")
        before = pixels()
        p.reload()
        p.wait_for_selector("#items a[aria-current]")
        assert [p.input_value("#"+k) for k in ["seed", "frame", "speed", "zoom", "backdrop", "mode"]] == [
            str(seed), n, "0.5", "2", "light", "mono"]
        assert pixels() == before
        links = p.eval_on_selector_all("#links a", "as=>as.map(a=>a.href)")
        for link in links[:2]:
            assert p.request.get(link).ok, link
        details.append((id, links[:2], n, before))
        fits()
    print("All 35 approvals, 70 detail destinations, display controls and reload OK")

    # Check the actual approved playback against both ordinary fire and
    # smoke-only guide paths. Ice and lightning have multi-panel cameras.
    for id, links, frame, expected in details:
        p.goto(links[0])
        p.wait_for_selector("#atlas[href]")
        back = parse_qs(urlparse(p.locator("#atlas").evaluate("a=>a.href")).query)
        assert back.get("id") == [id] and back.get("frame") == [frame], (id, back)
        assert p.input_value("#frame") == frame, (id, p.url)
        assert p.input_value("#speed") == "0.5"
        assert p.input_value("#seed") == parse_qs(urlparse(links[0]).query)["seed"][0]
        if id.startswith("fire."):
            assert pixels() == expected, id
        if id.startswith("smoke."):
            assert pixels("#left") == expected, id
        if "projectiles.html" in links[0]:
            assert p.input_value("#ref") == id
            assert pixels("#panels canvas") == expected, id
        elif id.startswith("ice."):
            assert p.get_attribute("#mono", "aria-pressed") == "true"
            assert p.get_attribute("#light", "aria-pressed") == "true"
            assert "가산광 켬" not in p.inner_text("#display")
        p.goto(links[1])
        p.wait_for_selector("canvas", state="attached")
    print("Guide frame, seed, speed and 19 original fire/smoke canvases OK")

    show("ice.spikes", "&seed=53&frame=0")
    p.click("#links a")
    p.wait_for_selector('#atlas[href*="id=ice.spikes"]')
    assert p.input_value("#frame") == "0"
    p.goto(path+"#combine")
    p.wait_for_selector("#pairs a")
    p.wait_for_function("document.getElementById('combine').getBoundingClientRect().top<innerHeight")
    table = p.eval_on_selector_all("#pairs tr", "rs=>rs.map(r=>Array.from(r.querySelectorAll('a'),a=>a.href))")
    for row, (fire, smoke) in zip(table, (("single","burst"),("camp","camp"),("torch","torch"),("jet","jet"))):
        old, new, pair = [parse_qs(urlparse(href).query) for href in row]
        assert old["id"] == ["fire."+fire] and new["id"] == ["smoke."+smoke]
        assert pair["view"] == [smoke] and old["seed"] == new["seed"] == pair["seed"]
        p.goto(row[2])
        p.wait_for_selector("#rightLabel.chosen")
        assert p.input_value("#layer") == "all"
    assert p.input_value("#seed") == "53"

    for view, mark in (("burst", 34), ("camp", 146), ("torch", 72), ("jet", 278)):
        show("smoke."+view, f"&frame={mark}&seed=5&backdrop=light")
        expected = pixels()
        p.click("#links a:nth-child(3)")
        p.wait_for_selector("#rightLabel.chosen")
        assert pixels("#right") == expected, view
        original = pixels("#left")
        p.select_option("#step", "full")
        assert pixels("#left") == original
        p.select_option("#step", "guide")
        assert pixels("#left") == expected
        p.select_option("#layer", "smoke")
        smoke = pixels("#left")
        p.click("#atlas")
        p.wait_for_selector("#items a[aria-current]")
        assert p.is_checked("#isolate") and smoke == pixels()
    print("New compositions use the right-hand reference once, originals intact")

    show("fire.cool", "&seed=17&frame=35")
    assert not p.is_checked("#isolate")
    combined = pixels()
    p.check("#isolate")
    assert pixels() != combined
    p.click("#links a")
    p.wait_for_selector("#wakeOnly:visible")
    assert p.is_checked("#wakeOnly")
    for id in ("lightning.burst", "ice.orb", "fire.pull", "smoke.burst"):
        show(id, "&seed=79&frame=0&repeat=0")
        initial = pixels()
        p.click("#play")
        p.wait_for_function("frame.value===frame.max && play.textContent==='다시 재생'")
        p.check("#repeat")
        p.click("#next")
        assert pixels() == initial
        p.click("#play")
        p.wait_for_function("Number(frame.value)>2")
        p.wait_for_function("Number(frame.value)<=2")
    p.set_viewport_size({"width": 320, "height": 780})
    for id in ids:
        if id != p.input_value("#picker"):
            p.select_option("#picker", id)
            p.wait_for_selector(f'#items a[data-ref="{id}"][aria-current]', state="attached")
        fits()
    assert not errors, errors
    print("PASS all narrow screens, loop, end, isolated wake and smoke")
