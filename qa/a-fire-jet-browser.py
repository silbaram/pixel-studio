"""Play the actual 30fps comparison and sample both canvas buffers in Chromium."""
from browser_tools import chromium, studio_server

READ = """() => [...document.querySelectorAll('.pair canvas')].map(c=>{
  const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;
  let count=0,edge=false,gray=true,minX=w,maxX=0,hash=0;
  for(let j=0;j<d.length;j+=4){
    if(d[j]===d[0]&&d[j+1]===d[1]&&d[j+2]===d[2])continue;
    const x=j/4%w,y=Math.floor(j/4/w);
    if(!x||!y||x===w-1||y===h-1)edge=true;
    if(d[j]!==d[j+1]||d[j]!==d[j+2])gray=false;
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);
    hash=Math.imul(hash^j^d[j]^(d[j+1]<<8)^(d[j+2]<<16),16777619);
    count++;
  }
  return {count,edge,gray,minX,maxX,hash};
})"""

with studio_server(isolated=True) as base, chromium() as browser:
    p=browser.new_page(viewport={'width':1280,'height':960},device_scale_factor=1)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(17000)
    url=base+'/docs/design-system/fire-jet.html?'

    def show(params):
        p.goto(url+params)
        p.wait_for_selector('#views a[aria-current]')

    def seek(n):
        p.eval_on_selector('#frame',"(f,n)=>{f.value=n;f.dispatchEvent(new Event('input'))}",n)
        assert int(p.input_value('#frame'))==n
        rows=p.evaluate(READ)
        assert len(rows)==2 and not any(r['edge'] for r in rows),(p.url,rows)
        return rows

    p.goto(base+'/docs/design-system/materials.html?seed=79#fire')
    p.click('#jetLink[href]')
    p.wait_for_selector('#views a[aria-current]')
    assert p.input_value('#seed')=='79'
    assert p.locator('#views a').count()==5
    for seed,bg in [(53,'dark'),(5,'light')]:
        show(f'segment=full&seed={seed}&backdrop={bg}&loop=0')
        assert p.input_value('#speed')=='1'
        assert p.locator('#right').evaluate('c=>c.clientWidth===c.width&&c.width===240')
        p.wait_for_function("()=>+document.querySelector('#frame').value>=125")
        assert all(r['count'] for r in p.evaluate(READ))
        p.wait_for_function("()=>+document.querySelector('#frame').value>=226")
        assert all(r['count'] for r in p.evaluate(READ))
        p.wait_for_function("()=>+document.querySelector('#frame').value>=277")
        left,right=p.evaluate(READ)
        assert not left['count'] and right['count']
        p.wait_for_function("()=>+document.querySelector('#frame').value===336")
        assert not any(r['count'] for r in p.evaluate(READ))
        print('full playback',seed,bg,'OK')

    show('segment=loop&seed=79&mode=mono')
    p.wait_for_function("()=>+document.querySelector('#frame').value>178")
    p.wait_for_function("()=>+document.querySelector('#frame').value<110")
    assert all(r['gray'] and r['count'] for r in p.evaluate(READ))
    seek(191)
    p.click('#next')
    assert p.input_value('#frame')=='96'
    p.click('#prev')
    assert p.input_value('#frame')=='191'
    p.click('a[data-segment="turn"]')
    p.wait_for_selector('#views [data-segment="turn"][aria-current]')
    assert p.input_value('#seed')=='79' and p.input_value('#mode')=='mono'
    assert p.locator('#frame').get_attribute('max')=='263'
    p.wait_for_function("()=>+document.querySelector('#frame').value>=239")
    p.click('a[data-segment="end"]')
    p.wait_for_selector('#views [data-segment="end"][aria-current]')
    assert p.locator('#frame').get_attribute('min')=='252'
    p.wait_for_function("()=>+document.querySelector('#frame').value>304")
    p.click('a[data-segment="start"]')
    p.wait_for_selector('#views [data-segment="start"][aria-current]')
    assert p.locator('#frame').get_attribute('max')=='45'

    for seed in [53,5,17,79,3,73]:
        show(f'segment=full&frame=0&seed={seed}')
        for bg,mode in [('dark','color'),('light','color'),('light','mono'),('dark','ink')]:
            p.select_option('#backdrop',bg)
            p.select_option('#mode',mode)
            a,b=seek(0)
            assert 0<b['count']<a['count']
            assert seek(6)[1]['maxX']<seek(18)[1]['maxX']
            assert seek(96)==seek(192)
            for n in [191,206,224,239,256,263,264,270]:
                rows=seek(n)
                assert all(r['count'] for r in rows) and rows[0]!=rows[1]
                if mode=='mono':
                    assert all(r['gray'] for r in rows)
            a,b=seek(276)
            assert a['count']==0 and b['count'] and b['minX']>70
            assert seek(300)[1]['count'] and not any(r['count'] for r in seek(336))
        p.select_option('#layer','flame')
        assert seek(265)[1]['minX']>46 and not seek(294)[1]['count']
        p.select_option('#layer','ash')
        assert not seek(0)[1]['count'] and seek(294)[1]['count']

    show('segment=turn&seed=53&frame=239&backdrop=light&zoom=2')
    assert p.locator('#right').evaluate('c=>c.clientWidth===480')
    before=seek(239)
    p.fill('#seed','17')
    p.click('#seeds button')
    assert 'seed=17' in p.url and seek(239)!=before
    p.reload()
    p.wait_for_selector('#views a[aria-current]')
    assert p.input_value('#frame')=='239' and p.input_value('#seed')=='17'
    for w in [320,390,768,1280]:
        p.set_viewport_size({'width':w,'height':910})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        assert p.evaluate("[...document.querySelectorAll('figure')].every(f=>f.scrollWidth<=f.clientWidth)")
    # Changing only the view keeps the paused frame, seed and layer. A link
    # without a view must still open the original comparison.
    p.goto(base+'/docs/design-system/materials.html?seed=5#fire')
    p.click('#jetSecondLink[href]')
    p.wait_for_selector('#views a[aria-current]')
    assert p.input_value('#view')=='second' and p.input_value('#seed')=='5'
    for seed,bg in [(53,'dark'),(5,'light')]:
        show(f'view=second&segment=full&seed={seed}&backdrop={bg}&loop=0')
        assert p.input_value('#speed')=='1'
        assert p.locator('#right').evaluate('c=>c.clientWidth===c.width')
        p.wait_for_function("()=>+document.querySelector('#frame').value>=230")
        a,b=p.evaluate(READ)
        assert a['count']>b['count']>0
        p.wait_for_function("()=>+document.querySelector('#frame').value>=277")
        assert all(v['count'] for v in p.evaluate(READ))
        p.wait_for_function("()=>+document.querySelector('#frame').value===336")
        assert not any(v['count'] for v in p.evaluate(READ))
        print('second playback',seed,bg,'OK')

    for seed in [53,5,17,79,3,73]:
        show(f'view=second&segment=full&seed={seed}&frame=278')
        for bg,mode in [('dark','color'),('light','color'),('light','mono'),('dark','ink')]:
            p.select_option('#backdrop',bg)
            p.select_option('#mode',mode)
            assert seek(96)==seek(192)
            for n in [191,230,239,248,272,278,288,296]:
                a,b=seek(n)
                assert a['count'] and b['count'] and a['hash']!=b['hash'],(seed,n,mode)
                if mode=='mono':
                    assert a['gray'] and b['gray']
            assert not any(i['count'] for i in seek(336))
        p.select_option('#layer','flame')
        a,b=seek(278)
        assert a['count']>b['count']>0
        p.select_option('#view','original')
        assert seek(278)[1]==a
        p.select_option('#view','cooling')
        assert seek(278)==[a,b]
        up=seek(239)
        assert up[0]==up[1]
        p.select_option('#view','motion')
        assert seek(278)==[a,a]
        motion=seek(239)
        assert motion[0]!=motion[1]
        p.select_option('#view','second')
        assert seek(239)==motion
        assert all((f:=seek(n))[0]==f[1] for n in [0,18,96,191,206])
        p.select_option('#view','smoke')
        assert seek(278)==[b,b]
        p.select_option('#layer','ash')
        a,b=seek(296)
        assert a!=b and b['count']

    show('view=second&segment=loop&seed=53&mode=mono')
    p.wait_for_function("()=>+document.querySelector('#frame').value>178")
    p.wait_for_function("()=>+document.querySelector('#frame').value<110")
    for segment in ['turn','end','full']:
        p.click('a[data-segment="'+segment+'"]')
        p.wait_for_selector('#views [data-segment="'+segment+'"][aria-current]')
        assert p.input_value('#view')=='second' and p.input_value('#mode')=='mono'
    show('view=second&segment=end&seed=5&backdrop=light&frame=278')
    assert p.input_value('#frame')=='278' and p.input_value('#backdrop')=='light'
    for w in [320,390,768,1280]:
        p.set_viewport_size({'width':w,'height':910})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    assert not errors,errors
    print('PASS jet: both studies, original links, isolated controls, playback, loop, 6 seeds, 4 display settings and mobile')
