import {createProject} from './presets.js';
import {validateProject,SCHEMA} from '../core/runtime.js';
const bodySource=`const {hex,rand,TAU}=fx;
const C=['#174da8','#29a4f5','#80e5ff','#efffff'].map(hex);
return {layers:[
{id:'core',name:'01 · Flight core',draw(p,t,{duration}){const q=t/duration,pulse=.85+.15*Math.sin(q*TAU);p.glow(7,0,19,C[1],.6*pulse);p.poly([[-21,-3],[11,-6],[22,0],[11,6],[-21,3],[-9,0]],C[1]);p.poly([[-13,-1],[13,-3],[22,0],[13,3],[-13,1]],C[2]);p.line(-6,0,20,0,C[3]);}},
{id:'electric',name:'02 · Circulating electricity',draw(p,t,{duration,seed}){const q=t/duration;for(let i=0;i<3;i++){const pts=[];for(let j=0;j<8;j++){const x=-26+j*6,y=Math.sin(j*1.7+q*TAU+i*2)*(3+i);pts.push([x,y]);}p.polyline(pts,C[2],.8);for(let j=1;j<pts.length;j++)p.glowLine(...pts[j-1],...pts[j],3,C[0],.18);}}}
]};`;
const trailSource=`const {hex,clamp}=fx;const C=['#134b92','#278fd8','#73dfff'].map(hex);
return {layers:[{id:'residue',name:'01 · Detached trail',draw(p,t,{duration}){const a=clamp(1-t/duration);p.glowLine(-42,0,42,0,4,C[0],a*.45);p.beam(-42,0,42,0,3,C[1],a*.7);p.line(-42,0,42,0,C[2],a);}}]};`;
/** Role projects for an immediately usable event kit; imported impact source is never executed here. */
export function createEventProjects(impactProject=createProject('electric-impact')) {
  validateProject(impactProject);
  const make=(id,name,width,height,duration,loop,source)=>({schema:SCHEMA,id,name,width,height,duration,fps:30,loop,seed:impactProject.seed,params:{intensity:impactProject.params?.intensity??1,scale:1,angle:0},layers:{},source});
  return {
    body:make('azure-flight-body','Azure Flight Body',96,64,.4,true,bodySource),
    trail:make('azure-detached-trail','Azure Detached Trail',96,32,.35,false,trailSource),
    impact:{...structuredClone(impactProject),loop:false}
  };
}
