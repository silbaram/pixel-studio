// Where each card of the earlier list of materials is now. The earlier list had one card for every shared and separate material, every
// basic material, every piece of the first Studio and every group of alike parts; all of those are still read from the same places.
import {baseOf} from '../../studio/materials/variants.js';
import {basicItems,kitItems} from '../../studio/materials/library-items.js';
import {cardOf,materialCards,shapeCount,shapeOf,alike} from '../../studio/materials/material-cards.js';
import {materialCatalog} from '../../src/effects/material-parts/catalog.js';

const groups=new Map();
for(const part of materialCatalog)(groups.get(baseOf(part))??groups.set(baseOf(part),[]).get(baseOf(part))).push(part);
const row=(name,source,ids)=>{
  const cards=[...new Set(ids.map(cardOf))],first=shapeOf(ids[0]);
  const shapes=ids.length>1?'모양 '+new Set(ids.map(id=>shapeOf(id))).size+'가지':first.item?.role?'고유 모양 '+cards[0].shapes.filter(s=>s.id===ids[0]).length+'가지':
    [first.title,first.source].filter(Boolean).join(' · ');
  return Object.freeze({name,source,ids,cards:cards.map(c=>c.title),cardIds:cards.map(c=>c.id),firsts:cards.map(c=>ids.find(id=>cardOf(id)===c)),single:cards.every(c=>c.single),shapes});
};
/** One row for each earlier card: its name, where it stood, its IDs, and the card and shape it is now. */
export const correspondence=[
  ...kitItems.map(k=>row(k.title,k.shared?'공용 재료':'분리 재료',[k.id])),
  ...basicItems.map(b=>row(b.title,b.role?'기본 재료':'기본 재료 · Studio 조각',[b.id])),
  ...[...groups].map(([base,parts])=>row(base.label+' · '+base.title,'효과 조각'+(parts.length>1?' · 옵션 '+parts.length+'개':''),[base.id,...parts.filter(p=>p!==base).map(p=>p.id)]))
];
const joined=materialCards.filter(c=>!c.single);
export const counts=Object.freeze({
  before:correspondence.length,basic:basicItems.length,shared:kitItems.filter(k=>k.shared).length,separate:kitItems.filter(k=>!k.shared).length,
  partCards:groups.size,parts:materialCatalog.length,after:materialCards.length,joined:joined.length,single:materialCards.length-joined.length,
  shapes:shapeCount,ownShapes:materialCards.flatMap(c=>c.shapes).filter(s=>s.kind!=='part').length,alike:alike.length
});
