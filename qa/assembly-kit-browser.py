"""The trial page of tools/assembly-kit in a fresh browser: the usual assembly beside the confirmed drawing on every key frame, a swap and the way back, one module and one material alone, settings, sixteen at most, how long it is and what does not fit in, saving under a name and as a file and opening both again after a reload, and the transparent PNG and sheet. Playback is measured by assembly-kit-speed.py. The pages keep what they save in the profile of this run only."""
import io
import json
import struct
import zlib
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server

page_path = "/tools/assembly-kit/index.html"
faults = []
# what the page asked, and what it is told
asked, agree = [], [True]


def opened(context, base, query):
    page = context.new_page()
    page.on("pageerror", lambda e: faults.append(str(e)))
    page.on("console", lambda m: faults.append(m.text) if m.type == "error" else None)
    page.on("dialog", lambda d: (asked.append(d.message), d.accept() if agree[0] else d.dismiss()))
    page.goto(base+page_path+"?"+query)
    drawn(page)
    return page


def drawn(page, frame=None):
    """Waits until both sides show the frame that is asked for, and says in how many cells they differ."""
    page.wait_for_function("""n=>{const d=document.documentElement.dataset,s=assemblyTrial.numbers;return d.run===s.run&&Number(d.frame)===(n??s.frame)&&!document.querySelector('#trouble:not([hidden])');}""", arg=frame, timeout=20000)
    return int(page.evaluate("document.documentElement.dataset.cells"))


def changed(page, act):
    """Does something to the assembly and waits for the picture that comes of it."""
    act()
    # a slider waits a moment before the picture is drawn again
    page.wait_for_timeout(120)
    return drawn(page)


def pixels(data):
    """Width, height and the alpha of a PNG whose rows all have the Sub filter."""
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    at, packed, size = 8, b"", None
    while at < len(data):
        n, kind = struct.unpack(">I4s", data[at:at+8])
        if kind == b"IHDR":
            size = struct.unpack(">II", data[at+8:at+16])
        if kind == b"IDAT":
            packed += data[at+8:at+8+n]
        at += n+12
    w, h = size
    raw, stride, alpha = zlib.decompress(packed), w*4+1, []
    for y in range(h):
        a = 0
        for value in raw[y*stride+4:(y+1)*stride:4]:
            a = (a+value) & 255
            alpha.append(a)
    return w, h, alpha


def taken(page, act, count=1):
    got = []
    note = lambda d: got.append(d)
    page.on("download", note)
    act()
    for _ in range(600):
        if len(got) >= count:
            break
        page.wait_for_timeout(100)
    page.remove_listener("download", note)
    assert len(got) == count, [d.suggested_filename for d in got]
    return {d.suggested_filename: Path(d.path()).read_bytes() for d in got}


def side_by_side(context, base):
    for effect, frames in {"fireball": (29, 43, 47, 53, 204), "rocket": (34, 35, 36, 41, 196), "ground": (19, 23, 32, 70, 114)}.items():
        page = opened(context, base, f"effect={effect}&example=usual")
        for n in frames:
            page.locator("#keys button", has_text=f"F{n} ").first.click()
            assert drawn(page, n) == 0, (effect, n)
        assert "모든 칸이 같습니다" in page.inner_text("#built")
        # another seed with the figures in, and the figures are the same on both sides
        page.fill("#seed", "53")
        page.press("#seed", "Enter")
        page.select_option("#figure", "new")
        page.locator("#keys button", has_text=f"F{frames[1]} ").first.click()
        assert drawn(page, frames[1]) == 0, effect
        # the examples: another picture, and the way back
        for i in range(3):
            assert changed(page, lambda: page.locator("#examples button").nth(i).click()) > 300, (effect, i)
        assert changed(page, page.locator("#usual").click) == 0
        page.close()
    print("나란히 비교와 예시 9개, 기본 조합 복원 통과")


