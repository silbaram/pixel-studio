"""Work files that were taken from the comparison pages while the later smoke, the fire and the bolts were still under review, opened in the editor now that they are confirmed: one file for each of the 39 drawings, the 25 versions for several of them at once and the nine from before that they are compared with, and for the bolts the same: five, one and two, and the small current of the thunderclap. The arcs of the plasma explosion are there three times: alone, in the complete effect and among its twelve layers, the pieces of the frozen body alone, among its twelve layers and beside the frost of the nova, and the splinters of the shattered block alone, in the complete effect and beside that frost, and the second drawings of the splinters of the ice spikes and of the snow of the blizzard, each alone and in the complete effect, and the eleven that were picked out of the later bundles, each alone and in the complete effect or among all layers, and the four after them, of which three are chosen in the complete effect alone. For each the same settings, the version in the list, a copy of the layer that alone has the original, undo, the original of the layer itself and the way back, save, open again, and the ZIP of the layer. Where two layers of one effect have a version each is taken back and chosen by itself. No list offers the original: it is there in the same work saved before a layer had its version. `LATER_APPROVED=1/4` runs the first of four parts, `LATER_ZIPS=folder` keeps the ZIPs."""
import json
import os
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server
from old_saves import OLD, open_work, versions, without_version
from smoke_masses_checks import doc, errors, open_page, ready

version = "#inspector .edition-control select"
root = Path(__file__).resolve().parents[1]
# The later ones hold the same names as other pages do.
files = {prefix+key: item for name, prefix in (("later-bundles-approved", ""), ("bolts-approved", ""), ("thunder-approved", "sparks/"), ("plasma-approved", "plasma/"), ("ice-approved", "ice/"), ("ice-second-approved", "second/"), ("picks-approved", "picks/"), ("four-approved", "four/")) for key, item in json.loads((root/f"tests/fixtures/{name}.json").read_text(encoding="utf-8"))["files"].items()}
# What the layer draws: every fourth frame of it, as the editor compiles it. The bolts of the charge last seven.
drawn = """async id=>{
  const {compileGuidedDocument}=await import('/src/core/guided-authoring.js'),{renderProject}=await import('/src/core/runtime.js');
  const at=vfxEasy.document.cues.findIndex(c=>c.id===id),{project}=compileGuidedDocument(vfxEasy.document).recipe.assets[at];
  let s=2166136261;
  for(let n=0;n<project.duration*project.fps;n+=4){
    const {frame}=renderProject(project,n/project.fps,{planesOnly:true});
    for(const plane of [frame.color,frame.light])for(let i=0;i<plane.length;i++)s=Math.imul(s^plane[i]^(plane[i]?i:0),16777619);
  }
  return s>>>0;
}"""


def chosen():
    """For every version the file with the fewest layers that holds it and no other."""
    best = {}
    # Two that only the complete effect offers are under review as a layer, which no list has.
    layers = {"torn-pulse": "extracted-", "risen-veil": "extracted-"}
    for key, item in files.items():
        held = [cue["options"]["edition"] for cue in item["saved"]["cues"] if "edition" in cue["options"]]
        if len(held) == 1 and any(held[0] in layers and cue["effect"].startswith(layers[held[0]]) for cue in item["saved"]["cues"]):
            continue
        if len(held) == 1 and (held[0] not in best or len(item["saved"]["cues"]) < len(files[best[held[0]]]["saved"]["cues"])):
            best[held[0]] = key
    # These stay for comparison only, and are in the list of no layer without them.
    only = ("petal-haze", "ringed-smoke-first", "drifting-haze", "gripping-arc", "gripping-arc-contact-wisp", "rooted-bolt", "flung-bolts", "clapped-bolts", "climbing-arc", "relit-plasma", "icicle-stubs", "blade-splinters", "snow-clumps", "torn-wake-curled-chill", "swept-mist-long-gusts", "torn-foam")
    return {name: key for name, key in best.items() if name not in only}


def opened(page, file, count):
    page.set_input_files("#document-file", file)
    page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=count)


