// Puts the lights of lights.js, the water of water.js, the currents of volt.js, the ice of ice.js, what drifts of drift.js, what is picked up of loot.js, what is written of glyph.js, the light that stands of beam.js, the cuts of blade.js, the sparks and the warmth of blow.js, the stones of rock.js, the heaps of billow.js, and the brushes of the assembly kit with the earth of earth.js back into the confirmed drawings they were taken from, in the
// place of what those drawings had written out themselves, and compares every cell and every light of every frame with the drawing as it was confirmed. Nothing of a confirmed drawing is
// changed on disk: its text is read, the brush or the loop is exchanged in memory, and both are drawn.
// The effects that are laid together from layers are in recompose-layers.mjs and run here with the others.
// Usage: node tools/shared-materials/recompose.mjs [--quick] [part of a name …]     --quick: one seed, every sixth frame
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {layered,openLayers} from './recompose-layers.mjs';

const tools=new URL('../',import.meta.url),ALL='keep:()=>true,k:{size:1,spread:1,amount:1,life:1}';
// What a drawing gets instead of its own brushes. `ink` is made of its own colours, which stay with it.
// `at` are frames with something of the shared piece in them, for a drawing that has it only for a moment.
const crossAs=(name,options,plane='f,')=>({from:'  const cross=(',to:/^.*;\n(?=\n|  (?:const|\/\/))/m,by:`  const cross=(${plane}x,y,L,top,arm=${options.arm})=>LIGHT.cross(put,${plane==='f,'?'f':'front'},x,y,L,INK,{top,arm,${options.rest}});\n`,ink:`INK=LIGHT.inkOf(${name},{own:true})`});
const starAs=(name,star)=>({from:'  const star=(',to:/^.*\n/,by:'  const star=(f,x,y,s,k=1)=>LIGHT.star(put,f,x,y,s,INK,k);\n',ink:`INK=LIGHT.inkOf(${name},{own:true,star:[${star}]})`});
const loop=(from,by)=>({from,by});
const once=(from,by)=>({from,to:/^/,by});
const exact=(from,by)=>({from,to:true,by});
const OWN=(name,put='put')=>`shine,seed,ink:LIGHT.inkOf(${name},{own:true}),${ALL},put:${put}`;
// the second batch: the two-toned star, the streak whose colours are given, the eight rays, the solid star and the three ways a needle was filled
const squareAs=()=>loop('  const star=(','  const star=(f,x,y,s,k,a,b)=>LIGHT.square(put,f,x,y,s,k,(d,r)=>d*2<=r?a:b);\n');
const streakAs=()=>loop('  const trail=(','  const trail=(f,x,y,X,Y,k,ink)=>LIGHT.trail(put,f,x,y,X,Y,0,ink,k,{thin:.6,square:true});\n');
const flatStreakAs=()=>loop('  const trail=(','  const trail=(x,y,X,Y,k,shade)=>LIGHT.trail((_,...a)=>put(...a),0,x,y,X,Y,0,shade,k,{thin:.6,square:true});\n');
const broadAs=()=>({from:'  const glint=(',by:'  const glint=(x,y,L,a,A,B,k=1)=>{if(L<1.5)return;LIGHT.broad((_,...a)=>put(...a),0,x,y,L,a,u=>u<.45?A:B,k);shine(x,y,6+L*1.5,.8*k);};\n'});
const solidAs=(ramp,{mid,corner,from=2,stout,tip='tip'})=>({from:'function glint(',by:`function glint(f,x,y,n,${tip}){LIGHT.solid(dot,f,x,y,n,{tip:${ramp}[tip],mid:${ramp}[${mid}],near:${ramp}[${stout?12:mid==='13'?13:12}],heart:${ramp}[14],corner:${ramp}[${corner}],from:${from}${stout?`,stout:${ramp}[${stout}]`:''}});}\n`});
const stepsAs=(given,wide,tone,lay)=>loop('  const needle=(',`  const needle=(${given})=>LIGHT.needle(${lay},x,y,a,${given.includes('from,')?'from,to':'0,L'},{${given.includes('flat')?'flat,':''}wide:k=>${wide},tone:(k,z,h)=>${tone}});\n`);
const turnedAs=step=>loop('  const needle=(',`  const needle=(x,y,a,L,w,c)=>LIGHT.needle((x,y,c)=>put(x,y,c),x,y,a,0,L,{fill:'turned',step:${step},wide:k=>LIGHT.LEAF(w,k),tone:c});\n`);
// the seventh batch: the coin, the stone and the heart
const flatHeart=()=>loop('const depth=(u,v)=>','const depth=LOOT.heartDeep;\n'),swollen=()=>loop('const swell=(u,v)=>','const swell=LOOT.heartSwell;\n');
const guarded=(from,tip)=>loop(from,`function star(f,x,y,n){LIGHT.solid((f,x,y,c)=>{const o=y*W+x,d=f.color[o];if(x>0&&x<W-1&&y>0&&y<H-1&&(d>>>24<128||(d>>>8&255)<(c>>>8&255)))f.color[o]=c;},f,x,y,n,${tip});}\n`);
// the twelfth batch: what is hot, and the dark line round it. The drawings look at the four neighbours of every cell for it
const darkLine=(bright,when,line,gap='')=>once(`for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){\n    const o=j*W+i,v=heat[o];${gap}if(v>0){put(i,j,${bright});continue;}\n    const near=max(heat[o-1],heat[o+1],heat[o-W],heat[o+W]);if(${when})put(i,j,${line});\n  }`,
  `{const lit=[],beside=new Map();for(let o=2*W;o<(H-2)*W;o++){const v=heat[o];if(v>0){lit.push(o);put(o%W,floor(o/W),${bright});}}\n    LIGHT.rim(lit,W,H,p=>!(heat[p]>0),(p,o)=>beside.set(p,max(beside.get(p)??0,heat[o])));for(const [p,near] of beside)if(${when})put(p%W,floor(p/W),${line});}`);
// the warmth, letter for letter the same in two drawings
const WARM='  const warm=(x,y,rx,ry,k)=>{for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){\n    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const q=(1-d*d)**2*k*smooth(0,12,min(i,W-1-i,j,H-1-j));put(i,j,FIRE[6],q);\n    const o=j*W+i,l=f.light[o];f.light[o]=min(255,(l&255)+round(80*q))|min(255,(l>>>8&255)+round(27*q))<<8;\n  }};\n';
// the twenty-first batch: the heaps that are cut out of a depth, wherever a drawing has one, and the slowing push of the rolling dust in the place of the one that was written out
const heapsOn=(bench,...brushes)=>brushes.map(b=>({every:[bench+'.'+(b==='billow'?'lump':'roll')+'(','BILLOWED.'+b+'('+bench+',']}));
const pushed=(...list)=>list.map(([from,to])=>({every:[from,to]}));
const PLUMES=[['go=1-exp(-t/8.5),grow=.36+.72*(1-exp(-t/10)),push=13*(1-exp(-after/6))','go=SETTLED.run(1/8.5,1/8.5,t),grow=.36+SETTLED.run(.72/10,1/10,t),push=SETTLED.run(13/6,1/6,after)'],
  ['go=1-exp(-t/8),b=p.size*(.4+.72*(1-exp(-t/9)))','go=SETTLED.run(1/8,1/8,t),b=p.size*(.4+SETTLED.run(.72/9,1/9,t))'],['go=1-exp(-t/11),b=p.size*(.35+.7*(1-exp(-t/10)))','go=SETTLED.run(1/11,1/11,t),b=p.size*(.35+SETTLED.run(.7/10,1/10,t))']];
