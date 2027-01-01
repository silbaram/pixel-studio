"""Add, replace, time, preview and export in the VFX and skill editors."""
import json
import struct
from pathlib import Path

from browser_tools import finished_card
from .common import (
    INK, ITEMS, KEY, PARENTS, doc, drawn, new_page, package, set_field, shot, start, tab,
)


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
