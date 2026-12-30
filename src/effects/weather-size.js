// The weather of the first versions fills its sky, light, mist and ground row by row, past the size of the painter: upright those are always
// drawn at 1, whatever the layer says. In the fog that is all of it. In the other ten only the drops, flakes, leaves and stars in front went
// by the size. The versions of today follow it whole, so only layers saved before there were versions are left with this.
//
// Those have to open as they were, also where such a size is stored. So nothing in a saved layer is read in a new way, and the pinned
// drawings stay. A size that somebody sets goes to `placement.scale`, which lays down the finished picture, all of it and once, around the
// point the layer is placed by. Every Studio that has a placement reads it and draws the same cells, so a saved file needs no new mark.
import {defaultPlacement} from '../core/placement.js';
const FOG='pixelfx-weather-fog';
/** Each with the largest size that its setting offers. The clouds are not among them: all of their drawing goes by the size. */
export const wholeSizes=new Map([[FOG,1.6],['pixelfx-weather-rain',2],['pixelfx-weather-snow',1.6],['pixelfx-weather-blizzard',2],['pixelfx-weather-falling-leaves',1.6],
  ['pixelfx-weather-cherry-blossoms',1.6],['pixelfx-weather-fireflies',1.6],['pixelfx-weather-god-rays',1.6],['pixelfx-weather-shooting-stars',1.6],
  ['pixelfx-weather-storm',1.6],['pixelfx-weather-aurora',1.6]]);
const least=.25,tidy=scale=>Math.round(scale*1e4)/1e4;
/** Whether a layer has one of these drawings, and with it a size that is kept in its placement. */
export const isOldWeather=cue=>wholeSizes.has(cue.effect)&&!cue.options?.edition;
/** The size at which the drawing itself comes out. Turned, all of it has always gone by its setting, and upright nothing of the fog. */
const ownScale=({effect,options})=>effect===FOG&&!options.resize&&!options.studioAngle?1:options.studioScale??1;
// Whether only what is in front has the stored size, with the background at 1.
const isSplit=cue=>isOldWeather(cue)&&cue.effect!==FOG&&!cue.options.studioAngle&&(cue.options.studioScale??1)!==1;
/** The size a layer is seen at, which is where changing it begins. */
export const drawnScale=cue=>isOldWeather(cue)?tidy(ownScale(cue)*(cue.placement?.scale??1)):cue.options.studioScale??1;
export const shownOption=(cue,key)=>key==='studioScale'&&isOldWeather(cue)?drawnScale(cue):cue.options[key];
/** How the stored size of a layer is seen, where it is not that of the whole picture in a way every version reads: 'unseen', 'split' or 'marked'. */
export const sizeState=cue=>!isOldWeather(cue)?null:cue.options.resize?'marked':isSplit(cue)?'split':ownScale(cue)!==(cue.options.studioScale??1)?'unseen':null;

function place(cue,change){
  const placement={...defaultPlacement,...cue.placement,...change};
  if(Object.entries(defaultPlacement).every(([key,value])=>placement[key]===value))delete cue.placement;
  else cue.placement=placement;
}
// The pinned drawing at 1, laid down at `scale`. The pivot is a point of the drawing, which was `own` times as large until now.
function sizeByPlacement(cue,scale,own){
  const {pivotX,pivotY}=cue.placement??defaultPlacement;
  cue.options.studioScale=1;delete cue.options.resize;
  place(cue,{scale,pivotX:pivotX/own,pivotY:pivotY/own});
}
// A version draws itself at its size, which is finer than laying it down. Beyond what the setting offers it stays with the placement.
function drawAnew(cue,scale,own,most){
  const {scale:by,pivotX,pivotY}=cue.placement??defaultPlacement;
  delete cue.options.resize;
  if(scale<least||scale>most){cue.options.studioScale=own;return;}
  cue.options.studioScale=scale;
  if(by!==1)place(cue,{scale:1,pivotX:pivotX*by,pivotY:pivotY*by});
}
/** Sets values of a layer. The old weather gets the size that is set, whole. One that is turned or gets a version keeps the size it is seen at. */
export function putOptions(cue,edits){
  if(!isOldWeather(cue)){Object.assign(cue.options,edits);return;}
  const most=wholeSizes.get(cue.effect),set=Object.hasOwn(edits,'studioScale'),split=isSplit(cue),was=drawnScale(cue),scale=set?edits.studioScale:was,own=ownScale(cue);
  Object.assign(cue.options,edits);
  // Not a size at all: it stays where the check of the document finds it.
  if(set&&!(Number.isFinite(scale)&&scale>=least&&scale<=most))return;
  if(!isOldWeather(cue))drawAnew(cue,scale,own,most);
  else if(set||drawnScale(cue)!==was||isSplit(cue)&&!split)sizeByPlacement(cue,scale,split?1:own);
}
/** Gives a layer a version, or takes it away, at the size it has. */
export function putEdition(cue,id){
  if(id){putOptions(cue,{edition:id});return;}
  const {studioScale:own=1}=cue.options;
  delete cue.options.edition;
  if(isOldWeather(cue)&&own!==1)sizeByPlacement(cue,tidy(own*(cue.placement?.scale??1)),own);
}
/** Puts other settings in the place of all that a layer has. Its size begins at theirs, also where the placement had it. */
export function resetOptions(cue,options){
  if(isOldWeather(cue))putOptions(cue,{studioScale:1});
  cue.options=options;
}

