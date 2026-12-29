"""Taking the three confirmed effects apart in VFX 제작 itself, in a fresh browser: a finished effect goes in as it is and shows the same canvas as its modules do on all 517 frames; in the window modules are swapped, set, looked at alone, taken back and restored; an assembly reaches the scene, is saved, opened again and edited again; what would be lost is asked about first; and PNG, sheets and packages come out. `ASSEMBLY_STUDIO=canvas,window,scene,skill,sheets,long,alone,whole,small` runs some of the parts. Playback is measured by assembly-studio-speed.py. Everything is kept in the profile of this run only."""
import io
import json
import math
import os
import re
import struct
import zipfile
from base64 import b64encode
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import add_finished, chromium, studio_server

KEY = "pixel-vfx-studio.layers.v1"
FRAMES = {"fireball": 205, "rocket": 197, "ground": 115}
EFFECTS = {"fireball": "pixelfx-moves-fireball-throw", "rocket": "pixelfx-moves-rocket-launcher", "ground": "pixelfx-moves-ground-pound"}
faults, asked, agree = [], [], [True]

HOOK = """(()=>{const put=CanvasRenderingContext2D.prototype.putImageData;window.shots=0;
CanvasRenderingContext2D.prototype.putImageData=function(d,...a){put.call(this,d,...a);if(this.canvas.id==='easy-canvas'){window.last=d;window.shots++;}};})()"""
# Goes through the frames with the slider of the editor and gives a number and the amount of ink for each picture of its canvas.
WALK = """async frames=>{const seek=document.querySelector('#seek'),out=[];
const hash=d=>{const a=new Uint32Array(d.data.buffer),bg=a[0];let h=2166136261,ink=0;for(let i=0;i<a.length;i++){h=Math.imul(h^a[i],16777619)>>>0;if(a[i]!==bg)ink++;}return [h,ink];};
const wait=n=>new Promise((ok,no)=>{const t=performance.now(),f=()=>shots>n?ok():performance.now()-t>9000?no(Error('no picture')):setTimeout(f,2);f();});
for(const n of frames){const before=shots;seek.value=Math.ceil(n/30*100-1e-6)/100;seek.dispatchEvent(new Event('input'));await wait(before);
if(Math.floor(vfxEasy.time*30+1e-6)!==n)throw Error('F'+n+' '+vfxEasy.time);out.push(hash(last));}return out;}"""


def new_page(browser):
    context = browser.new_context(viewport={"width": 1500, "height": 950}, accept_downloads=True)
    context.add_init_script(HOOK)
    page = context.new_page()
    page.on("pageerror", lambda e: faults.append(str(e)))
    # An installed Chrome asks for an icon the Studio does not have.
    page.on("console", lambda m: faults.append(m.text) if m.type == "error" and "favicon" not in (m.location or {}).get("url", "") else None)
    page.on("dialog", lambda d: (asked.append(d.message), d.accept() if agree[0] else d.dismiss()))
    return page


def start(page, base, query=""):
    page.goto(base+"/pages/easy.html?layers=1"+query)
    page.wait_for_function("window.vfxEasy")


def reopened(page):
    page.reload()
    page.wait_for_function("window.vfxEasy&&vfxEasy.document.cues.length&&shots>0")


def document(page):
    return page.evaluate("vfxEasy.document")


def options(page, n=-1):
    return document(page)["cues"][n]["options"]


def drawn(page):
    """Waits until the window shows the picture that belongs to what is set."""
    page.wait_for_timeout(110)
    page.wait_for_function("""()=>{const a=vfxEasy.assembly,c=document.querySelector('#kit-canvas');return a&&Number(c.dataset.frame)===a.frame&&c.dataset.run===String(a.run);}""", timeout=20000)
    return page.evaluate("""()=>{const c=document.querySelector('#kit-canvas'),a=new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer),t=document.querySelector('#background').value,bg=parseInt(t.slice(5)+t.slice(3,5)+t.slice(1,3),16);let h=2166136261,ink=0;for(const v of a){h=Math.imul(h^v,16777619)>>>0;if(v>>>24&&(v&0xffffff)!==bg)ink++;}return [h,c.width,c.height,ink];}""")


def seek(page, n):
    page.wait_for_function("vfxEasy.assembly.frames>0", timeout=20000)
    page.evaluate("n=>{const s=document.querySelector('#kit-seek');s.value=n;s.dispatchEvent(new Event('input'));}", n)
    return drawn(page)


def pick(page, slot):
    if page.locator(f'[data-slot="{slot}"] .kit-pick').get_attribute("aria-pressed") != "true":
        page.locator(f'[data-slot="{slot}"] .kit-pick').click()


def slide(page, name, value):
    page.evaluate("([n,v])=>{const i=document.querySelector(`#kit-inspector input[aria-label=\"${n}\"]`);i.value=v;i.dispatchEvent(new Event('input'));}", [name, value])


def inside(page):
    return page.evaluate("vfxEasy.assembly.document")


