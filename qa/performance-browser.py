"""Time actual canvas updates and a downloaded atlas in headless Chromium."""
import argparse
import json
import math
import platform
from pathlib import Path
from statistics import median
from subprocess import check_output
from tempfile import TemporaryDirectory
from time import perf_counter
from zipfile import ZipFile

from browser_tools import chromium, studio_server


def intervals(times):
    gaps = sorted(b-a for a, b in zip(times, times[1:]))
    if not gaps:
        raise RuntimeError("No consecutive rendered frames")
    return {"intervals": len(gaps), "averageFps": round(1000*len(gaps)/(times[-1]-times[0]), 2),
            "medianMs": round(median(gaps), 2),
            "p95Ms": round(gaps[math.ceil(.95*len(gaps))-1], 2)}


def editor(context, base, temp):
    page = context.new_page()
    page.add_init_script("""const put=CanvasRenderingContext2D.prototype.putImageData;
      window.paints=[];
      CanvasRenderingContext2D.prototype.putImageData=function(...args){
        const result=put.apply(this,args);
        if(this.canvas.id==='preview-canvas') paints.push(performance.now());
        return result;
      };""")
    page.goto(base+"/pages/advanced.html?lesson=ice")
    page.wait_for_function("paints.length>=5 && vfxStudio.playing")
    target_fps = page.evaluate("vfxStudio.project.fps")
    started = page.evaluate("paints.length")
    page.wait_for_timeout(3000)
    preview = intervals(page.evaluate("i=>paints.slice(i)", started))
    page.click("#export-open")
    durations = []
    archive = temp / "ice.zip"
    for _ in range(3):
        start = perf_counter()
        with page.expect_download(timeout=120000) as event:
            page.click("#export-atlas")
        event.value.save_as(archive)
        durations.append(round(1000*(perf_counter()-start)))
    with ZipFile(archive) as z:
        meta = json.loads(z.read("ice-pillar-burst.composite.json"))
        png_size = z.getinfo(meta["meta"]["image"]).file_size
    assert len(meta["frames"]) == 48 and png_size > 0
    page.close()
    return {"effect": "ice-pillar-burst", "targetFps": target_fps, "drawIntervals": preview,
            "export": {"samplesMs": durations, "medianMs": median(durations),
                       "frames": len(meta["frames"]), "atlasPngBytes": png_size, "zipBytes": archive.stat().st_size}}


def cast_wave(page, batches):
    page.evaluate("""n => {
      for(let i=0;i<n;i++) for(const kind of ['ice','bolt','sword']){
        document.querySelector('#skill').value=kind;
        document.querySelector('#cast').click();
      }
    }""", batches)


def combat(context, base, output):
    page = context.new_page()
    page.add_init_script("""const draw=CanvasRenderingContext2D.prototype.drawImage;
      window.framesDrawn=[];
      CanvasRenderingContext2D.prototype.drawImage=function(...args){
        if(this.canvas.id==='field'){
          if(args.length===3) framesDrawn.push({at:performance.now(), sprites:0});
          if(args.length===9) framesDrawn.at(-1).sprites++;
        }
        return draw.apply(this,args);
      };""")
    page.goto(base+"/pages/combat.html")
    page.locator("#cast:enabled").wait_for()
    waves = []
    total = 0
    for batches, bright in [(1, False), (4, True)]:
        page.locator("#light").set_checked(bright)
        page.evaluate("framesDrawn.length=0")
        cast_wave(page, batches)
        total += 3*batches
        page.wait_for_function("n=>document.querySelector('#score').textContent==='명중 '+n+' / 사용 '+n", arg=total)
        page.wait_for_function("framesDrawn.length>1 && framesDrawn.at(-1).sprites===0")
        frames = page.evaluate("framesDrawn")
        peak = max(f["sprites"] for f in frames)
        assert peak >= 3*batches
        waves.append({"casts": 3*batches, "bright": bright, "peakSpriteDrawsInFrame": peak,
                      "drawIntervals": intervals([f["at"] for f in frames if f["sprites"]])})
    page.close()
    # Stop virtual time only for same-phase visual comparisons outside the timed runs.
    for bright in [False, True]:
        page = context.new_page()
        page.clock.install(time="2026-01-01T00:00:00Z")
        page.clock.pause_at("2026-01-01T00:00:01Z")
        page.goto(base+"/pages/combat.html")
        page.locator("#cast:enabled").wait_for()
        page.locator("#light").evaluate("(c,b)=>{c.checked=b;c.dispatchEvent(new Event('change'))}",bright)
        cast_wave(page, 1)
        page.clock.run_for(320)
        field = page.locator("#field")
        for width in [480, 960]:
            field.evaluate("(c,w)=>{c.style.width=w+'px'}",width)
            field.screenshot(path=output / f"combat-{width}-{'light' if bright else 'dark'}.png")
        page.close()
    return waves


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("artifacts/browser-performance"))
    output = parser.parse_args().out
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as temp, studio_server() as base, chromium() as browser:
        viewport = {"width": 1536, "height": 1000}
        with browser.new_context(viewport=viewport, device_scale_factor=1) as context:
            errors = []
            context.on("page", lambda p: p.on("pageerror", lambda e: errors.append(str(e))))
            report = {"os": platform.platform(), "arch": platform.machine(), "browser": browser.version,
                      "headless": True, "viewport": viewport, "deviceScaleFactor": 1,
                      "cpu": check_output(["node","-p","require('os').cpus()[0].model"],text=True).strip(),
                      "node": check_output(["node","--version"],text=True).strip(),
                      "editor": editor(context, base, Path(temp)), "combat": combat(context, base, output)}
            assert not errors, errors
    data = json.dumps(report, indent=2)
    (output / "report.json").write_text(data+"\n")
    print(data)
