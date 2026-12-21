"""Synthetic 5-4 sessions on a disposable server and browser profile."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as tmp:
    page = browser.new_page(viewport={"width": 1100, "height": 860}, accept_downloads=True)
    page.set_default_timeout(9000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    root = base + "/tools/material-research/"
    page.goto(root + "index.html")
    page.click('a[href="./combinations/blind.html?mode=review"]')
    page.wait_for_selector("#start")
    assert page.inner_text("#badge") == "제작자 점검"

    def pick(field, value):
        page.check(f'input[name="{field}"][value="{value}"]')

    def advance():
        page.click("#next")

    def layout(width):
        page.set_viewport_size({"width": width, "height": 850})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.eval_on_selector_all("#screen canvas", "cs=>cs.every(c=>c.clientWidth===176&&c.clientHeight===144)")

    def save(tag):
        with page.expect_download() as pending:
            page.click("#save")
        file = pending.value
        assert file.suggested_filename == f"material-review-v6-{tag}.json"
        dest = Path(tmp) / file.suggested_filename
        file.save_as(dest)
        return json.loads(dest.read_text(encoding="utf8"))

    for review in [True, False]:
        if not review:
            page.goto(root + "combinations/blind.html")
            page.select_option("#role", "external")
            page.select_option("#prior", "no")
            assert page.input_value("#slot") == "1"
        page.click("#start")
        for n in range(12):
            page.wait_for_selector("#screen canvas")
            assert page.inner_text("#progress") == f"{n+1} / 12"
            assert page.locator("#screen canvas").count() == 1
            assert page.locator("#answers input").count() == 5
            assert not page.is_visible("#extra")
            assert not page.is_visible("#scrub")
            assert page.is_disabled("#next")
            if n == 1 and review:
                page.reload()
                page.wait_for_selector("#screen canvas")
                assert page.inner_text("#progress") == "2 / 12"
                for width in [320, 375, 760, 1100]:
                    layout(width)
            if n == 0:
                page.wait_for_function("""()=>{const c=document.querySelector('#screen canvas');
                    const d=c.getContext('2d').getImageData(0,0,176,144).data;
                    let visible=false;
                    for(let i=0;i<d.length;i+=4){
                      if(d[i]!==d[i+1]||d[i]!==d[i+2])throw Error('Color before first answers');
                      visible ||= d[i]!==22;
                    }
                    return visible;}""")
            pick("answer", "unsure")
            advance()
        for n in range(7 if review else 6):
            page.wait_for_selector("#screen canvas:nth-of-type(1)")
            assert page.locator("#screen canvas").count() == 2
            assert not page.is_visible("#extra")
            if review:
                pick("answer", "different")
                assert page.is_disabled("#next")
                pick("natural", "left")
                if page.locator('[name="direction"]').count():
                    pick("direction", "right")
                else:
                    pick("position", "tie")
                    pick("timing", "unsure")
                page.fill("#note", "합성 검사")
                if n == 0:
                    for width in [320, 440, 640, 1280]:
                        layout(width)
                    pick("answer", "same")
                    assert not page.is_visible("#details")
                    pick("answer", "different")
                    assert page.is_disabled("#next")
                    assert page.input_value("#note") == ""
                    for field in ["natural", "position", "timing", "direction"]:
                        if page.locator(f'[name="{field}"]').count():
                            pick(field, "tie")
            else:
                pick("answer", "same")
            advance()
        page.wait_for_selector("#save")
        if review:
            page.click("#extra summary")
            page.wait_for_selector("#replay canvas")
            page.select_option("#mode", "mono")
            page.wait_for_selector("#replay canvas")
            page.click("#play")
            page.locator("#scrub").fill("4")
            pick("reanswer", "ice")
            page.click("#record")
            page.reload()
            data = save("review")
            assert data["participant"] is None and data["cohort"] == "review"
            assert len(data["trials"]) == 19 and data["trials"][-1]["kind"] == "followup"
            assert data["trials"][1]["response"]["resumes"] == 1
            assert data["replays"][-1]["observations"][0]["still"] == 4
            assert data["replays"][-1]["image"] == data["trials"][0]["clips"][0]["image"]
        else:
            data = save("p1")
            assert len(data["trials"]) == 18 and data["participant"] == 1
            page.click("#again")
            page.select_option("#role", "external")
            page.select_option("#prior", "no")
            assert page.input_value("#slot") == "2"
        assert data["summary"]["pairStatus"] == "hold"
        assert all(not t["ratings"] for t in data["summary"]["comparisons"])
        assert len(data["summary"]["first"]) == 12
        assert all(t["answer"] == "unsure" for t in data["summary"]["first"])
    page.goto(root + 'blind.html?study=5&mode=review')
    page.wait_for_url('**/combinations/blind.html?mode=review')
    page.wait_for_selector("#finish")
    summary = subprocess.check_output(["node", "tools/material-research/combinations/collect.mjs",
                                       *map(str, Path(tmp).glob("*.json"))])
    counted = json.loads(summary)
    assert counted["participants"] == [1] and counted["held"] == [1]
    assert counted["excluded"] == {"review": 1, "exposed": 0}
    assert not errors, errors
    print("PASS 5-4 review and participant, 12 blind clips, controls, conditional follow-up, observations, recovery, JSON and mobile layouts")
