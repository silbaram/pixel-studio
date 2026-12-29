// The light of the second drawing of the five bolts, measured beside the original and beside
// the first one, in which it stayed where the original had it. The means, the worst frame
// and the brightness are looked at together, on the seeds of the reviews and on others: a
// good share must not come from a bolt that is dim, thick or hardly lit. The first drawing
// has its own test, which keeps its light where it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import {stroke} from '../upstream/src/fx/lightning/_lib.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {editionStyle,setEdition} from '../src/effects/material-parts/editions.js';
import {createLitArcs} from '../src/effects/material-parts/lit-arcs.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {boltDrawing,effects,forms,layerId,picture} from '../tools/bolt-batch-1-lit/drawings.js';

const five=['zap','coil','charge','thunder','spark'];
// Those of the reviews and the first sixteen.
const wide=name=>[...new Set([...effects[name].seeds,...Array.from({length:16},(_,i)=>i+1)])];
const mean=list=>list.reduce((n,v)=>n+v,0)/(list.length||1),round=v=>Math.round(v*100)/100;
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
const inked=v=>v>>>24>=40,luma=v=>.3*(v&255)+.59*(v>>>8&255)+.11*(v>>>16&255),strong=v=>Math.max(v&255,v>>>8&255,v>>>16&255);
const near=[];
for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)if(x*x+y*y<=64)near.push([x,y]);
near.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
// How much light there is, how much of it is more than eight cells from everything drawn, how
// many cells are lit clearly and how many as bright as can be, how much is drawn and how
// bright that is, and the share that is lost in white before the bright background.
function measure(f){
  const {w,h,color,light}=f,bright=picture(f,'bright'),out={light:0,far:0,lit:0,full:0,area:0,ink:0,white:0};
  for(let i=0;i<color.length;i++){
    if(inked(color[i])){out.area++;out.ink+=luma(color[i]);out.white+=Math.min(bright[i*4],bright[i*4+1],bright[i*4+2])>=248;}
    const v=light[i]&&strong(light[i]);
    if(!v)continue;
    out.light+=v;out.lit+=v>=24;out.full+=v>=250;
    const x=i%w,y=(i-x)/w;
    if(!near.some(([a,b])=>x+a>=0&&y+b>=0&&x+a<w&&y+b<h&&inked(color[(y+b)*w+x+a])))out.far+=v;
  }
  out.ink/=out.area||1;out.white*=100/(out.area||1);
  return out;
}
// The patches of six cells and more that a line closes in on itself.
function rings({w,h,color}){
  const seen=new Uint8Array(w*h),found=[];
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
    if(!open&&cells>=6)found.push(cells);
  }
  return found;
}
const every=new Map();
// Every frame of the discharges on these seeds, measured once for all three versions.
function frames(name){
  if(!every.has(name)){
    const list=[];
    for(const seed of wide(name)){
      const three=forms.map(form=>boltDrawing(name,'smoke',seed,form));
      effects[name].spans.forEach(([from,to],turn)=>{for(let n=from;n<=to;n++){
        const read=three.map(d=>d.read(n));
        if(read[0].color.some(Boolean))list.push({seed,n,turn,at:n-from,of:read.map(measure),rings:read.map(rings)});
      }});
    }
    every.set(name,list);
  }
  return every.get(name);
}
const worst=(list,value)=>list.reduce((a,b)=>value(b)>value(a)?b:a),called=({seed,n})=>'s'+seed+' F'+n;

