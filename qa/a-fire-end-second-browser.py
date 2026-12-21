"""Compare the actual canvases at 1x, including real-time playback and the smoke tail."""
from browser_tools import chromium, studio_server

READ = """() => [...document.querySelectorAll('#panels canvas')].map(c=>{
  const w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data;
  let count=0,gray=true,edge=false,sum=0,x=0,y=0;
  for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2];
    if(r===p[0]&&g===p[1]&&b===p[2])continue;
    const px=i/4%w,py=Math.floor(i/4/w);
    if(px===0||py===0||px===w-1||py===h-1)edge=true;
    gray=gray&&r===g&&g===b;
    count++;x+=px;y+=py;
    sum+=Math.max(0,.2126*(r-p[0])+.7152*(g-p[1])+.0722*(b-p[2]));
  }
  return {count,gray,edge,sum:Math.round(sum),x:x/count,y:y/count}
})"""

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    url = base + '/docs/design-system/fire-end.html?view='

    def open_view(params):
        page.goto(url + params)
        page.wait_for_selector('#panels canvas')

    def seek(n):
        page.eval_on_selector('#frame', "(f,v)=>{f.value=v;f.dispatchEvent(new Event('input'))}", n)
        result = page.evaluate(READ)
        assert not any(x['edge'] for x in result), (page.url, result)
        return result

    def pixels():
        return page.eval_on_selector_all('#panels canvas', 'a=>a.map(c=>c.toDataURL())')

    def play_to_end(last):
        page.click('#restart')
        page.wait_for_function("n=>Number(document.querySelector('#frame').value)===n", arg=last)
        assert page.inner_text('#play') == '다시 재생'
        assert all(p['count'] == 0 for p in page.evaluate(READ))

    open_view('hit2&seed=53&loop=0')
    assert page.input_value('#speed') == '1' and page.get_attribute('#zoom', 'aria-pressed') == 'false'
    play_to_end(96)
    for seed in (53, 5, 17, 79, 3, 73):
        page.fill('#seed', str(seed))
        page.click('#seeds button')
        samples = [seek(n) for n in (35, 36, 37, 38)]
        left, right = ([f[i]['sum'] for f in samples] for i in (0, 1))
        assert left[1] < left[0] and right[0] < right[1] < right[2] > right[3]
        print('seed', seed, '35..38 brightness', left, right)
        for n in (35, 43, 58, 84, 96):
            seek(n)
            a, b = pixels()
            assert a == b
    for route, stop in [('normal', 36), ('near', 5), ('turn', 24), ('bend', 42)]:
        for orb in ('flow', 'original'):
            open_view(f'hit2&route={route}&orb={orb}&frame={stop}&seed=53')
            page.select_option('#mode', 'ink')
            before, at = seek(stop-1), seek(stop)
            assert at[0]['count'] < before[0]['count'] and at[1]['count'] > before[1]['count']
            print(route, orb, 'ink area', before[0]['count'], at[0]['count'], at[1]['count'])
            page.click('[data-view="expire2"]')
            page.select_option('#layer', 'effect')
            center = [seek(stop+j)[1] for j in (0, 1, 5)]
            xs = [q['x'] for q in center]
            assert xs[0] < xs[1] < xs[2] and xs[1]-xs[0] > (xs[2]-xs[1])/4
            if route == 'bend':
                assert center[2]['y'] > center[0]['y']
            assert center[0]['count'] > center[2]['count'] and seek(stop+12)[1]['count'] == 0
            page.click('[data-view="cancel2"]')
            page.select_option('#layer', 'effect')
            sample = [seek(stop+j) for j in range(4)]
            assert not any(p[0]['count'] for p in sample)
            a, b, c, d = [p[1]['count'] for p in sample]
            assert a > b > c > d == 0
            page.select_option('#layer', 'all')
            assert all(f['count'] == 0 for f in seek(stop+5))
    for v in ('hit2', 'expire2', 'cancel2', 'end2', 'quick'):
        open_view(v + '&frame=36&seed=53')
        for bg in ('dark', 'light'):
            page.select_option('#backdrop', bg)
            for mode in ('color', 'ink', 'mono'):
                page.select_option('#mode', mode)
                for p in seek(36):
                    assert p['count'] and p['gray'] == (mode == 'mono')
        if v == 'quick':
            seek(36)
            a, b = pixels()
            assert a == b
            a, b = seek(60)
            assert a['count'] and not b['count']
    open_view('cancel2&short=1&seed=53&loop=0')
    for display in ('pair', 'right', 'left'):
        page.select_option('#display', display)
        assert page.locator('#panels canvas').count() == (2 if display == 'pair' else 1)
        play_to_end(52)
        seek(36)
        snapshot = pixels()
        page.reload()
        assert page.input_value('#display') == display and pixels() == snapshot
    open_view('hit2&short=1&frame=36')
    assert page.is_visible('#limit')
    page.uncheck('#short')
    assert page.is_hidden('#limit') and page.get_attribute('#frame', 'max') == '96'
    page.set_viewport_size({'width': 320, 'height': 850})
    page.wait_for_function("document.querySelector('#left').width<310")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    seek(42)
    seek(84)
    assert not errors, errors
    print('PASS fire ending II: matched playback, solo, paths, flash, drift, cancel, smoke, short burst')
