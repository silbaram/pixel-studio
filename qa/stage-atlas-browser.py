"""A multi-source composition, its offline player and both practice field import paths."""
import json
import os
from pathlib import Path
from subprocess import run
from struct import unpack_from
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from zlib import decompress
from browser_tools import chromium,studio_server

def samples(png):
    offset,data=8,bytearray()
    while offset<len(png):
        size,kind=unpack_from(">I4s",png,offset)
        if kind==b"IDAT":
            data.extend(png[offset+8:offset+8+size])
        offset+=size+12
    return png[16:29],decompress(data)

out=Path(os.environ.get("PIXEL_STUDIO_UI_REPORT","artifacts/material-audit")).resolve()
out.mkdir(parents=True,exist_ok=True)
errors=[]
with studio_server() as base,chromium() as browser,TemporaryDirectory() as tmp:
    def tab(width=1440):
        page=browser.new_page(viewport={"width":width,"height":940},accept_downloads=True)
        page.on("pageerror",lambda exc:errors.append(str(exc)))
        page.on("dialog",lambda dialog:dialog.accept())
        page.set_default_timeout(30000)
        return page

    def save(page,button,folder):
        with page.expect_download(timeout=90000) as item:
            page.click(button)
        target=folder/item.value.suggested_filename
        item.value.save_as(target)
        return target

    def choose(page,parts):
        page.wait_for_selector("#part-library[open]")
        for part in parts:
            page.locator('#part-grid button[data-id="'+part+'"]').click()
        page.click("#part-new")

    parts=["fire/campfire#flame-tongue","holy/heal#heart","explosions/big-explosion#wave","fire/fireball#embers"]
    editor=tab()
    editor.goto(base+"/pages/easy.html?library=1")
    choose(editor,parts)
    editor.wait_for_function("()=>vfxEasy.document.cues.length===4 && vfxEasy.stats?.regions.length")
    editor.fill("#document-name","불꽃의 치유")
    editor.locator("#document-name").press("Tab")
    for key,value in [("배치 배율","1.35"),("가로 위치","8"),("시작을 늦추기 (초)","0.1"),("보이는 시간 (초)","1.5")]:
        control=editor.locator('#inspector [aria-label="'+key+'"]')
        control.fill(value)
        control.press("Tab")
    original=editor.evaluate("vfxEasy.document")
    assert original["cues"][0]["delay"]==.1
    editor.select_option("#background","#d8dce3")
    editor.evaluate("""() => {
        document.querySelector('#export-composite').click();
        if (!document.querySelector('#export-selected-particle').disabled) throw Error('busy');
        document.querySelector('#cancel-composite').click();
    }""")
    editor.wait_for_function("()=>document.querySelector('#composite-status').textContent.includes('취소')")
    archive=save(editor,"#export-composite",out)
    assert archive.name=="stage-material-assembly.sheet.zip"
    with ZipFile(archive) as z:
        assert z.testzip() is None
        meta=json.loads(z.read("atlas.json"))
        assert json.loads(z.read(meta["meta"]["vfx"]["sourceProject"]))==original
        assert {"stage","pivot"}<=meta["meta"]["vfx"].keys()
        assert {"material-assembly.skill.json","material-assembly.handoff.json","third-party/pixelfx-LICENSE.txt"}<=set(z.namelist())
        ferrum=json.loads(z.read("stage.ferrum.json"))
        assert ferrum["texture"]["image"]=="atlas.png"
        clip=ferrum["components"]["visual"]["animationSet"]["clips"][0]
        assert clip["frameDurationsMs"]==[frame["duration"] for frame in meta["frames"]]
        cli=run(["node","tools/render.mjs","--project",str(archive),"--export-stage","--out",tmp],
                check=True,capture_output=True,encoding="utf-8")
        with ZipFile(json.loads(cli.stdout)["path"]) as other:
            assert json.loads(other.read("atlas.json"))==meta
            assert samples(other.read("atlas.png"))==samples(z.read("atlas.png"))
        for name in ("preview.html","preview.js","player.js","atlas.png"):
            z.extract(name,tmp)
    assert len(meta["frames"])>10 and "프레임" in editor.inner_text("#composite-status")
    editor.click("#sheet-result summary")
    editor.wait_for_function("""()=>{const c=document.querySelector('#sheet-result canvas');
        const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        return p.some((v,i)=>i%4===3&&v>0) && p.some((v,i)=>i%4===3&&!v)}""")
    animation=save(editor,"#sheet-result button",out)
    assert animation.suffix==".apng" and b"acTL" in animation.read_bytes()[:80]
    editor.locator(".handoff").screenshot(path=out/"stage-sheet.png")
    editor.close()
    editor=tab(390)
    editor.goto(base+"/pages/easy.html")
    editor.wait_for_function("()=>window.vfxEasy?.document.cues.length===1")
    editor.set_input_files("#document-file",archive)
    editor.wait_for_function("()=>vfxEasy.document.cues.length===4")
    assert editor.evaluate("vfxEasy.document")==original
    assert editor.locator(".handoff").evaluate("e=>e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().right<=innerWidth")
    editor.close()

    demo=tab()
    demo.clock.install()
    demo.goto((Path(tmp)/"preview.html").as_uri())
    demo.wait_for_selector("#replay:enabled")
    assert demo.title()==original["name"]
    demo.clock.run_for(round(meta["meta"]["vfx"]["durationMs"])+100)
    canvas=demo.locator("canvas")
    empty=canvas.screenshot()
    demo.click("#replay")
    demo.clock.run_for(250)
    assert canvas.screenshot(path=out/"stage-offline.png")!=empty
    demo.close()

    game=tab()
    game.clock.install(time="2026-01-01T00:00:00Z")
    game.clock.pause_at("2026-01-01T00:00:01Z")
    game.goto(base+"/pages/combat.html")
    game.wait_for_selector("#cast:enabled")
    game.set_input_files("#sheet",archive)
    game.wait_for_function("document.querySelector('#status').textContent.includes('atlas.png')")
    field=game.locator("#field")
    game.clock.run_for(50)
    empty=field.evaluate("c=>c.toDataURL()")
    game.locator("#cast").dispatch_event("click")
    game.clock.run_for(320)
    assert game.inner_text("#score")=="명중 1 / 사용 1"
    assert field.evaluate("c=>c.toDataURL()")!=empty
    field.screenshot(path=out/"stage-sheet-practice.png")
    game.clock.run_for(round(meta["meta"]["vfx"]["durationMs"])+50)
    assert field.evaluate("c=>c.toDataURL()")==empty
    game.close()

    live=tab(390)
    live.goto(base+"/pages/combat.html")
    live.wait_for_selector("#cast:enabled")
    live.set_input_files("#stage-file",archive)
    live.wait_for_selector('#stage-kind[data-source="file"]')
    assert live.input_value("#skill")=="stage"
    assert live.inner_text("#stage-name")==original["name"]
    live.click("#cast")
    live.wait_for_function("()=>document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    live.wait_for_function("""()=>{const p=document.querySelector('#field').getContext('2d')
        .getImageData(285,30,100,85).data;
        return p.some((v,i)=>i%4===0&&v>145)}""")
    live.locator("#field").screenshot(path=out/"stage-sheet-mobile.png")
    live.close()

    advanced=tab()
    advanced.goto(base+"/pages/advanced.html?library=1")
    choose(advanced,parts[:2])
    advanced.click("#confirm-ok")
    advanced.wait_for_function("()=>vfxStudio.project.composition?.inputs.length===2 && vfxStudio.currentStats.colorPixels>0")
    advanced.click("#export-open")
    advanced_zip=save(advanced,"#export-atlas",Path(tmp))
    with ZipFile(advanced_zip) as z:
        atlas=json.loads(z.read("material-effect.composite.json"))
        assert len(atlas["meta"]["vfx"]["composition"]["groups"])==2
    advanced.goto(base+"/pages/combat.html")
    advanced.wait_for_selector("#cast:enabled")
    advanced.set_input_files("#sheet",advanced_zip)
    advanced.wait_for_function("()=>document.querySelector('#status').textContent.includes('material-effect.composite.png')")
    advanced.click("#cast")
    advanced.wait_for_function("()=>document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    assert not errors,errors
    print("PASS stage ZIP, CLI parity, cancel, APNG, restore, offline replay, sheet, live and advanced practice",len(meta["frames"]),"frames",archive)
