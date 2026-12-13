'use strict';
(() => {
  const {effects,tile}=window.materialAudit;
  const el=id=>document.getElementById(id);
  const make=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const btn=(label,click,cls)=>{
    const b=make('button',label,cls);b.onclick=click;return b;
  };
  const link=(label,url)=>{
    const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener';return a;
  };
  const join=(node,...kids)=>{node.append(...kids);return node;};
  function thumb(r,cls=''){
    const img=make('span',null,'thumb '+cls);
    const cols=tile.cols,rows=Math.ceil(effects.length/cols);
    img.style.backgroundSize=cols*100+'% '+rows*100+'%';
    img.style.backgroundPosition=(r.thumbnail%cols)/(cols-1)*100+'% '+Math.floor(r.thumbnail/cols)/(rows-1)*100+'%';
    return img;
  }
  function download(text,mime,name){
    const a=make('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
  function preview(r,holder){
    const proof=r.proof,[w,h]=r.size,count=r.stats.frames;
    const asset=new Image();
    const pair=make('div',null,'pair');
    const canvases=['원본','선택한 재료'].map(label=>{
      const c=make('canvas');c.width=w;c.height=h;c.setAttribute('aria-label',label);
      pair.append(join(make('figure'),make('figcaption',label),c));return c;
    });
    const slider=make('input');slider.type='range';slider.min=0;slider.max=count-1;
    slider.setAttribute('aria-label','프레임');
    const position=make('output'),play=btn('재생',toggle,'play');
    let index=0,current=proof.layers[0].peak,timer=null;
    function paint(){
      slider.value=current;
      position.textContent=(current+1)+' / '+count;
      if(!asset.naturalWidth)return;
      for(const [i,canvas] of canvases.entries()){
        const ctx=canvas.getContext('2d');
        const row=(i?(index+1)*proof.stride:0)+Math.floor(current/proof.cols);
        ctx.clearRect(0,0,w,h);
        ctx.drawImage(asset,current%proof.cols*w,row*h,w,h,0,0,w,h);
      }
    }
    function toggle(){
      if(timer!==null){stop();return;}
      play.textContent='정지';
      const start=performance.now(),offset=current;
      const tick=now=>{
        current=(offset+Math.floor((now-start)*r.fps/1000))%count;
        paint();timer=requestAnimationFrame(tick);
      };
      timer=requestAnimationFrame(tick);
    }
    const stop=()=>{if(timer!==null)cancelAnimationFrame(timer);timer=null;play.textContent='재생';};
    function choose(i){
      index=i;
      const part=proof.layers[i];
      if(timer===null)current=part.peak;
      pair.querySelector('figure:last-child figcaption').textContent=part.label;
      paint();
    }
    slider.oninput=()=>{stop();current=Number(slider.value);paint();};
    asset.onload=paint;asset.src=proof.image;
    holder.append(pair,join(make('div',null,'transport'),play,slider,position));
    return {choose,stop};
  }

  window.auditView={el,make,btn,link,join,thumb,download,preview};
})();
