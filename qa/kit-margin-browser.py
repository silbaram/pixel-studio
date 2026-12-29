"""Room for every seed in the separate materials, in a fresh browser. A work saved before it opens, is saved, copied, put back and exported as it was, and only the box in its panel or an exchange gives it the room; a layer that is added now has it and keeps it; my materials say nothing about it; and a sheet that cannot hold such a layer is a question that can be answered with 취소."""
import io
import json
import os
import zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server

KEY = "pixel-vfx-studio.layers.v1"
ROOM = "#inspector .margin-control input"
MOTION = "#inspector .kit-motion select"
CHOICE = "#sheet-choice"
faults, asked = [], []
SAVED = Path(__file__).parents[1]/"docs/examples/shared-materials/landing-frost.guided.json"
# the size of the picture of every layer, the place it hangs by, counted from its upper left corner, and how long it lasts
PICTURES = """async()=>{const {compileGuidedDocument:c}=await import('/src/core/guided-authoring.js');
  return c(vfxEasy.document).recipe.assets.map(({project:p})=>{const o=p.provenance?.renderOffset??{x:0,y:0};return {w:p.width,h:p.height,at:[p.width/2+o.x,p.height/2+o.y],time:p.duration};});}"""
# what the scene shows at some times, as the editor draws it
SCENE = """async times=>{const {compileGuidedDocument:c}=await import('/src/core/guided-authoring.js'),{prepareRecipePreview:p}=await import('/src/core/skill-recipe.js');
  const {recipe,scenario}=c(vfxEasy.document),show=p(recipe),out=[];
  for(const t of times){const {rgba}=show(scenario.id,t,{...recipe.preview,background:null,pass:'composite'});out.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))].map(v=>v.toString(16).padStart(2,'0')).join(''));}
  return out;}"""


def new_page(browser, base, name="easy.html?layers=1"):
    page = browser.new_context(viewport={"width": 1440, "height": 960}, accept_downloads=True, reduced_motion="reduce").new_page()
    page.set_default_timeout(20000)
    page.on("pageerror", lambda e: faults.append(str(e)))
    page.on("console", lambda m: faults.append(m.text) if m.type == "error" and "favicon" not in (m.location or {}).get("url", "") else None)
    page.on("dialog", lambda d: (asked.append(d.message), d.accept()))
    page.goto(base+"/pages/"+name)
    page.wait_for_function("window.vfxEasy")
    return page


def doc(page):
    return page.evaluate("vfxEasy.document")


def drawn(page):
    page.wait_for_function("()=>vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId)")


def shot(page, name):
    if folder := os.getenv("KIT_MARGIN_SHOTS"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.wait_for_timeout(250)
        page.screenshot(path=Path(folder)/(name+".png"))


def clear(page):
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    page.goto(page.url)
    page.wait_for_function("window.vfxEasy")


def open_file(page, file, count):
    page.set_input_files("#document-file", file)
    page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=count)


def select(page, id):
    page.locator(f'.seq-row[data-track="{id}"] .seq-name').click()
    page.wait_for_function("id=>vfxEasy.selectedId===id", arg=id)
    drawn(page)


def margins(page):
    return [c["options"].get("margin") for c in doc(page)["cues"]]


def set_field(page, label, value):
    page.evaluate("""([label,value])=>{const i=document.querySelector('#inspector [aria-label="'+label+'"]');for(let e=i;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;
      i.value=value;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));}""", [label, value])


def set_seed(page, seed):
    if page.is_hidden("#vfx-seed"):
        page.click("#vfx-seed-toggle")
    page.fill("#vfx-seed", str(seed))
    page.click("#vfx-seed-apply")
    page.wait_for_function("s=>vfxEasy.document.cues.find(c=>c.id===vfxEasy.selectedId).options.seed===s", arg=seed)


def add(page, id, motion=None):
    n = len(doc(page)["cues"])
    page.fill("#material-query", id)
    page.click(f'#material-results [data-add="{id}"]')
    page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
    if motion:
        page.locator(MOTION).first.select_option(motion)
    drawn(page)
    return doc(page)["cues"][-1]["id"]


