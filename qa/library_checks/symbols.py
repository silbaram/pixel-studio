"""Drifting shapes, pickups, glyphs and shadows."""
import json
import re
import struct
from pathlib import Path

from .common import INK, KEY, LOOK, doc, drawn, new_page, package, set_field, shot, start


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
