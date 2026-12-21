"""Check the actual fire comparison at 1x, with both captured and playing frames."""
from browser_tools import chromium, studio_server

# Measure the apparent screen translation of the wake, not the motion of
# the head. At this viewport the camera is fixed. Use the same window and
# the same display settings for the two panels, including the dark background.
DRIFT = """() => {
    const f=document.querySelector('#frame'),canvases=['left','right'].map(id=>document.getElementById(id))
    const motion=[[],[]],L=rgb=>.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
    const frame=()=>canvases.map(c=>{const ctx=c.getContext('2d'),rgba=ctx.getImageData(0,c.height/2-18,c.width,37).data;return Float32Array.from({length:rgba.length/4},(_,i)=>L(rgba.subarray(4*i,4*i+3)))})
    let last=frame()
    for(let n=12;n<=35;n++){
      f.value=n; f.dispatchEvent(new Event('input'))
      const current=frame()
      for(const [j,c] of canvases.entries()){
        const x=Math.round(c.width/2)+Math.round((n-1)*268/36)+80-213
        let best=Infinity,move;
        for(let q=-3;q<=8;q++){
          let err=0
          for(let y=0;y<37;y++)for(let d=22;d<=60;d++){
            const k=y*c.width+x-d;err+=Math.abs(last[j][k]-current[j][k+q]);
          }
          if(err<best){best=err;move=q}
        }
        motion[j].push(move)
      }
      last=current
    }
    return motion.map(a=>[a.reduce((s,n)=>s+n,0)/24,Math.min(...a),Math.max(...a),a.filter(n=>n>1.5).length])
  }"""

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    url = base + '/docs/design-system/materials.html?axis=trail2&orb=flow&route='

    def capture(side):
        return page.locator('#' + side).evaluate('c=>c.toDataURL()')

    for route, stop in [('normal', 35), ('bend', 41)]:
        page.goto(url + route + '&seed=53#fire')
        page.wait_for_selector('#fireStep:visible')
        assert page.input_value('#speed') == '1'
        assert page.input_value('#fireStep') == 'compare'
        assert page.input_value('#fireOrb') == 'flow'
        assert page.get_attribute('#frame', 'max') == str(stop)
        assert page.get_attribute('#zoom', 'aria-pressed') == 'false'
        page.wait_for_function('Number(document.querySelector("#frame").value)>25')
        page.wait_for_function('Number(document.querySelector("#frame").value)<6')
        page.click('[data-frame="29"]' if route == 'bend' else '[data-frame="17"]')
        first, second = capture('left'), capture('right')
        assert first != second
        page.select_option('#fireStep', 'shape')
        assert first == capture('left') and 'step=shape' in page.url
        shaped = capture('right')
        page.select_option('#fireStep', 'flow')
        assert shaped == capture('left') and 'step=flow' in page.url
        moving = capture('right')
        assert shaped != moving
        page.reload()
        page.wait_for_selector('#fireStep:visible')
        assert page.input_value('#fireStep') == 'flow'
        assert moving == capture('right')
        page.select_option('#fireStep', 'finish')
        assert moving == capture('left') and second == capture('right')
        page.select_option('#fireStep', 'compare')
        assert 'step=' not in page.url and second == capture('right')
        page.click('[data-fire=trail]')
        assert page.is_hidden('#fireStep') and 'axis=trail&' in page.url
        page.click('[data-frame="29"]' if route == 'bend' else '[data-frame="17"]')
        assert first == capture('right')

    for seed in (53, 5, 17, 79, 3, 73):
        page.goto(url + 'normal&frame=11&seed=' + str(seed) + '#fire')
        page.wait_for_selector('#fireStep:visible')
        first, second = page.evaluate(DRIFT)
        print(f'Seed {seed} apparent px/frame {first[0]:.2f} -> {second[0]:.2f}, range {second[1]}..{second[2]}')
        assert 3 < first[0] < 5 and 0 <= second[0] <= 1.5
    page.click('[data-route=solo]')
    page.click('[data-frame="17"]')
    page.select_option('#fireStep', 'flow')
    assert capture('left') == capture('right')
    assert '제자리' in page.inner_text('#question')
    page.select_option('#fireStep', 'compare')
    page.select_option('#fireOrb', 'original')
    page.select_option('#backdrop', 'light')
    page.select_option('#mode', 'mono')
    assert capture('left') != capture('right')
    page.select_option('#fireOrb', '0')
    page.click('[data-route=bend]')
    page.click('[data-frame="29"]')
    for width in (320, 390, 620, 810, 1280):
        page.set_viewport_size({'width':width,'height':850})
        page.wait_for_function('() => document.querySelector("#left").width === document.querySelector("#left").parentElement.clientWidth')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        page.click('#zoom')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        page.click('#zoom')
    assert not errors, errors
    print('PASS fire wake: playback, 4 comparisons, heading, saved URLs, 1x canvas motion and 320–1280px layouts')
