"""Particle editing, clipping warnings and control visibility."""
import json
import re
import struct
from pathlib import Path

from .common import KEY, doc, drawn, new_page, package, set_field, shot, start, tab


def puffs(browser, base, folder):
    """The dust, vapour and smoke of the originals, plain circles that are no material of their own: found in both windows by the name of the effect and by what people call them, with the pictures of their cards as they were; the window of such a piece says what it is and where its number and its spread can be changed. A piece is added, set, changed for the rolling dust and back; the same grain is made in a particle layer, with every number of it open; all of it stays in the browser, in the file, in the sheet of the layer and in the sheet of all."""
    page = new_page(browser)
    start(page, base)
    pieces = (("지진", "nature/quake#sim-dust", "먼지"), ("내려치기", "melee/hammer-smash#sim-dust", "먼지"), ("ice/ice-shatter", "ice/ice-shatter#sim-vapour", "증기"), ("불의 고리", "fire/fire-ring#sim-smoke", "연기"), ("상승 전류", "lightning/spark-arc#puff", "연기"))
    # one that was redrawn is no circle, and its window says where the circle of the finished effect is to be had
    drawn_anew = (("무거운 착지", "impacts/heavy-landing#sim-dust", "먼지"), ("연막", "explosions/smoke-bomb#sim-vapour", "증기"), ("대폭발", "explosions/big-explosion#smoke", "연기"), ("운석 낙하", "fire/meteor#sim-smoke", "연기"))
    ready = "()=>{const i=document.querySelector('#sample-preview'),d=new Uint32Array(i.getContext('2d').getImageData(0,0,i.width,i.height).data.buffer);return d.some(v=>v!==d[0]);}"

    def find():
        page.fill("#material-query", "")
        assert [page.get_attribute(f'#material-results [data-card="{c}"]', "data-id") for c in ("dust", "vapour", "smoke")] == ["lightning/lightning-strike#dust", "explosions/firework-burst#sim-vapour", "part-smoke"]
        for typed in ("스팀", "입김"):
            page.fill("#material-query", typed)
            assert page.locator('#material-results [data-card="vapour"]').count() == 1 and page.inner_text("#material-total").startswith("1종"), (typed, page.inner_text("#material-total"))
        shot(page, "puffs-search")
        for (typed, piece, kind), first in [(p, "원 ") for p in pieces]+[(p, "새로 그린 조각입니다. ") for p in drawn_anew]:
            page.fill("#material-query", typed)
            card = page.evaluate("async id=>(await import('/studio/materials/material-cards.js')).cardOf(id).id", piece)
            page.click(f'#material-results [data-card="{card}"]')
            page.wait_for_selector("#sample-dialog[open]")
            if page.locator(f'#sample-dialog [data-shape="{piece}"]').count():
                page.click(f'#sample-dialog [data-shape="{piece}"]')
            page.wait_for_function(ready)
            note = page.inner_text("#sample-note")
            assert "입자 모양을 「"+kind+"」로" in note and note.startswith(first), (piece, note)
            box = page.evaluate("()=>{const n=document.querySelector('#sample-note').getBoundingClientRect(),d=document.querySelector('#sample-dialog').getBoundingClientRect();return n.left>=d.left&&n.right<=d.right&&n.bottom<=d.bottom;}")
            assert box, piece
            if piece in ("nature/quake#sim-dust", "fire/fire-ring#sim-smoke"):
                shot(page, "puffs-"+piece.split("/")[1].replace("#", "-")+("-skill" if page.locator("#picker").is_visible() else ""))
            page.keyboard.press("Escape")

    def particle(kind, options, name):
        """A new particle layer with one grain of that kind."""
        page.click("#create-vfx")
        page.wait_for_selector("#node-editor[open]")
        page.fill("#creation-name", name)
        page.select_option('#node-controls [aria-label="입자 모양"]', label=kind)
        for key, value in options.items():
            place = f'#node-controls [data-node-option="{key}"]'
            if page.locator(place).evaluate("e=>e.tagName") == "SELECT":
                page.select_option(place, value)
            else:
                page.fill(place, str(value))
                page.press(place, "Tab")
        page.wait_for_function(ready.replace("#sample-preview", "#node-canvas"))
        shot(page, "puffs-node-"+{"먼지": "dust", "증기": "vapour", "연기": "smoke"}[kind])
        page.click("#node-apply")
        page.wait_for_function("()=>!document.querySelector('#node-editor').open||document.querySelector('#node-status').textContent")
        assert page.is_hidden("#node-editor"), page.inner_text("#node-status")

    find()
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    # the piece as the quake throws it
    page.fill("#material-query", "nature/quake#sim-dust")
    page.click('#material-results [data-add="nature/quake#sim-dust"]')
    page.wait_for_function("vfxEasy.document.cues.length===1")
    drawn(page)
    first = doc(page)["cues"][0]
    set_field(page, "가로 위치", 12)
    page.wait_for_function("vfxEasy.document.cues[0].offsetX===12")
    kept = doc(page)
    # in its place the rolling dust, and back
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "구르는 먼지")
    page.click('#material-results [data-id="kit-dust-roll"]')
    page.click("#sample-replace")
    page.wait_for_function("vfxEasy.document.cues[0].effect==='kit-dust-roll'")
    assert doc(page)["cues"][0]["offsetX"] == 12 and doc(page)["cues"][0]["id"] == first["id"]
    page.click("#undo")
    assert doc(page) == kept
    # the same grain with its numbers open: more of it, wider and for longer
    usual = {"mode": "burst", "drag": 4, "gravity": -5, "glow": 0, "endSize": 1, "fadeOut": 0}
    particle("먼지", {**usual, "color": "#8a7a68", "count": 40, "speed": 120, "spread": 200, "size": 3, "life": .9}, "넓게 이는 먼지")
    page.wait_for_function("vfxEasy.document.cues.length===2")
    particle("증기", {**usual, "color": "#cfe6f5", "count": 18, "speed": 40, "size": 4}, "피어나는 김")
    page.wait_for_function("vfxEasy.document.cues.length===3")
    three = doc(page)
    # taken back and made again; the first of them stays among the user's own, so its name is taken
    for name in ("연기 하나", "옅은 연기"):
        particle("연기", {**usual, "colorMode": "native", "count": 24, "speed": 45, "size": 3.5, "life": 1.4}, name)
        page.wait_for_function("vfxEasy.document.cues.length===4")
        if name == "연기 하나":
            page.click("#undo")
            assert doc(page) == three
    work = doc(page)
    made = [s["document"]["emitters"][0] for s in work["particleSources"]]
    assert [m["preset"] for m in made] == ["native-dust", "native-vapour", "native-smoke"] and [m["options"]["count"] for m in made] == [40, 18, 24] and all(m["options"]["drag"] == 4 and m["options"]["gravity"] == -5 for m in made), made
    # what they paint is what their numbers say: twice as many grains cover more
    cells = page.evaluate("""async docs=>{const {createParticleLabProject}=await import('/src/effects/particle-lab.js'),{compileProject,renderProject}=await import('/src/core/runtime.js');
      return docs.map(([d,n])=>{const e=structuredClone(d);if(n)e.emitters[0].options.count=n;const p=createParticleLabProject(e),f=renderProject(p,.3,{compiled:compileProject(p)}).frame;return f.color.reduce((a,c)=>a+!!c,0);});}""", [[work["particleSources"][0]["document"], n] for n in (0, 80, 10)])
    assert cells[1] > cells[0] > cells[2] > 0, cells
    page.fill("#document-name", "옅은 먼지와 김")
    page.press("#document-name", "Tab")
    work = doc(page)
    shot(page, "puffs-work")
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"puffs.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 24 and len(png) > 1000, (name, size, len(atlas["frames"]))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===4")
        assert doc(page)["cues"] == work["cues"] and doc(page)["particleSources"] == work["particleSources"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # the grains go by the names of the cards in the particle workshop as well
    workshop = tab(page.context)
    workshop.goto(base+"/pages/particles.html")
    for typed, kind in (("수증기", "vapour"), ("스팀", "vapour"), ("흙먼지", "dust")):
        workshop.fill("#material-search", typed)
        workshop.wait_for_function("()=>document.querySelector('#catalog-count').textContent")
        found = workshop.evaluate("async t=>(await import('/studio/particles/particles-catalog.js')).queryParticleCatalog({search:t}).map(p=>p.kind)", typed)
        assert found and set(found) == {kind}, (typed, found)
    workshop.close()
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "ice/ice-shatter#sim-vapour")
    page.click('#material-results [data-add="ice/ice-shatter#sim-vapour"]')
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"] and after["cues"][-1]["trigger"] == "contact"
    particle("먼지", {**usual, "color": "#8a7a68", "count": 30, "speed": 90}, "맞은 자리 먼지")
    page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=len(after["cues"])+1)
    after = doc(page)
    shot(page, "puffs-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("원으로 칠하는 먼지와 연기: 두 창에서 효과 이름과 부르는 말로 검색, 카드 대표 그림 그대로, 원인 조각에만 설명, 추가, 구르는 먼지와 교체와 되돌리기, 파티클 먼지·증기·연기의 개수와 퍼짐, 저장·새로고침·파일, 낱개와 전체 시트와 다시 열기, 파티클 작업실 검색, 스킬 제작", flush=True)


USUAL = {"mode": "burst", "count": 60, "drag": 4, "gravity": -5, "glow": 0, "endSize": 1, "fadeOut": 0, "speedVariation": .8, "spread": 60, "color": "#8a7a68"}


def grains(page):
    """Sets the values of a node, and waits for what a page says about lost grains, or for its silence."""
    def fill(options):
        for key, value in options.items():
            place = f'#node-controls [data-node-option="{key}"]'
            if page.locator(place).evaluate("e=>e.tagName") == "SELECT":
                page.select_option(place, value)
            else:
                page.fill(place, str(value))
                page.press(place, "Tab")

    def says(place, *words):
        page.wait_for_function("([p,w])=>{const e=document.querySelector(p);return e&&!e.hidden&&w.every(t=>e.textContent.includes(t));}", arg=[place, list(words)])
        # In a window one line is shown, and the rest is opened.
        return page.evaluate("p=>(document.querySelector(p+' details p')??document.querySelector(p)).textContent", place)

    def quiet(place):
        # The line about the values before stays until the answer is there.
        page.wait_for_function("p=>{const e=document.querySelector(p);return !e||e.ariaBusy!=='true'&&e.hidden&&!e.textContent;}", arg=place)

    return fill, says, quiet


def room(browser, base, folder):
    """Particles that fly past the picture of their own layer are gone from every file, which no file says. The node window, the panel of the layer, the place where the files are saved and the particle workshop say it while the values are being set, name the values of now and what would keep everything, and are silent for a layer that keeps all; the work, its values and its files stay as they are."""
    page = new_page(browser)
    start(page, base)
    fill, says, quiet = grains(page)

    def advice(text):
        return {k: float(v) for k, v in re.findall(r"(속도 변화|속도|저항|크기 배율) ([\d.]+?)(?=[ .](?:·|$|\s|$)|\.?$)", text.split("담깁니다: ")[1].split(". ")[0].rstrip("."))}

    page.click("#create-vfx")
    page.wait_for_selector("#node-editor[open]")
    page.fill("#creation-name", "큰 먼지")
    page.select_option('#node-controls [aria-label="입자 모양"]', label="먼지")
    # the same speed is safe for grains of 4 and not for grains of 8, unless those fly to all sides
    fill({**USUAL, "speed": 200, "size": 4})
    quiet("#node-room")
    shot(page, "room-node-safe")
    fill({"size": 8, "spread": 360})
    quiet("#node-room")
    fill({"spread": 60})
    told = says("#node-room", "192×192", "44장 가운데 4장", "속도 200 · 속도 변화 0.8 · 저항 4 · 크기 배율 8")
    shot(page, "room-node-size8")
    ways = advice(told)
    assert set(ways) == {"속도", "속도 변화", "저항", "크기 배율"} and ways["속도"] < 200 and ways["저항"] > 4 and ways["크기 배율"] < 8, told
    box = page.evaluate("()=>{const n=document.querySelector('#node-room').getBoundingClientRect(),d=document.querySelector('#node-editor').getBoundingClientRect();return n.left>=d.left&&n.right<=d.right;}")
    assert box
    # each of them alone is enough
    for key, word, back in (("speed", "속도", 200), ("speedVariation", "속도 변화", .8), ("drag", "저항", 4), ("size", "크기 배율", 8)):
        fill({key: ways[word]})
        quiet("#node-room")
        fill({key: back})
        says("#node-room", "44장 가운데 4장")
    fill({"size": 4, "speed": 300, "speedVariation": .35})
    says("#node-room", "44장 가운데 22장", "속도 300")
    shot(page, "room-node-speed300")
    page.click("#node-apply")
    page.wait_for_selector("#node-editor", state="hidden")
    page.wait_for_function("vfxEasy.document.cues.length===1")
    made = doc(page)
    options = made["particleSources"][0]["document"]["emitters"][0]["options"]
    assert (options["speed"], options["size"], options["drag"]) == (300, 4, 4) and (made["particleSources"][0]["document"]["width"], made["particleSources"][0]["document"]["height"]) == (192, 192)
    # added as it was set, and told again beside its values and above every button that saves
    says("#inspector .particle-room", "44장 가운데 22장")
    says("#export-room", "「큰 먼지」", "44장 가운데 22장")
    drawn(page)
    shot(page, "room-layer")
    page.click("#layer-export")
    page.locator("#export-room").scroll_into_view_if_needed()
    shot(page, "room-export")
    # it stands above every button that saves, and inside the window
    assert page.evaluate("()=>{const n=document.querySelector('#export-room').getBoundingClientRect();return n.left>=0&&n.right<=innerWidth&&n.height<90;}")
    for button in ("#export-composite", "#export-selected-particle", "#export-engine"):
        assert page.locator("#export-room").evaluate("(n,b)=>!!(n.compareDocumentPosition(document.querySelector(b))&4)", button)
        name, _, z = package(page, button, folder)
        assert z.namelist(), name
        says("#export-room", "44장 가운데 22장")
    # a layer that is off is in no file
    row = made["cues"][0]["id"]
    toggle = page.locator('#timeline-actions [aria-pressed]').first
    toggle.click()
    page.wait_for_function("!vfxEasy.document.cues[0].enabled")
    quiet("#export-room")
    page.click("#undo")
    says("#export-room", "44장 가운데 22장")
    assert doc(page) == made
    page.reload()
    page.wait_for_function("window.vfxEasy")
    says("#export-room", "44장 가운데 22장")
    assert doc(page) == made and row == doc(page)["cues"][0]["id"]
    # kept as a whole among the user's own, it is told again before that is added
    page.click("#layer-save")
    page.fill("#assembly-vfx-name", "먼지 묶음")
    page.click("#save-assembly-vfx")
    page.wait_for_function("document.querySelector('#assembly-vfx-status').textContent.includes('보관 완료')")
    page.click("#tab-effects")
    page.click("#layer-add")
    page.locator("#library-picks button").filter(has_text="먼지 묶음").click()
    says("#candidate-room", "「큰 먼지」", "44장 가운데 22장")
    page.click("#cancel-pick")
    assert doc(page) == made
    # changed as advised it is silent, and undo brings the old value and the words back
    page.locator("#inspector .advanced > summary").first.click()
    page.click("#edit-nodes")
    page.wait_for_selector("#node-editor[open]")
    fill({"speed": advice(says("#node-room", "44장 가운데 22장"))["속도"]})
    quiet("#node-room")
    page.click("#node-apply")
    page.wait_for_selector("#node-editor", state="hidden")
    quiet("#export-room")
    quiet("#inspector .particle-room")
    page.click("#undo")
    says("#export-room", "44장 가운데 22장")
    assert doc(page) == made
    page.context.close()

    # the skill page tells it of one of the user's own before it is added
    page = new_page(browser)
    fill, says, quiet = grains(page)
    start(page, base)
    page.click("#create-vfx")
    page.wait_for_selector("#node-editor[open]")
    page.fill("#creation-name", "빠른 먼지")
    page.select_option('#node-controls [aria-label="입자 모양"]', label="먼지")
    fill({**USUAL, "speed": 200, "size": 8})
    page.click("#creation-save-only")
    page.wait_for_selector("#node-editor", state="hidden")
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.locator("#library-picks button").filter(has_text="빠른 먼지").first.click()
    says("#candidate-room", "44장 가운데 4장")
    shot(page, "room-skill-picker")
    assert doc(page) == before
    page.click("#confirm-pick")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    says("#inspector .particle-room", "44장 가운데 4장")
    says("#export-room", "「빠른 먼지」")
    shot(page, "room-skill")
    name, _, z = package(page, "#export-package", folder)
    assert z.namelist() and doc(page) == after, name
    # the workshop can set a wider picture itself, and says how wide
    workshop = tab(page.context)
    workshop.goto(base+"/pages/particles.html")
    workshop.wait_for_selector("#particle-canvas")
    page = workshop
    fill, says, quiet = grains(page)
    page.wait_for_function("window.vfxParticles")
    quiet("#particle-room")
    file = Path(folder)/"room.particles.json"
    file.write_text(json.dumps(after["particleSources"][-1]["document"]), encoding="utf-8")
    page.locator('input[type="file"]').first.set_input_files(file)
    says("#particle-room", "44장 가운데 4장", "캔버스를 224×224")
    shot(page, "room-workshop")
    page.context.close()
    print("파티클이 자기 그림 밖으로 나갈 때: 같은 속도 200에서 크기 4는 조용하고 크기 8은 알림, 알려 준 네 값은 하나씩만 바꿔도 알림이 사라짐, 노드 창과 속성과 저장 단추 위, 네 가지 내보내기 전후, 끄기와 되돌리기와 새로고침, 스킬 제작의 고르는 창, 파티클 작업실의 캔버스 안내, 작업과 값은 그대로", flush=True)


SEEN = """s=>{const n=document.querySelector(s),d=n.closest('dialog').getBoundingClientRect(),r=n.getBoundingClientRect();return r.top>=d.top&&r.bottom<=Math.min(d.bottom,innerHeight)
  &&[[.5,.5],[.04,.1],[.96,.1],[.04,.9],[.96,.9]].every(([x,y])=>{const e=document.elementFromPoint(r.left+r.width*x,r.top+r.height*y);return e===n||n.contains(e);});}"""
WINDOWS = ((1100, 600), (1280, 720), (1366, 768), (1440, 960))
NAMED = """()=>{const e=document.activeElement,l=e.closest('#node-controls label');if(!l)return null;const r=document.createRange();r.selectNodeContents(l.firstChild);
  const t=r.getBoundingClientRect(),c=document.querySelector('.node-body').getBoundingClientRect();return t.top>=c.top-1&&t.bottom<=c.bottom+1;}"""


def row(browser, base, folder):
    """A work of cut layers that is joined into one row looks whole, and none of its values brings anything back. The row says so beside its values and above every button that saves, after an edit, a refresh and an opened file; the guided editor says it of both kinds of layer; and in the files the pictures that are cut are counted apart from those that touch the border. The button that adds and the name of a value stay in view beside a long warning, in a low window too."""
    page = new_page(browser)
    fill, says, quiet = grains(page)
    start(page, base)
    for name, size in (("보통 먼지", 4), ("빠른 먼지", 8)):
        page.set_viewport_size({"width": 1440, "height": 960})
        page.click("#create-vfx")
        page.wait_for_selector("#node-editor[open]")
        page.fill("#creation-name", name)
        page.select_option('#node-controls [aria-label="입자 모양"]', label="먼지")
        fill({**USUAL, "speed": 200, "size": size})
        for width, height in WINDOWS:
            page.set_viewport_size({"width": width, "height": height})
            says("#node-room", "44장 가운데 4장") if size == 8 else quiet("#node-room")
            for place in ("#node-close", "#node-canvas", "#node-play", "#node-angle", "#creation-save-only", "#node-apply", *(["#node-room"] if size == 8 else [])):
                assert page.evaluate(SEEN, place), (name, height, place)
            if size == 8:
                # opened it takes its room from what scrolls, and a value it names is set by one press
                page.locator("#node-room summary").focus()
                page.keyboard.press("Enter")
                assert page.locator("#node-room details p").is_visible() and all(page.evaluate(SEEN, place) for place in ("#node-close", "#node-apply", "#node-room")), height
                page.keyboard.press("Enter")
                for way, key, back in (("저항", "drag", 4), ("속도 변화", "speedVariation", .8)):
                    button = page.locator("#node-room .room-ways button").filter(has_text=re.compile(way+" [0-9.]+$"))
                    value = float(button.inner_text().split()[-1])
                    button.click() if key == "drag" else button.press("Enter")
                    quiet("#node-room")
                    assert page.evaluate("[document.activeElement.dataset.nodeOption,Number(document.activeElement.value)]") == [key, value] and page.evaluate(NAMED), (way, height)
                    page.keyboard.press("Control+A")
                    page.keyboard.type(str(back))
                    page.keyboard.press("Tab")
                    says("#node-room", "44장 가운데 4장")
                shot(page, f"row-node-{height}")
            # the name above a value is there whichever way it is reached
            page.focus('#node-controls [aria-label="입자 모양"]')
            for key, steps in (("Tab", 26), ("Shift+Tab", 25)):
                for _ in range(steps):
                    page.keyboard.press(key)
                    assert page.evaluate(NAMED) is not False, (name, height, key, page.evaluate("document.activeElement.dataset.nodeOption"))
            page.evaluate("()=>{const c=document.querySelector('.node-body'),i=c.querySelector('[data-node-option=\"speed\"]');document.activeElement.blur();c.scrollTop+=i.getBoundingClientRect().top-c.getBoundingClientRect().top-4;}")
            box = page.locator('#node-controls [data-node-option="speed"]').bounding_box()
            page.mouse.click(box["x"]+30, box["y"]+box["height"]/2)
            assert page.evaluate(NAMED)
        page.set_viewport_size({"width": 1440, "height": 960})
        page.click("#node-apply")
        page.wait_for_selector("#node-editor", state="hidden")
    # only the second layer is cut
    layers = doc(page)
    page.click("#layer-save")
    page.fill("#assembly-vfx-name", "먼지 묶음")
    page.click("#save-assembly-vfx")
    page.wait_for_function("document.querySelector('#assembly-vfx-status').textContent.includes('보관 완료')")

    start(page, base, name="easy.html")
    before = doc(page)
    for width, height in WINDOWS:
        page.set_viewport_size({"width": width, "height": height})
        page.get_by_role("button", name="맞았을 때 효과 추가").click()
        for name, button in (("보통 먼지", "#confirm-pick"), ("빠른 먼지", "#confirm-pick"), ("먼지 묶음", "#group-vfx-assembly")):
            page.locator("#library-picks button").filter(has_text=name).first.click()
            quiet("#candidate-room") if name == "보통 먼지" else says("#candidate-room", "44장 가운데 4장")
            page.wait_for_function("b=>!document.querySelector(b).disabled", arg=button)
            # the whole preview, what is lost, and each button that adds
            for place in ("#close-picker", "#candidate-canvas", button, "#confirm-pick", *([] if name == "보통 먼지" else ["#candidate-room"])):
                assert page.evaluate(SEEN, place), (name, height, place)
            shot(page, f"row-picker-{height}-{('safe', 'cut', 'bundle')[('보통 먼지', '빠른 먼지', '먼지 묶음').index(name)]}")
        # all of the words are one press away, and read by scrolling the column of the preview alone
        page.locator("#candidate-room summary").press("Enter")
        page.locator("#candidate-room details p").scroll_into_view_if_needed()
        assert page.locator("#candidate-room details p").is_visible() and page.evaluate(SEEN, "#close-picker"), height
        if (width, height) != WINDOWS[-1]:
            page.locator("#cancel-pick").press("Enter")
            page.wait_for_selector("#picker", state="hidden")
    assert doc(page) == before
    page.set_viewport_size({"width": 1440, "height": 960})
    page.wait_for_function("!document.querySelector('#confirm-pick').disabled")
    page.click("#confirm-pick")
    page.wait_for_selector("#picker", state="hidden")
    made = doc(page)
    joined = made["sources"][-1]["document"]
    # the record is in the pictures, where an earlier Studio passes over it
    assert made["cues"][:-1] == before["cues"] and "cut" not in joined and len([text for text in joined["frames"] if re.match("AY[A-D]", text)]) == 4
    words = ("한 줄로 합칠 때 이미 잘린", "44장 가운데 4장에서 「빠른 먼지」", "원래 조립에서 값을 고친 뒤 다시 합치세요")
    says("#inspector .particle-room", *words)
    says("#export-room", "「먼지 묶음」 줄은", *words)
    shot(page, "row-skill")
    # kept as one of the user's own it is told before it is added again
    page.click("#inspector .vfx-save > summary")
    page.fill("#inspector .vfx-save input", "합친 먼지")
    page.click("#inspector .vfx-save button")
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.locator("#library-picks button").filter(has_text="합친 먼지").first.click()
    says("#candidate-room", "44장 가운데 4장은 이미 잘려 있는 그림입니다", *words)
    shot(page, "row-picker-joined")
    page.click("#cancel-pick")
    assert doc(page) == made
    # an edit of the row, a refresh and an opened file leave it as it was lost
    page.locator("#inspector .advanced > summary").first.click()
    page.click("#edit-nodes")
    page.wait_for_selector("#node-editor[open]")
    page.fill('#node-controls [data-node-option="opacity"]', ".8")
    page.press('#node-controls [data-node-option="opacity"]', "Tab")
    page.click("#node-apply")
    page.wait_for_selector("#node-editor", state="hidden")
    edited = doc(page)
    assert edited["sources"][-1]["document"] == {**joined, "opacity": .8}
    says("#export-room", *words)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    says("#export-room", *words)
    assert doc(page) == edited
    # the first layer is the one that is open after a refresh
    page.locator(f'[data-cue-id="{edited["cues"][-1]["id"]}"]').first.click()
    page.wait_for_function("id=>vfxEasy.selectedId===id", arg=edited["cues"][-1]["id"])
    says("#inspector .particle-room", *words)
    # what is cut and what touches the border are two numbers. The picture of a joined row ends where it does, so it touches
    page.locator("#export-room").scroll_into_view_if_needed()
    for button in ("#export-selected-particle", "#export-composite", "#export-package", "#export-engine"):
        says("#export-room", *words)
        name, file, z = package(page, button, folder)
        assert "44장 가운데 4장에서 「빠른 먼지」" in z.read("START-HERE-KO.txt").decode() or button == "#export-selected-particle", name
        if button in ("#export-selected-particle", "#export-composite"):
            # the sheet of the whole has pictures of its own, taken at the moments of the skill
            cut = json.loads(z.read("atlas.json"))["meta"]["vfx"]["cutFrames"]
            assert cut == 4 if button == "#export-selected-particle" else 3 <= cut <= 6, cut
            page.wait_for_function("n=>document.querySelector('#sheet-note').textContent.includes('시트의 '+n+'장에서 그림 일부가 잘려 있습니다')", arg=cut)
            assert f"시트의 {cut}장에서" in z.read("START-HERE-KO.txt").decode(), name
        if button == "#export-package":
            guided = file
    assert doc(page) == edited
    shot(page, "row-exported")
    # a layer that is off is in no file, and a picture that keeps everything is silent
    page.locator('#inspector .inspector-actions [aria-pressed]').first.click()
    quiet("#export-room")
    page.click("#undo")
    says("#export-room", *words)
    page.context.close()

    # the guided editor saves the same work, and had said nothing
    page = new_page(browser)
    fill, says, quiet = grains(page)
    page.goto(base+"/pages/guided.html")
    page.wait_for_function("window.vfxGuided")
    for place in ("#document-room", "#handoff-room"):
        quiet(place)
    page.set_input_files("#document-file", guided)
    for place, buttons in (("#document-room", ("#document-save",)), ("#handoff-room", ("#recipe-export", "#handoff-export"))):
        says(place, "「먼지 묶음」 줄은", *words)
        for button in buttons:
            assert page.locator(place).evaluate("(n,b)=>!!(n.compareDocumentPosition(document.querySelector(b))&4)", button)
            with page.expect_download() as got:
                page.click(button)
            got.value.save_as(Path(folder)/got.value.suggested_filename)
    assert page.evaluate("vfxGuided.document") == edited
    shot(page, "row-guided")
    page.reload()
    page.wait_for_function("window.vfxGuided")
    says("#document-room", *words)
    # grains that still have their values are told with them, and are silent when none is lost
    for cues, told in ((layers["cues"], True), (layers["cues"][:1], False)):
        used = {c["effect"] for c in cues}
        file = Path(folder)/"grains.guided.json"
        file.write_text(json.dumps({**layers, "cues": cues, "particleSources": [x for x in layers["particleSources"] if x["id"] in used]}), encoding="utf-8")
        page.set_input_files("#document-file", file)
        page.wait_for_function("n=>vfxGuided.document.cues.length===n", arg=len(cues))
        for place in ("#document-room", "#handoff-room"):
            says(place, "「빠른 먼지」 파티클은 192×192칸", "44장 가운데 4장", "속도 200") if told else quiet(place)
    # the recipe that was saved there has no work beside it, and tells the same
    page.goto(base+"/pages/recipe.html")
    page.wait_for_function("window.vfxRecipe?.stats")
    quiet("#recipe-room")
    page.set_input_files("#recipe-file", next(Path(folder).glob("*.skill.json")))
    page.click("#trust-ok")
    says("#recipe-room", "「먼지 묶음」 줄은", "44장 가운데 4장에서 「빠른 먼지」", "레시피에서는 고칠 수 없습니다")
    assert page.locator("#recipe-room").evaluate("n=>!!(n.compareDocumentPosition(document.querySelector('#recipe-save'))&2)")
    with page.expect_download():
        page.click("#recipe-save")
    page.wait_for_function("()=>/저장했습니다.*44장 가운데 4장에서/.test(document.querySelector('#notice').textContent)")
    shot(page, "row-recipe")
    page.context.close()
    print("한 줄로 합친 묶음: 추가 뒤의 속성과 저장 단추 위, 노드 편집과 새로고침, 네 가지 파일의 말과 잘린 장 수, 끄기와 되돌리기 / 안내형 편집기: 묶음과 파티클, 새로고침, 세 파일 / 창 1100×600·1280×720·1366×768·1440×960에서 온전한 미리보기와 닫기·추가 단추와 안내, 권장값 단추, 입력 이름 / 레시피 화면", flush=True)
