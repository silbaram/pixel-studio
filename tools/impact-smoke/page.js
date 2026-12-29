// The page that compares the smoke of a table of effects with their originals, on
// two backgrounds, still or playing. `pages` says what to look at in each, `views`
// which part of a drawing is shown, `drawing` and `save` come with the table. Where a
// picture is wider than its card it can be scrolled. A `centred` one starts with the
// place where the effect stands. `noun` is what the drawings are about, `counted` reads
// its numbers when they are not those of a smoke, and `extra` lists more work files.
// `work` makes the work files, so the page can say what is in those of its left side.
// An effect of more layers than a work file holds has two pictures of the whole, `ways`:
// what its file draws in the editor, which comes first, and all of its layers together.
// `versions` are the pictures beside each other if there are more than two, and `called`
// what the others than the original are. An effect that is `kept` has no new drawing: its figure
// and its files are left out, and the page says that the original stays.
import {backs,contact,forms,lowest,mirrored,picture,round} from './drawings.js';
import {faint,leftName,offered,standing} from './words.js';

export function smokePage({effects,pages,views,drawing,work,save,centred=false,noun='연기',counted,extra=()=>[],versions=forms,called={}}){
  const $=selector=>document.querySelector(selector),main=$('main');
  const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),zoom=$('#zoom'),light=$('#light');
  const kinds=['smoke','whole'],ways=$('#way');
  const label=kind=>kind==='smoke'?effect.alone??noun+'만 · 단독 재료':effect.ways?.[way]??'전체 효과';
  const tall=({top,below,low=16},kind)=>top+(kind==='smoke'?Math.min(below,low):below);
  let name,effect,page,drawings,view,way='file',frame=0,request=null,since=null,loading=0;

  // What the new drawing is called on its button and in its picture.
  const right=kind=>offered(effect,kind)?'선택판':called.candidate??'검토판';
  const make=(tag,props)=>Object.assign(document.createElement(tag),props);
  const button=(value,label,onclick)=>make('button',{value,textContent:label,onclick});
  for(const box of document.querySelectorAll('[data-form]'))for(const kind of kinds){
    const {form}=box.dataset;
    const line=make('p',{});
    line.dataset.label=kind;
    box.append(line);
    for(const back of Object.keys(backs)){
      const stage=make('div',{className:'stage'+(back==='bright'?' bright':'')}),canvas=make('canvas',{});
      Object.assign(canvas.dataset,{kind,form,back});
      stage.append(canvas);
      box.append(stage);
    }
    const output=make('output',{className:'numbers'});
    output.dataset.kind=kind;
    box.append(output);
  }
  const canvases=[...document.querySelectorAll('canvas')],draft=$('[data-form=candidate]').closest('figure'),state=$('#state').textContent;
  function describe(){
    // Where the left side is not the original through and through, each of its two pictures says what it is.
    for(const line of document.querySelectorAll('[data-label]')){
      const {form}=line.parentElement.dataset,kind=line.dataset.label;
      line.textContent=label(kind)+(form==='original'&&leftName(effect,'whole')!=='원본'?' · '+leftName(effect,kind):'');
    }
    for(const canvas of canvases){
      const {kind,form,back}=canvas.dataset;
      canvas.setAttribute('aria-label',(form==='original'?leftName(effect,kind):form==='candidate'&&called[form]?right(kind):called[form]??'새 그림')+', '+label(kind)+', '+(back==='dark'?'어두운 배경':'밝은 배경'));
    }
    if(ways)ways.closest('label').hidden=!effect.ways;
  }

  // Keep what can be seen of every drawn frame, so a second round never waits.
  // `still` is the frame as it is exported, for the counts.
  function cached(kind,form,value){
    const shown=drawing(name,kind==='whole'&&effect.ways?way:kind,value,form),{x,y,read}=shown,base=views[name][1],{width,left,top}=base,height=tall(base,kind),frames=[];
    return {drawing:shown,still:n=>{const f=read(n);return {w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()};},see:n=>n in frames?frames[n]:frames[n]=crop(read(n))};
    // Only the part that has something in it, or the long and large ones would fill
    // the memory. `left` and `top` are where it goes in the view.
    function crop(f){
      const from=Math.max(0,x-left),to=Math.min(f.w,x-left+width),box=[to,f.h,from,0];
      for(let py=Math.max(0,y-top),end=Math.min(f.h,y-top+height);py<end;py++)for(let px=from;px<to;px++){
        const i=py*f.w+px;
        if(!f.color[i]&&!f.light[i])continue;
        box[0]=Math.min(box[0],px);box[1]=Math.min(box[1],py);box[2]=Math.max(box[2],px+1);box[3]=Math.max(box[3],py+1);
      }
      const [x0,y0,x1,y1]=box;
      if(x1<=x0||y1<=y0)return;
      const w=x1-x0,h=y1-y0,out={left:x0-x+left,top:y0-y+top,w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};
      for(const plane of ['color','light'])for(let row=0;row<h;row++)
        out[plane].set(f[plane].subarray((row+y0)*f.w+x0,(row+y0)*f.w+x1),row*w);
      return out;
    }
  }
  function paint(canvas){
    const {kind,form,back}=canvas.dataset,source=drawings[kind+form].see(frame),base=views[name][1];
    const c=canvas.getContext('2d');
    c.fillStyle=backs[back];
    c.fillRect(0,0,canvas.width,canvas.height);
    if(source)c.putImageData(new ImageData(picture(source,back,light.checked),source.w,source.h),view.left-base.left+source.left,view.top-base.top+source.top);
  }
  // What can only be read from a still. Each line is about the frame on screen.
  function numbers(){
    for(const output of document.querySelectorAll('.numbers')){
      const {form}=output.parentElement.dataset,{kind}=output.dataset,{drawing,still}=drawings[kind+form],f=still(frame);
      // An effect in the air has other numbers than one on the floor.
      for(const key of ['low','share','gap','mirror','round'])delete output.dataset[key];
      if(kind==='smoke'&&counted){
        const {data,text}=counted(drawing,f,drawings[kind+'original'].still(frame),effect,()=>frame?still(frame-1):null,frame);
        Object.assign(output.dataset,data);
        output.textContent=text;
        continue;
      }
      if(kind==='smoke'&&effect.air){
        const low=lowest(drawing,f),arcs=round(f,20,4);
        Object.assign(output.dataset,{low:low??'',round:arcs.toFixed(1)});
        output.textContent=low===null?faint(f):
          '가장 낮은 칸 '+effect.air+(low<0?' 아래 ':' 위 ')+Math.abs(low)+'줄 · 원호 '+Math.round(arcs)+'%';
        continue;
      }
      if(kind==='smoke'){
        const {share,gap}=contact(drawing,f),same=mirrored(drawing,f),arcs=round(f,20,4);
        Object.assign(output.dataset,{share:share.toFixed(1),gap:gap??'',mirror:same.toFixed(1),round:arcs.toFixed(1)});
        output.textContent=gap===null?faint(f):
          '바닥에 닿은 열 '+Math.round(share)+'% · 빈 줄 '+gap+' · 좌우 겹침 '+Math.round(same)+'% · 원호 '+Math.round(arcs)+'%';
        continue;
      }
      const other=drawings[kind+'original'].still(frame),differ=key=>f[key].reduce((n,v,i)=>n+(v!==other[key][i]),0);
      Object.assign(output.dataset,{color:differ('color'),light:differ('light')});
      output.textContent=form==='original'?'':(leftName(effect,kind)==='원본'?'원본과':'왼쪽과')+' 다른 칸 '+output.dataset.color+'개 · 빛이 다른 칸 '+output.dataset.light+'개';
    }
  }
  function draw(){
    canvases.forEach(paint);
    time.value=frame;
    $('#clock').textContent=frame+' / '+(effect.length-1)+'번 · '+(frame/30).toFixed(2)+'초';
    time.setAttribute('aria-valuetext',frame+'번 프레임');
    for(const b of $('#frames').children)b.setAttribute('aria-pressed',String(Number(b.value)===frame));
    // The counts wait while playing, so they never slow it down.
    if(request===null){numbers();main.dataset.counted=frame;}
    else if('counted' in main.dataset){
      delete main.dataset.counted;
      for(const output of document.querySelectorAll('.numbers'))output.textContent='재생을 멈추면 이 그림을 잽니다.';
    }
  }
  // The link to what is on screen, so a reload or a shared link opens it again.
  function address(playing=false){
    const query=new URLSearchParams({effect:name,seed:seed.value,frame});
    if(!light.checked)query.set('light',0);
    if(zoom.value!=='1')query.set('zoom',zoom.value);
    if(speed.value!=='1')query.set('speed',speed.value);
    if(effect.ways&&way!=='file')query.set('view',way);
    if(playing)query.set('play',1);
    history.replaceState(null,'','?'+query);
  }
  function tick(now){
    since??=now;
    const interval=1000/(30*Number(speed.value)),steps=Math.floor((now-since)/interval);
    if(steps>0){
      since+=steps*interval;
      frame=(frame+steps)%effect.length;
      draw();
    }
    request=requestAnimationFrame(tick);
  }
  function pause(){
    loading++;
    cancelAnimationFrame(request);
    request=null;
    play.textContent='▶ 재생';
  }
  function seek(n){
    pause();
    frame=n;
    draw();
  }
  play.onclick=async()=>{
    const busy=play.textContent!=='▶ 재생';
    pause();
    if(busy){draw();return address();}
    address(true);
    // Draw every frame once before the clock starts, without freezing the page.
    const run=loading;
    for(let n=0;n<effect.length;n++){
      for(const d of Object.values(drawings))d.see(n);
      play.textContent='준비 '+Math.floor(n/effect.length*100)+'%';
      await new Promise(done=>setTimeout(done));
      if(run!==loading)return;
    }
    since=null;
    request=requestAnimationFrame(tick);
    play.textContent='Ⅱ 일시 정지';
  };
  speed.onchange=()=>{since=null;address(request!==null);};
  time.oninput=()=>seek(time.valueAsNumber);
  // Once per drag: browsers limit how often a page may change its address.
  time.onchange=()=>address();
  light.onchange=()=>{draw();address(request!==null);};
  function resize(){
    view=views[name][zoom.value]??views[name][1];
    main.classList.toggle('close',zoom.value!=='1');
    main.style.setProperty('--size',view.width*Number(zoom.value)+'px');
    for(const canvas of canvases)Object.assign(canvas,{width:view.width,height:tall(view,canvas.dataset.kind)});
    if(centred)for(const {parentElement:card} of canvases)card.scrollLeft=(view.left+.5)*Number(zoom.value)-card.clientWidth/2;
  }
  zoom.onchange=()=>{resize();draw();address(request!==null);};
  if(ways)ways.onchange=()=>{way=ways.value;describe();choose(seed.valueAsNumber);};
  function choose(value){
    pause();
    seed.value=value;
    for(const b of $('#presets').children)b.setAttribute('aria-pressed',String(Number(b.value)===value));
    drawings={};
    for(const kind of kinds)for(const form of versions)drawings[kind+form]=cached(kind,form,value);
    draw();
    address();
  }
  const valid=value=>Number.isInteger(value)&&value>=0&&value<=999999;
  seed.onchange=()=>choose(valid(seed.valueAsNumber)?seed.valueAsNumber:effect.seeds[0]);
  function open(chosen,value,n){
    name=chosen;effect=effects[name];page=pages[name];
    const about=effect.noun??noun,full=effect.ways?'16층 전체':'전체';
    document.title=effect.name+' '+about+' 비교 · Pixel VFX Studio';
    describe();
    $('#about').textContent=page.about;
    $('#title').textContent=effect.title;
    if($('#earlier'))$('#earlier').textContent=effect.earlier.title;
    if($('#base'))$('#base').textContent=leftName(effect,'whole');
    if($('#based'))$('#based').textContent=standing(work(name,'whole',value,'original'));
    $('#state').hidden=effect.confirmed===true;
    $('#state').textContent=effect.kept?'원본 유지 · 새 그림 없음':effect.apart?'재료는 확정 · 함께 쓰는 버전은 미확정':effect.confirmed==='whole'?'완성 효과만 확정 · 재료 하나는 미확정':state;
    draft.hidden=!!effect.kept;
    $('#status').textContent=effect.confirmed==='whole'?'완성 효과는 확정된 선택판 · 재료 하나는 편집기 목록에 없음':effect.confirmed?'확정된 선택판':effect.apart?'재료는 확정된 선택판 · 함께 쓰는 버전은 편집기 목록에 없음':'검토 중 · 편집기 목록에는 없음';
    $('#use').textContent=page.use;
    $('#whole').textContent=page.whole;
    for(const b of $('#effects').children)b.setAttribute('aria-pressed',String(b.value===name));
    $('#presets').replaceChildren(...effect.seeds.map(v=>button(v,v,()=>choose(v))));
    $('#frames').replaceChildren(...effect.shown.map(v=>button(v,v+'번',()=>{seek(v);address();})));
    $('#files').replaceChildren(...[['whole','candidate',full+' · '+right('whole')],['smoke','candidate',about+' · '+right('smoke')],['whole','original',full+' · '+leftName(effect,'whole')],['smoke','original',about+' · '+(effect.before?.label??'원본')],...extra(name)].filter(([,form])=>!effect.kept||form!=='candidate').map(([kind,form,label])=>{
      const b=button('',label+' 파일 받기',()=>save(name,kind,seed.valueAsNumber,form));
      b.dataset.review=kind+'/'+form;
      return b;
    }));
    $('#scenes').replaceChildren(...page.scenes.map(([label,list])=>{
      const line=make('p',{className:'note scenes'});
      line.append(make('b',{textContent:label}),...list.map(([s,at,extra='',seen])=>make('a',{href:'?effect='+name+'&seed='+s+'&frame='+at+extra,
        textContent:'시드 '+s+(extra.includes('play')?'':' · '+at+'번')+(extra.includes('zoom')?effect.air?' · 4배':' 바닥 4배':'')+(extra.includes('light')?' · 빛 끔':'')+(seen?' · '+seen:'')})));
      return line;
    }));
    time.max=effect.length-1;
    frame=n;
    resize();
    choose(value);
  }
  for(const [key,{name:label,tab=label}] of Object.entries(effects))$('#effects').append(button(key,tab,()=>open(key,effects[key].seeds[0],effects[key].first)));

  const query=new URLSearchParams(location.search),chosen=Object.hasOwn(effects,query.get('effect'))?query.get('effect'):Object.keys(effects)[0],{length,first,seeds}=effects[chosen];
  const wanted=Number(query.get('frame')),asked=Number(query.get('seed'));
  light.checked=query.get('light')!=='0';
  if(['2','4'].includes(query.get('zoom')))zoom.value=query.get('zoom');
  if(['0.25','0.5'].includes(query.get('speed')))speed.value=query.get('speed');
  if(ways&&query.get('view')==='whole')ways.value=way='whole';
  open(chosen,query.get('seed')&&valid(asked)?asked:seeds[0],query.get('frame')&&Number.isInteger(wanted)&&wanted>=0&&wanted<length?wanted:first);
  if(query.get('play')==='1')play.click();
}
