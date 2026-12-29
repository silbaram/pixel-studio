"""Fifteen layers in the editor at its own speed: every 1/30 s of the thunderclap reaches the canvas, the original and the version under review alike, and nothing done meanwhile leaves an older picture."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from playback_checks import current, start, version
from smoke_masses_checks import doc, errors, open_page, ready

rounds, attempts, length = 3, 8, 57
seek = "at=>{const s=document.querySelector('#seek');s.value=at;s.dispatchEvent(new Event('input'))}"
lap = """i=>new Promise(done=>requestAnimationFrame(function look(){
  const lap=laps[i];
  if(!lap?.end||vfxEasy.playing)return requestAnimationFrame(look);
  setTimeout(()=>done({at:lap.at,drawn:plays.drawn.slice(lap.from)}),120);
}))"""


def works(browser, base, target):
    page, found = open_page(browser), []
    page.goto(base+"/tools/impact-smoke/compare.html?effect=thunder&seed=6&frame=13")
    page.wait_for_selector("main[data-counted]")
    for form in ("original", "candidate"):
        with page.expect_download() as download:
            page.click(f'[data-review="whole/{form}"]')
        file = Path(target)/(form+".json")
        download.value.save_as(file)
        found.append(json.loads(file.read_text(encoding="utf-8")))
    page.close()
    return found


def every_frame(browser, base, name, work):
    """Opening plays once on its own, then the button does. Three whole rounds of both. Another program can hold up a round, so a few more are allowed and all are printed."""
    whole = {"opened": 0, "button": 0}
    for _ in range(attempts):
        page = start(browser, base, "open", json.dumps(work))
        for i, how in enumerate(whole):
            if i:
                page.evaluate("document.querySelector('#play').click()")
            run = page.evaluate(lap, i)
            drawn = run["drawn"]
            shown = [int(d[0]*30+1e-6) for d in drawn]
            lost = sorted(set(range(length))-set(shown))
            took, gap = drawn[-1][3]-drawn[0][3], max(b[3]-a[3] for a, b in zip(drawn, drawn[1:]))
            answers = sorted(d[2]-d[1] for d in drawn[7:])
            print(f"    {name}, {how}: lost {lost or 0}, first after {drawn[0][3]-run['at']:.0f} ms, {took/1000:.2f} s, longest gap {gap:.0f} ms, answers {answers[len(answers)//2]:.0f}/{answers[-1]:.0f} ms")
            assert shown == sorted(shown), (name, how)
            # Whole at its own speed. Slower would hide a picture that comes late.
            whole[how] += not lost and took < length/30*1000+100
        assert len(doc(page)["cues"]) == 15
        page.evaluate("localStorage.clear()")
        page.close()
        if min(whole.values()) >= rounds:
            return
    raise AssertionError((name, whole))


def changed(now, before):
    return [a["effect"].removeprefix("extracted-thunderclap") for a, b in zip(now["cues"], before["cues"], strict=True) if a != b]


def no_old_picture(browser, base, work, plain):
    """In the middle of a playback, and again at a frame drawn before. The canvas is compared with a worker that has drawn nothing else."""
    page = start(browser, base, "open", json.dumps(work))
    page.wait_for_function("window.laps?.[0]?.end&&!vfxEasy.playing")

    def same(what):
        page.wait_for_timeout(250)
        if page.evaluate("vfxEasy.playing"):
            page.click("#play")
            page.wait_for_timeout(250)
        assert page.evaluate(current) == 0, what

    def during(what, action, at=.8, times=(.45, .8, .45)):
        page.evaluate("()=>{if(!vfxEasy.playing)document.querySelector('#play').click()}")
        page.wait_for_function("at=>vfxEasy.playing&&vfxEasy.time>at", arg=at)
        action()
        same(what)
        for time in times:
            page.evaluate(seek, time)
            same(what+" at "+str(time))

    def replaced(before, what):
        # The canvas has the work of now, see `same`. It would not be that of before.
        assert page.evaluate(current, before) > 0, what

    def offered():
        return page.locator(version+" option").evaluate_all("l=>l.map(o=>[o.value,o.textContent])")

    def opened(work):
        page.evaluate("text=>openWork(text)", json.dumps(work))

    def layer(key):
        cue = next(c for c in doc(page)["cues"] if c["effect"].endswith(key))
        page.locator(f'.seq-row[data-track="{cue["id"]}"] .seq-name').click()
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=cue["id"])
        ready(page)

    def color(value):
        page.locator("#inspector input[type=color]").first.evaluate("(e,v)=>{e.value=v;for(const n of ['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}))}", value)

    def background(value):
        page.select_option("#background", value)

    layer("-sim-smoke")
    during("pause", lambda: page.click("#play"))
    during("seek back", lambda: page.evaluate(seek, .3))
    during("seek to and fro", lambda: page.evaluate("s=>{const f=eval(s);for(const at of [1.3,.4,.81,.4,.81])f(at)}", "("+seek+")"))
    # The list of a layer with a version has no way back to the original. Only a work saved before there were versions has that drawing.
    assert [value for value, _ in offered()] == ["winding-haze"] and not any(w in name for _, name in offered() for w in ("원본", "이전 저장본")), offered()
    during("original opened", lambda: opened(plain))
    assert doc(page) == plain and all("edition" not in c["options"] for c in plain["cues"])
    replaced(work, "original opened")
    during("undo", lambda: page.click("#undo"))
    layer("-sim-smoke")
    assert doc(page) == work and page.input_value(version) == "winding-haze"
    replaced(plain, "undo")
    # The bolt is saved without a version and has a confirmed one. Its old drawing is named, and is gone from the list with the first choice.
    layer("-stroke")
    names = offered()
    bolt = names[1][0]
    assert names[0] == ["", "이전 저장본의 그림"] and page.input_value(version) == "", names
    flash = {"at": .2, "times": (.17, .8, .17)}
    during("version chosen", lambda: page.select_option(version, bolt), **flash)
    chosen = doc(page)
    assert changed(chosen, work) == ["-stroke"] and offered() == names[1:] and page.input_value(version) == bolt, offered()
    replaced(work, "version chosen")
    during("version undone", lambda: page.click("#undo"), **flash)
    assert doc(page) == work and offered() == names and page.input_value(version) == ""
    replaced(chosen, "version undone")
    during("version again", lambda: page.click("#redo"), **flash)
    assert doc(page) == chosen and page.input_value(version) == bolt
    replaced(work, "version again")
    page.click("#undo")
    layer("-sim-smoke")
    assert doc(page) == work
    during("bright", lambda: background("#d8dce3"))
    page.click("#vfx-seed-toggle")
    during("seed", lambda: (page.fill("#vfx-seed", "40"), page.click("#vfx-seed-apply")))
    assert changed(doc(page), work) == ["-sim-smoke"]
    page.click("#vfx-seed-back")
    same("seed back")
    page.click("#vfx-seed-toggle")
    # Another one of the fifteen. Only it changes.
    layer("-sim-spark")
    earlier = doc(page)
    during("colour of one layer", lambda: color("#50ff80"))
    now = doc(page)
    assert changed(now, earlier) == ["-sim-spark"]
    during("a layer twice", lambda: page.get_by_role("button", name="레이어 복제").click())
    assert len(doc(page)["cues"]) == 16
    page.click("#undo")
    page.click("#undo")
    same("undone")
    assert doc(page) == earlier
    # Another work in the middle of this one, and this one again.
    during("replaced", lambda: opened(plain))
    assert doc(page) == plain
    during("and back", lambda: opened(work))
    assert doc(page) == work
    page.evaluate("localStorage.clear()")
    page.close()


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    plain, work = works(browser, base, target)
    assert len(work["cues"]) == len(plain["cues"]) == 15
    no_old_picture(browser, base, work, plain)
    print("PASS fifteen layers: no old picture after a pause, seeks, an old save, a version, undo and redo, background, seed, colour, copy or another work")
    for name, document in (("original", plain), ("under review", work)):
        every_frame(browser, base, name, document)
    print("PASS fifteen layers: every 1/30 s on the canvas in", rounds, "rounds, opened and with the button, original and version under review")
    assert not errors, errors
