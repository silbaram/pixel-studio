import {
 GUIDED_SCHEMA, STAGE_PARTICLE_SCHEMA, STAGE_SOURCE_SCHEMA,
 PARTICLE_LAB_SCHEMA, GROUPED_PARTICLE_SCHEMA, SKELETON_SCHEMA
} from '../../src/core/document-schemas.js';

const prefixes=new Map([
 [GUIDED_SCHEMA,'stage-'],[STAGE_PARTICLE_SCHEMA,'stage-'],[STAGE_SOURCE_SCHEMA,'stage-'],
 [PARTICLE_LAB_SCHEMA,'vfx-'],[GROUPED_PARTICLE_SCHEMA,'vfx-'],[SKELETON_SCHEMA,'skeleton-']
]);

export function gamePackageFilename(document){
 const prefix=prefixes.get(document.schema);
 if(!prefix)throw Error('Unsupported game package format');
 const variant=document.stageSourceId?'.'+document.stageSourceId:'';
 return prefix+document.id+variant+'.zip';
}
