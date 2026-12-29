// Free layers can keep to two moments of their work, the launch and the hit, and to the place of another layer. Times stay what they were:
// every layer has its own start and length, and `link` only says which moment they are counted from, so a work plays the same without it.
export const LINKS=['launch','flight','hit'];
export const BEAT_LIMIT=30;

/** Whether a material can go on for as long as a flight takes. A finished effect and a row of frames have a length of their own. */
export const fillsFlight=spec=>!spec.upstream&&spec.sourceKind!=='frames';

export function validateLinks(doc,specOf){
  const layers=doc.scene?.type==='layers',{beats}=doc;
  if(Object.hasOwn(doc,'beats')){
    if(!layers)throw Error('발사와 충돌 기준은 자유 레이어에서만 정할 수 있습니다.');
    if(!beats||typeof beats!=='object'||Array.isArray(beats)||Object.keys(beats).sort().join()!=='hit,launch')throw Error('발사와 충돌 기준을 확인하세요.');
    const {launch,hit}=beats;
    for(const time of [launch,hit])if(!Number.isFinite(time)||time<0||time>BEAT_LIMIT||Math.abs(time*30-Math.round(time*30))>1e-6)
      throw Error('발사와 충돌 기준은 0장부터 '+BEAT_LIMIT*30+'장까지의 장 단위입니다.');
    if(hit<launch)throw Error('충돌은 발사보다 앞설 수 없습니다.');
  }
  for(const cue of doc.cues){
    if(Object.hasOwn(cue,'link')){
      if(!beats||!LINKS.includes(cue.link))throw Error('연결할 기준이 없는 레이어가 있습니다.');
      if(cue.link==='flight'&&!fillsFlight(specOf(cue)))throw Error('완성 효과와 합쳐 둔 VFX는 비행 길이에 연결할 수 없습니다.');
    }
    if(!Object.hasOwn(cue,'follow'))continue;
    if(!layers)throw Error('다른 레이어의 위치는 자유 레이어에서만 따라갈 수 있습니다.');
    const body=doc.cues.find(c=>c.id===cue.follow);
    if(!body||body===cue)throw Error('따라갈 레이어가 없습니다.');
    // One step only: a chain could come back to where it began.
    if(Object.hasOwn(body,'follow'))throw Error('다른 레이어를 따라가는 레이어는 따라갈 수 없습니다.');
  }
}

/** A layer by itself, for a file that holds nothing it could keep to. */
export const loneCue=({link,follow,...cue})=>cue;
