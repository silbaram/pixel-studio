import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createEventProjects, createProject, createSkeletonProject, buildAtlas} from '../src/core/index.js';
import {encodePNG} from './png.mjs';

const out = new URL('../studio/combat/assets/', import.meta.url);
const rig = JSON.parse(await readFile(new URL('../docs/examples/sword-swing.skeleton.json', import.meta.url)));
const roles = createEventProjects(createProject('electric-impact'));
await mkdir(out, {recursive:true});
for (const project of [createProject('ice-pillar-burst'), ...Object.values(roles), createSkeletonProject(rig)]) {
  const {metadata, rgba, width, height} = buildAtlas(project);
  await writeFile(new URL(metadata.meta.image,out), encodePNG(width,height,rgba));
  await writeFile(new URL(project.id+'.composite.json',out), JSON.stringify(metadata)+'\n');
}