def said(page):
    return page.inner_text("#kit-said")


def apply(page):
    page.click("#kit-apply")
    page.wait_for_function("!vfxEasy.assembly")


def scene_at(page, n):
    return page.evaluate(WALK, [n])[0]


def canvas(browser, base, _):
    """The layer as it goes in, and the same with its modules said in full, which is what an assembly draws with."""
    page, total = new_page(browser), 0
    start(page, base)
    for stage, count in FRAMES.items():
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
        add_finished(page, EFFECTS[stage])
        page.wait_for_function("vfxEasy.document.cues.length===1")
        doc = document(page)
        assert "assembly" not in doc["cues"][0]["options"] and doc["cues"][0]["options"]["edition"], stage
        usual = page.evaluate(WALK, list(range(count)))
        spelled = page.evaluate("""async s=>{const m=await import('/src/effects/assembly/model.js'),{name,slots}=m.usualOf(s);return {schema:m.STORED_SCHEMA,name,stage:s,slots};}""", stage)
        doc["cues"][0]["options"]["assembly"] = spelled
        page.evaluate("([k,t])=>localStorage.setItem(k,t)", [KEY, json.dumps(doc)])
        reopened(page)
        assert options(page)["assembly"]["stage"] == stage
        modules = page.evaluate(WALK, list(range(count)))
        assert usual == modules, (stage, [i for i, (a, b) in enumerate(zip(usual, modules)) if a != b][:8])
        assert sum(ink > 50 for _, ink in usual) > count*.75
        total += count
    assert total == 517
    print("정식 편집기 캔버스, 확정된 레이어와 모듈로 그린 레이어", total, "장 일치", flush=True)


