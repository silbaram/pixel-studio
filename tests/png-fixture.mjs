import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';

export function decodePNG(bytes) {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  let offset = 8, width, height; const data = [];
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset), type = bytes.toString('ascii', offset + 4, offset + 8), body = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); }
    if (type === 'IDAT') data.push(body);
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data)), rgba = Buffer.alloc(width * height * 4), stride = width * 4;
  assert.equal(raw.length, (stride + 1) * height);
  for (let y = 0; y < height; y++) {
    assert.equal(raw[y * (stride + 1)], 1);
    for (let x = 0; x < stride; x++) rgba[y * stride + x] = (raw[y * (stride + 1) + 1 + x] + (x >= 4 ? rgba[y * stride + x - 4] : 0)) & 255;
  }
  return { width, height, rgba };
}
