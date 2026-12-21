import {fps} from '../electric-study/bolt.js';
import {studies,motionClip,sourceClip} from './studies.js';
import {materials,nativeSize,pauseFrames} from './trials.js';

function shuffle(items,random){
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [items[j],items[i]]=[items[i],items[j]];
  }
  return items;
}

export const conditions={
  mono:{mono:true,unlit:true,neutral:true},
  color:{mono:false,unlit:true,neutral:true},
  game:{mono:false,unlit:false}
};

// Keep the seed linked to its source even if the first study is reordered.
export const sourceSeeds={
  'fire/flame-pillar':53,'water/geyser':71,'ice/ice-spikes':79,'explosions/smoke-bomb':61
};

export function makeTrials(mode='all',random=Math.random,seeds=sourceSeeds){
  if(!['all','identify','compare'].includes(mode))throw RangeError('Unknown trial mode');
  const out=[];
  if(mode!=='compare'){
    const sources=materials.filter(m=>Object.hasOwn(seeds,m.id)).map(m=>({
      ...m,kind:'identify',variant:'base',seed:seeds[m.id],frames:45
    }));
    const mono=shuffle(sources.slice(),random);
    // Keep at least one intervening clip between the two fire versions.
    const fire=sources.find(m=>m.id===studies.fire.id);
    const place=mono.indexOf(fire)<2?mono.length:0;
    mono.splice(place,0,{...fire,label:'화염 기둥 보완 시안',variant:'change'});
    for(const item of mono)out.push({...item,condition:'mono'});
    for(const item of shuffle(sources,random))out.push({...item,condition:'color'});
  }
  if(mode!=='identify'){
    const pairs=[];
    for(const [material,s] of Object.entries(studies)){
      function pair(type,seed,left,right){
        pairs.push({kind:'compare',condition:'game',material,type,seed,start:s.start,frames:s.frames,left,right});
      }
      const order=random()<.5?['base','change']:['change','base'];
      pair('study',s.seed,order[0],order[1]);
      pair('study',s.other,order[1],order[0]);
      pair('same',s.seed,order[0],order[0]);
      const swap=random()<.5;
      pair('hold',s.other,swap?'hold':'base',swap?'base':'hold');
    }
    out.push(...shuffle(pairs,random));
  }
  return out;
}

export function clipFor(trial){
  const {seed,material,frames}=trial;
  if(trial.kind==='identify'){
    const clip=trial.variant==='change'?motionClip('fire',seed,'change'):
      sourceClip(trial.id,seed,trial.start,frames);
    return clip.map(f=>[f]);
  }
  const base=motionClip(material,seed,'base');
  const changed=[trial.left,trial.right].includes('change')?motionClip(material,seed,'change'):null;
  // Freeze a moving interval for half a second. This is a check for
  // detecting a conspicuous difference, never a preference measurement.
  const frame=(v,i)=>v==='change'?changed[i]:base[v==='hold'&&i>=8&&i<23?7:i];
  return Array.from({length:frames},(_,i)=>[frame(trial.left,i),frame(trial.right,i)]);
}

export function report(profile,results){
  const identification={},comparison={};
  for(const r of results){
    if(r.kind==='identify'){
      const row=identification[r.condition]??={total:0,correct:0,unsure:0};
      row.total++;
      if(r.answer===r.target)row.correct++;
      if(r.answer==='모르겠음')row.unsure++;
      continue;
    }
    const row=comparison[r.material]??={same:null,hold:null,detected:0,missed:0,unsure:0,base:0,change:0,tie:0};
    if(r.type!=='study'){
      if(!['same','hold'].includes(r.type))throw Error('Unknown control');
      row[r.type]=r.answer;
    }else if(r.answer==='different'){
      row.detected++;
      if(r.preference==='tie')row.tie++;
      else if(['left','right'].includes(r.preference))row[r[r.preference]]++;
      else throw Error('Missing choice');
    }else if(r.answer==='same')row.missed++;
    else row.unsure++;
  }
  return {schema:'pixel-studio/material-review@3',stage:4,profile,
    settings:{fps,pauseFrames,nativeSize,conditions,holdStart:8,holdEnd:22},
    results,summary:{identification,comparison},decisions:{}};
}

