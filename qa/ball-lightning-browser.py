"""Ball lightning: compare both versions, choose it in every place, save, reopen and export, with the original of an old save beside it."""
from tempfile import TemporaryDirectory
from urllib.parse import quote
from browser_tools import chromium, studio_server
from old_saves import OLD, open_old_bundle, open_work, versions, without_version
from smoke_masses_checks import capture, complete_effect, doc, errors, layer_editor, open_page, ready, version

bolt, edition, label = "lightning/ball-lightning#stroke", "held-path", "경로 유지"
case = dict(name="ball-lightning", edition=edition, label=label, editions=[(edition, label)], defaults=(edition, edition),
            parts=[bolt], search="ball lightning", effect="pixelfx-ball-lightning")


def compare_page(browser, base):
    page = open_page(browser, 1220, 1000)
    page.goto(base+"/tools/ball-lightning/index.html")
    page.wait_for_selector("#match[data-count]")
    assert [page.input_value(s) for s in ("#seed", "#zoom", "#speed")] == ["9", "1", "1"] and page.is_checked("#light")
    assert page.locator("canvas").count() == 8 and page.locator("canvas").first.bounding_box()["width"] == 136
    shots = "()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())"
    for seed in [9, 5, 17, 53]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in range(61, 67):
            page.click(f'#frames button[value="{frame}"]')
            images = page.evaluate(shots)
            count = int(page.get_attribute("#match", "data-count"))
            same = frame in (61, 62, 66)
            # Four pictures of the original, then the same four of the new version.
            assert all((a == b) == same for a, b in zip(images[:4], images[4:])), (seed, frame)
            assert (count == 0) == same, (seed, frame, count)
    page.goto(base+"/tools/ball-lightning/index.html?seed=9&frame=64")
    page.wait_for_selector("#match[data-count]")
    assert page.input_value("#time") == "64"
    page.select_option("#zoom", "2")
    capture(page, "ball-compare")
    lit = page.evaluate(shots)
    page.uncheck("#light")
    assert all(a != b for a, b in zip(lit, page.evaluate(shots)))
    capture(page, "ball-compare-no-light")
    page.check("#light")
    page.select_option("#zoom", "1")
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
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "ball-compare-phone")
    page.close()
    print("PASS comparison page, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def material_page(browser, base):
    """The preview opens on the first frame of the strike, which both versions share, so they are held against each other on the next one too. The original comes from a bundle that was saved without a version."""
    page = open_page(browser)
    page.goto(base+"/pages/materials.html?part="+quote(bolt, safe=""))
    choice, row, alone = (page.locator(s) for s in ("#single-variants "+version, ".layer "+version, ".layer .pick"))
    choice.wait_for()

    def strike():
        """The first two frames of the strike. The preview is back on the first one afterwards."""
        shots = []
        for button in ["#next", "#prev"]:
            shots.append(page.evaluate("document.querySelector('#canvas').toDataURL()"))
            page.click(button)
        assert page.evaluate("document.querySelector('#canvas').toDataURL()") == shots[0]
        return shots

    assert choice.input_value() == edition and versions(choice) == [label]
    held = strike()
    page.click("#next")
    capture(page, "ball-materials")
    page.click("#add")
    assert row.input_value() == edition and versions(row) == [label] and label in alone.locator("small").inner_text()
    page.fill("#name", "번개 버전 시험")
    page.click("#save")
    page.reload()
    row.wait_for()
    assert row.input_value() == edition
    open_old_bundle(page, bolt)
    plain = strike()
    assert versions(choice) == versions(row) == [OLD, label] and plain[0] == held[0] and plain[1] != held[1]
    # A choice shows the whole bundle again. The layer alone is one press away.
    choice.select_option(edition)
    alone.click()
    assert versions(choice) == versions(row) == [label] and strike() == held
    page.click("#undo")
    alone.click()
    assert versions(choice) == versions(row) == [OLD, label] and strike() == plain
    row.select_option(edition)
    assert row.input_value() == edition and versions(row) == [label]
    page.click("#undo")
    assert row.input_value() == "" and versions(row) == [OLD, label]
    # Any other material has no version to choose.
    page.goto(base+"/pages/materials.html?part="+quote("lightning/ball-lightning#crackle", safe=""))
    page.wait_for_selector("#grid .card")
    assert page.locator("#single-variants "+version).count() == 0
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS material page, saved bundle, a bundle from before with the original, undo")


def replaced(browser, base):
    """The material of the library, with its version, takes the place of a layer that was saved without one."""
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1&material="+quote(bolt, safe=""))
    page.wait_for_function("!!window.vfxEasy")
    page.click(f'#material-results button[data-id="{bolt}"]')
    page.click("#sample-add")
    ready(page)
    old, choice = without_version(doc(page)), page.locator("#inspector "+version)
    open_work(page, old)
    ready(page)
    assert versions(choice) == [OLD, label]
    page.click(f'#material-results button[data-id="{bolt}"]')
    page.select_option("#sample-variants "+version, edition)
    page.click("#sample-replace")
    ready(page)
    assert doc(page)["cues"][0]["options"]["edition"] == choice.input_value() == edition and versions(choice) == [label]
    page.click("#undo")
    assert doc(page) == old and versions(choice) == [OLD, label]
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS replacing a layer of an old save, undo")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    compare_page(browser, base)
    material_page(browser, base)
    layer_editor(browser, base, case, target)
    replaced(browser, base)
    complete_effect(browser, base, case)
    assert not errors, errors
