"""The library of VFX 제작 in a fresh browser: 완성 효과 and 개별 재료 at addresses of their own, which open the same list in a new tab and after a refresh and leave the work alone; one card for each of the 244 finished effects; every material on one card, with its shapes, which are searched and narrowed in their window; the separate ones searched for, seen alone, added to an empty scene under their own name, replaced, set, kept, opened again and exported; parts with the same picture each in their own place; favourites beside pages of an earlier version; and every older link and file. `LIBRARY=addresses,effects,cards,shapes,lights,rays,water,volt,ice,drift,loot,glyph,beam,room,row,scorch,alike,favorites,solo,replace,time,flight,switch,export,links,skill` runs some of the parts. `LIBRARY_SHOTS=folder` keeps screens."""
import base64
import io
import json
import os
import re
import struct
import zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import add_finished, chromium, finished_card, studio_server

KEY = "pixel-vfx-studio.layers.v1"
PARENTS = re.compile(r"파이어볼|로켓|지면|fireball|rocket|\bground\b", re.I)
faults, asked = [], []
# The picture at a time. A fixed wait took the picture before for the new one where the machine was slow: the editor says when it has drawn what was asked for.
DRAWN = "await (async()=>{const end=performance.now()+20000;while(!vfxEasy.settled){if(performance.now()>end)throw new Error('not drawn');await new Promise(r=>setTimeout(r,10));}})();"
LOOK = """async at=>{if(vfxEasy.playing)document.querySelector('#play').click();const s=document.querySelector('#seek');s.value=at;s.dispatchEvent(new Event('input'));"""+DRAWN+"""
    const c=document.querySelector('#easy-canvas'),d=await crypto.subtle.digest('SHA-1',c.getContext('2d').getImageData(0,0,c.width,c.height).data);return [...new Uint8Array(d)].join();}"""
FRAMES = "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"
INK = """id=>{const c=document.querySelector(id),d=new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);let n=0;for(const v of d)if(v!==d[0])n++;return n;}"""
MATERIALS = "576종 · 모양 1,989가지"
ITEMS = "async()=>{const m=await import('/studio/materials/library-items.js');return {effects:m.finishedEffects.map(({id,title,versions,assembly,whole,parts})=>({id,title,versions,assembly,whole,parts})),kit:m.kitItems.map(({id,title,shared,motions})=>({id,title,shared,motions}))};}"


def new_page(browser, width=1440, height=960):
    context = browser.new_context(viewport={"width": width, "height": height}, accept_downloads=True, reduced_motion="reduce")
    return tab(context)


def tab(context):
    page = context.new_page()
    page.set_default_timeout(9000)
    page.on("pageerror", lambda e: faults.append(str(e)))
    # The page of the materials has a line for a copy opened without a server, which the server does not let run.
    page.on("console", lambda m: faults.append(m.text) if m.type == "error" and not re.search("favicon|materials.html", (m.location or {}).get("url", "")) else None)
    page.on("dialog", lambda d: (asked.append(d.message), d.accept()))
    return page


def start(page, base, query="", name="easy.html?layers=1"):
    page.goto(base+"/pages/"+name+query)
    page.wait_for_function("window.vfxEasy")


def doc(page):
    return page.evaluate("vfxEasy.document")


def stored(page):
    """Everything this browser keeps, as text."""
    return page.evaluate("JSON.stringify(Object.entries(localStorage).sort())")


def drawn(page):
    page.wait_for_function("()=>vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


# A picture is taken when there is something to see: the cards in view have theirs, and an open window has drawn its preview.
# Of a list that is scrolled only the part that shows counts: a picture farther down is not fetched yet.
READY = """()=>{const seen=i=>{const r=i.getBoundingClientRect();let top=0,bottom=innerHeight;
      for(let p=i.parentElement;p;p=p.parentElement)if(getComputedStyle(p).overflowY!=='visible'){const b=p.getBoundingClientRect();top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);}
      return r.width&&r.bottom>top&&r.top<bottom};
    const empty=document.querySelector('#sample-empty');if(document.querySelector('#sample-dialog')?.open&&!empty.hidden&&empty.textContent!=='미리보기 없음')return false;
    return [...document.images].every(i=>i.complete&&i.naturalWidth||!seen(i))}"""


def shot(page, name):
    if folder := os.getenv("LIBRARY_SHOTS"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.wait_for_function(READY)
        page.screenshot(path=Path(folder)/(name+".png"))


def shown(page):
    return page.inner_text('#library-tabs [aria-selected="true"]'), page.inner_text("#material-total")


def addresses(browser, base, _):
    page = new_page(browser)
    # An empty scene stays empty, and work that was begun stays as it is: in a new tab, after a refresh and going back and forth.
    for work in (False, True):
        if work:
            start(page, base)
            add_finished(page, "pixelfx-moves-ground-pound")
            page.click("#tab-materials")
            page.fill("#material-query", "연기 덩이")
            page.locator("#material-results .library-add").first.click()
            page.wait_for_function("vfxEasy.document.cues.length===2")
            page.wait_for_function("k=>JSON.parse(localStorage.getItem(k)).cues.length===2", arg=KEY)
        before, kept = doc(page) if work else None, stored(page) if work else None
        for list_, name, total, grid in (("effects", "완성 효과", "244종", "#finished-results"), ("materials", "개별 재료", MATERIALS, "#material-results")):
            other = tab(page.context)
            start(other, base, "&browse="+list_)
            before = before or doc(other)
            for again in range(2):
                assert shown(other) == (name, total) and other.locator(grid+" .library-card").count() == 30, (shown(other), list_)
                assert other.url.endswith("&browse="+list_) and other.evaluate("document.body.classList.contains('library-wide')")
                assert doc(other) == before if work else not doc(other)["cues"]
                assert other.evaluate("vfxEasy.historyLength") == 0 and not other.evaluate("[...document.querySelectorAll('dialog')].some(d=>d.open)")
                if work:
                    assert stored(other) == kept, "a look at a list saves nothing"
                if not again:
                    other.reload()
                    other.wait_for_function("window.vfxEasy")
            shot(other, "address-"+list_+("-work" if work else ""))
            # The other list takes the address along, and the narrow library gives it back.
            other.click("#tab-materials" if list_ == "effects" else "#tab-effects")
            assert other.url.endswith("&browse="+("materials" if list_ == "effects" else "effects"))
            other.click("#library-wide")
            assert other.url.endswith("?layers=1")
            other.close()
    # The first page leads to both.
    page.goto(base+"/index.html")
    links = page.locator(".library-links a").evaluate_all("l=>l.map(a=>a.getAttribute('href'))")
    assert links == ["pages/easy.html?layers=1&browse=effects", "pages/easy.html?layers=1&browse=materials"], links
    page.context.close()
    print("두 주소: 새 탭·새로고침에서 완성 효과 244종과 개별 재료 576종 1,989모양, 빈 장면과 작업 중인 장면·저장 내용 그대로", flush=True)


def effects(browser, base, _):
    page = new_page(browser)
    start(page, base, "&browse=effects")
    items = page.evaluate(ITEMS)["effects"]
    ids, titles = [], []
    while True:
        ids += page.locator("#finished-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
        titles += page.locator("#finished-results .library-open strong").all_inner_texts()
        after = page.locator("#finished-pages button").last
        if after.is_disabled():
            break
        after.click()
    assert len(ids) == len(set(ids)) == len(set(titles)) == 244 and set(ids) == {i["id"] for i in items}, (len(ids), len(set(ids)), len(set(titles)))
    assert page.locator("#finished-results img").evaluate_all("async l=>(await Promise.all(l.map(i=>{i.loading='eager';return i.decode().then(()=>i.naturalWidth>0,()=>false)}))).every(Boolean)")
    # a version, looked at and chosen
    many = next(i for i in items if i["versions"] > 2 and not i["assembly"])
    page.click(finished_card(page, many["id"]))
    page.wait_for_function("()=>document.querySelector('#sample-preview').width>100")
    select = page.locator("#sample-variants select")
    values = select.locator("option").evaluate_all("l=>l.map(o=>o.value)")
    assert len(values) == many["versions"], (many, values)
    other = next(v for v in values if v != select.input_value())
    select.select_option(other)
    assert not doc(page)["cues"]
    page.click("#sample-add")
    drawn(page)
    assert [(c["effect"], c["options"]["edition"]) for c in doc(page)["cues"]] == [(many["id"], other)]
    page.click("#undo")
    # every effect that can be taken apart leads to its window, and ＋ takes it as it is
    for item in [i for i in items if i["assembly"]]:
        page.click(finished_card(page, item["id"]))
        page.click("#sample-assemble")
        page.wait_for_function("s=>vfxEasy.assembly?.document.stage===s", arg=item["assembly"])
        assert page.inner_text("#kit-apply") == "레이어로 추가" and not doc(page)["cues"]
        page.click("#kit-cancel")
        page.wait_for_function("!vfxEasy.assembly")
        add_finished(page, item["id"])
        page.wait_for_function("vfxEasy.document.cues.length===1")
        assert "assembly" not in doc(page)["cues"][0]["options"]
        page.click("#undo")
    # the ten without a drawing of their own go in as their parts, or some of them
    whole = [i for i in items if i["whole"]]
    assert len(whole) == 10
    small, large = min(whole, key=lambda i: i["parts"]), max(whole, key=lambda i: i["parts"])
    add_finished(page, small["id"])
    page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=small["parts"])
    page.click("#undo")
    page.click(finished_card(page, large["id"]))
    assert large["parts"] > 16 and page.is_disabled("#sample-add") and "16개" in page.inner_text("#sample-help")
    page.click("#sample-choose")
    page.wait_for_selector("#part-library[open]")
    assert page.locator("#part-list > div").count() == large["parts"] and page.is_disabled("#part-apply")
    page.click("#part-close")
    # filters and an empty result
    page.fill("#finished-query", "")
    for value, count in (("versions", sum(i["versions"] > 1 for i in items)), ("assembly", 3), ("whole", 10)):
        page.select_option("#finished-kind", value)
        assert shown(page)[1] == f"{count}종", (value, shown(page))
    page.fill("#finished-query", "없는 이름")
    assert "없는 이름" in page.inner_text("#finished-results")
    page.click("#finished-results button")
    assert shown(page)[1] == "244종" and not doc(page)["cues"]
    page.context.close()
    print("완성 효과: 대표 카드 244장에 중복 없음, 버전 선택, 즉시 추가, 조립 편집 3종, 여러 장짜리 10종", flush=True)


CUT = """()=>[...document.querySelectorAll('.library-open strong,.library-open small,.library-mark,.shape-pick strong,.shape-pick small,.shape-list h4,#shape-count,#shape-note,#shape-reset,#shape-empty p,#shape-empty button,#material-total,#part-grid strong,#part-grid small')]
  .filter(e=>e.checkVisibility()&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2)).map(e=>e.textContent)"""


def cards(browser, base, _):
    """The one list of materials: everything on one card each, narrowed by words, role, kind, favourites and what was kept, and the shapes of a card."""
    page = new_page(browser)
    start(page, base, "&browse=materials")
    facts = page.evaluate("""async()=>{const m=await import('/studio/materials/material-cards.js');return {alike:m.alike.flat(),cards:m.materialCards.map(c=>({id:c.id,title:c.title,single:c.single,shapes:c.shapes.map(s=>s.key),head:(c.shapes.find(s=>!s.item?.added)??c.shapes[0]).key,first:c.shapes[0].id}))};}""")
    ids, keys = [], []
    while True:
        box = page.locator("#material-results .library-open")
        ids += box.evaluate_all("l=>l.map(b=>b.dataset.card)")
        keys += box.evaluate_all("l=>l.map(b=>b.dataset.shape)")
        assert not page.evaluate(CUT), page.evaluate(CUT)
        after = page.locator("#material-pages button").last
        if after.is_disabled():
            break
        after.click()
    assert sorted(ids) == sorted(c["id"] for c in facts["cards"]) and keys == [c["head"] for c in facts["cards"]], len(ids)  # a newer material of the Studio is in the list of its card, but not its picture
    assert page.locator("#materials-panel button:visible").evaluate_all("l=>l.map(b=>b.textContent)").count("공용 재료") == 0
    # no name is cut on a wide screen, in either list or in the window of several
    for width, height in ((1366, 768), (1920, 1080), (2560, 1440)):
        page.set_viewport_size({"width": width, "height": height})
        for list_ in ("effects", "materials"):
            page.click("#tab-"+list_)
            for wide in (True, False):
                assert not page.evaluate(CUT), (width, list_, wide, page.evaluate(CUT))
                page.click("#library-wide")
            shot(page, f"cards-{list_}-{width}")
    page.set_viewport_size({"width": 1440, "height": 960})
    # parts that look the same as another are found as themselves, and the window says what is different
    for part in facts["alike"]:
        page.fill("#material-query", part)
        found = page.locator("#material-results .library-open")
        assert found.evaluate_all("l=>l.map(b=>b.dataset.id)") == [part]
        found.click()
        assert "기준점과 원래 시작 시점이 다릅니다" in page.inner_text("#sample-note") and page.locator("#sample-shapes .shape-pick").count() == 2
        shot(page, "cards-alike-"+part.split("/")[1].split("#")[0])
        page.click("#sample-cancel")
    for word, count in (("공용 재료", 64), ("분리 재료", 69), ("기본 재료", 30)):
        page.fill("#material-query", word)
        said = page.inner_text("#material-total")
        assert f"모양 {count}가지" in said, said
    page.fill("#material-query", "")
    page.select_option("#material-role", "smoke")
    assert page.locator('#material-results .library-open').first.get_attribute("data-card") == "smoke"
    page.select_option("#material-family", "ice")
    assert page.locator('#material-results [data-card="smoke"]').get_attribute("data-shape") == "part-smoke/서리 안개", "the shape that fits stands on the card"
    page.select_option("#material-role", "")
    page.select_option("#material-family", "")
    # another shape of the same material: seen alone, added as it is shown, and its card follows
    page.click('#material-results [data-card="orb"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.click('#sample-shapes [data-shape="part-body/얼음 결정"]')
    page.wait_for_function("()=>document.querySelector('#sample-title').textContent==='얼음 결정'&&document.querySelector('#sample-preview').dataset.frame")
    assert not doc(page)["cues"] and page.locator('#material-results [data-card="orb"]').get_attribute("data-shape") == "part-body/얼음 결정"
    shot(page, "cards-shapes")
    page.click("#sample-star")
    page.click("#sample-add")
    drawn(page)
    cue = doc(page)["cues"][0]
    assert cue["effect"] == "part-body" and [cue["options"][k] for k in ("style", "color", "edition")] == ["얼음 결정", "#239fff", "a-form"], cue
    assert page.locator("#inspector .edition-control option:checked").inner_text() == "다시 그린 그림 (기본)"
    # favourites and what was kept are in the same list
    page.click("#material-favorites")
    assert page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)") == ["part-body"] and "모양 3가지" in page.inner_text("#material-total")
    page.click("#material-favorites")
    page.click("#save-my-material")
    page.fill("#preset-name", "나의 결정")
    page.click("#preset-submit")
    page.wait_for_selector("#preset-dialog", state="hidden")
    page.fill("#material-query", "나의 결정")
    assert page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)") == ["mine:나의 결정"]
    page.fill("#material-query", "")
    page.select_option("#material-role", "body")
    assert page.locator('#material-results [data-id="mine:나의 결정"]').count() == 1
    page.select_option("#material-role", "smoke")
    assert page.locator('#material-results [data-id="mine:나의 결정"]').count() == 0
    page.select_option("#material-role", "")
    page.click("#open-my-materials")
    assert page.inner_text("#material-total") == "1개"
    page.click("#open-my-materials")
    assert page.inner_text("#material-total") == "577종 · 모양 1,989가지"
    page.context.close()
    print("한 목록: 카드 576장에 1,989모양, 중복 없음, 세 화면 폭에서 잘린 글자 없음, 옛 이름·ID, 역할·분류, 모양 고르기, 즐겨찾기, 내 재료", flush=True)


def shapes(browser, base, _):
    """The window of a material with hundreds of shapes: searched, narrowed, skipped through and gone back to, by mouse, by keyboard and while a Korean syllable is put together; a small one as before; and the shape that is picked is the one that is added or exchanged, in both workspaces."""
    glow = '#material-results [data-card="glow"]'
    picks = lambda: page.locator("#shape-list .shape-pick:visible").evaluate_all("l=>l.map(b=>b.dataset.shape)")
    count, chosen = lambda: page.inner_text("#shape-count"), lambda: page.get_attribute("#shape-list [aria-pressed=true]", "data-shape")
    focus = lambda: page.evaluate("(document.activeElement.dataset.shape??document.activeElement.id)||document.activeElement.dataset.card")
    top = lambda: page.evaluate("document.querySelector('#shape-list').scrollTop")
    state = lambda: page.evaluate("JSON.stringify([vfxEasy.document,vfxEasy.selectedId,vfxEasy.time,Object.entries(localStorage).sort()])")
    look = "document.querySelector('#sample-title').textContent+document.querySelector('#sample-description').textContent+document.querySelector('#sample-time').value+[...document.querySelectorAll('#sample-variants select')].map(s=>s.value)"

    def unchanged():
        now, was = (json.loads(x) for x in (state(), work))
        assert now == was, [(a, b) for a, b in zip(now[1:3]+now[3], was[1:3]+was[3]) if a != b]

    page = new_page(browser)
    start(page, base, "&material=ice/ice-lance%23spear")
    page.locator("#material-results .library-add").first.click()
    page.wait_for_function("k=>JSON.parse(localStorage.getItem(k))?.cues.length===1", arg=KEY)
    # What was added plays by itself. It is stopped on its way, so that the time to keep is not the one a scene begins with.
    page.wait_for_function("vfxEasy.playing&&vfxEasy.time>.2")
    page.click("#play")
    work = state()
    page.fill("#material-query", "번지는 빛")
    page.click(glow)
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    assert count() == "모양 335가지" and len(picks()) == 335 and focus() == "shape-query" and chosen() == "part-glow/빛무리"
    first = page.evaluate(look)

    # Name, effect, another word for it, without its space, English, ID and part of an ID. What is looked at stays, and so does the work.
    for text, want in (("회오리바람", ["nature/tornado#glow"]), ("토네이도", ["fire/fire-tornado#glow", "ice/blizzard-vortex#glow", "nature/tornado#glow"]),
                       ("화염기둥", ["fire/flame-pillar#lights-draw", "fire/flame-pillar#glow"]), ("Tornado 자연", ["nature/tornado#glow"]),
                       ("nature/tornado#glow", ["nature/tornado#glow"]), ("별빛 광선", ["part-glow/별빛 광선"])):
        page.fill("#shape-query", text)
        assert sorted(picks()) == sorted(want), (text, picks())
        assert count() == f"찾은 모양 {len(want)}가지 · 전체 335가지" and chosen() == "part-glow/빛무리" and page.evaluate(look) == first
        assert "「빛무리」 그대로" in page.inner_text("#shape-note")
    # The word of the card alone does not bring all of them.
    page.fill("#shape-query", "빛")
    assert 3 < len(picks()) < 40
    page.fill("#shape-query", "번지는 빛")
    assert len(picks()) == 335
    # One kind, with the search and without it, and what is said when there is nothing.
    page.fill("#shape-query", "토네이도")
    page.select_option("#shape-family", "ice")
    assert picks() == ["ice/blizzard-vortex#glow"]
    page.fill("#shape-query", "불 회오리")
    assert not picks() and "「번지는 빛 · 얼음」 안에는 「불 회오리」에 맞는 모양이 없습니다" in page.inner_text("#shape-empty")
    shot(page, "shapes-none")
    page.click("#shape-empty button >> text=모든 분류에서 보기 · 1가지")
    assert picks() == ["fire/fire-tornado#glow"] and page.input_value("#shape-query") == "불 회오리" and focus() == "shape-query"
    page.fill("#shape-query", "없는 이름")
    page.click("#shape-empty button >> text=검색 지우고 335가지 모두 보기")
    assert len(picks()) == 335 and count() == "모양 335가지" and page.is_hidden("#shape-reset") and page.evaluate(look) == first
    page.select_option("#shape-family", "ice")
    assert len(picks()) == 17 and page.locator("#shape-list h4:visible").all_inner_texts()[0].startswith("얼음")
    page.click("#shape-reset")
    assert len(picks()) == 335 and page.input_value("#shape-family") == ""
    # From kind to kind.
    for name in ("불", "물", "얼음"):
        page.evaluate("()=>{const l=document.querySelector('#shape-list'),t=l.getBoundingClientRect().top;[...l.querySelectorAll('h4')].filter(h=>h.checkVisibility()&&h.getBoundingClientRect().top<=t+2).at(-1).querySelector('button').click();}")
        page.evaluate(FRAMES)
        said = page.evaluate("()=>{const l=document.querySelector('#shape-list'),t=l.getBoundingClientRect().top;return [...l.querySelectorAll('h4')].filter(h=>h.getBoundingClientRect().top<=t+2).at(-1).firstChild.data;}")
        assert said == name, (said, name)
    # A search begins at its first result, and without it the list is where it was.
    was = top()
    page.fill("#shape-query", "빛")
    assert was > 500 and top() == 0
    page.fill("#shape-query", "")
    assert abs(top()-was) <= 1

    # By keyboard: the search, the list as one stop, its rows, its kinds, and back.
    page.keyboard.type("spawn/")
    row = picks()
    page.keyboard.press("ArrowDown")
    assert focus() == row[0]
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowLeft")
    assert focus() == row[1] and chosen() == "part-glow/빛무리"
    page.keyboard.press("ArrowDown")
    assert focus() == row[7]
    page.keyboard.press("End")
    assert focus() == row[-1] and page.evaluate("()=>{const a=document.activeElement.getBoundingClientRect(),l=document.querySelector('#shape-list').getBoundingClientRect();return a.top>=l.top&&a.bottom<=l.bottom+1;}")
    page.keyboard.press("Home")
    page.keyboard.press("Enter")
    assert chosen() == focus() == row[0] and page.is_hidden("#shape-note")
    page.keyboard.press("Tab")
    assert focus() == "sample-cancel"
    page.keyboard.press("Shift+Tab")
    assert focus() == row[0]
    page.keyboard.press("ArrowUp")
    assert focus() == "shape-query"
    # A name in full is that one, though 「빙결」 is in the names of others that come before it.
    page.fill("#shape-query", "빙결")
    page.keyboard.press("Enter")
    assert len(picks()) > 1 and picks()[0] != chosen() and page.inner_text("#shape-list [aria-pressed=true] strong") == "빙결"
    page.fill("#shape-query", "nature/tornado#glow")
    page.keyboard.press("Enter")
    assert chosen() == "nature/tornado#glow" and focus() == "shape-query" and "회오리바람" in page.inner_text("#sample-description")
    unchanged()

    # A syllable on its way to another one: 「톤」 becomes 「토네」 and 「번ㄱ」 becomes 「번개」. Its Enter belongs to it, and a word that is none is said to be none.
    keys = page.context.new_cdp_session(page)
    compose = lambda text: keys.send("Input.imeSetComposition", {"text": text, "selectionStart": len(text), "selectionEnd": len(text)})
    tornado = ["fire/fire-tornado#glow", "ice/blizzard-vortex#glow", "nature/tornado#glow"]

    def typing(field, found):
        """「토네이도」 key by key, the way the keyboard of Windows sends it. Something is found all the way."""
        page.fill(field, "")
        for syllable in (("ㅌ", "토", "톤"), ("네", "넹"), ("이", "읻"), ("도",)):
            kept = page.input_value(field)
            for text in syllable:
                if text in ("톤", "넹", "읻"):
                    compose(text)
                    assert page.input_value(field) == kept+text and found(), text
                    text = {"톤": "토", "넹": "네", "읻": "이"}[text]
                compose(text)
                assert found(), kept+text
            page.keyboard.insert_text(syllable[0] if len(syllable) < 3 else "토")
        assert page.input_value(field) == "토네이도"

    typing("#shape-query", picks)
    assert sorted(picks()) == tornado
    page.fill("#shape-query", "")
    page.keyboard.insert_text("번")
    compose("ㄱ")
    lightning = picks()
    assert page.input_value("#shape-query") == "번ㄱ" and lightning and all("lightning" in i or "storm" in i for i in lightning), lightning
    page.evaluate("document.querySelector('#shape-query').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true,cancelable:true}))")
    assert chosen() == "nature/tornado#glow"
    compose("개")
    assert picks() == lightning
    compose("쨍")
    assert page.input_value("#shape-query") == "번쨍" and not picks() and "「번쨍」" in page.inner_text("#shape-empty")
    compose("ㄱ")
    assert picks() == lightning
    page.keyboard.insert_text("ㄱ")
    assert page.input_value("#shape-query") == "번ㄱ" and not picks(), "a letter that stays one is no name"

    # Left and opened again it goes on where it was: the search, the kind, the place in the list and the shape.
    page.fill("#shape-query", "발광")
    page.locator("#shape-list").evaluate("l=>{l.scrollTop=1500;}")
    page.locator('#shape-list [data-shape="arcane/portal#glow"]').click()
    page.wait_for_function("()=>!document.querySelector('#sample-preview').hidden")
    was = top()
    for leave in (lambda: page.click("#sample-cancel"), lambda: page.evaluate("document.querySelector('#sample-dialog').close()")):
        leave()
        page.wait_for_function("document.activeElement.dataset.card==='glow'")
        assert page.get_attribute(glow, "data-shape") == "arcane/portal#glow"
        page.keyboard.press("Enter")
        assert (page.input_value("#shape-query"), chosen(), focus()) == ("발광", "arcane/portal#glow", "shape-query") and abs(top()-was) <= 1, (top(), was)
    # The first Escape is for the search, as in every search field, and the next one for the window.
    page.keyboard.press("Escape")
    assert page.input_value("#shape-query") == "" and page.evaluate("document.querySelector('#sample-dialog').open")
    page.keyboard.press("Escape")
    page.wait_for_selector("#sample-dialog", state="hidden")
    unchanged()
    page.focus("#material-query")
    typing("#material-query", lambda: page.locator("#material-results .library-open").count())
    # From another search of the library it begins anew, with what that one had found on top. A name typed in full is that one.
    page.fill("#material-query", "번개 빛")
    page.click(glow)
    assert page.inner_text("#shape-list h4").startswith("목록에서 찾은 모양") and sorted(picks()[:len(lightning)]) == sorted(lightning) and page.input_value("#shape-query") == "" and "lightning" in chosen() and len(picks()) == 335
    shot(page, "shapes-narrowed")
    page.fill("#shape-query", "비")
    page.click("#sample-cancel")
    page.fill("#material-query", "holy/heal#glow")
    page.click("#material-results .library-open")
    assert chosen() == "holy/heal#glow" and page.input_value("#shape-query") == "" and picks()[0] == "holy/heal#glow"
    # What this material has not may be in another one.
    page.fill("#shape-query", "해머")
    page.fill("#shape-query", "흙 알갱이")
    page.click("#shape-empty button >> text=다른 재료에서 찾기")
    page.wait_for_selector("#sample-dialog", state="hidden")
    assert page.input_value("#material-query") == "흙 알갱이" and focus() == "material-query" and page.locator('#material-results [data-card="stone"]').count() == 1
    unchanged()

    # A star draws the list again and leaves it, the window and the focus where they are.
    page.fill("#material-query", "")
    page.locator(glow).scroll_into_view_if_needed()
    there = page.evaluate("document.querySelector('#material-results').scrollTop")
    page.click(glow)
    page.fill("#shape-query", "토네이도")
    page.click('#shape-list [data-shape="nature/tornado#glow"]')
    page.click("#sample-star")
    assert len(picks()) == 3 and page.evaluate("document.querySelector('#material-results').scrollTop") == there > 0
    page.click("#sample-cancel")
    page.wait_for_function("document.activeElement.dataset.card==='glow'")

    # The one that is picked is the one that comes: beside what is there, and in the place of it.
    before = doc(page)
    page.click(glow)
    page.click("#sample-add")
    page.wait_for_function("vfxEasy.document.cues.length===2")
    after = doc(page)
    part = "async id=>{const {partEffectId}=await import('/src/effects/material-parts/stage.js'),{getMaterial}=await import('/src/effects/material-parts/catalog.js'),{createDefaultCue}=await import('/src/core/guided-authoring.js');const c=createDefaultCue(partEffectId(getMaterial(id)));return [c.effect,c.options.seed,c.placement.pivotX,c.placement.pivotY];}"
    at = lambda cue: [cue["effect"], cue["options"]["seed"], cue["placement"]["pivotX"], cue["placement"]["pivotY"]]
    assert after["cues"][0] == before["cues"][0] and at(after["cues"][1]) == page.evaluate(part, "nature/tornado#glow"), after["cues"][1]
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "번지는 빛")
    page.click(glow)
    page.fill("#shape-query", "모닥불")
    assert page.is_hidden("#sample-add") and doc(page) == after
    page.keyboard.press("Enter")
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues[1].effect!==id", arg=after["cues"][1]["effect"])
    now = doc(page)
    assert len(now["cues"]) == 2 and now["cues"][1]["id"] == after["cues"][1]["id"] and now["cues"][1]["delay"] == after["cues"][1]["delay"] and at(now["cues"][1])[:2] == page.evaluate(part, "fire/campfire#glow")[:2]
    page.click("#undo")
    page.click("#undo")
    assert doc(page) == before

    # A few shapes are all there to see, without anything to search with, and the arrows go through them too.
    page.fill("#material-query", "구체와 결정")
    page.click('#material-results [data-card="orb"]')
    assert page.is_hidden("#shape-tools") and count() == "모양 9가지" and len(picks()) == 9 and page.locator("#shape-list .shape-next").count() == 0
    page.focus('#shape-list [data-shape="part-body/에너지 구체"]')
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Enter")
    assert page.inner_text("#sample-title") == "얼음 결정"
    page.click("#sample-cancel")

    # Nothing is cut, and the tools and the buttons are in the window, on every size of a PC.
    page.fill("#material-query", "번지는 빛")
    for width, height in ((1280, 720), (1366, 768), (1920, 1080), (2560, 1440)):
        page.set_viewport_size({"width": width, "height": height})
        page.click(glow)
        for text in ("", "토네이도", "아주 긴 이름을 적어도 잘리지 않고 다음 줄로 이어지는 검색어"):
            page.fill("#shape-query", text)
            assert not page.evaluate(CUT), (width, text, page.evaluate(CUT))
            assert page.evaluate("()=>{const d=document.querySelector('#sample-dialog');return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth+1&&document.querySelector('#sample-add').getBoundingClientRect().bottom<=innerHeight;}"), (width, height, text)
        shot(page, f"shapes-{width}")
        page.fill("#shape-query", "")
        page.click("#sample-cancel")
    page.context.close()

    # The window that adds to a stage of a skill has the same list.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "번지는 빛")
    page.click(glow)
    page.fill("#shape-query", "토네이도")
    assert len(picks()) == 3 and doc(page) == before
    page.keyboard.press("Enter")
    shot(page, "shapes-skill")
    page.click("#sample-cancel")
    page.click(glow)
    assert page.input_value("#shape-query") == "토네이도" and chosen() == "fire/fire-tornado#glow" and doc(page) == before
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"] and after["cues"][-1]["trigger"] == "contact" and at(after["cues"][-1]) == page.evaluate(part, "fire/fire-tornado#glow")
    page.context.close()
    print("모양 검색: 335가지에서 이름·별칭·ID·분류, 결과 없음과 초기화, 분류 건너뛰기, 키보드, 한글 조합, 재진입, 추가와 교체, 작은 카드, PC 네 크기, 스킬 제작", flush=True)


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
    old = Path(__file__).parent.parent/"docs/examples/shared-materials/chest-stars.guided.json"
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


