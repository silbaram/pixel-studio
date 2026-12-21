"""Named fire orb comparison. Never write to the Studio origin."""
import json
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1280, 'height': 940})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    url = base + '/docs/design-system/orb.html'
    page.goto(url)
    page.wait_for_selector('#jumps button')
    page.wait_for_function('Number(document.querySelector("#frame").value)>1')
    page.locator('#jumps button').last.click()
    assert page.input_value('#frame') == '35'
    page.click('#next')
    assert page.input_value('#frame') == '0'
    assert page.input_value('#mode') == 'mono'
    assert page.input_value('#seed') == '53'

    def pixels(selector):
        return page.locator(selector).evaluate('canvas => canvas.toDataURL()')

    assert page.input_value('#compare') == 'flow'
    first, second = pixels('#left'), pixels('#right')
    assert first != second
    page.select_option('#compare', 'tips')
    assert pixels('#right') == second and pixels('#left') not in (first, second)
    page.select_option('#compare', 'original')
    original = pixels('#left')
    assert pixels('#right') == second
    page.select_option('#compare', 'base')
    assert pixels('#left') == original and pixels('#right') == first

    # Compare 5-4 grayscale pixels at their native size, including background.
    assert page.evaluate("""async () => {
      const {prepare}=await import('/tools/material-research/combinations/trial-frames.js');
      const expected=await prepare({shape:'orb',material:'fire',version:'base',seed:53,frames:36});
      const canvas=document.querySelector('#left');
      const px=canvas.getContext('2d').getImageData(Math.round(canvas.width/2)-88,48,176,144).data;
      return expected.frame(0).every((v,i)=>v===px[i]);
    }""")
    before, after = pixels('#left'), pixels('#right')
    assert before != after
    page.select_option('#compare', 'body')
    assert pixels('#left') != before and pixels('#right') == after
    page.select_option('#mode', 'unlit')
    unlit = pixels('#right')
    page.select_option('#mode', 'color')
    assert unlit != after and pixels('#right') != unlit
    page.select_option('#mode', 'mono')
    assert page.evaluate('localStorage.length') == 0
    for name in ('material', 'noticed', 'preference'):
        page.locator(f'[name={name}]').select_option(index=2)
    page.fill('[name=note]', 'QA solo')
    page.select_option('#mode', 'color')
    assert page.input_value('[name=note]') == ''
    page.select_option('#mode', 'mono')
    assert page.input_value('[name=note]') == 'QA solo'
    assert page.evaluate('localStorage.length') == 0
    page.select_option('#zoom', '4')
    assert page.is_hidden('#rating')
    page.select_option('#zoom', '1')
    assert page.input_value('[name=note]') == 'QA solo'
    page.click('#rating button')
    assert page.evaluate('localStorage.length') == 1
    page.select_option('#compare', 'base')
    assert page.input_value('[name=note]') == ''
    page.select_option('#compare', 'body')
    page.reload()
    page.wait_for_selector('#jumps button')
    assert page.input_value('[name=note]') == 'QA solo'

    for route, end in [('normal', 35), ('bend', 41)]:
        page.click('[data-route='+route+']')
        page.wait_for_function('Number(document.querySelector("#frame").value)>2')
        assert page.input_value('#mode') == 'color'
        assert page.input_value('[name=note]') == ''
        assert page.get_attribute('#frame', 'max') == str(end)
        page.locator('#jumps button').nth(2).click()
        assert page.input_value('#frame') == '24'
        full = pixels('#right')
        page.select_option('#layer', 'trail')
        assert page.is_hidden('#rating')
        assert pixels('#left') == pixels('#right') != full
        page.select_option('#layer', 'orb')
        assert pixels('#right') != full
        page.select_option('#layer', 'all')
        assert pixels('#right') == full
        page.select_option('#speed', '.25')
        assert page.is_hidden('#rating')
        page.select_option('#speed', '1')
        assert page.is_visible('#interference')
    for name in ('material', 'noticed', 'preference', 'trail'):
        page.locator(f'[name={name}]').select_option(index=1)
    page.click('#rating button')
    with page.expect_download() as file:
        page.click('#download')
    payload = json.loads(file.value.path().read_text(encoding='utf-8'))
    assert payload['study'] == 'orb-study-v1'
    records = payload['records']
    assert len(records) == 2
    solo = next(x for x in records if x['route'] == 'solo')
    assert 'trail' not in solo['answers'] and solo['answers']['note'] == 'QA solo'
    assert any(x['route'] == 'bend' and x['answers']['trail'] for x in records)
    page.select_option('#compare', 'flow')
    assert page.input_value('[name=trail]') == ''
    for name in ('material', 'noticed', 'preference', 'trail'):
        page.locator(f'[name={name}]').select_option(index=2)
    page.fill('[name=note]', 'QA motion')
    page.click('#rating button')
    page.select_option('#compare', 'body')
    assert page.input_value('[name=note]') == ''
    page.select_option('#compare', 'flow')
    page.reload()
    page.wait_for_selector('#jumps button')
    assert page.input_value('[name=note]') == 'QA motion'
    with page.expect_download() as file:
        page.click('#download')
    payload = json.loads(file.value.path().read_text(encoding='utf-8'))
    assert payload['study'] == 'orb-study-v2'
    assert len(payload['records']) == 1 and payload['records'][0]['compare'] == 'flow'
    page.locator('#jumps button').nth(3).click()
    assert page.input_value('#frame') == '33'
    assert pixels('#left') != pixels('#right')
    page.select_option('#layer', 'trail')
    assert pixels('#left') == pixels('#right')
    page.select_option('#layer', 'all')
    page.fill('#seed', '4294967296')
    page.locator('#seeds button').first.click()
    assert 'seed=53' in page.url
    page.fill('#seed', '0')
    page.locator('#seeds button').first.click()
    assert 'seed=0' in page.url and page.input_value('[name=note]') == ''
    page.click('#random')
    assert 0 < int(page.input_value('#seed')) <= 4294967295
    page.goto(url+'?route=bend&seed=79&mode=color&compare=body&frame=33')
    page.wait_for_selector('#jumps button')
    assert page.input_value('#frame') == '33' and page.inner_text('#play') == '재생'
    assert page.input_value('#seed') == '79' and page.input_value('#compare') == 'body'
    for width in (320, 390, 800, 840, 1280):
        page.set_viewport_size({'width': width, 'height': 900})
        for zoom in ('1', '4'):
            page.select_option('#zoom', zoom)
            page.wait_for_function("""() => {
              const c=document.querySelector('#right');
              return c.width===c.parentElement.clientWidth;
            }""")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if zoom == '4':
                assert page.locator('#right').evaluate('c=>c.height>=272')
    assert not errors, errors
    print('Orb: 5-4 grayscale, timing, flight, seeds, ratings, export and viewport checks passed.')
