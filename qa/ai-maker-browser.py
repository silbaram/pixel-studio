"""AI로 만들기 in VFX 제작: what the window does with no model, with a stand-in for one, and with one that fails. No real model is asked."""
import hashlib
import json
import os
import tempfile
import zipfile
from contextlib import contextmanager
from pathlib import Path
from subprocess import PIPE, Popen
from urllib.request import Request, urlopen
from browser_tools import chromium, studio_server

KEY = "pixel-vfx-studio.layers.v1"
SECRET = "sk-check-browser-0123456789"
SETTLED = "()=>{if(!window.vfxEasy)return false;if(vfxEasy.playing)document.querySelector('#play').click();return vfxEasy.settled;}"
FIREBALL = "푸른 불덩이가 1초 동안 날아가 터지고, 2프레임 뒤에 파편이 튀게 해 줘"
work = Path("docs/examples/shared-materials/dust-only-slam.guided.json").read_text(encoding="utf8")


@contextmanager
def settings(**values):
    """The environment for the servers that are started inside."""
    names = ["PIXEL_STUDIO_AI_"+key for key in ("URL", "MODEL", "KEY", "FORMAT", "TIMEOUT")]
    before = {name: os.environ.pop(name, None) for name in names}
    os.environ.update({"PIXEL_STUDIO_AI_"+key: value for key, value in values.items()})
    try:
        yield
    finally:
        for name, value in before.items():
            os.environ.pop(name, None)
            if value is not None:
                os.environ[name] = value


@contextmanager
def model():
    with Popen(["node", "qa/mock-model.mjs"], stdout=PIPE, text=True, encoding="utf8") as mock:
        try:
            url = mock.stdout.readline().strip().split(": ", 1)[1]

            def tell(body=None):
                request = Request(url[:-3]+"/mock", data=json.dumps(body).encode() if body else None, method="POST" if body else "GET")
                return json.loads(urlopen(request).read())
            yield url, tell
        finally:
            mock.terminate()


