"""Exercise the paired native-size previews and check the stored viewing conditions."""
from browser_tools import chromium, studio_server

SAMPLE="""canvas=>{
 const c=canvas.getContext('2d'),w=canvas.width;
 const pixels=c.getImageData(0,0,w,canvas.height).data;
 let height=0,foot=0,front=0,count=0,gray=true;
 for(let i=0;i<pixels.length;i+=4){
   const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
   if(r===pixels[0]&&g===pixels[1]&&b===pixels[2])continue;
   gray=gray&&r===g&&g===b;
   const y=Math.floor(i/4/w);
   height=Math.max(height,116-y);
   foot+=y===116;
   front+=y>116;
   count++;
 }
 return {height,foot,front,count,gray};
}"""

with studio_server(isolated=True) as base, chromium() as browser:
    p=browser.new_page(viewport={'width':1280,'height':960},device_scale_factor=1)
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda exc: errors.append(str(exc)))
    root=base+'/docs/design-system/'
    def show(view,opts):
        p.goto(root+'fire-hearth.html?view='+view+'&'+opts)
        p.wait_for_selector('#views [aria-current]')
        assert p.locator('#right').bounding_box()['width']==228
        assert p.input_value('#speed')=='1'
        assert ('기준작' if view=='torch2' else '이전 시안') in p.inner_text('#status')
    def seek(n):
        p.eval_on_selector('#frame',"(f,n)=>{f.value=n;f.dispatchEvent(new Event('input'))}",n)
        assert int(p.input_value('#frame'))==n
    def read(which='right'):
        return p.eval_on_selector('#'+which,SAMPLE)
    def pixels(which='right'):
        return p.eval_on_selector('#'+which,'c=>c.toDataURL()')
    for view,opts in [('torch2','seed=17'),('camp2','seed=53&angle=60&backdrop=light'),
                      ('campEnd','seed=79&angle=45&mode=mono')]:
        show(view,opts)
        p.wait_for_function("()=>+document.querySelector('#frame').value>80")
        if view=='camp2':
            p.wait_for_function("()=>+document.querySelector('#frame').value<10")
        else:
            for mark in (120,130,146,175):
                p.wait_for_function("n=>+document.querySelector('#frame').value>=n",arg=mark)
            assert read()['count']==0 and read('left')['count']==0
            assert p.inner_text('#play')=='다시 재생'
    for seed in [53,5,17,79]:
        show('torch2',f'seed={seed}&frame=57&layer=flame&mode=ink')
        for n in [30,57,84,99,120]:
            seek(n)
            assert pixels('left')==pixels() and read()['foot']==9
        seek(130)
        assert read('left')['height']>30 and 0<read()['height']<=14 and read()['foot']>0
        p.select_option('#layer','ash')
        assert pixels('left')==pixels() and read()['count']>0
        p.select_option('#layer','all')
        for background,mode in [('dark','color'),('light','color'),('dark','mono')]:
            p.select_option('#backdrop',background)
            p.select_option('#mode',mode)
            for n in (126,130,136,142):
                seek(n)
                assert read()['count']>0 and read()['gray']==(mode=='mono')
        show('camp2',f'seed={seed}&frame=24&layer=flame&mode=ink')
        heights=[]
        for angle in (0,30,45,60,90):
            p.click(f'#angles [data-angle="{angle}"]')
            value=read()
            assert value['foot']==27 and value['front']>0
            heights.append(value['height'])
            assert p.input_value('#frame')=='24'
        assert heights==sorted(heights,reverse=True) and heights[-1]<heights[0]*.5
        print('Camp heights',seed,heights)
        p.select_option('#layer','all')
        for background,mode in [('dark','color'),('light','color'),('light','mono')]:
            p.select_option('#backdrop',background)
            p.select_option('#mode',mode)
            for angle in (0,30,45,60,90):
                p.click(f'#angles [data-angle="{angle}"]')
                assert read()['count']>100 and read()['gray']==(mode=='mono')
        before=pixels()
        p.click('[data-view=campEnd]')
        p.wait_for_selector('#views [data-view=campEnd][aria-current]')
        assert p.input_value('#frame')=='24' and p.input_value('#ringAngle')=='90' and pixels()==before
        p.select_option('#layer','flame')
        seek(130)
        assert read()['count']>0
        seek(142)
        assert read()['count']==0
        p.select_option('#layer','ash')
        assert read()['count']>0
    for view,n in [('camp',24),('torch',130)]:
        p.goto(root+f'fire-guide.html?view={view}&seed=17&frame={n}&backdrop=light')
        assert '기준작' in p.inner_text('#status')
        frame=pixels('scene')
        p.locator('#links a').first.click()
        p.wait_for_selector('#views [aria-current]')
        assert p.input_value('#frame')==str(n) and pixels('left')==frame
    p.set_viewport_size({'width':320,'height':800})
    for view in ['camp2','campEnd','torch2']:
        show(view,'seed=17&frame=24')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print('PASS fire hearth II: playback, angle, shutdown, detached particles, modes, links and mobile')