def window(browser, base, folder):
    page = new_page(browser)
    # The link opens the window for a new layer.
    start(page, base, "&assemble=rocket")
    page.wait_for_function("vfxEasy.assembly")
    assert "assemble" not in page.url and page.inner_text("#kit-apply") == "레이어로 추가"
    usual = drawn(page)
    assert usual[3] > 300 and page.locator("#kit-slots .kit-slot").count() == 15 and page.is_disabled("#kit-usual") and page.is_disabled("#kit-undo")
    page.click("#kit-compare")
    assert drawn(page) == usual, "the usual assembly is the confirmed drawing"
    page.click("#kit-compare")
    # another module in its place, and back
    pick(page, "trail-rocket")
    page.select_option("#kit-swap", "trail.fireball")
    seek(page, 60)
    assert drawn(page) != usual and any(s["module"] == "trail.fireball" for s in inside(page)["slots"])
    page.keyboard.press("Control+z")
    assert page.is_disabled("#kit-usual") and document(page)["cues"] == [], "undo of the window does not reach the editor"
    before = seek(page, 60)
    # material, colour, settings, a seed of its own; each can be taken back
    page.select_option("#kit-paint", "smoke.grain")
    grain = drawn(page)
    page.select_option("#kit-tint", "blue")
    slide(page, "크기", 1.3)
    slide(page, "늦추기", 6)
    page.fill("#kit-seed", "77")
    page.press("#kit-seed", "Enter")
    own = next(s for s in inside(page)["slots"] if s["id"] == "trail-rocket")
    assert own["material"] == "smoke.grain" and own["tint"] == "blue" and own["knobs"] == {"size": 1.3, "delay": 6} and own["seed"] == 77, own
    assert len({before[0], grain[0], drawn(page)[0]}) == 3
    page.click("#kit-clear")
    assert drawn(page) == before
    page.click("#kit-undo")
    assert next(s for s in inside(page)["slots"] if s["id"] == "trail-rocket") == own
    page.click("#kit-usual")
    assert drawn(page) == before and page.is_disabled("#kit-usual")
    # one module alone, switched off, taken out
    page.locator('[data-slot="trail-rocket"] .kit-solo').click()
    alone = drawn(page)
    assert 0 < alone[3] < before[3] and "만" in page.inner_text("#kit-shown")
    page.click("#kit-all")
    page.locator('[data-slot="trail-rocket"] input').uncheck()
    assert drawn(page)[3] < before[3]
    pick(page, "trail-rocket")
    page.click("#kit-drop")
    assert len(inside(page)["slots"]) == 14
    # the library: 41 modules and 17 materials, each on its own
    assert page.locator("#kit-found button").count() == 41
    page.fill("#kit-search", "돌판")
    page.locator("#kit-found button").first.click()
    assert drawn(page) and "따로 보기" in page.inner_text("#kit-shown")
    page.click("#kit-put")
    assert len(inside(page)["slots"]) == 15 and inside(page)["slots"][-1]["module"] == "plates.ground"
    page.locator("#kit-kind button").nth(1).click()
    assert page.locator("#kit-found button").count() == 17
    page.locator("#kit-found button").first.click()
    page.wait_for_function("document.querySelector('#kit-canvas').width===120", timeout=20000)
    assert "견본" in page.inner_text("#kit-shown")
    # from nothing up to sixteen, and not one more
    page.click("#kit-empty")
    assert inside(page)["slots"] == [] and page.is_disabled("#kit-apply")
    page.locator("#kit-kind button").nth(0).click()
    n = 0
    for i in range(41):
        page.locator("#kit-found button").nth(i).click()
        if page.is_disabled("#kit-put"):
            assert n == 16 or "없" in page.inner_text("#kit-about") or "만 쓸 수" in page.inner_text("#kit-about"), page.inner_text("#kit-about")
            if n == 16:
                break
            continue
        page.click("#kit-put")
        n += 1
    assert n == 16 and len(inside(page)["slots"]) == 16 and "다 찼습니다" in page.inner_text("#kit-about")
    # a file of the window opens here and in the trial, one that is not valid changes nothing
    page.fill("#kit-name", "손으로 조립")
    page.press("#kit-name", "Enter")
    with page.expect_download() as got:
        page.click("#kit-save")
    file = Path(folder)/got.value.suggested_filename
    got.value.save_as(file)
    kept = json.loads(file.read_text(encoding="utf-8"))
    assert file.name == "손으로-조립.assembly.json" and kept["schema"] == "vfx-studio/assembly-trial@1" and len(kept["slots"]) == 16
    page.click("#kit-usual")
    page.set_input_files("#kit-file", file)
    page.wait_for_function("document.querySelector('#kit-said').textContent.includes('파일을 열었습니다')")
    assert inside(page) == kept
    bad = Path(folder)/"bad.assembly.json"
    bad.write_text(json.dumps({**kept, "slots": kept["slots"]*2}), encoding="utf-8")
    page.set_input_files("#kit-file", bad)
    page.wait_for_function("document.querySelector('#kit-said').textContent.includes('16개까지')")
    bad.write_text(json.dumps({**kept, "stage": "ground"}), encoding="utf-8")
    page.set_input_files("#kit-file", bad)
    page.wait_for_function("document.querySelector('#kit-said').textContent.startsWith('파일을 열지 않았습니다')")
    assert inside(page) == kept
    # PNG of the picture that is shown
    seek(page, 40)
    with page.expect_download() as got:
        page.click("#kit-png")
    data = Path(got.value.path()).read_bytes()
    w, h = struct.unpack(">II", data[16:24])
    assert data[:8] == b"\x89PNG\r\n\x1a\n" and data[25] == 6 and got.value.suggested_filename == "손으로-조립-F040.png" and (w, h) == (page.evaluate("document.querySelector('#kit-canvas').width"), page.evaluate("document.querySelector('#kit-canvas').height"))
    # it can be used on a narrow screen
    for width in (1000, 640):
        page.set_viewport_size({"width": width, "height": 900})
        page.wait_for_timeout(60)
        assert page.evaluate("()=>{const d=document.querySelector('#assembly-editor');return d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth;}"), width
        page.locator("#kit-apply").scroll_into_view_if_needed()
        assert page.is_visible("#kit-apply")
    page.set_viewport_size({"width": 1500, "height": 950})
    # leaving asks, and staying keeps everything
    asked.clear()
    agree[0] = False
    page.click("#kit-close")
    assert "적용하지 않은" in asked[-1] and inside(page) == kept
    agree[0] = True
    page.keyboard.press("Escape")
    page.wait_for_function("!vfxEasy.assembly")
    assert document(page)["cues"] == [] and page.evaluate("vfxEasy.historyLength") == 0
    page.context.close()
    print("편집 창: 교체·재료·색·조정·시드, 단독 보기, 되돌리기·복원, 빈 조립 16개, 파일, PNG, 닫기 확인 통과", flush=True)


