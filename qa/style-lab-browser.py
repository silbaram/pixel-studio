"""Play and scrub all four comparisons in the same Studio worker as the editor."""
import os
from pathlib import Path

from browser_tools import chromium, studio_server

out = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT") or "artifacts/style-lab")
out.mkdir(parents=True, exist_ok=True)
errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1180, "height": 960}, device_scale_factor=1,
                            reduced_motion="reduce")
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.goto(base + "/docs/archive/design-system/targets.html#overview")
    page.locator('footer a[href*="style-lab"]').click()
    page.wait_for_selector("#matrix[aria-busy=false]")
    assert not errors, errors
    assert page.locator("canvas").count() == 8
    assert page.locator("#play").inner_text() == "재생"
    assert page.locator("output").inner_text() == "1 / 36"

    def images():
        return page.locator("canvas").evaluate_all("""items=>items.map(c=>{
          const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          const pixels=new Uint32Array(d.buffer);
          if(new Set(pixels).size<4)throw Error('Missing image');
          for(let i=0;i<pixels.length;i++){
            const x=i%c.width,y=Math.floor(i/c.width);
            if((!x||!y||x===c.width-1||y===c.height-1)&&pixels[i]!==pixels[0])throw Error('Clipping');
          }
          return c.toDataURL();
        })""")

    first = images()
    page.click("#prev")
    assert page.locator("output").inner_text() == "36 / 36"
    page.click("#next")
    assert images() == first
    page.locator("#time").fill("18")
    assert page.locator("output").inner_text() == "19 / 36"
    original = images()
    assert original != first
    page.screenshot(path=out / "style-comparison.png", full_page=True)
    for mode in ["palette", "paint", "retro"]:
        page.click(f'button[data-mode="{mode}"]')
        page.wait_for_selector(f'button[data-mode="{mode}"][aria-pressed=true]:enabled')
        assert page.locator("output").inner_text() == "19 / 36"
        now = images()
        assert now[::2] == original[::2]
        if mode == "retro":
            assert now == original
        else:
            assert all(x != y for x, y in zip(now[1::2], original[1::2]))
        page.locator("#bright").check()
        assert all(x != y for x, y in zip(now, images()))
        page.locator("#bright").uncheck()
    page.locator("#unlit").check()
    assert [i for i, (x, y) in enumerate(zip(original, images())) if x != y] == [0, 2]
    page.locator("#mono").check()
    assert page.locator("canvas").evaluate_all("""items=>items.every(c=>{
        const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        return d.every((v,i)=>i%4===3||v===d[i-i%4]);
    })""")
    assert len(set(images())) == 8
    page.locator("#matrix").screenshot(path=out / "shapes.png")
    page.locator("#mono").uncheck()
    page.locator("#unlit").uncheck()
    assert images() == original
    page.click("#play")
    page.wait_for_function("document.querySelector('#time').value!=='18'")
    page.click("#play")
    assert page.locator("#play").inner_text() == "재생"
    page.locator("#time").fill("18")
    assert images() == original
    for zoom in (1, 2, 3):
        page.click(f'[data-zoom="{zoom}"]')
        assert all(c.bounding_box()["width"] == 128*zoom for c in page.locator("canvas").all())
    page.locator("#bright").check()
    page.locator("#matrix").screenshot(path=out / "light.png")
    for width in (1024, 800, 705, 640, 375, 320):
        page.set_viewport_size({"width": width, "height": 850})
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
        sizes = page.locator("canvas").evaluate_all("cs=>cs.map(c=>[c.clientWidth,c.parentNode.clientWidth])")
        assert all(w <= available and w % 128 == 0 for w, available in sizes), (width, sizes)
        if width == 375:
            page.screenshot(path=out / "style-mobile.png", full_page=True)
    assert not errors, errors
    print("PASS style lab, 8 clips, intermediate modes, light, grayscale, scrubbing and 320-1180px layout")
