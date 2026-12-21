"""Surface fire studies in the same local Chrome viewer used by the artist."""
from browser_tools import chromium, studio_server

READ = """() => [...document.querySelectorAll('.pair canvas')].map(c=>{
  const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;
  let count=0,edge=false,gray=true;
  for(let j=0;j<d.length;j+=4){
    if(d[j]===d[0]&&d[j+1]===d[1]&&d[j+2]===d[2])continue;
    const x=j/4%w,y=Math.floor(j/4/w);
    if(!x||!y||x===w-1||y===h-1)edge=true;
    if(d[j]!==d[j+1]||d[j]!==d[j+2])gray=false;
    count++;
  }
  return {count,edge,gray};
})"""

with studio_server(isolated=True) as base, chromium() as browser:
    p = browser.new_page(viewport={'width':1280,'height':960}, device_scale_factor=1)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(14000)
    url = base + '/docs/design-system/fire-zones.html?view='

    def show(view):
        p.goto(url+view)
        p.wait_for_selector('#views a[aria-current]')

    def seek(n):
        p.eval_on_selector('#frame',"(f,n)=>{f.value=n;f.dispatchEvent(new Event('input'))}",n)
        assert int(p.input_value('#frame')) == n
        items=p.evaluate(READ)
        assert not any(i['edge'] for i in items), (n,p.url)
        return items

    def identical():
        return p.evaluate("()=>document.querySelector('#left').toDataURL()===document.querySelector('#right').toDataURL()")

    p.goto(base+'/docs/design-system/materials.html?seed=53#fire')
    p.click('#floorGuideLink[href]')
    p.wait_for_selector('#views [data-view="floorGuide"][aria-current]')
    assert p.input_value('#seed')=='53' and p.locator('.pair canvas').count()==1
    assert p.locator('#leftLabel .chosen').count()==1
    p.goto(base+'/docs/design-system/materials.html?seed=53#fire')
    p.click('#wallGuideLink[href]')
    p.wait_for_selector('#views [data-view="guide"][aria-current]')
    assert p.input_value('#seed')=='53' and p.locator('.pair canvas').count()==1
    assert p.locator('#leftLabel .chosen').count()==1
    p.goto(base+'/docs/design-system/materials.html?seed=53#fire')
    p.click('#zonesLink')
    p.wait_for_selector('#views [data-view="standards"][aria-current]')
    assert p.locator('.chosen').count()==2
    assert p.input_value('#seed')=='53' and p.input_value('#speed')=='1'
    assert p.locator('#left').evaluate('c=>c.clientWidth')==248
    p.uncheck('#loop')
    p.click('#restart')
    p.wait_for_function("()=>+document.querySelector('#frame').value>=100")
    assert all(i['count'] for i in p.evaluate(READ)) and not identical()
    p.wait_for_function("()=>+document.querySelector('#frame').value===234")
    assert not any(i['count'] for i in p.evaluate(READ))
    for seed in [53,5,17,79,3,73]:
        p.fill('#seed',str(seed))
        p.click('#seeds button')
        for n in [8,21,90,120,179,180,189]:
            assert all(i['count'] for i in seek(n))
        assert not any(i['count'] for i in seek(234))

    show('shape&seed=17&angle=0&segment=loop')
    p.wait_for_function("()=>+document.querySelector('#frame').value>165")
    p.wait_for_function("()=>+document.querySelector('#frame').value<115")
    seek(105)
    assert identical()
    assert p.locator('#angles button').count()==6
    for a in [15,30,45,60,90,0]:
        p.click(f'#angles [data-angle="{a}"]')
        assert p.input_value('#ringAngle')==str(a) and identical()==(a==0)
    p.eval_on_selector('#ringAngle',"""e=>{
      e.value=37;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))
    }""")
    p.select_option('#backdrop','light')
    p.select_option('#mode','mono')
    p.click('#zoom')
    assert p.locator('#right').evaluate('c=>c.clientWidth')==496
    p.reload()
    p.wait_for_selector('#views a')
    assert p.input_value('#ringAngle')=='37' and p.input_value('#frame')=='105'
    assert all(i['gray'] and i['count'] for i in seek(105))
    p.click('#next')
    assert p.input_value('#frame')=='106'
    p.click('#prev')
    assert p.input_value('#frame')=='105'

    show('wall&seed=53&angle=45&frame=120')
    p.select_option('#layer','ground')
    assert identical()
    for layer in ['flame','ash','all']:
        p.select_option('#layer',layer)
        assert not identical()
    p.select_option('#segment','end')
    assert p.get_attribute('#frame','min')=='168'
    p.click('[data-frame="180"]')
    assert p.inner_text('#stage')=='공급 중단'
    p.select_option('#layer','flame')
    assert not any(i['count'] for i in seek(210))
    p.select_option('#layer','ash')
    assert all(i['count'] for i in seek(210))

    show('ring&seed=5&frame=35')
    assert p.locator('#segment').is_hidden() and p.locator('#layer').is_hidden()
    def left():
        return p.locator('#left').evaluate('c=>c.toDataURL()')
    before=left()
    p.click('#angles [data-angle="60"]')
    assert before==left()
    ring, area = seek(120)
    assert not ring['count'] and area['count']
    seek(35)
    assert before==left()
    p.click('#views [data-view="zones"]')
    p.wait_for_selector('#views a[aria-current]')
    assert p.input_value('#seed')=='5'
    for width in [320,390,640,960,1280]:
        p.set_viewport_size({'width':width,'height':920})
        for _ in range(2):
            p.click('#zoom')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    p.click('#endLink')
    p.wait_for_selector('#standards [data-view="contact"]')
    p.click('#zonesLink[href]')
    p.wait_for_selector('#views [data-view="standards"][aria-current]')
    assert p.input_value('#seed')=='5'

    # Each left pane must match the existing link at the same phase, even
    # when toggling layers and the display projection.
    def pair():
        return p.evaluate("""()=>Promise.all([...document.querySelectorAll('.pair canvas')].map(async c=>{
          const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels)));
        }))""")

    p.set_viewport_size({'width':1280,'height':960})
    for seed in [53,17,5,79,3,73]:
        for angle in [0,30,45,90]:
            params=f'&seed={seed}&angle={angle}&frame=120'
            if angle in [45,90]:
                params+='&backdrop=light'
            if angle==45:
                params+='&mode=mono'
            show('zones'+params)
            old=pair()
            new=[]
            for i,view in enumerate(['floor2','wall2']):
                show(view+params)
                assert p.input_value('#speed')=='1'
                assert p.locator('#right').evaluate('c=>c.clientWidth')==248
                assert p.input_value('#ringAngle')==str(angle)
                l,r=pair()
                assert old[i]==l and l!=r,(seed,angle,view)
                new.append(r)
                for n in [89,179,180,190,195,200,234]:
                    items=seek(n)
                    if n==89:
                        prior=pair()
                    if n==179:
                        assert pair()==prior,(seed,angle,view,'hold',p.url)
                    if n==234:
                        assert not any(i['count'] for i in items)
                    if angle==45:
                        assert all(i['gray'] for i in items)
            show('zones2'+params)
            assert pair()==new,(seed,angle,'zones2',p.url)
            current=[]
            for i,view in enumerate(['floor3','wall3']):
                show(view+params)
                l,r=pair()
                assert l==new[i],(seed,angle,view,'left pane')
                assert p.locator('.chosen').count()==i
                if view=='wall3' or angle>0:
                    assert r!=l,(seed,angle,view,'unchanged')
                current.append(r)
                assert p.input_value('#speed')=='1'
                assert p.locator('#right').evaluate('c=>c.clientWidth')==248
                seek(89)
                prior=pair()
                seek(179)
                assert pair()==prior,(seed,angle,view,'loop')
                for n in [186,190,192,200]:
                    items=seek(n)
                    if angle==45:
                        assert all(i['gray'] for i in items)
                assert not any(i['count'] for i in seek(234))
            show('zones3'+params)
            assert pair()==current,(seed,angle,'zones3')
            assert p.locator('#rightLabel .chosen').count()==1 and p.locator('.chosen').count()==1
            if seed in [17,53]:
                show('guide'+params)
                assert pair()==[current[1]]
                assert p.locator('#leftLabel .chosen').count()==1
                end=[]
                for n in [112,113,145,186,190,192,200]:
                    seek(n)
                    end.append(pair()[0])
                show('wall3'+params)
                assert p.locator('#rightLabel .chosen').count()==1
                for n,reference in zip([112,113,145,186,190,192,200],end):
                    seek(n)
                    assert pair()[1]==reference
            show('floorPlus'+params)
            assert p.locator('.chosen').count()==0 and '이전 기준작' in p.inner_text('#rightLabel')
            l,r=pair()
            assert l==current[0] and (l==r)==(angle==0)
            show('floorGuide'+params)
            floor=pair()[0]
            assert (floor==r)==(angle==90) and p.locator('#leftLabel .chosen').count()==1
            p.click('#folds')
            p.wait_for_selector('#marks button')
            assert p.input_value('#step')=='second' and pair()[1]==floor
            p.select_option('#step','baseline')
            assert pair()==[r,floor]
            show('standards'+params)
            assert pair()==[floor,current[1]] and p.locator('.chosen').count()==2
            show('floorPlus'+params)
            assert all(i['count'] for i in seek(101))
            seek(89)
            before=pair()
            seek(179)
            assert pair()==before
            assert not any(i['count'] for i in seek(234))

    p.goto(base+'/docs/design-system/fire-zones.html')
    p.wait_for_selector('#views [data-view="standards"][aria-current]')
    assert p.locator('.chosen').count()==2
    for seed,angle in [(79,90),(5,90),(53,45)]:
        for mode,bg in [('color','dark'),('color','light'),('mono','light')]:
            params=f'&seed={seed}&angle={angle}&mode={mode}&backdrop={bg}&frame=0'
            approved=[]
            for view in ['second','floorGuide','standards']:
                if view=='second':
                    p.goto(base+'/docs/design-system/contrast.html?view=floor&step=second'+params)
                    p.wait_for_selector('#marks button')
                else:
                    show(view+params)
                samples=[]
                for n in [8,32,89,90,96,101,108,120,179,180,190,195,222,234]:
                    seek(n)
                    samples.append(pair()[1 if view=='second' else 0])
                if view=='second':
                    approved=samples
                else:
                    assert samples==approved,(seed,angle,mode,bg,view)
        show(f'floorPlus&seed={seed}&angle={angle}&segment=loop')
        assert p.input_value('#speed')=='1'
        assert p.locator('#right').evaluate('c=>c.clientWidth')==248
        for mode,bg in [('color','dark'),('color','light'),('mono','light'),('mono','dark')]:
            p.select_option('#mode',mode)
            p.select_option('#backdrop',bg)
            p.click('#restart')
            p.wait_for_function("()=>+document.querySelector('#frame').value>=109")
            for n in [96,101,108,120]:
                samples=seek(n)
                assert not identical()
                if mode=='mono':
                    assert all(i['gray'] for i in samples)
        p.click('[data-frame="101"]')
        p.reload()
        p.wait_for_selector('#views [data-view="floorPlus"][aria-current]')
        assert p.input_value('#frame')=='101' and p.input_value('#seed')==str(seed)

    show('wall2&seed=53&angle=30&segment=end&loop=0')
    assert p.input_value('#speed')=='1'
    p.wait_for_function("()=>+document.querySelector('#frame').value>=190")
    p.wait_for_function("()=>+document.querySelector('#frame').value===234")
    p.click('[data-frame="190"]')
    p.select_option('#layer','flame')
    original,revised=seek(195)
    assert original['count']>revised['count']
    p.select_option('#layer','ash')
    assert all(i['count'] for i in seek(200))
    p.click('#views [data-view="floor2"]')
    p.wait_for_selector('#views a[aria-current][data-view="floor2"]')
    assert p.input_value('#segment')=='end' and p.input_value('#frame')=='200'
    assert p.input_value('#seed')=='53' and p.input_value('#layer')=='ash'
    p.select_option('#layer','all')
    p.check('#loop')
    p.select_option('#segment','loop')
    p.wait_for_function("()=>+document.querySelector('#frame').value>165")
    p.wait_for_function("()=>+document.querySelector('#frame').value<115")
    show('wall3&angle=30&seed=17&segment=loop')
    p.click('[data-frame="112"]')
    p.click('#next')
    assert p.input_value('#frame')=='113'
    p.click('[data-frame="145"]')
    p.select_option('#segment','end')
    p.wait_for_function("()=>+document.querySelector('#frame').value>=192")
    p.click('[data-frame="190"]')
    p.select_option('#layer','flame')
    assert all(i['count'] for i in seek(190))
    p.click('#views [data-view="floor3"]')
    p.wait_for_selector('#views a[aria-current][data-view="floor3"]')
    assert p.input_value('#segment')=='end' and p.input_value('#layer')=='flame'
    show('wall3&angle=90&seed=53&backdrop=light&segment=loop')
    p.wait_for_function("()=>+document.querySelector('#frame').value>165")
    p.wait_for_function("()=>+document.querySelector('#frame').value<115")
    for width in [320,390,640,960,1280]:
        p.set_viewport_size({'width':width,'height':920})
        for _ in range(2):
            p.click('#zoom')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    assert not errors,errors
    print('PASS fire zones: approved floor and wall, guides, default, 6 seeds, 4 angles, original panes, loop, shutdown, layers, mobile and links')