def scene(browser, base, folder):
    page = new_page(browser)
    start(page, base)
    names = {"fireball": "용암 바위", "rocket": "부드러운 꼬리 연기", "ground": "푸른빛·화염"}
    for n, (stage, name) in enumerate(names.items()):
        add_finished(page, EFFECTS[stage])
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        assert "기본 조합 그대로" in page.inner_text(".assembly-control")
        at = {"fireball": 50, "rocket": 60, "ground": 26}[stage]
        plain, before = scene_at(page, at), document(page)
        page.click("#edit-assembly")
        first = page.locator("#kit-examples button").first
        assert name in first.inner_text() and "추천" in first.inner_text()
        first.click()
        window_picture = seek(page, at)
        assert window_picture[3] > 100, (stage, window_picture)
        apply(page)
        after = document(page)
        assert after["cues"][n]["options"]["assembly"]["name"] == name and after["cues"][:n] == before["cues"][:n]
        built = scene_at(page, at)
        assert built != plain and name in page.inner_text(".assembly-control") and name in page.inner_text("#inspector .selected-title")
        # the undo of the editor, and its own way back
        page.click("#undo")
        assert document(page) == before and scene_at(page, at) == plain
        page.click("#edit-assembly")
        page.locator("#kit-examples button").first.click()
        apply(page)
        assert document(page) == after and scene_at(page, at) == built
        page.click("#restore-assembly")
        assert document(page) == before and scene_at(page, at) == plain
        page.click("#undo")
        assert document(page) == after
    # closed and opened again: the same work, which can be edited on
    work = document(page)
    reopened(page)
    assert document(page) == work
    chosen = page.evaluate("vfxEasy.document.cues.findIndex(c=>c.id===vfxEasy.selectedId)")
    page.click("#edit-assembly")
    assert inside(page)["slots"] == work["cues"][chosen]["options"]["assembly"]["slots"] and page.is_disabled("#kit-undo")
    slot = inside(page)["slots"][0]["id"]
    pick(page, slot)
    slide(page, "진하기", .5)
    drawn(page)
    apply(page)
    again = document(page)
    assert again["cues"][chosen]["options"]["assembly"]["slots"][0]["knobs"]["opacity"] == .5
    assert [c for i, c in enumerate(again["cues"]) if i != chosen] == [c for i, c in enumerate(work["cues"]) if i != chosen]
    # as a file and back
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"work.guided.json"
    got.value.save_as(file)
    page.click("#undo")
    page.set_input_files("#document-file", file)
    page.wait_for_function("s=>JSON.stringify(vfxEasy.document.cues)===s", arg=page.evaluate("d=>JSON.stringify(d.cues)", again))
    # what would throw the assembly away asks first, and a no changes nothing
    now = document(page)
    chosen = page.evaluate("vfxEasy.document.cues.findIndex(c=>c.id===vfxEasy.selectedId)")
    name = now["cues"][chosen]["options"]["assembly"]["name"]
    edition = page.locator(".edition-control select")
    others = [v for v in edition.locator("option").evaluate_all("l=>l.map(o=>o.value)") if v != now["cues"][chosen]["options"]["edition"]]
    agree[0] = False
    asked.clear()
    edition.select_option(others[0])
    assert name in asked[-1] and document(page) == now and edition.input_value() == now["cues"][chosen]["options"]["edition"]
    page.locator(".advanced summary").click()
    page.locator("button", has_text="이 효과 옵션을 기본값으로").click()
    assert len(asked) == 2 and document(page) == now
    agree[0] = True
    edition.select_option(others[0])
    assert "assembly" not in options(page, chosen) and options(page, chosen)["edition"] == others[0]
    page.click("#undo")
    assert document(page) == now
    # sixteen layers are the most
    page.evaluate("""([k,d])=>{const c=d.cues[0];d.cues=Array.from({length:16},(_,i)=>({...structuredClone(c),id:'c-'+i}));localStorage.setItem(k,JSON.stringify(d));}""", [KEY, now])
    reopened(page)
    page.click("#tab-effects")
    page.fill("#finished-query", "")
    assert page.locator("#finished-results .library-add").count() == page.locator("#finished-results .library-add:disabled").count() > 20 and not page.is_disabled("#edit-assembly")
    page.context.close()
    print("장면: 추천 조합 3종 적용, 실행 취소, 복원, 새로 고침·작업 파일 뒤 재편집, 지우기 전 확인 통과", flush=True)


def old_work(browser, base, folder):
    """Saves from before there were assemblies, and what else is kept in the browser, stay byte for byte."""
    page = new_page(browser)
    start(page, base)
    add_finished(page, EFFECTS["ground"])
    old = document(page)
    del old["cues"][0]["options"]["edition"]
    text = json.dumps(old, ensure_ascii=False)
    other = {"pixel-vfx-studio.easy.v1": None, "vfx-studio.assembly-trial.v1": '{"mine":1}', "somebody.else": "x"}
    page.evaluate("([k,t,o])=>{localStorage.setItem(k,t);for(const [n,v] of Object.entries(o))if(v)localStorage.setItem(n,v);}", [KEY, text, other])
    reopened(page)
    assert document(page) == old
    plain = scene_at(page, 26)
    assert "지금은 다른 그림 버전입니다" in page.inner_text(".assembly-control")
    page.click("#edit-assembly")
    drawn(page)
    page.click("#kit-cancel")
    assert document(page) == old and page.evaluate("k=>localStorage.getItem(k)", KEY) == text, "looking changes nothing"
    page.click("#edit-assembly")
    page.locator("#kit-examples button").first.click()
    apply(page)
    assert options(page)["edition"] == "pressed-floor" and scene_at(page, 26) != plain
    page.click("#undo")
    assert document(page) == old and scene_at(page, 26) == plain
    assert page.evaluate("localStorage.getItem('vfx-studio.assembly-trial.v1')") == '{"mine":1}' and page.evaluate("localStorage.getItem('somebody.else')") == "x"
    assert page.evaluate("localStorage.getItem('pixel-vfx-studio.easy.v1')") is None
    page.context.close()
    print("이전 저장본: 그대로 열리고, 보기만 하면 바뀌지 않으며, 다른 저장 항목도 그대로임", flush=True)


