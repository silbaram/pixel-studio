"""Light sources, rays, columns, fireworks and flashes."""
import base64
import json
import re
import struct
import zipfile
from pathlib import Path

from .common import (
    FRAMES, INK, ITEMS, KEY, LOOK, doc, drawn, new_page, package, set_field, shot, start,
)


def lights(browser, base, folder):
    """The three lights that were taken out of finished effects, from the search to the files, in both windows, without a finished effect being opened. And the window of shapes: what goes by under the heading of a kind, and the two lights of one effect."""
    page = new_page(browser)
    start(page, base)
    items = {i["id"]: i for i in page.evaluate(ITEMS)["kit"]}
    star, cross, mote = (items["kit-glint-"+n] for n in ("star", "cross", "mote"))
    page.fill("#material-query", "공용 재료 빛")
    listed = page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    assert {star["id"], cross["id"], mote["id"]} <= set(listed), listed
    shot(page, "lights-list")
    # Looked at with another movement and another colour, and left: nothing is added. Then added as it is shown.
    for n, (item, motion, tint, length) in enumerate(((star, "glint.burst", "mint", .7666), (cross, "glint.sift", "gold", 3), (mote, "glint.gather", "blue", .7666))):
        page.fill("#material-query", item["title"])
        for leave in (True, False):
            page.click(f'#material-results [data-id="{item["id"]}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == item["title"] and page.evaluate(INK, "#sample-preview") > 20
            assert page.locator('#sample-variants [data-choice="warm"]').count() == 0
            page.select_option('#sample-variants [data-choice="motion"]', motion)
            page.select_option('#sample-variants [data-choice="tint"]', tint)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "lights-"+item["id"])
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["duration"]) == (item["id"], motion, tint, length), cue
        assert page.locator('#inspector [aria-label="불색"]').count() == 0 and page.locator('#inspector [aria-label="빛색"]').count() == 1
    # Set, and seen in the picture.
    page.locator(".seq-row .seq-name").first.click()
    first = doc(page)["cues"][0]
    page.click(f'.seq-row[data-track="{first["id"]}"] .seq-name')
    set_field(page, "반짝임 크기", 1.8)
    set_field(page, "퍼짐", 1.4)
    page.select_option('#inspector [aria-label="빛색"]', "pink")
    options = next(c for c in doc(page)["cues"] if c["id"] == first["id"])["options"]
    assert (options["size"], options["spread"], options["tint"]) == (1.8, 1.4, "pink"), options
    # Another light in its place keeps the movement, the colour, the place and the time.
    set_field(page, "가로 위치", 16)
    before = doc(page)
    kept = next(c for c in before["cues"] if c["id"] == first["id"])
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", cross["title"])
    page.click(f'#material-results [data-id="{cross["id"]}"]')
    page.click("#sample-replace")
    page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[first["id"], cross["id"]])
    now = next(c for c in doc(page)["cues"] if c["id"] == first["id"])
    assert [now["options"][k] for k in ("motion", "tint", "size", "spread")]+[now["offsetX"], now["duration"]] == [kept["options"][k] for k in ("motion", "tint", "size", "spread")]+[16, kept["duration"]], now
    page.click("#undo")
    assert doc(page) == before
    # Saved, there after a refresh, and opened from its file.
    page.fill("#document-name", "빛 재료 셋")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"lights.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # As sheets, each by itself and all in one. The pictures are not empty, and no file says what the lights were taken from.
    origins = re.compile("축복|부활|분해|점멸|전송 퇴장|bless|respawn|disintegrate|blink|warp", re.I)
    page.click("#layer-export")
    for button, ids in [("#export-selected-particle", [c["id"]]) for c in work["cues"]]+[("#export-composite", None)]:
        if ids:
            page.click(f'.seq-row[data-track="{ids[0]}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        assert atlas["meta"]["size"] == dict(zip("wh", struct.unpack(">II", png[16:24]))) and len(atlas["frames"]) > 9
        assert page.evaluate("async b=>{const i=await createImageBitmap(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt())])),c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,i.width,i.height).data;let n=0;for(let k=3;k<d.length;k+=4)if(d[k])n++;return n;}", base64.b64encode(png).decode()) > 300, name
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    for again in (file, sheet):
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===3")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
    # Sixteen layers are the most, also with these.
    page.fill("#material-query", mote["title"])
    for n in range(16):
        page.click(f'#material-results [data-add="{mote["id"]}"]')
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
    full = doc(page)
    assert page.is_disabled("#layer-add")
    add = page.locator(f'#material-results [data-add="{mote["id"]}"]')
    if add.is_enabled():
        add.click()
    page.evaluate(FRAMES)
    assert doc(page) == full
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    said = window(page)
    page.context.close()

    # The same list in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    assert window(page) == said
    page.fill("#material-query", star["title"])
    page.click(f'#material-results [data-id="{star["id"]}"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="motion"]', "glint.flash")
    shot(page, "lights-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"] and [after["cues"][-1][k] for k in ("effect", "trigger", "duration")] == [star["id"], "contact", .3333], after["cues"][-1]
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("빛 재료 3종: 검색, 단독 미리보기, 추가, 빛색·크기·퍼짐, 서로 교체와 되돌리기, 저장·새로고침·파일, 단독과 전체 시트, 16층, 스킬 제작. 모양 창: 지나가는 분류 제목, 꺼지는 광원과 따라가는 발광", flush=True)


def window(page):
    """The window of the 335 shapes of 번지는 빛, scrolled: one heading stands over what goes by, and the row that goes under it fades out. What it says of 천둥 파동."""
    page.fill("#material-query", "번지는 빛")
    page.click('#material-results [data-card="glow"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    over = lambda: page.locator("#shape-list h4.over").all_inner_texts()
    page.evaluate("document.querySelector('#shape-list').scrollTop=0")
    page.evaluate(FRAMES)
    assert not over(), "nothing is under a heading at the top"
    for at in (90, 700, 1801, 4003):
        page.evaluate("y=>{document.querySelector('#shape-list').scrollTop=y;}", at)
        page.evaluate(FRAMES)
        seen = page.evaluate("""()=>{const l=document.querySelector('#shape-list'),h=l.querySelector('h4.over'),r=h.getBoundingClientRect(),s=getComputedStyle(h,'::after');
          const own=[.1,.4,.7,.95].every(u=>[3,r.height/2,r.height-3].every(y=>h.contains(document.elementFromPoint(r.left+r.width*u,r.top+y))));
          return {own,top:Math.abs(r.top-l.getBoundingClientRect().top)<4,fade:parseFloat(s.height),paint:s.backgroundImage,solid:getComputedStyle(h).backgroundColor};}""")
        assert len(over()) == 1 and seen["own"] and seen["top"] and seen["fade"] >= 12 and "gradient" in seen["paint"] and not seen["solid"].startswith("rgba"), (at, over(), seen)
        shot(page, f"lights-heading-{at}")
    page.fill("#shape-query", "천둥 파동")
    texts = dict(zip(page.locator("#shape-list .shape-pick:visible").evaluate_all("l=>l.map(b=>b.dataset.shape)"), page.locator("#shape-list .shape-pick:visible").all_inner_texts()))
    assert "꺼지는 광원" in texts["lightning/thunderclap#lights-draw"] and "따라가는 발광" in texts["lightning/thunderclap#glow"] and len(set(texts.values())) == len(texts), texts
    notes = {}
    for id in ("lightning/thunderclap#lights-draw", "lightning/thunderclap#glow"):
        page.click(f'#shape-list [data-shape="{id}"]')
        notes[id] = page.inner_text("#sample-title")+" "+page.inner_text("#sample-note")
    assert "켜진 자리에 머물다가" in notes["lightning/thunderclap#lights-draw"] and "모양을 따라가는" in notes["lightning/thunderclap#glow"], notes
    shot(page, "lights-thunder")
    # the names from before still find them
    for word in ("천둥 파동 광원", "천둥 파동 발광"):
        page.fill("#shape-query", word)
        assert page.locator("#shape-list .shape-pick:visible").count() >= 1, word
    page.fill("#shape-query", "")
    page.click("#sample-cancel")
    page.fill("#material-query", "")
    return texts


def rays(browser, base, folder):
    """The second batch of lights: two new ones, and what turned out to be a form or a setting of the first ones, from the search to the files, in both windows. A work that was saved with the first ones alone opens as it was."""
    page = new_page(browser)
    start(page, base)
    # The names under which the pieces were looked for lead to the material that has them.
    for name, id in (("바늘빛", "needle"), ("굵은 반짝임", "broad"), ("네모 별", "star"), ("빛줄기 꼬리", "mote")):
        page.fill("#material-query", name)
        assert page.locator("#material-results .library-open").first.get_attribute("data-id") == "kit-glint-"+id, name
        shot(page, "rays-search-"+id)
    first = [("needle", "바늘빛", "glint.dart", {"form": "thorn", "tint": "pink"}, .2666), ("broad", "굵은 반짝임", "glint.flash", {"tint": "blue"}, .3333),
             ("star", "별빛", "glint.burst", {"form": "square", "tint": "gold"}, .7666), ("mote", "꼬리 끄는 빛", "glint.gather", {"tint": "mint"}, .7666)]
    for n, (id, title, motion, chosen, length) in enumerate(first):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-glint-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 20
            assert page.locator('#sample-variants [data-choice="form"]').count() == 1
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "rays-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-glint-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    # Each setting is there where it does something, and changes the picture.
    needle, broad, star, mote = (c["id"] for c in doc(page)["cues"])
    look = lambda: page.evaluate(LOOK, .15)
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    for id, fields in ((needle, {"어두운 테": .9, "방향": None, "꼬리 길이": None}), (broad, {"방향": 45, "어두운 테": .6, "꼬리 길이": None}), (star, {"꼬리 길이": 2, "방향": None}), (mote, {"꼬리 길이": 2.5, "어두운 테": .5})):
        page.click(f'.seq-row[data-track="{id}"] .seq-name')
        drawn(page)
        for label, value in fields.items():
            if value is None:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0 and page.locator("#inspector .kit-material label", has_text=label).count() == 0, (id, label)
                continue
            before = look()
            set_field(page, label, value)
            assert options(id)[{"어두운 테": "edge", "방향": "turn", "꼬리 길이": "tail"}[label]] == value, (label, options(id))
            assert look() != before, (id, label)
    page.click(f'.seq-row[data-track="{star}"] .seq-name')
    page.select_option('#inspector [aria-label="별 모양"]', "solid")
    assert options(star)["form"] == "solid"
    shot(page, "rays-inspector")
    # One light in the place of another keeps the movement, the direction, the rim, the colour and the time.
    before = doc(page)
    page.click(f'.seq-row[data-track="{broad}"] .seq-name')
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "바늘빛")
    page.click('#material-results [data-id="kit-glint-needle"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-glint-needle'", arg=broad)
    kept, now = (next(c for c in d["cues"] if c["id"] == broad) for d in (before, doc(page)))
    assert [now["options"][k] for k in ("motion", "turn", "edge", "tint", "size")]+[now["duration"]] == [kept["options"][k] for k in ("motion", "turn", "edge", "tint", "size")]+[kept["duration"]], now
    page.click("#undo")
    assert doc(page) == before
    page.fill("#document-name", "빛 둘째 묶음")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"rays.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("전환|파동|하트|체력|혼란|치명|베기|iris|wipe|blinds|heart|combo|crit|slash|ripples", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        assert atlas["meta"]["size"] == dict(zip("wh", struct.unpack(">II", png[16:24]))) and len(atlas["frames"]) > 5
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    # The file and the sheet bring the work back. One that was saved when there were only the first lights opens with the usual values.
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    old = Path(__file__).resolve().parents[2]/"docs/examples/shared-materials/chest-stars.guided.json"
    said = next(c for c in json.loads(old.read_text("utf8"))["cues"] if c["effect"] == "kit-glint-star")
    assert not {"form", "tail", "edge", "turn"} & set(said["options"])
    for again, many in ((file, 4), (sheet, 4), (old, 2)):
        page.set_input_files("#document-file", again)
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=many)
        if many == 4:
            assert doc(page)["cues"] == work["cues"], again
        else:
            now = next(c for c in doc(page)["cues"] if c["id"] == said["id"])
            assert {**now, "options": {k: v for k, v in now["options"].items() if k in said["options"]}} == said, now
            assert [now["options"][k] for k in ("form", "tail", "edge", "turn")] == ["fade", 1, 0, 0], now
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
    page.fill("#material-query", "바늘빛")
    for n in range(16):
        page.click('#material-results [data-add="kit-glint-needle"]')
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
    assert page.is_disabled("#layer-add")
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. One press more shows it.
    for id, title in (("needle", "바늘빛"), ("broad", "굵은 반짝임")):
        start(page, base, "&material=kit-glint-"+id)
        found = page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
        assert found == ["kit-glint-"+id] and not doc(page)["cues"], found
        page.click('#material-results [data-id="kit-glint-%s"]' % id)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "바늘빛")
    page.click('#material-results [data-id="kit-glint-needle"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="motion"]', "glint.strike")
    shot(page, "rays-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["trigger"], cue["duration"]) == ("kit-glint-needle", "glint.strike", "contact", .1), cue
    page.context.close()
    print("빛 둘째 묶음: 바늘빛·굵은 반짝임·네모 별·빛줄기 꼬리를 두 창에서 이름으로 찾아 미리 보고 추가, 꼬리·방향·테·모양 조절, 교체, 저장·새로고침·파일, 낱장·합본 내보내기, 16층, 첫 묶음으로 저장한 작업 열기", flush=True)


def beam(browser, base, folder):
    """The light that stands and the hoops that climb round it, each on the card its kind is on: found by name, by ID, by other words and by the finished effects they are in, seen alone, added, set, put in the place of one another, starred, kept, opened again, exported, and added to a skill. A layer larger than a picture can be says so, and a sheet that is too small for it asks first."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    two = [("shaft", "빛기둥", "beam", "beam.stand", {"form": "clear", "tint": "mint"}, 2.4, ("신성 기둥", "부활 광선", "전리품 광선")), ("hoop", "오르는 고리", "wave", "beam.climb", {"form": "veil", "tint": "blue"}, 1.4333, ("레벨 상승", "전송 발판"))]
    for id, title, card, *_, origins in two:
        for typed in (title, "kit-beam-"+id):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-beam-"+id, (typed, ids()[:4])
        shot(page, "beam-search-"+id)
        for origin in origins:
            page.fill("#material-query", origin)
            page.click(f'#material-results [data-card="{card}"]')
            if page.inner_text("#sample-title") != title:
                page.click(f'#sample-dialog [data-shape="kit-beam-{id}"]')
            page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
            page.keyboard.press("Escape")
    for word, card in (("빔", "beam"), ("기둥", "beam"), ("광선", "beam"), ("shaft", "beam"), ("맥동", "beam"), ("후프", "wave"), ("hoop", "wave"), ("휘장", "wave"), ("파동", "wave")):
        page.fill("#material-query", word)
        assert page.locator(f'#material-results [data-card="{card}"]').count() == 1, word
    page.fill("#material-query", "광선")
    assert page.locator("#material-results .library-open").first.locator("xpath=ancestor-or-self::*[@data-card]").first.get_attribute("data-card") == "beam"
    shot(page, "beam-origin")
    for n, (id, title, _, motion, chosen, length, _) in enumerate(two):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-beam-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 20
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "beam-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-beam-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()) and "margin" not in cue["options"], cue
    shot(page, "beam-scene")
    # Each setting is there where it does something, and changes the picture at a moment when it is about something.
    track = {c["effect"][9:]: c["id"] for c in doc(page)["cues"]}
    look = LOOK
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    keys = {"굵기": "size", "높이": "tall", "방향": "turn", "바닥 빛": "plate", "퍼짐": "spread", "양": "amount", "어두운 테": "edge", "머무는 길이": "life"}

    def choose(id):
        page.click(f'.seq-row[data-track="{track[id]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[id])
    for id, motion, at, fields in (("shaft", None, .8, {"굵기": 1.3, "높이": 1.2, "방향": 30, "바닥 빛": .3, "양": .5, "어두운 테": .6, "퍼짐": None, "머무는 길이": None}), ("hoop", None, .5, {"굵기": 1.4, "퍼짐": 1.3, "높이": .8, "방향": 20, "어두운 테": .5, "바닥 빛": None}), ("hoop", "loop", .5, {"굵기": 1.1, "퍼짐": None, "높이": None, "방향": None})):
        choose(id)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
            assert options(track[id])["motion"] == motion
        for label, value in fields.items():
            if value is None:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (id, label)
                continue
            before = page.evaluate(look, at)
            set_field(page, label, value)
            assert options(track[id])[keys[label]] == value, (label, options(track[id]))
            assert page.evaluate(look, at) != before, (id, label)
        shot(page, "beam-inspector-"+id)
    page.locator("#inspector .kit-motion select").first.select_option("beam.climb")
    # Which half of a hoop is there: a figure stands between the two.
    for side in ("far", "both", "near"):
        before = page.evaluate(look, .5)
        page.select_option('#inspector [aria-label="보이는 쪽"]', side)
        assert options(track["hoop"])["side"] == side and page.evaluate(look, .5) != before, side
    choose("shaft")
    page.select_option('#inspector [aria-label="빛색"]', "violet")
    page.select_option('#inspector [aria-label="기둥 모양"]', "woven")
    assert [options(track["shaft"])[k] for k in ("tint", "form")] == ["violet", "woven"] and page.locator('#inspector [aria-label="보이는 쪽"]').count() == 0
    # Twice as tall and twice as large it is more than a picture can hold, which the layer says with the setting that is about it.
    assert page.is_hidden("#kit-crop")
    kept = doc(page)
    set_field(page, "높이", 2)
    set_field(page, "전체 크기 (배)", 2)
    page.evaluate(look, .5)
    assert page.is_visible("#kit-crop") and "512픽셀" in page.inner_text("#kit-crop") and "「높이」" in page.inner_text("#kit-crop") and "「퍼짐」" not in page.inner_text("#kit-crop"), page.inner_text("#kit-crop")
    shot(page, "beam-too-large")
    page.click("#undo")
    page.click("#undo")
    assert doc(page) == kept and page.is_hidden("#kit-crop")
    # One in the place of the other keeps the colour that was chosen, where it leans, its height and its rim, and starts with a form and a movement of its own.
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "오르는 고리")
    page.click('#material-results [data-id="kit-beam-hoop"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-beam-hoop'", arg=track["shaft"])
    was, now = (next(c for c in d["cues"] if c["id"] == track["shaft"]) for d in (kept, doc(page)))
    assert [now["options"][k] for k in ("tint", "turn", "tall", "edge")] == [was["options"][k] for k in ("tint", "turn", "tall", "edge")] and now["options"]["form"] == "line" and now["options"]["motion"] == "beam.climb" and now["options"]["side"] == "both", now
    page.click("#undo")
    assert doc(page) == kept
    # A ring on the ground in its place does what it does itself, and has nothing that stands.
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "kit-glyph-ring")
    page.click('#material-results [data-id="kit-glyph-ring"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-glyph-ring'", arg=track["shaft"])
    assert not options(track["shaft"])["motion"].startswith("beam") and "tall" not in options(track["shaft"]) and "plate" not in options(track["shaft"]), options(track["shaft"])
    page.click("#undo")
    assert doc(page) == kept
    page.fill("#document-name", "선 빛 둘")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"beam.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("마법진 발동|신성 기둥|태양광|부활 광선|전송 발판|레벨 상승|전리품 광선|magic-circle|holy-pillar|sunburst|respawn|teleporter|level-up|loot-beam|arcane|scifi|pickups", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) > 20 and len(png) > 1500, (name, size)
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    for again in (file, sheet):
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===2")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
    # Leaning, twice as thick and as tall there are more pictures than one sheet holds: it asks before it writes, and by the smaller size every one of them is there.
    page.fill("#material-query", "빛기둥")
    page.click('#material-results [data-id="kit-beam-shaft"]')
    page.select_option('#sample-variants [data-choice="motion"]', "beam.stand")
    page.click("#sample-add")
    page.wait_for_function("()=>vfxEasy.document.cues.length===1")
    drawn(page)
    for label, value in (("굵기", 2), ("높이", 2), ("방향", 45), ("전체 크기 (배)", 1.5)):
        set_field(page, label, value)
    page.click("#layer-export")
    page.click("#export-selected-particle")
    page.wait_for_selector("#sheet-choice[open]")
    shot(page, "beam-sheet-question")
    with page.expect_download() as got:
        page.click('#sheet-choice [data-choice="scaled"]')
    small = Path(folder)/"beam-small.zip"
    got.value.save_as(small)
    with zipfile.ZipFile(small) as z:
        atlas = json.loads(z.read("atlas.json"))
        assert len(atlas["frames"]) == 72 and max(atlas["meta"]["size"].values()) <= 4096, (len(atlas["frames"]), atlas["meta"]["size"])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star that was given to a pillar of the originals before, and one for the new light: both are on the one card.
    page.evaluate("localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(['ui/level-up#column']))")
    start(page, base)
    page.fill("#material-query", "kit-beam-shaft")
    page.click('#material-results [data-id="kit-beam-shaft"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="beam"]').count() == 1 and "모양 2가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. A link to a piece of before shows that one.
    for id, title, *_ in two:
        start(page, base, "&material=kit-beam-"+id)
        assert ids() == ["kit-beam-"+id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="kit-beam-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "beam-link-"+id)
        page.keyboard.press("Escape")
    for old in ("ui/level-up#column", "pickups/loot-beam#column", "holy/sunburst#ray", "scifi/tractor-beam#hoop", "holy/smite#ring"):
        start(page, base, "&material="+old.replace("/", "%2F").replace("#", "%23"))
        assert ids() == [old], ids()
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "마법진 발동")
    assert page.locator('#material-results [data-card="beam"]').count() == 1 and page.locator('#material-results [data-card="wave"]').count() == 1, ids()
    for id, title, *_ in two:
        for typed in ("kit-beam-"+id, title):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-beam-"+id, (typed, ids()[:4])
    shot(page, "beam-skill-list")
    page.fill("#material-query", "빛기둥")
    page.click('#material-results [data-id="kit-beam-shaft"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="motion"]', "beam.strike")
    page.select_option('#sample-variants [data-choice="tint"]', "gold")
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    shot(page, "beam-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == ("kit-beam-shaft", "beam.strike", "gold", "contact", 1.4666), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("빛기둥 재료 2종: 이름·ID·다른 말·출처로 두 창에서 검색, 단독 미리보기, 추가, 모양·색·굵기·높이·방향·바닥 빛·보이는 쪽·테, 한 장을 넘는 크기의 안내, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트, 시트가 모자랄 때 먼저 물음, 새 별표와 전에 준 별표, 새 링크와 옛 링크", flush=True)


def comet(browser, base, folder):
    """The last of the lights: the star of a firework and the warmth round a blow, both new, and the forms that two older lights got. Found in both windows by name, by ID and by the fourteen finished effects they are in, with the pictures of the cards as they were, seen alone, added, set, put in the place of each other and of older lights, starred, kept, opened again, and written as sheets of their own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    star, warm, mote, broad = "kit-firework-comet", "kit-blow-warmth", "kit-glint-mote", "kit-glint-broad"
    names = {star: "늘어지는 불꽃", warm: "번지는 온기"}
    layered = ("마력 구체", "마력 폭발", "주문 충전", "전송 등장")
    # The card that each stands on, what it is called, and the finished effects it is found by: the new ones, and those that were there and were put back into more of them.
    found = {star: ("stars", "늘어지는 불꽃", ("둥근 불꽃놀이", "야자수 불꽃놀이", "explosions/firework-burst")), warm: ("glow", "번지는 온기", ("타격 불꽃", "튕김 궤적", "벽면 충돌", "impacts/hit-spark")),
             "kit-glint-star": ("stars", "별빛", layered+("반딧불이", "유성", "포자 폭발")), mote: ("motes", "꼬리 끄는 빛", layered+("마법탄", "반딧불이", "유성", "포자 폭발")), broad: ("twinkle", "굵은 반짝임", ("마력 폭발", "둥근 불꽃놀이")),
             "kit-glint-needle": ("flash", "바늘빛", ("마법탄",)), "kit-beam-shaft": ("beam", "빛기둥", ("범위 치유", "전송 등장")), "kit-dust-roll": ("dust", "구르는 먼지", ("야자수 불꽃놀이", "전송 등장"))}

    def find():
        for id, (card, title, origins) in found.items():
            for typed in (title, id) if id in names else ():
                page.fill("#material-query", typed)
                assert ids()[0] == id, (typed, ids()[:4])
                shot(page, "comet-search-"+id[4:])
            for origin in origins:
                page.fill("#material-query", origin)
                page.click(f'#material-results [data-card="{card}"]')
                if page.inner_text("#sample-title") != title:
                    page.click(f'#sample-dialog [data-shape="{id}"]')
                page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
                assert page.evaluate(INK, "#sample-preview") > 10, origin
                page.keyboard.press("Escape")

    def pick(item, motion, chosen, button):
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        shot(page, "-".join([item[4:], motion.replace(".", "-"), chosen.get("form", "plain")]))
        page.click(button)
    # The cards stand for what they stood for: without a word, by the words everybody types, by a part of the name of a form that is new, and by the title of an effect whose own piece is there.
    for card, typed, shown in (("stars", "", "kit-glint-star"), ("stars", "별", "kit-glint-star"), ("stars", "둥근 불꽃놀이", "explosions/firework-burst#sim-star"), ("glow", "", "part-glow"), ("glow", "빛", "part-glow"), ("glow", "벽면 충돌", "impacts/bullet-impact#glow"),
                               ("motes", "선", "arcane/arcane-beam#mote"), ("motes", "", mote), ("twinkle", "", "kit-glint-cross"), ("motes", "두 토막", mote), ("twinkle", "가는 빛살", broad)):
        page.fill("#material-query", typed)
        assert page.get_attribute(f'#material-results [data-card="{card}"]', "data-id") == shown, (card, typed)
    # Among the shapes of a card its own name still finds all of them, not only the one that has a word of it in its name.
    page.fill("#material-query", "")
    page.click('#material-results [data-card="glow"]')
    all_of = page.locator("#sample-dialog [data-shape]").count()
    page.keyboard.press("Escape")
    assert all_of > 100, all_of
    find()
    scene = ((star, "firework.palm", {}, 2.4666), (star, "firework.shell", {"tint": "pink"}, 2.2333), (star, "firework.palm", {"form": "thin", "tint": "blue"}, 2.4666), (warm, "blow.flare", {}, .2), (warm, "blow.linger", {"form": "floor", "tint": "gold"}, .7),
             (warm, "loop", {"form": "wall"}, 2), (mote, "glint.burst", {"form": "tip"}, .7666), (mote, "glint.rise", {"form": "halves", "tint": "gold"}, 2.2333), (broad, "glint.flash", {"form": "thin"}, .3333))
    for n, (item, motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(item, motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == (item, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "comet-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]
    ways = {"퍼짐": "spread", "양": "amount", "머무는 길이": "life", "꼬리 길이": "tail", "방향": "turn", "어두운 테": "edge"}
    sizes = {star: "줄기 굵기", warm: "번지는 크기", mote: "반짝임 크기", broad: "반짝임 크기"}
    asked = {"firework.palm": "size spread amount life tail edge", "firework.shell": "size spread amount life tail edge", "blow.flare": "spread life turn", "blow.linger": "spread life turn", "loop": "size",
             "glint.burst": "size spread amount life tail edge", "glint.rise": "size spread amount life edge", "glint.flash": "size life turn edge"}
    values = {"size": 1.7, "spread": 1.4, "amount": .5, "life": 1.3, "tail": 2, "turn": 90, "edge": 1}

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture, and one that a movement has no use for is not there. Seen by itself, for the others lie over it.
    for n, (item, motion, _, length) in enumerate(scene):
        choose(n)
        early, late = min(.12, length*.4), length*.6
        for label, key in {sizes[item]: "size", **ways}.items():
            there = key in asked[motion].split()
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (item, motion, label)
            if not there:
                continue
            at = late if key in ("life", "tail") else early if length < 1 else .3
            before = page.evaluate(look, at)
            # a small light is as large as it gets on its way: it grows by whole cells
            value = .8 if (item, key) == (mote, "size") else values[key]
            set_field(page, label, value)
            assert options(n)[key] == value and page.evaluate(look, at) != before, (item, motion, label)
        for label, key, choices in {star: (("꼬리 모양", "form", ("thin", "thick", "auto")), ("불꽃색", "tint", ("pink", "red", "mint", "blue", "violet", "gold"))), warm: (("번지는 곳", "form", ("floor", "wall", "air")), ("온기색", "tint", ("crimson", "gold", "blue", "violet", "ember"))),
                                    mote: (("꼬리 모양", "form", ("fade", "tip", "halves")), ("빛색", "tint", ("gold", "mint", "blue", "violet", "pink"))), broad: (("빛살 모양", "form", ("broad", "thin")), ("빛색", "tint", ("mint", "blue", "violet", "pink", "gold")))}[item]:
            shown = {}
            for value in choices:
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value, (item, motion, value)
                shown[value] = page.evaluate(look, early if length < 1 else .3)
            assert len(set(shown.values())) == (2 if (item, key) == (star, "form") else len(choices)), (item, motion, label, len(set(shown.values())))
        for label in ("불빛 물듦", "맞은 빛", "높이", "향하는 쪽", "보이는 쪽", "불티색"):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (motion, label)
        assert page.is_hidden("#kit-crop")
        shot(page, f"comet-inspector-{n}")
    # At the largest there is a word that some of it may be cut, and none any more once it is smaller.
    choose(0)
    for label in ("퍼짐", "줄기 굵기", "전체 크기 (배)"):
        set_field(page, label, 2)
    assert page.is_visible("#kit-crop")
    shot(page, "comet-too-large")
    set_field(page, "전체 크기 (배)", 1)
    assert page.is_hidden("#kit-crop")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[0].options.spread===1&&vfxEasy.document.cues[8].options.size===1")
    assert doc(page)["cues"] == kept["cues"]
    # Another one in its place keeps the colour where both have it, and the movement where the other one knows it. All are taken back as before.
    for n, item, motion, stays in ((2, warm, "blow.flare", ("tint", "spread")), (4, star, "firework.palm", ("tint", "spread")), (6, broad, "glint.burst", ("tint", "spread")), (7, "kit-glint-star", "glint.rise", ("tint", "spread")), (8, "kit-glint-cross", "glint.flash", ("tint", "size")), (0, "kit-spark-ember", "loop", ("size",))):
        choose(n)
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], item])
        was, now = kept["cues"][n], doc(page)["cues"][n]
        assert now["options"]["motion"] == motion and all(now["options"][k] == was["options"][k] for k in stays) and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page)["cues"] == kept["cues"]
    page.fill("#document-name", "남은 빛")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"comet.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # Nothing in a file says which finished effect a light was taken out of.
    origins = re.compile("불꽃놀이|타격 불꽃|튕김|벽면|마력|주문|전송 등장|마법탄|반딧불|유성|포자|firework-burst|firework-rocket|hit-spark|ricochet|bullet-impact|arcane-orb|mana-burst|spell-charge|warp-in|magic-missile|fireflies|shooting-stars|spore", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 6 and len(png) > 1000, (name, size, len(atlas["frames"]))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===9")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars of before, for a piece of an original and for an older light on the same card, and one for a new one
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["explosions/firework-burst#sim-star", "kit-glint-star"])
    start(page, base)
    page.fill("#material-query", star)
    page.click(f'#material-results [data-id="{star}"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="stars"]').count() == 1 and "모양 3가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    for item, title in names.items():
        start(page, base, "&material="+item)
        assert ids() == [item] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "comet-link-"+item[4:])
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "불꽃놀이")
    shot(page, "comet-skill-list")
    pick(star, "firework.shell", {"tint": "mint"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "tint", "form")), cue["trigger"], cue["duration"]) == (star, "firework.shell", "mint", "auto", "contact", 2.2333), cue
    shot(page, "comet-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("늘어지는 불꽃과 번지는 온기, 꼬리 끄는 빛과 굵은 반짝임의 새 모양: 이름·ID·출처 14종으로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절과 모양·색, 크게 하면 잘림 안내, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


def flash(browser, base, folder):
    """The light that lies on the ground, the dome of a blast and the flash of a muzzle: pieces of the finished effects that one brush paints. In both windows they are found by what they are, on one card each, and the window says how wide each is and how it comes and goes; seen alone, added, set, turned, put in the place of each other and back, saved, opened and exported; a star and a link of before lead to them."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    card = lambda name: page.get_attribute(f'#material-results [data-card="{name}"]', "data-id")
    piece = lambda id: "extracted-"+id.split("/")[1].replace("#", "-")
    dome, small, pistol, cannon, pool, pillar, steady = "explosions/big-explosion#dome", "explosions/dirt-explosion#dome", "projectiles/muzzle-pistol#flash", "projectiles/cannonball#flash", "explosions/grenade#pool", "fire/flame-pillar#floor-light", "fire/fire-tornado#floor-light"

    def find():
        for name, front, words in (("muzzle", "moves/pistol-shots#cue-muzzle-pistol", ("총구 섬광", "포구", "포구 섬광", "총구 화염", "발사광")), ("floor-light", "explosions/big-explosion#pool", ("바닥에 고이는 빛", "고인 빛", "바닥에 비친 빛", "바닥에 깔린 빛")), ("flash", dome, ("섬광 돔",))):
            for typed in words:
                page.fill("#material-query", typed)
                assert page.locator("#material-results .library-open").first.get_attribute("data-card") == name and card(name) == front, (typed, ids()[:4])
            shot(page, "flash-search-"+name)
        # The card of the flashes is still headed by the one with settings, and the small dome has no card of its own any more.
        page.fill("#material-query", "섬광")
        assert ids()[0] == "flash" and page.locator(f'#material-results [data-card="{small}"]').count() == 0, ids()[:4]

    def look_at(id, name, says):
        page.fill("#material-query", id)
        page.click(f'#material-results [data-id="{id}"]')
        page.wait_for_function("([t,s])=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-note').textContent.includes(s)", arg=[name, says])
        page.wait_for_function(f"s=>({INK})(s)>10", arg="#sample-preview")
    find()
    # The two domes stand on one card, and so do the four muzzles.
    look_at(dome, "섬광 돔", "너비 90칸")
    page.click(f'#sample-dialog [data-shape="{small}"]')
    page.wait_for_function("()=>document.querySelector('#sample-title').textContent==='반구'&&document.querySelector('#sample-note').textContent.includes('「섬광 돔」과 같은 모양')")
    shot(page, "flash-domes")
    page.keyboard.press("Escape")
    look_at(pistol, "순간광", "긴 빛 하나")
    assert page.locator('#sample-dialog [data-shape$="#flash"]').count() == 4 and page.locator('#sample-dialog [data-shape]').count() == 6
    shot(page, "flash-muzzles")
    page.keyboard.press("Escape")
    scene = ((dome, "섬광 돔", "반구가 한순간", 4), (small, "반구", "너비 32칸", 3), (pistol, "순간광", "긴 빛 하나", 2), (cannon, "순간광", "비스듬히 위로", 4), (pool, "빛 웅덩이", "0.6초에 걸쳐", 18), (pillar, "바닥광", "1.7초쯤 머물다가", 121))
    for n, (id, name, says, frames) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            look_at(id, name, says)
            page.click(button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert cue["effect"] == piece(id) and abs(cue["duration"]*30-frames) < .01, cue
    shot(page, "flash-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # What can be changed changes the picture: the colour, how strong and how large it is, and the way a flash goes.
    for n, (id, *_rest) in enumerate(scene):
        choose(n)
        at = .5 if id == pillar else .05
        for label, key, value in (("재료 색상", "color", "#66aaff"), ("불투명도", "opacity", .5), ("배치 배율", "scale", 1.5), *((("회전 (°)", "rotation", -90),) if id in (pistol, cannon) else ()), *((("재생 속도", "speed", 2),) if id in (pool, pillar) else ())):
            before = page.evaluate(look, at)
            set_field(page, label, value)
            cue = doc(page)["cues"][n]
            assert (cue["options"] | cue["placement"])[key] == value and page.evaluate(look, at) != before, (id, label)
    shot(page, "flash-set")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[5].options.speed===1&&vfxEasy.document.cues[0].options.opacity===1")
    assert doc(page)["cues"] == kept["cues"]
    # In the place of one of its kind the layer stays where and when it was, and it is taken back as before.
    for n, item, effect in ((4, steady, piece(steady)), (2, cannon, piece(cannon)), (0, small, piece(small)), (5, "kit-blow-warmth", "kit-blow-warmth")):
        choose(n)
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], effect])
        was, now = kept["cues"][n], doc(page)["cues"][n]
        assert all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page)["cues"] == kept["cues"]
    page.fill("#document-name", "순간의 빛")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"flash.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    page.click("#layer-export")
    for n, (button, id) in enumerate([("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]):
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(png) > 200, (name, size, len(png))
        assert id is None or len(atlas["frames"]) == scene[n][3], (name, len(atlas["frames"]))
        assert "cutFrames" not in z.read("atlas.json").decode() and page.is_hidden("#export-room"), name
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===6")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars given when the small dome had a card of its own, and the flash of the pistol lay among the other flashes, and a link to each.
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", [small, pistol])
    start(page, base)
    page.click("#material-favorites")
    assert ids() == [small, pistol] or ids() == [pistol, small], ids()
    page.click("#material-favorites")
    for id, name in ((small, "반구"), (pistol, "순간광")):
        start(page, base, "&material="+id.replace("#", "%23"))
        assert ids() == [id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="{id}"]')
        page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t", arg=name)
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    look_at(pool, "빛 웅덩이", "0.6초에 걸쳐")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"] and (after["cues"][-1]["effect"], after["cues"][-1]["trigger"]) == (piece(pool), "contact"), after["cues"][-1]
    shot(page, "flash-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("바닥에 깔린 빛, 섬광 돔, 총구의 순간광: 두 창에서 하는 일로 검색, 한 카드로 모인 돔 둘과 총구 넷, 너비와 꺼지는 때 안내, 단독 미리보기, 추가, 색·세기·크기·방향·속도, 교체와 되돌리기, 저장·새로고침·출력·다시 열기, 전에 준 별표와 링크", flush=True)
