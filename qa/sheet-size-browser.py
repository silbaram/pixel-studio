"""The 4096 pixel setting of the sheets, through the editor's own export buttons: the cannon shot added to a new VFX, work saved before it, and an effect that no columns can fit."""
import json
from base64 import b64encode
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import add_finished, chromium, studio_server
from smoke_masses_checks import capture, doc, errors, open_page, ready

cannon = "pixelfx-projectiles-cannonball"
room, version = "#inspector .margin-control input", "#inspector .edition-control select"
fixture = Path(__file__).parents[1]/"tests/fixtures/shot-dirt-original.json"
# Each frame drawn on its own, by the code the editor runs, to hold against the cells of the file.
single = """async()=>{
  const {createCatalogCueProject}=await import('/src/core/guided-authoring.js'),{compileProject,renderProject}=await import('/src/core/runtime.js');
  const {document:doc,selectedId}=vfxEasy,project=createCatalogCueProject(doc.cues.find(c=>c.id===selectedId),doc.seed),compiled=compileProject(project),out=[];
  for(let n=0;n<Math.ceil(project.duration*project.fps-1e-9);n++){
    const {rgba}=renderProject(project,n/project.fps,{pass:'composite',background:null,compiled});
    out.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))].map(v=>v.toString(16).padStart(2,'0')).join(''));
  }
  return out;
}"""


# The PNG of the file, decoded byte for byte: a canvas would round the see-through colours.
decoded = """async ([text,frames])=>{
  const png=Uint8Array.from(atob(text),c=>c.charCodeAt(0)),head=new DataView(png.buffer),width=head.getUint32(16),height=head.getUint32(20),parts=[];
  for(let at=8,size;at<png.length;at+=size+12){size=head.getUint32(at);if(String.fromCharCode(...png.subarray(at+4,at+8))==='IDAT')parts.push(png.subarray(at+8,at+8+size));}
  const raw=new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),step=width*4+1,cells=[];
  if(raw.length!==step*height)throw Error('rows '+raw.length);
  for(let y=0;y<height;y++){
    const filter=raw[y*step],row=raw.subarray(y*step+1,(y+1)*step);
    if(filter>1)throw Error('filter '+filter);
    if(filter)for(let i=4;i<row.length;i++)row[i]+=row[i-4];
  }
  for(const {frame:{x,y,w,h}} of frames){
    const cell=new Uint8Array(w*h*4);
    for(let row=0;row<h;row++)cell.set(raw.subarray((y+row)*step+1+x*4,(y+row)*step+1+(x+w)*4),row*w*4);
    cells.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',cell))].map(v=>v.toString(16).padStart(2,'0')).join(''));
  }
  const image=await createImageBitmap(new Blob([png],{type:'image/png'}));
  return {size:[width,height],opened:[image.width,image.height],cells};
}"""


def pixels(page, png, frames):
    sheet = page.evaluate(decoded, [b64encode(png).decode(), frames])
    assert sheet["size"] == sheet["opened"]
    return sheet["size"], sheet["cells"]


def download(page, button, target, name):
    if not page.is_visible(button):
        page.click("#layer-export")
    with page.expect_download(timeout=90000) as item:
        page.click(button)
    path = Path(target)/name
    item.value.save_as(path)
    page.wait_for_function("document.querySelector('#sheet-note').textContent!==''")
    return path, page.inner_text("#sheet-note")


def layer(page, target, name, expected):
    """The selected layer: the size, every cell and every time of the file."""
    path, note = download(page, "#export-selected-particle", target, name+".zip")
    with ZipFile(path) as archive:
        png, atlas, guided = archive.read("atlas.png"), json.loads(archive.read("atlas.json")), json.loads(archive.read("effect.guided.json"))
    frames, size = atlas["frames"], atlas["meta"]["size"]
    (width, height), cells = pixels(page, png, frames)
    assert [width, height] == expected == [size["w"], size["h"]], (name, width, height, size)
    assert len({(f["frame"]["x"], f["frame"]["y"]) for f in frames}) == len(frames)
    for f in (frame["frame"] for frame in frames):
        assert f["x"] >= 2 and f["y"] >= 2 and f["x"]+f["w"]+2 <= width and f["y"]+f["h"]+2 <= height
    return {"cells": cells, "frames": frames, "pivot": atlas["meta"]["vfx"]["pivot"], "ms": atlas["meta"]["vfx"]["durationMs"], "note": note, "guided": guided}


