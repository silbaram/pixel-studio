"""Capture the advanced editor at the same paused time on desktop and mobile."""
import os
from pathlib import Path

from browser_tools import chromium, studio_server

output = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT") or "artifacts/capture-ui")
output.mkdir(parents=True, exist_ok=True)
system_chromium = "/usr/bin/chromium"
with studio_server() as base, chromium(system_default=system_chromium if Path(system_chromium).is_file() else None) as browser:
    page = browser.new_page(viewport={"width": 1440, "height": 1100}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "/pages/advanced.html")
    page.wait_for_function("() => !!window.vfxStudio?.currentStats")
    page.locator("#timeline-seek").fill("0.4")
    # The timeline moves before the render worker has delivered the new pixels.
    page.wait_for_function("""() => !vfxStudio.playing &&
        Math.abs(vfxStudio.time - 0.4) < 0.001 &&
        Math.abs(vfxStudio.currentStats?.time - vfxStudio.time) < 0.001""")
    print("state", page.evaluate("({project: vfxStudio.project.name, layers: vfxStudio.layers.length, stats: vfxStudio.currentStats})"))
    for name, width, height in [("desktop", 1440, 1100), ("mobile", 390, 844)]:
        page.set_viewport_size({"width": width, "height": height})
        path = output / f"studio-{name}.png"
        page.screenshot(path=path, full_page=True)
        print(path, page.evaluate("({width: innerWidth, content: document.documentElement.scrollWidth})"))
    assert not errors, errors
