"""Exercise failed draft writes and timing that differs from the example hit."""
import json
from browser_tools import chromium, studio_server

skill = "pixel-vfx-studio.easy.v1"
layers = "pixel-vfx-studio.layers.v1"
errors = []
prompts = []
allow_recovery = False


def respond(dialog):
    prompts.append(dialog.message)
    if "자동 저장 원본" in dialog.message and not allow_recovery:
        dialog.dismiss()
    else:
        dialog.accept()


def tab():
    p = context.new_page()
    p.set_default_timeout(10000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("dialog", respond)
    return p


def open_editor(p, key=skill):
    p.goto(base + "/pages/easy.html" + ("?layers=1" if key == layers else ""))
    p.wait_for_function("!!window.vfxEasy")
    return p.evaluate("vfxEasy.document")


def write(p, key, value):
    p.evaluate("([k,v])=>localStorage.setItem(k,v)", [key, value])


def read(p, key):
    return p.evaluate("k=>localStorage.getItem(k)", key)


def rename(p, name):
    p.fill("#document-name", name)
    p.press("#document-name", "Tab")


def more(p, control):
    if not p.is_visible(control):
        p.click(".more summary")
    p.click(control)


with studio_server(isolated=True) as base, chromium() as browser:
    context = browser.new_context(viewport={"width":1440, "height":960}, accept_downloads=True)
    first = tab()
    original = open_editor(first)
    for key in [skill, layers]:
        backup = {**open_editor(first, key), "name":"복원할 작업"}
        raw = "{broken" if key == skill else json.dumps(original)
        previous = json.dumps(backup, ensure_ascii=False)
        write(first, key, raw)
        write(first, key+".previous", previous)
        initial = open_editor(first, key)
        assert (initial.get("scene", {}).get("type") == "layers") == (key == layers)
        assert "원본 보호" in first.inner_text("#save-status")
        rename(first, "메모리에만 남음")
        assert read(first, key) == raw and read(first, key+".previous") == previous
        allow_recovery = False
        more(first, "#restore-backup")
        assert "자동 저장 원본" in prompts[-1]
        assert first.evaluate("vfxEasy.document.name") == "메모리에만 남음"
        assert read(first, key) == raw and read(first, key+".previous") == previous
        allow_recovery = True
        with first.expect_download() as download:
            more(first, "#restore-backup")
        assert download.value.path().read_bytes() == raw.encode("utf8")
        assert first.evaluate("vfxEasy.document") == backup
        assert json.loads(read(first, key)) == backup and read(first, key+".previous") == previous
        rename(first, "복구 후 편집")
        assert json.loads(read(first, key))["name"] == "복구 후 편집"

    current = open_editor(first)
    second = tab()
    open_editor(second)
    rename(second, "다른 탭의 최신 작업")
    live, previous = read(second, skill), read(second, skill+".previous")
    more(first, "#new-document")
    assert "다른 탭" in first.inner_text("#notice")
    assert first.evaluate("vfxEasy.document") == current
    assert (read(first, skill), read(first, skill+".previous")) == (live, previous)

    # A full store may accept the backup but reject the replacement.
    second.evaluate("""key=>{
        const write=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
            if(k===key)throw new DOMException("full","QuotaExceededError");
            return write.call(this,k,v);
        }
    }""", skill)
    before = second.evaluate("[vfxEasy.document,vfxEasy.historyLength]")
    more(second, "#empty-document")
    assert "저장 공간" in second.inner_text("#notice")
    assert before == second.evaluate("[vfxEasy.document,vfxEasy.historyLength]")
    assert (read(second, skill), read(second, skill+".previous")) == (live, previous)
    second.close()
    print("PASS damaged and misplaced drafts, recovery downloads, stale tab and second-write quota rollback")

    open_editor(first)
    # Session handoff can fail independently of the local autosave.
    first.evaluate("""() => {
        const write=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
            if(this===sessionStorage)throw new DOMException("full","QuotaExceededError");
            return write.call(this,k,v);
        }
    }""")
    first.click("#practice-stage")
    assert "전투 테스트를 열지 못했습니다" in first.inner_text("#notice")
    assert first.url.endswith("/pages/easy.html")
    assert first.evaluate("vfxEasy.document") == json.loads(live)
    open_editor(first)
    first.click("#inspector .advanced summary")
    delay = first.get_by_label("시작을 늦추기 (초)", exact=True)
    delay.fill("1.5")
    delay.press("Tab")
    delayed = first.evaluate("vfxEasy.document")
    assert first.is_disabled("#export-composite") and first.is_enabled("#export-package")
    assert "발동 조건" in first.inner_text("#composite-info")
    first.click("#combat-mode")
    first.wait_for_selector('#stage-kind[data-source="editor"]')
    assert "시작하기 전에" in first.inner_text("#flight-cues")
    first.fill("#flight-distance","360")
    first.press("#flight-distance","Tab")
    first.fill("#flight-speed","100")
    first.press("#flight-speed","Tab")
    assert "3.60초" in first.inner_text("#flight-time")
    assert first.is_hidden("#flight-cues")
    first.select_option("#skill","ice")
    assert first.get_attribute("#stage-kind","data-source") == "single"
    assert first.is_hidden("#flight-settings")
    first.select_option("#skill","stage")
    assert first.get_attribute("#stage-kind","data-source") == "editor"
    first.click("#return-editor")
    first.wait_for_function("!!window.vfxEasy")
    assert first.evaluate("vfxEasy.document") == delayed

    first.select_option('[aria-label="이동 중 위치"]', "detached")
    assert first.is_enabled("#export-composite")
    assert first.input_value('[aria-label="효과 구간"]') == "travel"
    assert "잔상" in first.inner_text('.seq-row[data-phase="travel"] .seq-name')
    first.select_option('[aria-label="효과 구간"]', "residual")
    for reason, label in [("expired","만료"),("cancelled","취소")]:
        first.select_option('[aria-label="종료 조건"]', reason)
        assert first.input_value('[aria-label="효과 구간"]') == "residual"
        assert label in first.inner_text('.seq-row[data-phase="residual"] .seq-name')
        assert json.loads(read(first, skill))["cues"][0]["reason"] == reason
    first.click("#save-assembly summary")
    first.fill("#assembly-vfx-name","취소 전용")
    first.click("#save-assembly-vfx")
    assert "보관 완료" in first.inner_text("#assembly-vfx-status")
    first.click("#shelf-mode")
    first.wait_for_selector("#shelf-preview")
    assert "취소 예시" in first.inner_text("#shelf-kind")
    first.wait_for_function("""() => {
      const c=document.querySelector('#shelf-canvas');
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4!==3&&v>130);
    }""")
    first.click("#shelf-skill")
    first.select_option("#picker-skill","new")
    first.click("#expand-vfx-assembly")
    restored = first.evaluate("vfxEasy.document.cues[1]")
    assert restored["trigger"] == "end" and restored["reason"] == "cancelled"
    assert restored["delay"] == 1.5
    first.click("#practice-stage")
    first.wait_for_selector('#stage-kind[data-source="editor"]')
    assert first.is_hidden("#flight-cues")
    first.select_option("#flight-result","cancel")
    assert "명중 효과 없음" in first.inner_text("#flight-cues")
    assert "파이어볼" in first.inner_text("#flight-cues") or "fireball" in first.inner_text("#flight-cues").lower()
    # An intervening edit must win over the stale playback cursor.
    updated = json.loads(read(first, skill))
    updated["name"] = "테스트 중 수정"
    write(first, skill, json.dumps(updated))
    first.click("#return-editor")
    first.wait_for_function("!!window.vfxEasy")
    assert first.evaluate("vfxEasy.document") == updated
    assert "최근 저장본" in first.inner_text("#notice")

    full = {**original, "cues":[{**original["cues"][0], "id":"row-"+str(i)} for i in range(16)]}
    write(first, skill, json.dumps(full))
    assert open_editor(first) == full
    first.click("#skill-saved")
    first.locator("#library-picks button").filter(has_text="취소 전용").click()
    first.wait_for_function("vfxEasy.picker?.ready")
    assert first.is_disabled("#confirm-pick") and first.is_disabled("#expand-vfx-assembly")
    assert "16줄" in first.inner_text("#candidate-description")
    first.select_option("#picker-skill","new")
    assert first.is_enabled("#confirm-pick") and first.is_enabled("#expand-vfx-assembly")
    assert "원래 구간" in first.inner_text("#candidate-description")
    first.click("#cancel-pick")
    assert first.evaluate("vfxEasy.document") == full
    more(first, "#empty-document")
    first.click("#combat-mode")
    assert first.url.endswith("/pages/easy.html") and "효과를 추가" in first.inner_text("#notice")
    assert not errors, errors
    print("PASS delayed flight, active skill source, return, trail and conditional end labels")
