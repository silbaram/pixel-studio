"""Check casting contexts and creator decisions on an isolated origin."""
import json
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1280, 'height': 980})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    url = base + '/docs/design-system/orb.html?route=cast'
    page.goto(url)
    page.wait_for_selector('#castAnswers:visible')
    assert page.input_value('#path') == 'normal'
    assert page.get_attribute('#frame', 'max') == '71'
    assert page.is_hidden('#compare') and page.is_hidden('#orbAnswers')
    assert '5-4' in page.inner_text('#leftLabel') and '2차' in page.inner_text('#rightLabel')
    page.wait_for_selector('#phase[data-phase=flight]')
    page.click('[data-segment=charge]')
    page.wait_for_selector('#phase[data-phase=charge]')
    page.locator('#jumps button').nth(1).click()
    assert page.input_value('#frame') == '35'
    page.click('#next')
    assert page.input_value('#frame') == '0'
    page.click('#prev')
    assert page.input_value('#frame') == '35'
    page.click('[data-segment=launch]')
    page.wait_for_selector('#phase[data-phase=launch]')
    page.locator('#jumps button').nth(2).click()
    assert page.input_value('#frame') == '36'
    page.reload()
    page.wait_for_selector('#castAnswers:visible')
    assert page.inner_text('#play') == '재생'
    assert page.input_value('#frame') == '36'
    assert page.get_attribute('[data-segment=launch]', 'aria-pressed') == 'true'
    page.click('#rating button')
    assert page.evaluate('localStorage.length') == 0
    page.select_option('[name=charge]', index=1)
    page.fill('[name=note]', 'QA partial')
    page.click('#rating button')
    assert page.evaluate('localStorage.length') == 1
    page.select_option('#path', 'bend')
    assert page.input_value('[name=charge]') == ''
    assert page.get_attribute('#frame', 'max') == '77'
    page.locator('#jumps button').last.click()
    assert page.input_value('#frame') == '69'
    assert page.get_attribute('[data-segment=all]', 'aria-pressed') == 'true'

    def images():
        return page.evaluate('["left","right"].map(id=>document.getElementById(id).toDataURL())')

    full = images()
    assert full[0] != full[1]
    page.select_option('#layer', 'trail')
    left, right = images()
    assert left == right
    assert page.is_hidden('#rating')
    page.click('[data-segment=charge]')
    assert page.input_value('#layer') == 'all'
    page.select_option('#layer', 'trail')
    assert page.get_attribute('[data-segment=flight]', 'aria-pressed') == 'true'
    page.select_option('#layer', 'all')
    page.select_option('[name=launch]', index=3)
    page.select_option('[name=flight]', index=2)
    page.select_option('[name=separation]', index=1)
    page.click('#rating button')
    page.select_option('#path', 'normal')
    assert page.input_value('[name=note]') == 'QA partial'
    page.select_option('#mode', 'mono')
    assert page.input_value('[name=charge]') == ''
    page.select_option('#mode', 'color')
    assert page.input_value('[name=charge]') != ''
    with page.expect_download() as f:
        page.click('#download')
    payload = json.loads(f.value.path().read_text(encoding='utf-8'))
    assert payload['study'] == 'orb-cast-v1'
    assert len(payload['records']) == 2
    for row in payload['records']:
        a = row['answers']
        assert set(a) == {'charge', 'launch', 'flight', 'separation', 'note'}
        assert row['compare'] == 'original'
        if row['path'] == 'normal':
            assert a['charge'] and not a['flight']
        else:
            assert not a['charge'] and a['flight'] and a['separation']
    page.click('[data-route=bend]')
    assert page.is_hidden('#castBar') and page.is_visible('#orbAnswers')
    assert page.input_value('[name=note]') == ''
    page.click('[data-route=cast]')
    assert page.input_value('[name=note]') == 'QA partial'
    page.goto(url+'&path=bend&frame=69&segment=charge')
    page.wait_for_selector('#phase[data-phase=flight]')
    assert page.get_attribute('[data-segment=all]', 'aria-pressed') == 'true'
    assert images() == full
    for width in (320, 390, 800, 840, 960, 1280):
        page.set_viewport_size({'width': width, 'height': 920})
        for zoom in ('1', '2', '4'):
            page.select_option('#zoom', zoom)
            page.wait_for_function("""() => {
                const c=document.querySelector('#left');
                return c.width===c.parentElement.clientWidth;
            }""")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width, zoom)
    assert not errors, errors
    print('PASS cast: 3 phases, loops, both routes, shared trail, links, partial ratings, JSON, responsive widths')