def alike(browser, base, _):
    """Parts with the same picture, opened by their ID and by their name: each one stands where it always did, kept, opened again and in a file."""
    page = new_page(browser)
    for id, name, effect, pivot, box in (
        ("moves/earth-stomp#paint", "대지 강타 면 채색", "extracted-earth-stomp-paint", [-95, 57], [480, 277, 32, 4]),
        ("nature/earth-spike#paint", "대지 가시 면 채색", "extracted-earth-spike-paint", [0, 57], [368, 277, 32, 4]),
        ("lightning/charge-up#sprite", "전기 충전 픽셀 도안", "extracted-charge-up-sprite", [-12, 56], [376, 242, 18, 38]),
        ("lightning/thunderclap#sprite", "천둥 파동 픽셀 도안", "extracted-thunderclap-sprite", [0, 46], [376, 242, 18, 38]),
    ):
        look = """async()=>{if(vfxEasy.playing)document.querySelector('#play').click();const s=document.querySelector('#seek');s.value=.035;s.dispatchEvent(new Event('input'));"""+DRAWN+"""
          const b=vfxEasy.stats.bounds;return [b.x,b.y,b.width,b.height];}"""
        for by in ("link", "name"):
            if page.url.startswith("http"):
                page.evaluate("k=>localStorage.removeItem(k)", KEY)
            start(page, base, "&material="+id.replace("#", "%23") if by == "link" else "&browse=materials")
            if by == "name":
                page.fill("#material-query", name)
            page.click(f'#material-results .library-open[data-id="{id}"]')
            page.click("#sample-add")
            drawn(page)
            cue = doc(page)["cues"][0]
            assert [cue["effect"], cue["placement"]["pivotX"], cue["placement"]["pivotY"]] == [effect, *pivot], (id, by, cue)
            assert page.evaluate(look) == box, (id, by, page.evaluate(look))
        work = doc(page)
        page.wait_for_function("k=>JSON.parse(localStorage.getItem(k))?.cues.length===1", arg=KEY)
        start(page, base)
        drawn(page)
        assert doc(page) == work and page.evaluate(look) == box, id
    page.context.close()
    print("그림이 같은 두 쌍: 옛 링크와 이름으로 열면 각자의 기준점과 자리, 다시 열어도 그대로", flush=True)


def favorites(browser, base, folder):
    """Favourites in two editors and the materials page of now, while older pages write their one list the way they did; then a backup that is restored at home and an older editor that writes before a newer one is opened."""
    old_key = "pixel-vfx-studio.material-library.v1.favorites"
    bolt, spear, nuke, tongue = "lightning/lightning-strike#bolt", "ice/ice-lance#spear", "explosions/nuke#glow", "fire/campfire#flame-tongue"

    def before(context, name):
        """A page of an earlier version, which is only known by its address. It has nothing on it."""
        p = tab(context)
        p.route("**/pages/"+name, lambda r: r.fulfill(content_type="text/html", body="<!doctype html><title>before</title>"))
        p.goto(base+"/pages/"+name)
        return p

    # The editor of before reads its list, leaves out what it does not know and writes it whole; its materials page writes what it remembers.
    write = """async([key,id,mine])=>{const {getMaterial}=await import('/src/effects/material-parts/catalog.js'),s=new Set((mine??JSON.parse(localStorage.getItem(key)??'[]')).filter(getMaterial));
      if(!s.delete(id))s.add(id);localStorage.setItem(key,JSON.stringify([...s]));return [...s];}"""
    context = new_page(browser).context
    old, old_page = before(context, "easy.html"), before(context, "materials.html")

    def press(id):
        return id in old.evaluate(write, [old_key, id, None])

    def press_page(id, remembered):
        old_page.evaluate(write, [old_key, id, remembered])

    assert press(bolt) and press(tongue)
    a, b, page = tab(context), tab(context), tab(context)
    for p in (a, b):
        start(p, base, "&browse=materials")
    page.goto(base+"/pages/materials.html")

    def star(p, id):
        p.bring_to_front()
        if p is page:
            p.fill("#search", id)
            return p.click(f'#grid [data-id="{id}"] .favorite')
        p.fill("#material-query", id)
        p.locator("#material-results .library-open").first.click()
        p.click("#sample-star")
        p.click("#sample-cancel")
        p.fill("#material-query", "")

    def seen(p, *ids):
        p.bring_to_front()
        p.click("#material-favorites")
        p.wait_for_function("want=>JSON.stringify([...new Set([...document.querySelectorAll('#material-results .library-open')].map(b=>b.dataset.id))].sort())===JSON.stringify(want)", arg=sorted(ids))
        p.click("#material-favorites")

    def same(*ids):
        for p in (a, b):
            seen(p, *ids)
        assert page.inner_text("#favCount") == str(sum("#" in i for i in ids))

    star(a, "part-body")
    star(b, "kit-earth-crumb")
    star(page, nuke)
    same(bolt, tongue, nuke, "part-body", "kit-earth-crumb")
    # A materials page that was opened before there was any star writes only its own: what it leaves out was not taken away.
    press_page(bolt, [])
    same(bolt, tongue, nuke, "part-body", "kit-earth-crumb")
    assert press(spear)
    same(bolt, tongue, nuke, spear, "part-body", "kit-earth-crumb")
    # Taken away in a newer tab, and in an older editor, where one press changes one star.
    star(a, bolt)
    star(b, "kit-earth-crumb")
    assert not press(spear)
    same(tongue, nuke, "part-body")
    # A materials page that still remembers them does not bring them back, whichever star it is that was pressed there.
    press_page(nuke, [bolt, spear, tongue])
    press_page(tongue, [bolt, spear, tongue])
    same(tongue, nuke, "part-body")
    star(b, tongue)
    star(a, spear)
    same(nuke, spear, "part-body")
    for p in (a, b):
        p.reload()
        p.wait_for_function("window.vfxEasy")
    same(nuke, spear, "part-body")
    shot(a, "favorites")

    home = tab(context)
    home.goto(base+"/index.html")
    home.click("#project-panel summary")
    home.wait_for_selector('#project-panel[data-ready="yes"]')
    home.fill("#project-name", "별표")
    with home.expect_download() as saved:
        home.click("#project-save")
    file = Path(folder)/"favorites.studio.json"
    saved.value.save_as(file)
    star(a, nuke)
    star(b, "kit-earth-crumb")
    same(spear, "part-body", "kit-earth-crumb")
    for p in (a, b, page):
        p.close()
    home.set_input_files("#project-file", file)
    with home.expect_download():
        home.click("#project-backup")
    home.click("#project-restore")
    home.wait_for_function("document.querySelector('#project-status').textContent.includes('복원 완료')")
    home.close()
    assert press(bolt) and not press(bolt) and press(tongue)
    a = tab(context)
    start(a, base, "&browse=materials")
    # No newer page was open when the bolt was pressed twice, and the tongue is one that a newer tab had taken away.
    seen(a, nuke, spear, "part-body")
    star(a, tongue)
    star(a, spear)
    a.reload()
    a.wait_for_function("window.vfxEasy")
    seen(a, nuke, tongue, "part-body")
    context.close()
    print("즐겨찾기: 새 탭 셋과 이전 판의 편집기·자료실이 번갈아 저장해도 추가는 남고 끈 것은 돌아오지 않음, 새로고침, 홈 복원 뒤 이전 편집기가 먼저 저장", flush=True)


