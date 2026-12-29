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

def expected_work(text):
    # Since 1.5, only the heal heart in this fixture receives a default repair.
    work=json.loads(text)
    for cue in work["cues"]:
        if cue["effect"]=="extracted-heal-heart":
            assert "quality" not in cue["options"]
            cue["options"]["quality"]={"version":"enhanced-v2","strength":100}
    return work

def expected_frames(page,source,baseline):
    frames=baseline["frames"]
    fireball=[c["effect"] for c in source["cues"]]==["pixelfx-fireball"]
    if not fireball and not any(c["effect"]=="extracted-heal-heart" for c in source["cues"]):
        return frames
    # Reproduce the archived bounds before comparing the old pixel hashes.
    raw=page.evaluate("""async work=>{
      const {compileGuidedDocument}=await import('/src/core/guided-authoring.js');
      const {prepareRecipePreview}=await import('/src/core/skill-recipe.js');
      const {recipe,scenario}=compileGuidedDocument(work);
      if(work.cues.length===1 && work.cues[0].effect==='pixelfx-fireball'){
        recipe.assets[0].project.height=56;
      }
      const draw=prepareRecipePreview(recipe);
      const frames=[];
      for(const t of [.06,.24,.49]){
        const r=draw(scenario.id,t,{...recipe.preview,background:'#101722'});
        const hash=await crypto.subtle.digest('SHA-256',r.rgba);
        frames.push([t,r.width,r.height,r.stats.colorPixels,r.stats.lightPixels,
          Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')]);
      }
      return frames;
    }""",source)
    assert raw==frames
    if fireball:
        # Reference rendered with an oversized 128px buffer. The 1.1.0
        # crop is unchanged; only previously missing halo pixels are added.
        return [
            [.06,768,560,926,4847,"51dcd25857cc134ebb65b164244f685e1b24ff1e0bd70b8b6854079749c938f9"],
            [.24,768,560,857,4872,"f85a95442f4ab4ec45bb9a30c5ae41a278fc8c03af9211691a2963624d6eb6a6"],
            [.49,768,560,889,4835,"4b3c0d2d42a478c3ae42ef22bbd2979674949e86f188c90952a8931531a9caea"]
        ]
    # The enhanced-v2 heart adds six colour pixels at 0.49 s only.
    return [*frames[:2],[.49,768,560,439,439,"91510d66fa7c70ed81720b1003b607f0dfeee90ee14748844244507eec6f8e74"]]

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
              const {saveBundle}=await import('/studio/materials/storage.js');
              const bundle=newBundle(),id='fire/campfire#flame-tongue';
              bundle.name='이전 재료 묶음';bundle.layers=[{id,hidden:false,delay:3}];
              saveBundle(localStorage,bundle);localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify([id]));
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

def originals(page):
    """What was stored before. The editor only adds an entry for the favourite of the old list, which keeps it when an older page leaves it out."""
    now=storage(page)
    added={key:now.pop(key) for key in list(now) if key.startswith(prefix+"material-library.v2.")}
    assert added=={prefix+"material-library.v2.favorite.fire/campfire#flame-tongue":'{"on":true,"listed":true}'}
    return now

def verify_sessions(page, record):
    before=record["storage"].copy()
    page.goto(base+"/pages/easy.html?layers=1")
    wait(page)
    for slot,route in [("layers","?layers=1"),("easy","")]:
        page.goto(base+"/pages/easy.html"+route)
        wait(page)
        key=prefix+slot+".v1"
        assert before[key]!=before[key+".previous"]
        expected=expected_work(before[key])
        assert page.evaluate("vfxEasy.document")==expected
        assert originals(page)==before
        page.click(".more summary")
        page.click("#restore-backup")
        assert page.evaluate("vfxEasy.document")==expected_work(before[key+".previous"])
        page.click("#undo")
        assert page.evaluate("vfxEasy.document")==expected
        # Loading is read-only. After an explicit undo only the current
        # document can acquire the repair, never the backup or other keys.
        if expected!=json.loads(before[key]):
            after=originals(page)
            assert json.loads(after[key])==expected
            before[key]=after[key]
        assert originals(page)==before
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
    assert originals(page)==before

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
        text=(fixtures/(version+".guided.json")).read_text(encoding="utf8")
        source=json.loads(text)
        for suffix in ["guided.json","zip"]:
            page=tab()
            page.goto(route)
            page.wait_for_function("!!window.vfxEasy")
            assert not storage(page)
            page.set_input_files("#document-file",fixtures/(version+"."+suffix))
            page.wait_for_function("name=>vfxEasy.document.name===name",arg=source["name"])
            wait(page)
            assert page.evaluate("vfxEasy.document")==expected_work(text)
            assert signature(page)==expected_frames(page,source,baseline),(version,suffix)
            page.close()
        print("PASS",version,"original JSON and ZIP, expected document migration and pixel hashes")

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
