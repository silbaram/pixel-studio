"""Check the shipped screens, keyboard navigation and narrow-screen editor actions."""
import json
import os
from pathlib import Path
from browser_tools import chromium, studio_server

screens = ["index", "advanced", "particles", "easy", "layers", "shelf", "skills", "guided", "recipe", "skeleton", "components", "combat", "materials",
           "guide", "audit", "classification", "split"]
routes = {"index":"/", "layers":"/pages/easy.html?layers=1", "guide":"/docs/QUICK-START-KO.html", "audit":"/docs/material-audit/index.html",
          "classification":"/docs/material-audit/materials.html", "split":"/docs/material-audit/split.html"}
output = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT", "artifacts/workspace-ui"))
output.mkdir(parents=True, exist_ok=True)
checks = []
workspace_names={"skills":"내 스킬","shelf":"내 VFX","advanced":"고급 효과 편집기","guided":"안내형 조립기","recipe":"스킬 레시피","easy":"스킬 제작","layers":"VFX 제작","particles":"파티클 작업실","skeleton":"뼈대 편집기","components":"구성요소 안내","combat":"전투 테스트","materials":"재료 묶음 편집기"}

with studio_server() as base, chromium() as browser:
    for width, height in [(320, 710), (390, 844), (768, 900), (1024, 768), (1440, 900)]:
        with browser.new_context(viewport={"width":width,"height":height}, reduced_motion="reduce") as context:
            for name in screens:
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                path = routes.get(name, "/pages/"+name+".html")
                page.goto(base+path+("?lesson=ice" if name=="advanced" else ""),wait_until="networkidle")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), (width,name,"horizontal overflow")
                assert page.locator("h1").count() and page.title(), name
                if name in workspace_names:
                    assert workspace_names[name] in page.title(), (name,page.title())
                    for link in page.locator('header a[href$=".html"]:not(.studio-nav a)').all():
                        target=Path(link.get_attribute("href")).stem
                        if target in workspace_names:
                            assert workspace_names[target] in link.text_content(), (name,target)
                if name in workspace_names or name=="index":
                    nav=page.get_by_role("navigation",name="기본 메뉴")
                    links=nav.get_by_role("link")
                    assert links.all_text_contents()==["VFX 제작","내 VFX","스킬 제작","내 스킬","전투 테스트"], (name,width)
                    for link in links.all():
                        box=link.bounding_box()
                        assert box and box["x"]>=0 and box["x"]+box["width"]<=width+1, (name,width,box)
                    if name in ("layers","easy","combat","shelf","skills"):
                        assert nav.locator('[aria-current="page"]').inner_text()==workspace_names[name]
                if name=="index":
                    assert page.locator(".examples-grid img").count()==5
                    for image in page.locator(".examples-grid img").all():
                        assert image.evaluate("img=>img.complete && img.naturalWidth>0")
                    if width in [320,390,1440]: page.screenshot(path=output/f"home-{width}.png")
                    page.locator(".studio-logo").focus()
                    for link in links.all():
                        page.keyboard.press("Tab")
                        assert link.evaluate("e=>e===document.activeElement && e.matches(':focus-visible') && getComputedStyle(e).outlineStyle!=='none'")
                    links.nth(2).focus()
                    page.keyboard.press("Enter")
                    page.wait_for_url("**/pages/easy.html")
                    assert page.get_by_role("button",name="＋ 새 VFX 만들기").first.is_visible()
                    page.goto(base+"/")
                    page.locator("#studio-tools summary").click()
                    page.get_by_role("link",name="첫 효과 만들기").click()
                    page.wait_for_url("**/advanced.html?lesson=ice")
                if name=="advanced":
                    panels=page.get_by_role("group",name="편집 패널")
                    for label in ["키프레임","효과 조합","이벤트 미리보기","내보내기","효과 코드"]:
                        button=panels.get_by_role("button",name=label,exact=True)
                        button.press("Space")
                        assert button.get_attribute("aria-pressed")=="true", (width,label)
                        assert panels.locator('[aria-pressed="true"]').count()==1
                        assert page.locator("#"+button.get_attribute("aria-controls")).is_visible()
                        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), (width,label,"horizontal overflow")
                    page.get_by_role("textbox",name="효과 찾기").fill("번개")
                    assert page.get_by_role("button",name="Azure Arc 불러오기").is_visible()
                    page.get_by_role("textbox",name="효과 찾기").fill("")
                    for label in page.locator("#effect-controls label").all():
                        assert label.evaluate("""label => {
                            const text = label.getBoundingClientRect();
                            const field = label.control.getBoundingClientRect();
                            return text.right <= field.left && Math.abs((text.top+text.bottom)-(field.top+field.bottom)) < 2;
                        }"""), (width,label.inner_text())
                    for id in ["open-project","save-project","export-open"]:
                        button=page.locator("#"+id)
                        box=button.bounding_box()
                        assert box and box["x"]>=0 and box["x"]+box["width"]<=width+1, (width,id,box)
                        assert button.evaluate("e=>parseFloat(getComputedStyle(e).fontSize)>=12") and button.inner_text().strip()
                        button.click(trial=True)
                    if width in [390,1440]:
                        page.evaluate("window.scrollTo(0,0)")
                        page.screenshot(path=output/f"editor-{width}.png")
                    page.click('#ice-lesson a[href="#param-burstTime"]')
                    page.fill("#param-burstTime","1.14")
                    page.locator("#param-burstTime").press("Tab")
                    page.wait_for_function("vfxStudio.project.params.burstTime===1.14")
                    page.click("#export-open")
                    assert panels.get_by_role("button",name="내보내기",exact=True).evaluate("e=>e===document.activeElement")
                    page.locator("#export-atlas").click(trial=True)
                if name=="layers":
                    page.wait_for_function("()=>window.vfxEasy?.document.scene?.type==='layers'")
                    assert page.get_by_role("heading",name="VFX 제작",exact=True).is_visible()
                    page.click("#layer-empty",timeout=5000)
                    assert page.locator("#tab-materials").evaluate("el=>el===document.activeElement")
                    page.fill("#material-query","holy/heal#heart")
                    page.locator('#material-results button[data-id="holy/heal#heart"]').click()
                    page.click("#sample-add")
                    assert page.is_visible("#layer-properties")
                    page.locator(".layer-keys summary").click()
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), (width,name,"keyframe overflow")
                    for selector in ["#layer-save","#play",".layer-keys input[type=color]","#layer-add","#export-composite"]:
                        if selector=="#layer-add":
                            if page.is_visible(".layer-tabs"):
                                page.click('[aria-controls="layer-browser"]')
                                assert page.is_hidden("#layer-properties")
                            page.click("#tab-effects")
                        if selector=="#export-composite": page.click("#layer-export")
                        button=page.locator(selector)
                        box=button.bounding_box()
                        assert box and box["x"]>=0 and box["x"]+box["width"]<=width+1, (width,selector,box)
                        button.click(trial=True,timeout=5000)
                    page.click("#layer-export")
                    if width in [390,1440]:
                        page.evaluate("window.scrollTo(0,0)")
                        page.screenshot(path=output/f"layers-{width}.png")
                if name=="easy":
                    for selector in ["#layer-output","#layer-browser","#layer-solo",".layer-tabs"]:
                        assert page.is_hidden(selector), (width,selector)
                if name=="skeleton":
                    assert page.locator("#preview").evaluate("e=>e.getBoundingClientRect().right<=innerWidth+1")
                if name=="particles" and width in [390,1440]:
                    page.screenshot(path=output/f"particles-{width}.png")
                assert not errors, (name,errors)
                checks.append([width,name])
                page.close()
    report={"browser":browser.version,"testedViewportsAndScreens":checks}
    (output/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(f"PASS {len(checks)} screen/viewport checks, keyboard lesson entry and editor actions")
