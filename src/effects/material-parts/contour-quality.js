// Only explicitly reviewed material IDs can opt into these repairs.
export const contours=new Map();
function include(kind,description,entries){
  for(const [id,frame] of entries)contours.set(id,{id,kind,description,frame});
}
include('ring','고리의 한 칸짜리 빈틈을 옅게 이어 원래 두께를 유지합니다.',[
  ['fire/fire-ring#ring',32],
  ['explosions/cartoon-pow#ring',4],
  ['explosions/implosion#ring',37],
  ['explosions/plasma-explosion#ring',5],
  ['explosions/small-explosion#ring',5],
  ['ice/frost-nova#ring',32],
  ['ice/snowflake-burst#ring',7],
  ['lightning/charge-up#ring',53],
  ['lightning/thunderclap#ring',6],
  ['scifi/energy-core#ring',42],
  ['melee/spin-slash#ring',10],
  ['impacts/ground-slam#ring',15],
  ['impacts/heavy-landing#rings',6],
  ['projectiles/magic-missile#ring',32],
  ['spawn/coin-drop#ring',75],
  ['spawn/poof#ring',3],
  ['spawn/soul-rise#ring',20],
  ['spawn/spawn-portal#ring',39],
  ['arcane/arcane-beam#ring',12],
  ['arcane/arcane-missiles#ring',32],
  ['arcane/magic-circle-cast#floor-ring',94],
  ['arcane/mana-burst#ring',14],
  ['arcane/spell-charge#ring-at',28],
  ['arcane/time-stop#ring',45],
  ['holy/feather-burst#ring',3],
  ['holy/heal-aoe#ring',40],
  ['holy/holy-pillar#sigil',92],
  ['holy/resurrection#halo',108],
  ['holy/smite#ring',19],
  ['holy/halo#pixels',48],
  ['shadow/curse#ring-fast',23],
  ['shadow/dark-explosion#ring-fast',23],
  ['shadow/dark-explosion#floor-ring',24],
  ['status/slowed#dial',13],
  ['ui/coin-collect#ring',15],
  ['ui/countdown#ring',62],
  ['ui/damage-number#ring',4],
  ['ui/heart-lost#ring',19],
  ['pickups/chest-open#ring',101],
  ['pickups/collect-burst#ring',5],
  ['pickups/heart-pickup#ring',4],
  ['pickups/loot-beam#ring',25],
  ['scifi/warp-in#floor',20],
  ['melee/whip-crack#pixels',9],
  ['spawn/summon-rise#pixels',23],
  ['arcane/arcane-orb#orb',9],
  ['shadow/void-orb#pixels',47],
  ['ui/combo-counter#solid',9],
  ['ui/crit-number#solid',4],
  ['ui/quest-complete#solid',33],
  ['explosions/grenade#ring',53],
  ['projectiles/homing-missile#ring',39]
]);
include('wave','퍼지는 파동에서 양쪽 선 사이에 비어 보이는 한 칸을 잇습니다.',[
  ['explosions/dirt-explosion#pixels',8],
  ['explosions/plasma-explosion#pixels',10],
  ['explosions/small-explosion#pixels',8],
  ['lightning/thunderclap#pixels',13],
  ['scifi/emp-blast#pixels',20],
  ['melee/uppercut#pixels',6],
  ['arcane/blink-in#pixels',21],
  ['arcane/blink-out#pixels',26],
  ['arcane/magic-circle-cast#pixels',54],
  ['arcane/star-fall#pixels',49],
  ['holy/smite#pixels',22],
  ['nature/boulder#pixels',23],
  ['nature/healing-bloom#pixels',36],
  ['ui/coin-collect#pixels',18],
  ['ui/level-up#pixels',20],
  ['melee/hammer-smash#pixels',14],
  ['melee/heavy-cleave#pixels',17],
  ['explosions/barrel-explosion#pixels',33],
  ['explosions/grenade#pixels',56],
  ['projectiles/homing-missile#pixels',42]
]);
include('trail','이어지는 궤적의 작은 빈틈만 같은 색으로 옅게 잇습니다.',[
  ['explosions/firework-rocket#line',55],
  ['explosions/firework-burst#line',24],
  ['ice/blizzard-vortex#streaks',50],
  ['lightning/chain-lightning#trace',32],
  ['melee/dagger-flurry#slash',12],
  ['melee/double-slash#slash',9],
  ['melee/heavy-cleave#arc',14],
  ['melee/scythe-reap#smear',11],
  ['melee/spear-sweep#slash',1],
  ['melee/sword-slash#draw-slash',5],
  ['melee/uppercut#slash',5],
  ['arcane/arcane-missiles#ribbon',25],
  ['arcane/star-fall#star',30],
  ['arcane/magic-circle-cast#column',44],
  ['holy/sunburst#ray',54],
  ['shadow/soul-drain#line',93],
  ['shadow/eclipse#pixels',92],
  ['status/haste#lines',14],
  ['ui/combo-counter#speed-lines',38],
  ['ui/level-up#column',18],
  ['pickups/power-star#line',31],
  ['pickups/collect-burst#line',2],
  ['projectiles/magic-missile#pixels',24],
  ['water/wave-crash#pixels',85],
  ['scifi/warp-out#pixels',22],
  ['melee/thrust#pixels',4],
  ['spawn/respawn-beam#pixels',19]
]);
include('fracture','균열을 따라 끊긴 한 칸을 보완하고 가지의 길이는 유지합니다.',[
  ['fire/flame-pillar#line',130],
  ['impacts/ground-slam#line',76],
  ['impacts/heavy-landing#line',37],
  ['spawn/egg-hatch#line',65],
  ['spawn/summon-rise#line',82],
  ['melee/hammer-smash#line',49],
  ['melee/heavy-cleave#line',49]
]);
include('fragment','파편의 네 방향이 모두 막힌 작은 구멍만 옅게 채웁니다.',[
  ['fire/flame-pillar#rock',59],
  ['fire/meteor#rock',87],
  ['explosions/dirt-explosion#rock',71],
  ['explosions/small-explosion#rock',56],
  ['melee/hammer-smash#rock',40],
  ['melee/heavy-cleave#rock',38],
  ['impacts/blunt-hit#rock',13],
  ['impacts/ground-slam#rock',67],
  ['impacts/heavy-landing#rock',28],
  ['holy/smite#chip',58],
  ['nature/boulder#draw-rock',48],
  ['nature/earth-spike#draw-rock',88],
  ['nature/quake#draw-rock',73],
  ['nature/root-snare#draw-rock',73],
  ['nature/thorns#draw-rock',27]
]);
include('mark','작은 문양이 끊기는 곳을 원래 색으로 옅게 채웁니다.',[
  ['status/charmed#icon',26],
  ['status/sleep#icon',3],
  ['holy/heal#heart',48],
  ['nature/healing-bloom#cross',80],
  ['status/charmed#pixels',45]
]);

