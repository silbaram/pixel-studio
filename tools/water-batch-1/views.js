// The part of each drawing that is shown, counted from where the effect stands: at the natural size
// all that anything reaches, light included, and close to it the layer. `low` is how far below it
// the layer on its own is shown. This is only the window of the page. An exported sheet is as large
// as the editor makes it.
const crash={width:220,left:110,top:76,below:32,low:6};
export const views={
  wave:{1:crash,4:{width:120,left:74,top:52,below:8,low:6}},
  foam:{1:crash,4:{width:116,left:48,top:64,below:10,low:6}},both:{1:crash,4:{width:120,left:62,top:64,below:10,low:6}},
  column:{1:{width:188,left:94,top:140,below:52,low:22},4:{width:96,left:48,top:122,below:16,low:16}},
  spring:{1:{width:150,left:75,top:80,below:57,low:8},4:{width:80,left:40,top:48,below:14,low:8}},
  stream:{1:{width:196,left:24,top:24,below:44,low:44},4:{width:172,left:8,top:18,below:38,low:38}}
};
