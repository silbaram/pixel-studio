"""Check the skill preview at the enlarged fireball frame reported by the user."""
from pathlib import Path
import os
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page=browser.new_page(viewport={"width":1536,"height":980},reduced_motion="reduce")
    page.set_default_timeout(10000)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("window.vfxEasy?.stats!=null")
    assert page.evaluate("vfxEasy.document.cues[0].effect")=="pixelfx-fireball"
    scale=page.locator('#inspector [aria-label="배치 배율"]')
    scale.fill("3.494")
    scale.press("Tab")
    if page.get_attribute("#handles","aria-pressed")=="true":
        page.click("#handles")
    page.fill("#seek","0.12")
    page.wait_for_function("""()=>{
      const r=vfxEasy.stats?.regions?.[0];
      return r?.scaleX===3.494 && Math.abs(r.x-272.667)<.01;
    }""")
    canvas=page.locator("#easy-canvas")
    if folder:=os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True,exist_ok=True)
        canvas.screenshot(path=Path(folder)/"fireball.png")
    # Native half-height 28 used to produce flat cuts at rows 162 and 357.
    # Check the actual composited pixels just outside those two rows.
    values=canvas.evaluate("""c=>{
      const ctx=c.getContext('2d');
      return [100,155,162,357,365,420].map(y=>ctx.getImageData(266,y,1,1).data[0]);
    }""")
    assert values[0]==values[-1]==16,values
    assert values[2]>=values[1]>16 and values[3]>=values[4]>16,values
    print("PASS fireball glow extends beyond both old edges at 349.4%, 0.12s",values)