def load(page, document, target):
    file = Path(target)/"open.guided.json"
    file.write_text(json.dumps(document), encoding="utf-8")
    page.set_input_files("#document-file", file)
    page.wait_for_function("id=>vfxEasy.document.cues[0]?.options.seed===id.seed&&vfxEasy.document.id===id.id", arg={"id": document["id"], "seed": document["cues"][0]["options"]["seed"]})
    ready(page)
    assert doc(page) == document


def add(page):
    page.select_option("#effect-scope", "all")
    page.fill("#effect-search", "Cannon")
    page.click(f'#effect-grid [data-effect="{cannon}"]')
    page.click("#confirm-pick")
    page.wait_for_selector(room)


def fresh(browser, base, target):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    add_finished(page, cannon)
    page.wait_for_selector(room)
    ready(page)
    new = doc(page)
    options = new["cues"][0]["options"]
    assert new["sheet"] == {"maxSize": 4096} and options["margin"] == "full" and options["edition"] == "rolling-gunsmoke"
    assert page.is_checked(room) and page.input_value(version) == "rolling-gunsmoke" and page.evaluate("document.querySelector('#sheet-size').checked")
    for seed in (17, 57, 74, 1322, 4):
        for edition in ("", "rolling-gunsmoke"):
            work = json.loads(json.dumps(new))
            work["cues"][0]["options"]["seed"] = seed
            # Work from before it started with a version has none.
            if not edition:
                del work["cues"][0]["options"]["edition"]
            load(page, work, target)
            sheet = layer(page, target, f"{seed}{edition}", [3888, 3040])
            assert sheet["cells"] == page.evaluate(single) and len(sheet["cells"]) == 114, (seed, edition)
            assert sheet["pivot"] == {"x": 160, "y": 150} and sheet["ms"] == 3800 and abs(sum(f["duration"] for f in sheet["frames"])-3800) < 1e-6
            assert sheet["guided"]["sheet"] == work["sheet"] and sheet["guided"]["cues"] == work["cues"]
            assert sheet["note"] == "시트 크기는 3888×3040px입니다."
    capture(page, "sheet-size-editor")
    # Without the room the usual columns fit, so they stay.
    page.uncheck(room)
    ready(page)
    assert layer(page, target, "native", [2592, 3120])["note"] == "시트 크기는 2592×3120px입니다."
    page.click("#undo")
    page.wait_for_timeout(900)
    before = doc(page)
    page.reload()
    ready(page)
    assert doc(page) == before and page.is_checked(room)
    with page.expect_download() as item:
        page.click("#save-document")
    saved = Path(target)/"saved.guided.json"
    item.value.save_as(saved)
    # The file and the ZIP both come back as they were, in a browser that has not seen them.
    for source in (saved, Path(target)/"4rolling-gunsmoke.zip"):
        other = open_page(browser)
        other.goto(base+"/pages/easy.html?layers=1")
        other.wait_for_function("!!window.vfxEasy")
        other.set_input_files("#document-file", source)
        other.wait_for_function("vfxEasy.document.cues.length===1")
        ready(other)
        again = doc(other)
        assert again["cues"] == before["cues"] and again["sheet"] == before["sheet"]
        layer(other, target, "again", [3888, 3040])
        other.evaluate("localStorage.clear()")
        other.close()
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS new VFX: cannon shot with the room and the original drawing, 5 seeds in both drawings on 3888x3040, saved and reopened")


