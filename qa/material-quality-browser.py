"""Run after npm run audit:quality. The standalone report must also work offline."""
from pathlib import Path
from browser_tools import chromium

root = Path(__file__).resolve().parents[1] / "artifacts" / "material-quality"
errors = []
with chromium() as browser:
    p = browser.new_page(viewport={"width":1366,"height":820},locale="ko-KR",offline=True)
    p.set_default_timeout(12000)
    p.on("pageerror",lambda error:errors.append(str(error)))
    p.goto((root/"index.html").as_uri())
    p.wait_for_selector("#list button[data-id]")
    def pixels():
        p.wait_for_function("""()=>[...document.querySelectorAll('canvas')].every(c=>
          c.getContext('2d').getImageData(0,0,1,1).data[3]===255)""")
        return p.evaluate("[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())")
    assert "1,890" in p.inner_text("#count")
    assert "불꽃 본체" in p.inner_text("#name") and "1 / 9" in p.inner_text("#hint")
    p.select_option("#scope","pilot")
    assert p.locator("#list [data-id]").count()==30
    p.locator('[data-id="fire/fireball#body"]').click()
    full,solo=pixels()
    assert full!=solo
    p.screenshot(path=root/"fireball.png",full_page=True)
    p.click("#mute")
    full2,muted=pixels()
    assert full2==full and muted not in (full,solo)
    p.click("#bright")
    assert pixels()[0]!=full
    p.click("#next")
    previous=p.inner_text("#position")
    p.click("#prev")
    assert previous!=p.inner_text("#position")
    p.locator('[data-id="explosions/big-explosion#flashes"]').click()
    assert "6 / 9" in p.inner_text("#hint")
    p.click("#dark")
    pixels()
    p.screenshot(path=root/"explosion.png",full_page=True)
    p.click("#reset")
    p.select_option("#signal","seam")
    p.fill("#search","spark-arc")
    p.wait_for_selector('[data-id="lightning/spark-arc#glow"]')
    assert p.is_disabled("#mute")
    pixels()
    p.fill("#search","no such material")
    assert p.is_visible("#empty")
    p.click("#reset")
    p.click("#more")
    assert p.locator("#list [data-id]").count()==100
    p.fill("#search","big-explosion#plume")
    assert "화염구" in p.inner_text("#name")
    pixels()
    for width in (320,360,390,768,1280):
        p.set_viewport_size({"width":width,"height":820})
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        if width==390: p.screenshot(path=root/"mobile.png",full_page=True)
    assert not errors,errors
    print("PASS offline catalog, pilot comparisons, background, samples, filters, pagination and responsive layout")
