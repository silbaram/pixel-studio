// The part of each drawing that is shown, counted from where the effect stands: at the natural size
// all that anything reaches, light included, and close to it the layer. `low` is how far below it
// the layer on its own is shown. This is only the window of the page. An exported sheet is as large
// as the editor makes it.
const slam={width:272,left:136,top:154,below:78,low:26},landing={width:164,left:82,top:30,below:16,low:14},dirt={width:260,left:128,top:201,below:44,low:8},spike={width:274,left:137,top:127,below:58,low:16},quake={width:264,left:132,top:71,below:54,low:10};
const stones={width:120,left:60,top:58,below:10,low:10},cracks={width:120,left:60,top:14,below:26,low:26},feet={width:72,left:36,top:28,below:14,low:14},clods={width:132,left:66,top:66,below:12,low:8},rubble={width:132,left:66,top:70,below:14,low:14},slabs={width:140,left:70,top:34,below:12,low:10};
export const views={
  stones:{1:slam,4:stones},cracks:{1:slam,4:cracks},landing:{1:landing,4:feet},clods:{1:dirt,4:clods},rubble:{1:spike,4:rubble},slabs:{1:quake,4:slabs},
  slam:{1:slam,4:stones},landed:{1:landing,4:feet},blast:{1:dirt,4:clods},pierced:{1:spike,4:rubble},rift:{1:quake,4:slabs}
};
