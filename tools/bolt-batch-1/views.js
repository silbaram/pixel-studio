// The part of each drawing that is shown, counted from where the effect stands: at the
// natural size all that anything reaches, light included, and close to it the bolt.
// `low` is how far below that place the layer on its own is shown.
const own={
  zap:{1:{width:142,left:83,top:58,below:58,low:28},4:{width:92,left:72,top:34,below:28,low:28}},
  coil:{1:{width:216,left:108,top:158,below:58,low:14},4:{width:132,left:66,top:66,below:10,low:10}},
  charge:{1:{width:242,left:125,top:148,below:81,low:22},4:{width:158,left:64,top:100,below:10,low:10}},
  thunder:{1:{width:262,left:132,top:125,below:61,low:18},4:{width:140,left:70,top:88,below:10,low:10}},
  spark:{1:{width:112,left:54,top:107,below:34,low:6},4:{width:72,left:36,top:98,below:4,low:4}}
};
export const views={...own,'zap-smoke':own.zap,'charge-smoke':own.charge};
