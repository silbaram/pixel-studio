"""Entry points, catalog cards, shape selection, identity and favourites."""
import json
from pathlib import Path

from browser_tools import add_finished, finished_card
from .common import (
    DRAWN, FRAMES, ITEMS, KEY, MATERIALS, doc, drawn, new_page, shot, shown, start, stored, tab,
)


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
