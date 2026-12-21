"""Check the approved torch and both camp timelines against their selected panels."""
from browser_tools import chromium, studio_server


with studio_server(isolated=True) as base, chromium() as browser:
    p = browser.new_page(viewport={'width': 1280, 'height': 960}, device_scale_factor=1)
    p.set_default_timeout(10000)
    errors = []
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    url = base + '/docs/design-system/fire-hearth.html'

    def show(opts=''):
        p.goto(url + '?' + opts)
        p.wait_for_selector('#views [aria-current]')
        assert p.input_value('#speed') == '1'
        assert p.locator('#left').bounding_box()['width'] == 228

    def pixels(side):
        return p.eval_on_selector('#' + side, 'c=>c.toDataURL()')

    def seek(n):
        p.eval_on_selector('#frame', '(f,n)=>{f.value=n;f.dispatchEvent(new Event("input"))}', n)
        assert p.input_value('#frame') == str(n)

    def switch(view):
        p.click('[data-view=' + view + ']')
        p.wait_for_selector('[data-view=' + view + '][aria-current]')

    show('seed=17')
    assert p.locator('#views [aria-current]').get_attribute('data-view') == 'guide'
    assert not p.is_visible('#right') and '기준작' in p.inner_text('#status')
    p.wait_for_function("()=>+document.querySelector('#frame').value>146")
    for seed in (53, 17, 5, 79):
        show(f'view=guide&seed={seed}&frame=0')
        frames = [0, 30, 57, 84, 99, 120, 130, 136, 146, 158, 175]
        samples = []
        for n in frames:
            seek(n)
            samples.append(pixels('left'))
        switch('torch2')
        assert '기준작' in p.inner_text('#rightLabel')
        for n, reference in zip(frames, samples):
            seek(n)
            assert pixels('right') == reference

        show(f'view=campPlus&seed={seed}&frame=53')
        assert p.input_value('#ringAngle') == '90' and '기준작' in p.inner_text('#rightLabel')
        for background, mode in [('dark', 'color'), ('light', 'color'), ('dark', 'mono')]:
            p.select_option('#backdrop', background)
            p.select_option('#mode', mode)
            for angle in (0, 30, 45, 60, 61, 67, 75, 82, 89, 90):
                p.eval_on_selector('#ringAngle', """(f,a)=>{
                    f.value=a;f.dispatchEvent(new Event('input'));f.dispatchEvent(new Event('change'));
                }""", angle)
                assert p.input_value('#frame') == '53' and f'angle={angle}' in p.url
                if angle <= 60 or angle >= 67:
                    assert (pixels('left') == pixels('right')) == (angle <= 60)
        previous = pixels('left')
        switch('camp2')
        assert pixels('right') == previous and p.input_value('#mode') == 'mono'
        switch('campPlusEnd')
        p.select_option('#mode', 'color')
        p.select_option('#backdrop', 'light')
        seek(138)
        before = pixels('left')
        assert pixels('right') != before
        p.select_option('#layer', 'flame')
        assert pixels('right') == pixels('left')
        p.select_option('#layer', 'all')
        switch('campEnd')
        assert pixels('right') == before and p.input_value('#frame') == '138'

    for view, opts in [('campPlus', 'seed=53&angle=90&mode=mono'),
                       ('campPlusEnd', 'seed=17&angle=90&backdrop=light'),
                       ('contrast', 'seed=5&angle=90')]:
        show(f'view={view}&{opts}')
        p.wait_for_function("()=>+document.querySelector('#frame').value>58")
        if view == 'campPlus':
            p.wait_for_function("()=>+document.querySelector('#frame').value>83")
            p.wait_for_function("()=>+document.querySelector('#frame').value<9")
        elif view == 'campPlusEnd':
            p.wait_for_function("()=>+document.querySelector('#frame').value===175")
            assert p.inner_text('#play') == '다시 재생'
        else:
            seek(53)
            new, shot = pixels('left'), pixels('right')
            assert '보완판' in p.inner_text('#leftLabel') and '기준작' in p.inner_text('#leftLabel')
            switch('contrast1')
            assert '1차' in p.inner_text('#leftLabel')
            assert new != pixels('left') and shot == pixels('right')
            switch('contrast')
            assert new == pixels('left') and shot == pixels('right')
            show('view=campPlus&seed=5&angle=90&frame=53')
            assert pixels('right') == new
    guide = base + '/docs/design-system/fire-guide.html?view=camp'
    for phase, opts, n in [
        ('hold', 'seed=53&angle=90&mode=mono', 53),
        ('end', 'seed=17&angle=90&backdrop=light', 138),
        ('hold', 'seed=5&angle=0&mode=ink', 89),
        ('end', 'seed=79&angle=75&mode=mono&backdrop=light', 130),
    ]:
        p.goto(guide + f'&phase={phase}&frame={n}&' + opts)
        p.wait_for_selector('#campControls:visible')
        assert p.input_value('#campPhase') == phase
        assert p.input_value('#frame') == str(n)
        assert p.inner_text('#status') == '기준작'
        angle = p.input_value('#campAngle')
        approved = pixels('scene')
        p.locator('#links a').first.click()
        suffix = 'End' if phase == 'end' else ''
        p.wait_for_selector(f'[data-view=campGuide{suffix}][aria-current]')
        assert p.input_value('#ringAngle') == angle
        assert p.input_value('#frame') == str(n)
        assert not p.is_visible('#right') and pixels('left') == approved
        assert '기준작' in p.inner_text('#leftLabel')
        switch('campPlus' + suffix)
        assert pixels('right') == approved and '기준작' in p.inner_text('#rightLabel')
        p.click('#fireGuide')
        p.wait_for_selector('#campControls:visible')
        assert p.input_value('#campPhase') == phase and pixels('scene') == approved
    show('view=campGuide&angle=90&seed=53&frame=89')
    p.click('#next')
    assert p.input_value('#frame') == '0'
    first = pixels('left')
    p.click('#prev')
    assert p.input_value('#frame') == '89'
    p.click('#play')
    p.wait_for_function("()=>+document.querySelector('#frame').value<10")
    seek(0)
    assert pixels('left') == first
    switch('campGuideEnd')
    seek(90)
    assert pixels('left') == first
    seek(119)
    p.click('#play')
    p.wait_for_function("()=>+document.querySelector('#frame').value===175")
    assert p.inner_text('#play') == '다시 재생'
    p.goto(guide + '&seed=17&frame=53')
    assert p.input_value('#campAngle') == '30'
    p.eval_on_selector('#campAngle', """f=>{
        f.value=90;f.dispatchEvent(new Event('input'));f.dispatchEvent(new Event('change'));
    }""")
    assert p.inner_text('#degrees') == '90°' and 'angle=90' in p.url
    assert p.input_value('#frame') == '53'
    p.select_option('#campPhase', 'end')
    assert p.input_value('#campAngle') == '90' and 'phase=end' in p.url
    p.click('#marks [data-frame="138"]')
    p.reload()
    assert p.input_value('#frame') == '138' and p.input_value('#campPhase') == 'end'
    p.set_viewport_size({'width': 320, 'height': 800})
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for view in ['guide', 'campGuide', 'campGuideEnd', 'campPlus', 'campPlusEnd', 'contrast', 'contrast1']:
        show(f'view={view}&seed=79&frame=53')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), view
    assert not errors, errors
    print('PASS torch guide, overhead hold and release, contrast, angle, playback and mobile')
