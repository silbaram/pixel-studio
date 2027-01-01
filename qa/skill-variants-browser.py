"""Per-cast variants in disposable browser profiles and exported players."""
import os
import base64
import json
import struct
import subprocess
from tempfile import TemporaryDirectory
from time import perf_counter
from zipfile import ZipFile
from pathlib import Path
from browser_tools import chromium, studio_server


def editor(page, base):
    page.goto(base + "/pages/easy.html?lang=ko")
    page.wait_for_function("!!window.vfxEasy")
    page.click("#flight-pattern summary")
    page.select_option("#variant-mode", "random")
    assert page.evaluate("vfxEasy.document.variantCount") == 8
    page.click("#undo")
    assert "variantCount" not in page.evaluate("vfxEasy.document")
    page.click("#redo")
    page.evaluate("""() => {
      const seek=document.querySelector('#seek');
      seek.value=.6; seek.dispatchEvent(new Event('input'));
    }""")
    page.wait_for_function("vfxEasy.settled")
    before = page.evaluate("[vfxEasy.document,vfxEasy.historyLength,vfxEasy.time]")
    canvas = "document.querySelector('#easy-canvas').toDataURL()"
    first = page.evaluate(canvas)
    page.select_option("#variant-preview", "3")
    page.wait_for_function("vfxEasy.settled")
    assert page.evaluate(canvas) != first
    assert before == page.evaluate("[vfxEasy.document,vfxEasy.historyLength,vfxEasy.time]")
    page.check("#variant-lock")
    page.wait_for_function("vfxEasy.settled")
    assert page.is_disabled("#variant-preview") and page.evaluate(canvas) == first
    page.uncheck("#variant-lock")
    page.click(".studio-language button[lang=en]")
    assert page.inner_text("#variant-mode option:checked") == "Random per cast"
    page.select_option("#variant-count", "4")
    capture(page, "editor")
    page.click("#save-skill")
    key = page.evaluate("new URL(document.querySelector('#skills-mode').href).searchParams.get('selected')")
    assert key
    page.goto(base + "/pages/easy.html?lang=en&editSkill=" + key)
    page.wait_for_function("window.vfxEasy?.document.variantCount===4")
    assert page.input_value("#variant-preview") == "1"
    return page.evaluate("vfxEasy.document")


def capture(page, name):
    if os.environ.get("VARIANT_SHOTS"):
        width = page.viewport_size["width"]
        page.screenshot(path=str(Path(os.environ["VARIANT_SHOTS"]) / f"{name}-{width}.png"))


def combat(page, base, doc):
    page.goto(base + "/pages/combat.html?lang=en")
    page.wait_for_selector("#stage-file:enabled", state="attached")
    page.set_input_files("#stage-file", {
        "name": "test.guided.json", "mimeType": "application/json", "buffer": json.dumps(doc).encode()
    })
    page.wait_for_selector("#cast-variant")
    assert page.inner_text("#cast-variant option:checked") == "Random per cast"
    page.select_option("#cast-variant", "2")
    page.click("#cast")
    assert page.inner_text("#last-variant") == "#2"
    page.select_option("#cast-variant", "0")
    for i in range(3):
        previous = page.inner_text("#last-variant")
        page.click("#cast")
        page.wait_for_function("s=>document.querySelector('#last-variant').textContent!==s", arg=previous)
        page.wait_for_timeout(420)
        capture(page, f"combat-{i}")
    page.wait_for_function("document.querySelector('#score').textContent.includes('4 /')")
    if page.viewport_size["width"] == 1280:
        fire = page.evaluate("""async () => {
          const {fireExample}=await import('../studio/combat/fire-example.js');
          return JSON.stringify({...fireExample(),variantCount:8});
        }""")
        page.set_input_files("#stage-file", {
            "name": "fire.guided.json", "mimeType": "application/json", "buffer": fire.encode()
        })
        page.wait_for_function("document.querySelector('#cast-variant').length===9")
        for n in [1, 5]:
            page.select_option("#cast-variant", str(n))
            page.click("#cast")
            page.wait_for_timeout(1300)
            capture(page, f"impact-{n}")
            page.wait_for_timeout(1100)
        page.select_option("#stage-example", "projectile")
        assert page.is_hidden("#variant-choice")


