// The part of each drawing that is shown, counted from where the effect stands: at the natural size
// all that anything reaches, light included, and close to it the layer. `low` is how far below it
// the layer on its own is shown. This is only the window of the page. An exported sheet is as large
// as the editor makes it.
import {views as first} from '../ice-batch-1/views.js';
const lance={1:{width:166,left:148,top:27,below:27,low:16},4:{width:112,left:106,top:20,below:20,low:16}};
export const views={
  wake:lance,mist:lance,lance,
  flake:{1:{width:130,left:65,top:113,below:17,low:4},4:{width:92,left:46,top:80,below:6,low:4}},
  shatter:first.shatter,chips:first.shatter,
  freeze:first.freeze,cuts:first.freeze
};
