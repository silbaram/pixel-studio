"""PC language switch smoke test. Uses an isolated localhost port and disposable Chromium contexts."""
import re
from browser_tools import chromium, studio_server

PAGES = ("index.html", "pages/easy.html?layers=1", "pages/easy.html", "pages/shelf.html",
         "pages/skills.html", "pages/combat.html", "pages/components.html", "pages/guided.html",
         "pages/recipe.html", "pages/advanced.html", "pages/skeleton.html", "pages/particles.html",
         "pages/materials.html")


def switch(page, lang):
    button = page.locator(f".studio-language button[lang={lang}]")
    button.press("Enter")
    page.wait_for_function("lang => document.documentElement.lang === lang", arg=lang)
    assert button.get_attribute("aria-pressed") == "true"
    english = lang == "en"
    nav = page.locator(".studio-nav")
    assert nav.get_attribute("aria-label") == ("Main menu" if english else "기본 메뉴")
    assert nav.locator("a").all_inner_texts() == (
        ["Create VFX", "My VFX", "Create Skill", "My Skills", "Combat Test"] if english else
        ["VFX 제작", "내 VFX", "스킬 제작", "내 스킬", "전투 테스트"])
    assert bool(re.search("[가-힣]", page.title())) != english, (page.url, page.title())


def check_controls(page, lang):
    english = lang == "en"
    expected = "Create VFX" if english else "VFX 제작"
    assert page.locator("#editing-title").inner_text() == expected
    assert page.locator("#ai-open").get_attribute("aria-label") == ("Create with AI" if english else "AI로 만들기")
    assert page.locator("#view-timeline").get_attribute("title") == (
        "View layers as bars over time." if english else "레이어를 시간 순서의 막대로 봅니다.")
    page.click("#ai-open")
    assert page.locator("#ai-title").inner_text() == ("Create with AI" if english else "AI로 만들기")
    sample = page.locator('#ai-samples button[data-example="fireball"]')
    assert sample.inner_text() == ("Fireball draft" if english else "불덩이 초안")
    assert bool(re.search("[가-힣]", page.get_attribute("#ai-prompt", "placeholder"))) != english
    assert page.input_value("#ai-prompt") == "불꽃"
    sample.click()
    moments = page.locator("#ai-layers .ai-moment").all_inner_texts()
    assert any(("Fireball core" if english else "불덩이 본체") in label for label in moments), moments
    if english:
        assert not re.search("[가-힣]", page.locator("#ai-layers").inner_text())
    page.click("#ai-close")


def snapshot(page):
    return page.evaluate("""() => ({
        doc:vfxEasy.document, at:vfxEasy.time, playing:vfxEasy.playing, selected:vfxEasy.selectedId,
        history:vfxEasy.historyLength, undo:document.querySelector('#undo').disabled,
        redo:document.querySelector('#redo').disabled, storage:Object.entries(localStorage)
          .filter(([key])=>key.startsWith('pixel-vfx-studio.')).sort()
    })""")


