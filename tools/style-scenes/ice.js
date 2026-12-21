import {ring,burst,ray,smooth,tau} from './brush.js';

// The prisms and the falling fragments use the same lit ridge and dark side.
export function prism(g,x,y,len,w,angle){
  if(len<2)return;
  const {base,shade,mid,lit,hot,spark}=g.roles;
  const sin=Math.sin(angle),cos=Math.cos(angle);
  const at=(u,v)=>[x+u*cos+v*sin,y+u*sin-v*cos];
  const tip=at(0,len),foot=at(0,0),left=at(-w,len*.66),right=at(w,len*.61);
  const peak=at(-w*.24,len*.38);
  g.poly([foot,left,tip,right],shade);
  g.poly([foot,left,peak],mid);
  g.poly([peak,right,foot],base);
  g.poly([tip,left,peak],lit);
  g.poly([tip,peak,right],mid);
  if(g.fine&&len>16){
    g.poly([left,at(-w*.46,len*.38),foot],base);
    g.poly([right,at(w*.38,len*.27),foot],shade);
    g.line(...peak,...right,lit);
    g.line(...left,...foot,lit);
  }
  g.line(...left,...tip,hot);
  g.line(...peak,...tip,g.fine?spark:hot);
  if(len>13)g.line(...peak,...foot,lit);
}

// The impact ring and the landing plane use the same projected footprint.
export const iceFootprint={radius:62,rise:12};

export function ice(g,{body,impact,age:f},{spacedShards=false,fracture,impactRing,view}={}){
  if(!body&&!impact)return;
  const {lit,hot}=g.roles;
  const growth=body?smooth(f/15):1;
  const fall=impact?smooth(f/22):0;
  if(fall<.85){
    const amount=1-smooth(fall);
    const radius=body?20+29*growth:48+(iceFootprint.radius-48)*smooth(f/12);
    if(impactRing&&!body)impactRing(g,f,amount,radius,fall);
    else ring(g,0,0,radius,view?view.ground(radius):body?8+4*growth:iceFootprint.rise,amount,.2*f,fall);
  }
  const fan=[[-10,54,-.61],[10,62,.52],[-2,84,.07],[-20,38,-.85],[21,35,.86],
    [3,42,-.38],[-3,32,.56]];
  if(impact&&fracture)fracture(g,fan,f);
  else for(const [i,[x,len,angle]] of fan.entries()){
    if(!g.fine&&i>=5)continue;
    const up=body?smooth((f-i%3*2+2)/14):1-smooth(f/(i===2?2:3+i%3*2));
    const h=up*len+(i===2&&body?18*(1-up):0);
    prism(g,x*.72,3,h,h*.17,angle);
    if(g.fine&&h>32&&i%2===0)g.star(x+Math.sin(angle)*h-3,6-Math.cos(angle)*h,2+Math.sin(.57*f+i));
  }
  const lightY=h=>view?view.y(h,0):-h;
  g.glow(0,lightY(8),20+17*growth,.6*(1-fall));
  if(body)return;
  if(!fracture)for(let i=0;i<(g.fine?16:9);i++){
    const q=f/(17+6*g.rand(i,3));
    if(q>=1)continue;
    const speed=14+i%7*7+g.rand(i,2)*5;
    // In the comparison take, start at distributed points on the fan.
    // Merge back into the original arc before the descent.
    const offset=spacedShards?(3+speed*.28)*(1-smooth(f/9)):0;
    const x=(i%2?1:-1)*(speed*(1-.85*(1-q)**7)+offset);
    const y=-16-(19+43*g.rand(i,4))*4*q*(1-q)+q*20-offset*g.rand(i,7);
    const len=(7+14*g.rand(i,6))*(1-smooth((q-.57)/.5));
    const angle=(i%2?1:-1)*(.47+g.rand(i,5)+3*q);
    prism(g,x,y,len,len*.24,angle);
    if(g.fine&&len>10)g.dot(x+3,y+3,hot);
    if(i%4===0)g.star(x,y,2*(1-q));
  }
  if(f<6)burst(g,0,lightY(20),[34,39,32,18,10,4][f],.12);
  if(f<9)for(let i=0;i<8;i++)ray(g,0,lightY(16),tau*i/8+.4,15+f*2,1,lit,1-f/9);
}
