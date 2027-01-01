"""Ground dust, airborne smoke, embers and clouds."""
import json
import re
import struct
from pathlib import Path

from .common import INK, KEY, LOOK, doc, drawn, new_page, package, set_field, shot, start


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
