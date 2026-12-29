"""The same ground ring goes from the layer palette to a reusable VFX and a contact cue."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server


def capture(name):
    if folder := os.getenv('PIXEL_STUDIO_UI_REPORT'):
        Path(folder).mkdir(exist_ok=True, parents=True)
        page.screenshot(path=Path(folder)/(name+'.png'))


def document():
    return page.evaluate('vfxEasy.document')


def ready():
    page.wait_for_function("()=>window.vfxEasy?.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


def export(button):
    with page.expect_download(timeout=30000) as event:
        page.click(button)
    path=Path(temp)/(button[1:]+'.zip')
    event.value.save_as(path)
    return ZipFile(path)


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as temp:
    errors=[]
    page=browser.new_page(viewport={'width':1440,'height':960},reduced_motion='reduce')
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('dialog',lambda dialog:dialog.accept())
    page.set_default_timeout(12000)
    page.goto(base+'/pages/easy.html?layers=1')
    page.click('#add-ground-ring')
    ready()
    cue=document()['cues'][0]
    assert cue['effect']=='part-ring'
    changes={'radius':118,'width':10,'aspect':32,'count':3,'ease':2.1,'glow':1.2,'opacity':.85}
    for key,value in changes.items():
        page.locator('#inspector [data-option-key="'+key+'"]').fill(str(value))
    page.fill('#inspector [aria-label="색상"]','#1fe6ff')
    page.fill('#inspector [aria-label="보이는 시간 (초)"]','0.85')
    page.press('#inspector [aria-label="보이는 시간 (초)"]','Tab')
    ready()
    edited=document()
    ring=edited['cues'][0]
    assert ring['duration']==.85 and ring['options']=={**cue['options'],**changes,'color':'#1fe6ff'}
    capture('ground-ring-edit')
    page.select_option('.material-inspector select','앞쪽 절반')
    assert document()['cues'][0]['options']['style']=='앞쪽 절반'
    page.click('#undo')
    assert document()==edited
    page.reload()
    ready()
    assert document()==edited
    page.set_viewport_size({'width':360,'height':800})
    page.click('[aria-controls="layer-browser"]')
    assert page.is_visible('#add-ground-ring')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    capture('ground-ring-mobile')
    page.set_viewport_size({'width':1440,'height':960})
    page.click('#layer-export')
    with export('#export-selected-particle') as z:
        assert 'atlas.png' in z.namelist()
        assert json.loads(z.read('effect.guided.json'))['cues']==[ring]
    page.click('#layer-save')
    page.fill('#assembly-vfx-name','삼중 파문')
    page.click('#save-assembly-vfx')
    page.wait_for_function("document.querySelector('#assembly-vfx-status').textContent.includes('보관 완료')")
    page.goto(base+'/pages/easy.html')
    page.get_by_role('button',name='맞았을 때 효과 추가').click()
    page.fill('#effect-search','삼중 파문')
    page.locator('#library-picks button').filter(has_text='삼중 파문').click()
    page.click('#confirm-pick')
    ready()
    assert document()['cues'][-1]['trigger']=='contact'
    page.click('#undo')
    page.get_by_role('button',name='맞았을 때 효과 추가').click()
    page.click('#picker-parts')
    page.click('#picker-materials')
    assert page.locator('.material-row').count()==8
    assert not page.is_checked('[data-material="beam"] .material-pick input')
    page.click('#material-toggle')
    page.select_option('[data-material="ring"] .material-shape','뒤쪽 절반')
    page.locator('#material-sets button').nth(1).click()
    assert page.input_value('[data-material="ring"] .material-shape')=='뒤쪽 절반'
    page.click('#material-apply')
    ready()
    page.select_option('.material-inspector select','전체 고리')
    page.fill('#inspector [data-option-key="count"]','2')
    ready()
    skill=document()
    assert len(skill['cues'])==2 and skill['cues'][-1]['effect']=='part-ring'
    assert skill['cues'][-1]['options']['count']==2
    with export('#export-package') as z:
        built=json.loads(z.read(skill['id']+'.skill.json'))
        assert built['assets'][-1]['project']['params']['material']==skill['cues'][-1]['options']
    page.click('#practice-stage')
    page.wait_for_url('**/pages/combat.html?stage=*')
    page.click('#cast:enabled')
    page.wait_for_function("document.querySelector('#score').textContent==='명중 1 / 사용 1'")
    page.wait_for_function("""() => {
      const f=document.querySelector('#field').getContext('2d').getImageData(220,80,250,115).data;
      let count=0;
      for(let i=0;i<f.length;i+=4)if(f[i]<125&&f[i+1]>155&&f[i+2]>215)count++;
      return count>30;
    }""")
    capture('ground-ring-impact')
    assert not errors,errors
    print('PASS ground ring creation, edit, undo, reload, mobile, sheet, VFX reuse, skill ZIP and combat')
