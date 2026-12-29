"""Card grouping, per-option edits, transfers and old IDs on desktop and mobile."""
from pathlib import Path
from urllib.parse import quote
from browser_tools import chromium, studio_server

body="fire/fireball#body"
jet="projectiles/rocket#jet"
out=Path("artifacts/material-quality/variants")
out.mkdir(parents=True,exist_ok=True)
errors=[]
with studio_server() as base, chromium() as browser:
    p=browser.new_page(viewport={"width":1440,"height":960})
    p.set_default_timeout(10000)
    p.on("dialog",lambda d:d.accept())
    p.on("pageerror",lambda e:errors.append(str(e)))
    def card(root,key):
        return p.locator(root+' [data-id="'+key+'"]')
    def cue():
        return p.evaluate("vfxEasy.document.cues[0]")
    def width(sel):
        assert p.locator(sel).evaluate("el=>el.scrollWidth<=el.clientWidth+1"),sel
    def edit(label,v):
        field=p.locator('#inspector [aria-label="'+label+'"]')
        field.fill(v)
        field.press("Tab")
    p.goto(base+"/pages/easy.html?layers=1")
    p.wait_for_function("!!window.vfxEasy")
    # Both are flames that fly, so the search for the one shows it on the card of its kind.
    p.fill("#material-query",body)
    c=card("#material-results",body)
    assert c.locator(".variant-badge").inner_text()=="모양 1/8" and p.locator("#material-results .library-open").count()==1
    p.locator("#layer-browser").screenshot(path=out/"list.png")
    c.click()
    pick=lambda key:p.locator(f'#sample-shapes [data-shape="{key}"]')
    core="fire/fireball#core"
    assert p.locator("#sample-shapes .shape-pick").count()==8 and pick(body).get_attribute("aria-pressed")=="true"
    p.click("#sample-quality")
    p.locator("#quality-strength").evaluate("s=>{s.value=56;s.dispatchEvent(new Event('input'))}")
    p.click("#quality-apply")
    pick(core).click()
    assert "중심 화염구" in p.inner_text("#sample-title") and pick(core).get_attribute("aria-pressed")=="true"
    # The search did not ask for this one, so the card in the list stays as it is.
    assert card("#material-results",core).count()==0
    p.click("#sample-star")
    pick(body).click()
    assert card("#material-results",body).count()==1
    assert "56%" in p.inner_text("#sample-quality")
    assert p.locator("#sample-star").get_attribute("aria-pressed")=="false"
    p.locator("#sample-dialog").screenshot(path=out/"preview.png")
    p.click("#sample-add")
    assert cue()["options"]["quality"]["strength"]==56
    edit("배치 배율","1.3")
    edit("시작을 늦추기 (초)","0.15")
    for label,value in (("재료 색상","#49acfe"),("불투명도","0.6"),("재생 속도","1.25")):
        p.locator('#inspector [aria-label="'+label+'"]').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))}",value)
    before=cue()
    p.locator("#layer-properties").screenshot(path=out/"edit.png")
    p.select_option("#inspector .variant-control select",jet)
    row=cue()
    assert row["effect"]=="extracted-rocket-jet" and row["placement"]["scale"]==1.3
    assert row["delay"]==.15 and row["duration"]==before["duration"]
    assert row["options"]["color"]=="#49acfe" and row["options"]["opacity"]==.6
    assert row["options"]["speed"]==1.25 and "quality" not in row["options"]
    p.click("#undo")
    assert cue()==before
    p.reload()
    p.wait_for_function("!!window.vfxEasy")
    assert cue()==before
    if p.is_visible('[aria-controls="layer-browser"]'):
        p.click('[aria-controls="layer-browser"]')
    p.click("#material-favorites")
    assert p.locator("#material-results .library-open").count()==1
    card("#material-results","fire/fireball#core").click()
    p.set_viewport_size({"width":360,"height":790})
    width("#sample-dialog")
    p.locator("#sample-dialog").screenshot(path=out/"mobile.png")
    p.click("#sample-cancel")
    p.set_viewport_size({"width":1440,"height":960})
    p.goto(base+"/pages/materials.html?part="+quote(jet))
    assert p.input_value("#single-variants select")==jet
    assert card("#grid",jet).locator(".card-open").get_attribute("aria-pressed")=="true"
    p.select_option("#single-variants select",body)
    assert card("#grid",body).locator(".card-open").get_attribute("aria-pressed")=="true"
    card("#grid",body).locator(".quick").click()
    delay=p.locator('.layer input[type="number"]')
    delay.fill("6")
    delay.press("Tab")
    p.select_option("#layers select",jet)
    assert delay.input_value()=="6" and card("#layers",jet).count()==1
    p.click("#undo")
    assert card("#layers",body).count()==1
    p.click("#single")
    p.select_option("#single-variants select",jet)
    p.click("#add")
    assert p.locator(".layer").count()==2
    assert card("#layers",jet).locator('option[value="'+body+'"]').is_disabled()
    p.fill("#name","두 종류")
    p.click("#save")
    p.reload()
    assert p.locator(".layer").count()==2
    p.click("#mix")
    p.click("#send-stage")
    p.wait_for_selector("#part-library[open]")
    assert p.locator("#part-list>div").count()==2
    assert p.locator("#part-list select").nth(1).input_value()==jet
    p.click("#part-new")
    p.wait_for_function("vfxEasy.document.cues.length===2")
    assert p.evaluate("vfxEasy.document.cues.map(c=>c.effect)")==["extracted-fireball-body","extracted-rocket-jet"]
    p.goto(base+"/pages/easy.html?library=1")
    p.wait_for_selector("#part-library[open]")
    card("#part-grid",body).click()
    p.select_option("#part-list select",jet)
    assert "추진 비행" in p.inner_text("#part-list")
    p.locator("#part-library").screenshot(path=out/"picker.png")
    p.set_viewport_size({"width":360,"height":790})
    width("#part-library")
    width("#part-list")
    p.click("#part-new")
    p.wait_for_function("vfxEasy.document.cues.length===1")
    assert cue()["effect"]=="extracted-rocket-jet"
    p.select_option("#inspector .variant-control select",body)
    assert cue()["effect"]=="extracted-fireball-body"
    width("#inspector")
    p.set_viewport_size({"width":1440,"height":960})
    p.goto(base+"/pages/materials.html?part="+quote("water/wave-crash#lights-draw"))
    assert p.locator("#single-variants option").count()==36
    p.select_option("#single-variants select","fire/flame-pillar#lights-draw")
    p.click("#send-advanced")
    p.wait_for_selector("#part-library[open]")
    assert p.input_value("#part-list select")=="fire/flame-pillar#lights-draw"
    p.select_option("#part-list select","water/geyser#lights-draw")
    p.click("#part-apply")
    p.wait_for_function("()=>vfxStudio.project.composition?.inputs.length===2")
    assert p.evaluate("vfxStudio.project.composition.inputs[1].project.provenance.material")=="water/geyser#lights-draw"
    assert not errors,errors
    print("PASS grouped cards, search, exact favorites, variant controls, settings, undo, reload, duplicate guard and skill transfer")
