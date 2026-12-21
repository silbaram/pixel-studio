"""Compare the two sources in Chrome with identical playback and display controls."""
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1240, 'height': 920}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(6000)
    page.goto(base + '/docs/design-system/ice-guide.html#shatter')
    page.click('a[href="./ice-impact.html"]')

    def pictures():
        return page.locator('canvas').evaluate_all('els=>els.map(c=>c.toDataURL())')

    def stop(n):
        page.click('[data-frame="' + str(n) + '"]')
        assert page.input_value('#frame') == str(n) and page.inner_text('#play') == '재생'
        return pictures()

    page.wait_for_selector('[aria-current][href="#burst"]')
    assert page.input_value('#pairing') == 'view'
    assert page.input_value('#ringAngle') == '45'
    assert page.input_value('#reference') == 'third'
    presets = ['0', '15', '30', '45', '60', '90']
    assert page.locator('[data-angle]').evaluate_all('els=>els.map(b=>b.dataset.angle)') == presets
    for mark in (0, 8, 17, 25):
        base_frame, diagonal = stop(mark)
        variants = set()
        for value in ('0', '15', '30', '60', '90', '45'):
            page.click('[data-angle="' + value + '"]')
            assert page.get_attribute('[data-angle][aria-pressed=true]', 'data-angle') == value
            assert page.input_value('#ringAngle') == value
            assert page.input_value('#frame') == str(mark)
            left, right = pictures()
            assert left == base_frame
            variants.add(right)
        assert len(variants) == len(presets) and right == diagonal
    page.select_option('#reference', 'second')
    assert pictures()[0] != base_frame and pictures()[1] == diagonal
    assert 'ref=second' in page.url
    page.locator('#ringAngle').press('ArrowRight')
    assert page.input_value('#frame') == '25' and 'angle=46' in page.url
    saved = pictures()
    page.reload()
    page.wait_for_selector('#ringControls')
    assert page.input_value('#reference') == 'second' and page.input_value('#ringAngle') == '46'
    assert stop(25) == saved
    page.click('#mist')
    assert pictures()[1] != saved[1]
    page.click('#mist')
    page.select_option('#pairing', 'compareView')
    assert 'pair=compareView' in page.url and 'angle=85' in page.url and 'ref=' not in page.url
    assert not page.is_visible('#reference') and page.inner_text('#angleLabel') == '양쪽 시점'
    assert page.inner_text('#play') == '재생' and page.input_value('#frame') == '0'
    assert page.get_attribute('#frame', 'max') == '8' and len(set(pictures())) == 2
    page.click('[data-angle="60"]')
    assert len(set(pictures())) == 1
    page.click('[data-angle="90"]')
    assert '90°' in page.inner_text('#leftLabel') and '90°' in page.inner_text('#rightLabel')
    top = stop(0)
    assert len(set(top)) == 2 and len(set(stop(2))) == 2
    lit = stop(1)
    page.click('#shine')
    assert all(a != b for a, b in zip(lit, pictures()))
    page.click('#shine')
    assert len(set(stop(6))) == 1
    page.select_option('#range', index=0)
    assert len(set(stop(25))) == 1
    page.reload()
    page.wait_for_selector('#ringControls')
    assert page.input_value('#ringAngle') == '90' and pictures() == top
    page.goto(base + '/docs/design-system/ice-impact.html?pair=view&ref=second&angle=46#burst')
    assert stop(25) == saved
    for width in (320, 390, 631, 801, 1240):
        page.set_viewport_size({'width': width, 'height': 920})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#frame").value)>25')
    page.select_option('#pairing', 'compare3')
    assert not page.is_visible('#reference')
    assert page.get_attribute('#frame', 'max') == '53'
    assert len(set(stop(1))) == 1
    flat, deep = stop(25)
    assert flat != deep and not page.is_visible('#ended')
    page.click('#mist')
    dry = pictures()
    assert dry[0] == flat and dry[1] != deep
    page.click('#mist')
    assert pictures() == [flat, deep]
    original, _ = stop(8)
    assert not page.is_visible('#ringControls')
    page.select_option('#pairing', 'side')
    assert 'pair=side' in page.url and page.input_value('#frame') == '8'
    assert page.is_visible('#ringControls') and page.input_value('#ringAngle') == '2'
    assert page.locator('[data-angle][aria-pressed=true]').count() == 0
    fixed, low = pictures()
    assert fixed != low
    page.locator('#ringAngle').press('ArrowRight')
    assert page.input_value('#ringAngle') == '3' and 'angle=3' in page.url
    assert page.input_value('#frame') == '8'
    assert pictures()[0] == fixed and pictures()[1] != low
    views = set()
    for value in presets:
        page.click('[data-angle="' + value + '"]')
        assert page.inner_text('#ringValue') == value + '°'
        assert page.input_value('#frame') == '8'
        left, right = pictures()
        assert left == fixed
        views.add(right)
    assert len(views) == len(presets)
    page.reload()
    page.wait_for_selector('#ringControls')
    assert page.input_value('#ringAngle') == '90' and stop(8) == [fixed, right]
    for width in (320, 390, 631, 801, 1240):
        page.set_viewport_size({'width': width, 'height': 920})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
    assert len(set(stop(25))) == 1
    page.click('[data-angle="0"]')
    assert page.input_value('#frame') == '5' and page.inner_text('#play') == '재생'
    for _ in range(2):
        page.locator('#ringAngle').press('ArrowRight')
    assert page.input_value('#ringAngle') == '2' and 'angle=2' in page.url
    assert page.locator('[data-angle][aria-pressed=true]').count() == 0
    page.reload()
    page.wait_for_selector('#ringControls')
    assert page.input_value('#ringAngle') == '2'
    assert stop(8) == [fixed, low]
    page.select_option('#pairing', 'small')
    assert not page.is_visible('#ringControls')
    large, small = pictures()
    assert large == original and small != large
    page.reload()
    page.wait_for_selector('[aria-current][href="#burst"]')
    assert page.input_value('#pairing') == 'small'
    assert stop(8) == [large, small]
    page.select_option('#range', index=1)
    assert page.get_attribute('#frame', 'max') == '12'
    page.select_option('#range', index=0)
    assert stop(25) == [flat, flat] and not page.is_visible('#ended')
    page.select_option('#pairing', 'compare3')
    previous, current = stop(17)
    page.select_option('#pairing', 'compare2')
    first, second = stop(17)
    assert first != second and second == previous and second != current
    page.select_option('#pairing', 'second')
    assert page.input_value('#frame') == '17'
    native, new = pictures()
    assert new == second and native != first
    page.select_option('#pairing', 'first')
    assert pictures() == [native, first] and page.get_attribute('#frame', 'max') == '21'
    page.select_option('#pairing', 'compare2')
    assert 'pair=compare2' in page.url and pictures() == [first, second]
    stop(25)
    assert page.is_visible('#ended')
    page.select_option('#range', index=1)
    assert not page.is_visible('#ended') and page.get_attribute('#frame', 'max') == '21'
    page.select_option('#pairing', 'compare3')
    assert 'pair=compare3' in page.url
    page.select_option('#range', index=0)
    for key, mark, end in [('burst', 8, 53), ('shatter', 26, 83)]:
        page.click('a[href="#' + key + '"]')
        page.wait_for_selector('#chapters [aria-current][href="#' + key + '"]')
        page.wait_for_function('Number(document.querySelector("#frame").value)>2')
        assert page.get_attribute('#frame', 'max') == str(end)
        assert page.is_visible('#cold')
        assert page.is_visible('#pairing') == (key == 'burst')
        assert page.is_visible('#blockPair') == (key == 'shatter')
        a, b = stop(mark)
        assert a != b
        if key == 'burst':
            page.click('#mist')
            orig, dry = pictures()
            assert a == orig and b != dry
            page.click('#mist')
        else:
            assert page.input_value('#blockPair') == 'view' and page.input_value('#ringAngle') == '45'
            for mark2 in (5, 17, 26, 45):
                original, diagonal = stop(mark2)
                variants = set()
                for value in presets:
                    page.click('[data-angle="' + value + '"]')
                    left, right = pictures()
                    assert left == original and page.input_value('#frame') == str(mark2)
                    variants.add(right)
                assert len(variants) == 6
                page.click('[data-angle="45"]')
                assert pictures() == [original, diagonal]
            assert stop(26) == [a, b]
            page.select_option('#blockPair', 'compare2')
            first, spatial = pictures()
            assert first != a and spatial == b
            page.click('#mist')
            assert pictures()[0] == first and pictures()[1] != spatial
            page.click('#mist')
            page.locator('#ringAngle').press('ArrowRight')
            assert 'blockAngle=46' in page.url and 'block=compare2' in page.url
            saved = pictures()
            page.reload()
            page.wait_for_selector('#ringControls')
            assert page.input_value('#ringAngle') == '46' and stop(26) == saved
            page.select_option('#blockPair', 'first')
            assert page.is_hidden('#cold') and page.is_hidden('#ringControls')
            flash = stop(19)
            assert flash[0] == flash[1]
            page.select_option('#blockPair', 'view')
            page.click('[data-angle="45"]')
            assert stop(26) == [a, b]
        lit = stop(1 if key == 'burst' else 5)
        page.click('#shine')
        before, after = pictures()
        assert lit[0] == before and lit[1] != after
        page.click('#shine')
        assert stop(mark) == [a, b]
        page.click('#prev')
        page.click('#next')
        assert pictures() == [a, b]
        for mode in ('ink', 'mono', 'full'):
            page.select_option('#mode', mode)
            assert (pictures() == [a, b]) == (mode == 'full')
        for bg in ('bright', 'arena', 'dark'):
            page.select_option('#background', bg)
            assert (pictures() == [a, b]) == (bg == 'dark')
        for width in (320, 390, 560, 631, 801, 980, 1240):
            page.set_viewport_size({'width': width, 'height': 940})
            page.wait_for_function('''() => {
                const canvases=[...document.querySelectorAll("canvas")];
                const canZoom=canvases.every(c=>2*c.width<=c.parentElement.clientWidth);
                return document.getElementById("scale").hidden===!canZoom &&
                    canvases.every(c=>c.width===c.clientWidth && c.height===c.clientHeight);
            }''')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (key, width)
            if page.is_visible('#scale'):
                page.click('#scale')
                assert page.evaluate('''[...document.querySelectorAll("canvas")].every(
                    c=>2*c.width===c.clientWidth && c.clientWidth<=c.parentElement.clientWidth)''')
                page.click('#scale')
        page.select_option('#range', index=1)
        lo = int(page.get_attribute('#frame', 'min'))
        hi = int(page.get_attribute('#frame', 'max'))
        assert 0 <= lo < hi < end
        page.click('#play')
        page.locator('#frame').press('Home')
        page.click('#prev')
        assert int(page.input_value('#frame')) == hi
        page.select_option('#range', index=0)
        assert stop(mark) == [a, b]

    page.fill('#seed', '4294967296')
    page.click('#seeds button')
    assert page.locator('#seed').evaluate('e=>!e.validity.valid')
    page.click('#random')
    assert page.input_value('#seed') != '53'
    page.fill('#seed', '17')
    page.click('#seeds button')
    assert 'seed=17#shatter' in page.url
    selected = pictures()
    assert selected != [a, b]
    page.emulate_media(reduced_motion='reduce')
    page.reload()
    page.wait_for_selector('#chapters [aria-current]')
    assert page.inner_text('#play') == '재생'
    assert stop(26) == selected
    page.select_option('#speed', '.25')
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#frame").value)>27')
    assert not errors, errors
    print('PASS ice impact: full elevation, references, ring angles, burst, spatial block and legacy shatter, controls, 7 widths, backgrounds, seeds and playback')
