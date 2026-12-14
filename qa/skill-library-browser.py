"""Save skills separately from drafts and choose them in the live combat selector."""
from pathlib import Path
import os
from browser_tools import chromium, studio_server

out = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT", "artifacts/workspace-ui"))
out.mkdir(parents=True, exist_ok=True)
prefix = "pixel-vfx-studio.skill-library.v1."
draft = "pixel-vfx-studio.easy.v1"

with studio_server(isolated=True) as base, chromium() as browser, browser.new_context(
        viewport={"width": 1440, "height": 920}) as context:
    page = context.new_page()
    page.set_default_timeout(10000)
    errors, questions = [], []
    accept = True
    context.on("weberror", lambda error: errors.append(str(error.error)))

    def answer(dialog):
        questions.append(dialog.message)
        dialog.accept() if accept else dialog.dismiss()

    def stored(key):
        return page.evaluate("key=>localStorage.getItem(key)", key)

    def editor():
        page.wait_for_function("()=>!!window.vfxEasy")
        return page.evaluate("vfxEasy.document")

    def title(value):
        page.fill("#document-name", value)
        page.press("#document-name", "Tab")
        assert editor()["name"] == value

    def layout(p):
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert p.locator(".studio-nav a").evaluate_all("els=>els.every(a=>a.scrollWidth<=a.clientWidth+1)")

    page.on("dialog", answer)
    page.goto(base+"/pages/skills.html")
    page.click("#first-skill")
    editor()
    title("불꽃")
    page.click("#save-skill")
    assert "저장했어요" in page.inner_text("#notice")
    fire_id = page.get_attribute("#skills-mode","href").split("=")[1]
    raw = stored(prefix+fire_id)
    assert raw
    # Alter a real cue, cancel replacement, then explicitly replace the snapshot.
    page.click("#skill-advanced summary")
    page.click("#skill-timing")
    delay = page.locator('#inspector [aria-label="시작을 늦추기 (초)"]')
    delay.fill("0.25")
    delay.press("Tab")
    assert editor()["cues"][0]["delay"] == .25
    accept = False
    page.click("#save-skill")
    assert "불꽃" in questions[-1] and stored(prefix+fire_id)==raw
    accept = True
    page.click("#save-skill")
    assert stored(prefix+fire_id)!=raw
    fire = editor()
    title("현재 작업")
    current, live = editor(), stored(draft)
    page.click("#skills-mode")
    page.wait_for_selector("#shelf-preview")
    assert page.inner_text("#shelf-title")=="불꽃"
    page.wait_for_function("""()=> {
      const c=document.querySelector('#shelf-canvas');
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===0&&v>40);
    }""")
    page.click("#skill-duplicate")
    page.fill("#skill-name","불꽃")
    page.click("#name-submit")
    assert "같은 이름" in page.inner_text("#name-error")
    page.fill("#skill-name","두 번째")
    page.click("#name-submit")
    assert page.inner_text("#shelf-title")=="두 번째"
    link = page.get_attribute("#skill-practice","href")
    page.click("#skill-rename")
    page.fill("#skill-name","화염 복제")
    page.press("#skill-name","Enter")
    assert page.inner_text("#shelf-title")=="화염 복제" and link==page.get_attribute("#skill-practice","href")
    page.fill("#shelf-search","없는 이름")
    assert page.is_hidden("#shelf-preview")
    page.click("#clear-search")
    page.fill("#shelf-search","화염")
    assert page.inner_text("#total")=="1개"
    page.fill("#shelf-search","")
    assert page.inner_text("#total")=="2개"
    page.locator("#shelf-seek").evaluate("e=>{e.value=.75;e.dispatchEvent(new Event('input'))}")
    page.wait_for_function("""()=> {
      const c=document.querySelector('#shelf-canvas');
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===0&&v>40);
    }""")
    for width in [320,390,768,1024,1440]:
        page.set_viewport_size({"width":width,"height":920})
        layout(page)
        if width in (320,1440):
            page.screenshot(path=out/f"skills-{width}.png")
    assert stored(draft)==live
    page.click("#skill-practice")
    page.wait_for_selector('#stage-kind[data-source="saved"]')
    assert page.inner_text("#stage-name")=="화염 복제"
    page.click("#cast")
    page.wait_for_function("document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    assert stored(draft)==live
    assert "?editSkill=" in page.get_attribute("#return-editor","href")
    page.select_option("#skill","bolt")
    assert page.get_attribute("#return-editor","href")=="easy.html"
    assert page.get_attribute("#skills-mode","href")=="skills.html"
    page.click("#skill-mode")
    assert editor()==current
    page.locator("#seek").evaluate("e=>{e.value=.6;e.dispatchEvent(new Event('input'))}")
    page.click("#practice-stage")
    page.wait_for_selector('#stage-kind[data-source="editor"]')
    page.select_option("#skill",label="불꽃")
    assert page.inner_text("#stage-kind")=="내 스킬" and page.is_visible("#flight-settings")
    page.select_option("#flight-result","miss")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#stage-events').textContent.includes('빗나감')")
    page.select_option("#skill","ice")
    assert page.is_hidden("#flight-settings")
    page.select_option("#skill","stage")
    assert page.inner_text("#stage-name")==current["name"]
    page.select_option("#skill",label="화염 복제")
    assert "resume=" in page.get_attribute("#return-editor","href")
    page.screenshot(path=out/"skills-combat.png")
    # Another tab changes the active skill, then deletes it. Keep the editor handoff.
    other=context.new_page()
    other.on("dialog",answer)
    other.goto(base+"/pages/skills.html")
    other.locator("#shelf-list button",has_text="화염 복제").click()
    other.click("#skill-rename")
    other.fill("#skill-name","탭에서 변경")
    other.click("#name-submit")
    page.wait_for_function("document.querySelector('#stage-name').textContent==='탭에서 변경'")
    accept=False
    other.click("#shelf-delete")
    assert "탭에서 변경" in questions[-1] and other.inner_text("#total")=="2개"
    accept=True
    other.click("#shelf-delete")
    page.wait_for_selector('#stage-kind[data-source="editor"]')
    assert page.locator("#saved-skills option").count()==1 and stored(draft)==live
    other.close()
    page.click("#return-editor")
    assert editor()==current and abs(page.evaluate("vfxEasy.time")-.6)<.01
    page.click("#skills-mode")
    accept=False
    page.click("#skill-edit")
    assert editor()==current and stored(draft)==live
    page.click("#skills-mode")
    accept=True
    page.click("#skill-edit")
    assert editor()==fire and stored(draft+".previous")==live
    assert "editSkill" not in page.url
    page.reload()
    assert editor()==fire
    page.screenshot(path=out/"skills-editor.png")
    # A skill with only a cancellation effect still needs a visible preview.
    page.select_option('[aria-label="효과 구간"]', "residual")
    page.select_option('[aria-label="종료 조건"]', "cancelled")
    title("취소 전용")
    page.click("#save-skill")
    page.click("#skills-mode")
    page.wait_for_selector("#shelf-preview")
    assert "취소 예시" in page.inner_text("#shelf-kind")
    page.click("#skill-practice")
    page.wait_for_selector('#stage-kind[data-source="saved"]')
    page.select_option("#flight-result","cancel")
    page.click("#cast")
    page.wait_for_function("document.querySelector('#stage-events').textContent.includes('중간 취소')")
    page.click("#skills-mode")
    page.wait_for_selector("#shelf-preview")
    assert page.inner_text("#shelf-title")=="취소 전용"
    page.click("#shelf-delete")
    page.click("#skill-mode")
    assert editor()["name"]=="취소 전용"
    page.evaluate("key=>localStorage.setItem(key,'{')",prefix+"broken")
    page.evaluate("""key=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k.startsWith(key))throw new DOMException('quota','QuotaExceededError');
        return write.call(this,k,v);
      };
    }""",prefix)
    title("공간 부족")
    page.click("#save-skill")
    assert "저장 공간" in page.inner_text("#notice")
    page.click("#skills-mode")
    page.wait_for_selector("#shelf-warning")
    assert page.inner_text("#total")=="1개" and page.is_visible("#shelf-warning")
    page.click("#shelf-delete")
    assert stored(prefix+fire_id) is None and stored(prefix+"broken")=="{"
    page.goto(base+"/pages/"+link)
    page.wait_for_selector("#cast:enabled")
    assert "찾을 수 없" in page.inner_text("#stage-status") and page.is_hidden("#saved-skills")
    page.goto(base+"/pages/easy.html?layers=1")
    editor()
    assert page.is_hidden("#save-skill")
    assert not errors,errors
    print("PASS skill snapshots, preview, CRUD, combat selection, cross-tab changes, return, quota and broken storage")
