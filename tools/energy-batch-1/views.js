// The part of each drawing that is shown, counted from where the effect stands: at the natural size
// all that anything reaches, light included, and close to it the layer. `low` is how far below it
// the layer on its own is shown. This is only the window of the page. An exported sheet is as large
// as the editor makes it.
const ball={width:208,left:104,top:92,below:92,low:70},guard={width:148,left:40,top:88,below:16,low:2},flight={width:120,left:92,top:30,below:30,low:17},pad={width:96,left:48,top:104,below:40,low:6};
const fold={width:140,left:70,top:70,below:70,low:70},shell={width:46,left:4,top:48,below:3,low:2},disc={width:44,left:24,top:18,below:18,low:17},veil={width:80,left:40,top:86,below:7,low:6};
export const views={fold:{1:ball,4:fold},shell:{1:guard,4:shell},disc:{1:flight,4:disc},veil:{1:pad,4:veil}};