def saved_before(browser, base, target):
    old = json.loads(fixture.read_text(encoding="utf-8"))["documents"]["smoke/17"]["saved"]
    old["cues"] = [cue for cue in old["cues"] if cue["effect"] == cannon]
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    load(page, old, target)
    checked = lambda: page.evaluate("document.querySelector('#sheet-size').checked")
    assert not checked() and not page.is_checked(room)
    plain = layer(page, target, "old", [2592, 3120])
    assert "sheet" not in plain["guided"] and "margin" not in plain["guided"]["cues"][0]["options"]
    page.check(room)
    ready(page)
    wide = layer(page, target, "wide", [2592, 4560])
    assert "4096px을 넘습니다" in wide["note"] and "3888×3040px" in wide["note"] and "sheet" not in wide["guided"]
    capture(page, "sheet-size-old-note-full")
    page.check("#sheet-size")
    assert doc(page)["sheet"] == {"maxSize": 4096} and page.inner_text("#sheet-note") == ""
    fit = layer(page, target, "fit", [3888, 3040])
    assert [fit[k] for k in ("cells", "pivot", "ms")] == [wide[k] for k in ("cells", "pivot", "ms")]
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert checked() and doc(page)["sheet"] == {"maxSize": 4096}
    page.click("#layer-export")
    page.uncheck("#sheet-size")
    assert "sheet" not in doc(page)
    page.click("#undo")
    assert checked()
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS saved work: usual columns, what the switch would do, switch, reload and undo")


def too_large(browser, base, target):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    large = page.evaluate("""async()=>{
      const {createLayerDocument}=await import('/studio/easy/layer-model.js'),{addEffect}=await import('/studio/easy/easy-model.js');
      return addEffect(createLayerDocument(),'pixelfx-lightning-lightning-strike','impact').document;
    }""")
    load(page, large, target)
    on = layer(page, target, "on", [2592, 6192])
    assert "들어가지 않아 그대로" in on["note"]
    page.uncheck("#sheet-size")
    off = layer(page, target, "off", [2592, 6192])
    assert on["cells"] == off["cells"] and on["frames"] == off["frames"] and len(on["cells"]) == 90
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS an effect no columns can fit: the same sheet with every frame, and a note")


def whole(browser, base, target):
    """The other two outputs, at twice the size so the usual columns are too tall. In a skill the setting is there and off."""
    page = open_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    assert "sheet" not in doc(page) and not page.is_checked("#sheet-size")
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    add(page)
    assert doc(page)["cues"][-1]["options"]["margin"] == "full" and "sheet" not in doc(page)
    page.evaluate("localStorage.clear()")
    page.close()
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    add_finished(page, cannon)
    page.wait_for_selector(room)
    double = doc(page)
    # The sizes below are those of the drawing without a version.
    del double["cues"][0]["options"]["edition"]
    double["cues"][0]["options"]["seed"] = 17
    double["cues"][0]["placement"] = {"scale": 2, "rotation": 0, "pivotX": 0, "pivotY": 0}
    load(page, double, target)
    sizes, shown = {}, {}
    for name in ("on", "off"):
        if name == "off":
            page.uncheck("#sheet-size")
        path, note = download(page, "#export-composite", target, name+"-whole.zip")
        with ZipFile(path) as archive:
            atlas = json.loads(archive.read("atlas.json"))
            (width, height), cells = pixels(page, archive.read("atlas.png"), atlas["frames"])
        assert [width, height] == list(atlas["meta"]["size"].values()) and len(atlas["frames"]) == 114
        assert (max(width, height) <= 4096) == (name == "on") and ("4096px을 넘습니다" in note) == (name == "off")
        sizes[name], shown[name] = [width, height], cells
    # The offered size is the size it gives, with the same frames.
    assert shown["on"] == shown["off"]
    assert "×".join(map(str, sizes["on"]))+"px에" in note, (sizes, note)
    with page.expect_download(timeout=90000) as item:
        page.click("#export-engine")
    item.value.save_as(Path(target)/"game.zip")
    page.wait_for_function("document.querySelector('#composite-status').textContent.includes('저장 시작')")
    assert "4096px을 넘습니다" in page.inner_text("#sheet-note")
    page.set_viewport_size({"width": 390, "height": 900})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    capture(page, "sheet-size-390-full")
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS whole sheet and game layers", sizes)


if __name__ == "__main__":
    with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
        whole(browser, base, target)
        saved_before(browser, base, target)
        too_large(browser, base, target)
        fresh(browser, base, target)
    assert not errors, errors
