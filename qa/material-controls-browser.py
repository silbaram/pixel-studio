"""Exercise procedural material presets in the real layer and skill editors."""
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


controls=[('glow','rays',9),('body','satellites',4),('trail','sway',11),
          ('shards','twist',125),('smoke','turbulence',12),('ring','spacing',21),('beam','startWidth',17)]
saved={}
errors=[]
with studio_server(isolated=True) as base,chromium() as browser,TemporaryDirectory() as temp:
    page=browser.new_page(viewport={'width':1440,'height':960},reduced_motion="reduce")
    page.set_default_timeout(18000)
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("dialog",lambda d:d.accept())
    layer=base+'/pages/easy.html?layers=1'
    page.goto(layer)
    # The seven that a material set is made of, the shock wave and nothing twice.
    assert page.locator('#material-results [data-add-material]').count()==len(controls)+1
    assert page.locator('#material-results #add-ground-ring').count()==1
    for role,key,value in controls:
        name='시험 '+role
        page.click('[data-add-material="'+role+'"]')
        ready()
        initial=selected()
        assert initial['effect']=='part-'+role
        if role=='glow':
            assert initial['options']['coreDisplay']=='표시'
            assert initial['options']['raySpeed']==0
        if role=='beam':
            assert initial['options']['caps']=='양쪽'
            assert initial['options']['raySpeed']==0
        samples=[]
        for n in range(3):
            pick(n)
            ready()
            samples.append(selected()['options']['expansion' if role=='ring' else 'style'])
        assert len(set(samples))==3
        pick('base')
        assert selected()==initial
        pick(0)
        if role=='beam':
            page.select_option('#inspector [aria-label="소멸 방식"]','끝으로 수축')
            page.select_option('#inspector [aria-label="양끝 섬광"]','끝만')
            page.fill('#inspector [data-option-key="raySpeed"]','75')
            page.fill('#inspector [aria-label="외부 색상"]','#11aaff')
            page.fill('#inspector [aria-label="내부 색상"]','#e0ffee')
            options=selected()['options']
            assert (options['color'],options['coreColor'],options['ending'])==('#11aaff','#e0ffee','끝으로 수축')
            assert (options['caps'],options['raySpeed'])==('끝만',75)
            check_width('.material-controls')
            capture('beam-layer')
        else:
            page.select_option('#inspector [aria-label="소멸 방식"]','중심으로 수축')
            page.fill('#inspector [aria-label="강조 색상"]','#adfcff')
            options=selected()['options']
            assert (options['accentColor'],options['ending'])==('#adfcff','중심으로 수축')
            if role=='glow':
                page.select_option('#inspector [aria-label="코어 표시"]','숨김')
                page.fill('#inspector [data-option-key="raySpeed"]','-60')
                assert selected()['options']['coreDisplay']=='숨김'
                assert selected()['options']['raySpeed']==-60
                capture('glow-options')
            if role=='ring':
                page.select_option('#inspector [aria-label="고리 진행"]','안쪽으로')
                assert selected()['options']['expansion']=='안쪽으로'
            if role=='smoke':
                page.fill('#inspector [data-option-key="lifetime"]','20')
            check_width('.material-controls')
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
        if role=='beam':
            assert '#e0ffee' in page.inner_text('#preset-settings') and '끝으로 수축' in page.inner_text('#preset-settings')
        else:
            assert '#adfcff' in page.inner_text('#preset-settings') and '중심으로 수축' in page.inner_text('#preset-settings')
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
    check_width('#material-results')
    page.click('[data-add-material="beam"]')
    pick(2)
    ready()
    page.locator('.material-picker').scroll_into_view_if_needed()
    check_width('.material-controls')
    check_width('html')
    capture('beam-mobile')
    page.click('[aria-controls="layer-browser"]')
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
    beams=page.evaluate("vfxEasy.document.cues.filter(c=>c.effect==='part-beam').map(c=>c.options)")
    assert len(beams)==2 and beams[0]!=beams[1]
    page.click('#layer-save')
    page.fill('#assembly-vfx-name','광선 두 겹')
    page.click('#save-assembly-vfx')
    page.wait_for_function("document.querySelector('#assembly-vfx-status').textContent.includes('보관 완료')")
    page.goto(base+'/pages/easy.html')
    page.get_by_role('button',name='맞았을 때 효과 추가').click()
    page.fill('#effect-search','광선 두 겹')
    page.locator('#library-picks button').filter(has_text='광선 두 겹').click()
    page.click('#group-vfx-assembly')
    assert page.evaluate("vfxEasy.document.cues.filter(c=>c.effect==='part-beam').map(c=>c.options)")==beams
    page.click('#undo')
    for role,_,_ in controls:
        page.get_by_role('button',name='맞았을 때 효과 추가').click()
        page.click('#picker-parts')
        if page.get_attribute('#open-my-materials','aria-pressed')=='false':
            page.click('#open-my-materials')
        assert page.locator('#material-results [data-preset-name]').count()==len(controls)
        page.click('#material-results [data-preset-name="시험 '+role+'"]')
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
    page.click('#practice-stage')
    page.wait_for_url('**/pages/combat.html?stage=*')
    page.click('#cast:enabled')
    page.wait_for_function("document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    capture('beam-impact')
    page.goto(base+'/tools/material-controls/index.html#beam')
    assert page.locator('nav [data-role="beam"]').get_attribute('aria-pressed')=='true'
    for role,_,_ in controls:
        page.click('nav [data-role="'+role+'"]')
        shots=page.locator('canvas').evaluate_all('views=>views.map(view=>view.toDataURL())')
        assert len(shots)==len(set(shots))==6,role
        assert '#'+role in page.url
        capture('base-'+role+'-comparison')
        page.check('#bright')
        assert page.locator('canvas').first.evaluate('c=>c.toDataURL()')!=shots[0]
        if role=='beam':
            capture('beam-bright')
        page.uncheck('#bright')
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#time").value)>.6')
    page.fill('#time','0.25')
    assert page.inner_text('#clock')=='0.25초'
    page.set_viewport_size({'width':360,'height':800})
    check_width('html')
    assert not errors,errors
    print('PASS seven base materials, 21 presets, undo, versions, reload, mobile, VFX and skill reuse, combat, ZIP and comparison')