with chromium() as browser, tempfile.TemporaryDirectory() as folder:
    errors, heard = [], []

    def start(base, saved=None, size=(1366, 768), before=None):
        context = browser.new_context(viewport={"width": size[0], "height": size[1]}, accept_downloads=True, reduced_motion="reduce")
        context.on("weberror", lambda error: errors.append(str(error.error)))
        page = context.new_page()
        page.set_default_timeout(9000)
        page.on("dialog", lambda d: d.accept())
        page.on("response", lambda r: heard.append([r.url, r.headers]) if "/api/ai/" in r.url else None)
        if before:
            before(page)
        if saved:
            page.goto(base+"/pages/easy.html?layers=1")
            page.evaluate("([k,v])=>localStorage.setItem(k,v)", [KEY, saved])
        page.goto(base+"/pages/easy.html?layers=1")
        page.wait_for_function(SETTLED)
        return page

    def doc(page):
        page.wait_for_function(SETTLED)
        return page.evaluate("vfxEasy.document")

    def state(page):
        """The work, everything that is saved in this browser and the steps that can be taken back."""
        return [page.evaluate("vfxEasy.document"), page.evaluate("()=>({...localStorage})"), page.evaluate("vfxEasy.historyLength")]

    def show(page, chip=None):
        page.click("#ai-open")
        if chip:
            page.wait_for_selector(f"#ai-connection[data-state={chip}]")

    def ask(page, text=None):
        if text:
            page.fill("#ai-prompt", text)
        page.click("#ai-make")

    def answered(page, name):
        page.wait_for_function("name=>document.querySelector('#ai-name').textContent===name&&!document.querySelector('#ai-make').hidden", arg=name)

    def trouble(page):
        page.wait_for_selector("#ai-trouble:not([hidden])")
        return page.locator("#ai-trouble").inner_text()

    def pixels(page):
        """How much of the preview of the draft is not background."""
        return page.evaluate("""()=>{const c=document.querySelector('#ai-canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-16)+Math.abs(d[i+1]-23)+Math.abs(d[i+2]-34)>40)n++;return n;}""")

    def look(page, time):
        page.evaluate("t=>{const s=document.querySelector('#ai-seek');s.value=t;s.dispatchEvent(new Event('input'))}", time)

    # ---- no model: the rest of the Studio is as it was, and the examples say what they are
    with settings(), studio_server(isolated=True) as base:
        page = start(base)
        assert page.locator("#layer-empty").is_visible() and page.locator("#ai-empty").count() == 0
        assert page.locator(".stage-heading #ai-open").is_visible()
        page.click("#ai-open")
        page.wait_for_selector("#ai-connection[data-state=off]")
        page.fill("#ai-prompt", FIREBALL)
        assert page.locator("#ai-make").is_disabled() and "연결되지 않았어요" in page.locator("#ai-connection").inner_text()
        assert page.locator("#ai-connect").is_visible() and page.locator("#ai-apply").is_disabled()
        # The lines to copy start the Studio at this address again, where the saved work is.
        assert f'$env:PORT = "{base.rsplit(":", 1)[1]}"' in page.locator("#ai-commands").text_content()
        before = state(page)
        # What fills the field and what opens a draft are told apart by their names.
        named = [page.locator(f"{box} button").all_inner_texts() for box in ("#ai-ideas", "#ai-samples")]
        assert named == [["불덩이 요청", "내리찍기 요청", "회복 요청"], ["불덩이 초안", "내리찍기 초안", "회복 초안"]]
        for name, layers in (("불덩이 초안", 11), ("내리찍기 초안", 9), ("회복 초안", 6)):
            page.locator("#ai-samples button", has_text=name).click()
            page.wait_for_selector("#ai-draft:not([hidden])")
            assert page.locator("#ai-badge").inner_text() == "예시 초안 · AI 결과 아님"
            assert page.locator("#ai-layers li").count() == layers and f"레이어 {layers}개" in page.locator("#ai-facts").inner_text()
        # The preview is the draft itself, played: two moments of it are two pictures.
        look(page, .4)
        page.wait_for_function("()=>{const c=document.querySelector('#ai-canvas');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4<3&&v>90);}")
        early = pixels(page)
        look(page, 1.3)
        page.wait_for_timeout(400)
        assert pixels(page) != early
        assert state(page) == before, "looking at drafts changes nothing"
        page.keyboard.press("Escape")
        assert not page.locator("#ai-maker").is_visible() and state(page) == before
        # The drafts are still there, and one of them becomes the work in one step.
        show(page, "off")
        assert page.locator("#ai-place").inner_text() == "3 / 3"
        page.click("#ai-older")
        assert page.locator("#ai-name").inner_text() == "무거운 지면 내리찍기" and not page.locator("#ai-mode").is_visible()
        page.click("#ai-apply")
        applied = doc(page)
        assert applied["name"] == "무거운 지면 내리찍기" and len(applied["cues"]) == 9 and page.evaluate("vfxEasy.historyLength") == 1
        page.click("#undo")
        assert doc(page) == before[0]
        page.click("#redo")
        assert doc(page) == applied
        # In the workspace of skills there is no such window.
        page.goto(base+"/pages/easy.html")
        page.wait_for_function(SETTLED)
        assert not page.locator("#ai-open").is_visible()
        page.context.close()

        # A server that was started before this version has no such address. The window says what to do and still works.
        for body, kind in (("Not found", "text/plain"), ("<h1>x</h1>", "text/html")):
            page = start(base, before=lambda p: p.route("**/api/ai/*", lambda route: route.fulfill(status=404, body=body, content_type=kind)))
            show(page, "off")
            assert "서버를 다시 시작" in page.locator("#ai-connection").inner_text() and "새 버전으로 다시 시작" in page.locator("#ai-connect-why").inner_text()
            page.locator("#ai-samples button").first.click()
            page.click("#ai-apply")
            assert len(doc(page)["cues"]) == 11, "an empty work asks for no choice"
            page.context.close()

        # The examples are in view at once, whatever the box about the connection has to say.
        for size in ((1366, 768), (1280, 720)):
            for answer in (None, dict(status=404, body="Not found", content_type="text/plain"),
                           dict(content_type="application/json", body=json.dumps({"ok": True, "ready": False, "problem": "PIXEL_STUDIO_AI_MODEL이 비어 있습니다."}))):
                page = start(base, size=size, before=(lambda p: p.route("**/api/ai/*", lambda route: route.fulfill(**answer))) if answer else None)
                show(page, "off")
                ends = page.evaluate("()=>[document.querySelector('.ai-ask').getBoundingClientRect().bottom,...[...document.querySelectorAll('#ai-samples button')].map(b=>b.getBoundingClientRect().bottom)]")
                assert max(ends[1:]) <= ends[0], (size, answer, ends)
                page.context.close()

        # ---- a work with layers: an example goes nowhere until somebody says where
        page = start(base, work)
        before = state(page)
        old = before[0]
        have = len(old["cues"])

        def choice(page):
            return [page.locator("#ai-mode-add").is_checked(), page.locator("#ai-mode-new").is_checked(), page.locator("#ai-apply").is_enabled()]

        show(page, "off")
        page.locator("#ai-samples button", has_text="내리찍기").click()
        page.wait_for_selector("#ai-mode:not([hidden])")
        assert choice(page) == [False, False, False] and page.locator("#ai-mode-ask").inner_text() == "적용 방법을 고르세요"
        assert page.locator("#ai-mode-add-text").inner_text() == f"지금 {have}개 + 초안 9개 = 레이어 {have+9}개"
        assert page.locator("#ai-mode-new-text").inner_text() == f"초안 9개만 열고 지금 {have}개는 이전 작업으로 보관"
        page.evaluate("document.querySelector('#ai-apply').onclick()")
        assert page.locator("#ai-maker").is_visible() and state(page) == before, "nothing is applied without a choice"
        # A choice is for the draft on the screen and those after it, and 취소 forgets it.
        page.check("#ai-mode-new")
        assert choice(page) == [False, True, True] and state(page) == before
        page.locator("#ai-samples button", has_text="회복").click()
        assert choice(page) == [False, True, True] and "초안 6개만" in page.locator("#ai-mode-new-text").inner_text()
        page.click("#ai-cancel")
        show(page, "off")
        assert choice(page) == [False, False, False] and state(page) == before
        # Saving can fail. Then the work, what was saved and the window stay as they are.
        page.evaluate("()=>{window.kept=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}}")
        for way in ("add", "new"):
            page.check(f"#ai-mode-{way}")
            page.click("#ai-apply")
            page.wait_for_function("()=>document.querySelector('#ai-status').textContent.length>0")
            assert page.locator("#ai-maker").is_visible() and state(page) == before, way
        page.evaluate("()=>{Storage.prototype.setItem=window.kept}")
        # Each way is one step there and one back.
        for way, count in (("add", have+6), ("new", 6)):
            if not page.locator("#ai-maker").is_visible():
                show(page, "off")
            page.check(f"#ai-mode-{way}")
            page.click("#ai-apply")
            done = doc(page)
            assert len(done["cues"]) == count and (done["cues"][:have] == old["cues"]) == (way == "add") and (done["name"] == old["name"]) == (way == "add")
            page.click("#undo")
            assert doc(page) == old
            page.click("#redo")
            assert doc(page) == done
            page.click("#undo")
            assert doc(page) == old
        # What 새 작업으로 열기 says it keeps can be had back when the steps are gone.
        show(page, "off")
        page.check("#ai-mode-new")
        page.click("#ai-apply")
        assert len(doc(page)["cues"]) == 6
        page.reload()
        assert len(doc(page)["cues"]) == 6 and page.evaluate("vfxEasy.historyLength") == 0
        page.evaluate("document.querySelector('#restore-backup').click()")
        assert doc(page)["cues"] == old["cues"] and doc(page)["name"] == old["name"]
        page.context.close()

    with model() as (url, tell), settings(URL=url, MODEL="mock-vfx", KEY=SECRET), studio_server(isolated=True) as base:
        # ---- with a model: a sentence becomes a draft, and only 적용 makes it part of the work
        page = start(base, work)
        before = state(page)
        show(page, "ready")
        assert "연결됨 · mock-vfx" in page.locator("#ai-connection").inner_text() and not page.locator("#ai-connect").is_visible()
        assert "작업, 이미지와 작업 이름은 보내지 않습니다" in page.locator("#ai-privacy").inner_text()
        page.locator("#ai-ideas button").first.click()
        assert page.locator("#ai-prompt").input_value() == FIREBALL
        page.focus("#ai-prompt")
        page.keyboard.press("Control+Enter")
        answered(page, "푸른 화염구")
        assert page.locator("#ai-badge").inner_text() == "AI 초안 · mock-vfx" and "비행 30장" in page.locator("#ai-facts").inner_text()
        assert "충돌 +2장" in page.locator("#ai-layers li", has_text="돌 파편").inner_text()
        assert "「불덩이」 따라감" in page.locator("#ai-layers li", has_text="불길 꼬리").inner_text()
        assert state(page) == before
        assert choice(page) == [False, False, False] and "적용 방법을 고르세요" in page.locator("#ai-status").inner_text()
        assert page.evaluate("document.activeElement.id") == "ai-mode", "the next thing to do is to choose"
        page.keyboard.press("Enter")
        page.keyboard.press("Space")
        assert choice(page) == [False, False, False] and state(page) == before
        # 다시 만들기 keeps the draft before it, and does not choose either. What was chosen counts for the new draft, with its own number of layers.
        assert page.locator("#ai-make").inner_text().endswith("다시 만들기")
        ask(page)
        answered(page, "푸른 혜성탄")
        assert choice(page) == [False, False, False]
        page.check("#ai-mode-add")
        page.click("#ai-older")
        assert choice(page) == [True, False, True] and "초안 10개 = 레이어 14개" in page.locator("#ai-mode-add-text").inner_text()
        page.click("#ai-newer")
        assert choice(page) == [True, False, True] and "초안 8개 = 레이어 12개" in page.locator("#ai-mode-add-text").inner_text()
        page.check("#ai-mode-new")
        page.click("#ai-older")
        assert page.locator("#ai-name").inner_text() == "푸른 화염구"
        page.click("#ai-newer")
        # 중단: the answer that would have come is nobody's.
        tell({"mode": "ok", "delay": 1500, "clear": True})
        ask(page, "부드러운 회복 효과")
        page.wait_for_selector("#ai-stop:visible")
        assert "초" in page.locator("#ai-progress").inner_text() and page.locator("#ai-apply").is_disabled()
        page.click("#ai-stop")
        assert "중단했습니다" in page.locator("#ai-status").inner_text()
        page.wait_for_timeout(1900)
        assert page.locator("#ai-name").inner_text() == "푸른 혜성탄" and tell()["asked"][-1]["closed"] and state(page) == before
        # Closing while it is being made is the same.
        ask(page)
        page.click("#ai-close")
        page.wait_for_timeout(1900)
        assert tell()["asked"][-1]["closed"] and state(page) == before
        show(page, "ready")
        assert page.locator("#ai-place").inner_text() == "2 / 2" and page.locator("#ai-prompt").input_value() == "부드러운 회복 효과"
        # Whatever goes wrong is said, and leaves the draft and the work alone.
        for mode, words in (("401", "키를 받아들이지 않았습니다"), ("429", "사용 한도"), ("500", "잠시 뒤 다시"), ("400", "PIXEL_STUDIO_AI_FORMAT"), ("refusal", "다른 말로"), ("length", "길이 제한"),
                            ("html", "OpenAI 호환 주소"), ("drop", "모델 서버가 켜져 있는지"), ("garbage", "두 번 모두"), ("broken", "두 번 모두")):
            tell({"mode": mode})
            ask(page)
            assert words in trouble(page) and "그대로입니다" in trouble(page), mode
            assert page.locator("#ai-name").inner_text() == "푸른 혜성탄" and page.locator("#ai-make").is_enabled(), mode
            assert state(page) == before, mode
        assert page.locator("#ai-trouble li").count() >= 5
        page.context.set_offline(True)
        ask(page)
        page.wait_for_function("()=>document.querySelector('#ai-trouble').textContent.includes('Studio 서버에 연결하지 못했습니다')")
        page.context.set_offline(False)
        # And the next try goes well, also when the first answer had to be mended.
        tell({"mode": "repair", "clear": True})
        ask(page)
        answered(page, "잔잔한 회복")
        assert page.locator("#ai-trouble").is_hidden() and len(tell()["asked"]) == 2
        page.click("#ai-adjusted summary")
        assert "한 번 고쳤습니다" in page.locator("#ai-adjusted-list").inner_text()
        # What a model writes is text and never a part of the page.
        page.unroute_all()
        page.route("**/api/ai/plan", lambda route: route.fulfill(status=422, content_type="application/json", body=json.dumps({"ok": False, "code": "plan", "message": "<img src=x>", "problems": ["<b>x</b>"]})))
        ask(page)
        assert "<img src=x>" in trouble(page) and page.locator("#ai-trouble :is(img,b)").count() == 0
        page.unroute_all()
        page.route("**/api/ai/plan", lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "model": "m", "plan": {"title": "x", "script": "alert(1)"}})))
        ask(page)
        assert "열지 않았습니다" in trouble(page) and state(page) == before, "the page checks a plan by itself"
        page.unroute_all()
        tell({"mode": "ok"})

        # ---- beside the work that is there, in one step
        page.click("#ai-cancel")
        show(page, "ready")
        old = before[0]
        assert choice(page) == [False, False, False] and page.locator("#ai-together-row").is_hidden()
        page.check("#ai-mode-add")
        page.check("#ai-together")
        page.click("#ai-apply")
        both = doc(page)
        assert both["cues"][:len(old["cues"])] == old["cues"] and len(both["cues"]) == len(old["cues"])+5 and both["name"] == old["name"]
        assert page.evaluate("vfxEasy.historyLength") == before[2]+1 and "실행 취소 한 번" in page.locator("#notice").inner_text()
        page.click("#undo")
        assert doc(page) == old
        page.keyboard.press("Control+y")
        assert doc(page) == both
        page.click("#undo")
        assert doc(page) == old

        # ---- as a new work, with the one before kept in two places
        show(page, "ready")
        ask(page, FIREBALL)
        answered(page, "푸른 화염구")
        page.check("#ai-mode-new")
        page.click("#ai-apply")
        fresh = doc(page)
        assert fresh["name"] == "푸른 화염구" and len(fresh["cues"]) == 10 and [round(fresh["beats"][k]*30) for k in ("launch", "hit")] == [4, 34]
        assert json.loads(page.evaluate("k=>localStorage.getItem(k+'.previous')", KEY))["cues"] == old["cues"]
        assert json.loads(page.evaluate("k=>localStorage.getItem(k)", KEY)) == fresh
        ball = next(c for c in fresh["cues"] if c["effect"] == "kit-fire-ball")
        debris = next(c for c in fresh["cues"] if c["effect"] == "kit-rock-pebble")
        assert page.evaluate("vfxEasy.selectedId") == ball["id"] and sum(c.get("follow") == ball["id"] for c in fresh["cues"]) == 2
        assert debris["link"] == "hit" and abs((debris["delay"]-fresh["beats"]["hit"])*30-2) < 1e-6
        # Its layers are those of the editor: the hit moves the flight and the debris, and a node shows the same.
        # Seconds are read whole, sign and all, and showing them in another unit changes nothing.
        cut = "()=>[...document.querySelectorAll('#beat-tools input')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth).map(e=>e.id+' '+e.value)"
        for size in ((1280, 720), (1366, 768)):
            page.set_viewport_size({"width": size[0], "height": size[1]})
            for effect in ("kit-glint-mote", "kit-fire-ball", "kit-rock-pebble"):
                page.evaluate("id=>document.querySelector(`.seq-row[data-track=\"${id}\"] .seq-name`).click()", next(c["id"] for c in fresh["cues"] if c["effect"] == effect))
                assert page.evaluate(cut) == [] and page.locator("#beat-unit").inner_text() == "초" and page.locator("#beat-unit").is_visible(), (size, effect)
        assert [page.locator(f"#beat-{k}").input_value() for k in ("launch", "flight", "hit")] == ["0.133", "1", "1.133"] and page.locator("#link-start").input_value() == "0.067"
        page.click("#unit-frame")
        assert [page.locator(f"#beat-{k}").input_value() for k in ("launch", "flight", "hit")] == ["4", "30", "34"] and doc(page) == fresh
        page.fill("#beat-hit", "40")
        page.press("#beat-hit", "Tab")
        moved = doc(page)
        at = {c["id"]: c for c in moved["cues"]}
        assert round(moved["beats"]["hit"]*30) == 40 and round(at[ball["id"]]["duration"]*30) == 36 and round(at[debris["id"]]["delay"]*30) == 42
        page.click("#view-nodes")

        assert "돌멩이" in page.locator("main").inner_text()
        page.click("#view-timeline")
        page.fill("#beat-hit", "34")
        page.press("#beat-hit", "Tab")
        for _ in range(3):
            page.click("#undo")
        assert doc(page) == old, "two edits and one draft are three steps"
        for _ in range(3):
            page.click("#redo")
        last = doc(page)
        assert last["cues"] == fresh["cues"]

        # ---- saved, opened elsewhere, opened again and exported like any other work
        with page.expect_download() as got:
            page.click("#save-document")
        path = Path(folder)/"draft.guided.json"
        got.value.save_as(path)
        assert json.loads(path.read_text(encoding="utf8")) == last
        page.reload()
        assert doc(page) == last
        other = start(base)
        other.set_input_files("#document-file", path)
        other.wait_for_function("vfxEasy.document.cues.length===10")
        assert doc(other) == last
        other.context.close()
        page.click("#layer-export")
        with page.expect_download(timeout=60000) as got:
            page.click("#export-composite")
        archive = Path(folder)/"draft.zip"
        got.value.save_as(archive)
        with zipfile.ZipFile(archive) as pack:
            names = pack.namelist()
            assert any(n.endswith(".png") for n in names) and not any(SECRET.encode() in pack.read(n) for n in names)

        # ---- a full work can only be left for a new one
        full = json.loads(work)
        full["cues"] = [{**full["cues"][0], "id": f"cue-{i}"} for i in range(1, 9)]
        crowded = start(base, json.dumps(full))
        before = state(crowded)
        show(crowded, "ready")
        ask(crowded, "부드러운 회복 효과")
        answered(crowded, "잔잔한 회복")
        crowded.check("#ai-mode-add")
        assert choice(crowded) == [True, False, True] and "= 레이어 13개" in crowded.locator("#ai-mode-add-text").inner_text()
        # A larger draft cannot be added any more. The work is not given up for it on its own.
        ask(crowded, FIREBALL)
        answered(crowded, "푸른 화염구")
        assert crowded.locator("#ai-mode-add").is_disabled() and "16개를 넘어" in crowded.locator("#ai-mode-add-text").inner_text()
        assert choice(crowded) == [False, False, False] and state(crowded) == before
        crowded.click("#ai-older")
        assert choice(crowded) == [False, False, False] and crowded.locator("#ai-mode-add").is_enabled()
        crowded.click("#ai-newer")
        crowded.check("#ai-mode-new")
        crowded.click("#ai-apply")
        assert len(doc(crowded)["cues"]) == 10
        crowded.click("#undo")
        assert doc(crowded) == before[0]
        crowded.context.close()

        # ---- everything is in reach at the sizes of a desk
        for size in ((1366, 768), (1280, 720), (1920, 1080), (1024, 700)):
            wide = start(base, size=size)
            show(wide, "ready")
            ask(wide, "무겁게 지면을 내리찍어 돌이 튀고 낮은 먼지가 퍼지게 해 줘")
            answered(wide, "대지 내리찍기")
            for target in ("#ai-make", "#ai-apply", "#ai-cancel", "#ai-play", "#ai-canvas", "#ai-close"):
                box = wide.locator(target).bounding_box()
                assert box["x"] >= 0 and box["y"] >= 0 and box["x"]+box["width"] <= size[0] and box["y"]+box["height"] <= size[1], (size, target, box)
            assert wide.evaluate("()=>[...document.querySelectorAll('.ai-ask,.ai-view,.ai-foot,.ai-head')].every(e=>e.scrollWidth<=e.clientWidth+1)"), size
            wide.context.close()

        # ---- the key is known to the two servers and to nobody else
        asked = tell()["asked"]
        expected = hashlib.sha256(("Bearer "+SECRET).encode()).hexdigest()
        assert asked and all(entry["keyHash"] == expected for entry in asked)
        assert SECRET not in json.dumps(asked)
        assert SECRET not in json.dumps(state(page)) and SECRET not in page.content()
        assert len(heard) > 20 and SECRET not in json.dumps(heard)
        page.context.close()
    assert not errors, errors
print("AI로 만들기 확인 완료 (모의 모델, 실제 모델 아님)")
