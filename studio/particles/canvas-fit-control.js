import {createRenderClient} from '../../src/core/worker-client.js';

const reasons = {
  'frame-limit':'256프레임을 넘습니다. FPS 또는 수명을 줄인 뒤 다시 확인하세요.',
  'edge':'프레임이 캔버스 가장자리에 닿습니다. 위치나 크기를 조절하세요.',
  'empty':'보이는 입자가 없습니다.',
  'no-change':'현재 크기가 적합합니다.',
  'atlas-limit':'여백을 줄여도 시트 한도를 넘습니다. FPS 또는 수명을 줄여 보세요.',
  'pixels-changed':'작은 캔버스에서 픽셀이 달라져 현재 크기를 유지합니다.'
};
const describe = size => size.width+'×'+size.height+' · 시트 '+(size.rgbaBytes/1048576).toFixed(2)+' MiB';

export function bindCanvasFit(inspect, report, apply, getDocument, resize) {
  let client = null, recommendation = null;
  function invalidate() {
    client?.dispose();
    client = null;
    recommendation = null;
    inspect.disabled = false;
    apply.hidden = true;
    report.textContent = '';
  }
  inspect.onclick = async () => {
    invalidate();
    const request = createRenderClient({atlasTimeoutMs:120000});
    client = request;
    inspect.disabled = true;
    report.textContent = '출력 프레임의 여백을 검사하고 있습니다…';
    try {
      const fit = await request.particleCanvasFit(getDocument());
      if (client !== request) return;
      recommendation = fit.recommended;
      const summary = recommendation ? '권장 '+describe(recommendation) :
        (fit.edgeFrames ? fit.edgeFrames+'개 ' : '')+reasons[fit.status];
      report.textContent = '현재 '+describe(fit.current)+' / '+summary+
        (fit.sheetCount===3?' · 합성·뒤·앞 3장, 용량은 한 장 기준':'');
      apply.hidden = !recommendation;
    } catch (error) {
      if (client === request) report.textContent = '크기 검사 실패 · '+error.message;
    } finally {
      request.dispose();
      if (client === request) { client = null; inspect.disabled = false; }
    }
  };
  apply.onclick = () => {
    if (recommendation) resize(recommendation.width, recommendation.height);
  };
  return invalidate;
}