export const recomposed=[
  {effect:'holy/blessing',file:'remake-41/bless',frames:90,uses:'십자 빛 · 천천히 내려앉음',parts:[crossAs('GOLD',{arm:.62,rest:''}),
    loop('  for(const s of P.fall)for(const more of [0,LOOP]){',`  LIGHT.sift({put,shine,back,front,t,X:CX,F:FEET,seed,material:'glint.cross',ink:INK,${ALL}});\n`),loop('  for(const s of P.motes){','')]},
  {effect:'holy/heal',also:[6,7],file:'remake-41/heal',frames:57,uses:'십자 빛 · 꽃잎 · 하트',form:'긴 꽃잎',parts:[crossAs('WARM',{arm:.7,rest:'fall:7'}),flatHeart(),
    loop('    for(let u=0;u<=1;u+=.45/L){',`    let x=0,y=0,dx=0,dy=0,d=1;DRIFT.ribbed((u,s,hw)=>{
      const X=floor(x-dy/d*s),Y=floor(y+dx/d*s),e=s/hw,side=(-dy/d*s)*.7+(dx/d*s)*.9<0?1:-1;if(X<3||Y<3||X>W-4||Y>H-4)return;
      const cut=1.1-1.1*end+.1*(grain(X*2.2+p.u,Y*2.2)-.5);if(end&&u>cut)return;
      let q=far?4.4+7*u**.9+2.2*abs(e)**1.6:4+7.4*u**.85+1.3*side*abs(e)-.6*abs(e);
      if(abs(e)>.72)q+=1.5;else if(abs(s)<.6&&u>.1&&u<.86)q+=far?-1.4:1.7;else if(abs(abs(e)-.44)<.07&&u>.2&&u<.8)q-=.9;
      if(u>.9||end>.06&&u>cut-.05&&u>.3)q=12.6;tone[Y*W+X]=max(1,q);a0=min(a0,X);a1=max(a1,X);b0=min(b0,Y);b1=max(b1,Y);
    },.45/L,u=>{const v=1-u;x=v*v*x0+2*v*u*x1+u*u*x2;y=v*v*y0+2*v*u*y1+u*u*y2;dx=v*(x1-x0)+u*(x2-x1);dy=v*(y1-y0)+u*(y2-y1);d=hypot(dx,dy)||1;return wide*(1-.3*end)*DRIFT.bulge(min(1,.1+.9*u),.82,.85)*(1-.3*u**3);},.45);\n`)]},
  {effect:'ui/level-up',also:9,file:'remake-41/level',frames:96,uses:'십자 빛 · 바늘빛 · 빛기둥 · 오르는 고리',form:'줄기로 짠 기둥 · 굵은 고리',parts:[crossAs('GOLD',{arm:.7,rest:'fall:7.5,shade:.65,core:9'}),
    loop('  const needle=(',"  const needle=(f,x,y,a,L,w,top,fall=6)=>LIGHT.needle((x,y,c,k)=>put(f,x,y,c,.35+.65*k),x,y,a,0,L,{fill:'turned',step:.6,wide:k=>w*(k>.7?1-(k-.7)/.42:.2+.8*k/.7)/2,tone:(k,z)=>gold(top-fall*(1-k)-(z>.3?2.2:0))});\n"),
    once('24*(1+.4*exp(-(t-REL)/3))*(1-.82*smooth(RET-3.6,RET+4.8,t))','BEAM.girth(24,.4,(t-REL)/3,.82,smooth(RET-3.6,RET+4.8,t))'),
    once('[0,1,2,3].flatMap(i=>{const a=t-REL-.9-i*4.8,k=a/18;return k>0&&k<1&&REL+.9+i*4.8<RET-3?[{y:FEET-4-146*(1-(1-k)**2),R:(G*1.45+8)*(1-.4*k),k}]:[];});',
      'BEAM.climbing(t-REL-.9,4,4.8,18).filter(({i,k})=>k>0&&REL+.9+i*4.8<RET-3).map(({k})=>({y:FEET-4-146*BEAM.slowing(k),R:(G*1.45+8)*(1-.4*k),k}));'),
    once('top=FEET-TALL*expo(hit/3.6)','top=FEET-TALL*BEAM.shot(hit/3.6)'),once('foot=FEET-TALL*lift**3','foot=FEET-BEAM.lifted(t,RET,GONE-RET,TALL)'),
    once('for(let x=-ceil(w);x<=w;x++){const e=abs(x)/w;if(e<=1)put(back,CX+x,y,GOLD[e>.72?7:9],(e>.72?.28:.19)*high+.5*hot);}',
      'BEAM.shaft((x,y,s)=>{const e=abs(s);if(e<=1)put(back,x,y,GOLD[e>.72?7:9],(e>.72?.28:.19)*high+.5*hot);},y,y,()=>w,{axis:CX,mid:0});')]},
  {effect:'holy/halo',file:'remake-40/halo',frames:60,uses:'십자 빛',parts:[{...crossAs('GOLD',{arm:.7,rest:'shade:0,core:9,full:4'},''),by:'  const cross=(x,y,L,top)=>LIGHT.cross((_,...a)=>put(...a),0,x,y,L,INK,{top,arm:.7,shade:0,core:9,full:4});\n'}]},
  {effect:'holy/sunburst',file:'remake-40/sun',frames:120,uses:'십자 빛',parts:[{...crossAs('GOLD',{arm:.7,rest:'shade:0,core:9,full:4'},''),by:'  const cross=(x,y,L,top)=>LIGHT.cross((_,...a)=>put(...a),0,x,y,L,INK,{top,arm:.7,shade:0,core:9,full:4});\n'}]},
  {effect:'holy/divine-shield',file:'remake-40/shield',frames:72,uses:'십자 빛',parts:[crossAs('GOLD',{arm:.7,rest:'shade:0,core:9,full:4'},'')]},
  {effect:'spawn/respawn-beam',also:9,file:'remake-50/respawn',frames:75,uses:'별빛 · 꼬리 끄는 빛 · 떠올라 사라짐 · 몸에서 흩어져 나옴 · 한 번 번쩍임 · 빛기둥',form:'속이 비치는 기둥',parts:[
    once('const lift=t>LIFT?320*((t-LIFT)/12)**3:0,','const lift=BEAM.lifted(t,LIFT,12,320),'),once('WIDE*(1+.42*exp(-b*.33))*(','BEAM.girth(WIDE,.42,b*.33)*('),
    loop('      for(let x=floor(CX-w-3);x<=CX+w+3;x++){',`      BEAM.shaft((x,y,s)=>{
        const dx=x+.5-CX,d=abs(dx)-w,q=abs(s);
        if(up<0&&(b<0||-up>sqrt(max(0,1-q*q))*7))return;
        if(d>0){put(back,x,y,MINT[d<1?3:2],(d<1?.6:.28)*veil*min(1,wide/6));return;}
        const g=grain((dx/w*WIDE+40)*6.1+P.u,y*.55+stream),spark=grain(P.u+(dx<0?9:70),y*2.6+stream*1.5);
        if(d>-(w>7?2.6:1)){put(back,x,y,spark>.62||hit>.5?MINT[6]:MINT[5],veil);return;}
        if(d>-3.8&&w>9){put(back,x,y,MINT[4],.75*veil);return;}
        if(q<core){put(back,x,y,mint(3.3+2.4*g+1.4*(core-q)),veil*(.75+.25*g));return;}
        const a=(.1+.2*q*q+(g>.8?.42:g>.66?.2:0)*(1-.45*calm)+.5*hit)*veil;put(back,x,y,MINT[g>.8||hit>.4?5:g>.4?4:3],a);
      },y,y,()=>w,{axis:CX,past:3});\n`),starAs('MINT','6.2,.8'),
    {from:'  const trail=(',to:/^.*\n/,by:'  const trail=(f,x,y,X,Y,hot,k,fat)=>LIGHT.trail(put,f,x,y,X,Y,hot,INK,k,{fall:3.4,thin:.7,fat});\n'},
    {from:'star(front,CX+9,TOP+9,13*(1-k),1-k*.6);',to:/^/,by:`LIGHT.flash({put,shine,back,front,t:t-41,X:CX+9,F:TOP+9,seed,material:'glint.star',ink:INK,${ALL}});`},
    loop('  for(const s of [...P.motes,...P.ends]){',`  for(const way of ['rise','shed'])LIGHT[way]({put,shine,back,front,t,X:CX,F:FEET,seed,material:'glint.star',ink:INK,${ALL}});\n`)]},
  {effect:'spawn/disintegrate',file:'remake-50/disintegrate',frames:102,uses:'별빛 · 꼬리 끄는 빛 · 사방으로 튀어 반짝임',parts:[starAs('COLD','7.2,.8'),
    {from:'  const trail=(',to:/^.*\n/,by:'  const trail=(f,x,y,X,Y,hot,k,ink=INK)=>LIGHT.trail(put,f,x,y,X,Y,hot,ink===INK?INK:LIGHT.inkOf(VIOLET),k);\n'},
    loop('    for(const s of P.burst){',`    LIGHT.burst({put,shine,back,front,t:b,X:CX,F:MY-4,floor:FEET+4,seed,material:'glint.star',ink:INK,${ALL}},P.burst);\n`)]},
  {effect:'spawn/soul-rise',file:'remake-50/spirit',frames:96,uses:'별빛 · 꼬리 끄는 빛',parts:[starAs('SOUL','6.2,.75'),
    {from:'else{put(front,x,y,soul(6-2.4*k),a);put(front,x,y+1,soul(4.4-2*k),a*.8);}}',to:/^/,by:'else LIGHT.mote(put,front,x,y,k,INK,a,{cells:[[0,0,6,2.4,1],[0,1,4.4,2,.8]]});}'},
    {from:'else{put(front,x,y,soul(6-2.2*k),a);put(front,x,y+1,soul(4.6-2*k),a*.85);if(m.fat){put(front,x+1,y,soul(5-2*k),a);put(front,x+1,y+1,soul(3.4-1.6*k),a*.8);}}',to:/^/,
      by:'else LIGHT.mote(put,front,x,y,k,INK,a,{cells:[[0,0,6,2.2,1],[0,1,4.6,2,.85],...(m.fat?[[1,0,5,2,1],[1,1,3.4,1.6,.8]]:[])]});'}]},
  {effect:'arcane/blink-in',file:'remake-49/arrival',frames:42,uses:'별빛 · 꼬리 끄는 빛',parts:[starAs('ARC','7.2,.9'),
    {from:'else{put(front,x,y,arc(7-3.4*k),a);put(front,x,y+1,arc(4.6-2*k),a*.8);if(k<.5)put(front,x+1,y,arc(5-2*k),a*.8);}',to:/^/,by:'else LIGHT.mote(put,front,x,y,k,INK,a,{cells:[[0,0,7,3.4,1],[0,1,4.6,2,.8],[1,0,5,2,.8,.5]]});'}]},
  {effect:'arcane/blink-out',file:'remake-49/departure',frames:48,uses:'별빛',parts:[starAs('ARC','7.2,.9')]},
  {effect:'scifi/warp-out',file:'remake-51/warp',frames:78,uses:'꼬리 끄는 빛 · 별빛 · 한 점으로 모여듦',form:'네모 별',parts:[
    loop('  const star=(','  const star=(x,y,s,k,ink=7)=>{LIGHT.square(put,front,x,y,s,k,(d,r)=>d===0?BLUE[ink]:blue(ink-1-d/r*2),.6);const r=round(s);if(r>1)shine(x,y,r*3,.4*k);};\n'),
    {from:'  const trail=(',to:/^.*\n/,by:'  const trail=(f,x,y,X,Y,hot,k)=>LIGHT.trail(put,f,x,y,X,Y,hot,INK,k,{fall:3,thin:.65,square:true});\n',ink:'INK=LIGHT.inkOf(BLUE,{own:true})'},
    loop('    for(const p of P.drawn){',`    LIGHT.gather({put,shine,back,front,t,X:CX,F:FEET-38,seed,material:'glint.mote',ink:INK,${ALL}},P.drawn);\n`)]},
  // ---- the second batch
  {batch:2,effect:'water/ripples',file:'remake-55/ripples',frames:60,at:[0,30,45],uses:'별빛 · 꼬리 끄는 빛 · 물기둥',form:'네모 별',parts:[squareAs(),streakAs(),
    once('for(let y=0;y<low;y++){const w2=y<2?2:y<5?1:0;for(let i=-w2;i<=w2;i++)put(front,CX+i,CY-y,i<0?WATER[6]:i>0?WATER[3]:WATER[5]);}',
      'FLOW.stem((i,y)=>put(front,CX+i,CY-y,i<0?WATER[6]:i>0?WATER[3]:WATER[5]),low,{wide:y=>y<2?2:y<5?1:0});')]},
  {batch:2,effect:'explosions/cartoon-pow',file:'remake-52/cartoon-pow',frames:32,at:[2,3,4],uses:'별빛',form:'네모 별',parts:[squareAs()]},
  {batch:2,effect:'shadow/life-steal',file:'remake-54/life-steal',frames:66,uses:'별빛 · 꼬리 끄는 빛 · 물방울',form:'네모 별',parts:[squareAs(),streakAs(),
    loop('  const blob=(','  const blob=(f,x,y,rx,ry,c,s,v,k=1)=>FLOW.tear((X,Y,d,dx,dy,h)=>{const e=sqrt(d);put(f,X,Y,e>1?RED[1]:e>.8?RED[3]:hypot(dx*c+dy*s-rx*.2,dy*c-dx*s+ry*.35)<ry*.34?RED[7]:red(v+1-e-(dy>ry*.35?1:0)),e>1?.8*k:k);},x,y,rx,ry,c,s,{taper:.75,least:.12,edge:h=>(1+1.3/min(rx,h+.6))**2});\n')]},
  {batch:2,effect:'spawn/poof',file:'remake-54/poof',frames:48,at:[3,4,8],uses:'별빛',form:'네모 별',parts:[squareAs()]},
  {batch:2,effect:'arcane/arcane-beam',file:'remake-53/arcane-beam',frames:36,uses:'꼬리 끄는 빛',parts:[streakAs()]},
  {batch:2,effect:'projectiles/energy-disc',file:'remake-53/energy-disc',frames:15,uses:'꼬리 끄는 빛',parts:[streakAs()]},
  {batch:2,effect:'projectiles/muzzle-smg',file:'remake-53/muzzle-smg',frames:30,uses:'꼬리 끄는 빛',parts:[streakAs()]},
  {batch:2,effect:'ui/confetti',file:'remake-55/confetti',frames:102,at:[10,11,12],uses:'꼬리 끄는 빛',parts:[streakAs()]},
  {batch:2,also:7,effect:'spawn/coin-drop',file:'remake-24/drop',frames:90,uses:'별빛 · 동전',form:'속이 찬 별',parts:[solidAs('GOLD',{mid:'10',corner:'n>4?10:8',from:3,stout:9,tip:'tip=8'}),
    loop('const FAR=5.1,','const struck=LOOT.fivefold(5.1,2.2);\n'),
    loop('  for(let j=-S;j<=S;j++)for(let i=-S;i<=S;i++){',`  const set=(i,j,c)=>{step[(j+S)*N+i+S]=clamp(mix(c,12.4+(c-7)*.3,lit),2,14);};
  LOOT.disc([ux,vx,ax,uy,vy,ay,uz,vz,az],R,HALF,S,(i,j,u,v,r)=>{
    const [deep,p,q]=struck(u*side,v);let n=[0,0],lift;
    if(r>R-1.9){n=[u/r*(r>R-.95?.75:-.35),v/r*(r>R-.95?.75:-.35)];lift=1.7;}
    else if(deep>0){n=[p*side*.6,q*.6];lift=2.7;}
    else lift=-1.7;
    const [d,h]=light(n[0],n[1],side),[,g]=light(u/R*.22,v/R*.22,side),sp=g**60;shine=max(shine,sp);
    set(i,j,4+5.6*max(0,lam)+7.5*(d-lam)+lift+4.6*sp+(deep>0?1.4*h**10:0));
  },(i,j,p,q)=>{const ring=atan2(q,p)*22/TAU,[d,k]=light(p,q,0);set(i,j,3.4+6*max(0,d)+3.4*k**12+(ring-floor(ring)<.5?-.9:.4));},cx,cy);\n`)]},
  {batch:2,also:7,effect:'pickups/coin-spin',file:'remake-24/spin-refined',frames:48,uses:'별빛 · 동전',form:'속이 찬 별',parts:[solidAs('GOLD',{mid:'10',corner:'n>4?10:8'}),
    loop('function star(u,v){','const star=LOOT.fivefold(FAR,NEAR);\n'),
    loop('  for(let j=-S;j<S;j++)for(let i=-S;i<S;i++){',`  const set=(i,j,c)=>{put.push(i,j,c);full[(j+S)*(2*S+1)+i+S]=1;};
  LOOT.disc([ux,vx,ax,uy,vy,ay,uz,vz,az],R,HALF,S,(i,j,u,v,r)=>{
    const lam=ax*side*LX+ay*side*LY+az*side*LZ,w=u*side,[deep,sx,sy]=star(w,v);let a=0,b=0,lift=0;
    if(r>R-3.1){const k=(r-(R-1.7))/1.5;a=u/r*k*.85;b=v/r*k*.85;lift=1.1;}
    else if(deep>0){a=sx*side*.62;b=sy*.62;lift=2.5-(deep<.55?.6:0);}
    else{lift=r>R-4.2?-2.7:-1.5;if(side<0&&r>5)lift+=sin(atan2(w,v)*20)>.1?.55:-.75;if(deep>-1.05&&(sx*side*.6-sy*.8)>.1)lift-=1.3;}
    const n=see(a,b,side),l=hypot(...n),lit=(n[0]*LX+n[1]*LY+n[2]*LZ)/l,tx=ax*side+w*side/R*.3*abs(az),tz=az*side,sp=max(0,(tx*HX+tz*HZ)/hypot(tx,tz))**130,q=(w*.8+v*.6)/R-sweep;flash=max(flash,sp);
    set(i,j,3.6+6*max(0,lam)+9.5*(lit-lam)+lift+sp*(deep>0||r>R-3.1?6.2:5)+1.5*max(0,1-abs(q)*3.4));
  },(i,j,p,q,h)=>{
    const ring=atan2(q,p)*42/TAU,g=ring-floor(ring),lip=abs(h)>HALF-1.05,t=lip?0:(g<.5?-.62:.62),n=see(p-q*t,q+p*t,lip?h/HALF*.75:0),l=hypot(...n),lit=(n[0]*LX+n[1]*LY+n[2]*LZ)/l,sky=max(0,n[1]/l);
    set(i,j,3.3+6.6*max(0,lit)+1.6*sky+(lip?1.5:g<.5?-.7:.2)+2.4*max(0,lit)**8);
  });\n`),
    loop('function streak(f,x,far){',`function streak(f,x,far){const k=smooth(0,.65,far);LOOT.caught((i,j,b)=>{
  if(i<2||i>W-3)return;const o=(OY+j)*W+i,s=min(1,(f.color[o]>>>24)/200),a=k*b*mix(.17,1,s)*min(1,min(i,W-1-i)/10),l=f.light[o];
  f.light[o]=min(255,(l&255)+round(226*a))|min(255,(l>>>8&255)+round(mix(104,146,s)*a))<<8|(l&0xff0000);
},x,11+7*(1-far),.7,-3,3);}\n`)]},
  {batch:2,also:7,effect:'pickups/gem-spin',file:'remake-25/gem',frames:72,uses:'별빛 · 보석',form:'속이 찬 별',parts:[solidAs('RED',{mid:'tip+2',corner:'n>4?11:tip+1'}),
    once('let t=1e9,q=null;for(const p of P){const nd=p[0]*dx+p[1]*dy+p[2]*dz;if(nd<1e-6)continue;const s=(p[3]-p[0]*x-p[1]*y-p[2]*z)/nd;if(s<t&&s>-1e-3){t=s;q=p;}}\n    if(!q)break;',
      'const out=LOOT.onward(P,x,y,z,dx,dy,dz,1e-6,-1e-3);if(!out)break;const t=out.t,q=P[out.k];'),
    once('let z=1e9,back=-1e9,h=-1,out=false;\n','const hit=LOOT.between(P,x,y,1e-6);if(!hit)continue;const z=hit.z,h=hit.face;\n'),
    loop('    for(let k=0;k<P.length;k++){const p=P[k],v=p[3]-p[0]*x-p[1]*y;',''),loop('    if(out||z<back)continue;',''),
    loop('function streak(f,x,y,rx,k){',`function streak(f,x,y,rx,k){LOOT.caught((i,j,b)=>{
  if(i<2||i>W-3)return;const o=j*W+i,s=min(1,(f.color[o]>>>24)/200),a=k*b,l=f.light[o];
  f.light[o]=min(255,(l&255)+round(mix(120,240,s)*a))|min(255,(l>>>8&255)+round(mix(6,74,s)*a))<<8|min(255,(l>>>16&255)+round(mix(16,92,s)*a))<<16;
},x,rx,y,floor(y-3),floor(y+3));}\n`)]},
  {batch:2,effect:'pickups/key-glint',file:'remake-25/key-refined',frames:60,uses:'별빛',form:'속이 찬 별',parts:[solidAs('STEEL',{mid:'tip+2',corner:'n>4?11:tip+1'})]},
  {batch:2,also:7,effect:'pickups/heart-pickup',file:'remake-26/heart',frames:36,at:[7,24,25],uses:'별빛 · 하트',form:'속이 찬 별',parts:[solidAs('RED',{mid:'13',corner:'12'}),
    loop('const solid=(x,y,z)=>','const solid=(x,y,z)=>LOOT.plump(x,y,z,2,.11);\n'),loop('const RIM=','const RIM=LOOT.heartRim(96,i=>i/96*TAU);\n'),
    once('let z=.84;while(z>0&&solid(x,y,z)>=0)z-=.06;let p=max(0,z),q=p+.06;for(let k=0;k<6;k++){const m=(p+q)/2;if(solid(x,y,m)<0)p=m;else q=m;}z=p;','const z=LOOT.sunk(z=>solid(x,y,z)>=0,.84,.06,0,6,0);')]},
  {batch:2,effect:'pickups/power-star',file:'remake-26/star',frames:48,uses:'별빛',form:'속이 찬 별',parts:[solidAs('GOLD',{mid:'tip+2',corner:'n>4?11:tip+1'})]},
  {batch:2,effect:'transitions/blinds',file:'remake-57/blinds',frames:60,uses:'굵은 반짝임 · 선을 따라 스침',parts:[broadAs(),
    once('glint(W*(t<UP?u:1-u),s.top+.5,15*sin(PI*u),u*3,WOOD[7],WOOD[5]);',`LIGHT.sweep({t,X:0,F:0,material:'glint.broad',front:0,${OWN('WOOD','(_,...a)=>put(...a)')}},{u,place:u=>[W*(t<UP?u:1-u),s.top+.5]});`)]},
  {batch:2,effect:'transitions/crt-off',file:'remake-63/crt-off-refined',frames:60,at:[17,32,33],uses:'굵은 반짝임',parts:[broadAs()]},
  {batch:2,effect:'transitions/diamond-wipe',file:'remake-56/diamond-wipe',frames:60,uses:'굵은 반짝임',parts:[broadAs()]},
  {batch:2,effect:'transitions/iris',file:'remake-56/iris',frames:66,uses:'굵은 반짝임 · 꼬리 끄는 빛 · 한 번 번쩍임',parts:[broadAs(),flatStreakAs(),
    once('glint(FX,FY,58*(1-p0/8)**1.4,.3-p0*.1,WARM[7],WARM[5]);',`LIGHT.flash({t:p0,X:FX,F:FY,material:'glint.broad',front:0,${OWN('WARM','(_,...a)=>put(...a)')}},{span:8});`)]},
  {batch:2,effect:'transitions/pixel-dissolve',file:'remake-58/pixel-dissolve',frames:66,uses:'굵은 반짝임',parts:[broadAs()]},
  {batch:2,effect:'transitions/shatter-wipe',file:'remake-58/shatter-wipe',frames:84,uses:'굵은 반짝임 · 꼬리 끄는 빛',parts:[broadAs(),flatStreakAs()]},
  {batch:2,effect:'transitions/slash-wipe',file:'remake-58/slash-wipe',frames:51,uses:'굵은 반짝임 · 꼬리 끄는 빛',parts:[broadAs(),flatStreakAs()]},
  {batch:2,effect:'transitions/star-iris',file:'remake-56/star-iris',frames:66,uses:'굵은 반짝임',parts:[broadAs()]},
  {batch:2,also:10,effect:'melee/dagger-flurry',file:'remake-34/flurry',frames:29,at:[12,13,14],uses:'바늘빛 · 검광 · 칼빛 조각',form:'짧은 획과 가로 베기 · 도는 조각과 뻗는 불티',parts:[
    loop('const swell=(','const swell=(v,top,tip)=>BLADE.swell(v,[top,tip,.1,1.4,.06]);\n'),
    once('if(depth>=-.5&&depth<max(.8,b)){cell(i,j,12.6-cool*max(0,age-run-.6)*.8-(depth>b*.66?1.6:0)-(v<.35?(1-v/.35)*3.6:0));continue;}',
      'const c=BLADE.razor(depth,v,b,12.6-cool*max(0,age-run-.6)*.8,{out:.5,least:.8,dull:1.6,root:3.6});if(c===c){cell(i,j,c);continue;}'),
    once('tail=s.span*(gone*1.3-.45*(thread-.25)*smooth(0,.3,gone))','tail=BLADE.torn(s.span,gone,thread,[1.3,.45,.25])'),
    once('bright-(big?6.4:5.6)*d**.8+(thread-.5)*(big?4.6:3.4)-cool*max(0,age-run)-','BLADE.streak(d,thread,{top:bright,deep:big?6.4:5.6,rough:big?4.6:3.4,cool:cool*max(0,age-run)})-'),
    loop('  for(const s of P.chips){','  for(const s of P.chips)BLADE.sliver((x,y,v)=>put(x,min(OY-3,y),vio(v)),s,t-s.t0,{off:2,low:.62});\n'),
    loop('  for(const s of P.sparks){','  for(const s of P.sparks)BLADE.spit((x,y,v)=>put(x,min(OY-3,y),vio(v)),{...s,a:P.end.way+s.a},t+.5-s.t0,{x:P.end.x,y:P.end.y,off:5,rise:2,hot:12.6,fall:5,under:(_,k,m)=>8.8-4*k-3*m});\n'),
    loop('      for(const [o,L,fat] of age<1.6?[]:',"      if(age>=1.6)LIGHT.glance(cell,x,y+dip,a,{long:g,tone:(k,z)=>13-(age>4?1.6:0)-5*k-(z?1.2:0)});\n"),
    loop('  const finish=(c,a)=>',"  const finish=(c,a)=>LIGHT.rim(cells,W,H,p=>mine[p]!==id,p=>{mine[p]=id;over(f.color,p,c,a);});\n"),
    stepsAs('x,y,a,L,fat,v,fall','LIGHT.THORN(fat,k)','v-fall*k-(z?1.2:0)','cell')]},
  {batch:2,effect:'melee/scythe-reap',file:'remake-34/reap',frames:63,uses:'바늘빛',parts:[stepsAs('x,y,a,L,fat,v,fall','LIGHT.THORN(fat,k)','v-fall*k-(z?1.4:0)','cold'),
    loop('  for(const o of rim)for(const p of ','  LIGHT.rim(rim,W,H,p=>!f.color[p],p=>{mark[p]=1;f.color[p]=NIGHT[1];});\n')]},
  {batch:2,also:10,effect:'melee/double-slash',file:'remake-32/cross',frames:24,at:[5,6,7],uses:'바늘빛 · 검광 · 베기 잔상 · 칼빛 조각',form:'비스듬히 내려긋기와 올려긋기 · 넓은 결과 실오라기 · 도는 조각과 뻗는 불티',parts:[
    loop('const cut=(','const cut=(x,y,way,turn,R,span,at)=>BLADE.arc(BLADE.through(x,y,way,turn,R,span,at));\n'),
    loop('const swell=(','const swell=(v,top=.6,tip=.75)=>BLADE.swell(v,[top,tip]);\n'),
    loop('    each({...s,on:(i,j)=>{const [r,u]=s.on(i,j);return [r+drift,u];}},wide+1,(i,j,r,u)=>{',`    const o={R:s.R,span:s.span,head,gone,thread:(r,u)=>grain((s.R-r)/max(2,wide*swell(u/head,.58,.9))*wide*(thin?3:5.5)+P.u+lag,u*22+P.v+lag),
      wide:(v,tail,q)=>max(1,wide*min(1,(head-tail)/s.span*1.2)*swell(v,.58,.9)*(1-.6*gone)*(thin?.5+q:1)),worn:(d,q)=>q<.05+.38*d+.42*gone,fade:d=>thin?.85:d>.7?.65:.88,top:bright,cool:2.6*cool,rough:3.6,root:1.4};
    BLADE.along({...s,on:(i,j)=>{const [r,u]=s.on(i,j);return [r+drift,u];}},W,H,1,wide+1,(i,j,r,u)=>{if(!first||severed(i,j)>=0)BLADE.echo(o,r,u,1,(v,k)=>put(i,j,rose(v),k));});\n`),
    loop('    each(s,23,(i,j,r,u)=>{',`    const mine={R:s.R,span:s.span,head,edge,gone,age,thin:age<8?thin:0,thins:[.72,.8],wide:(v,tail)=>(first?16:18)*min(1,(head-tail)/s.span*1.15)**.8*swell(v)*(1-.45*gone),
      thread:(r,u)=>grain((s.R-r)/max(2.5,16*swell(u/head))*80+P.u+(first?0:77),u*24+P.v),white:12.7-(first?1.5*max(0,age-2)+(t>4?1:0):max(0,age-3)),top:10,deep:6.4,rough:age<4?6:4.4,cool:(first?.95:.6)*max(0,age-2),lean:.6,shade:2};
    BLADE.along(s,W,H,1,23,(i,j,r,u)=>{
      const cutoff=first?severed(i,j):99;if(cutoff<0)return;const rim=cutoff<1.6&&t<9?mix(4.5,1,(t-5)/4):0;
      BLADE.cut(mine,r,u,1,(v,k,edge)=>{const o=j*W+i;put(i,j,rose(v+rim),k);if(edge)white[o]=1;else if(!first)white[o]|=2;});
    });\n`),
    loop('  for(const s of P.sparks){','  for(const s of P.sparks)BLADE.spit((x,y,v)=>put(x,y,hot(v)),s,t+.6-s.t0,{low:OY-4-s.y});\n'),
    loop('  for(const s of P.chips){','  for(const s of P.chips)BLADE.sliver((x,y,v)=>put(x,y,rose(v)),s,t-s.t0,{rise:.12,hot:11.4,cold:5.6});\n'),
    loop('  for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){const o=j*W+i;if(!solid[o]&&(','  LIGHT.rim([...white.keys()].filter(o=>white[o]&1),W,H,p=>!solid[p],p=>{f.color[p]=((t<9?190:140)<<24|ROSE[3]&0xffffff)>>>0;});\n'),
    {from:'  const needle=(',
    by:"  const needle=(x,y,a,L,fat,v,fall)=>LIGHT.needle((x,y,c,k)=>{put(x,y,c);if(k<.7){const X=floor(x),Y=floor(y);if(X>1&&Y>1&&X<W-2&&Y<H-2)white[Y*W+X]|=1;}},x,y,a,0,L,{fill:'cells',wide:k=>max(.55,LIGHT.THORN(fat,k,1.7)),tone:(k,q,h)=>rose(v-fall*k-(q>h*.6?1.2:0))});\n"}]},
  {batch:2,also:10,effect:'melee/spin-slash',file:'remake-32/spin',frames:24,at:[5,6,7],uses:'바늘빛 · 칼빛 조각',form:'도는 조각과 뻗는 불티',parts:[
    loop('  for(const s of P.sparks){','  for(const s of P.sparks)BLADE.spit((x,y,v)=>put(s.near<0?back:front,x,y,hot(v-(s.near<0?1.4:0))),s,t+.6-s.t0,{low:max(8,OY+14-s.y),under:v=>v-2});\n'),
    loop('  for(const s of P.chips){','  for(const s of P.chips)BLADE.sliver((x,y,v)=>put(s.near<0?back:front,x,y,teal(v-(s.near<0?1.6:0))),{...s,at:s.turn},t-s.t0,{rise:.12,hot:11.4,cold:5.6});\n'),
    {from:'  const needle=(',
    by:"  const needle=(f,x,y,a,L,fat,v,fall)=>LIGHT.needle((x,y,c,k)=>{put(f,x,y,c);if(k<.7)f.white[clamp(floor(y),2,H-3)*W+clamp(floor(x),2,W-3)]=1;},x,y,a,0,L,{fill:'cells',wide:k=>max(.55,LIGHT.THORN(fat,k,1.7)),tone:(k,q,h)=>teal(v-fall*k-(q>h*.6?1.2:0))});\n"}]},
  {batch:2,effect:'melee/whip-crack',file:'remake-39/whip-refined',frames:26,at:[7,8,9],uses:'바늘빛',parts:[stepsAs('x,y,a,from,to,fat,v,fall','fat*(from>3?min(1,k*5):1)*(1-k)**1.3','fire(v-fall*k-(abs(z)>h*.6&&z?1.3:0))','hot'),
    loop('  for(const o of rim)for(const p of ','  LIGHT.rim(rim,W,H,p=>!f.color[p],p=>{f.color[p]=HIDE[1];});\n')]},
  {batch:2,effect:'ui/combo-counter',file:'remake-35/combo',frames:44,at:[3,4,5],uses:'바늘빛 · 한순간 뻗는 빛살',parts:[
    loop('  if(t>=HIT&&t<HIT+3){const [from,to,fat,v]=',`  if(t>=HIT&&t<HIT+3)LIGHT.strike({t:t-HIT,X:MX,F:MY,material:'glint.needle',front:0,${OWN('PINK','(_,...a)=>put(...a)').replace('shine','shine:()=>{}')}},P.burst,{flat:.72});\n`),
    stepsAs('x,y,a,from,to,fat,v,fall,flat','LIGHT.WEDGE(fat,k)','pink(v-fall*(1-k)-(z?1.4:0))','(x,y,c)=>put(x,y,c)')]},
  {batch:2,effect:'ui/crit-number',file:'remake-35/crit',frames:45,uses:'바늘빛',parts:[stepsAs('x,y,a,from,to,fat,v,fall,flat=1','LIGHT.WEDGE(fat,k)','gold(v-fall*(1-k)-(z?1.4:0))','(x,y,c)=>put(x,y,c)')]},
  {batch:2,effect:'status/confused',file:'remake-39/confused-refined',frames:72,uses:'바늘빛',parts:[turnedAs('.5')]},
  {batch:2,also:7,effect:'ui/health-bar-hit',file:'remake-37/health',frames:60,at:[6,7,8],uses:'바늘빛 · 바늘이 사방으로 튐 · 하트',parts:[flatHeart(),swollen(),turnedAs('.6'),
    loop('    for(const s of P.rays){',`    LIGHT.dart({t:hit,X:0,F:0,material:'glint.needle',front:0,${OWN('AMBER','(_,...a)=>put(...a)')}},P.rays,{top:8,cool:3.6,fall:2,place:(s,d)=>[mix(X(to),X(from),s.at)+cos(s.a)*d*.7,CY-4+sin(s.a)*d]});\n`)]},
  {batch:2,also:7,effect:'ui/heart-lost',file:'remake-37/heart',frames:45,at:[5,6,16],uses:'바늘빛 · 바늘이 사방으로 튐 · 바늘이 한쪽으로 튐 · 하트',parts:[flatHeart(),swollen(),turnedAs('.6'),
    loop('    for(const s of P.blow){',`    LIGHT.fan({t:hit,X:0,F:0,material:'glint.needle',front:0,${OWN('RED','(_,...a)=>put(...a)')}},P.blow,{place:(s,d)=>[CX+cos(s.a)*(d+4),CY-10+sin(s.a)*d]});\n`),
    loop('    for(const s of P.burst){',`    LIGHT.dart({t:part,X:0,F:0,material:'glint.needle',front:0,${OWN('RED','(_,...a)=>put(...a)')}},P.burst.map(s=>({...s,a:(s.s>0?0:PI)+s.a*s.s})),{late:.3,start:5,ease:2.2,w:1.8,cool:5,place:(s,d)=>[CX+seam(P.way,s.v)+cos(s.a)*d,CY+s.v+sin(s.a)*d]});\n`)]},
  // ---- the third batch: water, and what else is wet
  {batch:3,also:16,effect:'water/splash',file:'remake-14/splash',frames:75,uses:'물방울 · 물기둥 · 맑은 거품 · 깎은 바위',parts:[exact('part.chunk(P.pebble,','STONEWORK.hewn(part,P.pebble,'),
    {from:'function bead(',by:'const bead=(f,x,y,vx,vy,r,near=1)=>FLOW.drop(dot,f,x,y,vx,vy,r,C,FLOW.LOOKS.clear,{dim:near?0:1});\n'},
    loop('    for(let r=-1;r<=tall+(bulb?4:0);r++){',`    const up=r=>clamp(1-r/tall),middle=r=>OX+P.side*(1.5*sin(r*.055+.4)+.6*sin(r*.2-n*.7)*(1-up(r)));
    FLOW.stem((x,r,q)=>{const g=grain(x*8+P.v,r*3.4-n*7);dot(out,x,OY+1-r,C[q<-.6?6:q<-.22?(g>.72?7:5):q<.2?(g>.55?4:3):q<.6?(g>.4?5:4):r<5?5:g>.6?6:3],q>-.22&&q<.6?.82:.97);},tall+(bulb?4:0),{from:-1,whole:true,fill:'cells',mid:middle,wide:r=>{
      const v=up(r),neck=1+(.2+.62*fallen)*sin(r*.44-n*1.25+P.u)*(1-v*.8),tip=bulb&&r>tall-4.6?sqrt(max(0,1-((r-tall+1)/4.2)**2))*3.9:0,w=max(tip,FLOW.foot(1.5,3.4,1-v,2.6)*neck)+9*exp(-max(0,r)/2.6)*(1-.3*fallen);return w<.62?-1:w;}});\n`),
    loop('    for(let j=-ceil(r);j<=1;j++)','    FLOW.film((X,Y,d,u,v,i,j)=>{if(j>0&&d>.8)return;const rim=FLOW.skin(d,r,1.15);dot(out,X,Y,C[rim?(i<0?6:5):4],rim?.95:.22);},x,y,r,{off:.5,down:1});\n')]},
  {batch:3,effect:'nature/acid-splash',file:'remake-12/acid',frames:84,uses:'물방울',parts:[
    {from:'function bead(',by:'const bead=(f,x,y,vx,vy,r)=>FLOW.drop(dot,f,x,y,vx,vy,r,C,FLOW.LOOKS.thick);\n'}]},
  {batch:3,effect:'water/water-orb',file:'remake-10/orb-refined',frames:90,uses:'물방울 · 파문 · 맑은 거품',parts:[
    {from:'function bead(',by:'const bead=(out,x,y,vx,vy,r,dim=0)=>FLOW.drop(dot,out,x,y,vx,vy,r,C,FLOW.LOOKS.bright,{dim});\n'},
    loop('  if(since>=0&&since<16)for(let k=0;k<90;k++){','  if(since>=0&&since<16){const f=1-since/16;FLOW.dashes((x,y)=>dot(out,x,y,C[f>.6?7:f>.3?6:4],.4+.6*f),cx,OY,2+since*1.5,{count:90,flat:SY,row:since*2+40,cut:g=>g>.25+f*.85});}\n'),
    {from:'    const sq=1-.35*smooth(.45,.76,q),L=ceil(s);\n    for(let j=-L;j<=L;j++)for(let i=-L;i<=L;i++){\n      const d=hypot(i,j/sq)/s;if(d>1)continue;\n      if(d<.55&&s>1.7)continue;\n      dot(out,x+i,y+j,C[i+j<-s*.5?(k>.93?7:6):i+j>s*.6?5:3],Z>0?.95:.75);\n    }\n',to:true,
      by:'    const sq=1-.35*smooth(.45,.76,q);\n    FLOW.film((X,Y,d,u,v,i,j)=>{if(d<.55&&s>1.7)return;dot(out,X,Y,C[i+j<-s*.5?(k>.93?7:6):i+j>s*.6?5:3],Z>0?.95:.75);},x,y,s,{squash:1/sq});\n'}]},
  {batch:3,effect:'water/rain-splash',file:'remake-27/rain',frames:72,uses:'물방울 · 물기둥',parts:[
    {from:'function bead(',by:`const bead=(f,x,y,r,vx,vy,alpha=1)=>{
  const len=Math.hypot(vx,vy);x=round(x);y=round(y);
  FLOW.tear((X,Y,d,dx,dy)=>{const bright=dx+dy*.56;dot(f,X,Y,water[d>.73?(bright<0?8:1):bright<-.25?9:bright>.3?5:7],alpha);},x+.5,y+.5,r*(1+min(1.35,len*.113)),r,len>0?vx/len:0,len>0?vy/len:1,{taper:0,edge:1.1});
  if(r>=1.4)dot(f,x,y,water[9],alpha);
};\n`},
    loop('    for(let i=0;i<=h;i++){',"    FLOW.stem((j,i,q,half)=>dot(f,round(x+j),round(y-i),water[j===-half?9:j===half?2:i/h>.7?7:j<0?6:4],.94*(1-smooth(7,9,t))),h,{whole:true,wide:i=>round(FLOW.foot(1,5.8,i/h))});\n")]},
  {batch:3,also:21,effect:'water/geyser',file:'remake-3/geyser-refined',frames:150,uses:'물방울 · 파문 · 포말 그물 · 깎은 먼지',parts:[...heapsOn('f','billow','scroll'),
    loop('  const ripple=(','  const ripple=(X,Z,r,c,al,gap,key)=>FLOW.dashes((x,y)=>dot(out,x,y,c,al),OX+X,OY+Z*SY,r,{count:ceil(r*5)+6,flat:SY,around:512,key,row:key,cut:g=>g<gap});\n'),
    once('const net=grain(a*768+n*.7,r*2.6-n*2.1),far=','const net=FLOW.veil(a,r,{turn:n*.7,flow:n*2.1}),far='),once('if(r<far&&abs(net-.5)<.17*(1-r/far)+.05)','if(r<far&&FLOW.net(net,.17*(1-r/far)+.05))'),
    once('dot(out,x,y,C[7]);\n    if(p.size>1){dot(out,x+1,y,C[6]);dot(out,x,y+1,C[5]);dot(out,x+1,y+1,C[4]);}','if(p.size>1)FLOW.pip((X,Y,n)=>dot(out,X,Y,C[7-n]),x,y);else dot(out,x,y,C[7]);')]},
  {batch:3,also:[16,21],effect:'water/waterfall',file:'remake-5/waterfall',frames:60,uses:'물방울 · 파문 · 포말 그물 · 깎은 바위 · 깎은 먼지',parts:[...heapsOn('f','billow'),exact('f.chunk(...cut);if(o.near)near.chunk(...cut);','STONEWORK.hewn(f,...cut);if(o.near)STONEWORK.hewn(near,...cut);'),
    loop('  for(const p of S.rings){','  for(const p of S.rings){const s=turnOf({at:p.at,every:60},n)/60,R=2+p.far*s;if(s>.75)continue;FLOW.dashes((x,y)=>dot(out,x,y,C[s<.3?5:4],.8-.6*s),OX+p.x,PY+p.y,R,{count:ceil(R*6),flat:.196,key:p.at*4,row:20,cut:g=>g<.25+.7*s});}\n'),
    once('g=grain(a*768+S.k,r*3.1-flow),lace=1-abs(g*2-1),k=(r-20)/56;\n    if(lace>.66+.42*k&&r<74)','g=FLOW.veil(a,r,{turn:S.k,pitch:3.1,flow}),k=(r-20)/56;\n    if(FLOW.net(g,.17-.21*k)&&r<74)'),
    once('dot(out,x,y,C[s<end*.5?7:6]);if(p.fat){dot(out,x+1,y,C[6]);dot(out,x,y+1,C[5]);dot(out,x+1,y+1,C[4]);}','const top=C[s<end*.5?7:6];if(p.fat)FLOW.pip((x,y,n)=>dot(out,x,y,n?C[7-n]:top),x,y);else dot(out,x,y,top);')]},
  {batch:3,effect:'water/fountain',file:'remake-9/fountain',frames:60,uses:'파문 · 물기둥',parts:[
    loop('    for(let y=max(0,floor(f.y-R*SY));','    FLOW.swell((x,y,p,X,Y,d)=>{slope[y*W+x]+=e*((.75+.35*(Y*.8-X*.4)/(d+.5))*Math.exp(-p*p/1.9)-.55*Math.exp(-((p+3)**2)/3.4));},f.x,f.y,r,{flat:SY,before:4,behind:6,box:[0,0,W,H]});\n'),
    loop('  for(let y=floor(CROWN);y<lip;y++){',`  {const top=floor(CROWN),at=i=>{const y=top+i,h=lip-y,v=h/(JET-NECK),run=(rise-sqrt(max(0,rise*rise-2*G*h)))/G*256-n*256/T;return {y,run,sway:sin(ph*2+v*5)*1.1*v,w:2.5+1.7*v*v+(grain(20,run*1)-.5)*1.5};};
  FLOW.stem((x,i,s)=>{const {y,run}=at(i),g=grain(x*21+60,run*1.0),e=grain(x*37+130,run*2);
    if(s<-.6)dot(out,OX+x,y,C[g>.72?7:g>.25?6:5]);else if(s>.6)dot(out,OX+x,y,C[g>.6?4:3],.95);
    else dot(out,OX+x,y,C[g>.8||s<.1&&e>.74?7:g>.6?6:g>.3?5:4],g<.3?.8:.95);},lip-top,{fill:'cells',wide:i=>at(i).w,mid:i=>at(i).sway});}\n`)]},
  {batch:3,effect:'water/drip',file:'remake-27/drip',frames:48,uses:'물 왕관',parts:[{from:'  const wall=half=>{',by:`  const wall=half=>{
    const k=u/CROWN,R=3.6+8.4*(1-(1-k)**1.9),tall=9.5*sin(min(1,k*1.02+.1)*PI)**.8*(1-.2*k),cells=new Map(),point=a=>max(0,cos(a*7+seed*1.7))**3;
    FLOW.wall((X,Y,q,e,h,c0,z,a)=>{
      const lip=e>h-1.1,side=abs(c0)>.94,o=floor(Y)*W+floor(X),c=lip?(half>0?11.5+2*point(a):9.5+2*point(a)):half>0?mix(4.5,8.5,q)-1.2*c0:mix(3.5,6.5,q),al=lip?1:side?.8:half>0?.4+.2*q:.6,was=cells.get(o);
      if(!was||was[1]*20+was[0]<al*20+c)cells.set(o,[c,al]);
    },OX,OY,{steps:360,half,rx:R,ry:R*FLAT,flat:FLAT,tall:a=>tall*(.45+.7*point(a)),lean:q=>R*q**1.6*.36,deep:true,step:.5,whole:true},(a,c0,z)=>{
      if(point(a)>.97&&cos(a*7+seed*1.7)>cos(a*7+seed*1.7+.13)&&cos(a*7+seed*1.7)>=cos(a*7+seed*1.7-.13)){
        const w=u-1.8,rise=tall*.5+4.6*w-.5*PULL*w*w;if(w>0&&rise>0){const X=OX+c0*R*1.36+c0*w*.9,Y=OY+z*R*FLAT*1.36-rise;cells.set(floor(Y)*W+floor(X),[12.5,1]);cells.set(floor(Y+1)*W+floor(X),[7,.9]);}}
    });
    for(const [o,[c,al]] of cells)put(o%W,floor(o/W),sea(c),al*(1-smooth(.78,1,k)*.7));
  };\n`}]},
  {batch:3,effect:'nature/toxic-puddle',file:'remake-6/toxic',frames:120,uses:'물 왕관 · 물기둥 · 맑은 거품',parts:[
    once('for(let a=-R;a<=R;a++)for(let b=-R;b<=1;b++){const d=hypot(a,b*1.15);if(d<=r)dot(out,OX+q.x+a,y+b,C[d>r-1?(b>=0?6:8):4],1);}','FLOW.film((X,Y,d,u,v,a,b)=>dot(out,X,Y,C[FLOW.skin(d,r)?(b>=0?6:8):4],1),OX+q.x,y,r,{squash:1.15,down:1});'),
    loop('    for(const back of [true,false])for(let i=0;i<=92;i++){',`    const horn=a=>max(0,sin(-a*7+b.u)*.6+sin(-a*4+b.v)*.55);
    for(const back of [true,false])
      FLOW.wall((X,Y,q,h,tip,c,z,a,i)=>{const s=h/tip,hole=grain(b.u+i*2.6,b.v+h*7+age*3);if(s>.3&&s<.94&&hole<.3+.3*k)return;dot(out,X,Y,C[tip-h<1.2?(horn(a)>.45?11:9):hole<.38+.3*k&&s>.3?8:back?4:s<.2?7:5],back?.85:1);},cx,cy,
        {steps:92,columns:93,turn:back?-PI:PI,rx:r*(1+.22*open)*sqrt(max(.1,1-(high/up)**2*.55)),ry:r*.33,tall:(a,c,z,i)=>high*(back?1:.72)*(.62+.38*grain(b.u+i*1.6,b.v))+horn(a)*5.5*(1-k*.75),lean:q=>(3.2*k-r*.2*(1-open))*q});\n`),
    once('for(let y=0;y<h;y++){const w=.7+3.4*(1-y/h)**3;for(let x=-ceil(w);x<=w;x++)if(abs(x)<=w)dot(out,cx+x,cy-y,C[x<-w*.3||w<1?9:x>w*.4?2:5],1);}','FLOW.stem((x,y,q,w)=>dot(out,cx+x,cy-y,C[x<-w*.3||w<1?9:x>w*.4?2:5],1),h,{wide:y=>FLOW.foot(.7,3.4,y/h)});')]},
  {batch:3,effect:'status/bleeding',file:'remake-48/bleeding',frames:72,uses:'물방울 · 물 왕관 · 물기둥',parts:[
    once('for(let i=0;i<48;i++){const g=(i/48-.5)*TAU,near=g>0,X=x+cos(g)*w,Y=y+sin(g)*w*.3,m=h*(near?.62:.85)*(.74+.26*sin(g*5+d.ph));for(let j=0;j<=m;j++)put(near?f:back,X+cos(g)*j*.22,Y-j,BLOOD[j>m-1?(cos(g)<-.3?5:4):near?(cos(g)>.4?2:3):1]);}',
      'FLOW.wall((X,Y,q,j,m,c,z)=>put(z>0?f:back,X,Y,BLOOD[j>m-1?(c<-.3?5:4):z>0?(c>.4?2:3):1]),x,y,{steps:48,from:-PI,rx:w,ry:w*.3,tall:(g,c,z)=>h*(z>0?.62:.85)*(.74+.26*sin(g*5+d.ph)),lean:(q,m)=>q*max(.1,m)*.22,whole:true});'),
    once('for(let j=0;j<h;j++)for(let i=-1;i<=1;i++)if(abs(i)<1.4-.9*j/h)put(f,x+i,y-j,BLOOD[i<0?4:i?2:3]);','FLOW.stem((i,j)=>put(f,x+i,y-j,BLOOD[i<0?4:i?2:3]),h,{wide:j=>min(1,FLOW.foot(.5,.9,j/h,1))});'),
    once('put(front,x,y,BLOOD[5]);if(p.big){put(front,x+1,y,BLOOD[4]);put(front,x,y+1,BLOOD[3]);put(front,x+1,y+1,BLOOD[2]);}','if(p.big)FLOW.pip((X,Y,n)=>put(front,X,Y,BLOOD[5-n]),x,y);else put(front,x,y,BLOOD[5]);')]},
  {batch:3,effect:'status/poisoned',file:'remake-48/poisoned',frames:48,uses:'맑은 거품',parts:[{from:'  const ball=(',by:`  const ball=(f,x,y,r,tall=1,flat=0)=>{
    if(r<1.15){put(f,x,y,VENOM[5]);if(r>.7){put(f,x,y+1,VENOM[3]);put(f,x-1,y,VENOM[3],.8);}return;}
    FLOW.film((X,Y,d,dx,dy)=>{if(flat&&dy>flat)return;const lit=-.6*dx-.7*dy,thru=max(0,.45*dx+.8*dy);
      put(f,X,Y,FLOW.skin(d,r,1.05)?venom(lit>.35?3:2):lit>.42&&d<.78&&hypot(dx+.36,dy+.42)<.27+.12/r?VENOM[7]:venom(3.6+1.1*lit+2.2*thru*thru*2));},x,y,r,{exact:true,squash:1/tall,edge:1.02});
  };\n`}]},
  {batch:3,effect:'weather/rain',file:'remake-43/rain',frames:240,uses:'파문 · 물 왕관',parts:[
    loop('  const ring=(',`  const ring=(x,z,age,life,wide,power)=>{
    const k=age/life;if(k<=0||k>=1)return;const a=power*(1-k)**1.4;
    FLOW.swell((i,j,d)=>{wave[j*W+i]+=a*FLOW.CREST(d);},x,z-TOP,1+wide*k**.62,{flat:.3,before:2,behind:9,box:[0,0,W,ROWS],middle:0});
  };\n`),
    loop('        for(let s=0;s<m;s++){',`        const point=w=>full?abs(cos(w*2.5+h(3)*3))**2:.5,paint=(X,Y,w,z)=>{const p=point(w);dot(X,Y,INK[z<0?4:p>.5?7:6],z<0?.8:1-.35*k);};
        FLOW.wall((X,Y,q,e,tip,c,z)=>{if(full&&e<tip-1)dot(X,Y,INK[z<0?3:5],z<0?.5:.2*(1-k*.5));},x,z,{steps:m,offset:.5,rx:r,ry:r*.3,tall:w=>up*(.62+.38*point(w)),lean:(q,tip)=>tip*.42*q*q,wind:(q,tip)=>lie*tip*q*q},
          (w,c,s,tip)=>paint(x+c*r+c*tip*.42+lie*tip,z+s*r*.3-tip,w,s));\n`)]},
  // its lightning is of the fourth batch
  {batch:3,effect:'weather/storm',file:'remake-45/storm',frames:300,uses:'파문 · 번개 줄기',parts:[
    loop('  const lay=(ax,ay,bx,by,r,k)=>{',`  const lay=(ax,ay,bx,by,r,k)=>{
    const R=r*3.4;bx0=min(bx0,max(0,floor(min(ax,bx)-R)));bx1=max(bx1,min(W-1,ceil(max(ax,bx)+R)));by0=min(by0,max(0,floor(min(ay,by)-R)));by1=max(by1,min(H-1,ceil(max(ay,by)+R)));
    CURRENT.near((i,j,far)=>{const d=far/r;if(d>=3.4)return;const v=k*(d<1?1:d<2?.62-.12*(d-1):.42*(1-(d-2)/1.4)),o=j*W+i;if(v>fire[o])fire[o]=v;},ax,ay,bx,by,R,[0,0,W-1,H-1]);
  };\n`),
    loop('  const ring=(',`  const ring=(x,y,age,life,big)=>{
    const u=age/life;if(u>=1||u<0)return;const wide=1.1+1.5*u*sqrt(big/12),k=(1-u)**1.4;
    FLOW.swell((i,j,q,dx,dy,l)=>{const d=l+.01,s=k*WAVE[((q+.01)/wide+2.7)*50|0],o=(j-SHORE)*W+i;tx[o]+=s*dx/d;ty[o]+=s*dy/d;},x,y,1+big*u**.7,{flat:.2+.16*(y-SHORE)/32,before:wide*2,behind:wide*2.6,box:[0,SHORE,W,H],trim:true});
  };\n`)]},
  // ---- the fourth batch: electricity. The threads and feet inside the plasma ball are its own; what it shares is how a thread glows.
  {batch:4,effect:'lightning/electrified',file:'remake-46/electrified',frames:60,uses:'번개 줄기 · 잔전류 · 감싸는 전류',parts:[
    {from:'  const jag=(',by:'  const jag=(x0,y0,x1,y1,part)=>CURRENT.jagged([[x0,y0],[x1,y1]],{more:p=>hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])>5,swing:hypot(x1-x0,y1-y0)*part,aside:off=>q.in(-off,off)});\n'},
    {from:'  const stroke=(',by:'  const stroke=(z,ax,ay,bx,by,e)=>{const core=2.4+5*e,r=core/(2.3-1.05*e),B=heat[z];CURRENT.near((i,j,d)=>{const v=CURRENT.heat(core,r,d),o=j*W+i;if(v>B[o])B[o]=v;},ax,ay,bx,by,r,[2,2,W-3,H-3]);};\n'},
    loop('    for(let i=0;i<=m;i++){\n      const v=i/m,Y=clamp(','    CURRENT.arch(m,s.out,(v,up,i)=>{const Y=clamp(y+s.long*(v-.5),2,TALL-3),edge=s.side>0?E(Y>>1)+1:L(Y>>1)-1,now=[CX+edge+s.side*up*(.7+.3*a/s.life)+(grain(i*23+(t>>1)*61,s.w)-.5)*4.4,FEET-TALL+Y+(grain(i*29+(t>>1)*43,s.w+90)-.5)*3];if(was)stroke(s.z,...was,...now,k);was=now;});\n')]},
  {batch:4,effect:'lightning/plasma-ball',file:'remake-12/plasma',frames:90,uses:'번개 줄기',parts:[
    loop('function spark(','function spark(x,y,z,w,power){const buf=z>=-2?NEAR:FAR;CURRENT.near((i,j,d)=>{const v=CURRENT.heat(power,w,d),k=j*W+i;if(v>buf[k])buf[k]=v;},x,y,x,y,w,[0,0,W-1,H-1]);}\n')]},
  {batch:4,also:21,effect:'lightning/storm-cloud',file:'remake-5/storm',frames:90,uses:'번개 줄기 · 잔전류 · 깎은 먼지',parts:[...heapsOn('f','billow','scroll'),
    {from:'  const finer=(',by:'  const finer=(p,j)=>CURRENT.jagged(p.map(([x,y])=>[x*2,y*2]),{more:(P,n)=>n<1,aside:(_,l)=>R.in(-j,j)*min(6,l)});\n'},
    loop('function stroke(f,pts,fat,power,keep){',`function stroke(f,pts,fat,power,keep){
  const run=(r,c,a,part=1)=>({wide:typeof r==='function'?(u,far,i)=>r(i/pts.length):()=>r,c,a,part,done:new Set()});
  CURRENT.stem((x,y,{c,a,part,done})=>{const X=floor(OX+x),Y=floor(OY+y),k=Y*W+X;if(X<0||Y<0||X>=W||Y>=H||done.has(k))return;done.add(k);over(f.color,k,c,a);if(keep)keep[k]=part;},pts,
    fat>1?[run(k=>(fat+4.4)*(1-.2*k),C[2],.2*power,.75),run(k=>(fat+2.3)*(1-.2*k),C[1],.55,.5),run(k=>(fat+1.2)*(1-.15*k),C[2],.95,.3),run(k=>fat*(1-.2*k),C[4],1),run(k=>max(.5,fat-1)*(1-.15*k),C[6],1),run(k=>max(0,fat-1.7),C[7],1)]:
    fat>0?[run(1.5,C[1],.5,.45),run(.6,C[3],.95),run(0,C[power>.6?7:6],1)]:[run(.7,C[2],.55,.4),run(0,C[power>.6?6:5],1)],{by:'count',pace:1.5,slack:.4});
}\n`)]},
  // its two brushes are in the kit of the drawings of style A, which others use too
  {batch:4,effect:'moves/lightning-call',file:'remake-64/lightning-call-a',frames:90,uses:'번개 줄기 · 잔전류',parts:[],swap:{file:'remake-64/style-a',parts:[
    loop('export function zig(','export function zig(q,x,y,X,Y,amp,fine=6){const l=hypot(X-x,Y-y);return CURRENT.jagged([[x,y],[X,Y]],{more:(P,n)=>l/2**n>fine,swing:l*amp,aside:o=>q.in(-o,o)});}\n'),
    loop('  const bolt=(f,L,w,core=1,',`  const bolt=(f,L,w,core=1,{tip=1,k=1,from=0,to=1}={})=>{
    const layers=core>.55?[[w*.5+2.6,1],[w*.5+1.5,3],[w*.5+.4,4],[w*.3,6],[w*.2,7]]:core>.12?[[w*.42+1.4,2],[w*.42+.3,3],[w*.24,5]]:[[w*.34+.9,1],[w*.34,2],[w*.12,3]];
    CURRENT.stem((x,y,{c})=>put(f,x,y,VOLT[c],k),L,layers.map(([half,c])=>({c,wide:(u,far)=>half*(1-u*(1-tip))*(1+.22*soft(far/13,w+7))})),{least:.32,from,to});
  };\n`)]}},
  {batch:4,effect:'projectiles/plasma-shot',file:'remake-31/plasma',frames:24,uses:'감싸는 전류',parts:[
    loop('  const bolt=(points,hot)=>{',"  const bolt=(points,hot)=>CURRENT.stem((x,y,[to,k,c])=>dot(to,x,y+k,GREEN[c]),points,[[under,1,2],[f,0,hot]].map(l=>Object.assign(l,{wide:()=>0})),{by:'cells'});\n"),
    once('steps=7,points=[];','steps=7,points=CURRENT.arch(steps,high,(v,up,j)=>{const a=a0+s.side*s.span*v,r=edge(a)+.6+up+(j%steps?q.in(-1.5,1.5):0);return [CX+Math.cos(a)*r,CY+Math.sin(a)*r];});'),
    loop('    for(let j=0;j<=steps;j++){','')]},
  // ---- the fifth batch: ice. The hanging icicle, the lance and the one in the ice are each its own; what breaks off and what grows on the floor is shared.
  {batch:5,effect:'ice/icicle-fall',file:'remake-3/icicle',frames:78,at:[30,34,40],uses:'얼음 조각 · 바닥 서리',parts:[
    loop('function face(f,points,c,a=1){','function face(f,points,c,a=1){if(a>0)ICEWORK.area((x,y)=>dot(f,x,y,c,a),points,W,H);}\n'),
    loop('function prism(f,p,shine,a){','function prism(f,p,shine,a){const {faces,edges}=ICEWORK.prism(p,shine);for(const [P,c] of faces)face(f,P,C[c],a);for(const [s,e,c,k] of edges)ray(f,...s,...e,c,a*k);}\n'),
    once('const poly=p.points.map(([u,v])=>[x+(u*c*open-v*s)*shrink,y+(u*s*open+v*c)*shrink]);','const poly=ICEWORK.turned(p.points,x,y,a,{wide:open,size:shrink});'),
    once('for(let j=-top;j<=(.45*m+.55)*8;j++)dot(f,X+i,Y+j,C[j===-top?7:j<=2?5:j<5?3:2],alpha*(j<4?.76:.46));',
      'ICEWORK.rime((e,j,c)=>dot(f,X+i+e,Y+j,C[c],alpha*(j<4?.76:.46)),top,(.45*m+.55)*8,{cap:top?5:7,under:j=>j<=2?5:j<5?3:2});')]},
  {batch:5,effect:'ice/snowflake-burst',file:'remake-16/snowflake',frames:96,at:[8,20,50],uses:'눈결정 · 얼음 부스러기',form:'결정판',parts:[
    loop('function grow(roll,size){','const grow=ICEWORK.design;\n'),
    loop('function ice(d,u,v,end,px,open=1){',''),
    loop('function flake(f,{x,y,r,spin,lean,sway,d,end=1,wet=0,tone=0,gleam=0,u=0}){','function flake(f,o){ICEWORK.plate((X,Y,c,k)=>{if(X<0||Y<0||X>=W||Y>=H)return;over(f.color,Y*W+X,C[c],k);},o);}\n'),
    loop('function needle(f,x,y,dx,dy,long,bright){',`function needle(f,x,y,dx,dy,long,bright){
  ICEWORK.splinter((X,Y,_,i)=>{if(i>=long)return;const k=i/long;dot(f,X,Y,step(bright-k*3.4),k>.7?.75:1);if(long>6&&k>.1&&k<.45)dot(f,X+(abs(dx)>abs(dy)?0:1),Y+(abs(dx)>abs(dy)?1:0),C[2],.85);},x,y,[-dx,-dy],long,{from:0,to:1,step:1});
}\n`)]},
  // the crystal it lays the blooms with is in the kit of the drawings of style A
  {batch:5,effect:'moves/ice-lance-throw',file:'remake-64/ice-lance-throw-a',frames:131,at:[40,50,70],uses:'솟는 얼음 · 눈결정',form:'깎인 결정 · 가는 가지',parts:[
    loop('    const flake=(x,y,r,rot,lean,p,hot,k)=>{',`    const flake=(x,y,r,rot,lean,p,hot,k)=>{const L=cos(lean),dir=rot*.3,c=cos(dir),z=sin(dir);for(const under of r>10?[1,0]:[0]){
      const ray=(bx,by,ang,len,A)=>{for(let s=0;s<=len;s+=.7){const X=bx+cos(ang)*s,Y=by+sin(ang)*s,px=X*c+Y*z,py=(Y*c-X*z)*L;put(front,x+px*c-py*z+under,y+px*z+py*c+under,under?ICE[2]:ICE[clamp(round(5.6-s/len*1.5+hot*2-(sin(A)>.5?1:0)),3,7)],under?k*.6:k);}};
      ICEWORK.sixfold(ray,r,rot,p.arms,{spread:1.05,more:A=>{if(p.z)for(let s=0;s<=1;s+=.16){const B=A+s*TAU/6;ray(cos(B)*r*p.hub,sin(B)*r*p.hub,B,0,A);}}});}};\n`),loop('      ray(0,0,A,r);for(const [at,l] of p.arms)','')],
    swap:{file:'remake-64/style-a',parts:[
      loop('  const crystal=(f,x,y,r,l,w,{key=0,','  const crystal=(f,x,y,r,l,w,{k=1,low=H,...how}={})=>ICEWORK.hewn((X,Y,c)=>put(f,X,Y,ICE[c],k),x,y,r,l,w,{low,...how});\n')]}},
  {batch:5,effect:'status/frozen',file:'remake-49/frozen',frames:60,uses:'얼음 부스러기',form:'마름모 조각',parts:[
    loop('  const shard=(f,x,y,r,thin,g,k=1)=>{','  const shard=(f,x,y,r,thin,g,k=1)=>ICEWORK.kite((X,Y,c)=>put(f,X,Y,ICE[c],k),x,y,r,thin,g);\n')]},
  // ---- the sixth batch: petals, leaves, feathers and snow. How a thing is thrown, blown and brought down stays with each drawing; how it lies in space, is set down and is lit is shared.
  {batch:6,effect:'weather/cherry-blossoms',file:'remake-42/blossom-refined',frames:300,uses:'꽃잎',parts:[
    loop('const width=u=>',''),loop('const strew=step=>{',''),loop('const PETAL=[.108,.074]','const PETAL=[.108,.074].map(DRIFT.petalPoints);\n'),
    loop('const TRAY=56,','const TRAY=DRIFT.tray(56,20);\n'),loop('let i0,i1,j0,j1,ox,oy;',''),loop('const open=(x,y)=>{','const open=TRAY.open;\n'),loop('const dab=(x,y,z,v)=>{','const dab=TRAY.dab;\n'),
    loop('const shut=(f,plane,cut,edge)=>{','const shut=(f,plane,cut,edge)=>{const C=inks[plane];TRAY.shut((X,Y,q)=>{if(X>=0&&Y>=0&&X<f.w&&Y<f.h&&Y<=cut)over(f.color,Y*f.w+X,q?C[floor((q-1)/20)][(q-1)%20]:C[0][0],q?1:edge);},{under:true});};\n'),
    loop('const turned=(bank,pitch,yaw)=>','const turned=DRIFT.posed;\n'),loop('const light=(m,x,y,z)=>','const light=DRIFT.lit;\n'),
    loop('  for(let i=0;i<P.length;i+=4){\n    const u=P[i],v=P[i+1],h=g.cup',`  DRIFT.bent(TRAY,P,m,x,y,L,{along:g.cup*.55,across:g.cup*1.3,twist:g.twist},(d,back,i)=>{
    seen++;if(!back&&d>.86)shone++;return DRIFT.petalTone(P,i,d,back);
  },{all:true});\n`)]},
  {batch:6,effect:'weather/falling-leaves',file:'remake-42/leaves',frames:300,uses:'나뭇잎',form:'구부러진 잎',parts:[
    loop('const LEAVES=CUTS.map(','const LEAVES=DRIFT.LEAF_CUTS.map(c=>[.056,.036].map(s=>DRIFT.leafPoints(c,s)));\n'),loop('const TRAY=72,','const TRAY=DRIFT.tray(72,9);\n'),
    loop('  const cb=cos(bank),','  const m=DRIFT.posed(bank,pitch,yaw),P=LEAVES[g.kind][L>11?1:0],{cup,bend,twist}=g;let shone=0,seen=0;TRAY.open(x,y);\n'),loop('  const ox=floor(x)-(TRAY>>1),',''),
    loop('  for(let i=0;i<P.length;i+=4){',`  DRIFT.bent(TRAY,P,m,x,y,L,{along:bend,across:cup,twist,rest:.3},(d,back,i)=>{
    if(P[i+3]!==3){seen++;if(d>.82)shone++;}return DRIFT.leafTone(P,i,d,back,g.u);
  },{unit:1,proud:i=>P[i+3]===1?.09:P[i+3]===2?.05:0});\n`),
    loop('  const C=inks[plane][g.hue],','  const C=inks[plane][g.hue];\n'),
    loop('  for(let b=j0-1;b<=j1+1;b++)','  TRAY.shut((X,Y,q)=>{if(X>=0&&Y>=0&&X<f.w&&Y<f.h&&Y<=cut)over(f.color,Y*f.w+X,q?q===99?C[0][2]:q>20?C[1][q-21]:C[0][q-1]:C[0][0],q?1:plane===2?.7:.9);},{bare:99});\n'),loop('  for(let b=j0;b<=j1;b++){tone.fill','')]},
  {batch:6,effect:'weather/snow',file:'remake-43/snow',frames:360,uses:'눈송이 · 눈결정',parts:[
    loop('const cut=(twigs,plate,tip)=>{',`const cut=(twigs,plate,tip)=>{
  const out=[];ICEWORK.sixfold((x,y,a,l,arm)=>out.push(a===arm?[plate*.8*cos(a),plate*.8*sin(a),cos(a),sin(a),1,1]:[x,y,x+l*cos(a),y+l*sin(a),Math.hypot(x,y),0]),1,0,twigs,
    {more:a=>{if(tip)for(const b of [-1.9,1.9])out.push([cos(a),sin(a),cos(a)+tip*cos(a+b),sin(a)+tip*sin(a+b),1,0]);}});
  return {strokes:out,plate};
};\n`),
    loop('const turned=(bank,pitch,yaw)=>','const turned=DRIFT.posed;\n'),
    loop('      const w=flat>.45?1:0;dot(x+1,y+1,2,.75)','      const w=flat>.45?1:0;DRIFT.clot(dot,x,y,{shade:[2,.75],head:[9],right:[w?8:5],under:[w?6:5],...(g.kind>1?{left:[w?8:6,w?1:.6],top:[8],low:[3,.7],high:g.kind>2&&w&&[7]}:{low:g.kind===1&&[w?5:3,.8]})});\n'),
    loop('    for(let k=0;k<6;k++){const c=cos(turn+k*PI/3)','    ICEWORK.sixfold((_,__,A)=>{const c=cos(A),w=sin(A)*open,X1=c*cos(lean)-w*sin(lean),Y1=c*sin(lean)+w*cos(lean);for(let e=1;e<=r;e++){const X=x+round(X1*e),Y=y+round(Y1*e);dot(X+1,Y+1,1,.32);dot(X,Y,e===r?9:Y1<0?8:6);}},r,turn,[]);\n')]},
  {batch:6,effect:'weather/blizzard',file:'remake-43/blizzard',frames:240,uses:'눈송이',parts:[
    once('dot(x+1,y,6);dot(x,y+1,k<.5?5:4);dot(x+1,y+1,2,.6);','DRIFT.clot(dot,x,y,{right:[6],under:[k<.5?5:4],shade:[2,.6]});')]},
  {batch:6,effect:'holy/feather-burst',file:'remake-7/feathers',frames:90,uses:'깃털',parts:[
    loop('const spent=t=>','const spent=t=>DRIFT.spent(t,.113),held=t=>DRIFT.held(t,18);\n'),
    loop('  const x=OX+cos(f.a)*(3+f.far*go)+f.A','  const [rx,ry]=DRIFT.rocked(p,f,s,held(t),.8),x=OX+cos(f.a)*(3+f.far*go)+rx+f.drift*held(t),y=OY+sin(f.a)*(3+f.far*.8*go)-9*go+ry;\n'),
    loop('  for(let p=L*.09;p<L*.985;p+=.4){',`  let own=0,loose=false,cut=0;
  DRIFT.barbs((along,across,r,w,u,side,barb)=>{
    const {lit,back}=faces[side<0?0:1],tone=.4+.56*lit-(back?.07:0)-(barb%3===0?.075:0)+(own-.5)*.12-(r<1.6?.1:0)-(w>.8?.05:0)+(loose?.06:0)-(cut&&w>.55?.05:0);
    put(at(u,along+(loose?sin(r*.9+own*9)*.8:0),across,-.1*r*w),tone);
  },L,{from:L*.09,to:L*.985,every:1.25,least:.5,start:.5},(u,side,barb)=>{
    const v=clamp((u-.15)/.85);own=grain(barb*23+f.u,side*40+f.u);loose=u<.2;cut=0;
    if(gone>0&&grain(barb*31+f.u,side*17+90)<gone*1.05)return;
    if(loose)return barb%2?null:[f.wide*(.28+.34*own),1.1+.5*(own-.5),.25];
    let ang=mix(.95,.42,v);
    for(const c of f.splits[side<0?0:1]){const d=(u-c.u)*L/1.8;if(d>=0&&d<2.6){ang-=c.k*exp(-d);cut=1;}else if(d<0&&d>-2.6){ang+=c.k*1.2*exp(d);cut=1;}}
    return [f.wide*open*(side<0?.72:1.22)*DRIFT.bulge(v,1.12,.52)*(.95+.07*own),ang,.25];
  });\n`),
    loop('  for(const q of S.down){','  for(const q of S.down){const t=n-1,s=t/q.life;if(s<0||s>=1)continue;const go=spent(t),k=smooth(3,19,t),p=q.w*t+q.ph,[rx,ry]=DRIFT.rocked(p,q,k,held(t),.7);tuft(out,OX+cos(q.a)*q.far*go+rx,OY+sin(q.a)*q.far*.85*go+ry,q.r,q.way+q.turn*t+.5*sin(p)*k,q.n,q.u,smooth(0,.05,s)*(1-smooth(.7,1,s)));}\n')]},
  {batch:6,effect:'holy/resurrection',file:'remake-8/rebirth',frames:144,at:[60,72,100],uses:'깃털',form:'날개깃',parts:[
    loop('  for(let i=0;i<=steps;i++){\n    const u=i/steps,a=mix(p.a0',`  const X=[],Y=[],A=[];for(let i=0;i<=steps;i++){const a=mix(p.a0,p.a1,(i/steps)**1.4);X.push(x);Y.push(y);A.push([cos(a),sin(a)]);x+=cos(a)*p.d*ds;y+=sin(a)*ds;}
  let own=0,v=0;
  DRIFT.barbs((along,across,r,w,u,s,barb,i)=>{
    const [c,e]=A[i],tone=(kind===0?.94:kind===1?.92:kind===2?.98:1)-(kind<2?.44:.3)*v**1.5+(s<0?.05:-.1-.13*w)-(barb%3===0?.055:0)+(own-.5)*.07+p.hot;
    put(X[i]+(c*along-e*across)*p.d,Y[i]+e*along+c*across,z-w*.3,tone);
  },steps,{to:steps+1,pace:1,every:1.35/ds},(u,s,barb)=>{
    own=grain(barb*29+u0,u0);v=clamp((u-.04)/.96);if(gone&&grain(barb*31+u0,s*20+70)<gone)return;
    const full=min(1,v*5+.25)*(1-max(0,(v-.5)/.5)**2.1)**(kind===0?.78:.66),lean=mix(.95,.5,v);return [p.w*(s<0?.4:.66)*full*(.93+.1*own)*shut,lean,lean*.2];
  });
  for(let i=0;i<=steps;i++){const u=i/steps;if(u<.93&&!(gone>.8&&u>(1-gone)*4))put(X[i],Y[i],z+.4,(kind<2?1:1.02)-.2*clamp((u-.04)/.96)+p.hot);}\n`),
    loop('  const d=p.d,go=(1-exp(-.105*t))/.105,','  const d=p.d,go=DRIFT.spent(t,.105)/.105,s=smooth(2,16,t),h=DRIFT.held(t,17),f=q.w0*t+q.ph,rest=.3*sin(q.ph*3),k=smooth(3,20,t);\n'),
    loop('  const x=cx+d*q.vx*out*go+','  const [rx,ry]=DRIFT.rocked(f,{A:q.A,ph:q.ph,w:q.w0,sink:q.sink},s,h,.7),x=cx+d*q.vx*out*go+rx,y=cy+q.vy*go+ry,bow=.35*cos(f)*s;\n')]},
  {batch:6,effect:'nature/healing-bloom',file:'remake-4/bloom',frames:98,at:[34,44,60],uses:'꽃잎',form:'긴 꽃잎',parts:[
    loop('  for(let a=0;a<=3*L;a++){',`  DRIFT.ribbed((u,b,breadth)=>{
    const rounding=sin(PI*u),lip=u**4,radius=L*u*sin(tilt)+(1-open)*6*rounding*size,rise=L*u*cos(tilt)+open*(4*rounding+4*lip+1.2*sway*u);
    const v=b/(breadth+.0001),r=abs(v),fold=2.6*rounding*(v*v-.44*abs(v)),edge=breadth-abs(b)<1.2,lateral=b*cos(roll),out=radius+fold*(1-open);
    const px=out*dx-lateral*dz,py=(out*dz+lateral*dx)*.68-rise*.86-fold*open+b*sin(roll)*.52,hit=rounding*.72+.21*dx-.38*dz-.5*v+cos(v*9)*.18;
    let t=clamp(round(2.5+u*2.8+hit-(near?0:.75)-s*.65),1,7);
    if(v<-.58&&u>.5)t=min(7,t+1);
    if((r<.075||abs(r-.48)<.05)&&u>.2&&u<.75)t=max(1,t-1);
    if(edge)t=(v<0&&u>.48||u>.92)?(breadth-abs(b)<.46?2:7):1;
    if(u<.17)t=near?2:1;
    dot(f,round(X+twist*px-tw*py),round(Y+tw*px+twist*py),pink[t]);
  },1/(3*L),u=>W*DRIFT.bulge(u,1.34,.6),.36);\n`)]},
  // its leaf is in the kit of small tools beside it
  {batch:6,also:[16,21],effect:'nature/tornado',file:'remake-2/tornado',frames:60,uses:'나뭇잎 · 깎은 바위 · 깎은 먼지',form:'납작한 잎',parts:[...heapsOn('f','billow','scroll'),exact('f.chunk(p.shape,pos,','STONEWORK.hewn(f,p.shape,pos,')],swap:{file:'remake-2/quiet-ink',parts:[
    loop('export function leaf(f,x,y,long,wide,way,roll,tones){',`export function leaf(f,x,y,long,wide,way,roll,tones){
  const back=Math.cos(roll)<0,w=Math.max(.75,Math.abs(Math.cos(roll))*wide),c=Math.cos(way),s=Math.sin(way);
  DRIFT.leaf((i,j,k,side)=>{const rim=!side(i,j+1)||!side(i+1,j),top=!side(i,j-1);dot(f,x+i,y+j,tones[k===3?1:rim&&!top?0:(k===1)!==back?(top?3:2):back?1:w<1.6?2:1]);},
    long,wide,way,roll,{full:u=>DRIFT.bulge(u,.8,.8)*(1-.25*u),bend:Math.sin(roll*.5)*long*.1,rib:[.55,.08,.8,1.6]});
  for(let k=1;k<=3;k++)dot(f,x-c*(long/2+k-1),y-s*(long/2+k-1)+k*.3,tones[1]);
}\n`)]}},
  // ---- the seventh batch: coins, cut stones and hearts. The turning, the bounces, the beats and what is won stay with each drawing; the disc, the planes and the heart itself are shared.
  {batch:7,effect:'status/charmed',file:'remake-47/charmed',frames:72,uses:'하트 · 별빛',form:'네모 별',parts:[
    loop('const RIM=','const RIM=LOOT.heartRim(361,i=>-(i/360-.5)*TAU,.3,1.6,18);\n'),
    loop('  const star=(','  const star=(f,x,y,s,a=1)=>LIGHT.square(put,f,x,y,s,a,d=>d?pink(6-d*.9):PINK[6],0);\n'),
    loop('      const skin=d=>','      const lo=LOOT.sunk(d=>LOOT.plump(u*cy+d*ey,v,d*cy-u*ey,2.25,.1125)>0,1.2,.13,-.8,5);if(lo===null)continue;\n'),loop('      let d=1.2;',''),loop('      let lo=d,hi=d+.13;','')]},
  // its coin is a flat projection and its star has unlike arms: both are its own
  {batch:7,effect:'ui/coin-collect',file:'remake-24/collect',frames:66,at:[9,11,13],uses:'바늘빛',parts:[
    loop('      for(let i=0;i<L;i++){',"      LIGHT.needle((x,y,c,k)=>{if(k<1)dot(f,x,y,c);},X,Y,a,0,L,{fill:'turned',step:1,flat:.72,wide:k=>floor(3*(1-k)),tone:(k,z)=>gold[abs(z)<3*(1-k)*.64?8:5]});\n")]},
  // its coins are five flat discs laid on one another: its own
  {batch:7,effect:'pickups/chest-open',file:'remake-15/chest',frames:138,at:[40,60,78],uses:'보석 · 별빛',form:'네모 별',parts:[
    loop('    const dx=x+.5-cx,dy=y+.5-cy,i=y*W+x;let top=99,next=99,low=-99,f,g;','    const dx=x+.5-cx,dy=y+.5-cy,i=y*W+x,hit=LOOT.between(F,dx,dy,.03);if(!hit||vz+hit.z<=st.z[i])continue;const top=hit.z,next=hit.next,f=F[hit.face],g=F[hit.rear];\n'),
    loop('    for(const p of F){',''),loop('    if(top<low||!f||!g||vz+top<=st.z[i])continue;',''),
    loop('  const twinkle=(','  const twinkle=(x,y,r,c,a=1)=>LIGHT.square(dot,out,floor(x),floor(y),r,a,d=>!d?GOLD[7]:d<r*.6?GOLD[6]:c,.7);\n')]},
  {batch:7,effect:'pickups/crystal-shard',file:'remake-23/shard',frames:96,uses:'보석 · 별빛 · 바늘빛',form:'속이 찬 별',parts:[{renamed:['LIGHT','SKY']},
    guarded('function star(f,x,y,n){','{tip:AMBER[11],mid:AMBER[13],near:AMBER[13],heart:AMBER[14],from:Infinity}'),
    once(',B=solid.bites.map(',',Q=P.map(p=>[...p.n,p.d]),B=solid.bites.map('),
    once('y=R+1-j-.5;let z=1e9,back=-1e9,face=-1;','y=R+1-j-.5,hit=LOOT.between(Q,x,y,1e-5);if(!hit)continue;let {z,back,face}=hit;'),
    loop('    for(let k=0;k<P.length;k++){const {n,d}=P[k],q=',''),
    once('let deep=1e9,rear=-1;','const out=LOOT.onward(Q,x,y,z,...w,1e-5),deep=out?out.t:1e9,rear=out?out.k:-1;'),loop('    for(let k=0;k<P.length;k++){const q=P[k].n,f=',''),
    loop('    for(let q=2;q<l+3;q+=.5){',"    LIGHT.needle((x,y,t,u)=>{x=floor(x);y=floor(y);if(t===null||u>=1||x<2||y<2||x>W-3||kind[y*W+x]===5)return;f.color[y*W+x]=pick(t);},fx,fy,a,2,l+3,{fill:'turned',step:.5,wide:u=>r.wide*k*(1-u),tone:(u,v,w)=>v>w?null:14-3.4*abs(v)/(w+.3)-4.2*u*u-(1-k)*1.5});\n")]},
  {batch:7,effect:'pickups/xp-orb',file:'remake-23/xp',frames:54,at:[1,2,19,20,37,38],uses:'별빛',form:'속이 찬 별',parts:[{renamed:['FLOW','STREAM']},guarded('function star(f,x,y,n){','{tip:LIME[10],mid:LIME[13],near:LIME[13],heart:LIME[14],from:Infinity}')]},
  // the eighth batch: the letters, the stars and the rings of what is written on a floor or in the air
  {batch:8,also:9,effect:'arcane/magic-circle-cast',file:'remake-2/magic',frames:117,at:[24,34,44,60],uses:'룬 글자 · 별꼴 문양 · 문양 고리 · 빛기둥 · 오르는 고리',form:'새긴 룬 · 육각별 · 눈금 고리 · 곧은 기둥 · 가는 고리',parts:[
    once('22*(1+.38*Math.exp(-9*u))*(1-.85*release)','BEAM.girth(22,.38,9*u,.85,release)'),once('(1-2**(-10*sat(u/.09)))','BEAM.shot(u/.09)'),
    loop('  for(let h=0;h<=Y-top;h++){',`  let h=0,neck=0;
  BEAM.shaft((x,y,s)=>{
    const dx=x-X,q=abs(s);if(q>1.06)return;
    const section=q+(q<.82?neck:0);
    let level=section<.18?0:section<.28?1:section<.41?2:section<.60?3:section<.79?4:q<.9?5:q<.98?2:6;
    if(launchStripe(dx,width,h,n,glint)&&q>.33&&q<.82)level=max(1,level-2);
    if(q>.16&&q<.75&&sin((dx+.5)*.93+n*.045)>.62)level=min(5,level+1);
    if(q<.7&&burst>.55)level=max(0,level-1);
    const broken=sin(.11*h+.6*n+.21*dx)*.12;
    if(q>.82&&q<.93&&((h+floor(n*3.1))%71)<9)level=3;
    const alpha=hold*(q>.98?.93:1);
    if(n<77||alpha+broken>.21)put(x,y,pal[level],alpha);
  },top,Y,y=>{
    h=Y-y;neck=.04*(sin(.038*h+.55*n+glint)+.7*sin(.073*h+.33*n));
    if(h%10===0){const w=width+8;aura(X,y,w*2.55,30,purple,(.078+.04*burst)*hold);aura(X,y,w*1.16,19,lilac,.089*hold);}
    return width;
  },{axis:X,past:w=>.06*w+1,mid:0});\n`),
    loop('  for(let i=0;i<5;i++){\n    const t=(n-48-5*i)/24;',`  for(const {k:t} of BEAM.climbing(n-48,5,5,24)){
    if(!t)continue;const r=width*(1.3+.42*t),y=Y-5-244*BEAM.slowing(t),a=(1-t)*hold;
    ring(X,y,r,r*.28,PI,TAU,lilac,a*.32);ring(X,y,r,r*.28,0,PI,shade,a*.74,3);ring(X,y-1,r,r*.28,0,PI,pearl,a*.94,1);
  }\n`),
    once('Math.acos(sin(g))*3.8','GLYPH.nearest(g)*3.8'),
    loop('    for(const extra of [0,PI]){','    GLYPH.pair(chase,15,.024,(z,i)=>{if(onSide(z))line(...pt(z,R),...pt(z+.023,R),pearl,1-i/17,2);});\n    GLYPH.pair(chase,1,0,g=>{if(onSide(g))star(...pt(g,R),3+sin(g),pearl,.89);});\n'),
    once('const g=-PI/2+j*TAU/3+(j>=3?PI:0);\n    const [x,y]=pt(g,49),[xx,yy]=pt(g+TAU/3,49);','const [g,to_]=GLYPH.chord(j,6,2,-PI/2,PI),[x,y]=pt(g,49),[xx,yy]=pt(to_,49);'),
    once('for(const [u,v,U,V] of cuts[j])line(x-3+u,z-8+v,x-3+U,z-8+V,deep,.94*a,3);','GLYPH.write(GLYPH.LETTERS.cut.letters[j],GLYPH.upright(x-3,z-8),(...at)=>line(...at,deep,.94*a,3));'),
    once('for(const [u,v,U,V] of cuts[j])line(x-3+u,z-9+v,x-3+U,z-9+V,c,a);','GLYPH.write(GLYPH.LETTERS.cut.letters[j],GLYPH.upright(x-3,z-9),(...at)=>line(...at,c,a));')]},
  {batch:8,effect:'arcane/rune-circle',file:'remake-12/rune',frames:120,at:[0,30,60,90],uses:'룬 글자 · 별꼴 문양',form:'인장 · 사각 문양',parts:[
    once('const a=-spin+PI/4+i*PI/2;\n    const [x,y]=point(a,46),[u,v]=point(a+PI/2,46);','const [a,to]=GLYPH.chord(i,4,1,-spin+PI/4),[x,y]=point(a,46),[u,v]=point(to,46);'),
    once('strokes=glyphs[id]','strokes=GLYPH.LETTERS.seal.letters[id]'),
    once('for(const [x0,y0,x1,y1] of strokes)\n      ray(f,x+dx+x0*k,y+dy+y0*k,x+dx+x1*k,y+dy+y1*k,c,o);','GLYPH.write(strokes,GLYPH.upright(x+dx,y+dy,k),(...at)=>ray(f,...at,c,o));'),
    loop('  for(const a of [t*2,t*2+PI]){','  GLYPH.pair(t*2,1,0,a=>{const [x,y]=point(a,92);glint(f,x,y,6+round(1.3*sin(t*12)),1);glow(f,x,y,22,halo,.78,.46);});\n  GLYPH.pair(t*2,12,.027,(a,i)=>dot(f,...point(a,92),C[7],1-i/14),1);\n')]},
  {batch:8,effect:'shadow/hex-sigil',file:'remake-22/sigil-refined',frames:124,at:[24,50,70,84],uses:'룬 글자 · 별꼴 문양',form:'저주 부호 · 칠각별',parts:[
    once('const a=polar(44,angle(3*i)),b=polar(44,angle(3*i+3));','const [from,to]=GLYPH.chord(i,7,3),a=polar(44,from),b=polar(44,to);'),
    once('const glyph=seals[i].map(([s,d])=>[x-s*sin(a)-d*cos(a),y+s*cos(a)-d*sin(a)]);',''),
    once("for(let j=1;j<glyph.length;j++)piece(glyph[j-1],glyph[j],1.65,0,'sign',at);","GLYPH.write(GLYPH.LETTERS.sign.letters[i],GLYPH.lying(a,50,{x:X,y:Y,down:-1}),(u,v,U,V)=>piece([u,v],[U,V],1.65,0,'sign',at));")]},
  {batch:8,effect:'moves/lightning-call',file:'remake-64/lightning-call-a',frames:90,at:[4,12,20,24],uses:'문양 고리',form:'끊어진 고리',parts:[
    once('const from=a=>abs(((a-PI/2)%TAU+TAU+PI)%TAU-PI)/PI,','const from=a=>GLYPH.nearest(a)/PI,')]},
  // the ninth batch: the light that stands. What falls, gathers and is written round it stays with each drawing.
  {batch:9,effect:'holy/holy-pillar',file:'remake-13/pillar',frames:105,at:[14,22,40,70,78],uses:'빛기둥 · 문양 고리',form:'기울어 모이는 기둥 · 앞에서 그려지는 고리',parts:[
    once('const lift=(Y-2)*clamp((n-75)/8)**2;','const lift=BEAM.lifted(n,75,8,Y-2,2);'),
    loop('      for(let x=max(2,floor(center-reachX));x<min(W-2,center+reachX);x++){',`      BEAM.shaft((x,y,u)=>{
        if(x<2||x>=W-2)return;const g=abs(u),i=y*W+x;
        const ribbon=max(0,1-g*.71),v=sin(18*u+q+drift);
        const streak=bell(u,.49+.11*drift,.092)+bell(u,-.78-.07*drift,.054);
        const core=1-smooth(.35,1.43,abs(x+.5-center));
        const pane=ribbon*(.31+.16*v+.22*pulse)+.32*streak*last;
        const gap=reach-y;
        const lag=clamp(g*.93+max(0,-v)*.11)*drawIn;
        const mask=mix(1,smooth(39*lag-2,51*lag+15,gap),drawIn)*smooth(2,13,min(x,W-1-x));
        field[i]=max(field[i],mask*den*(front*.61*ribbon+pane+.35*bell(u,0,.35)+.54*core));
        warm[i]=max(warm[i],mask*den*(1-g/2.8)**2);
      },y,y,()=>half,{axis:center,past:reachX-half});\n`),
    once('    if(min(i,270-i)>135*spread)continue;\n    const tip=bell(min(i,270-i),135*spread,7)*(1-spread);','    const far=round(GLYPH.nearest(a)/PI*135);if(far>135*spread)continue;\n    const tip=bell(far,135*spread,7)*(1-spread);'),
    once('if(sin(a)<cos(spread*PI))continue;','if(GLYPH.nearest(a)>spread*PI)continue;')]},
  {batch:9,effect:'pickups/loot-beam',file:'remake-25/loot-refined',frames:72,at:[0,12,24,48],uses:'빛기둥',form:'맥동하는 기둥',parts:[
    loop('    for(let i=-ceil(haze);i<=ceil(haze);i++){',`    BEAM.shaft((i,y,s)=>{
      const r=abs(i),q=abs(s),x=X+i;
      light(f,x,y,(bump(r,haze)*25+bump(r,w*1.75)*13)*(1+.65*wave)*fade);
      if(q>1.24)return;
      const opacity=q<.7?1-smooth(.86,1,v):fade,reflection=bump(q-.66-.06*flick*Math.sign(i),.12);
      const tone=r<core?(r<core*.66||pulseBand>.5?11:9):q<.38?8:q<.55?6:q<.82?4:3;
      dot(f,x,y,violet[min(11,tone+round(reflection*2.65+pulseBand*.81))],opacity*(1-smooth(.84,1.24,q)));
    },y,y,()=>w,{axis:-.44*flick,past:haze-w+1,mid:0});\n`)]},
  // the tenth batch: what a blade leaves behind. The way it goes, its colours and its moments stay with each drawing.
  {batch:10,effect:'melee/sword-slash',file:'remake-32/crescent',frames:23,at:[2,4,7],uses:'검광 · 베기 잔상 · 칼빛 조각 · 바늘빛',form:'감아 내려 벰 · 넓은 결과 실오라기 · 도는 조각과 뻗는 불티',parts:[
    loop('const swing=(','const swing=(x,y,R,sy,rot,a0,a1)=>BLADE.arc({x,y,R,sy,rot,a0,span:a1-a0,back:PI*.35});\n'),
    loop('const swell=(','const swell=(v,top=.74,tip=.62)=>BLADE.swell(v,[top,tip,.12,1.5]);\n'),
    loop('  for(const [s,wide,born,go,end,lag] of [[HAIR',`  for(const [s,wide,born,go,end,lag] of [[HAIR,4.6,1.4,6.5,17,31],[WIDE,17,.6,4.6,14,7]]){
    const age=t-born;if(age<0||t>=end)continue;
    const hair=s===HAIR,gone=smooth(go,end,t),R=s.R+(hair?1.5:.8)*max(0,t-3)**.8,o={R,span:s.span,head:s.span*BLADE.late(age,1.4),gone,
      thread:(r,u)=>grain((R-r)*(hair?3:6.5)+P.u+lag*9,u*(hair?13:7)+P.v+lag),wide:(v,_,q,g)=>max(.95*g,wide*swell(v,hair?.55:.62,.9)*(1-.5*gone)*(hair?.45+q:1)),
      worn:(d,q,v)=>q<(hair?.2+.4*gone+.35*smooth(.35,0,abs(((v*2.6+P.u)%1+1)%1-.5)-.16)*(v<.8?1:0):.04+.36*d+.42*gone),fade:d=>hair?.8:d>.6?.55:.8,
      top:hair?6.6:5.8,cool:2.4*clamp(age/(end-born)),rough:3.4,root:1.6};
    BLADE.along({...s,R},W,H,1,wide+5,(i,j,r,u,g)=>BLADE.echo(o,r,u,g,(v,k)=>put(i,j,blue(v),k)));
  }\n`),
    loop('  if(t<11)each(CUT,1,27,(i,j,r,u,g)=>{',`  const mine={R:CUT.R,span:CUT.span,head,edge,gone,age:t,thin:t<9?[3.4,3.9,3.6,3,2.5,2,1.6,1.3][t]??1:0,thins:[.8,.7,.12,1.5],wide:v=>24*swell(v)*(1-.45*gone),
    thread:(r,u)=>grain((CUT.R-r)*5.6+P.u,u*8+P.v),white:12.7-.95*max(0,t-3),top:10.4,deep:6.6,rough:4.2,cool:.6*max(0,t-2),lean:.7,shade:2.2};
  if(t<11)BLADE.along(CUT,W,H,1,27,(i,j,r,u,g)=>BLADE.cut(mine,r,u,g,(v,k,edge)=>{put(i,j,blue(v),k);if(edge)white[j*W+i]=1;}));\n`),
    loop('  if(flare)for(const [a,long,fat] of ',`  if(flare)LIGHT.glance((x,y,c,k)=>{put(x,y,c);if(k<.6)white[floor(y)*W+floor(x)]=1;},px,py,P.way,{long:flare,arms:[[0,34,2.3],[PI,20,2.3],[PI/2,15,1.5],[-PI/2,17,1.5]],fill:'cells',
    more:0,thick:flare+.25,wide:(w,k)=>max(.55,LIGHT.THORN(w,k,1.6)),tone:(k,q,h)=>blue(13-4.6*k-(q>h*.6?1.2:0)-(t>3?1.5:0))});\n`),
    loop('  for(const s of P.sparks){','  for(const s of P.sparks)BLADE.spit((x,y,v)=>put(x,y,hot(v)),s,t+.6-s.t0,{x:P.x,y:P.y,low:27});\n'),
    loop('  for(const s of P.chips){','  for(const s of P.chips)BLADE.sliver((x,y,v)=>put(x,y,blue(v)),s,t-s.t0,{rise:.12});\n'),
    loop('  for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){const o=j*W+i;if(!solid[o]&&(','  LIGHT.rim([...white.keys()].filter(o=>white[o]),W,H,p=>!solid[p],p=>{f.color[p]=((t<5?190:140)<<24|BLUE[3]&0xffffff)>>>0;});\n')]},
  // and in the drawings that share only what flies off
  {batch:10,effect:'melee/claw-swipe',file:'remake-33/claw',frames:27,at:[4,7,10],uses:'칼빛 조각',form:'도는 조각과 뻗는 불티',parts:[
    loop('  for(const s of P.sparks){','  for(const s of P.sparks){const e=sin(s.a);BLADE.spit((x,y,v)=>put(x,y,heat(v)),{...s,far:e>0?min(s.far,(OY-5-s.y)/e):s.far},t+.5-s.t0,{rise:2,hot:13.4,cool:6.4,fall:5,under:(_,k,m)=>9.6-5*k-3*m});}\n'),
    loop('  for(const s of P.chips){','  for(const s of P.chips)BLADE.sliver((x,y,v)=>put(x,min(OY-3,y),heat(v)),s,t-s.t0,{off:5,rise:.1,hot:12.4,low:.62,fall:3.6});\n')]},
  {batch:10,effect:'melee/thrust',file:'remake-33/thrust',frames:23,at:[5,7,10],uses:'칼빛 조각',form:'도는 조각과 뻗는 불티',parts:[
    loop('  for(const s of P.sparks){','  for(const s of P.sparks)BLADE.spit((x,y,v)=>put(x,y,hot(v)),s,t+.5-s.t0,{x:TX+10,y:TY+sin(s.a)*6,cool:5.2,upright:false});\n'),
    loop('  for(const s of P.chips){','  for(const s of P.chips)BLADE.sliver((x,y,v)=>put(x,y,gold(v)),s,t-s.t0,{x:TX,y:TY+s.y,off:6,rise:.1,hot:11.4,fall:3.2});\n')]},
  {batch:10,effect:'melee/uppercut',file:'remake-33/upper',frames:26,at:[4,6,9],uses:'칼빛 조각',form:'뻗는 불티',parts:[
    loop('  for(const s of P.sparks){','  for(const s of P.sparks)BLADE.spit((x,y,v)=>put(x,y,fire(v)),s,t+.5-s.t0,{x:SX,y:SY,off:26,flat:.94,rise:0,until:.6,hot:11.6,fall:4,under:(_,k,m)=>8.6-5*k-3*m});\n')]},
  // ---- the eleventh batch: the dust, the stones, the earth and the small fires of four movements. Nothing new is taken out: what the assembly kit has is put back.
  // One of the four had written the brushes out for itself; the other three load the files that the kit draws with, and get them from the kit instead. The ways,
  // the weights, the moments and the colours stay with each drawing.
  {batch:11,effect:'moves/earth-stomp',file:'remake-61/earth-stomp',frames:104,at:[4,16,24,60],uses:'알갱이 연기 · 부스러진 돌 · 흙 알갱이',parts:[
    loop('  const smoke=(','  const kit=KIT.bench(W,H),smoke=(L,ink)=>kit.grainSmoke(L,[0,1].map(tag=>(x,y,l,m)=>ink(x,y,l,m,tag)));\n'),
    loop('  const rock=(',"  const rock=(f,x,y,r,turn,s,T,k=1)=>KITWORK.stone({b:kit,front:f},'stone.chip',{ph:0},s,x,y,r,turn,T,{k});\n"),
    loop('    for(const p of P.grit){',"    EARTH.crumbs({b:{put},front,X:TX,F:OY,keep:()=>true,k:{size:1,spread:1,life:1}},P.grit,h,{high:0,G:.86,bounce:.3,tones:ROCK,wide:p=>p.c>4,gone:()=>fade,way:toss,hot:3,glow:[GLOW[3],GLOW[2]],fade:8,step:2});\n")]},
  // its smoke is not sifted as that of the kit is, and its sparks end a step darker: both are its own
  {batch:11,effect:'moves/meteor-call',file:'remake-65/meteor-call-a2',frames:193,at:[63,68,80,110],uses:'각진 돌 · 흙 알갱이 · 찢긴 불 · 매끈한 불꽃 · 달아오른 균열',parts:[
    once('comet,blaze,flame,chunk,seam,glint}=easel(W,H)','comet,glint}=easel(W,H),kit=KIT.bench(W,H),{seam}=kit,blaze=(L,o)=>kit.blaze(L,{f:front,...o})'),
    once('chunk(front,p.P,X,OY-y-s*.4,',"KITWORK.stone({b:kit,front},'stone.facet',p.P,0,X,OY-y-s*.4,"),once('chunk(front,p.P,X,OY-y-s*.5,',"KITWORK.stone({b:kit,front},'stone.facet',p.P,0,X,OY-y-s*.5,"),
    loop('    if(h>1)for(const p of [...P.grit,...P.dirt]){',"    if(h>1)EARTH.crumbs({b:{put},front,X:TX,F:OY,keep:()=>true,k:{size:1,spread:1,life:1}},[...P.grit,...P.dirt],h,{high:0,G:.86,bounce:.3,tones:STONE,wide:p=>p.wide,hot:6,fade:0});\n"),
    once('flame(front,X,OY-2,p.h*k*(.8+.32*soft(t*.4,p.ph)),w,p.ph+t*.38,.35+.62*k);',"KITWORK.smallFire({b:kit,front,t},'flame.clean',X,OY-2,p.h*k*(.8+.32*soft(t*.4,p.ph)),w,p.ph+t*.38,{heat:.35+.62*k});")]},
  {batch:11,effect:'moves/dash-strike',file:'remake-67/dash-strike-a',frames:69,at:[4,8,12,24],uses:'말리는 연기 · 각진 돌 · 튀는 불티 · 찢어지는 빛',parts:[
    once('{sweep,gash,puffs}=edges(E,W,H);','{sweep}=edges(E,W,H),kit=KIT.bench(W,H),{gash,puffs}=kit;'),
    once('chunk(front,p,HX+dx,',"KITWORK.stone({b:kit,front},'stone.facet',p,0,HX+dx,"),
    once('trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*4.2-v*2.6-p.ink*.8),1,7)],u<.4?p.fat:1);','kit.streak(front,x,y,X,Y,v=>7-u*4.2-v*2.6-p.ink*.8,u<.4?p.fat:1,{top:7});')]},
  {batch:11,effect:'moves/pistol-shots',file:'remake-68/pistol-shots-a2',frames:78,at:[5,9,13,26],uses:'말리는 연기 · 각진 돌 · 튀는 불티 · 찢어지는 빛 · 찢긴 불',parts:[
    once('halo,trail,blaze,chunk}=E;','halo,trail}=E;'),once('{gash,puffs}=edges(E,W,H);','kit=KIT.bench(W,H),{gash,puffs,blaze}=kit;'),
    once('chunk(front,p,x+X,',"KITWORK.stone({b:kit,front},'stone.facet',p,0,x+X,"),
    once('trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*4.4-v*2.4),1,7)]);','kit.streak(front,x,y,X,Y,v=>7-u*4.4-v*2.4,1,{top:7});'),
    once('trail(front,X,Y,Z,V,1,v=>FIRE[clamp(round(7.6-u*5-v*2.4),1,8)],u<.35?2:1);','kit.streak(front,X,Y,Z,V,v=>7.6-u*5-v*2.4,u<.35?2:1);')]},
  // and in the other drawings that load the same files. What is left to them: the smoke that is not sifted, the earth that cools where it lands, and all that has other colours than fire.
  {batch:11,effect:'moves/arrow-shot',file:'remake-68/arrow-shot-a2',frames:57,at:[30,34,38,46],uses:'말리는 연기 · 각진 돌 · 튀는 불티 · 찢어지는 빛',parts:[
    once('{gash,puffs}=edges(E,W,H);','kit=KIT.bench(W,H),{gash,puffs}=kit;'),once('chunk(front,p,x-5+X,',"KITWORK.stone({b:kit,front},'stone.facet',p,0,x-5+X,"),
    once('trail(front,X,Y,Z,V,1,v=>FIRE[clamp(round(7-u*4-v*2),1,7)],u<.35?2:1);','kit.streak(front,X,Y,Z,V,v=>7-u*4-v*2,u<.35?2:1,{top:7});')]},
  {batch:11,effect:'moves/sword-combo',file:'remake-68/sword-combo-a2',frames:90,at:[20,40,60,75],uses:'말리는 연기 · 각진 돌 · 튀는 불티 · 찢어지는 빛 · 매끈한 불꽃 · 달아오른 균열',parts:[
    once('trail,chunk,seam,flame}=E;','trail}=E;'),once('{sweep,gash,puffs}=edges(E,W,H),','{sweep}=edges(E,W,H),kit=KIT.bench(W,H),{gash,puffs,seam}=kit,'),
    once('chunk(p.side>0?front:back,p,',"KITWORK.stone({b:kit,front:p.side>0?front:back},'stone.facet',p,0,"),once('chunk(front,p,FX+p.x+x,',"KITWORK.stone({b:kit,front},'stone.facet',p,0,FX+p.x+x,"),
    once('trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*4-v*2),1,7)],u<.35?2:1);','kit.streak(front,x,y,X,Y,v=>7-u*4-v*2,u<.35?2:1,{top:7});'),
    once('flame(front,FX+p.d,OY+1,p.h*s*(1+.18*sin(a*1.3+p.ph)),p.w*(.5+.5*s),a*1.5+p.ph,.95-.5*u);',"KITWORK.smallFire({b:kit,front,t},'flame.clean',FX+p.d,OY+1,p.h*s*(1+.18*sin(a*1.3+p.ph)),p.w*(.5+.5*s),a*1.5+p.ph,{heat:.95-.5*u});")]},
  {batch:11,effect:'moves/holy-smite',file:'remake-65/holy-smite-a2',frames:84,at:[30,36,44,56],uses:'각진 돌 · 달아오른 균열',parts:[
    once('curls,chunk,seam,glint:star}=easel(W,H);','curls,glint:star}=easel(W,H),kit=KIT.bench(W,H),{seam}=kit;'),once('chunk(front,p.P,X,OY-y-q*.4,',"KITWORK.stone({b:kit,front},'stone.facet',p.P,0,X,OY-y-q*.4,")]},
  {batch:11,effect:'moves/lightning-call',file:'remake-64/lightning-call-a',frames:90,at:[22,28,36,48],uses:'각진 돌 · 달아오른 균열',parts:[
    once('bolt,chunk,seam,glint:star}=easel(W,H);','bolt,glint:star}=easel(W,H),kit=KIT.bench(W,H),{seam}=kit;'),once('chunk(front,p.P,X,OY-y-s*.4,',"KITWORK.stone({b:kit,front},'stone.facet',p.P,0,X,OY-y-s*.4,")]},
  {batch:11,effect:'arcane/arcane-missiles',file:'remake-69/arcane-missiles-a2',frames:53,at:[20,30,40,48],uses:'각진 돌',parts:[
    once('halo,trail,chunk}=E,','halo,trail}=E,kit=KIT.bench(W,H),'),once('chunk(front,k.P,',"KITWORK.stone({b:kit,front},'stone.facet',k.P,0,"),once('chunk(back,p.P,',"KITWORK.stone({b:kit,front:back},'stone.facet',p.P,0,")]},
  // ---- the twelfth batch: what flies off a blow. The sparks of four drawings are one piece; their stars, and that of the parry, are the needle told by the middles of its cells, and
  // the dark line round all of them is that of the lights. The way in and the way out, the floor and the wall, how long a spark lasts and when the blow falls stay with each drawing.
  {batch:12,also:17,effect:'impacts/hit-spark',file:'remake-28/spark',frames:15,at:[1,2,4,8],uses:'타격 불티 · 바늘빛 · 번지는 온기',form:'휘어 튀는 불티 · 허공에 번짐',parts:[
    once('if(warm)for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){\n    const x=i+.5-gx,y=j+.5-gy,d=hypot((x*cos(way)+y*sin(way))/rx,(y*cos(way)-x*sin(way))/ry);if(d>=1)continue;\n    const k=(1-d*d)**2*smooth(','if(warm)KNOCK.warmth((i,j,q)=>{\n    const k=q*smooth('),
    once('f.light[j*W+i]=round(52*k*warm*2.4)|round(17*k*warm*2.4)<<8;\n  }','f.light[j*W+i]=round(52*k*warm*2.4)|round(17*k*warm*2.4)<<8;\n  },gx,gy,rx,ry,[2,2,W-3,H-3],way);'),
    loop('  const blade=(',"  const blade=(a,L,w,from,hot,cool)=>LIGHT.needle((x,y,v)=>{if(x<2||y<2||x>=W-2||y>=H-2)return;const o=y*W+x;if(v>heat[o])heat[o]=v;},X,Y,a,from,L,{middle:w+2,wide:(k,u)=>max(.5,LIGHT.THORN(w,k)*smooth(from-1,from+w*3*(from>0?1:0)+.1,u)),tone:(k,q,h)=>{const r=q/h;return hot-cool*k**1.4-3.4*smooth(.86,1,k)-(from>0?3*smooth(from+w*4,from,k*L):0)-(h>1?2.6*r*r:0);}});\n"),
    loop('    for(let i=0;i<=steps;i++){',"    KNOCK.spark(put,u=>at(s,age-long*(1-u)*(1-.35*smooth(.7,1,k))),steps,{hot,fall:4.4,bow:1.2,tone:fire,dark:v=>FIRE[v>7?3:1],deep:k>.75?.3:.5,thin:v=>v<3?.8:1,unseen:u=>k>.85&&u<.4,more:(x,y,v,u)=>{if(s.fat&&k<.45&&u>.5)put(x,y+1,fire(v-2.4));}});\n"),
    darkLine('fire(max(2,v))','near>4','FIRE[near>8.6?4:near>6?3:2],t<2?.95:.75','\n    ')]},
  {batch:12,also:17,effect:'impacts/ricochet',file:'remake-29/ricochet',frames:33,at:[2,4,7,12],uses:'타격 불티 · 바늘빛 · 번지는 온기',form:'휘어 튀는 불티 · 허공에 번짐 · 바닥에 깔림',parts:[
    exact(WARM,"  const warm=(x,y,rx,ry,k)=>KNOCK.warmth((i,j,w)=>{const q=w*k*smooth(0,12,min(i,W-1-i,j,H-1-j));put(i,j,FIRE[6],q);const o=j*W+i,l=f.light[o];f.light[o]=min(255,(l&255)+round(80*q))|min(255,(l>>>8&255)+round(27*q))<<8;},x,y,rx,ry,[2,2,W-3,H-3]);\n"),
    once('for(let j=floor(-L-3);j<=3;j++)for(let i=floor(-L-3);i<=L+3;i++){const e=(i+.5)*c+(j+.5)*d;if(e<0||e>L)continue;const k=e/L,h=max(.5,w*(1-k)**1.4*min(1,.6+e/12)),q=abs((j+.5)*c-(i+.5)*d)/h;if(q<=1)hot(X+i,Y+j,v0-cool*k**1.3-(h>1?2.4*q*q:0));}',
      'LIGHT.needle((x,y,v)=>{if(y<=Y+3)hot(x,y,v);},X,Y,s.a,0,L,{middle:w+2,wide:(k,e)=>max(.5,LIGHT.THORN(w,k,1.4)*min(1,.6+e/12)),tone:(k,q,h)=>{const r=q/h;return v0-cool*k**1.3-(h>1?2.4*r*r:0);}});'),
    once('for(let i=0;i<=m;i++){const e=i/m,[x,y]=at(a-1.5*(1-e)),ix=floor(x),iy=floor(y);if(ix===px&&iy===py||y>OY-1||k>.8&&e<.4)continue;px=ix;py=iy;put(ix,iy+1,FIRE[1],.5);put(ix,iy,fire(v-4.6*(1-e)));}',
      'KNOCK.spark(put,e=>at(a-1.5*(1-e)),m,{hot:v,tone:fire,dark:()=>FIRE[1],passed:(y,e)=>y>OY-1||k>.8&&e<.4});'),
    darkLine('fire(max(1.6,v))','near>4.6','FIRE[near>8.6?4:near>6?3:2],.9')]},
  {batch:12,also:[16,17,21],effect:'impacts/bullet-impact',file:'remake-29/wall',frames:42,at:[0,2,4,7],uses:'타격 불티 · 바늘빛 · 깎은 바위 · 번지는 온기 · 깎은 먼지',form:'휘어 튀는 불티 · 맞은 곳에서 떨어져 나옴 · 벽에 번짐',parts:[...heapsOn('r','billow'),
    exact(WARM,"  const warm=(x,y,rx,ry,k)=>KNOCK.warmth((i,j,w)=>{const q=w*k*smooth(0,12,min(i,W-1-i,j,H-1-j));put(i,j,FIRE[6],q);const o=j*W+i,l=f.light[o];f.light[o]=min(255,(l&255)+round(80*q))|min(255,(l>>>8&255)+round(27*q))<<8;},x,y,rx,ry,[2,2,W-3,H-3]);\n"),
    loop('const drop=(s,t)=>{',`const drop=(s,t)=>{
  const low=OY-s.size*.55,y0=OY-HIGH+s.y,f=STONEWORK.thrown(t,{up:-s.vy,fall:FALL,high:low-y0,back:.3,on:.45,skid:.9,ease:2});
  return {x:OX-3+s.vx*f.way,y:low-f.rise,turn:f.air?s.spin*(f.land+.7*f.hop+1.4*(1-exp(-f.rest/2))):s.spin*t,land:f.land};
};\n`),exact('r.chunk(s.shape,','STONEWORK.hewn(r,s.shape,'),
    once('for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const e=(i+.5)*c+(j+.5)*d;if(e<0||e>L)continue;const k=e/L,h=max(.5,w*(1-k)**1.4*min(1,.6+e/12)),q=abs((j+.5)*c-(i+.5)*d)/h;if(q<=1)hot(X-1+i,Y+j,v0-cool*k**1.3-(h>1?2.4*q*q:0));}',
      'LIGHT.needle(hot,X-1,Y,s.a,0,L,{middle:w+2,wide:(k,e)=>max(.5,LIGHT.THORN(w,k,1.4)*min(1,.6+e/12)),tone:(k,q,h)=>{const r=q/h;return v0-cool*k**1.3-(h>1?2.4*r*r:0);}});'),
    once('for(let i=0;i<=34;i++){const e=i/34,[x,y]=at(a-1.4*(1-e)),ix=floor(x),iy=floor(y);if(ix===px&&iy===py||y>OY-3)continue;px=ix;py=iy;put(ix,iy+1,FIRE[1],.5);put(ix,iy,fire(v-4.6*(1-e)));}',
      'KNOCK.spark(put,e=>at(a-1.4*(1-e)),34,{hot:v,tone:fire,dark:()=>FIRE[1],passed:y=>y>OY-3});'),
    darkLine('fire(max(1.6,v))','near>4.6','FIRE[near>8.6?4:near>6?3:2],.9')]},
  {batch:12,also:16,effect:'impacts/crit-hit',file:'remake-28/crit',frames:27,at:[2,4,7,12],uses:'타격 불티 · 바늘빛 · 별빛 · 깎은 바위',form:'휘어 튀는 불티 · 한 번 튀고 눕는 길만',parts:[
    loop('  const blade=(',"  const blade=(buf,w0,h0,cx,cy,a,from,L,w,hot,cool,rough=0,salt=0)=>LIGHT.needle((x,y,z)=>{if(x<2||y<2||x>=w0-2||y>=h0-2)return;const o=y*w0+x;if(z>buf[o])buf[o]=z;},cx,cy,a,from,L,{middle:w+2,wide:(k,u,v)=>max(.5,LIGHT.THORN(w,k,1.25)*(from>0?smooth(from-1,from+w*4,u):min(1,.6+u/(w*3)))*(1+rough*(grain(u*2.6+salt*37,(v>0?90:20)+salt*11)-.55))),tone:(k,q,h)=>{const r=q/h;return hot-cool*k**1.3-3*smooth(.88,1,k)-(h>1?2.8*r*r:0);}});\n"),
    once('for(let i=0;i<=m;i++){const e=i/m,[a,b]=at(age-1.35*(1-e)),ix=floor(a),iy=floor(b);if(iy>OY-4||ix===px&&iy===py)continue;px=ix;py=iy;put(ix,iy+1,FIRE[2],.5);put(ix,iy,fire(hot-5*(1-e)));}',
      'KNOCK.spark(put,e=>at(age-1.35*(1-e)),m,{hot,fall:5,tone:fire,dark:()=>FIRE[2],passed:y=>floor(y)>OY-4});'),
    once('for(let i=0;i<=L;i++)for(const [x,y] of [[i,0],[-i,0],[0,i],[0,-i]])put(X+g.x+x,Y+g.y+y,fire(12-i*1.5));','LIGHT.square((_,...a)=>put(...a),0,X+g.x,Y+g.y,floor(L),1,d=>fire(12-d*1.5),0);'),
    // its shards fall through the air, which slows them, and come back once like the blocks of the wall. Only that is the way of the stones: a shard is painted as steel here
    loop('const drop=(s,t)=>{',`const drop=(s,t)=>{
  const low=OY-s.size*.34,y0=OY-HIGH,X=k=>OX+s.vx*(1-exp(-.022*k))/.022,f=STONEWORK.thrown(t,{up:-s.vy,fall:FALL,high:low-y0,back:.32,on:.5,skid:1,ease:2});
  return f.air?{x:X(f.land)+s.vx*(f.way-f.land),y:low-f.rise,turn:s.spin*(f.land+f.hop*.6),land:f.land,rest:f.rest}:{x:X(t),y:low-f.rise,turn:s.spin*t,land:f.land};
};\n`),
    darkLine('fire(max(2,v))','near>4.4','FIRE[near>10?4:near>7?3:1],t<4?.95:.8')]},
  // its slivers go straight on and are not those above
  {batch:12,effect:'impacts/parry',file:'remake-29/parry',frames:30,at:[0,1,2],uses:'바늘빛',parts:[
    loop('      for(let j=floor(-L-3);j<=L+3;j++)for(let i=floor(-L-3);i<=L+3;i++){','      LIGHT.needle(hot,X,Y,s.a,0,L,{middle:w+2,wide:k=>max(.5,LIGHT.THORN(w,k,1.7)),tone:(k,q,h)=>{const r=q/h;return v0-cool*k**1.3-(h>1?2*r*r:0);}});\n'),
    darkLine('gold(max(2,v)),v<3?.8:1','near>3.6','GOLD[near>9?3:near>6?2:1],t<3?.95:.8')]},
  // ---- the fifteenth batch: fires on a foot. How the tongues of the bowl, of the logs and of the wrap stand, bend and part stays with each; how they grow together and how the grain tears them is one sum
  {batch:15,effect:'fire/brazier',file:'remake-11/brazier',frames:90,at:[0,30,60],uses:'장작불',form:'속불 없음',parts:[
    exact("const at=y*W+x,a=half-abs(x+.5-c),b=DEEP[at],h=max(0,4-abs(a-b))/4;\n        DEEP[at]=max(a,b)+h*h;","const at=y*W+x;DEEP[at]=FIREWORK.merge(half-abs(x+.5-c),DEEP[at],4);"),
    exact("h=grain(x*10.5+S.v,r*4.2-up*6),tear=smooth(.38,1.25,q);\n    const d=DEEP[at]+(g-.5)*(3.4+5*q)+(h-.5)*2.2-tear*5.4*grain(x*7+S.v,r*1.7-up*3);\n    if(d<=0)continue;",
      "h=grain(x*10.5+S.v,r*4.2-up*6),made=FIREWORK.rooted(DEEP[at],q,g,h,grain(x*7+S.v,r*1.7-up*3),{rough:[3.4,5],fine:2.2,tear:[.38,1.25,5.4],hot:[1.05,.34],swell:2.6,fleck:[1.7,.4],cool:2.1},r<9?(9-r)*.24:0);\n    if(!made)continue;"),
    exact("const heat=d*(1.05-.34*q)+(g-.5)*2.6+(h-.45)*1.7*(1-.4*q)-2.1*q+(r<9?-(9-r)*.24:0);\n    let k=heat<-.6?2:heat<.9?3:heat<2.7?4:heat<5?5:6;","const heat=made[1];\n    let k=FIREWORK.glowing(heat,[-.6,.9,2.7,5],2);")]},
  {batch:15,effect:'fire/campfire',file:'remake-14/campfire-refined',frames:90,at:[0,30,60],uses:'장작불',form:'속불 있음',parts:[
    exact("const i=y*W+x,a=half-abs(x+.5-c),b=to[i],h=max(0,3.4-abs(a-b))/3.4;to[i]=max(a,b)+h*h*.85;","const i=y*W+x;to[i]=FIREWORK.merge(half-abs(x+.5-c),to[i],3.4,.85);"),
    exact("h=grain(X*9.6+S.v,r*3.9-up*4),tear=smooth(.42,1.4,q);\n      const d=DEEP[i]+(g-.5)*(2.8+5.4*q)+(h-.5)*2-tear*3.9*grain(X*6.4+S.v,r*1.6+lap-up*2);if(d<=0)continue;\n      const heat=d*(1.12-.36*q)+(g-.5)*2.8+(h-.45)*1.8-1.3*q-cool,e=",
      "h=grain(X*9.6+S.v,r*3.9-up*4),made=FIREWORK.rooted(DEEP[i],q,g,h,grain(X*6.4+S.v,r*1.6+lap-up*2),{rough:[2.8,5.4],fine:2,tear:[.42,1.4,3.9],hot:[1.12,.36],swell:2.8,fleck:[1.8,0],cool:1.3},cool);if(!made)continue;\n      const heat=made[1],e="),
    exact("let k=heat<-.7?1:heat<.5?2:heat<1.7?3:heat<3.3?4:heat<5.4?5:6;","let k=FIREWORK.glowing(heat,[-.7,.5,1.7,3.3,5.4]);")]},
  {batch:15,effect:'fire/torch',file:'remake-17/torch',frames:60,at:[0,20,40],uses:'장작불',form:'속불 있음',parts:[
    exact("const i=y*W+x,a=half-abs(x+.5-c),b=to[i],h=max(0,3-abs(a-b))/3;to[i]=max(a,b)+h*h*.7;","const i=y*W+x;to[i]=FIREWORK.merge(half-abs(x+.5-c),to[i],3,.7);"),
    exact("k=grain(X*10+S.v,h*3.6-up*4),tear=smooth(.45,1.25,q);\n      const d=DEEP[i]+(g-.5)*(1.9+4.2*q)+(k-.5)*1.5-tear*2.6*grain(X*7+S.v,h*1.9-up*2);if(d<=0)continue;\n      const heat=d*(1.16-.3*q)+(g-.5)*2+(k-.45)*1.3-1.2*q-cool,e=",
      "k=grain(X*10+S.v,h*3.6-up*4),made=FIREWORK.rooted(DEEP[i],q,g,k,grain(X*7+S.v,h*1.9-up*2),{rough:[1.9,4.2],fine:1.5,tear:[.45,1.25,2.6],hot:[1.16,.3],swell:2,fleck:[1.3,0],cool:1.2},cool);if(!made)continue;\n      const heat=made[1],e="),
    exact("let s=heat<-.5?1:heat<.6?2:heat<1.7?3:heat<3.2?4:heat<5?5:6;","let s=FIREWORK.glowing(heat,[-.5,.6,1.7,3.2,5]);")]},
  // ---- the sixteenth batch: stones. Three that are cut on the bench of relief and thrown the same way; where they come from, what they stir up and what tints them stays with each
  {batch:16,also:[2,21],effect:'impacts/ground-slam',file:'remake-2/slam',frames:96,at:[3,12,24,48],uses:'깎은 바위 · 바늘빛 · 깎은 먼지',form:'솟구쳤다 떨어져 누움 · 구르는 먼지의 느려짐',parts:[
    ...heapsOn('f','billow'),...pushed(['go=1-exp(-t/p.slow),size=p.size*(.42+.72*(1-exp(-t/9)))','go=SETTLED.run(1/p.slow,1/p.slow,t),size=p.size*(.42+SETTLED.run(.72/9,1/9,t))']),
    loop('const thrown=(t,up,out)=>{',`const thrown=(t,up,out)=>{const f=STONEWORK.thrown(t,{up,fall:G,back:.27,on:.45,skid:1.4,ease:3});return [f.rise,out*f.way,f.air?1+.12*f.hop/f.air:t/f.land,f.land];};\n`),
    exact('f.chunk(p.shape,[r*ca,','STONEWORK.hewn(f,p.shape,[r*ca,'),exact('f.chunk(p.shape,[X,','STONEWORK.hewn(f,p.shape,[X,'),
    exact(`spike=(a,long,wide,c)=>{
      const dx=cos(a),dy=-sin(a),R=long*big;
      for(let q=0;q<R;q+=.5){const k=q/R,b=wide*thin*(1-k)**1.15;for(let s=-b;s<=b;s+=.5)dot(out,OX+dx*q-dy*s,min(OY+4,OY-2+dy*q+dx*s),c);}
    };`,"spike=(a,long,wide,c)=>LIGHT.needle((x,y,c)=>{if(c)dot(out,x,min(OY+4,y),c);},OX,OY-2,-a,0,long*big,{fill:'turned',step:.5,wide:k=>LIGHT.THORN(wide*thin,k,1.15),tone:(k,z,r)=>z>r?0:c});")]},
  {batch:16,effect:'impacts/blunt-hit',file:'remake-39/blunt-refined',frames:27,at:[3,8,13,18],uses:'깎은 바위',form:'맞은 곳에서 떨어져 나옴',parts:[
    loop('const drop=(c,t)=>{',`const drop=(c,t)=>{
  const low=OY-c.size*.62,y0=OY-HIGH+c.y,f=STONEWORK.thrown(t,{up:-c.vy,fall:FALL,high:low-y0,back:.27,on:0,skid:.42*3.2,ease:3.2});
  return {x:OX+c.x+c.vx*f.way,y:low-f.rise,turn:f.air?c.spin*f.land+c.spin*.55*f.hop*(1-.3*f.hop/f.air):c.spin*t,land:f.land};
};\n`),exact('r.chunk(c.shape,','STONEWORK.hewn(r,c.shape,')]},
  {batch:16,effect:'nature/vine-whip',file:'remake-9/vine',frames:60,at:[14,24,34,44],uses:'깎은 바위',form:'붓만',parts:[exact('R.chunk(m.shape,','STONEWORK.hewn(R,m.shape,'),exact('R.chunk(c.shape,','STONEWORK.hewn(R,c.shape,')]},
  {batch:16,also:9,effect:'scifi/tractor-beam',file:'remake-11/tractor',frames:90,at:[0,30,60],uses:'깎은 바위 · 빛기둥 · 오르는 고리',form:'붓만 · 속이 비치는 기둥 · 휘장 고리',parts:[
    exact('mesh.chunk(rock.shape,','STONEWORK.hewn(mesh,rock.shape,'),
    loop('    for(let x=-ceil(r)-1;x<=r+1;x++){',`    BEAM.shaft((x,_,u)=>{
      const z=abs(u),edge=r-abs(x);
      const band=sin(18*u+phase+1.3*sin(t*2+v*3)+3*v);
      const flow=cos(31*v+6*t+.53*band);
      const shaft=cos(36*u+phase+sin(t+u*4)*1.6+5*v);
      if(edge<0){if(edge>-1.4)px(f,x,j,sea[2],.86);return;}
      if(edge<1.6){px(f,x,j,sea[v<.16||flow>.7?7:5],.88);return;}
      const depth=(1-z*z)*(1-v);
      let a=.1+.15*z**4+.31*depth*depth;
      if(shaft>.9)a+=.12*(.6+.4*flow);
      if(band>.66)a+=.13;
      if(flow>.9)a+=.06;
      px(f,x,j,sea[shaft>.96?5:band>.64?4:3],clamp(a));
      const focus=(1-smooth(.015,.34+.09*band,v))*(1-z*.7);
      if(focus>0)px(f,x,j,sea[6],focus*.84);
    },j,j,()=>r,{past:1,mid:0});\n`),
    loop('  for(let j=0;j<5;j++){\n    const u=age(n,j*18)/33;','  for(const {k:u} of BEAM.climbing(n,5,18,33,T))rings.push([mix(G,lens+4,u*u),66-53*u*u,smooth(0,.09,u)*(1-smooth(.87,1,u))]);\n')]},
  // ---- the seventeenth batch: the lights that were left. Six of them are laid together from layers. Of the others the small lights are what is here already; the plus of the healing, the swarm
  // of the missile, the beetles of the meadow, the heads of the meteors and the fluff over the toadstool stay with their drawings
  {batch:17,also:9,effect:'holy/heal-aoe',file:'remake-19/heal',frames:87,at:[20,34,44,56],uses:'빛기둥',form:'붓만',parts:[
    exact('for(let i=-ceil(r);i<=r;i++){\n        const q=abs(i)/(r+.1);\n        dot(f,X+i,j,C[q<.28?9:q<.56?6:q<.85?4:1],power);\n      }',
      'BEAM.shaft((x,y,s)=>{const q=abs(s);if(x>=X-ceil(r)&&x<=X+r)dot(f,x,y,C[q<.28?9:q<.56?6:q<.85?4:1],power);},j,j,()=>r+.1,{axis:X,mid:0,past:1});')]},
  {batch:17,effect:'projectiles/magic-missile',file:'remake-31/missile',frames:57,at:[25,27,29,33],uses:'바늘빛 · 꼬리 끄는 빛',form:'뿌리를 굵게',parts:[
    exact('const c=Math.cos(a),z=Math.sin(a);\n        for(let d=0;d<l;d+=.5){const u=d/l,w=fat*(1-u)**1.4;for(let v=-w;v<=w;v+=.5){const m=Math.abs(v)/(w+.4);ink(TX+c*d-z*v,HY+z*d+c*v,7.3-u*2.8-m*1.7);}}',
      "LIGHT.needle((x,y,v)=>ink(x,y,v),TX,HY,a,0,l-1e-9,{fill:'turned',step:.5,past:0,wide:k=>LIGHT.THORN(fat,k,1.4),tone:(k,v,w)=>7.3-k*2.8-Math.abs(v)/(w+.4)*1.7});"),
    once('line(f,TX+c*back,HY+z*back,TX+c*d,HY+z*d,u=>[VIOLET[clamp(Math.round(3.6+u*3-k*2.4),2,7)],1]);','LIGHT.trail((_,x,y,c)=>dot(f,x,y,c),0,TX+c*back,HY+z*back,TX+c*d,HY+z*d,0,u=>VIOLET[clamp(Math.round(3.6+u*3-k*2.4),2,7)],1,{thin:0,square:true});')]},
  {batch:17,effect:'weather/fireflies',file:'remake-42/fireflies',frames:360,at:[30,120,210,300],uses:'별빛 · 꼬리 끄는 빛',form:'네모 별',parts:[
    once('put(x,y,GLOW[g>.55?4:3],g*1.5);if(g>.3)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])put(x+i,y+j,GLOW[2],g*.8);','LIGHT.square((_,...a)=>put(...a),0,x,y,g>.3?1:0,g*1.5,d=>GLOW[d?2:g>.55?4:3],14/15);'),
    once('m=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<m;i++){const u=mix(x,X,i/m),v=mix(y,Y,i/m);put(u,v,GLOW[k>.6?3:2],g*k*k*.62);if(a.s.depth===2&&k>.45)put(u,v+1,GLOW[1],g*k*k*.6);}',
      'c=GLOW[k>.6?3:2];LIGHT.trail((_,u,v,c)=>{if(!c)return;put(u,v,c,g*k*k*.62);if(a.s.depth===2&&k>.45)put(u,v+1,GLOW[1],g*k*k*.6);},0,x,y,X,Y,0,v=>v<1?c:0,1,{thin:0,square:true});')]},
  {batch:17,effect:'weather/shooting-stars',file:'remake-45/stars',frames:300,at:[40,110,180,250],uses:'별빛 · 꼬리 끄는 빛',form:'네모 별',parts:[
    once('for(let k=1;k<=arm;k++)for(const d of [k,-k,k*W,-k*W]){over(f.color,o+d,SKY[k===1?3:2],(1-k/(arm+1))*(.4+.45*tw));add(o+d,5,5,14);}',
      'LIGHT.square((_,x,y,c,a)=>{if(!c)return;over(f.color,y*W+x,c,a);add(y*W+x,5,5,14);},0,s.x,s.y,arm,.4+.45*tw,d=>d&&SKY[d===1?3:2],1);'),
    once('for(let k=0;k<=z;k++){const w=k/z,c=fire(s.hot-6.6*old-1.6*(1-w)),X=ax+(x-ax)*w,Y=ay+(y-ay)*w;put(X,Y,c,(1-old**3)*(.35+.65*w));if(s.fat&&old<.6)put(X,Y+1,c,.7*w);}',
      'LIGHT.trail((_,X,Y,[c,w],k)=>{put(X,Y,c,k);if(s.fat&&old<.6)put(X,Y+1,c,.7*w);},0,ax,ay,x,y,0,w=>[fire(s.hot-6.6*old-1.6*(1-w)),w],1-old**3,{thin:w=>.35+.65*w,square:true,more:1});')]},
  {batch:17,effect:'nature/spore-burst',file:'remake-4/spore-refined',frames:96,at:[8,20,30,60],uses:'별빛 · 꼬리 끄는 빛',form:'네모 별',parts:[],swap:{file:'remake-4/spore',parts:[
    once('for(let i=-floor(l);i<=l;i++){dot(out,x+i,y,K[abs(i)<1?7:6]);dot(out,x,y+i,K[abs(i)<1?7:6]);}','LIGHT.square(dot,out,x,y,floor(l),1,d=>K[d<1?7:6],0);'),
    once('line(out,X,Y,x,y,k=>[K[k<.5?p.c-2:p.c],1]);','LIGHT.trail(dot,out,X,Y,x,y,0,k=>K[k<.5?p.c-2:p.c],1,{thin:0,square:true});'),
    once('line(out,X,Y,x,y,k=>[K[max(3,(k<.5?p.tone-2:p.tone))],1]);','LIGHT.trail(dot,out,X,Y,x,y,0,k=>K[max(3,(k<.5?p.tone-2:p.tone))],1,{thin:0,square:true});'),
    once('line(out,X,Y,x,y-1,()=>[K[max(3,c-2)],1]);','LIGHT.trail(dot,out,X,Y,x,y-1,0,()=>K[max(3,c-2)],1,{thin:0,square:true});')]}},
  // ---- the eighteenth batch: the water that was left. The bubbles of the sea climb as those of the library do. Those that stand upright are its film and those that lean its drop, not
  // narrowed behind; what is hollow below stays with them, and so do the heap of stones, the light in the water and the film that tears at the surface
  {batch:18,effect:'water/bubbles',file:'remake-27/bubbles',frames:120,at:[10,40,70,100],uses:'물방울 · 맑은 거품',form:'네 칸 방울 · 붓만 · 움직임',parts:[
    once('v=(60+9*r0+r(-8,8))/30,wf=r(3,6)/30,ph0=r(0,TAU),drift=r(-8,8),lag=2+r0*.9,grow=3+r0*1.5;','v=(60+9*r0+r(-8,8))/30,wf=r(3,6)/30,ph0=r(0,TAU),drift=r(-8,8),lag=2+r0*.9,grow=3+r0*1.5,way={v,lag,w:wf,ph:ph0,swing:0};'),
    once('const swing=r0<2?.5:(1.2+r0*1.5)*(1-.25*smooth(4,5.2,r0));','const swing=way.swing=r0<2?.5:(1.2+r0*1.5)*(1-.25*smooth(4,5.2,r0));'),
    once('r:max(.6,r0*sqrt(k)),lean:0,k:0}','r:max(.6,FLOW.swollen(r0,k)),lean:0,k:0}'),
    once('const y=-7-r0*.6-v*(age-lag*(1-exp(-age/lag))),k=clamp(y/TOP),a=age*wf*1.25+ph0;','const y=-7-r0*.6-FLOW.risen(way,age),k=clamp(y/TOP),a=FLOW.turned(way,age);'),
    once('x:MOUTHS[i%3]+drift*k*1.4+(sin(a)-sin(ph0))*swing*smooth(0,.25,k),y,r:r0*(1+.45*k),','x:MOUTHS[i%3]+drift*k*1.4+FLOW.swung(way,a,k),y,r:FLOW.grown(r0,k),'),
    once('dot(f,x,y,sea(14-dim*3));dot(f,x+1,y,sea(11-dim*3));dot(f,x,y+1,sea(10-dim*3));dot(f,x+1,y+1,sea(6));','FLOW.pip((X,Y,n)=>dot(f,X,Y,sea(n<3?[14,11,10][n]-dim*3:6)),x,y);'),
    loop('  for(let j=floor(y-R);j<=y+R;j++)for(let i=floor(x-R);i<=x+R;i++){\n    if(i<1||',`  const lay=(i,j,u,v,d)=>{
    if(i<1||j<1||i>=W-1||j>=H-1||d>1)return;const e=(1-d)*min(rx,ry),l=(-u*.62-v*.78)/max(.05,d),o=j*W+i;
    if(e<1)over(f.color,o,sea((l>.4?13:l>0?11:l>-.45?8:5)+lit*1.5-dim*3),dim?.8:1);else if(e<2&&r>4)over(f.color,o,sea(l>.2?9:3),.5);
    else if(d>.45&&l<-.55&&r>3)over(f.color,o,sea(11+lit*2),.42+.3*lit);else over(f.color,o,sea(9+lit*4),.1+.05*v+.24*lit);
  };
  if(!cap&&!lean)FLOW.film((X,Y,d,u,v)=>lay(floor(X),floor(Y),u,v,d),x,y,rx,{exact:true,squash:rx/ry});
  else if(!cap)FLOW.tear((X,Y,d,px,py)=>lay(floor(X),floor(Y),(px*c+py*s)/rx,(py*c-px*s)/ry,sqrt(d)),x,y,rx,ry,c,s,{taper:0});
  else for(let j=floor(y-R);j<=y+R;j++)for(let i=floor(x-R);i<=x+R;i++){
    const px=i+.5-x,py=j+.5-y,u=(px*c+py*s)/rx,w=py*c-px*s,v=w/(w>0?ry*(1-.42*cap*(1-.5*min(1,abs(u)))):ry);lay(i,j,u,v,hypot(u,v));
  }\n`)]},
  // ---- the twenty-first batch: up to its sixty-second picture this one is a drawing of its own, and both have the heaps
  {batch:21,effect:'shadow/dark-explosion',file:'remake-3/dark-dissolve',frames:114,at:[10,24,46,58,70,88],uses:'깎은 먼지',form:'붓만 · 구르는 먼지의 느려짐',parts:[...heapsOn('f','billow','scroll'),...pushed(...PLUMES,['go=1-exp(-s/9)','go=SETTLED.run(1/9,1/9,s)'])],
    swap:{file:'remake-3/dark-refined',parts:[...heapsOn('f','billow','scroll'),...pushed(...PLUMES,['const go=1-exp(-t/9);','const go=SETTLED.run(1/9,1/9,t);'])]}},
  // and the ones that are laid together from layers
  ...layered,
  // the twenty-fourth batch: the small fire that comes off a spirit, and how the air stops it
  {batch:24,effect:'critters/flying-skull',file:'remake-22/flying-skull',frames:72,at:[4,20,40,60],uses:'식는 불방울',form:'뜯긴 덩이',parts:[
    loop('function puff(f,x,y,r,k,u,down=0){','function puff(f,x,y,r,k,u,down=0){FIREWORK.shred((i,j,heat,a)=>{if(i>=2&&j>=2&&i<=W-3&&j<=H-3)dot(f,i,j,pick(FIRE,heat),a);},x,y,r,k,u,FIREWORK.SHREDS.skull,down>0);}\n'),
    ...pushed(['go=(1-exp(-age*.107))/.107','go=SETTLED.run(1,.107,age)'],['go=(1-exp(-age*.117))/.117','go=SETTLED.run(1,.117,age)'])]},
  {batch:24,effect:'critters/wisp',file:'remake-22/wisp',frames:96,at:[8,30,54,80],uses:'식는 불방울',form:'뜯긴 덩이',parts:[
    {renamed:['FLOW','STREAMED']},loop('function puff(f,x,y,r,k,u){','function puff(f,x,y,r,k,u){FIREWORK.shred((i,j,heat,a)=>dot(f,i,j,pick(COLD,heat),a),x,y,r,k,u,FIREWORK.SHREDS.wisp);}\n'),
    ...pushed(['go=(1-Math.exp(-age*.09))/.09','go=SETTLED.run(1,.09,age)'])]},
  // the twenty-fifth batch: the drops that jump out of a dark pool and fall back into it
  {batch:25,effect:'shadow/grasping-hands',file:'remake-4/hands-refined',frames:93,at:[14,22,30,56],uses:'그림자 방울',form:'뭉툭한 방울',parts:[
    exact('const x=OX+p.x+p.vx*t*(1-.012*t),y=OY+p.y+p.vy*t+.36*t*t,v=p.vy+.72*t;','const [X,Y,v]=TAR.hurled(p,t,.36),x=OX+X,y=OY+Y;'),
    exact('rod(f,[x,y,p.y*3+12],[x-p.vx*.6,y-clamp(v,-5,5)*.8,p.y*3+12],p.r,.5,1,.12);','TAR.clot(f,x,y,p.y*3+12,TAR.SHAPES.blunt.back(p.vx,v),p.r,TAR.SHAPES.blunt,.12);'),
    exact('rod(f,[x,y,q.Y-OY+40],[x,y-min(6,1+t*.55),q.Y-OY+40],D.in(1.1,1.9)*q.z**.5,.5,1,.2);','TAR.clot(f,x,y,q.Y-OY+40,[0,min(6,1+t*.55)],D.in(1.1,1.9)*q.z**.5,TAR.SHAPES.blunt,.2);')]},
  {batch:25,effect:'shadow/shadow-tendrils',file:'remake-7/tendrils',frames:96,at:[13,20,26,62],uses:'그림자 방울',form:'꼬리가 가는 방울 · 마른 자국',parts:[
    exact('const x=p.x+p.vx*t*(1-.012*t),y=p.y+p.vy*t+.4*t*t,v=p.vy+.8*t;','const [x,y,v]=TAR.hurled(p,t,.4);'),
    exact('bead(f,OX+x,OY+y,p.y*3+14,p.vx,v,p.r);continue;','TAR.clot(f,OX+x,OY+y,p.y*3+14,TAR.SHAPES.tailed.back(p.vx,v),p.r,TAR.SHAPES.tailed,.16);continue;'),
    exact('land=(-p.vy+sqrt(p.vy*p.vy+1.6))/.8,X=p.x+p.vx*land*(1-.012*land),','land=TAR.sunk(p.vy,.4),[X]=TAR.hurled(p,land,.4),'),
    exact('const w=1+p.r*1.5*(1-s*.6);for(let i=-ceil(w);i<=w;i++){dot(out,OX+X+i,OY+p.y+1,C[abs(i)<w*.5?0:1],1-s*.7);if(abs(i)<w*.45)dot(out,OX+X+i,OY+p.y,C[i<0?4:2],1-s);}','TAR.spot((x,y,c,k)=>dot(out,x,y,C[c],k),OX+X,OY+p.y,p.r,s);'),
    exact('bead(f,b[0],b[1]+b[6]+.2*t+.3*t*t,b[2]+4,0,min(5,.6*t),d.r);','TAR.clot(f,b[0],b[1]+b[6]+.2*t+.3*t*t,b[2]+4,TAR.SHAPES.tailed.back(0,min(5,.6*t)),d.r,TAR.SHAPES.tailed,.16);')]}
];

