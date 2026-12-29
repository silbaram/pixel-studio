// The small things of the first bundle of ice, measured beside the original: how much of them can
// be told from a dark and from a bright background, whether they have a lit side and one in the
// shade, how they roll, lie and go. More cells or more light would not do: where the numbers
// say so, the new drawing is darker than the original, and its light is the original's.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createIceChips,iceLooks} from '../src/effects/material-parts/ice-chips.js';
import {area,effects,forms,iceDrawing,legible,picture,shine} from '../tools/ice-batch-1/drawings.js';
import {measure,sums} from '../tools/ice-batch-1/report.mjs';

const sixteen=Array.from({length:16},(_,i)=>i+1),luma=v=>.3*(v&255)+.59*(v>>>8&255)+.11*(v>>>16&255);
const read=(name,kind,seed,form,n)=>{const f=iceDrawing(name,kind,seed,form).read(n);return {...f,color:f.color.slice(),light:f.light.slice()};};

// For each part, on the seeds 1 to 16: how much of the layer stands out from the bright background
// at least on the mean and on the worst frame, how many times the cells of the original it may
// have, and how much brighter or darker it has to be on the mean.
const wanted={
  freeze:{'터진 직후':[65,38,.65,.95,-80],'날아가는 동안':[45,33,.85,1.05,-30]},
  spikes:{'솟는 동안':[62,14,1.2,1.6,5],'깨진 직후':[57,42,1.1,1.3,-20],'가라앉는 동안':[63,55,1.1,1.3,12],'사라지는 동안':[75,60,1.2,1.5,90]},
  blizzard:{'한 바퀴':[48,38,.25,.4,-15]},
  shatter:{'맞은 뒤':[60,45,1.3,1.7,-60],'터진 직후':[65,43,1.2,1.5,-30],'떨어지는 동안':[69,62,1.2,1.45,-40],'사라지는 동안':[69,55,1.1,1.45,-40]},
  icicle:{'부러진 뒤':[56,12,1.3,1.8,-60],'꽂힌 직후':[63,45,1.15,1.45,-30],'눕는 동안':[70,62,1.1,1.4,-30],'사라지는 동안':[70,55,1.1,1.55,-30]}
};
test('it can be told from a bright background, on the mean and on the worst frame, without being larger or brighter by much',()=>{
  for(const [name,parts] of Object.entries(wanted)){
    const {rows}=measure(name,sixteen,{step:3,whole:false});
    assert.deepEqual(Object.keys(rows),Object.keys(parts),name);
    for(const [part,[least,worst,few,many,brighter]] of Object.entries(parts)){
      const list=rows[part],[was,now]=sums(list,v=>v.alone.bright),[cells,more]=sums(list,v=>v.cells),[light,shone]=sums(list,v=>v.shine),said=[name,part].join(' ');
      assert.ok(list.length>=16,said);
      // After the spikes have settled, the style of the original makes the splinters grey. All of
      // those can be told from the background then, and fewer of the new ones, which are ice.
      assert.ok(now>=least&&(name==='spikes'&&part==='사라지는 동안'||now>was+5),[said,was,now].join(' '));
      assert.ok(sums(list,v=>v.alone.dark)[1]>=95,said+' dark');
      const low=list.filter(r=>r.versions[1].cells>=12).reduce((a,b)=>b.versions[1].alone.bright<a.versions[1].alone.bright?b:a);
      assert.ok(low.versions[1].alone.bright>=worst,[said,'s'+low.seed,'F'+low.n,low.versions[1].alone.bright].join(' '));
      assert.ok(more>=cells*few&&more<=cells*many,[said,cells,more].join(' '));
      assert.ok(shone-light<=brighter,[said,light,shone].join(' '));
      if(brighter<0)assert.ok(shone>=light*.5,said);
    }
  }
});

test('in the whole effect more of it is seen on the bright background, and on the dark one no less',()=>{
  // Here the light of the effect lies over it. Written down: original and new, dark and bright.
  for(const [name,[dark,bright]] of Object.entries({freeze:[.9,1.15],spikes:[1.15,1.15],blizzard:[4,20],shatter:[1.35,1.8],icicle:[1.25,1.6]})){
    const {seeds}=effects[name],{rows}=measure(name,seeds.slice(0,4),{step:4}),list=Object.values(rows).flat();
    for(const [back,least] of [['dark',dark],['bright',bright]]){
      const [was,now]=sums(list,v=>v.seen[back]);
      assert.ok(now>=Math.max(1,was)*least,[name,back,was,now].join(' '));
    }
  }
});

