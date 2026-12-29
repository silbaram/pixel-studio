// The part of each drawing that is shown, counted from where the effect stands: at the natural size
// all that anything reaches, light included, and close to it the layer. `low` is how far below it
// the layer on its own is shown. This is only the window of the page. An exported sheet is as large
// as the editor makes it.
const tornado={width:176,left:88,top:180,below:24,low:16},top={width:128,left:66,top:138,below:4,low:4},blizzard={width:120,left:60,top:104,below:36,low:6},near={width:104,left:54,top:98,below:6,low:6};
export const views={
  dust:{1:tornado,4:{width:88,left:44,top:36,below:14,low:14}},
  cloud:{1:tornado,4:top},twister:{1:tornado,4:top},
  eddy:{1:{width:120,left:60,top:88,below:22,low:12},4:{width:80,left:40,top:26,below:12,low:12}},
  gusts:{1:blizzard,4:near},snow:{1:blizzard,4:near}
};
