// Native world coordinates, before any user tint, placement or scaling.
const strike='lightning/lightning-strike',ice='ice/ice-spikes',water='water/drip',wind='nature/tornado';
export const elementProfiles=new Map();
function describe(source,parts){
  for(const [key,description] of Object.entries(parts))elementProfiles.set(source+'#'+key,description);
}
describe(strike,{
  leader:'아래로 뻗는 선행 방전의 끝에 빛을 모읍니다.',
  bolt:'번개 중심의 흰빛을 남기고 가는 가지와 주변 번짐을 분리합니다.',
  impact:'명중점의 섬광을 남기고 화면 위로 번지는 빛을 줄입니다.',
  cooling:'마지막 방전 뒤 남은 빛을 위쪽부터 서서히 식힙니다.',
  arcs:'지면을 타고 옆으로 뻗는 갈래의 끝을 살립니다.',
  lights:'세 번의 방전에서 바닥에 가까운 빛을 남깁니다.'
});
describe(ice,{
  blade:'결정의 밝은 끝과 짙은 밑면을 나누고 성장 방향으로 빛이 지나갑니다.',
  shape:'부서진 결정의 큰 면은 바닥에 닿을수록 어두워집니다.',
  line:'파쇄 직후 날카로운 모서리가 드러나고 착지하며 빛이 줄어듭니다.',
  'bits-draw':'솟는 얼음 가루와 파쇄 뒤 가라앉는 파편의 명암을 구분합니다.',
  glow:'서리가 깔린 바닥의 빛을 눌러 결정의 밑선을 살립니다.',
  'lights-draw':'성장할 때와 깨질 때의 섬광이 얼음 면을 덮지 않게 합니다.'
});
describe(water,{
  puddle:'수면의 깊은 안쪽과 빛을 받는 먼 가장자리를 나눕니다.',
  solid:'맺힌 물방울의 밝은 면과 낙하 중 짙은 테두리를 살립니다.',
  line:'낙하 속도가 붙을수록 물방울 뒤쪽의 줄이 옅어집니다.',
  ring:'파문의 앞선을 강조하고 다음 물방울이 맺히기 전에 잦아들게 합니다.',
  glow:'낙하 중 반사광과 수면에 닿는 짧은 빛을 구분합니다.'
});
describe(wind,{
  body:'회오리의 중심은 비치게 두고 바닥에서 위로 이어지는 흐름을 만듭니다.',
  pixels:'회오리 앞을 감는 바람과 뒤로 넘어가는 띠를 구분합니다.',
  crown:'윗구름의 밝은 가장자리와 아래쪽 그늘을 나눕니다.',
  debris:'앞으로 도는 잎과 뒤쪽 파편의 깊이를 구분합니다.',
  glow:'위쪽 섬광의 번짐을 줄이고 바람 끝의 작은 빛을 남깁니다.'
});

const clamp=v=>Math.max(0,Math.min(1,v));
const ramp=(t,start,end)=>{
  const k=clamp((t-start)/(end-start));
  return k*k*(3-2*k);
};
const byte=n=>Math.min(255,Math.round(n));
const shade=(c,k)=>c&0xff000000|byte((c&255)*k)|byte((c>>>8&255)*k)<<8|byte((c>>>16&255)*k)<<16;
const bright=c=>Math.max(c&255,c>>>8&255,c>>>16&255);

// The hand-separated strike has a complete colour and light buffer per
// selected pass. Use actual coverage to find the forks for every new seed.
export function gradeStrike(frame,{key},at,strength){
  const {color,light,w,ox,oy}=frame,amount=strength/100;
  // Follow the nine original steps from the cloud to the meeting point.
  const step=clamp((Math.floor((at/30-.48)/.28*9)+1)/9);
  const front=-224+194*Math.pow(step,1.2);
  for(let i=0;i<color.length;i++){
    const c=color[i],l=light[i];
    if(!c&&!l)continue;
    const x=ox+i%w,y=oy+Math.floor(i/w);
    const high=clamp(-y/224),side=clamp(Math.abs(x)/42);
    let gain=1,glow=1,opacity=1;
    switch(key){
      case 'leader':{
        const tip=1-ramp(Math.abs(y-front),3,42);
        gain=.76+.52*tip;
        glow=.64+.58*tip;
        break;
      }
      case 'bolt':{
        const thin=c&&(!color[i-1]||!color[i+1])&&(!color[i-w]||!color[i+w]);
        gain=thin ? .71 : bright(c)<200 ? .84 : 1.08;
        glow=.81-.42*ramp(bright(l),52,255);
        break;
      }
      case 'impact':
        gain=bright(c)<205 ? .72 : 1.12;
        glow=.32+.42*(1-ramp(-y,0,35));
        break;
      case 'cooling':{
        const decay=ramp(at+high*6,45,68);
        gain=1.08-.58*decay;
        opacity=1-.82*decay;
        glow=.91-.78*decay;
        break;
      }
      case 'arcs':
        gain=.71+.53*side;
        glow=.48+.57*side;
        break;
      case 'lights':
        glow=.34+.34*(1-ramp(-y,0,56))-.18*side;
        break;
    }
    if(c){
      const a=Math.max(1,Math.round((c>>>24)*(1+amount*(opacity-1))));
      color[i]=a<<24|shade(c,1+amount*(gain-1))&0xffffff;
    }
    if(l)light[i]=shade(l,1+amount*(glow-1));
  }
}

