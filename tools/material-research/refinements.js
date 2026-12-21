import {sequence} from '../style-scenes/sequence.js';
import {renderStudy} from '../style-scenes/render.js';
import {prism} from '../style-scenes/ice.js';
import {smooth} from '../style-scenes/brush.js';
import {studies,motionClip} from './studies.js';
import {plumeClip} from './plume.js';
import {volume} from './volume.js';

export const revisions={
  fire:{title:'불길의 흐름',marks:[21,31,38,53],
    hint:'기둥 안의 밝은 부분이 위로 이어지다 끝에서 어떻게 갈라지는지 보세요.'},
  ice:{title:'결정 파쇄',marks:[16,18,23,28,34],
    hint:'18f에 닿은 뒤 파편이 어느 결정에서 떨어져 나오는지, 서로 겹쳐 보이는지 확인하세요.'},
  smoke:{title:'연기의 깊이',marks:[4,9,16,22,30],
    hint:'앞쪽 덩어리가 지나갈 때 뒤에 생기는 그늘과 말려 들어가는 가장자리를 살펴보세요.'}
};

// A single contact travels from the centre through the fan. Each piece
// leaves its own facet, carrying that facet's orientation into its arc.
export function fracture(g,fan,f,largeScale=1){
  const delays=[2,3,0,4,5,1,2];
  const {lit,hot,spark,shade}=g.roles;
  for(const [i,[x,length,tilt]] of fan.entries()){
    const age=f-delays[i];
    const side=Math.sign(tilt);
    const dx=Math.sin(tilt),dy=-Math.cos(tilt);
    const foot=x*.72;
    const h=length*(1-smooth(age/6));
    prism(g,foot,3,h,h*.17,tilt);
    if(age<0)continue;
    if(age<3){
      const cx=foot+h*.54*dx,cy=3+h*.54*dy;
      const w=h*.135;
      g.line(cx-w,cy+2,cx,cy-2,shade);
      g.line(cx,cy-2,cx+w,cy+1,shade);
      g.line(cx-w,cy+1,cx,cy-3,spark);
      g.line(cx,cy-3,cx+w,cy,hot);
    }
    for(let j=0;j<3;j++){
      const k=i*3+j;
      const q=age/(24-delays[i]-g.rand(k,4)*3-j*1.5);
      if(q>=1)continue;
      const distance=length*[.66,.39,.23][j];
      const x0=foot+dx*distance,y0=3+dy*distance;
      const outward=j===2?-side:side;
      const reach=Math.min(76-outward*x0,[28,12,15][j]+g.rand(k)*34);
      const arc=[38,12,22][j]+g.rand(k,2)*[20,18,35][j];
      const cx=x0+outward*reach*(1-(1-q)**(1.2+g.rand(k,8)));
      const cy=y0*(1-q)-4*arc*q*(1-q)+q*10;
      const turn=tilt+outward*(1.7+g.rand(k,6)*3.8)*q;
      const referenceLength=([19,11,4][j]+g.rand(k,3)*5)*(1-smooth((q-.56)/.44));
      const len=referenceLength*(j===0?largeScale:1);
      const px=cx-Math.sin(turn)*len*.5,py=cy+Math.cos(turn)*len*.5;
      // Only the edge facing the light catches a glint during a turn.
      const glint=Math.cos(turn-.7)>.88;
      const face=glint?g:{...g,roles:{...g.roles,lit:g.roles.mid,hot:lit,spark:hot}};
      prism(face,px,py,len,len*(.19+.09*Math.abs(Math.cos(turn))),turn);
      if(glint&&referenceLength>15)g.star(cx,cy,2);
    }
  }
}

export function refinedClip(material,seed){
  const study=studies[material];
  if(material==='fire')return plumeClip(study,seed);
  const options=material==='ice'?{fracture}:{volume};
  const {states}=sequence(material,'normal',seed);
  return states.slice(study.start,study.start+study.frames).map(state=>renderStudy(state,'detail',options));
}

export function panelsFor(material,seed){
  const s=studies[material];
  return {
    clips:[motionClip(material,seed,'base'),refinedClip(material,seed),motionClip(material,seed,'change')],
    titles:[s.base,'2차 · '+revisions[material].title,'1차 · '+s.change]
  };
}
