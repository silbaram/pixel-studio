import {crc32} from '../../src/core/png.js';
import {editableSchemas, GUIDED_LIMIT} from '../../src/core/document-schemas.js';

function checkSize(size, suffix) {
  const limit = suffix === '.guided.json' || suffix === '.vfx.json' ? GUIDED_LIMIT : 256 * 1024;
  if (size > limit) throw new Error(`작업 원본은 ${limit / 1024} KiB 이하여야 합니다.`);
}
const invalidZip = () => new Error('ZIP의 파일 목록이나 데이터가 손상되었습니다.');
const textDecoder = new TextDecoder();

async function directoryLocation(file) {
  // A ZIP comment may occupy the last 65535 bytes after the 22-byte end record.
  const start = Math.max(0, file.size - 65535 - 22);
  const tail = new DataView(await file.slice(start).arrayBuffer());
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) !== 0x06054b50 ||
        i + 22 + tail.getUint16(i + 20, true) !== tail.byteLength) continue;
    const count = tail.getUint16(i + 10, true);
    if (tail.getUint32(i + 4, true) !== 0 || tail.getUint16(i + 8, true) !== count)
      throw new Error('분할 ZIP은 열 수 없습니다.');
    const offset = tail.getUint32(i + 16, true), size = tail.getUint32(i + 12, true);
    if (offset + size > start + i) throw invalidZip();
    return {offset, size, count};
  }
  throw invalidZip();
}

async function findDocument(file, directory, suffixes, exactPath) {
  // Read only the directory, in windows. Atlas images can be much larger than the source.
  let pos = directory.offset, windowStart = pos, bytes = new Uint8Array();
  const end = pos + directory.size;
  async function read(length) {
    if (pos + length > end) throw invalidZip();
    if (pos + length > windowStart + bytes.length) {
      windowStart = pos;
      bytes = new Uint8Array(await file.slice(pos, Math.min(end, pos + Math.max(65536, length))).arrayBuffer());
    }
    return bytes.subarray(pos - windowStart, pos - windowStart + length);
  }
  let match;
  const runtimeProjects = new Set();
  for (let index = 0; index < directory.count; index++) {
    const header = await read(46), h = new DataView(header.buffer, header.byteOffset, header.length);
    if (h.getUint32(0, true) !== 0x02014b50) throw invalidZip();
    const nameLength = h.getUint16(28, true);
    pos += 46;
    const name = textDecoder.decode(await read(nameLength));
    pos += nameLength + h.getUint16(30, true) + h.getUint16(32, true);
    if (pos > end) throw invalidZip();
    const parts = name.split(/[\\/]/), basename = parts.at(-1);
    if (parts.includes('__MACOSX') || basename.startsWith('._')) continue;
    if (basename === 'effect.vfx.json') runtimeProjects.add(parts.join('/'));
    const suffix = exactPath === undefined ? suffixes.find(ext => basename.toLowerCase().endsWith(ext)) :
      name === exactPath && exactPath;
    if (!suffix) continue;
    if (match) throw new Error('작업 원본이 여러 개입니다. ZIP을 풀고 원하는 작업 파일을 선택하세요.');
    match = {name, suffix, flags: h.getUint16(8, true), method: h.getUint16(10, true), crc: h.getUint32(16, true),
      packed: h.getUint32(20, true), size: h.getUint32(24, true), offset: h.getUint32(42, true)};
  }
  if (!match) throw Object.assign(new Error(`이 ZIP에 작업 원본(${suffixes.join(', ')})이 없습니다.`),{code:'VFX_ZIP_NO_MATCH'});
  // Game ZIPs pair their editable cue with the executable project. A full
  // stage can also be named "effect" and contain an effect.guided.json.
  const path = match.name.split(/[\\/]/);
  const basename = path.pop();
  match.isCuePackage = basename === 'effect.guided.json' && runtimeProjects.has([...path, 'effect.vfx.json'].join('/'));
  return match;
}

async function readEntry(file, directory, entry, createInflater = () => new DecompressionStream('deflate-raw')) {
  if (entry.flags & 1) throw new Error('암호가 걸린 작업 원본은 열 수 없습니다.');
  if (entry.method !== 0 && entry.method !== 8) throw new Error('이 ZIP의 압축 방식을 지원하지 않습니다.');
  if (entry.offset + 30 > directory.offset) throw invalidZip();
  const h = new DataView(await file.slice(entry.offset, entry.offset + 30).arrayBuffer());
  if (h.getUint32(0, true) !== 0x04034b50 || h.getUint16(8, true) !== entry.method || h.getUint16(6, true) !== entry.flags)
    throw invalidZip();
  const nameStart = entry.offset + 30, nameEnd = nameStart + h.getUint16(26, true);
  const start = nameEnd + h.getUint16(28, true);
  if (start + entry.packed > directory.offset || textDecoder.decode(await file.slice(nameStart, nameEnd).arrayBuffer()) !== entry.name)
    throw invalidZip();
  const data = file.slice(start, start + entry.packed);
  let bytes;
  if (entry.method === 0) {
    if (entry.packed !== entry.size) throw invalidZip();
    bytes = new Uint8Array(await data.arrayBuffer());
  } else {
    let inflate;
    try {
      inflate = createInflater();
    } catch {
      throw new Error(`ZIP을 풀고 ${entry.suffix} 파일을 선택하세요.`);
    }
    const reader = data.stream().pipeThrough(inflate).getReader();
    bytes = new Uint8Array(entry.size);
    let offset = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (offset + value.length > bytes.length) {
        await reader.cancel();
        throw invalidZip();
      }
      bytes.set(value, offset);
      offset += value.length;
    }
    if (offset !== bytes.length) throw invalidZip();
  }
  if (crc32(bytes) !== entry.crc) throw invalidZip();
  return bytes;
}

export async function readEditableArchive(file, {suffixes = [...editableSchemas.keys()], createInflater} = {}) {
  const directory = await directoryLocation(file), entry = await findDocument(file, directory, suffixes);
  checkSize(entry.size, entry.suffix);
  const bytes = await readEntry(file, directory, entry, createInflater);
  return {suffix: entry.suffix, text: textDecoder.decode(bytes), isCuePackage: entry.isCuePackage};
}

// Read just the rendered files. A game never needs to evaluate the packaged project.
export async function readCompositeArchive(file) {
  const directory = await directoryLocation(file);
  const entry = await findDocument(file, directory, ['.composite.json','atlas.json']);
  if (entry.size > 1024 * 1024) throw Error('프레임 정보가 1 MiB를 초과합니다.');
  const atlas = JSON.parse(textDecoder.decode(await readEntry(file, directory, entry)));
  const image = atlas.meta?.image;
  if (typeof image !== 'string' || !/^[\w.-]+\.png$/i.test(image)) throw Error('PNG 파일 이름을 확인하세요.');
  const path = entry.name.slice(0,entry.name.lastIndexOf('/')+1) + image;
  const png = await findDocument(file, directory, [image], path);
  if (png.size > 68 * 1024 * 1024) throw Error('게임용 PNG가 너무 큽니다.');
  return {atlas, png:new Blob([await readEntry(file,directory,png)],{type:'image/png'})};
}

export const isZipFile = file => /\.zip$/i.test(file.name ?? '') || ['application/zip', 'application/x-zip-compressed'].includes(file.type);

export async function readEditableSource(file, suffix) {
  if (isZipFile(file)) return (await readEditableArchive(file, {suffixes: [suffix]})).text;
  checkSize(file.size, suffix);
  return file.text();
}
