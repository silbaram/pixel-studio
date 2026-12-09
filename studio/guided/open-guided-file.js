import {parseGuidedDocument} from '../../src/core/guided-authoring.js';
import {readEditableSource} from '../export/editable-source.js';

export function bindGuidedFileOpen({input, getRevision, onOpen, onError}) {
  let latestRequest = 0;

  async function openFiles(files, dropped = false) {
    if (!files?.length) return;
    const request = ++latestRequest;
    const revision = getRevision();
    try {
      if (files.length !== 1) throw new Error('구간 작업 파일을 한 번에 하나씩 열어 주세요.');
      const text = await readEditableSource(files[0], '.guided.json');
      if (request !== latestRequest) return;
      if (revision !== getRevision()) throw new Error('파일을 읽는 동안 작업이 바뀌었습니다. 다시 열어 주세요.');
      onOpen(parseGuidedDocument(text), dropped);
    } catch (error) {
      if (request === latestRequest) onError(error.message);
    }
  }

  input.onchange = () => {
    const files = Array.from(input.files);
    input.value = '';
    return openFiles(files);
  };
  function hasFiles(event) {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files') || event.dataTransfer?.files?.length > 0;
  }
  document.addEventListener('dragover', event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  document.addEventListener('drop', event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    return openFiles(event.dataTransfer.files, true);
  });
}