export function setup(){
  const el=s=>document.querySelector(s);
  const words=(s,t)=>{el(s).textContent=t};
  words('header small','PIXEL VFX STUDIO　/　재질 연구 04');
  words('.steps div:first-child span','9편');
  words('.steps div:first-child p','흑백 5편을 보고 색을 넣은 4편을 봅니다. 빛 번짐은 꺼져 있어요.');
  words('.steps div:last-child span','12쌍');
  words('.steps div:last-child p','두 영상에서 차이가 보일 때만 더 자연스러운 쪽을 골라 주세요.');
  words('#links a','세 재질 비교 화면');
  el('#links a').href='./motion.html';
  words('#intro .tip','이 탭에서 새로고침하면 제출한 답부터 이어집니다. 탭을 닫기 전에 결과를 저장하세요.');
}

const control={same:'같음',different:'다름',unsure:'모름'};
export function showSummary(output,append,persist,revisions){
  const {identification,comparison}=output.summary;
  for(const [id,row] of Object.entries(identification)){
    append('h2',id==='mono'?'흑백 · 가산광 끄기':'색 복원 · 가산광 끄기');
    append('p',`${row.total}개 중 ${row.correct}개 일치 · 모름 ${row.unsure}개`);
    for(const r of output.results.filter(r=>r.kind==='identify'&&r.condition===id)){
      append('p',r.label+'　→　'+r.answer);
    }
  }
  if(!Object.keys(comparison).length)return;
  append('h2','움직임 비교');
  const third=output.take===3;
  append('p',third?'같은 영상끼리의 응답은 선호 집계에서 제외했습니다. 불은 원본, 얼음과 연기는 2차가 기준입니다.':revisions?'재질마다 같은 영상 한 쌍을 제외하고 두 쌍의 응답을 집계했습니다. 불은 원본, 얼음과 연기는 기존 실험 A가 기준입니다.':
    '재질마다 같은 영상 한 쌍과 한쪽을 잠시 멈춘 한 쌍은 확인용이에요. 선호에는 실제 시안을 비교한 두 쌍만 반영합니다.');
  for(const [id,s] of Object.entries(studies)){
    const r=comparison[id];
    const labelBase=third?revisions[id].baseline:s.base;
    append('h2',labelBase+' · '+(revisions?output.take+'차 '+revisions[id].title:s.change));
    append('p','같은 쌍에서 '+control[r.same]+(revisions?'':' · 멈춤이 있는 쌍에서 '+control[r.hold]));
    append('strong',`시안 2쌍 중 차이 감지 ${r.detected}회 · 같음 ${r.missed}회 · 모름 ${r.unsure}회`);
    if(third&&r.detected){
      const trait=r.trait;
      append('p',`움직임 선호　기준 ${r.base} · 3차 ${r.change} · 비슷함 ${r.tie}`);
      append('p',`${revisions[id].trait}　기준 ${trait.base} · 3차 ${trait.change} · 비슷함 ${trait.tie} · 모름 ${trait.unsure}`);
    }else if(r.detected)append('p',`더 자연스러움　기존 ${r.base} · 보완 ${r.change} · 비슷함 ${r.tie}`);
    const label=append('label',s.name+'의 다음 방향 ');
    const select=document.createElement('select');
    const options=third?['판단 보류','비교 기준 유지','3차 시안 선택','추가 보완']:['판단 보류','원본 유지','일부 보완','별도 제작'];
    for(const word of options)select.add(new Option(word,word));
    select.value=output.decisions[id]??'판단 보류';
    select.onchange=()=>{output.decisions[id]=select.value;persist()};
    label.append(select);
  }
  append('p','방향은 선택 사항입니다. 응답이 실제 재료를 변경하지 않습니다.');
}
