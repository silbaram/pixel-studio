"""Disposable PC profiles. Set TRACK_SHOTS for actual practice frames and layouts."""
import json
import os
import re
from pathlib import Path
from browser_tools import chromium, studio_server


def score(page):
    return [int(n) for n in re.findall(r"\d+", page.inner_text("#score"))]


def fire(page, mode, expected, *, smooth=True, delay=4, shots=False):
    page.select_option("#track-case", mode)
    if mode not in ("lost", "retry", "late"):
        page.select_option("#track-delay", str(delay))
    page.set_checked("#track-smooth", smooth)
    page.click("#stage-stop")
    hits, uses = score(page)
    if shots and os.getenv("TRACK_SHOTS"):
        page.evaluate("""() => {
          const canvas=document.querySelector('#field');
          const frames=window.framesSeen=[];
          document.querySelector('#cast').addEventListener('click',()=>{
            const start=performance.now();
            function record(t){
              const ms=Math.round(t-start);
              if(ms>=850&&ms<1320)frames.push([ms,canvas.toDataURL()]);
              if(ms<1320)requestAnimationFrame(record);
            }
            requestAnimationFrame(record);
          },{once:true});
        }""")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#stage-events').dataset.event==='end'")
    page.wait_for_function("document.querySelector('#flight-time').textContent.includes('·')")
    page.wait_for_timeout(270)
    assert score(page) == [hits+expected, uses+1], page.inner_text("#score")
    text = page.inner_text("#flight-time")
    if page.locator("html").get_attribute("lang") == "en":
        assert not re.search("[가-힣]", page.inner_text("#flight-settings")), page.inner_text("#flight-settings")
    if shots and os.getenv("TRACK_SHOTS"):
        import base64
        rows = page.evaluate("window.framesSeen")
        assert len(rows) >= 4
        for t, data in rows:
            prefix = "smooth" if smooth else "hold"
            (Path(os.environ["TRACK_SHOTS"]) / f"{prefix}-{t:04d}.png").write_bytes(base64.b64decode(data.split(",")[1]))
    print(mode, smooth, text, score(page), flush=True)
    return text


with studio_server(isolated=True) as url, chromium() as browser:
    for width, height, lang in [(1280, 720, "ko"), (1920, 1080, "en")]:
        errors = []
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_default_timeout(6500)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url + "/pages/combat.html?example=projectile&lang=" + lang)
        page.wait_for_selector("#cast:enabled")
        assert page.input_value("#track-case") == "off" and page.is_hidden("#track-options")
        page.check("#target-moving")
        a = fire(page, "normal", 1, smooth=False, shots=width == 1280)
        b = fire(page, "normal", 1, shots=width == 1280)
        assert a == b
        for code in ["ko", "en"]:
            page.click('.studio-language button[lang=' + code + ']')
            assert page.input_value("#track-delay") == "4" and page.is_checked("#track-smooth")
            assert page.evaluate("""() => {
              const field=document.querySelector('#field').getBoundingClientRect();
              return field.bottom<=innerHeight+1&&field.height>=216&&document.body.scrollWidth<=innerWidth&&
                [...document.querySelectorAll('#flight-settings select,#flight-settings input')].every(el=>{
                  const b=el.getBoundingClientRect();
                  return b.left>=0&&b.right<=innerWidth&&b.bottom<=field.top;
                });
            }"""), page.locator("#field").bounding_box()
            if os.getenv("TRACK_SHOTS"):
                page.screenshot(path=str(Path(os.environ["TRACK_SHOTS"]) / f"tracking-{width}-{code}.png"))
        if width == 1280:
            for mode, expected in [('dodge', 0), ('correct', 1), ('retry', 1), ('lost', 0), ('late', 0)]:
                fire(page, mode, expected, delay=8)
            # A repeat during playback starts over: the target has not dodged yet.
            page.uncheck("#target-moving")
            once = fire(page, "dodge", 0)
            page.click("#stage-stop")
            hits, uses = score(page)
            page.click("#cast")
            page.wait_for_timeout(900)
            page.click("#cast")
            page.wait_for_function("document.querySelector('#stage-events').dataset.event==='end'")
            page.wait_for_timeout(270)
            assert score(page) == [hits, uses+2], page.inner_text("#score")
            assert page.inner_text("#flight-time") == once, page.inner_text("#flight-time")
            # The target rests where it dodged to until the next use or a stop.
            target_at = """([x,y]) => [...document.querySelector('#field').getContext('2d')
              .getImageData(x,y,1,1).data].slice(0,3).join()"""
            assert page.evaluate(target_at, [289, 95]) == "134,63,53"
            page.click("#stage-stop")
            page.wait_for_timeout(100)
            assert page.evaluate(target_at, [338, 139]) == "134,63,53"
            page.check("#target-moving")
            page.select_option("#flight-result", "cancel")
            fire(page, "normal", 0)
            page.select_option("#flight-result", "auto")
            page.click("#cast")
            page.wait_for_timeout(300)
            page.click("#stage-stop")
            stopped = score(page)
            page.wait_for_timeout(1200)
            assert score(page) == stopped
        page.select_option("#track-case", "off")
        assert page.is_hidden("#track-options")
        if width == 1920:
            document = page.evaluate("""async ()=>{
              const {createEasyDocument,createEasyCue}=await import('../studio/easy/easy-model.js');
              const d=createEasyDocument();
              d.flight={path:'follow',count:2,interval:.18,links:1};
              d.variantCount=4;
              d.viewElevation=62;
              const ring=createEasyCue('part-ring','ring','impact',d);
              ring.anchorToFeet=ring.variantLocked=true;
              d.cues.unshift(ring);
              return d;
            }""")
            page.set_input_files("#stage-file", {"name": "moving.guided.json", "mimeType": "application/json",
                                                   "buffer": json.dumps(document).encode()})
            page.wait_for_function("document.querySelector('#cast-variant').length===5")
            page.select_option("#cast-variant", "2")
            page.select_option("#target-count", "3")
            fire(page, "normal", 4, delay=8)
            assert page.inner_text("#last-variant") == "#2"
            page.select_option("#track-case", "off")
        page.select_option("#stage-example", "area")
        assert page.is_hidden("#flight-settings")
        assert not errors, errors
        page.close()
        print("PASS", width, height, flush=True)
