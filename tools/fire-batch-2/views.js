// The part of a drawing that is shown, counted from where the original stands: at the
// natural size all that the complete effect reaches, and close to it the place where what
// is new is. `low` is how far below the floor the layer on its own is shown.
const grenade={1:{width:288,left:148,top:152,below:52,low:10},4:{width:152,left:34,top:88,below:10,low:10}};
const barrel={1:{width:300,left:150,top:204,below:52,low:10},4:{width:152,left:76,top:136,below:8,low:8}};
const big={1:{width:360,left:180,top:262,below:38,low:4},4:{width:176,left:88,top:200,below:4,low:4}};
export const views={
  grenade,'grenade-smoke':grenade,barrel,'barrel-smoke':barrel,big,'big-smoke':big,
  jetpack:{1:{width:144,left:72,top:60,below:92,low:92},4:{width:88,left:44,top:14,below:86,low:86}},
  shadow:{1:{width:144,left:72,top:112,below:44,low:12},4:{width:96,left:48,top:100,below:10,low:10}}
};
