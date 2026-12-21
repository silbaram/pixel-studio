"""Actual playback and pixel checks for the three matched projectile endings."""
from browser_tools import chromium, studio_server

READ = """() => [...document.querySelectorAll('#panels canvas')].map(c=>{
  const w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data;
  let count=0,white=0,gray=true,edge=false,energy=0;
  for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2];
    if(r===p[0]&&g===p[1]&&b===p[2])continue;
    const x=i/4%w,y=Math.floor(i/4/w);
    if(x===0||y===0||x===w-1||y===h-1)edge=true;
    gray=gray&&r===g&&g===b;
    count++;
    energy+=r+g+b;
    if(Math.min(r,g,b)>240)white++;
  }
  return {count,gray,edge,energy,white}
})"""

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    page.set_default_timeout(9000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    url = base + '/docs/design-system/fire-end.html?view='

    def seek(n):
        page.eval_on_selector('#frame', "(f,v)=>{f.value=v;f.dispatchEvent(new Event('input'))}", n)
        result = page.evaluate(READ)
        assert not any(x['edge'] for x in result), (page.url, result)
        return result

    def capture(side):
        return page.eval_on_selector('#' + side, 'c=>c.toDataURL()')

    def counts(n):
        return [x['count'] for x in seek(n)]

    page.goto(base + '/docs/design-system/materials.html?seed=17&axis=trail2&route=bend&orb=original#fire')
    page.click('#fireEndLink')
    page.wait_for_selector('#panels canvas')
    assert page.input_value('#seed') == '17' and page.input_value('#orb') == 'original'
    assert page.input_value('#route') == 'bend'
    page.goto(url + 'end&seed=53')
    assert page.input_value('#speed') == '1' and page.get_attribute('#zoom', 'aria-pressed') == 'false'
    page.uncheck('#loop')
    page.click('#restart')
    page.wait_for_function("Number(document.querySelector('#frame').value)>=39")
    page.wait_for_function("Number(document.querySelector('#frame').value)>=54")
    assert page.evaluate(READ)[0]['count'] > 0
    page.wait_for_function("document.querySelector('#frame').value==='96'")
    assert counts(96) == [0, 0, 0]
    for route, stop in [('normal', 36), ('near', 5), ('turn', 24), ('bend', 42)]:
        page.select_option('#route', route)
        page.select_option('#mode', 'ink')
        seek(stop-1)
        assert capture('left') == capture('middle') == capture('right')
        page.click(f'[data-frame="{stop}"]')
        assert '종료 순간' in page.inner_text('#phase')
        assert min(counts(stop)) > 0
        assert counts(stop+5)[2] == 0
        assert counts(stop+15)[1:] == [0, 0]
        assert counts(stop+34)[0] > 0
        for orb in ('flow', 'original'):
            page.select_option('#orb', orb)
            page.select_option('#layer', 'effect')
            hit, expiry, cancel = seek(stop)
            assert hit['white'] > 0 and expiry['energy'] > 200000 and cancel['count'] == 0
            assert counts(stop+12)[1] == 0
            page.select_option('#layer', 'all')
    for seed in (53, 5, 17, 79):
        page.goto(url + f'wake&seed={seed}&frame=36&mode=ink')
        assert page.input_value('#layer') == 'wake'
        assert counts(36)[0] == 0
        levels = [counts(n)[2] for n in (36, 41, 47, 51)]
        assert levels[0] > levels[1] > levels[2] > levels[3] == 0
        print(seed, 'visible ink pixels at +0, +5, +11, +15', levels)
        page.select_option('#reason', 'cancel')
        assert counts(41) == [0, 0, 0]
        page.select_option('#reason', 'hit')
        assert counts(47) == [0, 0, 0]
        page.select_option('#layer', 'all')
        assert capture('left') == capture('right')
        old = capture('middle')
        page.reload()
        assert page.input_value('#frame') == '47' and capture('middle') == old
    page.click('[data-view="hit"]')
    page.select_option('#layer', 'effect')
    assert len(counts(35)) == 2
    assert counts(70)[0] == 0 and counts(70)[1] > 0
    for bg in ('light', 'dark'):
        page.select_option('#backdrop', bg)
        for mode in ('color', 'ink', 'mono'):
            page.select_option('#mode', mode)
            for panel in seek(41):
                assert panel['count'] > 0 and panel['gray'] == (mode == 'mono')
    page.click('#zoom')
    seek(84)
    page.click('#zoom')
    page.click('[data-view="end"]')
    page.check('#short')
    assert page.get_attribute('#frame', 'min') == '30' and page.get_attribute('#frame', 'max') == '52'
    page.wait_for_function("Number(document.querySelector('#frame').value)>46")
    page.wait_for_function("Number(document.querySelector('#frame').value)<37")
    seek(36)
    page.click('#prev')
    assert page.input_value('#frame') == '35'
    page.click('#next')
    page.fill('#seed', '4294967295')
    page.click('#seeds button')
    assert 'seed=4294967295' in page.url and page.input_value('#frame') == '36'
    page.set_viewport_size({'width': 320, 'height': 850})
    page.wait_for_function("document.querySelector('#left').width<310")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    seek(42)
    assert not errors, errors
    print('PASS fire endings, native playback, 4 routes, both surfaces, 3 tails, impact, light and mobile')
