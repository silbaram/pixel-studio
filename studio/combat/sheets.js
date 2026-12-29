import {createVfxPlayer} from '../export/particle-player.js';
import {isZipFile, readCompositeArchive} from '../export/editable-source.js';
import {ASSEMBLY_FRAMES} from '../../src/core/sheet-size.js';

export async function loadSheet(atlas, png) {
  const {size, vfx} = atlas.meta ?? {};
  if (vfx?.schema !== 'vfx-studio/atlas@1' || vfx.pass !== 'composite' ||
      !Array.isArray(atlas.frames) || !atlas.frames.length || atlas.frames.length > ASSEMBLY_FRAMES)
    throw Error('합성 스프라이트 시트와 프레임 정보를 선택하세요.');
  const {w, h} = size ?? {};
  if (![w,h].every(n=>Number.isInteger(n) && n>0 && n<=8192) || w*h>16777216)
    throw Error('시트 크기를 확인하세요.');
  let duration = 0;
  for (const {frame, pivot, duration:ms} of atlas.frames) {
    if (!frame || ![frame.x,frame.y,frame.w,frame.h].every(Number.isInteger) ||
        frame.x<0 || frame.y<0 || frame.w<=0 || frame.h<=0 || frame.x+frame.w>w || frame.y+frame.h>h ||
        ![pivot?.x,pivot?.y].every(Number.isFinite) || !Number.isFinite(ms) || ms<=0)
      throw Error('프레임 영역 또는 재생 시간이 잘못됐습니다.');
    duration += ms;
  }
  if (!Number.isFinite(vfx.durationMs) || Math.abs(duration-vfx.durationMs)>.001)
    throw Error('시트 재생 시간이 프레임 합계와 다릅니다.');
  const bytes = new DataView(await png.slice(0,24).arrayBuffer());
  if (bytes.byteLength<24 || bytes.getUint32(0)!==0x89504e47 || bytes.getUint32(4)!==0x0d0a1a0a ||
      bytes.getUint32(12)!==0x49484452 || bytes.getUint32(16)!==w || bytes.getUint32(20)!==h)
    throw Error('PNG 크기가 프레임 정보와 다릅니다.');
  const image = await createImageBitmap(png);
  return {image, atlas, duration:vfx.durationMs, player:createVfxPlayer(atlas,image)};
}

export async function importedSheet(files) {
  if (files.length===1 && isZipFile(files[0])) {
    const {atlas,png} = await readCompositeArchive(files[0]);
    return loadSheet(atlas,png);
  }
  const json = files.find(file=>file.name.toLowerCase().endsWith('.json'));
  if (!json || files.length!==2 || json.size>1024*1024) throw Error('JSON과 해당 PNG를 함께 선택하세요.');
  const atlas = JSON.parse(await json.text());
  const image = files.find(file=>file!==json && file.name===atlas.meta?.image);
  if (!image) throw Error('JSON에 기록된 이름의 PNG를 함께 선택하세요.');
  return loadSheet(atlas,image);
}
