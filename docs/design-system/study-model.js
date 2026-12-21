import {createFrame,createFx} from '../../upstream/src/core/fx.js';
import {validSeed} from '../../src/core/seed.js';
export {validSeed,parseSeed,randomSeed} from '../../src/core/seed.js';
import * as reference from '../../upstream/src/fx/explosions/smoke-bomb.js';
import {materialProject,materialById} from '../../src/effects/stage-materials.js';
import {renderProject} from '../../src/core/runtime.js';
import {standalone} from '../../tools/material-research/combinations/forms.js';
import {structureFrame} from '../../tools/material-research/combinations/fire-burst.js';
import {paintStudy,axes,width,height,cx,ground,firePass,fireLayers,validCut} from '../../tools/material-research/study-paint.js';
import {aerialBurst,coolingBurst,length as clipLength} from '../../tools/material-research/aerial-burst.js';
import {reducedFlame} from '../../tools/material-research/residual-heat.js';
export {originalReveal,validReveal} from '../../tools/material-research/aerial-burst.js';
export const softReveal=Object.freeze({delay:0,rise:14});
export {axes,width,height,ground,fireLayers,validCut};
export const seeds=[5,3,17,73];
export const axisNames=['실루엣','움직임','타이밍','명암','재질 표현','디테일'];
export const smokeTiming={
  onset:{
    label:'발생 시점',mark:11,titles:['차례로 발생','동시에 발생'],
    question:'연기가 처음 피어오를 때 어느 쪽이 더 자연스럽나요?',
    help:'왼쪽은 덩어리 12개가 0~5번에 걸쳐 차례로 시작하고 오른쪽은 동시에 시작합니다. 1~12번에 중심에서 양옆으로 퍼지는 순서를 보세요.',
    events:[['시작',2],['발생',5],['퍼짐',11],['상승',23],['소멸',34]],
    decision:'덩어리별 시차'
  },
  expansion:{
    label:'팽창 속도',mark:12,titles:['초반에 빠르게 팽창','고르게 팽창'],
    question:'어느 쪽이 더 자연스럽게 부풀어 오르나요?',
    help:'양쪽 덩어리는 같은 시점에 차례로 시작합니다. 5~24번에 처음 퍼지는 힘과 커지는 속도를 보세요.',
    events:[['발생',5],['팽창',12],['상승',24],['소멸',34]],
    decision:'초반의 빠른 팽창'
  }
};
const smokeDetail={
  grain:{
    label:'표면의 작은 결',mark:20,titles:['작은 결 유지','작은 결 제거'],
    question:'어느 쪽 연기 표면이 더 자연스럽나요?',
    help:'얇은 잔연기는 양쪽에 남겼습니다. 19~25번에 봉우리의 밝은 면과 가장자리에 보이는 작은 굴곡을 비교하세요.',
    events:[['팽창',13],['봉우리',20],['상승',25],['소멸',32]],
    decision:'표면의 작은 결'
  },
  wisps:{
    label:'얇은 잔연기',mark:25,titles:['잔연기 유지','잔연기 제거'],
    question:'어느 쪽이 더 자연스럽게 피어오르나요?',
    help:'표면의 작은 결은 양쪽에 남겼습니다. 24~32번에 덩어리 양옆에서 얇게 말려 올라가는 연기를 보세요.',
    events:[['팽창',13],['상승',21],['잔연기',25],['풀림',29],['소멸',32]],
    decision:'말려 올라가는 잔연기'
  }
};
export const smokeGroups={timing:smokeTiming,detail:smokeDetail};
export const smokeVariants={...smokeTiming,...smokeDetail};
const whiteCentre={
  label:'흰 중심',titles:['흰 중심 유지','노란색까지만 사용'],mark:3,
  preference:'더 뜨거워 보이는 쪽',decision:'불길 중심의 흰빛'
};
const glowingDots={
  label:'불씨',titles:['불씨 유지','불씨 제거'],mark:16,
  decision:'불길이 사라진 뒤 남는 불씨'
};
export const flameVariants={
  'flame-rim':{
    label:'실루엣',scene:'경계 보정',mark:6,titles:['갈래 유지','갈래 제거 · 경계 보정'],
    question:'어느 쪽 불길이 더 자연스럽게 터져 나오나요?',
    help:'5~10번에 바깥으로 뻗는 불끝을 보세요. 오른쪽은 갈래를 뺀 자리에 주변 불길처럼 어두워지는 가장자리를 그렸습니다.',
    decision:'바깥으로 뻗는 갈래'
  },
  'flame-shape':{
    scene:'경계 보정 전 · 이전 실험',
    label:'실루엣',mark:8,titles:['갈래 유지','바깥 갈래 제거'],
    question:'어느 쪽 불길이 더 자연스럽게 터져 나오나요?',
    help:'이전 실험입니다. 오른쪽에 밝은 단면이 보일 수 있습니다. 비교 조건에서 경계 보정을 선택하면 같은 모양에서 경계색만 바뀝니다.',
    decision:'바깥으로 뻗는 갈래'
  },
  'flame-flow':{
    label:'안쪽 결',scene:'외곽과 틈 유지',mark:12,titles:['안쪽 결 이동','안쪽 결 고정'],
    question:'불길 안쪽의 색이 어느 쪽에서 더 자연스럽게 흐르나요?',
    help:'5~14번에 밝은 면 안에서 색이 흐르는 모습을 보세요. 외곽과 틈은 양쪽이 같습니다. 오른쪽은 색을 정하는 결을 8번에 고정했습니다.',
    decision:'안쪽 명암을 만드는 결의 이동'
  },
  'flame-motion':{
    scene:'외곽과 틈도 변경 · 이전 실험',
    label:'움직임',mark:10,titles:['안쪽 결 이동','안쪽 결 고정'],
    question:'어느 쪽 불길의 움직임이 더 자연스럽나요?',
    help:'이전 실험입니다. 오른쪽은 결의 이동과 함께 외곽과 틈도 달라집니다. 비교 조건에서 외곽과 틈 유지를 선택하면 안쪽 명암만 비교할 수 있습니다.',
    decision:'불길 안쪽 결의 이동'
  },
  'flame-timing':{
    label:'팽창 속도',mark:5,titles:['초반에 빠르게 팽창','고르게 팽창'],
    question:'어느 쪽이 더 자연스럽게 퍼지나요?',
    help:'1~7번에 처음 퍼지는 속도를 보세요. 8번부터는 두 그림이 같습니다.',
    decision:'초반의 빠른 팽창'
  },
  'flame-shade':{
    ...whiteCentre,scene:'불길만 · 34장',mark:4,
    question:'불길만 봤을 때 어느 쪽 중심이 더 뜨겁게 보이나요?',
    help:'2~10번에 중심의 흰빛을 보세요. 오른쪽은 가장 밝은 두 색만 연노랑으로 낮췄습니다. 전체 조합에서도 섬광과 함께 확인해 보세요.'
  },
  'burst-white':{
    ...whiteCentre,scene:'전체 조합 · 60장',full:true,
    question:'섬광이 켜져도 어느 쪽 불길이 더 뜨겁게 보이나요?',
    help:'2~10번에 섬광 속 중심을 보세요. 오른쪽은 불길의 가장 밝은 두 색만 연노랑으로 낮췄습니다. 섬광과 불티, 연기는 같습니다.'
  },
  'flame-material':{
    label:'갈라짐',mark:14,titles:['타면서 틈이 벌어짐','틈이 커지지 않음'],
    question:'어느 쪽이 더 자연스럽게 갈라지며 식나요?',
    help:'10~17번에 불길 안쪽이 비는 과정을 보세요. 오른쪽도 가장자리부터 색이 식고 불길이 사라집니다.',
    decision:'타면서 벌어지는 틈'
  },
  'flame-detail':{
    ...glowingDots,scene:'불길만 · 34장',
    question:'큰 불이 꺼진 뒤 어느 쪽이 더 자연스럽나요?',
    help:'14~24번에 남는 작은 불씨를 보세요. 오른쪽은 큰 불이 꺼지면 화면이 빕니다. 연기 속에서의 쓰임은 전체 조합에서 따로 판단하세요.'
  },
  'burst-embers':{
    ...glowingDots,scene:'전체 조합 · 60장',full:true,mark:18,
    question:'불길이 연기로 이어질 때 어느 쪽이 더 자연스럽나요?',
    help:'14~24번에 연기 속 작은 불씨가 어떻게 식는지 보세요. 오른쪽도 연기에 비친 잔열과 밖으로 날아가는 불티를 유지했습니다.'
  }
};
// The first view in each row is the tab default. Each condition keeps its
// own URL and review key, including the two earlier comparisons.
export const flameGroups=[
  ['flame-rim','flame-shape'],['flame-flow','flame-motion'],['flame-timing'],
  ['flame-shade','burst-white'],['flame-material'],['flame-detail','burst-embers']
];
export const isFlameVariant=axis=>Object.hasOwn(flameVariants,axis);
export const studies={
  smoke:{
    label:'연기',frames:41,mark:17,events:[['발생',4],['팽창',13],['상승',23],['소멸',32]],
    titles:['원본 연막','뭉게연기','새 연기'],
    question:'솟아오르는 동안 어느 쪽이 더 입체적이고 자연스럽나요?',
    help:'원본 연막은 크기와 움직임을 참고하세요. 뭉게연기와 새 연기는 모두 1.35초입니다. 퍼지는 방향과 마지막에 풀리는 모양을 보세요.',
    cuts:[
      [17,'이전 비교는 오른쪽의 바깥 굴곡과 안쪽 음영을 함께 줄였습니다. 굴곡만 보려면 안쪽 명암도 줄이기를 꺼 주세요.'],
      [25,'회전과 바람, 뒤늦게 치솟는 움직임을 뺐습니다. 위로 말려 올라가는 느낌이 남나요?'],
      [7,'이전 실험은 오른쪽 덩어리를 동시에 시작하고 고르게 키웁니다. 비교 항목에서 발생 시점과 팽창 속도를 따로 볼 수 있습니다.'],
      [22,'움직임과 투명도는 같습니다. 오른쪽은 한 색으로 그렸습니다. 22~24번에 앞쪽 덩어리와 뒤에서 솟는 연기가 구분되나요?'],
      [32,'오른쪽은 가장자리가 풀리는 과정과 얇은 잔연기를 함께 뺐습니다. 잔연기를 유지하려면 소멸만 비교를 선택하세요.'],
      [24,'이전 실험은 오른쪽에서 표면의 결을 없애고 잔연기도 뺐습니다. 비교 항목에서 둘을 따로 볼 수 있습니다.']
    ]
  },
  fire:{
    label:'불 폭발',frames:34,mark:8,events:[['섬광',2],['팽창',7],['분열',13],['잔열',23]],
    titles:['이전 열기 실험','이전 독립 불꽃','새 불 폭발'],
    question:'한 번의 타격 뒤에 불길과 연기가 구분되나요?',
    help:'세 장면 모두 34장입니다. 이전 두 실험과 새 시안의 불끝, 정점 뒤 밝기, 불티와 연기를 비교하세요.',
    cuts:[
      [7,'바깥으로 갈라지는 불길을 빼고 둥근 몸체만 남깁니다. 진행 방향이 또렷한가요?'],
      [12,'불길의 휘어짐과 상승, 불티의 낙하를 줄였습니다. 움직임에 힘이 남나요?'],
      [5,'팽창을 일정하게 하고 정점 뒤 빛을 천천히 줄입니다. 타격이 길어지나요?'],
      [9,'불과 연기를 각각 한 색으로 그립니다. 빛이 줄어도 열이 모인 곳이 보이나요?'],
      [15,'불길 속이 타서 뚫리는 과정과 연기가 찢어지는 과정을 뺐습니다. 불이 어떻게 식나요?'],
      [10,'가는 불티와 잔결을 뺐습니다. 타격과 불의 방향이 달라지나요?']
    ]
  }
};
export const combination={
  titles:['기존 폭발 · 34장','조합 보완 · 60장'],headings:['이전','신규'],
  len:clipLength,mark:15,
  events:[['섬광',2],['팽창',9],['전환',15],['잔열',19],['상승',30],['소멸',46]],
  question:'불길이 있던 자리에서 연기가 이어지나요?',
  layers:{
    all:['전체','중심 아래까지 퍼진 불이 식는 과정을 보세요. 두 시안의 섬광을 맞추고 34장 뒤에는 보완 시안만 이어서 재생합니다.'],
    fire:['불만','불티를 빼고 불길과 섬광만 표시합니다. 끝에서 중심으로 식는 순서를 보세요.'],
    smoke:['연기만','불이 비추는 색은 유지합니다. 중심 아래가 채워지고 온기가 빠지는지 보세요.'],
    embers:['불티만','두 시안의 불티 경로와 수명은 같습니다. 불티가 사라진 뒤에는 화면이 비어 있습니다.']
  }
};
export const isCombination=axis=>axis==='combine'||axis==='cooling';
export const fireOnlyAxis=axis=>axis==='flame'||isFlameVariant(axis)||isCombination(axis);

