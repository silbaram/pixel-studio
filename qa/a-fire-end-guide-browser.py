"""Verify the default guide, preserved links, raster seams and timed overlaps."""
from browser_tools import chromium, studio_server

GAPS = """scale => [...document.querySelectorAll('#panels canvas')].map(c=>{
  const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  const step=4*scale*c.width, occupied=i=>a[i]!==a[0]||a[i+1]!==a[1]||a[i+2]!==a[2];
  let gaps=0;
  for(let y=scale;y<c.height-scale;y+=scale)for(let x=0;x<c.width;x+=scale){
    const i=4*(x+y*c.width);
    if(!occupied(i)&&occupied(i-step)&&occupied(i+step))gaps++;
  }
  return gaps;
})"""

with studio_server(isolated=True) as base, chromium() as browser:
    p = browser.new_page(viewport={'width':1280,'height':940}, device_scale_factor=1)
    errors = []
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    p.set_default_timeout(12000)
    url = base + '/docs/design-system/fire-end.html?loop=0&seed='

    def show(view, seed=53):
        p.goto(url + str(seed) + '&frame=0' + ('&view='+view if view else ''))
        p.wait_for_selector('#panels canvas')

    def seek(n):
        p.eval_on_selector('#frame', "(e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))}", n)

    def play(last):
        assert p.input_value('#speed') == '1'
        p.click('#restart')
        p.wait_for_function("last=>+document.querySelector('#frame').value===last",arg=last)
        assert p.inner_text('#play') == '다시 재생'

    def marked():
        return p.eval_on_selector_all('#panels figure', "fs=>fs.map(f=>!!f.querySelector('.chosen'))")

    def pictures(n):
        seek(n)
        return p.eval_on_selector_all('#panels canvas', 'cs=>cs.map(c=>c.toDataURL())')

    def endings():
        # Two- and three-column canvases differ in width. Align the contact
        # point at native scale before comparing the full 264 x 256 sprite.
        seek(37)
        return p.eval_on_selector_all('#panels canvas', """cs=>cs.map(c=>{
          const tile=document.createElement('canvas'), w=c.width;
          tile.width=264;tile.height=256;
          const x=Math.round(Math.min(w-132,(w+Math.min(268,w-170))/2));
          tile.getContext('2d').drawImage(c,132-x,0);
          return tile.toDataURL();
        })""")

    show('')
    assert p.get_attribute('[data-view="guide"]','aria-pressed') == 'true'
    assert p.locator('#standards button').count() == 7 and marked()==[True, True, True]
    selected = endings()
    for i, v in enumerate(['hit2','expire2','cancel3']):
        show(v)
        assert marked()[-1] and selected[i] == endings()[-1], v
    for view, compare in [('contact','hit2'),('drift','expire2'),('pull','cancel3'),
                          ('cool','wake'),('single','rapid'),('repeat','rapid')]:
        p.click('[data-view="'+view+'"]')
        assert all(marked()) and 'view='+compare in p.get_attribute('#compareLink','href')
        if view=='cool':
            assert p.input_value('#layer') == 'wake'
            a,b,c=pictures(39)
            assert a!=b and b!=c
            assert len(set(pictures(51)))==1
        if view=='repeat':
            assert p.input_value('#rate')=='3' and p.get_attribute('#frame','max')=='90'
            seek(45)
            assert '표적 13%' in p.inner_text('#panels small')
            p.select_option('#rate','2')
            assert p.get_attribute('#frame','max')=='105'
        if view=='single':
            assert p.get_attribute('#frame','max')=='96' and p.locator('#rate').is_hidden()
    for view, chosen in [('end',[0,0,0]),('wake',[0,0,1]),('wake&reason=cancel',[0,0,0]),
                         ('hit',[0,0]),('hit2',[0,1]),('expire2',[0,1]),('cancel2',[0,0]),
                         ('end2',[1,1,0]),('quick',[1,0]),('cancel3',[0,0,1]),('end3',[1,1]),
                         ('quick3',[1,0,0]),('rapid',[1,0,1]),('seams',[0,1])]:
        show(view)
        assert marked()==chosen,(view,marked())
    for seed in (53,5,17,79,3,73):
        show('seams&mode=ink', seed)
        for scale,bg in [(1,'dark'),(2,'light')]:
            if scale==2:
                p.click('#zoom')
            p.select_option('#backdrop',bg)
            if seed in (53,3):
                play(60)
            before,after=[],[]
            for n in range(44,49):
                seek(n)
                a,b=p.evaluate(GAPS,scale)
                before.append(a)
                after.append(b)
            print('canvas gaps',seed,scale,bg,before,after)
            assert sum(after)<sum(before)*.4 and max(after)<=14
        p.click('#zoom')
        a,b = pictures(42)
        assert a==b
        assert len(set(pictures(45)))==2
        assert len(set(pictures(60)))==1

    for rate,last in [(2,141),(3,126)]:
        show('rapid&rate='+str(rate))
        play(last)
        assert '명중 4' in p.inner_text('#phase')
        assert len(set(pictures(last)))==1
        for j in [1,2,3]:
            n=35+j*30//rate
            seek(n)
            text=p.inner_text('#panels figure:last-child small')
            assert ('표적 0% · 다음 탄 <1%' if rate==2 else '표적 13% · 다음 탄 34%') in text
        assert len(set(pictures(42)))==1
        fixed = pictures(35+30//rate)
        show('quick3&rate='+str(rate))
        original = pictures(35+30//rate)
        assert fixed[:2] == original[:2] and fixed[2]!=original[2]

    for w in [320,390,961,1280]:
        p.set_viewport_size({'width':w,'height':920})
        for v in ['guide','cool','seams','rapid']:
            p.click('[data-view="'+v+'"]')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), (v,w)
    assert not errors,errors
    print('PASS fire references, selected links, original views, 1x/2x gaps, both volleys, mobile')
