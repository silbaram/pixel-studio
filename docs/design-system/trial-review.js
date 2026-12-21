import {materials,trials,seeds} from './trial-cases.js';

const $=id=>document.getElementById(id);
const prefix='pixel-studio:a5:v1:';
const verdict=['시안이 더 좋음','비슷함','원본이 더 좋음','모르겠음'];
const clarity=['더 또렷함','비슷함','덜 또렷함','모르겠음'];

export function questions(trial){
  const fields=[
    ['difference','차이가 보이나요?',['보임','안 보임','모르겠음']],
    ['recognition',materials[trial.key].name+'의 재질감',clarity],
    ['similarity','A 화풍과의 유사성',['시안이 더 가까움','비슷함','원본이 더 가까움','모르겠음']],
    ['natural','움직임의 자연스러움',verdict]
  ];
  if(trial.key==='smoke')fields.push(['depth','입체감',clarity],['cartoon','카툰 느낌',['줄었음','비슷함','늘었음','모르겠음']]);
  if(trial.key==='ice')fields.push(['precision','얼음의 정교함',clarity]);
  if(trial.id==='density')fields.push(['density','반짝이 밀도 선호',verdict]);
  if(trial.id==='anchor')fields.push(['slip','표면에서 점이 미끄러지나요?',['줄었음','비슷함','늘었음','모르겠음']]);
  if(['fade','tail'].includes(trial.id))fields.push(['direction','흐름과 발생 위치',clarity]);
  if(trial.timing)fields.push(['hit','시안에서 느낀 타격',['한 번','여러 번','불분명','모르겠음']]);
  return fields;
}

export function setupReview(go){
  const form=$('form'),candidate=$('candidate'),entries=new Map(),drafts=new Map();
  let current=null,available=true,seen=false;
  try{
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(!k?.startsWith(prefix))continue;
      try{
        const entry=JSON.parse(localStorage.getItem(k)),trial=trials.find(t=>t.slug===entry.slug);
        if(trial?.options[entry.index]&&trial.ranges[entry.range]&&seeds.includes(entry.seed)&&entry.answers)
          entries.set(k,entry);
      }catch{/* Ignore records from unreadable exports. */}
    }
  }catch{available=false}
  const answer=()=>Object.fromEntries(new FormData(form));
  function preserve(){
    if(current)drafts.set(current.key,answer());
  }
  function display(records){
    const items=[...records.values()].sort((a,b)=>b.updated-a.updated);
    $('export').disabled=!items.length;
    $('export').textContent='평가 '+items.length+'건 내려받기';
    $('count').textContent=items.length+'건';
    $('history').replaceChildren(...items.map(entry=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=[entry.material,entry.name,entry.choice,entry.phase,'시드 '+entry.seed,entry.background].join(' · ');
      b.onclick=()=>go(entry);
      return b;
    }));
  }
  function restore(context){
    preserve();
    const {trial,seed,bg,range}=context;
    const index=Number(candidate.value),key=prefix+[trial.slug,index,seed,bg,range].join('/');
    current={context,index,key};
    const saved=entries.get(key),values=drafts.get(key)??saved?.answers??{};
    $('fields').replaceChildren(...questions(trial).map(([name,title,options])=>{
      const label=document.createElement('label'),select=document.createElement('select');
      label.textContent=title;
      select.name=name;
      select.required=true;
      select.add(new Option('선택해 주세요',''));
      for(const v of options)select.add(new Option(v,v));
      select.value=values[name]??'';
      label.append(select);
      return label;
    }));
    form.elements.note.value=values.note??'';
    $('save').textContent='시안 '+(index+1)+(saved?' 평가 수정 저장':' 평가 저장');
    $('status').textContent=saved?'저장한 평가를 불러왔습니다.':available?'이 브라우저에 저장됩니다.':'브라우저 저장이 제한됩니다. 평가 후 내려받으세요.';
  }
  candidate.onchange=()=>restore(current.context);
  form.onsubmit=e=>{
    e.preventDefault();
    const {context,index,key}=current,{trial,seed,bg,range}=context;
    const [phase,start,end]=trial.ranges[range];
    const item={
      slug:trial.slug,material:materials[trial.key].name,name:trial.name,choice:trial.options[index].label,index,
      seed,bg,background:$('bg').selectedOptions[0].text,phase,start,end,range,answers:answer(),
      watchedAtNativeSpeed:seen||Boolean(entries.get(key)?.watchedAtNativeSpeed),
      scaleAtSave:Number($('zoom').value),speedAtSave:Number($('speed').value),differenceAtSave:$('diff').checked,updated:Date.now()
    };
    entries.set(key,item);
    try{localStorage.setItem(key,JSON.stringify(item));available=true}catch{available=false}
    $('status').textContent=available?'평가를 저장했습니다.':'임시 보관 중입니다. 닫기 전에 평가를 내려받으세요.';
    $('save').textContent='시안 '+(index+1)+' 평가 수정 저장';
    display(entries);
  };
  $('export').onclick=()=>{
    const result={version:1,study:'A-5',type:'creator-review',entries:[...entries.values()]};
    const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url;link.download='a5-review.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  display(entries);
  return {
    setup(context,index=0){
      seen=false;
      candidate.replaceChildren(...context.trial.options.map(({label},i)=>new Option('시안 '+(i+1)+' · '+label,i)));
      candidate.value=index;
      restore(context);
    },
    watched(){seen=true}
  };
}
