// The currents of the second bundle of lightning, measured beside the original: their light,
// how bright they are, how they cool, whether they keep their path and what they hold on to.
// The means and the worst frame are looked at together, on the seeds of the page and on the
// first sixteen, so a good mean cannot hide a frame that has gone wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {editionStyle,setEdition} from '../src/effects/material-parts/editions.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {createShortArcs,restCalls} from '../src/effects/material-parts/short-arcs.js';
import {boltDrawing,effects,forms,layerId,picture} from '../tools/bolt-batch-2/drawings.js';

const five=['charge','thunder','pulse','plasma','body'];
const wide=name=>[...new Set([...effects[name].seeds,...Array.from({length:16},(_,i)=>i+1)])];
const mean=list=>list.reduce((n,v)=>n+v,0)/(list.length||1),round=v=>Math.round(v*100)/100;
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
const inked=v=>v>>>24>=40,luma=v=>.3*(v&255)+.59*(v>>>8&255)+.11*(v>>>16&255),strong=v=>Math.max(v&255,v>>>8&255,v>>>16&255);
const near=[];
for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)if(x*x+y*y<=64)near.push([x,y]);
near.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
// How much light there is, how much of it is more than eight cells from everything drawn and
// how many cells are as bright as can be; how much is drawn, how bright that is, how much of
// it is white, and the share that is lost in white before the bright background.
function measure(f){
  const {w,h,color,light}=f,bright=picture(f,'bright'),out={light:0,far:0,full:0,area:0,ink:0,white:0,lost:0};
  for(let i=0;i<color.length;i++){
    if(inked(color[i])){
      const v=color[i];
      out.area++;out.ink+=luma(v);out.white+=Math.min(v&255,v>>>8&255,v>>>16&255)>=200;out.lost+=Math.min(bright[i*4],bright[i*4+1],bright[i*4+2])>=248;
    }
    const v=light[i]&&strong(light[i]);
    if(!v)continue;
    out.light+=v;out.full+=v>=250;
    const x=i%w,y=(i-x)/w;
    if(!near.some(([a,b])=>x+a>=0&&y+b>=0&&x+a<w&&y+b<h&&inked(color[(y+b)*w+x+a])))out.far+=v;
  }
  for(const key of ['ink','white','lost'])out[key]/=out.area||1;
  return out;
}
// The cells that are closed in by a line, in patches of six and more.
function closed({w,h,color}){
  const seen=new Uint8Array(w*h);
  let all=0;
  for(let i=0;i<w*h;i++){
    if(seen[i]||inked(color[i]))continue;
    const stack=[i];
    let cells=0,open=false;
    seen[i]=1;
    while(stack.length){
      const j=stack.pop(),x=j%w,y=(j-x)/w;
      cells++;
      open||=!x||!y||x===w-1||y===h-1;
      for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        const k=v*w+u;
        if(u>=0&&v>=0&&u<w&&v<h&&!seen[k]&&!inked(color[k])){seen[k]=1;stack.push(k);}
      }
    }
    if(!open&&cells>=6)all+=cells;
  }
  return all;
}
const share=(f,g)=>{
  let both=0,either=0;
  f.color.forEach((v,i)=>{const x=inked(v),y=inked(g.color[i]);both+=x&&y;either+=x||y;});
  return either?both/either:null;
};
const every=new Map();
// Every frame that has a current on these seeds, measured once for both versions.
function frames(name){
  if(!every.has(name)){
    const list=[];
    for(const seed of wide(name)){
      const two=forms.map(form=>boltDrawing(name,'smoke',seed,form));
      let last=null;
      for(const [from,to] of effects[name].spans)for(let n=from;n<=to;n++){
        const read=two.map(d=>copy(d.read(n)));
        if(!read[0].color.some(inked)){last=null;continue;}
        list.push({seed,n,of:read.map(measure),ring:read.map(closed),same:last&&read.map((f,i)=>share(f,last[i])),still:last&&!differ(read[1].color,last[1].color),dead:last&&!differ(read[1].light,last[1].light)});
        last=read;
      }
    }
    every.set(name,list);
  }
  return every.get(name);
}
const worst=(list,value)=>list.reduce((a,b)=>value(b)>value(a)?b:a),called=({seed,n})=>'s'+seed+' F'+n;

