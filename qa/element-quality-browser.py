"""Exercise the four practice examples through the real render worker."""
from pathlib import Path
from browser_tools import chromium, studio_server

out=Path("artifacts/material-quality")
out.mkdir(parents=True,exist_ok=True)
errors=[]
with studio_server() as base, chromium() as browser:
    p=browser.new_page(viewport={"width":1280,"height":880})
    p.set_default_timeout(12500)
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(base+"/pages/combat.html?example=element-lightning")
    p.wait_for_selector("#cast:enabled")
    for kind,name in (("lightning","낙뢰"),("ice","파쇄"),("water","파문"),("wind","회오리")):
        if kind!="lightning":
            p.select_option("#stage-example","element-"+kind)
        assert name in p.inner_text("#stage-name")
        assert p.is_hidden("#flight-settings")
        for scale in ("1","0.5"):
            p.select_option("#stage-scale",scale)
            p.set_checked("#light",scale=="0.5")
            p.wait_for_timeout(100)
            # The stationary target and player are outside these two sample regions.
            p.evaluate("""kind=>{
              const ctx=document.querySelector('#field').getContext('2d');
              const rect=kind==='ice'?[355,82,120,65]:[266,1,142,119];
              const read=()=>ctx.getImageData(...rect).data, base=read();
              window.changed=()=>{const data=read();let n=0;
                for(let i=0;i<data.length;i+=4)if(Math.abs(data[i+2]-base[i+2])>22)n++;
                return n>7;};
            }""",kind)
            p.click("#cast")
            p.wait_for_function("window.changed()")
            if scale=="1":
                p.wait_for_timeout({"lightning":260,"ice":350,"water":980,"wind":400}[kind])
                p.locator("#field").screenshot(path=out/("practice-"+kind+".png"))
            else:
                p.wait_for_function("document.querySelector('#stage-events').textContent.includes('재생 완료')")
                assert p.evaluate("!window.changed()")
            assert "실패" not in p.inner_text("#stage-status")
            p.click("#stage-stop")
    p.set_viewport_size({"width":360,"height":810})
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    p.set_viewport_size({"width":1280,"height":880})
    p.goto(base+"/pages/easy.html?layers=1")
    p.wait_for_function("!!window.vfxEasy")
    held=[]
    for term,id in (("낙뢰","lightning/lightning-strike#bolt"),("ice-spikes","ice/ice-spikes#blade"),
                    ("drip","water/drip#ring"),("nature/tornado","nature/tornado#body"),
                    ("룬 마법진","arcane/rune-circle#line"),("마력 구체","arcane/arcane-orb#ring"),
                    ("치유","holy/heal#hoop")):
        # The name finds it on some card, the ID puts it on top.
        p.fill("#material-query",term)
        assert p.locator("#material-results [data-id]").count(),term
        p.fill("#material-query",id)
        p.locator('#material-results [data-id="'+id+'"]').click()
        p.wait_for_function("vfxEasy&&document.querySelector('#sample-dialog').open")
        # A confirmed drawing with contours of its own does not use the strength, and says so.
        if p.is_disabled("#sample-quality"):
            assert "보정 강도를 쓰지 않습니다" in p.get_attribute("#sample-quality","title"),id
            held.append(id)
            p.keyboard.press("Escape")
            p.wait_for_selector("#sample-dialog",state="hidden")
            continue
        p.click("#sample-quality")
        p.select_option("#quality-zoom","0.5")
        p.select_option("#quality-view","group")
        p.wait_for_function("""()=>{const c=document.querySelectorAll('#quality-dialog canvas');
          return c.length===1 && c[0].width>0 && c[0].style.width===c[0].width/2+'px'
            && c[0].closest('dialog').getAttribute('aria-busy')==='false'}""")
        assert p.input_value("#quality-strength")=="100"
        assert not p.inner_text("#quality-error")
        p.click("#quality-close")
        p.keyboard.press("Escape")
        p.wait_for_selector("#sample-dialog",state="hidden")
    # The one of the seven whose first version is such a drawing.
    assert held==["arcane/arcane-orb#ring"],held
    assert not errors,errors
    print("PASS four elemental skills, two field scales, cleanup and six half-scale previews in the editor")
