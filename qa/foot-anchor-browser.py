"""Exercise the real skill inspector and file round trip in an isolated profile."""
import base64
import json
import math
import os
from pathlib import Path
import struct
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server


def compare_players(page, folder):
    # Send the same contacts through the Studio, the exported web player and,
    # when GODOT_BIN is set, the exported Godot scene at identical cue ages.
    with page.expect_download(timeout=30000) as download:
        cases = page.evaluate("""async () => {
          const {prepareStage,castSequence,createStagePlayer}=await import('../studio/combat/stage-playback.js');
          const {createEasyCue}=await import('../studio/easy/easy-model.js');
          const {buildEngineKit}=await import('../studio/export/engine-kit.js');
          const {downloadBlob}=await import('../studio/export/download.js');
          const {neutralKey}=await import('../src/core/layer-playback.js');
          const doc=vfxEasy.document, cases=[];
          doc.cues=[doc.cues[0],createEasyCue('flash','air','impact',doc)];
          Object.assign(doc.cues[0],{delay:.1,motion:[{...neutralKey,y:-3}]});
          const origin={x:65,y:139},radius=13;
          for(const path of ['straight','curve']){
            doc.flight={path,count:1,links:0,interval:.18};
            const stage=prepareStage(doc);
            for(const groundY of [157,180,0,undefined]){
              const target={x:338,y:139,groundY};
              const hit=castSequence(stage,1,origin,target,target,radius).events.find(e=>e.score);
              const player=createStagePlayer(stage,{origin,target,radius});
              player.cast(target,0);
              const sample=age=>player.advance((hit.at+age)*1000).impacts.map(item=>[
                item.bindingId==='air'?1:0,item.x,item.y+(item.motion?.[0].y??0),item.angle]);
              cases.push({event:{id:1,...hit.event},before:sample(.09),after:sample(.15)});
            }
          }
          downloadBlob(await buildEngineKit(doc),'anchor.zip');
          return cases;
        }""")
    with ZipFile(download.value.path()) as archive:
        for entry in ["game.html", "game.js", "events.json", "layer-0.png", "layer-1.png",
                      "project.godot", "main.tscn", "main.gd"]:
            archive.extract(entry, folder)
    page.goto((folder / "game.html").as_uri())
    page.wait_for_function("!!window.studioGame")
    web = page.evaluate("""cases=>{
      const ctx=document.querySelector('canvas').getContext('2d'),game=window.studioGame;
      const draw=ctx.drawImage;
      let list;
      ctx.drawImage=function(image,...args){
        const {e,f,a,b}=this.getTransform();
        list.push([image.src.split('/').pop(),e,f,a,b]);
        draw.call(this,image,...args);
      };
      return cases.map(({event})=>{
        list=[]; game.reset(); game.dispatch(event,0);
        return [.09,.15].map(age=>{list=[];game.draw(age);return list;});
      });
    }""", cases)
    rows = [web]
    if os.environ.get("GODOT_BIN"):
        def encode(*times):
            return base64.b64encode(struct.pack("<" + "d"*len(times), *times)).decode()
        steps = [{"events": [case["event"]], "start": encode(0), "times": encode(.09, .15)}
                 for case in cases]
        (folder / "web-boundaries.json").write_text(json.dumps({"cases": steps}), encoding="utf8")
        subprocess.run([os.environ["GODOT_BIN"], "--headless", "--path", str(folder),
                        "--script", str(Path("qa/godot-boundaries.gd").resolve()),
                        "--log-file", str(folder / "check.log")], timeout=30, check=True)
        gd = json.loads((folder / "godot-boundaries.json").read_text(encoding="utf8"))
        rows.append([[[[s[0], *s[-4:]] for s in frame[3]] for frame in case] for case in gd])
    for frames in rows:
        assert len(frames) == len(cases) == 8
        for case, (before, after) in zip(cases, frames):
            assert len(case["before"]) == len(before) == 1
            assert len(case["after"]) == len(after) == 2
            for expected, actual in [(case["before"], before), (case["after"], after)]:
                for (layer, x, y, angle), (file, *pose) in zip(expected, actual):
                    assert file == f"layer-{layer}.png"
                    rad = math.radians(angle)
                    wanted = [x, y, math.cos(rad), math.sin(rad)]
                    assert all(abs(a-b) < .001 for a, b in zip(pose, wanted)), (case, file, pose, wanted)
    print("PASS Studio + web" + (" + Godot" if len(rows) == 2 else " (Godot skipped, set GODOT_BIN)"))


