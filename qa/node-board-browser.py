"""Where the nodes of VFX 제작 stand: moved with the mouse, taken from the library, held in groups. In an empty profile."""
import json
import tempfile
import zipfile
from pathlib import Path
from browser_tools import chromium, studio_server

SETTLED = "()=>{if(!window.vfxEasy)return false;if(vfxEasy.playing)document.querySelector('#play').click();return vfxEasy.settled;}"

with studio_server(isolated=True) as base, chromium() as browser, tempfile.TemporaryDirectory() as folder:
    errors = []

    def start(size=(1366, 768), context=None):
        context = context or browser.new_context(viewport={"width": size[0], "height": size[1]}, accept_downloads=True, reduced_motion="reduce")
        context.on("weberror", lambda error: errors.append(str(error.error)))
        page = context.new_page()
        page.set_default_timeout(5000)
        page.on("dialog", lambda d: d.accept())
        page.goto(base+"/pages/easy.html?layers=1")
        page.wait_for_function(SETTLED)
        return page

    def doc(page):
        page.wait_for_function(SETTLED)
        return page.evaluate("vfxEasy.document")

    def bare(work):
        return {k: v for k, v in work.items() if k != "board"}

    def steps(page):
        return page.evaluate("vfxEasy.historyLength")

    def state(page):
        """What no node has a part in, wherever it stands."""
        return page.evaluate("[vfxEasy.selectedId,vfxEasy.time,vfxEasy.playing,JSON.stringify(vfxEasy.recipe),document.querySelector('#batch-count').textContent]")

    def seek(page, time):
        page.evaluate("t=>{const e=document.querySelector('#seek');e.step='any';e.value=t;e.dispatchEvent(new Event('input'));}", time)
        page.wait_for_function("vfxEasy.settled")

    def low(page):
        """The nodes and the first row of the library are both in view."""
        page.evaluate("scrollTo(0,document.documentElement.scrollHeight)")

    def frames(page):
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")

    def top(page):
        page.locator(".graph-field").evaluate("e=>e.scrollTo(0,0)")
        frames(page)

    def node(page, id):
        return page.locator(f'[data-node="{id}"]')

    def moment(page, key):
        return page.locator(f'[data-moment="{key}"]')

    def frame(page, name):
        return page.locator(".graph-frame", has=page.locator(".graph-group", has_text=name))

    def pile(page, name):
        return page.locator(".graph-fold", has=page.locator(".graph-words b", has_text=name))

    def middle(target):
        box = target.bounding_box()
        return box["x"]+box["width"]/2, box["y"]+box["height"]/2

    def field(page, x, y):
        box = page.locator(".graph-field").bounding_box()
        return box["x"]+x, box["y"]+y

    def drag(page, begin, to, release=True):
        x, y = begin if isinstance(begin, tuple) else middle(begin)
        X, Y = to if isinstance(to, tuple) else middle(to)
        page.mouse.move(x, y)
        page.mouse.down()
        for n in range(1, 6):
            page.mouse.move(x+(X-x)*n/5, y+(Y-y)*n/5)
        if release:
            page.mouse.up()
            return doc(page)

    def reach(page, id):
        """Scrolls the page and the field, if need be, until the node can be pressed."""
        low(page)
        node(page, id).evaluate("e=>{const f=document.querySelector('.graph-field');f.scrollTop=Math.max(0,Math.min(f.scrollTop,e.offsetTop-8),e.offsetTop+56-f.clientHeight);}")
        return node(page, id)

    def by(page, id, dx, dy, release=True, part=".graph-name"):
        x, y = middle(reach(page, id).locator(part))
        return drag(page, (x, y), (x+dx, y+dy), release)

    def spots(page):
        """Where the nodes are seen, from the corner of the field that is scrolled with them."""
        return page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('[data-node],[data-fold]')].map(n=>[n.dataset.node??'@',[n.offsetLeft,n.offsetTop]]))")

    def ends(page):
        """How far every line is from the ends that it belongs to."""
        frames(page)
        return page.evaluate("""()=>{
            const mid=e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];},svg=document.querySelector('.graph-wires').getBoundingClientRect();
            return [...document.querySelectorAll('.graph-wires:not(.over) .graph-wire')].map(g=>{
                const p=g.querySelector('.line'),at=n=>{const q=p.getPointAtLength(n);return [q.x+svg.x,q.y+svg.y];},own=document.querySelector('[data-node="'+g.dataset.id+'"]');
                if(!own)return null;
                const time=g.dataset.kind==='time',cue=vfxEasy.document.cues.find(c=>c.id===g.dataset.id);
                const from=time?document.querySelector('[data-moment="'+cue.link+'"] .graph-port'):document.querySelector('[data-node="'+cue.follow+'"] .graph-port.out')??document.querySelector('.graph-dots .out');
                const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
                return Math.max(far(at(0),mid(from)),far(at(p.getTotalLength()),mid(own.querySelector(time?'.graph-port.time':'.graph-port.in'))));
            }).filter(n=>n!==null);
        }""")

    def seen(page, target):
        return target.evaluate("e=>{const r=e.getBoundingClientRect(),f=document.querySelector('.graph-field').getBoundingClientRect();return r.left>=f.left+130&&r.right<=f.right+1&&r.top>=f.top-1&&r.bottom<=f.bottom+1;}")

    def notice(page):
        return page.locator("#notice").inner_text()

    def hint(page):
        return page.locator(".graph-hint").inner_text()

    def undo(page):
        page.click("#undo")
        return doc(page)

    def redo(page):
        page.click("#redo")
        return doc(page)

    def add(page, id, motion=None):
        count = len(doc(page)["cues"])
        page.fill("#material-query", id)
        page.locator(f'#material-results [data-add="{id}"]').first.click()
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=count+1)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
        return doc(page)["cues"][-1]["id"]

    def material(page, id):
        page.fill("#material-query", id)
        low(page)
        return page.locator(f'#material-results [data-id="{id}"]').first

    def carried(page):
        return page.locator(".carried-material").inner_text() if page.locator(".carried-material").count() else None

    # ---- a flight and an impact of six layers, connected by hand
    page = start()
    page.click("#view-nodes")
    tail = add(page, "part-trail")
    page.click("#unit-frame")
    ball, boom, stone, smoke, ember = [add(page, *m) for m in (("kit-fire-ball",), ("kit-fire-grain", "burst.round"), ("kit-stone-facet", "stones.fireball"), ("kit-smoke-grain",), ("kit-spark-ember",))]
    low(page)

    def pull(which, of, target):
        port = (moment(page, of) if which == "key" else node(page, of)).locator(f'[data-port="{which}"]')
        port.scroll_into_view_if_needed()
        return drag(page, port, target)

    page.locator(".graph-name").nth(1).click()
    page.fill("#clip-length", "24")
    page.press("#clip-length", "Tab")
    pull("key", "flight", node(page, ball))
    pull("time", tail, moment(page, "flight"))
    pull("in", tail, node(page, ball))
    for id in (boom, stone):
        pull("key", "hit", node(page, id))
    page.locator(".graph-field").evaluate("e=>e.scrollTop=200")
    pull("time", smoke, moment(page, "hit"))
    pull("in", smoke, node(page, stone))
    top(page)
    ready = doc(page)
    assert [c.get("link") for c in ready["cues"]] == ["flight", "flight", "hit", "hit", "hit", None] and [c.get("follow") for c in ready["cues"]] == [ball, None, None, None, stone, None]
    assert "board" not in ready and page.locator("#graph-arrange").is_disabled()
    column = spots(page)
    assert len({x for x, y in column.values()}) == 1 and max(ends(page)) < 16

    # ---- a node goes where it is put, and nothing of the effect does
    page.locator(".graph-name").nth(1).click()
    seek(page, .4)
    before, count = state(page), steps(page)
    by(page, boom, 243, -109, release=False)
    now = spots(page)
    assert now == {**column, boom: [column[boom][0]+240, column[boom][1]-112]}, "on the grid, and no other node with it"
    assert max(ends(page)) < 16, "the lines are there while it moves"
    assert page.evaluate("vfxEasy.historyLength") == count and "board" not in page.evaluate("vfxEasy.document")
    page.mouse.up()
    moved = doc(page)
    assert bare(moved) == ready and set(moved["board"]) == {"nodes"} and len(moved["board"]["nodes"]) == 6
    assert state(page) == before and steps(page) == count+1 and "그대로입니다" in notice(page), "a drag is no choice, no other moment and one step"
    assert undo(page) == ready and spots(page) == column and "노드의 자리" in notice(page)
    assert redo(page) == moved and spots(page) == now and state(page) == before
    # It goes on playing.
    page.click("#play")
    by(page, stone, 240, -112, release=False)
    page.mouse.up()
    assert page.evaluate("vfxEasy.playing")
    page.click("#play")
    # Back again before it was let go: by Esc, by Ctrl+Z, by the way.
    laid, count = doc(page), steps(page)
    for key in ("Escape", "Control+z"):
        by(page, ember, 150, 40, release=False)
        page.keyboard.press(key)
        page.mouse.up()
        assert doc(page) == laid and steps(page) == count and spots(page)[boom] == now[boom], key
    by(page, ember, 3, 1)
    assert doc(page) == laid and page.evaluate("vfxEasy.selectedId") == ember, "a press that hardly moves is a press"
    # Numbers, ends and ✕ stay what they are.
    box = node(page, stone).locator("input").first
    x, y = middle(box)
    drag(page, (x, y), (x+60, y+30))
    assert doc(page) == laid and page.evaluate("document.activeElement.closest('[data-node]')?.dataset.node") == stone
    box.fill("+5")
    box.press("Enter")
    typed = doc(page)
    assert typed["board"] == laid["board"] and round(typed["cues"][3]["delay"]*30) == round(typed["beats"]["hit"]*30)+5
    assert undo(page) == laid
    drag(page, node(page, stone).locator('[data-port="time"]'), moment(page, "launch"))
    assert doc(page)["cues"][3]["link"] == "launch" and doc(page)["board"] == laid["board"]
    assert undo(page) == laid
    # The keyboard: eight at a time, a row of them one step.
    count = steps(page)
    node(page, ember).locator(".graph-name").focus()
    for key in ("ArrowRight", "ArrowRight", "Shift+ArrowDown"):
        page.keyboard.press(key)
    a, b = laid["board"]["nodes"][ember], doc(page)["board"]["nodes"][ember]
    assert [b[0]-a[0], b[1]-a[1]] == [16, 40] and steps(page) == count+1 and page.evaluate("document.activeElement.closest('[data-node]').dataset.node") == ember
    assert undo(page) == laid

    # ---- out of sight and found again, in one column again
    x, y = middle(reach(page, ember).locator(".graph-name"))
    drag(page, (x, y), field(page, 655, 268), release=False)
    page.wait_for_function("document.querySelector('.graph-field').scrollLeft>260&&document.querySelector('.graph-field').scrollTop>60")
    page.mouse.up()
    far = doc(page)["board"]["nodes"][ember]
    assert far[0] > 500 and bare(doc(page)) == ready, far
    box = page.locator(".graph-field").bounding_box()
    assert all(abs(moment(page, k).bounding_box()["x"]-box["x"]-9) < 1.5 and moment(page, k).bounding_box()["y"] > box["y"] for k in ("launch", "flight", "hit")), "the moments stay at the edge"
    top(page)
    assert not seen(page, node(page, ember))
    for _ in range(3):
        if seen(page, node(page, ember)):
            break
        page.locator(".graph-away button:visible").last.click()
        frames(page)
    assert seen(page, node(page, ember)) and page.evaluate("document.activeElement.closest('[data-node]').dataset.node") == ember
    top(page)
    page.click("#view-timeline")
    page.locator(f'.seq-row[data-track="{ball}"] .seq-name').click()
    page.locator(f'.seq-row[data-track="{ember}"] .seq-name').click()
    page.click("#view-nodes")
    assert seen(page, node(page, ember)), "the chosen layer comes into view"
    low(page)
    spread = doc(page)
    page.click("#graph-arrange")
    assert doc(page) == ready and spots(page) == column and page.locator("#graph-arrange").is_disabled(), "arranged again there is nothing left of it"
    assert undo(page) == spread and redo(page) == ready

    # ---- many moves do not push a change of the work out of the steps back
    page.locator("#clip-start").fill("3")
    page.locator("#clip-start").press("Tab")
    late = doc(page)
    assert bare(late) != ready
    for n in range(56):
        node(page, (boom, stone)[n % 2]).locator(".graph-name").focus()
        page.keyboard.press("ArrowRight")
    many, count = steps(page), 0
    while bare(doc(page)) == late:
        page.click("#undo")
        count += 1
    assert many < 105 and count == 51 and doc(page) == ready, (many, count)

    # ---- several nodes: with a rectangle, and by any of them
    low(page)
    top(page)
    drag(page, field(page, 480, 8), field(page, 300, 180), release=False)
    assert "레이어 4개" in hint(page) and page.locator(".caught").count() == 4
    page.keyboard.press("Escape")
    page.mouse.up()
    assert page.locator(".graph-lasso").is_hidden() and page.locator("#batch-tools").is_hidden()
    drag(page, field(page, 480, 130), field(page, 300, 268))
    assert page.locator("#batch-count").inner_text() == "3개 선택" and page.locator('.graph-name[aria-pressed="true"]').count() == 3
    low(page)
    by(page, stone, 240, -48)
    assert {k: [v[0]-column[k][0], v[1]-column[k][1]] for k, v in spots(page).items()} == {tail: [0, 0], ball: [0, 0], boom: [240, -48], stone: [240, -48], smoke: [240, -48], ember: [0, 0]}
    assert page.locator("#batch-count").inner_text() == "3개 선택" and bare(doc(page)) == ready

    # ---- a group: made, named, folded, moved, opened, dissolved
    page.click("#batch-group")
    page.locator(".graph-ideas button", has_text="폭발").click()
    group = doc(page)
    assert [c.get("group", {}).get("name") for c in group["cues"]] == [None, None, "폭발", "폭발", "폭발", None] and "타임라인" in notice(page)
    low(page)
    assert frame(page, "폭발").locator("small").inner_text().startswith("3개") and page.evaluate("document.activeElement.getAttribute('aria-label')") == "「폭발」 이름 바꾸기"
    corners = page.evaluate("""([ids])=>{const f=document.querySelector('.graph-frame').getBoundingClientRect();return ids.every(id=>{const r=document.querySelector('[data-node="'+id+'"]').getBoundingClientRect();return r.left>f.left&&r.right<f.right&&r.top>f.top+20&&r.bottom<f.bottom;});}""", [[boom, stone, smoke]])
    assert corners
    page.click("#view-timeline")
    assert "폭발" in page.locator(".seq-group").inner_text()
    page.click("#view-nodes")
    low(page)
    open_spots = spots(page)
    frame(page, "폭발").locator(".graph-tuck").click()
    shut = doc(page)
    assert bare(shut) == bare(group) and shut["board"]["folded"] == [group["cues"][2]["group"]["id"]] and shut["board"]["nodes"] == group["board"]["nodes"]
    one = pile(page, "폭발")
    assert page.locator("[data-node]").count() == 3 and one.locator(".graph-words small").inner_text().startswith("3개") and one.locator(".graph-outside b").all_inner_texts() == ["충돌 3"]
    assert one.locator(".graph-dots i").count() == 1 and page.locator(".graph-wire").count() == 4 and page.evaluate("document.activeElement.classList.contains('graph-open')")
    page.click("#view-timeline")
    assert page.locator(".seq-row").count() == 6 or page.locator(".seq-row[data-track]").count() >= 6, "the timeline has all the layers"
    page.click("#view-nodes")
    low(page)
    # A wire and a material need a layer, and the group says that it is folded.
    count = steps(page)
    drag(page, moment(page, "launch").locator("[data-port]"), one, release=False)
    assert "접힌 묶음" in hint(page)
    page.mouse.up()
    assert doc(page) == shut and steps(page) == count
    drag(page, one.locator(".graph-name"), field(page, 520, 210))
    aside = doc(page)
    delta = [aside["board"]["nodes"][boom][i]-shut["board"]["nodes"][boom][i] for i in (0, 1)]
    assert any(delta) and all([aside["board"]["nodes"][k][i]-shut["board"]["nodes"][k][i] for i in (0, 1)] == (delta if k in (boom, stone, smoke) else [0, 0]) for k in aside["board"]["nodes"])
    assert undo(page) == shut
    pile(page, "폭발").locator(".graph-open").click()
    assert doc(page) == group and spots(page) == open_spots, "open again it is as before"
    assert undo(page) == shut and undo(page) == group and redo(page) == shut and redo(page) == group
    # Its own line moves all of it, and the pencil gives another name.
    head = frame(page, "폭발").locator(".graph-head small")
    x, y = middle(head)
    drag(page, (x, y), (x-24, y+40))
    assert {k: [v[0]-open_spots[k][0], v[1]-open_spots[k][1]] for k, v in spots(page).items() if k in (boom, stone, smoke)} == {k: [-24, 40] for k in (boom, stone, smoke)}
    undo(page)
    frame(page, "폭발").get_by_role("button", name="이름 바꾸기").click()
    page.keyboard.type("큰 폭발")
    page.keyboard.press("Enter")
    assert frame(page, "큰 폭발").count() == 1 and bare(undo(page)) == bare(group)
    frame(page, "폭발").get_by_role("button", name="묶음 해제").click()
    free = doc(page)
    assert not any("group" in c for c in free["cues"]) and free["board"] == group["board"] and page.locator(".graph-frame").count() == 0
    assert undo(page) == group
    if page.locator("#batch-tools").is_visible():
        page.click("#batch-toggle")

    # ---- a material from the library: to a spot, a moment, a layer
    count = steps(page)
    low(page)
    drag(page, material(page, "kit-smoke-curl"), field(page, 280, 250), release=False)
    assert "이 자리에 놓습니다" in carried(page) and "이 자리에 놓습니다" in hint(page) and page.locator(".graph-spot").is_visible() and page.evaluate("vfxEasy.document.cues.length") == 6
    spot = page.evaluate("[document.querySelector('.graph-spot').offsetLeft,document.querySelector('.graph-spot').offsetTop]")
    page.mouse.up()
    got = doc(page)
    fresh = got["cues"][-1]
    assert len(got["cues"]) == 7 and got["cues"][:-1] == group["cues"] and steps(page) == count+1 and "link" not in fresh and "follow" not in fresh
    assert spots(page)[fresh["id"]] == spot and page.evaluate("vfxEasy.selectedId") == fresh["id"] and carried(page) is None and not page.locator("#link-graph.receiving").count()
    assert undo(page) == group, "one step back takes the layer and its place"
    assert redo(page) == got and undo(page) == group
    launch, hit = group["beats"]["launch"], group["beats"]["hit"]
    for key, words in (("launch", "발사에 연결"), ("flight", "비행에 연결"), ("hit", "충돌(타격)에 연결")):
        drag(page, material(page, "kit-smoke-curl"), moment(page, key), release=False)
        assert words in carried(page) and "over" in moment(page, key).get_attribute("class")
        page.mouse.up()
        got = doc(page)
        fresh = got["cues"][-1]
        assert fresh["link"] == key and abs(fresh["delay"]-(hit if key == "hit" else launch)) < 1e-9 and got["beats"] == group["beats"] and got["cues"][:-1] == group["cues"] and steps(page) == count+1, key
        assert key != "flight" or abs(fresh["duration"]-(hit-launch)) < 1e-9
        assert undo(page) == group
        low(page)
    drag(page, material(page, "kit-spark-ember"), node(page, ball), release=False)
    assert "위치를 따라가게" in carried(page)
    page.mouse.up()
    got = doc(page)["cues"][-1]
    assert got["follow"] == ball and [got["offsetX"], got["offsetY"], got["delay"]] == [0, 0, group["cues"][1]["delay"]]
    assert undo(page) == group
    # The shape that was looked at last is the one that comes along.
    page.fill("#material-query", "연기")
    page.locator("#material-results .library-open").first.click()
    page.wait_for_selector("#sample-dialog[open]")
    page.locator("#sample-shapes [data-shape]").nth(3).click()
    shape = page.evaluate("document.querySelector('#sample-shapes [aria-pressed=true],#sample-shapes [aria-selected=true],#sample-shapes [aria-current=true]')?.dataset.shape")
    page.keyboard.press("Escape")
    card = page.locator("#material-results .library-open").first
    assert shape and card.get_attribute("data-shape") == shape, (shape, card.get_attribute("data-shape"))
    low(page)
    drag(page, card, field(page, 280, 250))
    dragged = doc(page)["cues"][-1]
    assert undo(page) == group
    page.locator("#material-results .library-add").first.click()
    added = doc(page)["cues"][-1]
    assert {**dragged, "id": 0, "options": {**dragged["options"], "seed": 0}} == {**added, "id": 0, "options": {**added["options"], "seed": 0}}, "the same layer as with ＋"
    assert undo(page) == group

    # ---- nothing happens where nothing can, and it is said before
    def refused(target, words, before, card="kit-smoke-curl"):
        count = steps(page)
        drag(page, material(page, card), target if isinstance(target, tuple) else middle(target), release=False)
        assert words in carried(page), carried(page)
        page.mouse.up()
        assert doc(page) == before and steps(page) == count and carried(page) is None and "추가하지 않았습니다" in notice(page), notice(page)
        assert not page.locator("#sample-dialog").is_visible() and page.locator(".graph-spot").is_hidden()

    low(page)
    refused((1200, 200), "노드 화면의 빈 곳", group)
    drag(page, material(page, "kit-smoke-curl"), moment(page, "hit"), release=False)
    page.keyboard.press("Escape")
    page.mouse.up()
    assert doc(page) == group and "취소" in notice(page) and not page.locator("#sample-dialog").is_visible() and carried(page) is None
    refused(node(page, tail), "본체", group)
    page.get_by_role("button", name="다른 효과로 교체").click()
    low(page)
    refused(field(page, 280, 250), "교체할 재료를 고르는 중", group)
    page.click("#replace-cancel")
    page.click("#view-timeline")
    low(page)
    refused((700, 560), "「노드」 보기", group)
    page.click("#view-nodes")
    # A press on a card is the preview and the ＋ adds, as before.
    material(page, "kit-smoke-curl").click()
    assert page.locator("#sample-dialog").is_visible() and doc(page) == group
    page.keyboard.press("Escape")
    # Without room to keep it, nothing of it stays.
    count = steps(page)
    page.evaluate("()=>{window.keep=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError');};}")
    low(page)
    drag(page, material(page, "kit-smoke-curl"), moment(page, "hit"))
    page.evaluate("()=>{Storage.prototype.setItem=window.keep;}")
    assert doc(page) == group and steps(page) == count and "저장 공간" in notice(page)
    # Sixteen layers are the most.
    while len(doc(page)["cues"]) < 16:
        page.get_by_role("button", name="레이어 복제").click()
    full = doc(page)
    assert set(full["board"]["nodes"]) == {c["id"] for c in full["cues"]}
    low(page)
    refused(moment(page, "hit"), "16개라", full)
    refused(field(page, 280, 250), "16개라", full)
    for _ in range(10):
        undo(page)
    assert doc(page) == group

    # ---- kept with the work, and no part of what it puts out
    frame(page, "폭발").locator(".graph-tuck").click()
    kept, places = doc(page), spots(page)

    def package(name):
        if not page.locator("#export-composite").is_visible():
            page.click("#layer-export")
        with page.expect_download(timeout=60000) as got:
            page.click("#export-composite")
        got.value.save_as(Path(folder)/name)
        with zipfile.ZipFile(Path(folder)/name) as pack:
            return {n: pack.read(n) for n in pack.namelist()}

    sheet = package("laid.zip")
    with page.expect_download() as got:
        page.click("#save-document")
    got.value.save_as(Path(folder)/"laid.guided.json")
    assert json.loads((Path(folder)/"laid.guided.json").read_text("utf8")) == kept
    page.click("#view-timeline")
    page.click("#view-nodes")
    assert doc(page) == kept and spots(page) == places
    page.reload()
    assert doc(page) == kept and spots(page) == places and pile(page, "폭발").count() == 1, "after the page was opened again"
    for path in ("laid.guided.json", "laid.zip"):
        other = start()
        other.set_input_files("#document-file", Path(folder)/path)
        other.wait_for_function("vfxEasy.document.cues.length===6")
        other.click("#view-nodes")
        assert doc(other) == kept and spots(other) == places, path
        other.context.close()
    page.click("#layer-save")
    page.wait_for_function("()=>document.querySelector('#assembly-vfx-name').value===vfxEasy.document.name")
    page.fill("#assembly-vfx-name", "놓아 둔 불덩이")
    page.click("#save-assembly-vfx")
    assert "보관 완료" in page.inner_text("#assembly-vfx-status")
    page.click("#layer-save")
    pile(page, "폭발").locator(".graph-open").click()
    page.click("#graph-arrange")
    plain = doc(page)
    assert "board" not in plain and bare(plain) == bare(kept)
    flat = package("plain.zip")
    changed = sorted(n.split(".", 1)[1] for n in sheet if sheet[n] != flat[n])
    assert set(sheet) == set(flat) and changed == ["guided.json", "handoff.json"], "the picture, its data and what a game reads are the same to the byte"
    papers = [next(json.loads(pack[n]) for n in pack if n.endswith(".handoff.json")) for pack in (sheet, flat)]
    assert papers[0].pop("guidedDocument") == kept and papers[1].pop("guidedDocument") == plain and papers[0] == papers[1], "only the editable work in it knows of the nodes"
    page.click("#tab-effects")
    page.click("#layer-add")
    page.fill("#effect-search", "놓아 둔 불덩이")
    page.locator("#library-picks button").first.click()
    page.wait_for_selector("#open-vfx-assembly:visible")
    page.click("#open-vfx-assembly")
    again = doc(page)
    assert again["board"] == kept["board"] and again["cues"] == kept["cues"], "from the shelf"
    page.context.close()

    # ---- twelve layers in two columns with a folded group: no name lies on another at any width
    page = start()
    page.click("#view-nodes")
    materials = ("part-trail", "kit-fire-ball", "kit-fire-grain", "kit-stone-facet", "kit-smoke-grain", "kit-spark-ember", "kit-smoke-curl", "kit-glint-mote")
    ids = [add(page, m) for m in materials]
    page.click("#graph-fit")
    low(page)
    for id in ids[:3]:
        drag(page, moment(page, "flight").locator("[data-port]"), node(page, id).locator(".graph-name"))
        low(page)
    page.click("#batch-toggle")
    page.click("#batch-all")
    for id in ids[:4]:
        node(page, id).locator(".graph-name").click()
    page.click("#batch-group")
    page.keyboard.type("잔여 효과와 이름이 긴 묶음")
    page.keyboard.press("Enter")
    doc(page)
    low(page)
    page.locator(".graph-tuck").first.evaluate("e=>e.scrollIntoView({block:'nearest'})")
    for size, unit in (((1366, 768), "frame"), ((1100, 768), "frame"), ((1366, 768), "second"), ((1920, 1080), "second")):
        page.set_viewport_size({"width": size[0], "height": size[1]})
        page.click("#unit-"+unit)
        for shut in (False, True):
            if shut:
                page.locator(".graph-tuck").first.click()
            crossed = page.evaluate("""()=>{
                const box=e=>e.getBoundingClientRect(),bad=[];
                for(const n of document.querySelectorAll('[data-node],[data-fold],.graph-head')){
                    const parts=[...n.querySelectorAll('.graph-time b,.graph-number:not([hidden]) :is(span,input,i),.graph-words b,.graph-words small,.graph-target,.graph-outside :is(b,small),.graph-open,button:not(.graph-name,.graph-port,.graph-free)'),...(n.matches('.graph-head')?n.querySelectorAll('small'):[])].filter(e=>e.offsetParent&&box(e).width&&!e.closest('[hidden]'));
                    for(const [i,a] of parts.entries()){
                        const p=box(a),o=box(n);
                        if(p.left<o.left-1||p.right>o.right+1||p.top<o.top-1||p.bottom>o.bottom+1)bad.push(['out',a.className||a.tagName,a.textContent]);
                        for(const b of parts.slice(i+1)){const q=box(b);if(a!==b&&Math.min(p.right,q.right)-Math.max(p.left,q.left)>1&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>1&&!a.contains(b))bad.push([a.textContent||a.value,b.textContent||b.value]);}
                    }
                }
                return bad;
            }""")
            assert crossed == [], (size, unit, shut, crossed[:6])
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), size
        page.locator(".graph-open").first.click()
    page.set_viewport_size({"width": 390, "height": 844})
    assert not page.locator("#link-graph").is_visible() and not page.locator("#graph-arrange").is_visible()
    page.context.close()
    page = browser.new_page()
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("window.vfxEasy")
    assert not page.locator("#graph-arrange").is_visible()
    assert not errors, errors
print("Nodes that are moved, taken from the library and folded, and an effect that does not know of it passed")