def skill(browser, base, _):
    """The same in 스킬 제작, and on to the shelf, the guided editor and the combat test."""
    page = new_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("window.vfxEasy")
    text = page.evaluate("""async()=>{const e=await import('/studio/easy/easy-model.js'),g=await import('/src/core/guided-authoring.js');const d=e.addEffect(e.createEasyDocument(),'pixelfx-moves-fireball-throw','impact').document;return g.serializeGuidedDocument(d);}""")
    page.evaluate("t=>localStorage.setItem('pixel-vfx-studio.easy.v1',t)", text)
    reopened(page)
    assert page.locator("#layer-browser:visible").count() == 0
    chosen = document(page)["cues"][-1]["id"]
    page.locator(".cue", has_text="Fireball throw").first.click()
    assert page.evaluate("vfxEasy.selectedId") == chosen
    page.click("#edit-assembly")
    page.locator("#kit-examples button").first.click()
    apply(page)
    work = document(page)
    assert options(page)["assembly"]["name"] == "용암 바위"
    # The guided editor keeps it, says what it is and asks before it goes.
    page.evaluate("d=>localStorage.setItem('pixel-vfx-studio.guided.v1',JSON.stringify(d))", work)
    guided = page.context.new_page()
    guided.on("pageerror", lambda e: faults.append(str(e)))
    guided.on("dialog", lambda d: (asked.append(d.message), d.accept() if agree[0] else d.dismiss()))
    guided.goto(base+"/pages/guided.html")
    guided.set_input_files("input[type=file]", {"name": "work.guided.json", "mimeType": "application/json", "buffer": json.dumps(work).encode()})
    guided.wait_for_function("document.body.textContent.includes('「용암 바위」 조립입니다')")
    asked.clear()
    agree[0] = False
    guided.locator(f'button[aria-label="{chosen} reset options"]').click()
    assert "용암 바위" in asked[-1] and guided.evaluate("document.body.textContent.includes('「용암 바위」 조립입니다')")
    agree[0] = True
    guided.close()
    # the combat test plays it
    page.click("#practice-stage")
    page.wait_for_url("**/combat.html*")
    page.wait_for_timeout(1200)
    page.go_back()
    page.wait_for_function("window.vfxEasy&&vfxEasy.document.cues.length")
    assert options(page)["assembly"] == work["cues"][-1]["options"]["assembly"]
    page.context.close()
    print("스킬 제작에서 편집, 안내형 편집기 보존·확인, 전투 테스트 왕복 통과", flush=True)


def saved(page, button, folder):
    with page.expect_download(timeout=90000) as got:
        page.click(button)
    file = Path(folder)/got.value.suggested_filename
    got.value.save_as(file)
    return zipfile.ZipFile(io.BytesIO(file.read_bytes()))


def refused(page, button):
    """Says no to the question of an export. Nothing may be downloaded."""
    downloads = []
    page.on("download", lambda d: downloads.append(d))
    agree[0] = False
    asked.clear()
    page.click(button)
    page.wait_for_function("b=>!document.querySelector(b).disabled&&document.querySelector('#sheet-progress').hidden", arg=button, timeout=60000)
    page.wait_for_timeout(300)
    agree[0] = True
    assert asked and not downloads, asked
    return asked[0]


def sheets(browser, base, folder):
    page = new_page(browser)
    start(page, base)
    add_finished(page, EFFECTS["ground"])
    page.click("#edit-assembly")
    page.locator("#kit-examples button").first.click()
    apply(page)
    page.click("#layer-export")
    asked.clear()
    one, whole = saved(page, "#export-selected-particle", folder), saved(page, "#export-composite", folder)
    for z in (one, whole):
        meta, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        w, h = struct.unpack(">II", png[16:24])
        assert meta["meta"]["size"] == {"w": w, "h": h} and max(w, h) <= 4096, (w, h)
        assert abs(sum(f["duration"] for f in meta["frames"])-document(page)["cues"][0]["duration"]*1000) < 2
        kept = json.loads(z.read(next(n for n in z.namelist() if n.endswith(".guided.json"))))
        assert kept["cues"][0]["options"]["assembly"]["name"] == "푸른빛·화염"
    assert len(meta["frames"]) == 131 and not asked, (len(meta["frames"]), asked)
    print("시트", f"{w}×{h}", "131장, 선택 레이어 시트와 편집 원본 포함", flush=True)
    # A package opens as work again.
    now = document(page)
    page.click("#restore-assembly")
    page.set_input_files("#document-file", next(p for p in Path(folder).glob("*.zip") if not p.name.startswith("cue-")))
    page.wait_for_function("s=>JSON.stringify(vfxEasy.document.cues)===s", arg=page.evaluate("d=>JSON.stringify(d.cues)", now))
    # a module before the first frame
    page.click("#edit-assembly")
    page.click("#kit-usual")
    pick(page, "leap-ground")
    slide(page, "늦추기", -15)
    drawn(page)
    assert "F0 이전" in page.inner_text("#kit-length") and "앞이 잘림" in page.inner_text('[data-slot="leap-ground"]')
    apply(page)
    assert "F0 이전" in page.inner_text(".assembly-control")
    for button in ("#export-composite", "#export-selected-particle"):
        text = refused(page, button)
        assert "F0 이전" in text and "담기지 않습니다" in text, text
    z = saved(page, "#export-composite", folder)
    cut = json.loads(z.read("atlas.json"))["meta"]["vfx"]["stage"]["beforeFirstFrame"]
    assert cut[0]["slot"] == "leap-ground" and cut[0]["frames"] == 14, cut
    # longer than one sheet
    page.click("#edit-assembly")
    page.click("#kit-usual")
    for s in [s["id"] for s in inside(page)["slots"]]:
        pick(page, s)
        slide(page, "늦추기", 45)
        if page.locator('#kit-inspector input[aria-label="머무는 길이"]').count():
            slide(page, "머무는 길이", 1.6)
    page.wait_for_timeout(200)
    frames = page.evaluate("vfxEasy.assembly.frames")
    apply(page)
    doc = document(page)
    assert math.ceil(doc["cues"][0]["duration"]*30-1e-7) == frames > 115, (doc["cues"][0]["duration"], frames)
    # A time that is too short is said, and stays what it was set to.
    page.locator("#inspector label", has_text="보이는 시간").locator("input").fill("2")
    page.keyboard.press("Tab")
    page.wait_for_function("vfxEasy.document.cues[0].duration===2")
    page.wait_for_function("n=>document.querySelector('.assembly-control').textContent.includes('끝의 '+n+'장')", arg=frames-60)
    page.click("#edit-assembly")
    page.click("#kit-usual")
    apply(page)
    assert document(page)["cues"][0]["duration"] == 2 and page.locator(".assembly-control .bad").count() == 0
    page.context.close()
    print("앞 잘림 안내와 확인, 긴 여운이 레이어 시간에 반영됨", flush=True)


