import * as second from './round4b.js';
import {baselineClip,thirdClip,revisions} from './take3.js';
import {showSummary as summary} from './round4.js';

export const conditions=second.conditions;
export const question=material=>revisions[material].question;

export function makeTrials(mode='compare',random=Math.random){
  return second.makeTrials(mode,random).map(t=>({...t,take:3,reference:revisions[t.material].reference}));
}

function validate(t){
  const edit=revisions[t.material];
  if(!edit||t.take!==3||t.reference!==edit.reference||!['base','change'].includes(t.left)||
      !['base','change'].includes(t.right)||t.type!==(t.left===t.right?'same':'study')){
    throw Error('Invalid third comparison');
  }
}

export function clipFor(trial){
  validate(trial);
  const {material,seed}=trial;
  return second.pairedFrames(trial,()=>baselineClip(material,seed),()=>thirdClip(material,seed));
}

export function report(profile,results){
  for(const t of results){
    validate(t);
    if(t.answer==='different'&&!['left','right','tie','unsure'].includes(t.trait)){
      throw Error('Missing trait choice');
    }
  }
  const output=second.motionReport(profile,results,3);
  const {comparison}=output.summary;
  for(const row of Object.values(comparison))row.trait={base:0,change:0,tie:0,unsure:0};
  for(const t of results){
    if(t.type!=='study'||t.answer!=='different')continue;
    const choice=t.trait==='left'||t.trait==='right'?t[t.trait]:t.trait;
    comparison[t.material].trait[choice]++;
  }
  return output;
}

export function setup(){
  second.setup();
  const $=s=>document.querySelector(s);
  document.title='움직임 판별 · 4단계 3차 | Pixel VFX Studio';
  $('header small').textContent='PIXEL VFX STUDIO　/　재질 연구 04　·　3차';
  $('.steps div:last-child strong').textContent='02　움직임과 모양';
  $('.steps div:last-child p').textContent='차이가 보일 때만 움직임과 모양을 따로 골라 주세요. 답이 서로 달라도 괜찮아요.';
  $('#links a').textContent='3차 시안과 기준 보기';
  $('#links a').href='./motion.html?study=4c';
}

export function showSummary(output,append,persist){
  summary(output,append,persist,revisions);
  // Ask about the shared style after all pairs, without suggesting a verdict.
  const label=append('label','이번 얼음의 그림체가 원하는 느낌에 맞았나요? ');
  const style=document.createElement('select');
  style.id='ice-style';
  style.add(new Option('선택 안 함',''));
  for(const word of ['잘 맞아요','조정이 필요해요','잘 모르겠어요'])style.add(new Option(word,word));
  style.value=output.iceStyle??'';
  style.onchange=()=>{
    if(style.value)output.iceStyle=style.value;
    else delete output.iceStyle;
    persist();
  };
  label.append(style);
}
