"""Check the public study viewer against the two 5-4 maker stimuli."""
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1250, "height": 860}, reduced_motion="reduce")
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(base + "/tools/material-research/combinations/compare.html")
    page.click('a[href="./fire.html"]')
    page.wait_for_selector('#versions [value="tips"][aria-pressed=true]')

    def click(group, value):
        page.click(f'#{group} [value="{value}"]')
        if group != "bars":
            page.wait_for_selector(f'#{group} [value="{value}"][aria-pressed=true]')

    def image(selector):
        return page.locator(selector).evaluate("c=>c.toDataURL()")

    def baseline_digest():
        return page.evaluate("""async () => {
          const time=document.querySelector('#time'),canvas=document.querySelector('#base');
          const ctx=canvas.getContext('2d'),size=176*144*4;
          const out=new Uint8Array((Number(time.max)+1)*size);
          for(let n=0;n<=Number(time.max);n++){
            time.value=n;
            time.dispatchEvent(new Event('input'));
            out.set(ctx.getImageData(0,0,176,144).data,n*size);
          }
          const hash=await crypto.subtle.digest('SHA-256',out);
          return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
        }""")

    assert [page.input_value("#" + k) for k in ["seed", "display", "zoom"]] == ["53", "mono", "1"]
    assert baseline_digest() == "b3247a124381c2ae2f13f6903bb32fd0a908acc372181472a8ec3cce8c7ffbc0"
    click("bars", 2)
    fixed = image("#base")
    for key, count in [("round", 48), ("bare", 89), ("tips", 280)]:
        click("versions", key)
        assert image("#base") == fixed != image("#variant")
        assert page.input_value("#time") == "2"
        assert page.inner_text("#count").startswith(str(count))
    assert page.evaluate("location.hash") == "#orb-tips"
    click("marks", 2)
    assert page.locator("#bars button").count() == 18
    click("bars", 20)
    assert image("#base") == fixed

    click("shapes", "burst")
    page.wait_for_selector('#versions [value="embers"][aria-pressed=true]')
    assert page.input_value("#time") == "4"
    click("bars", 9)
    previous, revised = image("#base"), image("#variant")
    assert previous != revised
    page.check("#particles")
    isolated = image("#base"), image("#variant")
    assert isolated[0] != previous and isolated[1] != revised
    assert page.input_value("#time") == "9"
    click("bars", 33)
    assert image("#base") == image("#variant")
    click("bars", 9)
    assert isolated == (image("#base"), image("#variant"))
    click("versions", "heat")
    assert page.is_hidden("#particles") and image("#variant") == previous
    click("versions", "embers")
    assert not page.is_checked("#particles")
    assert (image("#base"), image("#variant")) == (previous, revised)
    click("versions", "heat")
    assert baseline_digest() == "15b6b6da3c7c734b94699ccb26e946ab8135be1c3fe9ae61653731e883ca6f0b"
    for key, last in [("rays", 23), ("dots", 21), ("thin", 33), ("heat", 15)]:
        click("versions", key)
        click("bars", last)
        assert image("#base") != image("#variant")
        if last < 33:
            page.click("#next")
            assert image("#base") == image("#variant")
    click("marks", 2)
    assert page.locator("#bars button").count() == 8
    assert page.input_value("#time") == "8"
    page.click("#prev")
    assert page.input_value("#time") == "15"
    page.click("#next")
    assert page.input_value("#time") == "8"
    page.uncheck("#loop")
    page.select_option("#speed", ".5")
    page.click("#play")
    page.wait_for_function("document.querySelector('#play').textContent.includes('재생')")
    assert page.input_value("#time") == "15"
    click("bars", 9)
    grayscale = image("#variant")
    page.select_option("#zoom", "2")
    assert page.locator("#variant").bounding_box()["width"] == 352
    assert image("#variant") == grayscale
    page.select_option("#display", "unlit")
    assert image("#variant") != grayscale
    for seed in ["5", "79"]:
        page.select_option("#seed", seed)
        assert page.input_value("#time") == "9"
        assert image("#variant") != image("#base")
    page.select_option("#display", "color")
    page.set_viewport_size({"width": 390, "height": 840})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.locator("#variant").bounding_box()["y"] > page.locator("#base").bounding_box()["y"]
    page.goto(base + "/tools/material-research/combinations/fire.html#burst-thin")
    page.wait_for_selector('#versions [value="thin"][aria-pressed=true]')
    page.reload()
    page.wait_for_selector('#versions [value="thin"][aria-pressed=true]')
    page.goto(base + "/tools/material-research/combinations/fire.html#structure")
    page.wait_for_selector('#versions [value="style"][aria-pressed=true]')
    # Reload the direct link. In-page switches preserve the current display.
    page.reload()
    page.wait_for_selector('#versions [value="style"][aria-pressed=true]')
    assert [page.input_value("#" + k) for k in ["display", "zoom", "time"]] == ["unlit", "2", "7"]
    assert page.is_visible("#layer") and page.is_hidden("#particles")
    assert page.inner_text("#count").startswith("1,015")
    assert page.inner_text("#before") == "이전 작화" and page.inner_text("#caption") == "이전 A 시안"
    detailed = image("#variant")
    assert image("#base") != detailed
    for layer in ["fire", "smoke", "particles", "flash"]:
        page.select_option("#layer", layer)
        assert (image("#base") != image("#variant")) == (layer == "fire")
    page.select_option("#layer", "all")
    click("versions", "body")
    assert image("#variant") == detailed
    page.select_option("#display", "mono")
    page.select_option("#zoom", "1")
    assert page.inner_text("#count").startswith("1,409")
    click("versions", "style")
    assert page.input_value("#display") == "mono" and page.input_value("#zoom") == "1"
    click("versions", "body")
    old, flame = image("#base"), image("#variant")
    click("versions", "edge")
    assert image("#variant") == flame and image("#base") != flame
    click("versions", "timing")
    assert image("#base") == flame and image("#variant") != flame
    click("bars", 9)
    for layer in ["fire", "particles", "flash"]:
        page.select_option("#layer", layer)
        assert page.input_value("#time") == "9"
        assert image("#base") == image("#variant")
    page.select_option("#layer", "smoke")
    blank = image("#variant")
    assert blank != image("#base")
    page.click("#next")
    assert image("#variant") != blank
    click("bars", 14)
    assert image("#base") == image("#variant")
    click("versions", "body")
    page.select_option("#layer", "fire")
    click("bars", 7)
    assert page.is_visible("#layerHint")
    assert image("#base") == blank != image("#variant")
    page.select_option("#layer", "all")
    assert (image("#base"), image("#variant")) == (old, flame)
    for index, first, last in [(1, 0, 4), (2, 5, 9), (3, 10, 19), (4, 20, 33), (0, 0, 33)]:
        click("marks", index)
        assert page.input_value("#time") == str(first)
        assert page.locator("#bars button").count() == last - first + 1
        page.click("#prev")
        assert page.input_value("#time") == str(last)
    page.uncheck("#loop")
    page.click("#play")
    page.wait_for_function("document.querySelector('#play').textContent.includes('재생')")
    assert page.input_value("#time") == "33"
    assert image("#variant") == image("#base")
    click("bars", 7)
    page.select_option("#display", "unlit")
    page.select_option("#zoom", "2")
    for width in [320, 390, 820, 1280]:
        page.set_viewport_size({"width": width, "height": 840})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    click("shapes", "orb")
    assert page.is_hidden("#layer")
    assert not errors, errors
    print("Fire study · original clips, eight probes, four structure pairs, layer controls, playback and layout passed")
