"""The size of the weather saved before there were versions, in the real editor: the fog and the ten others with a background that stayed at 1 behind their drops, flakes and stars. A layer opens as it was, also with a size that is seen only in part or not at all, and the editor says so. Set smaller and larger, the background and all in front of it have that size around the same place, on the canvas, in the file and in both sheets, one step back and forth. The number is that of the placement, so an earlier Studio opens the file. Then the mark that one Studio wrote for the fog and the copy without it, the window of the nodes, the guided editor, and the weather that is added today. WEATHER=rain,snow runs these alone."""
import json
import os
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import add_finished, chromium, studio_server
from old_saves import OLD, open_work, versions
from playback_checks import current
from smoke_masses_checks import capture, doc, errors, open_page, ready, version

spec = spec_from_file_location("sheets", Path(__file__).with_name("sheet-size-browser.py"))
sheets = module_from_spec(spec)
spec.loader.exec_module(sheets)

torch, prefix = "pixelfx-fire-torch", "pixelfx-weather-"
# Each with a size from an earlier Studio, and the largest that its setting offers.
weathers = {"fog": (1.5, 1.6), "rain": (.5, 2), "snow": (1.5, 1.6), "blizzard": (.5, 2), "falling-leaves": (.5, 1.6), "cherry-blossoms": (.5, 1.6), "fireflies": (1.5, 1.6),
            "god-rays": (.5, 1.6), "shooting-stars": (.5, 1.6), "storm": (.5, 1.6), "aurora": (1.5, 1.6)}
slider, note, place = '#inspector input[data-option-key="studioScale"]', "#inspector .size-note", '#inspector .placement input[aria-label="배치 배율"]'
# Two layers of a work from before the versions.
old_work = """async([name,torch,options])=>{
  const {createGuidedCue}=await import('/src/core/guided-authoring.js'),{createLayerDocument}=await import('/studio/easy/layer-model.js');
  const at={phase:'impact',trigger:'contact',attachment:'snapshot',duration:1},layers=[['pixelfx-weather-'+name,'old-weather'],[torch,'old-torch']].map(([effect,id])=>Object.assign(createGuidedCue(effect,id),at));
  Object.assign(layers[0].options,options);
  return {...createLayerDocument(),name:'날씨가 있는 옛 작업',cues:layers};
}"""
# The picture on the canvas, cell by cell, without the frame that shows which layer is chosen.
picture = """async()=>{
  const canvas=document.querySelector('#easy-canvas'),data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(v=>v.toString(16).padStart(2,'0')).join('');
}"""
seek = "at=>{const s=document.querySelector('#seek');s.value=at;s.dispatchEvent(new Event('input'))}"
put = "(e,value)=>{e.value=value;for(const n of ['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}))}"
layer, times = "old-weather", (.1, .8)


