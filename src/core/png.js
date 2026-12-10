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

export function pngChunk(type, bytes) {
  const header = new Uint8Array(8), checksum = new Uint8Array(4);
  new DataView(header.buffer).setUint32(0, bytes.length);
  header.set(new TextEncoder().encode(type), 4);
  new DataView(checksum.buffer).setUint32(0, crc32(bytes, crc32(header.subarray(4))));
  return [header, bytes, checksum];
}

export function pngHeader(width, height) {
  const ihdr = new Uint8Array(13), view = new DataView(ihdr.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  ihdr.set([8, 6], 8);
  return [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    ...pngChunk('IHDR', ihdr)];
}

export function pngParts(width, height, compressed) {
  return [...pngHeader(width,height), ...pngChunk('IDAT', compressed), ...pngChunk('IEND', new Uint8Array())];
}

async function deflateFrame(width, height, rgba) {
  const stream = new Blob([pngScanlines(width, height, rgba)]).stream()
    .pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function encodeAtlasPng({width, height, rgba}) {
  const compressed = await deflateFrame(width,height,rgba);
  return new Blob(pngParts(width, height, compressed), {type: 'image/png'});
}

/** Encode the packed sheet's frame rectangles with full-frame source blending. */
export async function encodeAtlasAnimation({width,rgba,metadata}) {
  const frames = metadata.frames;
  const {w,h} = frames[0].frame;
  const animation = new Uint8Array(8);
  new DataView(animation.buffer).setUint32(0,frames.length);
  const parts = [...pngHeader(w,h), ...pngChunk('acTL',animation)];
  const pixels = new Uint8Array(w*h*4);
  let sequence = 0, elapsed = 0;
  for (const [i,{frame,duration}] of frames.entries()) {
    for (let y=0; y<h; y++) {
      const start = ((frame.y+y)*width+frame.x)*4;
      pixels.set(rgba.subarray(start,start+w*4),y*w*4);
    }
    const control = new Uint8Array(26), view = new DataView(control.buffer);
    view.setUint32(0,sequence++);
    view.setUint32(4,w);
    view.setUint32(8,h);
    // Round cumulative timestamps so fractional frame times never accumulate drift.
    view.setUint16(20,Math.round(elapsed+duration)-Math.round(elapsed));
    view.setUint16(22,1000);
    elapsed += duration;
    parts.push(...pngChunk('fcTL',control));
    const compressed = await deflateFrame(w,h,pixels);
    if (i===0) parts.push(...pngChunk('IDAT',compressed));
    else {
      const data = new Uint8Array(4+compressed.length);
      new DataView(data.buffer).setUint32(0,sequence++);
      data.set(compressed,4);
      parts.push(...pngChunk('fdAT',data));
    }
  }
  return new Blob([...parts,...pngChunk('IEND',new Uint8Array())],{type:'image/apng'});
}
