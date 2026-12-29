"""The room above and below the gun smoke of the cannon shot: saved work opens in its old size, and the room is switched on and off apart from the drawing."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from shot_dirt_checks import capture, doc, drawn, errors, open_page, ready

room = ".margin-control input"
fixture = Path(__file__).parents[1]/"tests/fixtures/shot-dirt-original.json"
size = "async()=>{const {project:p}=(await import('/src/core/guided-authoring.js')).compileGuidedDocument(vfxEasy.document).recipe.assets[0];return [p.width,p.height];}"


def editor(browser, base, target, index, native, tall):
    """A work saved before this opens without the room, in its old size, and can be given it."""
    old = json.loads(fixture.read_text(encoding="utf-8"))["documents"]["smoke/17"]["saved"]
    old["cues"] = [old["cues"][index]]
    file = Path(target)/"old.guided.json"
    file.write_text(json.dumps(old), encoding="utf-8")
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file", file)
    page.wait_for_function("vfxEasy.document.cues.length===1")
    ready(page)
    assert doc(page) == old and "margin" not in old["cues"][0]["options"] and not page.is_checked("#inspector "+room)
    assert page.evaluate(size) == native
    before = page.evaluate(drawn, [30, 64])
    page.check("#inspector "+room)
    ready(page)
    wide = doc(page)
    assert wide["cues"][0]["options"].pop("margin") == "full" and wide == old and page.evaluate(size) == tall
    after = page.evaluate(drawn, [30, 64])
    # The rows move down by the room above. At frame 64 there is also more smoke than before.
    moved = lambda text: [";".join(",".join([x, str(int(y)+48), v]) for x, y, v in (cell.split(",") for cell in plane.split(";") if cell)) for plane in [text]][0]
    assert after[0].strip(";") == moved(before[0]) and len(after[1]) > len(before[1])
    assert "출력 크기만 커집니다" in page.inner_text("#inspector .margin-control small")
    capture(page, f"cannonball-margin-on-{index}")
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert page.is_checked("#inspector "+room) and page.evaluate(drawn, [30, 64]) == after
    page.uncheck("#inspector "+room)
    ready(page)
    assert doc(page) == old and page.evaluate(drawn, [30, 64]) == before
    page.click("#undo")
    assert page.is_checked("#inspector "+room)
    page.evaluate("localStorage.clear()")
    page.close()


def material_page(browser, base):
    """New from the library it has the room. It can be switched off, saved without it, and comes back with undo."""
    page = open_page(browser)
    page.goto(base+"/pages/materials.html?part=projectiles%2Fcannonball%23cloud")
    page.locator("#single-variants "+room).wait_for()
    shown = lambda: page.inner_text("#size")
    assert page.is_checked("#single-variants "+room)
    tall = shown()
    page.uncheck("#single-variants "+room)
    native = shown()
    # The default seed needs no room, so the preview is framed by the same drawing.
    page.check("#single-variants "+room)
    assert shown() == tall, (tall, native)
    page.click("#add")
    assert page.is_checked(".layer "+room)
    page.uncheck(".layer "+room)
    page.fill("#name", "여백 시험")
    page.click("#save")
    page.reload()
    page.locator(".layer "+room).wait_for()
    assert not page.is_checked(".layer "+room)
    page.check(".layer "+room)
    page.click("#undo")
    assert not page.is_checked(".layer "+room)
    # No other material has it.
    page.goto(base+"/pages/materials.html?part=explosions%2Fdirt-explosion%23sim-smoke")
    page.locator("#single-variants .edition-control").wait_for()
    assert page.locator(room).count() == 1 and page.locator("#single-variants "+room).count() == 0
    capture(page, "cannonball-materials-margin")
    page.evaluate("localStorage.clear()")
    page.close()


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    editor(browser, base, target, 0, [208, 116], [208, 212])
    editor(browser, base, target, 2, [320, 204], [320, 300])
    material_page(browser, base)
    assert not errors, errors
    print("PASS saved layer and complete effect keep their size, room on and off, reload, undo, material page, saved bundle")
