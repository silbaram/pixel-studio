"""Convert only verified source parts and recover their exact identity after reopening."""
import json
import os
from pathlib import Path
from zipfile import ZipFile
from browser_tools import chromium, studio_server


def document():
    return page.evaluate('vfxEasy.document')


def selected():
    return page.evaluate('vfxEasy.document.cues.find(c=>c.id===vfxEasy.selectedId)')


def add(part):
    page.click('#tab-catalog')
    page.fill('#material-query',part)
    page.click('#material-results [data-id="'+part+'"]')
    page.click('#sample-add')
    page.wait_for_function('vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)')


def capture(name):
    if folder:=os.getenv('PIXEL_STUDIO_UI_REPORT'):
        Path(folder).mkdir(exist_ok=True,parents=True)
        page.screenshot(path=Path(folder)/(name+'.png'))


def width():
    for selector in ['html','#inspector','.conversion-panel']:
        assert page.locator(selector).evaluate('e=>e.scrollWidth<=e.clientWidth+1'),selector


with studio_server(isolated=True) as base,chromium() as browser:
    errors=[]
    page=browser.new_page(viewport={'width':1440,'height':960},reduced_motion='reduce')
    page.set_default_timeout(15000)
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(base+'/pages/easy.html?layers=1')
    add('explosions/big-explosion#wave')
    assert selected()['effect']=='extracted-big-explosion-wave'
    first=document()
    page.select_option('#inspector .variant-control select','ice/frost-nova#ring')
    assert page.is_disabled('#convert-part')
    page.click('#part-native-length')
    assert selected()['duration']==23/30 and page.is_enabled('#convert-part')
    page.click('#undo')
    page.click('#undo')
    assert document()==first
    page.fill('#inspector [data-option-key="speed"]','1.25')
    assert page.is_disabled('#convert-part') and '속도' in page.inner_text('.conversion-panel')
    page.click('#undo')
    assert document()==first
    capture('conversion-before')
    page.click('#convert-part')
    assert selected()['options']['profile']=='blast-v1'
    page.click('#undo')
    assert document()==first
    page.click('#convert-part')
    page.fill('#inspector [data-option-key="count"]','3')
    converted=document()
    page.reload()
    page.wait_for_selector('#restore-part')
    assert document()==converted
    capture('conversion-after')
    page.once('dialog',lambda dialogue:dialogue.dismiss())
    page.click('#restore-part')
    assert document()==converted
    page.set_viewport_size({'width':360,'height':800})
    width()
    page.once('dialog',lambda dialogue:dialogue.accept())
    page.click('#restore-part')
    assert document()==first
    width()
    page.set_viewport_size({'width':1440,'height':960})
    for key,profile in [('ice/frost-nova#ring','frost-v1'),('impacts/ground-slam#ring','slam-v1')]:
        add(key)
        before=document()
        page.click('#convert-part')
        assert selected()['originalPart']==key and selected()['options']['profile']==profile
        page.once('dialog',lambda dialogue:dialogue.accept())
        page.click('#restore-part')
        assert document()==before
    add('shadow/dark-explosion#floor-ring')
    assert page.locator('#convert-part').count()==0 and '가림' in page.inner_text('.conversion-panel')
    page.click('#undo')
    page.locator('#track-table .seq-name').first.click()
    page.click('#convert-part')
    layer=selected()
    page.click('#layer-export')
    with page.expect_download(timeout=45000) as file:
        page.click('#export-selected-particle')
    with ZipFile(file.value.path()) as archive:
        assert json.loads(archive.read('effect.guided.json'))['cues']==[layer]
    previous=document()
    report=base+'/tools/material-conversion/index.html'
    page.goto(report)
    page.wait_for_selector('article')
    assert page.locator('article').count()==3
    with page.expect_download() as report_csv:
        page.click('header a[download]')
    published = Path(__file__).resolve().parents[1] / 'docs/archive/quality/CONVERSION.csv'
    assert report_csv.value.path().read_bytes() == published.read_bytes()
    capture('conversion-report')
    page.locator('nav button').last.click()
    assert '1,890' in page.inner_text('output')
    page.click('#next')
    assert page.inner_text('#page').startswith('2 /')
    # The source name should still find all eleven parts, including the ring.
    for query,count in [('서리 파동',11),('서리 폭발',1),('frost-v1',1),('ice/frost-nova#ring',1)]:
        page.fill('input',query)
        assert page.locator('article').count()==count,query
        ring=page.locator('article').filter(has_text='ice/frost-nova#ring')
        assert '비교 프리셋 · 서리 폭발' in ring.inner_text(),query
    page.get_by_text('비교 재생',exact=True).click()
    page.wait_for_function("document.querySelector('#profile')?.textContent.includes('서리 폭발')")
    page.goto(report)
    page.set_viewport_size({'width':360,'height':800})
    page.wait_for_selector('article')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('article').nth(1).get_by_text('제작에서 보기 ↗').click()
    page.wait_for_selector('#material-results [data-id="ice/frost-nova#ring"]')
    assert document()==previous
    assert not errors,errors
    print('PASS conversion, blocked edits, undo, reload, cancel, restore, mobile, source mask and exported identity')