def saved(browser, base, folder):
    """A published work from the time before: a heavy landing with splinters of ice."""
    page = new_page(browser, base)
    old = json.loads(SAVED.read_text(encoding="utf-8"))
    open_file(page, SAVED, 3)
    work, pictures = doc(page), page.evaluate(PICTURES)
    layer = next(c["id"] for c in work["cues"] if c["effect"] == "kit-ice-splinter")
    n = [c["id"] for c in work["cues"]].index(layer)
    assert margins(page) == [None]*3 and [c["options"] for c in work["cues"]][n].items() >= next(c for c in old["cues"] if c["id"] == layer)["options"].items()
    times = [.05, .2, .4, .7, 1.1]
    before = page.evaluate(SCENE, times)
    select(page, layer)
    assert not page.is_checked(ROOM) and "직접 켤 때까지 예전 크기" in page.inner_text("#inspector .margin-control small")
    shot(page, "saved")
    # saved to a file, opened again and after a refresh: the same work, the same pictures
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"again.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work and page.evaluate(PICTURES) == pictures and page.evaluate(SCENE, times) == before
    clear(page)
    open_file(page, file, 3)
    assert doc(page) == work and page.evaluate(PICTURES) == pictures
    # a copy, other settings, the usual ones again, and undo
    select(page, layer)
    page.get_by_role("button", name="레이어 복제").click()
    page.wait_for_function("vfxEasy.document.cues.length===4")
    assert margins(page) == [None]*4
    page.click("#undo")
    page.wait_for_function("vfxEasy.document.cues.length===3")
    select(page, layer)
    set_field(page, "퍼짐", 1.3)
    page.locator("#inspector button", has_text="이 효과 옵션을 기본값으로").evaluate("b=>{for(let e=b;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;b.click();}")
    assert margins(page) == [None]*3 and doc(page)["cues"][n]["options"]["spread"] == 1
    page.click("#undo")
    page.click("#undo")
    assert doc(page) == work
    # only the box gives it the room: the same place, the same time and everything else as it was
    select(page, layer)
    page.check(ROOM)
    wide = doc(page)
    assert wide["cues"][n]["options"].pop("margin") == "full" and wide == work
    now = page.evaluate(PICTURES)
    assert now[n]["w"] > pictures[n]["w"] and now[n]["time"] == pictures[n]["time"] and [p for i, p in enumerate(now) if i != n] == [p for i, p in enumerate(pictures) if i != n]
    assert page.evaluate(SCENE, times) == before, "this seed lies inside either way"
    shot(page, "saved-asked")
    page.click("#undo")
    assert doc(page) == work and not page.is_checked(ROOM)
    # an old layer and a new one in one work
    fresh = add(page, "kit-ice-splinter", "ice.shatter")
    assert margins(page) == [None]*3+["full"] and page.is_checked(ROOM) and page.evaluate(PICTURES)[:3] == pictures
    shot(page, "mixed")
    # an exchange makes a new layer of it, also with the same material
    select(page, layer)
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "kit-ice-splinter")
    page.click('#material-results [data-id="kit-ice-splinter"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).options.margin==='full'", arg=layer)
    swapped = next(c for c in doc(page)["cues"] if c["id"] == layer)
    assert {k: v for k, v in swapped["options"].items() if k != "margin"} == work["cues"][n]["options"] and (swapped["delay"], swapped["duration"]) == (work["cues"][n]["delay"], work["cues"][n]["duration"]), fresh
    page.context.close()
    print("이전 저장본: 열기, 저장, 새로고침, 복제, 기본값, 실행 취소 뒤에도 예전 크기와 그림 · 체크 상자와 교체로만 넓어짐 · 새 레이어와 한 작업", flush=True)


def fresh(browser, base, folder):
    page = new_page(browser, base)
    layer = add(page, "kit-stone-chip", "stones.ground")
    assert margins(page) == ["full"] and page.is_checked(ROOM)
    # a seed of which stones lay outside before
    set_seed(page, 33)
    lost = page.evaluate("""async()=>{const {compileGuidedDocument:c}=await import('/src/core/guided-authoring.js'),{renderProject}=await import('/src/core/runtime.js');const out=[];
      for(const margin of [true,false]){const d=vfxEasy.document;if(!margin)delete d.cues[0].options.margin;const {project:p}=c(d).recipe.assets[0],{rgba}=renderProject(p,41.5/30);let rim=0,n=0;
        for(let i=3,k=0;i<rgba.length;i+=4,k++)if(rgba[i]){n++;const x=k%p.width,y=(k-x)/p.width;if(!x||!y||x===p.width-1||y===p.height-1)rim++;}out.push([n,rim]);}
      return out;}""")
    assert lost[0][0] > lost[1][0] and lost[0][1] == 0 and margins(page) == ["full"], lost
    shot(page, "new")
    # a movement for which it makes no difference has no box, and keeps the word for the next one
    page.locator(MOTION).first.select_option("loop")
    assert page.locator(ROOM).count() == 0 and margins(page) == ["full"]
    page.click("#undo")
    page.wait_for_selector(ROOM)
    set_field(page, "퍼짐", 1.4)
    page.get_by_role("button", name="레이어 복제").click()
    page.wait_for_function("vfxEasy.document.cues.length===2")
    page.locator("#inspector button", has_text="이 효과 옵션을 기본값으로").evaluate("b=>{for(let e=b;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;b.click();}")
    assert margins(page) == ["full"]*2 and doc(page)["cues"][-1]["options"]["spread"] == 1
    page.wait_for_timeout(900)
    work = doc(page)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # one that no seed carries far has neither the word nor the box
    add(page, "kit-stone-slab", "plates.ground")
    add(page, "kit-loot-coin", "loot.spill")
    assert margins(page) == ["full"]*2+[None]*2 and page.locator(ROOM).count() == 0
    select(page, layer)
    page.uncheck(ROOM)
    assert margins(page) == [None, "full", None, None]
    page.click("#undo")
    assert margins(page)[0] == "full"
    # past 512 pixels the layer says so, which is another matter than the size of a sheet
    select(page, doc(page)["cues"][1]["id"])
    page.locator(MOTION).first.select_option("stones.ground")
    assert page.is_hidden("#kit-crop")
    for label, value in (("전체 크기 (배)", 2), ("퍼짐", 1.6)):
        set_field(page, label, value)
    assert page.is_visible("#kit-crop") and "512픽셀" in page.inner_text("#kit-crop")
    shot(page, "new-512")
    page.context.close()
    print("새 레이어: 처음부터 넓은 영역, 움직임·설정·복제·기본값·새로고침 뒤에도 유지, 필요 없는 재료에는 표시 없음, 512px 안내", flush=True)


def own(browser, base, folder):
    page = new_page(browser, base)
    leaf = add(page, "kit-drift-leaf", "drift.burst")
    page.click("#save-my-material")
    page.fill("#preset-name", "내 잎")
    page.click("#preset-submit")
    page.wait_for_selector("#preset-dialog", state="hidden")
    kept = page.evaluate("()=>JSON.parse(localStorage.getItem('pixel-vfx-studio.material-presets.v1.내 잎')).entries[0].options")
    assert "margin" not in kept and kept["motion"] == "drift.burst"
    text = page.evaluate("localStorage.getItem('pixel-vfx-studio.material-presets.v1.내 잎')")
    # taken over by a layer without the room it leaves that alone, and as a layer of its own it is a new one
    page.uncheck(ROOM)
    set_field(page, "퍼짐", 1.5)
    page.click('#personal-presets [data-personal-preset="내 잎"]')
    page.wait_for_function("vfxEasy.document.cues[0].options.spread===1")
    assert margins(page) == [None]
    page.fill("#material-query", "내 잎")
    page.click('#material-results [data-preset-name="내 잎"]')
    page.click("#preset-submit")
    page.wait_for_function("vfxEasy.document.cues.length===2")
    assert margins(page) == [None, "wide"] and page.evaluate("localStorage.getItem('pixel-vfx-studio.material-presets.v1.내 잎')") == text, leaf
    page.context.close()
    print("내 재료: 표시 없이 저장, 적용한 레이어는 자기 크기 유지, 새 레이어로 넣으면 넓은 영역, 보관 자료는 그대로", flush=True)


# how many cells touch the rim of the picture of the first layer at some moments: what is cut off ends there
RIM = """async times=>{const {compileGuidedDocument:c}=await import('/src/core/guided-authoring.js'),{renderProject}=await import('/src/core/runtime.js'),{project:p}=c(vfxEasy.document).recipe.assets[0];let rim=0;
  for(const t of times){const {rgba}=renderProject(p,t);for(let i=3,k=0;i<rgba.length;i+=4,k++)if(rgba[i]){const x=k%p.width,y=(k-x)/p.width;if(!x||!y||x===p.width-1||y===p.height-1)rim++;}}return rim;}"""


def rare(browser, base, folder):
    """The six materials with a movement that goes further still with a seed in hundreds: a new layer holds that one too, a saved one keeps its size and says so, and a work can be saved for a Studio that knows nothing of it."""
    page = new_page(browser, base)
    times = [n/30 for n in range(44)]
    shard = add(page, "kit-ice-shard", "ice.shatter")
    assert margins(page) == ["wide"] and page.is_checked(ROOM) and page.is_hidden("#kit-brim") and page.is_hidden("#kit-crop")
    set_seed(page, 1914)
    assert page.evaluate(RIM, times) == 0
    new = doc(page)
    # the same layer as it was saved some days ago: it opens as it was, tells what so few seeds lose, and is asked for once more to have it all
    old = json.loads(json.dumps(new))
    old["cues"][0]["options"]["margin"] = "full"
    file = Path(folder)/"saved-full.guided.json"
    file.write_text(json.dumps(old), encoding="utf-8")
    pictures = page.evaluate(PICTURES)
    open_file(page, file, 1)
    select(page, shard)
    assert doc(page) == old and page.is_checked(ROOM) and page.evaluate(PICTURES)[0]["h"] < pictures[0]["h"] and page.evaluate(RIM, times) > 0
    assert page.is_visible("#kit-brim") and "껐다가 다시 켜면" in page.inner_text("#kit-brim"), page.inner_text("#inspector .kit-material")
    shot(page, "rare-saved")
    set_field(page, "불투명도", .9)
    page.get_by_role("button", name="레이어 복제").click()
    page.wait_for_function("vfxEasy.document.cues.length===2")
    assert margins(page) == ["full"]*2
    page.click("#undo")
    page.click("#undo")
    select(page, shard)
    page.uncheck(ROOM)
    page.check(ROOM)
    assert margins(page) == ["wide"] and page.is_hidden("#kit-brim") and page.evaluate(PICTURES) == pictures and doc(page) == new
    page.click("#undo")
    page.click("#undo")
    assert doc(page) == old
    clear(page)
    # the drops that fill a picture to its last pixel say what may be missing, and nothing once they are a little smaller
    flame = add(page, "kit-flame-clean", "fires.fireball")
    set_seed(page, 503)
    assert margins(page) == ["wide"] and page.is_hidden("#kit-crop") and "0.5픽셀" in page.inner_text("#kit-brim") and "0.95배" in page.inner_text("#kit-brim"), page.inner_text("#inspector .kit-material")
    shot(page, "rare-flame")
    set_field(page, "전체 크기 (배)", .95)
    assert page.is_hidden("#kit-brim") and page.evaluate(RIM, times) == 0
    # for a Studio of before: a copy without the word of any layer, while the work stays as it is
    add(page, "kit-stone-chip", "stones.ground")
    add(page, "kit-glyph-star")
    assert margins(page) == ["wide", "full", None] and page.locator("#save-older").count() == 0
    select(page, flame)
    work = doc(page)
    page.locator("#save-older").scroll_into_view_if_needed()
    shot(page, "older")
    with page.expect_download() as got:
        page.click("#save-older")
    assert got.value.suggested_filename == work["id"]+".older.guided.json" and doc(page) == work and "모두 끈 복사본" in page.inner_text("#notice") and "없는 재료" in page.inner_text("#notice"), page.inner_text("#notice")
    file = Path(folder)/"older.guided.json"
    got.value.save_as(file)
    if os.getenv("KIT_MARGIN_SHOTS"):
        got.value.save_as(Path(os.environ["KIT_MARGIN_SHOTS"])/"older.guided.json")
    older = json.loads(file.read_text(encoding="utf-8"))
    for c in work["cues"]:
        c["options"].pop("margin", None)
    assert older == work
    clear(page)
    open_file(page, file, 3)
    assert doc(page) == older and margins(page) == [None]*3
    select(page, flame)
    assert not page.is_checked(ROOM) and page.locator("#save-older").count() == 0
    page.context.close()
    print("드문 시드: 여섯 재료의 새 레이어는 더 넓은 영역, 전에 넓힌 레이어는 그대로 두고 안내, 불방울의 0.5px 안내, 이전 버전에서 열 파일은 표시 없이 따로 저장", flush=True)


def package(page, button, answer):
    """Asks for a file, answers the question, and gives what the file says."""
    page.click(button)
    page.wait_for_selector(CHOICE, timeout=90000)
    with page.expect_download(timeout=90000) as got:
        page.click(f'{CHOICE} [data-choice="{answer}"]')
    z = zipfile.ZipFile(io.BytesIO(Path(got.value.path()).read_bytes()))
    page.wait_for_function("document.querySelector('#export-composite').disabled===false")
    return z, json.loads(z.read("atlas.json")) if "atlas.json" in z.namelist() else None


def sheet(browser, base, folder):
    page = new_page(browser, base)
    leaf = add(page, "kit-drift-leaf", "drift.burst")
    for label, value in (("전체 크기 (배)", 2), ("조각 크기", 1.3)):
        set_field(page, label, value)
    drawn(page)
    work = doc(page)
    page.click("#layer-export")
    # nothing is made before the answer, and none at all after 취소
    loads = []
    page.on("download", lambda d: loads.append(d.suggested_filename))
    page.click("#export-selected-particle")
    page.wait_for_selector(CHOICE)
    said = page.inner_text(CHOICE)
    assert "4096px" in said and "80장" in said and "작업과 레이어의 크기는 바뀌지 않습니다" in said and page.evaluate("document.activeElement.id") == "sheet-choice-cancel", said
    shot(page, "sheet-question")
    page.click("#sheet-choice-cancel")
    page.wait_for_function("document.querySelector('#export-selected-particle').disabled===false")
    page.wait_for_timeout(400)
    assert not loads and doc(page) == work
    z, atlas = package(page, "#export-selected-particle", "scaled")
    size, kept = atlas["meta"]["size"], json.loads(z.read("effect.guided.json"))
    assert max(size["w"], size["h"]) <= 4096 and len(atlas["frames"]) == 80 and atlas["meta"]["vfx"]["sheetScale"] < 1 and kept["cues"][0]["options"] == work["cues"][0]["options"], size
    assert "원래 크기입니다" in page.inner_text("#sheet-note")
    z, atlas = package(page, "#export-selected-particle", "same")
    assert len(atlas["frames"]) < 80 and len(atlas["frames"])+len(atlas["meta"]["vfx"]["omittedAtMs"]) == 80 and abs(sum(f["duration"] for f in atlas["frames"])-work["cues"][0]["duration"]*1000) < 2
    assert "80장 가운데" in page.inner_text("#sheet-note") and doc(page) == work
    # the same layer as it was saved before asks nothing
    page.uncheck(ROOM)
    with page.expect_download(timeout=90000) as got:
        page.click("#export-selected-particle")
    atlas = json.loads(zipfile.ZipFile(io.BytesIO(Path(got.value.path()).read_bytes())).read("atlas.json"))
    assert len(atlas["frames"]) == 80 and max(atlas["meta"]["size"].values()) <= 4096 and page.locator(CHOICE).count() == 0
    page.wait_for_function("document.querySelector('#export-composite').disabled===false")
    page.click("#undo")
    # the whole scene and the ZIP for the games ask as well, each by what it has to hold
    flame = add(page, "kit-flame-grain", "fires.fireball")
    set_field(page, "전체 크기 (배)", 2)
    set_seed(page, 17)
    drawn(page)
    work = doc(page)
    for button, name in (("#export-composite", "scene-question"), ("#export-engine", "kit-question")):
        page.click(button)
        page.wait_for_selector(CHOICE, timeout=90000)
        shot(page, name)
        assert (page.locator(CHOICE+' [data-choice="scaled"]').count() == 0) == (button == "#export-engine")
        if button == "#export-engine":
            assert "「전체 크기」" in page.inner_text(CHOICE)
        page.click("#sheet-choice-cancel")
        page.wait_for_function("document.querySelector('#composite-status').textContent.includes('취소')")
    assert doc(page) == work and leaf != flame
    # without the setting for 4096 pixels every frame is there, and the size is told before
    page.uncheck("#sheet-size")
    select(page, leaf)
    page.locator(MOTION).first.select_option("drift.toss")
    page.click("#export-selected-particle")
    page.wait_for_selector(CHOICE)
    assert "프레임은 모두 들어 있습니다" in page.inner_text(CHOICE) and page.locator(CHOICE+" [data-choice]").count() == 1, page.inner_text(CHOICE)
    shot(page, "sheet-large")
    page.click("#sheet-choice-cancel")
    # a sign that stands as large as it can be asks as well, though it needs no other room, and the smaller picture has all of it
    page.context.close()
    page = new_page(browser, base)
    sign = add(page, "kit-glyph-star", "glyph.draw")
    for label, value in (("전체 크기 (배)", 2), ("퍼짐", 2), ("획의 굵기와 글자 크기", 2), ("머무는 길이", 1.6), ("세우기", 1)):
        set_field(page, label, value)
    drawn(page)
    assert margins(page) == [None] and page.locator(ROOM).count() == 0 and page.is_hidden("#kit-crop"), sign
    work = doc(page)
    page.click("#layer-export")
    z, atlas = package(page, "#export-selected-particle", "scaled")
    assert len(atlas["frames"]) == round(work["cues"][0]["duration"]*30) and max(atlas["meta"]["size"].values()) <= 4096 and doc(page) == work, atlas["meta"]
    page.context.close()
    print("시트 한도: 줄여서 모두, 지금 크기로 일부, 취소 중에서 고름 · 작업은 그대로 · 이전 레이어는 묻지 않고 예전 시트 · 전체 조립과 게임 예제 ZIP · 맞추기를 끈 작업 · 가장 크게 세운 문양", flush=True)


def skill(browser, base, folder):
    page = new_page(browser, base, "easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "kit-ice-splinter")
    page.click('#material-results [data-add="kit-ice-splinter"]')
    page.wait_for_selector("#picker", state="hidden")
    page.locator(MOTION).first.select_option("ice.shatter")
    work = doc(page)
    assert work["cues"][:-1] == before["cues"] and work["cues"][-1]["options"]["margin"] == "full" and page.is_checked(ROOM)
    drawn(page)
    shot(page, "skill")
    # the guided editor opens both kinds, puts them back without changing which one they are, and adds one of now
    old = json.loads(json.dumps(work["cues"][-1]))
    old["id"] = "from-before"
    del old["options"]["margin"]
    both = {**work, "cues": [*work["cues"], old]}
    page.goto(base+"/pages/guided.html")
    page.set_input_files("input[type=file]", {"name": "work.guided.json", "mimeType": "application/json", "buffer": json.dumps(both).encode()})
    ids = [c["id"] for c in both["cues"][-2:]]
    for id in ids:
        page.locator(f'.cue[data-cue-id="{id}"]').wait_for()
        page.get_by_label(id+" reset options", exact=True).evaluate("b=>b.click()")
    now = page.evaluate("vfxGuided.document")
    assert [c["options"].get("margin") for c in now["cues"][-2:]] == ["full", None] and now["cues"][-1]["options"]["motion"] == now["cues"][-2]["options"]["motion"] != "ice.shatter", now["cues"][-2:]
    page.context.close()
    print("스킬 제작과 안내형 편집기: 새 재료 레이어는 넓은 영역, 기본값 복원 뒤에도 신구가 각자 그대로", flush=True)


PARTS = {f.__name__: f for f in (saved, fresh, rare, own, sheet, skill)}
if __name__ == "__main__":
    chosen = [n for n in os.getenv("LIBRARY", "").split(",") if n] or list(PARTS)
    with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as folder:
        for name in chosen:
            PARTS[name](browser, base, folder)
            assert not faults, faults
    print("PASS kit-margin:", ", ".join(chosen))
