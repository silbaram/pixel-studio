"""Combat study, real-time sampling, single frame navigation and recorded input."""
from browser_tools import chromium, studio_server

with studio_server() as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1320, "height": 950}, device_scale_factor=1)
    page.set_default_timeout(20000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None)
    root = base + '/docs/combat-research/'
    lab = root + 'combat-lab.html?view='

    def open_sample(query):
        page.goto(lab + query)
        page.wait_for_selector('#marks button')
        assert page.locator('#chapters a').count() == 6

    def pixels(side='left'):
        return page.eval_on_selector('#' + side, 'c=>c.toDataURL()')

    def fits():
        return page.evaluate('document.documentElement.scrollWidth<=innerWidth')

    page.goto(base + '/docs/design-system/catalog.html')
    page.click('#resources summary')
    page.click('#resources a[href="../combat-research/index.html"]')
    page.click('a[href="./combat-lab.html"]')
    page.wait_for_selector('#marks button')
    assert page.locator('#left').bounding_box()['width'] == 480
    assert page.input_value('#ratePlay') == '1'
    cases = [('flight', 17, 18, 'mono', 'dark'), ('volley', 5, 70, 'color', 'light'),
             ('zones', 53, 125, 'mono', 'light'), ('hearth', 17, 84, 'color', 'dark'),
             ('jet', 79, 239, 'color', 'light'), ('signal', 5, 30, 'ink', 'dark')]
    for view, seed, n, mode, backdrop in cases:
        open_sample(f'{view}&seed={seed}&mode={mode}&backdrop={backdrop}&frame={n}')
        assert page.input_value('#frame') == str(n)
        before = pixels()
        page.click('#next')
        assert page.input_value('#frame') == str(n+1)
        page.click('#prev')
        assert before == pixels()
        page.select_option('#compare', 'all')
        assert before == pixels('right')
        for value in page.eval_on_selector_all('#compare option', 'items=>items.map(o=>o.value)'):
            page.select_option('#compare', value)
        page.set_viewport_size({'width': 360, 'height': 860})
        assert fits(), view
        page.set_viewport_size({'width': 1320, 'height': 950})
        assert fits()
    open_sample('flight&route=bend&frame=21&mode=mono&seed=79')
    assert page.eval_on_selector('#left', """c=>{
        const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        return d.every((v,i)=>i%4>1||v===d[i+1]);
    }""")
    page.click('a[data-view="volley"]')
    page.wait_for_selector('#life')
    assert page.input_value('#seed') == '79'
    page.select_option('#seed', '5')
    page.select_option('#rate', '0')
    page.click('[data-frame="70"]')
    assert '99%' in page.inner_text('#leftData')
    bar = pixels()
    page.select_option('#hud', 'over')
    assert pixels() != bar
    page.select_option('#fog', 'air')
    page.select_option('#fog', 'ground')
    page.select_option('#compare', 'fog')
    page.select_option('#fog', 'off')
    assert page.input_value('#compare') == 'otherLife'
    page.select_option('#rate', '2')
    page.select_option('#life', '24')
    open_sample('zones&seed=53&frame=125&angle=90&mode=mono')
    assert page.input_value('#compare') == 'behind'
    assert pixels() != pixels('right')
    assert '표적 100%' in page.inner_text('#leftData')
    page.select_option('#wall', '1')
    page.select_option('#angle', '45')
    open_sample('jet&seed=79&frame=100')
    original = pixels()
    page.fill('#bearing', '54')
    page.click('#record')
    assert 'keys=' in page.url and pixels() == original
    page.evaluate("() => { const r=document.querySelector('#frame');r.value=116;r.dispatchEvent(new Event('input')) }")
    changed = pixels()
    page.reload()
    page.wait_for_selector('#marks button')
    assert pixels() == changed
    page.click('#reset')
    assert pixels() != changed
    page.click('#left', position={'x': 120, 'y': 62}, modifiers=['Shift'])
    assert 'keys=' in page.url
    open_sample('signal&seed=5&frame=33&delay=4&compare=instant')
    assert '44.0px' in page.inner_text('#detail')
    for material in ['ice', 'fire', 'lightning']:
        page.select_option('#material', material)
        for result in ['miss', 'cancel', 'auto']:
            page.select_option('#result', result)
            page.select_option('#distance', '60')
            assert ('명중 1회' if result == 'auto' else '명중 0회') in page.inner_text('#detail')
    open_sample('flight&frame=95')
    page.click('#play')
    page.wait_for_function("Number(document.querySelector('#frame').value)<20")
    page.click('#play')
    assert 'frame=' in page.url
    assert not errors, errors
    print('navigation, modes, masks, layers, seek, aim record, repeat and 360 px OK')
    for view, seed, _, mode, backdrop in cases:
        open_sample(f'{view}&seed={seed}&mode={mode}&backdrop={backdrop}&repeat=0')
        assert page.inner_text('#play') == '일시정지'
        page.wait_for_function("document.querySelector('#play').textContent==='처음부터'")
        assert page.input_value('#frame') == page.get_attribute('#frame', 'max')
        if view != 'jet':  # The two operators stop at different positions.
            assert pixels() == pixels('right'), view
        else:
            assert '표적 0%' in page.inner_text('#leftData')
        print(view, page.inner_text('#scale'), page.inner_text('#performance'))
    assert not errors, errors
