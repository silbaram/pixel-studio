"""Compare smoke references, signal-driven wake and vertical timing in Chrome."""
from browser_tools import chromium, studio_server


with studio_server(isolated=True) as base, chromium() as browser:
    p = browser.new_page(viewport={"width": 1280, "height": 960}, device_scale_factor=1)
    p.set_default_timeout(15000)
    errors = []
    p.on("pageerror", lambda exc: errors.append(str(exc)))
    url = base + "/docs/design-system/smoke-study.html"

    def show(params):
        p.goto(url + "?view=" + params)
        p.wait_for_selector("#scenes a[aria-current]")
        assert p.input_value("#zoom") == p.input_value("#speed") == "1"
        assert p.evaluate("left.width===left.clientWidth")

    def set_value(key, value):
        p.locator("#" + key).evaluate("""(el,v)=>{
            el.value=v; el.dispatchEvent(new Event(el.id==='frame'?'input':'change'))
        }""", str(value))
        assert p.input_value("#" + key) == str(value)

    def pixels():
        return p.evaluate("[left,right].filter(c=>c.clientWidth).map(c=>c.toDataURL())")

    def replay():
        p.uncheck("#repeat")
        p.click("#restart")
        p.wait_for_function("+frame.value>2 && frame.value!==frame.max")
        p.wait_for_function("frame.value===frame.max && play.textContent==='다시 재생'")

    # Mean digital luma of the first light ring minus the central disk.
    # Half of the unobscured difference for three consecutive samples is
    # a reproducible reference point, not a perceptual threshold.
    def contrast(start, stop, x=132, y=128):
        return p.evaluate("""([start,stop,x,y])=>{
          const samples=[];
          for(let n=start;n<=stop;n++){
            frame.value=n; frame.dispatchEvent(new Event('input'));
            samples.push([left,right].map(c=>{
              const p=c.getContext('2d').getImageData(x-5,y-5,11,11).data;
              const sums=[0,0],count=[0,0];
              for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
                const d=i*i+j*j;if(d>25)continue;
                const r=+(d>4),k=4*((j+5)*11+i+5);
                sums[r]+=.2126*p[k]+.7152*p[k+1]+.0722*p[k+2];count[r]++;
              }
              return sums[1]/count[1]-sums[0]/count[0];
            }));
          }
          return samples;
        }""", [start, stop, x, y])

    for view, mark in (("camp", 146), ("torch", 72), ("trail", 47)):
        show(f"{view}&seed=17&angle=90&frame={mark}&step=second&backdrop=light")
        p.click(f"#guides [data-guide={view}]")
        p.wait_for_function("step.value==='guide'")
        assert p.input_value("#seed") == "17" and len(pixels()) == 1
        replay()
        if view == "camp":
            set_value("phase", "hold")
            set_value("frame", 89)
            p.click("#next")
            first = pixels()
            set_value("phase", "end")
            set_value("frame", 90)
            assert pixels() == first
    print("Three new guide links, playback and camp loop OK")

    for seed in (5, 17, 53, 79):
        show(f"burst&step=third&seed={seed}&backdrop=light&frame=22")
        assert p.locator("#rightLabel.chosen").count() == 1 and "기준작" in p.inner_text("#status")
        replay()
        assert pixels()[0] == pixels()[1]
        for mode, bg in (("color", "light"), ("color", "dark"), ("mono", "light")):
            set_value("mode", mode)
            set_value("backdrop", bg)
            for layer in ("smoke", "all"):
                set_value("layer", layer)
                set_value("frame", 17)
                a, b = pixels()
                assert a == b
                for n in (22, 24, 32, 34, 36):
                    set_value("frame", n)
                    a, b = pixels()
                    assert a != b
                    set_value("step", "guide")
                    assert pixels() == [b]
                    set_value("step", "baseline")
                    assert pixels()[1] == b
                    assert p.locator("#rightLabel.chosen").count() == 1
                    set_value("step", "second")
                    assert not p.locator(".chosen").count()
                    assert pixels()[1] == a
                    set_value("step", "third")
                    assert pixels() == [a, b]
            if mode == "color":
                readings = contrast(24, 59)
                times = [next(24+i for i in range(len(series)-2)
                              if min(series[i:i+3]) >= series[-1]*.5) for series in zip(*readings)]
                print("burst", seed, bg, times, [[round(x, 1) for x in readings[i]] for i in (0, 8, 12, 35)])
        for route, stop in (("normal", 36), ("bend", 42)):
            show(f"trail&route={route}&step=signal&seed={seed}&frame={stop-1}&layer=smoke")
            assert pixels()[0] == pixels()[1]
            set_value("frame", stop+5)
            still, live = pixels()
            assert still != live
            set_value("step", "reactive")
            assert pixels()[1] == live and p.locator("#leftLabel.chosen").count() == 1
            set_value("layer", "all")
            print("wake", seed, route, [round(x, 1) for x in contrast(stop+5, stop+5, 348, 135)[0]])
            set_value("layer", "impact")
            for mode, bg in (("color", "light"), ("mono", "dark")):
                set_value("mode", mode)
                set_value("backdrop", bg)
                set_value("frame", stop+5)
                expected = pixels()
                set_value("step", "guide")
                assert pixels() == [expected[0]]
                set_value("step", "reactive")
                assert pixels() == expected
            if seed == 53:
                set_value("mode", "color")
                replay()
                assert p.input_value("#frame") == str(stop+59)
                assert pixels()[0] == pixels()[1]
    p.set_viewport_size({"width": 320, "height": 740})
    p.click("[data-view=burst]")
    p.wait_for_function("step.value==='guide'")
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print("PASS smoke third, contact wake, timing and guide navigation")
