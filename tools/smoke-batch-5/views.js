// The part of a drawing that is shown, counted from where the original stands: at the
// natural size all that the complete effect reaches, and close to it the place where its
// smoke is. `low` is how far below the floor the smoke on its own is shown.
const breath={1:{width:192,left:34,top:100,below:76,low:28},4:{width:156,left:2,top:76,below:28,low:28}};
const jet={1:{width:208,left:40,top:72,below:56},4:{width:140,left:2,top:66,below:8}};
const tornado={1:{width:152,left:76,top:142,below:36},4:{width:96,left:48,top:140,below:-66}};
const summon={1:{width:192,left:96,top:104,below:56},4:{width:168,left:84,top:100,below:14}};
const soot={1:{width:184,left:92,top:236,below:60},4:{width:128,left:64,top:230,below:-84}};
export const views={
  breath,'breath-fire':breath,jet,'jet-tongues':jet,tornado,'tornado-fire':tornado,
  summon,'summon-first':summon,
  portal:{1:{width:220,left:110,top:116,below:60},4:{width:176,left:88,top:104,below:12}},
  dissolve:{1:{width:112,left:56,top:108,below:50},4:{width:72,left:36,top:92,below:6}},
  emp:{1:{width:164,left:82,top:98,below:50},4:{width:56,left:28,top:48,below:8}},
  soot,'soot-dust':soot,'soot-core':soot,'soot-core-dust':soot
};
