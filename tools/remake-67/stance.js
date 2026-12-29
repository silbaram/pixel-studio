// The two figures of the comparisons without any effect: how they stand, how the new one breathes, and how they come back from a blow.
// A page of its own beside the five studies; breath and way back are the same code that the comparisons use.
import {posed,poseAt} from '../../upstream/src/core/act.js';
import {figure} from '../remaining-review/figure.js';
import {BREATH,REST,atReady,breathAt,poseOn} from '../remaining-review/stance.js';
import {studies} from './catalog.js';
import {studies as spells} from '../remake-64/catalog.js';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),{round,min,max}=Math;
const guard={crouch:3,fx:11,fy:-21,bx:9,by:-21,ffx:7,fbx:-7},sword={...guard,fx:12,weapon:'sword',sa:-.85};
const STANDS=[['편한 자세',{},REST],['맨손 대기',guard],['칼 대기',sword],['두 손 칼 대기',{...sword,fx:11,two:true,sa:-1}],['활 대기',{...guard,fx:12,fy:-20,bx:6,by:-17,weapon:'bow',sa:-.4}],['권총 대기',{...guard,fx:10,fy:-17,bx:7,by:-16,weapon:'pistol',sa:.9}]];
// from where each move lets go of its last blow to its end; the place on the floor that the picture shows, and how high it is
const WAYS={'dash-strike':[22,68,-28,200,76],'sword-combo':[56,89,-14,80],'ground-pound':[42,114,-30,64],'arrow-shot':[32,56,-30,64],'pistol-shots':[34,77,-30,64],'fireball-throw':[62,204,-30,64],'ice-lance-throw':[42,130,-30,64],'lightning-call':[42,89,-30,64],'holy-smite':[33,83,-30,64],'meteor-call':[88,192,-34,64]};
const shown=[...studies,...spells].filter(s=>WAYS[s.key]);
// everything is painted on the fine grid of the drawings: the grey figure in blocks of two, the new one in single cells
function paint(c,f,k,[x0,w,h],[x,y]=[0,0]){
  c.width=w*2;c.height=(h+6)*2;const img=new ImageData(c.width,c.height),px=new Uint32Array(img.data.buffer);
  for(let i=0;i<f.n;i++)for(let b=0;b<k*k;b++){const X=(x-x0)*2+f.xs[i]*k+b%k,Y=(y+h)*2+f.ys[i]*k+(b/k|0);if(X>=0&&Y>=0&&X<c.width&&Y<c.height)px[Y*c.width+X]=f.color[i];}
  const pen=c.getContext('2d');pen.putImageData(img,0,0);pen.globalCompositeOperation='destination-over';pen.fillStyle=pale?'#b9c3d4':'#26324a';pen.fillRect(0,h*2,c.width,1);
}
let pale=params.get('bg')==='light',n=0,item,module,clock=0,running=false;
// frames of standing since the page was opened; a frame of the breath always looks the same, whichever breath it is
let stood=0,breathing=false,since=0;
const boxOf=a=>a.weapon==='bow'?[-14,40,46]:a.weapon?[-14,a.weapon==='sword'?56:44,46]:[-14,30,46];
// on a narrow screen a wide picture takes the next smaller whole step, so that all of it is seen
const zoom=c=>{let z=Number($('zoom').value);const room=c.closest('.duo')?.clientWidth;while(room&&z>.5&&c.width*z>room)z/=2;c.style.width=c.width*z+'px';};
const waiting=(a,b)=>{const p=b??atReady(a),breath=breathAt(stood);return figure(breath?{...p,breath}:p);};
const rows=[['기존',a=>posed(a),2],['새 인물',waiting,1]],still=[],alive=[];
$('poses').append(Object.assign(document.createElement('tr'),{innerHTML:'<th></th>'+STANDS.map(([name])=>'<th>'+name+'</th>').join('')}));
for(const [name,draw,k] of rows){
  const tr=document.createElement('tr'),th=document.createElement('th');th.textContent=name;tr.append(th);
  for(const [title,a,b] of STANDS){const td=document.createElement('td'),c=document.createElement('canvas');c.setAttribute('role','img');c.setAttribute('aria-label',name+' · '+title);td.append(c);tr.append(td);(k>1?still:alive).push(()=>{paint(c,draw(a,b),k,boxOf(a));zoom(c);});}
  $('poses').append(tr);
}
// ---- standing: the same pose without breath and with it
const PART=[['쉼',0],['들숨',1],['날숨',BREATH.in],['쉼',BREATH.in+BREATH.out]];
function stand(){
  const [title,a,b]=STANDS[$('stand').value],p=b??atReady(a),f=stood%BREATH.all;
  for(const [id,g] of [['still',figure(p)],['alive',waiting(a,b)]]){paint($(id),g,1,boxOf(a));zoom($(id));$(id).setAttribute('role','img');$(id).setAttribute('aria-label',title+(id==='still'?' 호흡 없음':' 호흡 F'+f));}
  alive.forEach(f=>f());
  $('beat').value=f;$('count').textContent='F'+String(f).padStart(3,'0')+' / '+(BREATH.all-1)+' · '+PART.findLast(([,from])=>f>=from)[0]+' · '+(Math.floor(stood/BREATH.all)+1)+'번째';
}
// every part of the page keeps the address of what stands still on it
function store(){
  const u=new URLSearchParams();
  if(item)u.set('move',item.key),u.set('frame',n);
  if($('stand').value!=='0')u.set('stand',$('stand').value);
  if(!breathing)u.set('breath',stood%BREATH.all);
  if(pale)u.set('bg','light');if($('zoom').value!=='2')u.set('zoom',$('zoom').value);
  history.replaceState(null,'',location.pathname+'?'+u);
}
function breathe(on){
  breathing=on;$('breathe').textContent=on?'Ⅱ 정지':'▶ 재생';
  if(on){since=performance.now();requestAnimationFrame(beat);}
  store();
}
function beat(now){if(!breathing)return;const m=Math.floor((now-since)/(1000/30));if(m>0){since+=m*1000/30;stood+=m;stand();}requestAnimationFrame(beat);}
const move=d=>{if(breathing)breathe(false);stood=max(0,stood+d);stand();store();};
$('beat').max=BREATH.all-1;$('stand').append(...STANDS.map(([name],i)=>new Option(name,i)));
$('stand').onchange=()=>{stand();store();};$('breathe').onclick=()=>breathe(!breathing);$('less').onclick=()=>move(stood%BREATH.all?-1:BREATH.all-1);$('more').onclick=()=>move(1);
$('beat').oninput=()=>{const to=Number($('beat').value);if(breathing)breathe(false);stood+=to-stood%BREATH.all;stand();store();};
// ---- the way back
function frame(){
  const [a,b,x0,w,h=58]=WAYS[item.key],t=n/30,p=poseAt(module.act.poses,t),q=poseOn(module.act.poses,t,item.frames/30),at=[round(p.x??0),round(p.y??0)],box=[x0,w,h];
  paint($('was'),posed(p),2,box,at);paint($('now'),figure(q),1,box,at);
  for(const c of [$('was'),$('now')]){zoom(c);c.setAttribute('role','img');c.setAttribute('aria-label',item.title+' F'+n);}
  $('counter').textContent='F'+n+' / '+a+'~'+b;$('seek').value=n;
  $('full').href=(studies.includes(item)?'':'../remake-64/')+'index.html?effect='+item.key+'&pair='+String(item.latest).repeat(2)+'&actor=1&frame='+n;
  if(!running)store();
}
function all(){document.body.style.setProperty('--ground',pale?'#dee4ee':'#0c1221');document.body.style.setProperty('--label',pale?'#46526a':'#aebbd2');$('bg').setAttribute('aria-pressed',pale);still.forEach(f=>f());stand();if(module)frame();else store();}
async function pick(key,at){item=shown.find(s=>s.key===key)??shown[0];module=await import('../../upstream/src/fx/'+item.source+'.js');const [a,b]=WAYS[item.key];$('move').value=item.key;$('seek').min=a;$('seek').max=b;n=min(b,max(a,at??a));frame();}
const step=d=>{const [a,b]=WAYS[item.key];n=n+d>b?a:n+d<a?b:n+d;frame();},stop=()=>{running=false;$('play').textContent='▶ 반복 재생';store();};
function tick(now){if(!running)return;const m=Math.floor((now-clock)/(1000/30));if(m>0){clock+=m*1000/30;step(1);}requestAnimationFrame(tick);}
$('move').append(...shown.map(s=>new Option(s.title,s.key)));
$('move').onchange=()=>pick($('move').value);$('minus').onclick=()=>{stop();step(-1);};$('plus').onclick=()=>{stop();step(1);};$('seek').oninput=()=>{stop();n=Number($('seek').value);frame();};
$('play').onclick=()=>{if(running){stop();return;}running=true;$('play').textContent='Ⅱ 정지';clock=performance.now();requestAnimationFrame(tick);};
$('bg').onclick=()=>{pale=!pale;all();};$('zoom').onchange=all;
if(['.5','1','2'].includes(params.get('zoom')))$('zoom').value=params.get('zoom');
if(STANDS[params.get('stand')])$('stand').value=params.get('stand');
addEventListener('resize',()=>{stand();if(module)frame();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else since=performance.now();});
// he breathes as soon as the page is open; an address with a frame of the breath in it stands still on that frame
const held=params.has('breath')?Number(params.get('breath')):NaN;if(held>=0)stood=round(held)%BREATH.all;
breathing=!(held>=0);all();breathe(breathing);await pick(params.get('move'),params.has('frame')?Number(params.get('frame')):null);