// Each pass owns its samples. Unselected layers, the other side of the actor
// and newly filled cells can never supply endpoints for another bridge.
export function bridge(p,rule,amount){
  const {put,w,h,C,ox,oy}=p,solid=new Set(),missed=new Map();
  const fragment=rule.kind==='fragment';
  p.put=(x,y,c,a=1)=>{
    put.call(p,x,y,c,a);
    if(!c||x<ox||x>=ox+w||y<oy||y>=oy+h)return;
    const i=(y-oy)*w+x-ox;
    if(C[i]===(c>>>0)&&(C[i]>>>24)===255)solid.add(i);
    else if(!C[i]&&a>=(fragment ? .60 : .40)&&a<1){
      if(rule.id==='holy/halo#pixels'&&a!==.9)return;
      if(!missed.has(i)||missed.get(i).a<a)missed.set(i,{c,a});
    }
  };
  return ()=>{
    for(const [i,{c,a}] of missed){
      if(C[i]||i%w===0||i%w===w-1||i<w||i>=w*(h-1))continue;
      const across=d=>solid.has(i-d)&&solid.has(i+d);
      const inside=fragment?across(1)&&across(w):across(1)||across(w)||across(w-1)||across(w+1);
      if(!inside)continue;
      const alpha=Math.round(255*amount*(a-.3)*(fragment ? .45 : .62));
      if(alpha)C[i]=(alpha<<24)|(c&0xffffff);
    }
  };
}
