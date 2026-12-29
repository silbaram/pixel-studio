// Words people type for a material that are in none of its names. The originals have English names and tags, so a Korean word that says the
// same hangs on the English one. Only words that found next to nothing are here: one that is a name already keeps to what has that name.
const also={
  tornado:'토네이도',meteor:'메테오',missile:'미사일',rocket:'미사일',cannon:'대포',shotgun:'샷건',pistol:'권총',bullet:'총알',muzzle:'총구',laser:'레이저',
  grenade:'수류탄 폭탄',bomb:'폭탄',nuke:'핵폭발',firework:'폭죽',plasma:'플라즈마',shield:'방패 실드 쉴드',barrier:'결계 배리어',
  portal:'포탈 포털',warp:'워프 순간이동',teleport:'텔레포트 순간이동',teleporter:'텔레포트 순간이동',blink:'순간이동',
  heal:'힐',healing:'힐',buff:'버프',debuff:'디버프',level:'레벨업',coin:'코인 골드 금화',coins:'코인 금화',gem:'젬 쥬얼 주얼 다이아몬드',ruby:'루비',heart:'심장 러브',hearts:'심장 러브',chest:'보물상자',loot:'루팅',potion:'포션',crit:'크리티컬',critical:'크리티컬',combo:'콤보',damage:'데미지 대미지',
  parry:'패링',dash:'대시',slam:'슬램',slash:'검기 참격 검격 슬래시',sword:'검',axe:'도끼',hammer:'망치',scythe:'낫',dagger:'단검',claw:'발톱',
  lightning:'라이트닝 벼락',chain:'체인',tesla:'테슬라',snowflake:'눈꽃',crystal:'크리스탈',blizzard:'블리자드',freeze:'동결',frozen:'동결',ice:'아이스',frost:'서리 냉기 프로스트',feather:'페더',feathers:'페더',leaf:'리프',leaves:'리프',blossom:'벚꽃',blossoms:'벚꽃',snow:'스노우 함박눈',burn:'화상',burning:'화상',
  stunned:'스턴',stun:'스턴',slowed:'슬로우 둔화',haste:'헤이스트',ghost:'고스트 귀신',aura:'오라 아우라',glow:'글로우',halo:'헤일로',angel:'천사',orb:'오브',nova:'노바',
  glint:'글린트 스파클 반짝이',splash:'스플래시',smoke:'스모크',vapour:'스팀 입김',glitch:'글리치',scanner:'스캐너',jetpack:'제트팩',quest:'퀘스트',
  rune:'룬문자 마법문자',runes:'룬문자 마법문자',glyph:'마법문자 마법서클 매직서클',
  beam:'빔',pillar:'필라',hoop:'링 후프'
};
const joined=name=>/\s/.test(name)?name.replace(/\s+/g,''):'';

/** More words for a material, beside `terms`, which are plain already. `names` can also be typed without their spaces. */
export function moreWords(terms,names){
  const known=new Set(terms.match(/[a-z]+/g));
  return [...new Set([...names.map(joined),...[...known].flatMap(word=>Object.hasOwn(also,word)?also[word].split(' '):[])])].filter(word=>word&&!terms.includes(word)).join(' ');
}

const first='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',middle='ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ'.split(' ');
const last=' ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' '),known=new Map();
/** A text by its keys. A Korean syllable takes several, and on the way to 「토네이도」 there is a 「톤」: by syllables that finds nothing. */
export function spelled(text){
  if(!known.has(text))known.set(text,text.replace(/[가-힣]/g,syllable=>{
    const n=syllable.charCodeAt(0)-0xac00;
    return first[Math.floor(n/588)]+middle[Math.floor(n/28)%21]+last[n%28];
  }));
  return known.get(text);
}
