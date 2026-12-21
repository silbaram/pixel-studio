"""Compare default and pixel smoke in sync, without touching a Studio draft."""
from pathlib import Path
import os
from browser_tools import chromium, studio_server


def capture(name):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(folder)/(name+".png"), full_page=True)


def pair():
    return page.locator(".stage canvas").evaluate_all("els => els.map(c=>c.toDataURL())")


errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1220, "height": 860})
    page.set_default_timeout(8000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base+"/tools/material-controls/index.html#smoke")
    page.click('[data-role="body"]')
    assert page.get_attribute("#pixel-review", "href").endswith("#body")
    page.click('[data-role="smoke"]')
    page.click("#pixel-review")
    page.wait_for_selector("#frames button[aria-pressed=true]")
    assert page.input_value("#time") == "0.6"
    initial = pair()
    assert initial[0] != initial[1]
    capture("smoke-comparison")
    page.click("#actual")
    assert page.locator("#pixel").bounding_box()["width"] == 120
    page.click("#bright")
    assert pair() != initial
    capture("smoke-actual")
    page.click("#actual")
    page.select_option("#speed", "1")
    page.click("#play")
    page.wait_for_function("document.querySelector('#time').valueAsNumber > 0.7")
    page.click("#play")
    assert all(a != b for a, b in zip(initial, pair()))
    page.click("#frames button:last-child")
    assert page.input_value("#time") == "1.1"
    capture("smoke-fade")
    page.click("#bright")
    page.click("#play")
    page.locator("#time").fill("0.60")
    assert pair() == initial
    assert "재생" in page.inner_text("#play")
    page.set_viewport_size({"width": 375, "height": 812})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.locator("#original").bounding_box()["y"] == page.locator("#pixel").bounding_box()["y"]
    capture("smoke-mobile")
    page.locator("#frames button").nth(2).click()
    assert page.input_value("#time") == "0.8"
    for role in ["glow", "body", "trail", "shards", "smoke", "ring", "beam", "wave"]:
        page.click('#materials button[value="'+role+'"]')
        assert page.url.endswith("#"+role)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.check("#actual")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.uncheck("#actual")
        shots = []
        for i in range(3):
            page.select_option("#shape", index=i)
            before, after = pair()
            assert before != after, (role, i)
            shots.append(after)
        assert len(set(shots)) == 3, role
    page.set_viewport_size({"width": 1320, "height": 940})
    for role in ["body", "ring", "beam", "glow", "trail", "shards", "wave"]:
        page.click('#materials button[value="'+role+'"]')
        capture("pixel-"+role)
    assert not errors, errors
print("PASS 24 base material comparisons, two backgrounds, playback and mobile sizes")
