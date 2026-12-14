"""Run after npm run review:fire. Inspect generated offline proof and example files."""
from pathlib import Path
from browser_tools import chromium, studio_server

out=Path("artifacts/material-quality/fire").resolve()
with chromium() as browser:
    p=browser.new_page(viewport={"width":1200,"height":880},offline=True)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto((out/"index.html").as_uri())
    assert p.locator("article").count()==30
    assert p.locator(".gallery figure").count()==235
    p.wait_for_function("Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)")
    assert p.locator("img:visible").count()==295
    p.screenshot(path=out/"compare.png")
    p.click('a[href="#blast"]')
    p.screenshot(path=out/"blast.png")
    p.click("#background")
    assert p.locator("body.light").count()==1
    assert p.locator("img:visible").count()==295
    p.click('a[href="#others"]')
    p.screenshot(path=out/"inventory.png")
    p.set_viewport_size({"width":360,"height":740})
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    p.close()
    with studio_server() as base:
        p=browser.new_page(viewport={"width":1400,"height":900})
        p.on("dialog",lambda d:d.accept())
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.goto(base+"/pages/easy.html")
        p.wait_for_function("!!window.vfxEasy")
        for name in ("fire-original","fire-enhanced"):
            p.set_input_files("#document-file",out/(name+".guided.json"))
            p.wait_for_function("(id)=>vfxEasy.document.id===id",arg=name)
            assert p.evaluate("vfxEasy.document.cues.length")==16
            assert p.evaluate("vfxEasy.document.cues.filter(c=>c.options.quality).length")==15
            p.wait_for_function("vfxEasy.stats?.colorPixels>0")
        assert not errors,errors
        print("PASS offline 30 paired comparisons, 235 original layers, dark / light, mobile and both editable examples")
