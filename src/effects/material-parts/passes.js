// A local view of the upstream painter. Neither the shared Painter prototype
// nor any original module is modified. The original simulation always runs.
import {Painter} from '../../../upstream/src/core/painter.js';
import {Particles,P} from '../../../upstream/src/core/sim.js';
import {chain} from '../../../upstream/src/core/chain.js';

const select=Symbol('pass'),selected=Symbol('inside'),views=Symbol('views'),style=Symbol('style'),finish=Symbol('finish');
const kinds=Object.fromEntries(Object.entries(P).map(([name,id])=>[id,'sim-'+name.toLowerCase()]));
const primitives={
  pixels:'px put dot blend blendPx',glow:'glow add light',rays:'glowLine',aura:'glowRing',
  line:'line polyline beam',ring:'ring arc',solid:'circle ellipse disc',paint:'shade',
  shape:'rect tri poly',sprite:'sprite mask outline',text:'text'
};
const methods={};
for(const [key,names] of Object.entries(primitives))for(const name of names.split(' ')){
  const draw=Painter.prototype[name];
  methods[name]=function(...args){
    const group=this[selected];
    // Nested calls (e.g. glow -> add) belong to the outer drawing operation.
    if(group)return draw.apply(this,args);
    if(this[select](key,this.layer)){
      const view=pass(this,key);
      // A style can also adjust an outer primitive (e.g. the clipped rune lines).
      return (Object.hasOwn(view,name)?view[name]:draw).apply(view,args);
    }
  };
}

export function pass(p,key){
  if(!p?.[select]||p[selected])return p;
  const cache=p[views];
  if(!cache.has(key)){
    const view=Object.create(p);
    view[selected]=key;
    const on=key==='stream'||p[select](key,p.layer);
    if(!on)for(const name of Object.keys(methods))view[name]=skip;
    else if(p[style]){
      const done=p[style](view,key);
      if(typeof done==='function')view[finish]=done;
    }
    cache.set(key,view);
  }
  return cache.get(key);
}
function skip(){}

export class LayerParticles extends Particles{
  draw(p,layer){
    if(!p[select]||p[selected])return super.draw(p,layer);
    const view=Object.create(this);
    view.list=this.list.filter(q=>p[select](kinds[q.k],p.layer));
    super.draw.call(view,pass(p,'stream'),layer);
  }
}

function painter(p,show,stylePass,t){
  const view=Object.assign(Object.create(p),methods);
  view[select]=show;
  view[views]=new Map();
  if(stylePass)view[style]=(pass,key)=>stylePass(pass,key,t);
  return view;
}
function wrap(mod,show){
  return {meta:mod.meta,create(o){
    const impl=mod.create?mod.create(o):mod;
    function render(method,p,t,opts){
      const view=painter(p,show,o.stylePass,t);
      impl[method](view,t,opts);
      // Resolve holes only after the native neighbours on this side exist.
      if(o.stylePass)for(const part of view[views].values())part[finish]?.();
    }
    return {
      update:impl.update?.bind(impl),
      drawBack:impl.drawBack&&((p,t,opts)=>render('drawBack',p,t,opts)),
      draw:(p,t,opts)=>render('draw',p,t,opts)
    };
  }};
}
export function passes(mod){
  return {meta:mod.meta,create(o){return wrap(mod,o.show).create(o);}};
}

// Weather shaders and screen wipes also write directly into typed arrays or
// instantiate their own clipped painter. Route both write paths to the same
// two buffers. An omitted plane must not clear an earlier effect's pixels.
export function planes(mod){
  return {meta:mod.meta,create(o){
    const impl=mod.create?mod.create(o):mod;
    function route(p){
      const target=p.frame;
      const color=o.show('plane-color',p.layer)?target.color:new Uint32Array(target.color.length);
      const light=o.show('plane-light',p.layer)?target.light:new Uint32Array(target.light.length);
      const q=Object.create(p);
      q.C=color;q.L=light;q.frame={...target,color,light};
      return q;
    }
    return {update:impl.update?.bind(impl),
      drawBack:impl.drawBack&&((p,t,opts)=>impl.drawBack(route(p),t,opts)),
      draw:(p,t,opts)=>impl.draw(route(p),t,opts)};
  }};
}

// Preserve the native chain clock, actor anchors, repeated cues and relative
// coordinates. One-child moves expose individual draw operations instead.
export function cueChain(cues){
  return o=>chain(cues.map(({fx,part,...cue})=>{
    const show=cues.length===1?o.show:(_,side)=>o.show(part,side);
    return {...cue,fx:wrap(fx,show)};
  }))(o);
}