def check(browser, base, width, height):
    context = browser.new_context(viewport={"width": width, "height": height})
    try:
        page = context.new_page()
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(base + "/index.html")
        assert page.locator("html").get_attribute("lang") == "ko"
        switch(page, "en")
        assert "lang=en" in page.locator("#layer-mode").get_attribute("href")
        page.reload()
        assert page.locator("#layer-mode").inner_text().strip() == "Create VFX"
        for path in PAGES:
            page.goto(base + "/" + path)
            if path.startswith("pages/easy.html"):
                page.wait_for_function("()=>window.vfxEasy?.document")
                assert page.input_value("#document-name") == ("My VFX" if "layers=1" in path else "My Fireball")
                if "layers=1" not in path:
                    assert "Loop to end every" in page.locator(".seq-clip").first.get_attribute("title")
            if path == "pages/combat.html":
                assert page.locator("#target-count option").all_text_contents() == ["1 target", "2 targets", "3 targets"]
                assert page.locator("label:has(#target-moving)").inner_text().strip() == "Move"
            if path == "pages/particles.html":
                assert page.input_value(".material-save input").endswith(" Variant")
            if path == "pages/materials.html":
                assert page.title() == "Material Bundle Editor · Pixel VFX Studio"
            if path == "pages/guided.html":
                assert page.input_value("#document-name") == "Pixel fireball · Guided assembly"
            if path == "index.html":
                page.click("#project-panel summary")
                page.wait_for_function("()=>document.querySelector('#project-panel').dataset.ready==='yes'")
                assert page.input_value("#project-name") == "My effects"
                page.click("#project-panel summary")
            page.evaluate("window.languageProbe=true")
            original_title = page.title()
            for lang in ("ko", "en") * 2:
                switch(page, lang)
                assert page.evaluate("window.languageProbe")
                if lang == "en":
                    assert page.title() == original_title
                if path == "index.html":
                    assert page.inner_text("#welcome-title") == ("Pixel VFX Studio" if lang == "en" else "픽셀 VFX 작업실")
            assert page.locator("html").get_attribute("lang") == "en", path
            assert page.locator(".studio-language button[lang=en]").is_visible(), path
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (width, path)
            assert page.locator(".studio-nav a").all_inner_texts() == [
                "Create VFX", "My VFX", "Create Skill", "My Skills", "Combat Test"], path
            assert page.locator(".studio-nav").evaluate("""nav => [...nav.querySelectorAll('a,button')].every(e=>{
                const rect=e.getBoundingClientRect();
                return rect.left>=0 && rect.right<=innerWidth+1 && e.scrollWidth<=e.clientWidth+1;
            })"""), (width, path)
        page.goto(base + "/pages/easy.html?layers=1&lang=ko&lang_test=1#timeline")
        page.wait_for_function("()=>window.vfxEasy?.document.scene?.type==='layers'")
        assert page.locator("html").get_attribute("lang") == "ko"
        switch(page, "en")
        page.click("#tab-effects")
        hit = '#finished-results [data-id="pixelfx-impacts-hit-spark"]'
        for term in ("타격 불꽃", "hit-spark", "Hit Spark"):
            page.fill("#finished-query", term)
            page.locator(hit).wait_for()
            assert page.locator(hit + " strong").inner_text() == "Hit Spark"
        page.locator(hit).click()
        page.click("#sample-add")
        page.wait_for_function("()=>vfxEasy.document.cues.length===1")
        page.fill("#document-name", "불꽃")
        page.locator("#document-name").press("Tab")
        page.locator("#seek").evaluate("""s => {s.value=0.1; s.dispatchEvent(new Event('input'));}""")
        page.wait_for_function("()=>!vfxEasy.playing&&vfxEasy.settled")
        page.evaluate("window.languageProbe=true")
        before = snapshot(page)
        assert before["doc"]["name"] == "불꽃" and before["history"] and before["at"] > 0
        for lang in ("ko", "en") * 3:
            switch(page, lang)
            assert page.evaluate("window.languageProbe") and snapshot(page) == before
            assert "lang_test=1" in page.url and "layers=1" in page.url and page.url.endswith("#timeline")
        page.click("#undo")
        assert snapshot(page)["doc"] != before["doc"]
        page.click("#redo")
        assert snapshot(page)["doc"] == before["doc"]
        # Undo/redo can reposition the playhead. Compare the modal round trips
        # against the actual post-redo state, including the new cursor.
        page.wait_for_function("()=>!vfxEasy.playing&&vfxEasy.settled")
        restored = snapshot(page)
        page.click("#ai-open")
        page.fill("#ai-prompt", "불꽃")
        page.click("#ai-close")
        for lang in ("ko", "en") * 2:
            switch(page, lang)
            check_controls(page, lang)
            assert snapshot(page) == restored
        page.click("#tab-materials")
        page.fill("#material-query", "kit-ice-shard")
        page.click('#material-results [data-id="kit-ice-shard"]')
        shape = page.locator("#sample-shapes .shape-pick").first
        assert shape.get_attribute("aria-label").startswith("Shape: ")
        page.click("#sample-add")
        page.wait_for_function("()=>vfxEasy.document.cues.length===2")
        assert "“Ice fragments” added" in page.inner_text("#notice")
        assert page.evaluate("""() => {
            const center = id => {
                const r = document.getElementById(id).getBoundingClientRect();
                return r.top + r.height / 2;
            };
            return Math.abs(center('view-timeline') - center('track-zoom')) < 5;
        }""")
        page.goto(base + "/pages/advanced.html?lesson=ice&lang=en")
        page.wait_for_selector(".timeline-layer .clip-handle-start", state="attached")
        for lang in ("ko", "en"):
            switch(page, lang)
            for selector, prefix, suffix in (
                (".timeline-layer", "Layer: ", " 레이어"),
                (".clip-handle-start", "Adjust start of ", " 시작점 조절"),
                (".clip-handle-end", "Adjust end of ", " 끝점 조절"),
            ):
                labels = page.locator(selector).evaluate_all("els => els.map(el=>el.getAttribute('aria-label'))")
                assert labels and all(label.startswith(prefix) if lang == "en" else label.endswith(suffix)
                                      for label in labels), (lang, selector, labels)
        assert not errors, errors
        print(f"PASS {width}×{height}, {len(PAGES)} routes, language, names, search, pause and undo")
    finally:
        context.close()


if __name__ == "__main__":
    with studio_server(isolated=True) as base, chromium() as browser:
        for size in ((1280, 720), (1920, 1080)):
            check(browser, base, *size)