// The layer drawn by the original and in the new way, with every light it asks for, and what
// the original hands on to the new drawing.
function asked(name,seed){
  const {source,layer:key,edition}=effects[name],offered=restCalls[source][1],own=editionStyle(source,[{id:layerId(name),edition}],{seed}),lists=[[],[]],calls=[];
  const read=lists.map((list,i)=>{
    const fx=createPart(source,key,{seed,stylePass(view,pass,t){
      if(pass!==key)return;
      if(i){
        own(view,pass,t);
        const paint=view[offered];
        view[offered]=(...more)=>{calls.push(more);return paint(...more);};
      }
      // Every light, by the word it is asked for with. What a glow does inside is its own.
      let inside=0;
      for(const word of ['glow','glowLine','add','light','lightDisc','lightRing']){
        const draw=view[word];
        if(typeof draw==='function')view[word]=function(...args){
          if(!inside)list.push([word,...args]);
          inside++;
          try{return draw.apply(this,args);}finally{inside--;}
        };
      }
    }}),frame=materialFrame(source);
    let n=0;
    return at=>{
      for(;n<at;n++)fx.update(1/30);
      frame.color.fill(0);frame.light.fill(0);list.length=0;if(i)calls.length=0;
      fx.draw(frame);
      return copy(frame);
    };
  });
  return n=>({pictures:read.map(draw=>draw(n)),lists,calls,frame:materialFrame(source)});
}
const covered=(f,frame,x,y,far)=>{
  const p=Math.floor(x)-frame.ox,q=Math.floor(y)-frame.oy,k=Math.ceil(far);
  if(p<1||q<1||p>=f.w-1||q>=f.h-1)return true;
  for(let j=-k;j<=k;j++)for(let i=-k;i<=k;i++)if(i*i+j*j<=far*far&&p+i>=0&&q+j>=0&&p+i<f.w&&q+j<f.h&&inked(f.color[(q+j)*f.w+p+i]))return true;
  return false;
};
for(const name of five)test(name+': the light is asked for as before, as often, in the same order, as wide, as bright and in the same colour, and it lies on the new current',()=>{
  let spots=0,moved=0,off=0;
  for(const seed of [...effects[name].seeds.slice(0,4),7,12]){
    const at=asked(name,seed);
    for(let n=0;n<effects[name].length;n++){
      const {pictures:[,now],lists:[was,list],frame}=at(n),said=[name,seed,'F'+n].join(' ');
      assert.equal(list.length,was.length,said);
      list.forEach(([word,...args],i)=>{
        const [before,...old]=was[i],places=word==='glowLine'?4:2;
        assert.deepEqual([word,args.slice(places)],[before,old.slice(places)],said+' '+i);
        spots++;moved+=Math.hypot(args[0]-old[0],args[1]-old[1])>1;
        off+=!covered(now,frame,args[0],args[1],3)||places>2&&!covered(now,frame,args[2],args[3],3);
      });
    }
  }
  assert.ok(spots>{charge:900,thunder:200,pulse:3000,plasma:5000,body:2000}[name]&&moved>spots*(name==='pulse'?.05:.2),[name,spots,moved].join(' '));
  assert.ok(off<=spots*(name==='plasma'?.02:0),[name,'off the current',off,'of',spots].join(' '));
});

