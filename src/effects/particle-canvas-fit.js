import {atlasLayout} from '../core/export.js';
import {compileProject, LIMITS, renderProject} from '../core/runtime.js';
import {createParticleLabProject, inspectParticleLabDocument, particleDepthLayers} from './particle-lab.js';

function sheet(width, height, frames) {
  const layout = atlasLayout({width, height}, frames);
  return {width, height, atlasWidth:layout.width, atlasHeight:layout.height,
    rgbaBytes:layout.width * layout.height * 4, fitsAtlas:!layout.limitError};
}

// Leave a one-pixel border and keep both the pivot and the pixel-dither phase.
function inset(size, margin) {
  return Math.max(0, 4 * Math.floor(Math.min(margin - 1, (size - 8) / 2) / 4));
}

export function inspectParticleCanvas(input) {
  const {document, exportStatus:{frames}} = inspectParticleLabDocument(input);
  const {width, height, fps} = document;
  const current = sheet(width, height, frames);
  const result = {frames, current, recommended:null, edgeFrames:0, sheetCount:document.splitDepth?3:1};
  if (frames > LIMITS.frames) return {...result, status:'frame-limit'};
  const project = createParticleLabProject(document, {checkAtlas:false});
  const compiled = compileProject(project);
  const passes = [{}];
  if (document.splitDepth) {
    const {back, front} = particleDepthLayers(document);
    if (back.length && front.length) passes.push({disabledLayers:front}, {disabledLayers:back});
  }
  let marginX = Infinity, marginY = Infinity;
  for (let i = 0; i < frames; i++) {
    let edge = false;
    for (const pass of passes) {
      const {stats} = renderProject(project, i / fps, {...pass, compiled});
      edge ||= stats.clipped;
      const b = stats.bounds;
      if (!b) continue;
      marginX = Math.min(marginX, b.x, width - b.x - b.width);
      marginY = Math.min(marginY, b.y, height - b.y - b.height);
    }
    if (edge) result.edgeFrames++;
  }
  if (result.edgeFrames) return {...result, status:'edge'};
  if (!Number.isFinite(marginX)) return {...result, status:'empty'};
  const x = inset(width, marginX), y = inset(height, marginY);
  if (!x && !y) return {...result, status:current.fitsAtlas?'no-change':'atlas-limit'};
  const fit = sheet(width - 2 * x, height - 2 * y, frames);
  if (!fit.fitsAtlas) return {...result, status:'atlas-limit'};
  if (current.fitsAtlas && fit.rgbaBytes >= current.rgbaBytes) return {...result, status:'no-change'};
  const smaller = createParticleLabProject({...document, width:fit.width, height:fit.height});
  const smallCompiled = compileProject(smaller);
  // Rasterization can depend on absolute coordinates. Verify the real render,
  // row for row, before offering a size that will change the editable source.
  for (const pass of passes) for (let i = 0; i < frames; i++) {
    const source = renderProject(project, i / fps, {...pass, compiled}).rgba;
    const target = renderProject(smaller, i / fps, {...pass, compiled:smallCompiled}).rgba;
    for (let row = 0; row < fit.height; row++) {
      const src = ((row + y) * width + x) * 4, dst = row * fit.width * 4;
      for (let j = 0; j < fit.width * 4; j++)
        if (source[src + j] !== target[dst + j]) return {...result, status:'pixels-changed'};
    }
  }
  return {...result, status:'ready', recommended:fit};
}
