// A local view of the upstream painter. Neither the shared Painter prototype
// nor any original module is modified. The original simulation always runs.
import {Painter} from '../../../upstream/src/core/painter.js';
import {Particles,P} from '../../../upstream/src/core/sim.js';
import {chain} from '../../../upstream/src/core/chain.js';
import {cells,quick} from './quick-painter.js';

const select=Symbol('pass'),selected=Symbol('inside'),views=Symbol('views'),style=Symbol('style'),finish=Symbol('finish'),apart=Symbol('apart'),lanes=Symbol('lanes');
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
    const split=this[apart];
    if(split?.inside&&split.inside!==key)return;
    if(this[select](key,this.layer)){
      const view=pass(this,key);
      // A style can also adjust an outer primitive (e.g. the clipped rune lines).
      const run=Object.hasOwn(view,name)?view[name]:this[lanes]&&quick[name]||draw;
      return split?within(split,key,run,view,args):run.apply(view,args);
    }
  };
}

// `owner` is the layer a pass belongs to. All kinds of particles share one key.
export function pass(p,key,owner=key){
  if(!p?.[select]||p[selected])return p;
  const cache=p[views],name=owner===key?key:owner+' '+key;
  if(!cache.has(name)){
    const layers=p[apart]?.layers,on=layers?layers.has(owner):key==='stream'||p[select](key,p.layer);
    const view=Object.create(base(p,on));
    view[selected]=key;
    if(on){
      if(layers)aim(view,layers.get(owner).buffer);
      const done=p[style]?.(view,key,owner);
      if(typeof done==='function')view[finish]=done;
    }
    cache.set(name,view);
  }
  return cache.get(name);
}
// Some drawings share one helper with others of the same layer. Where the effect goes
// through a list of its own a version can take that list over under a `name`. Without one
// nothing is taken, and the original goes on.
export function offer(p,key,name,...list){
  const view=pass(p,key);
  if(!Object.hasOwn(view,name))return false;
  view[name](...list);
  return true;
}
// What all views of a painter have in common. Inside a pass every operation is the
// painter's own again. A pass that is not shown does nothing.
const names=Object.keys(methods),inside=Symbol('inside'),silent=Symbol('silent');
const plain=Object.fromEntries(names.map(name=>[name,Painter.prototype[name]]));
// These draw single cells or light and never call back.
const simple=new Set([...primitives.pixels.split(' '),...primitives.glow.split(' '),'glowLine','glowRing']);
const noted=Object.fromEntries(names.map(name=>[name,simple.has(name)?plain[name]:function(...args){
  return within(this[apart],this[selected],plain[name],this,args);
}]));
const nothing=Object.fromEntries(names.map(name=>[name,()=>{}]));
// The same for a source that is drawn the quick way. See quick-painter.js.
const plainly={...plain,...quick},notedly={...noted,...Object.fromEntries(Object.keys(quick).map(name=>[name,simple.has(name)?quick[name]:function(...args){
  return within(this[apart],this[selected],quick[name],this,args);
}]))};
function base(p,on){
  // An effect can put a painter of its own in between, with other operations.
  if(!Object.hasOwn(p,views))return on?p:Object.assign(Object.create(p),nothing);
  return p[on?inside:silent]??=Object.assign(Object.create(p),!on?nothing:p[lanes]?p[apart]?notedly:plainly:p[apart]?noted:plain);
}

// One run of an effect can draw several of its layers, each into a buffer of its
// own: `split.layers` maps the key of a part to {buffer,stylePass}. The picture of
// each is the one it gets alone, because every operation belongs to one part. A
// shader can call another part's operation for each of its cells. Alone that part
// never gets there, so `split.inside` keeps it out here as well.
// An effect that reaches past the passes to the frame itself cannot be taken apart.
// That sets `split.direct`, and the caller has to draw its layers one by one.
function within(split,key,run,view,args){
  const before=split.inside;
  split.inside=key;
  try{return run.apply(view,args);}finally{split.inside=before;}
}
const planesOf=['C','L','frame','get'];
function aim(view,frame){
  const values=[frame.color,frame.light,frame,Painter.prototype.get];
  planesOf.forEach((name,i)=>Object.defineProperty(view,name,{value:values[i],writable:true}));
}
function guard(view,p,split){
  for(const name of planesOf)Object.defineProperty(view,name,{
    get(){split.direct=true;return p[name];},set(){split.direct=true;}
  });
}

export class LayerParticles extends Particles{
  draw(p,layer){
    if(!p[select]||p[selected])return super.draw(p,layer);
    const emit=(target,shown)=>{
      const view=Object.create(this);
      view.list=this.list.filter(shown);
      // A style can draw some particles itself and hand back the others.
      if(Object.hasOwn(target,'particles'))view.list=target.particles(view.list,layer);
      super.draw.call(view,target,layer);
    };
    if(!p[apart])return emit(pass(p,'stream'),q=>p[select](kinds[q.k],p.layer));
    for(const [key,{stylePass}] of p[apart].layers)if(stylePass||key.startsWith('sim-'))
      emit(pass(p,'stream',key),q=>kinds[q.k]===key);
  }
}

// The cells a drawing writes one by one, tens of thousands a frame. Where they go is
// looked up once in a drawing, for that is the same for all of them. An operation a
// style has taken over goes the common way.
const swift={...methods};
for(const [key,names] of [['pixels','px put dot blend blendPx'],['glow','add light']])for(const name of names.split(' ')){
  const native=Painter.prototype[name],draw=cells[name]??((view,x,y,c,a)=>native.call(view,x,y,c,a));
  swift[name]=function(x,y,c,a){
    if(this[selected])return native.call(this,x,y,c,a);
    const {inside}=this[apart]??{};
    if(inside&&inside!==key)return;
    const known=this[lanes];
    let view=known[name];
    if(view===undefined){
      view=this[select](key,this.layer)?pass(this,key):null;
      if(view&&view[name]!==native)view=false;
      known[name]=view;
    }
    if(view)draw(view,x,y,c,a);
    else if(view===false)methods[name].call(this,x,y,c,a);
  };
}

function painter(p,show,{stylePass,layersApart:split,quick},t){
  const view=Object.assign(Object.create(p),quick?swift:methods);
  view[views]=new Map();
  if(quick)view[lanes]={};
  if(split){
    guard(view,p,split);
    view[apart]=split;
    view[select]=key=>split.layers.has(key);
    view[style]=(pass,key,owner)=>split.layers.get(owner).stylePass?.(pass,key,t);
    return view;
  }
  view[select]=show;
  if(stylePass)view[style]=(pass,key)=>stylePass(pass,key,t);
  return view;
}
function wrap(mod,show){
  return {meta:mod.meta,create(o){
    const impl=mod.create?mod.create(o):mod;
    function render(method,p,t,opts){
      const view=painter(p,show,o,t);
      impl[method](view,t,opts);
      // Resolve holes only after the native neighbours on this side exist.
      if(view[style])for(const part of view[views].values())part[finish]?.();
    }
    return {
      update:impl.update?.bind(impl),
      drawBack:impl.drawBack&&((p,t,opts)=>render('drawBack',p,t,opts)),
      draw:(p,t,opts)=>render('draw',p,t,opts)
    };
  }};
}
export function passes(mod){
  return {meta:mod.meta,splits:true,create(o){return wrap(mod,o.show).create(o);}};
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