// ---- One Studio, for a short time, wrote the size of the fog with a mark of its own, `resize`, that no version before it opens. Such a
// layer is drawn as it was there: at its own size on a board of its own, laid down around its origin. Larger, a pixel takes the cell of the
// board that it lies in. Smaller, it is the mean of what it covers. Setting its size again takes the mark away.
export const canResize=id=>id===FOG;
export function validateResize(cue){
  if(cue.options.resize!=='full'||!canResize(cue.effect)||!isOldWeather(cue))throw Error('안개의 크기 설정을 확인하세요.');
}
/** Takes the mark from a layer. Size, place and times stay. Smaller, the picture has single cells instead of the mean of several. */
export function withoutResize(cue){
  if(cue.options.resize)sizeByPlacement(cue,drawnScale(cue),ownScale(cue));
}
// Goes into the project as text, so it only uses its arguments.
function layDown(p,meta,draw){
  const [w,h]=meta.size,[ox,oy]=meta.origin,C=new Uint32Array(w*h),L=new Uint32Array(w*h),n=Math.min(4,Math.ceil(1/p.scale-1e-9)),all=n*n;
  draw({C,L,w,h,ox:0,oy:0,tx:ox,ty:oy,fx:1,cs:1,sn:0,fade:p.fade,lightK:p.lightK});
  p.each(-ox,-oy,w-ox,h-oy,(_x,_y,sx,sy)=>{
    let a=0,r=0,g=0,b=0,l=0,lr=0,lg=0,lb=0;
    for(let i=0;i<all;i++){
      const x=sx+(i%n+.5)/n,y=sy+(Math.floor(i/n)+.5)/n,u=Math.floor(p.fromX(x,y)+ox),v=Math.floor(p.fromY(x,y)+oy);
      if(u<0||v<0||u>=w||v>=h)continue;
      const c=C[v*w+u],k=L[v*w+u],ca=c>>>24;
      a+=ca;r+=(c&255)*ca;g+=(c>>>8&255)*ca;b+=(c>>>16&255)*ca;
      l+=k>>>24;lr+=k&255;lg+=k>>>8&255;lb+=k>>>16&255;
    }
    const at=(sy-p.oy)*p.w+sx-p.ox;
    if(a)p.C[at]=Math.round(a/all)<<24|Math.round(b/a)<<16|Math.round(g/a)<<8|Math.round(r/a);
    if(l)p.L[at]=255<<24|Math.round(lb/all)<<16|Math.round(lg/all)<<8|Math.round(lr/all);
  });
}
const drawing="if(impl.drawBack){p.layer='back';impl.drawBack(p,tt,o);}p.layer='front';impl.draw(p,tt,o);";
/** The source of the pinned fog with its last step taken over by `layDown`. */
export function resizedSource(source){
  if(source.split(drawing).length!==2)throw Error('원본 안개의 그리기 코드가 달라졌습니다.');
  return source.replace(drawing,()=>'('+layDown.toString()+')(p,original.meta,q=>{impl.drawBack(q,tt,o);impl.draw(q,tt,o);});');
}
