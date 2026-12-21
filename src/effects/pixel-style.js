// High Detail Pixel. Keep drawing parameters separate from user controls
// (colour, intensity, placement and duration) and from game event timing.
const defaults={fps:15,outerPattern:'checker'};
const profiles={
  glow:{
    highlightMix:.64,midMix:.35,
    shiftColor:'#c2286e',shiftMix:.26,bandTint:[0,.5,1,1],
    thresholds:[.42,.19,.06,.012],power:[.72,.36,.17,.1]
  },
  beam:{
    shadowColor:'#32205a',shadowMix:.3,midMix:.5,
    shiftColor:'#6422af',shiftMix:.22,bandTint:[0,0,1,1],
    thresholds:[.16,.38,.7,1],power:[.5,.28,.145,.085]
  }
};

// Only accept the fields for this material. Copy arrays before freezing so
// comparisons cannot alter defaults, another drawing, or the caller's data.
export function pixelTokens(material,overrides={}){
  if(typeof material!=='string'||!Object.hasOwn(profiles,material))throw Error('Unknown pixel material');
  if(!overrides||typeof overrides!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(overrides)))
    throw Error('Expected a pixel token object');
  const tokens={...defaults,...profiles[material]};
  for(const [key,value] of Object.entries(overrides)){
    if(!Object.hasOwn(tokens,key))throw Error('Unknown pixel token: '+key);
    tokens[key]=value;
  }
  const unit=n=>Number.isFinite(n)&&n>=0&&n<=1;
  for(const [key,value] of Object.entries(tokens)){
    let valid;
    if(key==='fps')valid=Number.isInteger(value)&&value>0&&value<=30;
    else if(key==='outerPattern')valid=value==='checker'||value==='solid';
    else if(key.endsWith('Color'))valid=typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
    else if(['thresholds','power','bandTint'].includes(key)){
      valid=Array.isArray(value)&&value.length===4&&Array.from(value).every(unit);
      if(valid){
        const ascending=key==='bandTint'||(key==='thresholds'&&material==='beam');
        valid=value.every((v,i)=>{
          if(!i)return true;
          const delta=ascending?v-value[i-1]:value[i-1]-v;
          return key==='thresholds'?delta>0:delta>=0;
        });
        tokens[key]=Object.freeze([...value]);
      }
    }else valid=unit(value);
    if(!valid)throw Error('Invalid pixel token: '+key);
  }
  return Object.freeze({material,...tokens});
}

// This function is embedded once per compiled project. Keep it closed over
// its two arguments only. A saved project needs no editor modules to draw.
export function createPixelTools(fx,tokens){
  const {fps,power,thresholds,outerPattern}=tokens;
  const beam=tokens.material==='beam';
  const shift=fx.hex(tokens.shiftColor);
  function sample(time,duration){
    const t=Math.floor(time*fps+1e-6)/fps;
    // The beam head starts between the first and last 30 Hz samples of a
    // held drawing. A flash shorter than one drawing still has a shaft.
    const lead=beam?Math.min((1/fps-1/30)/2,(duration-t)/2):0;
    return [t,(t+lead)/duration];
  }
  function palette(c,accent){
    const hot=fx.rgb(fx.red(accent),fx.green(accent),fx.blue(accent));
    const shifted=fx.mix(c,shift,tokens.shiftMix);
    const bands=tokens.bandTint.map(k=>fx.mix(c,shifted,k));
    if(beam){
      const shadow=fx.mix(fx.scale(c,.5),fx.hex(tokens.shadowColor),tokens.shadowMix);
      return {ink:[shadow,c,fx.mix(c,hot,tokens.midMix),hot],bands};
    }
    const light=fx.mix(c,hot,tokens.highlightMix);
    return {ink:[c,fx.mix(c,light,tokens.midMix),light,hot],bands};
  }
  // Bands always run from the brightest to the dimmest. Beam distance
  // increases outward, whereas glow energy decreases outward.
  function band(value){
    for(let i=0;i<thresholds.length;i++){
      if(beam?value<thresholds[i]:value>thresholds[i])return i;
    }
    return thresholds.length;
  }
  function visible(i,x,y){
    return i>=0&&i<power.length&&(i<power.length-1||outerPattern==='solid'||!((x+y)&1));
  }
  return {sample,palette,band,visible,power};
}

export function pixelToolsSource(material,overrides){
  const tokens=pixelTokens(material,overrides);
  return 'const pixel=('+createPixelTools.toString()+')(fx,'+JSON.stringify(tokens)+');';
}
