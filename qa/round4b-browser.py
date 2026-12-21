"""Second material review. All responses are synthetic and local to this context."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as tmp:
    page = browser.new_page(viewport={"width": 1280, "height": 1024}, accept_downloads=True)
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    root = base + "/tools/material-research/"
    page.goto(root + "motion.html?study=4b")
    page.wait_for_selector("#marks button")

    def images():
        return page.eval_on_selector_all("#panels canvas", "cs=>cs.map(c=>c.toDataURL())")

    for mode in ["fire", "ice", "smoke"]:
        page.click('#modes [value="' + mode + '"]')
        page.wait_for_selector('#modes [value="' + mode + '"][aria-pressed=true]')
        still = images()
        assert "2차" in page.inner_text("figure:nth-child(2) figcaption")
        assert "1차" in page.inner_text("figure:nth-child(3) figcaption")
        assert len(set(still)) == 3
        assert page.eval_on_selector_all("#panels canvas", "cs=>cs.every(c=>c.clientWidth===2*c.width)")
        page.click("#zoom")
        assert page.eval_on_selector_all("#panels canvas", "cs=>cs.every(c=>c.clientWidth===c.width)")
        page.click("#zoom")
        page.click("#prev")
        page.click("#next")
        assert images() == still
        page.select_option("#seed", index=1)
        assert all(a != b for a,b in zip(still,images()))
        page.select_option("#display select", "mono")
        page.check("#bright")
        assert len(set(images())) == 3
        page.select_option("#display select", "game")
        page.uncheck("#bright")
        page.click("#play")
        page.wait_for_function('n=>document.querySelector("#time").value!==n', arg=page.input_value("#time"))
        page.click("#play")
        for width in [320, 596, 926, 1240, 1280]:
            page.set_viewport_size({"width":width, "height":1024})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
            assert page.eval_on_selector_all("canvas","cs=>cs.every(c=>c.clientWidth>=c.width && c.clientWidth<=c.parentElement.clientWidth)")
    page.click("#trial")
    page.wait_for_selector('#start [data-mode="compare"]:enabled')
    assert page.locator("#start button").count()==1
    page.evaluate("sessionStorage.setItem('pixel-studio/research-round4@1','old-tab')")
    page.click("#start button")
    for i in range(9):
        if i in [0, 5]:
            before = page.evaluate("sessionStorage.getItem('pixel-studio/research-round4b@1')")
            page.reload()
            page.wait_for_selector("#view canvas")
            assert before == page.evaluate("sessionStorage.getItem('pixel-studio/research-round4b@1')")
        assert page.inner_text("#count") == f"{i+1} / 9"
        page.set_viewport_size({"width": [320, 406, 650, 1230][i%4], "height": 940})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.eval_on_selector_all("#view canvas","cs=>cs.length===2 && cs.every(c=>c.clientWidth===c.width)")
        assert "결정 파쇄" not in page.inner_text("body")
        page.check('[value="different"]')
        assert page.is_disabled("#next")
        page.check('[value="left"]')
        page.fill("#note","synthetic")
        page.click("#next")
    page.wait_for_selector("#result")
    assert "멈춤" not in page.inner_text("#summary")
    assert page.locator("#summary select").count()==3
    page.locator("#summary select").last.select_option("일부 보완")
    page.reload()
    with page.expect_download() as downloaded:
        page.click("#save")
    assert downloaded.value.suggested_filename == "material-review-v4.json"
    path = Path(tmp,"synthetic.json")
    downloaded.value.save_as(path)
    out = json.loads(path.read_text(encoding="utf8"))
    assert out["take"]==2 and out["schema"]=="pixel-studio/material-review@4"
    assert len(out["results"])==9 and out["decisions"]=={"smoke":"일부 보완"}
    assert all(r["note"]=="synthetic" and r["take"]==2 for r in out["results"])
    for row in out["summary"]["comparison"].values():
        assert row["base"]==row["change"]==1 and row["same"]=="different" and "hold" not in row
    with page.expect_navigation():
        page.click("#again")
    assert page.evaluate("sessionStorage.getItem('pixel-studio/research-round4@1')")=="old-tab"
    assert not errors, errors
    print("PASS three synced versions, 1x/2x, 320–1280px, 9 blind pairs, reload, download, session isolation")
