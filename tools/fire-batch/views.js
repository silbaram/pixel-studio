// The part of a drawing that is shown, counted from where the original stands: at the
// natural size all that the complete effect reaches, and close to it the place where
// its fire is. `low` is how far below the floor the fire on its own is shown.
const blast={1:{width:256,left:128,top:200,below:54,low:36},4:{width:160,left:80,top:108,below:20,low:20}};
const missile={1:{width:320,left:160,top:124,below:44,low:24},4:{width:104,left:52,top:88,below:22,low:22}};
const meteor={1:{width:272,left:156,top:200,below:54,low:22},4:{width:176,left:112,top:150,below:20,low:20}};
export const views={
  blast,'blast-1':blast,'blast-4':blast,missile,'missile-trail':missile,meteor,'meteor-smoke':meteor,
  breath:{1:{width:180,left:30,top:96,below:72,low:24},4:{width:152,left:6,top:52,below:22,low:22}},
  tornado:{1:{width:144,left:72,top:138,below:32,low:8},4:{width:72,left:36,top:104,below:6,low:6}}
};
