import {isParticleId,parseParticleLabDocument} from '../../src/effects/particle-lab.js';
import {isZipFile, readEditableSource} from '../export/editable-source.js';

export async function readParticleFile(file) {
  const doc = parseParticleLabDocument(await readEditableSource(file, '.particles.json'));
  if (isZipFile(file)) {
    // Older stage archives stored the source ID only in vfx-<document>.<source>.zip.
    const prefix = 'vfx-' + doc.id + '.';
    const name = file.name ?? '';
    if (!doc.stageSourceId && name.startsWith(prefix) && /\.zip$/i.test(name)) {
      const id = name.slice(prefix.length, -4);
      if (isParticleId(id)) doc.stageSourceId = id;
    }
  }
  return doc;
}
