"""Exercise the read-only material report and its downloadable inventory."""
import csv
import json
import os
from pathlib import Path
from browser_tools import chromium, studio_server

out = Path(os.environ.get('PIXEL_STUDIO_UI_REPORT', 'artifacts/material-audit'))
out.mkdir(parents=True, exist_ok=True)
errors = []
with studio_server() as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1440, 'height': 960})
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.set_default_timeout(8000)
    page.goto(base + '/')
    page.click('#studio-tools summary')
    page.locator('a[href="docs/material-audit/index.html"]').click()
    page.wait_for_selector('#detail canvas')
    assert page.locator('#list button').count() == 244
    page.wait_for_function("""() => [...document.querySelectorAll('canvas')].every(c=>
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v))""")
    page.screenshot(path=out/'desktop.png')
    for title, num in [('파이어볼',8), ('얼음 창',8), ('타격 불꽃',4)]:
        page.locator('#examples').get_by_text(title, exact=True).click()
        assert page.locator('#detail .buttons').first.locator('button').count() == num
        page.locator('#detail .buttons').first.locator('button').last.click()
        page.wait_for_function("""() => [...document.querySelectorAll('canvas')].every(c=>
            c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v))""")
        n=page.inner_text('output')
        page.click('.play')
        page.wait_for_function("n=>document.querySelector('output').textContent!==n", arg=n)
        page.click('.play')
        page.locator('input[type=range]').press('Home')
        assert page.inner_text('output').startswith('1 /')
    page.fill('#search','불꽃 꼬리')
    assert page.inner_text('#detail h2') == '파이어볼'
    page.locator('#detail .helpers>div').filter(has_text='firePuff').locator('button').click()
    n=page.locator('#list button').count()
    assert n>1 and n<244
    page.click('#reset')
    page.select_option('#scope','new')
    assert page.locator('#list button').count() == 29
    for selector,name in [('#csv','list.csv'),('#json','download.json')]:
        with page.expect_download() as request:
            page.click(selector)
        request.value.save_as(out/name)
    with (out/'list.csv').open(encoding='utf-8-sig',newline='') as f:
        assert len(list(csv.reader(f)))==30
    assert len(json.loads((out/'download.json').read_text(encoding='utf-8'))['effects'])==244
    page.click('#reset')
    page.select_option('#category','moves')
    page.locator('[data-id="moves/fireball-throw"]').click()
    page.locator('#detail').get_by_text('파이어볼 ↗',exact=True).click()
    assert page.inner_text('#detail h2')=='파이어볼'
    page.fill('#search','no-such-vfx')
    assert page.locator('#csv').is_disabled()
    page.click('#reset')
    page.locator('#examples').get_by_text('얼음 창',exact=True).click()
    for w in [320,390,768,1024,1440]:
        page.set_viewport_size({'width':w,'height':870})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        if w==390:
            page.locator('#detail').scroll_into_view_if_needed()
            page.screenshot(path=out/'mobile.png')
    page.goto(base+'/docs/material-audit/index.html#fire/fireball')
    page.wait_for_function("document.querySelector('#detail h2')?.textContent==='파이어볼'")
    page.goto(base+'/docs/material-audit/index.html?scope=first')
    page.wait_for_selector('#list button')
    assert page.locator('#list button').count()==11
    page.goto(base+'/docs/material-audit/index.html?scope=new')
    page.wait_for_selector('#list button')
    assert page.locator('#list button').count()==29
    page.goto(base+'/docs/material-audit/index.html#fire/fireball')
    page.locator('.annotation a[href^="materials.html"]').click()
    page.wait_for_selector('#statuses button')
    assert page.inner_text('#detail h2')=='불꽃 꼬리'
    assert page.inner_text('#detail .badge')=='계산 공유'
    page.locator('#detail').get_by_text('연기 →',exact=True).click()
    assert page.inner_text('#detail h2')=='연기'
    page.click('[data-status="bundle"]')
    assert page.inner_text('#result')=='2건'
    assert '난수 순서' in page.inner_text('#detail')
    page.click('[data-status="emitter"]')
    assert page.inner_text('#result')=='114건'
    assert 'source-fire-fire-ring-fire' in page.inner_text('#detail .path')
    assert page.locator('#detail canvas').count()==0
    assert page.locator('#list .isolated').count()==0
    page.locator('#detail a[href^="index.html#"]').click()
    page.locator('#detail a[href^="materials.html"]').filter(has_text='확산 화염').click()
    page.wait_for_selector('#detail .badge')
    assert page.inner_text('#detail h2')=='확산 화염'
    page.click('[data-status="review"]')
    assert page.inner_text('#result')=='816건'
    page.click('#next')
    assert page.inner_text('#page').startswith('2 /')
    page.reload()
    page.wait_for_selector('#list .item')
    assert page.inner_text('#page').startswith('2 /')
    page.click('#prev')
    assert page.inner_text('#page').startswith('1 /')
    page.click('#reset')
    assert page.inner_text('#result')=='960건'
    page.check('#repeat')
    assert page.inner_text('#result')=='591건'
    page.fill('#search','no-such-material')
    assert page.locator('#csv').is_disabled()
    page.click('#reset')
    page.select_option('#role','line')
    assert page.inner_text('#result')=='107건'
    page.fill('#search','속도선')
    assert page.inner_text('#detail h2')=='속도선'
    page.locator('#detail button').filter(has_text='같은 분류').click()
    assert page.input_value('#family')=='streak'
    assert page.inner_text('#result')=='21건'
    materials=base+'/docs/material-audit/materials.html'
    page.goto(materials+'?label=별')
    page.wait_for_selector('#list .item')
    assert page.inner_text('#result')=='3건'
    assert page.locator('#detail .related').count()==2
    page.locator('[data-id="arcane/star-fall#별"]').click()
    assert '비행체' in page.inner_text('#detail .row >> nth=0')
    page.locator('[data-id="pickups/power-star#별"]').click()
    assert '아이템' in page.inner_text('#detail .row >> nth=0')
    page.click('#exact')
    assert page.inner_text('#result')=='960건'
    page.goto(materials+'?status=independent')
    page.wait_for_selector('#detail canvas')
    assert page.inner_text('#result')=='14건'
    assert page.locator('#list .isolated').count()==9
    assert page.locator('#list .isolated span').evaluate_all(
        'nodes=>new Set(nodes.map(n=>n.style.backgroundImage+n.style.backgroundPosition)).size')==9
    assert page.inner_text('#detail h2')=='잔불'
    assert '216프레임' in page.inner_text('#detail .green')
    assert '0 / 36' in page.inner_text('#detail .metrics')
    for selector,name in [('#csv','independent.csv'),('#json','materials-download.json')]:
        with page.expect_download() as request:
            page.click(selector)
        request.value.save_as(out/name)
    with (out/'independent.csv').open(encoding='utf-8-sig',newline='') as f:
        rows=list(csv.DictReader(f))
        assert len(rows)==14 and sum(int(r['독립 일치 프레임']) for r in rows)==2736
    data=json.loads((out/'materials-download.json').read_text(encoding='utf-8'))
    assert len(data['records'])==960
    page.locator('[data-id="ice/ice-lance#냉기 고리"]').click()
    page.wait_for_function("""() => [...document.querySelectorAll('canvas')].every(c=>
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v))""")
    for w in [1440,1024,768,390,320]:
        page.set_viewport_size({'width':w,'height':960})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        if w==1440:
            page.evaluate('scrollTo(0,0)')
            page.screenshot(path=out/'materials-desktop.png')
        if w==390:
            page.locator('[data-id="ice/ice-lance#냉기 고리"]').click()
            page.screenshot(path=out/'materials-mobile.png')
    n=page.inner_text('output')
    page.click('.play')
    page.wait_for_function("n=>document.querySelector('output').textContent!==n", arg=n)
    page.click('.play')
    page.locator('#detail a[href^="index.html#"]').click()
    page.wait_for_function("document.querySelector('#detail h2')?.textContent==='얼음 창'")
    assert not errors,errors
    print('PASS 244 originals, 960 materials, cross-links, isolation previews, filters, downloads, mobile')
