"""The size of a fog saved before there were versions, in the real editor. It opens as it was, also with a size that was never seen. Set smaller and larger it is that size around the same place, on the canvas, in the file and in both sheets, one step back and forth. A new fog and the layer beside it stay as they are."""
import json
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import add_finished, chromium, studio_server
from playback_checks import current
from smoke_masses_checks import capture, doc, errors, open_page, ready, version

spec = spec_from_file_location("sheets", Path(__file__).with_name("sheet-size-browser.py"))
sheets = module_from_spec(spec)
spec.loader.exec_module(sheets)

fog, torch, native = "pixelfx-weather-fog", "pixelfx-fire-torch", (320, 180)
slider = '#inspector input[data-option-key="studioScale"]'
# Two layers of a work from before the versions. The size of the fog is stored and has never been seen.
old_work = """async([fog,torch,stored])=>{
  const {createGuidedCue}=await import('/src/core/guided-authoring.js'),{createLayerDocument}=await import('/studio/easy/layer-model.js');
  const at={phase:'impact',trigger:'contact',attachment:'snapshot',duration:1},layers=[[fog,'old-fog'],[torch,'old-torch']].map(([effect,id])=>Object.assign(createGuidedCue(effect,id),at));
  layers[0].options.studioScale=stored;
  return {...createLayerDocument(),name:'안개가 있는 옛 작업',cues:layers};
}"""
# The picture on the canvas, cell by cell, without the frame that shows which layer is chosen.
picture = """async()=>{
  const canvas=document.querySelector('#easy-canvas'),data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(v=>v.toString(16).padStart(2,'0')).join('');
}"""
seek = "at=>{const s=document.querySelector('#seek');s.value=at;s.dispatchEvent(new Event('input'))}"
put = "(e,value)=>{e.value=value;for(const n of ['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}))}"


