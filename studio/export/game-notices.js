import {STUDIO_LICENSE, PIXELFX_LICENSE, PIXELFX_NOTICE, PIXELFX_UPSTREAM} from './licenses.js';

export const rendererNotice = 'third-party/pixelfx-LICENSE.txt';

export const gameNotices = Object.freeze({
  'LICENSE.txt': STUDIO_LICENSE,
  [rendererNotice]: PIXELFX_LICENSE,
  'third-party/pixelfx-NOTICE.md': PIXELFX_NOTICE,
  'third-party/pixelfx-UPSTREAM.md': PIXELFX_UPSTREAM,
  'GAME-USE-KO.txt': [
    '게임에 적용하기',
    '',
    '시트가 있는 패키지는 PNG와 같은 시트의 JSON을 함께 복사하세요. frame은 PNG의 픽셀 영역, duration은 밀리초, pivot은 프레임 안의 정규화된 기준점입니다. 픽셀 텍스처는 최근접 필터로 표시하세요.',
    '구간 작업은 .skill.json에 이벤트별 효과가 들어 있습니다. 게임에서 발사와 명중을 판정하고 해당 이벤트에 효과를 연결하세요.',
    '원본 ZIP은 편집과 재출력을 위해 보관하세요.',
    '',
    'Studio의 플레이어 코드나 번들 효과 소스를 게임에 배포할 때에는 LICENSE.txt와 third-party의 고지를 함께 보관하세요. 가져온 코드·이미지에는 그 원본의 이용 조건이 적용됩니다.',
    ''
  ].join('\n')
});
