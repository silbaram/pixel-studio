"""Check navigation, cross-material search, A/B timing and shared frame links."""
from urllib.parse import parse_qs, urlparse

from browser_tools import chromium, studio_server

with studio_server() as base, chromium() as browser:
    p = browser.new_page(viewport={"width": 1360, "height": 920})
    p.set_default_timeout(10000)
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    root = base + "/docs/design-system/catalog.html"

    def visit(query=""):
        p.goto(root + query)
        p.wait_for_selector("#items a[aria-current]", state="attached")

    def snapshot(selector):
        return p.locator(selector).evaluate("canvas => canvas.toDataURL()")

    def fits():
        assert p.evaluate("""() => document.documentElement.scrollWidth <= innerWidth &&
            ['.playback', '.controls', '.display', '.duo', '.panelHead'].every(q => {
              const el = document.querySelector(q);
              return el.scrollWidth <= el.clientWidth + 1;
            })"""), (p.url, p.viewport_size)

    visit("#rules")
    assert p.locator("#examples h3").count() == 4
    principle_links = p.eval_on_selector_all("#rules ol a", "as=>as.map(a=>a.href)")
    assert len(principle_links) == 5
    for link in principle_links:
        p.goto(link)
        p.wait_for_selector('#chapters [aria-current="page"]')
        assert p.eval_on_selector('#chapters [aria-current="page"]', "a=>a.hash") == "#" + urlparse(link).fragment
    print("PASS five principle links and four material examples")
    visit()
    assert p.locator("#groups canvas").count() == 4
    assert p.locator("#items canvas").count() == 7
    p.keyboard.press("/")
    assert p.locator("#search").evaluate("el => document.activeElement === el")
    p.fill("#search", "명중")
    assert p.locator("#items a").count() == 3
    p.click('#items [data-ref="ice.hit"]')
    assert p.input_value("#picker") == "ice.hit"
    p.fill("#search", "unmatched")
    assert p.is_visible("#empty")
    p.click("#reset")
    assert p.locator("#items a").count() == 9
    p.click('#groups [data-group="fire"]')
    assert p.locator("#items a").count() == 12
    p.go_back()
    assert p.input_value("#picker") == "ice.hit"
    print("PASS category navigation, live previews, search and history")

    visit("?id=lightning.orb&frame=15&seed=79&mode=mono&backdrop=light")
    left = snapshot("#scene")
    p.click("#compare")
    assert p.input_value("#choiceB") == "ice.orb"
    assert snapshot("#scene") == left
    right = snapshot("#other")
    assert left != right
    p.click("#swap")
    assert (snapshot("#scene"), snapshot("#other")) == (right, left)
    qs = parse_qs(urlparse(p.url).query)
    assert qs["vs"] == ["lightning.orb"] and qs["id"] == ["ice.orb"]
    p.reload()
    p.wait_for_selector("#other")
    assert (snapshot("#scene"), snapshot("#other")) == (right, left)
    p.click("#compare")
    assert not p.is_visible("#other") and snapshot("#scene") == right
    p.click("#compare")
    p.select_option("#choiceB", "lightning.burst")
    assert p.get_attribute("#frame", "max") == "21"
    p.press("body", "ArrowRight")
    assert p.input_value("#frame") == "16"
    p.press("body", "ArrowLeft")
    assert p.input_value("#frame") == "15"
    p.press("body", "f")
    assert p.get_attribute("#expand", "aria-pressed") == "true"
    p.keyboard.press("Escape")
    assert p.get_attribute("#expand", "aria-pressed") == "false"
    print("PASS paired pixels, swap, link reload, common duration and shortcuts")

    visit("?id=lightning.hit&vs=ice.hit&route=bend&signal=18&frame=19")
    p.select_option("#route", "normal")
    p.fill("#seed", "17")
    p.click("#seeds button")
    p.click("#focus")
    assert p.input_value("#frame") != "0"
    p.click("#play")
    p.wait_for_function("document.getElementById('play').textContent==='일시정지'")
    p.click("#play")
    for w in (320, 360, 390, 610, 768, 821, 960, 1141, 1280):
        p.set_viewport_size({"width": w, "height": 780})
        fits()
    p.click("#compare")
    p.set_viewport_size({"width": 320, "height": 780})
    p.fill("#search", "가시")
    p.click('#items [data-ref="ice.spikes"]')
    assert p.is_visible("#picker") and p.input_value("#picker") == "ice.spikes"
    fits()
    assert not errors, errors
    print("PASS shared controls and small screens")
