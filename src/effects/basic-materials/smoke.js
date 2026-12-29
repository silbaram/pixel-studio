// Smoke, mist and the whirl of a spell. All of them rise, open and are torn; the ground smoke, the approved one, is drawn by its own function.
import {TAU,clamp,grain,mix,smooth} from './bench.js';
import {smokeTones} from './ink.js';

const {atan2,ceil,cos,floor,max,min,round,sin,sqrt,PI}=Math;
const slow=u=>1-(1-u)**2;
/**
 * Rolls of smoke: every one is a heap of round heads {x,y,r,z,gone,key,shade,spin,turn}. The head that lies in front counts at a cell; what lies
 * lower than its neighbour is in shadow, and a large head is wound round its middle. It is torn from its rim and along that winding.
 */
export function billows({f,b:{put},W,H},heads,tones){
  let l=W,r=0,t=H,d=0;for(const h of heads){l=min(l,h.x-h.r);r=max(r,h.x+h.r);t=min(t,h.y-h.r);d=max(d,h.y+h.r);}
  l=max(3,floor(l)-2);r=min(W-4,ceil(r)+2);t=max(3,floor(t)-2);d=min(H-4,ceil(d)+2);if(r<=l||d<=t)return;
  const w=r-l+1,Z=new Float32Array(w*(d-t+1)).fill(-1e6),E=new Float32Array(Z.length);
  for(const {x,y,r:R,z,gone,key,shade,spin,turn} of heads){
    if(R<1||gone>=1)continue;
    for(let j=max(t+1,floor(y-R));j<=min(d-1,y+R);j++)for(let i=max(l+1,floor(x-R));i<=min(r-1,x+R);i++){
      const u=(i+.5-x)/R,v=(j+.5-y)/R,q=u*u+v*v;if(q>1)continue;
      const o=(j-t)*w+i-l,nz=sqrt(1-q),n=grain((i-x)*1.5+key*31,(j-y)*1.5+key*17),far=z+nz*R+(n-.5)*R*.16;if(far<=Z[o])continue;
      let e=3.1+4.7*(-.42*u-.8*v+.34*nz-.1)+(n-.5)*1.4+shade;
      if(spin&&R>9){const D=sqrt(q),way=((atan2(v,u)*spin/TAU+D*1.35+turn)%1+1)%1;if(D>.12&&D<.86){if(way<.17)e-=1.9*(1-D*.5);else if(way>.86)e+=.9;}if(gone>0&&way<gone*.8&&D<.9)continue;}
      if(gone>0&&n*.7+nz*.3<gone*1.12)continue;
      Z[o]=far;E[o]=e;
    }
  }
  for(let j=t+1;j<d;j++)for(let i=l+1;i<r;i++){
    const o=(j-t)*w+i-l,z=Z[o];if(z<-1e5)continue;let e=E[o];
    if(max(Z[o-w-1],Z[o-w])>z+4)e-=1.3;
    if(Z[o+w]<-1e5||Z[o+1]<-1e5)e=min(e-1,2.4);else if(Z[o-w]<-1e5&&e>3)e+=.7;
    put(f,i,j,tones[clamp(round(e),0,7)]);
  }
}
/** Flat banks laid into one relief: {x,y,a,b,thin,u,v} with `a` half as wide and `b` half as high as the bank. Their crest catches the light. */
function banks({f,b:{put},W,H},L,tones){
  let l=W,r=0,t=H,d=0;for(const p of L)if(p.thin<1){l=min(l,p.x-p.a);r=max(r,p.x+p.a);t=min(t,p.y-p.b);d=max(d,p.y+p.b);}
  l=max(3,floor(l)-2);r=min(W-4,ceil(r)+2);t=max(3,floor(t)-3);d=min(H-4,ceil(d)+2);if(r<=l||d<=t)return;
  const w=r-l+1,Z=new Float32Array(w*(d-t+1)),D=new Float32Array(Z.length);
  for(const {x,y,a,b,thin,u,v} of L){
    if(thin>=1||a<2)continue;
    const sx=max(.62,20/a),sy=max(2.4,34/b);
    for(let j=max(t+2,floor(y-b));j<=min(d-1,y+b);j++)for(let i=max(l+1,floor(x-a));i<=min(r-1,x+a);i++){
      const X=i+.5-x,Y=j+.5-y,q=(X/a)**2+(Y/b)**2;if(q>=1)continue;
      const g=grain(X*sx+u,Y*sy+v),m=(1-q)*(.12+1.35*g)-thin*1.12;if(m<=.02)continue;
      const o=(j-t)*w+i-l,z=(1-q)*b*(.45+.95*g)-Y*.16;D[o]=max(D[o],m)+.4*min(D[o],m);if(z>Z[o])Z[o]=z;
    }
  }
  for(let j=t+2;j<d-1;j++)for(let i=l+1;i<r;i++){
    const o=(j-t)*w+i-l,m=D[o];if(m<.08)continue;
    const p=Z[o+1]-Z[o-1],q=Z[o+w]-Z[o-w],crest=!D[o-2*w]?1.9:!D[o-3*w]?.9:0;
    put(f,i,j,tones[clamp(round(2.1+3.8*(.34*p+.86*q+2.2)/sqrt(p*p+q*q+20)+crest),0,7)],m<.18?.26:m<.34?.46:m<.6?.68:.86);
  }
}
export const smokes=[
  // a cloud of rolls of unlike size, small heads peeling off the large ones; it opens from one side
  x=>{
    const {o,X,Y}=x,q=x.q*100/o.lifetime,heads=[];if(q<=0||q>=1)return;
    const lean=x.roll(0,3)()<.5?-1:1;
    for(let i=0;i<o.count;i++){
      const r=x.roll(i),big=i%4===0?1:i%4===2?.76:.54,late=i/o.count*.12+(1-big)*.05,u=clamp((q-late)/(1-late)),side=(i%2?1:-1)*r.in(.08,1)*(1.12-.3*big),lift=.34+.66*r(),phase=r()*TAU,key=r.in(0,9),depth=r()*26,spin=side>0?1:-1;
      if(u<=0)continue;
      const size=(o.startSize+(19-o.startSize)*slow(u))*(.38+.56*big)*(.4+.6*smooth(0,.14,u)),gust=o.turbulence*sin(u*PI)*sin(phase+u*6);
      const px=side*32*sqrt(u)*(o.spread/100)+o.drift*u+gust,py=-o.rise*slow(u)*lift+(1-lift)*8*u+3*(1-u),gone=smooth(.36+.24*r()+.07*big-.1*lean*spin,1.06,u),shade=-.045*(py+o.rise*.45*u)-.9*(i%3===1);
      const one={x:X+px*2,y:Y+py*2,r:size*1.72,z:depth,gone,key,shade,spin,turn:phase+u*.9};
      heads.push(one);
      const n=big>.9?7:big>.6?6:5;
      for(let k=0;k<n;k++){
        const a=-PI*1.12+(k+.5*r())*PI*1.24/(n-1)+spin*u*.5,far=size*(1.42+.3*r()),m=size*(k%3===1?r.in(1,1.34):r.in(.56,.92));
        heads.push({x:one.x+cos(a)*far,y:one.y+sin(a)*far*.94,r:m,z:depth+m*.55-3,gone:min(1,gone*1.12+(gone>0?.04:0)),key:key+k+1,shade:shade+.25-.5*(sin(a)>0),spin:0,turn:0});
      }
      // small rolls that leave its shoulder and sail up
      const v=clamp((u-.1)*1.35);if(v>0&&i%3!==2){const c=phase*3,m=size*.62*(1-smooth(.4,1,v))*(.4+.6*smooth(0,.2,v)),a=one.x+cos(c)*size*(2.1+v),b=one.y-size*1.7-v*size*(1.3+.6*sin(c));heads.push({x:a,y:b,r:m,z:depth,gone:0,key,shade:shade+.6,spin:0,turn:0},{x:a+m*.8,y:b+m*.3,r:m*.66,z:depth+2,gone:0,key:key+2,shade:shade+.2,spin:0,turn:0});}
    }
    billows(x,heads,smokeTones(o.color,o.accentColor));
    if(o.glow)for(const p of heads)if(p.gone<1&&p.spin)x.halo(p.x,p.y,p.r*1.7,.3*o.glow*(1-p.gone));
  },
  // banks of cold mist that lie low and slide apart, their crests white with frost
  x=>{
    const {o,X,Y}=x,q=x.q*100/o.lifetime,tones=smokeTones(o.color,o.accentColor),L=[];if(q<=0||q>=1)return;
    const born=smooth(0,.1,q);
    for(let i=0;i<o.count;i++){
      const r=x.roll(i),side=r()*2-1,rise=r.in(.5,1),level=r()-.5,size=(o.startSize+(20-o.startSize)*slow(q))*r.in(.62,1.3),phase=r()*TAU,gust=o.turbulence*sin(q*PI)*sin(phase+q*6);
      const cx=side*56*sqrt(q)*(o.spread/100)+o.drift*q+gust,cy=-o.rise*q*rise+level*24*q,thin=smooth(.4+.2*r(),1.02,q)*.98;
      L.push({x:X+cx*2,y:Y+cy*2,a:size*2.9*(.5+.5*born)+3,b:size*(.6+.36*r())*(.5+.5*born)+2,thin,u:phase*20+q*26*(side<0?-1:1),v:i*17+q*7});
    }
    banks(x,L,tones);
    L.forEach((p,i)=>{
      const r=x.roll(i,6);
      for(let k=0;k<3;k++){const at=r.in(-.8,.8),up=r.in(.5,1.1),beat=sin(q*17+i*2.1+k*2.4);if(beat>.35&&p.thin<.85)x.glint(p.x+at*p.a,p.y-up*p.b*(1-at*at*.6)-q*6*k,(beat-.3)*(k?2.4:8)*(1-p.thin),7,6);}
      if(o.glow)x.halo(p.x,p.y,p.b*2.2,.3*o.glow*(1-p.thin),1.7);
    });
  },
  // strands wound round one middle like a whirlpool seen at a slant, bright where they lead; they come undone into dust from their ends
  x=>{
    const {o,X,Y}=x,q=x.q*100/o.lifetime,tones=smokeTones(o.color,o.accentColor),N=o.count,ink=x.ink;if(q<=0||q>=1)return;
    const born=smooth(0,.14,q),torn=smooth(.46,1,q),open=(6+q*29)*(.35+.65*o.spread/100);
    for(let i=0;i<N;i++){
      const r=x.roll(i),long=i%3===0?1:i%3===1?.78:.56,a0=i*2.4+q*5.2+r()*.3,wide=(o.startSize+(20-o.startSize)*q)*r.in(.17,.3)*(.6+.5*long)*2*born*(1-.55*torn),lift=r.in(.5,1);
      // from its loose end (0) to its head (1): the head lies farther in
      const P=[];for(let k=0;k<=26;k++){const v=k/26,a=a0+(v-1)*(2.5*long+.4),m=open*(1.12-.62*v)*(.62+.42*long),gust=o.turbulence*sin(q*PI)*sin(a+q*6);P.push([X+2*(cos(a)*m+o.drift*q+gust),Y+2*(sin(a)*m*.56-o.rise*q*lift*(.72+.28*v)),sin(a)]);}
      const heat=(v,k)=>{const z=P[min(26,round(v*26))][2],n=grain(v*60+i*13,k*8+q*40)-.5;return clamp((z>0?4.3:3)+v*1.5-torn+(k<-.42?2.3:k>.36?-2.2:0)+n*1.6,0,7);};
      const old=x.tones;x.tones=tones;x.ink=e=>tones[clamp(round(e),0,7)];
      x.thread(P,v=>{const w=wide*(v<.7?(v/.7)**.9:sqrt(max(0,1-((v-.7)/.31)**2)));return grain(v*80+i*30,q*46)<torn*1.15*(1.1-v*.75)?0:w;},heat);
      // a hair beside it, and dust that leaves the loose end
      x.thread(P.slice(4,20).map(([a,b],k)=>[X+(a-X)*1.13,Y-2*o.rise*q*lift*.8+(b-Y+2*o.rise*q*lift*.8)*1.13]),v=>torn>v*.9?0:.4,v=>3+v*3.4);
      for(let k=0;k<3+3*(torn>0);k++){const v=((q*1.7+k*.29+r())%1),p=P[floor((1-v)*12)];if(sin(q*21+k*3+i)>-.1)x.put(p[0]+(p[0]-X)*v*.34,p[1]+(p[1]-Y)*v*.2-v*8,6.6-v*3.6);}
      x.tones=old;x.ink=ink;
      if(o.glow){const p=P[21];x.halo(p[0],p[1],wide*2+12,.34*o.glow*(1-torn));}
    }
  }
];
