import {deflateSync} from 'node:zlib';
import {pngScanlines, pngParts} from '../src/core/png.js';

/** Encode w x h RGBA bytes as a PNG buffer. */
export function encodePNG(w, h, rgba) {
  const compressed = deflateSync(pngScanlines(w, h, rgba), {level: 9});
  return Buffer.concat(pngParts(w, h, compressed));
}
