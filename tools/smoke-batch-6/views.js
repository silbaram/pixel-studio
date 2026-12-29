// The part of a drawing that is shown, counted from where the original stands: at the
// natural size all that the complete effect reaches, its light included, and close to it the
// place where its smoke is. `low` is how far below the floor the smoke on its own is shown.
const frost={1:{width:276,left:138,top:104,below:56},4:{width:264,left:132,top:44,below:12}};
const dirt={1:{width:260,left:130,top:204,below:42},4:{width:256,left:128,top:44,below:12}};
const burst={1:{width:208,left:104,top:104,below:152,low:84},4:{width:88,left:44,top:44,below:44}};
const sunken={1:{width:232,left:44,top:66,below:30},4:{width:172,left:20,top:44,below:12}};
export const views={
  frost,'frost-glow':frost,
  shatter:{1:{width:168,left:88,top:88,below:40},4:{width:136,left:68,top:60,below:12}},
  burst,'burst-2':burst,'burst-first':burst,
  rocket:{1:{width:284,left:142,top:284,below:16},4:{width:72,left:36,top:240,below:-164}},
  warp:{1:{width:224,left:112,top:152,below:72},4:{width:160,left:80,top:60,below:16}},
  dirt,'dirt-rising':dirt,sunken,'sunken-trail':sunken
};
