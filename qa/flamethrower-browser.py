"""Flamethrower: compare both versions, open still links, choose it in every place, save, reopen and export, with the original of an old save beside it."""
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_masses_checks import capture, complete_effect, errors, layer_editor, material_page, open_page

case = dict(name="flamethrower", edition="varied-tongues", label="크고 작은 불끝", editions=[("varied-tongues", "크고 작은 불끝")], defaults=("varied-tongues", "varied-tongues-smoke"),
            parts=["fire/flamethrower#flame-tongue"], search="flamethrower", effect="pixelfx-fire-flamethrower")


def compare_page(browser, base):
    page = open_page(browser, 1060, 1000)
    url = base+"/tools/flamethrower/index.html"
    settle = lambda: page.wait_for_selector("#match[data-count]")
    where = lambda: (page.input_value("#seed"), page.input_value("#time"))
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('.versions canvas')].map(c=>c.toDataURL())")
    causes = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('[data-cause]')].map(o=>[o.dataset.cause,Number(o.dataset.clear)]))")
    width = lambda: page.locator("canvas").first.bounding_box()["width"]
    frames = [12, 18, 21, 24, 27, 34, 47, 0]
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#time", "#zoom", "#speed")] == ["3", "12", "1", "1"]
    # Both versions as whole effect and tongues only on two backgrounds, then five causes.
    assert page.is_checked("#light") and page.locator(".versions canvas").count() == 8 and page.locator("canvas").count() == 13
    assert width() == 184
    for seed in [3, 17, 1234]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in frames:
            page.click(f'#frames button[value="{frame}"]')
            count, lit = int(page.get_attribute("#match", "data-count")), shots()
            assert count > 0 and all(a != b for a, b in zip(lit[:4], lit[4:])), (seed, frame)
            page.uncheck("#light")
            plain = shots()
            assert all(a != b for a, b in zip(plain[:4], plain[4:])), (seed, frame)
            # The tongues give no light of their own.
            assert [a == b for a, b in zip(lit, plain)] == [False, False, True, True]*2
            assert int(page.get_attribute("#match", "data-count")) == count
            page.check("#light")
    # The pictures of the causes start and end with the two versions themselves.
    pictures = page.evaluate("""()=>[...document.querySelectorAll('#causes canvas')].map(c=>c.toDataURL())""")
    assert pictures[0] == shots()[1] and pictures[4] == shots()[5] and len(set(pictures)) == 5
    page.click('#presets button[value="3"]')
    page.click('#frames button[value="34"]')
    found = causes()
    assert found["colour"] > found["whole"] and found["wholevaried-tongues"] > found["shape"], found
    # Links to one still, also without light and closer up.
    for frame in [12, 18, 21, 24, 27, 34]:
        for extra in ["", "&light=0", "&zoom=2", "&light=0&zoom=4"]:
            page.goto(url+f"?seed=3&frame={frame}{extra}")
            settle()
            before = shots()
            page.reload()
            settle()
            assert where() == ("3", str(frame)) and page.url.endswith(f"?seed=3&frame={frame}{extra}")
            assert page.is_checked("#light") == ("light" not in extra) and shots() == before
            assert page.input_value("#zoom") == (extra[-1] if "zoom" in extra else "1")
            assert width() == (464 if "zoom=4" in extra else 368 if "zoom" in extra else 184)
    page.goto(url)
    settle()
    page.click('#presets button[value="53"]')
    page.focus("#time")
    page.keyboard.press("ArrowRight")
    page.reload()
    settle()
    assert where() == ("53", "13")
    capture(page, "jet-compare")
    whole = shots()
    for scale in ["2", "4"]:
        page.select_option("#zoom", scale)
        assert (shots() == whole) == (scale == "2")
        capture(page, "jet-compare-"+scale)
    page.select_option("#zoom", "1")
    assert shots() == whole
    # 48 frames at 30 fps, then the same 1.6 seconds again.
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[],seen=new Set();
      let last=0;
      document.querySelector('#play').click();
      const watch=now=>{
        const n=time.valueAsNumber;
        if(starts.length===1)seen.add(n);
        if(n<last)starts.push(now);
        last=n;
        starts.length>3?done([(starts[3]-starts[0])/3000,seen.size]):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap[0]-1.6) < .05 and lap[1] >= 47, lap
    page.click("#play")
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    for scale in ["1", "2"]:
        page.select_option("#zoom", scale)
        page.reload()
        settle()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        capture(page, "jet-compare-phone"+scale)
    page.close()
    print("PASS comparison page and still links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    compare_page(browser, base)
    material_page(browser, base, case)
    layer_editor(browser, base, case, target)
    complete_effect(browser, base, case)
    assert not errors, errors
