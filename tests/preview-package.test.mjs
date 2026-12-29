// preview.html of an unzipped export, with its real preview.js and player.js. The page is a
// stand-in that draws nothing: it hands out the refreshes of a screen, some of them late,
// and notes which picture of the sheet was on the canvas from one refresh to the next.
// qa/preview-first-browser.py looks at the screen of a new browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createVfxPlayer,startParticlePreview} from '../studio/export/particle-player.js';

const OPENING=7;  // F0 to F6 of 30 pictures a second
const steady=(count,ms)=>Array.from({length:count},()=>ms);
function sheet(durations,depth=false){
  const durationMs=durations.reduce((a,b)=>a+b,0);
  return {frames:durations.map((duration,i)=>({duration,frame:{x:i*10,y:0,w:8,h:8},pivot:{x:.5,y:.5}})),
    meta:{image:'atlas.png',vfx:{fps:30,durationMs,...(depth?{depthSheets:{back:'back.png',front:'front.png'}}:{})}}};
}
async function open(durations,{depth=false,broken=null}={}){
  const atlas=sheet(durations,depth),elements={},queue=[],images=[];
  let drawn=[];
  const context={save(){},restore(){},clearRect(){drawn=[];},drawImage:(image,x,y,w,h,...at)=>drawn.push([image.src,x/10,...at.slice(0,2)])};
  const canvas={width:768,height:432,getContext:()=>context,getBoundingClientRect:()=>({left:0,top:0,width:768,height:432})};
  const page=vm.createContext({
    document:{querySelector:id=>id==='canvas'?canvas:id==='#effect-data'?{textContent:JSON.stringify({name:'시험',atlas})}:elements[id]??={disabled:id==='#replay'}},
    Image:class{constructor(){images.push(this);}async decode(){this.decoded=true;if(broken===this.src)throw Error('broken');}},
    requestAnimationFrame:run=>queue.push(run)
  });
  vm.runInContext(createVfxPlayer.toString()+'\n('+startParticlePreview.toString()+')(createVfxPlayer);',page);
  assert.equal(queue.length,0,'nothing plays before the sheet is there');
  images[0].onload();
  await new Promise(setImmediate);
  let now=1000;
  return {
    atlas,elements,queue,images,canvas,
    click:(x,y)=>canvas.onpointerdown({clientX:x,clientY:y}),
    // One refresh `ms` after the last one. Returns what is on the canvas from here on.
    refresh(ms){
      now+=ms;
      assert.ok(queue.length<2);
      queue.shift()?.(now);
      return drawn;
    },
    // Plays with these times between the refreshes, then steadily to the end.
    play(waits,usual=1000/60){
      const spans=[],rest=[...waits];
      let before=0;
      for(let next=this.refresh(0);queue.length||next.length;){
        const ms=rest.shift()??usual,picture=next[0]?.[1];
        next=this.refresh(ms);
        if(picture===undefined)continue;
        if(spans.at(-1)?.picture!==picture)spans.push({picture,ms:0,refreshes:0,late:before>1.5*usual});
        spans.at(-1).ms+=ms;spans.at(-1).refreshes++;
        before=ms;
        assert.ok(spans.length<5000);
      }
      return spans;
    }
  };
}
const total=spans=>spans.reduce((n,s)=>n+s.ms,0);
const inOrder=spans=>spans.every((s,i)=>!i||s.picture>spans[i-1].picture);
const thirty=steady(108,1000/30);

test('without a stop of the screen a playback is the real time',async()=>{
  for(const hz of [30,50,60,75,90,100,120,144,240])for(const durations of [thirty,steady(60,1000/60),steady(60,20),steady(40,25),steady(30,1000/24),
    steady(20,100),[...steady(40,1000/30),1000/60]]){
    // Like a real screen never exactly in step with the pictures.
    const refresh=1000/hz/.9993,page=await open(durations),name=hz+' Hz, '+durations[0];
    // A screen with 30 is not known before its first refresh, see the missed one below. The next playback has it.
    if(hz===30)page.play([],refresh),page.elements['#replay'].onclick();
    const spans=page.play([],refresh);
    // Exactly what the plain time shows at every refresh.
    const plain=[],ends=[];let end=0;
    for(const d of durations)ends.push(end+=d);
    for(let now=1000,start=1000;now-start<end;now+=refresh){
      const picture=ends.findIndex(e=>now-start<e);
      if(plain.at(-1)?.picture===picture)plain.at(-1).ms+=refresh;
      else plain.push({picture,ms:refresh});
    }
    assert.deepEqual(spans.map(s=>s.picture),plain.map(s=>s.picture),name);
    for(const [i,s] of spans.entries())assert.ok(Math.abs(s.ms-plain[i].ms)<.01,name+' F'+s.picture+' '+s.ms+' '+plain[i].ms);
  }
});

