// The part of each drawing that is shown, counted from where the effect stands: at the
// natural size all that anything reaches, light included, and close to it the current.
// `low` is how far below that place the layer on its own is shown. This is only the window of
// the page. An exported sheet is as large as the editor makes it.
const own={
  charge:{1:{width:274,left:136,top:152,below:84,low:14},4:{width:100,left:36,top:70,below:12,low:12}},
  thunder:{1:{width:274,left:136,top:126,below:62,low:16},4:{width:72,left:36,top:54,below:14,low:14}},
  pulse:{1:{width:160,left:80,top:96,below:50,low:20},4:{width:144,left:72,top:76,below:18,low:18}},
  plasma:{1:{width:230,left:115,top:102,below:102,low:72},4:{width:142,left:72,top:66,below:68,low:68}},
  body:{1:{width:90,left:42,top:62,below:20,low:20},4:{width:72,left:34,top:60,below:18,low:18}}
};
export const views={...own,'charge-bolt':own.charge,'charge-smoke':own.charge,'charge-both':own.charge,'thunder-bolt':own.thunder,'pulse-smoke':own.pulse};
