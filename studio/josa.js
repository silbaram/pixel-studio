// The particle after a name that is not known beforehand: 「불티」를, 「섬광」을. What is no Korean syllable is read as it is said in Korean when it is a digit,
// and as a word that ends in a vowel when it is anything else but ZIP, which is said 「집」. Marks and brackets behind the name are not read.
const digits='영일이삼사오육칠팔구',pairs={을:'를',이:'가',은:'는',과:'와',으로:'로'};
/** josa(「불티」,'을') is 「를」. The form for a word that ends in a consonant is the one to ask for. */
export function josa(word,particle){
  const text=String(word).replace(/[^가-힣A-Za-z0-9]+$/,''),heard=/(^|[^A-Za-z])ZIP$/.test(text)?'집':text.at(-1)??'',said=/\d/.test(heard)?digits[heard]:heard,code=said.charCodeAt(0)-0xac00;
  const last=code>=0&&code<11172?code%28:0;
  // 「불」로, and not 「불」으로
  return last&&!(particle==='으로'&&last===8)?particle:pairs[particle];
}
