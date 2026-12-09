import {SCHEMA, validateProject} from './runtime.js';
import {sampleTrack, validateLayerTracks} from './animation.js';
import {createParticleSource, emberBurst, flash} from '../effects/particle-modules.js';

import {SKELETON_SCHEMA} from './document-schemas.js';
export {SKELETON_SCHEMA};

function fields(value, allowed, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => !allowed.includes(key))) throw Error(label + ' 필드를 확인하세요.');
}

function number(value, low, high, label, integer = false) {
  if (!Number.isFinite(value) || value < low || value > high || (integer && !Number.isInteger(value)))
    throw Error(label + ' 범위는 ' + low + ' ~ ' + high + (integer ? ' (정수)' : '') + '입니다.');
}

export function validateSkeleton(doc) {
  fields(doc, ['schema','id','stageSourceId','name','width','height','fps','frameCount','seed','origin','bones','attachment','trail','impact'], '작업');
  if (doc.schema !== SKELETON_SCHEMA) throw Error('뼈대 작업 파일(.skeleton.json)을 선택하세요.');
  if (typeof doc.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(doc.id) ||
      typeof doc.name !== 'string' || !doc.name.trim() || doc.name.length > 120) throw Error('작업 ID와 이름을 확인하세요.');
  if (Object.hasOwn(doc,'stageSourceId') && (typeof doc.stageSourceId!=='string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(doc.stageSourceId))) throw Error('구간 원본 ID를 확인하세요.');
  number(doc.width, 8, 256, '너비', true);
  number(doc.height, 8, 256, '높이', true);
  number(doc.fps, 1, 60, 'FPS', true);
  number(doc.frameCount, 2, Math.min(120, doc.fps * 30), '프레임 수', true);
  number(doc.seed, 0, 4294967295, '시드', true);
  fields(doc.origin, ['x','y'], '기준점');
  number(doc.origin.x, -256, 256, '기준 X');
  number(doc.origin.y, -256, 256, '기준 Y');
  if (!Array.isArray(doc.bones) || doc.bones.length < 1 || doc.bones.length > 8) throw Error('관절은 1~8개까지 연결하세요.');
  const ids = new Set();
  for (const bone of doc.bones) {
    fields(bone, ['id','name','parent','length','angle','style','tracks'], '관절');
    if (typeof bone.id !== 'string' || !/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(bone.id) || ids.has(bone.id))
      throw Error('관절마다 고유한 ID가 필요합니다.');
    if (ids.size ? !ids.has(bone.parent) : bone.parent !== null) throw Error('첫 관절은 뿌리이며 부모 관절이 자식보다 먼저 와야 합니다.');
    if (typeof bone.name !== 'string' || !bone.name.trim() || bone.name.length > 80 ||
        !['arm','blade'].includes(bone.style)) throw Error('관절 이름 또는 모양을 확인하세요.');
    number(bone.length, 1, 128, '관절 길이');
    number(bone.angle, -36000, 36000, '기본 각도');
    if (bone.tracks !== undefined) {
      fields(bone.tracks, ['angle'], '관절 트랙');
      validateLayerTracks(bone.tracks, (doc.frameCount - 1) / doc.fps, bone.id);
      for (const key of bone.tracks.angle ?? []) {
        fields(key, ['time','value','easing'], '키프레임');
        if (Math.abs(key.time * doc.fps - Math.round(key.time * doc.fps)) > 1e-8)
          throw Error('키 시간은 프레임 번호 / FPS로 지정하세요.');
      }
      const frames = (bone.tracks.angle ?? []).map(k => Math.round(k.time * doc.fps));
      if (new Set(frames).size !== frames.length) throw Error('같은 프레임에 키가 두 개 있습니다.');
    }
    ids.add(bone.id);
  }
  fields(doc.attachment, ['bone','along'], '부착점');
  if (!ids.has(doc.attachment.bone)) throw Error('부착할 관절을 선택하세요.');
  number(doc.attachment.along, 0, 1, '관절 위 부착 위치');
  fields(doc.trail, ['startFrame','endFrame','lifeFrames','color'], '잔상');
  number(doc.trail.startFrame, 0, doc.frameCount - 1, '잔상 시작', true);
  number(doc.trail.endFrame, doc.trail.startFrame, doc.frameCount - 1, '잔상 종료', true);
  number(doc.trail.lifeFrames, 1, 120, '잔상 수명', true);
  if (typeof doc.trail.color !== 'string' || !/^#[a-f\d]{6}$/i.test(doc.trail.color)) throw Error('잔상 색은 #RRGGBB 형식입니다.');
  fields(doc.impact, ['frame'], '명중');
  number(doc.impact.frame, 0, doc.frameCount - 1, '명중 프레임', true);
  return doc;
}

export function skeletonOptionSpecs(doc) {
  return [
    {key:'bone',type:'select',label:'부착 관절',values:doc.bones.map(b=>b.id),labels:Object.fromEntries(doc.bones.map(b=>[b.id,b.name]))},
    {key:'along',type:'number',label:'관절 위 위치 (0~1)',min:0,max:1},
    {key:'frame',type:'number',label:'명중 프레임',min:0,max:doc.frameCount-1,integer:true},
    {key:'seed',type:'number',label:'불티 시드',min:0,max:4294967295,integer:true}
  ];
}

export function patchSkeletonOptions(doc, edits) {
  fields(edits, skeletonOptionSpecs(doc).map(spec=>spec.key), '뼈대 옵션');
  const next=structuredClone(doc);
  if (Object.hasOwn(edits,'bone')) next.attachment.bone=edits.bone;
  if (Object.hasOwn(edits,'along')) next.attachment.along=edits.along;
  if (Object.hasOwn(edits,'frame')) next.impact.frame=edits.frame;
  if (Object.hasOwn(edits,'seed')) next.seed=edits.seed;
  return validateSkeleton(next);
}

/** World positions in pixels from the canvas centre. Angles are local clockwise degrees. */
export function sampleSkeletonPose(doc, time) {
  const pose = new Map();
  for (const bone of doc.bones) {
    const parent = pose.get(bone.parent);
    const start = parent?.end ?? doc.origin;
    const localAngle = bone.tracks?.angle ? sampleTrack(bone.tracks.angle, time) : bone.angle;
    const angle = (parent?.angle ?? 0) + localAngle;
    const radians = angle * Math.PI / 180;
    const end = {x:start.x + bone.length * Math.cos(radians), y:start.y + bone.length * Math.sin(radians)};
    pose.set(bone.id, {start, end, angle, localAngle});
  }
  return pose;
}

export function attachmentPoint(pose, {bone, along}) {
  const {start, end} = pose.get(bone);
  return {x:start.x + (end.x - start.x) * along, y:start.y + (end.y - start.y) * along};
}

// Embedded in the portable Effect Project. Only the trusted frame table and painter are in scope.
function drawRig(p, t) {
  const joints = frames[frameAt(t)];
  const hex = fx.hex;
  parents.forEach((parent, i) => {
    const [x,y] = parent < 0 ? origin : joints[parent];
    const [ex,ey] = joints[i];
    const length = Math.hypot(ex-x, ey-y);
    const dx = (ex-x)/length, dy = (ey-y)/length;
    const point = (u,v) => [x + dx*u - dy*v, y + dy*u + dx*v];
    if (styles[i] === 'blade') {
      const guard = length * .22, edge = length * .74;
      p.poly([point(guard,-2),point(edge,-2.5),point(length,0),point(edge,2),point(guard,3)],hex('#5d9cb7'));
      p.poly([point(guard,-2),point(edge,-2.5),point(length,0),point(guard,0)],hex('#e1feff'));
      p.line(...point(0,0),...point(guard,0),hex('#edb066'));
      p.line(...point(guard,-4),...point(guard,4),hex('#ffc782'));
      p.disc(x,y,1.6,hex('#bc7b53'));
    } else {
      const width = parent < 0 ? 4 : 2.7;
      p.poly([point(0,-width),point(length,-2),point(length,2.5),point(0,width)],hex('#526e92'));
      p.line(...point(0,-width),...point(length,-2),hex('#a1c9cf'));
      p.disc(x,y,width,hex('#35465e'));
      p.disc(x,y,width*.55,hex('#f3c08a'));
    }
  });
}

function drawTrail(p, t) {
  const frame = frameAt(t);
  const first = Math.max(trail.startFrame, frame - trail.lifeFrames + 1);
  const last = Math.min(frame, trail.endFrame);
  for (let i = first; i <= last; i++) {
    const [x,y,innerX,innerY] = sockets[i];
    const alpha = 1 - (frame-i)/trail.lifeFrames;
    p.disc(x,y,1.4,fx.hex(trail.color),alpha);
    if (i > first) {
      const [px,py,prevInnerX,prevInnerY] = sockets[i-1];
      p.poly([[px,py],[x,y],[innerX,innerY],[prevInnerX,prevInnerY]],fx.hex(trail.color),alpha*.35);
      p.glowLine(px,py,x,y,2.6,fx.hex(trail.color),alpha*.5);
      p.line(px,py,x,y,fx.hex(trail.color),alpha);
    }
  }
}

const pair = ({x,y}) => [Number(x.toFixed(3)), Number(y.toFixed(3))];

export function createSkeletonProject(doc, {fixedSeed} = {}) {
  validateSkeleton(doc);
  const frames = [], sockets = [];
  const innerEdge = {...doc.attachment, along:Math.max(0,doc.attachment.along-.23)};
  for (let frame = 0; frame < doc.frameCount; frame++) {
    const pose = sampleSkeletonPose(doc, frame / doc.fps);
    frames.push(Array.from(pose.values(), joint => pair(joint.end)));
    sockets.push([...pair(attachmentPoint(pose, doc.attachment)), ...pair(attachmentPoint(pose, innerEdge))]);
  }
  const {id,name,width,height,fps,seed} = doc;
  const hit = doc.impact.frame / fps;
  const [x,y] = sockets[doc.impact.frame];
  const impact = createParticleSource([
    flash({name:'명중 섬광', size:4, life:.18}),
    emberBurst({name:'명중 불티', count:22, life:[.2,.48], speed:[12,48], lift:4, gravity:35})
  ],{fixedSeed});
  const parents = doc.bones.map(b => doc.bones.findIndex(p => p.id === b.parent));
  const source = [
    'const frames = ' + JSON.stringify(frames) + ', sockets = ' + JSON.stringify(sockets) + ';',
    'const origin = ' + JSON.stringify(pair(doc.origin)) + ', parents = ' + JSON.stringify(parents) + ';',
    'const styles = ' + JSON.stringify(doc.bones.map(b => b.style)) + ', trail = ' + JSON.stringify(doc.trail) + ';',
    'const frameAt = t => Math.min(frames.length-1, Math.max(0,Math.floor(t*' + fps + '+1e-9)));',
    'const impact = (() => {' + impact + '})();',
    'return {layers:[{id:"trail",name:"잔상",draw:' + drawTrail.toString() + '},',
    '{id:"rig",name:"뼈대",draw:' + drawRig.toString() + '}, ...impact.layers]};'
  ].join('\n');
  return validateProject({schema:SCHEMA, id,name,width,height,fps,seed, duration:doc.frameCount/fps,
    loop:false, layers:{flash:{x,y,start:hit,timeOffset:hit}, embers:{x,y,start:hit,timeOffset:hit}}, source});
}