test('a stop of the screen anywhere in the opening costs no picture and is only added',async()=>{
  let runs=0;
  for(const hz of [30,60,75,120,144])for(const before of [0,1,2,3,5,8,13])for(const stop of [40,55,70,140,600])for(const second of [0,55]){
    const refresh=1000/hz,at=before*refresh;
    if(at>150)continue;
    const waits=[...steady(before,refresh),stop,...(second?[refresh,refresh,second]:[])];
    const page=await open(thirty),spans=page.play(waits,refresh),name=`${hz} Hz, ${stop} ms after ${at.toFixed()} ms, then ${second}`;
    assert.deepEqual(spans.slice(0,OPENING).map(s=>s.picture),[0,1,2,3,4,5,6],name);
    assert.ok(inOrder(spans),name);
    // No picture is there for one refresh only, also not after the stop.
    for(const s of spans.slice(0,OPENING))assert.ok(s.ms>=Math.min(19,33.4),name+' F'+s.picture+' '+s.ms);
    const stopped=stop+(stop>35&&second?second:0),late=total(spans)-3600;
    // A screen with 30 also has its very first refresh taken for a missed one.
    assert.ok(late>-refresh-.1&&late<stopped+45+(hz===30?refresh:0),name+' late '+late);
    runs++;
  }
  assert.ok(runs>200,String(runs));
});

test('a missed refresh leaves the picture that was on the canvas another two',async()=>{
  // Chrome was seen to put the drawings before and after such a gap on the screen as one.
  for(const hz of [60,75,90])for(let at=1;at<18;at++){
    const refresh=1000/hz,page=await open(thirty),spans=page.play([refresh,60,...steady(at,refresh),2*refresh],refresh),name=hz+' Hz, '+at;
    assert.deepEqual(spans.slice(0,OPENING).map(s=>s.picture),[0,1,2,3,4,5,6],name);
    // The last gap can also come at the refresh that starts a picture.
    for(const s of spans.slice(0,OPENING))assert.ok(s.refreshes-(s.late?1:0)>=2,name+' F'+s.picture);
    const late=total(spans)-3600;
    assert.ok(late>60-refresh-.1&&late<60+5*refresh,name+' late '+late);
  }
  // The very first one, when it is not known how fast the screen is.
  for(const hz of [30,60,75,90]){
    const refresh=1000/hz,gap=hz===30?refresh:2*refresh,page=await open(thirty),spans=page.play([gap],refresh),name=hz+' Hz, the first';
    assert.deepEqual(spans.slice(0,OPENING).map(s=>s.picture),[0,1,2,3,4,5,6],name);
    assert.ok(spans[0].refreshes>=(hz===30?2:3),name+' '+spans[0].refreshes);
    const late=total(spans)-3600;
    assert.ok(late>-refresh-.1&&late<gap+refresh+.1,name+' late '+late);
  }
  // A busy computer misses every second one. The time goes on.
  for(const hz of [60,75,144])for(const gap of [2,3,5]){
    const refresh=1000/hz,page=await open(thirty),spans=page.play(steady(400,0).map((_,i)=>i%2?refresh*gap:refresh),refresh),name=hz+' Hz, every second '+gap;
    assert.deepEqual(spans.slice(0,OPENING).map(s=>s.picture),[0,1,2,3,4,5,6],name);
    assert.ok(total(spans.slice(0,OPENING))<OPENING*(1000/30+2*gap*refresh+2*refresh),name+' '+total(spans.slice(0,OPENING)));
  }
});