// The layer drawn once by the original through the offer of the bolt and once in the new way,
// with everything it asks for written down.
function asked(name,seed){
  const {source,layer:key,edition}=effects[name],own=editionStyle(source,[{id:layerId(name),edition}],{seed}),lists=[[],[]];
  const read=lists.map((list,i)=>{
    const fx=createPart(source,key,{seed,stylePass(view,pass,t){
      if(pass!=='stroke')return;
      if(i)own(view,pass,t);
      const paint=i?view.bolt:(bolt,k,C,s,o)=>stroke(view,bolt,k,C,s,o);
      let taken='',arrived=true;
      view.bolt=(...bolt)=>{
        const was=JSON.stringify(bolt);
        taken='bolt';arrived=bolt[6]>=0;paint(...bolt);taken='';arrived=true;
        assert.equal(JSON.stringify(bolt),was);
      };
      for(const word of ['px','put','dot','blend','blendPx','glow','add','light','circle','ellipse','disc','each']){
        const draw=view[word];
        view[word]=function(...args){
          if(!taken||word==='glow'||!arrived)list.push([taken,word,arrived,...args.map(v=>typeof v==='function'?'function':v)]);
          return draw.apply(this,args);
        };
      }
    }}),frame=materialFrame(source);
    let n=0;
    return at=>{
      for(;n<at;n++)fx.update(1/30);
      frame.color.fill(0);frame.light.fill(0);list.length=0;
      fx.draw(frame);
      return copy(frame);
    };
  });
  return n=>({pictures:read.map(draw=>draw(n)),lists,frame:materialFrame(source)});
}
for(const name of five)test(name+': the light is asked for spot by spot as before, only the place is another, and that is on the new bolt',()=>{
  let spots=0,moved=0,others=0;
  for(const seed of [...effects[name].seeds.slice(0,4),7,12]){
    const at=asked(name,seed);
    for(let n=0;n<effects[name].length;n++){
      const {pictures:[,now],lists:[was,list],frame}=at(n),said=[name,seed,'F'+n].join(' ');
      assert.equal(list.length,was.length,said);
      list.forEach(([taken,word,arrived,x,y,...look],i)=>{
        const [a,b,c,u,v,...before]=was[i];
        // As many, in the same order, as wide, as bright and in the same colour. All that is
        // not the bolt, the other arcs of the coil among it, stays where it is, and so does
        // the bolt before it has arrived.
        assert.deepEqual([taken,word,arrived,look],[a,b,c,before],said+' '+i);
        if(!taken||!arrived){
          assert.deepEqual([x,y],[u,v],said+' '+i);
          others+=!taken;
          return;
        }
        spots++;moved+=Math.hypot(x-u,y-v)>1;
        const p=Math.floor(x)-frame.ox,q=Math.floor(y)-frame.oy;
        let on=p<1||q<1||p>=now.w-1||q>=now.h-1;
        for(let k=-2;k<=2&&!on;k++)for(let l=-2;l<=2&&!on;l++)on=inked(now.color[(q+k)*now.w+p+l]);
        assert.ok(on,said+' '+[x,y].map(round));
      });
    }
  }
  assert.ok(spots>600&&moved>spots*.2,[name,spots,moved].join(' '));
  assert.equal(others>5000,name==='coil',[name,others].join(' '));
});

for(const name of five)test(name+': as much light as before, spread as wide and piled up nowhere',()=>{
  const list=frames(name).filter(({of:[a]})=>a.light>500),share=(key,from=0)=>list.filter(({of:[a]})=>a[key]>from).map(({of:[a,,c]})=>c[key]/a[key]);
  const light=share('light'),lit=share('lit',60),least=list[light.indexOf(Math.min(...light))];
  // Spots that lie on each other saturate, so a frame may lose or gain a few per cent.
  assert.ok(Math.abs(mean(light)-1)<.012&&Math.min(...light)>.9&&Math.max(...light)<1.06,[name,mean(light),Math.min(...light),called(least),Math.max(...light)].join(' '));
  assert.ok(Math.abs(mean(lit)-1)<.04&&Math.min(...lit)>.72&&Math.max(...lit)<1.4,[name,mean(lit),Math.min(...lit),Math.max(...lit)].join(' '));
  const [was,now]=[0,2].map(i=>mean(list.map(({of})=>of[i].full)));
  assert.ok(now<was*1.08+2,[name,was,now].join(' '));
  // The first drawing has exactly the light of the original.
  assert.ok(list.every(({of:[a,b]})=>a.light===b.light&&a.lit===b.lit&&a.full===b.full));
});

for(const name of five)test(name+': no light is left behind, neither on the whole nor on any one frame',()=>{
  const list=frames(name).filter(({of:[a]})=>a.light>500),share=i=>list.map(({of})=>100*of[i].far/of[i].light);
  const [was,first,now]=[0,1,2].map(share),most=worst(list,({of})=>of[2].far/of[2].light),absolute=worst(list,({of})=>of[2].far),said=[name,mean(was),mean(first),mean(now),Math.max(...now),called(most),absolute.of[2].far,called(absolute)].join(' ');
  assert.ok(mean(now)<.4&&Math.max(...now)<2.5&&absolute.of[2].far<absolute.of[0].light*.03,said);
  assert.ok(now.every((v,i)=>v<was[i]+2.5),said);
  // The same measurement finds what the reviews found in the first drawing.
  if(name!=='spark')assert.ok(mean(first)>mean(now)*8&&Math.max(...first)>20,said+' '+Math.max(...first));
});