with studio_server(isolated=True) as base, chromium() as browser:
    for width, height in [(1280, 720), (1920, 1080)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_default_timeout(10000)
        page.on("dialog", lambda dialog: dialog.accept())
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(base + "/pages/easy.html?lang=ko")
        page.wait_for_function("!!window.vfxEasy")
        source = page.evaluate("""async () => {
          const {createEasyDocument,createEasyCue}=await import('../studio/easy/easy-model.js');
          const doc=createEasyDocument();
          const smoke=createEasyCue('part-smoke','at-feet','impact',doc);
          const {materialById,restyle}=await import('../src/effects/stage-materials.js');
          smoke.options=restyle(materialById(smoke.effect),smoke.options,'지면 연막');
          smoke.offsetY=18;
          doc.cues.unshift(smoke);
          return JSON.stringify(doc);
        }""")
        page.set_input_files("#document-file", {
            "name": "test.guided.json", "mimeType": "application/json", "buffer": source.encode()
        })
        toggle = page.locator("#inspector .foot-anchor input")
        toggle.wait_for()
        assert not toggle.is_checked()
        assert page.get_by_role("checkbox", name="발밑 고정").count() == 1
        before = page.evaluate("vfxEasy.document")
        expected = json.loads(source)
        expected["cues"][0]["anchorToFeet"] = True
        toggle.press("Space")
        assert page.evaluate("vfxEasy.document") == expected
        assert page.evaluate("vfxEasy.selectedId") == "at-feet"
        page.click("#undo")
        assert not toggle.is_checked() and page.evaluate("vfxEasy.document") == before
        page.click("#redo")
        assert toggle.is_checked() and page.evaluate("vfxEasy.document") == expected
        page.click(".studio-language button[lang=en]")
        page.get_by_role("checkbox", name="Anchor to feet").wait_for()
        assert "ground height" in page.locator("#foot-anchor-at-feet").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_download() as download:
            page.click("#save-document")
        saved = download.value.path().read_bytes()
        assert json.loads(saved) == expected
        toggle.uncheck()
        assert page.evaluate("vfxEasy.document") == before
        page.set_input_files("#document-file", {
            "name": "saved.guided.json", "mimeType": "application/json", "buffer": saved
        })
        page.wait_for_function("vfxEasy.document.cues[0].anchorToFeet === true")
        assert toggle.is_checked() and page.evaluate("vfxEasy.document") == expected
        assert not errors, errors
        print("PASS foot anchor", width, height)
        if width == 1280:
            with TemporaryDirectory() as tmp:
                compare_players(page, Path(tmp))
        for route, model in [("guided", "vfxGuided.document.cues"), ("recipe", "vfxRecipe.recipe.bindings")]:
            page.goto(base + "/pages/" + route + ".html?lang=en")
            first = page.get_by_role("checkbox", name="Anchor to feet").first
            first.check()
            assert page.evaluate(model + ".filter(c=>c.anchorToFeet).length") == 1
            page.click(".studio-language button[lang=ko]")
            selected = page.get_by_role("checkbox", name="발밑 고정").first
            assert selected.is_checked()
            selected.uncheck()
            assert page.evaluate(model + ".every(c=>!('anchorToFeet' in c))")
            selected.check()
            if route == "guided":
                page.locator(".cue:has(.foot-anchor input:checked) .cue-grid select").nth(1).select_option("shot")
            else:
                page.locator(".binding:has(.foot-anchor input:checked) select").nth(1).select_option("detached")
            assert page.evaluate(model + ".every(c=>!('anchorToFeet' in c))")
        assert not errors, errors
        page.close()