for(const name of five)test(name+': as much light as before, piled up nowhere, and none of it is left behind',()=>{
  const list=frames(name).filter(({of:[a]})=>a.light>500),light=list.map(({of:[a,c]})=>c.light/a.light),said=[name,mean(light),Math.min(...light),called(worst(list,({of:[a,c]})=>-c.light/a.light)),Math.max(...light),...list.filter(({of:[a,c]})=>c.light/a.light<.8).map(f=>called(f)+':'+f.of.map(({light})=>light).join('>'))].join(' ');
  // The strokes of the plasma are laid stretch by stretch. A shorter one takes less room, most of
  // all on the last frames, where next to none is left.
  const [low,least,most]={charge:[.995,.95,1.05],thunder:[.995,.95,1.05],pulse:[.99,.88,1.1],plasma:[.92,.6,1.2],body:[.995,.99,1.01]}[name];
  assert.ok(mean(light)>low&&mean(light)<1.01&&Math.min(...light)>least&&Math.max(...light)<most,said);
  if(name==='plasma')assert.ok(list.filter(({n,of:[a,c]})=>c.light/a.light<.8).every(({n,of:[a]})=>n>=18&&a.light<12000),said);
  assert.ok(mean(list.map(({of})=>of[1].full))<mean(list.map(({of})=>of[0].full))*1.08+2,said);
  const [was,now]=[0,1].map(i=>list.map(({of})=>100*of[i].far/of[i].light));
  assert.ok(mean(now)<(name==='plasma'?.4:.05)&&Math.max(...now)<(name==='plasma'?9:.5)&&mean(now)<mean(was)+.02,[name,mean(was),mean(now),Math.max(...now)].join(' '));
});

for(const name of five)test(name+': the current is nearly as bright as the original, as large, and never lost in white more than that',()=>{
  const list=frames(name).filter(({of:[a,c]})=>a.area>=8&&c.area>=4),of=(i,key)=>list.map(({of})=>of[i][key]);
  const said=[0,1].map(i=>[mean(of(i,'ink')),Math.min(...of(i,'ink')),mean(of(i,'white')),mean(of(i,'lost')),mean(of(i,'area'))].map(round).join('/')).join(' ')+' '+called(worst(list,({of})=>-of[1].ink));
  // Mean, and the darkest frame, 0 to 255.
  const [some,least]={charge:[185,125],thunder:[165,125],pulse:[148,98],plasma:[185,165],body:[190,145]}[name];
  assert.ok(mean(of(1,'ink'))>some&&Math.min(...of(1,'ink'))>least&&mean(of(1,'ink'))>mean(of(0,'ink'))*.83&&mean(of(1,'ink'))<mean(of(0,'ink'))*1.02,name+' '+said);
  const area=mean(of(1,'area'))/mean(of(0,'area'));
  assert.ok(area>.72&&area<(name==='plasma'?1.45:1.05),[name,area].join(' '));
  assert.ok(mean(of(1,'lost'))<mean(of(0,'lost'))+.03,name+' '+said);
});

for(const name of five)test(name+': it is white when it strikes and blue where it stays, keeps its path and never stands still',()=>{
  const list=frames(name).filter(({same})=>same&&same.every(v=>v!==null)),[was,now]=[0,1].map(i=>mean(list.map(({same})=>same[i])));
  const gain={charge:.25,thunder:.45,pulse:.06,plasma:.12,body:.1}[name],said=[name,was,now].map(v=>v>0?round(v):v).join(' ');
  assert.ok(now>was+gain,said);
  // Where the last frame is still there it has cooled. The original is as white as ever.
  const [struck,stays]=[list.filter(({same})=>same[1]<.2),list.filter(({same})=>same[1]>.5)],heat=(some,i)=>mean(some.map(({of})=>of[i].white));
  const cooled=[0,1].map(i=>heat(struck,i)-heat(stays,i)),deep={charge:.15,thunder:.2,pulse:.05,plasma:.05,body:.25}[name];
  assert.ok(struck.length>20&&stays.length>20&&cooled[1]>deep&&cooled[1]>cooled[0]+deep*.6,[said,...cooled.map(round),struck.length,stays.length].join(' '));
  // The light is never the same twice. A thread that is about to go out may keep its cells for
  // one frame more under it. On one of the seeds it is two, with fourteen cells.
  const still=list.filter(({still})=>still);
  assert.ok(!still.some(({dead})=>dead)&&still.length<=list.length*(name==='thunder'?.09:.03)&&still.every(({seed,n,of})=>of[1].area<(still.some(f=>f.seed===seed&&f.n===n-1)?16:45)&&!still.some(f=>f.seed===seed&&f.n===n+2&&still.some(g=>g.seed===seed&&g.n===n+1))),[name,'still',still.length,list.length,...still.map(f=>called(f)+':'+f.of[1].area+(f.dead?'!':''))].join(' '));
});

