import {sequence} from '../style-scenes/sequence.js';
import {renderStudy} from '../style-scenes/render.js';
import {smooth} from '../style-scenes/brush.js';
import {studies,motionClip} from './studies.js';
import {plumeClip} from './plume.js';
import {fracture,refinedClip} from './refinements.js';
import {volume} from './volume.js';

export const revisions={
  fire:{title:'기둥 안의 불길',baseline:'원본 화염 기둥',reference:'source',
    trait:'기둥 형태',question:'어느 쪽이 불기둥처럼 보이나요?',marks:[21,31,38,53,59],
    hint:'기둥의 곧은 중심이 유지되는지, 그 안의 불길이 위로 흐르는지 각각 살펴보세요.'},
  ice:{title:'큰 파편 크기',baseline:'2차 · 결정 파쇄',reference:'take2',
    trait:'파쇄 가독성',question:'어느 쪽이 얼음이 깨지는 순간을 알아보기 쉬운가요?',marks:[18,23,27,31,34],
    hint:'같은 결정이 깨질 때 큰 조각이 다른 파편이나 타격점을 얼마나 가리는지 보세요.'},
  smoke:{title:'앞쪽 연기의 흐름',baseline:'2차 · 연기의 깊이',reference:'take2',
    trait:'입체감',question:'어느 쪽 연기가 더 입체적으로 보이나요?',marks:[4,11,17,22,30],
    hint:'앞쪽 덩어리가 움직일 때 뒤쪽 윤곽이 가려졌다가 다시 드러나는지 살펴보세요.'}
};

export function baselineClip(material,seed){
  return revisions[material].reference==='source'?motionClip(material,seed,'base'):refinedClip(material,seed);
}

export function panelsFor(material,seed){
  const source=motionClip(material,seed,'base'),second=refinedClip(material,seed);
  const edit=revisions[material],fire=edit.reference==='source';
  return {
    clips:[fire?source:second,thirdClip(material,seed),fire?second:source],
    titles:['비교 기준 · '+edit.baseline,'3차 · '+edit.title,'참고 · '+(fire?'2차 불길':studies[material].base)]
  };
}

// Only the two large foreground lobes roll across the rear cloud. Preserve
// each lobe's own radius, rotation, colour, depth and fade from take 2.
export function drift(lobes,f){
  if(f<=4||f>=32)return lobes;
  return lobes.map((lobe,i)=>{
    if(i!==4&&i!==5)return lobe;
    const left=i===4;
    const t=smooth(left?(f-4)/21:(f-6)/26);
    // Let the lower cloud catch up gradually after the front cap rises.
    const wave=t===1?0:Math.sin(Math.PI*t);
    const dx=left?wave*(5+14*Math.cos(Math.PI*t)):wave*(-7-17*Math.cos(Math.PI*t));
    const dy=left?-18*smooth((f-5)/10)*(1-smooth((f-15)/17)):-14*wave*smooth((t-.26)/.44);
    return {...lobe,cx:lobe.cx+dx,cy:lobe.cy+dy};
  });
}

export function thirdClip(material,seed){
  const study=studies[material];
  if(material==='fire')return plumeClip(study,seed,{insideColumn:true});
  const {states}=sequence(material,'normal',seed);
  return states.slice(study.start,study.start+study.frames).map(state=>{
    const options=material==='ice'?
      {fracture:(g,fan,f)=>fracture(g,fan,f,.75)}:
      {volume:(g,lobes)=>volume(g,drift(lobes,state.age))};
    return renderStudy(state,'detail',options);
  });
}
