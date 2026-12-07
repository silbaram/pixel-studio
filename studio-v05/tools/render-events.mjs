import {writeFile,mkdir} from 'node:fs/promises';
import {createVfxEventRuntime,createEventProjects,renderEventScene} from '../src/core/index.js';
import {encodePNG} from './png.mjs';
await mkdir('artifacts/event-lifecycle',{recursive:true});const projects=createEventProjects(),scenarios=['hit','cancel','expire'],samples=[.08,.2,.34,.42,.6,.85,1.2],width=320,height=128;
const contact=new Uint8ClampedArray(width*samples.length*height*scenarios.length*4),report=[];
for(let row=0;row<scenarios.length;row++){
 const r=createVfxEventRuntime({bodyLifetime:2}),type=scenarios[row];let clock=0,sequence=0,terminal=false,nextMove=.05;
 r.dispatch({eventId:'shot',type:'shot',entityId:1,generation:1,sequence:sequence++,origin:'preview',x:50,y:64});
 for(let sample=0;sample<samples.length;sample++){
  const target=samples[sample];
  while(nextMove<=Math.min(.3,target)+1e-9){r.advance(nextMove-clock);clock=nextMove;r.dispatch({eventId:`move-${sequence}`,type:'move',entityId:1,generation:1,sequence:sequence++,origin:'preview',x:50+nextMove*300,y:64});nextMove+=.05;}
  if(!terminal&&target>=.35){r.advance(.35-clock);clock=.35;r.dispatch({eventId:type,type,entityId:1,generation:1,sequence:sequence++,origin:'preview',...(type==='hit'?{confirmed:true,x:155,y:64}:{})});terminal=true;}
  r.advance(target-clock);clock=target;const state=r.snapshot(),frame=renderEventScene(state,projects,{width,height,background:'#101827'});
  await writeFile(`artifacts/event-lifecycle/${type}-${sample}.png`,encodePNG(width,height,frame.rgba));
  for(let y=0;y<height;y++)contact.set(frame.rgba.subarray(y*width*4,(y+1)*width*4),((row*height+y)*width*samples.length+sample*width)*4);
  report.push({scenario:type,time:target,bodies:state.bodies.length,trails:state.trails.length,impacts:state.impacts.length});
 }
}
await writeFile('artifacts/event-lifecycle/contact.png',encodePNG(width*samples.length,height*scenarios.length,contact));await writeFile('artifacts/event-lifecycle/report.json',JSON.stringify({rows:scenarios,columnsSeconds:samples,explicitTerminalTime:.35,kind:'Scripted preview events, no inferred collision',states:report},null,2));console.log('Generated explicit hit/cancel/expire lifecycle contact sheet.');
