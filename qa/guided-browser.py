from playwright.sync_api import sync_playwright
import json
from pathlib import Path
out=Path('/tmp/guided-vfx-ui-qa');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:4173/pages/guided.html');page.wait_for_function('vfxGuided.stats?.colorPixels>0')
 def seek(t):
  page.locator('#scenario-seek').evaluate('(el,t)=>{el.value=t;el.dispatchEvent(new Event("input"));}',t)
  page.wait_for_function('(t)=>Math.abs(vfxGuided.state?.time-t)<.00001',arg=t)
 seek(.35);before=page.locator('#guided-canvas').screenshot();page.get_by_label('fireball-1 본체 반경 (px)',exact=True).fill('10');page.get_by_label('fireball-1 본체 반경 (px)',exact=True).press('Tab');page.wait_for_function('vfxGuided.stats && vfxGuided.document.cues[0].options.radius===10');after=page.locator('#guided-canvas').screenshot();assert before!=after
 page.get_by_label('flash add',exact=True).click();page.get_by_label('flash-1 단계 · Phase',exact=True).select_option('launch');page.get_by_label('flash-1 사건 · Trigger',exact=True).select_option('shot')
 saved=page.evaluate('vfxGuided.document');page.reload();page.wait_for_function('vfxGuided.stats?.colorPixels>0');assert page.evaluate('vfxGuided.document')==saved
 seek(1.35);page.screenshot(path=str(out/'guided-desktop-impact.png'),full_page=True);assert page.evaluate('vfxGuided.state.impacts.length')>=3
 for selector,filename in [('#document-save','document.guided.json'),('#recipe-export','compiled.skill.json'),('#handoff-export','ai.handoff.json')]:
  with page.expect_download() as download:page.locator(selector).click()
  download.value.save_as(str(out/filename))
 assert json.loads((out/'document.guided.json').read_text())==saved
 page.locator('#document-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':json.dumps({**saved,'source':'throw 1'}).encode()});page.wait_for_function('document.querySelector("#notice").textContent.includes("열지 않았습니다")');assert page.evaluate('vfxGuided.document')==saved
 page.get_by_label('flash-1 remove',exact=True).click();page.locator('#document-file').set_input_files(str(out/'document.guided.json'));page.wait_for_function('vfxGuided.document.cues.length===5');assert page.evaluate('vfxGuided.document')==saved
 seek(.2);page.locator('#scenario-play').click();page.wait_for_timeout(500);page.locator('#scenario-play').click();assert page.evaluate('vfxGuided.time')>.3
 for cue in saved['cues']:page.get_by_label(cue['id']+' remove',exact=True).click()
 page.wait_for_function('vfxGuided.stats && vfxGuided.stats.colorPixels===0');assert page.locator('#scene-error').is_hidden()
 page.locator('#document-file').set_input_files(str(out/'document.guided.json'));page.wait_for_function('vfxGuided.document.cues.length===5');seek(.35)
 page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(out/'guided-mobile.png'),full_page=True);assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 assert not errors,errors
 print('PASS Chromium: render, radius visual difference, phase/event, local reload exact restore, download/import roundtrip, invalid transactional import, playback, empty composition, mobile no horizontal overflow; artifacts '+str(out))
 b.close()
