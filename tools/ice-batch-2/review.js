// The work files of the comparison page. The lists offer the new drawings of the wake and of both
// vapours. The others are in none, and opening one of these files in the editor is the way to try
// one. Those of an effect whose neighbour has a version as well name it first, because they hold
// another picture.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {called,effects,iceCue,layersDocument} from './drawings.js';

const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,iceCue,layersDocument,noun)]));
export function iceDocument(name,kind,seed,form){
  if(form==='hidden')return {...layersDocument(name,seed,form),name:effects[name].name+' 전체 · '+effects[name].noun+' 숨김'};
  const {kept,together,kinds,base,name:effect}=effects[name],made=reviews[name].document(name,kind,seed,kept?'original':form);
  // Layer by layer the left side holds the version of the neighbour, and says so.
  return together&&kind==='whole'&&!kinds.whole&&form==='original'?{...made,name:effect+' 전체 · '+base}:made;
}
export function iceFile(name,kind,seed,form){
  const {kept,layer,edition,together,kinds}=effects[name],end='-seed'+seed+'.guided.json';
  if(kept||form==='hidden')return name+'-'+layer+'-'+form+'-'+kind+end;
  if(!together||kind!=='smoke'&&kinds.whole)return reviews[name].file(name,kind,seed,form);
  if(kind==='smoke')return 'beside-'+together+'-'+reviews[name].file(name,kind,seed,form);
  // Both sides have the version of the neighbour, so neither of them is called the original.
  return (form==='original'?'original-'+layer+'-with-'+together:edition+'-with-'+together+'-candidate')+'-'+kind+end;
}
// What the page says of the file without the layer. On the right it shows the complete effect with
// only the cells of that layer taken out, and no file can hold that: this one is all other layers,
// one over the other, so where they overlap some cells have another colour. The frozen body has no
// complete effect. There the page puts the same layers together, and the file is that picture.
export const hiddenAsShown=name=>!effects[name].kinds.whole;
export const hiddenFile=name=>hiddenAsShown(name)
  ?{label:'화면과 같은',about:'‘숨김’ 파일은 오른쪽 전체 그림과 칸마다 같습니다. 이 효과는 화면도 열두 층을 쌓은 그림입니다.'}
  :{label:'개별 층 참고용',about:'‘숨김’ 파일은 오른쪽 그림과 같지 않습니다. 오른쪽은 완성 효과에서 이 재료의 칸만 뺀 그림이고, 파일은 이 재료를 뺀 나머지 층을 하나씩 쌓은 참고용입니다. 층이 겹치는 곳의 색이 다르므로, 이 재료가 있고 없는 차이는 이 화면에서 견주세요.'};
export const saveIce=(...which)=>saveDocument(iceDocument(...which),iceFile(...which));