test('openings as new browsers had them put each picture on the screen for two refreshes',async()=>{
  // Chrome 159 with an exported ZIP: when the page had its refresh, and when the screen had what was drawn
  // then. After these rows both are the same. Up to three late refreshes come in a row.
  for(const rows of [
    [[0,93],[26,93],[93,107],[120,120]],[[0,107],[40,107],[106,120],[133,133]],[[0,80],[26,80],[80,93],[106,107],[120,120]],
    [[0,174],[26,174],[106,187],[120,201],[213,214]],[[0,173],[133,173],[173,187],[200,200]],[[0,107],[40,120],[53,133],[120,147],[160,160]]
  ]){
    const page=await open(thirty),shown=new Map(),name=rows.map(r=>r[0]).join();
    while(rows.length<45)rows.push([rows.at(-1)[0]+1000/75,rows.at(-1)[0]+1000/75]);
    const drawn=rows.map(([at],i)=>page.refresh(i?at-rows[i-1][0]:0)[0][1]);
    rows.slice(1).forEach(([,at],i)=>shown.set(drawn[i],(shown.get(drawn[i])??0)+at-rows[i][1]));
    for(let n=0;n<OPENING;n++)assert.ok(shown.get(n)>=25,name+' F'+n+' '+shown.get(n));
  }
});

test('while every refresh is slow each brings the next picture, afterwards time is real',async()=>{
  for(const slow of [40,50,80]){
    const page=await open(thirty),spans=page.play([],slow);
    // The first three long refreshes are not known to be some of many.
    assert.deepEqual(spans.slice(0,OPENING).map(s=>[s.picture,s.ms]),[[0,4*slow],...[1,2,3,4,5,6].map(n=>[n,slow])],String(slow));
    assert.ok(inOrder(spans));
    const rest=total(spans.slice(OPENING)),real=3600-7000/30;
    assert.ok(Math.abs(rest-real)<=2*slow,slow+' ms: '+rest);
  }
});

test('after the opening a stop is real time',async()=>{
  const page=await open(thirty),waits=[...steady(30,1000/60),120],spans=page.play(waits),shown=spans.map(s=>s.picture);
  assert.ok(!shown.includes(16)&&!shown.includes(17),shown.slice(12,20).join());
  assert.ok(Math.abs(total(spans)-3600)<17,String(total(spans)));
});

test('a play by hand starts at its own first picture, also on top of another one',async()=>{
  const page=await open(thirty),refresh=1000/75;
  assert.deepEqual(page.refresh(0).map(d=>d[1]),[0]);
  for(let i=0;i<40;i++)page.refresh(refresh);
  page.click(100,50);
  page.click(300,60);
  const both=page.refresh(refresh);
  assert.deepEqual(both.map(d=>d[1]),[16,0,0]);
  assert.deepEqual(both.slice(1).map(d=>d.slice(2)),[[96,46],[296,56]]);
  // The new ones have their opening although the first one is long past it.
  assert.deepEqual(page.refresh(60).map(d=>d[1]),[16,0,0]);
  const seen=new Set();
  while(page.queue.length)for(const d of page.refresh(refresh).slice(-1))seen.add(d[1]);
  assert.equal(seen.size,108);
  // The pause between two playbacks is not part of the next one.
  page.elements['#replay'].onclick();
  assert.deepEqual(page.refresh(90000),[['atlas.png',0,380,212]]);
  assert.deepEqual(page.refresh(60).map(d=>d[1]),[0]);
  assert.deepEqual(page.refresh(refresh).map(d=>d[1]),[0]);
});

test('the sheets are decoded before the first refresh, and a broken one is said',async()=>{
  const page=await open(thirty,{depth:true});
  assert.deepEqual(page.images.map(i=>[i.src,i.decoded]),['atlas.png','back.png','front.png','character-guide.png'].map(n=>[n,true]));
  assert.equal(page.elements['#replay'].disabled,false);
  const back=page.refresh(0);
  assert.deepEqual(back.map(d=>d[0]),['back.png','character-guide.png','front.png']);
  for(const name of ['atlas.png','front.png']){
    const broken=await open(thirty,{depth:true,broken:name});
    assert.equal(broken.queue.length,0);
    assert.equal(broken.elements['#replay'].disabled,true);
    assert.match(broken.elements['#status'].textContent,/열 수 없습니다/);
  }
});
