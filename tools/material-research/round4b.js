import * as first from './round4.js';
import {motionClip} from './studies.js';
import {refinedClip,revisions} from './refinements.js';

export const conditions={game:first.conditions.game};

// Reuse the original two matched seeds per material and counterbalance
// sides. Keep the identical controls and drop the intentional pauses.
export function makeTrials(mode='compare',random=Math.random){
  if(mode!=='compare')throw RangeError('The second take compares motion only');
  return first.makeTrials(mode,random).filter(t=>t.type!=='hold').map(t=>({...t,take:2}));
}

export function clipFor(trial){
  const {take,material,seed,left,right}=trial;
  if(take!==2||![left,right].every(v=>v==='base'||v==='change'))throw Error('Invalid take');
  return pairedFrames(trial,()=>motionClip(material,seed,'base'),()=>refinedClip(material,seed));
}

export function pairedFrames({frames,left,right},base,change){
  const clips={};
  for(const v of new Set([left,right])){
    clips[v]=v==='base'?base():change();
    if(clips[v].length!==frames)throw Error('Mismatched duration');
  }
  return clips[left].map((a,i)=>[a,clips[right][i]]);
}

export function report(profile,results){
  if(results.some(t=>t.take!==2||!['same','study'].includes(t.type)))throw Error('Invalid comparison');
  return motionReport(profile,results,2);
}

export function motionReport(profile,results,take){
  const output=first.report(profile,results);
  const {fps,pauseFrames}=output.settings;
  output.schema=take===3?'pixel-studio/material-review@5':'pixel-studio/material-review@4';
  output.take=take;
  output.settings={fps,pauseFrames,conditions,scale:1};
  for(const row of Object.values(output.summary.comparison))delete row.hold;
  return output;
}

export function setup(){
  const $=s=>document.querySelector(s);
  document.title='움직임 판별 · 4단계 2차 | Pixel VFX Studio';
  $('header small').textContent='PIXEL VFX STUDIO　/　재질 연구 04　·　2차';
  $('#intro h1').textContent='두 영상의 움직임을 비교해 주세요';
  $('#intro h1 + p').textContent='총 9쌍입니다. ①과 ②를 동시에 보고 답해 주세요. 결과는 마지막에 공개합니다.';
  $('.steps div:first-child strong').textContent='01　차이 찾기';
  $('.steps div:first-child p').textContent='차이가 느껴지지 않으면 그대로 답해 주세요. 같은 영상도 섞여 있어요.';
  $('.steps div:last-child strong').textContent='02　자연스러움';
  $('.steps div:last-child p').textContent='차이가 보이면 더 자연스러운 쪽을 골라 주세요. 둘 다 비슷해도 괜찮아요.';
  for(const node of document.querySelectorAll('.steps span, #start button:not([data-mode="compare"])'))node.remove();
  const start=$('#start button');
  start.classList.add('primary');
  start.textContent='판별 시작 →';
  $('#intro .tip').textContent='이 탭을 새로고침하면 제출한 답부터 이어집니다. 끝나면 결과를 저장해 주세요.';
  $('#links a').textContent='기준과 1·2차 시안 보기';
  $('#links a').href='./motion.html?study=4b';
}

export function showSummary(output,append,persist){
  first.showSummary(output,append,persist,revisions);
}