// One splinter drawn by itself, on a painter that only knows cells. Its colours are the numbers
// of the steps of the ramp, 1 the darkest and 7 white.
const kinds={SHARD:1,CHUNK:2},ramp=Array.from({length:9},(_,i)=>i);
function chip(source,bit){
  const cells=new Map(),drawn=[],bits={list:[{kind:kinds.SHARD,x:10.4,y:-20.6,s:2,a:0,life:.8,max:1.2,rest:false,...bit}],draw(){drawn.push(this.list);}};
  assert.equal(createIceChips(kinds.SHARD,iceLooks[source])({px:(x,y,c)=>cells.set(Math.floor(x)+','+Math.floor(y),c)},bits,ramp),true);
  return {cells:[...cells].map(([at,c])=>[...at.split(',').map(Number),c]),drawn};
}
const turns=Array.from({length:64},(_,i)=>i*Math.PI/8),sources=Object.keys(iceLooks);
test('a splinter has a lit side above or to the left and a dark one below or to the right, and shows another one as it rolls',()=>{
  for(const source of sources){
    const looks=new Set(),long={};
    let sided=0;
    for(const s of [1,1.6,2.2,3])for(const a of turns){
      const {cells}=chip(source,{s,a}),tones=cells.map(c=>c[2]),n=cells.length,said=[source,s,a.toFixed(2)].join(' ');
      assert.ok(n>=2&&n<=18,said+' '+n);
      looks.add([...new Set(tones)].sort().join());
      long[s]=Math.max(long[s]??0,Math.max(...cells.map(c=>c[0]))-Math.min(...cells.map(c=>c[0]))+1);
      // It stays where the original has it.
      const [x,y]=[0,1].map(k=>cells.reduce((sum,c)=>sum+c[k]+.5,0)/n);
      assert.ok(Math.hypot(x-10.4,y+20.6)<=1.9,[said,x,y].join(' '));
      // Where it is more than a thin edge, most of its darkest cells have a lighter one above or to the left of them.
      const span=k=>Math.max(...cells.map(c=>c[k]))-Math.min(...cells.map(c=>c[k]))+1,least=Math.min(...tones);
      if(n>Math.max(span(0),span(1))){
        const dark=cells.filter(c=>c[2]===least),lit=dark.filter(([u,v])=>cells.some(([i,j,c])=>c>least&&(i===u&&j===v-1||i===u-1&&j===v)));
        assert.ok(least<=3&&lit.length>=dark.length*.6,said+' '+JSON.stringify(cells));
        sided++;
      }
    }
    assert.ok(looks.size>=4&&sided>=64,[source,sided,...looks].join(' | '));
    // A large one is longer than a small one.
    assert.ok(long[3]>long[1],source+' '+JSON.stringify(long));
    // One turn of it is not one flicker: from a frame to the next it mostly keeps its side.
    let same=0;
    const roll=Array.from({length:60},(_,n)=>chip(source,{a:n*8/30}).cells.map(c=>c[2]).sort().join());
    for(let n=1;n<60;n++)same+=roll[n]===roll[n-1];
    assert.ok(same>=20&&new Set(roll).size>=3,[source,same,new Set(roll).size].join(' '));
  }
  // The three are told apart by their form: a wedge gets thinner to its tip, a chip has corners, a stub is short.
  const at=source=>chip(source,{s:3.2,a:0}).cells,wide=cells=>new Set(cells.map(c=>c[1])).size,row=cells=>{const by={};for(const [,y] of cells)by[y]=(by[y]??0)+1;return Object.values(by);};
  const [wedge,block,stub]=sources.map(at);
  assert.deepEqual([wide(wedge),wide(block),wide(stub)],[2,3,2]);
  assert.ok(new Set(row(wedge)).size>1&&new Set(row(block)).size===1&&new Set(row(stub)).size===1);
  assert.equal(new Set([wedge,block,stub].map(cells=>JSON.stringify(cells))).size,3);
});

test('it flashes when it comes off, lies on the floor and not in it, and gets shorter at the end instead of falling to dust',()=>{
  for(const source of sources)for(const s of [1,1.6,2.2,3]){
    // Its first two frames are only light.
    for(const a of turns)for(const life of [1.199,1.16])assert.ok(chip(source,{s,a,life}).cells.every(c=>c[2]>=4),[source,s,a].join(' '));
    const lying=new Set(),gone=[];
    for(const a of turns)for(const y of [-.2,-.9,0]){
      const {cells}=chip(source,{s,a,y,rest:true}),high=Math.max(...cells.map(c=>c[1]));
      assert.ok(high<0,[source,s,a,y,high].join(' '));
      assert.ok(high>=-2,[source,s,a,y,high].join(' '));
      // What lies does not flash, and is not all dark.
      assert.ok(cells.every(c=>c[2]<7)&&cells.some(c=>c[2]>=4),[source,s,a].join(' '));
      lying.add(JSON.stringify(cells));
    }
    // They lie to both sides, flat, with an edge or leaning, so they do not all look the same.
    assert.ok(lying.size>=4,[source,s,lying.size].join(' '));
    let last=Infinity;
    for(let life=.6;life>0;life-=1/30){
      const n=chip(source,{s,a:.4,life}).cells.length;
      assert.ok(n<=last+1,[source,s,life.toFixed(2),n,last].join(' '));
      last=Math.min(last,n);gone.push(n);
    }
    assert.ok(gone[0]>=gone.at(-3)&&gone.at(-1)===0,[source,s,gone.join()].join(' '));
  }
  // What is no splinter goes to the original, one by one and in its order.
  const {cells,drawn}=chip('ice/icicle-fall',{kind:kinds.CHUNK});
  assert.ok(!cells.length&&drawn.length===1&&drawn[0].length===1);
});

