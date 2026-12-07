// Shared by the synchronous Node writer and the streaming browser writer.
const crcTable = new Uint32Array(256);
for (let n = 0; n < crcTable.length; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}

export function crc32(bytes, previous = 0) {
  let c = previous ^ 0xffffffff;
  for (const byte of bytes) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function pngScanlines(width, height, rgba) {
  const stride = width * 4;
  const data = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * stride, dest = y * (stride + 1);
    data[dest] = 1; // PNG Sub filter, preserving all straight-alpha RGB bytes.
    for (let i = 0; i < stride; i++)
      data[dest + 1 + i] = rgba[row + i] - (i >= 4 ? rgba[row + i - 4] : 0);
  }
  return data;
}

function chunk(type, bytes) {
  const header = new Uint8Array(8), checksum = new Uint8Array(4);
  new DataView(header.buffer).setUint32(0, bytes.length);
  header.set(new TextEncoder().encode(type), 4);
  new DataView(checksum.buffer).setUint32(0, crc32(bytes, crc32(header.subarray(4))));
  return [header, bytes, checksum];
}

export function pngParts(width, height, compressed) {
  const ihdr = new Uint8Array(13), view = new DataView(ihdr.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  ihdr.set([8, 6], 8);
  return [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    ...chunk('IHDR', ihdr), ...chunk('IDAT', compressed), ...chunk('IEND', new Uint8Array())];
}

export async function encodeAtlasPng({width, height, rgba}) {
  const stream = new Blob([pngScanlines(width, height, rgba)]).stream()
    .pipeThrough(new CompressionStream('deflate'));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  return new Blob(pngParts(width, height, compressed), {type: 'image/png'});
}
