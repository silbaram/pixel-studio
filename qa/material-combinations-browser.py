"""Exercise only the research page, using a fresh Chromium context."""
import json
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from pathlib import Path
from browser_tools import studio_server, chromium

with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as tmp:
    page = browser.new_page(viewport={"width": 1280, "height": 920}, reduced_motion="reduce",
                            accept_downloads=True)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(base + "/tools/material-research/index.html")
    page.click('a[href="./combinations/index.html"]')
    page.wait_for_selector(".tile")
    assert page.locator(".tile").count() == 12
    assert page.locator(".tile[aria-pressed=true]").count() == 3
    assert page.locator("#stage").evaluate("c=>c.clientWidth===480 && c.clientHeight===216")
    assert page.inner_text("#play").endswith("재생")

    def still():
        return page.locator("#stage").evaluate("c=>c.toDataURL()")

    def mark(n):
        page.click(f'#marks [value="{n}"]')
        assert page.input_value("#time") == str(n)

    def layout():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.eval_on_selector_all(".tile", "bs=>bs.every(b=>b.clientWidth>=b.firstChild.clientWidth && b.clientHeight>=b.firstChild.clientHeight-1)")

    page.click('.row[data-material=fire]')
    page.click('.tile[data-shape=trail][data-material=ice]')
    page.click('.tile[data-shape=burst][data-material=smoke]')
    assert page.inner_text("#name") == "불 구체 → 얼음 잔상 → 연기 폭발"
    assert page.inner_text("#events") == "명중 1회"
    for mode, stop, hit in [("near",5,True), ("normal",36,True), ("far",66,True),
                            ("bend",42,True), ("miss",36,False), ("cancel",24,False)]:
        page.select_option("#scenario",mode)
        mark(stop)
        assert page.inner_text("#events") == ("명중 1회" if hit else "명중 0회")
        if hit:
            assert page.inner_text("#phase").startswith("명중")
        else:
            assert not page.get_by_role("button",name="폭발",exact=True).count()
        frozen = still()
        page.click("#prev")
        assert page.inner_text("#events") == "명중 0회" and still()!=frozen
        page.click("#next")
        assert still()==frozen
    page.select_option("#scenario","bend")
    mark(16)
    normal = still()
    page.check("#guide")
    assert normal!=still()
    page.uncheck("#guide")
    page.check("#bright")
    assert normal!=still()
    page.uncheck("#bright")
    page.select_option("#display","mono")
    assert normal!=still()
    page.select_option("#display","color")
    assert normal==still()
    page.select_option("#seed","79")
    assert page.input_value("#time") == "16" and normal!=still()
    page.click("#solo")
    assert page.is_hidden("#scenario") and page.is_visible("#save")
    unique = set()
    for material in ["fire","electric","ice","smoke"]:
        for shape in ["orb","trail","burst"]:
            page.click(f'.tile[data-material="{material}"][data-shape="{shape}"]')
            assert page.inner_text("#events") == "사건 없음"
            assert page.locator(".tile[aria-pressed=true]").count()==1
            page.get_by_role("button",name="대표 장면").click()
            unique.add(still())
            with page.expect_download() as save:
                page.click("#save")
            archive=save.value
            assert archive.suggested_filename==f"{material}-{shape}-79.zip"
            path=Path(tmp)/archive.suggested_filename
            archive.save_as(path)
            with ZipFile(path) as z:
                assert z.testzip() is None
                assert set(z.namelist())=={"sample.json","color.png","light.png"}
                meta=json.loads(z.read("sample.json"))
                assert meta["shape"]==shape and meta["material"]==material
                assert meta["seed"]==79 and meta["events"]==[]
                assert meta["frames"]==int(page.get_attribute("#time","max"))+1
    assert len(unique)==12
    for width in [320,390,600,980,981,1100,1280]:
        page.set_viewport_size({"width":width,"height":920})
        layout()
    page.click("#batch")
    assert page.input_value("#scenario")=="bend"
    page.select_option("#speed",".5")
    page.click("#play")
    page.wait_for_function("n=>document.querySelector('#time').value!==n",arg=page.input_value("#time"))
    page.click("#play")
    for width in [320,375,512,991,1280]:
        page.set_viewport_size({"width":width,"height":920})
        layout()
    assert not errors,errors
    print("PASS 12 individual renders and ZIPs, 6 paths, event marks, mixed materials, filters, playback, widths 320–1280")
