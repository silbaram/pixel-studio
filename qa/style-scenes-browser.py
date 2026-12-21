"""Check the stage 5 art, timing controls and the actual 480 x 216 battle canvases."""
import os
from pathlib import Path

from browser_tools import chromium, studio_server

out = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT") or "artifacts/style-scenes")
out.mkdir(parents=True, exist_ok=True)
errors = []
scenes = ["fireball", "ice", "lightning", "shield", "smoke"]
poses = [[2, 18, 38, 53], [2, 16, 20, 33], [10, 13, 19, 25], [3, 18, 43, 59], [0, 4, 17, 33]]
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1180, "height": 960}, device_scale_factor=1,
                            reduced_motion="reduce")
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(8000)
    page.goto(base + "/tools/style-lab/index.html")
    page.click('a[href*="style-scenes"]')
    page.wait_for_selector('#loading', state='hidden')
    assert not errors, errors
    assert page.locator("#play").inner_text() == "재생"
    page.evaluate("""async()=>{
      window.goals=await Promise.all(['targets','targets-retro','scenes-detail','scenes-retro'].map(async file=>{
        const img=new Image();
        img.src='../../docs/archive/design-system/'+file+'.png';
        await img.decode();
        return img;
      }));
      window.matchTarget=(row,col,bright)=>goals.every((img,i)=>{
        if(bright&&i>=2)return true;
        const c=document.createElement('canvas');
        c.width=176;c.height=144;
        c.getContext('2d').drawImage(img,176*col,144*row,176,144,0,0,176,144);
        const a=c.getContext('2d').getImageData(0,0,176,144).data;
        const b=document.querySelectorAll('#pairs canvas')[[0,2,1,3][i]].getContext('2d').getImageData(0,0,176,144).data;
        return a.every((v,j)=>v===b[j]||(j%4!==3&&a[j|3]<255&&Math.abs(v-b[j])<=1));
      });
    }""")

    def choose(name):
        page.click('nav a[href="#' + name + '"]')
        page.wait_for_selector('nav [aria-current][href="#' + name + '"]')

    def jump(n):
        page.click(f'#marks button[data-at="{n}"]')
        assert page.locator('#time').input_value() == str(n)
        assert page.locator('#play').inner_text() == '재생'

    def data(selector):
        return page.locator(selector).evaluate_all("cs=>cs.map(c=>c.toDataURL())")

    def visible():
        return page.locator('#pairs canvas').evaluate_all("""cs=>[cs[1],cs[3]].map(c=>{
          const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          return new Set(new Uint32Array(d.buffer)).size>1;
        })""")

    for row, name in enumerate(scenes):
        choose(name)
        assert all(c.bounding_box()['width'] == 480 for c in page.locator('#battle canvas').all())
        for bright in (False, True):
            page.locator('#bright').set_checked(bright)
            page.locator('#time').fill(page.locator('#time').get_attribute('max'))
            assert visible() == [False, False]
            background = data('#battle canvas')
            for col, n in enumerate(poses[row]):
                jump(n)
                assert visible() == [True, True], (name, col)
                assert page.evaluate(f'matchTarget({row},{col},{int(bright)})'), (name, col, n, page.locator('#pairs span').first.inner_text())
                stage = data('#battle canvas')
                assert stage[0] != stage[1] and all(a != b for a, b in zip(stage, background))
                if name == 'shield' and col in [1, 2]:
                    assert page.locator('#battle canvas').evaluate_all("""cs=>cs.every(c=>{
                      const ctx=c.getContext('2d');
                      const d=ctx.getImageData(332,124,12,31).data;
                      return new Set(new Uint32Array(d.buffer)).size>6;
                    })""")
                if name == 'lightning' and col == 1:
                    assert len(set(data('#samples canvas'))) == 3
                if col == [1, 2, 1, 2, 2][row]:
                    page.screenshot(path=out / (name + ('-bright' if bright else '-dark') + '.png'), full_page=True)
        page.locator('#bright').uncheck()
        jump(poses[row][1])
        page.locator('#mono').check()
        page.locator('#unlit').check()
        assert visible() == [True, True]
        page.locator('#pairs').screenshot(path=out / (name+'-mono.png'))
        page.locator('#unlit').uncheck()
        page.locator('#mono').uncheck()
        page.select_option('#scenario','cancel')
        stop = int(page.locator('#marks button').last.get_attribute('data-at'))
        jump(stop)
        assert visible() == [False, False] and '취소' in page.locator('#event').inner_text()
        page.click('#prev')
        assert visible() == [True, True]
        page.click('#next')
        assert visible() == [False, False]
        if name != 'smoke':
            page.select_option('#scenario','miss')
            page.locator('#marks').get_by_text('빗나감').click()
            assert visible() == ([True, True] if name == 'shield' else [False, False])
            assert not page.locator('#trial').is_visible()
        page.select_option('#scenario','normal')
    choose('fireball')
    for scenario, n in [('near',5),('normal',36),('far',66)]:
        page.select_option('#scenario',scenario)
        jump(n)
        assert '접촉 +0f' in page.locator('#event').inner_text()
        assert len(set(data('#samples canvas'))) == 2
        ref = data('#pairs canvas')
        page.click('#prev')
        assert '비행 중' in page.locator('#event').inner_text()
        page.click('#next')
        assert ref == data('#pairs canvas')
    page.select_option('#scenario','normal')
    jump(18)
    ref = data('#pairs canvas')
    page.locator('#unlit').check()
    unlit = data('#pairs canvas')
    assert ref[1] != unlit[1] and ref[3] == unlit[3]
    page.locator('#unlit').uncheck()
    page.locator('#mono').check()
    assert page.locator('#battle figure div').first.evaluate("c=>getComputedStyle(c).filter") == 'grayscale(1)'
    page.screenshot(path=out / 'grayscale.png', full_page=True)
    page.locator('#mono').uncheck()
    page.select_option('#seed','73')
    jump(18)
    assert data('#pairs canvas')[1] != ref[1]
    page.select_option('#seed','5')
    jump(18)
    assert data('#pairs canvas') == ref
    page.select_option('#speed','.25')
    page.click('#play')
    page.wait_for_function("document.querySelector('#time').value!=='18'")
    page.click('#play')
    assert page.locator('#play').inner_text() == '재생'
    for zoom in (1,2,3):
        page.click(f'[data-zoom="{zoom}"]')
        assert all(c.bounding_box()['width']==zoom*176 for c in page.locator('#pairs canvas').all())
    for w in (1024, 800, 700, 412, 375, 320):
        page.set_viewport_size({'width':w,'height':820})
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
        assert page.locator('canvas').evaluate_all('cs=>cs.every(c=>c.clientWidth<=c.parentNode.clientWidth)'),w
        if w == 375:
            page.screenshot(path=out / 'mobile.png',full_page=True)
    assert not errors, errors
    print('PASS 40 target poses and battle views on both backgrounds, scenarios, seed, zoom, playback and mobile')