def editor(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    return page


def close(page):
    page.evaluate("localStorage.clear()")
    page.close()


def opened(page, work):
    open_work(page, work, work["cues"][0]["id"])
    ready(page)


def back(page, button="#undo"):
    page.click(button)
    page.locator(f'.seq-row[data-track="{layer}"] .seq-name').click()
    ready(page)


def weather(work, scale=None, **options):
    """The work with other settings of its first layer, and with its size where every earlier Studio reads it."""
    now = json.loads(json.dumps(work))
    cue = now["cues"][0]
    if scale:
        cue["options"].pop("resize", None)
        options["studioScale"] = 1
        cue.pop("placement", None)
        if scale != 1:
            cue["placement"] = {"scale": scale, "rotation": 0, "pivotX": 0, "pivotY": 0}
    cue["options"].update(options)
    return now


def at(page, time):
    """The canvas at one time is what a worker draws that knows nothing else. Returns it, and the boxes of the layers."""
    page.evaluate("()=>{if(vfxEasy.playing)document.querySelector('#play').click()}")
    page.evaluate(seek, time)
    page.wait_for_function("vfxEasy.settled")
    page.wait_for_timeout(120)
    assert page.evaluate(current) == 0
    return page.evaluate(picture), {r["id"]: r for r in page.evaluate("vfxEasy.stats.regions")}


def shots(page):
    return {time: at(page, time) for time in times}


def sized(now, one, scale):
    """The box of all that is drawn, beside that of size 1: around the same point, and each side as far from it as the size says."""
    assert (now["x"], now["y"]) == (one["x"], one["y"])
    for side, middle in (("left", "x"), ("right", "x"), ("top", "y"), ("bottom", "y")):
        assert abs(now[side]-now[middle]-(one[side]-one[middle])*scale) <= 1.5*max(1, scale), (scale, side, now, one)


def shown(page, scale):
    """The size is the same number wherever the editor names it."""
    field = page.locator(place)
    assert float(page.input_value(slider)) == scale, (scale, page.input_value(slider))
    assert float(field.input_value()) == scale and f"{round(scale*100, 1):g}%" in page.inner_text("#inspector .placement output"), (scale, field.input_value())
    assert ("「배치 배율」로 저장되어 이전 버전" in page.inner_text(note)) == (scale != 1), page.inner_text(note)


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
    return guided["cues"][0], [whole["frames"][0]["frame"][k] for k in "wh"], len(cells)


def changes(browser, base, target, name, stored, most):
    page, fog = editor(browser, base), name == "fog"
    plain = page.evaluate(old_work, [name, torch, {}])
    work = weather(plain, studioScale=stored)
    # Size 1, which all others are measured by.
    opened(page, plain)
    assert versions(page.locator(version))[0] == OLD and page.input_value(slider) == "1" and page.inner_text(note) == ""
    one, start = shots(page), exported(page, target, name+"-1")
    # Opened with a stored size: nothing is written into the work, and it is the picture of before. Of the fog that is size 1. Of the others
    # what is in front has the size, and the background has not.
    opened(page, work)
    assert doc(page) == work and page.input_value(slider) == ("1" if fog else str(stored))
    was, said = shots(page), page.inner_text(note)
    assert ("적용된 적이 없어" in said) == fog and ("앞쪽 입자에만" in said) == (not fog) and f"{stored}배" in said, said
    assert (page.evaluate(current, plain) == 0) == fog
    capture(page, f"{name}-opened-{stored}")
    assert exported(page, target, f"{name}-opened")[0]["options"] == work["cues"][0]["options"]
    if not fog:
        # In front and behind at the size that is stored, with one press.
        page.click(note+" .match-size")
        assert doc(page) == weather(work, stored)
        shown(page, stored)
        for time in times:
            sized(at(page, time)[1][layer], one[time][1][layer], stored)
        capture(page, f"{name}-matched-{stored}")
        back(page)
        assert doc(page) == work and at(page, .8)[0] == was[.8][0]

    before, seen = work, {}
    for scale in (.5, most):
        page.locator(slider).evaluate(put, scale)
        changed = doc(page)
        assert changed == weather(work, scale), changed["cues"][0]
        shown(page, scale)
        seen[scale] = shots(page)
        for time, (canvas, boxes) in seen[scale].items():
            assert canvas != was[time][0]
            sized(boxes[layer], one[time][1][layer], scale)
            assert boxes["old-torch"] == one[time][1]["old-torch"], "the layer beside it"
        capture(page, f"{name}-set-{scale}")
        # One step back is the work that was there, cell by cell, and one step forth the new size.
        back(page)
        assert doc(page) == before
        for time in times:
            assert at(page, time)[0] == (was if before == work else seen[.5])[time][0], (scale, time, "undo")
        back(page, "#redo")
        assert doc(page) == changed
        shown(page, scale)
        for time in times:
            assert at(page, time)[0] == seen[scale][time][0], (scale, time, "redo")
        cue, cell, frames = exported(page, target, f"{name}-{scale}")
        assert cue["options"] == changed["cues"][0]["options"] and cue["placement"] == changed["cues"][0]["placement"] and frames == start[2]
        # The torch is narrower than half of any of them, so the weather alone makes the width of the whole sheet.
        wide = one[.1][1][layer]["right"]-one[.1][1][layer]["left"]
        assert abs(cell[0]-min(768, start[1][0]+wide*(scale-1))) <= 16, (scale, cell, start[1], wide)
        before = changed

    # The saved file in a browser that has seen nothing of it. The number of the placement is the size, whichever of the two is set.
    with page.expect_download() as item:
        page.click("#save-document")
    path = Path(target)/"changed.guided.json"
    item.value.save_as(path)
    assert json.loads(path.read_text(encoding="utf-8")) == before
    other = editor(browser, base)
    opened(other, before)
    assert doc(other) == before and other.input_value(version) == ""
    shown(other, most)
    for time in times:
        assert at(other, time)[0] == seen[most][time][0]
    other.locator(place).evaluate(put, .5)
    shown(other, .5)
    assert doc(other) == weather(work, .5) and at(other, .8)[0] == seen[.5][.8][0]
    # Back at 1 by hand it is the picture of size 1, and nothing of the size is left in the work.
    other.locator(slider).evaluate(put, 1)
    assert doc(other) == plain and at(other, .8)[0] == one[.8][0]
    close(other)
    back(page)
    back(page)
    assert doc(page) == work and at(page, .8)[0] == was[.8][0]
    # A version that is chosen draws itself at the size that is seen.
    edition = page.locator(version+" option").evaluate_all("l=>l.map(o=>o.value)")[1]
    page.select_option(version, edition)
    ready(page)
    assert doc(page) == weather(work, studioScale=1 if fog else stored, edition=edition) and not page.locator(note).count()
    back(page)
    assert doc(page) == work and at(page, .8)[0] == was[.8][0]
    close(page)
    print(f"PASS {name} with {stored} stored: opened as it was, .5 and {most} whole around the same place, undo, redo, file, both sheets and a version", flush=True)


def playing(browser, base):
    """The size set in the middle of a playback, turning, and the window of the nodes."""
    page = editor(browser, base)
    work = page.evaluate(old_work, ["snow", torch, {}])
    opened(page, work)
    page.evaluate(seek, 0)
    page.click("#play")
    page.wait_for_function("vfxEasy.playing&&vfxEasy.time>.3")
    page.locator(slider).evaluate(put, .5)
    page.wait_for_function("vfxEasy.time>.5")
    page.evaluate("()=>{if(vfxEasy.playing)document.querySelector('#play').click()}")
    page.wait_for_function("vfxEasy.settled")
    page.wait_for_timeout(120)
    half = weather(work, .5)
    assert doc(page) == half and page.evaluate(current) == 0 and page.evaluate(current, work) > 0
    # Placed and turned on the canvas it keeps the size, and the slider follows.
    page.locator('#inspector .placement input[aria-label="회전 (°)"]').evaluate(put, 30)
    assert doc(page)["cues"][0]["placement"] == {"scale": .5, "rotation": 30, "pivotX": 0, "pivotY": 0} and page.input_value(slider) == "0.5"
    back(page)
    # The window of the nodes names the same size, and Esc or a wrong number leaves it.
    page.locator("#inspector details.advanced").evaluate("el=>{el.open=true}")
    page.click("#edit-nodes")
    page.wait_for_selector("#node-editor[open]")
    field = page.locator('#node-controls [data-node-option="studioScale"]')
    assert field.input_value() == "0.5"
    field.fill("9")
    field.blur()
    assert field.get_attribute("aria-invalid") == "true"
    field.fill("0.8")
    field.blur()
    page.click("#node-apply")
    page.wait_for_function("()=>!document.querySelector('#node-editor').open")
    ready(page)
    assert doc(page) == weather(work, .8), doc(page)["cues"][0]
    shown(page, .8)
    assert at(page, .8)
    close(page)
    print("PASS set while it plays, turned on the canvas, and in the window of the nodes", flush=True)


def marked(browser, base, target):
    """A fog with the mark that one Studio wrote. It stays as it is there, and a copy for the others has the same size."""
    page = editor(browser, base)
    plain = page.evaluate(old_work, ["fog", torch, {}])
    opened(page, plain)
    one = shots(page)
    work = weather(plain, studioScale=.5, resize="full")
    opened(page, work)
    was = shots(page)
    assert doc(page) == work and page.input_value(slider) == "0.5" and "1.7 개발 중 한 버전만" in page.inner_text(note)
    for time in times:
        sized(was[time][1][layer], one[time][1][layer], .5)
    capture(page, "fog-marked")
    with page.expect_download() as item:
        page.click("#save-older")
    assert item.value.suggested_filename.endswith(".older.guided.json")
    path = Path(target)/"older.guided.json"
    item.value.save_as(path)
    copy = json.loads(path.read_text(encoding="utf-8"))
    assert copy == weather(plain, .5) and doc(page) == work and "「배치 배율」" in page.inner_text("#notice"), page.inner_text("#notice")
    opened(page, copy)
    shown(page, .5)
    for time in times:
        now = at(page, time)[1]
        sized(now[layer], one[time][1][layer], .5)
        assert now["old-torch"] == was[time][1]["old-torch"]
    capture(page, "fog-older-copy")
    back(page)
    assert doc(page) == work and at(page, .8)[0] == was[.8][0]
    # Set again, the size is kept where all of them read it, and there is nothing left to say but that.
    page.locator(slider).evaluate(put, .7)
    assert doc(page) == weather(plain, .7) and not page.locator("#save-older").count()
    shown(page, .7)
    back(page)
    assert doc(page) == work and page.locator("#save-older").count() == 1
    close(page)
    print("PASS a fog with the mark of 1.7: as it was, the copy for earlier versions, and set again", flush=True)


def today(browser, base):
    """What is added now has its version, no original in its list, and a size that is set as before."""
    for name in ("fog", "rain", "aurora"):
        page = editor(browser, base)
        add_finished(page, prefix+name)
        ready(page)
        first = doc(page)["cues"][0]
        assert first["options"]["edition"] == page.input_value(version) and first["options"]["studioScale"] == 1 and OLD not in versions(page.locator(version))
        was = at(page, .8)[1][first["id"]]
        page.locator(slider).evaluate(put, .5)
        assert doc(page)["cues"][0] == {**first, "options": {**first["options"], "studioScale": .5}} and not page.locator(note).count()
        now = at(page, .8)[1][first["id"]]
        assert abs((now["right"]-now["left"])*2-(was["right"]-was["left"])) <= 4, (name, now, was)
        close(page)
    print("PASS new weather: its version, half the size, nothing else in the layer", flush=True)


def guided(browser, base, target):
    """The field of the guided editor begins with the size that is seen, and sets it as well."""
    for name, stored, seen in (("fog", 1.5, "1"), ("snow", 1.5, "1.5")):
        page = open_page(browser)
        page.goto(base+"/pages/guided.html")
        work = page.evaluate("""async ([name,stored])=>{
          const {createDefaultGuidedDocument,createGuidedCue}=await import('/src/core/guided-authoring.js'),cue=createGuidedCue('pixelfx-weather-'+name,'old-weather');cue.options.studioScale=stored;
          return {...createDefaultGuidedDocument(),id:'old-guided',cues:[cue]};
        }""", [name, stored])
        file = Path(target)/"guided.guided.json"
        file.write_text(json.dumps(work, ensure_ascii=False), encoding="utf-8")
        page.locator('input[type="file"]').first.set_input_files(file)
        size = page.locator(f'[data-cue-id="{layer}"] input[data-option-key="studioScale"]')
        size.wait_for(state="attached")
        assert size.input_value() == seen
        size.evaluate(put, .5)
        assert size.input_value() == "0.5"
        with page.expect_download() as item:
            page.click("#document-save")
        path = Path(target)/"guided-out.json"
        item.value.save_as(path)
        assert json.loads(path.read_text(encoding="utf-8"))["cues"] == weather(work, .5)["cues"]
        close(page)
    print("PASS the guided editor", flush=True)


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    others = dict(playing=lambda: playing(browser, base), marked=lambda: marked(browser, base, target), today=lambda: today(browser, base), guided=lambda: guided(browser, base, target))
    for wanted in os.getenv("WEATHER", ",".join([*weathers, *others])).split(","):
        others[wanted]() if wanted in others else changes(browser, base, target, wanted, *weathers[wanted])
    assert not errors, errors