# Some cells of the sheet in a package, decoded byte for byte, against the pictures the renderer gives for the work at that size. The size is set here by hand.
CELLS = """async([data,atlas,doc,scale,numbers])=>{
  const g=await import('/src/core/guided-authoring.js'),R=await import('/src/core/runtime.js'),{prepareRecipePreview}=await import('/src/core/skill-recipe.js');
  const png=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),head=new DataView(png.buffer),width=head.getUint32(16),height=head.getUint32(20),parts=[];
  for(let at=8,size;at<png.length;at+=size+12){size=head.getUint32(at);if(String.fromCharCode(...png.subarray(at+4,at+8))==='IDAT')parts.push(png.subarray(at+8,at+8+size));}
  const raw=new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),step=width*4+1;
  for(let y=0;y<height;y++){const filter=raw[y*step],row=raw.subarray(y*step+1,(y+1)*step);if(filter>1)throw Error('filter '+filter);if(filter)for(let i=4;i<row.length;i++)row[i]+=row[i-4];}
  for(const c of doc.cues)c.options.studioScale=Math.round(c.options.studioScale*scale*1e4)/1e4;
  const {stage}=atlas.meta.vfx;let draw,rect;
  if(stage){const c=g.compileGuidedDocument(doc),show=prepareRecipePreview(c.recipe);rect=stage.rect;draw=n=>show(c.scenario.id,n/30,{...c.recipe.preview,background:null,pass:'composite'});}
  else{const p=g.createCatalogCueProject(doc.cues[0],doc.seed),compiled=R.compileProject(p);rect={x:0,y:0,width:p.width,height:p.height};draw=n=>R.renderProject(p,n/30,{background:null,compiled});}
  let time=0;const out={size:[width,height],numbers:[],wrong:[],ink:{}};
  for(const {frame:{x,y,w,h},duration} of atlas.frames){
    const n=Math.round(time*.03);time+=duration;out.numbers.push(n);if(!numbers.includes(n))continue;
    const p=draw(n);let bad=w!==rect.width||h!==rect.height,ink=0;
    for(let j=0;j<h&&!bad;j++){const a=(y+j)*step+1+x*4,b=((rect.y+j)*p.width+rect.x)*4;for(let i=0;i<w*4;i++){if(raw[a+i]!==p.rgba[b+i])bad=true;if(i%4===3&&raw[a+i])ink++;}}
    if(bad)out.wrong.push(n);out.ink[n]=ink;
  }
  return out;
}"""


def question(page, button, answer=None):
    """Presses an export that has to ask how to save, gives an answer or cancels, and returns what was said."""
    page.click(button)
    page.wait_for_selector("#sheet-choice", timeout=90000)
    assert page.evaluate("document.activeElement.id") == "sheet-choice-cancel", "Enter alone chooses nothing"
    text = page.inner_text("#sheet-choice")
    page.click(f'#sheet-choice [data-choice="{answer}"]' if answer else "#sheet-choice-cancel")
    return text


def idle(page, button):
    page.wait_for_function("b=>!document.querySelector(b).disabled&&document.querySelector('#sheet-progress').hidden&&!document.querySelector('#sheet-choice')", arg=button, timeout=90000)


