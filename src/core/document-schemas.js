export const GUIDED_SCHEMA = 'vfx-studio/guided-authoring@1';
export const STAGE_PARTICLE_SCHEMA = 'vfx-studio/guided-authoring@2';
export const STAGE_SOURCE_SCHEMA = 'vfx-studio/guided-authoring@3';
export const PARTICLE_LAB_SCHEMA = 'vfx-studio/particle-lab@1';
export const GROUPED_PARTICLE_SCHEMA = 'vfx-studio/particle-lab@2';
export const SKELETON_SCHEMA = 'vfx-studio/skeleton@1';
export const GUIDED_LIMIT = 1024 * 1024;

export const editableSchemas = new Map([
  ['.guided.json', [GUIDED_SCHEMA, STAGE_PARTICLE_SCHEMA, STAGE_SOURCE_SCHEMA]],
  ['.particles.json', [PARTICLE_LAB_SCHEMA, GROUPED_PARTICLE_SCHEMA]],
  ['.skeleton.json', [SKELETON_SCHEMA]]
]);
