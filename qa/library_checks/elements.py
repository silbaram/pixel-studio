"""Water, electricity, ice and fire."""
import json
import re
import struct
from pathlib import Path

from .common import INK, KEY, LOOK, doc, drawn, new_page, package, set_field, shot, start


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
