"""Exercise the five procedural materials in the real layer and skill editors."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json
import os
from browser_tools import chromium, studio_server


def capture(tag):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True,exist_ok=True)
        page.screenshot(path=Path(folder)/(tag+".png"))


def selected():
    return page.evaluate("vfxEasy.document.cues.find(c=>c.id===vfxEasy.selectedId)")


def ready():
    page.wait_for_function("vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


def check_width(selector):
    overflow=page.locator(selector).evaluate("""root=>[root,...root.querySelectorAll('*')].filter(
        e=>e.getBoundingClientRect().right>root.getBoundingClientRect().right+1
    ).map(e=>[e.className||e.tagName,e.clientWidth,e.scrollWidth])""")
    assert page.locator(selector).evaluate("e=>e.scrollWidth<=e.clientWidth+1"),(selector,overflow)


def pick(n):
    page.click('[data-material-preset="'+str(n)+'"]')


def export(button):
    with page.expect_download(timeout=60000) as info:
        page.click(button)
    path=Path(temp)/info.value.suggested_filename
    info.value.save_as(path)
    return ZipFile(path)


controls=[('glow','fade',75),('body','pulseSpeed',2.3),('trail','bend',-28),
          ('shards','direction',125),('smoke','lifetime',20)]
saved={}
errors=[]
with studio_server(isolated=True) as base,chromium() as browser,TemporaryDirectory() as temp:
    page=browser.new_page(viewport={'width':1440,'height':960},reduced_motion="reduce")
    page.set_default_timeout(18000)
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("dialog",lambda d:d.accept())
    layer=base+'/pages/easy.html?layers=1'
    page.goto(layer)
    assert page.locator('#base-materials button').count()==5
    for role,key,value in controls:
        name='시험 '+role
        page.click('[data-add-material="'+role+'"]')
        ready()
        initial=selected()
        assert initial['effect']=='part-'+role
        samples=[]
        for n in range(3):
            pick(n)
            ready()
            samples.append(selected()['options']['style'])
        assert len(set(samples))==3
        pick('base')
        assert selected()==initial
        pick(0)
        page.fill('#inspector [data-option-key="'+key+'"]',str(value))
        ready()
        edited=selected()
        assert edited['options'][key]==value
        pick(1)
        page.click('#undo')
        assert selected()==edited
        thumbnail=page.locator('#inspector .selected-title .material-thumb')
        before_save=thumbnail.evaluate('canvas=>canvas.toDataURL()')
        page.click('#save-my-material')
        assert page.is_hidden('#preset-save-mode')
        page.fill('#preset-name',name)
        page.click('#preset-submit')
        assert page.is_hidden('#preset-dialog')
        pick(1)
        page.click('#save-my-material')
        page.select_option('#preset-mode','version')
        assert page.locator('#preset-item option').count()==1 and page.input_value('#preset-item')==name
        page.click('#preset-submit')
        page.click('#load-my-material')
        assert page.input_value('#preset-version')=='2'
        page.select_option('#preset-version','1')
        page.click('#preset-restore')
        assert page.input_value('#preset-version')=='3'
        page.click('#preset-submit')
        ready()
        saved[role]=selected()
        assert thumbnail.evaluate('canvas=>canvas.toDataURL()')==before_save,role
        for field in edited['options']:
            assert saved[role]['options'][field]==edited['options'][field]
        if role in ('trail','shards','smoke'):
            assert saved[role]['options']['patternSeed']==page.evaluate('vfxEasy.document.seed')
        if role=='shards':
            capture('controls-editor')
        page.reload()
        page.wait_for_selector('.material-picker')
        assert page.evaluate('vfxEasy.document.cues.at(-1)')==saved[role]
    page.set_viewport_size({'width':360,'height':800})
    page.click('[aria-controls="layer-browser"]')
    check_width('html')
    check_width('#base-materials')
    page.click('[data-add-material="smoke"]')
    page.locator('.material-picker').scroll_into_view_if_needed()
    capture('controls-mobile')
    check_width('.material-controls')
    check_width('html')
    page.click('#load-my-material')
    check_width('#preset-dialog')
    page.click('#preset-submit')
    ready()
    page.set_viewport_size({'width':1440,'height':960})
    page.click('#layer-export')
    with export('#export-selected-particle') as archive:
        assert 'atlas.png' in archive.namelist()
        assert json.loads(archive.read('effect.guided.json'))['cues'][0]['options']==saved['smoke']['options']
    page.goto(base+'/pages/easy.html')
    for role,_,_ in controls:
        page.get_by_role('button',name='맞았을 때 효과 추가').click()
        page.click('#picker-my-materials')
        assert page.locator('#preset-item option').count()==5
        page.select_option('#preset-item','시험 '+role)
        assert page.input_value('#preset-version')=='3'
        if role=='shards':
            capture('controls-shelf')
        page.click('#preset-submit')
        ready()
        assert selected()['options']==saved[role]['options'] and selected()['trigger']=='contact'
    skill=page.evaluate("vfxEasy.document")
    with export('#export-package') as archive:
        recipe=json.loads(archive.read(skill['id']+'.skill.json'))
        for asset,cue in zip(recipe['assets'][1:],skill['cues'][1:],strict=True):
            assert asset['project']['params']['material']==cue['options']
    page.goto(base+'/tools/material-controls/index.html')
    for role,_,_ in controls:
        page.click('nav [data-role="'+role+'"]')
        shots=page.locator('canvas').evaluate_all('views=>views.map(view=>view.toDataURL())')
        assert len(set(shots))==6,role
        if role=='shards':
            capture('controls-comparison')
        page.check('#bright')
        assert page.locator('canvas').first.evaluate('c=>c.toDataURL()')!=shots[0]
        page.uncheck('#bright')
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#time").value)>.6')
    page.fill('#time','0.25')
    assert page.inner_text('#clock')=='0.25초'
    page.set_viewport_size({'width':360,'height':800})
    check_width('html')
    assert not errors,errors
    print('PASS five base materials, 15 presets, changes, undo, filtered versions, reload, mobile, skill reuse, ZIP and comparison')
