// The part of each drawing that is shown, counted from where the effect stands: at the
// natural size all that anything reaches, light included, and close to it the pieces. The spikes
// grow and the block flies off to the right, so there the near view goes on farther to that side.
// `low` is how far below it the layer on its own is shown. This is only the window of the page.
// An exported sheet is as large as the editor makes it.
export const views={
  freeze:{1:{width:154,left:78,top:92,below:42,low:4},4:{width:96,left:48,top:76,below:10,low:4}},
  spikes:{1:{width:266,left:25,top:98,below:40,low:6},4:{width:162,left:2,top:76,below:8,low:6}},
  blizzard:{1:{width:108,left:55,top:102,below:34,low:6},4:{width:104,left:52,top:102,below:10,low:6}},
  shatter:{1:{width:219,left:62,top:96,below:60,low:6},4:{width:110,left:20,top:66,below:8,low:6}},
  icicle:{1:{width:150,left:75,top:106,below:37,low:6},4:{width:104,left:52,top:60,below:8,low:6}}
};
