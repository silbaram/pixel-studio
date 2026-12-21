"""Matched 1x cancellation and timed four-shot volleys in the research viewer."""
from browser_tools import chromium, studio_server

READ = """() => [...document.querySelectorAll('#panels canvas')].map(c=>{
  const w=c.width,h=c.height,ctx=c.getContext('2d'),p=ctx.getImageData(0,0,w,h).data;
  let count=0,gray=true,edge=false,hash=0;
  for(let i=0;i<p.length;i+=4){
    if(p[i]===p[0]&&p[i+1]===p[1]&&p[i+2]===p[2])continue;
    const x=i/4%w,y=Math.floor(i/4/w);
    if(!x||!y||x===w-1||y===h-1)edge=true;
    gray=gray&&p[i]===p[i+1]&&p[i+1]===p[i+2];
    hash=Math.imul(hash^((p[i]<<16)|(p[i+1]<<8)|p[i+2])^i,16777619);
    count++;
  }
  return {w,count,gray,edge,hash}
})"""

with studio_server(isolated=True) as base, chromium() as browser:
    p = browser.new_page(viewport={'width': 1280, 'height': 940}, device_scale_factor=1)
    p.set_default_timeout(12000)
    errors = []
    p.on('pageerror', lambda exc: errors.append(str(exc)))

    def open_view(params):
        p.goto(base + '/docs/design-system/fire-end.html?view=' + params + '&loop=0&frame=0')
        p.wait_for_selector('#panels canvas')
        assert p.input_value('#speed') == '1'
        assert p.get_attribute('#zoom', 'aria-pressed') == 'false'

    def seek(n):
        p.eval_on_selector('#frame', "(e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))}", n)
        items = p.evaluate(READ)
        assert not any(i['edge'] for i in items), (n, items, p.url)
        return items

    def play(last):
        p.click('#restart')
        p.wait_for_function("n=>+document.querySelector('#frame').value===n", arg=last)
        assert p.inner_text('#play') == '다시 재생'

    for route, stop, seed in [('normal', 36, 53), ('turn', 24, 17), ('bend', 42, 53), ('near', 5, 5)]:
        open_view(f'cancel3&route={route}&seed={seed}')
        if route == 'turn':
            p.select_option('#backdrop', 'light')
            p.select_option('#mode', 'mono')
        play(stop+16)
        assert not any(i['count'] for i in p.evaluate(READ))
        assert len(set(i['hash'] for i in seek(stop-1))) == 1
        stages = [seek(stop+j) for j in range(6)]
        assert all(x['gray'] == (route == 'turn') for x in stages[0])
        a, b, c, d, e, f = [s[2]['count'] for s in stages]
        assert a > b > c > d == e == f == 0
        assert all(i['count'] for i in stages[3][:2])
        assert not any(i['count'] for i in stages[5])
        p.select_option('#layer', 'effect')
        for j in range(3):
            left, middle, right = seek(stop+j)
            assert not left['count'] and middle['hash'] == right['hash']
        p.select_option('#layer', 'wake')
        assert seek(stop+3)[2]['count'] == 0
        print('cancel', route, seed, a, b, c, d)

    for side in ['left', 'middle', 'right']:
        open_view('cancel3&seed=53&display='+side+'&short=1')
        assert p.locator('#panels canvas').count() == 1 and p.locator('#'+side).is_visible()
        play(52)
        assert bool(seek(39)[0]['count']) == (side != 'right')
        p.reload()
        p.wait_for_selector('#'+side)
        assert p.input_value('#display') == side and p.input_value('#frame') == '39'

    open_view('end3&seed=53')
    play(52)
    a, b = seek(39)
    assert a['count'] and not b['count']
    for rate, last, seed, mode, bg in [(0,96,53,'color','dark'), (2,141,53,'color','dark'),
                                       (3,126,53,'color','dark'), (3,126,17,'mono','light')]:
        open_view(f'quick3&rate={rate}&seed={seed}&mode={mode}&backdrop={bg}&short=1')
        assert p.get_attribute('#frame', 'max') == str(last)
        assert not p.locator('#focus').is_visible()
        play(last)
        assert ('명중 4' if rate else '명중 1') in p.inner_text('#phase')
        final = seek(last)
        assert len(set(i['hash'] for i in final)) == 1 and final[0]['count'] > 529
        for n in [0, 35, 36, 37, 42]:
            items = seek(n)
            assert len(set(i['hash'] for i in items)) == 1
            assert all(i['w'] >= 384 and i['gray'] == (mode=='mono') for i in items)
        tail = seek(last-36)
        assert tail[0]['count'] > tail[1]['count'] == tail[2]['count'] == final[0]['count']
        if not rate:
            for n in range(43, 60):
                seek(n)
            continue
        p.click('#marks button:text-is("'+str(last-48)+' · +12장")')
        assert p.input_value('#frame') == str(last-48) and '최근 명중 후 12장' in p.inner_text('#phase')
        for i in range(1, 4):
            n = 35+i*(30//rate)
            assert len(set(t['hash'] for t in seek(n))) >= 2
            labels = p.locator('#panels small').all_text_contents()
            print(seed, rate, n, labels)
            if seed == 53 and rate == 3:
                assert '표적 16%' in labels[2] and '다음 탄 34%' in labels[2]
            p.select_option('#pass', 'shots')
            assert len(set(t['hash'] for t in seek(n))) == 1
            p.select_option('#pass', 'residue')
            assert len(set(t['hash'] for t in seek(n))) >= 2
            p.select_option('#pass', 'all')

    p.select_option('#rate', '2')
    assert p.get_attribute('#frame', 'max') == '141'
    p.select_option('#display', 'middle')
    assert len(seek(50)) == 1
    p.click('[data-view="quick"]')
    assert len(seek(36)) == 2 and p.locator('#rate').is_hidden()
    p.click('[data-view="quick3"]')
    for w in [320, 390, 961, 1280]:
        p.set_viewport_size({'width':w,'height':920})
        p.wait_for_timeout(100)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert ('너비 맞춤' in p.inner_text('#phase')) == (w < 1280)
    assert not errors, errors
    print('PASS fire ending III: contraction, solo playback, four owners, breaks, layers, mobile')
