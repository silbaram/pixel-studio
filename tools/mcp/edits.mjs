import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {checkedWork,diffWork} from '../../studio/mcp/work.js';
import {applyBeats,moveBeats,heldText,linkLayer,followLayer,setGap} from '../../studio/easy/layer-links.js';
import {changeSettings,replaceEffect} from '../../studio/easy/easy-model.js';
import {planMaterial} from '../../studio/ai/plan-materials.js';

function materialChange(doc,cue,edit){
  const {id}=cue;
  const keep={delay:cue.delay,duration:cue.duration,cycle:cue.cycle,link:cue.link};
  const target=planMaterial(edit.material??cue.effect);
  if(!target||!planMaterial(cue.effect)||cue.originalPart)
    throw Error(id+'의 재료 교체·속성 편집은 조립용 카탈로그 재료끼리만 가능합니다. 기존 레이어는 유지됩니다.');
  if(target.id!==cue.effect){
    doc=replaceEffect(doc,id,target.id).document;
    const next=doc.cues.find(c=>c.id===id);
    for(const key of ['seed','patternSeed']){
      if(!Object.hasOwn(cue.options,key))continue;
      if(!Object.hasOwn(next.options,key)&&key==='seed')throw Error('교체 시 재료의 시드가 사라집니다. 같은 종류의 재료를 선택하세요.');
      next.options[key]=cue.options[key];
    }
    cue=next;
  }
  const motion=edit.motion??(target.kind==='kit'?cue.options.motion:'');
  const rule=target.motions.find(m=>m.id===motion);
  if(!rule)throw Error(target.id+'의 움직임을 describe_materials로 확인하세요.');
  const values={};
  if(target.kind==='kit'&&edit.motion!==undefined)values.motion=motion;
  for(const {key,value} of edit.settings??[]){
    const setting=target.settings.find(s=>s.key===key);
    if(!setting||!rule.settings.includes(key)||Object.hasOwn(values,key))throw Error(id+'의 설정 이름 또는 중복을 확인하세요: '+key);
    if(setting.type==='number'&&(typeof value!=='number'||value<setting.min||value>setting.max||
        Math.abs((value-setting.min)/setting.step-Math.round((value-setting.min)/setting.step))>1e-6))
      throw Error(key+' 범위 '+setting.min+'~'+setting.max+', 간격 '+setting.step);
    if(setting.type==='choice'&&!setting.values.includes(value))throw Error(key+' 허용값: '+setting.values.join(', '));
    if(setting.type==='color'&&!/^#[\da-f]{6}$/i.test(value))throw Error(key+' 색은 #rrggbb입니다.');
    values[key]=value;
  }
  const style=values.style;
  if(style!==undefined)delete values.style;
  const changed=changeSettings(doc,id,{...(style!==undefined?{style}:{}),...values});
  if(changed.delay!==keep.delay||changed.link!==keep.link)throw Error(id+'의 연결 또는 시작이 유실되는 교체입니다.');
  changed.duration=keep.duration;
  if(keep.cycle!==undefined)changed.cycle=keep.cycle;
  for(const {key,value} of edit.settings??[]){
    if(changed.options[key]!==value)throw Error(id+'의 '+key+'가 적용되지 않았습니다. 움직임과 설정 조합을 확인하세요.');
  }
  return doc;
}

// Apply in request order to an isolated clone. An invalid step rejects the
// entire change, including when Studio would otherwise clamp to a legal value.
export function editWork(input,changes){
  let doc=structuredClone(input);
  const rows=[];
  for(const [index,edit] of changes.entries()){
    const before=structuredClone(doc);
    if(edit.beat!==undefined){
      if(edit.frame===undefined||Object.keys(edit).length!==2||!doc.beats)throw Error('기준 이동은 기존 beats와 beat, frame 두 입력이 필요합니다.');
      const change=moveBeats(doc,edit.beat,edit.frame-Math.round(doc.beats[edit.beat]*30));
      if(change.held)throw Error(heldText(change.held,id=>id));
      doc=applyBeats(doc,change);
    }else{
      const {id,start,frames,gap,link,follow,x,y,enabled,scale,rotation}=edit;
      const find=()=>doc.cues.find(c=>c.id===id);
      const old=find();
      if(!old||edit.frame!==undefined||Object.keys(edit).length<2)throw Error('changes['+index+']에 기존 레이어 id와 변경값이 필요합니다.');
      if(edit.material!==undefined||edit.motion!==undefined||edit.settings)
        doc=materialChange(doc,old,edit);
      if(link!==undefined)doc=linkLayer(doc,id,link==='none'?null:link);
      if(start!==undefined&&gap!==undefined)throw Error('start 또는 gap 중 하나만 선택하세요.');
      if(gap!==undefined)doc=setGap(doc,id,'start',gap/30);
      const c=find();
      if(start!==undefined)c.delay=start/30;
      if(frames!==undefined)c.duration=frames/30;
      if(enabled!==undefined)c.enabled=enabled;
      if(scale!==undefined||rotation!==undefined){
        c.placement={...(c.placement??defaultPlacement),...(scale!==undefined?{scale}:{}),...(rotation!==undefined?{rotation}:{})};
      }
      if(follow!==undefined){
        const result=followLayer(doc,id,follow===''?null:follow);
        if(result.centred&&(x===undefined||y===undefined))throw Error('기존 위치가 범위를 벗어납니다. 새 상대 위치 x, y를 둘 다 지정하세요.');
        doc=result.document;
      }
      if(x!==undefined)find().offsetX=x;
      if(y!==undefined)find().offsetY=y;
    }
    checkedWork(doc);
    for(const row of diffWork(before,doc)){
      const linked=edit.beat!==undefined?row.layer!==null:row.layer!==edit.id;
      rows.push({...row,step:index+1,via:linked?'linked':'direct'});
    }
  }
  if(!diffWork(input,doc).length)throw Error('실제 변경이 없습니다.');
  compileGuidedDocument(doc);
  return {doc,rows};
}