def by_hand(context, base):
    page = opened(context, base, "effect=fireball&example=usual&frame=46")
    page.locator(".slot", has_text="퍼지는 불길 덩어리").locator(".pick").click()
    assert page.locator("#swap optgroup").first.get_attribute("label") == "같은 역할 · 터지는 불"
    # one swap by hand, taken back, and made again
    assert changed(page, lambda: page.select_option("#swap", "blast.rocket")) > 1000
    assert changed(page, page.locator("#undo").click) == 0
    changed(page, lambda: page.select_option("#swap", "blast.rocket"))
    torn = page.evaluate("assemblyTrial.document")
    assert next(s for s in torn["slots"] if s["id"] == "blast-fireball")["module"] == "blast.rocket" and len(torn["slots"]) == 14
    # another material, colour, moment and size; every one of them shows
    seen = {drawn(page)}
    for act in (lambda: page.select_option("#paint", "fire.grain"), lambda: page.select_option("#tint", "blue"),
                lambda: page.locator(".knob", has_text="크기").locator("input").fill("1.5"),
                lambda: page.locator(".knob", has_text="늦추기").locator("input").fill("3")):
        seen.add(changed(page, act))
    assert len(seen) == 5, seen
    assert changed(page, page.get_by_role("button", name="조정 지우기").click) in seen
    # off and on, and alone
    off = changed(page, lambda: page.locator(".slot.on input").click())
    assert off != changed(page, lambda: page.locator(".slot.on input").click())
    changed(page, page.locator(".slot.on .alone").click)
    assert "」만" in page.inner_text("#built")
    changed(page, page.locator(".slot.on .alone").click)
    # looking for something, seeing it alone, and putting it in until sixteen are there
    page.fill("#search", "균열")
    assert page.locator("#found button").count() == 2
    page.locator("#found button", has_text="빠르게 식는 균열").click()
    page.wait_for_function("Number(document.querySelector('#solo').dataset.frame)>50")
    changed(page, page.locator("#put").click)
    page.fill("#search", "돌판")
    page.locator("#found button", has_text="들려 번지는 돌판").click()
    changed(page, page.locator("#put").click)
    assert page.inner_text("#many").startswith("16 / 16") and page.locator("#put").is_disabled()
    page.fill("#search", "말리는")
    page.locator("#kind button", has_text="재료").click()
    page.locator("#found button", has_text="말리는 연기").click()
    page.wait_for_function("assemblyTrial&&document.querySelector('#solo').width===240")
    assert changed(page, page.locator("#material-on").click) > 0
    assert sum(s.get("material") == "smoke.curl" for s in page.evaluate("assemblyTrial.document")["slots"]) == 3
    changed(page, page.locator("#material-off").click)
    assert sum(bool(s.get("off")) for s in page.evaluate("assemblyTrial.document")["slots"]) == 3
    # a module of the jump has no place here and says so
    page.locator("#kind button", has_text="모듈").click()
    page.fill("#search", "도약과 낙하")
    page.locator("#found button").first.click()
    assert page.locator("#put").is_disabled() and "내리찍기 무대" in page.inner_text("#about")
    print("직접 교체, 조정, 단독, 재료 입히기와 끄기 통과")
    return page


def from_nothing(context, base):
    """A new effect out of parts of all three, by clicks alone: a rocket that is stopped by grain fire and breaks the floor."""
    page = opened(context, base, "effect=fireball&example=usual&frame=50")
    changed(page, page.locator("#empty").click)
    assert page.locator("#slots").inner_text().startswith("비어 있습니다") and page.locator(".slot").count() == 0
    for word, name in (("로켓과", "로켓과 분사 불꽃"), ("말리는 꼬리", "말리는 꼬리 연기"), ("퍼지는 불길", "퍼지는 불길 덩어리"), ("빠르게 식는", "빠르게 식는 균열")):
        page.fill("#search", word)
        page.locator("#found button", has_text=name).click()
        changed(page, page.locator("#put").click)
    work = page.evaluate("assemblyTrial.document")
    assert [(s["module"], s["on"]) for s in work["slots"]] == [("body.rocket", "path"), ("trail.rocket", "path"), ("blast.fireball", "hit"), ("cracks.ground", "hit")]
    assert page.inner_text("#built").startswith("새 조립 · 다른 칸") and page.locator(".slot").count() == 4
    page.close()
    print("빈 조립에서 네 모듈로 새 효과 만들기 통과")


def slide(page, name, value):
    page.locator(".knob", has_text=name).locator("input").fill(str(value))


def told(page):
    return page.inner_text("#length"), page.inner_text("#holds")


