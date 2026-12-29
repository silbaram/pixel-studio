"""Smoke bomb: the original and both confirmed versions side by side, still links, choosing, saving, exporting and going back, also with a colour used twice."""
import json
from pathlib import Path
from smoke_masses_checks import doc, open_page, ready, run, version

# Three moments of every layer in the document, drawn in the browser.
pictures = """async ()=>{
  const {compileGuidedDocument}=await import('/src/core/guided-authoring.js');
  const {renderProject}=await import('/src/core/runtime.js');
  const {recipe}=compileGuidedDocument(vfxEasy.document),found=[];
  for(const cue of vfxEasy.document.cues.filter(c=>c.effect.includes('smoke-bomb'))){
    const binding=recipe.bindings.find(b=>b.id===cue.id),{project}=recipe.assets.find(a=>a.id===binding.assetId);
    const hashes=[];
    for(const n of [60,89,110]){
      const hash=await crypto.subtle.digest('SHA-256',renderProject(project,n/30).rgba);
      hashes.push([...new Uint8Array(hash)].slice(0,8).join());
    }
    found.push(hashes.join(' '));
  }
  return found;
}"""


# The fourth colour becomes the fifth. The complete effect and both layers take
# it, keep it with their version, and give the picture back without the version.
# The layer added last is the one chosen, so the two are added in both orders.
def repeated_colour(browser, base, case, target):
    for number, parts in enumerate([[case["effect"]], case["parts"], case["parts"][::-1]]):
        layers = len(parts) > 1
        page = open_page(browser)
        page.goto(base+"/pages/easy.html"+("?layers=1" if layers else ""))
        page.wait_for_function("!!window.vfxEasy")
        for part in parts:
            if layers:
                page.fill("#material-query", part)
                page.click(f'#material-results button[data-id="{part}"]')
                page.click("#sample-add")
            else:
                page.get_by_role("button", name="맞았을 때 효과 추가").click()
                page.select_option("#effect-scope", "all")
                page.fill("#effect-search", case["search"])
                page.click(f'#effect-grid [data-effect="{part}"]')
                page.click("#confirm-pick")
            page.wait_for_selector("#inspector "+version)
            # A material takes its palette as one line, the complete effect colour by colour.
            field = page.locator("#inspector "+('[aria-label="원본 팔레트"]' if layers else 'input[type="color"][aria-label="주 팔레트 · palette 4"]'))
            field.evaluate("el=>{for(;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true}")
            colours = doc(page)["cues"][-1]["options"]["palette"]
            field.fill(", ".join(colours[:3]+[colours[4]]+colours[4:]) if layers else colours[4])
            field.press("Tab")
        smoke = lambda d: [c for c in d["cues"] if "smoke-bomb" in c["effect"]]
        for cue in smoke(doc(page)):
            assert cue["options"]["palette"][3] == cue["options"]["palette"][4] == "#62567a"
        plain, before = doc(page), page.evaluate(pictures)
        assert len(before) == len(parts)
        # The layer added last is still selected. Choosing its version leaves the other one alone.
        page.select_option("#inspector "+version, case["edition"])
        chosen, after = doc(page), page.evaluate(pictures)
        assert after[-1] != before[-1] and after[:-1] == before[:-1]
        assert [c["options"].get("edition") for c in smoke(chosen)] == [None]*(len(before)-1)+[case["edition"]]
        page.click("#undo")
        assert doc(page) == plain and page.evaluate(pictures) == before
        page.select_option("#inspector "+version, case["edition"])
        page.wait_for_timeout(900)
        page.reload()
        page.wait_for_function("!!window.vfxEasy")
        assert doc(page) == chosen and page.evaluate(pictures) == after
        with page.expect_download() as download:
            page.click("#save-document")
        saved = Path(target)/f"repeated-{number}-{case['edition']}.guided.json"
        download.value.save_as(saved)
        fresh = open_page(browser)
        fresh.goto(base+"/pages/easy.html"+("?layers=1" if layers else ""))
        fresh.wait_for_function("!!window.vfxEasy")
        fresh.set_input_files("#document-file", saved)
        fresh.wait_for_function("vfxEasy.document.cues.some(c=>c.options.edition)")
        assert doc(fresh) == chosen == json.loads(saved.read_text(encoding="utf-8"))
        assert fresh.evaluate(pictures) == after
        fresh.close()
        page.evaluate("localStorage.clear()")
        page.close()
    print("PASS", case["edition"], "a colour used twice: choice, undo, reload, file")


run(dict(name="smoke-bomb", editions=[("rolling-lumps", "크고 작은 덩이"), ("rolling-lumps-2", "크고 작은 덩이 2차")], kind="bomb",
         seeds=[3, 17, 1234],
         frames=[29, 36, 60, 90, 101, 113], length=150, width=220, close=464,
         parts=["explosions/smoke-bomb#pixels", "explosions/smoke-bomb#sim-vapour"],
         search="smoke bomb", effect="pixelfx-smoke-bomb", also=[repeated_colour]))
