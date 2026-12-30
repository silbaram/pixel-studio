"""The drawing from before there were versions, as the checks of the browser reach it. A new layer starts with a confirmed drawing and no list offers the original, so only a work or a bundle that was saved without a version still shows it. There the list names it first, until a version is chosen, and undo brings it back. The rule is in docs/DEFAULT-VERSIONS.md."""
import json

OLD, FIRST = "이전 저장본의 그림", " (기본)"


def versions(choice):
    """What the list of a layer offers, by name and without the mark of the one that new layers start with. The old drawing is in it, and the first, only while the layer has it."""
    rows = choice.locator("option").evaluate_all("l=>l.map(o=>[o.value,o.textContent])")
    held = choice.input_value() == ""
    assert [i for i, (value, name) in enumerate(rows) if not value or name == OLD] == [0]*held and not any(name.startswith("원본") for _, name in rows), rows
    assert sum(name.endswith(FIRST) for _, name in rows) <= 1, rows
    return [name.removesuffix(FIRST) for _, name in rows]


def without_version(work, *layers):
    """The same work from before there were versions: all of it, or only the layers with these numbers."""
    plain = json.loads(json.dumps(work))
    for i, cue in enumerate(plain["cues"]):
        if i in layers or not layers:
            cue["options"].pop("edition", None)
    return plain


def open_work(page, work, layer=None):
    """Puts a saved work in the place of the one that is open, by the field of the open button, and selects one of its layers. Undo brings back the work of before."""
    page.set_input_files("#document-file", {"name": "saved.guided.json", "mimeType": "application/json", "buffer": json.dumps(work, ensure_ascii=False).encode("utf-8")})
    page.wait_for_function("""work=>{
      const sorted=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(sorted):Object.keys(v).sort().map(k=>[k,sorted(v[k])]):v;
      return JSON.stringify(sorted(vfxEasy.document))===JSON.stringify(sorted(work));
    }""", arg=work)
    if layer:
        select_layer(page, layer)


def open_old_bundle(page, part):
    """In the page of the materials: a bundle that was saved without a version takes the place of the open one, and its only layer is shown alone."""
    page.evaluate("""async id=>{
      const {newBundle}=await import('/src/effects/material-parts/bundle.js'),{saveBundle}=await import('/studio/materials/storage.js');
      saveBundle(localStorage,{...newBundle(),name:'버전 이전 묶음',layers:[{id,hidden:false,delay:0}]});
    }""", part)
    page.reload()
    page.click("#shelf")
    page.locator("#items .line", has_text="버전 이전 묶음").locator("button.primary").click()
    page.wait_for_function("()=>document.querySelector('.layer .edition-control select')?.value===''")
    page.locator(".layer .pick").click()


def select_layer(page, layer):
    if page.evaluate("vfxEasy.selectedId") != layer:
        page.locator(f'.seq-row[data-track="{layer}"] .seq-name, #stage-list [data-cue-id="{layer}"]').first.click()
        page.wait_for_function("id=>vfxEasy.selectedId===id", arg=layer)
