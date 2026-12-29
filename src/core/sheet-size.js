// Many devices read textures up to 4096 pixels a side. A work can ask for a
// sheet within that size. It is saved with the work, because a work without it
// was exported with the usual columns and has to come out the same again.
export const SHEET_SIZE=4096;
// Only an assembly of modules can last longer than the 256 frames of every other effect: late and long modules reach 332.
export const ASSEMBLY_FRAMES=512;
export const newSheet=()=>({maxSize:SHEET_SIZE});
export function validateSheet(sheet){
  if(!sheet||typeof sheet!=='object'||Array.isArray(sheet)||Object.keys(sheet).join()!=='maxSize'||sheet.maxSize!==SHEET_SIZE)
    throw Error('시트 크기 설정을 확인하세요.');
  return sheet;
}
// As few rows as the width allows, then as few columns as those rows need.
export function columnsWithin(count,cellW,cellH,size=SHEET_SIZE){
  const widest=Math.min(count,Math.floor(size/cellW)),rows=Math.ceil(count/widest);
  return widest&&rows*cellH<=size?Math.ceil(count/rows):null;
}
// The size a layout gives, known before anything is drawn. When it is larger,
// `possible` is the size other columns would give it with the same frames.
export function layoutReport({width,height,cellW,cellH},count){
  const report={width,height,compatible:Math.max(width,height)<=SHEET_SIZE};
  if(report.compatible)return report;
  const columns=columnsWithin(count,cellW,cellH);
  return {...report,possible:columns?{width:columns*cellW,height:Math.ceil(count/columns)*cellH}:null};
}
// The same for a finished sheet, read from its own metadata.
export function sheetReport({frames,meta}){
  const {w,h}=frames[0].frame,edges=meta.vfx.padding*2;
  return layoutReport({width:meta.size.w,height:meta.size.h,cellW:w+edges,cellH:h+edges},frames.length);
}
const size=({width,height})=>width+'×'+height+'px';
// Told before the sheet of a combat move is made, when no number of columns fits. The scales were measured with
// one move and its default values in a new skill. Nothing is promised for another scale or for several effects.
export function sheetWarning({width,height,frameCount,requestedFrames},name){
  return name+' 시트가 '+size({width,height})+'라서 '+SHEET_SIZE+'px을 넘습니다. 프레임 '+frameCount+'장을 모두 담을 수 있는 열 수가 없습니다.'+
    (frameCount<requestedFrames?' 시트 한 장의 한도도 넘어 '+requestedFrames+'장 가운데 '+frameCount+'장만 담깁니다.':'')+
    '\n'+SHEET_SIZE+'px까지만 읽는 기기에서 쓰려면 효과의 「크기」나 재생 시간을 줄이세요. 크기를 줄이면 화면 구도도 작아집니다.'+
    '\nRocket launcher, Fireball throw, Meteor call은 기본값으로 하나만 넣은 스킬에서 크기를 0.75로 줄이면 모든 프레임이 들어갑니다. '+
    'Fireball throw와 Meteor call의 원본 그림은 0.7까지 줄여야 합니다. 다른 배율이나 여러 효과를 함께 쓴 작업은 들어가지 않을 수 있습니다.';
}
export function sheetNote(report){
  if(report.compatible)return '시트 크기는 '+size(report)+'입니다.';
  const over='시트가 '+size(report)+'라서 '+SHEET_SIZE+'px을 넘습니다. ';
  return over+(report.possible?
    '「시트를 '+SHEET_SIZE+'px 안에 맞추기」를 켜면 같은 프레임을 '+size(report.possible)+'에 담습니다.':
    '열 수를 바꿔도 들어가지 않아 그대로 저장했습니다. '+SHEET_SIZE+'px까지만 읽는 기기에서 쓰려면 크기나 재생 시간을 줄이세요.');
}
