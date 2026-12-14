import {SCHEMA,LIMITS} from '../core/runtime.js';

// These are independent drawing passes. They never load or split a catalog effect.
const numeric=(key,label,min,max,value,step=1)=>({key,label,type:'number',min,max,step,default:value});
const color=value=>({key:'color',label:'색상',type:'color',default:value});
const opacity=numeric('opacity','불투명도',0,1,1,.05);
function material(role,label,styles,stage,duration,tint,settings){
  return {
    id:'part-'+role, material:role, label, suggestedPhase:stage, duration,minDuration:1/120,durationLimit:30,
    category:'materials',implementationStatus:'stage-material',
    options:[{key:'style',type:'select',label:'재료 모양',values:styles,default:styles[0]},
      color(tint),...settings,opacity]
  };
}
export const materials=[
  material('body','본체',['에너지 구체','얼음 결정','별의 핵'],'travel',1.2,'#ff963d',[
    numeric('radius','반경 (px)',4,32,15),numeric('pulse','맥동 강도',0,1,.35,.05)]),
  material('trail','잔상',['불꽃 꼬리','혜성 입자','나선 리본'],'travel',1.2,'#ff5a2a',[
    numeric('length','꼬리 길이 (px)',12,116,88),numeric('width','꼬리 너비 (px)',2,32,15)]),
  material('glow','발광',['빛무리','별빛 광선','고리 광채'],'travel',1.2,'#ff7e29',[
    numeric('radius','광채 반경 (px)',8,86,54),numeric('glow','발광 강도',0,3,1,.05)]),
  material('wave','충격파',['이중 고리','육각 파동','회전 파동'],'impact',.52,'#ffe38a',[
    numeric('radius','최대 반경 (px)',12,89,64),numeric('width','파동 두께 (px)',1,10,4)]),
  material('shards','파편',['불꽃 줄기','얼음 파편','별가루'],'impact',.8,'#ffb353',[
    numeric('count','파편 수',3,60,24),numeric('range','확산 거리 (px)',8,72,66)]),
  material('smoke','연기',['뭉게연기','서리 안개','마력 소용돌이'],'residual',1.35,'#af8991',[
    numeric('count','연기 수',2,24,10),numeric('rise','상승 거리 (px)',0,52,40)])
];
export const materialById=id=>materials.find(m=>m.id===id);

// The project embeds only one bundled draw function and numeric/color parameters.
// Its time and random samples have no dependency on playback or previous frames.
function body(p,{r,t,c,light,dark,a,v,o}){
  const b=r*(1+o.pulse*.14*Math.sin(t*16));
  if(v===0){
    p.disc(0,0,b,dark,a);
    p.disc(1,-1,b*.91,c,a);
    p.disc(3,-2,b*.7,light,a);
    p.disc(4,-3,b*.43,0xffffff,a);
    p.arc(0,0,b+3,1.5,t*6,t*6+2.8,light,a);
  }else if(v===1){
    const w=b*1.42, h=b*(.76+.13*Math.sin(t*8));
    p.poly([[-w,0],[-.35*b,-h],[w,0],[-.35*b,h]],dark,a);
    p.poly([[-w,0],[-.35*b,-h],[w,0]],c,a);
    p.poly([[w,0],[-.35*b,h],[-.05*b,0]],light,a);
    p.poly([[-.35*b,-h],[-.05*b,0],[w,0]],0xffffff,a);
    p.line(-w,0,w,0,light,a);
  }else{
    const pts=Array.from({length:12},(_,i)=>{
      const theta=t*2+i*Math.PI/6,dist=b*(i%2 ? .6:1.35);
      return [Math.cos(theta)*dist,Math.sin(theta)*dist];
    });
    p.poly(pts,c,a);
    for(let i=0;i<12;i+=2)p.poly([[0,0],pts[i],pts[i+1]],light,a);
    p.disc(0,0,b*.35,0xffffff,a);
  }
}

function trail(p,{t,c,light,dark,a,v,o,rand}){
  const w=o.width/2,L=o.length;
  if(v===0){
    for(let j=0;j<9;j++){
      const len=L*(.55+.4*rand(j,1)+.05*Math.sin(t*17+j));
      const y=w*(rand(j,2)-.5)*2;
      const tip=y+w*Math.sin(t*12+j)*.7;
      p.poly([[0,y-w*.55],[-len*.6,y*.7],[-len,tip],[-len*.55,y+w*.46],[0,y+w*.55]],j<3?dark:c,a*.85);
    }
    p.poly([[0,-w*.7],[-L*.76,Math.cos(t*16)*w*.3],[0,w*.7]],light,a);
  }else if(v===1){
    for(let i=0;i<42;i++){
      const u=(rand(i,0)+t*(1+rand(i,1)))%1;
      const x=-L*u,y=(rand(i,2)-.5)*w*(2+u*2);
      p.beam(x,y,x+L*.06,y,1+rand(i,3)*3*(1-u),i%3?c:light,a*(1-u));
    }
  }else{
    for(let j=0;j<2;j++)for(let i=0;i<40;i++){
      const u=i/40;
      const y=f=>w*Math.sin(f*8-t*10+j*Math.PI)*(1-f*.5);
      p.beam(-u*L,y(u),-(u+.025)*L,y(u+.025),1+w*.52*(1-u),j?light:c,a*(1-u*.88));
    }
  }
}

