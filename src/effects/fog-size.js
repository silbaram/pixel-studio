// The pinned fog writes its rows of pixels past the size of the painter: upright it is always drawn at 1, whatever its layer says. Its versions
// follow the size, so only layers saved before there were versions are left with it.
//
// Those have to open as they were, also where a size is stored that was never seen. So nothing in a saved layer is read in a new way. A layer
// goes by its size from the moment that somebody sets it, and says so with `resize`, as a wider frame does with `margin`: see
// material-parts/margin.js.
const FOG='pixelfx-weather-fog';
const old=cue=>cue.effect===FOG&&!cue.options.edition;
export const canResize=id=>id===FOG;
/** The size a layer is seen at, which is where changing it begins. Turned, the pinned fog has always gone by its size. */
export const drawnScale=cue=>old(cue)&&!cue.options.resize&&!cue.options.studioAngle?1:cue.options.studioScale??1;
export const shownOption=(cue,key)=>key==='studioScale'&&old(cue)?drawnScale(cue):cue.options[key];

function resize(options,scale){
  options.studioScale=scale;
  // At its own size the pinned drawing has nothing to be changed.
  if(scale===1)delete options.resize;
  else options.resize='full';
}
/** Sets values of a layer. The old fog goes by the size that is set. One that is turned or gets a version keeps the size it is seen at. */
export function putOptions(cue,edits){
  if(!old(cue)){Object.assign(cue.options,edits);return;}
  const set=Object.hasOwn(edits,'studioScale'),scale=set?edits.studioScale:drawnScale(cue);
  Object.assign(cue.options,edits);
  if(!old(cue)){cue.options.studioScale=scale;delete cue.options.resize;}
  else if(set||drawnScale(cue)!==scale)resize(cue.options,scale);
}
export function validateResize(cue){
  if(cue.options.resize!=='full'||!old(cue))throw Error('안개의 크기 설정을 확인하세요.');
}

// Goes into the project as text, so it only uses its arguments. The fog is drawn at its own size on a board of its own and laid down around
// its origin. Larger, a pixel takes the cell of the board that it lies in. Smaller, it is the mean of what it covers, for the lit crests are
// one cell thick and would break up. Nothing else is in the frame.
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
