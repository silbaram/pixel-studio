"""Directional sparks, sand and weapon or projectile trails."""
import json
import re
import struct
from pathlib import Path

from .common import INK, KEY, LOOK, doc, drawn, new_page, package, set_field, shot, start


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