function glow(p,{r,t,c,light,a,v,o}){
  const k=a*o.glow*(.9+.1*Math.sin(t*12));
  if(v===0){
    p.glow(0,0,r,c,k*1.2);
    p.glow(0,0,r*.47,light,k*.7);
  }else if(v===1){
    p.glow(0,0,r*.6,c,k);
    for(let i=0;i<4;i++){
      const angle=t*.6+i*Math.PI/4,len=r*(i%2 ? .42:.88);
      const x=Math.cos(angle)*len,y=Math.sin(angle)*len;
      p.glowLine(-x,-y,x,y,Math.max(2,r*.08),i%2?light:c,k*.48);
    }
  }else{
    p.glowRing(0,0,r*(.56+.08*Math.sin(t*8)),r*.22,c,k*1.2);
    p.glow(0,0,r*.36,light,k*.6);
  }
}

function wave(p,{r,q,c,light,a,v,o}){
  for(let j=0;j<2;j++){
    const u=q-j*.14;
    if(u<0)continue;
    const R=r*(1-Math.pow(1-u,3))*(j ? .8:1)+1;
    const w=Math.max(1,o.width*(1-u)),alpha=a*(1-q*q)*(j ? .62:1),tint=j?c:light;
    if(v===0){
      p.ring(0,0,R,w,tint,alpha);
      p.ring(0,0,R+2,1,c,alpha*.72);
    }else if(v===1){
      for(let i=0;i<6;i++){
        const rad=Math.PI/3,at=rad*(i+j*.5);
        p.beam(R*Math.cos(at),R*Math.sin(at),R*Math.cos(at+rad),R*Math.sin(at+rad),w,tint,alpha);
      }
    }else{
      for(let i=0;i<5;i++){
        const start=i*Math.PI*.4+u*(j?-2:2);
        p.arc(0,0,R,w,start,start+.88,tint,alpha);
      }
    }
  }
}

function shards(p,{q,c,light,dark,a,v,o,rand}){
  for(let i=0;i<o.count;i++){
    const angle=(i+rand(i,0))*Math.PI*2/o.count;
    const x=Math.cos(angle),y=Math.sin(angle);
    const distance=o.range*(.38+.62*rand(i,1))*(1-(1-q)**3);
    const X=x*distance,Y=y*distance+q*q*18;
    const s=(1-q)*(.4+rand(i,2)),alpha=a*Math.min(1,(1-q)*3);
    if(v===0){
      p.beam(X,Y,X-x*14*s,Y-y*14*s,1+s,c,alpha);
      p.line(X,Y,X-x*4*s,Y-y*4*s,light,alpha);
    }else if(v===1){
      const a1=[X-x*10*s,Y-y*10*s],a2=[X-y*3*s,Y+x*3*s],a3=[X+x*4*s,Y+y*4*s];
      p.poly([a1,a2,a3,[X+y*3*s,Y-x*3*s]],i%3?c:dark,alpha);
      p.poly([a1,a2,a3],light,alpha);
    }else{
      const b=(.72+.28*Math.sin(q*16+i))*s*3;
      p.line(X-b,Y,X+b,Y,c,alpha);
      p.line(X,Y-b*1.6,X,Y+b*1.6,light,alpha);
    }
  }
}

function smoke(p,{q,c,light,dark,a,v,o,rand}){
  for(let i=0;i<o.count;i++){
    const angle=i*2.4+q*4;
    const x=v===2?Math.cos(angle)*(8+q*26):(rand(i,1)-.5)*(v===1?105:60)*Math.sqrt(q);
    const y=-o.rise*q*(.5+rand(i,2)*.5)+(v===2?Math.sin(angle)*10:(rand(i,3)-.5)*24*q);
    const alpha=a*Math.min(1,q*8)*(1-q)**1.4;
    const r=(5+15*q)*(.7+rand(i,4)*.55);
    if(v===0){
      p.disc(x,y,r,dark,alpha*.48);
      p.disc(x-2,y-3,r*.85,c,alpha*.44);
      p.arc(x-2,y-3,r*.85,1,3.7,5.4,light,alpha*.36);
    }else if(v===1){
      p.beam(x-r,y,x+r,y,r*.85,c,alpha*.26);
      p.line(x-r*1.5,y,x+r*1.5,y,light,alpha*.5);
    }else{
      p.arc(x,y,r,Math.max(1,r*.38),angle,angle+3.6,c,alpha*.66);
      p.arc(x,y,r,1,angle,angle+2,light,alpha*.8);
    }
  }
}

const renderers={body,trail,glow,wave,shards,smoke};
export function materialProject(cue,seed){
  const spec=materialById(cue.effect);
  const variant=spec.options[0].values.indexOf(cue.options.style);
  const source='const paint='+renderers[spec.material].toString()+';'+`
    return {layers:[{id:'material',draw(p,t,ctx){
      const o=ctx.params.material,c=fx.hex(o.color);
      paint(p,{o,c,light:fx.mix(c,0xffffff,.64),dark:fx.scale(c,.5),
        a:o.opacity,r:o.radius,t,q:ctx.progress,v:ctx.params.variant,
        rand:(i,j)=>fx.rand(ctx.seed,i,j)});
    }}]};
  `;
  return {schema:SCHEMA,id:'part-'+cue.id,name:spec.label+' · '+cue.options.style,
    width:256,height:192,fps:Math.min(30,Math.floor(LIMITS.frames/cue.duration)),seed,duration:cue.duration,loop:false,layers:{},source,
    params:{intensity:1,scale:1,angle:0,material:{...cue.options},variant}};
}
