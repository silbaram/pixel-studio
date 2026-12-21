"""Compare the smoke references and revision pairs at the displayed pixel scale."""
from statistics import mean
from browser_tools import chromium, studio_server


with studio_server(isolated=True) as base, chromium() as browser:
    p = browser.new_page(viewport={"width": 1280, "height": 950}, device_scale_factor=1)
    p.set_default_timeout(15000)
    errors = []
    p.on("pageerror", lambda err: errors.append(str(err)))
    url = base + "/docs/design-system/smoke-study.html"
    seeds = [53, 17, 5, 79]

    def show(params):
        p.goto(url + params)
        p.wait_for_selector("#scenes a[aria-current]")
        assert p.input_value("#zoom") == p.input_value("#speed") == "1"
        assert p.evaluate("left.clientWidth===left.width")

    def select(key, value):
        p.locator("#" + key).evaluate("""(el,v)=>{
            el.value=v; el.dispatchEvent(new Event(el.id==='frame'?'input':'change'))
        }""", str(value))
        assert p.input_value("#" + key) == str(value)

    def capture():
        return p.evaluate("[left,right].filter(c=>c.clientWidth).map(c=>c.toDataURL())")

    def run_to_end():
        p.uncheck("#repeat")
        p.click("#play")
        p.wait_for_function("frame.value===frame.max&&play.textContent==='다시 재생'")

    show("")
    assert p.input_value("#step") == "guide" and p.locator("[data-view=ground]").get_attribute("aria-current")
    assert p.locator("#guides a").count() == 7
    for view, chosen, mark in (("ground", 0, 16), ("air", 1, 18), ("jet", 1, 278)):
        for seed in seeds:
            show(f"?view={view}&seed={seed}&frame={mark}")
            assert p.input_value("#step") == "full"
            for mode, bg in (("color", "light"), ("color", "dark"), ("mono", "light")):
                select("step", "full")
                select("mode", mode)
                select("backdrop", bg)
                expected = capture()[chosen]
                assert p.locator(".chosen").get_attribute("id") == ["leftLabel", "rightLabel"][chosen]
                select("step", "guide")
                assert capture() == [expected]
            select("layer", "smoke")
            only = capture()
            select("step", "full")
            assert only == [capture()[chosen]]
        select("step", "guide")
        run_to_end()
        print(view, "selected smoke matches prior panel")

    # Signed difference between the first pale ring and the dark bullseye.
    # This measures local contrast in the actual browser image, not recognition.
    def contrast(x, y):
        return p.evaluate("""([x,y])=>[left,right].map(c=>{
            const ctx=c.getContext('2d'),p=ctx.getImageData(x-5,y-5,11,11).data;
            const sums=[0,0],count=[0,0];
            for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
                const d=i*i+j*j;if(d>25)continue;
                const r=+(d>4),k=4*((j+5)*11+i+5);
                sums[r]+=.2126*p[k]+.7152*p[k+1]+.0722*p[k+2];count[r]++;
            }
            return sums[1]/count[1]-sums[0]/count[0];
        })""", [x, y])

    measurements = {}
    for view, mark in (("camp", 146), ("torch", 72), ("trail", 47), ("burst", 32)):
        for seed in seeds:
            show(f"?view={view}&step=second&seed={seed}&angle=90&frame={mark}")
            assert ("이전 시안" if view == "burst" else "기준작") in p.inner_text("#status")
            for mode, bg in (("color", "light"), ("mono", "light"), ("color", "dark")):
                select("mode", mode)
                select("backdrop", bg)
                select("frame", mark)
                first, second = capture()
                assert first != second, (view, seed, mode, bg)
                if view != "burst":
                    assert p.locator(".chosen").get_attribute("id") == "rightLabel"
                    select("step", "guide")
                    assert capture() == [second]
                select("step", "full")
                old, first_again = capture()
                assert first_again == first
                select("step", "original")
                assert capture() == [old, second]
                select("step", "second")
            if view in ("trail", "burst"):
                for n in ([47, 50] if view == "trail" else [24, 32, 36, 40]):
                    select("frame", n)
                    val = contrast(348, 135) if view == "trail" else contrast(132, 128)
                    measurements.setdefault((view, n), []).append(val)
            if view == "camp":
                for angle in (0, 30, 45, 60, 75, 90):
                    p.locator("#ringAngle").evaluate("""(e,a)=>{e.value=a;e.dispatchEvent(new Event("input"));
                        e.dispatchEvent(new Event("change"))}""", angle)
                    assert "angle="+str(angle) in p.url
                select("phase", "hold")
                select("frame", 89)
                p.click("#next")
                edge = capture()
                select("phase", "end")
                select("frame", 90)
                assert capture() == edge
            if view == "trail":
                for route, stop in (("normal", 36), ("bend", 42)):
                    select("route", route)
                    select("layer", "smoke")
                    select("frame", stop+5)
                    assert capture()[0] != capture()[1]
                    select("layer", "impact")
                    assert p.input_value("#frame") == str(stop+5)
                    select("frame", stop)
                    assert p.locator("#frame").get_attribute("max") == str(stop+59)
                    assert p.evaluate("left.width===480 && right.width===480")
                    if seed == 53:
                        run_to_end()
                        assert capture()[0] == capture()[1]
        show(f"?view={view}&step=second&seed=17&frame=0&backdrop=light")
        run_to_end()
        assert capture()[0] == capture()[1]
        print(view, "four seeds, three comparisons, color, mono, playback OK")
    for key, readings in measurements.items():
        print(key, [round(mean(col), 1) for col in zip(*readings)])
    p.set_viewport_size({"width": 320, "height": 740})
    for view in ("camp", "trail", "jet"):
        p.click(f"[data-view={view}]")
        p.wait_for_selector(f"[data-view={view}][aria-current]")
        assert p.input_value("#step") == "guide"
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print("PASS smoke guide and second studies")
