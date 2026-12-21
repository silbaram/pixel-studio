"""Review every round of ice studies and the other materials on an isolated origin."""
import json
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1280, 'height': 940})
    page.set_default_timeout(7500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    url = base + '/docs/design-system/materials.html'
    page.goto(url + '?axis=whole#ice')
    page.wait_for_selector('#tabs [aria-current=page]')
    assert page.input_value('#seed') == '53'
    assert page.get_attribute('#frame', 'max') == '35'
    page.wait_for_function('Number(document.querySelector("#frame").value) > 0')
    page.click('#mark')
    assert page.input_value('#frame') == '9'
    assert 'frame=9' in page.url and 'axis=whole' in page.url

    def snapshot(side):
        return page.locator('#' + side).evaluate('c => c.toDataURL()')

    def save(memo, choice='오른쪽'):
        for key, answer in [('noticed', '보임'), ('ice', choice), ('natural', '비슷함')]:
            page.select_option('[name=' + key + ']', answer)
        page.fill('[name=memo]', memo)
        page.click('#rating button')
        assert '저장했습니다' in page.inner_text('#saved')

    original, new = snapshot('left'), snapshot('right')
    assert original != new
    save('control')
    page.click('[data-axis=reflection]')
    assert snapshot('right') == new and snapshot('left') != original
    assert page.input_value('[name=ice]') == ''
    page.fill('[name=memo]', 'draft')
    page.click('#zoom')
    assert page.is_hidden('#rating')
    page.click('#zoom')
    page.select_option('#speed', '0.25')
    assert page.is_hidden('#rating')
    page.select_option('#speed', '1')
    assert page.input_value('[name=memo]') == 'draft'
    page.click('#tabs [href$="#fire"]')
    assert page.is_hidden('#observations') and page.is_hidden('#experiments')
    page.go_back()
    page.wait_for_selector('#rating:visible')
    assert page.input_value('[name=memo]') == 'draft'
    page.click('[data-axis=faces]')
    page.select_option('#mode', 'mono')
    assert snapshot('left') != snapshot('right')
    assert page.input_value('[name=memo]') == ''
    page.fill('#seed', '4294967296')
    page.click('#seeds button')
    assert page.locator('#seed').evaluate('e=>!e.validity.valid')
    page.fill('#seed', '79')
    page.press('#seed', 'Enter')
    assert 'seed=79' in page.url and 'mode=mono' in page.url
    save('faces')
    page.reload()
    page.wait_for_selector('#rating:visible')
    assert page.input_value('[name=memo]') == 'faces'
    assert page.input_value('#frame') == '9'
    assert page.input_value('#seed') == '79'
    assert page.get_attribute('[data-axis=faces]', 'aria-pressed') == 'true'
    page.select_option('#mode', 'color')
    assert not page.input_value('[name=memo]')
    page.select_option('#mode', 'mono')
    page.fill('#seed', '53')
    page.press('#seed', 'Enter')
    assert not page.input_value('[name=memo]')
    page.goto(url + '?axis=whole&frame=35#ice')
    page.wait_for_selector('#rating:visible')
    assert page.input_value('[name=memo]') == 'control'
    page.click('#next')
    assert page.input_value('#frame') == '0'
    page.click('#prev')
    assert page.input_value('#frame') == '35'
    with page.expect_download() as download:
        page.click('#download')
    result = json.loads(download.value.path().read_text(encoding='utf-8'))
    assert result['study'] == 'ice-orb-v1' and len(result['records']) == 2
    assert {(r['axis'], r['seed'], r['mode'], r['answers']['memo']) for r in result['records']} == {
        ('whole', 53, 'color', 'control'), ('faces', 79, 'mono', 'faces')}
    page.select_option('#round', '2')
    assert 'axis=trio' in page.url and page.is_visible('#middle')
    page.click('[data-frame="15"]')
    assert len({snapshot(i) for i in ['left', 'middle', 'right']}) == 3
    assert page.input_value('[name=memo]') == ''
    save('three versions', '2차')
    page.select_option('#backdrop', 'light')
    assert not page.input_value('[name=memo]')
    assert page.locator('#right').evaluate('c=>Array.from(c.getContext("2d").getImageData(0,0,1,1).data)') == [236,229,220,255]
    save('light', '1차')
    page.reload()
    page.wait_for_selector('#middle:visible')
    assert page.input_value('[name=ice]') == '1차'
    assert page.input_value('#backdrop') == 'light'
    assert page.input_value('#frame') == '15'
    page.select_option('#backdrop', 'dark')
    assert page.input_value('[name=ice]') == '2차'
    page.click('[data-frame="31"]')
    page.click('[data-axis=glint]')
    assert page.input_value('#frame') == '15'
    page.click('[data-axis=planes]')
    assert page.is_hidden('#timeline') and page.is_hidden('#playback')
    assert page.is_hidden('#middle') and snapshot('left') != snapshot('right')
    page.click('[data-axis=sweep]')
    assert page.input_value('#frame') == '9'
    page.click('[data-frame="9"]')
    assert snapshot('left') != snapshot('right')
    page.click('[data-frame="15"]')
    assert snapshot('left') == snapshot('right')
    plain = snapshot('right')
    page.click('[data-axis=glint]')
    assert snapshot('left') == plain and snapshot('right') != plain
    page.click('[data-frame="17"]')
    assert snapshot('left') != snapshot('right')
    page.click('#next')
    assert snapshot('left') == snapshot('right')
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#frame").value) < 18')
    page.click('[data-axis=planes]')
    page.click('[data-axis=trio]')
    assert page.inner_text('#play') == '일시정지'
    page.click('[data-frame="31"]')
    page.select_option('#round', '1')
    assert page.input_value('[name=memo]') == 'control'
    assert page.is_hidden('#backdrop')
    page.select_option('#round', '2')
    with page.expect_download() as download:
        page.click('#download')
    result = json.loads(download.value.path().read_text(encoding='utf-8'))
    assert result['study'] == 'ice-orb-v2' and len(result['records']) == 2
    assert {(r['middle'], r['background'], r['answers']['ice']) for r in result['records']} == {
        ('1차', 'light', '1차'), ('1차', 'dark', '2차')}
    page.select_option('#round', '3')
    assert 'axis=trio3' in page.url and page.is_visible('#middle')
    page.click('[data-frame="15"]')
    assert len({snapshot(i) for i in ['left', 'middle', 'right']}) == 3
    assert page.input_value('[name=memo]') == ''
    save('third round', '3차')
    page.select_option('#backdrop', 'light')
    assert not page.input_value('[name=memo]')
    save('third light', '3차')
    page.reload()
    page.wait_for_selector('#middle:visible')
    assert page.input_value('#round') == '3'
    assert page.input_value('[name=ice]') == '3차'
    assert page.input_value('#backdrop') == 'light'
    page.select_option('#backdrop', 'dark')
    assert page.input_value('[name=ice]') == '3차'
    page.click('[data-axis=planes3]')
    assert page.is_hidden('#timeline') and snapshot('left') != snapshot('right')
    page.click('[data-axis=sweep3]')
    page.click('[data-frame="9"]')
    assert snapshot('left') != snapshot('right')
    page.click('[data-frame="15"]')
    assert snapshot('left') == snapshot('right')
    plain3 = snapshot('right')
    page.click('[data-axis=glint3]')
    assert snapshot('left') == plain3 and snapshot('right') != plain3
    page.click('[data-frame="17"]')
    assert snapshot('left') != snapshot('right')
    page.click('#next')
    assert snapshot('left') == snapshot('right')
    with page.expect_download() as download:
        page.click('#download')
    result3 = json.loads(download.value.path().read_text(encoding='utf-8'))
    assert result3['study'] == 'ice-orb-v3' and len(result3['records']) == 2
    assert {(r['middle'], r['background'], r['answers']['ice']) for r in result3['records']} == {
        ('2차', 'light', '3차'), ('2차', 'dark', '3차')}
    page.select_option('#round', '4')
    assert 'axis=trio4' in page.url and page.is_visible('#middle')
    assert page.inner_text('#leftLabel') == '2차' and page.inner_text('#rightLabel') == '4차'
    page.click('[data-frame="15"]')
    assert len({snapshot(i) for i in ['left', 'middle', 'right']}) == 3
    save('fourth round', '4차')
    page.click('[data-axis=sweep4]')
    page.click('[data-frame="9"]')
    assert snapshot('left') != snapshot('right')
    page.click('[data-frame="15"]')
    assert snapshot('left') == snapshot('right')
    plain4 = snapshot('right')
    page.click('[data-axis=glint4]')
    assert snapshot('left') == plain4 and snapshot('right') != plain4
    page.click('[data-frame="17"]')
    page.click('#next')
    assert snapshot('left') == snapshot('right')
    with page.expect_download() as download:
        page.click('#download')
    result4 = json.loads(download.value.path().read_text(encoding='utf-8'))
    assert result4['study'] == 'ice-orb-v4' and len(result4['records']) == 1
    assert result4['records'][0]['right'] == '4차' and result4['records'][0]['answers']['ice'] == '4차'
    page.goto(url + '#ice')
    page.wait_for_selector('#middle:visible')
    assert page.input_value('#round') == '4' and 'axis=trio4' in page.url
    for name, mark in [('smoke', 16), ('fire', 12), ('lightning', 23), ('ice', 15)]:
        page.click('#tabs [href$="#' + name + '"]')
        page.click('[data-frame="15"]' if name == 'ice' else '#mark')
        assert page.input_value('#frame') == str(mark)
        assert snapshot('left') != snapshot('right')
        assert page.is_visible('#rating') == (name == 'ice')
        for width in (320, 390, 620, 840, 1280):
            page.set_viewport_size({'width': width, 'height': 800})
            page.wait_for_function('''() => [...document.querySelectorAll("figure:not([hidden]) canvas")].every(
                c => c.width === c.parentElement.clientWidth)''')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (name, width)
            if page.is_visible('#zoom'):
                page.click('#zoom')
                assert page.is_hidden('#rating')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.click('#zoom')
    page.click('#tabs [href$="#fire"]')
    page.click('#mark')
    fire_orbs = (snapshot('left'), snapshot('right'))
    page.click('[data-fire=trail]')
    assert page.is_visible('#trailTools') and page.is_hidden('#withOrb')
    assert page.input_value('#fireOrb') == 'flow' and 'route=normal' in page.url
    assert page.input_value('#frame') == '17' and snapshot('left') != snapshot('right')
    page.click('[data-frame="0"]')
    assert snapshot('left') == snapshot('right')
    flow = snapshot('right')
    page.select_option('#fireOrb', 'original')
    assert snapshot('left') == snapshot('right') != flow
    page.click('[data-route=bend]')
    page.click('[data-frame="29"]')
    assert page.get_attribute('#frame', 'max') == '41'
    page.select_option('#backdrop', 'light')
    page.select_option('#mode', 'ink')
    page.fill('#seed', '79')
    page.click('#seeds button')
    assert 'orb=original' in page.url and 'route=bend' in page.url and 'frame=29' in page.url
    turn = (snapshot('left'), snapshot('right'))
    page.reload()
    page.wait_for_selector('#fireOrb:visible')
    assert page.input_value('#fireOrb') == 'original' and page.input_value('#seed') == '79'
    assert turn == (snapshot('left'), snapshot('right'))
    page.select_option('#fireOrb', '0')
    assert 'orb=0' in page.url and snapshot('right') != turn[1]
    for width in (320, 390, 620, 810, 1280):
        page.set_viewport_size({'width': width, 'height': 840})
        page.wait_for_function('() => document.querySelector("#left").width === document.querySelector("#left").parentElement.clientWidth')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        page.click('#zoom')
        assert '확대 중' in page.inner_text('#note')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        page.click('#zoom')
    page.click('[data-route=solo]')
    page.click('[data-frame="35"]')
    page.click('#next')
    assert page.input_value('#frame') == '0' and snapshot('left') != snapshot('right')
    page.click('[data-fire=orb]')
    assert page.is_hidden('#trailTools') and 'orb=' not in page.url and 'axis=' not in page.url
    page.select_option('#mode', 'color')
    page.fill('#seed', '53')
    page.click('#seeds button')
    assert fire_orbs == (snapshot('left'), snapshot('right'))
    page.goto(url + '?axis=trail&route=normal&orb=flow&seed=53#fire')
    page.wait_for_function('Number(document.querySelector("#frame").value) > 0')
    page.click('#tabs [href$="#lightning"]')
    page.click('#mark')
    original_strike = snapshot('left')
    page.click('[data-axis=orb]')
    assert page.input_value('#frame') == '2' and page.get_attribute('#frame', 'max') == '35'
    assert page.is_hidden('#observations') and page.is_visible('#backdrop')
    assert 'axis=orb' in page.url and snapshot('left') != snapshot('right')
    page.click('[data-axis=restrike]')
    assert page.input_value('#frame') == '5'
    full = snapshot('right')
    assert snapshot('left') != full
    page.click('#prev')
    assert snapshot('left') == snapshot('right')
    page.click('[data-axis=branches]')
    assert page.input_value('#frame') == '2'
    page.click('[data-frame="5"]')
    assert snapshot('right') == full and snapshot('left') != full
    page.select_option('#backdrop', 'light')
    page.select_option('#mode', 'mono')
    page.fill('#seed', '79')
    page.click('#seeds button')
    assert 'axis=branches' in page.url and 'bg=light' in page.url
    changed = snapshot('right')
    page.reload()
    page.wait_for_selector('#electricModes [aria-pressed=true]')
    assert page.input_value('#seed') == '79' and snapshot('right') == changed
    assert page.input_value('#mode') == 'mono' and page.input_value('#backdrop') == 'light'
    page.click('[data-axis=strike]')
    assert page.get_attribute('#frame', 'max') == '89' and page.input_value('#frame') == '23'
    assert page.is_hidden('#backdrop') and 'axis=' not in page.url
    page.goto(url + '?axis=orb&seed=5#lightning')
    page.wait_for_function('Number(document.querySelector("#frame").value) > 1')
    page.click('[data-axis=strike]')
    page.click('#mark')
    assert snapshot('left') == original_strike
    page.click('[data-axis=orb]')
    for width in (320, 390, 620, 840, 1280):
        page.set_viewport_size({'width': width, 'height': 800})
        page.wait_for_function('() => document.querySelector("#left").width === document.querySelector("#left").parentElement.clientWidth')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        if page.is_visible('#zoom'):
            page.click('#zoom')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
            page.click('#zoom')
    page.click('[data-axis=trail]')
    assert page.is_visible('#trailTools') and page.is_hidden('#observations')
    assert 'route=solo' in page.url and not page.is_checked('#withOrb')
    page.click('[data-frame="5"]')
    assert snapshot('left') != snapshot('right')
    page.click('[data-route=normal]')
    page.click('[data-frame="0"]')
    empty = snapshot('right')
    assert empty == snapshot('left')
    page.check('#withOrb')
    assert snapshot('left') == snapshot('right') != empty
    page.click('[data-frame="17"]')
    assert snapshot('left') != snapshot('right')
    page.click('[data-route=bend]')
    assert page.get_attribute('#frame', 'max') == '41'
    page.click('[data-frame="29"]')
    page.select_option('#mode', 'ink')
    page.select_option('#backdrop', 'light')
    page.fill('#seed', '17')
    page.click('#seeds button')
    assert 'route=bend' in page.url and 'orb=1' in page.url and 'frame=29' in page.url
    bend = snapshot('right')
    page.reload()
    page.wait_for_selector('#trailTools:visible')
    assert page.is_checked('#withOrb') and snapshot('right') == bend
    for width in (320, 390, 620, 840, 1280):
        page.set_viewport_size({'width': width, 'height': 810})
        page.wait_for_function('() => document.querySelector("#left").width === document.querySelector("#left").parentElement.clientWidth')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        page.click('#zoom')
        assert '확대 중' in page.inner_text('#note')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        page.click('#zoom')
    page.click('[data-frame="41"]')
    page.click('[data-route=normal]')
    assert page.input_value('#frame') == '35'
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#frame").value) < 10')
    page.click('[data-axis=orb]')
    assert page.is_hidden('#trailTools') and 'route=' not in page.url and 'orb=1' not in page.url
    assert '기준작' in page.inner_text('#status')
    page.click('[data-axis=trail]')
    assert '기준작' in page.inner_text('#status')
    page.click('[data-frame="17"]')
    page.click('[data-axis=burst]')
    assert page.is_visible('#burstTools') and page.is_hidden('#trailTools')
    assert page.get_attribute('#frame', 'max') == '21' and page.input_value('#frame') == '1'
    peak = snapshot('right')
    assert peak != snapshot('left')
    page.check('#compareEcho')
    assert page.input_value('#frame') == '5' and 'echo=1' in page.url
    assert snapshot('left') != snapshot('right')
    page.click('[data-frame="1"]')
    assert snapshot('left') == snapshot('right') == peak
    page.click('[data-frame="9"]')
    assert snapshot('left') != snapshot('right')
    page.select_option('#mode', 'mono')
    page.select_option('#backdrop', 'light')
    page.fill('#seed', '4294967295')
    page.click('#seeds button')
    outer = snapshot('right')
    page.reload()
    page.wait_for_selector('#burstTools:visible')
    assert page.is_checked('#compareEcho') and page.input_value('#frame') == '9'
    assert snapshot('right') == outer and snapshot('left') != outer
    page.click('#playOnce')
    page.wait_for_function('document.querySelector("#play").innerText === "재생" && document.querySelector("#frame").value === "21"')
    assert 'frame=21' in page.url and snapshot('left') == snapshot('right')
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#frame").value) < 8')
    page.click('[data-frame="9"]')
    page.click('[data-axis=burst2]')
    assert page.is_hidden('#compareEcho') and page.is_visible('#compareRing')
    assert 'axis=burst2' in page.url and 'echo=' not in page.url and 'ring=' not in page.url
    assert page.input_value('#frame') == '13' and page.input_value('#seed') == '4294967295'
    assert page.input_value('#mode') == 'mono' and page.input_value('#backdrop') == 'light'
    assert snapshot('left') != snapshot('right')
    page.click('[data-frame="9"]')
    assert snapshot('left') == outer and snapshot('right') != outer
    page.click('[data-frame="1"]')
    assert snapshot('left') == snapshot('right')
    page.click('[data-frame="13"]')
    residual = snapshot('right')
    page.check('#compareRing')
    assert 'ring=1' in page.url and page.input_value('#frame') == '3'
    assert '2차' in page.inner_text('#leftLabel') and '고리 켬' in page.inner_text('#rightLabel')
    ring = snapshot('right')
    assert snapshot('left') != ring
    page.reload()
    page.wait_for_selector('#compareRing:visible')
    assert page.is_checked('#compareRing') and snapshot('right') == ring
    page.click('[data-frame="5"]')
    assert snapshot('left') == snapshot('right')
    page.click('[data-frame="3"]')
    page.uncheck('#compareRing')
    assert 'ring=' not in page.url and page.input_value('#frame') == '13'
    assert snapshot('right') == residual
    page.click('#playOnce')
    page.wait_for_function('document.querySelector("#play").innerText === "재생" && document.querySelector("#frame").value === "21"')
    assert snapshot('left') == snapshot('right')
    page.click('[data-frame="13"]')
    for width in (320, 390, 620, 840, 1280):
        page.set_viewport_size({'width': width, 'height': 810})
        page.wait_for_function('() => document.querySelector("#left").width === document.querySelector("#left").parentElement.clientWidth')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        if page.is_visible('#zoom'):
            page.click('#zoom')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
            page.click('#zoom')
    page.click('[data-axis=strike]')
    assert page.is_hidden('#burstTools') and 'echo=' not in page.url
    assert page.get_attribute('#frame', 'max') == '89'
    page.click('[data-axis=guide]')
    assert 'axis=guide' in page.url and 'ring=' not in page.url
    assert page.get_attribute('#frame', 'max') == '35' and page.is_visible('#middleView')
    assert page.is_hidden('#burstTools') and page.is_hidden('#trailTools')
    assert '고리 켬' in page.inner_text('#rightLabel')
    page.click('[data-frame="3"]')
    panels = [snapshot(side) for side in ('left', 'middle', 'right')]
    page.reload()
    page.wait_for_selector('[data-axis=guide][aria-pressed=true]')
    assert [snapshot(side) for side in ('left', 'middle', 'right')] == panels
    page.click('[data-axis=burst2]')
    assert page.is_checked('#compareRing') and 'ring=1' in page.url
    assert snapshot('right') == ring and '기준작' in page.inner_text('#rightLabel')
    page.click('[data-axis=guide]')
    page.click('[data-axis=trail]')
    assert page.is_checked('#withOrb') and 'route=normal' in page.url
    page.goto(url + '?axis=guide&seed=5#lightning')
    page.wait_for_function('Number(document.querySelector("#frame").value) > 0')
    page.click('[data-frame="21"]')
    assert snapshot('right') != snapshot('left')
    page.click('[data-frame="13"]')
    for width in (320, 390, 620, 810, 1024, 1280):
        page.set_viewport_size({'width': width, 'height': 810})
        page.wait_for_function('() => document.querySelector("#left").width === document.querySelector("#left").parentElement.clientWidth')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        if page.is_visible('#zoom'):
            page.click('#zoom')
            assert '확대 중' in page.inner_text('#note')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
            page.click('#zoom')
    assert not errors, errors
    print('PASS materials: ice, fire trail and both heads, lightning guide, trail routes, burst replay, restrikes, residual charge, ring, history, drafts, four exports, 320-1280px')
