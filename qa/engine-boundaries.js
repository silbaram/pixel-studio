// Evaluated by engine-kit-browser.py inside an exported game.html, with its events.json.
// Drives the web player to the times around every change: 1 ms and one binary digit
// before it, exactly at it, and as far after it. The steps and what was drawn go to
// web-boundaries.json. godot-boundaries.gd then takes the very same steps.
data=>{
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),player=window.studioGame;
  const bits=new DataView(new ArrayBuffer(8));
  const digit=(value,by)=>{
    if(!value)return by>0?5e-324:0;
    bits.setFloat64(0,value);bits.setBigInt64(0,bits.getBigInt64(0)+BigInt(by));return bits.getFloat64(0);
  };
  const around=time=>[time-.001,digit(time,-1),time,digit(time,1),time+.001];
  // Godot's JSON reader would change the last digit, so the numbers travel as bytes.
  const pack=times=>btoa(String.fromCharCode(...new Uint8Array(Float64Array.from(times).buffer)));
  const cases=[],drawn=[];
  const paint=ctx.drawImage,nextFrame=window.requestAnimationFrame,stopFrame=window.cancelAnimationFrame;
  let sprites=[],tick=null;
  ctx.drawImage=function(image,x,y,w,h,dx,dy){
    const m=this.getTransform();
    sprites.push([image.src.split('/').pop(),x,y,w,h,dx,dy,m.e,m.f,m.a,m.b]);
  };
  window.requestAnimationFrame=callback=>{tick=callback;return 1;};
  window.cancelAnimationFrame=()=>{tick=null;};
  const see=()=>{
    const [,hits,state]=document.querySelector('output').textContent.match(/(\d+)회 · (.+)/);
    const row=[Number(hits),Number(canvas.dataset.active),state==='완료',sprites];
    sprites=[];return row;
  };

  // Every picture of every layer, its end or its repeats, from three starting times.
  const contact=data.runs[1].find(e=>e.type==='contact').at;
  for(const [index,layer] of data.layers.entries())for(const at of [0,contact,4321.0625]){
    const events=[{id:7,type:'shot',x:70,y:80,angle:0}];
    if(layer.trigger!=='shot')events.push({id:7,type:layer.trigger,x:180,y:80,angle:20,reason:layer.reason});
    const start=at+layer.delay,times=[],marks=[];
    for(const lap of layer.loop?[0,1,2,9,99]:[0])for(const [picture,{end}] of layer.frames.entries())
      for(const [i,time] of around(start+(lap*layer.duration+end)).entries()){times.push(time);marks.push([lap,picture,i-2]);}
    player.reset();sprites=[];
    for(const event of events)player.dispatch(event,at);
    drawn.push(times.map(time=>{player.draw(time);return see();}));
    cases.push({layer:index,at,marks,events,start:pack([at]),times:pack(times)});
  }

  // The examples from their own queue: hits, cancellation and what follows them.
  for(const [run,events] of data.runs.entries()){
    player.play(run);sprites=[];
    const deltas=[],clocks=[],marks=[],rows=[];
    let last=2**-20,clock=0;
    const refresh=ms=>{
      const passed=(ms-last)/1000,callback=tick;
      tick=null;last=ms;clock+=passed;deltas.push(passed);clocks.push(clock);
      callback(ms);rows.push(see());
    };
    refresh(last);marks.push(null);
    const times=[...new Set(events.map(e=>e.at))].flatMap(at=>around(at).map((time,i)=>[time,at,i-2]));
    for(const [time,at,step] of times){
      if(!tick)break;  // Nothing is left to play after a cancellation.
      if(time<=clock)continue;
      // The queue only knows the time of a refresh in ms. Find the one that gives this clock.
      const near=last+(time-clock)*1000;
      const ms=Array.from({length:65},(_,i)=>digit(near,i%2?(i+1)/2:-i/2)).find(ms=>clock+(ms-last)/1000===time);
      if(ms===undefined){if(step===0)throw Error('no refresh at '+time);continue;}
      refresh(ms);marks.push([at,step]);
    }
    for(let i=0;tick&&i<1800;i++){refresh(last+1000/60);marks.push(null);}
    if(tick)throw Error('unfinished example '+run);
    drawn.push(rows);cases.push({run,marks,clocks:pack(clocks),deltas:pack(deltas)});
  }
  ctx.drawImage=paint;window.requestAnimationFrame=nextFrame;window.cancelAnimationFrame=stopFrame;
  player.reset();
  return {cases,drawn};
}
