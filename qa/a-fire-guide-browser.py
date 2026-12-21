"""Check navigation and the actual composited pixels of the unified fire examples."""
from urllib.parse import parse_qs, urlparse
from browser_tools import studio_server, chromium

# The end viewer centres the camera in a flexible panel. Give it the same
# viewport as the native guide tile so no scaling or resampling is involved.
DIGEST="""async ([selector,frames])=>{
  const canvas=document.querySelector(selector),ctx=canvas.getContext('2d');
  const f=document.querySelector('#frame'), hashes=[];
  for(const n of frames){
    f.value=n;f.dispatchEvent(new Event('input'));
    if(+f.value!==n)throw Error('clamped '+n);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    hashes.push([canvas.width,canvas.height,...new Uint8Array(await crypto.subtle.digest('SHA-256',data))]);
  }
  return hashes;
}"""
samples={
    'contact':[0,35,36,37,38,54,76,96], 'drift':[35,36,42,48,52],
    'pull':[35,36,37,38,39], 'cool':[35,36,43,51],
    'single':[0,36,54,70,96], 'repeat':[36,43,44,45,46,47,48,66,90],
    'camp':[0,45,53,89], 'torch':[0,30,57,84,99,120,126,130,136,142,146,158,175],
    'floor':[8,90,102,179,180,202,234], 'wall':[20,113,179,180,190,210,234],
    'jet':[0,6,30,96,191,192,224,239,264,278,296,325,336]
}
with studio_server(isolated=True) as base, chromium() as browser:
    p=browser.new_page(viewport={'width':1280,'height':960},device_scale_factor=1)
    p.set_default_timeout(9000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    root=base+'/docs/design-system/'
    guide=root+'fire-guide.html'
    p.goto(guide)
    p.wait_for_selector('#catalog a[aria-current]')
    assert p.input_value('#picker')=='contact'
    assert p.locator('#catalog .selected').count()==12
    views=p.eval_on_selector_all('#catalog a','as=>as.map(a=>a.dataset.example)')
    assert len(views)==15
    destinations=set()
    for view in views:
        p.click('#catalog [data-example="'+view+'"]')
        assert p.input_value('#picker')==view
        assert p.is_visible('#wakeOnly')==(view=='cool')
        assert p.is_visible('#campControls')==(view=='camp')
        assert (p.inner_text('#status')=='기준작')==(view in samples or view=='flight')
        assert p.input_value('#speed')=='1'
        p.wait_for_function("()=>+document.querySelector('#frame').value>=3")
        p.click('#marks button:nth-child(2)')
        n=p.input_value('#frame')
        assert 'frame='+n in p.url
        p.click('#prev')
        p.click('#next')
        assert p.input_value('#frame')==n
        destinations.update(p.eval_on_selector_all('#links a','as=>as.map(a=>a.href)'))
    for link in sorted(destinations):
        assert p.goto(link).ok
        p.wait_for_selector('canvas')
        before,after=[parse_qs(urlparse(s).query) for s in [link,p.url]]
        for key in ['view','seed','axis','route','angle']:
            if key in before:
                assert before[key]==after.get(key),(key,link,p.url)
    print('Playback, markers and',len(destinations),'detail links OK')

    for route,frames in [('normal',[0,1,12,17,28,35]),('bend',[0,16,21,24,29,41])]:
        p.goto(guide+'?view=flight&seed=53')
        p.select_option('#flightRoute',route)
        native=p.evaluate(DIGEST,['#scene',frames])
        p.locator('#links a').first.click()
        p.wait_for_selector('#fireStep:visible')
        assert 'route='+route in p.url and '기준작' in p.inner_text('#rightLabel')
        p.add_style_tag(content='.pair figure{box-sizing:content-box!important;width:536px!important}')
        p.wait_for_function("()=>document.querySelector('#right').width===536")
        assert native==p.evaluate(DIGEST,['#right',frames]),route
        p.select_option('#fireStep','shape')
        assert '기준작' not in p.inner_text('#rightLabel')+p.inner_text('#status')
        p.click('#fireGuideLink')
        p.wait_for_selector('#flightRoute')
        assert p.input_value('#flightRoute')==route
    count=0
    for opts in ['seed=53','seed=5&backdrop=light','seed=79&mode=mono']:
        for view,frames in samples.items():
            p.goto(guide+'?view='+view+'&frame=0&'+opts)
            native=p.evaluate(DIGEST,['#scene',frames])
            href=p.locator('#links a').first.evaluate('a=>a.href')
            p.goto(href)
            assert int(p.input_value('#frame'))==frames[-1]
            assert p.input_value('#mode')==('mono' if 'mono' in opts else 'color')
            assert p.input_value('#backdrop')==('light' if 'light' in opts else 'dark')
            if view=='cool':
                assert p.input_value('#layer')=='all'
            if 'fire-end.html' in href:
                p.add_style_tag(content='#panels canvas{width:'+str(native[0][0])+'px!important;height:256px!important}')
            check=p.evaluate(DIGEST,['#middle' if view=='cool' else '#left',frames])
            for a,b,n in zip(native,check,frames):
                assert a==b,(view,opts,n,a[:2],b[:2],p.url)
            count+=len(frames)
            assert 'view='+view+'&seed='+opts.split('&')[0].split('=')[1] in p.get_attribute('#fireGuide','href')
    print(count,'RGBA matches plus both flight routes for all twelve approvals')
    p.goto(guide+'?view=cool&seed=53')
    p.wait_for_function("()=>+document.querySelector('#frame').value>=3")
    assert not p.is_checked('#wakeOnly')
    p.check('#wakeOnly')
    assert p.inner_text('#play')=='일시정지'
    p.click('#marks [data-frame="35"]')
    wake=p.evaluate(DIGEST,['#scene',[35]])
    p.uncheck('#wakeOnly')
    assert p.input_value('#frame')=='35' and 'layer=' not in p.url
    assert wake!=p.evaluate(DIGEST,['#scene',[35]])
    p.check('#wakeOnly')
    assert 'layer=wake' in p.url
    p.reload()
    assert p.is_checked('#wakeOnly') and p.input_value('#frame')=='35'
    assert wake==p.evaluate(DIGEST,['#scene',[35]])
    p.locator('#links a').first.click()
    p.wait_for_selector('#middle')
    assert p.input_value('#layer')=='wake' and p.input_value('#frame')=='35'
    p.add_style_tag(content='#panels canvas{width:536px!important;height:256px!important}')
    assert wake==p.evaluate(DIGEST,['#middle',[35]])
    p.click('#fireGuide')
    p.wait_for_selector('#wakeOnly')
    assert p.is_checked('#wakeOnly') and p.input_value('#frame')=='35'
    p.click('#catalog [data-example=drift]')
    assert not p.is_visible('#wakeOnly') and 'layer=' not in p.url
    p.click('#catalog [data-example=cool]')
    assert not p.is_checked('#wakeOnly')
    p.goto(root+'fire-jet.html?view=guide&seed=79&mode=mono&frame=336')
    p.click('#fireGuide')
    p.wait_for_selector('#catalog a[aria-current]')
    assert p.input_value('#picker')=='jet'
    p.click('#rules [data-example=camp]')
    assert p.input_value('#picker')=='camp'
    p.go_back()
    assert p.input_value('#picker')=='jet'
    p.click('#marks [data-frame="278"]')
    p.fill('#seed','5')
    p.click('#seeds button')
    p.select_option('#backdrop','light')
    p.reload()
    assert [p.input_value('#'+key) for key in ['picker','seed','frame','backdrop']]==['jet','5','278','light']
    p.locator('#links a').first.click()
    p.wait_for_selector('#marks [data-frame="278"][aria-pressed=true]')
    assert p.input_value('#backdrop')=='light' and p.input_value('#seed')=='5'
    p.go_back()
    p.wait_for_selector('#catalog [aria-current]')
    p.click('#materials')
    p.wait_for_selector('#fireGuideLink')
    for key in ['smoke','ice','lightning','fire']:
        p.click('#tabs a[href$="#'+key+'"]')
        p.wait_for_selector('#tabs a[aria-current][href$="#'+key+'"]')
        assert p.is_visible('#fireGuideLink')==(key=='fire')
        assert p.is_visible('#fireShortcuts')==(key=='fire')
    p.click('#fireGuideLink')
    p.wait_for_selector('#catalog a[aria-current]')
    assert p.input_value('#picker')=='orb'
    p.set_viewport_size({'width':320,'height':800})
    for view in views:
        p.select_option('#picker',view)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),view
    assert not errors,errors
    print('PASS fire guide, links, seed, history, materials, mobile')
