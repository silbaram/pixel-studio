import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../pages/particles.html',import.meta.url),'utf8');
const css=await readFile(new URL('../studio/particles/particles.css',import.meta.url),'utf8');
const js=await readFile(new URL('../studio/particles/particles-editor.js',import.meta.url),'utf8');
const ids=[...html.matchAll(/\bid="([^"\s]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
for(const [,id]of js.matchAll(/\$\('#([a-zA-Z0-9_-]+)'\)/g))assert.ok(ids.includes(id),'Missing DOM id: '+id);
for(const id of ['library','inspector','tools']){
 assert.ok(ids.includes('show-'+id));
 assert.match(html,new RegExp(`id="${id}-panel" tabindex="0" aria-label="[^"]*독립 스크롤"`));
}
const rules=css.slice(css.indexOf('/* v0.12:'));
assert.match(rules,/body\{[^}]*height:100dvh;[^}]*overflow:hidden/);
assert.match(rules,/\.workspace\{[^}]*min-height:0;[^}]*grid-template-areas:"library preview inspector" "library tools inspector"/);
assert.match(rules,/\.center\{display:contents\}/);
assert.match(rules,/\.library,\.inspector,\.center-tools\{[^}]*overflow-y:auto;[^}]*overscroll-behavior:contain/);
assert.match(rules,/#material-grid\{max-height:none;overflow:visible/);
assert.match(rules,/@media\(max-width:959px\)/);
assert.match(rules,/grid-template-areas:"preview" "controls"/);
assert.match(js,/root:\$\('#library-panel'\)/,'Thumbnail observer uses actual scrolling pane');
assert.match(js,/queryParticleCatalog\(\{search:/);
assert.match(html,/<summary>작업 이름 · 캔버스 · 공통 설정<\/summary><label class="document-name-control"/);
assert.match(rules,/@media\(max-width:959px\) and \(max-height:600px\)/);
assert.match(js,/if\(focus&&matchMedia\('\(max-width:959px\)'\)\.matches\)/);
console.log(JSON.stringify({passed:['Unique HTML IDs and bound controls','Focusable independent scroll regions','Viewport-contained desktop grid and separate preview row','Compact preview/control grid and panel buttons','Thumbnail observer follows library scroll'],notRun:['Browser layout engine / bounding boxes','Actual wheel, touch, keyboard scrolling','Real browser rendering']},null,2));
