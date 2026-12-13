"""Reopen real 1.1/1.2 downloads. --capture uses checksum-pinned local release copies only."""
import hashlib
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse, unquote
from zipfile import ZipFile, ZIP_STORED

from browser_tools import chromium, studio_server

fixtures = Path(__file__).parent / "fixtures" / "upgrade"
hashes = {
    "1.1.0": "2fa05942cf7c6cd993d7ce6e390d1ffed1aca172026159af9bf6c8d52d1ffaaa",
    "1.2.0": "df0306a31c03422dbfc826cae3f62a8948b77468e500104446b39a2815e21f9d",
}
prefix = "pixel-vfx-studio."
accept = True
errors = []
messages = []

def respond(dialog):
    messages.append(dialog.message)
    dialog.accept() if accept else dialog.dismiss()

def tab():
    page = browser.new_page(accept_downloads=True)
    page.set_default_timeout(20000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", respond)
    return page

def wait(page):
    page.wait_for_function("!!window.vfxEasy && vfxEasy.stats!==null")

def signature(page):
    # Hash real worker pixels, not the changing editor layout or PNG encoder.
    return page.evaluate("""async () => {
      const c=document.querySelector('#easy-canvas'),ctx=c.getContext('2d'),seek=document.querySelector('#seek');
      const frames=[];
      for(const time of [.06,.24,.49]){
        const next=new Promise(resolve=>{
          const paint=ctx.putImageData;
          ctx.putImageData=function(...args){paint.apply(this,args);ctx.putImageData=paint;resolve();};
        });
        seek.value=time;seek.dispatchEvent(new Event('input'));
        await next;
        const rgba=ctx.getImageData(0,0,c.width,c.height).data;
        const hash=await crypto.subtle.digest('SHA-256',rgba);
        frames.push([time,c.width,c.height,vfxEasy.stats.colorPixels,vfxEasy.stats.lightPixels,
                    Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')]);
      }
      return frames;
    }""")

def storage(page):
    return page.evaluate("Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('pixel-vfx-studio.')))")

def backup(page):
    page.click(".more summary")
    page.click("#empty-document")
    page.click(".more summary")
    page.click("#undo")
    page.fill("#document-name",page.input_value("#document-name")+" 수정본")
    page.press("#document-name","Tab")

def capture(version, page, url):
    package = Path("artifacts/releases/v"+version)/("pixel-studio-"+version+".zip")
    assert hashlib.sha256(package.read_bytes()).hexdigest()==hashes[version]
    with ZipFile(package) as previous:
        # Route only this isolated context. The site URL, tab and storage origin
        # are unchanged when the current build takes over.
        def serve(route):
            path = unquote(urlparse(route.request.url).path)
            filename = "pixel-studio-"+version+path
            if filename not in previous.namelist():
                route.fulfill(status=404,body=b"")
                return
            mime = {".js":"text/javascript",".html":"text/html; charset=utf-8",
                    ".css":"text/css",".json":"application/json",".png":"image/png"}
            route.fulfill(body=previous.read(filename),content_type=mime.get(Path(filename).suffix,"application/octet-stream"))
        page.context.route(base+"/**",serve)
        page.goto(base+"/pages/easy.html")
        wait(page)
        page.fill("#document-name","이전 파이어볼 "+version)
        page.press("#document-name","Tab")
        if version=="1.2.0":
            backup(page)
            page.goto(url)
            page.wait_for_function("!!window.vfxEasy")
            page.click("#open-library")
            for id in ["fire/campfire#flame-tongue","holy/heal#heart"]:
                page.locator('#part-grid button[data-id="'+id+'"]').click()
            page.click("#part-apply")
            page.wait_for_function("vfxEasy.document.cues.length===2")
            page.locator("#stage-list .cue").last.click()
            field=page.locator('#inspector [aria-label="시작을 늦추기 (초)"]')
            field.fill(".12")
            field.press("Tab")
            page.fill("#document-name","이전 레이어")
            page.press("#document-name","Tab")
            page.click("#layer-save")
            page.fill("#assembly-vfx-name","오래된 불꽃")
            page.click("#save-assembly-vfx")
            assert "보관 완료" in page.inner_text("#assembly-vfx-status")
            backup(page)
            page.evaluate("""async ()=>{
              const {newBundle}=await import('/src/effects/material-parts/bundle.js');
              const {saveFavorites,saveBundle}=await import('/studio/materials/storage.js');
              const bundle=newBundle(),id='fire/campfire#flame-tongue';
              bundle.name='이전 재료 묶음';bundle.layers=[{id,hidden:false,delay:3}];
              saveBundle(localStorage,bundle);saveFavorites(localStorage,new Set([id]));
            }""")
        for suffix,button in [("guided.json","#save-document"),("zip","#export-package" if version=="1.1.0" else "#export-composite")]:
            with page.expect_download(timeout=90000) as result:
                page.click(button)
            result.value.save_as(fixtures/(version+"."+suffix))
        wait(page)
        record={"archiveSHA256":hashes[version],"storage":storage(page),"frames":signature(page)}
        (fixtures/(version+"-baseline.json")).write_text(json.dumps(record,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
        page.context.unroute(base+"/**",serve)
    return record

def verify_sessions(page, record):
    before=record["storage"]
    page.goto(base+"/pages/easy.html?layers=1")
    wait(page)
    for slot,route in [("layers","?layers=1"),("easy","")]:
        page.goto(base+"/pages/easy.html"+route)
        wait(page)
        key=prefix+slot+".v1"
        assert before[key]!=before[key+".previous"]
        assert page.evaluate("vfxEasy.document")==json.loads(before[key])
        assert storage(page)==before
        page.click(".more summary")
        page.click("#restore-backup")
        assert page.evaluate("vfxEasy.document")==json.loads(before[key+".previous"])
        page.click("#undo")
        assert page.evaluate("vfxEasy.document")==json.loads(before[key])
    page.goto(base+"/pages/shelf.html")
    page.wait_for_selector("#shelf-list button")
    assert "오래된 불꽃" in page.inner_text("#shelf-list")
    page.click("#layer-mode")
    page.click("#material-favorites")
    assert page.locator("#material-results [data-id]").count()==1
    assert page.locator("#material-results [data-id]").first.get_attribute("data-id")=="fire/campfire#flame-tongue"
    page.click("#open-library")
    page.select_option("#part-saved",label="내 묶음 · 이전 재료 묶음 · 1개")
    assert page.locator("#part-list>div").count()==1
    assert storage(page)==before

with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    for version in hashes:
        route=base+"/pages/easy.html"+("?layers=1" if version=="1.2.0" else "")
        session=tab()
        if "--capture" in sys.argv:
            fixtures.mkdir(parents=True,exist_ok=True)
            baseline=capture(version,session,route)
        else:
            baseline=json.loads((fixtures/(version+"-baseline.json")).read_text(encoding="utf8"))
            session.goto(base+"/")
            session.evaluate("values=>{for(const [key,value] of Object.entries(values))localStorage.setItem(key,value)}",baseline["storage"])
        assert baseline["archiveSHA256"]==hashes[version]
        assert any(frame[3]+frame[4]>0 for frame in baseline["frames"])
        if version=="1.2.0":
            verify_sessions(session,baseline)
        session.close()
        source=json.loads((fixtures/(version+".guided.json")).read_text(encoding="utf8"))
        for suffix in ["guided.json","zip"]:
            page=tab()
            page.goto(route)
            page.wait_for_function("!!window.vfxEasy")
            assert not storage(page)
            page.set_input_files("#document-file",fixtures/(version+"."+suffix))
            page.wait_for_function("name=>vfxEasy.document.name===name",arg=source["name"])
            wait(page)
            assert page.evaluate("vfxEasy.document")==source
            assert signature(page)==baseline["frames"],(version,suffix)
            page.close()
        print("PASS",version,"original JSON and ZIP, document equality and three pixel hashes")

    page=tab()
    page.goto(base+"/pages/easy.html")
    wait(page)
    old=page.evaluate("vfxEasy.document")
    accept=False
    with page.expect_event("dialog"):
        page.set_input_files("#document-file",fixtures/"1.1.0.zip")
    assert "가져온 파일" in messages[-1]
    assert page.evaluate("vfxEasy.document")==old and not storage(page)
    accept=True
    page.set_input_files("#document-file",{"name":"bad.guided.json","mimeType":"application/json","buffer":b"{bad"})
    page.wait_for_selector("#notice:visible")
    assert page.evaluate("vfxEasy.document")==old and not storage(page)
    # Only the editable data may be consumed. An accompanying recipe must
    # never be sent to a worker or evaluated by the editor.
    page.evaluate("""() => {
      window.untrusted=false;
      const post=Worker.prototype.postMessage;
      Worker.prototype.postMessage=function(msg,...args){
        if(JSON.stringify(msg).includes('__FOREIGN_RECIPE__'))window.untrusted=true;
        return post.call(this,msg,...args);
      }
    }""")
    altered=Path(temp)/"mixed.zip"
    with ZipFile(altered,"w",compression=ZIP_STORED) as z:
        z.writestr("copy.guided.json",(fixtures/"1.1.0.guided.json").read_bytes())
        z.writestr("copy.skill.json",json.dumps({"source":"globalThis.untrusted=true;/*__FOREIGN_RECIPE__*/"}))
    page.set_input_files("#document-file",altered)
    page.wait_for_function("vfxEasy.document.name.includes('1.1.0') && !!vfxEasy.stats")
    assert not page.evaluate("window.untrusted")
    assert not errors,errors
    print("PASS same-origin autosave, backups, shelf, bundle, favorites, invalid input, cancellation and external recipe isolation")
