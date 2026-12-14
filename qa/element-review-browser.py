"""Run after npm run review:elements. Open every sample in the skill editor."""
from pathlib import Path
from browser_tools import chromium, studio_server

out=Path("artifacts/material-quality/elements").resolve()
errors=[]
with chromium() as browser:
    p=browser.new_page(viewport={"width":1200,"height":900},offline=True)
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto((out/"index.html").as_uri())
    p.wait_for_function("document.images.length===32 && Array.from(document.images).every(i=>i.naturalWidth>0)")
    assert p.locator("img:visible").count()==4
    p.screenshot(path=out/"compare.png",full_page=True)
    for label,value in (("시드","73"),("배경","bright"),("크기","2")):
        p.get_by_label(label,exact=True).select_option(value)
    assert p.locator('img[data-key="73-bright-2"]:visible').count()==4
    p.screenshot(path=out/"half.png",full_page=True)
    p.set_viewport_size({"width":360,"height":800})
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    p.close()
    with studio_server() as base:
        p=browser.new_page(viewport={"width":1400,"height":900})
        p.set_default_timeout(12000)
        p.on("dialog",lambda d:d.accept())
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.goto(base+"/pages/easy.html")
        p.wait_for_function("!!window.vfxEasy")
        for name,total,graded in (("lightning",16,6),("ice",12,6),("water",7,5),("wind",8,5)):
            for original in (True,False):
                id="element-"+name+("-original" if original else "")
                p.set_input_files("#document-file",out/(id+".guided.json"))
                p.wait_for_function("(id)=>vfxEasy.document.id===id",arg=id)
                assert p.evaluate("vfxEasy.document.cues.length")==total
                assert p.evaluate("vfxEasy.document.cues.filter(c=>c.options.quality).length")==graded
                p.wait_for_function("vfxEasy.stats?.colorPixels>0")
    assert not errors,errors
    print("PASS offline sheets, mobile layout, original/enhanced skill imports for four elements")