const absolute=(text,file)=>text.replace(/from '(\.\.?\/[^']+)'/g,(_,path)=>"from '"+new URL(path,new URL(file+'.js',tools)).href+"'");
const address=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64'),load=text=>import(address(text));
/** A statement from its first line on: up to the line that closes it, or that one line. */
const blockAt=(text,at)=>{
  const head=text.slice(at,text.indexOf('\n',at)+1);if(!head.trimEnd().endsWith('{'))return head;
  const indent=head.match(/^ */)[0],inside=head.split('(').length>head.split(')').length,close=text.startsWith('const ',at)?'};\n':inside?'});\n':'}\n',end=text.indexOf('\n'+indent+close,at);return text.slice(at,end+indent.length+1+close.length);
};
const read=file=>readFileSync(new URL(file+'.js',tools),'utf8').replace(/\r\n/g,'\n');
/** The text of a drawing with the shared pieces in it, and the same once more with them left out, to see how much of a picture is theirs. */
function exchange(file,parts){
  let own=read(file);const inks=[];
  for(const {from,to,by,ink,renamed,every} of parts){
    // what a drawing does in many places, the same way in each of them
    if(every){if(!own.includes(every[0]))throw Error(file+': nothing says '+every[0]);own=own.replaceAll(every[0],every[1]);continue;}
    // a name of the drawing that the shared pieces go by
    if(renamed){own=own.replace(new RegExp('\\b'+renamed[0]+'\\b','g'),renamed[1]);continue;}
    const at=own.indexOf(from);if(at<0||own.indexOf(from,at+1)>=0)throw Error(file+': '+(at<0?'nothing begins with ':'more than one begins with ')+from);
    // a brush ends where its last line does
    const old=to===true?from:from.startsWith('  const ')?(()=>{const first=own.slice(at,own.indexOf('\n',at)+1);if(!first.trimEnd().endsWith('{'))return first;const end=own.indexOf('\n  };\n',at);return own.slice(at,end+6);})():to?from:blockAt(own,at);
    own=own.slice(0,at)+by+own.slice(at+old.length);if(ink)inks.push(ink);
  }
  const first=inks.length?own.indexOf('const plan='):0;if(first<0)throw Error(file+': no plan');
  own="import * as TAR from '"+new URL('shared-materials/tar.js',tools).href+"';\nimport * as LIGHT from '"+new URL('shared-materials/lights.js',tools).href+"';\nimport * as FLOW from '"+new URL('shared-materials/water.js',tools).href+"';\nimport * as CURRENT from '"+new URL('shared-materials/volt.js',tools).href+"';\nimport * as ICEWORK from '"+new URL('shared-materials/ice.js',tools).href+"';\nimport * as DRIFT from '"+new URL('shared-materials/drift.js',tools).href+"';\nimport * as LOOT from '"+new URL('shared-materials/loot.js',tools).href+"';\nimport * as GLYPH from '"+new URL('shared-materials/glyph.js',tools).href+"';\nimport * as BEAM from '"+new URL('shared-materials/beam.js',tools).href+"';\nimport * as BLADE from '"+new URL('shared-materials/blade.js',tools).href+"';\nimport * as KNOCK from '"+new URL('shared-materials/blow.js',tools).href+"';\nimport * as FIREWORK from '"+new URL('shared-materials/flames.js',tools).href+"';\nimport * as STONEWORK from '"+new URL('shared-materials/rock.js',tools).href+"';\nimport * as BILLOWED from '"+new URL('shared-materials/billow.js',tools).href+"';\nimport * as SETTLED from '"+new URL('shared-materials/dust.js',tools).href+"';\nimport * as EARTH from '"+new URL('shared-materials/earth.js',tools).href+"';\nimport * as KIT from '"+new URL('assembly-kit/kit/bench.js',tools).href+"';\nimport * as KITWORK from '"+new URL('assembly-kit/kit/modules.js',tools).href+"';\n"+own.slice(0,first)+(inks.length?'const '+inks.join(',')+';\n':'')+own.slice(first);
  const silent=(name,brushes)=>text=>text.replace(new RegExp('^import \\* as '+name+' from .*;$','m'),line=>line.replace('* as '+name,'* as GIVEN_'+name)+'\nconst '+name+'={...GIVEN_'+name+',...Object.fromEntries("'+brushes+'".split(" ").map(k=>k.split("=")).map(([k,v])=>[k,()=>v?+v:false]))};');
  const mute=silent('LOOT','disc between caught plump=99 heartDeep=-99')(silent('DRIFT','bent leaf ribbed barbs clot')(silent('ICEWORK','area splinter rime plate hewn sixfold kite')(silent('CURRENT','near stem')(silent('FLOW','drop tear pip dashes swell wall stem net film')(silent('LIGHT','cross star square solid trail mote broad rays rush halves needle glance rim sift rise shed burst flash gather dart fan strike sweep')(own))))));
  // a letter far away, a star without a length and a ring that is not there yet
  const unwritten=mute.replace(/^import \* as GLYPH from .*;$/m,line=>line.replace('* as GLYPH','* as GIVEN_GLYPH')+'\nconst GLYPH={...GIVEN_GLYPH,write:(letter,at,lay)=>{for(const _ of letter)lay(-999,-999,-999,-999);},chord:()=>[0,0],nearest:()=>99,pair:()=>{}};');
  // and no light that stands
  const unlit=unwritten.replace(/^import \* as BEAM from .*;$/m,line=>line.replace('* as BEAM','* as GIVEN_BEAM')+'\nconst BEAM={...GIVEN_BEAM,shaft:()=>{},climbing:()=>[]};');
  // nor anything that a blade left
  const unhurt=unlit.replace(/^import \* as BLADE from .*;$/m,line=>line.replace('* as BLADE','* as GIVEN_BLADE')+'\nconst BLADE={...GIVEN_BLADE,along:()=>{},sliver:()=>{},spit:()=>{},razor:()=>NaN,torn:()=>Infinity};').replace(/^import \* as KNOCK from .*;$/m,'const KNOCK={spark:()=>{},warmth:()=>{}};');
  // nor the brushes of the assembly kit, with which its stones and small fires are drawn too, nor the earth
  const unkitted=unhurt.replace(/^import \* as KIT from .*;$/m,line=>line.replace('* as KIT','* as GIVEN_KIT')+'\nconst KIT={...GIVEN_KIT,bench:(...size)=>({...GIVEN_KIT.bench(...size),...Object.fromEntries("grainSmoke puffs chunk rock streak gash blaze seam flame".split(" ").map(k=>[k,()=>{}]))})};').replace(/^import \* as EARTH from .*;$/m,"const EARTH={crumbs:()=>{}};");
  // nor a fire
  const unlighted=unkitted.replace(/^import \* as FIREWORK from .*;$/m,line=>line.replace('* as FIREWORK','* as GIVEN_FIREWORK')+'\nconst FIREWORK={...GIVEN_FIREWORK,rooted:()=>null,shred:()=>{}};');
  // nor a stone
  const unstoned=unlighted.replace(/^import \* as STONEWORK from .*;$/m,line=>line.replace('* as STONEWORK','* as GIVEN_STONEWORK')+'\nconst STONEWORK={...GIVEN_STONEWORK,hewn:()=>{}};');
  // nor a heap cut out of a depth
  const unclouded=unstoned.replace(/^import \* as BILLOWED from .*;$/m,'const BILLOWED={billow:()=>{},scroll:()=>{}};');
  // nor a drop out of a dark pool
  const untarred=unclouded.replace(/^import \* as TAR from .*;$/m,line=>line.replace('* as TAR','* as GIVEN_TAR')+'\nconst TAR={...GIVEN_TAR,clot:()=>{},spot:()=>{}};');
  return [own,untarred].map(text=>absolute(text,file));
}
export async function open(work){
  if(work.layers)return openLayers(work);
  const {file,parts,swap}=work;let texts=exchange(file,parts);
  // a brush that is in a file of its own: that one is exchanged, and the drawing is given the other
  if(swap){const given=exchange(swap.file,swap.parts).map(address),from=new URL(swap.file+'.js',tools).href;texts=texts.map((text,i)=>{const to=text.replace(from,given[i]);if(to===text)throw Error(file+' does not use '+swap.file);return to;});}
  const [composed,without]=texts;
  return {original:await load(absolute(read(file),file)),composed:await load(composed),without:await load(without)};
}
export function differences(a,b){let cells=0,most=0;for(const plane of ['color','light'])for(let i=0;i<a[plane].length;i++)if(a[plane][i]!==b[plane][i]){cells++;for(const s of [0,8,16,24])most=Math.max(most,Math.abs((a[plane][i]>>>s&255)-(b[plane][i]>>>s&255)));}return {cells,most};}

