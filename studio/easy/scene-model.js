import {sceneDefaults,sceneType,validateScene} from '../../src/core/stage-scenes.js';
import {validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {materialById} from '../../src/effects/stage-materials.js';
import {applyStage,stageOf,createEasyDocument,createStarterSkill,createEasyCue,nextId} from './easy-model.js';

// Each example is an ordinary editable composition, including its area and release layers.
const starters={
  burst:[
    ['glow','travel',1,'#ff7a34',{radius:84,glow:2}],
    ['body','travel',2,'#ffb83a',{radius:20},.22],
    ['wave','impact',0,'#ffd76f',{radius:74,width:6},.48],
    ['shards','impact',0,'#ff702b',{count:42,range:69},.63],
    ['shards','residual',2,'#ffc376',{range:49,count:12},.55]
  ],
  area:[
    ['glow','travel',2,'#269cfc',{radius:86,glow:1.5}],
    ['wave','travel',1,'#5be7ff',{radius:70,width:3}],
    ['glow','impact',0,'#308eff',{radius:86,glow:2},.55],
    ['wave','impact',1,'#8ee7ff',{radius:84,width:7},.82,1.85],
    ['shards','impact',1,'#49c6ff',{count:45,range:72},.85,2],
    ['smoke','residual',1,'#81cfff',{count:19},1.25,2]
  ],
  sustain:[
    ['shards','launch',2,'#ffd2ff',{count:18},.7],
    ['glow','travel',2,'#ab65ff',{radius:84,glow:1.4}],
    ['body','travel',2,'#ff96ef',{radius:15,pulse:.95}],
    ['wave','impact',2,'#e18eff',{radius:68,width:5},.95],
    ['shards','impact',2,'#fff1a2',{count:16},.9],
    ['smoke','residual',2,'#c2a0ff',{count:22},1.4],
    ['wave','residual',0,'#ffdfff',{radius:71},.5]
  ]
};

export function sceneExample(type,id,{loopFlight=false}={}){
  const doc=loopFlight&&type==='projectile'?createStarterSkill():createEasyDocument();
  const scene=sceneDefaults(type);
  if(id)doc.id=id;
  if(!scene)return doc;
  doc.scene=scene;
  doc.name=sceneType(doc).name;
  doc.cues=[];
  for(const [role,stage,style,color,params,duration,scale] of starters[type]){
    const effect='part-'+role;
    const cue=createEasyCue(effect,nextId(doc,effect),stage,doc);
    Object.assign(cue.options,params,{color,style:materialById(effect).options[0].values[style]});
    if(duration)cue.duration=duration;
    if(scale)cue.placement={scale,rotation:0,pivotX:0,pivotY:0};
    doc.cues.push(cue);
  }
  return validateGuidedDocument(doc);
}

export function changeScene(doc,type){
  const next=structuredClone(doc);
  if(type===sceneType(doc).id)return next;
  const scene=sceneDefaults(type);
  if(scene){next.scene=scene;delete next.flight;delete next.variantCount;}
  else delete next.scene;
  for(const cue of next.cues){
    if(scene){delete cue.anchorToFeet;delete cue.variantLocked;}
    const stage=stageOf(cue,doc);
    if(stage==='custom'||stage!==cue.phase)continue;
    applyStage(cue,stage,next);
  }
  return validateGuidedDocument(next);
}

export function changeTiming(doc,patch){
  const next=structuredClone(doc);
  Object.assign(next.scene,patch);
  validateScene(next.scene);
  // Stretch only material tracks still aligned to the entire hold time.
  for(const cue of next.cues){
    if(materialById(cue.effect)&&stageOf(cue,doc)==='travel'&&cue.duration===doc.scene.duration){
      cue.duration=next.scene.duration;
    }
  }
  return validateGuidedDocument(next);
}
