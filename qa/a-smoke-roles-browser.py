"""Smoke studies use the same clock for A/B, component comparisons and deep links."""
from browser_tools import chromium, studio_server


with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1280, "height": 950}, device_scale_factor=1)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    root = base + "/docs/design-system/"
    study = root + "smoke-study.html?view="

    def show(params):
        page.goto(study + params)
        page.wait_for_selector("#scenes [aria-current]")
        assert page.input_value("#speed") == page.input_value("#zoom") == "1"
        assert page.evaluate("left.width===left.clientWidth && right.width===right.clientWidth")

    def seek(frame):
        page.locator("#frame").evaluate("""(e,v)=>{e.value=v;e.dispatchEvent(new Event("input"))}""", frame)
        assert page.input_value("#frame") == str(frame)

    def pixels():
        return page.evaluate("[left.toDataURL(),right.toDataURL()]")

    for view, mark, seed in (("ground", 16, 5), ("air", 18, 79), ("trail", 33, 53),
                             ("burst", 32, 53), ("camp", 138, 17), ("torch", 57, 17), ("jet", 278, 5)):
        show(f"{view}&seed={seed}&angle=90&frame={mark}")
        assert page.input_value("#frame") == str(mark)
        assert page.locator("#scenes [aria-current]").get_attribute("data-view") == view
        assert page.request.get(page.locator("#source").evaluate("e=>e.href")).ok
        for mode, backdrop in (("color", "dark"), ("color", "light"), ("mono", "light")):
            page.select_option("#backdrop", backdrop)
            page.select_option("#mode", mode)
            a, b = pixels()
            assert a != b, (view, mode, backdrop)
            if mode == "mono":
                assert page.evaluate("""[left,right].every(c=>{
                  const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                  return p.every((v,i)=>i%4>1||v===p[i+1])})""")
        page.select_option("#layer", "smoke")
        smoke = pixels()
        assert smoke != [a, b]
        page.reload()
        assert pixels() == smoke
        if page.is_visible("#step"):
            for step in page.locator("#step option").evaluate_all("os=>os.map(o=>o.value)"):
                page.select_option("#step", step)
                assert page.input_value("#frame") == str(mark)
        page.select_option("#layer", "all")
        if page.is_visible("#step"):
            page.select_option("#step", "full")
        page.select_option("#mode", "color")
        page.uncheck("#repeat")
        page.click("#play")
        page.wait_for_function("Number(frame.value)>=" + str(mark + 4))
        page.wait_for_function("frame.value===frame.max && play.textContent==='다시 재생'", timeout=16000)
        a, b = pixels()
        assert a == b, view
        print(view, "playback / stop / reload OK")

    show("camp&angle=90&phase=hold&frame=89&seed=17")
    page.click("#next")
    assert page.input_value("#frame") == "0"
    first = pixels()
    page.select_option("#phase", "end")
    seek(90)
    assert pixels() == first
    for angle in (0, 30, 45, 60, 75, 90):
        page.locator("#ringAngle").evaluate("""(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));
            e.dispatchEvent(new Event('change'))}""", angle)
        assert "angle=" + str(angle) in page.url
    seek(138)
    page.click("#fireLink")
    page.wait_for_function("document.querySelector('#picker')?.value==='camp'")
    assert page.input_value("#picker") == "camp" and page.input_value("#frame") == "138"
    page.click("footer a[href*='smoke-study']")
    page.click("#materials[href]")
    page.click("#smokeStudyLink[href]")
    page.wait_for_selector("#scenes [aria-current]")
    assert page.input_value("#seed") == "17"
    page.click("#groundLink[href]")
    page.click("#smokeRoles[href]")
    page.wait_for_selector("[data-view=ground][aria-current]")
    page.click("[data-view=jet]")
    page.wait_for_selector("[data-view=jet][aria-current]")
    seek(96)
    first = pixels()
    seek(192)
    assert pixels() == first
    page.click("[data-view=trail]")
    page.select_option("#route", "normal")
    page.click("[data-frame='36']")
    page.fill("#seed", "79")
    page.click("#seeds button")
    assert "seed=79" in page.url and "route=normal" in page.url
    page.set_viewport_size({"width": 320, "height": 700})
    for view in ("trail", "camp", "torch", "ground"):
        page.click("[data-view=" + view + "]")
        page.wait_for_selector("[data-view=" + view + "][aria-current]")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), view
    assert not errors, errors
    print("Smoke roles, source navigation, loop boundaries and mobile layout OK")