def answered(page, button, answer, folder):
    with page.expect_download(timeout=120000) as got:
        text = question(page, button, answer)
    file = Path(folder)/got.value.suggested_filename
    got.value.save_as(file)
    idle(page, button)
    package = zipfile.ZipFile(io.BytesIO(file.read_bytes()))
    return text, json.loads(package.read("atlas.json")), package, file


def compared(page, package, meta, scale):
    return page.evaluate(CELLS, [b64encode(package.read("atlas.png")).decode(), meta, document(page), scale, MOMENTS])


def longest(page):
    """Everything in the window as late and as long as it goes."""
    for s in [s["id"] for s in inside(page)["slots"]]:
        pick(page, s)
        slide(page, "늦추기", 45)
        if page.locator('#kit-inspector input[aria-label="머무는 길이"]').count():
            slide(page, "머무는 길이", 1.6)
    page.wait_for_function("vfxEasy.assembly.frames===324", timeout=20000)


ALONE, WHOLE = "#export-selected-particle", "#export-composite"
MOMENTS = [0, 62, 63, 64, 79, 80, 81, 200, 314, 315, 316, 323]


# The rocket with everything as late and as long as it goes, launch F63 and hit F80, without the way through the window.
LONG = """async([key,scale])=>{const l=await import('/studio/easy/layer-model.js'),e=await import('/studio/easy/easy-model.js'),g=await import('/src/core/guided-authoring.js'),m=await import('/src/effects/assembly/model.js'),k=await import('/src/effects/assembly/generated/kit.js');
  const layers=key.includes('layers'),d=e.addEffect(layers?l.createLayerDocument():e.createEasyDocument(),m.effectOf('rocket'),'impact').document,c=d.cues.at(-1),usual=m.usualOf('rocket');d.sheet={maxSize:4096};c.options.studioScale=scale;
  m.setAssembly(c,{...usual,name:'긴 조립',slots:usual.slots.map(s=>({...s,knobs:{delay:45,...(k.MODULES.get(s.module).knobs.includes('life')?{life:1.6}:{})}}))},c.duration);
  localStorage.setItem(key,g.serializeGuidedDocument(d));}"""


def long_work(browser, base, scale=1):
    page = new_page(browser)
    start(page, base)
    page.evaluate(LONG, [KEY, scale])
    reopened(page)
    page.click("#layer-export")
    asked.clear()
    work, stored, steps = document(page), page.evaluate("k=>localStorage.getItem(k)", KEY), page.evaluate("vfxEasy.historyLength")
    return page, work, lambda: document(page) == work and page.evaluate("k=>localStorage.getItem(k)", KEY) == stored and page.evaluate("vfxEasy.historyLength") == steps


def large(browser, base, folder):
    """324 frames made in the window, too many for one sheet at their size: said there, and a no saves and changes nothing."""
    page = new_page(browser)
    start(page, base, "&assemble=rocket")
    page.wait_for_function("vfxEasy.assembly")
    longest(page)
    line = page.inner_text("#kit-length")
    assert "324장 가운데 270장만" in line and "62% 크기" in line and "3952×4050px" in line and "256" not in line, line
    apply(page)
    work, stored = document(page), page.evaluate("k=>localStorage.getItem(k)", KEY)
    assert work["cues"][0]["duration"] == 10.8
    page.click("#layer-export")
    downloads = []
    page.on("download", lambda d: downloads.append(d))
    asked.clear()
    for button in (ALONE, WHOLE):
        question(page, button)
        idle(page, button)
        page.wait_for_timeout(200)
    page.click(ALONE)
    page.wait_for_selector("#sheet-choice")
    page.keyboard.press("Escape")
    idle(page, ALONE)
    assert not downloads and not asked and document(page) == work and page.evaluate("k=>localStorage.getItem(k)", KEY) == stored
    page.context.close()
    print("긴 조립 324장: 창의 안내와 취소·Esc, 파일 없음, 작업 그대로", flush=True)