for(const name of five)test(name+': the bolt is bright enough to the end, not thicker than it was, and less of it is lost in white',()=>{
  const list=frames(name).filter(({of:[a,,c]})=>a.area>=30&&c.area>=10),of=(i,key)=>list.map(({of})=>of[i][key]),last=list.filter(({seed,turn,at})=>!list.some(o=>o.seed===seed&&o.turn===turn&&o.at>at));
  const said=[0,1,2].map(i=>[mean(of(i,'ink')),Math.min(...of(i,'ink')),mean(of(i,'white')),mean(of(i,'area')),mean(last.map(({of})=>of[i].ink)),Math.min(...last.map(({of})=>of[i].ink))].map(round).join('/')).join(' ')+' '+called(worst(list,({of})=>-of[2].ink));
  // The brightness of what is drawn, 0 to 255, on the mean, on the darkest frame and on the last one.
  const [some,least]={zap:[140,100],coil:[150,120],charge:[145,120],thunder:[145,115],spark:[140,100]}[name];
  assert.ok(mean(of(2,'ink'))>some&&Math.min(...of(2,'ink'))>least,name+' '+said);
  assert.ok(mean(of(2,'ink'))>mean(of(1,'ink'))&&Math.min(...of(2,'ink'))>Math.min(...of(1,'ink'))&&mean(last.map(({of})=>of[2].ink))>mean(last.map(({of})=>of[1].ink))+15,name+' '+said);
  // It is not a thicker line that holds the light, nor a line that has gone.
  const area=list.map(({of:[a,,c]})=>c.area/a.area);
  assert.ok(mean(area)>.75&&mean(area)<1.02&&Math.min(...area)>.5&&Math.max(...area)<1.5,[name,mean(area),Math.min(...area),Math.max(...area)].join(' '));
  // The two that fly out in every direction are lit to white where they meet, most of all the
  // thunderclap, where little is gained.
  const most={zap:.8,coil:.85,charge:.75,thunder:.92,spark:.85}[name];
  assert.ok(mean(of(2,'white'))<mean(of(0,'white'))*most&&mean(of(2,'white'))>10,name+' '+said);
});

for(const name of five)test(name+': it cools and lights up again on the beat it had, and keeps its path',()=>{
  const list=frames(name),beats=[],same=[[],[],[]],stirred=[];
  for(const seed of wide(name))effects[name].spans.forEach(([from,to],turn)=>{
    const own=list.filter(f=>f.seed===seed&&f.turn===turn),[a,,c]=[0,1,2].map(i=>own.map(({of})=>of[i].ink)),[p,q]=[a,c].map(mean);
    const sum=(x,y)=>x.reduce((n,v,i)=>n+v*y[i],0),u=a.map(v=>v-p),v=c.map(k=>k-q);
    beats.push(sum(u,v)/Math.sqrt(sum(u,u)*sum(v,v)));
    const three=forms.map(form=>boltDrawing(name,'smoke',seed,form)),was=[];
    for(let n=from;n<=to;n++)three.forEach((d,i)=>{
      const f=copy(d.read(n));
      if(!f.color.some(inked)){was[i]=null;return;}
      if(was[i]){
        let both=0,either=0;
        f.color.forEach((v,j)=>{const x=inked(v),y=inked(was[i].color[j]);both+=x&&y;either+=x||y;});
        same[i].push(100*both/either);
        if(i===2)stirred.push(differ(f.color,was[i].color)/both);
      }
      was[i]=f;
    });
  });
  const [a,b,c]=same.map(mean),said=[name,a,b,c,mean(beats),Math.min(...beats),Math.min(...stirred)].map(v=>v>-2?round(v):v).join(' ');
  // Bright where the original is bright, frame after frame. The arc between the rods has a
  // beat of its own, because the original flickers there without one.
  if(name!=='spark')assert.ok(mean(beats)>.7&&Math.min(...beats)>.5,said);
  assert.ok(c>a+(name==='spark'?0:7)&&(name==='spark'||c>b-6),said);
  // It keeps its path and never stands still.
  assert.ok(Math.min(...stirred)>.02,said);
});