// Expanded effects interleave the same primitive with different helpers,
// sometimes on both sides. Decorate only the local, selected painter view.
// This keeps the native dither, order, random stream and particle simulation.
export function elementStyle(source,layers){
  if(source!==ice&&source!==water&&source!==wind)return;
  const weights=new Map();
  for(const {id,quality} of layers)if(quality)weights.set(id.slice(source.length+1),quality.strength/100);
  if(!weights.size)return;
  return (p,key,t)=>{
    const amount=weights.get(key);
    if(!amount)return;
    const mix=k=>1+amount*(k-1);
    const {put,blendPx,add}=p,back=p.layer==='back';
    const at=Math.round(t*30);
    // The frost front reaches x=172 at 0.48 s. The blades break at 1.42 s.
    const settle=ramp(at,43,72);
    // Two full rotations over the native two-second loop.
    const phase=2*Math.PI*t;
    const landing=ramp(at,34,36)*(1-ramp(at,36,41));
    const ringFade=1-.98*ramp(at,42,47);
    function tone(x,y,c){
      // Cyan and the white facet both have a near-maximum blue channel.
      // Use luminance to separate the two on the user's own ramp.
      const value=.21*(c&255)+.72*(c>>>8&255)+.07*(c>>>16&255);
      if(source===ice){
        const height=clamp(-y/50);
        switch(key){
          case 'blade':{
            const glint=1-ramp(Math.abs(x-172*(t-.04)/.44),0,38);
            return (value<189 ? .67 : 1.02)+.23*height+.21*glint;
          }
          case 'shape':return .74+.34*height-.18*settle;
          case 'line':return (value<210 ? .72 : 1.12)-.34*settle;
          case 'bits-draw':return .72+.39*height+(at>=43 ? .18-.42*settle : 0);
        }
      }
      if(source===water){
        switch(key){
          case 'puddle':return y<-4 ? 1.20 : .64+.18*clamp(Math.abs(x)/20);
          case 'solid':return value>215 ? 1.08 : .59+.14*clamp(-y/62);
          case 'line':return (value>155 ? 1.14 : .87)-.20*ramp(at,24,35);
          case 'ring':return back ? .72 : 1.18;
        }
      }
      if(source===wind){
        switch(key){
          case 'pixels':return back ? .65 : value>146 ? 1.18 : .79;
          case 'crown':return back ? .75 : y<-115 ? 1.18 : .78;
          case 'body':return .84+.14*Math.sin(phase+y*.16);
          case 'debris':return back ? .58 : 1.16;
        }
      }
      return 1;
    }
    p.put=(x,y,c,a=1)=>{
      const color=shade(c,mix(tone(x,y,c)));
      // The native ring is still visible just before the loop restarts.
      // Dissolve into the existing pool without changing the pool itself.
      if(source===water&&key==='ring'&&at>43&&a===1)
        blendPx.call(p,x,y,color,mix(ringFade));
      else put.call(p,x,y,color,a);
    };
    p.blendPx=(x,y,c,a)=>{
      const flow=source===wind&&key==='body' ? .88+.20*Math.sin(phase+y*.16) : 1;
      blendPx.call(p,x,y,shade(c,mix(tone(x,y,c))),Math.min(1,a*mix(flow)));
    };
    p.add=(x,y,c,k=1)=>{
      let gain=1;
      if(source===ice)gain=key==='lights-draw' ? (at>=43 ? .46 : .62) : .42+.35*clamp(-y/45);
      if(source===water)gain=key==='ring' ? ringFade : (y<-12 ? .72 : .38+.62*landing);
      if(source===wind)gain=y<-88 ? .48 : .94;
      add.call(p,x,y,c,k*mix(gain));
    };
  };
}