def limits(context, base, folder):
    """What lasts longer than the stage is played to its end, what begins before F0 is named, and both are said at once and on every way in."""
    page = opened(context, base, "effect=rocket&example=usual&seed=173&slot=fires-rocket&frame=37")
    usual, reset = told(page), page.get_by_role("button", name="조정 지우기")
    assert "197장" in usual[0] and "197장이 모두" in usual[1] and reset.is_disabled()
    # the first touch of a slider wakes the button, and the way back to the usual value puts it to sleep
    slide(page, "진하기", .65)
    assert reset.is_enabled()
    slide(page, "진하기", 1)
    assert reset.is_disabled()
    slide(page, "머무는 길이", 1.6)
    assert reset.is_enabled() and "278장" in told(page)[0]
    slide(page, "늦추기", 45)
    long = told(page)
    assert "323장" in long[0] and "F321까지" in long[0] and "323장이 모두" in long[1] and "F321" in page.inner_text("#when")
    page.wait_for_timeout(120)
    drawn(page)
    seek = lambda n: page.evaluate("n=>{const s=document.querySelector('#seek');s.value=n;s.dispatchEvent(new Event('input'));}", n)
    seek(281)
    after = drawn(page, 281)
    assert after > 500 and page.inner_text("#counter") == "F281 / 322", (after, page.inner_text("#counter"))
    work = page.evaluate("assemblyTrial.document")
    path = Path(folder)/"long.assembly.json"
    path.write_bytes(next(iter(taken(page, page.locator("#download").click).values())))
    # taken back, usual and back again, alone, off
    changed(page, page.locator("#undo").click)
    assert "278장" in told(page)[0]
    changed(page, page.locator("#usual").click)
    assert told(page) == usual and page.inner_text("#counter").endswith("/ 196")
    changed(page, page.locator("#undo").click)
    page.set_input_files("#file", path)
    page.wait_for_function("document.querySelector('#said').textContent.includes('파일을 열었습니다')")
    page.wait_for_timeout(120)
    drawn(page)
    assert told(page) == long and page.evaluate("assemblyTrial.document") == work
    changed(page, page.locator(".slot", has_text="드문드문 오르는 불씨").locator(".alone").click)
    assert told(page)[0] == usual[0] and told(page)[1] == long[1]
    changed(page, page.locator(".slot", has_text="드문드문 오르는 불씨").locator(".alone").click)
    page.locator("#save").click()
    # a reload on a late frame stays there
    seek(281)
    drawn(page, 281)
    page.goto(page.url+"&draft=1")
    assert drawn(page, 281) == after and told(page) == long and page.evaluate("assemblyTrial.document") == work
    # too early: said at once, asked before a sheet is made, and nothing is changed by itself
    page.locator("#empty").click()
    assert told(page) == usual
    page.fill("#search", "손에 모이는")
    page.locator("#found button").first.click()
    changed(page, page.locator("#put").click)
    early = told(page)
    assert all("앞 8장(F−8~F−1)" in t and "+8장" in t for t in early) and "앞이 잘림" in page.inner_text("#slots"), early
    before, agree[0] = page.evaluate("assemblyTrial.document"), False
    page.locator("#sheet").click()
    page.wait_for_function("document.querySelector('#made').textContent.includes('만들지 않았습니다')")
    assert "앞 8장" in asked[-1] and page.evaluate("assemblyTrial.document") == before
    agree[0] = True
    got = taken(page, page.locator("#sheet").click, 2)
    meta = json.loads(next(v for k, v in got.items() if k.endswith(".json")))["meta"]["vfx"]
    assert meta["beforeFirstFrame"] == [{"slot": "cast-fireball", "frames": 8}] and "빠졌습니다" in page.inner_text("#made")
    page.locator(".slot .pick").click() if page.locator(".slot.on").count() == 0 else None
    slide(page, "늦추기", 8)
    assert told(page) == usual and page.inner_text("#when").startswith("F0부터")
    # the kept one is there as it was
    page.wait_for_timeout(120)
    page.locator("#reopen").click()
    page.wait_for_function("document.querySelector('#said').textContent.includes('열었습니다')")
    page.wait_for_timeout(120)
    drawn(page)
    assert told(page) == long and page.evaluate("assemblyTrial.document") == work
    page.locator("#remove").click()
    page.close()
    print("긴 여운 323장 재생과 앞 잘림 안내, 되돌리기·저장·다시 열기에서 같은 안내 통과")


