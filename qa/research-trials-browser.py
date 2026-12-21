"""Browser flow with disposable inputs only. Never treat these as human responses."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    page=browser.new_page(viewport={"width":980,"height":850},accept_downloads=True)
    page.set_default_timeout(12000)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    url=base+"/tools/material-research/blind.html"
    page.goto(url)
    def layout(widths, native):
        for width in widths:
            page.set_viewport_size({"width":width,"height":850})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
            assert page.eval_on_selector_all('#view canvas',
                '(cs,w)=>cs.every(c=>c.width===w&&c.clientWidth===w&&!c.getContext("2d").imageSmoothingEnabled)', native)
    def start(mode):
        page.click('[data-mode="'+mode+'"]')
        page.wait_for_selector("#view canvas")
    def save():
        with page.expect_download() as handle:
            page.click('#save')
        target=Path(temp,'synthetic.json')
        assert handle.value.suggested_filename=="material-review-v2.json"
        handle.value.save_as(target)
        return json.loads(target.read_text(encoding='utf8'))
    page.select_option('#prior','yes')
    start('all')
    assert page.is_disabled('#next')
    layout([320,390,768,1280],264)
    for i in range(25):
        assert page.inner_text("#count")==str(i+1)+" / 25"
        assert "낙뢰" not in page.inner_text("body")
        assert page.locator("#view canvas").count()==(1 if i<5 else 2)
        if i<5:
            assert not page.is_visible('#detail')
            page.locator('#choices label').last.click()
        else:
            if i==5:
                layout([320,375,403,820],176)
                page.click('#play')
                assert page.inner_text('#play')=='재생'
                page.click('#restart')
            page.check('[value="different"]')
            assert page.is_visible('#detail') and page.is_disabled("#next")
            page.fill("#note","자동 검사")
            page.check('[value="left"]')
            if i%3:
                page.check('[value="same"]' if i%3==1 else '[value="unsure"]')
                assert not page.is_visible('#detail') and page.input_value('#note')==''
        page.click('#next')
    page.wait_for_selector('#result')
    data=save()
    assert data['schema']=='pixel-studio/material-review@2'
    assert data['profile']==dict(mode='all',role='unknown',prior='yes')
    assert len(data['results'])==25
    assert data['summary']['identification']==dict(total=5,correct=0,unsure=5)
    assert len(data['summary']['comparison'])==2
    for block in data['summary']['comparison']:
        assert block['controls']==4 and block['different']==6
        assert block['keep']+block['gap']+block['tie']==block['detected']
    for r in data['results']:
        if r['answer']=='different':
            assert r['preference']=='left' and r['note']=='자동 검사'
        else:
            assert 'preference' not in r and 'note' not in r
    print("PASS native layout, blind questions, all 25 trials, controls and local result file")
    page.emulate_media(reduced_motion='reduce')
    with page.expect_navigation(wait_until='load'):
        page.click('#again')
    start('compare')
    assert page.inner_text('#count')=='1 / 20'
    assert page.inner_text('#play')=='재생'
    page.check('[value="same"]')
    assert page.is_disabled('#next')
    page.click('#play')
    page.click('#next')
    page.reload()
    start('identify')
    assert page.inner_text('#count')=='1 / 5'
    assert page.locator('#view canvas').count()==1
    assert not errors,errors
    print("PASS individual modes, new session and reduced motion")
