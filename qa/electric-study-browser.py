"""Synthetic interactions only. Never count QA choices as participant scores."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    page = browser.new_page(viewport={"width": 1250, "height": 935}, accept_downloads=True)
    page.set_default_timeout(14000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    page.goto(base+"/tools/electric-study/index.html")
    page.wait_for_selector("#marks button")
    capture = lambda: page.eval_on_selector_all("canvas","els=>els.map(c=>c.toDataURL())")
    first = capture()
    assert len(set(first))==3
    for opt in ["forks", "steady", "surface"]:
        page.click('#options button[value="'+opt+'"]')
        trial = capture()
        assert trial[:2]==first[:2] and trial[2]!=first[2], opt
    page.click('#options button[value="base"]')
    page.click("#marks button[value='25']")
    weak = capture()
    page.click('#options button[value="gaps"]')
    assert capture()[:2]==weak[:2] and capture()[2]!=weak[2]
    page.click('#options button[value="base"]')
    page.click("#marks button[value='23']")
    page.click("#next")
    page.click("#prev")
    assert capture()==first
    page.click('a[href="./strike.html"]')
    page.wait_for_selector('#groups [value="all"][aria-pressed="true"]')
    assert page.input_value('#time') == "23"
    assert page.eval_on_selector_all("canvas","els=>els.length===3 && els.every(c=>c.width===240 && c.height===264)")
    page.click('#groups [value="channel"]')
    channel = capture()
    assert page.inner_text("#ink") == "2,613 px" and page.inner_text("#lit") == "9,159 px"
    page.click('#next')
    pulse = capture()
    page.click('#marks [value="25"]')
    assert page.inner_text("#ink") == "1,263 px" and "순백색 0칸" in page.inner_text("#detail")
    page.click('#next')
    assert page.input_value('#time') == "26"
    assert [x == y for x,y in zip(pulse,capture())] == [False, True, False]
    for group in ["charge", "channel", "impact", "particles", "ground", "all"]:
        page.click(f'#groups [value="{group}"]')
        assert page.input_value('#time') == "26"
        assert page.eval_on_selector_all("canvas","""els=>{
          const [full,ink,light]=els.map(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data);
          return full.every((x,i)=>i%4===3 || x===Math.min(255,ink[i]+light[i]));
        }"""), group
    page.goto(base+"/tools/electric-study/strike.html#channel-23")
    page.wait_for_selector('#groups [value="channel"][aria-pressed="true"]')
    assert capture()==channel
    page.click('#marks [value="72"]')
    assert "비어" in page.inner_text("#detail")
    page.click('#play')
    page.wait_for_function("document.querySelector('#time').value==='89'")
    page.click('#next')
    assert page.input_value('#time') == '0'
    for width in (320,390,768,1250):
        page.set_viewport_size({"width":width,"height":935})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    page.click('a[href="./index.html"]')
    page.wait_for_selector("#marks button")
    assert capture()==first
    print("PASS original strike groups, colour/light composition, direct link, timeline and layout")
    for width in (320,390,768,1250):
        page.set_viewport_size({"width":width,"height":935})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
        page.check("#actual")
        assert page.eval_on_selector_all("canvas","els=>els.every(c=>c.clientWidth===176)"), width
        page.uncheck("#actual")
    for key in ["#unlit","#mono","#bright"]:
        page.check(key)
        assert all(a!=b for a,b in zip(capture(),first))
        page.uncheck(key)
    page.check("#mono")
    for bright in [True,False]:
        page.set_checked("#bright",bright)
        assert page.eval_on_selector_all("canvas","""els=>els.every(c=>{
          const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          for(let i=0;i<data.length;i+=4)if(data[i]!==data[i+1]||data[i]!==data[i+2])return false;
          return true;
        })""")
    page.uncheck("#mono")
    page.select_option("#style","B")
    assert capture()[2]!=first[2]
    page.select_option("#style","A")
    page.select_option("#seed","73")
    assert capture()[2]!=first[2]
    page.select_option("#seed","5")
    page.click("#play")
    page.wait_for_function("document.querySelector('#time').value!='23'")
    page.click("#play")
    page.click("#marks button[value='23']")
    assert capture()==first

    def download(button,name):
        with page.expect_download(timeout=30000) as task:
            page.click(button)
        path=Path(temp,name)
        task.value.save_as(path)
        return path

    skill=download("#save","strike.guided.json")
    original=json.loads(skill.read_text(encoding="utf8"))
    assert [len(s["document"]["frames"]) for s in original["sources"]]==[23,49]
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    page.set_input_files("#document-file",skill)
    page.wait_for_function("vfxEasy.document.id==='study-strike-a'")
    page.wait_for_function("vfxEasy.stats?.colorPixels>0")
    assert page.evaluate("vfxEasy.document")==original
    archive=download("#export-package","strike.zip")
    with ZipFile(archive) as z:
        assert json.loads(z.read(next(n for n in z.namelist() if n.endswith(".guided.json"))))==original
        assert any(n.endswith(".skill.json") for n in z.namelist())
    page.click("#practice-stage")
    page.wait_for_url("**/pages/combat.html?stage=*")
    page.wait_for_selector("#cast:enabled")
    assert page.input_value("#skill")=="stage"
    page.click("#cast")
    page.wait_for_function("document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    page.wait_for_function("""() => {
      const f=document.querySelector('#field'),a=f.getContext('2d').getImageData(240,0,225,120).data;
      for(let i=0;i<a.length;i+=4)if(a[i]<120 && a[i+1]>125 && a[i+2]>235)return true;
    }""")
    page.wait_for_function("document.querySelector('#stage-events').textContent.includes('완료')")
    assert page.inner_text("#score")=="명중 1 / 사용 1"
    print("PASS comparison, guided import, export ZIP, combat pixels and single confirmed contact")

    page.set_viewport_size({"width":360,"height":860})
    page.goto(base+"/tools/material-research/blind-v1.html")
    page.wait_for_selector("#choices input")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    for i in range(8):
        assert page.inner_text("#count")==str(i+1)+" / 8"
        assert page.is_disabled("form button")
        assert "낙뢰" not in page.inner_text("body")
        page.locator("#choices label").last.click()
        page.locator("#scores label").nth(1).click()
        page.click("form button")
    assert page.locator("tbody tr").count()==8
    report=json.loads(download("#save","synthetic.json").read_text(encoding="utf8"))
    assert len(set(r["id"] for r in report["results"]))==8
    assert all(r["answer"]=="모르겠음" and r["score"]==2 for r in report["results"])
    assert not errors, errors
    print("PASS synthetic flow for blind trial, no participant data collected")
