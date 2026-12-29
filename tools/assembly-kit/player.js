// Pictures and time for the trial page. A side has a worker and a store of finished pictures; the clock goes on only with pictures that
// every side has. It starts when enough of them lie ready, so that the few pictures that take longer than they are shown for do not
// hold it up. What is left out, how often and how long it had to stop, and how long a round really took is counted and can be read.
export const FPS=30;
const AHEAD=30,START=16,ROOM=110e6;

export class Side{
  constructor(changed){this.changed=changed;this.run=0;this.store=new Map();this.size=0;this.frames=0;this.times=[];this.job=null;this.error='';}
  #start(){
    this.worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
    this.worker.onmessage=({data:m})=>{
      if(m.run!==this.run)return;
      if(m.type==='ready'){this.frames=m.frames;this.W=m.W;this.H=m.H;this.asked='';this.changed('ready',this);}
      else if(m.type==='picture'){
        this.got++;
        if(!this.store.has(m.n)){this.store.set(m.n,m);this.size+=m.rgba.byteLength;}
        if(this.times.length<2000)this.times.push([m.draw,m.all,m.n]);
        this.first??=performance.now()-this.since;this.changed('picture',this);
      }else if(m.type==='error'){this.error=m.error;this.changed('error',this);}
    };
    this.worker.onerror=e=>{e.preventDefault?.();this.error='그리는 일꾼을 시작하지 못했습니다. 페이지를 새로 고치세요.';this.changed('error',this);};
  }
  open(job,view,scene=null){
    if(!this.worker)this.#start();
    this.run++;this.store.clear();this.size=0;this.times=[];this.first=null;this.since=performance.now();this.frames=0;this.error='';this.job=job;this.asked='';this.got=0;
    this.worker.postMessage({type:'open',run:this.run,job,view,scene});
  }
  close(){this.run++;this.store.clear();this.size=0;this.job=null;this.frames=0;this.worker?.terminate();this.worker=null;}
  get(n){return this.store.get(n);}
  // Asks for picture `n` and those that come after it in the range [from,to], and lets go of the ones that are needed last.
  aim(n,[from,to]){
    if(!this.frames)return;
    const long=to-from+1,after=k=>n<from||n>to?(k?from+(k-1)%long:n):from+(n-from+k)%long,far=k=>k===n?0:k<from||k>to?1e6:(k-n+long)%long||long;
    if(this.size>ROOM)for(const k of [...this.store.keys()].sort((a,b)=>far(b)-far(a))){if(this.size<=ROOM*.9||far(k)<=AHEAD)break;this.size-=this.store.get(k).rgba.byteLength;this.store.delete(k);}
    const list=[...new Set(Array.from({length:Math.min(long,AHEAD)+1},(_,k)=>after(k)))].filter(k=>k<this.frames&&!this.store.has(k)),key=list.join();
    if(key===this.asked)return;this.asked=key;this.worker.postMessage({type:'want',run:this.run,list,got:this.got});
  }
  numbers(){
    const sort=i=>this.times.map(t=>t[i]).sort((a,b)=>a-b),at=(L,q)=>L.length?L[Math.min(L.length-1,Math.floor(L.length*q))]:0,sum=i=>{const L=sort(i);return {mean:L.reduce((a,b)=>a+b,0)/(L.length||1),p95:at(L,.95),max:L.at(-1)??0};};
    return {pictures:this.times.length,first:this.first,draw:sum(0),all:sum(1)};
  }
}

