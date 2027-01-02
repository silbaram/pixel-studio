"""Shared angle in disposable editor profiles, the arena and exported players."""
import base64
import json
import os
from pathlib import Path
import struct
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server


def capture(page, label):
    if os.getenv("VIEW_SHOTS"):
        path = Path(os.environ["VIEW_SHOTS"]) / f'{label}-{page.viewport_size["width"]}.png'
        page.screenshot(path=str(path))


def load(page, doc, selector="#document-file"):
    page.set_input_files(selector, {"name": "test.guided.json", "mimeType": "application/json",
                                    "buffer": json.dumps(doc).encode()})


def editor(page, base, layers):
    page.goto(base + "/pages/easy.html?lang=ko" + ("&layers=1" if layers else ""))
    page.wait_for_function("!!window.vfxEasy")
    assert page.is_hidden("#stage-view")
    data = page.evaluate("""async layers=>{
      const {createEasyDocument,createEasyCue}=await import('../studio/easy/easy-model.js');
      const {createLayerDocument}=await import('../studio/easy/layer-model.js');
      const d=layers?createLayerDocument():createEasyDocument();
      d.name="Ice + ring";
      const ring=createEasyCue('part-ring','ring','impact',d);
      const ice=createEasyCue('pixelfx-ice-ice-spikes','ice','impact',d);
      ice.options.seed=53;
      ice.offsetX=-75;
      ring.options.aspect=37;
      if(!layers){
        d.flight={path:'curve',count:1,interval:.18,links:0};
        d.variantCount=4;
        ice.anchorToFeet=ring.anchorToFeet=true;
        ring.variantLocked=true;
      }
      d.cues.unshift(ring,ice);
      return d;
    }""", layers)
    load(page, data)
    page.wait_for_selector("#stage-view")
    page.eval_on_selector("#seek", "(el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))}", .4 if layers else 1.6)
    page.wait_for_function("vfxEasy.settled")
    read = "vfxEasy.document"
    position = "[vfxEasy.time,vfxEasy.selectedId,vfxEasy.playing]"
    canvas = "document.querySelector('#easy-canvas').toDataURL()"
    start, original, first = (page.evaluate(expr) for expr in [position, read, canvas])
    assert start[1:] == ["ring", False]
    pictures = set()
    for angle in [0, 15, 30, 60, 90, 45]:
        page.click(f'#view-presets [data-angle="{angle}"]')
        page.wait_for_function("vfxEasy.settled")
        assert page.evaluate(position) == start
        assert page.evaluate(read) == {**original, "viewElevation": angle}
        pictures.add(page.evaluate(canvas))
    assert len(pictures) == 6
    capture(page, "vfx-ko" if layers else "skill-ko")
    page.click("#view-original")
    page.wait_for_function("vfxEasy.settled")
    assert page.evaluate(read) == original and page.evaluate(canvas) == first
    page.click(".studio-language button[lang=en]")
    assert page.inner_text("#view-original") == "Original"
    if not layers:
        page.click("#edit-nodes")
        page.wait_for_selector('#node-controls [data-node-option="aspect"]')
        page.click("#node-close")
    assert page.get_attribute('#view-presets [data-angle="30"]', 'aria-label') == 'Quarter 30°'
    page.eval_on_selector("#view-angle", """el=>{
      for(const v of [2,85,62]){el.value=v;el.dispatchEvent(new Event('input'))}
      el.dispatchEvent(new Event('change'));
    }""")
    page.click("#undo")
    assert page.evaluate(read) == original and page.evaluate(position) == start
    page.click("#redo")
    page.wait_for_function("vfxEasy.settled")
    expected = {**original, "viewElevation": 62}
    assert page.evaluate(read) == expected and page.evaluate(position) == start
    assert page.eval_on_selector("#stage-view", """bar=>bar.scrollWidth<=bar.clientWidth&&
      [...bar.querySelectorAll('button,input')].every(b=>{
        const r=b.getBoundingClientRect();return r.width>20&&r.left>=0&&r.right<=innerWidth;
      })""")
    capture(page, "vfx-en" if layers else "skill-en")
    if not layers:
        page.click("#edit-nodes")
        page.wait_for_selector('#node-controls [data-node-option="radius"]')
        assert not page.locator('#node-controls [data-node-option="aspect"]').count()
        page.click("#node-close")
    with page.expect_download() as item:
        page.click("#save-document")
    assert json.loads(item.value.path().read_bytes()) == expected
    if layers:
        page.click("#layer-save")
        page.click("#save-assembly-vfx")
        page.click("#view-stored-vfx")
        page.wait_for_selector("#shelf-preview")
        assert page.inner_text("#shelf-title") == data["name"]
        page.click("#shelf-copy")
    else:
        page.click("#save-skill")
        key = page.evaluate("new URL(document.querySelector('#skills-mode').href).searchParams.get('selected')")
        assert key
        page.goto(base + "/pages/easy.html?lang=en&editSkill=" + key)
    page.wait_for_function("window.vfxEasy?.document.viewElevation===62")
    assert page.input_value("#view-angle") == "62"
    if layers and page.viewport_size["width"] == 1280:
        page.click("#batch-toggle")
        page.click("#batch-all")
        count = page.inner_text("#batch-count")
        assert "2" in count
        page.eval_on_selector("#view-angle", """el=>{
          for(const v of [60,39,27]){el.value=v;el.dispatchEvent(new Event('input'))}
          el.dispatchEvent(new Event('change'));
        }""")
        assert page.input_value("#view-angle") == "27" and page.inner_text("#batch-count") == count
        page.click("#undo")
        assert page.input_value("#view-angle") == "62" and page.inner_text("#batch-count") == count
        page.click("#batch-toggle")
        page.click("#layer-export")
        with page.expect_download(timeout=60000) as sheet:
            page.click("#export-composite")
        with ZipFile(sheet.value.path()) as archive:
            sources = [n for n in archive.namelist() if n.endswith(".guided.json")]
            assert len(sources) == 1 and json.loads(archive.read(sources[0]))["viewElevation"] == 62
            assert any(n.endswith(".png") for n in archive.namelist())
    if layers and page.viewport_size["width"] == 1920:
        page.click("#batch-toggle")
        page.click("#batch-copy")
        load(page, original)
        page.wait_for_function("vfxEasy.document.viewElevation===undefined")
        assert page.evaluate(read) == original
        page.click("#batch-toggle")
        page.click("#batch-paste")
        page.wait_for_function("vfxEasy.document.cues.length===3")
        pasted = page.evaluate(read)["cues"][-1]
        assert pasted["sourceElevation"] == 62 and pasted["effect"] == "part-ring"
        assert "Imported view angle · 62°" in page.inner_text("body")
        page.click('#view-presets [data-angle="0"]')
        assert "Imported view angle" not in page.inner_text("body")
        page.click("#view-original")
        assert "Imported view angle · 62°" in page.inner_text("body")
        page.click("#undo")
        page.click("#undo")
        page.click("#undo")
        assert page.evaluate(read) == original
    print("PASS editor", layers, start, flush=True)
    return expected


