import {isCombination} from './study-model.js';

const $=id=>document.getElementById(id);
const items={space:'불길 아래의 연기',transition:'연기 전환',heat:'잔열'};
const decisions=['미판정','유지','수정 후 재검토','의도한 예외','보류'];
const pct=x=>(100*x).toFixed(1)+'%';
function element(tag,text){
  const el=document.createElement(tag);
  el.textContent=text;
  return el;
}
function describe(key,m){
  if(key==='space'){
    if(!m.total)return '중심 아래에 비교할 불길이 없습니다.';
    return m.peak+'번의 아래쪽 불길 '+m.total+'칸 중 28번까지 연기가 지난 곳은 '+m.hits+'칸 ('+pct(m.hits/m.total)+')입니다.';
  }
  if(key==='heat'){
    if(m.reason==='insufficient')return '남은 연기에서 비교할 만큼 넓은 온기가 없습니다.';
    return (m.frame-1)+'→'+m.frame+'번에 따뜻한 면이 '+m.before+'칸에서 '+m.after+'칸으로 '+
      (m.drop>0?pct(m.drop)+' 줄었습니다.':'유지되거나 늘었습니다.');
  }
  const intro={rush:'연기가 한꺼번에 짙어졌습니다.',flash:'가산광이 다시 강해졌습니다.',
    cover:'어두운 연기가 밝은 배경을 가렸습니다.',steady:'급격한 점등이나 연기 전환이 감지되지 않았습니다.'};
  return intro[m.reason]+' 팽창 최대 '+m.peak+'칸 · '+m.frame+'번 변화 '+m.changed+
    '칸 (밝아짐 '+m.brighter+' · 어두워짐 '+m.darker+').';
}
function badge(key,m){
  if(m.warn)return '확인 필요';
  if(key==='space'&&!m.total||m.reason==='insufficient')return '표본 부족';
  return m.reason==='cover'?'배경 가림':'경고 없음';
}

export function qualityChecks({enabled,sync,inspect}){
  const section=$('checks'),toggle=$('checkToggle'),results=$('checkResults');
  const status=$('checkStatus'),note=$('checkNote'),download=$('checkDownload');
  const drafts=new Map();
  let context,worker,timer,record,storageKey,findings;
  const address=()=>{const u=new URL(location.href);u.searchParams.delete('shuffle');return u.href};
  function save(){
    record.note=note.value;
    drafts.set(storageKey,record);
    try{
      localStorage.setItem(storageKey,JSON.stringify(record));
      status.textContent='이 조건의 판정을 저장했어요.';
    }catch{
      status.textContent='임시 저장 중 · 닫기 전에 점검표를 내려받으세요.';
    }
  }
  function render(pair){
    findings=pair;
    const {axis,seed,bg,reveal,titles}=context;
    storageKey='pixel-studio:a6:v1:'+JSON.stringify([axis,seed,bg,reveal?.delay,reveal?.rise]);
    record=drafts.get(storageKey);
    if(!record){
      try{record=JSON.parse(localStorage.getItem(storageKey))}catch{/* optional local storage */}
    }
    if(!record||typeof record!=='object'||Array.isArray(record))record={};
    note.value=typeof record.note==='string'?record.note.slice(0,500):'';
    results.replaceChildren();
    pair.forEach((side,i)=>{
      const group=document.createElement('div');
      group.append(element('h3',titles[i]));
      for(const [key,name] of Object.entries(items)){
        const m=side[key],id=i+'-'+key;
        const row=document.createElement('div'),head=document.createElement('div');
        row.className='finding';
        row.dataset.check=key;
        head.className='row';
        const label=element('span',badge(key,m));
        label.className=m.warn?'warn':'info';
        head.append(element('strong',name),label);
        const actions=document.createElement('div');
        actions.className='row';
        const jump=element('button',m.frame+'번 보기');
        jump.onclick=()=>inspect(i,key,m.frame);
        const select=document.createElement('select');
        select.setAttribute('aria-label',titles[i]+' · '+name+' 판정');
        for(const value of decisions)select.add(new Option(value,value));
        if(decisions.includes(record[id]))select.value=record[id];
        select.onchange=()=>{record[id]=select.value;save()};
        actions.append(jump,select);
        row.append(head,element('p',describe(key,m)),actions);
        group.append(row);
      }
      results.append(group);
    });
    status.textContent='판정은 시드·배경·전환 조건별로 이 브라우저에 저장됩니다.';
    $('checkActions').hidden=false;
  }
  note.oninput=save;
  download.onclick=()=>{
    const {titles,seed,bg,reveal}=context;
    const lines=['# A-6 공중 폭발 점검표','',address(),'',
      '시드 '+seed+' · 배경 '+bg+' · 30fps'+(reveal?' · 지연 '+reveal.delay+'장 · 전환 '+reveal.rise+'장':'')];
    findings.forEach((side,i)=>{
      lines.push('','## '+titles[i],'');
      for(const [key,name] of Object.entries(items)){
        const m=side[key],value=record[i+'-'+key];
        lines.push('- '+name+' · '+badge(key,m)+' · '+describe(key,m)+' · 제작자 판정 '+(decisions.includes(value)?value:decisions[0]));
      }
    });
    lines.push('','## 관찰 구간과 판단 이유','','    '+(note.value.trim()||'미기록'),'');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));
    link.download='a6-'+context.axis+'-'+seed+'-'+bg+'.md';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  };
  function refresh(){
    clearTimeout(timer);
    worker?.terminate();
    const supported=isCombination(context.axis);
    toggle.hidden=!supported;
    section.hidden=!supported||!enabled;
    toggle.setAttribute('aria-expanded',String(!section.hidden));
    toggle.textContent=section.hidden?'품질 점검 열기':'품질 점검 닫기';
    if(section.hidden)return;
    results.replaceChildren();
    $('checkActions').hidden=true;
    status.textContent='양쪽의 불길과 연기, 배경을 확인하고 있어요…';
    // Debounce slider edits and discard late replies from a previous seed.
    const requested=context;
    timer=setTimeout(()=>{
      const fail=()=>{if(context===requested)status.textContent='점검하지 못했어요. 점검을 닫고 다시 열어 주세요.'};
      try{
        const job=new Worker(new URL('./check-worker.js',import.meta.url),{type:'module'});
        worker=job;
        job.onmessage=e=>{
          job.terminate();
          if(context===requested&&worker===job)render(e.data);
        };
        job.onerror=()=>{job.terminate();if(worker===job)fail()};
        job.postMessage(requested);
      }catch{fail()}
    },100);
  }
  toggle.onclick=()=>{
    enabled=!enabled;refresh();sync();
    if(enabled)section.scrollIntoView({block:'nearest'});
  };
  return {
    update(next){context=next;refresh()},
    write(url){
      if(section.hidden)url.searchParams.delete('checks');
      else url.searchParams.set('checks','1');
    }
  };
}