/** Time for a group of sides. `show(n)` puts picture n on the page; `range()` is the part that is repeated. */
export class Clock{
  constructor({sides,range,show,changed}){Object.assign(this,{sides,range,show,changed});this.n=0;this.rate=1;this.playing=false;this.waiting=false;this.clear();}
  clear(){this.count={shown:0,missed:0,waits:0,where:[],ready:0,stood:0,rounds:0,round:0,due:0};this.began=null;this.last=0;}
  live(){return this.sides().filter(s=>s.job);}
  ready(n){return this.live().every(s=>s.frames&&(s.store.has(n)||n>=s.frames));}
  step(n,k){const [from,to]=this.range(),long=to-from+1;return n<from||n>to?from+(k-1)%long:from+(n-from+k)%long;}
  aim(){for(const s of this.live())s.aim(this.n,this.range());}
  seek(n){this.n=n;this.wait();this.aim();if(this.ready(n))this.show(n);this.changed();}
  wait(){this.began=null;this.stalled=false;if(this.playing&&!this.waiting){this.waiting=true;this.asked=performance.now();}}
  play(){if(this.playing)return;this.playing=true;this.waiting=true;this.asked=performance.now();this.clear();const [from,to]=this.range();if(this.n<from||this.n>to)this.n=from;this.aim();this.changed();const lap=this.lap=(this.lap??0)+1;requestAnimationFrame(t=>this.#tick(t,lap));}
  pause(){this.playing=this.waiting=false;this.changed();}
  arrived(){if(!this.playing&&this.ready(this.n))this.show(this.n);}
  // The real time from the first picture of the range to the same one again; not counted when something was changed on the way.
  #shown(now,again){
    const [from,to]=this.range();
    if(again&&this.began!==null){this.count.round=now-this.began;this.count.due=(to-from+1)*1000/FPS/this.rate;this.count.rounds++;}
    if(again||this.n===from)this.began=now;
    this.last=now;this.count.shown++;this.show(this.n);if(again)this.changed();
  }
  #tick(now,lap){
    if(!this.playing||lap!==this.lap)return;requestAnimationFrame(t=>this.#tick(t,lap));
    if(this.waiting){
      const [from,to]=this.range(),need=Math.min(START,to-from+1);for(let k=0;k<need;k++)if(!this.ready(k?this.step(this.n,k):this.n))return;
      this.waiting=false;this.count.ready||=performance.now()-this.asked;
      // a little before the refresh, so that a picture always falls between two of them
      this.zero=now-8;this.done=0;
      // after a stop the same picture stands on: that is time lost, not another picture
      if(this.stalled){this.count.stood+=now-this.last;this.last=now;this.stalled=false;}else this.#shown(now,false);
      this.changed();return;
    }
    const due=Math.floor((now-this.zero)*FPS*this.rate/1000),behind=due-this.done;if(behind<=0)return;
    let k=behind;while(k&&!this.ready(this.step(this.n,k)))k--;
    if(!k){if(behind>3){this.waiting=this.stalled=true;this.asked=performance.now();this.count.waits++;if(this.count.where.length<40)this.count.where.push(this.n);this.changed();}return;}
    const n=this.step(this.n,k),again=n<=this.n;this.n=n;this.done+=k;this.count.missed+=k-1;this.#shown(now,again);this.aim();
  }
}

const rows=(p,to,W)=>{const from=new Uint32Array(p.rgba.buffer,p.rgba.byteOffset,p.w*p.h);for(let y=0;y<p.h;y++)to.set(from.subarray(y*p.w,(y+1)*p.w),(y+p.y)*W+p.x);};
/** The cells in which two pictures differ, and a picture of them. */
export function difference(a,b,W,H,background){
  const A=new Uint32Array(W*H),B=new Uint32Array(W*H),D=new Uint32Array(W*H),ground=background?(0xff000000|parseInt(background.slice(5,7)+background.slice(3,5)+background.slice(1,3),16))>>>0:0;
  A.fill(ground);B.fill(ground);if(a)rows(a,A,W);if(b)rows(b,B,W);
  let n=0;for(let i=0;i<D.length;i++)if(A[i]!==B[i]){n++;const d=Math.max(...[0,8,16].map(s=>Math.abs((A[i]>>>s&255)-(B[i]>>>s&255))));D[i]=(0xff000000|(d>90?0x5ad1ff:d>30?0x4a7dff:0x8f4a5a))>>>0;}else if(A[i]!==ground)D[i]=0xff2c2320;
  return {cells:n,rgba:new Uint8ClampedArray(D.buffer)};
}