def choose(page, layer):
    if page.evaluate("vfxEasy.selectedId") != layer:
        page.locator(f'.seq-row[data-track="{layer}"] .seq-name').click()
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=layer)
    ready(page)


def one(page, base, target, name, key):
    saved = files[key]["saved"]
    count, layer = len(saved["cues"]), next(cue["id"] for cue in saved["cues"] if cue["options"].get("edition") == name)
    file = Path(target)/files[key]["file"]
    file.write_text(json.dumps(saved, ensure_ascii=False), encoding="utf-8")
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    opened(page, file, count)
    choose(page, layer)
    assert doc(page) == saved, key
    choice = page.locator(version)
    label, listed = page.locator(version+" option:checked").inner_text(), versions(choice)
    assert page.input_value(version) == name and "검토" not in label and OLD not in listed, (key, label, listed)
    new = page.evaluate(drawn, layer)

    @contextmanager
    def without(work, held):
        """Opens the same work from before this one layer had a version, and chooses the version there. Undo leads all the way back."""
        number = next(i for i, cue in enumerate(work["cues"]) if cue["id"] == held)
        old = without_version(work, number)
        open_work(page, old, held)
        ready(page)
        assert page.input_value(version) == "" and versions(choice) == [OLD, *listed], key
        yield page.evaluate(drawn, held)
        page.select_option(version, name)
        ready(page)
        assert doc(page) == work and page.evaluate(drawn, held) == new and versions(choice) == listed, key
        for before in (old, work):
            page.click("#undo")
            choose(page, held)
            assert doc(page) == before, key
    # A copy of the layer has the version too, and has the original alone.
    page.get_by_role("button", name="레이어 복제", exact=True).click()
    page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=count+1)
    ready(page)
    both, copy = doc(page), page.evaluate("vfxEasy.selectedId")
    held = {cue["id"]: cue["options"] for cue in both["cues"]}
    assert copy != layer and held[copy] == held[layer] and page.evaluate(drawn, copy) == new, key
    with without(both, copy) as plain:
        held = {cue["id"]: cue["options"].get("edition") for cue in doc(page)["cues"]}
        assert held[copy] is None and held[layer] == name and plain != new and page.evaluate(drawn, layer) == new, key
    page.click("#undo")
    page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=count)
    assert doc(page) == saved, key
    # The layer itself: the original, and back by the list and by undo.
    choose(page, layer)
    with without(saved, layer) as own:
        assert "edition" not in next(cue for cue in doc(page)["cues"] if cue["id"] == layer)["options"] and own == plain, key
    assert page.input_value(version) == name and page.evaluate(drawn, layer) == new, key
    with page.expect_download() as download:
        page.click("#save-document")
    again = Path(target)/"again.guided.json"
    download.value.save_as(again)
    assert json.loads(again.read_text(encoding="utf-8")) == saved, key
    if not page.is_visible("#export-selected-particle"):
        page.click("#layer-export")
    with page.expect_download(timeout=90000) as download:
        page.click("#export-selected-particle")
    pack = Path(os.getenv("LATER_ZIPS") or target)/f"{name}{'-'+key.split('/')[1] if key.startswith('plasma/') else '-'+key.split('/')[2] if key.startswith(('ice/', 'second/')) else '-'+key.split('/')[3] if key.startswith(('picks/', 'four/')) else ''}.zip"
    pack.parent.mkdir(parents=True, exist_ok=True)
    download.value.save_as(pack)
    with ZipFile(pack) as archive:
        names = archive.namelist()
        assert any(n.endswith(".png") for n in names) and any(n.endswith("atlas.json") for n in names), names
    # The saved file, in an editor that has seen nothing of it.
    page.evaluate("localStorage.clear()")
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("window.vfxEasy?.document.cues.length===0")
    opened(page, again, count)
    choose(page, layer)
    assert doc(page) == saved and page.input_value(version) == name and page.evaluate(drawn, layer) == new, key
    page.evaluate("localStorage.clear()")
    return label


