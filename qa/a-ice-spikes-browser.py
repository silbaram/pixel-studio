"""Synchronized ice spike comparison across rounds, palette control and unclipped native canvas."""
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1280, 'height': 920}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(6000)
    page.goto(base + '/docs/design-system/ice-guide.html#spikes')
    page.click('a[href="./ice-spikes.html"]')
    page.wait_for_selector('a[href="#all"][aria-current]')
    page.wait_for_function('Number(document.querySelector("#frame").value)>1')

    def pictures():
        return page.locator('canvas').evaluate_all('els=>els.map(c=>c.toDataURL())')

    def freeze(index):
        page.click('[data-frame="' + str(index) + '"]')
        assert page.input_value('#frame') == str(index)
        assert page.inner_text('#play') == '재생'
        return pictures()

    assert page.input_value('#pairing') == 'view'
    assert page.is_visible('#leftLabel.reference') and page.input_value('#ringAngle') == '45'
    presets = [0, 15, 30, 45, 60, 90]
    assert page.locator('[data-angle]').evaluate_all('els=>els.map(b=>+b.dataset.angle)') == presets
    for mark in (7, 22, 30, 43, 51, 61):
        fixed, original_angle = freeze(mark)
        variants = []
        for angle in (0, 15, 30, 60, 90, 45):
            page.click(f'[data-angle="{angle}"]')
            a, b = pictures()
            assert a == fixed and b not in variants and page.input_value('#frame') == str(mark)
            assert f'angle={angle}' in page.url and page.inner_text('#ringValue') == f'{angle}°'
            assert page.get_attribute('[data-angle][aria-pressed=true]', 'data-angle') == str(angle)
            variants.append(b)
        assert variants[-1] == original_angle
    spatial = freeze(30)
    for mode in ('glint', 'body'):
        page.select_option('#mode', mode)
        assert all(a != b for a, b in zip(spatial, pictures()))
    page.select_option('#mode', 'full')
    page.check('#palette')
    assert all(a != b for a, b in zip(spatial, pictures()))
    page.uncheck('#palette')
    assert pictures() == spatial
    freeze(51)
    page.locator('#ringAngle').press('ArrowRight')
    assert 'angle=46' in page.url and 'pair=view' in page.url
    angled = pictures()
    page.reload()
    assert freeze(51) == angled and page.input_value('#ringAngle') == '46'
    assert page.locator('[data-angle][aria-pressed=true]').count() == 0
    page.select_option('#pairing', 'compareView')
    assert 'pair=compareView' in page.url and page.inner_text('#angleLabel') == '양쪽 시점'
    assert pictures()[1] == angled[1] and pictures()[0] != angled[0]
    page.select_option('#mode', 'body')
    freeze(22)
    prior = pictures()
    for angle in presets + [45]:
        page.click(f'[data-angle="{angle}"]')
        assert page.input_value('#frame') == '22'
        assert page.inner_text('#leftLabel') == f'시점 1차 · {angle}°'
        assert page.inner_text('#rightLabel') == f'시점 2차 · {angle}°'
        updated = pictures()
        assert updated[0] != updated[1] and all(a != b for a, b in zip(prior, updated))
        prior = updated
    page.select_option('#mode', 'full')
    compare = freeze(30)
    assert compare[1] == spatial[1] and compare[0] != compare[1]
    page.reload()
    assert freeze(30) == compare and page.input_value('#pairing') == 'compareView'
    page.select_option('#pairing', 'compareView3')
    assert page.input_value('#ringAngle') == '85' and 'angle=85' in page.url
    assert '시점 2차' in page.inner_text('#leftLabel') and '시점 3차' in page.inner_text('#rightLabel')
    page.select_option('#mode', 'body')
    high = freeze(22)
    assert high[0] != high[1]
    page.click('[data-angle="90"]')
    for angle in range(90, 79, -1):
        if angle < 90:
            page.locator('#ringAngle').press('ArrowLeft')
        assert page.input_value('#ringAngle') == str(angle) and page.input_value('#frame') == '22'
        assert len(set(pictures())) == 2
    page.click('[data-angle="60"]')
    assert len(set(pictures())) == 1
    page.click('[data-angle="90"]')
    page.select_option('#mode', 'full')
    high = freeze(30)
    page.reload()
    assert page.input_value('#pairing') == 'compareView3' and freeze(30) == high
    page.select_option('#pairing', 'compareView')
    assert pictures()[1] == high[0]
    page.select_option('#pairing', 'view')
    assert pictures()[1] == high[1]
    page.select_option('#pairing', 'compareView3')
    for width in (320, 390, 800, 801, 1280, 1410):
        page.set_viewport_size({'width': width, 'height': 920})
        for scale in ([1, 2] if page.is_visible('#zoom') else [1]):
            if scale == 2:
                page.click('#zoom')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width, scale)
            assert page.locator('canvas').evaluate_all('''(els,scale)=>els.every(c=>
                c.width===320 && c.height===208 &&
                c.clientWidth===Math.min(320*scale,c.parentElement.clientWidth) &&
                Math.abs(c.clientHeight-c.clientWidth*208/320)<1)''', scale), (width, scale)
            if scale == 2:
                page.click('#zoom')
    page.set_viewport_size({'width': 1280, 'height': 920})
    page.select_option('#pairing', 'fifth')
    assert not page.is_visible('#ringControls') and 'angle=' not in page.url

    for key, mark, bounds in [('growth', 7, [0, 22]), ('reflection', 30, [15, 36]),
                              ('shatter', 51, [37, 89]), ('all', 22, [0, 89])]:
        page.click('a[href="#' + key + '"]')
        page.wait_for_selector('[aria-current][href="#' + key + '"]')
        assert page.locator('#frame').evaluate('f=>[+f.min,+f.max]') == bounds
        assert page.inner_text('#play') == '일시정지'
        original, variant = freeze(mark)
        assert original != variant
        page.check('#palette')
        a, b = pictures()
        assert a == original and b not in (variant, original)
        page.uncheck('#palette')
        assert pictures() == [original, variant]

    assert page.input_value('#pairing') == 'fifth'
    assert page.inner_text('#rightLabel.reference').startswith('5차')
    assert len(set(freeze(41))) == 1
    default_pair = freeze(30)
    page.select_option('#pairing', 'gemini')
    assert page.locator('figcaption.reference').count() == 0
    assert len(set(freeze(41))) == 2
    lit = freeze(30)
    for mode in ('glint', 'body', 'ink', 'mono'):
        page.select_option('#mode', mode)
        a, b = pictures()
        assert a != b and a != lit[0] and b != lit[1], mode
    page.select_option('#mode', 'full')
    page.click('#light')
    assert all(a != b for a, b in zip(lit, pictures()))
    page.click('#light')
    assert lit == pictures()

    assert page.inner_text('#rightLabel').startswith('Gemini')
    page.select_option('#pairing', 'fourth')
    assert len(set(freeze(41))) == 1
    fourth = freeze(30)
    assert fourth[0] == lit[0] and fourth[1] != lit[1]
    assert page.inner_text('#rightLabel').startswith('4차') and 'pair=fourth' in page.url
    page.select_option('#pairing', 'compare4')
    assert pictures() == [fourth[1], lit[1]]
    assert page.inner_text('#leftLabel').startswith('4차') and page.inner_text('#rightLabel').startswith('Gemini')
    page.select_option('#pairing', 'third')
    third = pictures()
    assert third[0] == lit[0] and third[1] != lit[1] and third[1] != fourth[1]
    assert page.inner_text('#rightLabel').startswith('3차') and 'pair=third' in page.url
    page.select_option('#pairing', 'rounds')
    assert pictures() == [third[1], fourth[1]]
    assert page.inner_text('#leftLabel').startswith('3차')
    page.check('#palette')
    a, b = pictures()
    assert a != third[1] and b != fourth[1]
    page.uncheck('#palette')
    page.select_option('#pairing', 'fifth')
    fifth = pictures()
    assert fifth == default_pair
    assert fifth[0] == lit[0] and fifth[1] not in (lit[1], fourth[1], third[1])
    assert page.inner_text('#rightLabel').startswith('5차') and 'pair=fifth' in page.url
    page.check('#palette')
    a, b = pictures()
    assert a == lit[0] and b != fifth[1]
    page.uncheck('#palette')
    page.select_option('#pairing', 'compare5')
    page.reload()
    assert freeze(30) == [fourth[1], default_pair[1]]
    assert page.is_visible('#comparisonTip') and page.is_visible('#rightLabel.reference')
    assert pictures() == [fourth[1], fifth[1]]
    assert page.inner_text('#leftLabel').startswith('4차') and page.inner_text('#rightLabel').startswith('5차')
    page.select_option('#mode', 'glint')
    a, b = pictures()
    assert a == b
    page.select_option('#mode', 'full')
    rest = freeze(22)
    assert rest[0] == rest[1]
    assert freeze(30) == [fourth[1], fifth[1]]
    page.select_option('#pairing', 'versus5')
    assert not page.is_visible('#comparisonTip') and page.is_visible('#leftLabel.reference')
    assert pictures() == [fifth[1], lit[1]]
    assert page.inner_text('#leftLabel').startswith('5차') and page.inner_text('#rightLabel').startswith('Gemini')
    page.select_option('#pairing', 'gemini')
    assert pictures() == lit

    page.fill('#seed', '4294967296')
    page.click('#seeds button')
    assert page.locator('#seed').evaluate('e=>!e.validity.valid')
    assert pictures() == lit
    page.fill('#seed', '73')
    page.click('#seeds button')
    assert 'seed=73' in page.url and page.input_value('#frame') == '30'
    changed = pictures()
    assert all(a != b for a, b in zip(lit, changed))
    page.reload()
    assert freeze(30) == changed
    page.select_option('#speed', '.25')
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#frame").value)>31')
    assert freeze(30) == changed

    for width in (320, 390, 630, 631, 800, 960, 1180, 1181, 1280):
        page.set_viewport_size({'width': width, 'height': 920})
        for scale in ([1, 2] if page.is_visible('#zoom') else [1]):
            if scale == 2:
                page.click('#zoom')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
            assert page.locator('canvas').evaluate_all('''(els,scale)=>els.every(c=>
                c.clientWidth===264*scale && c.clientHeight===112*scale &&
                c.parentElement.clientWidth>=c.clientWidth)''', scale), (width, scale)
            if scale == 2:
                page.click('#zoom')
    assert not errors, errors
    print('Ice spikes: fixed and linked elevation, 80-90 degrees, playback, four phases, eleven pairings, palette, light, seed and responsive layouts OK')
