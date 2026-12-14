// Static markup shared by both editors. All data is inserted via textContent.
export const template=`
  <div class="dialog-head"><div><p id="part-context" class="eyebrow"></p><h2 id="part-heading">재료 라이브러리</h2></div><button id="part-close" aria-label="재료 선택 취소">닫기 ✕</button></div>
  <div class="part-body">
    <section class="part-browse">
      <div class="part-filters">
        <input id="part-search" type="search" aria-label="재료 검색" placeholder="이름, 원본, 역할 검색">
        <select id="part-category" aria-label="원본 분류"><option value="">모든 분류</option></select>
        <select id="part-role" aria-label="재료 역할"><option value="">모든 역할</option></select>
        <button id="part-fav" aria-pressed="false">★ 즐겨찾기</button>
      </div>
      <div class="part-progress"><p class="subtle" id="part-count" role="status"></p>
        <nav class="material-pager" id="part-pages" aria-label="재료 페이지"></nav></div>
      <div id="part-grid"></div>
    </section>
    <aside class="part-tray">
      <label>묶음 불러오기<select id="part-saved"></select></label>
      <div class="part-view"><canvas id="part-preview" aria-label="선택한 재료 미리보기"></canvas><span id="part-empty">카드를 눌러 재료를 선택하세요</span></div>
      <div id="part-playback" hidden>
        <button id="part-play" aria-label="선택 묶음 재생">▶</button>
        <input id="part-time" type="range" min="0" step="1" aria-label="선택 묶음 프레임">
        <output id="part-position"></output>
      </div>
      <div class="part-selection"><strong id="part-selected"></strong><button id="part-clear">비우기</button></div>
      <div id="part-list"></div>
      <p id="part-hint" class="subtle"></p>
    </aside>
  </div>
  <div class="part-footer">
    <label id="part-route">추가할 구간 <select id="part-stage"></select></label>
    <span id="part-status" role="status"></span>
    <button id="part-new">새 단발 조립으로 열기</button>
    <button id="part-apply" class="primary" disabled>선택 추가</button>
  </div>
`;
