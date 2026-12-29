"""Personal materials stay independent of VFX and skills through revisions, deletion and restore."""
import os
from pathlib import Path
from browser_tools import chromium, studio_server

name="서리빛 삼중 파문"
errors=[]


def capture(tag):
    if folder:=os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True,exist_ok=True)
        page.screenshot(path=Path(folder)/(tag+".png"))


def observe(tab):
    tab.set_default_timeout(14000)
    tab.on("pageerror",lambda error: errors.append(str(error)))
    tab.on("dialog",lambda d:d.accept())


def doc():
    return page.evaluate("vfxEasy.document")


def ready():
    page.wait_for_function("()=>window.vfxEasy?.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


def preview():
    return page.locator("#preset-preview").evaluate("c=>c.toDataURL()")


def project_panel(tab):
    tab.goto(base+"/")
    tab.click("#project-panel summary")
    tab.wait_for_selector('#project-panel[data-ready="yes"]')


with studio_server(isolated=True) as base, chromium() as browser:
    page=browser.new_page(viewport={"width":1440,"height":960},reduced_motion="reduce")
    observe(page)
    editor=base+"/pages/easy.html?layers=1"
    skill=base+"/pages/easy.html"
    page.goto(editor)
    page.click("#open-my-materials")
    assert page.is_visible("#material-results .saved-empty")
    page.click("#material-results .saved-empty button")
    page.click("#add-ground-ring")
    ready()
    page.click('[data-ring-preset="frost-v1"]')
    page.fill('#inspector [data-option-key="count"]',"3")
    page.fill('#inspector [data-option-key="radius"]',"118")
    page.fill('#inspector [aria-label="보이는 시간 (초)"]',"1.25")
    page.press('#inspector [aria-label="보이는 시간 (초)"]',"Tab")
    ready()
    original=doc()
    page.click("#save-my-material")
    page.fill("#preset-name",name)
    page.fill("#preset-note","첫 설정")
    assert page.is_hidden("#preset-save-mode")
    first=preview()
    capture("my-material-save")
    page.click("#preset-submit")
    assert page.is_hidden("#preset-dialog") and doc()==original
    page.click('[data-ring-preset="blast-v1"]')
    second=doc()
    page.click("#save-my-material")
    page.fill("#preset-name"," "+name+" ")
    page.click("#preset-submit")
    assert "이미 사용" in page.inner_text("#preset-status")
    page.select_option("#preset-mode","version")
    page.fill("#preset-note","주황색으로 변경")
    assert name==page.input_value("#preset-item")
    page.click("#preset-submit")
    page.reload()
    ready()
    assert doc()==second
    page.click("#load-my-material")
    assert page.input_value("#preset-version")=="2"
    assert preview()!=first
    assert "주황색" in page.inner_text("#preset-info")
    page.select_option("#preset-version","1")
    assert preview()==first and "첫 설정" in page.inner_text("#preset-info")
    page.click("#preset-play")
    page.wait_for_function("Number(document.querySelector('#preset-seek').value)>.55")
    page.click("#preset-play")
    page.fill("#preset-seek","0.48")
    assert preview()==first
    assert doc()==second
    capture("my-material-history")
    page.set_viewport_size({"width":360,"height":800})
    assert page.locator("#preset-dialog").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    capture("my-material-phone")
    page.click("#preset-restore")
    assert page.input_value("#preset-version")=="3" and preview()==first
    assert page.locator("#preset-version option").count()==3 and doc()==second
    page.set_viewport_size({"width":1440,"height":960})
    page.click("#preset-submit")
    ready()
    assert doc()==original
    page.click("#undo")
    assert doc()==second
    page.click("#open-my-materials")
    page.click("#material-results [data-preset-name]")
    page.click("#preset-submit")
    ready()
    layers=doc()
    assert len(layers["cues"])==2
    assert layers["cues"][0]==second["cues"][0]
    assert layers["cues"][1]["options"]==original["cues"][0]["options"]
    assert layers["cues"][1]["duration"]==1.25
    page.goto(skill)
    page.get_by_role("button",name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.click("#open-my-materials")
    page.click("#material-results [data-preset-name]")
    page.select_option("#preset-version","2")
    page.click("#preset-submit")
    ready()
    stored_skill=doc()
    hit=stored_skill["cues"][-1]
    assert hit["trigger"]=="contact" and hit["options"]==second["cues"][0]["options"]
    project_panel(page)
    with page.expect_download() as backup:
        page.click("#project-save")
    with browser.new_context() as clean:
        restored=clean.new_page()
        observe(restored)
        project_panel(restored)
        restored.set_input_files("#project-file",backup.value.path())
        restored.wait_for_selector("#project-restore")
        assert "내 재료 1개 (버전 3개)" in restored.inner_text("#project-incoming")
        restored.click("#project-restore")
        restored.wait_for_selector("#recent-vfx")
        restored.goto(editor)
        restored.click("#open-my-materials")
        restored.click("#material-results [data-preset-name]")
        assert restored.input_value("#preset-item")==name and restored.input_value("#preset-version")=="3"
        restored.select_option("#preset-version","1")
        assert restored.locator("#preset-preview").evaluate("c=>c.toDataURL()")==first
    page.goto(editor)
    page.click("#open-my-materials")
    page.click("#material-results [data-preset-name]")
    page.click("#preset-delete")
    assert page.is_visible("#preset-empty")
    page.press("#preset-close","Escape")
    assert page.is_hidden("#preset-dialog")
    page.wait_for_selector("#material-results .saved-empty")
    page.reload()
    ready()
    assert doc()==layers
    page.goto(skill)
    ready()
    assert doc()==stored_skill
    assert not errors,errors
    print("PASS material snapshots, duplicates, past-version playback, v1-v2-v3, reuse, project restore, mobile and deletion")
