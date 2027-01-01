// All times in frames. The wind-up can change without stretching the contact or fall.
export const scores = [
  {id:'fire', title:'화염 폭렬탄', tag:'화염', source:'tempered-fire', length:205, ref:[43],
    wind:16, travel:10, recovery:86, count:21, unit:'불티', color:'#ff9963',
    note:'손에서 모은 불꽃이 곧게 뻗어 가슴에서 터집니다. 탄이 지나간 방향으로 잔불이 떨어집니다.'},
  {id:'bolt', title:'뇌격', tag:'전격', source:'relit-path', length:90, ref:[23,32,38],
    wind:14, travel:4, recovery:38, count:12, unit:'전광', color:'#89baff',
    note:'낙뢰가 꽂힌 순간 발밑으로 전기가 갈라집니다. 두 프레임 뒤부터 몸을 따라 잔류 전류가 흐릅니다.'},
  {id:'ice', title:'빙결 파쇄', tag:'빙결', source:'faceted-lance', length:131, ref:[35,83],
    wind:15, travel:9, recovery:72, count:25, unit:'가는 조각', color:'#72e2f5',
    note:'창끝이 가슴을 뚫고 나갑니다. 가는 조각이 먼저 날고 뒤따라 떨어진 결정이 바닥에 서리를 남깁니다.'},
  {id:'slash', title:'연속 베기', tag:'근접', source:'blazing-finish', length:90, ref:[2,17,20,42],
    wind:9, travel:5, recovery:66, count:17, unit:'불꽃', color:'#ffc66e',
    note:'파고들며 내려 베고 곧바로 올려 벱니다. 머리 위에서 힘을 모아 양손으로 마무리합니다.'},
  {id:'meteor', title:'운석 낙하', tag:'지면', source:'driven-boulder', length:193, ref:[62],
    wind:16, travel:20, recovery:102, count:14, unit:'암편', color:'#ff855e',
    note:'한쪽으로 기울며 가속한 운석이 발밑을 부숩니다. 무거운 바위가 내려앉은 뒤에도 갈라진 틈에서 불길이 솟습니다.'}
]
export const format = 'pixel-studio.signature/1'
export const defaults = s => ({format, id:s.id, seed:1, wind:s.wind, count:s.count, reaction:100})
export function parse(raw){
  const s = scores.find(s=>s.id === raw?.id)
  if (!s || raw.format !== format) throw Error('대표 스킬 원본 JSON을 선택하세요.')
  const settings = defaults(s)
  for (const [key,min,max] of [['wind',s.wind-4,s.wind+10],['count',0,32],['reaction',60,120],['seed',1,9999]]) {
    if (!Number.isInteger(raw[key]) || raw[key]<min || raw[key]>max) throw Error(key+' 값의 범위는 '+min+'~'+max+'입니다.')
    settings[key]=raw[key]
  }
  return settings
}
export function timing(s,settings,ref=false){
  if(ref) return {frames:s.length, hits:s.ref}
  const first=settings.wind+s.travel
  return {frames:first+s.recovery, hits:s.id==='slash'?[first,first+8,first+24]:[first]}
}
