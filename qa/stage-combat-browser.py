"""Use a reviewed local draw function, then transfer only rendered frames into practice."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_STORED
from browser_tools import chromium, studio_server

SOURCE = """// local-only aurora authoring code
return {layers:[{id:'nova',draw(p,t,{progress:q}){
  const blue=fx.hex('#30ccff'),white=fx.hex('#efffff'),pink=fx.hex('#ee78ff');
  const a=Math.max(0,1-q*q),radius=8+42*(1-(1-q)**4);
  p.glow(0,0,32,blue,a);
  p.glowRing(0,0,radius,4,pink,a*.6);
  p.ring(0,0,radius,2,blue,a);
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6+t*.6,x=Math.cos(angle),y=Math.sin(angle);
    const tip=radius*(i%2?.71:1.09);
    p.beam(x*tip,y*tip,x*tip*.54,y*tip*.54,3,i%2?pink:white,a);
    p.disc(x*radius,y*radius,2,white,a);
  }
  p.disc(0,0,9*(1-q),white,a);
}}]};"""

def capture(tab,name):
    if folder:
        tab.screenshot(path=folder/(name+".png"))


def download(selector,name):
    with page.expect_download(timeout=30000) as event:
        page.click(selector)
    path=(folder or Path(temp))/(name+".zip")
    event.value.save_as(path)
    return path


def field_pixel(tab):
    # Only the new effect has luminous cyan pixels inside the practice field.
    tab.wait_for_function("""() => {
       const c=document.querySelector('#field');
       const a=c.getContext('2d').getImageData(225,22,215,194).data;
       for(let i=0;i<a.length;i+=4)if(a[i+1]>155&&a[i+2]>215&&a[i]<135)return true;
    }""")


def make_page(width=1440):
    tab=browser.new_page(viewport={"width":width,"height":980})
    tab.set_default_timeout(15000)
    tab.on("dialog",lambda d:d.accept())
    tab.on("pageerror",lambda e: errors.append(str(e)))
    return tab


folder=Path(os.environ["PIXEL_STUDIO_UI_REPORT"]) if os.getenv("PIXEL_STUDIO_UI_REPORT") else None
if folder:
    folder.mkdir(parents=True,exist_ok=True)
with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    errors=[]
    page=make_page()
    page.goto(base+"/pages/advanced.html")
    page.wait_for_function("!!window.vfxStudio")
    page.fill("#project-name","오로라 개화")
    page.press("#project-name","Tab")
    page.fill("#source-code",SOURCE)
    page.click("#save-to-library")
    assert "코드 적용" in page.inner_text("#library-status")
    page.click("#apply-code")
    page.wait_for_function("vfxStudio.project.source.includes('local-only aurora')")
    page.evaluate("""() => {
       document.querySelector('#save-to-library').click();
       document.querySelector('#bake-cancel').click();
    }""")
    page.wait_for_function("document.querySelector('#library-status').textContent.includes('취소')")
    page.click("#save-to-library")
    page.wait_for_selector("#confirm-dialog[open]")
    assert "fps" in page.inner_text("#confirm-message")
    page.click("#confirm-ok")
    page.wait_for_function("document.querySelector('#library-status').textContent.includes('보관 완료')")
    capture(page,"frame-authoring")
    page.select_option("#advanced-stage","impact")
    page.click("#advanced-place")
    page.click("#confirm-ok")
    page.wait_for_url("**/pages/easy.html*")
    page.wait_for_function("vfxEasy.document.sources?.length===1 && vfxEasy.stats?.lightPixels>0")
    doc=page.evaluate("vfxEasy.document")
    assert doc["cues"][-1]["trigger"]=="contact"
    assert doc["sources"][0]["document"]["schema"]=="vfx-studio/frame-source@1"
    assert "local-only aurora" not in json.dumps(doc)
    page.get_by_role("button",name="사라질 때 효과 추가").click()
    page.locator("#library-picks button").filter(has_text="오로라 개화").click()
    page.click("#confirm-pick:enabled")
    assert page.evaluate("vfxEasy.document.sources.length===1 && vfxEasy.document.cues.length===3")
    page.click("#undo")
    page.locator("#stage-list .cue").last.click()
    page.click("#edit-nodes")
    page.fill('[data-node-option="light"]',"1.25")
    page.press('[data-node-option="light"]',"Tab")
    page.click("#node-apply")
    assert page.evaluate("vfxEasy.document.sources[0].document.light")==1.25
    current=page.evaluate("vfxEasy.document")
    page.get_by_role("button",name="사라질 때 효과 추가").click()
    page.locator("#library-picks button").filter(has_text="오로라 개화").click()
    page.wait_for_selector("#confirm-pick:enabled")
    page.click("#confirm-pick")
    assert "1 MiB" in page.inner_text("#vfx-import-status")
    assert page.evaluate("vfxEasy.document")==current
    page.click("#cancel-pick")
    page.locator("#stage-list .cue").last.click()
    page.wait_for_function("vfxEasy.stats?.lightPixels>0")
    capture(page,"frame-stage")
    sheet=download("#export-selected-particle","aurora-sheet")
    with ZipFile(sheet) as z:
        assert "atlas.png" in z.namelist()
        assert json.loads(z.read("effect.guided.json"))["sources"]==current["sources"]
    archive=download("#export-package","aurora-stage")
    with ZipFile(archive) as z:
        assert not any(b'local-only aurora' in z.read(n) for n in z.namelist())
        guided=next(n for n in z.namelist() if n.endswith('.guided.json'))
        assert json.loads(z.read(guided))==current

    page.click("#practice-stage")
    page.wait_for_url("**/pages/combat.html?stage=*")
    page.wait_for_selector("#cast:enabled")
    assert page.input_value("#skill")=="stage"
    page.click("#cast")
    page.wait_for_function("document.querySelector('#stage-events').dataset.event==='move'")
    assert page.inner_text("#score")=="명중 0 / 사용 1"
    page.wait_for_function("document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    field_pixel(page)
    capture(page,"practice-aurora")
    page.locator("#field").click(position={"x":340,"y":45})
    page.wait_for_function("document.querySelector('#stage-events').textContent.includes('빗나감')")
    assert page.inner_text("#score")=="명중 1 / 사용 2"
    page.click("#cast")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#score').textContent==='명중 3 / 사용 4'")
    page.click("#stage-stop")
    assert page.inner_text("#stage-events")=="준비"

    fresh=make_page(390)
    fresh.goto(base+"/pages/easy.html")
    fresh.get_by_role("button",name="맞았을 때 효과 추가").click()
    fresh.set_input_files("#vfx-file",sheet)
    fresh.click("#confirm-pick:enabled")
    assert fresh.evaluate("vfxEasy.document.sources[0].document")==current["sources"][0]["document"]
    fresh.click("#undo")
    fresh.set_input_files("#document-file",archive)
    fresh.wait_for_function("vfxEasy.document.sources?.length===1")
    assert fresh.evaluate("vfxEasy.document")==current
    fresh.goto(base+"/pages/combat.html")
    fresh.wait_for_selector("#cast:enabled")
    fresh.set_input_files("#stage-file",sheet)
    fresh.wait_for_function("document.querySelector('#stage-status').textContent.includes('지면 효과 교체')")
    fresh.set_input_files("#sheet",sheet)
    fresh.wait_for_function("document.querySelector('#status').textContent.includes('atlas.png')")
    # An untrusted ZIP can have a stale or modified compiled recipe. Read only the data document.
    data_only=Path(temp)/"data-stage.zip"
    with ZipFile(archive) as original, ZipFile(data_only,"w",compression=ZIP_STORED) as z:
        z.writestr(guided,original.read(guided))
        z.writestr("modified.skill.json",b"not an executable recipe")
    fresh.set_input_files("#stage-file",data_only)
    fresh.wait_for_selector('#stage-kind[data-source="file"]')
    assert fresh.input_value("#skill")=="stage"
    fresh.click("#cast")
    field_pixel(fresh)
    bad={**current,"source":"unexpected"}
    fresh.set_input_files("#stage-file",{"name":"bad.guided.json","mimeType":"application/json","buffer":json.dumps(bad).encode()})
    fresh.wait_for_function("document.querySelector('#stage-status').textContent.includes('열지 못했습니다')")
    assert fresh.inner_text("#stage-name")==current["name"]
    fresh.select_option("#stage-example","area")
    assert fresh.input_value("#stage-scale")=="0.5"
    fresh.click("#cast")
    fresh.wait_for_function("document.querySelector('#score').textContent==='명중 2 / 사용 2'")
    field_pixel(fresh)
    capture(fresh,"practice-mobile")
    for width in [320,390,768,1024]:
        fresh.set_viewport_size({"width":width,"height":870})
        assert fresh.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    page.select_option("#stage-example","sustain")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#score').textContent==='명중 4 / 사용 5'")
    page.wait_for_function("document.querySelector('#stage-events').textContent.includes('재생 완료')")
    assert page.inner_text("#score")=="명중 4 / 사용 5"
    page.goto(base+"/pages/combat.html?example=projectile")
    page.wait_for_selector("#cast:enabled")
    assert "6개 효과" in page.inner_text("#stage-status")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    capture(page,"practice-fireball")

    blocked=make_page()
    blocked.goto(base+"/pages/advanced.html")
    blocked.wait_for_function("!!window.vfxStudio")
    blocked.evaluate("""() => {
       const write=Storage.prototype.setItem;
       Storage.prototype.setItem=function(k,v){
          if(this===localStorage)throw new DOMException('Test quota','QuotaExceededError');
          return write.call(this,k,v);
       };
    }""")
    blocked.fill("#project-name","임시 작업")
    blocked.press("#project-name","Tab")
    blocked.click("#advanced-place")
    blocked.wait_for_function("document.querySelector('#library-status').textContent.includes('원본 저장')")
    assert blocked.url.endswith("advanced.html")
    assert blocked.input_value("#project-name")=="임시 작업"
    assert not errors,errors
    print("PASS custom frames, cancel, shared reuse, size and quota guards, ZIP and sheet, direct practice, miss, overlap, mobile, pulse and safe reload")