test('no line closes a ring on itself where the reviews saw one, and hardly any elsewhere',()=>{
  for(const [name,seed,shown] of [['zap',3,[3,4,5]],['zap',17,[4]],['coil',5,[16]],['spark',17,[42]],['spark',1,[40]]]){
    const [,first,now]=forms.map(form=>shown.map(n=>rings(boltDrawing(name,'smoke',seed,form).read(n)).length));
    assert.ok(now.every(n=>n===0)&&first.some(n=>n>0),[name,seed,first,'|',now].join(' '));
  }
  // On these seeds the three with one bolt have none, or one now and then where a coil has two.
  // Not on every seed: tests/bolts-approved.test.mjs holds the zap that still has one. The bolts of
  // a burst start from one point and cross, as those of the original do, but less often.
  for(const name of five){
    const share=[0,1,2].map(i=>mean(frames(name).map(f=>f.rings[i].reduce((n,v)=>n+v,0)))),said=[name,...share].join(' ');
    assert.ok(name==='zap'||name==='spark'?share[2]===0:share[2]<share[0]&&share[2]<share[1]*.6,said);
  }
});

test('a bolt that turns back on itself is eased, one that does not stays, and its ends never move',()=>{
  const rng=()=>({next:()=>.5}),line=(pts,w=1)=>({w,pts});
  // A stroke of its own that puts a light at every third point, as the real one does. With
  // three times as many points in the bolt of now that is one at every point of the new trunk.
  const lay=(q,bolt)=>{for(const {pts} of bolt.paths)for(let i=0;i<pts.length-1;i+=3)q.glow(...pts[i],4,'c',1);};
  const trunk=points=>{
    const last=points.length-1,fine=Array.from({length:last*3+1},(_,i)=>{const u=Math.min(last-1,Math.floor(i/3)),r=i/3-u;return [0,1].map(k=>points[u][k]+(points[u+1][k]-points[u][k])*r);}),out=[];
    createLitArcs(lay,rng)({glow:(x,y)=>out.push([x,y]),px(){}},{paths:[line(fine)]},.9,Array(9).fill('c'),1,{},()=>({paths:[line(points)]}),2,{});
    return out;
  };
  const turn=pts=>Math.min(...pts.slice(1,-1).map(([x,y],i)=>{const [a,b]=pts[i],[c,d]=pts[i+2],p=[x-a,y-b],q=[c-x,d-y];return (p[0]*q[0]+p[1]*q[1])/(Math.hypot(...p)*Math.hypot(...q));}));
  const back=[[0,0],[6,2],[12,0],[4,5],[13,8],[20,8],[27,10]],calm=[[0,0],[6,2],[12,0],[18,3],[24,1],[30,4]];
  const [a,b]=[trunk(back),trunk(calm)];
  assert.ok(turn(back)<-.7&&turn(a)>turn(back)+.6,[turn(back),turn(a)].join(' '));
  assert.deepEqual(a[0].map(round),back[0]);
  assert.ok(b.every(([x,y],i)=>Math.hypot(x-calm[i][0],y-calm[i][1])<.01));
});

test('the arc between the rods: frame 30 of seed 53 differs little and frame 33 clearly, and neither may slip',()=>{
  const [a,,c]=forms.map(form=>boltDrawing('spark','smoke',53,form));
  const at=n=>{const [p,q]=[a,c].map(d=>copy(d.read(n)));return [differ(p.color,q.color),differ(p.light,q.light),measure(q),measure(p)];};
  const [cells,light,now,was]=at(30);
  // On this frame the new arc happens to lie almost on the original one. It counts as a weak
  // case, never as proof of a change, and it still has to be another picture.
  assert.ok(cells>=20&&cells<=110&&light>100,[cells,light].join(' '));
  assert.ok(now.ink>was.ink*.75&&Math.abs(now.light/was.light-1)<.05,[now.ink,was.ink,now.light/was.light].join(' '));
  const later=at(33);
  assert.ok(later[0]>150&&later[0]>cells*2&&later[1]>light*1.5,later.slice(0,2).join(' '));
});

test('the thunderclap has its last frame in the time of the original and not in that of the catalogue, new or old',()=>{
  const seeds=Array.from({length:32},(_,i)=>i+1),drawn=form=>seeds.filter(seed=>boltDrawing('thunder','smoke',seed,form).read(11).color.some(inked));
  const was=drawn('original');
  assert.equal(was.length,29);
  assert.deepEqual([drawn('first'),drawn('candidate')],[was,was]);
  // The catalogue plays the layer alone from frame 4 to frame 10. That is so for the original
  // too. Seed 23 is one of those that have something on the frame after it.
  for(const version of [undefined,effects.thunder.earlier.edition,effects.thunder.edition]){
    const made=newMaterialLayer(layerId('thunder'));
    setEdition(made,version);
    const [active,whole]=['active','original'].map(timing=>createBundlePlayer({...newBundle(),timing,options:{seed:23},layers:[made]}));
    const shown=player=>Array.from({length:player.frames},(_,n)=>n).filter(n=>player.render(n).color.some(inked));
    const [a,b]=[shown(active),shown(whole)];
    assert.ok(b.includes(11)&&a.length===b.filter(n=>n>=4&&n<=10).length,[version,a,'|',b].join(' '));
  }
});