# The eleven that were picked out of the later bundles, and the files in which two layers of one effect have a version that a list offers.
picks = {"ice-batch-2/wake": "torn-wake", "ice-batch-2/mist": "curled-chill", "ice-batch-2/freeze": "foot-chill", "water-batch-1/wave": "hollow-wave", "water-batch-1/stream": "frayed-stream",
         "wind-batch-1/eddy": "floor-eddy", "wind-batch-1/gusts": "long-gusts", "earth-batch-1/cracks": "slam-cracks", "earth-batch-1/landing": "landing-cracks",
         "magic-batch-1/orbits": "orbit-trails", "energy-batch-1/shell": "bent-shell"}
pairs = {"ice-batch-2/lance/layers/candidate": ("torn-wake", "curled-chill"), "ice-batch-2/cuts/whole/candidate": ("cut-edges", "foot-chill"), "wind-batch-1/snow/layers/candidate": ("swept-mist", "long-gusts"),
         "earth-batch-1/landed/whole/candidate": ("stamped-dust", "landing-cracks"), "earth-batch-1/slam/whole/original": ("rolling-front", "slam-cracks")}


def two(page, base, target, name, held):
    """Two layers of one file, each with the version it has in its own list: one has its original, from before it had a version, and gets the version again, and the other stays as it is."""
    saved = files["picks/"+name]["saved"]
    layers = {v: next(cue["id"] for cue in saved["cues"] if cue["options"].get("edition") == v) for v in held}
    file = Path(target)/"two.guided.json"
    file.write_text(json.dumps(saved, ensure_ascii=False), encoding="utf-8")
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    opened(page, str(file), len(saved["cues"]))
    now = {v: page.evaluate(drawn, layer) for v, layer in layers.items()}
    for own, other in (held, held[::-1]):
        choose(page, layers[own])
        said = versions(page.locator(version))
        assert page.input_value(version) == own and len(said) == 1 and OLD not in said and "검토" not in said[0], (name, own, said)
        open_work(page, without_version(saved, next(i for i, cue in enumerate(saved["cues"]) if cue["id"] == layers[own])), layers[own])
        ready(page)
        assert versions(page.locator(version)) == [OLD, *said], (name, own)
        left = {cue["id"]: cue["options"].get("edition") for cue in doc(page)["cues"]}
        assert left[layers[own]] is None and left[layers[other]] == other, (name, own)
        assert page.evaluate(drawn, layers[own]) != now[own] and page.evaluate(drawn, layers[other]) == now[other], (name, own)
        page.select_option(version, own)
        ready(page)
        assert doc(page) == saved and page.evaluate(drawn, layers[own]) == now[own], (name, own)
    page.evaluate("localStorage.clear()")


if __name__ == "__main__":
    part, parts = map(int, os.getenv("LATER_APPROVED", "1/1").split("/"))
    every = chosen()
    # Four more after the eleven, and one: the dust of the heavy landing, confirmed before, beside the original cracks.
    assert len(every) == 39+25+9+5+1+2+1+1+2+2+11+1+4, len(every)
    # The file with the fewest layers is among them. These are the two others of the plasma and of each of the ice, and the one other of its second drawings.
    every = [*every.items(), *(("parted-plasma", f"plasma/{kind}/candidate") for kind in ("whole", "layers")),
             *((edition, f"ice/{name}/{kind}") for name, edition in (("freeze", "cut-edges"), ("shatter", "cube-chips")) for kind in ("whole/candidate", "pair/both")),
             *((edition, f"second/{name}/whole/candidate") for name, edition in (("spikes", "heaped-splinters"), ("blizzard", "swept-mist"))),
             *((edition, f"picks/{name}/whole/candidate") for name, edition in picks.items()),
             ("gathered-strands", "four/magic-batch-1/strands/whole/candidate")]
    assert len(set(every)) == 95+12+11+4+1, len(every)
    with TemporaryDirectory() as target, studio_server(isolated=True) as base, chromium() as browser:
        page = open_page(browser)
        for name, key in every[part-1::parts]:
            print("PASS", key, name, "·", one(page, base, target, name, key), flush=True)
        for name, held in [*pairs.items()][part-1::parts]:
            two(page, base, target, name, held)
            print("PASS", name, "each of", *held, "by itself", flush=True)
    assert not errors, errors
