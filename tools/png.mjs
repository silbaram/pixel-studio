import {createWriteStream} from 'node:fs';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {createDeflate,deflateSync} from 'node:zlib';
import {pngScanlines, pngParts, pngChunk, pngHeader} from '../src/core/png.js';

/** Encode w x h RGBA bytes as a PNG buffer. */
export function encodePNG(w, h, rgba) {
  const compressed = deflateSync(pngScanlines(w, h, rgba), {level: 9});
  return Buffer.concat(pngParts(w, h, compressed));
}

// Each strip contains complete RGBA rows. Sub filtering starts over on each row.
export async function writePngStrips(path,width,height,strips) {
  function* filtered() {
    for(const rgba of strips) yield pngScanlines(width,rgba.length/(4*width),rgba);
  }
  async function* chunks(compressed) {
    yield* pngHeader(width,height);
    for await(const bytes of compressed) yield* pngChunk('IDAT',bytes);
    yield* pngChunk('IEND',new Uint8Array());
  }
  await pipeline(Readable.from(filtered(),{objectMode:false}),createDeflate({level:9}),chunks,createWriteStream(path));
}
