// The part of each drawing that is shown, the same as on the page of the first drawing. Only
// the thunderclap on its own is shown a little further down, for a seed of the reviews.
import {views as earlier} from '../bolt-batch-1/views.js';

const {thunder}=earlier;
export const views={...earlier,thunder:{...thunder,1:{...thunder[1],low:21}}};
