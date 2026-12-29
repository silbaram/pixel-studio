"""How the nodes of VFX 제작 are looked at: larger, smaller, by the small map, and a group that takes one more without being dissolved. In an empty profile."""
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

    def everything(page):
        """The work, the steps back, what is kept in the browser, the choice and the moment: nothing of it is a matter of looking."""
        page.wait_for_function(SETTLED)
        return page.evaluate("JSON.stringify([vfxEasy.document,vfxEasy.historyLength,localStorage.getItem('pixel-vfx-studio.layers.v1'),vfxEasy.selectedId,vfxEasy.time,document.querySelector('#undo').disabled,document.querySelector('#redo').disabled])")

    def steps(page):
        return page.evaluate("vfxEasy.historyLength")

    def low(page):
        page.evaluate("scrollTo(0,document.documentElement.scrollHeight)")

    def frames(page):
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")

    def field(page):
        return page.locator(".graph-field").bounding_box()

    def scroll(page, to=None):
        if to:
            page.locator(".graph-field").evaluate("(e,to)=>e.scrollTo(...to)", to)
        frames(page)
        return page.locator(".graph-field").evaluate("e=>[e.scrollLeft,e.scrollTop]")

    def percent(page):
        return page.locator("#graph-percent").inner_text()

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

    def drag(page, begin, to, release=True, button="left"):
        x, y = begin if isinstance(begin, tuple) else middle(begin)
        X, Y = to if isinstance(to, tuple) else middle(to)
        page.mouse.move(x, y)
        page.mouse.down(button=button)
        for n in range(1, 7):
            page.mouse.move(x+(X-x)*n/6, y+(Y-y)*n/6)
        if release:
            page.mouse.up(button=button)
            return doc(page)

    def wheel(page, x, y, notches, control=True):
        page.mouse.move(x, y)
        if control:
            page.keyboard.down("Control")
        for _ in range(abs(notches)):
            page.mouse.wheel(0, -100 if notches > 0 else 100)
            frames(page)
        if control:
            page.keyboard.up("Control")

    def held(page, x, y):
        """What of every node lies under a spot of the page, in parts of the node."""
        return page.evaluate("""([x,y])=>Object.fromEntries([...document.querySelectorAll('[data-node],[data-fold]')].map(e=>{
            const r=e.getBoundingClientRect();return [e.dataset.node??e.dataset.fold,[(x-r.left)/r.width,(y-r.top)/r.height]];}))""", [x, y])

    def far(a, b):
        return max(abs(a[k][i]-b[k][i]) for k in a for i in (0, 1))

    def ends(page):
        """How far every line of a single node is from the two ends that it belongs to, in the measure of the nodes."""
        frames(page)
        return page.evaluate("""()=>{
            const mid=e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];},zoom=parseFloat(getComputedStyle(document.querySelector('#link-graph')).getPropertyValue('--zoom'));
            return [...document.querySelectorAll('.graph-wires:not(.over) .graph-wire')].map(g=>{
                const p=g.querySelector('.line'),m=p.getScreenCTM(),at=n=>{const q=p.getPointAtLength(n).matrixTransform(m);return [q.x,q.y];},own=document.querySelector('[data-node="'+g.dataset.id+'"]');
                const cue=vfxEasy.document.cues.find(c=>c.id===g.dataset.id),time=g.dataset.kind==='time';
                const from=time?document.querySelector('[data-moment="'+cue.link+'"] .graph-port'):document.querySelector('[data-node="'+cue.follow+'"] .graph-port.out');
                if(!own||!from)return null;
                const off=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
                return Math.max(off(at(0),mid(from))/(time?1:zoom),off(at(p.getTotalLength()),mid(own.querySelector(time?'.graph-port.time':'.graph-port.in')))/zoom);
            }).filter(n=>n!==null);
        }""")

    def map_box(page):
        """The map in the measure of the page: the part that is seen, and every node of it."""
        frames(page)
        return page.evaluate("""()=>{
            const box=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
            return {seen:box(document.querySelector('.graph-map .seen')),cards:[...document.querySelectorAll('.graph-map .card')].map(box),groups:document.querySelectorAll('.graph-map .group').length,folds:document.querySelectorAll('.graph-map .card.fold').length};
        }""")

    def same_view(page):
        """What the map shows as seen are the nodes that are seen beside the moments, in the same proportion."""
        m, f = map_box(page), field(page)
        inside = lambda b, r: r[0] < b[0]+b[2]/2 < r[0]+r[2] and r[1] < b[1]+b[3]/2 < r[1]+r[3]
        there = page.evaluate("[...document.querySelectorAll('[data-node],[data-fold]')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];})")
        client = page.locator(".graph-field").evaluate("e=>[e.clientWidth,e.clientHeight]")
        assert [inside(b, m["seen"]) for b in m["cards"]] == [inside(b, [f["x"]+139, f["y"]+1, client[0]-138, client[1]]) for b in there], (m, there)
        return m

    def said(page):
        return page.locator("#notice").inner_text()

    def hint(page):
        return page.locator(".graph-hint").inner_text()

    def ghost(page):
        return page.locator(".carried-material").inner_text() if page.locator(".carried-material").count() else None

    def undo(page):
        page.click("#undo")
        doc(page)
        low(page)
        return doc(page)

    def redo(page):
        page.click("#redo")
        doc(page)
        low(page)
        return doc(page)

    def add(page, id):
        count = len(doc(page)["cues"])
        page.fill("#material-query", id)
        page.locator(f'#material-results [data-add="{id}"]').first.click()
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=count+1)
        return doc(page)["cues"][-1]["id"]

    def material(page, id):
        page.fill("#material-query", id)
        low(page)
        return page.locator(f'#material-results [data-id="{id}"]').first

    def group(page, ids, name):
        node(page, ids[0]).locator(".graph-name").click()
        for id in ids[1:]:
            node(page, id).locator(".graph-name").click(modifiers=["Control"])
        page.click("#batch-group")
        page.keyboard.type(name)
        page.keyboard.press("Enter")
        page.click("#batch-toggle") if page.locator("#batch-tools").is_visible() else None
        doc(page)

    # ---- twelve layers in three columns, a flight and an impact among them, nine of them in two groups
    page = start()
    page.click("#view-nodes")
    assert page.locator(".graph-map").is_hidden() and all(page.locator(b).is_disabled() for b in ("#graph-smaller", "#graph-larger", "#graph-usual", "#graph-whole", "#graph-map-toggle")), "without a node there is nothing to look at"
    ids = [add(page, m) for m in ("part-trail", "kit-fire-ball", "kit-fire-grain", "kit-stone-facet", "kit-smoke-grain", "kit-spark-ember", "kit-smoke-curl", "kit-glint-mote", "kit-spark-ember", "kit-smoke-grain", "kit-stone-facet", "part-ring")]
    page.click("#unit-frame")
    low(page)
    node(page, ids[1]).locator(".graph-name").click()
    page.fill("#clip-length", "24")
    page.press("#clip-length", "Tab")

    def pull(which, of, target):
        port = (moment(page, of) if which == "key" else node(page, of)).locator(f'[data-port="{which}"]')
        port.scroll_into_view_if_needed()
        return drag(page, port, target)

    low(page)
    pull("key", "flight", node(page, ids[1]))
    pull("time", ids[0], moment(page, "flight"))
    pull("in", ids[0], node(page, ids[1]))
    for id in ids[2:6]:
        node(page, id).evaluate("e=>document.querySelector('.graph-field').scrollTop=e.offsetTop-80")
        frames(page)
        pull("time", id, moment(page, "hit"))
    scroll(page, [0, 0])
    group(page, ids[:4], "비행")
    page.click("#graph-whole")
    low(page)
    group(page, ids[4:9], "폭발")
    ready = doc(page)
    assert [c.get("group", {}).get("name") for c in ready["cues"]] == ["비행"]*4+["폭발"]*5+[None]*3 and "board" not in ready, "nine in groups, made at another size"

    # ---- larger and smaller: by the buttons, back to the usual size, all of it
    assert percent(page) != "100%"
    page.click("#graph-usual")
    scroll(page, [0, 0])
    low(page)
    was = everything(page)
    assert percent(page) == "100%" and page.locator("#graph-usual").is_disabled()
    size = {k: moment(page, k).bounding_box() for k in ("launch", "flight", "hit")}
    canvas = page.locator("#easy-canvas").bounding_box()
    seen = []
    for button, stop in (("#graph-larger", "200%"), ("#graph-smaller", "25%")):
        while percent(page) != stop:
            page.click(button)
            seen.append(percent(page))
            assert max(ends(page)) < 16.5, (percent(page), ends(page))
            same_view(page)
            width = node(page, ids[0]).bounding_box()["width"]
            assert abs(width-208*int(percent(page)[:-1])/100) < .6
        assert page.locator(button).is_disabled()
    assert seen == ["125%", "150%", "200%", "150%", "125%", "100%", "80%", "65%", "50%", "35%", "25%"], seen
    scroll(page, [0, 0])
    assert {k: moment(page, k).bounding_box() for k in size} == size, "the moments keep their size and their place"
    page.click("#graph-whole")
    whole = percent(page)
    f = field(page)
    assert page.locator(".graph-field").evaluate("e=>e.scrollWidth<=e.clientWidth&&e.scrollHeight<=e.clientHeight") and page.locator(".graph-away").is_hidden()
    assert page.evaluate("[...document.querySelectorAll('.graph-frame,[data-node]')].every(e=>{const r=e.getBoundingClientRect(),f=document.querySelector('.graph-field').getBoundingClientRect(),m=document.querySelector('.graph-map').getBoundingClientRect();return r.left>f.left+138&&r.right<f.right&&r.top>=f.top&&r.bottom<=f.bottom&&(r.right<=m.left||r.bottom<=m.top);})"), "all of it, and none under the map"
    page.click("#graph-usual")
    assert percent(page) == "100%"

    # ---- the wheel: what is under the pointer stays there, the page and the picture keep their size
    scroll(page, [0, 0])
    f = field(page)
    for x, y in ((f["x"]+200, f["y"]+60), (f["x"]+330, f["y"]+140), (f["x"]+500, f["y"]+230)):
        a = held(page, x, y)
        wheel(page, x, y, 3)
        assert int(percent(page)[:-1]) > 150 and far(a, held(page, x, y)) < .03, (percent(page), far(a, held(page, x, y)))
        # In a corner where nothing is it stays as well, and a press there is none that moves anything.
        wheel(page, x, y, -3)
        assert percent(page) == "100%" and far(a, held(page, x, y)) < .03, (percent(page), far(a, held(page, x, y)))
    # It does so where there is nothing left to scroll, and comes back to where it was.
    for at in ([0, 0], [0, 300]):
        scroll(page, at)
        for x, y in ((f["x"]+300, f["y"]+150), (f["x"]+640, f["y"]+20)):
            a = held(page, x, y)
            wheel(page, x, y, -4)
            # Less than one pixel: half of one for the whole pixels of the scroll, the rest for the whole pixels of the mouse. A node is 25 of them high here.
            assert percent(page) == "53%" and far(a, held(page, x, y)) < .04 and max(ends(page)) < 16.5, (at, far(a, held(page, x, y)))
            same_view(page)
            wheel(page, x, y, 4)
            assert percent(page) == "100%" and far(a, held(page, x, y)) < .03 and all(abs(p-q) <= 2 for p, q in zip(scroll(page), at)), (at, scroll(page))
    wheel(page, f["x"]+300, f["y"]+150, 30)
    assert percent(page) == "200%"
    wheel(page, f["x"]+300, f["y"]+150, -60)
    assert percent(page) == "25%"
    assert page.evaluate("[visualViewport.scale,devicePixelRatio,innerWidth]") == [1, 1, 1366], "the page is not zoomed, not even at the ends of the scale"
    box = page.locator("#easy-canvas").bounding_box()
    assert [box["width"], box["height"]] == [canvas["width"], canvas["height"]]
    page.click("#graph-usual")
    # Without Ctrl the wheel scrolls, and the middle button takes the field along.
    scroll(page, [0, 0])
    wheel(page, f["x"]+300, f["y"]+150, -1, control=False)
    page.wait_for_function("document.querySelector('.graph-field').scrollTop>=99")
    assert percent(page) == "100%"
    scroll(page, [0, 200])
    x, y = middle(node(page, ids[5]).locator(".graph-name"))
    page.mouse.move(x, y)
    page.mouse.down(button="middle")
    page.mouse.move(x, y-30)
    page.mouse.move(x, y-70)
    assert scroll(page) == [0, 270] and page.locator("#link-graph.panning").count() == 1
    page.mouse.up(button="middle")
    page.mouse.move(x, y)
    assert scroll(page) == [0, 270] and page.locator("#link-graph.panning").count() == 0
    assert everything(page) == was, "none of this is a change of the work"

    # ---- the small map: everything, what is seen, and the way there
    for size_, zoom in (((1366, 768), "100%"), ((1440, 900), "100%"), ((1366, 768), "150%")):
        page.set_viewport_size({"width": size_[0], "height": size_[1]})
        low(page)
        while percent(page) != zoom:
            page.click("#graph-larger")
        scroll(page, [0, 0])
        m = same_view(page)
        assert len(m["cards"]) == 12 and m["groups"] == 2 and m["folds"] == 0
        inside = page.locator(".graph-map svg").bounding_box()
        assert all(inside["x"]-1 <= x and x+w <= inside["x"]+inside["width"]+1 and inside["y"]-1 <= y and y+h <= inside["y"]+inside["height"]+1 for x, y, w, h in m["cards"]+[m["seen"]])
        # A press goes there, and the part that is seen is dragged.
        x, y, w, h = m["cards"][-1]
        page.mouse.click(x+w/2, y+h/2)
        frames(page)
        assert page.evaluate("id=>{const r=document.querySelector('[data-node=\"'+id+'\"]').getBoundingClientRect(),f=document.querySelector('.graph-field').getBoundingClientRect();return r.top>=f.top&&r.bottom<=f.bottom;}", ids[-1]), "the last node is there"
        same_view(page)
        x, y, w, h = map_box(page)["seen"]
        page.mouse.move(x+w/2, y+h/2)
        page.mouse.down()
        page.mouse.move(x+w/2, y+h/2-10)
        page.mouse.move(x+w/2, y+h/2-h/2)
        after = map_box(page)["seen"]
        assert abs(after[1]-(y-h/2)) < 1.5, "it goes with the pointer"
        page.keyboard.press("Escape")
        page.mouse.up()
        assert abs(map_box(page)["seen"][1]-y) < 1.5, "and back by Esc"
        page.locator(".graph-map svg").focus()
        now = scroll(page)
        page.keyboard.press("ArrowUp")
        page.wait_for_function("y=>document.querySelector('.graph-field').scrollTop===y-40", arg=now[1])
        same_view(page)
    assert everything(page) == was
    # It can be put away, stays away, and comes back.
    page.click("#graph-usual")
    page.click(".graph-map-hide")
    assert page.locator(".graph-map").is_hidden() and page.locator("#graph-map-toggle").inner_text() == "미니맵 보기" and page.evaluate("document.activeElement.id") == "graph-map-toggle"
    page.click("#view-timeline")
    page.click("#view-nodes")
    assert page.locator(".graph-map").is_hidden()
    page.reload()
    doc(page)
    assert page.locator(".graph-map").is_hidden() and page.locator("#link-graph").is_visible() and doc(page) == ready
    page.click("#graph-map-toggle")
    assert page.locator(".graph-map").is_visible() and page.locator("#graph-map-toggle").inner_text() == "미니맵 숨기기"

    # ---- at any size: nodes and groups are moved, wires drawn, nodes chosen with a rectangle, and the map follows
    page.click("#unit-frame")
    for zoom in ("50%", "150%"):
        base_ = doc(page)
        while percent(page) != zoom:
            page.click("#graph-smaller" if int(zoom[:-1]) < int(percent(page)[:-1]) else "#graph-larger")
        low(page)
        z = int(zoom[:-1])/100
        scroll(page, [0, 0])
        f = field(page)
        card = node(page, ids[0]).locator(".graph-name")
        x, y = middle(card)
        before = map_box(page)
        drag(page, (x, y), (x+120*z, y+64*z), release=False)
        assert page.evaluate("getComputedStyle(document.querySelector('.graph-map')).pointerEvents") == "none", "out of the way while something is dragged"
        assert max(ends(page)) < 16.5
        assert map_box(page)["cards"] != before["cards"], "the map follows"
        page.mouse.up()
        moved = doc(page)
        assert [moved["board"]["nodes"][ids[0]][i]-(0, 24)[i] for i in (0, 1)] == [120, 64] and moved["cues"] == base_["cues"], (zoom, moved["board"]["nodes"][ids[0]])
        assert undo(page) == base_
        # A whole group by its line.
        low(page)
        head = frame(page, "비행").locator(".graph-head small")
        x, y = middle(head)
        drag(page, (x, y), (x+80*z, y+40*z))
        assert [doc(page)["board"]["nodes"][id] for id in ids[:4]] == [[80, 64+56*i] for i in range(4)]
        assert undo(page) == base_
        # The last node is reached over the map, and gets a wire there.
        low(page)
        node(page, ids[-1]).evaluate("e=>{const f=document.querySelector('.graph-field'),r=e.getBoundingClientRect(),o=f.getBoundingClientRect();f.scrollTop+=r.top-o.top-60;}")
        frames(page)
        assert drag(page, node(page, ids[-1]).locator('[data-port="time"]'), moment(page, "launch"))["cues"][-1]["link"] == "launch"
        assert undo(page) == base_
        assert drag(page, node(page, ids[-1]).locator('[data-port="in"]'), node(page, ids[-2]))["cues"][-1]["follow"] == ids[-2]
        assert undo(page) == base_
        low(page)
        a, b = node(page, ids[-2]).bounding_box(), node(page, ids[-1]).bounding_box()
        drag(page, (a["x"]+a["width"]+20*z, a["y"]-2), (b["x"]+b["width"]/2, b["y"]+b["height"]/2))
        assert page.locator("#batch-count").inner_text() == "2개 선택", zoom
        page.click("#batch-toggle")
        assert doc(page) == base_
    page.click("#graph-usual")

    # ---- a group takes one more from the library, by its line or folded, and stays as it is
    def adds(target, name, card="kit-spark-ember"):
        """Drops a material on a group: one layer more, in it, and nothing else."""
        before, count = doc(page), steps(page)
        own = [c for c in before["cues"] if c.get("group", {}).get("name") == name]
        drag(page, material(page, card), target, release=False)
        words = ghost(page)
        assert f"「{name}」 묶음에 추가" in words and f"레이어 {len(own)}개 → {len(own)+1}개" in words and words.split("\n")[-1] in hint(page), words
        assert page.locator(".graph-frame.over,.graph-fold.over").count() == 1 and page.locator(".graph-spot").is_hidden() and page.evaluate("vfxEasy.historyLength") == count
        page.mouse.up()
        after = doc(page)
        fresh = after["cues"][-1]
        assert after["cues"][:-1] == before["cues"] and len(after["cues"]) == len(before["cues"])+1 and after["beats"] == before["beats"]
        assert fresh["group"] == {**own[0]["group"], "seed": before["seed"]} and fresh["delay"] == min(c["delay"] for c in own) and "link" not in fresh and "follow" not in fresh
        assert steps(page) == count+1 and "추가" in said(page) and page.evaluate("vfxEasy.selectedId") == fresh["id"]
        assert after.get("board", {}).get("folded") == before.get("board", {}).get("folded") and all(after["board"]["nodes"][k] == v for k, v in before.get("board", {}).get("nodes", {}).items())
        assert undo(page) == before and redo(page) == after
        low(page)
        return before, after

    scroll(page, [0, 0])
    before, after = adds(frame(page, "비행").locator(".graph-head"), "비행")
    assert frame(page, "비행").locator("small").inner_text().startswith("5개") and "board" not in after
    page.click("#view-timeline")
    assert "5개" in page.locator(".seq-group").first.inner_text() and "「비행」" in page.locator(f'.seq-row[data-track="{after["cues"][-1]["id"]}"] small').inner_text(), "the row says whose it is, for it stands under those of another group"
    page.click("#view-nodes")
    assert undo(page) == before
    # Folded, with places of its own, and seen from afar.
    low(page)
    scroll(page, [0, 0])
    x, y = middle(node(page, ids[1]).locator(".graph-name"))
    drag(page, (x, y), (x+8, y+8))
    frame(page, "비행").locator(".graph-tuck").click()
    shut = doc(page)
    outside = pile(page, "비행").locator(".graph-outside").inner_text()
    before, after = adds(pile(page, "비행"), "비행")
    assert before == shut and pile(page, "비행").locator(".graph-words small").inner_text().startswith("5개") and pile(page, "비행").locator(".graph-outside").inner_text() == outside
    new = after["cues"][-1]["id"]
    pile(page, "비행").locator(".graph-open").click()
    spots = doc(page)["board"]["nodes"]
    assert len({tuple(v) for v in spots.values()}) == 13 and all(abs(spots[new][0]-v[0]) >= 208 or abs(spots[new][1]-v[1]) >= 48 for k, v in spots.items() if k != new), "a place of its own"
    # Connected, the folded node counts it.
    frame(page, "비행").locator(".graph-tuck").click()
    page.click("#view-timeline")
    page.locator(f'.seq-row[data-track="{new}"] .seq-name').click()
    page.click("#view-nodes")
    low(page)
    page.click("#undo"), page.click("#undo"), page.click("#undo")
    assert doc(page) == shut
    for _ in range(3):
        page.click("#graph-smaller")
    low(page)
    adds(pile(page, "비행"), "비행")
    undo(page)
    pile(page, "비행").locator(".graph-open").click()
    low(page)
    adds(frame(page, "폭발").locator(".graph-head"), "폭발")
    undo(page)
    # On a layer of it the material follows that layer, and says that it stays outside.
    low(page)
    before = doc(page)
    drag(page, material(page, "kit-spark-ember"), node(page, ids[5]), release=False)
    assert "위치를 따라가게" in ghost(page) and "묶음에는 넣지 않습니다" in ghost(page) and page.locator(".graph-frame.over").count() == 0
    page.mouse.up()
    assert doc(page)["cues"][-1]["follow"] == ids[5] and "group" not in doc(page)["cues"][-1]
    assert undo(page) == before

    # ---- and it takes nodes that are in none
    def joins(moving, target, name, start=None):
        before, count = doc(page), steps(page)
        view = page.evaluate("[vfxEasy.selectedId,document.querySelector('#batch-count').textContent]")
        own = [c for c in before["cues"] if c.get("group", {}).get("name") == name]
        drag(page, start or node(page, moving[0]).locator(".graph-name"), target, release=False)
        words = page.locator(".graph-tag").inner_text()
        assert f"「{name}」 묶음에 넣기" in words and f"레이어 {len(own)}개 → {len(own)+len(moving)}개" in words and "그대로" in words and words == hint(page), words
        assert page.locator(".graph-frame.over,.graph-fold.over").count() == 1 and page.evaluate("vfxEasy.historyLength") == count
        page.mouse.up()
        after = doc(page)
        assert [{k: v for k, v in c.items() if k != "group"} for c in after["cues"]] == [{k: v for k, v in c.items() if k != "group"} for c in before["cues"]], "time, place, order, seed and connections stay"
        assert [c.get("group") for c in after["cues"]] == [{"id": own[0]["group"]["id"], "name": name, "seed": before["seed"]} if c["id"] in moving else c.get("group") for c in before["cues"]]
        assert after.get("beats") == before.get("beats") and steps(page) == count+1 and page.locator(".graph-tag").is_hidden() and "묶음에 넣기" in said(page)
        assert after.get("board", {}).get("folded") == before.get("board", {}).get("folded") and all(after["board"]["nodes"][k] == v for k, v in before.get("board", {}).get("nodes", {}).items() if k not in moving)
        assert page.evaluate("[vfxEasy.selectedId,document.querySelector('#batch-count').textContent]") == view
        assert undo(page) == before and redo(page) == after
        low(page)
        return after

    page.click("#graph-whole")
    low(page)
    one = joins([ids[9]], frame(page, "폭발").locator(".graph-head"), "폭발")
    assert frame(page, "폭발").locator("small").inner_text().startswith("6개")
    undo(page)
    frame(page, "폭발").locator(".graph-tuck").click()
    page.click("#graph-whole")
    low(page)
    node(page, ids[9]).locator(".graph-name").click()
    node(page, ids[11]).locator(".graph-name").click(modifiers=["Control"])
    low(page)
    joins([ids[9], ids[11]], pile(page, "폭발"), "폭발")
    page.click("#batch-toggle")
    undo(page)
    pile(page, "폭발").locator(".graph-open").click()
    # Not from another group, not a second time, not a whole group, and not when it was called off.
    page.click("#graph-whole")
    low(page)
    rest = doc(page)

    def refused(begin, target, words):
        count = steps(page)
        drag(page, begin, target, release=False)
        assert words in page.locator(".graph-tag").inner_text() and page.locator(".graph-frame.no").count() == 1, page.locator(".graph-tag").inner_text()
        page.mouse.up()
        assert doc(page) == rest and steps(page) == count and "옮기지 않았습니다" in said(page) and page.locator(".graph-tag").is_hidden() and page.locator(".graph-frame.no").count() == 0

    head = lambda name: frame(page, name).locator(".graph-head")
    refused(node(page, ids[5]).locator(".graph-name"), head("비행"), "「폭발」 묶음에 있습니다")
    refused(head("폭발").locator(".graph-group"), head("비행"), "묶음끼리는 합칠 수 없습니다")
    count = steps(page)
    drag(page, node(page, ids[9]).locator(".graph-name"), head("폭발"), release=False)
    page.keyboard.press("Escape")
    page.mouse.up()
    assert doc(page) == rest and steps(page) == count and page.locator(".graph-tag").is_hidden() and page.locator(".graph-frame.over").count() == 0
    # Inside of the frame it is only put there, and it is said where the group takes it.
    drag(page, node(page, ids[9]).locator(".graph-name"), node(page, ids[6]), release=False)
    assert "묶음 제목에 놓으세요" in hint(page) and page.locator(".graph-tag").is_hidden()
    page.mouse.up()
    assert [c.get("group") for c in doc(page)["cues"]] == [c.get("group") for c in rest["cues"]] and undo(page) == rest
    # A node on the line of its own group is only moved.
    x, y = middle(node(page, ids[6]).locator(".graph-name"))
    X, Y = middle(head("폭발"))
    drag(page, (x, y), (x, Y), release=False)
    assert page.locator(".graph-tag").is_hidden()
    page.keyboard.press("Escape")
    page.mouse.up()
    # Without room to keep it, nothing of it stays.
    page.evaluate("()=>{window.keep=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError');};}")
    drag(page, node(page, ids[9]).locator(".graph-name"), head("폭발"))
    drag(page, material(page, "kit-spark-ember"), head("폭발"))
    page.evaluate("()=>{Storage.prototype.setItem=window.keep;}")
    assert doc(page) == rest and steps(page) == count and "저장 공간" in said(page)
    # Sixteen layers are the most, in a group as well.
    while len(doc(page)["cues"]) < 16:
        page.get_by_role("button", name="레이어 복제").click()
    full = doc(page)
    page.click("#graph-whole")
    low(page)
    drag(page, material(page, "kit-spark-ember"), head("폭발"), release=False)
    assert "16개라" in ghost(page) and page.locator("#link-graph.shut").count() == 1 and page.locator(".graph-frame.over").count() == 0
    page.mouse.up()
    assert doc(page) == full and "추가하지 않았습니다" in said(page)
    for _ in range(4):
        undo(page)
    assert doc(page) == rest

    # ---- the work with its new members: kept, opened again and put out, and the same picture
    page.click("#graph-whole")
    low(page)
    drag(page, node(page, ids[9]).locator(".graph-name"), head("폭발"))
    frame(page, "폭발").locator(".graph-tuck").click()
    kept = doc(page)
    page.click("#layer-export")
    with page.expect_download(timeout=60000) as got:
        page.click("#export-composite")
    got.value.save_as(Path(folder)/"sheet.zip")
    with page.expect_download() as got:
        page.click("#save-document")
    got.value.save_as(Path(folder)/"work.guided.json")
    assert json.loads((Path(folder)/"work.guided.json").read_text("utf8")) == kept and "zoom" not in json.dumps(kept)
    page.reload()
    assert doc(page) == kept and pile(page, "폭발").count() == 1
    for path in ("work.guided.json", "sheet.zip"):
        other = start()
        other.set_input_files("#document-file", Path(folder)/path)
        other.wait_for_function("vfxEasy.document.cues.length===12")
        other.click("#view-nodes")
        assert doc(other) == kept and pile(other, "폭발").count() == 1, path
        other.context.close()
    page.context.close()
    with zipfile.ZipFile(Path(folder)/"sheet.zip") as pack:
        assert any(n.endswith("atlas.png") for n in pack.namelist())

    # ---- nothing of it lies on anything else, at the usual widths and at every size
    page = start()
    page.set_input_files("#document-file", Path(folder)/"work.guided.json")
    page.wait_for_function("vfxEasy.document.cues.length===12")
    page.click("#view-nodes")
    for width, height in ((1366, 768), (1440, 900), (1100, 768), (760, 800)):
        page.set_viewport_size({"width": width, "height": height})
        for to in ("#graph-usual", "#graph-whole"):
            if page.locator(to).is_enabled():
                page.click(to)
            crossed = page.evaluate("""()=>{
                const box=e=>e.getBoundingClientRect(),foot=[...document.querySelectorAll('.graph-foot button,.graph-foot output,.graph-hint')].filter(e=>e.offsetParent),bad=[];
                for(const [i,a] of foot.entries())for(const b of foot.slice(i+1)){const p=box(a),q=box(b);if(Math.min(p.right,q.right)-Math.max(p.left,q.left)>1&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>1)bad.push([a.textContent,b.textContent]);}
                const f=box(document.querySelector('.graph-field')),m=box(document.querySelector('.graph-map'));
                if(m.left<f.left+138||m.right>f.right||m.top<f.top||m.bottom>f.bottom)bad.push('map');
                for(const n of document.querySelectorAll('[data-node],[data-fold]')){const o=box(n);for(const t of n.querySelectorAll('.graph-words b,.graph-words small')){const p=box(t);if(p.width&&(p.left<o.left-1||p.right>o.right+1||p.top<o.top-1||p.bottom>o.bottom+1))bad.push(['out',t.textContent]);}}
                return bad;
            }""")
            assert crossed == [] and page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width, to, crossed[:5])
    page.context.close()
    page = browser.new_page()
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("window.vfxEasy")
    assert not page.locator(".graph-zoom").is_visible() and not page.locator(".graph-map").is_visible()
    assert not errors, errors
print("Nodes seen larger, smaller and on a small map, and groups that take one more passed")
