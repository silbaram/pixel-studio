"""Slashes, strikes, stone fragments and impact rings."""
import json
import re
import struct
from pathlib import Path

from .common import INK, KEY, LOOK, doc, drawn, new_page, package, set_field, shot, start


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
