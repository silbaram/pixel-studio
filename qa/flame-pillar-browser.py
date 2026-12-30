"""Flame pillar: compare both versions, open still links, choose it in every place, save, reopen and export, with the original of an old save beside it."""
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_masses_checks import capture, complete_effect, errors, layer_editor, material_page, open_page

case = dict(name="flame-pillar", edition="slim-core", label="좁은 흰 심", editions=[("slim-core", "좁은 흰 심")], defaults=("slim-core", "slim-core-soot-dust-torn"),
            parts=["fire/flame-pillar#column"], search="flame pillar", effect="pixelfx-fire-flame-pillar")


def compare_page(browser, base):
    page = open_page(browser, 900, 1000)
    url = base+"/tools/flame-pillar/index.html"
    settle = lambda: page.wait_for_selector("#match[data-count]")
    where = lambda: (page.input_value("#seed"), page.input_value("#time"))
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())")
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#time", "#zoom", "#speed")] == ["5", "43", "1", "1"]
    assert page.is_checked("#light") and page.locator("canvas").count() == 8
    assert page.locator("canvas").first.bounding_box()["width"] == 184
    for seed in [5, 17, 1234]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in [17, 19, 31, 43, 59, 71]:
            page.click(f'#frames button[value="{frame}"]')
            same, count = frame == 17, int(page.get_attribute("#match", "data-count"))
            # Four pictures of the original, then the same four of the new version.
            lit = shots()
            assert all((a == b) == same for a, b in zip(lit[:4], lit[4:])), (seed, frame)
            assert (count == 0) == same, (seed, frame, count)
            page.uncheck("#light")
            plain = shots()
            # The white band is in the colours, so it also differs without light.
            assert all((a == b) == same for a, b in zip(plain[:4], plain[4:])), (seed, frame)
            assert all(a != b for a, b in zip(lit, plain))
            assert int(page.get_attribute("#match", "data-count")) == count
            page.check("#light")
    # Links to one still, also without light and closer up.
    for frame in [17, 19, 31, 43, 59, 71]:
        for extra in ["", "&light=0", "&light=0&zoom=4"]:
            page.goto(url+f"?seed=5&frame={frame}{extra}")
            settle()
            before = shots()
            page.reload()
            settle()
            assert where() == ("5", str(frame)) and page.url.endswith(f"?seed=5&frame={frame}{extra}")
            assert page.is_checked("#light") == (not extra) and shots() == before
            assert page.input_value("#zoom") == ("4" if "zoom" in extra else "1")
    page.goto(url)
    settle()
    page.click('#presets button[value="53"]')
    page.focus("#time")
    page.keyboard.press("ArrowRight")
    page.reload()
    settle()
    assert where() == ("53", "44")
    capture(page, "pillar-compare")
    whole = shots()
    for scale in ["2", "4"]:
        page.select_option("#zoom", scale)
        assert page.locator("canvas").first.bounding_box()["width"] == 184 and shots() != whole
        page.uncheck("#light")
        capture(page, "pillar-compare-"+scale)
        page.check("#light")
    page.select_option("#zoom", "1")
    assert shots() == whole
    # 60 frames at 30 fps, then the same 2 seconds again.
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[],seen=new Set();
      let last=0;
      document.querySelector('#play').click();
      const watch=now=>{
        const n=time.valueAsNumber;
        if(starts.length===1)seen.add(n);
        if(n<last)starts.push(now);
        last=n;
        starts.length>2?done([(starts[2]-starts[0])/2000,seen.size]):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap[0]-2) < .06 and lap[1] >= 59, lap
    page.click("#play")
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    settle()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "pillar-compare-phone")
    page.close()
    print("PASS comparison page and still links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    compare_page(browser, base)
    material_page(browser, base, case)
    layer_editor(browser, base, case, target)
    complete_effect(browser, base, case)
    assert not errors, errors
