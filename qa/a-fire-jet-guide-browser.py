"""Verify the chosen jet against the original comparison in Chrome."""
from browser_tools import chromium, studio_server

# Compare the canvas bytes, including background and alpha, independently of
# PNG encoding, captions, zoom and the display's device pixel ratio.
DIGEST = """async frames=>{
  const f=document.querySelector('#frame');
  const canvas=document.querySelector('.pair figure:last-child canvas');
  const ctx=canvas.getContext('2d'), results=[];
  for(const n of frames){
    f.value=n;
    f.dispatchEvent(new Event('input'));
    if(+f.value!==n)throw Error('Frame clamped: '+n);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    results.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))));
  }
  return results;
}"""
frames=[0,6,18,30,96,120,144,190,191,192,206,224,230,239,248,256,263,264,
        270,272,278,282,288,294,296,308,317,325,336]

with studio_server(isolated=True) as base, chromium() as browser:
    p=browser.new_page(viewport={'width':1280,'height':960},device_scale_factor=1)
    p.set_default_timeout(15000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    root=base+'/docs/design-system/'
    def check(view):
        p.wait_for_selector('#views a[aria-current]')
        assert p.input_value('#view')==view,p.url
        single=view in ('guide','example')
        assert p.locator('.pair canvas').count()==(1 if single else 2)
        assert p.locator('#leftLabel .chosen').count()==int(single)
        assert p.locator('#rightLabel .chosen').count()==int(view in ('second','smoke'))
    def show(query,view):
        p.goto(root+'fire-jet.html'+query)
        check(view)

    show('','example')
    assert p.input_value('#speed')=='1' and p.input_value('#layer')=='all'
    assert p.locator('#left').evaluate('c=>c.width===c.clientWidth&&c.width===240')
    p.wait_for_function("()=>+document.querySelector('#frame').value>15")
    p.click('#guideLink')
    check('guide')
    p.click('#turnLink')
    p.wait_for_selector('#marks [data-frame="239"][aria-pressed=true]')
    assert p.input_value('#seed')=='53'
    p.click('#coolLink')
    p.wait_for_selector('#marks [data-frame="278"][aria-pressed=true]')
    assert p.input_value('#seed')=='5' and p.input_value('#backdrop')=='light'
    p.click('#exampleLink')
    check('example')
    assert p.input_value('#frame')=='278' and p.input_value('#seed')=='5'
    p.click('#compareLink')
    check('second')
    assert p.input_value('#frame')=='278' and p.input_value('#backdrop')=='light'
    for view in ['guide','original','motion','cooling','smoke','second','example']:
        p.select_option('#view',view)
        check(view)
        assert p.input_value('#frame')=='278'
        p.reload()
        check(view)

    for link,view in [('jetGuideLink','guide'),('jetExampleLink','example'),
                      ('jetLink','original'),('jetSecondLink','second')]:
        p.goto(root+'materials.html?seed=17#fire')
        p.click('#'+link+'[href]')
        check(view)
        assert p.input_value('#seed')=='17'
    for segment in ['full','start','loop','turn','end']:
        show('?segment='+segment+'&seed=53','original')
        assert p.locator('#views [aria-current]').get_attribute('data-segment')==segment

    for seed in [53,5,17,79,3,73]:
        for mode,bg in [('color','dark'),('color','light'),('mono','light'),('ink','dark')]:
            params=f'&segment=full&seed={seed}&mode={mode}&backdrop={bg}&frame=0'
            show('?view=second'+params,'second')
            approved=p.evaluate(DIGEST,frames)
            assert approved[frames.index(96)]==approved[frames.index(192)]
            assert len(set(map(tuple,approved)))>20
            for view in ['guide','example']:
                show('?view='+view+params,view)
                assert p.input_value('#mode')==mode and p.input_value('#backdrop')==bg
                assert p.input_value('#layer')=='all'
                current=p.evaluate(DIGEST,frames)
                for n,a,b in zip(frames,approved,current):
                    assert a==b,(n,view,mode,bg,seed)
        print('RGBA match',seed,len(frames)*4,'conditions per view')

    show('?view=guide&segment=loop&seed=53','guide')
    p.wait_for_function("()=>+document.querySelector('#frame').value>178")
    p.wait_for_function("()=>+document.querySelector('#frame').value<110")
    p.click('#views a[data-segment=end]')
    p.wait_for_selector('#views [data-segment=end][aria-current]')
    check('guide')
    p.uncheck('#loop')
    p.wait_for_selector('#marks [data-frame="336"][aria-pressed=true]')
    p.click('#zoom')
    assert p.locator('#left').evaluate('c=>c.clientWidth===480')
    for w in [320,390,768,1280]:
        p.set_viewport_size({'width':w,'height':910})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    assert not errors,errors
    print('PASS jet guide, default, landing links, selection, retained comparisons, playback and responsive layout')
