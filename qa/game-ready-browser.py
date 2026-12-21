"""End-to-end editor and offline delivery checks with Playwright Chromium."""
import json
from base64 import b64encode
from pathlib import Path
from struct import unpack_from
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from zlib import decompress

from browser_tools import chromium, studio_server


def png_samples(png):
    # Both encoders use PNG Sub filtering on every RGBA scanline.
    offset, data = 8, bytearray()
    while offset < len(png):
        size, kind = unpack_from(">I4s", png, offset)
        if kind == b"IDAT":
            data.extend(png[offset + 8:offset + 8 + size])
        offset += size + 12
    return png[16:29], decompress(data)


def png_region(png, frame):
    header, samples = png_samples(png)
    width = unpack_from(">I", header)[0]
    stride = 1 + 4 * width
    x, y, w, h = (frame[k] for k in ("x", "y", "w", "h"))
    pixels = bytearray()
    for row in range(y, y + h):
        offset = row * stride
        assert samples[offset] == 1
        data = bytearray(samples[offset + 1:offset + 1 + (x + w) * 4])
        for i in range(4, len(data)):
            data[i] = (data[i] + data[i - 4]) & 255
        pixels.extend(data[x * 4:])
    return pixels


def set_range(page, selector, value):
    page.locator(selector).evaluate("""(el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input', {bubbles:true}));
      el.dispatchEvent(new Event('change', {bubbles:true}));
    }""", value)


def download(page, button, target):
    with page.expect_download(timeout=120000) as event:
        page.locator(button).click()
    event.value.save_as(target)
    return event.value.suggested_filename


def check_preview(context, archive, directory):
    with ZipFile(archive) as package:
        metadata = json.loads(package.read("atlas.json"))
        sheets = metadata["meta"]["vfx"].get("depthSheets")
        files = ["preview.html", "preview.js", "player.js", "atlas.png"]
        if sheets:
            files.extend([*sheets.values(), "character-guide.png"])
        for name in files:
            package.extract(name, directory)
    page = context.new_page()
    page.clock.install()
    if sheets:
        page.add_init_script("""const original=CanvasRenderingContext2D.prototype.drawImage;
          globalThis.lastDraws=[];
          CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
            lastDraws.push([image.src.split('/').pop(),...args]);
            if(lastDraws.length>3)lastDraws.shift();
            return original.call(this,image,...args);
          };""")
    page.goto((directory / "preview.html").as_uri())
    page.wait_for_function("!document.querySelector('#replay').disabled")
    duration = page.evaluate("JSON.parse(document.querySelector('#effect-data').textContent).atlas.meta.vfx.durationMs")
    # A file:// image can taint the canvas. Observe the displayed pixels instead.
    page.clock.run_for(round(duration) + 100)
    canvas = page.locator("canvas")
    empty = canvas.screenshot()
    page.locator("#replay").click()
    page.clock.run_for(125)
    assert canvas.screenshot() != empty, "Offline preview must display the replayed effect"
    if sheets:
        back,actor,front=page.evaluate("lastDraws")
        assert [back[0],actor[0],front[0]]==[sheets["back"],"character-guide.png",sheets["front"]]
        assert back[1:]==front[1:] and back[1:5] != list(metadata["frames"][0]["frame"].values())
    page.clock.run_for(round(duration) + 100)
    assert canvas.screenshot() == empty, "One-shot preview must return to its empty state"
    page.close()