// Preserve native resolution, buffers and colours when aligning the pivots.
function centre(origin,src,x,y){
  const out=createFrame(width,height,-cx,-origin);
  const offset=(origin-y)*width+(cx-x);
  for(let row=0;row<src.h;row++)for(const name of ['color','light'])
    out[name].set(src[name].subarray(row*src.w,(row+1)*src.w),offset+row*width);
  return out;
}

// Isolated pairs use only ink. The two full-scene checks keep the flash
// and the complete 60-frame handoff to smoke at the same playback rate.
function flameSession(seed,axis){
  const spec=flameVariants[axis],full=spec?.full;
  const draw=coolingBurst(seed,softReveal),len=full?clipLength:studies.fire.frames;
  const variant=spec&&!full?reducedFlame(seed,axis):null;
  const composed=full?coolingBurst(seed,softReveal,axis):null;
  const cache=new Map();
  function previous(n){
    const part=standalone('burst','fire',seed,n);
    return centre(ground.fire,structureFrame(part,'flame','fire'),part.pivot.x,part.pivot.y);
  }
  function read(n){
    if(!Number.isInteger(n)||n<0||n>=len)throw RangeError('Invalid frame');
    if(cache.has(n))return cache.get(n);
    const chosen=draw(n,full?'all':'fire');
    if(!full)chosen.light.fill(0);
    let frames;
    if(full)frames=[chosen,composed(n)];
    else if(variant)frames=[chosen,variant(n,chosen)];
    else frames=[previous(n),chosen];
    const result={frames,ticks:[n,n]};
    cache.set(n,result);
    return result;
  }
  const events=full?combination.events:[['발생',2],['팽창',8],['분열',13],['식는 순간',17],['남은 불씨',23]];
  if(spec)return {len,read,events,headings:['기준','비교'],...spec};
  return {
    len,read,mark:8,headings:['비교','신규'],titles:['이전 독립 불꽃','새 불길과 불씨'],
    question:'어느 쪽 불길이 더 자연스럽게 뻗고 식나요?',
    help:'연기와 섬광, 밖으로 튀는 불티를 뺐습니다. 5~10번의 불끝과 12~19번에 불길이 갈라지며 줄어드는 모습을 보세요.',
    events
  };
}
function combinationSession(seed,reveal,cooling){
  const draw=cooling?coolingBurst(seed,reveal):aerialBurst(seed,reveal);
  const blank=createFrame(width,height,-cx,-ground.fire);
  const reference=reveal?aerialBurst(seed,cooling?reveal:undefined):null;
  // Keep at most one pair of clips in memory, even when inspecting layers.
  const cache=new Map();
  let currentLayer;
  function read(n,layer='all'){
    if(!Number.isInteger(n)||n<0||n>=clipLength||!fireLayers.includes(layer))
      throw RangeError('Invalid composition frame');
    if(currentLayer!==layer){cache.clear();currentLayer=layer}
    if(cache.has(n))return cache.get(n);
    const previous=reference!==null||n<studies.fire.frames;
    const left=reference?reference(n,layer):previous?firePass(n,seed,layer):blank;
    const result={
      frames:[left,draw(n,layer)],
      ticks:[previous?n:null,n]
    };
    cache.set(n,result);
    return result;
  }
  if(!reference)return {...combination,read};
  if(cooling)return {...combination,read,mark:18,
    titles:['전환 조절 · 60장','불씨와 잔열 · 60장'],headings:['기준','시안'],
    question:'불길이 연기 속 불씨로 이어지나요?',
    events:[['섬광',2],['팽창',9],['전환',14],['불씨',18],['잔열',24],['소멸',46]],
    layers:{
      all:['전체','양쪽에 같은 전환 시간을 적용합니다. 14~24번에 불이 한 번만 터지고 연기 안에서 서서히 식는지 보세요.'],
      smoke:['연기만','불길을 숨겨도 연기에 비친 온기는 남습니다. 큰 덩어리와 작은 갈래가 다른 때에 올라오는지 보세요.'],
      fire:['불만','오른쪽은 불길과 그 자리에 남은 불씨입니다. 밝은 불끝이 적갈색 점으로 줄어드는 과정을 보세요.'],
      embers:['불티만','밖으로 튀는 불티는 그대로입니다. 연기 속에 남는 불씨는 불만 보기에서 확인하세요.']
    }};
  return {...combination,read,mark:14,
    titles:['개선판 · 60장','전환 조절 · 60장'],headings:['기준','시안'],
    question:'불이 식으면서 연기가 자연스럽게 드러나나요?',
    layers:{
      all:['전체','같은 폭발에서 연기가 나타나는 시점과 속도만 바꿉니다. 10~20번에 불과 연기가 어떻게 겹치는지 보세요.'],
      smoke:['연기만','연기가 처음 보이는 정도와 진해지는 속도를 비교하세요. 이동 경로와 사라지는 때는 같습니다.'],
      fire:['불만','두 화면의 불길과 섬광은 같습니다. 연기 조절 결과는 전체 또는 연기만 보기에서 확인하세요.'],
      embers:['불티만','불티의 경로와 수명은 같습니다. 연기 조절 결과는 전체 또는 연기만 보기에서 확인하세요.']
    }};
}
export function session(key,axis,align,seed,reveal){
  if(key==='fire'&&(axis==='flame'||isFlameVariant(axis))&&align==='start'&&validSeed(seed)&&reveal===undefined)
    return flameSession(seed,axis);
  if(key==='fire'&&isCombination(axis)&&align==='start'&&validSeed(seed)){
    const cooling=axis==='cooling';
    return combinationSession(seed,cooling&&reveal===undefined?softReveal:reveal,cooling);
  }
  if(!Object.hasOwn(studies,key)||!validSeed(seed)||
    (axis!=='all'&&!validCut(key,axis))||!['start','end','phase'].includes(align))throw RangeError('Invalid comparison');
  const spec=studies[key],all=axis==='all',smoke=key==='smoke',cut=axes.indexOf(axis);
  const origin=ground[key],len=spec.frames;
  const cache=new Map();
  let fx,at=-1,project;
  if(smoke&&all){
    const s=materialById('part-smoke');
    const options=Object.fromEntries(s.options.map(o=>[o.key,o.default]));
    project=materialProject({id:'studio-smoke',effect:s.id,options,duration:s.duration},seed);
  }
  function original(n){
    if(!fx||n<at){fx=createFx(reference,{seed});at=0}
    while(at<n){fx.update(1/30);at++}
    const [x,y]=reference.meta.origin;
    const f=createFrame(...reference.meta.size,-x,-y);
    fx.draw(f);
    return centre(origin,f,...reference.meta.origin);
  }
  function read(n){
    if(!Number.isInteger(n)||n<0||n>=len)throw RangeError('Invalid frame');
    if(cache.has(n))return cache.get(n);
    const full=paintStudy(key,n,seed);
    let frames,ticks;
    if(!all){
      frames=[full,paintStudy(key,n,seed,axis)];
      ticks=[n,n];
    }else if(smoke){
      // 29 is ignition. 144 is the last visible frame of the reference.
      const tick=align==='phase'?29+Math.round((144-29)*n/(len-1)):align==='end'?144-(len-1)+n:29+n;
      const studio=renderProject(project,n/30,{planesOnly:true}).frame;
      frames=[original(tick),centre(origin,studio,studio.w/2,studio.h/2),full];
      ticks=[tick,n,n];
    }else{
      const part=standalone('burst','fire',seed,n);
      const prior=v=>centre(origin,structureFrame(part,v),part.pivot.x,part.pivot.y);
      frames=[prior('heated'),prior('flame'),full];
      ticks=[n,n,n];
    }
    const result={frames,ticks};
    cache.set(n,result);
    return result;
  }
  if(all)return {len,read,titles:spec.titles,headings:['참고',smoke?'현재':'참고','신규'],
    mark:smoke&&align==='end'?30:spec.mark,question:spec.question,help:spec.help};
  const headings=['기준','비교'];
  if(smoke&&Object.hasOwn(smokeVariants,axis))return {len,read,headings,...smokeVariants[axis]};
  if(axis==='contour')return {
    len,read,headings,mark:29,titles:['굴곡 있는 윤곽','둥근 윤곽'],
    question:'어느 쪽 윤곽이 더 자연스러운 연기처럼 보이나요?',
    help:'오른쪽은 연기 덩어리의 큰 굴곡을 줄였습니다. 20~30번에 위로 솟는 부분과 양옆 덩어리의 윤곽을 보세요.',
    events:[['팽창',13],['봉우리',20],['상승',23],['옆면',29],['소멸',34]]
  };
  if(axis==='dissolve')return {
    len,read,headings,mark:34,titles:['풀리며 사라짐','형태를 유지하며 옅어짐'],
    question:'어느 쪽 연기가 더 자연스럽게 사라지나요?',
    help:'움직임과 명암, 얇은 잔연기는 양쪽에 그대로 뒀습니다. 30~36번에 덩어리 가장자리와 안쪽이 어떻게 사라지는지 보세요.',
    events:[['팽창',13],['상승',23],['소멸 초반',30],['소멸 중반',34],['마지막 흔적',37]]
  };
  const [mark,help]=spec.cuts[cut];
  return {len,read,headings,mark,help,titles:[spec.titles[2]+' · 완성판',axisNames[cut]+' 줄인 판'],
    question:axisNames[cut]+'을 줄여도 '+(smoke?'연기의 깊이가 남나요?':'불길에 힘이 느껴지나요?')};
}
