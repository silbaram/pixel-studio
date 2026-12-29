"""The inspector shares named versions with the library in both editors."""
import os
from pathlib import Path
from browser_tools import chromium, studio_server


def observe(tab):
    tab.set_default_timeout(12000)
    tab.on("pageerror", lambda error: errors.append(str(error)))
    tab.on("dialog", lambda dialog: dialog.accept())


def capture(name):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(folder)/(name+".png"))


def doc():
    return page.evaluate("vfxEasy.document")


def save(tab, name):
    tab.click("#save-my-material")
    tab.fill("#preset-name",name)
    tab.click("#preset-submit")
    tab.wait_for_selector("#preset-dialog",state="hidden")


def card(name):
    return page.locator('[data-personal-preset="'+name+'"]')


def preset(index):
    page.click(f'[data-material-preset="{index}"]')


def change(key,value):
    page.fill('#inspector [data-option-key="'+key+'"]',str(value))


def fits():
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert page.locator(".material-personal").evaluate("e=>e.scrollWidth<=e.clientWidth+1")


errors=[]
with studio_server(isolated=True) as base, chromium() as browser:
    editor=base+"/pages/easy.html?layers=1"
    context=browser.new_context(viewport={"width":1440,"height":960},reduced_motion="reduce")
    page=context.new_page()
    observe(page)
    page.goto(editor)
    page.click('[data-add-material="glow"]')
    save(page,"태양")
    page.click('[data-add-material="body"]')
    assert page.is_hidden("#load-my-material")
    assert not card("태양").count()
    preset(2)
    saved=doc()["cues"][-1]
    save(page,"회전 불씨")
    assert card("회전 불씨").get_attribute("aria-pressed")=="true"
    assert card("회전 불씨").locator("canvas").count()==1
    change("satellites",5)
    assert card("회전 불씨").get_attribute("aria-pressed")=="false"
    page.fill('#inspector [aria-label="시작을 늦추기 (초)"]',"0.25")
    page.press('#inspector [aria-label="시작을 늦추기 (초)"]',"Tab")
    preset(0)
    before=doc()
    history=page.evaluate("vfxEasy.historyLength")
    card("회전 불씨").click()
    assert page.is_hidden("#preset-dialog")
    expected={**before["cues"][-1],"duration":saved["duration"],"options":saved["options"]}
    assert doc()["cues"]==[before["cues"][0],expected]
    assert expected["delay"]==.25 and page.evaluate("vfxEasy.historyLength")==history+1
    card("회전 불씨").click()
    assert page.evaluate("vfxEasy.historyLength")==history+1
    page.click("#undo")
    assert doc()==before
    for i,name in enumerate(["얼음 구체","나의 파이어볼","별빛 구체"]):
        preset((i+1)%3)
        change("radius",20+i)
        save(page,name)
    assert page.locator("#personal-presets button").count()==3
    fits()
    capture("personal-presets")
    page.click("#personal-pages button:last-child")
    card("회전 불씨").press("Enter")
    assert page.input_value("#personal-pages select")=="1"
    change("satellites",6)
    edited=doc()
    page.click("#save-my-material")
    page.select_option("#preset-mode","version")
    assert page.input_value("#preset-item")=="회전 불씨"
    page.fill("#preset-note","위성 여섯 개")
    page.click("#preset-submit")
    assert card("회전 불씨").locator("b").inner_text()=="v2"
    assert doc()==edited
    page.click("#load-my-material")
    page.select_option("#preset-version","1")
    page.click("#preset-rename")
    page.fill("#preset-new-name","태양")
    page.click("#preset-rename-form button[type=submit]")
    assert "이미 사용" in page.inner_text("#preset-status")
    assert page.is_disabled("#preset-delete") and page.is_disabled("#preset-submit")
    page.press("#preset-new-name","Escape")
    assert page.is_visible("#preset-dialog") and page.is_hidden("#preset-rename-form")
    page.click("#preset-rename")
    page.fill("#preset-new-name","나의 회전별")
    page.press("#preset-new-name","Enter")
    assert page.input_value("#preset-item")=="나의 회전별"
    assert page.input_value("#preset-version")=="1"
    page.select_option("#preset-version","2")
    assert "위성 여섯 개" in page.inner_text("#preset-info")
    page.click("#preset-close")
    assert doc()==edited
    page.click("#open-my-materials")
    assert page.locator('#material-results [data-preset-name="나의 회전별"]').count()==1
    assert not page.locator('#material-results [data-preset-name="회전 불씨"]').count()
    page.click("#open-my-materials")
    assert page.get_attribute("#open-my-materials","aria-pressed")=="false"
    page.reload()
    page.wait_for_function("!!window.vfxEasy")
    page.locator('[data-track="'+expected["id"]+'"] .seq-name').click()
    card("나의 회전별").wait_for()
    other=page.context.new_page()
    observe(other)
    other.goto(editor)
    other.click("#open-my-materials")
    other.click('[data-preset-name="나의 회전별"]')
    other.select_option("#preset-version","1")
    other.click("#preset-restore")
    page.wait_for_function("document.querySelector('#personal-presets b')?.textContent==='v3'")
    assert doc()==edited
    other.close()
    page.set_viewport_size({"width":360,"height":800})
    page.click('[aria-controls="layer-properties"]')
    card("나의 회전별").click()
    assert doc()["cues"][-1]==expected
    fits()
    capture("personal-phone")
    page.click("#load-my-material")
    page.click("#preset-rename")
    page.fill("#preset-new-name","별빛"*30)
    page.click("#preset-rename-form button[type=submit]")
    assert page.locator("#preset-dialog").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    page.click("#preset-close")
    fits()
    assert card("별빛"*30).is_visible()
    page.click("#load-my-material")
    page.select_option("#preset-item","얼음 구체")
    page.click("#preset-submit")
    page.click("#save-my-material")
    page.select_option("#preset-mode","version")
    assert page.input_value("#preset-item")=="얼음 구체"
    page.click("#preset-close")
    page.set_viewport_size({"width":1440,"height":960})
    page.goto(base+"/pages/easy.html")
    page.get_by_role("button",name="맞았을 때 효과 추가").click()
    page.click("#picker-parts")
    page.click("#open-my-materials")
    page.click('#material-results [data-preset-name="나의 파이어볼"]')
    page.click("#preset-submit")
    hit=doc()["cues"][-1]
    card("별빛"*30).click()
    assert doc()["cues"][-1]=={**hit,"duration":saved["duration"],"options":saved["options"]}
    skill=doc()
    page.click("#load-my-material")
    page.click("#preset-delete")
    page.click("#preset-close")
    assert not card("별빛"*30).count()
    assert doc()==skill
    assert not errors,errors
    print("PASS inline save, matching material, immediate apply/undo, paging, named revisions, rename, cross-tab restore, mobile, skill and deletion")
