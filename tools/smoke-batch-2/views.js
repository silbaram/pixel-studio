// The part of a drawing that is shown, counted from where the original stands: at the
// natural size all that the complete effect reaches with any of the first thousand
// seeds, light included, and close to it the place where its dust is. The quake, the
// spikes and the slam reach the border of their own drawing with some seeds, so for
// these the window is as wide as the drawing.
export const views={
  quake:{1:{width:288,left:144,top:72,below:56},4:{width:160,left:80,top:66,below:6}},
  spike:{1:{width:276,left:138,top:128,below:60},4:{width:160,left:80,top:66,below:6}},
  thorns:{1:{width:232,left:46,top:76,below:28},4:{width:160,left:20,top:60,below:6}},
  sweep:{1:{width:208,left:98,top:62,below:30},4:{width:160,left:80,top:48,below:6}},
  slam:{1:{width:288,left:144,top:164,below:78},4:{width:160,left:80,top:92,below:6}},
  strike:{1:{width:256,left:128,top:262,below:72},4:{width:80,left:40,top:56,below:8}},
  landing:{1:{width:176,left:88,top:36,below:16},4:{width:128,left:64,top:36,below:14}}
};
