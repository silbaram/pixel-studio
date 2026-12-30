"""Verify live material previews against native frames for the extended pass list."""
from urllib.parse import quote
from browser_tools import chromium, studio_server

errors = []
with studio_server() as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1200, "height": 840})
    page.set_default_timeout(15000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    link = base + "/pages/materials.html?adjust=1&part="
    page.goto(link + quote("impacts/ground-slam#rock"))
    page.wait_for_selector('#quality-dialog[aria-busy="false"]')
    original = page.evaluate("JSON.stringify(localStorage)")
    page.click("#quality-close")
    page.wait_for_selector("#quality-dialog", state="detached")
    count = page.evaluate("""async () => {
      const {adjustMaterial}=await import('/studio/materials/quality.js');
      const {reference}=await import('/qa/quality-reference.js');
      const {materialCatalog}=await import('/src/effects/material-parts/catalog.js');
      const {newBundle,newMaterialLayer}=await import('/src/effects/material-parts/bundle.js');
      const {contours}=await import('/src/effects/material-parts/contour-quality.js');
      const parts=materialCatalog.filter(p=>contours.has(p.id)||p.id==='arcane/magic-circle-cast#line');
      for(const p of parts){
        const base={...newBundle(),layers:[newMaterialLayer(p.id)]};
        adjustMaterial(base,p,()=>{throw Error('Unexpected edit')});
        const el=k=>document.querySelector('#quality-'+k);
        const dialog=el('dialog');
        for(const mode of ['solo','group']){
          if(mode==='group'){
            el('view').value=mode;
            el('view').dispatchEvent(new Event('change'));
          }
          while(dialog.getAttribute('aria-busy')==='true')await new Promise(requestAnimationFrame);
          if(!el('error').hidden)throw Error(p.id+' '+el('error').textContent);
          const [a,b]=dialog.querySelectorAll('canvas');
          const expected=(contours.get(p.id)?.frame??p.poster)-p.first;
          const frame=a.toDataURL();
          if(b||Number(el('time').value)!==expected||frame!==reference(p.id,mode==='group',false,expected,true).url)
            throw Error(p.id+' '+mode+' at '+expected);
          if(mode==='solo'&&frame===reference(p.id,false,false,expected,false).url)throw Error('Missing repair '+p.id);
        }
        await new Promise(done=>{
          dialog.addEventListener('close',done,{once:true});
          el('close').click();
        });
      }
      return parts.length;
    }""")
    assert count == 127
    assert original == page.evaluate("JSON.stringify(localStorage)")
    page.goto(link + quote("fire/fireball#surface"))
    page.wait_for_selector("#canvas")
    assert not page.locator("#quality-dialog").count()
    # The stroke is continuous at the poster. The comparison should instead
    # start where the tail has a gap, both before and after inserting it.
    page.goto(base + "/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    part = "melee/sword-slash#draw-slash"
    page.fill("#material-query", "sword-slash")
    page.locator('#material-results [data-card="slash"]').click()
    # The search may put a different shape on the card. Pick the native pass
    # in the chooser and check the actual drawing, not just the card label.
    page.locator(f'#shape-list .shape-pick[data-shape="{part}"]').click()
    assert page.locator('#shape-list [aria-pressed="true"]').get_attribute("data-shape") == part
    page.click("#sample-quality")
    page.wait_for_selector('#quality-dialog[aria-busy="false"]')
    assert page.is_hidden("#quality-error")
    position = page.input_value("#quality-time")
    assert position == "4", position  # Native F5, active range begins at F1.
    assert page.evaluate("""async id => {
      const {reference}=await import('/qa/quality-reference.js');
      return document.querySelector('#quality-dialog canvas').toDataURL()===reference(id,false,false,4,true).url;
    }""", part)
    page.click("#quality-close")
    page.wait_for_selector("#quality-dialog", state="detached")
    page.click("#sample-add")
    cues = page.evaluate("vfxEasy.document.cues")
    assert len(cues) == 1 and cues[0]["effect"] == "extracted-sword-slash-draw-slash", cues
    assert cues[0]["options"]["quality"]["strength"] == 100
    page.click("#layer-quality")
    page.wait_for_selector('#quality-dialog[aria-busy="false"]')
    assert page.is_hidden("#quality-error")
    assert page.input_value("#quality-time") == position
    assert page.locator("#quality-dialog canvas").count()==1
    page.locator("#quality-strength").evaluate("el=>{el.value=40;el.dispatchEvent(new Event('input'))}")
    page.wait_for_selector('#quality-dialog[aria-busy="false"]')
    assert page.is_hidden("#quality-error")
    page.click("#quality-apply")
    page.wait_for_selector("#quality-dialog", state="detached")
    cues[0]["options"]["quality"]["strength"] = 40
    assert page.evaluate("vfxEasy.document.cues") == cues
    assert not errors, errors
    print("PASS 127 native comparisons, solo and full, read-only opening, unsupported fallback and", part, "F5 (active F4) 100% -> 40%")
