"""Exercise the new workflows in an isolated browser profile."""
import json
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser, browser.new_context(
        viewport={"width":1440,"height":900}, accept_downloads=True) as context:
    errors=[]
    context.on("weberror", lambda error: errors.append(str(error.error)))
    p=context.new_page()
    p.set_default_timeout(12000)
    p.on("dialog", lambda d:d.accept())

    def editor():
        p.wait_for_function("!!window.vfxEasy")
        return p.evaluate("vfxEasy.document")

    def delays():
        return [c["delay"] for c in editor()["cues"]]

    p.goto(base+"/pages/easy.html?layers=1")
    editor()
    p.click("#tab-catalog")
    p.select_option("#material-family","fire")
    for part,query in [("flame-tongue","불꽃"),("smoke-puff","연기")]:
        p.fill("#material-query",query)
        p.click(f'#material-results [data-id="fire/campfire#{part}"]')
        p.click("#sample-add")
    delay=p.locator('#inspector [aria-label="시작을 늦추기 (초)"]')
    delay.fill("0.12")
    delay.press("Tab")
    original=editor()
    p.locator(".seq-name").first.click(modifiers=["Control"])
    assert p.inner_text("#batch-count")=="2개 선택"
    first=p.locator('.seq-row [data-action="delay"]').first
    first.press("Shift+ArrowRight")
    assert delays()==[.1,.22]
    box=first.bounding_box()
    p.mouse.move(box["x"]+10,box["y"]+5)
    p.mouse.down()
    p.mouse.move(box["x"]+42,box["y"]+5)
    p.keyboard.press("Escape")
    p.mouse.up()
    assert delays()==[.1,.22]
    p.click("#undo")
    p.click("#batch-toggle")
    p.click("#batch-all")
    p.fill("#batch-delta","0.20")
    p.click("#batch-later")
    assert delays()==[.2,.32]
    p.keyboard.press("Control+c")
    p.keyboard.press("Control+v")
    assert delays()==[.2,.32,.2,.32]
    p.select_option("#batch-align","delay")
    assert delays()==[.2,.32,.32,.32]
    p.click("#undo")
    assert delays()==[.2,.32,.2,.32]
    p.click("#undo")
    p.click("#undo")
    assert editor()==original
    p.set_viewport_size({"width":320,"height":820})
    p.click("#batch-toggle")
    p.click("#batch-all")
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    p.click("#batch-earlier")
    assert editor()==original
    p.click("#batch-delete")
    assert not delays()
    p.click("#undo")
    assert editor()==original
    p.set_viewport_size({"width":1440,"height":900})
    assert not errors,errors
    print("PASS batch selection, timing, clipboard isolation, mobile, bounds and undo")
    p.click("#skill-mode")
    editor()
    p.click("#flight-pattern summary")
    p.select_option("#pattern-path","follow")
    p.fill("#pattern-count","2")
    p.press("#pattern-count","Tab")
    p.select_option("#pattern-links","2")
    pattern=editor()["flight"]
    assert pattern==dict(path="follow",count=2,interval=.18,links=2)
    p.click("#save-skill")
    p.click("#skills-mode")
    p.click("#skill-practice")
    p.wait_for_selector('#stage-kind[data-source="saved"]')
    assert p.input_value("#target-count")=="3"
    p.check("#target-moving")
    assert p.is_hidden("#flight-cues") and "사용 시점" in p.inner_text("#flight-time")
    p.click("#cast")
    assert "첫 발 명중 예상" in p.inner_text("#flight-time")
    p.wait_for_function("document.querySelector('#score').textContent==='명중 6 / 사용 1'")
    p.select_option("#flight-result","cancel")
    assert p.is_hidden("#flight-cues")
    p.click("#cast")
    assert "첫 발 중간 취소 예상" in p.inner_text("#flight-time")
    p.wait_for_function("document.querySelector('#stage-events').textContent.includes('중간 취소')")
    assert p.inner_text("#score")=="명중 6 / 사용 2"
    p.click("#stage-stop")
    assert p.inner_text("#stage-events")=="준비"
    p.click("#return-editor")
    assert editor()["flight"]==pattern
    assert not errors,errors
    print("PASS saved flight, moving targets, linked effects and cancellation")
    p.goto(base+"/")
    p.click("#project-panel summary")
    p.wait_for_selector('#project-panel[data-ready="yes"]')
    p.fill("#project-name","여름 프로젝트")
    with p.expect_download() as saved:
        p.click("#project-save")
    path=saved.value.path()
    with browser.new_context(viewport={"width":320,"height":820}) as clean:
        q=clean.new_page()
        q.on("dialog",lambda d:d.accept())
        q.goto(base+"/")
        q.click("#project-panel summary")
        q.wait_for_selector('#project-panel[data-ready="yes"]')
        q.set_input_files("#project-file",path)
        q.click("#project-cancel")
        assert q.is_hidden("#recent")
        q.set_input_files("#project-file",path)
        q.click("#project-restore")
        q.wait_for_selector("#recent-skill")
        assert q.is_visible("#recent-vfx") and q.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert q.evaluate("JSON.stringify(Object.entries(localStorage).sort())")==p.evaluate("JSON.stringify(Object.entries(localStorage).sort())")
        # Starting a backup must not overwrite the workspace, even if the user
        # cancels the browser's download dialog or another tab writes meanwhile.
        favorites="pixel-vfx-studio.material-library.v1.favorites"
        q.evaluate("k=>localStorage.setItem(k,'[]')",favorites)
        q.set_input_files("#project-file",path)
        assert q.is_hidden("#project-restore")
        with q.expect_download() as backup:
            q.click("#project-backup")
        assert dict(json.loads(backup.value.path().read_text(encoding="utf-8"))["entries"])[favorites]=="[]"
        assert q.is_visible("#project-restore")
        q.click("#project-cancel")
        assert q.evaluate("k=>localStorage.getItem(k)",favorites)=="[]"
        q.set_input_files("#project-file",path)
        with q.expect_download():
            q.click("#project-backup")
        q.evaluate("k=>localStorage.setItem(k,'[ ]')",favorites)
        q.click("#project-restore")
        assert "다른 탭" in q.inner_text("#project-status")
        assert q.evaluate("k=>localStorage.getItem(k)",favorites)=="[ ]"
        q.set_input_files("#project-file",path)
        with q.expect_download():
            q.click("#project-backup")
        q.click("#project-restore")
        assert q.evaluate("JSON.stringify(Object.entries(localStorage).sort())")==p.evaluate("JSON.stringify(Object.entries(localStorage).sort())")
        q.click("#skills-mode")
        q.click("#skill-practice")
        q.wait_for_selector('#stage-kind[data-source="saved"]')
        assert q.input_value("#target-count")=="3"
    assert not errors,errors
    print("PASS named project backup, cancel, clean-profile restore and saved combat")