def outputs(page, browser, folder):
    with page.expect_download(timeout=90000) as item:
        page.click("#export-engine")
    with ZipFile(item.value.path()) as archive:
        assert json.loads(archive.read("work.guided.json"))["viewElevation"] == 62
        events = json.loads(archive.read("events.json"))
        assert events["variantCount"] == 4
        assert all("variants" not in layer for layer in events["layers"][:2])
        for entry in archive.namelist():
            if entry.endswith(".png") or entry in ("game.html", "game.js", "main.gd", "main.tscn",
                                                    "project.godot", "events.json"):
                archive.extract(entry, folder)
    game = browser.new_page()
    game.goto((folder / "game.html").as_uri())
    game.wait_for_function("!!window.studioGame")
    event = {"id": 1, "type": "contact", "x": 160, "y": 90, "groundY": 112, "angle": 0}
    times = [.2, 22/30, 41/30, 43/30, 61/30, 3.1]
    web = game.evaluate("""({event,times})=>{
      const c=document.querySelector('canvas').getContext('2d'),g=window.studioGame;
      let rows;
      c.drawImage=function(image,x,y,w,h,dx,dy){
        const {e,f,a,b}=this.getTransform();
        rows.push([image.src.split('/').pop(),x,y,w,h,dx,dy,e,f,a,b]);
      };
      g.reset();g.dispatch(event,0);
      return times.map(t=>{rows=[];g.draw(t);return rows;});
    }""", {"event": event, "times": times})
    assert [len(row) for row in web] == [2, 1, 1, 1, 1, 0], web
    game.close()
    if os.environ.get("GODOT_BIN"):
        def encode(values):
            return base64.b64encode(struct.pack("<" + "d"*len(values), *values)).decode()
        case = {"events": [event], "start": encode([0]), "times": encode(times)}
        (folder / "web-boundaries.json").write_text(json.dumps({"cases": [case]}), encoding="utf8")
        subprocess.run([os.environ["GODOT_BIN"], "--headless", "--path", str(folder),
                        "--script", str(Path("qa/godot-boundaries.gd").resolve()),
                        "--log-file", str(folder / "check.log")], timeout=30, check=True)
        gd = json.loads((folder / "godot-boundaries.json").read_text(encoding="utf8"))
        for frame, row in zip(web, gd[0], strict=True):
            for a, b in zip(frame, row[3], strict=True):
                assert a[:7] == b[:7] and all(abs(x-y)<.001 for x,y in zip(a[7:], b[7:], strict=True))
        print("PASS Godot")
    print("PASS engine ZIP + web")


with studio_server(isolated=True) as base, chromium() as browser:
    for width, height in [(1280, 720), (1920, 1080)]:
        errors = []
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_default_timeout(10000)
        page.on("dialog", lambda dialog: dialog.accept())
        page.on("pageerror", lambda e: errors.append(str(e)))
        editor(page, base, True)
        doc = editor(page, base, False)
        if width == 1280:
            with TemporaryDirectory() as tmp:
                outputs(page, browser, Path(tmp))
        page.goto(base + "/pages/combat.html?lang=en")
        page.wait_for_selector("#stage-file:enabled", state="attached")
        load(page, doc, "#stage-file")
        page.wait_for_function("document.querySelector('#cast-variant').length===5")
        page.select_option("#cast-variant", "2")
        page.click("#cast")
        page.wait_for_function("document.querySelector('#score').textContent.includes('1 /')")
        page.wait_for_timeout(700)
        capture(page, "combat")
        assert not errors, errors
        page.close()
        print("PASS combat", width, height)