def compare(game, folder, count):
    def encode(*times):
        return base64.b64encode(struct.pack("<" + "d"*len(times), *times)).decode()

    times = [0, .05, .2, .42, .8, 1.4]
    cases = []
    for n in range(1, count+1):
        events = [{"id": 1, "type": "shot", "x": 60, "y": 90, "angle": 0, "variantNumber": n},
                  {"id": 1, "type": "move", "x": 100, "y": 130, "angle": 32},
                  {"id": 1, "type": "contact", "x": 100, "y": 130, "angle": -20}]
        cases.append({"events": events, "start": encode(0), "times": encode(*times)})
    web = game.evaluate("""({cases,times})=>{
      const ctx=document.querySelector('canvas').getContext('2d'),game=window.studioGame;
      let list;
      ctx.drawImage=function(image,x,y,w,h,dx,dy){
        const {e,f,a,b}=this.getTransform();
        list.push([image.src.split('/').pop(),x,y,w,h,dx,dy,e,f,a,b]);
      };
      return cases.map(({events})=>{
        list=[]; game.reset();
        for(const event of events)game.dispatch(event,0);
        return times.map(time=>{list=[];game.draw(time);return list;});
      });
    }""", {"cases": cases, "times": times})
    for n, case in enumerate(web, 1):
        assert case[1][0][0] == ("layer-0.png" if n == 1 else f"layer-0-v{n}.png")
        assert case[1][1][0] == "layer-1.png"
    if not os.environ.get("GODOT_BIN"):
        print("Godot skipped, set GODOT_BIN")
        return
    (folder / "web-boundaries.json").write_text(json.dumps({"cases": cases}), encoding="utf8")
    subprocess.run([os.environ["GODOT_BIN"], "--headless", "--path", str(folder),
                    "--script", str(Path("qa/godot-boundaries.gd").resolve()),
                    "--log-file", str(folder / "check.log")], timeout=30, check=True)
    gd = json.loads((folder / "godot-boundaries.json").read_text(encoding="utf8"))
    for case, rows in zip(web, gd, strict=True):
        for frame, row in zip(case, rows, strict=True):
            for expected, actual in zip(frame, row[3], strict=True):
                assert expected[:7] == actual[:7], (expected, actual)
                assert all(abs(a-b) < .001 for a, b in zip(expected[7:], actual[7:], strict=True))
    print("PASS web + Godot", count*len(times), "frames")


def kit(page, browser, folder, count):
    # One real looping projectile and one locked impact. Only the former should multiply.
    source = page.evaluate("""async count=>{
          const {createEasyCue}=await import('../studio/easy/easy-model.js');
          const doc=vfxEasy.document;
          doc.variantCount=count;
          doc.cues=[doc.cues[0],{...createEasyCue('flash','hit','impact',doc),variantLocked:true}];
          return JSON.stringify(doc);
        }""", count)
    page.set_input_files("#document-file", {"name": "test.guided.json", "mimeType": "application/json",
                                           "buffer": source.encode()})
    page.wait_for_function("n=>vfxEasy.document.variantCount===n&&vfxEasy.document.cues.length===2", arg=count)
    with page.expect_download(timeout=90000) as download:
        page.click("#export-engine")
    path = download.value.path()
    with ZipFile(path) as archive:
        data = json.loads(archive.read("events.json"))
        assert data["variantCount"] == count
        assert json.loads(archive.read("work.guided.json"))["variantCount"] == count
        assert "variants" not in data["layers"][1]
        assert len(data["layers"][0]["variants"]) == count - 1
        size = 0
        for entry in archive.namelist():
            if entry.endswith(".png"):
                w, h = struct.unpack(">II", archive.read(entry)[16:24])
                size += 4*w*h
            if entry.endswith(".png") or entry in ("game.html", "game.js", "main.gd", "main.tscn",
                                                    "project.godot", "events.json"):
                archive.extract(entry, folder)
    game = browser.new_page()
    start = perf_counter()
    game.goto((folder / "game.html").as_uri())
    game.wait_for_function("!!window.studioGame")
    print(count, "ZIP bytes", path.stat().st_size, "RGBA bytes", size, "ready ms", round(1000*(perf_counter()-start)))
    game.select_option("select", str(count))
    game.locator("button").first.click()
    assert game.evaluate("studioGame.variantNumber") == count
    game.select_option("select", "0")
    game.locator("button").first.click()
    assert game.evaluate("studioGame.variantNumber") != count
    compare(game, folder, count)
    game.close()
    if count == 8:
        page.locator("#flight-pattern").evaluate("el=>el.open=true")
        page.select_option("#variant-mode", "fixed")
        assert "variantCount" not in page.evaluate("vfxEasy.document")
        page.set_input_files("#document-file", {"name": "game.zip", "mimeType": "application/zip",
                                               "buffer": path.read_bytes()})
        page.wait_for_function("vfxEasy.document.variantCount===8")
        assert page.evaluate("vfxEasy.document.cues[1].variantLocked")


with studio_server(isolated=True) as base, chromium() as browser:
    for width, height in [(1280, 720), (1920, 1080)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_default_timeout(10000)
        page.on("dialog", lambda dialog: dialog.accept())
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        doc = editor(page, base)
        if width == 1280:
            for count in [4, 8, 16]:
                with TemporaryDirectory() as tmp:
                    kit(page, browser, Path(tmp), count)
        combat(page, base, doc)
        assert not errors, errors
        print("PASS variants", width, height)
        page.close()
