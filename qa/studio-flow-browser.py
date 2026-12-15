"""End-to-end VFX, independent shelf copies, event-based practice and clean-session reimport."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server

out = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT", "artifacts/studio-flow"))
out.mkdir(parents=True, exist_ok=True)
prefix = "pixel-vfx-studio."
name = "화염 폭발"
key = prefix + "vfx-library.v1." + name
errors, questions = [], []
accept = True
viewports = [(360,800), (390,844), (1280,720), (1366,768), (1536,864), (1920,1080)]

def check_visible(*selectors, sizes=viewports):
    """Measure before Playwright can scroll a clipped button into view."""
    previous = page.viewport_size
    try:
        for width,height in sizes:
            page.set_viewport_size({"width":width, "height":height})
            clipped = page.evaluate("""selectors => new Promise(resolve => {
                const pending = new Set(selectors.map(s => document.querySelector(s)));
                const notice = document.querySelector('#notice:not([hidden])');
                const n = notice?.getBoundingClientRect();
                const problems = [];
                const observer = new IntersectionObserver(entries => {
                    for(const {target,intersectionRatio,boundingClientRect:r} of entries) {
                        if(!pending.delete(target)) continue;
                        const center = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                        const overlap = n && target!==notice && r.left<n.right && r.right>n.left && r.top<n.bottom && r.bottom>n.top;
                        if(overlap || !r.width || !r.height || intersectionRatio < .999 || !target.contains(center))
                            problems.push([target.id || target.textContent, intersectionRatio]);
                    }
                    if(!pending.size) {observer.disconnect();resolve(problems);}
                });
                pending.forEach(el => observer.observe(el));
            })""", list(selectors))
            assert not clipped, (width,height,clipped)
    finally:
        page.set_viewport_size(previous)

def respond(dialog):
    questions.append(dialog.message)
    dialog.accept() if accept else dialog.dismiss()

def document():
    page.wait_for_function("!!window.vfxEasy")
    return page.evaluate("vfxEasy.document")

def stored(slot):
    return page.evaluate("key=>localStorage.getItem(key)", slot)

def edit(label, value):
    field = page.locator('#inspector [aria-label="' + label + '"]')
    field.fill(str(value))
    field.press("Tab")

def save(button):
    with page.expect_download(timeout=90000) as download:
        page.click(button)
    file = Path(temp) / download.value.suggested_filename
    download.value.save_as(file)
    return file

def play():
    page.click("#play")
    page.wait_for_function("vfxEasy.playing && vfxEasy.stats?.colorPixels>0")

with studio_server() as base, chromium() as browser, TemporaryDirectory() as temp:
    page = browser.new_page(viewport={"width":1440,"height":960}, accept_downloads=True)
    page.set_default_timeout(20000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", respond)
    page.goto(base + "/")
    page.click(".start")
    page.click("#tab-catalog")
    page.wait_for_selector("#material-query")
    for part in ["explosions/big-explosion#fire", "fire/campfire#smoke-puff"]:
        page.fill("#material-query", "연기" if "smoke" in part else "불꽃")
        page.locator('#material-results [data-id="'+part+'"]').click()
        page.click("#sample-add")
        if part.endswith("#fire"):
            check_visible("#notice", ".layer-tabs button", sizes=[(390,844)])
    edit("시작을 늦추기 (초)", .12)
    page.fill("#document-name", name)
    page.click("#layer-save")
    page.click("#save-assembly-vfx")
    vfx, raw = document(), stored(key)
    assert json.loads(raw) == vfx
    assert [c["delay"] for c in vfx["cues"]] == [0, .12]
    # A quota error must leave both the user's input and previous snapshot intact.
    page.fill("#assembly-vfx-name", "저장 실패 사본")
    page.evaluate("""() => {
      window.originalWrite=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw new DOMException("full","QuotaExceededError")};
    }""")
    page.click("#save-assembly-vfx")
    assert "저장 공간" in page.inner_text("#assembly-vfx-status")
    assert page.input_value("#assembly-vfx-name") == "저장 실패 사본"
    assert stored(key) == raw and document() == vfx
    page.evaluate("() => {Storage.prototype.setItem=window.originalWrite;delete window.originalWrite;}")
    page.click("#layer-export")
    vfx_zip = save("#export-composite")
    page.click("#layer-export")
    page.click("#layer-solo")
    page.click("#layer-add")
    page.click("#cancel-pick")
    page.click("#layer-solo")
    page.evaluate("localStorage.setItem('pixel-vfx-studio.vfx-library.v1.읽기 오류','broken')")
    page.click("#shelf-mode")
    page.wait_for_selector("#shelf-warning")
    assert "1개" in page.inner_text("#shelf-warning")
    page.wait_for_function("""() => {
      const c=document.querySelector('#shelf-canvas');
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===0&&v>140);
    }""")
    page.fill("#shelf-search","결과 없음")
    assert page.is_visible("#clear-search") and page.is_hidden("#shelf-preview")
    page.click("#clear-search")
    for width in [320,390,768,1024,1440]:
        page.set_viewport_size({"width":width,"height":900})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
        for button in ["#shelf-add","#shelf-copy","#shelf-skill","#shelf-delete"]:
            page.locator(button).click(trial=True)
        if width in (390,1440): page.screenshot(path=out/f"shelf-{width}.png")
    accept = False
    page.click("#shelf-delete")
    assert name in questions[-1] and stored(key) == raw
    page.click("#shelf-add")
    page.wait_for_selector("#group-vfx-assembly")
    assert document()==vfx and page.is_hidden("#picker-timing")
    page.click("#group-vfx-assembly")
    assert len(document()["cues"]) == 4
    page.locator('#inspector input[aria-label="재료 색상"]').fill("#44aaff")
    modified = document()
    assert modified["cues"][2]["options"]["color"] == "#44aaff"
    assert modified["cues"][:2] == vfx["cues"] and stored(key) == raw
    page.click("#shelf-mode")
    page.click("#shelf-copy")
    assert document() == modified and name in questions[-1]
    accept = True
    page.click("#shelf-mode")
    page.click("#shelf-copy")
    assert document()==vfx
    page.click("#undo")
    assert document()==modified

    page.click("#shelf-mode")
    page.click("#shelf-skill")
    page.wait_for_selector("#group-vfx-assembly")
    skill = document()
    assert len(skill["cues"])==1 and skill["cues"][0]["untilEnd"]
    assert skill["name"] in page.inner_text("#picker-target")
    check_visible("#picker-skill","#picker-timing","#group-vfx-assembly","#confirm-pick")
    for width in [320,390,768,1024,1440]:
        page.set_viewport_size({"width":width,"height":900})
        assert page.locator("#picker").evaluate("el=>el.scrollWidth<=el.clientWidth+1"),width
        for control in ["#picker-skill","#picker-timing","#group-vfx-assembly"]:
            page.locator(control).click(trial=True)
    page.select_option("#picker-skill","new")
    assert "새 파이어볼" in page.inner_text("#picker-target")
    page.select_option("#picker-timing","launch")
    accept=False
    page.click("#group-vfx-assembly")
    assert document()==skill and skill["name"] in questions[-1]
    accept=True
    page.click("#group-vfx-assembly")
    assert document()["name"]=="새 파이어볼" and all(c["trigger"]=="shot" for c in document()["cues"])
    page.click("#undo")
    assert document()==skill
    page.click("#skill-saved")
    page.locator("#library-picks button").filter(has_text=name).click()
    assert page.input_value("#picker-skill")=="current"
    page.click("#cancel-pick")
    assert document()==skill
    page.click("#skill-saved")
    page.locator("#library-picks button").filter(has_text=name).click()
    assert page.input_value("#picker-timing")=="impact"
    page.click("#group-vfx-assembly")
    placed = document()
    check_visible("#notice","#play")
    assert all(c["trigger"]=="contact" for c in placed["cues"][1:])
    assert [c["delay"] for c in placed["cues"][1:]] == [0,.12]
    assert placed["cues"][1]["options"]["color"] == "#ffffff" and stored(key)==raw
    edit("묶음 시작 지연 (초)",.2)
    assert [c["delay"] for c in document()["cues"][1:]] == [.2,.32]
    page.click("#undo")
    assert document()==placed
    page.click("#skill-advanced summary")
    page.click("#skill-timing")
    assert page.evaluate("document.activeElement.getAttribute('aria-label')")=="시작을 늦추기 (초)"
    page.locator("#seek").evaluate("e=>{e.value=1.38;e.dispatchEvent(new Event('input'))}")
    cursor = page.evaluate("[vfxEasy.selectedId,vfxEasy.time]")
    assert cursor[0]==placed["cues"][1]["id"]
    page.click("#practice-stage")
    page.wait_for_selector('#stage-kind[data-source="editor"]')
    assert page.inner_text("#stage-name")==placed["name"]
    check_visible("#cast","#field","#score","#stage-events","#stage-stop")
    for distance,speed,seconds in [(60,200,.30),(360,200,1.80),(360,100,3.60)]:
        for field,value in [("distance",distance),("speed",speed)]:
            page.fill("#flight-"+field,str(value))
            page.press("#flight-"+field,"Tab")
        assert f"{seconds:.2f}초" in page.inner_text("#flight-time")
        starts = page.inner_text("#flight-cues")
        assert f"{seconds:.2f}초" in starts and f"{seconds+.12:.2f}초" in starts, starts
        page.click("#cast")
        page.wait_for_function("document.querySelector('#stage-events').textContent.includes('명중')")
    page.screenshot(path=out/"long-flight.png")
    page.fill("#flight-speed","200")
    page.press("#flight-speed","Tab")
    for result,text in [("miss","빗나감"),("cancel","중간 취소")]:
        page.select_option("#flight-result",result)
        assert "명중 효과 없음" in page.inner_text("#flight-cues")
        page.click("#cast")
        page.wait_for_function("text=>document.querySelector('#stage-events').textContent.includes(text)",arg=text)
        check_visible("#field","#score","#stage-events","#stage-stop")
    assert page.inner_text("#score")=="명중 3 / 사용 5"
    assert stored(key)==raw and json.loads(stored(prefix+"easy.v1"))==placed
    page.click("#return-editor")
    assert document()==placed and page.evaluate("[vfxEasy.selectedId,vfxEasy.time]")==cursor
    event_zip=save("#export-package")
    assert page.is_visible("#export-package + p #notice")
    page.set_viewport_size({"width":360, "height":800})
    save("#export-selected-particle")
    check_visible("#selected-export-info #notice", sizes=[(360,800)])
    page.set_viewport_size({"width":1440, "height":900})
    fixed_zip=save("#export-composite")
    for archive,expected,sheet in [(vfx_zip,vfx,True),(event_zip,placed,False),(fixed_zip,placed,True)]:
        with ZipFile(archive) as z:
            assert any(n.endswith(".png") for n in z.namelist())==sheet
            instructions = z.read("START-HERE-KO.txt").decode("utf8")
            assert "전투 테스트 → 작업 파일 열기" in instructions
            assert ("VFX 제작에서 이 ZIP" if archive == vfx_zip else "스킬 제작에서 이 ZIP") in instructions
            assert json.loads(z.read(next(n for n in z.namelist() if n.endswith(".guided.json"))))==expected
            if not sheet:
                recipe=json.loads(z.read(next(n for n in z.namelist() if n.endswith(".skill.json"))))
                assert [b["delay"] for b in recipe["bindings"] if b["trigger"]=="contact"]==[0,.12]
    page.click("#shelf-mode")
    page.click("#shelf-delete")
    assert name in questions[-1] and stored(key) is None
    assert "읽을 수 있는" in page.inner_text("#shelf-empty")
    page.click("#layer-mode")
    assert document()==modified
    play()
    page.click("#skill-mode")
    assert document()==placed
    play()
    for archive,expected,route in [(vfx_zip,vfx,"?layers=1"),(event_zip,placed,""),(fixed_zip,placed,"")]:
        fresh=browser.new_page()
        fresh.on("dialog",respond)
        fresh.on("pageerror",lambda error:errors.append(str(error)))
        fresh.goto(base+"/pages/easy.html"+route)
        fresh.wait_for_function("!!window.vfxEasy")
        fresh.set_input_files("#document-file",archive)
        fresh.wait_for_function("n=>vfxEasy.document.cues.length===n",arg=len(expected["cues"]))
        assert fresh.evaluate("vfxEasy.document")==expected
        fresh.close()
    # Keep an unsaved skill visible when the user cancels a navigation after a failed autosave.
    page.evaluate("""() => {
      window.originalWrite=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw new DOMException("full","QuotaExceededError")};
    }""")
    page.fill("#document-name","아직 저장하지 못한 스킬")
    page.press("#document-name","Tab")
    assert "자동 저장 불가" in page.inner_text("#save-status")
    accept=False
    with page.expect_event("dialog") as prompt:
        page.locator("#shelf-mode").click(no_wait_after=True)
    assert prompt.value.type=="beforeunload"
    assert document()["name"]=="아직 저장하지 못한 스킬"
    assert json.loads(stored(prefix+"easy.v1"))==placed
    page.evaluate("() => {Storage.prototype.setItem=window.originalWrite;delete window.originalWrite;}")
    accept=True
    page.click("#undo")
    assert document()==placed

    # Fill the remaining slots with staggered impacts, keeping the original skill intact.
    cues = list(placed["cues"])
    for i in range(len(cues),16):
        cue = dict(cues[1], id=f"impact-{i}", delay=i/10)
        cue.pop("group",None)
        cues.append(cue)
    page.goto(base+"/pages/combat.html")
    page.wait_for_selector("#stage-open:enabled")
    page.set_input_files("#stage-file", {
        "name":"full.guided.json", "mimeType":"application/json",
        "buffer":json.dumps(dict(placed,cues=cues)).encode()
    })
    page.wait_for_selector('#stage-kind[data-source="file"]')
    assert "16개 효과" in page.inner_text("#stage-status")
    check_visible("#cast","#field","#stage-events","#stage-stop")
    page.set_viewport_size({"width":360,"height":800})
    assert page.locator("#flight-cues").evaluate("""el => {
        el.scrollTop=el.scrollHeight;
        return el.scrollTop>0 && el.scrollTop+el.clientHeight>=el.scrollHeight-1;
    }""")
    page.set_viewport_size({"width":1280,"height":550})
    assert page.locator("#field").evaluate("""el => {
        const r=el.getBoundingClientRect();
        return Math.abs(r.width*el.height/el.width-r.height)<1 &&
               r.bottom<=document.querySelector('.practice-playback').getBoundingClientRect().top;
    }""")
    assert not errors,errors
    print("PASS creation, shelf, deletion, isolated edits, skill grouping, 5 flight cases, return cursor, ZIPs and 16-layer field layout")
