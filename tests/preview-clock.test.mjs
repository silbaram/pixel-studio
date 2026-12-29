import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreviewClock,OPENING} from '../studio/easy/preview-clock.js';

const frame=t=>Math.floor(t*30+1e-6);
const realTime=(time,passed)=>time+passed;
// The editor without its page: at a refresh the canvas shows the last answer,
// the clock moves, and the next picture is asked for while at most one is still
// on its way. `stops` are pauses of the screen: [ms after the first picture, ms].
function play({hz,stops=[],render=4,until=.8,clock=createPreviewClock()}){
 const refresh=1000/hz,shown=[],late=[];
 let now=0,last=0,time=0,drawn=0,free=0,dirty=true,rest=[...stops];
 while(time<until){
  let next=now+refresh;
  if(rest.length&&next>rest[0][0]){next=now+Math.max(refresh,Math.round(rest[0][1]/refresh)*refresh);rest.shift();}
  // The picture that is on the canvas at a refresh stays on the screen to the next one.
  while(late.length&&late[0].at<=now)drawn=late.shift().time;
  shown.push({frame:frame(drawn),from:now,to:next,time:drawn});
  const passed=Math.min((now-last)/1000,.08);
  const from=time;
  time=clock(time,passed,drawn);last=now;
  if(time!==from)dirty=true;
  assert.ok(shown.length<5000,'the clock stands still at '+time);
  if(late.length<2&&dirty){
   dirty=false;free=Math.max(free,now)+render;late.push({time,at:free});
  }
  now=next;
 }
 const frames=new Map;
 for(const s of shown)frames.set(s.frame,(frames.get(s.frame)??0)+s.to-s.from);
 return {shown,frames,order:shown.map(s=>s.frame)};
}
const opening=Math.round(OPENING*30);
const complete=run=>Array.from({length:opening},(_,n)=>n).filter(n=>!run.frames.has(n));

test('a pause anywhere in the opening costs no picture and none of its time on the screen',()=>{
 let lost=0;
 for(const hz of [30,60,75,120,144,240])for(let at=0;at<200;at+=2)for(const long of [40,53.3,66.7,120,300]){
  const run=play({hz,stops:[[at,long]]}),name=hz+' Hz, '+long+' ms after '+at+' ms';
  assert.deepEqual(complete(run),[],name);
  assert.ok(run.order.every((n,i)=>!i||n>=run.order[i-1]&&n<=run.order[i-1]+1||n>opening),name);
  // No shorter than without the pause: 1/30 s, give or take one refresh.
  for(let n=1;n<opening;n++)assert.ok(run.frames.get(n)>=1000/30-1000/hz-.5,name+', F'+n+' '+run.frames.get(n));
  lost+=complete(play({hz,stops:[[at,long]],clock:realTime})).length;
 }
 // The same pauses with a clock that runs on.
 assert.ok(lost>500,String(lost));
});

test('without a pause the opening is the real time',()=>{
 for(const hz of [30,60,75,120,144,240]){
  const clock=createPreviewClock();
  let time=0;
  for(let n=1;time<1;n++){
   time=clock(time,1/hz,time);
   assert.ok(Math.abs(time-n/hz)<.001,hz+' Hz '+time+' '+n/hz);
  }
 }
});

test('after the opening a pause is real time and nothing is caught up',()=>{
 assert.equal(createPreviewClock()(.5,.06,.48),.56);
 const run=play({hz:75,stops:[[50,60]],until:1.5}),late=run.shown.filter(s=>s.time>.25);
 const pace=(late.at(-1).time-late[0].time)*1000/(late.at(-1).from-late[0].from);
 assert.ok(Math.abs(pace-1)<.001,String(pace));
});

test('a slow computer shows every picture of the opening and keeps moving',()=>{
 for(const [hz,render] of [[75,45],[60,70],[20,8],[12,8],[20,120]]){
  const run=play({hz,render});
  assert.deepEqual(complete(run),[],hz+' Hz, '+render+' ms');
  // Two pictures of the worker and two refreshes for each, at most.
  const took=run.shown.find(s=>s.time>=OPENING).from;
  assert.ok(took<=(opening+1)*(2*render+2000/hz),hz+' Hz, '+render+' ms: '+took);
 }
});

test('a new lap waits for its own first picture',()=>{
 // The canvas still has the end of the last lap.
 const lap=createPreviewClock();
 let time=0;
 for(let n=0;n<9;n++)time=lap(time,.0133,3.59);
 assert.ok(time>.03&&time<1/30,String(time));
 for(let n=0;n<3;n++)time=lap(time,.0133,.03);
 assert.ok(time>1/30&&time<2/30,String(time));
});