test('an effect that repeats starts its next round without a seam, and a frame is the same whatever was drawn before it',()=>{
  const reader=(name,seed)=>{
    const {source,layer:key,edition}=effects[name],fx=createPart(source,key,{seed,stylePass:editionStyle(source,[{id:layerId(name),edition}],{seed})}),frame=materialFrame(source);
    let n=0;
    return at=>{for(;n<at;n++)fx.update(1/30);frame.color.fill(0);frame.light.fill(0);fx.draw(frame);return copy(frame);};
  };
  for(const name of ['coil','spark'])for(const seed of effects[name].seeds.slice(0,4)){
    const {length,spans:[[from,to]]}=effects[name],[a,b]=[reader(name,seed),reader(name,seed)];
    b(length-1);
    for(const n of [0,1,from+2,to,length-1]){
      const f=a(n),g=b(n+length);
      assert.equal(differ(f.color,g.color)+differ(f.light,g.light),0,[name,seed,'F'+n].join(' '));
    }
    // From the last frame to the first no more changes than in the original.
    const [was,,now]=forms.map(form=>{const d=boltDrawing(name,'smoke',seed,form),end=copy(d.read(length-1)),f=d.read(0);return [differ(end.color,f.color),differ(end.light,f.light)];});
    assert.ok(now.every((v,i)=>v<=was[i]*1.3+4),[name,seed,was,'|',now].join(' '));
  }
  for(const name of Object.keys(effects))for(const kind of name.includes('-')?['whole']:['smoke','whole']){
    const {spans:[[from,to]],length}=effects[name],d=boltDrawing(name,kind,17,'candidate'),at=[from+1,to-1,length-1,from+3],were=at.map(n=>copy(d.read(n)));
    for(const i of [3,0,2,1,3,1,0]){
      const f=d.read(at[i]);
      assert.equal(differ(f.color,were[i].color)+differ(f.light,were[i].light),0,[name,kind,'F'+at[i]].join(' '));
    }
  }
});

test('a bolt stays on both of its ends, on the rods as they move apart too, and holds the path of one strike',()=>{
  for(const name of five)for(const seed of wide(name)){
    const struck=[];
    const {source,layer:key,edition}=effects[name],own=editionStyle(source,[{id:layerId(name),edition}],{seed}),calls=[],frame=materialFrame(source);
    const fx=createPart(source,key,{seed,stylePass(view,pass,t){
      if(pass!=='stroke')return;
      own(view,pass,t);
      const paint=view.bolt;
      view.bolt=(now,k,C,s,o,at,m,more)=>{calls.push([now,k,C,s,o,at,m]);paint(now,k,C,s,o,v=>{if(struck.at(-1)!==v)struck.push(v);return at(v);},m,more);};
    }});
    for(let n=0;n<=effects[name].last;n++){
      if(n)fx.update(1/30);
      frame.color.fill(0);frame.light.fill(0);calls.length=0;
      fx.draw(frame);
      for(const [now,k,,,,,m] of calls){
        if(m<0||k<=.02)continue;
        const {pts}=now.paths[0];
        for(const [x,y] of [pts[0],pts.at(-1)]){
          const p=Math.floor(x)-frame.ox,q=Math.floor(y)-frame.oy;
          let on=false;
          for(let j=-3;j<=3&&!on;j++)for(let i=-3;i<=3&&!on;i++)on=i*i+j*j<=9&&p+i>=0&&q+j>=0&&p+i<frame.w&&q+j<frame.h&&frame.color[(q+j)*frame.w+p+i]>>>24>=100;
          assert.ok(on,[name,seed,'F'+n,round(x),round(y)].join(' '));
        }
      }
    }
    // A discharge holds the path it struck first. The arc that goes on is struck anew every
    // five to eleven frames, on other frames for every seed.
    if(name!=='spark')assert.deepEqual([...new Set(struck)],[0],name+' '+seed);
    else assert.ok(struck[0]===0&&struck.length>=4&&[...struck,43].every((v,j,all)=>!j||v-all[j-1]>=4&&v-all[j-1]<=11),seed+' '+struck);
  }
});
