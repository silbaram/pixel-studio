"""Exercise the actual 1x player, including movement, arbitrary seeks and loop wrap."""
from browser_tools import chromium, studio_server

# Measure the displayed pixels. On ink/dark the base row is exactly the support.
SAMPLE = """c => {
    const w=c.width,h=c.height,rgba=c.getContext('2d').getImageData(0,0,w,h).data;
    const [r,g,b]=rgba;
    let count=0,foot=[],upper=[],white=0,gray=true;
    for(let i=0;i<rgba.length;i+=4){
      const [R,G,B]=[rgba[i],rgba[i+1],rgba[i+2]];
      if(R===r&&G===g&&B===b)continue;
      if(R!==G||G!==B)gray=false;
      count++;
      if(Math.min(R,G,B)>240)white++;
      const x=(i/4)%w,y=Math.floor(i/4/w);
      if(y===116)foot.push(x);
      if(y>=85&&y<=93)upper.push(x);
    }
    const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
    return {count,white,gray,width:foot.length,x:mean(foot),top:mean(upper)}
}"""

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    page.set_default_timeout(9000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    url = base + '/docs/design-system/fire-hearth.html?view='

    def open_view(view, params=''):
        page.goto(url + view + params)
        page.wait_for_selector('#views [aria-current]')

    def seek(n):
        page.eval_on_selector('#frame', "(f,n)=>{f.value=n;f.dispatchEvent(new Event('input'))}", n)

    def capture(side='right'):
        return page.eval_on_selector('#' + side, 'c=>c.toDataURL()')

    def sample(side='right'):
        return page.eval_on_selector('#' + side, SAMPLE)

    page.goto(base + '/docs/design-system/materials.html?seed=17#fire')
    page.click('#hearthLink')
    page.wait_for_selector('#views [aria-current]')
    assert page.input_value('#seed') == '17'
    assert page.input_value('#speed') == '1' and page.locator('#right').bounding_box()['width'] == 228
    page.wait_for_function("Number(document.querySelector('#frame').value)>80")
    page.wait_for_function("Number(document.querySelector('#frame').value)<10")
    seek(89)
    page.click('#next')
    assert page.input_value('#frame') == '0'
    page.select_option('#mode', 'ink')
    assert (sample('left')['width'], sample()['width']) == (27, 9)
    page.fill('#seed', '53')
    page.click('#seeds button')
    page.click('[data-view=still]')
    page.wait_for_selector('#angles:visible')
    assert page.input_value('#mode') == 'ink' and page.input_value('#seed') == '53'
    seek(24)
    left, right = capture('left'), capture()
    for angle in (0, 15, 30, 45, 60, 90):
        page.click(f'[data-angle="{angle}"]')
        assert capture() == right
        assert (capture('left') == left) == (angle == 30)
    page.click('#zoom')
    assert page.locator('#right').bounding_box()['width'] == 456

    open_view('move', '&seed=53')
    assert page.input_value('#speed') == '1'
    page.click('#restart')
    for mark in (18, 57, 86, 99, 120, 130, 146, 175):
        page.wait_for_function("n=>Number(document.querySelector('#frame').value)>=n", arg=mark)
        if mark == 175:
            assert sample()['count'] == 0 and sample('left')['count'] > 0
        elif mark <= 120:
            assert sample()['count'] > 100
    assert page.inner_text('#play') == '다시 재생'
    page.click('#play')
    page.wait_for_function("Number(document.querySelector('#frame').value)<20")

    for seed in (53, 5, 17, 79):
        open_view('move', f'&seed={seed}&mode=ink&layer=flame&frame=57')
        middle = sample()
        assert middle['width'] == 9 and middle['x'] - middle['top'] > 9
        seek(99)
        upright = sample()
        assert upright['x'] == 174 and abs(upright['x'] - upright['top']) < 9
        counts = []
        for n in (120, 130, 146):
            seek(n)
            counts.append(sample()['count'])
        assert counts[0] > counts[1] > counts[2] == 0
        page.select_option('#layer', 'ash')
        assert sample()['count'] > 0
        previous = capture()
        page.reload()
        assert page.input_value('#frame') == '146' and capture() == previous
        print(seed, 'lean', round(middle['x'] - middle['top'], 1), 'cooled pixels', counts)

    for view in ('width', 'still', 'move', 'contrast', 'camp', 'torch'):
        open_view(view, '&frame=24&seed=53')
        for background in ('dark', 'light'):
            page.select_option('#backdrop', background)
            for mode in ('color', 'ink', 'mono'):
                page.select_option('#mode', mode)
                left, right = sample('left'), sample()
                assert min(left['count'], right['count']) > 100
                assert left['gray'] == right['gray'] == (mode == 'mono')
                if view == 'contrast' and mode == 'ink':
                    assert left['white'] == 0 and right['white'] > 0
        assert capture() != capture('left')
    page.set_viewport_size({'width': 360, 'height': 800})
    open_view('still', '&frame=37')
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert page.locator('#right').bounding_box()['width'] == 228
    assert not errors, errors
    print('Hearth comparisons OK')