if(process.argv[1]?.endsWith('recompose.mjs')){
  const quick=process.argv.includes('--quick'),names=process.argv.slice(2).filter(a=>a!=='--quick');let wrong=0;
  for(const work of recomposed.filter(w=>!names.length||names.some(n=>w.effect.includes(n)))){
    const {original,composed,without}=await open(work);let cells=0,most=0,frames=0,theirs=0,t0=0,t1=0;
    for(const seed of quick?[7]:[1,7,42])for(let n=0;n<work.frames;n+=quick?6:1){
      let at=performance.now();const a=original.render(n,seed);t0+=performance.now()-at;at=performance.now();const b=composed.render(n,seed);t1+=performance.now()-at;
      const d=differences(a,b);cells+=d.cells;most=Math.max(most,d.most);frames++;theirs+=differences(a,without.render(n,seed)).cells;
    }
    if(cells||!theirs&&!quick)wrong++;
    console.log(work.effect.padEnd(40),String(frames).padStart(4)+' pictures',(cells?cells+' cells differ, by '+most+' at most':'all cells the same').padEnd(38),String(theirs).padStart(8)+' cells are drawn or lit by the shared pieces',(t0/frames).toFixed(2)+' → '+(t1/frames).toFixed(2)+' ms');
  }
  if(wrong)process.exitCode=1;
}