test('a current closes no more rings than the original, on the mean and on the worst frame',()=>{
  const most={charge:[2.5,160],thunder:[0,0],pulse:[4,300],plasma:[52,700],body:[1,40]};
  for(const name of five){
    const list=frames(name),[was,now]=[0,1].map(i=>mean(list.map(({ring})=>ring[i]))),top=worst(list,({ring})=>ring[1]),[some,one]=most[name],said=[name,was,now,top.ring,called(top)].join(' ');
    assert.ok(now<=some&&top.ring[1]<=one&&now<=was*1.25+1,said);
  }
  // Known and left as it is: on seed 35 two arcs of the plasma cross and enclose as much as the
  // original does on its frame 0, only for longer.
  const ring=(seed,n)=>forms.map(form=>closed(boltDrawing('plasma','smoke',seed,form).read(n)));
  const [first,later]=[ring(35,0),ring(35,4)];
  assert.ok(first[0]>600&&later[1]>later[0]&&later[1]<first[0],[first,later].join(' | '));
});

test('a current holds on to the places the original gives it: the core, two places of the body, the foot and the floor',()=>{
  let held=0;
  for(const name of ['charge','body'])for(const seed of wide(name)){
    const at=asked(name,seed);
    for(let n=0;n<effects[name].length;n++){
      const {pictures:[,now],calls,frame}=at(n);
      for(const call of calls){
        // The core for what whips into it, and both ends of an arc of the body.
        const ends=name==='body'?[call[5+1],call[5+2]]:call[0]==='whip'?[call.slice(-2)]:[];
        for(const [x,y] of ends){held++;assert.ok(covered(now,frame,x,y,2.3),[name,seed,'F'+n,call[0],round(x),round(y)].join(' '));}
      }
    }
  }
  assert.ok(held>4000,String(held));
});

test('the currents of the plasma stay on the beat of the original, grow and shrink with its shell, and go with it',()=>{
  for(const seed of [7,5,17,53]){
    const [was,now]=forms.map(form=>boltDrawing('plasma','smoke',seed,form)),width=(d,n)=>{const f=d.read(n);let far=0;f.color.forEach((v,i)=>{if(inked(v))far=Math.max(far,Math.hypot(i%f.w-d.x,Math.floor(i/f.w)-d.y));});return far;};
    // As far out as the original while they burn, and drawn back into the heart at the end.
    const out=[2,4,6,8].map(n=>[width(was,n),width(now,n)]);
    assert.ok(out.every(([a,b])=>b<a*1.6+4&&b>a*.55),[seed,...out.flat().map(round)].join(' '));
    assert.ok(width(now,22)<26&&width(now,22)<width(now,10)*.7,[seed,width(now,10),width(now,22)].join(' '));
    // White on the beat, and less so between two of them.
    const white=n=>measure(now.read(n)).white,beat=[],between=[];
    for(let n=2;n<=14;n++)(n/30*18-Math.floor(n/30*18+1e-9)<.5?beat:between).push(white(n));
    assert.ok(mean(beat)>mean(between)+.05,[seed,mean(beat),mean(between)].join(' '));
  }
});

