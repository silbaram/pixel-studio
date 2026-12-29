"""A work opened or played while the editor is still starting up: the clock waits for the first picture, so nothing of the opening is lost. Stop, seek, change, replace and repeat during and after that wait."""
import json
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from playback_checks import finish, interrupted, missing, start, works
from smoke_masses_checks import errors, open_page

rounds, attempts = 2, 6


def lap(page, at, count):
    """The pictures of one lap: from its first one, at the start of the clock, to the last one before the next."""
    laps, drawn = page.evaluate("laps"), page.evaluate("plays.drawn")
    assert len(laps) == count, laps
    turns = [0]+[i for i in range(1, len(drawn)) if drawn[i][0]+.5 < drawn[i-1][0]]+[len(drawn)]
    assert len(turns) == count+1, turns
    own = drawn[turns[at]:turns[at+1]]
    # The clock has not moved before there was something to see, and counts from there.
    assert own[0][0] == 0 and not any(laps[at]["waited"]), (own[0], laps[at]["waited"])
    end = laps[at+1]["at"] if at+1 < count else laps[at]["end"]
    length = (end-own[0][3])/1000
    assert abs(length-3.6) < .1, length
    lost, gap = missing([d[0] for d in own]), max(b[3]-a[3] for a, b in zip(own, own[1:]))
    return lost, f"first picture F0 after {own[0][3]-laps[at]['at']:.0f} ms, lost {lost or 0}, longest gap {gap:.0f} ms, {length:.2f} s"


def every_frame(name, open_round, laps=1):
    """Another program can hold up a round, so a few more are allowed and all are printed. The start is never excused."""
    whole, results = 0, []
    while whole < rounds and len(results) < attempts:
        page = open_round()
        if laps > 1:
            page.wait_for_function(f"laps.length==={laps}")
            page.evaluate("()=>{document.querySelector('#loop').checked=false}")
        page.wait_for_function("laps.length>0&&!vfxEasy.playing")
        page.wait_for_timeout(150)
        found = [lap(page, n, laps) for n in range(laps)]
        results.append(" | ".join(text for _, text in found))
        whole += not any(lost for lost, _ in found)
        finish(page)
    print(" ", name, *results, sep="\n    ")
    assert whole == rounds, name


def late_worker(browser, base, work):
    """The worker answers 400 ms late."""
    page = start(browser, base, "open", json.dumps(work), slow=400)
    page.wait_for_function("laps.length===1&&laps[0].waited.length>2")
    assert page.evaluate("vfxEasy.playing&&vfxEasy.time===0&&plays.drawn.length===laps[0].from")
    return page


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    found = works(browser, base, target)
    # The first playback of a new browser is measured on its own: playback-first-browser.py. These are the ones after it.
    page = start(browser, base, "open", json.dumps(found["dust"][0]))
    page.wait_for_function("laps.length>0&&vfxEasy.time>1")
    finish(page)
    # On any computer: the first picture comes late, and the clock is still at 0.
    for address, act, text in (("/pages/easy.html?layers=1", "open", json.dumps(found["whole"][1])), ("/pages/easy.html", "play", "")):
        page = start(browser, base, act, text, slow=400, address=address)
        page.wait_for_function("laps.length>0&&plays.drawn.length>laps[0].from")
        first, waited = page.evaluate("[plays.drawn[laps[0].from],laps[0].waited]")
        assert first[0] == 0 and len(waited) > 10 and not any(waited), (address, first, waited)
        finish(page)
    print("PASS a late worker costs no time, in the VFX and in the skill editor")
    interrupted(lambda: late_worker(browser, base, found["dust"][1]), found["dust"][1], found["dust"][0])
    print("PASS stop, seek, version, undo, another file and seed while the clock waits")
    for kind, pair in found.items():
        for form, work in zip(("original", "new drawing"), pair):
            every_frame(f"{kind} {form}, opened at once", lambda: start(browser, base, "open", json.dumps(work)))
    every_frame("dust new drawing, saved and played at once", lambda: start(browser, base, "play", keep=json.dumps(found["dust"][1])))
    for kind, (_, work) in found.items():
        every_frame(f"{kind} new drawing, two laps", lambda: start(browser, base, "open", json.dumps(work), repeat=True), laps=2)
    print("PASS every 1/30 s from F0 on the canvas in", rounds, "rounds each")
    assert not errors, errors
