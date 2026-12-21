"""Read-only ice reference, frame playback, native pixel sizing and guide links."""
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1240, 'height': 940}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(6000)
    page.goto(base + '/docs/design-system/materials.html?axis=trio3#ice')
    page.click('#source')
    page.wait_for_selector('#chapters [aria-current=page]')
    assert page.url.endswith('/ice-guide.html#orb')
    views = {'shatter': ('시점 3차', 'ice-spikes.html'), 'burst': ('시점 2차', 'ice-impact.html'),
             'block': ('블록 파쇄 2차', 'ice-impact.html')}
    for key, mark in [('orb', 15), ('spikes', 30), ('trail', 12), ('shatter', 51), ('burst', 8), ('block', 26)]:
        page.click('#chapters [href="#' + key + '"]')
        page.wait_for_selector('#chapters [aria-current=page][href="#' + key + '"]')
        page.click('[data-frame="' + str(mark) + '"]')
        assert page.input_value('#frame') == str(mark)
        assert page.inner_text('#play') == '재생'
        if key in ('spikes', 'shatter'):
            assert '가시 5차' in page.inner_text('#scope')
        if key == 'spikes':
            # The seed-5 fifth paint has 176 white body pixels at frame 30.
            assert page.locator('canvas').last.evaluate('''c=>{
                const data=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
                return new Uint32Array(data.buffer).filter(v=>v===0xffffffff).length
                    ===176*(c.height/96)**2;
            }''')
        def pictures():
            return page.locator('canvas').evaluate_all('els=>els.map(c=>c.toDataURL())')
        dark = pictures()
        assert len(set(dark)) == 3, key
        assert page.is_visible('#glow') == (key in views or key == 'orb')
        assert page.is_visible('#comparison') == (key in views)
        if key in views:
            scope, target = views[key]
            assert scope in page.inner_text('#scope')
            assert target in page.get_attribute('#comparison', 'href')
            assert page.locator('#pictures figcaption').all_text_contents() == ['측면 0°', '사선 45°', '탑뷰 90°']
            page.click('#glow')
            assert page.input_value('#frame') == str(mark)
            assert '가산광 켬' in page.inner_text('#display') and pictures() != dark
            page.click('#glow')
            assert dark == pictures()
        page.click('#light')
        assert all(a != b for a, b in zip(pictures(), dark))
        page.click('#light')
        assert dark == pictures()
        if key == 'orb':
            page.click('[data-frame="30"]')
            quiet = pictures()
            assert dark[:2] == quiet[:2] and dark[2] != quiet[2]
            page.click('[data-frame="15"]')
        if key == 'trail':
            assert '잔상 3차' in page.inner_text('#scope')
            assert page.locator('#pictures figcaption').all_text_contents() == ['결정면', '이동 반사', '냉기와 서리']
            page.click('[data-frame="17"]')
            planes, reflected, frost = pictures()
            assert planes == reflected and frost != reflected
            page.click('[data-frame="12"]')
        for width in (320, 390, 481, 650, 801, 881, 1240, 1340):
            page.set_viewport_size({'width': width, 'height': 940})
            page.wait_for_function('''() => [...document.querySelectorAll('canvas')].every(
                c=>c.width===c.clientWidth && c.height===c.clientHeight)''')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (key, width)
            if page.is_visible('#scale'):
                previous = page.inner_text('#settings')
                page.click('#scale')
                assert previous != page.inner_text('#settings')
                page.click('#scale')
                assert previous == page.inner_text('#settings')
            assert page.evaluate('''() => [...document.querySelectorAll('canvas')].every(c=>{
                const {width:w,height:h}=c;
                const pixels=new Uint32Array(c.getContext("2d").getImageData(0,0,w,h).data.buffer);
                return pixels.every((v,i)=>(i%w>0 && i%w<w-1 && i>w && i<w*(h-1)) || v===0xff221710)
            })'''), (key, width)
        page.click('#play')
        page.wait_for_function('''() => Number(document.querySelector('#frame').value)
             === Number(document.querySelector('#frame').min)''')
    page.go_back()
    page.wait_for_selector('#chapters [aria-current=page][href="#burst"]')
    page.emulate_media(reduced_motion='reduce')
    page.set_viewport_size({'width': 390, 'height': 840})
    page.reload()
    page.wait_for_selector('#marks button')
    assert page.inner_text('#play') == '재생'
    assert '1배' in page.inner_text('#settings')
    for key, target in [('burst', '#burst'), ('block', '#shatter')]:
        page.click('#chapters [href="#' + key + '"]')
        page.wait_for_selector('#chapters [aria-current=page][href="#' + key + '"]')
        page.click('#comparison')
        page.wait_for_selector('#chapters [aria-current=page][href="' + target + '"]')
        assert page.get_attribute('#guide', 'href') == './ice-guide.html#' + key
        page.click('#guide')
        page.wait_for_selector('#chapters [aria-current=page][href="#' + key + '"]')
    assert not errors, errors
    print('PASS ice guide: five forms, six scenes, three cameras, widths 320-1340, playback, glow and sizing')