def smaller(browser, base, folder, button):
    """Smaller: every frame at its old time, in the size that was said, and the work as it was."""
    page, work, untouched = long_work(browser, base)
    text, meta, package, file = answered(page, button, "scaled", folder)
    vfx, size = meta["meta"]["vfx"], meta["meta"]["size"]
    percent, (w, h) = int(re.search(r"(\d+)% 크기로 324장 모두", text)[1]), map(int, re.search(r"(\d+)×(\d+)px · 30fps", text).groups())
    assert vfx["sheetScale"] == percent/100
    assert (size["w"], size["h"]) == (w, h) if button == ALONE else size["w"] <= w and size["h"] <= h, (text, size)
    assert max(size.values()) <= 4096 and len(meta["frames"]) == 324 and vfx["fps"] == 30, size
    assert all(abs(f["duration"]-1000/30) < .001 for f in meta["frames"])
    seen = compared(page, package, meta, percent/100)
    assert seen["size"] == [size["w"], size["h"]] and seen["numbers"] == list(range(324)) and not seen["wrong"], seen["wrong"]
    assert seen["ink"]["63"] and seen["ink"]["80"] and seen["ink"]["315"] and not seen["ink"]["316"], seen["ink"]
    note = page.inner_text("#sheet-note")
    assert f"{size['w']}×{size['h']}px" in note and f"{percent}% 크기" in note, note
    assert ("68장을 건너뜁니다" in note) == (button == WHOLE), note
    assert not asked and untouched() and json.loads(package.read(next(n for n in package.namelist() if n.endswith(".guided.json"))))["cues"] == work["cues"]
    if button == ALONE:
        # The package opens as the work at its own size, and its modules can be set again.
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        page.goto(base+"/pages/easy.html?layers=1")
        page.wait_for_function("window.vfxEasy&&!vfxEasy.document.cues.length")
        page.set_input_files("#document-file", file)
        page.wait_for_function("s=>JSON.stringify(vfxEasy.document.cues)===s", arg=page.evaluate("d=>JSON.stringify(d.cues)", work))
        page.click("#edit-assembly")
        page.wait_for_function("vfxEasy.assembly.frames===324")
    page.context.close()
    print("긴 조립 324장", "선택" if button == ALONE else "장면", f"{percent}% {size['w']}×{size['h']} · F{MOMENTS} 칸 일치 · 작업 그대로", flush=True)


def alone(browser, base, folder):
    smaller(browser, base, folder, ALONE)


def whole(browser, base, folder):
    smaller(browser, base, folder, WHOLE)


def fewer(browser, base, folder):
    """Its own size: what is lost is said, and what matters stays."""
    page, work, untouched = long_work(browser, base)
    text, meta, package, _ = answered(page, ALONE, "same", folder)
    vfx, size = meta["meta"]["vfx"], meta["meta"]["size"]
    assert "270장만" in text and "54장이 빠지고" in text and f"{size['w']}×{size['h']}px" in text and "0.75" not in text, text
    seen = compared(page, package, meta, 1)
    assert len(seen["numbers"]) == 270 and {0, 63, 80, 315, 316} <= set(seen["numbers"]) and not seen["wrong"], seen
    assert abs(sum(f["duration"] for f in meta["frames"])-10800) < .01 and len(vfx["omittedAtMs"]) == 54 and "sheetScale" not in vfx
    assert "324장 가운데 270장" in page.inner_text("#sheet-note") and untouched()
    page.context.close()
    print("긴 조립 지금 크기로 270장: 빠지는 54장을 알리고 F63·F80·F315·F316 보존", flush=True)


def small(browser, base, folder):
    """Small enough by itself: nothing to ask, on both ways."""
    page, work, untouched = long_work(browser, base, .6)
    for button in (ALONE, WHOLE):
        package = saved(page, button, folder)
        idle(page, button)
        meta = json.loads(package.read("atlas.json"))
        size, seen = meta["meta"]["size"], compared(page, package, meta, 1)
        assert max(size.values()) <= 4096 and seen["numbers"] == list(range(324)) and not seen["wrong"], (size, seen["wrong"])
        print("크기 0.60", "선택" if button == ALONE else "장면", f"{size['w']}×{size['h']} 324장, 묻지 않고 저장", flush=True)
    assert not asked and untouched(), asked
    page.context.close()


def flight(browser, base, folder):
    """In 스킬 제작 the way of the projectile keeps its length: no smaller sheet of the scene, but the way to one of the layer."""
    page = new_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("window.vfxEasy")
    page.evaluate(LONG, ["pixel-vfx-studio.easy.v1", 1])
    reopened(page)
    work = document(page)
    text = question(page, WHOLE)
    idle(page, WHOLE)
    assert "투사체 경로는 줄일 수 없어" in text and "「선택 효과 게임용 ZIP 저장」으로는" in text and "62% 크기로 모두" in text and "크기로 324장 모두 저장" not in text, text
    text = question(page, "#export-engine")
    idle(page, "#export-engine")
    assert "레이어의 「크기」를 지금의" in text, text
    assert document(page) == work and not asked
    page.context.close()
    print("스킬 제작의 투사체 경로와 엔진 테스트 ZIP: 줄일 수 없는 곳은 실제로 담을 수 있는 방법을 안내함", flush=True)


PARTS = {"canvas": [canvas], "window": [window], "scene": [scene, old_work], "skill": [skill], "sheets": [sheets], "long": [large, fewer], "alone": [alone], "whole": [whole], "small": [small, flight]}
wanted = [p for p in os.environ.get("ASSEMBLY_STUDIO", "").split(",") if p] or list(PARTS)
with studio_server() as base, chromium() as browser, TemporaryDirectory() as folder:
    for part in wanted:
        for check in PARTS[part]:
            own = Path(folder)/check.__name__
            own.mkdir()
            check(browser, base, own)
    assert not faults, faults
print("정식 편집기의 재료·모듈 편집 브라우저 검사 통과:", ", ".join(wanted))