def keeping(context, base, page, folder):
    page.fill("#name", "불과 돌판")
    page.press("#name", "Enter")
    page.locator("#dice").click()
    page.locator("#lock").click()
    assert page.locator("#seed").is_disabled() and page.locator("#dice").is_disabled()
    page.locator("#save").click()
    page.wait_for_function("document.querySelector('#said').textContent.includes('저장했습니다')")
    work = page.evaluate("assemblyTrial.document")
    file = next(iter(taken(page, page.locator("#download").click).items()))
    assert file[0] == "불과-돌판.assembly.json" and json.loads(file[1])["slots"] == work["slots"], file[0]
    cells = drawn(page)
    # the work of this page is there again after a reload, with its seed and the lock
    page.reload()
    drawn(page)
    assert page.evaluate("assemblyTrial.document") == work and page.locator("#seed").is_disabled()
    page.close()
    # a new page: opened by name, then from the file; both give the same picture
    page = opened(context, base, "effect=ground&example=usual&frame=46&seed=5")
    page.locator("#reopen").click()
    page.wait_for_function("document.querySelector('#said').textContent.includes('열었습니다')")
    assert page.evaluate("assemblyTrial.document") == work
    page.evaluate("document.querySelector('#seek').value=46;document.querySelector('#seek').dispatchEvent(new Event('input'))")
    assert drawn(page, 46) == cells
    changed(page, page.locator("#usual").click)
    path = Path(folder)/"work.assembly.json"
    path.write_bytes(file[1])
    page.set_input_files("#file", path)
    page.wait_for_function("document.querySelector('#said').textContent.includes('파일을 열었습니다')")
    page.wait_for_timeout(120)
    assert page.evaluate("assemblyTrial.document") == work and drawn(page) == cells
    # a file that is not one leaves the work alone
    path.write_text(json.dumps({**work, "slots": work["slots"]*2}), encoding="utf-8")
    page.set_input_files("#file", path)
    page.wait_for_function("document.querySelector('#said').textContent.includes('16개까지')")
    assert page.evaluate("assemblyTrial.document") == work
    keys = page.evaluate("Object.keys(localStorage)")
    assert keys and all(k.startswith("vfx-studio.assembly-trial.") for k in keys), keys
    print("이름·파일 저장, 새로 고침과 새 화면에서 다시 열기 통과")
    return page


def exports(page):
    page.locator("#stages button").nth(2).click()
    changed(page, page.locator("#usual").click)
    page.locator("#keys button", has_text="F26 ").click()
    drawn(page, 26)
    (name, data), = taken(page, page.locator("#shot").click).items()
    w, h, alpha = pixels(data)
    assert (w, h) == (608, 408) and alpha[0] == 0 and 20000 < sum(map(bool, alpha)) < w*h*.8, name
    page.select_option("#what", "stones-ground")
    (name, data), = taken(page, page.locator("#shot").click).items()
    few = sum(map(bool, pixels(data)[2]))
    assert 300 < few < sum(map(bool, alpha))/4, (name, few)
    page.locator("#kind button", has_text="재료").click()
    page.fill("#search", "찢긴 불")
    page.locator("#found button").first.click()
    page.wait_for_function("document.querySelector('#solo').width===240")
    (name, data), = taken(page, page.locator("#about button", has_text="투명 PNG").click).items()
    w, h, alpha = pixels(data)
    assert (w, h) == (240, 176) and alpha[0] == 0 and any(alpha) and name.startswith("fire-torn"), name
    page.select_option("#what", "")
    page.fill("#name", "Independent186 내리찍기")
    page.press("#name", "Enter")
    file = next(iter(taken(page, page.locator("#download").click)))
    got = taken(page, page.locator("#sheet").click, 2)
    note = page.inner_text("#made")
    sheet, meta = next(v for k, v in got.items() if k.endswith(".png")), json.loads(next(v for k, v in got.items() if k.endswith(".json")))
    w, h = struct.unpack(">II", sheet[16:24])
    assert len(meta["frames"]) == 115 and meta["meta"]["size"] == {"w": w, "h": h} and meta["frames"][0]["frame"]["w"] == 304, note
    assert meta["meta"]["vfx"]["assembly"]["stage"] == "ground" and "115장" in note, note
    assert meta["meta"]["vfx"]["sourceProject"] == file == "Independent186-내리찍기.assembly.json", (meta["meta"]["vfx"]["sourceProject"], file)
    print("투명 PNG(조립·모듈·재료)와 전체 시트", f"{w}×{h}", "통과")


with studio_server() as base, chromium() as browser, TemporaryDirectory() as folder:
    context = browser.new_context(viewport={"width": 1500, "height": 1000}, accept_downloads=True)
    side_by_side(context, base)
    from_nothing(context, base)
    limits(browser.new_context(viewport={"width": 1500, "height": 1000}, accept_downloads=True), base, folder)
    page = by_hand(context, base)
    page = keeping(context, base, page, folder)
    exports(page)
    page.set_viewport_size({"width": 760, "height": 900})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not faults, faults
print("조립 시범판 브라우저 검사 통과")
