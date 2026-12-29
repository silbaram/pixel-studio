"""preview.html of an unzipped "선택 레이어만 ZIP" and of the sheet of a whole VFX in a new browser profile. It plays by itself once and then by hand: both show every picture of the opening on the screen, in order and long enough to be seen. The two are printed apart."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server
from playback_checks import works
from presented import categories, mark, presented
from smoke_masses_checks import doc, errors, open_page, ready

opening = 7  # F0 to F6, the first 7/30 s
# Note the picture on the canvas at each refresh of the preview. `[after,long]` stops the
# screen once, as a new browser does on its own, on any computer.
watch = """([after,long])=>{
  const next=window.requestAnimationFrame.bind(window),{drawImage,clearRect}=CanvasRenderingContext2D.prototype;
  let count=0,first=null,now=null;
  window.refreshes=[];
  window.requestAnimationFrame=run=>next(function again(stamp){
    if(first!==null&&stamp-first>=after&&stamp-first<after+long)return next(again);
    now={n:count++,stamp,drawing:false,cell:null};
    performance.mark('MARK'+now.n);
    run(stamp);
    if(now.drawing)refreshes.push(now);
    if(now.cell)first??=stamp;
    now=null;
  });
  CanvasRenderingContext2D.prototype.clearRect=function(...args){if(now)now.drawing=true;return clearRect.apply(this,args);};
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){if(now)now.cell=args.slice(0,2);return drawImage.call(this,image,...args);};
  // Refreshes of one playback: it ends with an empty canvas.
  window.over=from=>{const own=refreshes.slice(from);return own.length>1&&!own.at(-1).cell;};
}""".replace("MARK", mark)


def spans(rows, when):
    """How long each picture was there between the times `when` gives for the refreshes, and in which order they came."""
    known = [(when(row), row["picture"]) for row in rows if when(row) is not None]
    shown, order = {}, []
    for (at, picture), (until, _) in zip(known, known[1:]):
        if picture is not None:
            shown[picture] = shown.get(picture, 0)+until-at
            order += [picture] if order[-1:] != [picture] else []
    return shown, order


def complete(shown, order):
    return [n for n in range(opening) if n not in shown] == [] and order == sorted(set(order)) and all(shown[n] > 17 for n in range(opening))


def playback(rows, times, length, label):
    screen, order = spans(rows, lambda row: times[row["n"]])
    stamps, _ = spans(rows, lambda row: row["stamp"])
    took = rows[-1]["stamp"]-rows[0]["stamp"]
    lost = [n for n in range(opening) if n not in screen]
    text = " ".join(str(round(screen.get(n, 0))) for n in range(opening))
    print(f"    {label}: lost {lost or 0}, F0-F{opening-1} on the screen for {text} ms, by the refreshes {' '.join(str(round(stamps.get(n, 0))) for n in range(opening))}", flush=True)
    return screen, order, took-length


def play(folder, target, pause=(0, 0), by_hand=True, whole=True):
    """The first playback in a new browser, and the next one by hand."""
    frames = json.loads((folder/"atlas.json").read_text(encoding="utf-8"))
    cells = {(f["frame"]["x"], f["frame"]["y"]): n for n, f in enumerate(frames["frames"])}
    length = frames["meta"]["vfx"]["durationMs"]
    trace = Path(target)/"trace.json"
    with chromium() as browser:
        page = open_page(browser)
        page.add_init_script(f"({watch})({json.dumps(pause)})")
        browser.start_tracing(page=page, path=trace, categories=categories)
        page.goto((folder/"preview.html").as_uri())
        parts = [0]
        if whole:
            page.wait_for_function("over(0)", polling=100)
            parts.append(page.evaluate("refreshes.length"))
            if by_hand:
                page.click("#replay")
                page.wait_for_function("from=>over(from)", arg=parts[1], polling=100)
                parts.append(page.evaluate("refreshes.length"))
        else:
            page.wait_for_function("refreshes.length>1&&refreshes.at(-1).stamp-refreshes[0].stamp>700", polling=100)
            parts.append(page.evaluate("refreshes.length"))
        rows = page.evaluate("refreshes")
        browser.stop_tracing()
    times = presented(trace)
    for row in rows:
        row["picture"] = row["cell"] and cells[tuple(row["cell"])]
    return [rows[a:b] for a, b in zip(parts, parts[1:])], times, length, len(cells)


def export(browser, base, target, work, name, whole=False):
    """The folders of the layer's ZIP and, if asked, of the one with the whole VFX."""
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    file = Path(target)/(name+".json")
    file.write_text(json.dumps(work), encoding="utf-8")
    page.set_input_files("#document-file", file)
    page.wait_for_function("vfxEasy.document.cues.length===1")
    assert doc(page) == work
    ready(page)
    if not page.is_visible("#export-selected-particle"):
        page.click("#layer-export")
    folders = {}
    for key, button in ((name, "#export-selected-particle"), (name+" whole VFX", "#export-composite"))[:1+whole]:
        with page.expect_download(timeout=60000) as download:
            page.click(button)
        folders[key] = Path(target)/key
        with ZipFile(download.value.path()) as archive:
            archive.extractall(folders[key])
    page.evaluate("localStorage.clear()")
    page.close()
    return folders


with studio_server(isolated=True) as base, TemporaryDirectory(ignore_cleanup_errors=True) as target:
    with chromium() as browser:
        found = works(browser, base, target)["whole"]
        folders = export(browser, base, target, found[0], "original") | export(browser, base, target, found[1], "rising-dirt", whole=True)
    assert (folders["original"]/"atlas.png").read_bytes() != (folders["rising-dirt"]/"atlas.png").read_bytes()
    for name, folder in folders.items():
        for turn in range(3):
            print(f"  {name}, new browser {turn+1}")
            parts, times, length, count = play(folder, target, whole=not turn)
            for label, rows in zip(("by itself", "by hand  "), parts):
                screen, order, late = playback(rows, times, length, label)
                assert complete(screen, order), label
                if not turn:
                    assert len(screen) == count, (label, [n for n in range(count) if n not in screen])
                    # Only what the screen stood still is added. By hand nothing is.
                    assert -20 < late < (20 if label == "by hand  " else 600), (label, late)
    print("PASS the first playback of a new browser and the next one by hand, on the screen in order")
    for after, long in ((0, 120), (45, 60), (150, 90)):
        parts, times, *_ = play(folders["rising-dirt"], target, pause=(after, long), whole=False)
        screen, order, _ = playback(parts[0], times, 0, f"the screen stopped {long} ms, {after} ms after the first picture")
        assert complete(screen, order), (after, long)
    print("PASS a stop of the screen in the opening")
    # The same page with a clock that runs on: this check has to see what is lost.
    script = folders["rising-dirt"]/"preview.js"
    text = script.read_text(encoding="utf-8")
    assert text.count("OPENING = 7000 / 30") == 1
    script.write_text(text.replace("OPENING = 7000 / 30", "OPENING = 0"), encoding="utf-8")
    parts, times, *_ = play(folders["rising-dirt"], target, pause=(45, 90), whole=False)
    screen, order, _ = playback(parts[0], times, 0, "control, a clock that runs on")
    assert not complete(screen, order), "a picture is lost here"
    print("PASS a clock that runs on is found")
    assert not errors, errors
