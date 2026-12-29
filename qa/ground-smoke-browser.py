"""Ground smoke in the real editors: add, adjust, undo, save, reuse, export and combat test."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server

shape = '#inspector [aria-label="재료 모양"]'
# The note of this shape. Presets that are still drafts have notes of their own above it.
foot = "화면 가운데가 발밑입니다. 지면에서 퍼진 뒤 떠오르며 빛은 내지 않습니다."
errors = []


def capture(page, name):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(folder)/(name+".png"))


def open_page(browser, width=1440, height=960):
    page = browser.new_page(viewport={"width": width, "height": height}, accept_downloads=True)
    page.set_default_timeout(20000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    return page


def doc(page):
    return page.evaluate("vfxEasy.document")


def notes(page):
    return page.locator("#inspector .material-picker small").all_inner_texts()


def ready(page):
    page.wait_for_function("()=>window.vfxEasy?.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


def compare_page(browser, base):
    page = open_page(browser, 1220, 900)
    page.goto(base+"/tools/smoke/ground.html?seed=5")
    page.wait_for_selector("#match[data-count]")
    assert page.input_value("#zoom") == "1" and page.input_value("#speed") == "1"
    canvas = page.locator('canvas[data-view="ported"][data-back="dark"]')
    assert canvas.bounding_box()["width"] == 176
    shots = "()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())"
    for seed in [5, 17, 53, 73, 79, 3]:
        page.click(f'#presets button[value="{seed}"]')
        assert page.url.endswith("?seed="+str(seed))
        for button in page.locator("#frames button").all():
            button.click()
            assert page.get_attribute("#match", "data-count") == "0"
            images = page.evaluate(shots)
            # Two backgrounds for each drawing. Study and port are one picture.
            assert images[2:4] == images[4:6] and images[0] != images[2] and images[2] != images[3]
    page.click('#presets button[value="5"]')
    page.click('#frames button[value="16"]')
    capture(page, "compare")
    page.fill("#time", "0")
    # 41 frames and the 14 frame pause at 30 fps take 1.83 seconds.
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[];
      let last=0;
      document.querySelector('#play').click();
      const watch=now=>{
        const n=time.valueAsNumber;
        if(n<last)starts.push(now);
        last=n;
        starts.length>2?done((starts[2]-starts[0])/2000):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap-55/30) < .06, lap
    page.click("#play")
    page.select_option("#zoom", "2")
    assert canvas.bounding_box()["width"] == 352
    page.set_viewport_size({"width": 390, "height": 844})
    page.select_option("#zoom", "1")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.close()
    print("PASS two-background comparison, one loop", round(lap, 3), "s")


def layer_editor(browser, base, target):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.click('[data-add-material="smoke"]')
    ready(page)
    first = doc(page)
    assert first["cues"][0]["options"]["style"] == "뭉게연기"
    others = notes(page)
    assert others and not any("발밑" in note for note in others), others
    assert page.locator(shape+" option").all_inner_texts() == ["뭉게연기", "서리 안개", "마력 소용돌이", "지면 연막"]
    assert page.locator('#inspector [data-option-key="glow"]').count() == 1
    page.select_option(shape, "지면 연막")
    ready(page)
    ground = doc(page)
    options = ground["cues"][0]["options"]
    assert options["count"] == 12 and options["color"] == "#8b8198" and ground["cues"][0]["duration"] == 1.35
    # Only controls that affect this shape, with the ranges that keep its form.
    assert page.locator('#inspector [data-option-key="glow"]').count() == 0
    ranges = {key: page.locator(f'#inspector [data-option-key="{key}"]').evaluate("e=>[e.min,e.max]")
              for key in ["count", "rise", "spread", "startSize", "drift", "turbulence", "lifetime"]}
    assert ranges == {"count": ["6", "12"], "rise": ["24", "44"], "spread": ["60", "100"], "startSize": ["2", "14"],
                      "drift": ["-32", "32"], "turbulence": ["0", "14"], "lifetime": ["20", "100"]}, ranges
    assert notes(page).count(foot) == 1, notes(page)
    guide = page.locator("#inspector .range-guide")
    assert all(text in guide.inner_text() for text in ["11~12개", "36~44px", "85~100%", "0~7px", "75~100%"])
    page.locator("#seek").evaluate("(el)=>{el.value=.6;el.dispatchEvent(new Event('input'))}")
    page.wait_for_timeout(200)
    capture(page, "editor")
    page.click("#undo")
    assert doc(page) == first
    assert page.locator("#inspector .range-guide").count() == 0 and notes(page) == others
    page.select_option(shape, "지면 연막")
    assert doc(page) == ground
    # Existing presets and the default button leave the shape completely.
    page.click('[data-material-preset="0"]')
    preset = doc(page)["cues"][0]["options"]
    assert preset["style"] != "지면 연막"
    page.click("#undo")
    assert doc(page) == ground

    page.fill('#inspector [data-option-key="count"]', "9")
    page.fill('#inspector [data-option-key="drift"]', "12")
    page.fill('#inspector [data-option-key="rise"]', "44")
    ready(page)
    adjusted = doc(page)
    assert [adjusted["cues"][0]["options"][k] for k in ("count", "drift", "rise")] == [9, 12, 44]
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == adjusted

    page.click("#save-my-material")
    page.fill("#preset-name", "지면 연막 시험")
    assert "지면 연막" in page.inner_text("#preset-settings") and "빛" not in page.inner_text("#preset-settings")
    page.click("#preset-submit")
    page.click("#open-my-materials")
    thumb = page.locator("#material-results [data-preset-name] canvas").first
    assert thumb.evaluate("""c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n}""") > 100
    page.click("#material-results [data-preset-name]")
    page.click("#preset-submit")
    ready(page)
    layers = doc(page)
    assert len(layers["cues"]) == 2
    copied = dict(layers["cues"][1]["options"])
    copied.pop("patternSeed")
    assert copied == adjusted["cues"][0]["options"]
    capture(page, "my-material")

    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/"ground.guided.json"
    download.value.save_as(saved)
    page.click("#layer-export")
    with page.expect_download(timeout=60000) as download:
        page.click("#export-selected-particle")
    sheet = Path(target)/"ground.zip"
    download.value.save_as(sheet)
    with ZipFile(sheet) as archive:
        meta = [json.loads(archive.read(n)) for n in archive.namelist() if n.endswith(".json") and "guided" not in n]
        [atlas] = [m for m in meta if isinstance(m.get("frames"), list) and m["frames"] and "sourceSize" in m["frames"][0]]
    assert len(atlas["frames"]) == 41 and atlas["frames"][0]["sourceSize"] == {"w": 256, "h": 256}
    assert atlas["frames"][0]["pivot"] == {"x": .5, "y": .5}

    fresh = open_page(browser)
    fresh.goto(base+"/pages/easy.html?layers=1")
    fresh.wait_for_function("!!window.vfxEasy")
    fresh.set_input_files("#document-file", saved)
    fresh.wait_for_function("vfxEasy.document.cues.length===2")
    assert fresh.evaluate("vfxEasy.document") == layers
    fresh.close()
    page.close()
    print("PASS add, limits, undo, reload, my materials, file and 256 px sheet")


def skill_and_combat(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    before = doc(page)
    page.click("#open-materials")
    page.select_option("#material-mode", "add")
    page.click("#material-toggle")
    row = page.locator('[data-material="smoke"]')
    row.locator(".material-pick input").check()
    picture = "e=>e.querySelector('canvas').toDataURL()"
    old = row.evaluate(picture)
    row.locator("select").first.select_option("지면 연막")
    assert row.evaluate(picture) != old
    capture(page, "material-dialog")
    page.click("#material-apply")
    after = doc(page)
    assert after["cues"][:len(before["cues"])] == before["cues"]
    cue = after["cues"][-1]
    assert cue["options"]["style"] == "지면 연막" and cue["options"]["count"] == 12
    page.click("#practice-stage")
    page.wait_for_url("**/pages/combat.html?stage=*")
    page.wait_for_selector("#cast:enabled")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    page.wait_for_timeout(650)
    capture(page, "combat")
    page.wait_for_timeout(300)
    page.check("#light")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#score').textContent==='명중 2 / 사용 2'")
    page.wait_for_timeout(650)
    capture(page, "combat-bright")
    page.click("#stage-stop")
    page.close()
    print("PASS material dialog and combat test")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    compare_page(browser, base)
    layer_editor(browser, base, target)
    skill_and_combat(browser, base)
    assert not errors, errors
