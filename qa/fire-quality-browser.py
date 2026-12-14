"""Exercise the single current fire skill and the legacy bookmark."""
from pathlib import Path
from browser_tools import chromium, studio_server

out=Path("artifacts/material-quality")
out.mkdir(parents=True,exist_ok=True)
errors=[]
with studio_server() as base, chromium() as browser:
    page=browser.new_page(viewport={"width":1366,"height":960})
    page.set_default_timeout(12000)
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(base+"/pages/combat.html?example=fire-enhanced&distance=360")
    page.wait_for_selector("#cast:enabled")
    assert page.input_value("#flight-speed")=="200"
    assert "파이어볼과 대폭발" in page.inner_text("#stage-name")
    assert not page.locator('#stage-example option[value="fire-original"]').count()
    assert "1.80초" in page.inner_text("#flight-time")
    def color_count():
        return page.evaluate("""()=>{const c=document.querySelector('#field'),
          a=c.getContext('2d').getImageData(120,0,345,180).data;
          let n=0;for(let i=0;i<a.length;i+=4)if(a[i]>224&&a[i+1]>145&&a[i+1]<246&&a[i+2]<135)n++;
          return n;}""")
    def capture(name):
        page.locator("#field").screenshot(path=out/("combat-"+name+".png"))
    def set_value(name,value):
        page.fill("#flight-"+name,str(value))
        page.locator("#flight-"+name).press("Tab")
    def run(outcome,reason):
        page.select_option("#flight-result",outcome)
        page.click("#cast")
        page.wait_for_function("(s)=>document.querySelector('#stage-events').textContent.includes(s)",arg=reason)
        assert "실패" not in page.inner_text("#stage-status")
        if outcome!="auto":assert "재생 완료" in page.inner_text("#stage-events")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#stage-events').dataset.event==='move'")
    page.wait_for_timeout(1320)
    assert color_count()>5
    capture("flight")
    page.wait_for_function("document.querySelector('#stage-events').textContent.includes('명중')")
    page.wait_for_timeout(140)
    capture("impact")
    page.wait_for_timeout(940)
    capture("smoke")
    page.screenshot(path=out/"combat-example.png")
    assert "명중 1 / 사용 1" in page.inner_text("#score")
    page.click("#stage-stop")
    for distance in (360,60):
        set_value("distance",distance)
        run("miss","빗나감")
        run("cancel","중간 취소")
    assert "명중 1 / 사용 5" in page.inner_text("#score")
    run("auto","명중")
    assert "0.30초" in page.inner_text("#flight-time")
    assert "명중 2 / 사용 6" in page.inner_text("#score")
    page.goto(base+"/pages/combat.html?example=fire-original&distance=60")
    page.wait_for_selector("#cast:enabled")
    assert "파이어볼과 대폭발" in page.inner_text("#stage-name")
    assert "원본" not in page.inner_text("#stage-name")
    assert page.input_value("#flight-distance")=="60" and page.input_value("#flight-speed")=="200"
    run("auto","명중")
    page.wait_for_timeout(165)
    capture("legacy-link")
    page.select_option("#stage-example","fire-enhanced")
    page.check("#light")
    run("auto","명중")
    page.wait_for_function("document.querySelector('#stage-events').textContent.includes('재생 완료')")
    assert "실패" not in page.inner_text("#stage-status")
    page.set_viewport_size({"width":375,"height":810})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    print("PASS fire example, legacy bookmark, 1.2s loop crossing, 60/360 px hits, miss, cancel and cleanup")
