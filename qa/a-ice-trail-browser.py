"""Live ice trail comparison. Exercise the three paths at native and enlarged sizes."""
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1240, 'height': 900}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(6000)
    page.goto(base + '/docs/design-system/ice-guide.html#trail')
    page.click('a[href="./ice-trail.html"]')
    page.wait_for_selector('[href="#solo"][aria-current]')
    page.wait_for_function('Number(document.querySelector("#frame").value)>6')

    def pictures():
        return page.locator('canvas').evaluate_all('els=>els.map(c=>c.toDataURL())')

    def freeze(n):
        page.click('[data-frame="' + str(n) + '"]')
        assert page.input_value('#frame') == str(n)
        assert page.inner_text('#play') == '재생'
        return pictures()

    def margins():
        return page.locator('canvas').evaluate_all('''els=>els.every(c=>{
            const {width:w,height:h}=c;
            const p=new Uint32Array(c.getContext('2d').getImageData(0,0,w,h).data.buffer);
            return w===c.clientWidth && h===c.clientHeight && p.some(v=>v!==p[0]) &&
                p.every((v,i)=>v===p[0]||(i>w&&i<w*(h-1)&&i%w>0&&i%w<w-1));
        })''')

    for route, mark, end in [('solo', 3, 35), ('normal', 21, 35), ('bend', 26, 41)]:
        page.click('[href="#' + route + '"]')
        page.wait_for_selector('[aria-current][href="#' + route + '"]')
        assert page.get_attribute('#frame', 'max') == str(end)
        assert page.input_value('#pairing') == 'frost'
        second, third = freeze(mark)
        assert second != third and page.is_visible('#coldNotes')
        page.click('#glint')
        left, cold = pictures()
        assert left == second and cold not in (second, third)
        page.click('#whole')
        assert pictures() == [second, third]
        page.select_option('#pairing', 'steady')
        assert page.is_visible('#steadyNotes') and not page.is_visible('#coldNotes')
        candidate, stable = freeze(mark)
        assert candidate != stable and stable == second
        page.click('#glint')
        base, fixed = pictures()
        assert base != candidate and fixed != stable
        if route == 'solo':
            def root_pixels():
                return page.locator('canvas').evaluate_all('''els=>els.map(c=>{
                    const x=Math.round(c.width/2+41)-24;
                    const y=Math.round(c.height/2)-12;
                    return Array.from(c.getContext("2d").getImageData(x,y,25,25).data);
                })''')
            before = root_pixels()
            freeze(7)
            after = root_pixels()
            assert before[0] != after[0] and before[1] == after[1]
            freeze(mark)
        page.select_option('#pairing', 'first')
        original, first = pictures()
        assert first == candidate and first != original
        page.click('#glint')
        assert pictures() == [base, candidate]
        page.select_option('#pairing', 'original')
        assert pictures() == [original, stable]
        page.click('#glint')
        assert pictures() == [fixed, stable]
        if route == 'solo':
            assert len(set(freeze(17))) == 1
            freeze(mark)
        page.select_option('#pairing', 'steady')
        page.click('#glint')
        assert pictures() == [base, fixed]
        page.click('#whole')
        assert pictures() == [candidate, stable]
        page.select_option('#pairing', 'frost')
        assert pictures() == [second, third] and 'pair=frost' in page.url
        page.select_option('#pairing', 'chill')
        assert page.is_visible('#chillNotes') and not page.is_visible('#coldNotes')
        assert not page.is_visible('#steadyNotes') and 'pair=chill' in page.url
        frost, fourth = pictures()
        assert frost == third and fourth not in (second, third)
        assert page.inner_text('#rightLabel').startswith('4차')
        page.click('#glint')
        mist3, mist4 = pictures()
        assert mist3 == cold and mist4 not in (cold, fourth)
        page.click('#whole')
        assert pictures() == [third, fourth]
        page.click('#light')
        assert all(a != b for a, b in zip(pictures(), [third, fourth]))
        page.click('#light')
        page.select_option('#pairing', 'frost')
        assert pictures() == [second, third] and page.is_visible('#coldNotes')
        page.click('#mono')
        assert all(a != b for a, b in zip(pictures(), [second, third]))
        page.click('#mono')
        page.click('#light')
        assert all(a != b for a, b in zip(pictures(), [second, third]))
        page.click('#light')
        assert pictures() == [second, third]
        for width in (320, 390, 630, 631, 800, 960, 1240):
            page.set_viewport_size({'width': width, 'height': 900})
            page.wait_for_function('() => [...document.querySelectorAll("canvas")].every(c=>c.width===c.clientWidth)')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
            assert margins(), (width, route)
            page.click('#scale')
            assert page.inner_text('#scale') == '1배로 보기'
            assert margins(), (width, route, 'zoom')
            page.click('#scale')

    reference = freeze(26)
    page.fill('#seed', '4294967296')
    page.click('#seeds button')
    assert page.locator('#seed').evaluate('e=>!e.validity.valid')
    page.click('#random')
    assert page.input_value('#seed') != '53'
    page.fill('#seed', '5')
    page.click('#seeds button')
    assert 'seed=5#bend' in page.url and pictures() != reference
    current = pictures()
    page.emulate_media(reduced_motion='reduce')
    page.reload()
    page.wait_for_selector('[href="#bend"][aria-current]')
    assert page.inner_text('#play') == '재생'
    assert freeze(26) == current
    page.select_option('#speed', '.25')
    page.click('#play')
    page.wait_for_function('Number(document.querySelector("#frame").value)>27')
    assert not errors, errors
    print('PASS ice trail: frost and chill isolation, all five pairs, seed, seeking, playback, three routes, 7 viewport widths')
