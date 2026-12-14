// These profiles grade the selected native pass in world coordinates.
// Time is the source frame, including the lead-in of a trimmed selection.
const shot='fire/fireball#',blast='explosions/big-explosion#';
export const fireProfiles=new Map([
  [shot+'body','중심에서 꼬리 방향으로 열기가 흐르고 바깥 윤곽은 어둡게 남습니다.'],
  [shot+'core','진행 방향의 밝은 핵과 주황빛 테두리를 분리합니다.'],
  [shot+'tail','머리에서 멀어질수록 꼬리의 열기와 빛이 식습니다.'],
  [shot+'corona','위아래 불꽃이 번갈아 밝아지며 본체를 감쌉니다.'],
  [shot+'smoke','위쪽에 빛이 닿는 연기와 식어 가는 아래쪽을 구분합니다.'],
  [shot+'embers','작은 잔불의 중심을 남기고 뒤쪽의 번짐을 줄입니다.'],
  [shot+'glow','앞쪽의 밝은 핵과 꼬리가 넓은 흰빛에 묻히지 않도록 빛을 모읍니다.'],
  [blast+'dome','첫 순간의 흰 중심을 남기고 가장자리부터 열기를 줄입니다.'],
  [blast+'flare','중심 섬광이 짧게 번쩍인 뒤 연쇄 섬광에 자리를 내줍니다.'],
  [blast+'lights','첫 섬광의 번짐을 누르고 뒤따르는 두 번의 폭발에 맞춰 빛을 냅니다.'],
  [blast+'pool','지면의 반사광을 중앙에 모으고 폭발 직후부터 서서히 줄입니다.'],
  [blast+'shell','반구의 윗선을 강조하고 아래쪽 잔광을 먼저 줄입니다.'],
  [blast+'wave','지면을 스치는 파동의 앞선을 밝히고 뒷선을 먼저 지웁니다.'],
  [blast+'flashes','연쇄 섬광이 두 번 짧게 번쩍이고 각각 한 프레임 뒤 식습니다.'],
  [blast+'rings','연쇄 고리가 퍼질수록 선이 가늘게 사라집니다.'],
  [blast+'plume','화염구의 중심이 식으며 불빛이 잦아들고 위쪽 연기가 드러납니다.'],
  [blast+'column','연기 기둥의 가장자리와 솟아오르는 윗부분에 빛을 남깁니다.'],
  [blast+'fire','불꽃 입자는 첫 섬광 뒤에 두드러지고 바깥쪽부터 식습니다.'],
  [blast+'scorch','지면의 뜨거운 자국에서 잔열이 빠지고 그을음이 남습니다.']
]);

const clamp=v=>Math.max(0,Math.min(1,v));
function ramp(t,start,end){
  const v=clamp((t-start)/(end-start));
  return v*v*(3-2*v);
}
const byte=v=>Math.min(255,Math.max(0,Math.round(v)));
const blend=(a,b,k)=>byte(a+(b-a)*k);

