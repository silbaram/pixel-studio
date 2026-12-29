// What an assembly of modules, or a separate material with room for every seed, says about its sheets, and the question before one is made that cannot hold it as it is. Every number comes
// from the layout of the very export that is asked for. The work itself is the same after any answer.
import {enlarge,percent} from '../../src/core/sheet-fit.js';
import {SHEET_SIZE} from '../../src/core/sheet-size.js';
import {josa} from '../josa.js';

const px=({width,height})=>width+'×'+height+'px',over=report=>report.compatible?'':'으로 '+SHEET_SIZE+'px을 넘습니다';

/** The line in the window for modules: the ZIP of the layer alone, whose size is known without drawing it. `whole` is the button for all layers. */
export function sheetLine(report,name,whole){
  const {frameCount,requestedFrames,fps,scaled}=report;
  if(report.whole)return {text:'「'+name+'」'+josa(name,'은')+' '+frameCount+'장 · '+fps+'fps · '+px(report)+(over(report)||'입니다')+'.'};
  const now=frameCount<requestedFrames?requestedFrames+'장 가운데 '+frameCount+'장만 들어갑니다':requestedFrames+'장이 '+px(report)+(over(report)||'입니다');
  return {bold:true,text:'지금 크기로 「'+name+'」에는 '+now+'. '+
    (scaled?percent(scaled.scale)+' 크기로 줄이면 '+requestedFrames+'장이 '+fps+'fps 그대로 '+px(scaled)+'에 모두 담깁니다. ':'')+
    '어느 쪽으로 할지 저장할 때 고릅니다. 「'+whole+'」'+josa(whole,'은')+' 보이는 부분만 담아 크기가 다르며, 저장할 때 따로 계산해 보여 줍니다.'};
}

/**
 * The answers there are, as {id, title, detail}. `kit` is the test ZIP for engines: its layers have to keep their sizes to each other, so
 * it offers no smaller one. `about` says that the size of the smaller sheet is known only up to a pixel or two.
 */
export function sheetChoices(report,{kit=false,about=false}={}){
  const {frameCount,requestedFrames,scaled}=report,lost=requestedFrames-frameCount,list=[];
  if(scaled&&!kit)list.push({id:'scaled',title:percent(scaled.scale)+' 크기로 '+requestedFrames+'장 모두 저장',
    detail:(about?'최대 ':'')+px(scaled)+' · 30fps · 빠지는 장이 없습니다. 시트의 그림만 작아집니다. 게임에서 '+enlarge(scaled.scale)+'배로 그리면 원래 크기입니다.'});
  list.push({id:'same',title:lost?'지금 크기로 '+frameCount+'장만 저장':'지금 크기로 '+requestedFrames+'장 모두 저장',
    detail:px(report)+(report.compatible?'':' · '+SHEET_SIZE+'px까지만 읽는 기기에서는 쓸 수 없습니다')+'.'+
      (lost?' '+lost+'장이 빠지고 그동안 앞 장이 더 오래 보입니다. 발사·타격 순간과 마지막 장면, 전체 시간은 그대로입니다.':' 빠지는 장이 없습니다.')});
  return list;
}
/** What is said above them. */
export function sheetQuestion(report,name,{sheet=true}={}){
  const {requestedFrames,durationMs}=report;
  return name+'의 '+requestedFrames+'장(30fps, '+(durationMs/1000).toFixed(2)+'초)은 지금 크기로 '+(sheet?SHEET_SIZE+'px ':'')+'시트 한 장에 모두 들어가지 않습니다. 어느 쪽을 골라도 작업과 레이어의 크기는 바뀌지 않습니다.';
}

/** The same where every frame is in the sheet, only that not every device reads one of its size. */
export const largeQuestion=(report,name)=>name+'의 시트는 '+px(report)+'라서 '+SHEET_SIZE+'px을 넘습니다. 프레임은 모두 들어 있습니다. '+
  (report.possible?'취소한 뒤 「시트를 '+SHEET_SIZE+'px 안에 맞추기」를 켜면 같은 그림을 '+px(report.possible)+'에 담습니다.':
    SHEET_SIZE+'px까지만 읽는 기기에서 쓰려면 취소한 뒤 「시트를 '+SHEET_SIZE+'px 안에 맞추기」를 켜고 줄여 저장하거나, 레이어의 크기나 재생 시간을 줄이세요.');

const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n;};
/** Shows the question. Resolves to the id of the answer, or null if nothing is to be saved. */
export function askSheet({question,warnings=[],choices}){
  return new Promise(resolve=>{
    let answer=null;
    const cancel=el('button',{type:'button',id:'sheet-choice-cancel',textContent:'취소',onclick:()=>dialog.close()});
    const dialog=el('dialog',{id:'sheet-choice'},el('h2',{id:'sheet-choice-title',textContent:'시트 저장 방법'}),el('p',{textContent:question}),
      ...warnings.map(textContent=>el('p',{className:'warning',textContent})),
      ...choices.map(({id,title,detail})=>{
        const b=el('button',{type:'button',className:'choice',onclick:()=>{answer=id;dialog.close();}},el('strong',{textContent:title}),el('small',{textContent:detail}));
        b.dataset.choice=id;return b;
      }),el('footer',{},cancel));
    dialog.setAttribute('aria-labelledby','sheet-choice-title');
    dialog.addEventListener('close',()=>{dialog.remove();resolve(answer);});
    document.body.append(dialog);dialog.showModal();
    // Enter must not choose one of them by accident.
    cancel.focus();
  });
}