test('an electrified body repeats without a seam, and a frame is the same whatever was drawn before it',()=>{
  const player=seed=>{
    const made=newMaterialLayer(layerId('body'));
    setEdition(made,effects.body.edition);
    return createBundlePlayer({...newBundle(),timing:'original',options:{seed},layers:[made]});
  };
  for(const seed of effects.body.seeds){
    const [a,b]=[player(seed),player(seed)];
    assert.equal(a.frames,60);
    const round=[58,59,0,1].map(n=>copy(a.render(n))),fresh=[0,1,58,59].map(n=>copy(b.render(n)));
    [[0,2],[1,3],[2,0],[3,1]].forEach(([i,j])=>assert.equal(differ(round[i].color,fresh[j].color)+differ(round[i].light,fresh[j].light),0,'s'+seed+' '+i));
    // The two last frames are one arc, white and then blue, and the first starts a new one.
    const d=boltDrawing('body','smoke',seed,'candidate'),[x,y,z,w]=[58,59,0,1].map(n=>copy(d.read(n))),[p,q]=forms.map(form=>{const e=boltDrawing('body','smoke',seed,form),end=copy(e.read(59));return differ(end.color,e.read(0).color);});
    assert.ok(share(x,y)>.45&&share(z,w)>.45&&share(y,z)<.4&&measure(x).white>measure(y).white,[seed,share(x,y),share(y,z),share(z,w),measure(x).white,measure(y).white].map(v=>round.length&&v).join(' '));
    assert.ok(q<=p*1.3+10,[seed,p,q].join(' '));
  }
  for(const name of five)for(const kind of ['smoke','whole']){
    const {spans:[[from,to]],length}=effects[name],d=boltDrawing(name,kind,17,'candidate'),at=[from+1,to-1,length-1,from+3],were=at.map(n=>copy(d.read(n)));
    for(const i of [3,0,2,1,3,1,0]){
      const f=d.read(at[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,[name,kind,'F'+at[i]].join(' '));
    }
  }
});

test('a small arc after the thunderclap is out on the frames the original leaves out, lights up again after them, and its bolt is not touched',()=>{
  // Seeds 1 to 32 in the time of the original. The bolt beside it is the original, whose last
  // frame the catalogue leaves out when it plays that layer alone. That is not about this layer.
  let gaps=0,again=0;
  for(let seed=1;seed<=32;seed++){
    const [was,now]=forms.map(form=>boltDrawing('thunder','smoke',seed,form)),on=[was,now].map(d=>Array.from({length:21},(_,i)=>d.read(i+10).color.some(inked)));
    assert.deepEqual(on[1],on[0],'s'+seed);
    on[1].forEach((there,i)=>{
      if(there||!i||!on[1][i-1]||!on[1][i+1])return;
      gaps++;
      const [before,after]=[i+9,i+11].map(n=>measure(now.read(n)));
      again+=after.white>=before.white-.05;
    });
  }
  assert.ok(gaps>30&&again>gaps*.7,[gaps,again].join(' '));
});

test('the painter keeps the large bends and both ends of a line, and draws nothing where there is nothing',()=>{
  const ink=createShortArcs(),line=[[0,0],[2,3],[4,0],[6,4],[8,0],[10,3],[12,1],[14,2],[16,0]];
  const bent=ink.bent(line,5);
  assert.deepEqual([bent[0],bent.at(-1)],[line[0],line.at(-1)]);
  assert.ok(bent.length<line.length&&bent.length>=3&&bent.every(p=>line.includes(p)),JSON.stringify(bent));
  assert.deepEqual(ink.along(line,0),line[0]);
  assert.deepEqual(ink.along(line,1).map(round),line.at(-1));
  const cells=[];
  ink.flush({px:(...cell)=>cells.push(cell)},['a','b','c','d','e','f','g','h']);
  assert.equal(cells.length,0);
  ink.line(line,2,1);
  ink.flush({px:(...cell)=>cells.push(cell)},['a','b','c','d','e','f','g','h']);
  assert.ok(cells.length>20&&new Set(cells.map(([x,y])=>x+','+y)).size===cells.length&&cells.some(([,,c])=>c==='h')&&cells.every(([,,c])=>'defgh'.includes(c)));
});
