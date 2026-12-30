"""Dirt explosion in the editor at its own speed: every 1/30 s of the 3.6 s reaches the canvas, the original and the new drawing alike, and after a pause, a seek or a change no older picture is left."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from old_saves import OLD, open_work, versions
from playback_checks import current, missing, version, watch, works
from smoke_masses_checks import doc, errors, open_page, ready

rounds, attempts = 3, 8
play = """()=>new Promise(done=>{
  plays.drawn.length=plays.shown.length=0;
  const start=performance.now();
  document.querySelector('#play').click();
  requestAnimationFrame(function look(){
    if(plays.drawn.length)plays.shown.push(plays.drawn.at(-1)[0]);
    if(vfxEasy.playing)requestAnimationFrame(look);
    else setTimeout(()=>done({...plays,start,length:(performance.now()-start)/1000}),120);
  });
})"""


def every_frame(page, name):
    """Three rounds without a gap. Another program can hold up a round, so a few more are allowed and all are printed."""
    page.uncheck("#loop")
    if page.evaluate("vfxEasy.playing"):
        page.click("#play")
    page.wait_for_timeout(300)
    whole, results = 0, []
    while whole < rounds and len(results) < attempts:
        run = page.evaluate(play)
        drawn = run["drawn"]
        lost, unseen = missing([d[0] for d in drawn]), missing(run["shown"]+[drawn[-1][0]])
        gap = max(b[3]-a[3] for a, b in zip(drawn, drawn[1:]))
        work = sorted(d[2]-d[1] for d in drawn if 25 <= d[0]*30 < 44)
        results.append(f"{len(drawn)} pictures, lost {lost or 0}, not on a refresh {unseen or 0}, first after {drawn[0][3]-run['start']:.0f} ms, longest gap {gap:.0f} ms, answer F25-43 {work[len(work)//2]:.0f}/{work[-1]:.0f} ms, {run['length']-.12:.2f} s")
        assert abs(run["length"]-.12-3.6) < .1, run["length"]
        whole += not lost and not unseen
    print(" ", name, *results, sep="\n    ")
    assert whole == rounds, name


def no_old_picture(page, name, plain, candidate):
    """Stop or change something in the middle of a round. The last picture belongs to what is set now."""
    def settled(what):
        # A new seed plays on from where it was.
        page.wait_for_timeout(250)
        if page.evaluate("vfxEasy.playing"):
            page.click("#play")
            page.wait_for_timeout(250)
        assert page.evaluate(current) == 0, (name, what)

    def during(action, what):
        page.click("#play")
        page.wait_for_function("vfxEasy.playing&&vfxEasy.time>1")
        action()
        settled(what)

    during(lambda: page.click("#play"), "pause")
    seek = "at=>{const s=document.querySelector('#seek');s.value=at;s.dispatchEvent(new Event('input'))}"
    during(lambda: page.evaluate(seek, .9), "seek back")
    during(lambda: page.evaluate("s=>{const f=eval(s);for(const at of [1.3,.4,1.21,.4,1.21])f(at)}", "("+seek+")"), "seek to and fro")
    sent, choice = doc(page), page.locator(version)

    def swapped(what, action, now, before):
        """The other drawing comes in the middle of a round, and at one and the same time it is not the picture of before."""
        during(action, what)
        assert doc(page) == now and page.input_value(version) == now["cues"][0]["options"].get("edition", ""), (name, what)
        page.evaluate(seek, 1.21)
        settled(what+" at the same time")
        assert page.evaluate(current, before) > 0, (name, what)

    # The list of a layer with a version has no way back to the original. Only a work saved before there were versions has that drawing,
    # and its list names it until a version is chosen.
    confirmed = versions(choice)
    assert OLD not in confirmed
    swapped("original opened", lambda: open_work(page, plain), plain, sent)
    assert versions(choice) == [OLD, *confirmed]
    swapped("version chosen", lambda: page.select_option(version, candidate), sent, plain)
    assert versions(choice) == confirmed
    swapped("version undone", lambda: page.click("#undo"), plain, sent)
    assert versions(choice) == [OLD, *confirmed]
    swapped("version again", lambda: page.click("#redo"), sent, plain)
    swapped("undone again", lambda: page.click("#undo"), plain, sent)
    swapped("undo", lambda: page.click("#undo"), sent, plain)
    page.click("#vfx-seed-toggle")
    during(lambda: (page.fill("#vfx-seed", "40"), page.click("#vfx-seed-apply")), "seed")
    page.evaluate(seek, 1.21)
    settled("seed at the same time")
    page.click("#vfx-seed-back")
    page.evaluate(seek, 1.21)
    settled("seed back")
    page.click("#vfx-seed-toggle")
    color = page.locator("#inspector input[type=color]").first
    during(lambda: color.evaluate("e=>{e.value='#5080c0';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}"), "colour")
    page.evaluate(seek, 1.21)
    settled("colour at the same time")
    assert "#5080c0" in json.dumps(doc(page)["cues"][0]["options"])


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    for kind, (plain, work) in works(browser, base, target).items():
        edition = work["cues"][0]["options"]["edition"]
        for form, document in (("original", plain), ("candidate", work)):
            file = Path(target)/"open.json"
            file.write_text(json.dumps(document), encoding="utf-8")
            page = open_page(browser)
            page.goto(base+"/pages/easy.html?layers=1")
            page.wait_for_function("!!window.vfxEasy")
            page.evaluate(watch)
            page.set_input_files("#document-file", file)
            page.wait_for_function("vfxEasy.document.cues.length===1")
            ready(page)
            assert doc(page) == document
            every_frame(page, f"{kind} {form}")
            if form == "candidate":
                no_old_picture(page, kind, plain, edition)
            page.evaluate("localStorage.clear()")
            page.close()
        print("PASS", kind, "original and candidate: every 1/30 s on the canvas in", rounds, "rounds, no old picture after a pause, seek, an old save, a version, undo and redo, seed or colour")
    assert not errors, errors