test('what lies on the floor does not become one long dark line',()=>{
  for(const [name,most] of [['spikes',11],['shatter',18],['icicle',11]]){
    let run=0,where='';
    for(const seed of sixteen){
      const d=iceDrawing(name,'smoke',seed,'candidate');
      for(let n=effects[name].first;n<effects[name].length;n+=3){
        const f=d.read(n);
        for(let y=0;y<f.h;y++)for(let x=0,now=0;x<f.w;x++){
          const v=f.color[y*f.w+x];
          now=v>>>24&&luma(v)<150?now+1:0;
          if(now>run){run=now;where=['s'+seed,'F'+n,y-d.y].join(' ');}
        }
      }
    }
    assert.ok(run<=most,[name,run,where].join(' '));
  }
});

test('the frozen body comes apart in dark cuts first, and the white net over it is gone',()=>{
  const white=(form,seed,n)=>{const p=picture(read('freeze','whole',seed,form,n),'dark');let all=0;for(let i=0;i<p.length;i+=4)all+=Math.min(p[i],p[i+1],p[i+2])>=240;return all;};
  const sum={original:0,candidate:0};
  for(const seed of sixteen)for(const form of forms)for(const n of [76,77,78,79])sum[form]+=white(form,seed,n);
  // The light at the burst is the original's and stays white in the middle, so not all of it goes.
  assert.ok(sum.candidate<=sum.original*.9&&sum.candidate>=sum.original*.6,JSON.stringify(sum));
  for(const seed of sixteen){
    const [first,next]=[76,80].map(n=>read('freeze','smoke',seed,'candidate',n)),part=f=>{const all=[...f.color].filter(v=>v>>>24);return all.filter(v=>luma(v)<150).length/all.length;};
    // On the first frame there is nothing but cuts, later the lit edges are there too.
    assert.ok(part(first)>.55&&part(next)>.15&&part(next)<.6,['s'+seed,part(first),part(next)].join(' '));
    assert.ok([...next.color].some(v=>luma(v)>240),'s'+seed);
  }
  // Most of the edges between light and shade are left out while the pieces fly.
  for(const seed of [5,3,17,53,1,11]){
    const [was,now]=forms.map(form=>{
      const d=iceDrawing('freeze','smoke',seed,form);
      let all=0,between=0;
      for(let n=77;n<=95;n++)for(const v of d.read(n).color)if(v>>>24){all++;between+=luma(v)>=150&&luma(v)<=235;}
      return {all,between};
    });
    assert.ok(now.all<was.all*.99&&now.between<was.between*.33,['s'+seed,JSON.stringify([was,now])].join(' '));
  }
});

test('a clump of snow is white above and blue below, there is one all the way round, and it sheds grains',()=>{
  for(const seed of [17,3,5,53]){
    const d=iceDrawing('blizzard','smoke',seed,'candidate');
    let lumps=0,shaded=0,grains=0;
    for(let n=0;n<60;n+=3){
      const {w,h,color}=d.read(n),seen=new Uint8Array(w*h),filled=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&color[y*w+x]>0;
      let here=0;
      // A grain is one cell or two with nothing around them, not even at a corner.
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(filled(x,y)&&!filled(x,y-1)&&!filled(x-1,y)){
        const tall=filled(x,y+1)?2:1;
        let around=0;
        for(let v=y-1;v<=y+tall;v++)for(let u=x-1;u<=x+1;u++)around+=filled(u,v);
        grains+=around===tall;
      }
      for(let i=0;i<w*h;i++){
        if(seen[i]||!color[i])continue;
        const stack=[i],cells=[];
        seen[i]=1;
        while(stack.length){
          const j=stack.pop(),x=j%w,y=(j-x)/w;
          cells.push([y,luma(color[j])]);
          for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){const k=v*w+u;if(u>=0&&v>=0&&u<w&&v<h&&!seen[k]&&color[k]){seen[k]=1;stack.push(k);}}
        }
        if(cells.length<14)continue;
        lumps++;here++;
        const top=Math.min(...cells.map(c=>c[0])),foot=Math.max(...cells.map(c=>c[0])),mean=y=>{const row=cells.filter(c=>c[0]===y);return row.reduce((sum,c)=>sum+c[1],0)/row.length;};
        shaded+=mean(top)>mean(foot)+30;
      }
      assert.ok(here>=1,['s'+seed,'F'+n].join(' '));
    }
    assert.ok(lumps>30&&shaded>=lumps*.9&&grains>=80,['s'+seed,lumps,shaded,grains].join(' '));
  }
});

test('the measures tell a picture that has gone wrong',()=>{
  // The original of the blizzard is the one that cannot be seen on a bright background.
  const f=read('blizzard','smoke',17,'original',24),g=read('blizzard','smoke',17,'candidate',24);
  assert.ok(legible(f).bright<5&&legible(g).bright>35&&legible(g).dark>95);
  assert.ok(area(f,1)>area(g,1)*2&&shine(f)>shine(g));
  const none={...g,color:new Uint32Array(g.color.length)};
  assert.deepEqual(legible(none),{dark:0,bright:0});
});
