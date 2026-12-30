"""Frost nova: compare both versions, open still links, choose it in every place, save, reopen and export, with the original of an old save beside it."""
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from smoke_masses_checks import capture, complete_effect, errors, layer_editor, material_page, open_page

case = dict(name="frost-nova", edition="narrow-glow", label="좁은 발광", editions=[("narrow-glow", "좁은 발광")], defaults=("narrow-glow", "narrow-glow-frost"),
            parts=["ice/frost-nova#snowflake"], search="frost nova", effect="pixelfx-ice-frost-nova")


def compare_page(browser, base):
    page = open_page(browser, 1280, 1000)
    url = base+"/tools/frost-nova/index.html"
    settle = lambda: page.wait_for_selector("#match[data-count]")
    where = lambda: (page.input_value("#seed"), page.input_value("#time"))
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())")
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#zoom", "#speed")] == ["4", "1", "1"] and page.is_checked("#light")
    assert page.locator("canvas").count() == 8 and page.locator("canvas").first.bounding_box()["width"] == 288
    for seed in [4, 17, 1234]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in [3, 6, 9, 10, 11, 12, 13, 15]:
            page.click(f'#frames button[value="{frame}"]')
            same, count = frame > 12, int(page.get_attribute("#match", "data-count"))
            images = shots()
            # Four pictures of the original, then the same four of the new version.
            assert all((a == b) == same for a, b in zip(images[:4], images[4:])), (seed, frame)
            assert (count == 0) == same, (seed, frame, count)
            # Only the light differs, and the count says so either way.
            page.uncheck("#light")
            images = shots()
            assert images[:4] == images[4:] and int(page.get_attribute("#match", "data-count")) == count
            page.check("#light")
    for frame in [3, 6, 9, 10, 11, 12, 13]:
        page.goto(url+f"?seed=4&frame={frame}")
        settle()
        page.reload()
        settle()
        assert where() == ("4", str(frame)) and page.url.endswith(f"?seed=4&frame={frame}")
    page.click('#presets button[value="53"]')
    page.focus("#time")
    page.keyboard.press("ArrowLeft")
    page.reload()
    settle()
    assert where() == ("53", "12")
    plain = shots()
    for scale in ["2", "4"]:
        page.select_option("#zoom", scale)
        assert page.locator("canvas").first.bounding_box()["width"] == 288 and shots() != plain
    capture(page, "frost-compare")
    page.select_option("#zoom", "1")
    assert shots() == plain
    # 45 frames at 30 fps, then the same 1.5 seconds again.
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
    assert abs(lap[0]-1.5) < .06 and lap[1] >= 44, lap
    page.click("#play")
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    settle()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "frost-compare-phone")
    page.close()
    print("PASS comparison page and still links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    compare_page(browser, base)
    material_page(browser, base, case)
    layer_editor(browser, base, case, target)
    complete_effect(browser, base, case)
    assert not errors, errors