def water(browser, base, folder):
    """The six materials of water: found by name, by ID and by the finished effects that have them in them, seen alone, added, set, put in the place of one another, kept, opened again, exported, and added to a skill."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    six = [("drop", "물방울", "water.burst", {"form": "thick", "tint": "acid"}, 1.2333, "산성 튐"), ("ring", "파문", "water.spread", {"form": "swell"}, .9, "폭풍"),
           ("crown", "물 왕관", "water.splash", {"form": "torn", "tint": "blood"}, 1.1, "출혈"), ("stem", "물기둥", "water.gush", {}, 2.2, "수면 파동"),
           ("foam", "포말 그물", "water.froth", {}, 1.4, "간헐천"), ("bubble", "맑은 거품", "water.climb", {"form": "slime", "tint": "venom"}, 3.1333, "중독")]
    for id, title, *_, origin in six:
        for typed in (title, "kit-water-"+id):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-water-"+id, (typed, ids()[:4])
        shot(page, "water-search-"+id)
        # by where it comes from: no finished effect has to be opened first
        page.fill("#material-query", origin)
        assert "kit-water-"+id in ids(), (origin, ids())
    shot(page, "water-origin")
    for n, (id, title, motion, chosen, length, _) in enumerate(six):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-water-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 20
            assert page.locator('#sample-variants [data-choice="form"]').count() == (id in ("drop", "ring", "crown", "bubble"))
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "water-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-water-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "water-scene")
    # Each setting is there where it does something, and changes the picture at a moment when it is about something.
    track = {c["effect"][10:]: c["id"] for c in doc(page)["cues"]}
    look = LOOK
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    keys = {"늘어짐": "tail", "떨어진 자리": "land", "방향": "turn", "어두운 테": "edge", "물의 굵기": "size", "퍼짐": "spread"}
    for id, at, fields in (("drop", .3, {"물의 굵기": 1.8, "퍼짐": 1.3, "늘어짐": 2, "방향": 35, "어두운 테": .7}), ("drop", .8, {"떨어진 자리": 2}), ("ring", .3, {"어두운 테": .5, "늘어짐": None, "떨어진 자리": None, "방향": None}),
                           ("crown", .3, {"방향": -30, "늘어짐": None}), ("stem", 1.3, {"떨어진 자리": 0, "방향": None}), ("foam", .3, {"퍼짐": .8, "떨어진 자리": None}), ("bubble", 1.5, {"물의 굵기": 1.7, "방향": None})):
        page.click(f'.seq-row[data-track="{track[id]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[id])
        for label, value in fields.items():
            if value is None:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0 and page.locator("#inspector .kit-material label", has_text=label).count() == 0, (id, label)
                continue
            before = page.evaluate(look, at)
            set_field(page, label, value)
            assert options(track[id])[keys[label]] == value, (label, options(track[id]))
            assert page.evaluate(look, at) != before, (id, label)
    page.click(f'.seq-row[data-track="{track["drop"]}"] .seq-name')
    page.select_option('#inspector [aria-label="물색"]', "venom")
    page.select_option('#inspector [aria-label="방울 모양"]', "bright")
    assert [options(track["drop"])[k] for k in ("tint", "form")] == ["venom", "bright"]
    page.evaluate(look, .3)
    shot(page, "water-inspector")
    # One water in the place of another keeps its colour, its direction, its rim, its place; the movement is the one it can do.
    before = doc(page)
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "물 왕관")
    page.click('#material-results [data-id="kit-water-crown"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-water-crown'", arg=track["drop"])
    kept, now = (next(c for c in d["cues"] if c["id"] == track["drop"]) for d in (before, doc(page)))
    assert [now["options"][k] for k in ("tint", "turn", "edge", "land")] == [kept["options"][k] for k in ("tint", "turn", "edge", "land")] and now["options"]["motion"] == "water.splash", now
    page.click("#undo")
    assert doc(page) == before
    page.fill("#document-name", "물 재료 여섯")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"water.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("튀김|산성 튐|물 구체|간헐천|폭포|분수|출혈|중독|웅덩이|splash/|geyser|waterfall|fountain|bleeding|poison|puddle", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        assert atlas["meta"]["size"] == dict(zip("wh", struct.unpack(">II", png[16:24]))) and len(atlas["frames"]) > 20 and len(png) > 1500, name
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    for again in (file, sheet):
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===6")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
    page.fill("#material-query", "물기둥")
    for n in range(16):
        page.click('#material-results [data-add="kit-water-stem"]')
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
    assert page.is_disabled("#layer-add")
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. One press more shows it.
    for id, title, *_ in six:
        start(page, base, "&material=kit-water-"+id)
        assert ids() == ["kit-water-"+id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="kit-water-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "water-link-"+id)
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "간헐천")
    assert "kit-water-foam" in ids()
    page.fill("#material-query", "물 왕관")
    shot(page, "water-skill-list")
    page.click('#material-results [data-id="kit-water-crown"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="tint"]', "acid")
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    shot(page, "water-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == ("kit-water-crown", "water.splash", "acid", "contact", 1.1), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("물 재료 6종: 이름·ID·출처로 두 창에서 검색, 단독 미리보기, 추가, 모양·물색·굵기·늘어짐·떨어진 자리·방향·테, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트, 16층, 바로 가기 링크", flush=True)


def volt(browser, base, folder):
    """The three materials of electricity, all on the card of the discharges: found by name, by ID and by the finished effects that have them in them, seen alone, added, set, put in the place of one another, kept, opened again, exported, and added to a skill."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    three = [("bolt", "번개 줄기", "volt.strike", {"form": "glow", "tint": "plasma"}, .9, "상승 전류"), ("arc", "잔전류", "volt.run", {"form": "wire", "tint": "green"}, .4666, "연쇄 번개"),
             ("wrap", "감싸는 전류", "volt.climb", {"form": "core", "tint": "red"}, 2, "플라스마탄")]
    for id, title, *_, origin in three:
        for typed in (title, "kit-volt-"+id):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-volt-"+id, (typed, ids()[:4])
        shot(page, "volt-search-"+id)
        # by where it comes from. The card may show the discharge of that effect itself: the material is one of the shapes in its window.
        page.fill("#material-query", origin)
        page.click('#material-results [data-card="crackle"]')
        page.click(f'#sample-dialog [data-shape="kit-volt-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title, (origin, page.inner_text("#sample-title"))
        page.keyboard.press("Escape")
    shot(page, "volt-origin")
    for n, (id, title, motion, chosen, length, _) in enumerate(three):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-volt-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 20
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "volt-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-volt-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "volt-scene")
    # Each setting is there where it does something, and changes the picture at a moment when it is about something.
    track = {c["effect"][9:]: c["id"] for c in doc(page)["cues"]}
    look = LOOK
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    keys = {"닿은 자리": "land", "방향": "turn", "어두운 테": "edge", "전류의 굵기": "size", "퍼짐": "spread"}
    def choose(id):
        page.click(f'.seq-row[data-track="{track[id]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[id])
    for id, motion, at, fields in (("bolt", None, .15, {"전류의 굵기": 1.6, "퍼짐": .7, "닿은 자리": 0, "어두운 테": .7, "방향": None}), ("arc", None, .12, {"닿은 자리": 2, "방향": None}),
                                   ("arc", "volt.link", .05, {"방향": 60, "퍼짐": .6, "어두운 테": .5}), ("wrap", None, .5, {"퍼짐": 1.3, "닿은 자리": None, "방향": None})):
        choose(id)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
            assert doc(page)["cues"][1]["duration"] == 2 and options(track[id])["motion"] == motion
        for label, value in fields.items():
            if value is None:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0 and page.locator("#inspector .kit-material label", has_text=label).count() == 0, (id, label)
                continue
            before = page.evaluate(look, at)
            set_field(page, label, value)
            assert options(track[id])[keys[label]] == value, (label, options(track[id]))
            assert page.evaluate(look, at) != before, (id, label)
    page.select_option('#inspector [aria-label="전류색"]', "green")
    page.select_option('#inspector [aria-label="전류 모양"]', "glow")
    assert [options(track["wrap"])[k] for k in ("tint", "form")] == ["green", "glow"]
    choose("arc")
    page.evaluate(look, .05)
    shot(page, "volt-inspector")
    # One current in the place of another keeps its colour, its form, its direction, its rim and its movement.
    before = doc(page)
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "번개 줄기")
    page.click('#material-results [data-id="kit-volt-bolt"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-volt-bolt'", arg=track["arc"])
    kept, now = (next(c for c in d["cues"] if c["id"] == track["arc"]) for d in (before, doc(page)))
    assert [now["options"][k] for k in ("tint", "turn", "edge", "land", "motion")] == [kept["options"][k] for k in ("tint", "turn", "edge", "land", "motion")] and now["duration"] == 2, now
    page.click("#undo")
    assert doc(page) == before
    page.fill("#document-name", "전류 셋")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"volt.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("낙뢰|번개 소환|연쇄 번개|감전|플라스마탄|플라스마 볼|코일|천둥|전자기|lightning|thunder|tesla|electrified|plasma-|emp-", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        assert atlas["meta"]["size"] == dict(zip("wh", struct.unpack(">II", png[16:24]))) and len(atlas["frames"]) > 20 and len(png) > 1500, name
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
    page.fill("#material-query", "감싸는 전류")
    for n in range(16):
        page.click('#material-results [data-add="kit-volt-wrap"]')
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
    assert page.is_disabled("#layer-add")
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. One press more shows it.
    for id, title, *_ in three:
        start(page, base, "&material=kit-volt-"+id)
        assert ids() == ["kit-volt-"+id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="kit-volt-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "volt-link-"+id)
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "플라스마탄")
    assert page.locator('#material-results [data-card="crackle"]').count() == 1, ids()
    page.fill("#material-query", "번개 줄기")
    shot(page, "volt-skill-list")
    page.click('#material-results [data-id="kit-volt-bolt"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="tint"]', "red")
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    shot(page, "volt-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == ("kit-volt-bolt", "volt.strike", "red", "contact", .9), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("전기 재료 3종: 이름·ID·출처로 두 창에서 검색, 단독 미리보기, 추가, 모양·전류색·굵기·닿은 자리·방향·테, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트, 16층, 바로 가기 링크", flush=True)


def ice(browser, base, folder):
    """The six materials of ice, on four cards: found by name, by ID and by the finished effects that have them in them, seen alone, added, set, put in the place of one another, starred, kept, opened again, exported, and added to a skill."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    six = [("shard", "얼음 조각", "ice.crumble", {"form": "chunk", "tint": "deep"}, 2.1, "고드름 낙하", "shards"), ("splinter", "얼음 부스러기", "ice.shatter", {"form": "kite", "tint": "glass"}, 2.1666, "냉기 숨결", "shards"),
           ("spike", "솟는 얼음", "ice.ringed", {"form": "blade", "tint": "ice"}, 1.9, "얼음 창 던지기", "spikes"), ("flake", "눈결정", "ice.snowing", {"form": "thin", "tint": "jade"}, 4, "눈송이 폭발", "snow"),
           ("crack", "얼음 금", "ice.split", {"form": "deep", "tint": "dusk"}, 1.0666, "얼음 파열", "frost"), ("frost", "바닥 서리", "ice.path", {"form": "sheet", "tint": "jade"}, 1.8, "눈보라 소용돌이", "frost")]
    for id, title, *_, origin, card in six:
        for typed in (title, "kit-ice-"+id):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-ice-"+id, (typed, ids()[:4])
        shot(page, "ice-search-"+id)
        # by where it comes from. The card may show the piece of that effect itself: the material is one of the shapes in its window.
        page.fill("#material-query", origin)
        page.click(f'#material-results [data-card="{card}"]')
        if page.inner_text("#sample-title") != title:
            page.click(f'#sample-dialog [data-shape="kit-ice-{id}"]')
        page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
        page.keyboard.press("Escape")
    shot(page, "ice-origin")
    for n, (id, title, motion, chosen, length, *_) in enumerate(six):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-ice-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 20
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "ice-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-ice-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "ice-scene")
    # Each setting is there where it does something, and changes the picture at a moment when it is about something.
    track = {c["effect"][8:]: c["id"] for c in doc(page)["cues"]}
    look = LOOK
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    keys = {"바닥에 닿음": "land", "방향": "turn", "어두운 테": "edge", "얼음 크기": "size", "퍼짐": "spread"}
    def choose(id):
        page.click(f'.seq-row[data-track="{track[id]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[id])
    for id, motion, at, fields in (("shard", None, .9, {"얼음 크기": 1.4, "바닥에 닿음": 0, "어두운 테": .7, "방향": None}), ("splinter", "ice.spray", .3, {"방향": -60, "퍼짐": .7, "바닥에 닿음": None}),
                                   ("spike", None, .4, {"바닥에 닿음": 2, "퍼짐": 1.4, "방향": None}), ("spike", "ice.march", .6, {"방향": 180}), ("flake", None, .5, {"얼음 크기": 1.5, "방향": None}),
                                   ("crack", None, .3, {"퍼짐": .7, "바닥에 닿음": None}), ("frost", None, .4, {"방향": 180, "어두운 테": .6, "바닥에 닿음": None})):
        choose(id)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
            assert options(track[id])["motion"] == motion
        for label, value in fields.items():
            if value is None:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0 and page.locator("#inspector .kit-material label", has_text=label).count() == 0, (id, label)
                continue
            before = page.evaluate(look, at)
            set_field(page, label, value)
            assert options(track[id])[keys[label]] == value, (label, options(track[id]))
            assert page.evaluate(look, at) != before, (id, label)
    page.select_option('#inspector [aria-label="얼음색"]', "ice")
    page.select_option('#inspector [aria-label="서리 모양"]', "rime")
    assert [options(track["frost"])[k] for k in ("tint", "form")] == ["ice", "rime"]
    choose("splinter")
    page.evaluate(look, .3)
    shot(page, "ice-inspector")
    # One ice in the place of another keeps its colour, its direction, its rim and its movement as far as the other has them.
    before = doc(page)
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "얼음 조각")
    page.click('#material-results [data-id="kit-ice-shard"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-ice-shard'", arg=track["splinter"])
    kept, now = (next(c for c in d["cues"] if c["id"] == track["splinter"]) for d in (before, doc(page)))
    assert [now["options"][k] for k in ("tint", "turn", "edge", "spread", "motion")] == [kept["options"][k] for k in ("tint", "turn", "edge", "spread", "motion")] and now["duration"] == kept["duration"], now
    page.click("#undo")
    assert doc(page) == before
    page.fill("#document-name", "얼음 여섯")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"ice.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("고드름|눈송이|던지기|한기|빙결|얼음 파열|얼음 가시|서리 파동|냉기 숨결|소용돌이|icicle-fall|snowflake-burst|ice-lance|frozen|ice.freeze|ice-shatter|ice-spikes|frost-nova|blizzard|shatter-death", re.I)  # the note on seeds that every export has names the breath
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        assert atlas["meta"]["size"] == dict(zip("wh", struct.unpack(">II", png[16:24]))) and len(atlas["frames"]) > 20 and len(png) > 1500, name
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    for again in (file, sheet):
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===6")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
    page.fill("#material-query", "바닥 서리")
    for n in range(16):
        page.click('#material-results [data-add="kit-ice-frost"]')
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
    assert page.is_disabled("#layer-add")
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star for one of them, and one that was given to the blade of the ice spikes when that was a card of its own: both are there after a refresh, on one card.
    page.evaluate("localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(['ice/ice-spikes#blade']))")
    start(page, base)
    page.fill("#material-query", "kit-ice-spike")
    page.click('#material-results [data-id="kit-ice-spike"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="spikes"]').count() == 1 and "모양 2가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. One press more shows it. A link to the blade of before shows that one.
    for id, title, *_ in six:
        start(page, base, "&material=kit-ice-"+id)
        assert ids() == ["kit-ice-"+id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="kit-ice-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "ice-link-"+id)
        page.keyboard.press("Escape")
    start(page, base, "&material=ice%2Fice-spikes%23blade")
    assert ids() == ["ice/ice-spikes#blade"], ids()
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "얼음 창 던지기")
    assert page.locator('#material-results [data-card="spikes"]').count() == 1, ids()
    for id, title, *_ in six:
        for typed in ("kit-ice-"+id, title):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-ice-"+id, (typed, ids()[:4])
    page.fill("#material-query", "솟는 얼음")
    shot(page, "ice-skill-list")
    page.click('#material-results [data-id="kit-ice-spike"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="motion"]', "ice.sprout")
    page.select_option('#sample-variants [data-choice="tint"]', "jade")
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    shot(page, "ice-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == ("kit-ice-spike", "ice.sprout", "jade", "contact", 1.6666), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("얼음 재료 6종: 이름·ID·출처로 두 창에서 검색, 단독 미리보기, 추가, 모양·얼음색·크기·바닥에 닿음·방향·테, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트, 16층, 새 별표와 전에 준 별표, 바로 가기 링크", flush=True)


def drift(browser, base, folder):
    """The four materials that drift, on three cards: found by name, by ID and by the finished effects that have them in them, seen alone, added, set, put in the place of one another, starred, kept, opened again, exported, and added to a skill."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    four = [("petal", "꽃잎", "drift.spiral", {"form": "long", "tint": "blossom"}, 2.4, "치유의 꽃", "leaves"), ("leaf", "나뭇잎", "drift.gust", {"form": "maple", "tint": "red"}, 2.0666, "회오리바람", "leaves"),
            ("feather", "깃털", "drift.toss", {"form": "quill", "tint": "raven"}, 4.5333, "부활", "feathers"), ("snow", "눈송이", "drift.gale", {"form": "star", "tint": "snow"}, 2.6666, "눈보라", "snow")]
    for id, title, *_, origin, card in four:
        for typed in (title, "kit-drift-"+id):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-drift-"+id, (typed, ids()[:4])
        shot(page, "drift-search-"+id)
        # by where it comes from. The card may show the piece of that effect itself: the material is one of the shapes in its window.
        page.fill("#material-query", origin)
        page.click(f'#material-results [data-card="{card}"]')
        if page.inner_text("#sample-title") != title:
            page.click(f'#sample-dialog [data-shape="kit-drift-{id}"]')
        page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
        page.keyboard.press("Escape")
    shot(page, "drift-origin")
    for n, (id, title, motion, chosen, length, *_) in enumerate(four):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-drift-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 20
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "drift-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-drift-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "drift-scene")
    # Each setting is there where it does something, and changes the picture at a moment when it is about something.
    track = {c["effect"][10:]: c["id"] for c in doc(page)["cues"]}
    look = LOOK
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    keys = {"바닥에 닿음": "land", "방향": "turn", "어두운 테": "edge", "조각 크기": "size", "퍼짐": "spread"}
    def choose(id):
        page.click(f'.seq-row[data-track="{track[id]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[id])
    for id, motion, at, fields in (("petal", None, .9, {"조각 크기": 1.4, "어두운 테": .7, "방향": None, "바닥에 닿음": None}), ("leaf", None, .8, {"방향": -60, "퍼짐": .7, "바닥에 닿음": None}),
                                   ("feather", None, 3.3, {"바닥에 닿음": 2, "퍼짐": 1.4, "방향": None}), ("snow", None, .5, {"방향": 180, "조각 크기": 1.5, "바닥에 닿음": None}), ("snow", "drift.fall", 4, {"바닥에 닿음": 0, "방향": None})):
        choose(id)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
            assert options(track[id])["motion"] == motion
        for label, value in fields.items():
            if value is None:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0 and page.locator("#inspector .kit-material label", has_text=label).count() == 0, (id, label)
                continue
            before = page.evaluate(look, at)
            set_field(page, label, value)
            assert options(track[id])[keys[label]] == value, (label, options(track[id]))
            assert page.evaluate(look, at) != before, (id, label)
    page.select_option('#inspector [aria-label="색"]', "shine")
    page.select_option('#inspector [aria-label="눈 모양"]', "clot")
    assert [options(track["snow"])[k] for k in ("tint", "form")] == ["shine", "clot"]
    choose("leaf")
    page.evaluate(look, .8)
    shot(page, "drift-inspector")
    # One of them in the place of another keeps the colour that was chosen, its direction, its rim and its movement as far as the other has them.
    before = doc(page)
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "꽃잎")
    page.click('#material-results [data-id="kit-drift-petal"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-drift-petal'", arg=track["leaf"])
    kept, now = (next(c for c in d["cues"] if c["id"] == track["leaf"]) for d in (before, doc(page)))
    assert [now["options"][k] for k in ("tint", "turn", "edge", "spread", "motion")] == [kept["options"][k] for k in ("tint", "turn", "edge", "spread", "motion")] and now["duration"] == kept["duration"], now
    page.click("#undo")
    assert doc(page) == before
    # A colour that nobody chose is not carried over: a leaf in the place of a petal is a leaf in its own colours.
    choose("petal")
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "나뭇잎")
    page.click('#material-results [data-id="kit-drift-leaf"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-drift-leaf'", arg=track["petal"])
    assert [options(track["petal"])[k] for k in ("tint", "motion", "edge")] == ["amber", "drift.spiral", .7], options(track["petal"])
    page.click("#undo")
    assert doc(page) == before
    page.fill("#document-name", "흩날리는 넷")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"drift.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("벚꽃비|낙엽|회오리|나뭇잎 폭풍|부활|깃털 폭발|눈보라|치유|소용돌이|cherry-blossoms|falling-leaves|tornado|leaf-storm|feather-burst|resurrection|blizzard|healing|weather|holy", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        assert atlas["meta"]["size"] == dict(zip("wh", struct.unpack(">II", png[16:24]))) and len(atlas["frames"]) > 20 and len(png) > 1500, name
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    for again in (file, sheet):
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===4")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
    page.fill("#material-query", "깃털")
    for n in range(16):
        page.click('#material-results [data-add="kit-drift-feather"]')
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
    assert page.is_disabled("#layer-add")
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star for one of them, and one that was given to the crystal of the snowflake burst before there was any other snow on its card: both are there after a refresh, on one card.
    page.evaluate("localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(['ice/snowflake-burst#snowflake']))")
    start(page, base)
    page.fill("#material-query", "kit-drift-snow")
    page.click('#material-results [data-id="kit-drift-snow"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="snow"]').count() == 1 and "모양 2가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. One press more shows it. A link to the crystal of before shows that one.
    for id, title, *_ in four:
        start(page, base, "&material=kit-drift-"+id)
        assert ids() == ["kit-drift-"+id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="kit-drift-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "drift-link-"+id)
        page.keyboard.press("Escape")
    start(page, base, "&material=ice%2Fsnowflake-burst%23snowflake")
    assert ids() == ["ice/snowflake-burst#snowflake"], ids()
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "나뭇잎 폭풍")
    assert page.locator('#material-results [data-card="leaves"]').count() == 1, ids()
    for id, title, *_ in four:
        for typed in ("kit-drift-"+id, title):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-drift-"+id, (typed, ids()[:4])
    page.fill("#material-query", "나뭇잎")
    shot(page, "drift-skill-list")
    page.click('#material-results [data-id="kit-drift-leaf"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="motion"]', "drift.burst")
    page.select_option('#sample-variants [data-choice="tint"]', "gold")
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    shot(page, "drift-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == ("kit-drift-leaf", "drift.burst", "gold", "contact", 2.6666), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("흩날리는 재료 4종: 이름·ID·출처로 두 창에서 검색, 단독 미리보기, 추가, 모양·색·크기·바닥에 닿음·방향·테, 고른 색과 고르지 않은 색의 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트, 16층, 새 별표와 전에 준 별표, 바로 가기 링크", flush=True)


def loot(browser, base, folder):
    """The coin, the stone and the heart, on three cards beside the same things of the originals: found by name, by ID, by other words and by the finished effects that have them in them, seen alone, added, set, put in the place of one another, starred, kept, opened again, exported, and added to a skill."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    three = [("coin", "동전", "loot.burst", {"form": "mark", "tint": "silver"}, 1.1666, "동전 회전", "coins"), ("gem", "보석", "loot.gather", {"form": "square", "tint": "emerald"}, 1.7333, "상자 열기", "gems"),
             ("heart", "하트", "loot.beat", {"form": "flat", "tint": "rose"}, 1.2, "매혹", "hearts")]
    for id, title, *_, origin, card in three:
        for typed in (title, "kit-loot-"+id):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-loot-"+id, (typed, ids()[:4])
        shot(page, "loot-search-"+id)
        # by where it comes from. The card may show the piece of that effect itself: the material is one of the shapes in its window.
        page.fill("#material-query", origin)
        page.click(f'#material-results [data-card="{card}"]')
        if page.inner_text("#sample-title") != title:
            page.click(f'#sample-dialog [data-shape="kit-loot-{id}"]')
        page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
        page.keyboard.press("Escape")
    for word, card in (("코인", "coins"), ("금화", "coins"), ("젬", "gems"), ("심장", "hearts")):
        page.fill("#material-query", word)
        assert page.locator(f'#material-results [data-card="{card}"]').count() == 1, word
    shot(page, "loot-origin")
    for n, (id, title, motion, chosen, length, *_) in enumerate(three):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-loot-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 20
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "loot-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-loot-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "loot-scene")
    # Each setting is there where it does something, and changes the picture at a moment when it is about something.
    track = {c["effect"][9:]: c["id"] for c in doc(page)["cues"]}
    look = LOOK
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    keys = {"바닥 반응": "land", "방향": "turn", "어두운 테": "edge", "크기": "size", "퍼짐": "spread"}
    def choose(id):
        page.click(f'.seq-row[data-track="{track[id]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[id])
    for id, motion, at, fields in (("coin", None, .4, {"크기": 1.4, "어두운 테": .7, "방향": None, "바닥 반응": None}), ("gem", None, .6, {"방향": -60, "퍼짐": .7, "바닥 반응": None}), ("heart", None, .15, {"크기": .8, "퍼짐": 1.6, "어두운 테": .5, "방향": None, "바닥 반응": None}),
                                   ("coin", "loot.spill", 1.1, {"바닥 반응": 2, "퍼짐": 1.2, "방향": None}), ("gem", "loot.spin", .5, {"바닥 반응": 0, "방향": None})):
        choose(id)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
            assert options(track[id])["motion"] == motion
        for label, value in fields.items():
            if value is None:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0 and page.locator("#inspector .kit-material label", has_text=label).count() == 0, (id, label)
                continue
            before = page.evaluate(look, at)
            set_field(page, label, value)
            assert options(track[id])[keys[label]] == value, (label, options(track[id]))
            assert page.evaluate(look, at) != before, (id, label)
    page.select_option('#inspector [aria-label="색"]', "sapphire")
    page.select_option('#inspector [aria-label="깎은 모양"]', "column")
    assert [options(track["gem"])[k] for k in ("tint", "form")] == ["sapphire", "column"]
    choose("coin")
    page.evaluate(look, 1.1)
    shot(page, "loot-inspector")
    # One of them in the place of another keeps the colour that was chosen, its floor, its rim and its movement as far as the other has them.
    before = doc(page)
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "보석")
    page.click('#material-results [data-id="kit-loot-gem"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-loot-gem'", arg=track["coin"])
    kept, now = (next(c for c in d["cues"] if c["id"] == track["coin"]) for d in (before, doc(page)))
    assert [now["options"][k] for k in ("tint", "land", "edge", "spread", "motion")] == [kept["options"][k] for k in ("tint", "land", "edge", "spread", "motion")] and now["options"]["form"] == "round" and now["duration"] == kept["duration"], now
    page.click("#undo")
    assert doc(page) == before
    # A colour that nobody chose is not carried over, and a coin does not beat: in the place of a heart it is gold and does what a coin does first.
    choose("heart")
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "동전")
    page.click('#material-results [data-id="kit-loot-coin"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-loot-coin'", arg=track["heart"])
    assert [options(track["heart"])[k] for k in ("tint", "motion", "form", "edge")] == ["gold", "loot.spill", "star", .5], options(track["heart"])
    page.click("#undo")
    assert doc(page) == before
    page.fill("#document-name", "줍는 셋")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"loot.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("동전 회전|동전 드롭|보석 회전|상자 열기|결정 조각|회복 하트|매혹|하트 감소|체력 감소|치유|coin-spin|coin-drop|gem-spin|crystal-shard|chest|heart-pickup|charmed|heart-lost|health-bar|heal|pickups|holy", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        assert atlas["meta"]["size"] == dict(zip("wh", struct.unpack(">II", png[16:24]))) and len(atlas["frames"]) > 20 and len(png) > 1500, name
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
    page.fill("#material-query", "하트")
    for n in range(16):
        page.click('#material-results [data-add="kit-loot-heart"]')
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
    assert page.is_disabled("#layer-add")
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars that were given to a heart and to a coin of the originals when each had a card to itself, and one for the new heart: all are there after a refresh, the hearts on one card.
    page.evaluate("localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(['holy/heal#heart','ui/coin-collect#coin']))")
    start(page, base)
    page.fill("#material-query", "kit-loot-heart")
    page.click('#material-results [data-id="kit-loot-heart"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="hearts"]').count() == 1 and page.locator('#material-results [data-card="coins"]').count() == 1 and "모양 3가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. One press more shows it. A link to a piece of before shows that one.
    for id, title, *_ in three:
        start(page, base, "&material=kit-loot-"+id)
        assert ids() == ["kit-loot-"+id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="kit-loot-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "loot-link-"+id)
        page.keyboard.press("Escape")
    for old in ("holy/heal#heart", "pickups/gem-spin#pixels", "ui/coin-collect#coin"):
        start(page, base, "&material="+old.replace("/", "%2F").replace("#", "%23"))
        assert ids() == [old], ids()
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "하트 감소")
    assert page.locator('#material-results [data-card="hearts"]').count() == 1, ids()
    for id, title, *_ in three:
        for typed in ("kit-loot-"+id, title):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-loot-"+id, (typed, ids()[:4])
    page.fill("#material-query", "동전")
    shot(page, "loot-skill-list")
    page.click('#material-results [data-id="kit-loot-coin"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="motion"]', "loot.burst")
    page.select_option('#sample-variants [data-choice="tint"]', "copper")
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    shot(page, "loot-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == ("kit-loot-coin", "loot.burst", "copper", "contact", 1.1666), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("획득물 재료 3종: 이름·ID·다른 말·출처로 두 창에서 검색, 단독 미리보기, 추가, 모양·색·크기·바닥 반응·방향·테, 고른 색과 고르지 않은 색의 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트, 16층, 새 별표와 전에 준 별표, 새 링크와 옛 링크", flush=True)


def glyph(browser, base, folder):
    """The letters, the stars and the ring of what is written, on the card that the signs of the originals are on: found by name, by ID, by other words and by the finished effects that have them in them, seen alone, added, set, put in the place of one another, starred, kept, opened again, exported, and added to a skill."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    three = [("rune", "룬 글자", "glyph.turn", {"form": "seal", "tint": "mint"}, 4, "룬 마법진"), ("star", "별꼴 문양", "glyph.draw", {"form": "seven", "tint": "gold"}, 2.6, "저주 문양"), ("ring", "문양 고리", "glyph.flare", {"form": "ticks", "tint": "ember"}, .7333, "번개 소환")]
    # Three layers of it at one place are a magic circle: the middle, the floor and the time are the same without setting anything.
    circle = [("ring", {"form": "ticks"}), ("star", {}), ("rune", {})]
    for id, title, *_, origin in three:
        for typed in (title, "kit-glyph-"+id):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-glyph-"+id, (typed, ids()[:4])
        shot(page, "glyph-search-"+id)
        page.fill("#material-query", origin)
        page.click('#material-results [data-card="sigils"]')
        if page.inner_text("#sample-title") != title:
            page.click(f'#sample-dialog [data-shape="kit-glyph-{id}"]')
        page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
        page.keyboard.press("Escape")
    for word in ("문양", "육망성", "마법진", "룬", "rune", "인장", "낙인", "칠각별", "sigil"):
        page.fill("#material-query", word)
        assert page.locator('#material-results [data-card="sigils"]').count() == 1, word
    page.fill("#material-query", "문양")
    assert page.locator("#material-results .library-open").first.locator("xpath=ancestor-or-self::*[@data-card]").first.get_attribute("data-card") == "sigils"
    shot(page, "glyph-origin")
    for n, (id, title, motion, chosen, length, _) in enumerate(three):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-glyph-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 20
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "glyph-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-glyph-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()) and "margin" not in cue["options"], cue
    shot(page, "glyph-scene")
    # Each setting is there where it does something, and changes the picture at a moment when it is about something.
    track = {c["effect"][10:]: c["id"] for c in doc(page)["cues"]}
    look = LOOK
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    big = "획의 굵기와 글자 크기"
    keys = {"세우기": "tilt", "어두운 테": "edge", big: "size", "퍼짐": "spread", "양": "amount"}
    def choose(id):
        page.click(f'.seq-row[data-track="{track[id]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[id])
    for id, motion, at, fields in (("rune", None, .6, {big: 1.2, "세우기": .4, "양": .6, "방향": None}), ("star", None, .8, {"세우기": 1, "퍼짐": 1.4, "어두운 테": .6, "양": None}), ("ring", None, .2, {big: 1.8, "세우기": .3, "양": None}), ("ring", "loop", .5, {big: 1.3, "퍼짐": None, "세우기": None})):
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
        shot(page, "glyph-inspector-"+id)
    choose("rune")
    page.select_option('#inspector [aria-label="문양색"]', "violet")
    page.select_option('#inspector [aria-label="글자 모양"]', "brand")
    assert [options(track["rune"])[k] for k in ("tint", "form")] == ["violet", "brand"]
    # One of them in the place of another keeps the colour that was chosen, how it stands, its rim and its movement, and starts with a form of its own.
    choose("star")
    before = doc(page)
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "문양 고리")
    page.click('#material-results [data-id="kit-glyph-ring"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-glyph-ring'", arg=track["star"])
    kept, now = (next(c for c in d["cues"] if c["id"] == track["star"]) for d in (before, doc(page)))
    assert [now["options"][k] for k in ("tint", "tilt", "edge", "spread", "motion")] == [kept["options"][k] for k in ("tint", "tilt", "edge", "spread", "motion")] and now["options"]["form"] == "double" and now["duration"] == kept["duration"], now
    page.click("#undo")
    assert doc(page) == before
    # A star of light in its place does what it does itself, and has nothing that stands or lies.
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "kit-glint-star")
    page.click('#material-results [data-id="kit-glint-star"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-glint-star'", arg=track["star"])
    assert not options(track["star"])["motion"].startswith("glyph") and "tilt" not in options(track["star"]), options(track["star"])
    page.click("#undo")
    assert doc(page) == before
    page.fill("#document-name", "쓰인 셋")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"glyph.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("마법진 발동|룬 마법진|저주 문양|소환 등장|번개 소환|magic-circle|rune-circle|hex-sigil|summon|lightning|arcane|shadow|spawn", re.I)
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
        page.wait_for_function("()=>vfxEasy.document.cues.length===3")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
    for n, (id, chosen) in enumerate(circle):
        page.fill("#material-query", "kit-glyph-"+id)
        page.click(f'#material-results [data-id="kit-glyph-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.click("#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
    cues = doc(page)["cues"]
    assert len({(c["duration"], c["delay"], c.get("x", 0), c.get("y", 0), c["options"]["motion"]) for c in cues}) == 1, cues
    page.evaluate(look, 1.4)
    shot(page, "glyph-circle")
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star that was given to a sign of the originals before, and one for the new letters: both are on the one card.
    page.evaluate("localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(['arcane/mana-burst#sigil']))")
    start(page, base)
    page.fill("#material-query", "kit-glyph-rune")
    page.click('#material-results [data-id="kit-glyph-rune"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="sigils"]').count() == 1 and "모양 2가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. A link to a piece of before shows that one.
    for id, title, *_ in three:
        start(page, base, "&material=kit-glyph-"+id)
        assert ids() == ["kit-glyph-"+id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="kit-glyph-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "glyph-link-"+id)
        page.keyboard.press("Escape")
    for old in ("lightning/lightning-strike#sigil", "holy/holy-pillar#sigil", "arcane/rune-circle#line", "shadow/hex-sigil#pixels"):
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
    assert page.locator('#material-results [data-card="sigils"]').count() == 1, ids()
    for id, title, *_ in three:
        for typed in ("kit-glyph-"+id, title):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-glyph-"+id, (typed, ids()[:4])
    shot(page, "glyph-skill-list")
    page.fill("#material-query", "별꼴 문양")
    page.click('#material-results [data-id="kit-glyph-star"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="motion"]', "glyph.flare")
    page.select_option('#sample-variants [data-choice="tint"]', "storm")
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    shot(page, "glyph-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == ("kit-glyph-star", "glyph.flare", "storm", "contact", .7333), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("문양 재료 3종: 이름·ID·다른 말·출처로 두 창에서 검색, 단독 미리보기, 추가, 모양·색·굵기·퍼짐·글자 수·세우기·테, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트, 한자리에 겹친 마법진, 새 별표와 전에 준 별표, 새 링크와 옛 링크", flush=True)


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


def blade(browser, base, folder):
    """The marks of a cut: the cut and its afterimage on the card of the slashes, the slivers on the card of the sparks. Found by name, by ID, by other words and by the finished effects they are in, seen alone, added, set, laid over each other on one way, put in the place of one another, starred, kept, opened again, exported, and added to a skill. The largest there is still fits in one picture."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    three = [("echo", "베기 잔상", "slash", "blade.linger", {"path": "flat", "form": "both", "tint": "violet"}, .5666, ("초승달 베기", "교차 베기")),
             ("cut", "검광", "slash", "blade.slash", {"path": "flat", "form": "smear", "tint": "violet"}, .3666, ("초승달 베기", "교차 베기", "빠른 연속 베기")),
             ("sliver", "칼빛 조각", "sparks", "blade.spray", {"path": "flat", "form": "spark", "tint": "ember"}, .7, ("회전 베기", "할퀴기", "찌르기", "올려치기"))]
    for id, title, card, *_, origins in three:
        for typed in (title, "kit-blade-"+id):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-blade-"+id, (typed, ids()[:4])
        shot(page, "blade-search-"+id)
        for origin in origins:
            page.fill("#material-query", origin)
            page.click(f'#material-results [data-card="{card}"]')
            if page.inner_text("#sample-title") != title:
                page.click(f'#sample-dialog [data-shape="kit-blade-{id}"]')
            page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
            page.keyboard.press("Escape")
    for word, card in (("검기", "slash"), ("참격", "slash"), ("슬래시", "slash"), ("slash", "slash"), ("실오라기", "slash"), ("베기", "slash"), ("도는 조각", "sparks"), ("칼빛", "sparks")):
        page.fill("#material-query", word)
        assert page.locator(f'#material-results [data-card="{card}"]').count() == 1, word
    page.fill("#material-query", "베기 자국")
    assert page.locator("#material-results .library-open").first.locator("xpath=ancestor-or-self::*[@data-card]").first.get_attribute("data-card") == "slash"
    shot(page, "blade-origin")
    for n, (id, title, _, motion, chosen, length, _) in enumerate(three):
        page.fill("#material-query", title)
        for leave in (True, False):
            page.click(f'#material-results [data-id="kit-blade-{id}"]')
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == title and page.evaluate(INK, "#sample-preview") > 10
            assert page.locator('#sample-variants [data-choice="path"] option').all_inner_texts() == ["감아 내려 벰", "감아 올려 벰", "비스듬히 내려긋기", "비스듬히 올려긋기", "앞을 가로로 벰"]
            for key, value in {"motion": motion, **chosen}.items():
                page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            shot(page, "blade-"+id)
            assert len(doc(page)["cues"]) == n
            page.click("#sample-cancel" if leave else "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == ("kit-blade-"+id, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()) and "margin" not in cue["options"], cue
    shot(page, "blade-scene")
    # Each setting changes the picture at a moment when it is about something. A sample that repeats has no way to go and none to lean.
    track = {c["effect"][10:]: c["id"] for c in doc(page)["cues"]}
    look = LOOK
    options = lambda id: next(c for c in doc(page)["cues"] if c["id"] == id)["options"]
    keys = {"굵기": "size", "퍼짐": "spread", "양": "amount", "방향": "turn", "어두운 테": "edge", "머무는 길이": "life"}
    at = .15

    def choose(id):
        page.click(f'.seq-row[data-track="{track[id]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[id])
    for id, motion, fields in (("cut", None, {"굵기": 1.6, "퍼짐": 1.3, "양": .4, "방향": 30, "어두운 테": .6, "머무는 길이": 1.4, "높이": None}), ("echo", None, {"굵기": 1.6, "퍼짐": 1.3, "양": .4, "방향": 30, "어두운 테": .6}),
                               ("sliver", None, {"굵기": 1.6, "퍼짐": 1.3, "양": .5, "방향": 30, "어두운 테": .6}), ("sliver", "loop", {"굵기": 1.2, "퍼짐": None, "방향": None, "양": None})):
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
        shot(page, "blade-inspector-"+id)
    page.locator("#inspector .kit-motion select").first.select_option("blade.peel")
    # The way of the cut, in the inspector too: every one of them is another picture.
    choose("cut")
    seen = set()
    for path in ("over", "under", "down", "up", "flat"):
        page.select_option('#inspector [aria-label="베는 길"]', path)
        assert options(track["cut"])["path"] == path
        seen.add(page.evaluate(look, at))
    assert len(seen) == 5
    for label, key, value in (("날빛", "tint", "rose"), ("자국 모양", "form", "full"), ("베는 길", "path", "up")):
        page.select_option(f'#inspector [aria-label="{label}"]', value)
        assert options(track["cut"])[key] == value
    # At the largest there is, whichever way it goes, all of it fits in one picture: there is nothing to warn of.
    assert page.is_hidden("#kit-crop")
    kept = doc(page)
    for label in ("퍼짐", "굵기", "전체 크기 (배)"):
        set_field(page, label, 2)
    for path in ("over", "flat"):
        page.select_option('#inspector [aria-label="베는 길"]', path)
        page.evaluate(look, at)
        assert page.is_hidden("#kit-crop"), path
        shot(page, "blade-largest-"+path)
    for _ in range(5):
        page.click("#undo")
    assert doc(page) == kept
    # One in the place of the other keeps the colour that was chosen, the way it goes, where it leans and its rim, and starts with a form of its own.
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "베기 잔상")
    page.click('#material-results [data-id="kit-blade-echo"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-blade-echo'", arg=track["cut"])
    was, now = (next(c for c in d["cues"] if c["id"] == track["cut"]) for d in (kept, doc(page)))
    assert [now["options"][k] for k in ("tint", "path", "turn", "size", "edge")] == [was["options"][k] for k in ("tint", "path", "turn", "size", "edge")] and (now["options"]["form"], now["options"]["motion"]) == ("both", "blade.linger"), now
    page.click("#undo")
    assert doc(page) == kept
    # A needle of light in its place does what it does itself, and has no way to go.
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", "바늘빛")
    page.click('#material-results [data-id="kit-glint-needle"]')
    page.click("#sample-replace")
    page.wait_for_function("id=>vfxEasy.document.cues.find(c=>c.id===id).effect==='kit-glint-needle'", arg=track["cut"])
    assert not options(track["cut"])["motion"].startswith("blade") and "path" not in options(track["cut"]), options(track["cut"])
    page.click("#undo")
    assert doc(page) == kept
    page.fill("#document-name", "한 번의 벰")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"blade.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("초승달 베기|교차 베기|빠른 연속|회전 베기|할퀴기|찌르기|올려치기|sword-slash|double-slash|dagger-flurry|spin-slash|claw-swipe|thrust|uppercut|melee", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) > 10 and len(png) > 1000, (name, size)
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
    # A star that was given to a slash of the originals before, and one for the new cut: both are on the one card.
    page.evaluate("localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(['melee/sword-slash#slash']))") if page.evaluate("async()=>{const m=await import('/studio/materials/material-cards.js');return m.searchCards({search:'melee/sword-slash#slash'}).length;}") else page.evaluate("async()=>{const m=await import('/studio/materials/material-cards.js'),c=m.materialCards.find(c=>c.id==='slash');localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify([c.shapes.find(s=>s.part).id]));}")
    start(page, base)
    page.fill("#material-query", "kit-blade-cut")
    page.click('#material-results [data-id="kit-blade-cut"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="slash"]').count() == 1 and "모양 2가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    # A link straight to one of them narrows the list to it and leaves the empty scene alone. Links to all the pieces of before show those.
    for id, title, *_ in three:
        start(page, base, "&material=kit-blade-"+id)
        assert ids() == ["kit-blade-"+id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="kit-blade-{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "blade-link-"+id)
        page.keyboard.press("Escape")
    for old in page.evaluate("async()=>{const m=await import('/studio/materials/material-cards.js');return m.materialCards.find(c=>c.id==='slash').shapes.filter(s=>s.part).map(s=>s.id);}"):
        start(page, base, "&material="+old.replace("/", "%2F").replace("#", "%23"))
        assert ids() == [old], ids()
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.fill("#material-query", "교차 베기")
    assert page.locator('#material-results [data-card="slash"]').count() == 1 and page.locator('#material-results [data-card="sparks"]').count() == 1, ids()
    for id, title, *_ in three:
        for typed in ("kit-blade-"+id, title):
            page.fill("#material-query", typed)
            assert ids()[0] == "kit-blade-"+id, (typed, ids()[:4])
    page.fill("#material-query", "검광")
    shot(page, "blade-skill-list")
    page.click('#material-results [data-id="kit-blade-cut"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    page.select_option('#sample-variants [data-choice="path"]', "up")
    page.select_option('#sample-variants [data-choice="tint"]', "gold")
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    shot(page, "blade-skill")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"]
    cue = after["cues"][-1]
    assert (cue["effect"], cue["options"]["motion"], cue["options"]["path"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == ("kit-blade-cut", "blade.slash", "up", "gold", "contact", .3666), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("베기 재료 3종: 이름·ID·다른 말·출처로 두 창에서 검색, 단독 미리보기, 추가, 베는 길·모양·색·굵기·퍼짐·양·방향·테, 가장 크게 해도 한 장에 다 들어감, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트, 새 별표와 전에 준 별표, 새 링크와 옛 링크", flush=True)


def moves(browser, base, folder):
    """The smoke, stones, earth, fires and sparks that are in the combined moves: found in both windows by the names of the moves they are in, seen alone, added, set, put in the place of one another, kept, opened again, and exported without a word of where they come from."""
    page = new_page(browser)
    start(page, base)
    found = {"대지 강타": (("smoke", "알갱이 연기"), ("stone", "부스러진 돌"), ("stone", "흙 알갱이")),
             "운석 소환": (("stone", "각진 돌"), ("stone", "흙 알갱이"), ("blast", "찢긴 불")),
             "돌진 타격": (("smoke", "말리는 연기"), ("stone", "각진 돌"), ("sparks", "튀는 불티"), ("flash", "찢어지는 빛")),
             "연속 발사": (("smoke", "말리는 연기"), ("stone", "각진 돌"), ("sparks", "튀는 불티"), ("flash", "찢어지는 빛"), ("blast", "찢긴 불")),
             "연속 마법탄": (("stone", "각진 돌"),)}
    ids = page.evaluate("async()=>{const m=await import('/src/effects/kit-materials.js');return Object.fromEntries(m.kitEffects.map(e=>[e.label,e.id]));}")

    def find():
        for name, pieces in found.items():
            page.fill("#material-query", name)
            for card, title in pieces:
                page.click(f'#material-results [data-card="{card}"]')
                if page.inner_text("#sample-title") != title:
                    page.click(f'#sample-dialog [data-shape="{ids[title]}"]')
                page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
                assert page.evaluate(INK, "#sample-preview") > 10, (name, title)
                page.keyboard.press("Escape")

    def pick(title, motion, button):
        page.fill("#material-query", ids[title])
        page.click(f'#material-results [data-id="{ids[title]}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        shot(page, "moves-"+ids[title][4:])
        page.click(button)
    find()
    page.fill("#material-query", "대지 강타")
    shot(page, "moves-search")
    scene = (("알갱이 연기", "dust.ground"), ("부스러진 돌", "stones.ground"), ("흙 알갱이", "crumb.ground"), ("찢긴 불", "burst.round"))
    for n, (title, motion) in enumerate(scene):
        pick(title, motion, "#sample-cancel")
        assert len(doc(page)["cues"]) == n
        pick(title, motion, "#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
    kept = doc(page)
    assert [(c["effect"], c["options"]["motion"]) for c in kept["cues"]] == [(ids[t], m) for t, m in scene], kept["cues"]
    shot(page, "moves-scene")
    # The earth: its settings are the ones it had, and each of them changes the layer.
    track = [c["id"] for c in kept["cues"]]
    page.click(f'.seq-row[data-track="{track[2]}"] .seq-name')
    page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[2])
    set_field(page, "덩어리 굵기", 1.6)
    assert doc(page)["cues"][2]["options"]["size"] == 1.6
    shot(page, "moves-inspector")
    page.click("#undo")
    assert doc(page) == kept
    # Another of its kind in its place keeps when it starts and what it does.
    for at, title, motion in ((0, "말리는 연기", "dust.ground"), (1, "각진 돌", "stones.ground")):
        page.click(f'.seq-row[data-track="{track[at]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[at])
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", ids[title])
        page.click(f'#material-results [data-id="{ids[title]}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[at], ids[title]])
        was, now = kept["cues"][at], doc(page)["cues"][at]
        assert now["options"]["motion"] == motion and {k: v for k, v in now.items() if k not in ("effect", "options")} == {k: v for k, v in was.items() if k not in ("effect", "options")}, now
        page.click("#undo")
        assert doc(page) == kept
    page.fill("#document-name", "바닥이 터짐")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"moves.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("대지 강타|운석|돌진 타격|연속 발사|화살 발사|연속 베기|신성 강타|번개 소환|마법탄|earth-stomp|meteor|dash-strike|pistol|arrow-shot|sword-combo|holy-smite|missiles|moves/", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) > 10 and len(png) > 1000, (name, size)
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===4")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    page.context.close()

    # The same names in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "운석 소환")
    shot(page, "moves-skill-list")
    pick("흙 알갱이", "crumb.ground", "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], cue["options"]["motion"], cue["trigger"]) == (ids["흙 알갱이"], "crumb.ground", "contact"), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("동작 조합의 재료: 다섯 효과의 이름으로 두 창에서 검색, 단독 미리보기, 추가, 설정, 같은 갈래끼리 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트에 출처 없음, 스킬에 추가", flush=True)


def blow(browser, base, folder):
    """The sparks of a blow, new, and the light that tears open, which is a common one now: found in both windows by name, by ID and by the finished effects they are in, seen alone, added, set, put in the place of one another, starred, kept, opened again, and exported without a word of where they come from."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    spark, gash = "kit-blow-spark", "kit-light-gash"
    names = {spark: "타격 불티", gash: "찢어지는 빛"}
    cards = {spark: "sparks", gash: "flash"}
    found = {spark: ("타격 불꽃", "튕김 궤적", "벽면 충돌", "치명타", "impacts/hit-spark", "impacts/ricochet", "impacts/bullet-impact", "impacts/crit-hit"), gash: ("돌진 타격", "연속 발사", "화살 발사", "연속 베기")}

    def find():
        for id, origins in found.items():
            for typed in (names[id], id):
                page.fill("#material-query", typed)
                assert ids()[0] == id, (typed, ids()[:4])
            shot(page, "blow-search-"+id[4:])
            for origin in origins:
                page.fill("#material-query", origin)
                page.click(f'#material-results [data-card="{cards[id]}"]')
                if page.inner_text("#sample-title") != names[id]:
                    page.click(f'#sample-dialog [data-shape="{id}"]')
                page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=names[id])
                assert page.evaluate(INK, "#sample-preview") > 10, (origin, id)
                page.keyboard.press("Escape")

    def pick(id, motion, chosen, button):
        page.fill("#material-query", id)
        page.click(f'#material-results [data-id="{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        for key, value in {"motion": motion, **chosen}.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        shot(page, "blow-"+motion.replace(".", "-"))
        page.click(button)
    # The picture a card shows by itself is the one of before.
    assert page.evaluate("async()=>{const m=await import('/studio/materials/material-cards.js');return ['sparks','flash'].map(id=>m.materialCards.find(c=>c.id===id).shapes[0].id);}") == ["embers", "flash"]
    find()
    page.fill("#material-query", "공용 재료 타격")
    assert {spark, gash} <= set(page.evaluate("async()=>{const m=await import('/studio/materials/material-cards.js');return m.searchCards({search:'공용 재료 타격'}).flatMap(r=>r.found.map(s=>s.id));}"))
    shot(page, "blow-common")
    scene = ((gash, "contact.ground", {}, None), (spark, "blow.ahead", {"tint": "ember"}, .4666), (spark, "blow.rebound", {"tint": "blue"}, .3), (spark, "blow.skim", {"tint": "gold"}, .4333), (spark, "blow.scatter", {"tint": "crimson"}, .7333))
    for n, (id, motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(id, motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"]) == (id, motion) and (length is None or cue["duration"] == length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "blow-scene")
    # Each setting changes the picture at a moment when it is about something. A sample that repeats has no way to go and no trail of its own.
    track = [c["id"] for c in doc(page)["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]
    keys = {"불티 굵기": "size", "퍼짐": "spread", "양": "amount", "꼬리 길이": "tail", "방향": "turn", "어두운 테": "edge", "머무는 길이": "life"}

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    kept = doc(page)
    fields = {"불티 굵기": 2, "퍼짐": 1.3, "양": .4, "꼬리 길이": 2.5, "방향": 180, "어두운 테": .6, "머무는 길이": 1.4, "높이": None}
    for n, motion, asked in ((1, None, fields), (2, None, fields), (3, None, fields), (4, None, fields), (4, "loop", {"불티 굵기": 1, "어두운 테": 0, "퍼짐": None, "방향": None, "꼬리 길이": None, "양": None})):
        choose(n)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
            assert options(n)["motion"] == motion
        for label, value in asked.items():
            if value is None:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (n, label)
                continue
            before = page.evaluate(look, .15)
            set_field(page, label, value)
            assert options(n)[keys[label]] == value, (label, options(n))
            assert page.evaluate(look, .15) != before, (n, label)
        assert page.is_hidden("#kit-crop")
        shot(page, f"blow-inspector-{n}"+("-loop" if motion else ""))
    # At the largest there is a word that some of it may be cut.
    page.locator("#inspector .kit-motion select").first.select_option("blow.scatter")
    for label in ("퍼짐", "전체 크기 (배)"):
        set_field(page, label, 2)
    assert page.is_visible("#kit-crop")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("t=>vfxEasy.document.cues[4].options.tint==='crimson'&&vfxEasy.document.cues[4].options.motion==='blow.scatter'&&vfxEasy.document.cues[4].options.spread===1")
    assert doc(page)["cues"] == kept["cues"]
    # A sliver of a cut in its place keeps the colour, the way it goes and its rim. The light that tears open is put there and taken back as before.
    choose(2)
    set_field(page, "방향", 35)
    set_field(page, "어두운 테", .6)
    kept = doc(page)
    for item, motion, stays in (("kit-blade-sliver", "blade.peel", ("tint", "turn", "edge")), (gash, "loop", ()), ("kit-spark-streak", "loop", ("tint",))):
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[2], item])
        was, now = kept["cues"][2], doc(page)["cues"][2]
        assert now["options"]["motion"] == motion and all(now["options"][k] == was["options"][k] for k in stays) and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page) == kept
    page.fill("#document-name", "한 번의 충돌")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"blow.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("타격 불꽃|튕김|벽면|치명타|튕겨|돌진|연속 발사|화살 발사|연속 베기|내리찍기|hit-spark|ricochet|bullet|crit|parry|dash-strike|pistol|arrow-shot|sword-combo|pound|impacts/|moves/", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 9 and len(png) > 1000, (name, size)
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===5")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars of before, for a piece of an original and for the light, and one for the new sparks. The one that was a separate material keeps its star, its link and its card.
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["kit-spark-streak", gash])
    start(page, base)
    page.fill("#material-query", spark)
    page.click(f'#material-results [data-id="{spark}"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="sparks"]').count() == 1 and page.locator('#material-results [data-card="flash"]').count() == 1 and "모양 3가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    for id, title in names.items():
        start(page, base, "&material="+id)
        assert ids() == [id] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="{id}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "blow-link-"+id[4:])
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "튕김 궤적")
    shot(page, "blow-skill-list")
    pick(spark, "blow.skim", {"tint": "gold"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == (spark, "blow.skim", "gold", "contact", .4333), cue
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("타격 불티와 찢어지는 빛: 이름·ID·출처로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절, 크게 하면 잘림 안내, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 PNG 시트에 출처 없음, 별표, 링크, 스킬에 추가", flush=True)


def dust(browser, base, folder):
    """The dust that a blow drives over the floor: found in both windows by name, by ID and by the eleven finished effects it is in, with the picture of the card as it was, seen alone, added, set, put in the place of smoke and of a hoop, starred, kept, opened again, and written as a sheet of its own and with the others."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    roll, head = "kit-dust-roll", "lightning/lightning-strike#dust"
    found = ("내려치기", "바위 낙하", "강한 베기", "하단 휩쓸기", "무거운 착지", "지진", "대지 가시", "가시 지대", "뿌리 속박", "천벌", "흙 폭발", "melee/hammer-smash", "impacts/heavy-landing")

    def find():
        for typed in ("구르는 먼지", roll):
            page.fill("#material-query", typed)
            assert ids()[0] == roll, (typed, ids()[:4])
        shot(page, "dust-search")
        for origin in found:
            page.fill("#material-query", origin)
            page.click('#material-results [data-card="dust"]')
            if page.inner_text("#sample-title") != "구르는 먼지":
                page.click(f'#sample-dialog [data-shape="{roll}"]')
            page.wait_for_function("()=>document.querySelector('#sample-title').textContent==='구르는 먼지'&&document.querySelector('#sample-preview').dataset.frame")
            assert page.evaluate(INK, "#sample-preview") > 10, origin
            page.keyboard.press("Escape")

    def pick(motion, chosen, button):
        page.fill("#material-query", roll)
        page.click(f'#material-results [data-id="{roll}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        # which way it goes is asked for the two that go one way
        assert page.is_visible('#sample-variants [data-choice="path"]') == (motion in ("dust.drive", "dust.trail")), motion
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        shot(page, "dust-"+motion.replace(".", "-"))
        page.click(button)
    # The card stands for what it stood for: without a word, by the word everybody types, and by a kind of effect.
    page.fill("#material-query", "")
    assert page.get_attribute('#material-results [data-card="dust"]', "data-id") == head
    page.fill("#material-query", "흙먼지")
    assert ids()[0] == head
    page.fill("#material-query", "")
    for kind, card, shown in (("melee", "dust", "melee/hammer-smash#sim-dust"), ("projectiles", "sparks", "projectiles/bullet-tracer#spark")):
        assert page.evaluate("async([category,id])=>{const m=await import('/studio/materials/material-cards.js');return m.searchCards({category}).find(r=>r.card.id===id).shown.id;}", [kind, card]) == shown, kind
    find()
    page.fill("#material-query", "공용 재료 먼지")
    assert roll in page.evaluate("async()=>{const m=await import('/studio/materials/material-cards.js');return m.searchCards({search:'공용 재료 먼지'}).flatMap(r=>r.found.map(s=>s.id));}")
    shot(page, "dust-common")
    scene = (("dust.press", {}, 1.3333), ("dust.drive", {"tint": "stone", "path": "left"}, 1.3666), ("dust.trail", {"tint": "loam"}, 1.2666), ("dust.heave", {"tint": "ash"}, 1.5666), ("dust.ring", {"tint": "sand"}, .9333), ("dust.sink", {}, 1.1))
    for n, (motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == (roll, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "dust-scene")
    track = [c["id"] for c in doc(page)["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]
    keys = {"덩이 굵기": "size", "퍼짐": "spread", "양": "amount", "머무는 길이": "life"}

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture, and one that a movement has no use for is not there.
    for n, (motion, *_) in enumerate(scene):
        choose(n)
        for label, value in {"덩이 굵기": 1.6, "퍼짐": 1.4, "양": .5, "머무는 길이": 1.3}.items():
            before = page.evaluate(look, .4)
            set_field(page, label, value)
            assert options(n)[keys[label]] == value and page.evaluate(look, .4) != before, (motion, label)
        for label, key, values, there in (("향하는 쪽", "path", ("left", "right"), motion in ("dust.drive", "dust.trail")), ("보이는 쪽", "side", ("near", "far", "both"), motion == "dust.ring")):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            for value in values if there else ():
                before = page.evaluate(look, .4)
                changed = options(n).get(key) != value
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value and (page.evaluate(look, .4) != before) == changed, (motion, value)
        for label in ("불빛 물듦", "어두운 테", "방향", "꼬리 길이", "높이"):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (motion, label)
        assert page.is_hidden("#kit-crop")
        shot(page, "dust-inspector-"+motion[5:])
    page.locator("#inspector .kit-motion select").first.select_option("loop")
    assert all(page.locator(f'#inspector [aria-label="{label}"]').count() == 0 for label in ("퍼짐", "양", "머무는 길이", "향하는 쪽", "보이는 쪽")) and page.locator('#inspector [aria-label="덩이 굵기"]').count() == 1
    shot(page, "dust-inspector-loop")
    page.click("#undo")
    assert options(5)["motion"] == "dust.sink"
    # Two layers round somebody: the far half below, the near half above. At the largest there is a word that some of it may be cut.
    choose(4)
    page.select_option('#inspector [aria-label="보이는 쪽"]', "near")
    kept = doc(page)
    choose(3)
    for label in ("퍼짐", "덩이 굵기", "전체 크기 (배)"):
        set_field(page, label, 2)
    assert page.is_visible("#kit-crop")
    shot(page, "dust-too-large")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[3].options.studioScale===1&&vfxEasy.document.cues[3].options.spread===1.4")
    assert doc(page)["cues"] == kept["cues"]
    # Smoke in its place keeps the size, a hoop of light the half that is seen; both are taken back as before.
    choose(4)
    for item, motion, stays in (("kit-smoke-grain", "loop", ("size",)), ("kit-beam-hoop", "beam.climb", ("side", "size")), ("kit-blow-spark", "blow.ahead", ())):
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[4], item])
        was, now = kept["cues"][4], doc(page)["cues"][4]
        assert now["options"]["motion"] == motion and all(now["options"][k] == was["options"][k] for k in stays) and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page) == kept
    page.fill("#document-name", "바닥을 울린 한 번")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"dust.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("내려치기|바위 낙하|강한 베기|휩쓸기|무거운 착지|지진|대지 가시|가시 지대|뿌리|천벌|흙 폭발|hammer|boulder|cleave|spear|landing|quake|earth-spike|thorns|root-snare|smite|dirt|melee/|nature/|impacts/", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 28 and len(png) > 1000, (name, size, len(atlas["frames"]))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===6")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star of before, for a piece of an original on the same card, and one for the new dust
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["melee/hammer-smash#sim-dust"])
    start(page, base)
    page.fill("#material-query", roll)
    page.click(f'#material-results [data-id="{roll}"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="dust"]').count() == 1 and "모양 2가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    start(page, base, "&material="+roll)
    assert ids() == [roll] and not doc(page)["cues"], ids()
    page.click(f'#material-results [data-id="{roll}"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    assert page.inner_text("#sample-title") == "구르는 먼지" and not doc(page)["cues"]
    shot(page, "dust-link")
    page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "대지 가시")
    shot(page, "dust-skill-list")
    pick("dust.drive", {"tint": "sand", "path": "left"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "tint", "path")), cue["trigger"], cue["duration"]) == (roll, "dust.drive", "sand", "left", "contact", 1.3666), cue
    shot(page, "dust-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("구르는 먼지: 이름·ID·출처 11종으로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절, 앞뒤 반쪽과 방향, 크게 하면 잘림 안내, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


def fume(browser, base, folder):
    """Smoke that hangs in the air, a cloud and a band: found in both windows by name, by ID and by the fourteen finished effects they are in, with the pictures of the cards as they were, seen alone, added, set, put in the place of each other and of older smoke, starred, kept, opened again, and written as sheets of their own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    cloud, band = "kit-fume-cloud", "kit-fume-band"
    names = {cloud: "엉긴 연기", band: "연기 띠"}
    both = ("넓은 발사광", "짧은 발사광", "유도 비행", "신호 섬광", "projectiles/flare")
    found = {cloud: ("소형 폭발", "폭발 통", "대폭발", "대형 구름 폭발", "소환문", "추진 불꽃", "그림자 불꽃", "지면 폭발", "연막", "포물선 비행", "explosions/nuke", *both), band: both}

    def find():
        for id, origins in found.items():
            for typed in (names[id], id):
                page.fill("#material-query", typed)
                assert ids()[0] == id, (typed, ids()[:4])
            shot(page, "fume-search-"+id[4:])
            for origin in origins:
                page.fill("#material-query", origin)
                page.click('#material-results [data-card="smoke"]')
                if page.inner_text("#sample-title") != names[id]:
                    page.click(f'#sample-dialog [data-shape="{id}"]')
                page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=names[id])
                assert page.evaluate(INK, "#sample-preview") > 10, origin
                page.keyboard.press("Escape")

    onward = ("fume.shove", "fume.trail", "fume.hook")

    def pick(item, motion, chosen, button):
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        # which way it goes is asked for the three that go one way
        assert page.is_visible('#sample-variants [data-choice="path"]') == (motion in onward), motion
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        shot(page, motion.replace(".", "-"))
        page.click(button)
    # The cards stand for what they stood for: without a word, by the word everybody types, by a role and a kind, and by the title of an effect whose own piece is there.
    page.fill("#material-query", "")
    assert page.get_attribute('#material-results [data-card="smoke"]', "data-id") == "part-smoke"
    for typed, card, shown in (("연기", "smoke", "lightning/lightning-strike#smoke"), ("소형 폭발", "smoke", "explosions/grenade#sim-smoke"), ("신호 섬광", "smoke", "projectiles/flare#cloud")):
        page.fill("#material-query", typed)
        assert page.get_attribute(f'#material-results [data-card="{card}"]', "data-id") == shown, typed
    find()
    page.fill("#material-query", "공용 재료 연기")
    assert page.evaluate("async()=>{const m=await import('/studio/materials/material-cards.js');return m.searchCards({search:'공용 재료 연기'}).flatMap(r=>r.found.map(s=>s.id));}") == ["kit-smoke-grain", "kit-smoke-curl", cloud, band]
    shot(page, "fume-common")
    scene = ((cloud, "fume.burst", {}, 2.2333), (cloud, "fume.rise", {"tint": "coal"}, 2.6333), (cloud, "fume.shove", {"tint": "violet", "path": "left"}, 2), (cloud, "fume.stream", {"tint": "rose", "form": "cold"}, 2),
             (band, "fume.trail", {}, 2.0666), (band, "fume.thread", {"tint": "soot"}, 2.1), (band, "fume.hook", {"form": "ember", "path": "left"}, 1.7333))
    for n, (item, motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(item, motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == (item, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "fume-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]
    keys = {"덩이 굵기": "size", "퍼짐": "spread", "양": "amount", "머무는 길이": "life"}

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture, and one that a movement has no use for is not there.
    for n, (item, motion, *_) in enumerate(scene):
        choose(n)
        for label, value in {"덩이 굵기": 1.6, "퍼짐": 1.4, "양": .5, "머무는 길이": 1.3}.items():
            before = page.evaluate(look, .4)
            set_field(page, label, value)
            assert options(n)[keys[label]] == value and page.evaluate(look, .4) != before, (motion, label)
        for label, key, values, there in (("향하는 쪽", "path", ("left", "right"), motion in onward), ("연기 속 불빛", "form", ("ember", "cold"), True), ("연기색", "tint", ("powder", "violet"), True)):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            for value in values if there else ():
                before = page.evaluate(look, .2)
                changed = options(n).get(key) != value
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value and (page.evaluate(look, .2) != before) == changed, (motion, value)
        assert page.locator('#inspector [aria-label="방향"]').count() == int(motion == "fume.stream"), motion
        if motion == "fume.stream":
            for value in (90, 180, -45):
                before = page.evaluate(look, .4)
                set_field(page, "방향", value)
                assert options(n)["turn"] == value and page.evaluate(look, .4) != before, value
        for label in ("불빛 물듦", "어두운 테", "꼬리 길이", "높이", "보이는 쪽"):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (motion, label)
        assert page.is_hidden("#kit-crop")
        shot(page, "fume-inspector-"+motion[5:])
    page.locator("#inspector .kit-motion select").first.select_option("loop")
    assert all(page.locator(f'#inspector [aria-label="{label}"]').count() == 0 for label in ("퍼짐", "양", "머무는 길이", "향하는 쪽", "방향")) and page.locator('#inspector [aria-label="덩이 굵기"]').count() == 1
    shot(page, "fume-inspector-loop")
    page.click("#undo")
    assert options(6)["motion"] == "fume.hook"
    # At the largest there is a word that some of it may be cut, and none any more once it is smaller.
    choose(1)
    for label in ("퍼짐", "덩이 굵기", "전체 크기 (배)"):
        set_field(page, label, 2)
    assert page.is_visible("#kit-crop")
    shot(page, "fume-too-large")
    set_field(page, "전체 크기 (배)", 1)
    assert page.is_hidden("#kit-crop")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[1].options.spread===1&&vfxEasy.document.cues[6].options.life===1")
    assert doc(page)["cues"] == kept["cues"]
    # The other shape in its place keeps the colour, the size and the way it goes, older smoke the size; both are taken back as before.
    for n, item, motion, stays in ((2, band, "fume.trail", ("tint", "size", "path", "form")), (0, "kit-smoke-curl", "loop", ("size",)), (4, "kit-dust-roll", "dust.press", ("size", "spread", "amount", "life"))):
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
    page.fill("#document-name", "걷히지 않은 공기")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"fume.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("폭발|발사광|유도 비행|신호 섬광|소환문|추진|그림자|연막|포물선|grenade|barrel|explosion|nuke|bomb|muzzle|homing|flare|cannon|portal|jetpack|shadow|projectiles/|spawn/|scifi/", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 28 and len(png) > 1000, (name, size, len(atlas["frames"]))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===7")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars of before, for a piece of an original and for the older smoke on the same card, and one for the new smoke
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["explosions/grenade#sim-smoke", "kit-smoke-curl"])
    start(page, base)
    page.fill("#material-query", cloud)
    page.click(f'#material-results [data-id="{cloud}"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="smoke"]').count() == 1 and "모양 3가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    for item, title in names.items():
        start(page, base, "&material="+item)
        assert ids() == [item] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "fume-link-"+item[9:])
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "공용 재료 연기")
    shot(page, "fume-skill-list")
    pick(cloud, "fume.shove", {"tint": "powder", "path": "left"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "tint", "path")), cue["trigger"], cue["duration"]) == (cloud, "fume.shove", "powder", "left", "contact", 2), cue
    shot(page, "fume-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("엉긴 연기와 연기 띠: 이름·ID·출처 14종으로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절, 방향과 불빛, 크게 하면 잘림 안내, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


def burn(browser, base, folder):
    """Fire that is one body, five shapes of it: found in both windows by name, by ID and by the seventeen finished effects they are in, with the pictures of the cards as they were, seen alone, added, set, put in the place of each other and of other fire and smoke, starred, kept, opened again, and written as sheets of their own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    fork, layer, puff, log, ember = ("kit-burn-"+k for k in ("fork", "layer", "puff", "log", "ember"))
    names = {fork: ("갈래 불길", "blast"), layer: ("겹불꽃", "flame"), puff: ("식는 불방울", "blast"), log: ("장작불", "flame"), ember: ("깜박이는 불씨", "embers")}
    found = {fork: ("파이어볼", "화염 숨결", "불의 고리", "화염 기둥", "운석 낙하", "소형 폭발", "fire/fireball"), layer: ("불 회오리", "화염 분사", "fire/meteor"), puff: ("추진 불꽃", "소환 등장", "fire/flamethrower"),
             log: ("화로", "모닥불", "횃불", "fire/campfire"), ember: ("불의 고리", "유도 비행", "폭발 통", "fire/fire-breath")}

    def find():
        for id, origins in found.items():
            title, card = names[id]
            for typed in (title, id):
                page.fill("#material-query", typed)
                assert ids()[0] == id, (typed, ids()[:4])
            shot(page, "burn-search-"+id[9:])
            for origin in origins:
                page.fill("#material-query", origin)
                page.click(f'#material-results [data-card="{card}"]')
                if page.inner_text("#sample-title") != title:
                    page.click(f'#sample-dialog [data-shape="{id}"]')
                page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
                assert page.evaluate(INK, "#sample-preview") > 10, origin
                page.keyboard.press("Escape")

    onward, sides, turned, stands = ("burn.lick", "burn.curl"), ("burn.ring", "burn.skirt"), ("burn.trail", "burn.gush", "burn.flare", "burn.shed"), ("burn.flare", "burn.skirt", "burn.lick", "burn.bowl", "burn.stick")

    def pick(item, motion, chosen, button):
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        # which way it goes is asked for the two that go one way; which half of a ring is seen is asked for once it is in the scene
        assert page.is_visible('#sample-variants [data-choice="path"]') == (motion in onward), motion
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        shot(page, motion.replace(".", "-"))
        page.click(button)
    # The cards stand for what they stood for: without a word, by the word everybody types, and by the title of an effect whose own piece is there.
    for typed, card, shown in (("", "embers", "kit-spark-ember"), ("", "blast", "kit-fire-grain"), ("", "flame", "kit-flame-grain"), ("불", "blast", "kit-fire-grain"), ("화염 분사", "blast", "fire/flamethrower#fire-puff"), ("불 회오리", "flame", "fire/fire-tornado#flame-tongue")):
        page.fill("#material-query", typed)
        assert page.get_attribute(f'#material-results [data-card="{card}"]', "data-id") == shown, typed
    find()
    scene = ((fork, "burn.trail", {}, 1), (fork, "burn.burst", {"tint": "blue"}, 1.2), (fork, "burn.ring", {"tint": "green"}, 1.7333), (layer, "burn.flare", {"tint": "violet"}, 1), (layer, "burn.lick", {"path": "left"}, 1),
             (puff, "burn.linger", {}, 2.5333), (log, "burn.bowl", {"form": "plain"}, 2), (ember, "burn.waft", {"form": "dot", "tint": "green"}, 2.2666))
    for n, (item, motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(item, motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == (item, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "burn-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]
    keys = {"덩어리 굵기": "size", "퍼짐": "spread", "양": "amount", "머무는 길이": "life"}

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture, and one that a movement has no use for is not there.
    for n, (item, motion, *_) in enumerate(scene):
        choose(n)
        for label, value in {"덩어리 굵기": 1.6, "퍼짐": 1.4, "양": .5, "머무는 길이": 1.3}.items():
            if label == "머무는 길이" and motion in stands:
                assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, motion
                continue
            before = page.evaluate(look, .4)
            set_field(page, label, value)
            assert options(n)[keys[label]] == value and page.evaluate(look, .4) != before, (motion, label)
        for label, key, values, there in (("향하는 쪽", "path", ("right", "left"), motion in onward), ("보이는 쪽", "side", ("near", "far", "both"), motion in sides), ("속불", "form", ("heart", "plain"), item == log), ("불씨 모양", "form", ("cross", "dot"), item == ember),
                                          ("불색", "tint", ("blue", "violet"), True)):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            for value in values if there else ():
                before = page.evaluate(look, .3)
                changed = options(n).get(key) != value
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value and (page.evaluate(look, .3) != before) == changed, (motion, value)
        assert page.locator('#inspector [aria-label="방향"]').count() == int(motion in turned), motion
        if motion in turned:
            for value in (90, 180, -45):
                before = page.evaluate(look, .4)
                set_field(page, "방향", value)
                assert options(n)["turn"] == value and page.evaluate(look, .4) != before, value
        for label in ("불빛 물듦", "어두운 테", "꼬리 길이", "높이"):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (motion, label)
        assert page.is_hidden("#kit-crop")
        shot(page, "burn-inspector-"+motion[5:])
    page.locator("#inspector .kit-motion select").first.select_option("loop")
    assert all(page.locator(f'#inspector [aria-label="{label}"]').count() == 0 for label in ("퍼짐", "양", "머무는 길이", "향하는 쪽", "보이는 쪽", "방향")) and page.locator('#inspector [aria-label="덩어리 굵기"]').count() == 1
    shot(page, "burn-inspector-loop")
    page.click("#undo")
    assert options(7)["motion"] == "burn.waft"
    # At the largest there is a word that some of it may be cut, and none any more once it is smaller.
    choose(1)
    for label in ("퍼짐", "덩어리 굵기", "전체 크기 (배)"):
        set_field(page, label, 2)
    assert page.is_visible("#kit-crop")
    shot(page, "burn-too-large")
    set_field(page, "전체 크기 (배)", 1)
    assert page.is_hidden("#kit-crop")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[1].options.spread===1&&vfxEasy.document.cues[7].options.life===1")
    assert doc(page)["cues"] == kept["cues"]
    # Another shape in its place keeps the colour, the size and where it goes, older fire the colour and the size, smoke the size; all are taken back as before.
    for n, item, motion, stays in ((0, layer, "burn.flare", ("tint", "size", "turn")), (1, "kit-fire-torn", "loop", ("tint", "size")), (5, "kit-smoke-curl", "loop", ("size",)), (6, "kit-flame-grain", "loop", ("tint", "size"))):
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
    page.fill("#document-name", "꺼지지 않은 자리")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"burn.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # every file has the notes on units and the credits in it, with 「fireball」 and 「fire/frost-breath」 among them
    origins = re.compile("파이어볼|숨결|불의 고리|화염 기둥|운석|회오리|화염 분사|화로|모닥불|횃불|폭발|유도 비행|추진 불꽃|소환|(?<!src/fx/)fire/(?!frost)|flame-pillar|flamethrower|brazier|campfire|torch|explosion|grenade|barrel|homing|jetpack|summon", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 24 and len(png) > 1000, (name, size, len(atlas["frames"]))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===8")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars of before, for a piece of an original and for the older fire on the same card, and one for the new fire
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["fire/flamethrower#fire-puff", "kit-fire-grain"])
    start(page, base)
    page.fill("#material-query", fork)
    page.click(f'#material-results [data-id="{fork}"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="blast"]').count() == 1 and "모양 3가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    for item, (title, _) in names.items():
        start(page, base, "&material="+item)
        assert ids() == [item] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "burn-link-"+item[9:])
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "공용 재료 불길")
    shot(page, "burn-skill-list")
    pick(fork, "burn.ring", {"tint": "blue"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "tint", "side")), cue["trigger"], cue["duration"]) == (fork, "burn.ring", "blue", "both", "contact", 1.7333), cue
    shot(page, "burn-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("불길 다섯 재료: 이름·ID·출처 17종으로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절, 방향과 보이는 쪽, 속불과 불씨 모양, 크게 하면 잘림 안내, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


def rock(browser, base, folder):
    """Stones that are cut out of rock, and the small ones that hop: found in both windows by name, by ID and by the twenty-two finished effects they are in, with the picture of their card as it was, seen alone, added, set, put in the place of each other and of the older stones, starred, kept, opened again, and written as sheets of their own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    hewn, pebble = "kit-rock-hewn", "kit-rock-pebble"
    names = {hewn: "깎은 바위", pebble: "튀는 돌멩이"}
    found = {hewn: ("지면 강타", "둔탁한 타격", "견인 광선", "벽면 충돌", "회오리바람", "덩굴 채찍", "폭포", "물 튀김", "impacts/ground-slam"),
             pebble: ("무거운 착지", "내려치기", "강한 베기", "화염 기둥", "운석 낙하", "지면 폭발", "흙 폭발", "천벌", "유도 비행", "바위 낙하", "지진", "대지 가시", "가시 지대", "뿌리 속박", "impacts/heavy-landing")}

    def find():
        for id, origins in found.items():
            for typed in (names[id], id):
                page.fill("#material-query", typed)
                assert ids()[0] == id, (typed, ids()[:4])
            shot(page, "rock-search-"+id[9:])
            for origin in origins:
                page.fill("#material-query", origin)
                page.click('#material-results [data-card="stone"]')
                if page.inner_text("#sample-title") != names[id]:
                    page.click(f'#sample-dialog [data-shape="{id}"]')
                page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=names[id])
                assert page.evaluate(INK, "#sample-preview") > 10, origin
                page.keyboard.press("Escape")

    def pick(item, motion, chosen, button):
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        assert page.is_visible('#sample-variants [data-choice="path"]') == (motion == "rock.spall"), motion
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        shot(page, motion.replace(".", "-"))
        page.click(button)
    # The card stands for what it stood for: without a word, by the words everybody types, and by the title of an effect whose own piece is there.
    for typed, shown in (("", "kit-stone-facet"), ("돌", "kit-stone-facet"), ("바위", "explosions/big-explosion#rocks"), ("지면 강타", "impacts/ground-slam#sim-grit"), ("무거운 착지", "impacts/heavy-landing#sim-grit"), ("운석 소환", "kit-stone-facet")):
        page.fill("#material-query", typed)
        assert page.get_attribute('#material-results [data-card="stone"]', "data-id") == shown, typed
    find()
    scene = ((hewn, "rock.heave", {}, 2.3), (hewn, "rock.heave", {"tint": "blue"}, 2.3), (hewn, "rock.spall", {"tint": "brown", "path": "left"}, 1.6666), (pebble, "rock.fling", {}, 2.2666), (pebble, "rock.fling", {"form": "cornered", "tint": "soil"}, 2.2666),
             (pebble, "rock.skip", {"tint": "violet"}, 1.4666), (hewn, "loop", {"tint": "grey"}, 2), (pebble, "loop", {"form": "cornered"}, 2))
    for n, (item, motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(item, motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == (item, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "rock-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]
    keys = {"돌 크기": "size", "퍼짐": "spread", "양": "amount", "머무는 길이": "life", "맞은 빛": "flash"}

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture, and one that a movement has no use for is not there.
    for n, (item, motion, _, length) in enumerate(scene):
        choose(n)
        for label, value in {"돌 크기": 1.6, "퍼짐": 1.4, "양": .5, "머무는 길이": 1.3, "맞은 빛": 0}.items():
            there = label == "돌 크기" or motion != "loop" and (label != "맞은 빛" or item == hewn)
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            if not there:
                continue
            at = .1 if label == "맞은 빛" else length-.15 if label == "머무는 길이" else .4  # how long they lie is seen when they go
            before = page.evaluate(look, at)
            set_field(page, label, value)
            assert options(n)[keys[label]] == value and page.evaluate(look, at) != before, (motion, label)
        for label, key, values, there in (("향하는 쪽", "path", ("right", "left"), motion == "rock.spall"), ("보이는 쪽", "side", ("near", "far", "both"), item == hewn and motion != "loop"), ("돌 모양", "form", ("round", "cornered", "chip"), item == pebble),
                                          ("돌색", "tint", ("violet", "brown", "grey", "blue", "soil", "ice"), True)):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            for value in values if there else ():
                before = page.evaluate(look, .3)
                changed = options(n).get(key) != value
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value and (page.evaluate(look, .3) != before) == changed, (motion, value)
        for label in ("불빛 물듦", "어두운 테", "꼬리 길이", "높이", "방향", "덩어리 굵기", "불색"):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (motion, label)
        assert page.is_hidden("#kit-crop")
        shot(page, f"rock-inspector-{n}")
    # At the largest there is a word that some of it may be cut, and none any more once it is smaller.
    choose(0)
    for label in ("퍼짐", "돌 크기", "전체 크기 (배)"):
        set_field(page, label, 2)
    assert page.is_visible("#kit-crop")
    shot(page, "rock-too-large")
    set_field(page, "전체 크기 (배)", 1)
    assert page.is_hidden("#kit-crop")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[0].options.spread===1&&vfxEasy.document.cues[7].options.size===1")
    assert doc(page)["cues"] == kept["cues"]
    # Another stone in its place keeps the colour and the size. An older one keeps the size, unless it is made for another one as the earth is, and a colour that it has too. All are taken back as before.
    for n, item, motion, stays in ((0, pebble, "rock.fling", ("tint", "size", "spread")), (3, hewn, "rock.heave", ("tint", "size", "spread")), (1, "kit-stone-facet", "loop", ("tint", "size")), (4, "kit-stone-chip", "loop", ("size",)), (5, "kit-earth-crumb", "loop", ("tint",))):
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
    page.fill("#document-name", "부서진 자리")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"rock.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # Nothing in a file says which finished effect a stone was taken out of. The notes on units and the credits, which are in every file, name 「fire/frost-breath」 and the like.
    origins = re.compile("강타|둔탁|벽면|견인|회오리|덩굴|폭포|튀김|내려치기|강한 베기|화염 기둥|운석|폭발|천벌|유도 비행|바위 낙하|지진|가시|뿌리|착지|ground-slam|blunt|bullet-impact|tractor|tornado|vine-whip|waterfall|water/splash|hammer|cleave|flame-pillar|meteor|explosion|smite|homing|boulder|quake|earth-spike|thorns|root-snare|landing", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 24 and len(png) > 1000, (name, size, len(atlas["frames"]))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===8")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars of before, for a piece of an original and for an older stone on the same card, and one for a new stone
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["impacts/ground-slam#sim-grit", "kit-stone-facet"])
    start(page, base)
    page.fill("#material-query", hewn)
    page.click(f'#material-results [data-id="{hewn}"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="stone"]').count() == 1 and "모양 3가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    for item, title in names.items():
        start(page, base, "&material="+item)
        assert ids() == [item] and not doc(page)["cues"], ids()
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
        shot(page, "rock-link-"+item[9:])
        page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "공용 재료 돌")
    shot(page, "rock-skill-list")
    pick(hewn, "rock.heave", {"tint": "blue"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "tint", "side")), cue["trigger"], cue["duration"]) == (hewn, "rock.heave", "blue", "both", "contact", 2.3), cue
    shot(page, "rock-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("깎은 바위와 튀는 돌멩이: 이름·ID·출처 22종으로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절, 맞은 빛과 돌 모양, 보이는 쪽과 향하는 쪽, 크게 하면 잘림 안내, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


def chip(browser, base, folder):
    """The small rhombus, a form of the hopping stone, and the clear ice, a colour of both stones: found in both windows by the name of the form and by the names and the IDs of the five finished effects it is in, with the picture of the card as it was; seen alone, added, set, changed for the other forms and back, put in the place of a splinter of ice and of the cut rock and theirs in its place, kept, opened again, exported, starred, linked, and in a skill."""
    page = new_page(browser)
    start(page, base)
    pebble, hewn, splinter, card = "kit-rock-pebble", "kit-rock-hewn", "kit-ice-splinter", '#material-results [data-card="stone"]'
    named = "t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame"
    # what stands for the card of the stones, by what is typed
    fronts = (("", "kit-stone-facet"), ("돌", "kit-stone-facet"), ("바위", "explosions/big-explosion#rocks"), ("석화", "status/petrified#sim-grit"), ("status/petrified", "kit-earth-crumb"), ("소환 등장", "spawn/summon-rise#sim-grit"), ("spawn/summon-rise", "kit-earth-crumb"),
              *((typed, pebble) for typed in ("마름모 조각", "튀는 돌멩이", pebble, "얼음 파열", "ice/ice-shatter", "얼음 가시", "ice/ice-spikes", "소환문", "spawn/spawn-portal")))

    def find():
        for typed, there in fronts:
            page.fill("#material-query", typed)
            page.wait_for_selector(card)
            assert page.get_attribute(card, "data-id") == there, (typed, page.get_attribute(card, "data-id"))
        page.fill("#material-query", "마름모 조각")
        shot(page, "chip-search")
        for origin in ("얼음 파열", "얼음 가시", "소환문", "소환 등장", "석화"):
            page.fill("#material-query", origin)
            page.click(card)
            page.wait_for_selector("#sample-dialog[open]")
            if page.inner_text("#sample-title") != "튀는 돌멩이":
                page.click(f'#sample-dialog [data-shape="{pebble}"]')
            page.wait_for_function(named, arg="튀는 돌멩이")
            assert page.evaluate(INK, "#sample-preview") > 10, origin
            page.keyboard.press("Escape")
        for kind, there in (("impacts", True), ("explosions", True), ("nature", True), ("water", False)):
            page.select_option("#material-family", kind)
            page.fill("#material-query", "마름모 조각")
            assert (page.locator(card).count() == 1) == there, kind
        page.select_option("#material-family", "")

    look_at = """async()=>{const c=document.querySelector('#sample-preview'),d=await crypto.subtle.digest('SHA-1',c.getContext('2d').getImageData(0,0,c.width,c.height).data);return [...new Uint8Array(d)].join();}"""

    def pick(motion, form, tint, button, name=None):
        page.fill("#material-query", "마름모 조각")
        page.click(f'#material-results [data-id="{pebble}"]')
        page.wait_for_function(named, arg="튀는 돌멩이")
        box = page.locator('#sample-variants [data-choice="form"]')
        assert box.locator("option").all_inner_texts() == ["둥근 돌", "모난 돌", "마름모 조각"] and box.input_value() == "round"
        assert page.locator('#sample-variants [data-choice="tint"] option').all_inner_texts() == ["보랏빛 돌", "흙빛 돌", "잿빛 돌", "푸른 돌", "흙덩이", "맑은 얼음"]
        for key, value in (("motion", motion), ("form", form), ("tint", tint)):
            before = page.evaluate(look_at)
            changes = page.input_value(f'#sample-variants [data-choice="{key}"]') != value
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
            if changes:
                page.wait_for_function("async b=>("+look_at+")().then(now=>now!==b)", arg=before)
        page.wait_for_function("s=>("+INK+")(s)>10", arg="#sample-preview")
        if name:
            shot(page, name)
        page.click(button)
    find()
    scene = (("rock.fling", "chip", "ice", 2.2666), ("rock.skip", "chip", "grey", 1.4666), ("loop", "chip", "blue", 2), ("rock.fling", "round", "ice", 2.2666))
    for n, (motion, form, tint, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(motion, form, tint, button, f"chip-preview-{n}")
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], *(cue["options"][k] for k in ("motion", "form", "tint")), cue["duration"]) == (pebble, motion, form, tint, length), cue
    shot(page, "chip-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]
    keys = {"돌 크기": "size", "퍼짐": "spread", "양": "amount", "머무는 길이": "life"}

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Every setting changes the picture, and the form and the colour go to every other one and back to the same cells.
    for n, (motion, form, tint, length) in enumerate(scene[:3]):
        choose(n)
        for label, value in {"돌 크기": 1.6, "퍼짐": 1.4, "양": .5, "머무는 길이": 1.3}.items():
            there = label == "돌 크기" or motion != "loop"
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            if there:
                at = length-.15 if label == "머무는 길이" else .4
                before = page.evaluate(look, at)
                set_field(page, label, value)
                assert options(n)[keys[label]] == value and page.evaluate(look, at) != before, (motion, label)
        for label, key, values in (("돌 모양", "form", ("round", "cornered", "chip")), ("돌색", "tint", ("violet", "brown", "grey", "blue", "soil", "ice"))):
            own, before, seen = options(n)[key], page.evaluate(look, .3), set()
            for value in values+(own,):
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value
                seen.add(page.evaluate(look, .3))
            assert page.evaluate(look, .3) == before and len(seen) == len(values), (motion, label)
        for label in ("맞은 빛", "보이는 쪽", "향하는 쪽", "불빛 물듦", "방향"):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (motion, label)
        assert page.is_hidden("#kit-crop")
        shot(page, f"chip-inspector-{n}")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[0].options.spread===1&&vfxEasy.document.cues[2].options.size===1")
    assert doc(page)["cues"] == kept["cues"]

    def replace(n, item):
        choose(n)
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], item])
        return doc(page)["cues"][n]
    # The clear ice stays what it is, in the cut rock and in the splinters and back again; the form is the usual one of the new material. All of it is taken back as before.
    for item, back in ((hewn, "ice"), (splinter, "ice"), ("kit-dust-roll", None)):
        now = replace(0, item)
        assert (now["options"]["tint"] == "ice") == (back == "ice") and all(now[k] == kept["cues"][0][k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        if back:
            again = replace(0, pebble)
            assert (again["options"]["tint"], again["options"]["motion"], again["options"]["form"]) == ("ice", "rock.fling", "round"), again
            page.click("#undo")
        page.click("#undo")
        assert doc(page)["cues"] == kept["cues"], item
    page.fill("#document-name", "깨진 조각")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"chip.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("파열|얼음 가시|소환|석화|ice-shatter|ice-spikes|spawn-portal|summon|petrified", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 24 and len(png) > 1000, (name, size, len(atlas["frames"]))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===4")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star of before stays, and the link of before opens the stone as it began.
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", [pebble])
    start(page, base)
    page.click("#material-favorites")
    assert page.locator(card).count() == 1 and page.get_attribute(card, "data-id") == pebble and page.inner_text("#material-total") == "1종", page.inner_text("#material-total")
    page.click("#material-favorites")
    start(page, base, "&material="+pebble)
    page.click(f'#material-results [data-id="{pebble}"]')
    page.wait_for_function(named, arg="튀는 돌멩이")
    assert page.input_value('#sample-variants [data-choice="form"]') == "round" and page.input_value('#sample-variants [data-choice="tint"]') == "grey"
    page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    pick("rock.fling", "chip", "ice", "#sample-add", "chip-skill-preview")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "form", "tint")), cue["trigger"], cue["duration"]) == (pebble, "rock.fling", "chip", "ice", "contact", 2.2666), cue
    shot(page, "chip-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("마름모 조각과 맑은 얼음: 이름·ID·출처 5종·분류로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절, 세 모양과 여섯 색을 오가며 같은 그림, 바위·얼음과 서로 교체, 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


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


def pearl(browser, base, folder):
    """The last of the water: the drop has the form of a pearl with a tail, and the drop, the clear bubble, the ring, the star and the snow are found by the three finished effects they were put back into. In both windows, with the cards as they were; the form seen alone, added, set, put in the place of another and another in its place, starred, kept, opened again, and written as sheets of its own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    drop, form = "kit-water-drop", '[data-choice="form"]'
    three = ("물거품", "물 분사", "부서지는 파도")
    found = {drop: ("drops", "물방울", three+("water/bubbles", "water/water-jet", "water/wave-crash")), "kit-water-bubble": ("bubbles", "맑은 거품", ("물거품",)), "kit-water-ring": ("ring", "파문", ("부서지는 파도",)),
             "kit-glint-star": ("stars", "별빛", ("부서지는 파도",)), "kit-drift-snow": ("snow", "눈송이", ("부서지는 파도",))}

    def find():
        for id, (card, title, origins) in found.items():
            for origin in origins:
                page.fill("#material-query", origin)
                page.click(f'#material-results [data-card="{card}"]')
                if page.inner_text("#sample-title") != title:
                    page.click(f'#sample-dialog [data-shape="{id}"]')
                page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
                assert page.evaluate(INK, "#sample-preview") > 10, origin
                page.keyboard.press("Escape")
        # The new form is found by its name, and is among the forms of the one drop there is.
        page.fill("#material-query", "꼬리 달린 구슬")
        assert ids()[0] == drop, ids()[:4]
        shot(page, "pearl-search")
        page.click(f'#material-results [data-id="{drop}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        names = page.locator(f"#sample-variants {form} option").all_inner_texts()
        assert [n.strip() for n in names] == ["맑은 방울", "걸쭉한 방울", "테가 밝은 방울", "꼬리 달린 구슬"], names
        page.keyboard.press("Escape")

    def pick(motion, chosen, button):
        page.fill("#material-query", drop)
        page.click(f'#material-results [data-id="{drop}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.input_value(f"#sample-variants {form}") == "clear"
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.evaluate(INK, "#sample-preview") > 10, (motion, chosen)
        shot(page, "pearl-"+motion.replace(".", "-"))
        page.click(button)
    # The cards stand for what they stood for, without a word and by the words everybody types.
    for card, typed, shown in (("drops", "물방울", drop), ("drops", "물", drop), ("bubbles", "물거품", "water/bubbles#bubble"), ("bubbles", "물", "kit-water-bubble"), ("stars", "별", "kit-glint-star"), ("stars", "부서지는 파도", "water/wave-crash#sim-star"), ("snow", "눈", "kit-ice-flake"), ("ring", "물", "kit-water-ring")):
        page.fill("#material-query", typed)
        assert page.get_attribute(f'#material-results [data-card="{card}"]', "data-id") == shown, (card, typed)
    find()
    scene = (("water.burst", {"form": "pearl"}, 1.2333), ("water.fall", {"form": "pearl", "tint": "acid"}, 1.9333), ("loop", {"form": "pearl", "tint": "blood"}, 2), ("water.burst", {}, 1.2333))
    for n, (motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"], cue["options"]["form"]) == (drop, motion, length, chosen.get("form", "clear")), cue
    shot(page, "pearl-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture of the new form too, and one that a movement has no use for is not there.
    ways = {"물의 굵기": ("size", 1.7), "퍼짐": ("spread", 1.5), "양": ("amount", .4), "늘어짐": ("tail", 2), "떨어진 자리": ("land", 0), "방향": ("turn", 60), "어두운 테": ("edge", 1)}
    there = {"water.burst": "size spread amount tail land turn edge", "water.fall": "size spread tail land edge", "loop": "size edge"}
    for n, (motion, _, length) in enumerate(scene[:3]):
        choose(n)
        for label, (key, value) in ways.items():
            held = page.locator(f'#inspector [aria-label="{label}"]').count()
            assert held == int(key in there[motion].split()), (motion, label, held)
            if held:
                # what stays on the floor and what is thrown wide shows once it has come down
                at = length*(.62 if motion == "water.burst" else .8) if key == "land" else .3 if motion == "water.burst" else length*.45
                before = page.evaluate(look, at)
                set_field(page, label, value)
                assert options(n)[key] == value and page.evaluate(look, at) != before, (motion, label)
        shown = {}
        for value in ("clear", "thick", "bright", "pearl"):
            page.select_option('#inspector [aria-label="방울 모양"]', value)
            assert options(n)["form"] == value
            shown[value] = page.evaluate(look, .25 if motion == "water.burst" else length*.45)
        assert len(set(shown.values())) == 4, (motion, len(set(shown.values())))
        shot(page, f"pearl-inspector-{n}")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("([a,b])=>vfxEasy.document.cues[0].options.spread===a&&vfxEasy.document.cues[2].options.size===b", arg=[kept["cues"][0]["options"]["spread"], kept["cues"][2]["options"]["size"]])
    assert doc(page)["cues"] == kept["cues"]
    # Another one in its place keeps the colour, and the movement where the other one knows it; taken back it is the pearl again.
    for n, item, motion in ((0, "kit-water-crown", "water.splash"), (1, "kit-water-bubble", "loop"), (2, "kit-water-ring", "loop")):
        choose(n)
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], item])
        was, now = kept["cues"][n], doc(page)["cues"][n]
        assert now["options"]["motion"] == motion and now["options"]["tint"] == was["options"]["tint"] and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page)["cues"] == kept["cues"]
    page.fill("#document-name", "남은 물")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"pearl.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # Nothing in a file says which finished effect the drop was taken out of.
    origins = re.compile("거품|분사|파도|bubbles|water-jet|wave-crash", re.I)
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
        page.wait_for_function("()=>vfxEasy.document.cues.length===4")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A drop that was kept before the form was there, without a word of it, is the clear one; a star for it and a link to it are as they were.
    old = json.loads(json.dumps(kept))
    old["cues"] = [old["cues"][3]]
    del old["cues"][0]["options"]["form"]
    start(page, base)
    page.set_input_files("#document-file", {"name": "old.guided.json", "mimeType": "application/json", "buffer": json.dumps(old).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues.length===1")
    assert doc(page)["cues"][0] == kept["cues"][3]
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", [drop, "water/wave-crash#sim-star"])
    start(page, base, "&material="+drop)
    assert ids() == [drop] and not doc(page)["cues"], ids()
    page.click("#material-favorites")
    page.fill("#material-query", "")
    assert sorted(ids()) == sorted([drop, "water/wave-crash#sim-star"]), ids()
    page.click("#material-favorites")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    pick("water.burst", {"form": "pearl", "tint": "venom"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "tint", "form")), cue["trigger"], cue["duration"]) == (drop, "water.burst", "venom", "pearl", "contact", 1.2333), cue
    shot(page, "pearl-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("물방울의 꼬리 달린 구슬: 모양 이름과 물거품·물 분사·부서지는 파도로 두 창에서 다섯 재료 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절과 네 모양, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 모양이 없던 저장본, 별표, 링크, 스킬에 추가", flush=True)


def flung(browser, base, folder):
    """The straight sparks and the sand that were put back into many finished effects: another look of the sparks and of the crumbs there were, and one more way for each. In both windows by the names of these, by the names, the IDs and the kind of the effects, with the cards as they were; seen alone, added, set, one put in the place of the other, starred, kept, opened again, and written as sheets of their own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    spark, sand, form = "kit-spark-streak", "kit-earth-crumb", '[data-choice="form"]'
    looks = {spark: ("sparks", "튀는 불티", ["얇아지는 선", "곧은 불티"]), sand: ("stone", "흙 알갱이", ["흙 알갱이", "모래 알갱이"])}
    found = {spark: ("방어막 충돌", "연소 소멸", "연쇄 번개", "impacts/shield-block", "spawn/dissolve-burn", "scifi/jetpack"), sand: ("석화", "무거운 착지", "status/petrified", "nature/root-snare", "impacts/heavy-landing")}
    ready = "t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame"

    def find():
        for id, origins in found.items():
            card, title, names = looks[id]
            for origin in origins:
                page.fill("#material-query", origin)
                page.click(f'#material-results [data-card="{card}"]')
                if page.inner_text("#sample-title") != title:
                    page.click(f'#sample-dialog [data-shape="{id}"]')
                page.wait_for_function(ready, arg=title)
                assert page.evaluate(INK, "#sample-preview") > 10, origin
                page.keyboard.press("Escape")
            # The new look is found by its name, and is among the looks of the one material there is.
            page.fill("#material-query", names[1])
            assert ids()[0] == id, ids()[:4]
            shot(page, "flung-search-"+card)
            page.click(f'#material-results [data-id="{id}"]')
            page.wait_for_function(ready, arg=title)
            assert [n.strip() for n in page.locator(f"#sample-variants {form} option").all_inner_texts()] == names
            page.keyboard.press("Escape")
        # Within a kind of effects, and with the part it plays.
        for kind, typed, id in (("impacts", "방어막 충돌", spark), ("status", "석화", sand)):
            page.select_option("#material-family", kind)
            page.fill("#material-query", typed)
            page.wait_for_function("c=>document.querySelector(`#material-results [data-card='${c}']`)", arg=looks[id][0])
            page.fill("#material-query", id)
            page.select_option("#material-family", "")
            assert ids() == [id], (kind, ids())

    def pick(id, motion, chosen, button):
        page.fill("#material-query", id)
        page.click(f'#material-results [data-id="{id}"]')
        page.wait_for_function(ready, arg=looks[id][1])
        assert page.input_value(f"#sample-variants {form}") == ("streak" if id == spark else "crumb")
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        # the lines of air have one look, and sand that nothing blasts out of the ground has no colour of fire
        assert page.locator(f"#sample-variants {form}:visible").count() == int(motion not in ("fall.ground", "wind.ground")), motion
        assert page.locator('#sample-variants [data-choice="tint"]:visible').count() == int(not (chosen.get("form") == "grit" and motion in ("loop", "crumb.settle"))), (motion, chosen)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.evaluate(INK, "#sample-preview") > 10, (motion, chosen)
        shot(page, "flung-"+motion.replace(".", "-")+("-"+chosen["form"] if "form" in chosen else ""))
        page.click(button)
    # The cards stand for what they stood for, without a word and by the words everybody types.
    for card, typed, there in (("sparks", "불티", "embers"), ("sparks", "되튐", "kit-blow-spark"), ("sparks", "방어막 충돌", "impacts/shield-block#sim-spark"), ("sparks", "impacts/shield-block", spark), ("stone", "모래", "kit-stone-facet"), ("stone", "돌", "kit-stone-facet"), ("stone", "nature/quake", "kit-rock-pebble"), ("stone", "석화", "status/petrified#sim-grit"), ("stone", "status/petrified", sand)):
        page.fill("#material-query", typed)
        assert page.get_attribute(f'#material-results [data-card="{card}"]', "data-id") == there, (card, typed)
    find()
    pick(spark, "wind.ground", {}, "#sample-cancel")
    scene = ((spark, "spark.hop", {"form": "dart"}, .7333), (spark, "sparks.fireball", {"form": "dart", "tint": "blue"}, .8333), (spark, "loop", {"form": "dart"}, 2),
             (sand, "crumb.settle", {"form": "grit"}, .9666), (sand, "crumb.ground", {"form": "grit", "tint": "violet"}, 3.0333), (sand, "loop", {"form": "grit"}, 2), (spark, "spark.hop", {}, .7333), (sand, "crumb.settle", {}, .9666))
    for n, (id, motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(id, motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"], cue["options"]["form"]) == (id, motion, length, chosen.get("form", "streak" if id == spark else "crumb")), cue
    shot(page, "flung-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture of the new look too, and one that a movement has no use for is not there.
    ways = {"덩어리 굵기": ("size", 1), "퍼짐": ("spread", 1.5), "양": ("amount", .4), "머무는 길이": ("life", .6)}
    for n, (id, motion, chosen, length) in enumerate(scene[:6]):
        choose(n)
        for label, (key, value) in ways.items():
            held = page.locator(f'#inspector [aria-label="{label}"]').count()
            assert held == int(key == "size" or motion != "loop"), (motion, label, held)
            if held:
                # a spark is as wide as it was asked to be, a grain half as large
                value = 2 if key == "size" and id == spark else value
                at = length*(.6 if key == "life" else .35)
                before = page.evaluate(look, at)
                set_field(page, label, value)
                assert options(n)[key] == value and page.evaluate(look, at) != before, (motion, label)
        name = "불티 모양" if id == spark else "알갱이 모양"
        page.wait_for_function("([l,n])=>document.querySelectorAll(`#inspector [aria-label='${l}']`).length===n", arg=["불색", int(not (id == sand and motion != "crumb.ground"))])
        seen = {}
        for value in (["streak", "dart"] if id == spark else ["crumb", "grit"]):
            page.select_option(f'#inspector [aria-label="{name}"]', value)
            assert options(n)["form"] == value
            seen[value] = page.evaluate(look, length*.3)
        assert len(set(seen.values())) == 2, motion
        shot(page, f"flung-inspector-{n}")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("([a,b])=>vfxEasy.document.cues[0].options.spread===a&&vfxEasy.document.cues[5].options.size===b", arg=[kept["cues"][0]["options"]["spread"], kept["cues"][5]["options"]["size"]])
    assert doc(page)["cues"] == kept["cues"]
    # Sand in the place of sparks and the other way round, and a stone in the place of sand: place, moment and colour stay, and taken back it is what it was.
    for n, item, motion, first in ((0, sand, "loop", "crumb"), (3, spark, "loop", "streak"), (4, "kit-rock-pebble", "rock.fling", None), (1, "kit-blow-spark", "blow.ahead", None)):
        choose(n)
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], item])
        was, now = kept["cues"][n], doc(page)["cues"][n]
        assert now["options"]["motion"] == motion and (first is None or now["options"]["form"] == first and now["options"]["tint"] == was["options"]["tint"]) and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page)["cues"] == kept["cues"]
    page.fill("#document-name", "쇳소리와 모래")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"flung.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # Nothing in a file says which finished effects they were found in.
    origins = re.compile("방어막|석화|착지|연소 소멸|shield-block|petrified|heavy-landing|dissolve-burn", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 6 and len(png) > 600, (name, size, len(atlas["frames"]), len(png))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===8")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Sparks and crumbs that were kept before there were looks, without a word of them, have the first one.
    old = json.loads(json.dumps(kept))
    old["cues"] = old["cues"][6:]
    for cue in old["cues"]:
        del cue["options"]["form"]
    start(page, base)
    page.set_input_files("#document-file", {"name": "old.guided.json", "mimeType": "application/json", "buffer": json.dumps(old).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues.length===2")
    assert doc(page)["cues"] == kept["cues"][6:]
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star and a link are as they were.
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", [spark, sand, "impacts/shield-block#sim-spark"])
    for id in (spark, sand):
        start(page, base, "&material="+id)
        assert ids() == [id] and not doc(page)["cues"], ids()
    page.click("#material-favorites")
    page.fill("#material-query", "")
    assert len(ids()) == 2 and "모양 3가지" in page.inner_text("#material-total"), (ids(), page.inner_text("#material-total"))
    page.click("#material-favorites")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    for id, motion, chosen, length in ((spark, "spark.hop", {"form": "dart", "tint": "green"}, .7333), (sand, "crumb.settle", {"form": "grit"}, .9666)):
        before = doc(page)
        page.get_by_role("button", name="맞았을 때 효과 추가").click()
        page.click("#picker-parts")
        if id == spark:
            find()
        pick(id, motion, chosen, "#sample-add")
        page.wait_for_selector("#picker", state="hidden")
        after = doc(page)
        cue = after["cues"][-1]
        assert after["cues"][:-1] == before["cues"] and (cue["effect"], cue["options"]["motion"], cue["options"]["form"], cue["trigger"], cue["duration"]) == (id, motion, chosen["form"], "contact", length), cue
    shot(page, "flung-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("곧은 불티와 모래 알갱이: 모양 이름, 완성 효과의 이름·출처·분류로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임마다 모든 조절과 두 모양, 서로 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 모양이 없던 저장본, 별표, 링크, 스킬에 추가", flush=True)


def billow(browser, base, folder):
    """The dust that is cut out of a depth: found in both windows by name, by ID and by the seven finished effects it is in, with the picture of the card as it was, seen alone, added, set, put in the place of the painted dust and smoke and taken back, starred, kept, opened again, and written as sheets of its own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    hewn, title, head = "kit-billow-hewn", "깎은 먼지", "lightning/lightning-strike#dust"
    found = ("지면 강타", "폭풍 구름", "어둠 폭발", "회오리바람", "간헐천", "폭포", "벽면 충돌", "shadow/dark-explosion", "impacts/ground-slam")

    def find():
        for typed in (title, hewn, "billow.hewn"):
            page.fill("#material-query", typed)
            assert ids()[0] == hewn, (typed, ids()[:4])
        shot(page, "billow-search")
        for origin in found:
            page.fill("#material-query", origin)
            page.click('#material-results [data-card="dust"]')
            if page.inner_text("#sample-title") != title:
                page.click(f'#sample-dialog [data-shape="{hewn}"]')
            page.wait_for_function("t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame", arg=title)
            assert page.evaluate(INK, "#sample-preview") > 10, origin
            page.keyboard.press("Escape")

    def pick(motion, chosen, button):
        page.fill("#material-query", hewn)
        page.click(f'#material-results [data-id="{hewn}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        assert page.is_visible('#sample-variants [data-choice="path"]') == (motion in ("dust.drive", "dust.trail", "fume.shove")), motion
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        shot(page, "billow-"+motion.replace(".", "-"))
        page.click(button)
    # The card stands for what it stood for: without a word, by the words everybody types, and by the word that is in the names of the clouds.
    for typed, shown in (("", head), ("흙먼지", head), ("구르는 먼지", "kit-dust-roll"), ("구름", "kit-dust-roll"), ("지진", "nature/quake#sim-dust")):
        page.fill("#material-query", typed)
        assert page.get_attribute('#material-results [data-card="dust"]', "data-id") == shown, (typed, page.get_attribute('#material-results [data-card="dust"]', "data-id"))
    find()
    scene = (("dust.heave", {}, 1.5666), ("dust.press", {"tint": "earth"}, 1.3333), ("dust.drive", {"tint": "silver", "path": "left"}, 1.3666), ("dust.ring", {"tint": "void"}, .9333), ("fume.burst", {"tint": "storm"}, 2.2333),
             ("fume.shove", {"tint": "earth", "path": "left"}, 2), ("fume.stream", {"tint": "foam"}, 2), ("loop", {"tint": "storm"}, 2))
    for n, (motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == (hewn, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    shot(page, "billow-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]

    def other(before, at):
        """Whether the picture becomes another one: eight large layers can take longer than one look."""
        return any(page.evaluate(look, at) != before for _ in range(12))
    keys = {"덩이 굵기": "size", "퍼짐": "spread", "양": "amount", "머무는 길이": "life", "속에서 비치는 빛": "flash"}

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture, and one that a movement has no use for is not there.
    for n, (motion, *_) in enumerate(scene):
        choose(n)
        for label, value in {"덩이 굵기": 1.6, "퍼짐": 1.4, "양": .5, "머무는 길이": 1.3, "속에서 비치는 빛": 0}.items():
            there = label == "덩이 굵기" or motion != "loop"
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            if not there:
                continue
            at = .4 if label != "속에서 비치는 빛" else .283 if motion == "fume.stream" else .1  # the one that keeps coming is lit at its ninth picture
            before = page.evaluate(look, at)
            set_field(page, label, value)
            assert options(n)[keys[label]] == value and other(before, at), (motion, label)
        for label, key, values, there in (("향하는 쪽", "path", ("right", "left"), motion in ("dust.drive", "dust.trail", "fume.shove")), ("보이는 쪽", "side", ("near", "far", "both"), motion == "dust.ring"), ("구름색", "tint", ("void", "ash", "foam", "silver", "earth", "storm"), True)):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            for value in values if there else ():
                before = page.evaluate(look, .4)
                if options(n).get(key) == value:
                    continue
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value and other(before, .4), (motion, value)
        assert page.locator('#inspector [aria-label="방향"]').count() == int(motion == "fume.stream"), motion
        for label in ("불빛 물듦", "어두운 테", "꼬리 길이", "높이"):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (motion, label)
        assert page.is_hidden("#kit-crop"), motion
        shot(page, "billow-inspector-"+motion.replace(".", "-"))
    # At the largest there is a word that some of it may be cut, and the work that was kept comes back as it was.
    choose(0)
    for label in ("퍼짐", "덩이 굵기", "전체 크기 (배)"):
        set_field(page, label, 2)
    assert page.is_visible("#kit-crop")
    shot(page, "billow-too-large")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[0].options.studioScale===1&&vfxEasy.document.cues[0].options.spread===1")
    assert doc(page)["cues"] == kept["cues"]
    # The painted dust and the painted smoke go the same way in its place, a stone goes its own; all are taken back as before.
    for n, item, motion in ((3, "kit-dust-roll", "dust.ring"), (0, "kit-dust-roll", "dust.heave"), (4, "kit-fume-cloud", "fume.burst"), (0, "kit-rock-hewn", "rock.heave")):
        choose(n)
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], item])
        was, now = kept["cues"][n], doc(page)["cues"][n]
        assert now["options"]["motion"] == motion and now["options"]["size"] == was["options"]["size"] and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page) == kept
    page.fill("#document-name", "무너진 자리")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"billow.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("지면 강타|폭풍 구름|어둠 폭발|회오리|간헐천|폭포|벽면|slam|storm-cloud|dark-explosion|tornado|geyser|waterfall|bullet-impact|nature/|impacts/|shadow/|water/|lightning/", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 28 and len(png) > 1000, (name, size, len(atlas["frames"]))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, origins.search(inside))
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===8")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars of before, for the painted dust and for a piece of an original on the same card, and one for the new dust
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["melee/hammer-smash#sim-dust", "kit-dust-roll"])
    start(page, base)
    page.fill("#material-query", hewn)
    page.click(f'#material-results [data-id="{hewn}"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="dust"]').count() == 1 and "모양 3가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    start(page, base, "&material="+hewn)
    assert ids() == [hewn] and not doc(page)["cues"], ids()
    page.click(f'#material-results [data-id="{hewn}"]')
    page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
    assert page.inner_text("#sample-title") == title and not doc(page)["cues"]
    shot(page, "billow-link")
    page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    page.fill("#material-query", "어둠 폭발")
    shot(page, "billow-skill-list")
    pick("dust.drive", {"tint": "void", "path": "left"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "tint", "path")), cue["trigger"], cue["duration"]) == (hewn, "dust.drive", "void", "left", "contact", 1.3666), cue
    shot(page, "billow-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("깎은 먼지: 이름·ID·출처 7종으로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 움직임 여덟의 모든 조절, 크게 하면 잘림 안내, 구르는 먼지·엉긴 연기·바위로 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


def scorch(browser, base, folder):
    """The floor that glows cell by cell and cools, one more way for the pressed floor there was. In both windows by its names, by the names and the IDs of the ten finished effects and by its own ID, with the card and the pieces of the finished effects as they were; seen alone, added, set, put in the place of the older floors and taken back, starred, kept, opened again, and written as sheets of their own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    floor, cool, title = "kit-floor-scorch", "scorch.cool", "눌린 자국"
    names = ["제자리에서 이어짐", "알알이 식음", "그을린 자국", "넓게 파인 그을음", "눌린 바닥"]
    pieces = {"폭발 통": "explosions/barrel-explosion#scorch", "소형 폭발": "explosions/grenade#scorch", "지면 폭발": "explosions/small-explosion#scorch", "대폭발": "explosions/big-explosion#scorch", "천둥 파동": "lightning/thunderclap#scorch",
              "연쇄 번개": "lightning/chain-lightning#scorch", "낙뢰": "lightning/lightning-strike#scorch", "전기 코일": "lightning/tesla-coil#scorch", "운석 낙하": "fire/meteor#crater", "유도 비행": floor}
    card = '#material-results [data-card="scorch"]'
    ready = "t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame"
    motions = '#sample-variants [data-choice="motion"]'

    def find():
        # Without a word and by the ID of an effect the pressed floor stands on the card, by the name of an effect the piece of that effect.
        page.fill("#material-query", "")
        assert page.get_attribute(card, "data-id") == floor
        for typed, there in [*pieces.items(), *((there.split("#")[0], floor) for there in pieces.values() if "#" in there), ("projectiles/homing-missile", floor)]:
            page.fill("#material-query", typed)
            assert page.get_attribute(card, "data-id") == there, typed
            page.click(card)
            if page.inner_text("#sample-title") != title:
                page.click(f'#sample-dialog [data-shape="{floor}"]')
            page.wait_for_function(ready, arg=title)
            assert page.evaluate(INK, "#sample-preview") > 10, typed
            page.keyboard.press("Escape")
        for typed in (title, names[1], floor, "floor.scorch"):
            page.fill("#material-query", typed)
            assert ids()[0] == floor, (typed, ids()[:4])
            shot(page, "scorch-search-"+str((title, names[1], floor, "floor.scorch").index(typed)))
        # Within the kind of its effects and with the part it plays.
        page.select_option("#material-family", "explosions")
        page.fill("#material-query", floor)
        assert ids() == [floor], ids()
        page.select_option("#material-family", "")

    def pick(motion, tint, button):
        page.fill("#material-query", floor)
        page.click(f'#material-results [data-id="{floor}"]')
        page.wait_for_function(ready, arg=title)
        assert [n.strip() for n in page.locator(motions+" option").all_inner_texts()] == names
        page.select_option(motions, motion)
        page.select_option('#sample-variants [data-choice="tint"]', tint)
        # It has one look, so there is none to ask for.
        assert page.locator('#sample-variants [data-choice="form"]:visible').count() == 0
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.evaluate(INK, "#sample-preview") > 10, motion
        shot(page, "scorch-"+motion.replace(".", "-")+"-"+tint)
        page.click(button)
    find()
    scene = ((cool, "fire", 3.2), (cool, "blue", 3.2), ("scorch.fireball", "fire", 4.9), ("scorch.rocket", "fire", 5.0666), ("scorch.ground", "violet", 3.2), ("loop", "green", 2))
    for n, (motion, tint, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(motion, tint, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["duration"]) == (floor, motion, tint, length) and "form" not in cue["options"], cue
    # A piece of a finished effect is added beside it as it was, with no setting of the pressed floor.
    page.fill("#material-query", "폭발 통")
    page.click(card)
    page.click("#sample-add")
    page.wait_for_function("()=>vfxEasy.document.cues.length===7")
    drawn(page)
    piece = json.dumps(doc(page)["cues"][-1])
    assert "scorch" in piece and "kit-floor" not in piece, piece[:900]
    shot(page, "scorch-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture of the new way; the older ones have the settings they had.
    ways = {"덩어리 굵기": ("size", 1.6), "퍼짐": ("spread", .5), "양": ("amount", .3), "머무는 길이": ("life", .6)}
    has = {cool: set(ways), "loop": {"덩어리 굵기"}}
    for n, (motion, tint, length) in enumerate(scene):
        choose(n)
        for label, (key, value) in ways.items():
            held = page.locator(f'#inspector [aria-label="{label}"]').count()
            assert held == int(label in has.get(motion, {"덩어리 굵기", "머무는 길이"})), (motion, label, held)
            if held and n in (0, 2, 5):
                before = page.evaluate(look, 1)
                set_field(page, label, value)
                assert options(n)[key] == value and page.evaluate(look, 1) != before, (motion, label)
        if n == 0:
            assert doc(page)["cues"][0]["duration"] < 3.2, "a shorter stay is a shorter layer"
            for value in ("blue", "violet", "green"):
                before = page.evaluate(look, .4)
                page.select_option('#inspector [aria-label="불색"]', value)
                assert options(0)["tint"] == value and page.evaluate(look, .4) != before, value
        assert page.locator('#inspector [aria-label*="모양"]').count() == 0 and page.is_hidden("#kit-crop"), motion
        shot(page, f"scorch-inspector-{n}")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[0].options.spread===1&&vfxEasy.document.cues[0].options.tint==='fire'&&vfxEasy.document.cues[5].options.size===1")
    assert doc(page)["cues"] == kept["cues"]
    # An older way made the new one within the layer, and a crack in the place of the floor: place, moment and colour stay, and taken back it is what it was.
    choose(4)
    page.locator("#inspector .kit-motion select").first.select_option(cool)
    now = doc(page)["cues"][4]
    assert now["options"]["motion"] == cool and now["options"]["tint"] == "violet" and all(now[k] == kept["cues"][4][k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
    page.click("#undo")
    assert doc(page)["cues"] == kept["cues"]
    for n, item in ((0, "kit-floor-crack"), (6, floor)):
        choose(n)
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        if item == floor:
            page.select_option(motions, cool)
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], item])
        now = doc(page)["cues"][n]
        assert (item != floor or now["options"]["motion"] == cool) and "assembly" not in now["options"] and all(now[k] == kept["cues"][n][k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page)["cues"] == kept["cues"]
    # The largest there is does not touch the edge of its picture in the usual size of the layer; twice as large it may, and that is said.
    choose(0)
    for label in ("덩어리 굵기", "퍼짐"):
        set_field(page, label, 2)
    assert page.is_hidden("#kit-crop")
    shot(page, "scorch-largest")
    page.click("#undo")
    page.click("#undo")
    assert doc(page)["cues"] == kept["cues"]
    page.fill("#document-name", "달아오른 자리")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"scorch.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # Nothing in the file of a separate floor says which finished effects it was found in; the piece of the barrel does.
    origins = re.compile("폭발|운석|번개|낙뢰|전기 코일|천둥|유도 비행|explosion|grenade|meteor|lightning|tesla|thunderclap|homing", re.I)
    page.click("#layer-export")
    for n, (button, id) in enumerate([("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]):
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 24 and len(png) > 1000, (name, size, len(atlas["frames"]), len(png))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert n > 5 or not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===7")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star and a link are as they were.
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", [floor, "explosions/barrel-explosion#scorch"])
    start(page, base, "&material="+floor)
    assert ids() == [floor] and not doc(page)["cues"], ids()
    page.click("#material-favorites")
    page.fill("#material-query", "")
    assert ids() == [floor] and "모양 2가지" in page.inner_text("#material-total"), (ids(), page.inner_text("#material-total"))
    page.click("#material-favorites")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    pick(cool, "violet", "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], cue["options"]["motion"], cue["options"]["tint"], cue["trigger"], cue["duration"]) == (floor, cool, "violet", "contact", 3.2), cue
    shot(page, "scorch-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("알알이 식는 탄 바닥: 이름·완성 효과의 이름과 출처·ID로 두 창에서 검색, 카드 대표 그림과 완성 효과 조각 그대로, 단독 미리보기, 추가, 모든 조절과 불색, 움직임 바꾸기·교체와 되돌리기, 가장 크게, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


def cloud(browser, base, folder):
    """The cloud that carries its fire, and the later looks of the ball and the ember: found in both windows by their names, their IDs and the seven finished effects they are in, the two spirits among them, with the pictures of the cards as they were; seen alone, added beside a piece of a finished effect, set, put in the place of other fire and smoke and taken back, opened from a work that says nothing of a look, starred, kept, and written as sheets of their own and as one."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    cloud, puff, ember = ("kit-burn-"+k for k in ("cloud", "puff", "ember"))
    names = {cloud: ("불 품은 구름", "blast"), puff: ("식는 불방울", "blast"), ember: ("깜박이는 불씨", "embers")}
    looks = {cloud: ("연기 명암", ["부드럽게", "층으로 나눠"]), puff: ("불방울 모양", ["둥근 덩이", "테가 짙은 덩이", "뜯긴 덩이"]), ember: ("불씨 모양", ["십자", "작은 점", "불붙은 조각"])}
    ways = {cloud: ["제자리에서 이어짐", "말려 오르며 식음", "기둥으로 이어 오름"], puff: ["제자리에서 이어짐", "돌다가 튕겨 나감", "끝에서 말려 오름", "바닥에 남아 탐", "날아가는 조각에서 흘림"]}
    found = {cloud: ("대폭발", "대형 구름 폭발", "explosions/nuke"), puff: ("떠다니는 해골", "도깨비불", "폭발 통", "critters/wisp"), ember: ("지면 폭발", "운석 낙하", "explosions/big-explosion")}
    said = {cloud: ("불 품은 구름", "버섯구름", "말려 오르며 식음", cloud, "burn.cloud"), puff: ("테가 짙은 덩이", "뜯긴 덩이", "날아가는 조각에서 흘림", puff)}
    ready = "t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame"

    def find():
        # What the cards showed for a word everybody types, and for the title of an effect whose own piece is there, they show still.
        for typed, card, shown in (("", "embers", "kit-spark-ember"), ("", "blast", "kit-fire-grain"), ("불", "blast", "kit-fire-grain"), ("연기", "smoke", "lightning/lightning-strike#smoke"), ("화염 분사", "blast", "fire/flamethrower#fire-puff")):
            page.fill("#material-query", typed)
            assert page.get_attribute(f'#material-results [data-card="{card}"]', "data-id") == shown, (typed, page.get_attribute(f'#material-results [data-card="{card}"]', "data-id"))
        for id, words in said.items():
            for typed in words:
                page.fill("#material-query", typed)
                assert ids()[0] == id, (typed, ids()[:4])
            shot(page, "cloud-search-"+id[9:])
        # The lump that burns has a card of its own from the finished effects, and the ember that looks so comes with it.
        page.fill("#material-query", "불붙은 조각")
        assert page.get_attribute('#material-results [data-card="embers"]', "data-id") == ember, ids()[:4]
        shot(page, "cloud-search-chunk")
        for id, origins in found.items():
            title, card = names[id]
            for origin in origins:
                page.fill("#material-query", origin)
                page.click(f'#material-results [data-card="{card}"]')
                if page.inner_text("#sample-title") != title:
                    page.click(f'#sample-dialog [data-shape="{id}"]')
                page.wait_for_function(ready, arg=title)
                assert page.evaluate(INK, "#sample-preview") > 10, origin
                page.keyboard.press("Escape")

    def pick(item, motion, chosen, button):
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.wait_for_function(ready, arg=names[item][0])
        assert [n.strip() for n in page.locator('#sample-variants [data-choice="form"] option').all_inner_texts()] == looks[item][1], item
        if item in ways:
            assert [n.strip() for n in page.locator('#sample-variants [data-choice="motion"] option').all_inner_texts()] == ways[item], item
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.evaluate(INK, "#sample-preview") > 10, motion
        shot(page, "cloud-"+"-".join([motion.replace(".", "-"), *chosen.values()]))
        page.click(button)
    find()
    scene = ((cloud, "burn.roll", {}, 3.0666), (cloud, "burn.roll", {"form": "cel", "tint": "blue"}, 3.0666), (cloud, "burn.stem", {"form": "cel"}, 2), (cloud, "loop", {"tint": "violet"}, 2),
             (puff, "burn.toss", {"form": "rimmed"}, 1.0333), (puff, "burn.linger", {"form": "shred", "tint": "green"}, 2.5333), (ember, "burn.waft", {"form": "chunk"}, 2.2666))
    for n, (item, motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(item, motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["duration"]) == (item, motion, length) and all(cue["options"][k] == v for k, v in chosen.items()), cue
    # A piece of a finished effect is added beside them as it was: the lump that burns, as the barrel throws it.
    page.fill("#material-query", "explosions/barrel-explosion#sim-brand")
    page.click('#material-results [data-id="explosions/barrel-explosion#sim-brand"]')
    page.click("#sample-add")
    page.wait_for_function("()=>vfxEasy.document.cues.length===8")
    drawn(page)
    piece = json.dumps(doc(page)["cues"][-1])
    assert "sim-brand" in piece and "kit-" not in piece, piece[:900]
    shot(page, "cloud-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture, and one that a movement has no use for is not there.
    keys = {"덩어리 굵기": ("size", 1.6), "퍼짐": ("spread", 1.4), "양": ("amount", .5), "머무는 길이": ("life", 1.3)}
    for n, (item, motion, chosen, _) in enumerate(scene):
        choose(n)
        for label, (key, value) in keys.items():
            there = motion != "loop" or key == "size"
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            if there:
                before = page.evaluate(look, .4)
                set_field(page, label, value)
                assert options(n)[key] == value and page.evaluate(look, .4) != before, (motion, label)
        for label, (name, _) in ((looks[i][0], looks[i]) for i in looks):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(name == looks[item][0]), (motion, label)
        values = {cloud: ("soft", "cel"), puff: ("round", "rimmed", "shred"), ember: ("cross", "dot", "chunk")}[item]
        for label, key, values, there in ((looks[item][0], "form", values, True), ("보이는 쪽", "side", ("near", "far", "both"), motion == "burn.roll"), ("불색", "tint", ("green", "violet", "blue"), True)):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == int(there), (motion, label)
            for value in values if there else ():
                before, changed = page.evaluate(look, .5), options(n).get(key) != value
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value and (page.evaluate(look, .5) != before) == changed, (motion, value)
        for label in ("불빛 물듦", "어두운 테", "꼬리 길이", "방향", "향하는 쪽", "높이"):
            assert page.locator(f'#inspector [aria-label="{label}"]').count() == 0, (motion, label)
        assert page.is_hidden("#kit-crop"), motion
        shot(page, f"cloud-inspector-{n}")
    # At the largest the picture still holds it. With the whole layer twice as large it does not, and that is said until it is smaller.
    choose(0)
    for label in ("퍼짐", "덩어리 굵기"):
        set_field(page, label, 2)
    assert page.is_hidden("#kit-crop")
    set_field(page, "전체 크기 (배)", 2)
    assert page.is_visible("#kit-crop")
    shot(page, "cloud-too-large")
    set_field(page, "전체 크기 (배)", 1)
    assert page.is_hidden("#kit-crop")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[0].options.spread===1&&vfxEasy.document.cues[6].options.life===1&&vfxEasy.document.cues[6].options.form==='chunk'")
    assert doc(page)["cues"] == kept["cues"]
    # In the place of each other and of older fire the colour and the size stay, in the place of smoke the size; all are taken back as before.
    for n, item, stays in ((1, puff, ("tint", "size")), (4, cloud, ("tint", "size")), (0, "kit-fume-cloud", ("size",)), (6, "kit-spark-ember", ("tint", "size")), (7, cloud, ())):
        choose(n)
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", item)
        page.click(f'#material-results [data-id="{item}"]')
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], item])
        was, now = kept["cues"][n], doc(page)["cues"][n]
        assert all(now["options"][k] == was["options"][k] for k in stays) and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
        page.click("#undo")
        assert doc(page)["cues"] == kept["cues"]
    page.fill("#document-name", "속이 붉은 하늘")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"cloud.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    # Nothing in the file of a separate material says which finished effects it was found in; the piece of the barrel does.
    origins = re.compile("폭발|운석|해골|도깨비|explosion|nuke|meteor|skull|wisp|barrel", re.I)
    page.click("#layer-export")
    for n, (button, id) in enumerate([("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]):
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= (20 if n == 7 else 24) and len(png) > 1000, (name, size, len(atlas["frames"]), len(png))
        # None of them is cut: nothing speaks of it, in the sheets or beside them.
        assert "cutFrames" not in z.read("atlas.json").decode() and page.is_hidden("#export-room"), name
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert n > 6 or not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===8")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A work that was saved before the balls had more than one look says nothing of it. It opens as the round ones, and its picture is the same.
    start(page, base)
    old = json.loads(json.dumps(work))
    old["cues"] = [old["cues"][5]]
    old["cues"][0]["options"]["form"] = "round"
    shown_as = []
    for silent in (False, True):
        if silent:
            del old["cues"][0]["options"]["form"]
        old["name"] = f"saved {silent}"
        page.set_input_files("#document-file", {"name": f"old-{silent}.guided.json", "mimeType": "application/json", "buffer": json.dumps(old).encode()})
        page.wait_for_function("n=>vfxEasy.document.name===n&&vfxEasy.document.cues.length===1", arg=old["name"])
        drawn(page)
        shown_as.append(page.evaluate(look, .4))
        assert doc(page)["cues"][0]["options"].get("form", "round") == "round"
    assert shown_as[0] == shown_as[1]
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars of before, for a piece and for an older fire on the same card, and one for the cloud
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["fire/flamethrower#fire-puff", puff])
    start(page, base)
    page.fill("#material-query", cloud)
    page.click(f'#material-results [data-id="{cloud}"]')
    page.click("#sample-star")
    page.click("#sample-cancel")
    start(page, base)
    page.click("#material-favorites")
    assert page.locator('#material-results [data-card="blast"]').count() == 1 and "모양 3가지" in page.inner_text("#material-total"), page.inner_text("#material-total")
    page.click("#material-favorites")
    start(page, base, "&material="+cloud)
    assert ids() == [cloud] and not doc(page)["cues"], ids()
    page.click(f'#material-results [data-id="{cloud}"]')
    page.wait_for_function(ready, arg="불 품은 구름")
    shot(page, "cloud-link")
    page.keyboard.press("Escape")
    page.context.close()

    # The same in the window that adds to a skill.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    pick(cloud, "burn.roll", {"form": "cel"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "form", "side")), cue["trigger"], cue["duration"]) == (cloud, "burn.roll", "cel", "both", "contact", 3.0666), cue
    shot(page, "cloud-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("불 품은 구름과 불방울·불씨의 새 모양: 이름·ID·출처 7종으로 두 창에서 검색, 카드 대표 그림 그대로, 단독 미리보기, 추가, 완성 효과 조각 그대로, 모든 조절과 모양, 크게 하면 잘림 안내, 교체와 되돌리기, 모양이 없던 저장본, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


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


def trace(browser, base, folder):
    """What a weapon and a bolt leave on the way they went: pieces of the finished effects that one brush paints. In both windows they are found by what they are, the marks and dots of a weapon on one card and the line of a bolt on that of the bolts, and the window says how many pictures there are and when the blow lands; seen alone, added, set, turned, put in the place of each other and back, saved, opened and exported; a bolt and what is left of it go the same way with the same seed; a star and a link of before lead to them."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    card = lambda name: page.get_attribute(f'#material-results [data-card="{name}"]', "data-id")
    piece = lambda id: "extracted-"+id.split("/")[1].replace("#", "-")
    hammer, sword, dots, spear = "melee/hammer-smash#smear", "melee/heavy-cleave#arc", "melee/heavy-cleave#trace", "melee/spear-sweep#slash"
    bolt, cooling, spent, claw = "lightning/lightning-strike#bolt", "lightning/lightning-strike#cooling", "lightning/chain-lightning#trace", "melee/claw-swipe#trace"

    def find():
        for name, front, words in (("slash", "kit-blade-cut", ("무기 자국", "무기 궤적", "휘두른 자국", "베기 자국")), ("slash", hammer, ("내려친 자국",)), ("slash", spear, ("창 자국",)), ("slash", "kit-blade-echo", ("지나간 길",)), ("slash", claw, ("궤적 점",)), ("crackle", cooling, ("지나간 번개", "번개 잔광", "번개 자국", "꺼져 가는 번개")), ("crackle", bolt, ("되꽂히는 번개",))):
            for typed in words:
                page.fill("#material-query", typed)
                assert page.locator("#material-results .library-open").first.get_attribute("data-card") == name and card(name) == front, (typed, ids()[:4])
            shot(page, f"trace-search-{name}-{front.split('#')[-1]}")
        # The tails still have a card, and the word leads to the three that left it as well.
        page.fill("#material-query", "꼬리")
        assert page.locator("#material-results .library-open").first.get_attribute("data-card") == "trail" and card("crackle") == spent and card("slash") in (dots, claw), ids()[:4]

    def look_at(id, name, says):
        page.fill("#material-query", id)
        page.click(f'#material-results [data-id="{id}"]')
        page.wait_for_function("([t,s])=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-note').textContent.includes(s)", arg=[name, says])
        page.wait_for_function(f"s=>({INK})(s)>10", arg="#sample-preview")
    find()
    # The marks of the weapons and their dots stand on one card, the lines of the bolts on another.
    look_at(hammer, "번짐", "0.15초 만에 바닥에 닿고 모두 7장")
    assert page.locator("#sample-dialog [data-shape]").count() == 17 and all(page.locator(f'#sample-dialog [data-shape="{id}"]').count() == 1 for id in (hammer, sword, dots, spear, claw))
    page.click(f'#sample-dialog [data-shape="{dots}"]')
    page.wait_for_function("()=>document.querySelector('#sample-title').textContent==='자취'&&document.querySelector('#sample-note').textContent.includes('날 끝이 지나간 길')")
    shot(page, "trace-weapons")
    page.keyboard.press("Escape")
    look_at(cooling, "식어 가는 전류", "시드를 같게 두면")
    assert page.locator("#sample-dialog [data-shape]").count() == 27 and page.locator(f'#sample-dialog [data-shape="{spent}"]').count() == 1
    shot(page, "trace-bolts")
    page.keyboard.press("Escape")
    scene = ((hammer, "번짐", "쐐기 모양", 7), (sword, "호", "0.1초 만에", 11), (dots, "자취", "모두 13장", 13), (spear, "베기", "납작하고 긴 호", 19), (bolt, "낙뢰 줄기", "위에서 아래로 훑습니다", 22), (cooling, "식어 가는 전류", "모두 23장", 23), (spent, "자취", "한 칸짜리 선", 13))
    for n, (id, name, says, frames) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            look_at(id, name, says)
            page.click(button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert cue["effect"] == piece(id) and abs(cue["duration"]*30-frames) < .01, cue
    shot(page, "trace-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    # The bolt and the line that is left of it are added with the same seed.
    assert kept["cues"][4]["options"]["seed"] == kept["cues"][5]["options"]["seed"]
    look = LOOK

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # What can be changed changes the picture: the colour, how strong and how large it is, its way and its pace, and the way a bolt takes.
    for n, (id, *_rest) in enumerate(scene):
        choose(n)
        for label, key, value in (("재료 색상", "color", "#66aaff"), ("불투명도", "opacity", .5), ("배치 배율", "scale", 1.5), ("회전 (°)", "rotation", -90), ("재생 속도", "speed", .5), *((("레이어 시드", "seed", 42),) if id in (bolt, cooling, spent) else ())):
            before = page.evaluate(look, .1)
            if key == "seed":
                if page.is_hidden("#vfx-seed"):
                    page.click("#vfx-seed-toggle")
                page.fill("#vfx-seed", str(value))
                page.click("#vfx-seed-apply")
                page.wait_for_function("([id,v])=>vfxEasy.document.cues.find(c=>c.id===id).options.seed===v", arg=[track[n], value])
            else:
                set_field(page, label, value)
            cue = doc(page)["cues"][n]
            assert (cue["options"] | cue["placement"])[key] == value and page.evaluate(look, .1) != before, (id, label)
    shot(page, "trace-set")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("()=>vfxEasy.document.cues[6].options.speed===1&&vfxEasy.document.cues[0].options.opacity===1")
    assert doc(page)["cues"] == kept["cues"]
    # In the place of one of its kind, or of the material with settings, the layer stays where and when it was, and it is taken back as before.
    for n, item, effect in ((0, "kit-blade-cut", "kit-blade-cut"), (2, claw, piece(claw)), (3, sword, piece(sword)), (5, "kit-volt-arc", "kit-volt-arc"), (6, cooling, piece(cooling))):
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
    page.fill("#document-name", "지나간 선")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"trace.guided.json"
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
        page.wait_for_function("()=>vfxEasy.document.cues.length===7")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # Stars given when the three lay among the tails, and a link to each.
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", [spent, dots])
    start(page, base)
    page.click("#material-favorites")
    assert sorted(ids()) == sorted([spent, dots]), ids()
    page.click("#material-favorites")
    for id, name in ((spent, "자취"), (dots, "자취"), (claw, "자취"), (hammer, "번짐")):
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
    look_at(sword, "호", "모두 11장")
    page.click("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"] and (after["cues"][-1]["effect"], after["cues"][-1]["trigger"]) == (piece(sword), "contact"), after["cues"][-1]
    shot(page, "trace-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("무기 자국, 길의 점, 번개가 지나간 선: 두 창에서 하는 일로 검색, 베기 자국과 방전 카드에 모인 조각, 장 수와 닿는 때 안내, 단독 미리보기, 추가, 색·세기·크기·방향·속도·시드, 교체와 되돌리기, 저장·새로고침·출력·다시 열기, 전에 준 별표와 링크", flush=True)


def tar(browser, base, folder):
    """The drop of tar out of the hands and the tendrils of the shadow, and three small things that were there already: the drops of melting ice in two pieces, the small cross that thins out as a star, and two flames that run into one in the fire of logs. In both windows they are found by what they are; the drop seen alone in both its forms, added, set, put in the place of water and water in its place, starred, linked to, kept, opened again, and written as sheets of its own and as one with the pieces."""
    page = new_page(browser)
    start(page, base)
    ids = lambda: page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.id)")
    card = lambda name: page.get_attribute(f'#material-results [data-card="{name}"]', "data-id")
    drop, form, frozen, nova = "kit-tar-drop", '[data-choice="form"]', "ice/freeze#bits-draw", "ice/frost-nova#bits-draw"

    def find():
        for name, front, words in (("drops", drop, ("그림자 방울", "타르", "먹물", "검은 방울", "끈적한 방울", "점액", "진액", "그림자 손", "그림자 촉수", "꼬리가 가는 방울")), ("shards", nova, ("녹는 방울", "녹아 떨어지는 방울", "얼음물")), ("drops", "kit-water-drop", ("녹는 방울", "떨어지는 방울", "얼음물")),
                                   ("stars", "kit-glint-star", ("작은 십자", "옅어지는 십자", "십자 반짝임")), ("flame", "kit-burn-log", ("불길 이음", "이어진 불길", "합쳐지는 불꽃"))):
            for typed in words:
                page.fill("#material-query", typed)
                assert card(name) == front, (typed, ids()[:4])
            shot(page, f"tar-search-{name}-{front.split('#')[0].replace('/', '-')}")
        # Water is what the card stands for by the words everybody types; the new drop is beside it.
        for typed in ("물방울", "방울"):
            page.fill("#material-query", typed)
            assert card("drops") == "kit-water-drop", typed
        page.click('#material-results [data-card="drops"]')
        assert page.locator("#sample-dialog [data-shape]").count() == 3 and page.locator(f'#sample-dialog [data-shape="{drop}"]').count() == 1
        page.click(f'#sample-dialog [data-shape="{drop}"]')
        page.wait_for_function("()=>document.querySelector('#sample-title').textContent==='그림자 방울'&&document.querySelector('#sample-description').textContent.includes('빛이 통하지 않는')&&document.querySelector('#sample-preview').dataset.frame")
        names = page.locator(f"#sample-variants {form} option").all_inner_texts()
        assert [n.strip() for n in names] == ["뭉툭한 방울", "꼬리가 가는 방울"], names
        page.keyboard.press("Escape")
        # The notes say what the words promise.
        for typed, id, says in (("작은 십자", "kit-glint-star", "작은 십자 모양"), ("불길 이음", "kit-burn-log", "가까운 불혀끼리 이어져"), ("녹는 방울", nova, "1.6초부터는"), (frozen, frozen, "녹은 물방울도 몇 개")):
            page.fill("#material-query", typed)
            page.click(f'#material-results [data-id="{id}"]')
            page.wait_for_function("s=>['#sample-description','#sample-note'].some(q=>document.querySelector(q).textContent.includes(s))", arg=says)
            page.wait_for_function(f"s=>({INK})(s)>2", arg="#sample-preview")
            shot(page, "tar-note-"+id.split("#")[0].replace("/", "-"))
            page.keyboard.press("Escape")

    def pick(motion, chosen, button):
        page.fill("#material-query", "그림자 방울")
        page.click(f'#material-results [data-id="{drop}"]')
        page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
        assert page.input_value(f"#sample-variants {form}") == "blunt"
        page.select_option('#sample-variants [data-choice="motion"]', motion)
        for key, value in chosen.items():
            page.select_option(f'#sample-variants [data-choice="{key}"]', value)
        page.wait_for_function(f"s=>document.querySelector(s).dataset.frame&&({INK})(s)>10", arg="#sample-preview")
        shot(page, "tar-"+motion.replace(".", "-"))
        page.click(button)
    find()
    scene = (("tar.leap", {}, 1.3), ("tar.wring", {"form": "tailed", "tint": "acid"}, 1.5), ("loop", {"tint": "blood"}, 2), ("tar.leap", {"form": "tailed"}, 1.3))
    for n, (motion, chosen, length) in enumerate(scene):
        for button in ("#sample-cancel", "#sample-add"):
            pick(motion, chosen, button)
            assert button == "#sample-add" or len(doc(page)["cues"]) == n
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert (cue["effect"], cue["options"]["motion"], cue["options"]["form"], cue["options"]["tint"], cue["duration"]) == (drop, motion, chosen.get("form", "blunt"), chosen.get("tint", "shadow"), length), cue
    for n, (id, frames) in enumerate(((frozen, 100), (nova, 68))):
        page.fill("#material-query", id)
        page.click(f'#material-results [data-id="{id}"]')
        page.wait_for_function(f"s=>({INK})(s)>2", arg="#sample-preview")
        page.click("#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=5+n)
        drawn(page)
        cue = doc(page)["cues"][-1]
        assert cue["effect"] == "extracted-"+id.split("/")[1].replace("#", "-") and abs(cue["duration"]*30-frames) < .01, cue
    shot(page, "tar-scene")
    kept = doc(page)
    track = [c["id"] for c in kept["cues"]]
    look = LOOK
    options = lambda n: doc(page)["cues"][n]["options"]

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Each setting changes the picture, and one that a movement has no use for is not there.
    ways = {"방울 크기": ("size", 1), "퍼짐": ("spread", 1.6), "양": ("amount", .4), "늘어짐": ("tail", 2), "떨어진 자리": ("land", 0), "방향": ("turn", 60)}
    there = {"tar.leap": "size spread amount tail land turn", "tar.wring": "size spread amount tail land", "loop": "size"}
    for n, (motion, _, length) in enumerate(scene[:3]):
        choose(n)
        for label, (key, value) in ways.items():
            held = page.locator(f'#inspector [aria-label="{label}"]').count()
            assert held == int(key in there[motion].split()), (motion, label, held)
            if held:
                at = length*.7 if key == "land" else .3 if motion == "tar.leap" else length*.45
                before = page.evaluate(look, at)
                set_field(page, label, value)
                assert options(n)[key] == value and page.evaluate(look, at) != before, (motion, label)
        for label, key, values in (("방울 모양", "form", ("blunt", "tailed")), ("방울색", "tint", ("shadow", "water", "acid", "venom", "blood"))):
            shown = set()
            for value in values:
                page.select_option(f'#inspector [aria-label="{label}"]', value)
                assert options(n)[key] == value
                shown.add(page.evaluate(look, .3 if motion == "tar.leap" else length*.45))
            assert len(shown) == len(values), (motion, label, len(shown))
        shot(page, f"tar-inspector-{n}")
    page.set_input_files("#document-file", {"name": "kept.guided.json", "mimeType": "application/json", "buffer": json.dumps(kept).encode()})
    page.wait_for_function("([a,b])=>vfxEasy.document.cues[0].options.spread===a&&vfxEasy.document.cues[2].options.tint===b", arg=[kept["cues"][0]["options"]["spread"], "blood"])
    assert doc(page)["cues"] == kept["cues"]
    # In its place water has its own blue unless a colour was chosen; in the place of water it is dark again. Taken back it is as before.
    for n, tint in ((0, "water"), (1, "acid"), (2, "blood")):
        choose(n)
        for item, tint_now, taken_back in (("kit-water-drop", tint, False), (drop, "shadow" if n == 0 else tint, True)):
            page.get_by_role("button", name="다른 효과로 교체").click()
            page.click("#tab-materials")
            page.fill("#material-query", item)
            page.click(f'#material-results [data-id="{item}"]')
            page.click("#sample-replace")
            page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[n], item])
            was, now = kept["cues"][n], doc(page)["cues"][n]
            assert now["options"]["tint"] == tint_now and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), (n, item, now)
            if taken_back:
                page.click("#undo")
                page.click("#undo")
                assert doc(page)["cues"] == kept["cues"]
    page.fill("#document-name", "걸쭉한 방울")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"tar.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    page.click("#layer-export")
    # Nothing in the file of the material says which finished effect it was taken out of.
    origins = re.compile("그림자 손|촉수|grasping|tendril", re.I)
    for n, (button, id) in enumerate([("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]):
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 6 and len(png) > 500, (name, size, len(atlas["frames"]))
        assert "cutFrames" not in z.read("atlas.json").decode() and page.is_hidden("#export-room"), name
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert n > 3 or not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===6")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star for each of them, and a link that leads to one.
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", [drop, nova])
    start(page, base)
    page.click("#material-favorites")
    assert sorted(ids()) == sorted([drop, nova]), ids()
    page.click("#material-favorites")
    for id, name in ((drop, "그림자 방울"), (nova, "파편"), (frozen, "파편")):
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
    pick("tar.leap", {"form": "tailed"}, "#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], *(cue["options"][k] for k in ("motion", "tint", "form")), cue["trigger"], cue["duration"]) == (drop, "tar.leap", "shadow", "tailed", "contact", 1.3), cue
    shot(page, "tar-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("그림자 방울과 녹는 방울, 작은 십자, 불길 이음: 두 창에서 하는 일로 검색, 물방울 카드의 대표 그대로, 찾는 말과 맞는 설명, 두 모양, 추가, 움직임마다 모든 조절과 다섯 색, 물방울과 서로 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 링크, 스킬에 추가", flush=True)


def ring(browser, base, folder):
    """The ring of a blow, a shape of the card of the rings: in both windows by its name and its ID and by the names, the IDs and the kind of the effects that have it in them, with the card as it was; seen alone, added whole and in halves, set, changed for the other rings and back, put in the place of others and others in its place, kept, opened, exported, starred, linked, and in a skill."""
    page = new_page(browser)
    start(page, base)
    card, floor, whole = '#material-results [data-card="ring"]', "part-ring/floor-v1", "part-ring/전체 고리"
    named = "t=>document.querySelector('#sample-title').textContent===t&&document.querySelector('#sample-preview').dataset.frame"
    halves = ("뒤쪽 절반", "앞쪽 절반")

    def find():
        # What stood for the card stands for it now, without a word and by the words everybody types. The new one does by its own name.
        for typed, there in (("", whole), ("part-ring", whole), ("지면 고리", "arcane/magic-circle-cast#floor-ring"), ("고리", "moves/holy-smite#ring"), ("ice/frost-nova", "ice/frost-nova#ring"), ("충격 고리", floor), ("지면 폭발", floor), ("바닥 충격", floor), ("floor-v1", floor)):
            page.fill("#material-query", typed)
            page.wait_for_selector(card)
            assert page.get_attribute(card, "data-shape") == there, (typed, page.get_attribute(card, "data-shape"))
        shot(page, "ring-search")
        for origin in ("지면 폭발", "내려치기", "소환문", "impacts/heavy-landing", "fire/meteor", "scifi/emp-blast", "충격 고리"):
            page.fill("#material-query", origin)
            page.click(card)
            page.wait_for_selector("#sample-dialog[open]")
            assert page.locator(f'#sample-dialog [data-shape="{floor}"]').count() == 1, origin
            page.click(f'#sample-dialog [data-shape="{floor}"]')
            page.wait_for_function(named, arg="바닥 충격")
            assert page.evaluate(INK, "#sample-preview") > 10, origin
            page.keyboard.press("Escape")
        for kind, there in (("impacts", True), ("explosions", True), ("water", False)):
            page.select_option("#material-family", kind)
            page.fill("#material-query", "바닥 충격")
            assert (page.locator(card).count() and page.get_attribute(card, "data-shape") == floor) == there, kind
        page.select_option("#material-family", "")
        page.select_option("#material-role", "wave")
        page.fill("#material-query", "floor-v1")
        assert page.locator("#material-results .library-open").count() == 1
        page.select_option("#material-role", "")

    def pick(button):
        page.fill("#material-query", "바닥 충격")
        page.click(card)
        page.wait_for_function(named, arg="바닥 충격")
        assert page.evaluate(INK, "#sample-preview") > 10
        shot(page, "ring-preview")
        page.click(button)
    find()
    pick("#sample-cancel")
    assert not doc(page)["cues"]
    for n in range(3):
        pick("#sample-add")
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        drawn(page)
    usual = doc(page)["cues"][0]
    assert (usual["effect"], usual["duration"], usual["options"]["profile"], usual["options"]["style"], usual["options"]["radius"], usual["options"]["width"]) == ("part-ring", .5, "floor-v1", "전체 고리", 80, 4), usual
    track = [c["id"] for c in doc(page)["cues"]]
    look = LOOK

    def choose(n):
        page.click(f'.seq-row[data-track="{track[n]}"] .seq-name')
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=track[n])
    # Two halves for what stands in the middle, and every setting changes the picture.
    for n, half in enumerate(halves):
        choose(n)
        set_field(page, "재료 모양", half)
        assert doc(page)["cues"][n]["options"]["style"] == half and doc(page)["cues"][n]["options"]["profile"] == "floor-v1"
    choose(2)
    for label, key, value in (("색상", "color", "#3a8bd8"), ("최대 반경 (px)", "radius", 100), ("고리 두께 (px)", "width", 9), ("세로 비율 (%)", "aspect", 30), ("고리 수", "count", 2), ("초반 확산 속도", "ease", 1.5), ("양끝 발광", "glow", .9), ("불투명도", "opacity", .6), ("고리 진행", "expansion", "안쪽으로")):
        before = page.evaluate(look, .17)
        set_field(page, label, str(value))
        now = doc(page)["cues"][2]["options"]
        assert now[key] == value and page.evaluate(look, .17) != before, (label, now)
    shot(page, "ring-inspector")
    # The other rings and this one: each brings its own length, and its half and its place stay. Taken back it is what it was.
    kept = doc(page)
    choose(0)
    pressed = page.locator('#inspector [data-ring-preset][aria-pressed="true"]')
    assert [n.strip() for n in pressed.all_inner_texts()] == ["바닥 충격"]
    for preset, length in (("blast-v1", 17/30), ("frost-v1", 23/30), ("slam-v1", 19/30), ("shadow-v1", .4), ("floor-v1", .5)):
        page.click(f'#inspector [data-ring-preset="{preset}"]')
        now = doc(page)["cues"][0]
        assert now["options"]["profile"] == preset and abs(now["duration"]-length) < .001 and now["options"]["style"] == halves[0], now
    assert doc(page)["cues"] == kept["cues"]
    # Dust in its place, and it in the place of the dust: place and moment stay. Taken back twice it is what it was.
    choose(1)
    for typed, open_card, title, effect in (("kit-dust-roll", '#material-results [data-id="kit-dust-roll"]', "구르는 먼지", "kit-dust-roll"), ("바닥 충격", card, "바닥 충격", "part-ring")):
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", typed)
        page.click(open_card)
        page.wait_for_function(named, arg=title)
        page.click("#sample-replace")
        page.wait_for_function("([id,e])=>vfxEasy.document.cues.find(c=>c.id===id).effect===e", arg=[track[1], effect])
    was, now = kept["cues"][1], doc(page)["cues"][1]
    assert now["options"]["profile"] == "floor-v1" and now["duration"] == .5 and all(now[k] == was[k] for k in ("delay", "offsetX", "offsetY", "trigger")), now
    page.click("#undo")
    page.click("#undo")
    assert doc(page)["cues"] == kept["cues"]
    page.fill("#document-name", "바닥을 훑는 고리")
    page.press("#document-name", "Tab")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"ring.guided.json"
    got.value.save_as(file)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    origins = re.compile("지면 폭발|내려치기|운석|small-explosion|hammer-smash|meteor|spawn-portal", re.I)
    page.click("#layer-export")
    for button, id in [("#export-selected-particle", c["id"]) for c in work["cues"]]+[("#export-composite", None)]:
        if id:
            page.click(f'.seq-row[data-track="{id}"] .seq-name')
        name, sheet, z = package(page, button, folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        size = dict(zip("wh", struct.unpack(">II", png[16:24])))
        assert atlas["meta"]["size"] == size and max(size.values()) <= 4096 and len(atlas["frames"]) >= 6 and len(png) > 600, (name, size, len(atlas["frames"]), len(png))
        inside = " ".join([name]+z.namelist()+[z.read(n).decode() for n in z.namelist() if n.endswith(".json")])
        assert not origins.search(inside), (name, [inside[max(0, m.start()-40):m.end()+40] for m in origins.finditer(inside)][:4])
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    for again in (file, sheet):
        start(page, base)
        page.set_input_files("#document-file", again)
        page.wait_for_function("()=>vfxEasy.document.cues.length===3")
        assert doc(page)["cues"] == work["cues"], again
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
    # A star is one of the material, as it was, and the two links lead to two shapes of one card.
    page.evaluate("ids=>localStorage.setItem('pixel-vfx-studio.material-library.v1.favorites',JSON.stringify(ids))", ["part-ring"])
    for link, there in (("floor-v1", floor), ("part-ring", whole)):
        start(page, base, "&material="+link)
        assert page.locator("#material-results .library-open").evaluate_all("l=>l.map(b=>b.dataset.shape)") == [there] and not doc(page)["cues"], link
    page.click("#material-favorites")
    page.fill("#material-query", "")
    assert page.locator("#material-results .library-open").count() == 1 and page.get_attribute(card, "data-shape") == whole
    page.click("#material-favorites")
    page.context.close()

    # The same in the window that adds to a skill: it starts with the hit.
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    find()
    pick("#sample-add")
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    cue = after["cues"][-1]
    assert after["cues"][:-1] == before["cues"] and (cue["effect"], cue["options"]["profile"], cue["trigger"], cue["duration"]) == ("part-ring", "floor-v1", "contact", .5), cue
    shot(page, "ring-skill")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    page.context.close()
    print("바닥 충격 고리: 이름·ID, 완성 효과의 이름·출처·분류로 두 창에서 검색, 지면 고리 카드의 대표 그림 그대로, 단독 미리보기, 추가, 앞뒤 절반, 모든 조절, 다섯 고리 바꾸기, 교체와 되돌리기, 저장·새로고침·파일, 낱장·합본 시트, 별표, 두 링크, 스킬에 추가", flush=True)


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


def add_material(page, item):
    page.fill("#material-query", item["title"])
    page.click(f'#material-results [data-add="{item["id"]}"]')


def solo(browser, base, folder):
    """Every separate material without its finished effect: looked for, seen alone, put into an empty scene, saved and opened again."""
    page = new_page(browser)
    start(page, base)
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    items = page.evaluate(ITEMS)["kit"]
    assert len(items) == 69 and sum(i["shared"] for i in items) == 64
    works = []
    # sixteen layers are the most that one scene has
    for part in (items[:9], items[9:19], items[19:29], items[29:39], items[39:49], items[49:59], items[59:]):
        for n, item in enumerate(part):
            page.fill("#material-query", item["title"])
            card = page.locator(f'#material-results [data-id="{item["id"]}"]')
            # Its card may be shared with others that make the same thing. Under its full name it is the one that stands on it.
            assert card.count() == 1 and item["title"] in card.inner_text(), card.inner_text()
            card.click()
            page.wait_for_function("()=>document.querySelector('#sample-preview').dataset.frame")
            assert page.inner_text("#sample-title") == item["title"] and page.evaluate(INK, "#sample-preview") > 20, item
            assert len(doc(page)["cues"]) == n, "looking adds nothing"
            page.click("#sample-cancel")
            page.click(f'#material-results [data-add="{item["id"]}"]')
            page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
            drawn(page)
            cue = doc(page)["cues"][-1]
            title = page.locator("#inspector .selected-title").inner_text()
            row = page.locator(f'.seq-row[data-track="{cue["id"]}"] .seq-name').inner_text()
            assert cue["effect"] == item["id"] and "assembly" not in cue["options"], cue
            assert item["title"] in title and item["title"] in row and not PARENTS.search(title+row), (title, row)
            assert page.locator("#inspector [data-kit-motion] option, #inspector .kit-motion select option").count() >= item["motions"]
        page.fill("#document-name", "단독 재료 "+str(len(works)+1))
        page.press("#document-name", "Tab")
        work = doc(page)
        assert not PARENTS.search(json.dumps(work["cues"], ensure_ascii=False)), work["cues"]
        with page.expect_download() as got:
            page.click("#save-document")
        file = Path(folder)/f"solo-{len(works)}.guided.json"
        got.value.save_as(file)
        page.reload()
        page.wait_for_function("window.vfxEasy")
        assert doc(page) == work
        shot(page, f"solo-{len(works)}")
        works.append((work, file))
        page.evaluate("k=>localStorage.removeItem(k)", KEY)
        start(page, base)
        assert not doc(page)["cues"]
    for work, file in works:
        page.set_input_files("#document-file", file)
        page.wait_for_function("s=>vfxEasy.document.name===s", arg=work["name"])
        assert doc(page) == work
        # and it can be edited on
        chosen = work["cues"][:4][-1]["id"]
        page.locator(f'.seq-row[data-track="{chosen}"] .seq-name').click()
        motion = page.locator("#inspector .kit-motion select").first
        # the last movement that it does not have already
        last = [v for v in motion.locator("option").evaluate_all("l=>l.map(o=>o.value)") if v != motion.input_value()][-1]
        motion.select_option(last)
        cue = next(c for c in doc(page)["cues"] if c["id"] == chosen)
        assert cue["options"]["motion"] == last and cue["duration"] > 0
        page.click("#undo")
        assert doc(page) == work
    page.context.close()
    print("분리 재료 69종: 이름으로 검색, 단독 미리보기, 빈 장면에 추가, 부모 효과 이름 없음, 새로고침·작업 파일 뒤 재편집", flush=True)


def replace(browser, base, _):
    page = new_page(browser)
    start(page, base)
    items = {i["id"]: i for i in page.evaluate(ITEMS)["kit"]}
    add_material(page, items["kit-stone-slab"])
    page.wait_for_function("vfxEasy.document.cues.length===1")
    page.evaluate("()=>{const i=document.querySelector('#inspector [aria-label=\"가로 위치\"]');for(let e=i;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;i.value=24;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));}")
    page.wait_for_function("vfxEasy.document.cues[0].offsetX===24")
    before = doc(page)
    # the button of a layer asks the library for the next thing
    page.get_by_role("button", name="다른 효과로 교체").click()
    assert "들리는 돌판" in page.inner_text("#replace-note") and doc(page) == before
    page.click("#replace-cancel")
    assert page.is_hidden("#replace-note")
    for target in ("kit-stone-chip", "kit-smoke-curl"):
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-materials")
        page.fill("#material-query", items[target]["title"])
        assert page.locator(".library-add:visible").count() == 0, "nothing is added by mistake"
        page.click(f'#material-results [data-id="{target}"]')
        assert page.is_hidden("#sample-add")
        page.click("#sample-replace")
        page.wait_for_function("t=>vfxEasy.document.cues[0].effect===t", arg=target)
        cue = doc(page)["cues"][0]
        assert len(doc(page)["cues"]) == 1 and cue["offsetX"] == 24 and cue["id"] == before["cues"][0]["id"] and page.is_hidden("#replace-note")
        assert items[target]["title"] in page.inner_text("#inspector .selected-title")
    page.click("#undo")
    page.click("#undo")
    assert doc(page) == before
    # a finished effect in the place of a material
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click(finished_card(page, "pixelfx-impacts-hit-spark"))
    page.click("#sample-replace")
    assert [c["effect"] for c in doc(page)["cues"]] == ["pixelfx-impacts-hit-spark"]
    page.click("#undo")
    assert doc(page) == before
    page.context.close()
    print("교체: 분리 재료끼리, 완성 효과로, 위치 유지, 취소와 실행 취소", flush=True)


def set_field(page, label, value):
    """Types a value into a field of the layer panel, also into one that is folded away."""
    page.evaluate("""([label,value])=>{const i=document.querySelector('#inspector [aria-label="'+label+'"]');for(let e=i;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;
      i.value=value;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));}""", [label, value])


def field(page, label):
    return page.evaluate("label=>document.querySelector('#inspector [aria-label=\"'+label+'\"]').value", label)


TIME = "보이는 시간 (초)"
MOTION = "#inspector .kit-motion select"


def choose_replacement(page, item, motion):
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.click("#tab-materials")
    page.fill("#material-query", item["title"])
    page.click(f'#material-results [data-id="{item["id"]}"]')
    page.select_option('#sample-variants [data-choice="motion"]', motion)


def time(browser, base, folder):
    """A chosen time stays through another movement and another material. The usual one follows both. Undo, cancel, saving, opening and the sheets agree."""
    page = new_page(browser)
    start(page, base)
    items = {i["id"]: i for i in page.evaluate(ITEMS)["kit"]}
    slab, crumb = items["kit-stone-slab"], items["kit-earth-crumb"]
    now = lambda: doc(page)["cues"][0]
    add_material(page, slab)
    page.wait_for_function("vfxEasy.document.cues.length===1")
    assert now()["duration"] == 2 and page.is_hidden("#kit-usual-time")
    # not chosen: it follows, there and back
    page.select_option(MOTION, "plates.ground")
    assert now()["duration"] == 1.2 and field(page, TIME) == "1.2"
    page.select_option(MOTION, "loop")
    assert now()["duration"] == 2
    # chosen: another movement leaves it alone, and undo goes back step by step
    set_field(page, TIME, .75)
    chosen = doc(page)
    assert chosen["cues"][0]["duration"] == .75 and page.is_visible("#kit-usual-time") and "0.75초로 정해" in page.inner_text("#inspector .kit-time")
    page.select_option(MOTION, "plates.ground")
    assert now()["options"]["motion"] == "plates.ground" and now()["duration"] == .75, now()
    assert "0.75초는 그대로" in page.inner_text("#notice") and "앞부분만" in page.inner_text("#inspector .kit-time")
    shot(page, "time-motion")
    page.click("#undo")
    assert doc(page) == chosen
    # the same in the window of an exchange, which says so before. Cancelling changes nothing.
    choose_replacement(page, crumb, "crumb.ground")
    assert "0.75초는 그대로" in page.inner_text("#sample-help"), page.inner_text("#sample-help")
    shot(page, "time-replace")
    page.click("#sample-cancel")
    page.click("#replace-cancel")
    assert doc(page) == chosen
    choose_replacement(page, crumb, "crumb.ground")
    page.click("#sample-replace")
    page.wait_for_function("vfxEasy.document.cues[0].effect==='kit-earth-crumb'")
    replaced = doc(page)
    assert [now()[k] for k in ("duration", "delay", "offsetX", "id")] == [.75]+[chosen["cues"][0][k] for k in ("delay", "offsetX", "id")] and now()["options"]["motion"] == "crumb.ground"
    drawn(page)
    shot(page, "time-replaced")
    # kept in the browser, in the file, and in both timetables
    page.wait_for_function("k=>JSON.parse(localStorage.getItem(k)).cues[0].duration===.75", arg=KEY)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == replaced and field(page, TIME) == "0.75" and page.is_visible("#kit-usual-time")
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"time.guided.json"
    got.value.save_as(file)
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    page.set_input_files("#document-file", file)
    page.wait_for_function("vfxEasy.document.cues.length===1")
    assert doc(page)["cues"] == replaced["cues"]
    page.click("#layer-export")
    for button in ("#export-selected-particle", "#export-composite"):
        _, _, z = package(page, button, folder)
        frames = json.loads(z.read("atlas.json"))["frames"]
        kept = json.loads(z.read(next(x for x in z.namelist() if x.endswith(".guided.json"))))
        assert abs(sum(f["duration"] for f in frames)-750) < 2 and len(frames) == 23 and kept["cues"][0]["duration"] == .75, (button, len(frames))
    # back to the usual time with one button; from then on it follows again
    page.click("#kit-usual-time")
    assert now()["duration"] == 3.0333 and page.is_hidden("#kit-usual-time")
    page.click("#undo")
    assert now()["duration"] == .75
    page.click("#kit-usual-time")
    page.select_option(MOTION, "loop")
    assert now()["duration"] == 2
    # so it does with the slider for how long a movement stays, and the field beside it shows that
    page.select_option(MOTION, "crumb.ground")
    set_field(page, "머무는 길이", 1.5)
    longer = now()["duration"]
    assert longer > 3.0333 and abs(float(field(page, TIME))-longer) < 1e-4, (longer, field(page, TIME))
    set_field(page, TIME, 3.0333)
    set_field(page, "머무는 길이", 1.2)
    assert now()["duration"] == 3.0333 and page.is_visible("#kit-usual-time")
    # several settings at once in the nodes
    set_field(page, TIME, .75)
    before = doc(page)
    page.evaluate("document.querySelector('#edit-nodes').click()")
    page.select_option('#node-editor [data-node-option="motion"]', "loop")
    page.click("#node-apply")
    page.wait_for_function("vfxEasy.document.cues[0].options.motion==='loop'")
    assert now()["duration"] == .75
    page.click("#undo")
    assert doc(page) == before
    # a kept material brings its own time, but not over a chosen one
    page.click("#save-my-material")
    page.fill("#preset-name", "짧은 흙")
    page.click("#preset-submit")
    page.wait_for_selector("#preset-dialog", state="hidden")
    set_field(page, TIME, .4)
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.fill("#material-query", "짧은 흙")
    page.click('#material-results [data-preset-name="짧은 흙"]')
    page.click("#preset-submit")
    page.wait_for_selector("#preset-dialog", state="hidden")
    assert now()["duration"] == .4 and len(doc(page)["cues"]) == 1, now()
    # an example with a warning: its picture is whole, so the warning may only say what can happen
    page.set_input_files("#document-file", "docs/examples/shared-materials/lightning-debris.guided.json")
    page.wait_for_function("vfxEasy.document.cues.length===3")
    page.click('[data-track="kit-stone-chip-1"] .seq-name')
    assert "잘릴 수 있습니다" in page.inner_text("#kit-crop") and "잘립니다" not in page.inner_text("#inspector")
    shot(page, "crop")
    set_field(page, "전체 크기 (배)", .5)
    assert page.is_hidden("#kit-crop")
    set_field(page, "전체 크기 (배)", 2)
    assert page.is_visible("#kit-crop")
    page.context.close()
    print("시간: 정한 0.75초는 움직임·교체·노드·내 재료에서 유지, 자동 길이는 함께 변경, 취소·실행 취소·저장·시트 23장 750ms, 잘림은 가능성으로 안내", flush=True)


def flight(browser, base, _):
    """A layer that flies with its projectile goes on until the end, with the round somebody chose."""
    page = new_page(browser)
    start(page, base, name="easy.html")
    items = {i["id"]: i for i in page.evaluate(ITEMS)["kit"]}
    page.get_by_role("button", name="날아갈 때 효과 추가").click()
    page.click("#picker-parts")
    add_material(page, items["kit-fire-ball"])
    page.wait_for_selector("#picker", state="hidden")
    cue = lambda: doc(page)["cues"][-1]
    assert [cue()[k] for k in ("untilEnd", "cycle", "duration")] == [True, 2, 2] and page.is_hidden("#kit-usual-time")
    begun = doc(page)
    page.select_option(MOTION, "body.fireball")
    usual = cue()
    assert usual["untilEnd"] and usual["cycle"] == usual["duration"] != 2
    page.click("#undo")
    assert doc(page) == begun
    set_field(page, "반복 주기 (초)", .35)
    page.select_option(MOTION, "body.fireball")
    assert [cue()[k] for k in ("untilEnd", "cycle")] == [True, .35], cue()
    work = doc(page)
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == work
    page.locator(f'[data-cue-id="{work["cues"][-1]["id"]}"]').first.click()
    page.get_by_role("button", name="다른 효과로 교체").click()
    page.fill("#material-query", "튀는 불티")
    page.click('#material-results [data-id="kit-spark-streak"]')
    page.select_option('#sample-variants [data-choice="motion"]', "sparks.fireball")
    page.click("#sample-replace")
    page.wait_for_selector("#picker", state="hidden")
    assert [cue()[k] for k in ("effect", "untilEnd", "cycle")] == ["kit-spark-streak", True, .35], cue()
    page.click("#undo")
    assert doc(page) == work
    page.context.close()
    print("비행: 대상이 끝날 때까지 반복은 움직임과 재료를 바꿔도 유지, 정한 주기 0.35초 유지", flush=True)


# Which drawing a picture belongs to, from the request to the canvas, and what the window shows at every repaint.
WATCH = """()=>{
  const names=new WeakMap(),RealWorker=window.Worker,seen=window.seen=[];
  window.Worker=class extends RealWorker{
    constructor(...a){super(...a);this.asked=new Map();this.addEventListener('message',({data})=>{if(data.result?.rgba)names.set(data.result.rgba,this.asked.get(data.id));});}
    postMessage(m,...a){if(m.type==='render')this.asked.set(m.id,m.project.name);return super.postMessage(m,...a);}
  };
  const put=CanvasRenderingContext2D.prototype.putImageData;
  CanvasRenderingContext2D.prototype.putImageData=function(image,...a){if(this.canvas.id==='sample-preview')this.canvas.owner=names.get(image.data)??'?';return put.call(this,image,...a);};
  let last='';
  const look=()=>{requestAnimationFrame(look);
    const $=id=>document.querySelector(id),c=$('#sample-preview');if(!$('#sample-dialog')?.open)return;
    const s=$('#sample-variants [data-choice=motion]'),label=s?.selectedOptions[0].textContent;
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const row={title:$('#sample-title').textContent+(s&&s.value!=='loop'?' · '+label:''),shown:!c.hidden&&d.some(v=>v),owner:c.owner??null,frame:c.dataset.frame??null,place:$('#sample-position').value};
    const text=JSON.stringify(row);if(text!==last){last=text;seen.push({at:Math.round(performance.now()),...row});}
  };look();
}"""


def switch(browser, base, _):
    """One preview after the other, quickly: no picture of the last one under the name of the next, whether it plays or stands still."""
    for motion in ("reduce", "no-preference"):
        context = browser.new_context(viewport={"width": 1440, "height": 960}, reduced_motion=motion)
        page = tab(context)
        page.add_init_script("("+WATCH+")()")
        start(page, base)
        items = {i["id"]: i for i in page.evaluate(ITEMS)["kit"]}
        chain = ["kit-steel-hull", "kit-stone-slab", "kit-floor-scorch", "kit-stone-slab", "kit-steel-hull", "kit-stone-slab"]
        settled = "t=>{const c=document.querySelector('#sample-preview');return !c.hidden&&c.dataset.frame&&c.owner===t}"
        # each picture there, closed, and the next opened in the same moment
        page.fill("#material-query", "분리 재료")
        for id in chain:
            page.click(f'#material-results [data-id="{id}"]')
            page.wait_for_function(settled, arg=items[id]["title"])
            page.evaluate("document.querySelector('#sample-cancel').click()")
        # faster than anything can be drawn, by the same click that closes
        page.evaluate("""async ids=>{for(const [n,id] of ids.entries()){document.querySelector(`#material-results [data-id="${id}"]`).click();await new Promise(r=>setTimeout(r,[0,40,120][n%3]));
          if(n<ids.length-1)document.querySelector('#sample-cancel').click();}}""", chain)
        page.wait_for_function(settled, arg="들리는 돌판")
        # and the movements inside one window
        page.evaluate("""async()=>{const s=document.querySelector('#sample-variants [data-choice=motion]');for(const v of ['plates.ground','loop','plates.ground','loop','plates.ground']){s.value=v;s.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,25));}}""")
        page.wait_for_function(settled, arg="들리는 돌판 · 들려 번지는 돌판")
        seen = page.evaluate("seen")
        wrong = [r for r in seen if r["shown"] and r["owner"] != r["title"]]
        early = [r for r in seen if not r["shown"] and (r["frame"] is not None or r["place"] != "–")]
        assert not wrong and not early and sum(r["shown"] for r in seen) > 12, (motion, len(seen), len(wrong), wrong[:3], len(early), early[:3])
        # a part drawn in the page itself has nothing of the last one either
        page.click("#sample-cancel")
        page.fill("#material-query", "holy/heal#heart")
        page.locator("#material-results .library-open").first.click()
        assert page.evaluate("document.querySelector('#sample-preview').dataset.frame") is None and page.is_visible("#sample-preview")
        context.close()
    print("미리보기 전환: 닫고 바로 열기, 0·40·120ms 연속 전환, 움직임 연속 변경에서 다른 재료의 그림과 프레임 표시 없음", flush=True)


def package(page, button, folder):
    with page.expect_download(timeout=60000) as got:
        page.click(button)
    file = Path(folder)/got.value.suggested_filename
    got.value.save_as(file)
    return got.value.suggested_filename, file, zipfile.ZipFile(io.BytesIO(file.read_bytes()))


def export(browser, base, folder):
    """A layer of its own as PNG sheet, the scene as sheet, 내 재료 and 내 VFX. Nothing in the files names a finished effect."""
    page = new_page(browser)
    start(page, base)
    items = {i["id"]: i for i in page.evaluate(ITEMS)["kit"]}
    for n, (id, motion, tint) in enumerate((("kit-stone-slab", None, None), ("kit-fire-torn", "burst.round", "violet"), ("kit-earth-crumb", None, None))):
        add_material(page, items[id])
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=n+1)
        selects = page.locator("#inspector .kit-motion select, #inspector [aria-label=\"불색\"]")
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
        if tint:
            values = page.locator('#inspector [aria-label="불색"] option').evaluate_all("l=>l.map(o=>o.value)")
            page.select_option('#inspector [aria-label="불색"]', tint if tint in values else values[-1])
        assert selects.count() >= 2
        drawn(page)
    page.fill("#document-name", "돌판과 불")
    page.press("#document-name", "Tab")
    work = doc(page)
    page.click("#layer-export")
    for n, cue in enumerate(work["cues"]):
        page.locator(f'.seq-row[data-track="{cue["id"]}"] .seq-name').click()
        name, _, z = package(page, "#export-selected-particle", folder)
        atlas, png = json.loads(z.read("atlas.json")), z.read("atlas.png")
        w, h = struct.unpack(">II", png[16:24])
        assert atlas["meta"]["size"] == {"w": w, "h": h} and abs(sum(f["duration"] for f in atlas["frames"])-cue["duration"]*1000) < 2, (name, w, h)
        kept = json.loads(z.read(next(x for x in z.namelist() if x.endswith(".guided.json"))))
        assert kept["cues"][0]["options"] == cue["options"] and kept["cues"][0]["effect"] == cue["effect"]
        says = name+" "+" ".join(z.namelist())+json.dumps(atlas, ensure_ascii=False)+json.dumps(kept, ensure_ascii=False)
        assert not PARENTS.search(says), (name, PARENTS.search(says))
    name, file, z = package(page, "#export-composite", folder)
    atlas = json.loads(z.read("atlas.json"))
    assert len(atlas["frames"]) >= 60 and not PARENTS.search(name)
    # the package opens as the same work
    page.evaluate("k=>localStorage.removeItem(k)", KEY)
    start(page, base)
    page.set_input_files("#document-file", file)
    page.wait_for_function("vfxEasy.document.cues.length===3")
    assert doc(page)["cues"] == work["cues"]
    # kept as 내 재료 and found in the same list, and the whole as 내 VFX
    page.locator(f'.seq-row[data-track="{work["cues"][0]["id"]}"] .seq-name').click()
    page.click("#save-my-material")
    page.fill("#preset-name", "내 돌판")
    page.click("#preset-submit")
    page.wait_for_selector("#preset-dialog", state="hidden")
    page.fill("#material-query", "내 돌판")
    page.click('#material-results [data-preset-name="내 돌판"]')
    page.click("#preset-submit")
    page.wait_for_function("vfxEasy.document.cues.length===4")
    assert doc(page)["cues"][-1]["options"] == work["cues"][0]["options"]
    page.click("#undo")
    page.click("#layer-save")
    page.fill("#assembly-vfx-name", "돌판과 불")
    page.click("#save-assembly-vfx")
    page.wait_for_function("document.querySelector('#assembly-vfx-status').textContent.includes('보관 완료')")
    page.click("#tab-effects")
    page.click("#layer-add")
    page.locator("#library-picks button").filter(has_text="돌판과 불").click()
    page.click("#group-vfx-assembly")
    assert [c["options"] for c in doc(page)["cues"][3:]] == [c["options"] for c in work["cues"]]
    page.context.close()
    print("내보내기: 단독 재료 시트 3종과 전체 시트, 파일에 부모 효과 이름 없음, 다시 열기, 내 재료와 내 VFX", flush=True)


def links(browser, base, _):
    """The addresses of before, each with work in the browser that they must not change."""
    page = new_page(browser)
    start(page, base)
    add_finished(page, "pixelfx-impacts-hit-spark")
    page.wait_for_function("k=>JSON.parse(localStorage.getItem(k))?.cues.length===1", arg=KEY)
    before, kept = doc(page), stored(page)
    # A new version of a kept material and the older name of a slot say the same.
    seen = {
        "&assemble=ground": "vfxEasy.assembly?.document.stage==='ground'",
        "&material=ice/ice-lance%23spear": "document.querySelector('#material-query').value==='ice/ice-lance#spear'&&!!document.querySelector('#material-results [data-id=\"ice/ice-lance#spear\"]')",
        "&library=": "document.querySelector('#part-library').open",
        "&materials=1": "document.querySelector('#material-editor').open",
        "&shelf=1": "document.querySelector('#picker').open",
        "&example=pixelfx-fire-fire-tornado": "document.querySelector('#picker').open&&vfxEasy.picker.candidateId==='pixelfx-fire-fire-tornado'",
        "&resume=nothing": "document.querySelector('#notice').textContent.includes('최근 저장본')",
        "&browse=somewhere": "!document.body.classList.contains('library-wide')",
    }
    for query, there in seen.items():
        start(page, base, query)
        page.wait_for_function(there)
        assert doc(page) == before and stored(page) == kept, query
    # a copy that another page left for this one, and the way back by undo
    page.evaluate("d=>sessionStorage.setItem('pixel-vfx-studio.open.token',JSON.stringify({...d,name:'복사본'}))", before)
    start(page, base, "&open=token")
    page.wait_for_function("vfxEasy.document.name==='복사본'")
    page.click("#undo")
    assert doc(page) == before and "open=" not in page.url
    # the page of the materials is still there and leads here
    page.goto(base+"/pages/materials.html?part=ice/ice-lance%23spear")
    page.click("#to-library")
    page.wait_for_function("window.vfxEasy")
    assert shown(page) == ("개별 재료", MATERIALS) and doc(page) == before
    page.context.close()
    print("예전 링크: assemble, material, library, materials=1, shelf=1, example, resume, open과 재료 페이지, 작업 그대로", flush=True)


def skill(browser, base, _):
    """The same two lists in the window of 스킬 제작, and a separate material in the other tools."""
    page = new_page(browser)
    start(page, base, name="easy.html")
    before = doc(page)
    items = {i["id"]: i for i in page.evaluate(ITEMS)["kit"]}
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    assert page.locator("#effect-grid button").count() > 0
    page.click("#picker-parts")
    add_material(page, items["kit-stone-slab"])
    page.wait_for_selector("#picker", state="hidden")
    after = doc(page)
    assert after["cues"][:-1] == before["cues"] and after["cues"][-1]["effect"] == "kit-stone-slab" and after["cues"][-1]["trigger"] == "contact"
    assert "들리는 돌판" in page.inner_text("#inspector .selected-title") and page.is_hidden("#layer-browser")
    page.reload()
    page.wait_for_function("window.vfxEasy")
    assert doc(page) == after
    # the nodes: the time of the layer goes with its movement here too
    page.locator(f'[data-cue-id="{after["cues"][-1]["id"]}"]').first.click()
    page.click("#edit-nodes")
    page.select_option('#node-editor [data-node-option="motion"]', label="들려 번지는 돌판")
    page.click("#node-apply")
    page.wait_for_function("vfxEasy.document.cues.at(-1).options.motion!=='loop'")
    work = doc(page)
    assert 0 < work["cues"][-1]["duration"] < 2
    # the guided editor says the names, not the ids
    guided = tab(page.context)
    guided.goto(base+"/pages/guided.html")
    guided.set_input_files("input[type=file]", {"name": "work.guided.json", "mimeType": "application/json", "buffer": json.dumps(work).encode()})
    card = guided.locator(f'.cue[data-cue-id="{work["cues"][-1]["id"]}"]')
    card.wait_for()
    assert "분리 재료 · 돌과 쇠" in card.inner_text() and "들려 번지는 돌판" in card.inner_text() and "plates.ground" not in card.inner_text()
    guided.close()
    # the combat test plays it and leads back to the same work
    page.click("#practice-stage")
    page.wait_for_url("**/combat.html*")
    page.wait_for_function("()=>/resume=/.test(document.querySelector('#return-editor').href)")
    page.click("#return-editor")
    page.wait_for_function("window.vfxEasy&&vfxEasy.document.cues.length")
    assert doc(page) == work and "resume" not in page.url
    page.context.close()
    print("스킬 제작: 효과 추가 창의 개별 재료에서 분리 재료를 구간에 추가, 노드 편집, 안내형 편집기, 전투 테스트 왕복", flush=True)


PARTS = {f.__name__: f for f in (addresses, effects, cards, shapes, lights, rays, water, volt, ice, drift, loot, glyph, beam, blade, moves, blow, dust, fume, burn, rock, chip, puffs, room, row, comet, pearl, flung, scorch, cloud, flash, trace, tar, ring, billow, alike, favorites, solo, replace, time, flight, switch, export, links, skill)}
if __name__ == "__main__":
    chosen = [n for n in os.getenv("LIBRARY", "").split(",") if n] or list(PARTS)
    with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as folder:
        for name in chosen:
            PARTS[name](browser, base, folder)
            assert not faults, faults
    print("PASS library:", ", ".join(chosen))