def particle_game_tools_flow(context, base, directory):
    page = context.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/pages/particles.html")
    page.select_option("#composition-example", "landing-shockwave")
    page.click("#apply-example")
    set_range(page, "#seek", 0.25)
    doc = page.evaluate("vfxParticles.document")
    page.set_viewport_size({"width":390, "height":844})
    for scale in [1, 2]:
        page.select_option("#preview-zoom", str(scale))
        assert page.locator("#particle-canvas").evaluate(
            "c => [c.getBoundingClientRect().width,c.getBoundingClientRect().height]") == [
                doc["width"]*scale, doc["height"]*scale]
    assert page.locator("#canvas-wrap").evaluate("v=>v.scrollWidth>v.clientWidth && v.scrollLeft>0")
    assert page.evaluate("vfxParticles.document") == doc
    page.select_option("#preview-zoom", "fit")
    page.click("#show-tools")
    row = page.locator('.timing-row[data-emitter-id="layer-3"]')
    row.locator(".timing-track").click()
    assert page.evaluate("vfxParticles.selectedId") == "layer-3"
    assert abs(page.evaluate("vfxParticles.time")-0.5) <= 1/doc["fps"]
    assert page.locator("#timing-duration").is_disabled()
    page.fill("#timing-delay","0.25")
    page.locator("#timing-delay").press("Tab")
    assert page.evaluate("vfxParticles.document.emitters[2].options.delay") == 0.25
    assert row.locator(".timing-track").evaluate("el=>parseFloat(el.style.getPropertyValue('--start'))") > 0
    page.click("#show-inspector")
    page.select_option("#option-mode","stream")
    page.click("#show-tools")
    page.fill("#timing-duration","0.75")
    page.locator("#timing-duration").press("Tab")
    page.fill("#timing-life","0.6")
    page.locator("#timing-life").press("Tab")
    changed=page.evaluate("vfxParticles.document.emitters[2].options")
    assert (changed["duration"],changed["life"]) == (0.75,0.6)
    assert row.locator(".timing-track").evaluate("el=>parseFloat(el.style.getPropertyValue('--release'))") > 0
    for _ in range(4):
        page.click("#undo")
    assert page.evaluate("vfxParticles.document") == doc
    page.check("#split-depth")
    assert page.locator(".layer").evaluate_all("els=>els.map(el=>el.dataset.emitterId)") == ["layer-1","layer-3","layer-2"]
    assert page.get_by_role("button",name="상승 불티 한 겹 뒤로",exact=True).is_disabled()
    page.set_viewport_size({"width":1536,"height":1000})
    page.locator('.layer[data-emitter-id="layer-3"] .layer-pick').click()
    page.select_option("#option-characterSide","front")
    assert page.locator(".layer").evaluate_all("els=>els.map(el=>el.dataset.emitterId)") == ["layer-1","layer-2","layer-3"]
    page.click("#undo")
    set_range(page,"#seek",0.25)
    page.select_option("#background","transparent")
    page.check("#show-character-guide")
    game = directory / "layered.zip"
    download(page,"#export-ready",game)
    with ZipFile(game) as package:
        source=json.loads(package.read("effect.particles.json"))
        assert source == {**doc,"splitDepth":True}
        atlas=json.loads(package.read("atlas.json"))
        names=atlas["meta"]["vfx"]["depthSheets"]
        assets=[names["back"],"character-guide.png",names["front"]]
        images=["data:image/png;base64,"+b64encode(package.read(name)).decode() for name in assets]
        sheets={name:package.read(name) for name in ["atlas.png",*names.values()]}
    # Reassemble the two exported sheets around the character independently.
    expected=page.evaluate("""async ([urls,r])=>{
      const [back,actor,front]=await Promise.all(urls.map(async url=>{
        const img=new Image(); img.src=url; await img.decode(); return img;
      }));
      const c=document.createElement('canvas'); c.width=r.w;c.height=r.h;
      const x=c.getContext('2d'), rect=[r.x,r.y,r.w,r.h,0,0,r.w,r.h];
      x.drawImage(back,...rect);x.drawImage(actor,Math.floor(r.w/2)-15,Math.floor(r.h/2)-38);
      x.drawImage(front,...rect);
      return c.toDataURL();
    }""",[images,atlas["frames"][6]["frame"]])
    page.wait_for_function("png=>document.querySelector('#particle-canvas').toDataURL()===png",arg=expected)
    check_preview(context,game,directory/"depth-preview")
    original=directory/"input.particles.json"
    original.write_text(json.dumps(doc),encoding="utf-8")
    before=original.read_bytes()
    cli=["node","tools/render.mjs","--project",str(original),"--split-depth","--fit-canvas","--out",str(directory)]
    report=json.loads(run(cli,check=True,capture_output=True,text=True).stdout)
    assert original.read_bytes()==before
    optimized=Path(report["path"])
    with ZipFile(optimized) as package:
        small=json.loads(package.read("effect.particles.json"))
        assert (small["width"],small["height"])==(112,136)
        assert small=={**source,"width":112,"height":136}
        trimmed=json.loads(package.read("atlas.json"))
        assert len(atlas["frames"])==len(trimmed["frames"])==24
        for name,raw in sheets.items():
            reduced=package.read(name)
            for a,b in zip(atlas["frames"],trimmed["frames"]):
                assert a["duration"]==b["duration"] and a["pivot"]==b["pivot"]
                r,s=a["frame"],b["frame"]
                crop={**s,"x":r["x"]+(r["w"]-s["w"])//2,"y":r["y"]+(r["h"]-s["h"])//2}
                assert png_region(raw,crop)==png_region(reduced,s)
    before=optimized.read_bytes()
    collision=run(["node","tools/render.mjs","--project",str(optimized),"--fit-canvas","--out",str(directory)],capture_output=True,text=True)
    assert collision.returncode and "preserve the input" in collision.stderr and optimized.read_bytes()==before
    page.set_input_files("#document-file",optimized)
    page.wait_for_function("vfxParticles.document.width===112 && vfxParticles.document.splitDepth===true")
    assert page.evaluate("vfxParticles.document")==small
    assert page.locator("#split-depth").is_checked()
    for scale in [1,2]:
        page.select_option("#preview-zoom",str(scale))
        assert page.locator("#particle-canvas").evaluate(
            "c=>[c.getBoundingClientRect().width,c.getBoundingClientRect().height]")==[112*scale,136*scale]
    page.close()


def hold_save_lock(page, key):
    page.evaluate("""key => {
      window.releaseTestLock = null;
      navigator.locks.request(key, () =>
        new Promise(resolve => { window.releaseTestLock = resolve; }));
    }""", key)
    page.wait_for_function("!!window.releaseTestLock")


def guided_conflict_flow(context, base):
    key = "pixel-vfx-studio.guided.v1"
    def rename(page, name):
        page.fill("#document-name", name)
        page.locator("#document-name").press("Tab")

    first, second = context.new_page(), context.new_page()
    for page in (first, second):
        page.goto(base + "/pages/guided.html")
        page.wait_for_function("!!window.vfxGuided")
    rename(first, "첫 번째 탭")
    first.wait_for_function("document.querySelector('#save-status').textContent === '브라우저에 저장됨'")
    primary = first.evaluate("vfxGuided.document")
    second.get_by_role("button", name="flash add", exact=True).click()
    second.wait_for_url("**/guided.html?draft=*")
    duplicate = second.evaluate("vfxGuided.document")
    assert primary["name"] != duplicate["name"]
    assert len(primary["cues"]) + 1 == len(duplicate["cues"])
    for page, expected in [(second, duplicate), (first, primary)]:
        page.reload()
        page.wait_for_function("!!window.vfxGuided")
        assert page.evaluate("vfxGuided.document") == expected
    # A reload can interrupt a save that is still waiting on the other tab.
    hold_save_lock(second, key)
    rename(first, "저장 중 새로고침")
    first.reload()
    first.wait_for_function("window.vfxGuided?.document.name === '저장 중 새로고침'")
    second.evaluate("window.releaseTestLock()")
    first.wait_for_function("document.querySelector('#save-status').textContent === '브라우저에 저장됨'")
    # Closing a tab destroys its sessionStorage. A fresh tab should see the
    # latest edit immediately, even while the durable merge is still queued.
    hold_save_lock(second, key)
    rename(first, "임시 이름")
    first.evaluate("crypto.randomUUID = () => 'ffffffff-ffff-4fff-8fff-ffffffffffff'")
    rename(first, "닫기 전 최종 이름")
    first.close()
    first = context.new_page()
    first.goto(base + "/pages/guided.html")
    first.wait_for_function("window.vfxGuided?.document.name === '닫기 전 최종 이름'")
    # Continue the recovered edit while the same lock is still held. The
    # descendant sorts before its parent if entries are ordered by UUID.
    first.evaluate("crypto.randomUUID = () => '00000000-0000-4000-8000-000000000001'")
    rename(first, "복구 후 이어서 수정")
    first.close()
    first = context.new_page()
    first.goto(base + "/pages/guided.html")
    first.wait_for_function("window.vfxGuided?.document.name === '복구 후 이어서 수정'")
    second.evaluate("window.releaseTestLock()")
    first.wait_for_function("document.querySelector('#save-status').textContent === '브라우저에 저장됨'")
    assert first.evaluate("k => JSON.parse(localStorage.getItem(k)).name", key) == "복구 후 이어서 수정"
    assert first.locator("#autosave-copies option").count() == 2

    other = context.new_page()
    other.goto(base + "/pages/guided.html")
    other.wait_for_function("window.vfxGuided?.document.name === '복구 후 이어서 수정'")
    hold_save_lock(second, key)
    for page, name in ((first, "동시 작업 A"), (other, "동시 작업 B")):
        rename(page, name)
        page.close()
    second.evaluate("window.releaseTestLock()")
    first = context.new_page()
    first.goto(base + "/pages/guided.html")
    first.wait_for_function("""() => {
      const key = 'pixel-vfx-studio.guided.v1';
      const names = Object.keys(localStorage).filter(k => k === key || k.startsWith(key + '.copy.'))
        .map(k => JSON.parse(localStorage.getItem(k)).name);
      return names.includes('동시 작업 A') && names.includes('동시 작업 B') &&
        !Object.keys(localStorage).some(k => k.startsWith(key + '.pending.'));
    }""")
    original_copy = second.evaluate("document.querySelector('#autosave-copies').value")
    second.close()
    first.select_option("#autosave-copies", value=original_copy)
    first.wait_for_url("**/guided.html?draft=" + original_copy.rsplit(".", 1)[-1])
    first.wait_for_function("!!window.vfxGuided")
    assert first.evaluate("vfxGuided.document") == duplicate
    # Older journals contained only before/after text. A continued edit of
    # a conflicting old revision should stay on that one recovered copy.
    primary_text = first.evaluate("""key => {
      const current = localStorage.getItem(key);
      const rename = name => JSON.stringify({...JSON.parse(current), name});
      const write = (id, base, text) => localStorage.setItem(key + '.pending.' + id,
        JSON.stringify({slot:key, base, text}));
      write('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', rename('예전 기본 작업'), rename('예전 초안'));
      write('11111111-1111-4111-8111-111111111111', rename('예전 초안'), rename('예전 초안 최종'));
      return current;
    }""", key)
    first.reload()
    first.wait_for_function("""key => {
      const copies = Object.keys(localStorage).filter(k => k.startsWith(key + '.copy.'));
      const names = copies.map(k => JSON.parse(localStorage.getItem(k)).name);
      return names.includes('예전 초안 최종') && !names.includes('예전 초안')
        && !Object.keys(localStorage).some(k => k.startsWith(key + '.pending.'));
    }""", arg=key)
    assert first.evaluate("k => localStorage.getItem(k)", key) == primary_text
    first.close()


def catalog_cue_flow(context, base, directory):
    page = context.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    stage = directory / "starter.zip"
    download(page, "#export-package", stage)
    cue = page.evaluate("vfxEasy.document.cues[0]")
    cli = ["node", "tools/render.mjs", "--project", str(stage)]
    description = json.loads(run([*cli, "--describe"], capture_output=True, text=True, check=True).stdout)
    item = description["cues"][0]
    assert item["id"] == cue["id"] and item["editScope"] == "cue" and item["values"] == cue["options"]
    assert any(spec["key"] == "studioScale" for spec in item["options"])
    set_range(page, '#inspector input[type="range"][data-option-key="studioScale"]', 1.4)
    edited = page.evaluate("vfxEasy.document")
    assert edited["cues"][0]["options"]["studioScale"] == 1.4
    game = directory / "fireball.zip"
    name = download(page, "#export-selected-particle", game)
    edits = directory / "fireball-edits.json"
    edits.write_text(json.dumps({"studioScale": 1.4}))
    args = [*cli, "--cue", cue["id"], "--edits", str(edits)]
    result = json.loads(run([*args, "--export-cue", "--out", str(directory / "cue-cli")],
                            capture_output=True, text=True, check=True).stdout)
    assert Path(result["path"]).name == name
    export = ["node", "tools/render.mjs", "--project", str(game), "--out", str(directory / "cue-reexport")]
    for flags in ([], ["--export-cue"], ["--cue", cue["id"], "--export-cue"]):
        path = Path(json.loads(run([*export, *flags], capture_output=True, text=True, check=True).stdout)["path"])
        assert path.name == name and path.read_bytes() == Path(result["path"]).read_bytes()
    assert run([*export, "--cue", "missing", "--export-cue"], capture_output=True).returncode != 0
    with ZipFile(game) as ui, ZipFile(result["path"]) as ai:
        assert json.loads(ui.read("effect.guided.json")) == edited
        for entry in ["effect.guided.json", "effect.vfx.json", "atlas.json"]:
            assert ui.read(entry) == ai.read(entry)
        assert png_samples(ui.read("atlas.png")) == png_samples(ai.read("atlas.png"))
    check_preview(context, game, directory / "fireball-preview")
    page.set_input_files("#document-file", stage)
    page.wait_for_function("vfxEasy.document.cues[0].options.studioScale === 1")
    page.set_input_files("#document-file", game)
    page.wait_for_function("vfxEasy.document.cues[0].options.studioScale === 1.4")
    assert page.evaluate("vfxEasy.document") == edited
    page.close()


def recover_previous_origin(context, base, directory):
    with studio_server(isolated=True) as old:
        page = context.new_page()
        page.goto(old + "/pages/advanced.html")
        page.fill("#project-name", "Recovered ice")
        page.locator("#project-name").press("Tab")
        page.wait_for_function("JSON.parse(localStorage.getItem('pixel-vfx-studio.project.v1'))?.name==='Recovered ice'")
        page.reload()
        page.click("#confirm-ok")
        page.wait_for_function("vfxStudio.project.name==='Recovered ice'")
        saved = directory / "old-work.vfx.json"
        download(page, "#save-project", saved)
        page.goto(base + "/pages/advanced.html")
        page.wait_for_function("!!window.vfxStudio")
        assert page.evaluate("vfxStudio.project.name") != "Recovered ice"
        page.set_input_files("#project-file", saved)
        page.click("#confirm-ok")
        page.wait_for_function("vfxStudio.project.name==='Recovered ice'")
        assert page.evaluate("vfxStudio.project") == json.loads(saved.read_text())
        page.goto(old)
        assert page.evaluate("JSON.parse(localStorage.getItem('pixel-vfx-studio.project.v1')).name") == "Recovered ice"
        page.close()


def advanced_autosave_flow(context, base):
    key = "pixel-vfx-studio.project.v1"
    url = base + "/pages/advanced.html"
    first, second = context.new_page(), context.new_page()
    first.goto(base)
    first.evaluate("key => localStorage.removeItem(key)", arg=key)
    first.goto(url)
    second.goto(url)
    for page, name in [(first, "Primary draft"), (second, "Second draft")]:
        page.locator("#project-name").fill(name)
        page.locator("#project-name").press("Tab")
        page.wait_for_function("""([key,name]) => Object.keys(localStorage).some(k =>
            (k===key || k.startsWith(key+'.copy.')) && JSON.parse(localStorage[k]).name===name)""", arg=[key,name])
    second.wait_for_url("**/advanced.html?draft=*")
    first.close()
    second.reload()
    second.locator("#confirm-ok").wait_for()
    assert second.evaluate("vfxStudio.project.name") != "Second draft"
    second.click("#confirm-ok")
    second.wait_for_function("vfxStudio.project.name==='Second draft'")
    second.click("#open-skill-recipe")
    second.wait_for_url("**/recipe.html?from=effect")
    second.click("#source-current")
    second.click("#trust-ok")
    second.wait_for_function("vfxRecipe.recipe.assets.at(-1).project.name==='Second draft'")
    assert second.evaluate("key => JSON.parse(localStorage.getItem(key)).name", arg=key) == "Primary draft"
    second.goto(url)
    second.click("#confirm-cancel")
    second.locator("#project-name").fill("Fresh work")
    second.locator("#project-name").press("Tab")
    second.wait_for_url("**/advanced.html?draft=*")
    assert second.evaluate("key => JSON.parse(localStorage.getItem(key)).name", arg=key) == "Primary draft"
    second.close()


def particle_autosave_flow(context, base):
    key = "pixel-vfx-studio.particle-lab.v1"
    url = base + "/pages/particles.html"
    first, second = context.new_page(), context.new_page()
    first.goto(url)
    first.wait_for_function("!!window.vfxParticles")
    set_range(first, "#view-elevation", 45)
    first.wait_for_function("key => JSON.parse(localStorage.getItem(key))?.viewElevation === 45", arg=key)
    second.goto(url)
    second.wait_for_function("window.vfxParticles?.document.viewElevation === 45")
    hold_save_lock(second, key)
    set_range(first, "#view-elevation", 67)
    first.reload()
    first.wait_for_function("window.vfxParticles?.document.viewElevation === 67")
    set_range(first, "#view-elevation", 72)
    first.close()
    first = context.new_page()
    first.goto(url)
    first.wait_for_function("window.vfxParticles?.document.viewElevation === 72")
    second.evaluate("window.releaseTestLock()")
    first.wait_for_function("key => JSON.parse(localStorage.getItem(key)).viewElevation === 72", arg=key)
    second.locator("#document-name").evaluate("""el => {
        el.value='별도 파티클 작업'; el.dispatchEvent(new Event('change'));
    }""")
    second.wait_for_url("**/particles.html?draft=*")
    second.reload()
    second.wait_for_function("window.vfxParticles?.document.name === '별도 파티클 작업'")
    assert second.evaluate("vfxParticles.document.viewElevation") == 45
    second.select_option("#autosave-copies", value=key)
    second.wait_for_function("window.vfxParticles?.document.viewElevation === 72")
    first.close()
    second.close()


def recipe_autosave_flow(context, base):
    key = "pixel-vfx-studio.recipe.v1"
    url = base + "/pages/recipe.html"
    first, second = context.new_page(), context.new_page()
    for page in (first, second):
        page.goto(url)
        page.wait_for_function("!!window.vfxRecipe")
    original = first.locator("#recipe-name").input_value()
    first.fill("#recipe-name", "작업 A")
    first.locator("#recipe-name").press("Tab")
    first.wait_for_function("k => JSON.parse(localStorage.getItem(k))?.name === '작업 A'", arg=key)
    phase = second.get_by_label("본체 단계 이름", exact=True)
    phase.fill("작업 B")
    phase.press("Tab")
    second.wait_for_url("**/recipe.html?draft=*")
    for page in (first, second):
        page.reload()
        page.click("#trust-ok")
    assert first.locator("#recipe-name").input_value() == "작업 A"
    assert second.locator("#recipe-name").input_value() == original
    assert phase.input_value() == "작업 B"
    second.select_option("#autosave-copies", value=key)
    second.click("#trust-cancel")
    second.fill("#recipe-name", "복원 거절 후 편집")
    second.locator("#recipe-name").press("Tab")
    second.wait_for_url("**/recipe.html?draft=*")
    assert second.evaluate("k => JSON.parse(localStorage.getItem(k)).name", key) == "작업 A"
    assert second.locator("#autosave-copies option").count() == 3
    first.close()
    second.close()


def particle_frame_boundaries(context, base):
    page = context.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/pages/particles.html")
    page.wait_for_function("!!window.vfxParticles")
    doc = page.evaluate("vfxParticles.document")
    doc["name"], doc["fps"] = "Timing sample", 30
    doc["emitters"] = doc["emitters"][:1]
    doc["emitters"][0]["options"].update(delay=.14, mode="burst", life=3, lifeVariation=0,
                                         fadeIn=0, fadeOut=0, speed=0, gravity=0)
    page.set_input_files("#document-file", {"name":"sample.json", "mimeType":"application/json",
                                           "buffer":json.dumps(doc).encode()})
    page.wait_for_function("vfxParticles.document.name === 'Timing sample'")
    page.select_option("#background", "transparent")
    page.set_viewport_size({"width":390, "height":844})
    page.click("#show-tools")
    row = page.locator(".timing-row")
    row.press("Enter")
    assert page.evaluate("vfxParticles.time") == 5 / 30
    row.locator(".timing-track").click(position={"x":1,"y":1})
    assert page.evaluate("vfxParticles.time") < .14
    before_duration = page.evaluate("vfxParticles.project.duration")
    page.click("#show-library")
    page.fill("#material-search", "native-smoke")
    page.click('button.material[data-preset="native-smoke"]')
    page.select_option("#candidate-operation", "replace")
    set_range(page, "#candidate-seek", 2.9)
    page.wait_for_function("vfxParticles.candidate?.ready")
    assert abs(float(page.locator("#candidate-seek").get_attribute("max")) - (before_duration - 1/30)) < 1e-9
    has_pixels = "c => c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((a,i) => i%4===3 && a>0)"
    assert page.locator("#candidate-before").evaluate(has_pixels)
    assert not page.locator("#candidate-canvas").evaluate(has_pixels)
    page.click("#add-material")
    assert page.evaluate("vfxParticles.project.duration") < 2.9
    assert abs(page.evaluate("vfxParticles.project.duration - vfxParticles.time") - 1/30) < 1e-9
    page.close()


def check_angle_presets(page, group, slider):
    buttons = page.locator(group + " [data-angle]")
    presets = [0, 15, 30, 45, 60, 90]
    assert buttons.evaluate_all("els => els.map(el => +el.dataset.angle)") == presets
    assert page.locator(group).evaluate("el => el.scrollWidth <= el.clientWidth")
    for value in presets:
        page.click(f'{group} [data-angle="{value}"]')
        assert page.input_value(slider) == str(value)
        assert page.locator(group + ' [aria-pressed="true"]').get_attribute('data-angle') == str(value)
    page.locator(slider).press("ArrowLeft")
    assert page.input_value(slider) == "89"
    assert page.locator(group + ' [aria-pressed="true"]').count() == 0


def particle_flow(context, base, directory):
    page = context.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/pages/particles.html")
    page.select_option("#composition-example", "landing-shockwave")
    page.click("#apply-example")
    assert page.locator("#view-elevation").input_value() == "45"
    check_angle_presets(page, "#angle-shortcuts", "#view-elevation")
    set_range(page, "#view-elevation", 30)
    assert page.evaluate("vfxParticles.document.viewElevation") == 30
    page.get_by_role("button", name="사선 45°", exact=True).click()
    set_range(page, "#seek", 0)
    start, end = page.locator("#preview-range input[type=number]").all()
    for control, value in [(start, "0.15"), (end, "0.40")]:
        control.fill(value)
        control.press("Tab")
    page.select_option("#preview-speed", "0.5")
    page.locator("#preview-range input[type=checkbox]").check()
    page.click("#play")
    page.wait_for_function("vfxParticles.time > .32 && vfxParticles.time < .40")
    page.wait_for_function("vfxParticles.time >= .15 && vfxParticles.time < .2")
    page.locator("#preview-range input[type=checkbox]").uncheck()
    page.select_option("#preview-speed", "1")
    set_range(page, "#seek", 0.25)
    page.check("#show-character-guide")
    page.wait_for_function("document.querySelector('#character-guide').naturalWidth > 0")
    page.locator('#material-search').fill("native-smoke")
    page.locator('button.material[data-preset="native-smoke"]').click()
    page.select_option("#candidate-operation", "replace")
    page.wait_for_function("window.vfxParticles.candidate?.ready")
    page.wait_for_function("""() => document.querySelector('#candidate-before').toDataURL() ===
      document.querySelector('#particle-canvas').toDataURL()""")
    set_range(page, "#candidate-seek", 0.5)
    page.wait_for_function("window.vfxParticles.candidate?.ready")
    preview = page.locator("#candidate-canvas").evaluate("el=>el.toDataURL()")
    page.click("#add-material")
    page.wait_for_function("png => document.querySelector('#particle-canvas').toDataURL() === png", arg=preview)
    assert page.evaluate("vfxParticles.time") == 0.5
    assert len(page.evaluate("vfxParticles.document.emitters")) == 3
    page.uncheck("#show-character-guide")
    page.click("#undo")
    page.set_viewport_size({"width": 390, "height": 844})
    page.click("#show-tools")
    assert page.locator(".transport").evaluate("el => el.scrollWidth <= el.clientWidth")
    assert page.locator(".preview-options").evaluate("el => el.scrollWidth <= el.clientWidth")
    original = page.evaluate("vfxParticles.document")
    cli = run(["node", "tools/render.mjs", "--effect", "landing-shockwave", "--describe", "--inspect-canvas"],
              check=True, capture_output=True, text=True)
    fit = json.loads(cli.stdout)["canvasFit"]["recommended"]
    page.click("#inspect-size")
    page.locator("#apply-size").wait_for()
    assert page.evaluate("vfxParticles.document") == original
    assert f'{fit["width"]}×{fit["height"]}' in page.locator("#size-report").inner_text()
    page.click("#apply-size")
    assert page.evaluate("[vfxParticles.document.width,vfxParticles.document.height]") == [fit["width"],fit["height"]]
    page.click("#undo")
    assert page.evaluate("vfxParticles.document") == original
    assert page.locator("#apply-size").is_hidden()
    page.evaluate("""() => {
      document.querySelector('#inspect-size').click();
      const angle=document.querySelector('#view-elevation');
      angle.value=30;angle.dispatchEvent(new Event('input'));angle.dispatchEvent(new Event('change'));
    }""")
    assert page.locator("#apply-size").is_hidden()
    assert page.locator("#inspect-size").is_enabled()
    page.click("#undo")
    assert page.evaluate("vfxParticles.document") == original
    set_range(page, "#seek", 0)
    assert page.locator("#prev-frame").is_disabled()
    page.click("#next-frame")
    assert page.locator("#frame-number").inner_text() == "2 / 24"
    assert page.evaluate("vfxParticles.time") == 1 / 24
    one_frame, game = directory / "frame-two.png", directory / "frame-check.zip"
    download(page, "#export-frame", one_frame)
    download(page, "#export-ready", game)
    with ZipFile(game) as package:
        frame = json.loads(package.read("atlas.json"))["frames"][1]["frame"]
        single = {**frame, "x":0, "y":0}
        assert png_region(one_frame.read_bytes(), single) == png_region(package.read("atlas.png"), frame)
    page.click("#prev-frame")
    assert page.locator("#frame-number").inner_text() == "1 / 24"
    page.select_option("#background", "transparent")
    set_range(page, "#seek", page.evaluate("vfxParticles.project.duration"))
    page.wait_for_function("document.querySelector('#scene-stats').textContent.includes('프레임 비어 있음')")
    baseline = directory / "without-guide.png"
    download(page, "#export-frame", baseline)
    history = page.evaluate("vfxParticles.historyLength")
    page.check("#show-character-guide")
    page.wait_for_function("""() => {
      const c = document.querySelector('#particle-canvas'), ctx = c.getContext('2d');
      const x = Math.floor(c.width / 2), y = Math.floor(c.height / 2);
      return ctx.getImageData(x, y, 1, 1).data[3] === 255 &&
             ctx.getImageData(x, y - 19, 1, 1).data[3] > 0;
    }""")
    assert page.evaluate("vfxParticles.historyLength") == history
    with_guide = directory / "with-guide.png"
    download(page, "#export-frame", with_guide)
    assert baseline.read_bytes() == with_guide.read_bytes()
    page.uncheck("#show-character-guide")
    page.wait_for_function("""() => {
      const c = document.querySelector('#particle-canvas');
      return c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] === 0;
    }""")
    page.get_by_role("button", name="상승 불티 한 겹 앞으로", exact=True).click()
    assert page.get_by_role("button", name="상승 불티 한 겹 앞으로", exact=True).is_disabled()
    original = page.evaluate("vfxParticles.document")
    assert original["viewElevation"] == 45 and original["id"] == "landing-shockwave"
    assert [e["name"] for e in original["emitters"]] == ["충격파 테두리", "바닥 먼지", "상승 불티"]
    assert page.locator("#layer-list .layer").evaluate_all("rows => rows.every(r => r.scrollWidth <= r.clientWidth)")
    page.select_option("#placement-stage", "impact")
    page.click("#place-in-stage")
    page.wait_for_url("**/pages/easy.html*")
    page.click("#edit-nodes")
    assert page.locator("#node-angle").input_value() == "45"
    check_angle_presets(page, "#node-angle-shortcuts", "#node-angle")
    page.get_by_role("button", name="탑뷰 90°", exact=True).click()
    page.click("#node-apply")
    original["viewElevation"] = 90
    archive = directory / "particle.zip"
    download(page, "#export-selected-particle", archive)
    with ZipFile(archive) as package:
        saved = json.loads(package.read("effect.particles.json"))
        browser_atlas = png_samples(package.read("atlas.png"))
    assert saved["stageSourceId"]
    assert {k: v for k, v in saved.items() if k != "stageSourceId"} == original
    cli = run(["node", "tools/render.mjs", "--project", str(archive), "--out", str(directory / "cli")],
              check=True, capture_output=True, text=True)
    with ZipFile(json.loads(cli.stdout)["path"]) as cli_package:
        assert png_samples(cli_package.read("atlas.png")) == browser_atlas
    check_preview(context, archive, directory / "particle-preview")
    page.goto(base + "/pages/particles.html")
    page.set_input_files("#document-file", archive)
    page.wait_for_function("id => window.vfxParticles?.document.stageSourceId === id", arg=saved["stageSourceId"])
    assert page.evaluate("vfxParticles.document") == saved
    page.close()


def easy_edit_precision(context, base):
    page = context.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/pages/easy.html")
    page.click("#edit-nodes")
    scale = page.locator('[data-node-option="studioScale"]')
    scale.fill("99")
    page.click("#node-apply")
    assert page.locator("#node-editor").evaluate("el => el.open")
    assert scale.evaluate("el => document.activeElement === el && el.value === '99'")
    assert page.locator("#undo").is_disabled()
    scale.fill("1")
    page.click("#node-apply")
    assert not page.locator("#node-editor").evaluate("el => el.open")
    assert page.locator("#undo").is_disabled()
    page.click("#edit-nodes")
    scale.fill("1.5")
    page.click("#node-apply")
    assert page.evaluate("vfxEasy.document.cues[0].options.studioScale") == 1.5
    set_range(page, '#inspector [data-option-key="studioScale"]', 1.8)
    page.click("#edit-nodes")
    assert float(scale.input_value()) == 1.8
    page.locator('[data-node-option="studioOpacity"]').fill("0.7")
    page.click("#node-apply")
    options = page.evaluate("vfxEasy.document.cues[0].options")
    assert options["studioScale"] == 1.8 and options["studioOpacity"] == 0.7
    page.click("#inspector .advanced summary")
    x, y = (page.get_by_label(label, exact=True) for label in ["가로 위치","세로 위치"])
    x.fill("31")
    x.press("Tab")
    assert y.evaluate("el => document.activeElement === el")
    x.fill("")
    x.press("Tab")
    assert x.input_value() == "31" and page.evaluate("vfxEasy.document.cues[0].offsetX") == 31
    x.fill("0")
    x.press("Tab")
    assert page.evaluate("vfxEasy.document.cues[0].offsetX") == 0
    assert page.locator("#inspector .advanced").evaluate("el => el.open")
    page.wait_for_function("window.vfxEasy.stats?.colorPixels > 0")
    assert y.evaluate("""el => {
      const canvas = document.querySelector('#easy-canvas'), before = canvas.toDataURL();
      el.value = '4';
      el.dispatchEvent(new Event('change', {bubbles:true}));
      return canvas.toDataURL() === before && vfxEasy.document.cues[0].offsetY === 4;
    }"""), "keep the displayed frame until the worker delivers the replacement"
    # The starter projectile follows the target until its end. Test precision
    # with an explicit finite clip so the displayed duration is meaningful.
    assert "종료까지 반복" in page.locator("#stage-list .cue").inner_text()
    page.select_option('[aria-label="레이어 재생"]', "once")
    page.get_by_label("보이는 시간 (초)", exact=True).fill("0.05")
    page.get_by_role("button", name="쏠 때 효과 추가").click()
    assert page.locator("#picker").evaluate("el => el.open"), "one click after committing a field must open the picker"
    page.click("#cancel-pick")
    assert "0.05초" in page.locator("#stage-list .cue").inner_text()
    page.click("#edit-nodes")
    node_time = page.locator("#node-time")
    assert 0 <= float(node_time.input_value()) < 0.05
    node_time.press("End")
    assert 0 <= float(node_time.input_value()) < 0.05
    page.wait_for_function("""() => {
      const c = document.querySelector('#node-canvas');
      const rgba = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return rgba.some((v,i) => i%4 === 0 && v !== 16 && rgba[i+3] === 255);
    }""")
    page.click("#node-close")
    doc = page.evaluate("vfxEasy.document")
    doc["cues"][0].update(trigger="contact", attachment="follow")
    page.set_input_files("#document-file", {"name":"follow.guided.json", "mimeType":"application/json",
                                            "buffer":json.dumps(doc).encode()})
    page.wait_for_function("vfxEasy.document.cues[0].trigger === 'contact'")
    assert "접촉과 동시에 대상이 종료" in page.locator("#preview-message").inner_text()
    page.close()


def skeleton_flow(context, base, directory):
    page = context.new_page()
    page.goto(base + "/")
    page.click("#studio-tools summary")
    page.get_by_role("link", name="뼈대 편집기", exact=False).click()
    page.wait_for_function("""() => {
      const c = document.querySelector('#preview');
      return c.dataset.frame && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v => v);
    }""")
    page.locator("#play").click()
    page.wait_for_function("document.querySelector('#preview').dataset.frame !== '15'")
    page.locator("#play").click()
    page.select_option("#bone", "sword")
    set_range(page, "#frame", 0)
    page.wait_for_function("document.querySelector('#preview').dataset.frame === '0'")
    pose = page.locator("#preview").evaluate("c => c.toDataURL()")
    marker = page.locator("#marker").get_attribute("style")
    page.fill("#angle", "30")
    page.locator("#angle").press("Tab")
    page.wait_for_function("png => document.querySelector('#preview').toDataURL() !== png", arg=pose)
    page.click("#remove-key")
    page.wait_for_function("png => document.querySelector('#preview').toDataURL() === png", arg=pose)
    assert page.locator("#marker").get_attribute("style") == marker
    assert page.locator("#angle").input_value() == "0" and page.locator("#keys button").count() == 0
    restored_pose = directory / "restored-pose.skeleton.json"
    download(page, "#save", restored_pose)
    assert json.loads(restored_pose.read_text()) == json.loads(Path("docs/examples/sword-swing.skeleton.json").read_text())
    set_range(page, "#frame", 15)
    page.locator("#angle").fill("33")
    page.locator("#angle").press("Tab")
    lock_page = context.new_page()
    lock_page.goto(base)
    hold_save_lock(lock_page, "pixel-vfx-studio.skeleton.v1")
    page.select_option("#socket", "hand")
    document = directory / "edited.skeleton.json"
    download(page, "#save", document)
    saved = json.loads(document.read_text(encoding="utf-8"))
    assert saved["attachment"]["bone"] == "hand"
    page.close()
    page = context.new_page()
    page.goto(base + "/pages/skeleton.html")
    page.wait_for_function("document.querySelector('#socket').value === 'hand'")
    lock_page.close()
    page.wait_for_function("document.querySelector('#save-status').textContent === '브라우저에 저장됨'")
    page.reload()
    page.wait_for_function("document.querySelector('#socket').value === 'hand'")
    restored = directory / "autosaved.skeleton.json"
    download(page, "#save", restored)
    assert json.loads(restored.read_text(encoding="utf-8")) == saved
    keys = saved["bones"][2]["tracks"]["angle"]
    assert [(k["time"], k["value"]) for k in keys] == [(0, 0), (15/24, 33)]
    archive = directory / "skeleton.zip"
    download(page, "#export", archive)
    check_preview(context, archive, directory / "skeleton-preview")
    for path in [document, archive]:
        page.select_option("#socket", "sword")
        page.set_input_files("#file", path)
        page.wait_for_function("document.querySelector('#socket').value === 'hand'")
        again = directory / "reopened.json"
        download(page, "#save", again)
        assert json.loads(again.read_text(encoding="utf-8")) == saved
    out = directory / "cli"
    run(["node", "tools/render.mjs", "--project", str(archive), "--out", str(out)], check=True)
    with ZipFile(archive) as browser_zip, ZipFile(next(out.glob("*.zip"))) as cli_zip:
        assert json.loads(browser_zip.read("atlas.json")) == json.loads(cli_zip.read("atlas.json"))
        assert browser_zip.read("effect.skeleton.json") == cli_zip.read("effect.skeleton.json")
        assert png_samples(browser_zip.read("atlas.png")) == png_samples(cli_zip.read("atlas.png"))
    page.select_option("#placement-stage", "impact")
    page.click("#place-stage")
    page.wait_for_function("window.vfxEasy?.document.schema === 'vfx-studio/guided-authoring@3'")
    stage = page.evaluate("vfxEasy.document")
    cue = next(c for c in stage["cues"] if c["id"] == page.evaluate("vfxEasy.selectedId"))
    source_id = cue["effect"]
    assert (cue["phase"], cue["trigger"]) == ("impact", "contact")
    assert next(s["document"] for s in stage["sources"] if s["id"] == source_id) == saved
    assert any("emitters" in s["document"] for s in stage["sources"])

    page.click("#edit-nodes")
    page.locator('[data-node-option="frame"]').fill("12")
    page.locator('[data-node-option="frame"]').press("Tab")
    page.click("#node-apply")
    updated = page.evaluate("vfxEasy.document")
    expected = {**saved, "impact": {"frame": 12}}
    assert next(s["document"] for s in updated["sources"] if s["id"] == source_id) == expected
    page.get_by_role("button", name="쏠 때 효과 추가").click()
    page.locator("#particle-picks").get_by_role("button", name=saved["name"], exact=True).click()
    page.click("#confirm-pick")
    page.click("#edit-nodes")
    page.get_by_role("button", name="연결 끊기", exact=True).click()
    page.click("#node-local")
    muted = page.evaluate("vfxEasy.document")
    assert muted["sources"] == updated["sources"]
    assert muted["cues"][-1]["effect"] == source_id and not muted["cues"][-1]["enabled"]
    assert next(c for c in muted["cues"] if c["id"] == cue["id"])["enabled"]
    page.click("#undo")
    page.click("#edit-nodes")
    page.locator('[data-node-option="frame"]').fill("7")
    page.click("#node-local")
    variant = page.evaluate("vfxEasy.document")
    variant_id = variant["cues"][-1]["effect"]
    assert variant_id != source_id and len(variant["sources"]) == len(updated["sources"]) + 1
    assert next(s["document"] for s in variant["sources"] if s["id"] == source_id) == expected
    assert next(s["document"]["impact"]["frame"] for s in variant["sources"] if s["id"] == variant_id) == 7
    page.click("#undo")
    page.click("#undo")
    page.locator(f'#stage-list [data-cue-id="{cue["id"]}"]').click()
    assert page.evaluate("vfxEasy.document") == updated
    guided = directory / "mixed.guided.json"
    download(page, "#save-document", guided)
    assert json.loads(guided.read_text(encoding="utf-8")) == updated

    stage_zip = directory / "stage.zip"
    assert download(page, "#export-package", stage_zip) == "stage-" + updated["id"] + ".zip"
    with ZipFile(stage_zip) as game:
        assert json.loads(game.read(updated["id"] + ".guided.json")) == updated
        recipe = json.loads(game.read(updated["id"] + ".skill.json"))
        assert any(b["id"] == cue["id"] and b["trigger"] == "contact" for b in recipe["bindings"])
    selected = directory / "selected.zip"
    download(page, "#export-selected-particle", selected)
    with ZipFile(selected) as game:
        assert json.loads(game.read("effect.skeleton.json")) == {**expected, "stageSourceId": source_id}
    # Load the saved file in a fresh editor with no autosaved document.
    page.evaluate("localStorage.removeItem('pixel-vfx-studio.easy.v1')")
    page.reload()
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_input_files("#document-file", stage_zip)
    page.wait_for_function("window.vfxEasy?.document.schema === 'vfx-studio/guided-authoring@3'")
    assert page.evaluate("vfxEasy.document") == updated

    advanced = context.new_page()
    advanced.on("dialog", lambda dialog: dialog.accept())
    advanced.goto(base + "/pages/guided.html")
    advanced.evaluate("""() => {
      const transfer = document.createElement('input');
      transfer.type = 'file';
      transfer.id = 'qa-drop-source';
      document.body.append(transfer);
    }""")
    advanced.set_input_files("#qa-drop-source", stage_zip)
    advanced.locator("#qa-drop-source").evaluate("""el => {
      const transfer = new DataTransfer();
      transfer.items.add(el.files[0]);
      document.body.dispatchEvent(new DragEvent('drop', {dataTransfer:transfer, bubbles:true, cancelable:true}));
    }""")
    advanced.wait_for_function("window.vfxGuided?.document.schema === 'vfx-studio/guided-authoring@3'")
    assert advanced.evaluate("vfxGuided.document") == updated
    advanced.set_input_files("#document-file", selected)
    advanced.wait_for_function("document.querySelector('#notice').textContent.includes('없습니다')")
    assert advanced.evaluate("vfxGuided.document") == updated
    advanced.close()

    rig = next(s["document"] for s in updated["sources"] if s["id"] == source_id)
    rig.update(fps=4, frameCount=120, impact={"frame": 119})
    for bone in rig["bones"]:
        bone.pop("tracks", None)
    next(c for c in updated["cues"] if c["id"] == cue["id"]).update(delay=3, duration=30)
    guided.write_text(json.dumps(updated, ensure_ascii=False), encoding="utf-8")
    page.set_input_files("#document-file", guided)
    page.wait_for_function("Number(document.querySelector('#seek').max) >= 34.2")
    set_range(page, "#seek", 33.95)
    page.wait_for_function("""id => window.vfxEasy.state?.impacts.some(
      hit => hit.bindingId === id && Math.abs(hit.age - 29.75) < 0.001
    ) && window.vfxEasy.stats.colorPixels > 0""", arg=cue["id"])
    page.close()


def decode_rows(stream, width):
    stride = width * 4
    rows = []
    for offset in range(0, len(stream), stride + 1):
        assert stream[offset] == 1
        row = bytearray(stream[offset + 1:offset + 1 + stride])
        for i in range(4, stride):
            row[i] = (row[i] + row[i - 4]) & 255
        rows.append(row)
    return rows


def check_animation(png, sheet, frames):
    header, data = png_samples(sheet)
    rows = decode_rows(data, unpack_from(">I", header)[0])
    offset, index, elapsed = 8, 0, 0
    while offset < len(png):
        size, kind = unpack_from(">I4s", png, offset)
        chunk = png[offset + 8:offset + 8 + size]
        if kind == b"acTL":
            assert unpack_from(">II", chunk) == (len(frames), 0)
        if kind == b"fcTL":
            num, den = unpack_from(">HH", chunk, 20)
            elapsed += 1000 * num / den
            assert abs(elapsed - sum(f["duration"] for f in frames[:index + 1])) <= .501
        if kind in (b"IDAT", b"fdAT"):
            frame = frames[index]["frame"]
            x, y, w, h = (frame[k] for k in ("x", "y", "w", "h"))
            source = decode_rows(decompress(chunk if kind == b"IDAT" else chunk[4:]), w)
            assert len(source) == h
            assert all(row == rows[y + j][4*x:4*(x+w)] for j,row in enumerate(source))
            index += 1
        offset += size + 12
    assert index == len(frames)


def combat_flow(context, base, archive, cli_json, cli_png):
    page = context.new_page()
    page.clock.install(time="2026-01-01T00:00:00Z")
    page.clock.pause_at("2026-01-01T00:00:01Z")
    page.add_init_script("""const draw=CanvasRenderingContext2D.prototype.drawImage;
      const fill=CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
        if(this.canvas.id==='field' && w===480 && h===216)window.sprites=[];
        return fill.call(this,x,y,w,h);
      };
      CanvasRenderingContext2D.prototype.drawImage=function(image,x,y,w,h,...args){
        if(this.canvas.id==='field' && args.length===4)window.sprites.push([w,h,...args]);
        return draw.call(this,image,x,y,w,h,...args);
      };""")
    page.goto(base+"/pages/combat.html")
    page.locator("#cast:enabled").wait_for()
    page.set_input_files("#sheet",archive)
    page.get_by_text("폭발 1.14초",exact=False).wait_for()
    field=page.locator("#field")
    def fire(kind):
        page.select_option("#skill",kind)
        page.locator("#cast").dispatch_event("click")
    for kind in ["ice","bolt","sword"]:
        fire(kind)
    page.clock.run_for(224)
    sizes=page.evaluate("sprites.map(s=>s.slice(0,2))")
    for dimensions in [[224,224],[96,64],[96,32],[160,160]]:
        assert dimensions in sizes, sizes
    assert page.locator("#score").text_content()=="명중 0 / 사용 3"
    page.clock.run_for(540)
    sizes=page.evaluate("sprites.map(s=>s.slice(0,2))")
    assert [96,64] not in sizes and [96,32] in sizes
    assert page.locator("#score").text_content()=="명중 2 / 사용 3"
    page.clock.run_for(290)
    assert page.locator("#score").text_content()=="명중 2 / 사용 3"
    page.clock.run_for(120)
    assert page.locator("#score").text_content()=="명중 3 / 사용 3"
    page.clock.run_for(1600)
    assert page.evaluate("sprites.length")==0
    before=field.evaluate("c=>c.toDataURL()")
    page.locator("#light").check()
    page.clock.run_for(32)
    bright=field.evaluate("c=>c.toDataURL()")
    assert before!=bright
    page.set_input_files("#sheet",[cli_png,cli_json])
    page.wait_for_function("document.querySelector('#sheet').files.length===0",polling=10)
    assert "폭발 1.14초" in page.locator("#status").text_content()
    fire("ice")
    page.clock.run_for(360)
    assert bright!=field.evaluate("c=>c.toDataURL()")
    page.select_option("#skill","bolt")
    field.dispatch_event("pointerdown",{"clientX":1,"clientY":1})
    page.clock.run_for(2100)
    assert page.locator("#score").text_content()=="명중 4 / 사용 5"
    page.close()


def ice_export_flow(context, base, directory):
    page = context.new_page()
    page.goto(Path("index.html").resolve().as_uri())
    page.locator("#local-start").wait_for()
    page.click("#studio-tools summary")
    assert page.get_by_role("link",name="첫 효과 만들기",exact=False).get_attribute("href").startswith("http://127.0.0.1:4181/")
    page.goto(base + "/")
    assert page.locator("#local-start").is_hidden()
    page.click("#studio-tools summary")
    page.get_by_role("link",name="첫 효과 만들기",exact=False).click()
    page.locator("#ice-lesson").wait_for()
    page.locator("#param-burstTime").fill("1.14")
    page.locator("#param-burstTime").press("Tab")
    assert page.evaluate("vfxStudio.project.params.pillarHeight") == 82
    assert page.evaluate("vfxStudio.project.params.burstTime") == 1.14
    start, end = page.locator("#preview-range input[type=number]").all()
    for control, value in [(start,"0.8"), (end,"1.3")]:
        control.fill(value)
        control.press("Tab")
    page.select_option("#playback-speed","0.5")
    page.locator("#preview-range input[type=checkbox]").check()
    page.wait_for_function("vfxStudio.time > 1.19 && vfxStudio.time < 1.3")
    page.wait_for_function("vfxStudio.time >= .8 && vfxStudio.time < .93")
    page.locator("#export-open").click()
    archive = directory / "ice.zip"
    download(page, "#export-atlas", archive)
    with ZipFile(archive) as package:
        metadata = json.loads(package.read("ice-pillar-burst.composite.json"))
        sheet = package.read(metadata["meta"]["image"])
    assert len(metadata["frames"]) == 48
    assert metadata["meta"]["vfx"]["durationMs"] == 2000
    assert metadata["meta"]["vfx"]["options"]["burstTime"] == 1.14
    page.locator("#sheet-result summary").click()
    page.wait_for_function("""() => {
      const c=document.querySelector('#sheet-result canvas');
      return c.width===224 && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x);
    }""")
    motion = directory / "ice.apng"
    assert download(page, "#sheet-result button", motion).endswith(".apng")
    check_animation(motion.read_bytes(), sheet, metadata["frames"])
    edits = directory / "ice-params.json"
    edits.write_text('{"burstTime":1.14}', encoding="utf-8")
    cli = ["node","tools/render.mjs","--preset","ice-pillar-burst","--edits",str(edits)]
    description = json.loads(run([*cli,"--describe"],capture_output=True,text=True,check=True).stdout)
    assert description["params"] == metadata["meta"]["vfx"]["options"]
    out = directory / "ice-cli"
    run([*cli,"--out",str(out)],capture_output=True,text=True,check=True)
    cli_meta = json.loads((out / "ice-pillar-burst.composite.json").read_text())
    cli_image = (out / cli_meta["meta"]["image"]).read_bytes()
    with context.browser.new_context(viewport={"width":1536,"height":1000}) as game:
        game_errors=[]
        game.on("page",lambda p:p.on("pageerror",lambda e:game_errors.append(str(e))))
        combat_flow(game,base,archive,out/"ice-pillar-burst.composite.json",out/cli_meta["meta"]["image"])
        assert not game_errors,game_errors
    # The CLI and UI use different packing defaults. Compare unpacked frame pixels.
    def unpack_frames(image, meta):
        header, data = png_samples(image)
        rows = decode_rows(data, unpack_from(">I",header)[0])
        pixels = []
        for info in meta["frames"]:
            x,y,w,h = (info["frame"][k] for k in ("x","y","w","h"))
            pixels.append(b"".join(row[4*x:4*(x+w)] for row in rows[y:y+h]))
        return pixels

    assert unpack_frames(sheet, metadata) == unpack_frames(cli_image, cli_meta)
    comparison = json.loads(run([*cli, "--compare", "--times", "0.5,1,1.14", "--out", str(directory)],
                                capture_output=True, text=True, check=True).stdout)
    assert comparison["changedSampleIndices"] == [1, 2]
    search = json.loads(run(["node", "tools/render.mjs", "--search", "얼음 기둥 폭발"],
                            capture_output=True, text=True, check=True).stdout)
    hit = search["results"][0]
    assert hit["id"] == "ice-pillar-burst" and hit["matchedTerms"] == ["얼음", "기둥"]
    comparison = json.loads(run([*hit["next"]["scan"], "--out", str(directory)], input=edits.read_text(),
                                capture_output=True, text=True, check=True).stdout)
    scan = comparison["scan"]
    assert scan["comparedFrameCount"] == len(metadata["frames"])
    changed = [comparison["timesSeconds"][i] for i in comparison["changedSampleIndices"]]
    assert scan["firstChangeSeconds"] in changed and scan["peakChangeSeconds"] in changed
    assert comparison["parameterChanges"]["burstTime"]=={"from":.94,"to":1.14,"unit":"초"}
    page.locator("#param-burstTime").fill("1.30")
    page.locator("#param-burstTime").press("Tab")
    page.set_input_files("#project-file",archive)
    page.locator("#confirm-ok").click()
    page.wait_for_function("vfxStudio.project.params.burstTime === 1.14")
    page.set_input_files("#project-file", comparison["project"])
    page.locator("#confirm-ok").click()
    # Both inputs have the same burstTime. Wait for the validation worker to
    # finish the second import before replacing the file with short-alpha.
    page.wait_for_function("!document.querySelector('#project-file').files.length && vfxStudio.project.params.burstTime === 1.14")
    assert page.evaluate("vfxStudio.project") == json.loads(Path(comparison["project"]).read_text())

    # A 0.1 ms tail merges into frame three. Both export buttons must keep
    # the same straight-alpha RGB bytes, including nearly transparent pixels.
    short = {"schema":"vfx-studio/project@1", "id":"short-alpha", "name":"Short alpha",
             "width":8, "height":8, "fps":30, "duration":.1001, "seed":42,
             "source":"return {layers:[{id:'dot',draw(p,t){p.blend(Math.round(t*30)%4,0,fx.hex('#804020'),.02);}}]}"}
    source = directory / "short-alpha.vfx.json"
    source.write_text(json.dumps(short))
    page.set_input_files("#project-file", source)
    page.locator("#confirm-ok").click()
    page.wait_for_function("vfxStudio.project.id === 'short-alpha'")
    assert page.locator("#export-length").text_content() == "3프레임"
    page.locator("#export-open").click()
    single = directory / "single.png"
    set_range(page, "#timeline-seek", 0)
    archive = directory / "short.zip"
    download(page, "#export-atlas", archive)
    with ZipFile(archive) as package:
        meta = json.loads(package.read("short-alpha.composite.json"))
        assert len(meta["frames"]) == 3
        assert abs(sum(frame["duration"] for frame in meta["frames"]) - 100.1) < 1e-9
        sheet = package.read(meta["meta"]["image"])
    for index, at in enumerate([0, 1/30, short["duration"]]):
        set_range(page, "#timeline-seek", at)
        assert page.locator("#frame-readout").inner_text() == f"F {index:02} / 3"
        assert page.evaluate("vfxStudio.time") == index / 30
        page.wait_for_function("""i => document.querySelector('#preview-canvas').getContext('2d')
          .getImageData(4+i,4,1,1).data[3] === 5""", arg=index)
        assert download(page, "#export-frame", single).endswith(f"frame-{index}.png")
        pixels = png_region(sheet, meta["frames"][index]["frame"])
        assert pixels == png_region(single.read_bytes(), {"x":0,"y":0,"w":8,"h":8})
        assert pixels[144+4*index:148+4*index] == bytes([128,64,32,5])
    page.locator("#timeline-seek").press("ArrowLeft")
    assert page.evaluate("vfxStudio.time") == 1 / 30
    page.uncheck("#timeline-snap")
    set_range(page, "#timeline-seek", .045)
    assert page.evaluate("vfxStudio.time") == .045
    page.check("#timeline-snap")
    page.fill("#duration", "1")
    page.locator("#duration").press("Tab")
    set_range(page, "#timeline-seek", 1)
    assert page.locator("#frame-readout").inner_text() == "F 29 / 30"
    assert download(page, "#export-frame", single).endswith("frame-29.png")
    assert png_region(single.read_bytes(), {"x":5,"y":4,"w":1,"h":1}) == bytes([128,64,32,5])
    page.close()


if __name__ == "__main__":
    with TemporaryDirectory() as temp, studio_server() as base, chromium() as browser:
        context = browser.new_context(viewport={"width": 1536, "height": 1000})
        errors = []
        context.on("page", lambda page: page.on("pageerror", lambda e: errors.append(str(e))))
        with browser.new_context(viewport={"width":1536,"height":1000}) as fresh:
            fresh.on("page", lambda page: page.on("pageerror", lambda e: errors.append(str(e))))
            recover_previous_origin(fresh, base, Path(temp))
            recipe_autosave_flow(fresh, base)
            particle_frame_boundaries(fresh, base)
            easy_edit_precision(fresh, base)
        ice_export_flow(context, base, Path(temp))
        advanced_autosave_flow(context, base)
        guided_conflict_flow(context, base)
        catalog_cue_flow(context, base, Path(temp))
        particle_flow(context, base, Path(temp))
        particle_autosave_flow(context, base)
        skeleton_flow(context, base, Path(temp))
        particle_game_tools_flow(context, base, Path(temp))
        assert not errors, errors
        print("PASS: ice controls, range repeat, APNG and CLI frame parity, autosave, mixed-stage nodes, game ZIPs, pixel zoom, timing edits, front/character/back offline playback and all-frame CLI canvas fit")
