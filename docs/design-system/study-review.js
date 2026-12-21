import {axes,axisNames,studies,validSeed,validReveal,isCombination,fireOnlyAxis,validCut,smokeVariants,flameVariants,isFlameVariant} from './study-model.js';

const $=id=>document.getElementById(id);
const backgrounds={dark:'어둡게',bright:'밝게',gray:'회색',arena:'전투장'};
const ranges={start:'발생부터',end:'끝 맞춤',phase:'비율 맞춤'};
const viewNames={all:'세 결과',combine:'조합 34장·60장',flame:'불길만 비교',dissolve:'소멸만 비교',contour:'실루엣 비교'};
const legacySmoke={shape:'실루엣과 명암 함께 줄이기',timing:'발생·팽창 함께 변경',detail:'표면 결·잔연기 함께 제거'};
const prefix='pixel-studio:a5:creation:v1:';
const code=c=>prefix+[c.key,c.axis,c.align,c.seed,c.bg].join('/')+
  (c.reveal?'/reveal/'+c.reveal.delay+'/'+c.reveal.rise:'');
function label(c){
  const smokeName=c.key==='smoke'&&(legacySmoke[c.axis]||smokeVariants[c.axis]?.label);
  const name=c.reveal?'연기 지연 '+c.reveal.delay+'장 · 전환 '+c.reveal.rise+'장':
    isFlameVariant(c.axis)?['불길',flameVariants[c.axis].label,flameVariants[c.axis].scene].filter(Boolean).join(' · '):
    smokeName||viewNames[c.axis]||axisNames[axes.indexOf(c.axis)];
  return [studies[c.key].label,c.axis==='cooling'?'불씨와 잔열':null,name,
    c.key==='smoke'&&c.axis==='all'?ranges[c.align]:null,'시드 '+c.seed,backgrounds[c.bg]].filter(Boolean).join(' · ');
}
function valid(c){
  if(c.axis==='cooling'||c.reveal!==undefined){
    if(!isCombination(c.axis)||!validReveal(c.reveal))return false;
  }
  const validView=fireOnlyAxis(c.axis)?c.key==='fire'&&c.align==='start':c.axis==='all'||validCut(c.key,c.axis);
  return Object.hasOwn(studies,c.key)&&validView&&Object.hasOwn(ranges,c.align)&&
    validSeed(c.seed)&&Object.hasOwn(backgrounds,c.bg)&&c.answers&&typeof c.answers==='object';
}
function fields({key,axis,reveal}){
  const variants=key==='smoke'?smokeVariants:flameVariants;
  if(Object.hasOwn(variants,axis)){
    const {label,titles,decision,preference}=variants[axis];
    return [
      ['noticed','차이가 보이나요?',['보임','안 보임','모르겠음']],
      ['preference',preference??'더 자연스러운 '+label,[...titles,'비슷함','모르겠음']],
      ['decision',decision,['유지','조건부 사용','생략','판단 보류']]
    ];
  }
  if(axis==='dissolve'||axis==='contour'){
    const contour=axis==='contour';
    return [
      ['noticed','차이가 보이나요?',['보임','안 보임','모르겠음']],
      contour?['preference','더 자연스러운 윤곽',['굴곡 있는 윤곽','둥근 윤곽','비슷함','모르겠음']]:
        ['preference','더 자연스러운 소멸',['풀리며 사라짐','형태를 유지하며 옅어짐','비슷함','모르겠음']],
      ['decision',contour?'덩어리의 큰 굴곡':'가장자리와 안쪽 풀기',['유지','조건부 사용','생략','판단 보류']]
    ];
  }
  if(axis==='flame'){
    const votes=['새 불길과 불씨','이전 독립 불꽃','비슷함','모르겠음'];
    return [
      ['spread','불끝이 뻗는 모습',votes],
      ['cooling','갈라지며 식는 과정',votes],
      ['preference','전체 선호',votes]
    ];
  }
  if(axis==='cooling'){
    const votes=['불씨와 잔열','전환 조절','비슷함','모르겠음'];
    return [
      ['impact','한 번의 타격감',votes],
      ['transition','불에서 연기로 이어짐',votes],
      ['warmth','온기가 사라지는 과정',votes],
      ['volume','연기 덩어리의 입체감',votes],
      ['preference','전체 선호',votes]
    ];
  }
  if(reveal){
    const votes=['전환 조절','개선판','비슷함','모르겠음'];
    return [
      ['onset','처음 나타나는 시점',votes],
      ['transition','진해지는 과정',votes],
      ['impact','폭발의 타격감',votes],
      ['preference','전체 선호',votes]
    ];
  }
  if(axis==='combine'){
    const votes=['조합 보완 60장','기존 폭발 34장','비슷함','모르겠음'];
    return [
      ['space','폭발 위아래 연결',votes],
      ['motion','퍼지다 떠오르는 움직임',votes],
      ['lighting','연기에 비치는 불빛',votes],
      ['brightness','불과 연기의 밝기 구분',votes],
      ['transition','식는 과정과 여운',votes],
      ['preference','전체 선호',votes]
    ];
  }
  const smoke=key==='smoke',all=axis==='all';
  const picks=all?(smoke?['새 연기','현재 뭉게연기']:['새 불 폭발','이전 독립 불꽃']):['완성판','줄인 판'];
  const votes=[...picks,'비슷함','모르겠음'];
  return [
    ['noticed','차이가 보이나요?',['보임','안 보임','모르겠음']],
    ['clarity',smoke?'연기다운 표현':'불길과 연기의 구분',votes],
    ['volume',smoke?'앞뒤 입체감':'한 번의 타격감',votes],
    ['natural','자연스러운 움직임',votes],
    ['preference','전체 선호',votes],
    ...(all?[]:[['decision','이 요소의 쓰임',['유지','조건부 사용','생략','판단 보류']]])
  ];
}
export function reviews(reopen){
  const form=$('form'),saved=new Map(),drafts=new Map();
  let active=null,watched=false,stored=true;
  try{
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(!k?.startsWith(prefix))continue;
      try{
        const c=JSON.parse(localStorage.getItem(k));
        if(valid(c)&&k===code(c))saved.set(k,c);
      }catch{/* Other feedback must remain readable even after a damaged entry. */}
    }
  }catch{stored=false}
  const answers=()=>Object.fromEntries(new FormData(form));
  function list(){
    const n=saved.size;
    $('count').textContent='저장한 평가 '+n+'건';
    $('export').disabled=!n;
    $('export').textContent='평가 '+n+'건 내려받기';
    $('history').replaceChildren(...[...saved.values()].sort((a,b)=>b.updated-a.updated).map(entry=>{
      const b=document.createElement('button');
      b.textContent=label(entry)+' · '+entry.answers.preference;
      b.onclick=()=>reopen(entry);
      return b;
    }));
  }
  function setup(context){
    const id=code(context);
    // Random playback can visit thousands of seeds. Keep edited drafts
    // only, including a deliberately cleared answer on a saved review.
    if(active){
      const last=code(active),values=answers();
      if(saved.has(last)||Object.values(values).some(Boolean))drafts.set(last,values);
      else drafts.delete(last);
    }
    active=context;
    watched=false;
    const item=saved.get(id),values=drafts.get(id)??item?.answers??{};
    $('fields').replaceChildren(...fields(context).map(([name,title,options])=>{
      const label=document.createElement('label'),s=document.createElement('select');
      label.textContent=title;s.name=name;s.required=true;
      s.add(new Option('선택해 주세요',''));
      for(const v of options)s.add(new Option(v,v));
      s.value=values[name]??'';label.append(s);return label;
    }));
    $('note').value=values.note??'';
    $('progress').textContent=label(active);
    const targets={onset:'처음 피어오르는 순서를',expansion:'부풀어 오르는 속도를',
      grain:'연기 표면의 작은 굴곡을',wisps:'덩어리 위로 퍼지는 잔연기를',
      dissolve:'두 연기가 사라지는 모습을',flame:'이전 독립 불꽃과 새 불길을',
      contour:'두 연기의 바깥 윤곽을',all:active.key==='smoke'?'뭉게연기와 새 연기를':'이전 독립 불꽃과 새 불 폭발을'};
    const target=flameVariants[active.axis]?.full?'연기와 섬광을 포함한 두 조합을':
      isFlameVariant(active.axis)?'선택한 불길과 비교판을':targets[active.axis]??'완성판과 줄인 판을';
    $('help').textContent=active.reveal?
      '전체를 1배 정속으로 비교하세요. 지연과 전환 시간별로 평가를 따로 저장합니다.':active.axis==='combine'?
      '전체를 1배 정속으로 보고 더 자연스러운 쪽을 골라 주세요. 레이어를 바꿔도 같은 평가가 유지됩니다.':
      target+(active.align==='phase'?' 비교하세요. 원본 연막의 시간은 압축되어 있습니다.':' 1배 정속으로 비교하세요.')+' 조건별로 이 브라우저에 저장합니다.';
    $('status').textContent=!stored?'브라우저 저장 제한 · 닫기 전 평가를 내려받으세요.':item?'저장한 평가를 불러왔어요.':'이 조건에 저장한 평가가 없습니다.';
    $('save').textContent=item?'수정 저장':'평가 저장';
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const id=code(active),record={...active,answers:answers(),updated:Date.now(),watchedAtNativeSpeed:watched||!!saved.get(id)?.watchedAtNativeSpeed,
      zoomAtSave:Number($('zoom').value),speedAtSave:Number($('speed').value),singleAtSave:$('single').getAttribute('aria-pressed')==='true'};
    if(isCombination(active.axis)){
      record.layerAtSave=document.querySelector('#views [aria-pressed=true]').dataset.layer;
      record.guideAtSave=$('guide').checked;
    }
    saved.set(id,record);
    try{localStorage.setItem(id,JSON.stringify(record));stored=true}catch{stored=false}
    list();
    $('status').textContent=stored?'평가를 저장했어요.':'임시 보관 중 · 닫기 전에 내려받으세요.';
    $('save').textContent='수정 저장';
  };
  $('export').onclick=()=>{
    const data={version:1,study:'A-5-creation',type:'creator-review',entries:[...saved.values()]};
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    link.download='a5-creation-review.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  };
  list();
  return {setup,watched(){watched=true}};
}