// No re-sampling. Top and bottom contours come from the native coverage.
// All alpha ramps stay positive while shading so neighbours remain readable.
export function gradeFire(frame,part,at,strength){
  const {w,ox,oy,color,light}=frame;
  const k=strength/100, key=part.key;
  const phase=2*Math.PI*at/part.frames;
  const life=clamp((at-part.first)/Math.max(1,part.last-part.first));
  const fade=ramp(life,.48,1);
  const cooling=ramp(at,13,48);
  const heat=1-ramp(at,12,66);
  const flicker=.5+.5*Math.sin(phase*3);
  const flash=Math.max(0,1-Math.abs(at-4)/3,1-Math.abs(at-8)/3);
  for(let i=0;i<color.length;i++){
    const c=color[i],l=light[i],a=c>>>24;
    if(!a&&!(l&0xffffff))continue;
    const col=i%w,x=ox+col+.5,y=oy+Math.floor(i/w)+.5;
    const top=!(color[i-w]>>>24),bottom=!(color[i+w]>>>24);
    const rim=top||bottom||!col||col===w-1||!(color[i-1]>>>24&&color[i+1]>>>24);
    const r=c&255,g=c>>>8&255,b=c>>>16&255;
    const hot=Math.min(r,g,b)>220;
    const rear=clamp(-x/82);
    let gain=1,warm=0,lift=0,alpha=1,lightGain=1;
    switch(key){
      case 'core': {
        const d=Math.hypot(x-.8,y);
        gain=d<3.1 ? 1.19 : rim ? .74 : 1.04;
        warm=d>3.1 ? .26 : .03;
        lift=d<2.5 ? 12+10*flicker : 0;
        break;
      }
      case 'body':
      case 'tail': {
        // Two crests travel away from the nose per loop. The offset between
        // the body and the wake keeps their highlights from pulsing in sync.
        const tail=key==='tail';
        const crest=Math.sin(phase*2+x*.19+(tail?1.2:0));
        gain=(rim ? .74 : 1.09)+(hot?0:.095*crest)-.19*rear;
        if(hot)gain=1-.16*rear;
        warm=rear*.38+(rim ? .14 : 0);
        lightGain=.83-.38*rear+.09*crest;
        break;
      }
      case 'corona': {
        const pulse=Math.sin(phase*4+.28*x)*(y<0?1:-1);
        gain=(hot ? 1 : rim ? .85 : 1.04)+.15*pulse;
        alpha=.88+.12*pulse;
        warm=.15-.10*pulse;
        break;
      }
      case 'smoke':
        lift=(top?29:bottom?5:17)*(1-.4*rear);
        gain=top?1.13:.94;
        alpha=.94-.24*rear;
        break;
      case 'embers':
        gain=rim&&!hot ? .88 : 1.04;
        warm=.15+.34*rear;
        lightGain=.72-.36*rear;
        break;
      case 'glow': {
        const d=Math.hypot(x,y*1.18);
        lightGain=(.28+.46*(1-ramp(d,2,26))+.18*rear)*(.94+.06*flicker);
        break;
      }
      case 'dome': {
        const d=Math.hypot(x,y)/Math.max(26,44-5*at);
        warm=.07+.65*ramp(d,.27,.96)+.17*life;
        gain=(rim ? .83 : 1)-.16*life;
        lightGain=.42-.25*life;
        break;
      }
      case 'flare':
        warm=.1+.45*life;
        alpha=1-.64*ramp(at,1,6);
        lightGain=.88-.54*life;
        break;
      case 'lights':
        lightGain=(.38+.48*flash)*(1-.6*fade);
        break;
      case 'pool':
        lightGain=(.92-.49*ramp(at,1,20))*(1-.46*ramp(Math.abs(x),12,105));
        break;
      case 'shell':
        gain=rim?1.04:1.12;
        warm=.15+.33*life;
        alpha=1-.61*fade;
        lightGain=(.76+.21*clamp(-y/96))*(1-.79*fade);
        break;
      case 'wave':
        gain=y<0 ? .86 : 1.14;
        warm=.18+.24*life;
        alpha=(y<0 ? .81 : 1)*(1-.54*fade);
        break;
      case 'flashes': {
        const decay=at===5||at===9;
        gain=rim ? .69 : decay ? .91 : 1;
        warm=decay ? .44 : hot ? .05 : .2;
        alpha=decay ? .79 : 1;
        break;
      }
      case 'rings':
        gain=top?1.12:.86;
        alpha=1-.7*ramp(life,.24,1);
        warm=.35*life;
        break;
      case 'fire':
        gain=(rim ? .81 : 1.03)-.16*cooling;
        warm=.16+.31*cooling;
        alpha=(.7+.3*ramp(at,1,7))*(1-.37*fade);
        lightGain=(.4+.47*ramp(at,1,10))*(1-.83*cooling);
        break;
      case 'plume':
      case 'column': {
        const column=key==='column';
        const soot=column||Math.max(r,g,b)<172;
        const sky=clamp(-y/180);
        gain=soot ? (top ? 1.15 : bottom ? .83 : 1.03) : rim ? .83 : 1.04;
        lift=soot?(top?18:5)*sky:0;
        warm=soot ? .08*heat : .12+.28*cooling;
        alpha=(column ? .64+.36*ramp(at,10,43) : 1)*(1-.46*fade);
        lightGain=(.43+.51*ramp(at,2,14))*(.16+.84*heat);
        break;
      }
      case 'scorch':
        gain=.95-.31*cooling;
        warm=.31*heat;
        alpha=1-.61*fade;
        lightGain=.64*heat;
        break;
    }
    if(a){
      // Keep custom ramps in their own colour family. Only shift hues
      // toward amber in the hot, red-leading part of a ramp.
      if(b>r||g>r)warm=0;
      const red=blend(r,r*gain+lift,k);
      const green=blend(g,g*gain*(1-.42*warm)+lift,k);
      const blue=blend(b,b*gain*(1-.91*warm)+lift,k);
      color[i]=Math.max(1,blend(a,a*alpha,k))<<24|blue<<16|green<<8|red;
    }
    if((l&0xffffff)&&lightGain!==1){
      const m=1+k*(lightGain-1);
      light[i]=(l&0xff000000)|byte((l&255)*m)|byte((l>>>8&255)*m)<<8|byte((l>>>16&255)*m)<<16;
    }
  }
}
