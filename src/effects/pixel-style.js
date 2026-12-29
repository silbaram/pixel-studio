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

// Values taken from one approved drawing, separate from the glow and beam
// profiles above. Every group states where it was read and how far it holds.
// None of them is a rule for other smoke, other materials or saved layers.
const smoke={
  // Dark to light. Highlights stay narrow and there is no additive light.
  ink:['#201e32','#302c45','#413c56','#554f6a','#6e6681','#8b8198','#aaa1b3','#cec5cc'],
  // The tone shown as the layer colour. A new colour is applied around it.
  swatch:5,
  // 41 drawings at 30 fps. The first and the last one are empty.
  clock:{fps:30,frames:41,end:40,duration:1.35},
  // Exponential rates: rolls open quickly, then slow down.
  expansion:{reach:6.2,radius:8,start:.13},
  // x travel, lift, size, start frame, curl direction, depth, break-up (0–1).
  rolls:[
    [-33,16,8,2,-1,-1,.41],[31,21,10,3,1,-1,.51],
    [11,46,11,2,1,-1,.55],[-12,40,13,1,-1,-.7,.52],
    [1,54,16,0,1,0,.62],[-21,20,13,1,-1,-.18,.51],
    [21,15,12,1,1,0,.44],[5,24,17,1,-1,.28,.62],
    [-10,17,12,3,1,.48,.6],[12,14,10,4,1,.73,.58],
    [-1,11,10,5,-1,.91,.5],[-27,10,6,5,-1,.48,.42]
  ],
  // Which rolls remain when there are fewer: the column, both shoulders and
  // the two in front of its foot, so the base never opens under the peak.
  keep:[4,7,5,6,8,9,3,2,10,11,1,0],
  // 248 is the most frames of this size that fit one exported sheet with its
  // 2 px padding. A longer layer lowers its fps, as the other shapes do at 256.
  canvas:{width:256,height:256,frames:248},
  limits:{count:[6,12],rise:[24,44],spread:[60,100],drift:[-32,32],turbulence:[0,14],startSize:[2,14]}
};
const study='지면 연막 기준작 · docs/design-system/catalog.html?id=smoke.ground';
const smokeEvidence={
  ink:{source:study,scope:'고정 시점의 지면 연막. 공중·잔상·모닥불 연기는 따로 정한다.'},
  swatch:{source:'편집기 이식',scope:'색상 조절에서 바꿀 단계. 기본 색이면 여덟 색이 그대로 나온다.'},
  clock:{source:study,scope:'30fps 41장. 보이는 시간을 바꾸면 같은 비율로 늘거나 준다.'},
  expansion:{source:study,scope:'같은 크기와 길이의 지면 연막.'},
  rolls:{source:study,scope:'12덩이의 시작 0~5번, 이동, 말림과 풀리는 시점. 다른 형태의 기본값이 아니다.'},
  keep:{source:'편집기 이식',scope:'연기 수를 줄일 때만 쓴다. 기준작은 12개 모두 그린다.'},
  canvas:{source:'시드 1~1000의 범위 측정',scope:'지면 연막만. 발밑이 중심이며 기존 세 모양은 256×192px다. 프레임 상한은 출력 시트 한 장의 크기에서 나왔다.'},
  limits:{source:'편집기 이식',scope:'시드 1~1000의 경계와 형태를 확인한 조절 범위.'}
};
function freeze(value){
  for(const child of Object.values(value))if(child&&typeof child==='object')freeze(child);
  return Object.freeze(value);
}
export const groundSmoke=freeze({material:'smoke',reference:'smoke.ground',...smoke,evidence:smokeEvidence});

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
