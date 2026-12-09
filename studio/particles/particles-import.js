import {isParticleId,parseParticleLabDocument} from '../../src/effects/particle-lab.js';
import {isZipFile, readEditableSource} from '../export/editable-source.js';

export async function readParticleFile(file) {
  const text = await readEditableSource(file, '.particles.json');
  return parseParticleFile(text, isZipFile(file) ? file.name : undefined);
}

export function parseParticleFile(text, archiveName = '') {
  const doc = parseParticleLabDocument(text);
  // Older stage archives stored the source ID only in vfx-<document>.<source>.zip.
  const prefix = 'vfx-' + doc.id + '.';
  if (!doc.stageSourceId && archiveName.startsWith(prefix) && /\.zip$/i.test(archiveName)) {
    const id = archiveName.slice(prefix.length, -4);
    if (isParticleId(id)) doc.stageSourceId = id;
  }
  return doc;
}
