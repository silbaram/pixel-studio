"""Native-size synchronized stage 4 reference and study panels."""
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page=browser.new_page(viewport={"width":1120,"height":900})
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/tools/material-research/motion.html')
    page.wait_for_selector('#marks button')
    images=lambda:page.eval_on_selector_all('canvas','els=>els.map(c=>c.toDataURL())')
    background=lambda:page.eval_on_selector_all('canvas',"""cs=>cs.map(c=>
        [...c.getContext('2d').getImageData(0,0,1,1).data].slice(0,3))""")
    for width in (320,390,596,768,926,1280):
        page.set_viewport_size({"width":width,"height":920})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        assert page.eval_on_selector_all('canvas','cs=>cs.length===3 && cs.every(c=>c.clientWidth===264)'),width
    assert page.input_value('#seed')=='53'
    assert background()==[[22,22,22]]*3
    assert page.inner_text('output')=='53 / 61f'
    assert len(set(images()))==3
    assert page.eval_on_selector_all('canvas',"""cs=>{
      const [a,b]=cs.map(c=>c.getContext('2d').getImageData(0,0,264,264).data);
      for(let i=0;i<a.length;i+=4){
        if(a[i]!==a[i+1] || a[i]!==a[i+2] ||
           a[i]!==Math.round(.2126*b[i]+.7152*b[i+1]+.0722*b[i+2]))return false;
      }
      return true;
    }""")
    for mode in ['fire','ice','smoke']:
        page.click('#modes button[value="'+mode+'"]')
        page.wait_for_selector('#modes button[value="'+mode+'"][aria-pressed=true]')
        start=images()
        assert background()==[[16,23,34]]*3
        assert len(set(start))==3,mode
        page.click('#prev')
        page.click('#next')
        assert images()==start
        page.select_option('#seed',index=1)
        other=images()
        assert other[0]!=start[0] and other[1]!=start[1] and other[2]==start[2]
        page.select_option('#display select','mono')
        assert background()==[[22,22,22]]*3
        assert len(set(images()))==3
        page.check('#bright')
        assert background()==[[220,220,220]]*3
        assert images()!=other
        page.uncheck('#bright')
        page.select_option('#display select','game')
        page.select_option('#speed','.25')
        at=page.input_value('#time')
        page.click('#play')
        page.wait_for_function('n=>document.querySelector("#time").value!==n',arg=at)
        page.click('#play')
        assert page.inner_text('#play')=='재생'
    page.goto(base+'/tools/material-research/motion.html#ice')
    page.wait_for_selector('#modes button[value=ice][aria-pressed=true]')
    page.click('#marks button[value="27"]')
    assert images()[0]==images()[1]
    assert not errors,errors
    print('PASS frame sync, isolated color, reference seed, playback and mobile widths')
