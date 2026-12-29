// Pictures and time for the assembly window. The worker draws ahead; the clock goes on only with pictures that are there and starts when
// enough of them lie ready. What it had to leave out and how long it stood still is counted, so that it can be said and measured.
export const FPS=30;
const AHEAD=30,START=16,ROOM=80e6;

export class AssemblyPlayer{
  constructor({show,changed,failed}){
    Object.assign(this,{show,changed,failed});this.run=0;this.store=new Map();this.size=0;this.frames=0;this.n=0;this.range=null;this.playing=this.waiting=false;this.waits=new Map();this.serial=0;this.clear();
  }
  clear(){this.count={shown:0,missed:0,waits:0,stood:0,round:0,due:0};this.began=null;this.last=0;}
  #start(){
    this.worker=new Worker(new URL('./assembly-worker.js',import.meta.url),{type:'module'});
    this.worker.onmessage=({data:m})=>{
      if(m.type==='png'){const w=this.waits.get(m.id);this.waits.delete(m.id);m.error?w?.reject(Error(m.error)):w?.resolve(m);return;}
      if(m.run!==this.run)return;
      if(m.type==='ready'){this.frames=m.frames;this.w=m.w;this.h=m.h;this.asked='';this.n=Math.min(this.n,this.span()[1]);this.aim();this.changed('ready');}
      else if(m.type==='picture'){this.got++;if(!this.store.has(m.n)){this.store.set(m.n,m);this.size+=m.rgba.byteLength;}this.took.push(m.took);if(!this.playing&&m.n===this.n)this.show(this.n);}
      else if(m.type==='error'){this.pause();this.failed(m.error);}
    };
    this.worker.onerror=e=>{e.preventDefault?.();for(const w of this.waits.values())w.reject(Error('그리는 작업을 시작하지 못했습니다.'));this.waits.clear();this.pause();this.failed('미리보기를 시작하지 못했습니다. 창을 닫았다가 다시 열어 주세요.');};
  }
  /** `range` is the part that is shown, or everything. `at` is the first frame to show. */
  open(job,background,{range=null,at=this.n}={}){
    if(!this.worker)this.#start();
    this.run++;this.store.clear();this.size=0;this.frames=0;this.got=0;this.took=[];this.range=range;this.n=range?Math.min(range[1],Math.max(range[0],at)):at;this.began=null;this.stalled=false;
    if(this.playing)this.waiting=true;
    this.worker.postMessage({type:'open',run:this.run,job,background});
  }
  close(){this.pause();this.run++;this.store.clear();this.size=0;this.frames=0;this.worker?.terminate();this.worker=null;for(const w of this.waits.values())w.reject(Error('창을 닫아 저장을 멈췄습니다.'));this.waits.clear();}
  png(job,n){if(!this.worker)this.#start();const id=++this.serial;return new Promise((resolve,reject)=>{this.waits.set(id,{resolve,reject});this.worker.postMessage({type:'png',id,job,n});});}
  get(n){return this.store.get(n);}
  span(){const last=Math.max(0,this.frames-1);return this.range?[Math.min(this.range[0],last),Math.min(this.range[1],last)]:[0,last];}
  step(n,k){const [from,to]=this.span(),long=to-from+1;return n<from||n>to?from+(k-1)%long:from+(n-from+k)%long;}
  // Asks for this picture and those after it, and lets go of the ones that are needed last.
  aim(){
    if(!this.frames)return;
    const [from,to]=this.span(),long=to-from+1,n=this.n,far=k=>k===n?0:k<from||k>to?1e6:(k-n+long)%long||long;
    if(this.size>ROOM)for(const k of [...this.store.keys()].sort((a,b)=>far(b)-far(a))){if(this.size<=ROOM*.9||far(k)<=AHEAD)break;this.size-=this.store.get(k).rgba.byteLength;this.store.delete(k);}
    const list=[...new Set(Array.from({length:Math.min(long,AHEAD)+1},(_,k)=>k?this.step(n,k):n))].filter(k=>!this.store.has(k)),key=list.join();
    if(key===this.asked)return;this.asked=key;this.worker.postMessage({type:'want',run:this.run,list,got:this.got});
  }
  seek(n){
    // The length is not known yet: the frame is taken up as soon as it is.
    if(!this.frames){if(this.playing)this.pause();this.n=n;return;}
    const [from,to]=this.span();this.n=Math.min(to,Math.max(from,n));if(this.playing)this.pause();this.aim();if(this.store.has(this.n))this.show(this.n);this.changed('time');}
  play(){
    if(this.playing)return;const [from,to]=this.span();if(this.n>=to||this.n<from)this.n=from;
    this.playing=this.waiting=true;this.stalled=false;this.clear();this.aim();this.changed('time');const lap=this.lap=(this.lap??0)+1;requestAnimationFrame(t=>this.#tick(t,lap));
  }
  pause(){if(!this.playing)return;this.playing=this.waiting=false;this.changed('time');}
  #shown(now,again){
    if(again&&this.began!==null){const [from,to]=this.span();this.count.round=now-this.began;this.count.due=(to-from+1)*1000/FPS;}
    if(again||this.n===this.span()[0])this.began=now;
    this.last=now;this.count.shown++;this.show(this.n);this.changed('time');
  }
  #tick(now,lap){
    if(!this.playing||lap!==this.lap)return;requestAnimationFrame(t=>this.#tick(t,lap));
    if(!this.frames)return;
    if(this.waiting){
      const [from,to]=this.span(),need=Math.min(START,to-from+1);for(let k=0;k<need;k++)if(!this.store.has(k?this.step(this.n,k):this.n))return;
      this.waiting=false;this.zero=now-8;this.done=0;
      if(this.stalled){this.count.stood+=now-this.last;this.last=now;this.stalled=false;}else this.#shown(now,false);
      this.changed('time');return;
    }
    const due=Math.floor((now-this.zero)*FPS/1000),behind=due-this.done;if(behind<=0)return;
    let k=behind;while(k&&!this.store.has(this.step(this.n,k)))k--;
    if(!k){if(behind>3){this.waiting=this.stalled=true;this.count.waits++;this.changed('time');}return;}
    const n=this.step(this.n,k),again=n<=this.n;this.n=n;this.done+=k;this.count.missed+=k-1;this.#shown(now,again);this.aim();
  }
}
