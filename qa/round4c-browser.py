"""Check the third take in an isolated profile. Never use real responses."""
from browser_tools import chromium, studio_server
from tempfile import TemporaryDirectory
from pathlib import Path
import json

with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as tmp:
    page = browser.new_page(viewport={"width":1280,"height":980}, accept_downloads=True)
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror",lambda exc: errors.append(str(exc)))
    page.goto(base+"/tools/material-research/index.html")
    page.click('a[href="./motion.html?study=4c"]')

    def images():
        return page.eval_on_selector_all("#panels canvas","cs=>cs.map(c=>c.toDataURL())")

    for name in ["fire","ice","smoke"]:
        page.click(f'#modes [value="{name}"]')
        page.wait_for_selector(f'#modes [value="{name}"][aria-pressed=true]')
        captions = page.locator("#panels figcaption").all_inner_texts()
        assert captions[0].startswith("비교 기준 · "+("원본" if name=="fire" else "2차"))
        assert captions[1].startswith("3차") and captions[2].startswith("참고")
        still = images()
        assert len(set(still)) == 3
        page.click("#prev")
        page.click("#next")
        assert images()==still
        page.select_option("#seed",index=1)
        assert all(a!=b for a,b in zip(still,images()))
        page.select_option("#display select","mono")
        page.check("#bright")
        assert len(set(images()))==3
        page.uncheck("#bright")
        page.select_option("#display select","game")
        for width in [320,596,926,1240,1280]:
            page.set_viewport_size({"width":width,"height":980})
            # matchMedia's change event runs at the next rendering opportunity.
            page.wait_for_function("()=>document.querySelector('main').classList.contains('double')===(innerWidth>=1240)")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert page.eval_on_selector_all("#panels canvas","cs=>cs.every(c=>c.clientWidth===c.width*(innerWidth>=1240?2:1) && c.clientWidth<=c.parentElement.clientWidth)")
    page.click("#trial")
    page.wait_for_selector('#start button:enabled')
    assert "4c" in page.url
    page.evaluate("sessionStorage.setItem('pixel-studio/research-round4b@1','prior')")
    page.click("#start button")
    for i in range(9):
        page.set_viewport_size({"width":[320,600,760,1280][i%4],"height":980})
        if i in [0,4]:
            page.reload()
            page.wait_for_selector("#view canvas")
        assert page.inner_text("#count")==f"{i+1} / 9"
        assert page.locator("#view canvas").count()==2
        assert page.is_hidden("#feature")
        assert not page.locator("#quiz").get_by_text("비교 기준",exact=False).count()
        page.check('#choices [value="different"]')
        assert page.is_visible("#feature")
        assert page.inner_text("#feature legend")
        page.check('#preferences [value="left"]')
        page.wait_for_selector('#status:text("응답 가능")')
        assert page.is_disabled("#next")
        page.check('#traits [value="right"]')
        assert page.is_enabled("#next")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if i==0:
            page.check('#choices [value="same"]')
            assert page.is_hidden("#detail")
            assert page.locator("#detail :checked").count()==0
            page.check('#choices [value="different"]')
            page.check('#preferences [value="left"]')
            page.check('#traits [value="right"]')
        page.click("#next")
    page.wait_for_selector("#result")
    assert all(x in page.inner_text("#summary") for x in ["기둥 형태","파쇄 가독성","입체감"])
    page.locator("#summary select").first.select_option("3차 시안 선택")
    assert page.input_value("#ice-style")==""
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.select_option("#ice-style","잘 모르겠어요")
    page.reload()
    page.wait_for_selector("#ice-style")
    assert page.input_value("#ice-style")=="잘 모르겠어요"
    with page.expect_download() as download:
        page.click("#save")
    assert download.value.suggested_filename=="material-review-v5.json"
    path=Path(tmp,"synthetic.json")
    download.value.save_as(path)
    out=json.loads(path.read_text(encoding="utf-8"))
    assert out["take"]==3 and out["stage"]==4 and out["schema"]=="pixel-studio/material-review@5"
    assert out["decisions"]=={"fire":"3차 시안 선택"}
    assert out["iceStyle"]=="잘 모르겠어요"
    assert len(out["results"])==9
    for r in out["results"]:
        assert r["preference"]=="left" and r["trait"]=="right"
        assert r["reference"]==("source" if r["material"]=="fire" else "take2")
    for row in out["summary"]["comparison"].values():
        assert row["base"]==row["change"]==1 and row["same"]=="different"
        assert row["trait"]==dict(base=1,change=1,tie=0,unsure=0)
    with page.expect_navigation():
        page.click("#again")
    assert page.evaluate("sessionStorage.getItem('pixel-studio/research-round4b@1')")=="prior"
    assert not errors,errors
    print("PASS take 3, matched baselines, responsive views, independent preferences, restore and download")
