export function previewFrameIndices(frameCount) {
  const count = Math.min(8, frameCount);
  return Array.from({length:count}, (_, i) =>
    Math.round(i * (frameCount - 1) / Math.max(1, count - 1)));
}

// Copy straight-alpha PNG pixels onto an opaque preview background.
export function copyPreviewRow(target, offset, row, background) {
  target.set(row, offset);
  if (!background) return;
  for (let i = 0; i < row.length; i += 4) {
    const alpha = row[i + 3];
    if (alpha === 255) continue;
    for (let c = 0; c < 3; c++)
      target[offset + i + c] = Math.round((row[i + c] * alpha + background[c] * (255 - alpha)) / 255);
    target[offset + i + 3] = 255;
  }
}

export function atlasContactSheet(atlas) {
  const {frames} = atlas.metadata;
  const indices = previewFrameIndices(frames.length);
  const {w, h} = frames[0].frame;
  const backgrounds = [[16,24,39], [232,237,242]];
  const width = indices.length * w, height = backgrounds.length * h;
  const rgba = new Uint8Array(width * height * 4);
  for (const [column, index] of indices.entries()) {
    const {x, y} = frames[index].frame;
    for (let dy = 0; dy < h; dy++) {
      const start = ((y + dy) * atlas.width + x) * 4;
      const row = atlas.rgba.subarray(start, start + w * 4);
      for (const [band, background] of backgrounds.entries()) {
        const offset = ((band * h + dy) * width + column * w) * 4;
        copyPreviewRow(rgba, offset, row, background);
      }
    }
  }
  return {width, height, rgba};
}
