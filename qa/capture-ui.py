from playwright.sync_api import sync_playwright
import json, time
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1440,'height':1100},device_scale_factor=1)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:4173/pages/advanced.html',wait_until='networkidle')
 page.wait_for_timeout(1500)
 print('errors',errors)
 print('state',page.evaluate('({ project: window.vfxStudio?.project.name, layers: window.vfxStudio?.layers.length, stats: window.vfxStudio?.currentStats })'))
 page.get_by_role('button',name='Pause preview',exact=True).click()
 page.locator('#timeline-seek').fill('0.4')
 page.wait_for_timeout(200)
 page.screenshot(path='qa/studio-desktop.png',full_page=True)
 print('overflow',page.evaluate('({w:innerWidth,s:document.documentElement.scrollWidth})'))
 page.set_viewport_size({'width':390,'height':844})
 page.wait_for_timeout(300)
 page.screenshot(path='qa/studio-mobile.png',full_page=True)
 print('mobile overflow',page.evaluate('({w:innerWidth,s:document.documentElement.scrollWidth})'))
 browser.close()
