"""Validate only synthetic answers in an isolated browser with temporary storage."""
from browser_tools import chromium, studio_server
from tempfile import TemporaryDirectory
from pathlib import Path
import json

with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as tmp:
    page=browser.new_page(viewport={"width":980,"height":930},accept_downloads=True)
    page.set_default_timeout(13000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/tools/material-research/blind.html?study=4')
    page.click('[data-mode="all"]')
    def save():
        with page.expect_download() as task:
            page.click('#save')
        assert task.value.suggested_filename=='material-review-v3.json'
        target=Path(tmp,'synthetic.json')
        task.value.save_as(target)
        return json.loads(target.read_text(encoding='utf8'))
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.eval_on_selector_all('canvas','cs=>cs.every(c=>c.width===c.clientWidth&&c.height===c.clientHeight)')
    for i in range(21):
        if i in (2,10,16):
            page.reload()
            page.wait_for_selector('#view canvas')
        assert page.inner_text('#count')==str(i+1)+' / 21'
        assert page.locator('#view canvas').count()==(1 if i<9 else 2)
        assert '기둥' not in page.inner_text('body')
        page.set_viewport_size({"width":[320,375,408,600,637,1090][i%6],"height":930})
        fits()
        if i<9:
            assert ('흑백' if i<5 else '색 복원') in page.inner_text('#condition')
            page.locator('#choices label').last.click()
        else:
            page.check('[value="different"]')
            assert page.is_disabled('#next')
            page.check('[value="tie"]')
            page.fill('#note','자동 검사')
        page.click('#next')
    page.wait_for_selector('#result')
    page.locator('#summary select').first.select_option('일부 보완')
    data=save()
    assert data['schema']=='pixel-studio/material-review@3' and data['stage']==4
    assert data['decisions']=={'fire':'일부 보완'}
    assert len(data['results'])==21
    assert [r['seed'] for r in data['results'][:9] if r['id']=='ice/ice-spikes']==[79,79]
    assert [v['unsure'] for v in data['summary']['identification'].values()]==[5,4]
    assert len(data['summary']['comparison'])==3
    for item in data['summary']['comparison'].values():
        assert item['tie']==2 and item['hold']==item['same']=='different'
    page.reload()
    page.wait_for_selector('#result')
    assert data==save()
    # Restore the first revision without relabeling its two ice answers.
    page.evaluate("""() => {
      const k='pixel-studio/research-round4@1', old=JSON.parse(sessionStorage.getItem(k));
      delete old.sourceSeeds;
      sessionStorage.setItem(k,JSON.stringify(old));
    }""")
    page.reload()
    page.wait_for_selector('#result')
    assert [r['seed'] for r in save()['results'][:9] if r['id']=='ice/ice-spikes']==[41,41]
    with page.expect_navigation(wait_until='load'):
        page.click('#again')
    page.click('[data-mode="identify"]')
    assert page.inner_text('#count')=='1 / 9'
    page.reload()
    page.click('[data-mode="compare"]')
    assert page.inner_text('#count')=='1 / 12'
    assert not errors, errors
    print('PASS 21 synthetic round 4 responses, controls, restore and download, single modes and native sizes')