def editor(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    return page


def opened(page, target, work):
    file = Path(target)/"old.guided.json"
    file.write_text(json.dumps(work, ensure_ascii=False), encoding="utf-8")
    page.set_input_files("#document-file", file)
    page.wait_for_function("id=>vfxEasy.document.id===id", arg=work["id"])
    choose(page, work["cues"][0]["id"])


def choose(page, layer):
    page.locator(f'.seq-row[data-track="{layer}"] .seq-name').click()
    page.wait_for_function("id=>vfxEasy.selectedId===id", arg=layer)
    ready(page)


def at(page, time):
    """The canvas at one time is what a worker draws that knows nothing else. Returns it, and the boxes of the layers."""
    page.evaluate("()=>{if(vfxEasy.playing)document.querySelector('#play').click()}")
    page.evaluate(seek, time)
    page.wait_for_function("vfxEasy.settled")
    page.wait_for_timeout(120)
    assert page.evaluate(current) == 0
    boxes = {r["id"]: r for r in page.evaluate("vfxEasy.stats.regions")}
    return page.evaluate(picture), boxes


def sized(now, was, scale):
    """The box of the fog beside that of size 1: as wide and high as the size says, with the same middle, on the same ground."""
    width = [box["right"]-box["left"] for box in (now, was)]
    assert abs(width[1]-native[0]) < 1e-6 and abs(width[0]-native[0]*scale) <= 1, (scale, width)
    assert abs(now["left"]+now["right"]-was["left"]-was["right"]) <= 1, (scale, now, was)
    # The ground is ten cells above the end of the drawing.
    line = was["bottom"]-10
    for side in ("top", "bottom"):
        assert abs((now[side]-line)-(was[side]-line)*scale) <= 1.5, (scale, side, now, was)


def exported(page, target, name):
    """The chosen layer and the whole work as files: the same cells as the layer drawn by itself, and the size of the picture in the whole sheet."""
    pack, _ = sheets.download(page, "#export-selected-particle", target, name+"-layer.zip")
    with ZipFile(pack) as archive:
        atlas, guided = json.loads(archive.read("atlas.json")), json.loads(archive.read("effect.guided.json"))
        cells = sheets.pixels(page, archive.read("atlas.png"), atlas["frames"])[1]
    assert cells == page.evaluate(sheets.single), name
    path, _ = sheets.download(page, "#export-composite", target, name+"-whole.zip")
    with ZipFile(path) as archive:
        whole = json.loads(archive.read("atlas.json"))
    return guided["cues"][0]["options"], [whole["frames"][0]["frame"][k] for k in "wh"], len(cells)


def changes(browser, base, target, stored):
    page = editor(browser, base)
    work = page.evaluate(old_work, [fog, torch, stored])
    opened(page, target, work)
    layer = work["cues"][0]["id"]
    # Opened: nothing is written into the work, and the picture is that of size 1, which the slider says.
    assert doc(page) == work and page.input_value(version) == ""
    was = {time: at(page, time) for time in (.1, .8)}
    assert page.input_value(slider) == "1" and page.locator(slider).locator("xpath=..").locator("p").count() == (stored != 1)
    capture(page, f"old-{stored}")
    plain = json.loads(json.dumps(work))
    plain["cues"][0]["options"]["studioScale"] = 1
    assert page.evaluate(current, plain) == 0, "a stored size is seen"
    start = exported(page, target, f"old-{stored}")
    assert start[0] == work["cues"][0]["options"]

    before, times = doc(page), {}
    for scale in (.5, 1.6):
        page.locator(slider).evaluate(put, scale)
        options = doc(page)["cues"][0]["options"]
        assert options == {**work["cues"][0]["options"], "studioScale": scale, "resize": "full"}
        assert page.locator(slider).locator("xpath=..").locator("p").count() == 0
        times[scale] = {}
        for time, (shown, boxes) in was.items():
            now, places = times[scale][time] = at(page, time)
            assert now != shown
            sized(places[layer], boxes[layer], scale)
            assert places["old-torch"] == boxes["old-torch"], "the layer beside it"
        capture(page, f"old-{stored}-to-{scale}")
        # One step back is the work that was there, cell by cell, and one step forth the new size.
        changed = doc(page)
        page.click("#undo")
        ready(page)
        assert doc(page) == before and page.input_value(slider) == ("1" if before == work else str(before["cues"][0]["options"]["studioScale"]))
        for time in was:
            assert at(page, time)[0] == (was if before == work else times[.5])[time][0], (scale, time, "undo")
        page.click("#redo")
        ready(page)
        assert doc(page) == changed and page.input_value(slider) == str(scale)
        for time in was:
            assert at(page, time)[0] == times[scale][time][0], (scale, time, "redo")
        options, cell, frames = exported(page, target, f"{stored}-{scale}")
        assert options == changed["cues"][0]["options"] and frames == start[2]
        # The torch is narrower than half the fog, so the fog alone makes the width of the whole sheet.
        assert abs(cell[0]-start[1][0]-native[0]*(scale-1)) <= 8, (scale, cell, start[1])
        before = changed

    # Played with the size that was set, and stopped: the frame of that time and no other.
    page.evaluate(seek, 0)
    page.click("#play")
    page.wait_for_function("vfxEasy.playing&&vfxEasy.time>.4")
    page.click("#play")
    page.wait_for_function("vfxEasy.settled")
    page.wait_for_timeout(120)
    assert page.evaluate(current) == 0

    # The saved file in a browser that has seen nothing of it.
    with page.expect_download() as item:
        page.click("#save-document")
    path = Path(target)/"changed.guided.json"
    item.value.save_as(path)
    assert json.loads(path.read_text(encoding="utf-8")) == before
    other = editor(browser, base)
    opened(other, target, json.loads(path.read_text(encoding="utf-8")))
    assert doc(other) == before and other.input_value(slider) == "1.6" and other.input_value(version) == ""
    for time in was:
        assert at(other, time)[0] == times[1.6][time][0]
    # Back at 1 by hand it is the picture that was opened. So it is after everything is undone.
    other.locator(slider).evaluate(put, 1)
    assert "resize" not in doc(other)["cues"][0]["options"] and at(other, .8)[0] == was[.8][0]
    other.evaluate("localStorage.clear()")
    other.close()
    page.click("#undo")
    page.click("#undo")
    ready(page)
    assert doc(page) == work and at(page, .8)[0] == was[.8][0]

    # A version that is chosen goes on at the size that is seen.
    page.select_option(version, "rolling-fog")
    ready(page)
    options = doc(page)["cues"][0]["options"]
    assert options == {**work["cues"][0]["options"], "studioScale": 1, "edition": "rolling-fog"} and page.input_value(slider) == "1"
    page.click("#undo")
    ready(page)
    assert doc(page) == work and at(page, .8)[0] == was[.8][0]
    page.evaluate("localStorage.clear()")
    page.close()
    print(f"PASS an old fog with {stored} stored: opened as it was, .5 and 1.6 around the same place, undo, redo, playback, file, both sheets and a version", flush=True)


def new_fog(browser, base):
    """The fog that is added now has its version. Its size is set as before, and nothing marks it."""
    page = editor(browser, base)
    add_finished(page, fog)
    ready(page)
    first = doc(page)["cues"][0]["options"]
    assert first["edition"] == "rolling-fog" and first["studioScale"] == 1 and "resize" not in first
    was = at(page, .8)[1][doc(page)["cues"][0]["id"]]
    page.locator(slider).evaluate(put, .5)
    assert doc(page)["cues"][0]["options"] == {**first, "studioScale": .5}
    now = at(page, .8)[1][doc(page)["cues"][0]["id"]]
    assert abs((now["right"]-now["left"])*2-(was["right"]-was["left"])) <= 2
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS a new fog: its version, half the size, no mark", flush=True)


def guided(browser, base, target):
    """The field of the guided editor begins with the size that is seen as well."""
    page = open_page(browser)
    page.goto(base+"/pages/guided.html")
    work = page.evaluate("""async fog=>{
      const {createDefaultGuidedDocument,createGuidedCue}=await import('/src/core/guided-authoring.js'),cue=createGuidedCue(fog,'old-fog');cue.options.studioScale=1.5;
      return {...createDefaultGuidedDocument(),id:'old-guided',cues:[cue]};
    }""", fog)
    file = Path(target)/"guided.guided.json"
    file.write_text(json.dumps(work, ensure_ascii=False), encoding="utf-8")
    page.locator('input[type="file"]').first.set_input_files(file)
    size = page.locator('[data-cue-id="old-fog"] input[data-option-key="studioScale"]')
    size.wait_for(state="attached")
    assert size.input_value() == "1"
    size.evaluate(put, .5)
    with page.expect_download() as item:
        page.click("#document-save")
    path = Path(target)/"guided-out.json"
    item.value.save_as(path)
    options = json.loads(path.read_text(encoding="utf-8"))["cues"][0]["options"]
    assert options == {**work["cues"][0]["options"], "studioScale": .5, "resize": "full"}, options
    page.evaluate("localStorage.clear()")
    page.close()
    print("PASS the guided editor", flush=True)


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    changes(browser, base, target, 1.5)
    changes(browser, base, target, 1)
    new_fog(browser, base)
    guided(browser, base, target)
    assert not errors, errors
