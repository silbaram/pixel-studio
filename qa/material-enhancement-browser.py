"""Current materials, revision history, legacy upgrades and sheet round trip."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from zipfile import ZipFile
from browser_tools import chromium, studio_server

out=Path("artifacts/material-quality")
out.mkdir(parents=True,exist_ok=True)
body="fire/fireball#body"
tail="fire/fireball#tail"
errors=[]
with studio_server() as base, chromium() as browser, TemporaryDirectory() as tmp:
    page=browser.new_page(viewport={"width":1366,"height":900},accept_downloads=True)
    page.set_default_timeout(13000)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("dialog",lambda d:d.accept())
    def cues():
        return page.evaluate("vfxEasy.document.cues")
    def value(n=0):
        return cues()[n]["options"].get("quality",{}).get("strength")
    def wait_preview():
        page.wait_for_selector('#quality-dialog[aria-busy="false"]')
        assert not page.inner_text("#quality-error")
        assert not page.locator("#quality-original").count()
        assert page.locator("#quality-dialog canvas").count()==1
        assert page.locator("#quality-dialog canvas").evaluate("c=>c.width>0 && !!c.style.width")
    def strength(n):
        page.locator("#quality-strength").evaluate("(el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))}",n)
    def sheet(name,button="#export-composite"):
        with page.expect_download(timeout=60000) as download:
            page.click(button)
        file=Path(tmp)/(name+".zip")
        download.value.save_as(file)
        with ZipFile(file) as archive:
            data=json.loads(archive.read(next(f for f in archive.namelist() if f.endswith(".guided.json"))))
            pixels=archive.read("atlas.png")
        return file,data["cues"],pixels

    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.fill("#material-query",body)
    page.locator('#material-results [data-id="'+body+'"]').click()
    assert "보정 100%" in page.inner_text("#sample-quality")
    page.click("#sample-quality")
    wait_preview()
    page.locator("#quality-dialog").screenshot(path=out/"quality-body.png")
    cursor=page.input_value("#quality-time")
    page.select_option("#quality-view","group")
    page.select_option("#quality-bg","light")
    page.select_option("#quality-zoom","2")
    wait_preview()
    assert page.input_value("#quality-time")==cursor
    page.locator("#quality-dialog").screenshot(path=out/"quality-whole.png")
    page.click("#quality-play")
    page.wait_for_function("(i)=>document.querySelector('#quality-time').value!==i",arg=cursor)
    page.click("#quality-play")
    page.set_viewport_size({"width":360,"height":780})
    assert page.locator("#quality-dialog").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    page.locator("#quality-dialog").screenshot(path=out/"quality-mobile.png")
    page.set_viewport_size({"width":1366,"height":900})
    strength(72)
    page.click("#quality-apply")
    assert not cues()
    page.click("#sample-add")
    assert value()==72
    page.click("#layer-quality")
    wait_preview()
    strength(35)
    page.keyboard.press("Escape")
    assert value()==72
    page.click("#layer-quality")
    wait_preview()
    strength(100)
    page.click("#quality-apply")
    assert value()==100
    page.click("#undo")
    assert value()==72
    page.get_by_role("button",name="레이어 복제",exact=True).click()
    assert value(1)==72
    page.click("#layer-quality")
    wait_preview()
    strength(43)
    page.click("#quality-apply")
    assert (value(),value(1))==(72,43)
    page.click("#undo")
    page.click("#undo")
    assert len(cues())==1 and value()==72
    page.fill("#material-query",tail)
    page.locator('#material-results [data-id="'+tail+'"]').click()
    page.click("#sample-add")
    assert (value(),value(1))==(72,100)
    page.click("#layer-quality")
    wait_preview()
    strength(32)
    page.click("#quality-apply")
    assert (value(),value(1))==(72,32)
    page.click("#layer-quality")
    wait_preview()
    page.select_option("#quality-view","group")
    page.wait_for_selector('#quality-dialog[aria-busy="false"]')
    assert page.locator("#quality-dialog canvas").first.evaluate("c=>c.width<768")
    page.locator("#quality-dialog").screenshot(path=out/"quality-editor.png")
    page.click("#quality-close")
    page.fill("#document-name","혼합 재료")
    page.click("#layer-save")
    page.click("#save-assembly-vfx")
    assert "이 브라우저" in page.inner_text("#assembly-vfx-status")
    saved=cues()
    page.reload()
    page.wait_for_function("!!window.vfxEasy")
    assert cues()==saved
    page.click("#layer-export")
    file,metadata,enhanced=sheet("mixed")
    assert metadata==saved
    page.click("#layer-export")
    page.locator(".seq-clip").first.click()
    assert page.evaluate("vfxEasy.selectedId")==saved[0]["id"]
    page.click("#layer-export")
    _,single,_=sheet("single","#export-selected-particle")
    assert single==saved[:1]
    page.click("#layer-export")
    page.click("#layer-quality")
    wait_preview()
    strength(100)
    page.click("#quality-apply")
    page.click("#layer-export")
    _,metadata,restored=sheet("full")
    assert restored!=enhanced and metadata[0]["options"]["quality"]["strength"]==100
    page.set_input_files("#document-file",file)
    page.wait_for_function("vfxEasy.document.cues[0].options.quality?.strength===72")
    assert cues()==saved

    page.goto(base+"/pages/materials.html?part="+quote(body))
    assert "보정 100%" in page.inner_text("#single-quality")
    page.click("#single-quality")
    wait_preview()
    strength(66)
    page.click("#quality-apply")
    page.click("#add")
    page.locator('.card[data-id="'+tail+'"] .quick').click()
    assert "보정 100%" in page.inner_text("#layers")
    page.fill("#name","개선한 불꽃")
    page.click("#save")
    page.reload()
    page.wait_for_selector("#layers .adjust-quality")
    assert "66%" in page.inner_text("#layers")
    page.click("#mix")
    page.click("#send-stage")
    page.wait_for_selector("#part-library[open]")
    assert "66%" in page.inner_text("#part-list")
    page.locator("#part-list .adjust-quality").last.click()
    wait_preview()
    strength(57)
    page.click("#quality-apply")
    page.click("#part-new")
    page.wait_for_function("vfxEasy.document.cues.length===2")
    assert (value(),value(1))==(66,57)
    page.goto(base+"/pages/materials.html?part="+quote("explosions/big-explosion#shell"))
    page.click("#single-quality")
    wait_preview()
    page.locator("#quality-dialog").screenshot(path=out/"quality-shockwave.png")
    page.select_option("#quality-view","group")
    page.wait_for_selector('#quality-dialog[aria-busy="false"]')
    wait_preview()
    page.goto(base+"/pages/materials.html?part="+quote("fire/fireball#surface"))
    assert page.is_hidden("#single-quality")
    # Simulate an ungraded draft and an earlier pilot setting.
    page.evaluate("""()=>{
      const key='pixel-vfx-studio.material-library.v1.draft',b=JSON.parse(localStorage.getItem(key));
      delete b.layers[0].quality;
      b.layers[1].quality={version:'enhanced-v1',strength:44};
      localStorage.setItem(key,JSON.stringify(b));
    }""")
    page.goto(base+"/pages/materials.html?part="+quote(body))
    assert "보정 100%" in page.inner_text("#single-quality")
    assert "보정 44%" in page.inner_text("#layers")
    page.click("#mix")
    page.click("#send-stage")
    page.wait_for_selector("#part-library[open]")
    page.click("#part-new")
    page.wait_for_function("vfxEasy.document.cues[0].effect==='extracted-fireball-body'")
    assert (value(),value(1))==(100,44)
    assert all(c["options"]["quality"]["version"]=="enhanced-v2" for c in cues())

    # Layer-only changes are independent of the catalog's version history.
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    assert (value(),value(1))==(72,32)
    def pick():
        page.fill("#material-query",body)
        page.locator('#material-results [data-id="'+body+'"]').click()
        page.click("#sample-quality")
        wait_preview()
        page.click("#quality-summary")
    pick()
    assert page.input_value("#quality-strength")=="100"
    assert page.is_disabled("#quality-save-version")
    strength(61)
    page.fill("#quality-note","은은한 불꽃")
    page.click("#quality-save-version")
    assert "최신 v2" in page.inner_text("#quality-summary")
    assert page.is_disabled("#quality-save-version")
    page.locator("#quality-dialog").screenshot(path=out/"quality-versions.png")
    page.click("#quality-close")
    page.click("#sample-cancel")
    page.reload()
    page.wait_for_function("!!window.vfxEasy")
    assert (value(),value(1))==(72,32)
    pick()
    assert page.input_value("#quality-strength")=="61"
    assert "은은한 불꽃" in page.inner_text("#quality-versions")
    page.set_viewport_size({"width":360,"height":780})
    assert page.locator("#quality-dialog").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    page.locator("#quality-dialog").screenshot(path=out/"quality-versions-mobile.png")
    page.select_option("#quality-versions","0")
    assert page.input_value("#quality-strength")=="100"
    page.click("#quality-save-version")
    assert "최신 v3" in page.inner_text("#quality-summary")
    page.click("#quality-apply")
    page.click("#sample-add")
    assert (value(),value(1),value(2))==(72,32,100)
    page.goto(base+"/")
    page.click("#project-panel summary")
    page.wait_for_selector('#project-panel[data-ready="yes"]')
    with page.expect_download() as project:
        page.click("#project-save")
    with browser.new_context() as clean:
        other=clean.new_page()
        other.on("dialog",lambda d:d.accept())
        other.on("pageerror",lambda e:errors.append(str(e)))
        other.goto(base+"/")
        other.click("#project-panel summary")
        other.wait_for_selector('#project-panel[data-ready="yes"]')
        other.set_input_files("#project-file",project.value.path())
        other.wait_for_selector("#project-restore")
        assert "재료 버전 2개" in other.inner_text("#project-incoming")
        other.click("#project-restore")
        other.wait_for_selector("#recent-vfx")
        other.goto(base+"/pages/materials.html?adjust=1&part="+quote(body))
        other.click("#quality-summary")
        assert "최신 v3" in other.inner_text("#quality-summary")
        assert "은은한 불꽃" in other.inner_text("#quality-versions")
        other.select_option("#quality-versions","1")
        assert other.input_value("#quality-strength")=="61"
        other.click("#quality-save-version")
        assert "최신 v4" in other.inner_text("#quality-summary")
        other.click("#quality-close")
        assert "보정 100%" in other.inner_text("#single-quality")
        other.click("#clear")
        assert "보정 61%" in other.inner_text("#single-quality")
        other.goto(base+"/pages/easy.html?library=1")
        other.wait_for_selector("#part-library[open]")
        other.fill("#part-search","fireball")
        other.locator('#part-grid button[data-id="'+body+'"]').click()
        assert "보정 61%" in other.inner_text("#part-list")
        other.locator('#part-grid button[data-id="'+tail+'"]').click()
        assert "보정 100%" in other.inner_text("#part-list")
    assert not errors,errors
    print("PASS single preview, revisions, project restore, legacy upgrade, undo, duplicate, transfer and ZIP reopen")
