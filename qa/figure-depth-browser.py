"""Splitting spikes and rings around the figures of the practice field. Set DEPTH_SHOTS for pictures."""
import base64
import json
import os
from pathlib import Path
from browser_tools import chromium, studio_server

SKILL = """async angle => {
  const {createEasyDocument,createEasyCue}=await import('/studio/easy/easy-model.js');
  const {serializeGuidedDocument}=await import('/src/core/guided-authoring.js');
  const doc=createEasyDocument(),ring=createEasyCue('part-ring','ring','impact',doc);
  const ice=createEasyCue('pixelfx-ice-ice-spikes','ice','impact',doc);
  ice.options.seed=53;ice.offsetX=-75;ice.anchorToFeet=ring.anchorToFeet=true;
  doc.name='depth';doc.cues=[doc.cues[0],ring,ice];
  if(angle!==null)doc.viewElevation=angle;
  return serializeGuidedDocument(doc);
}"""
# How far the dummy is from its own colors, in every frame from the hit to the end of the skill.
WATCH = """() => {
  const field=document.querySelector('#field'),seen=window.seen=[];
  const grab=()=>field.getContext('2d').getImageData(325,126,27,27).data;
  const own=grab(),events=document.querySelector('#stage-events');
  const inside=i=>(i%27-13)**2+(Math.floor(i/27)-13)**2<=121;
  function look(){
    const d=grab();let sum=0,n=0;
    for(let i=0;i<729;i++)if(inside(i)){n++;sum+=Math.hypot(...[0,1,2].map(k=>d[4*i+k]-own[4*i+k]));}
    seen.push([events.dataset.event,sum/n]);
    if(seen.length<30||events.dataset.event!=='end'||!events.textContent.includes('완료'))requestAnimationFrame(look);
    else window.done=true;
  }
  window.done=false;requestAnimationFrame(look);
}"""


def load(page, angle):
    text = page.evaluate(SKILL, angle)
    page.set_input_files("#stage-file", {"name": "depth.guided.json", "mimeType": "application/json", "buffer": text.encode()})
    page.wait_for_function("document.querySelector('#stage-name').textContent.startsWith('depth')")


def play(page):
    page.evaluate(WATCH)
    page.click("#cast")
    page.wait_for_function("window.done", timeout=9000)
    looks = [v for _, v in page.evaluate("window.seen")]
    struck = next(i for i, v in enumerate(looks) if v > 1)
    part = sorted(looks[struck:])
    return {"frames": len(looks), "peak": round(part[-1]), "usual": round(part[len(part) // 2])}


def shot(page, name, after):
    folder = os.getenv("DEPTH_SHOTS")
    if not folder:
        return
    page.click("#stage-stop")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#stage-events').dataset.event==='end'")
    page.wait_for_timeout(after)
    data = page.evaluate("document.querySelector('#field').toDataURL()")
    (Path(folder) / f"{name}.png").write_bytes(base64.b64decode(data.split(",")[1]))


with studio_server(isolated=True) as url, chromium() as browser:
    for width, height, lang in [(1280, 720, "ko"), (1920, 1080, "en")]:
        errors = []
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_default_timeout(6500)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url + "/pages/combat.html?example=projectile&lang=" + lang)
        page.wait_for_selector("#cast:enabled")
        # Without a view there is nothing to split, and the page says what it takes.
        assert page.is_disabled("#stage-depth") and not page.is_checked("#stage-depth")
        assert page.is_visible("#depth-help")
        if lang == "en":
            text = page.inner_text(".practice-playback")
            assert "Split around characters" in text and "view angle" in text, text
        load(page, None)
        assert page.is_disabled("#stage-depth")
        load(page, 45)
        assert page.is_enabled("#stage-depth") and page.is_hidden("#depth-help")
        assert not page.is_checked("#stage-depth")
        if lang == "ko":
            off = play(page)
            page.check("#stage-depth")
            on = play(page)
            print(width, "off", json.dumps(off), "on", json.dumps(on), flush=True)
            # The dummy stays in sight, and the blow is still seen on it.
            assert on["usual"] < off["usual"] * .6 and on["peak"] > off["peak"] * .5
            # Switched over while it plays, with walking targets and the smaller skill.
            page.select_option("#target-count", "3")
            page.check("#target-moving")
            for scale in ["1", "0.5"]:
                page.select_option("#stage-scale", scale)
                page.click("#cast")
                for _ in range(6):
                    page.wait_for_timeout(210)
                    page.click("#stage-depth")
                page.wait_for_function("document.querySelector('#stage-events').dataset.event==='end'")
            page.select_option("#stage-scale", "1")
            page.uncheck("#target-moving")
            page.select_option("#target-count", "1")
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        for state in ["off", "on"]:
            page.set_checked("#stage-depth", state == "on")
            if lang == "ko":
                for after in (190, 700, 1510):
                    shot(page, f"{state}-{after}", after)
        if os.getenv("DEPTH_SHOTS"):
            page.click("#stage-stop")
            page.click("#cast")
            page.wait_for_timeout(1100)
            page.screenshot(path=str(Path(os.environ["DEPTH_SHOTS"]) / f"page-{width}-{lang}.png"))
        # A skill without a view takes the option away again and plays on.
        page.select_option("#stage-example", "projectile")
        page.wait_for_selector("#stage-depth:disabled")
        page.click("#cast")
        page.wait_for_function("document.querySelector('#stage-events').dataset.event==='end'")
        assert not errors, errors
        page.close()
print("figure depth checks passed")
