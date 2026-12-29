// The part of each drawing that is shown, counted from where the effect stands: at the natural size
// all that anything reaches, light included, and close to it the layer. `low` is how far below it
// the layer on its own is shown. This is only the window of the page. An exported sheet is as large
// as the editor makes it.
const hand={width:140,left:64,top:80,below:24,low:4},orb={width:108,left:54,top:108,below:32,low:4},volley={width:236,left:12,top:92,below:52,low:28},burst={width:208,left:104,top:132,below:52,low:4},circle={width:200,left:100,top:192,below:56,low:28};
const strands={width:72,left:22,top:58,below:4,low:4},orbits={width:68,left:34,top:76,below:0,low:0},bolt={width:166,left:4,top:64,below:16,low:16},pulse={width:136,left:68,top:98,below:4,low:4},surge={width:164,left:82,top:44,below:28,low:28};
export const views={strands:{1:hand,4:strands},orbits:{1:orb,4:orbits},bolt:{1:volley,4:bolt},pulse:{1:burst,4:pulse},surge:{1:circle,4:surge}};
