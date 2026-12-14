import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {zipBlob} from '../studio/export/download.js';
const assetPattern = /<(?:script|link|img)\b[^>]*\b(?:src|href)="([^"]+)"/g;
const workspaces = ['particles', 'easy', 'advanced', 'guided', 'recipe', 'components', 'skeleton', 'combat', 'materials', 'shelf', 'skills'];
const home = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const navigation = await readFile(new URL('../studio/navigation.js',import.meta.url),'utf8');
const pkg = JSON.parse(await readFile(new URL('../package.json',import.meta.url)));
const lock = JSON.parse(await readFile(new URL('../package-lock.json',import.meta.url)));
assert.equal(lock.version,pkg.version);
assert.equal(lock.packages[''].version,pkg.version);
assert.ok(home.includes('Pixel Studio '+pkg.version+'<'));
assert.ok((await readFile(new URL('../CHANGELOG.md',import.meta.url),'utf8')).includes('\n## '+pkg.version+'\n'));
for (const page of ['index', ...workspaces]) {
  const path = page === 'index' ? 'index.html' : `pages/${page}.html`;
  const pageUrl = new URL('../' + path, import.meta.url);
  const markup = await readFile(pageUrl, 'utf8');
  assert.match(markup, /src="(?:\.\.\/)?studio\/navigation\.js"/, `${page} has shared navigation`);
  const assets = Array.from(markup.matchAll(assetPattern), match => match[1]);
  if (page !== 'index') {
    assert.ok(assets.some(asset => asset.endsWith('.js')), `${page}.html module entry`);
    assert.ok(home.includes(`href="${path}"`) || navigation.includes(`'${page}.html'`), `Home opens ${page}`);
    assert.ok(markup.includes('href="../index.html"'), `${page} links back to home`);
  }
  assert.ok(assets.some(asset => asset.endsWith('.css')), `${page}.html stylesheet`);
  for (const asset of assets) {
    assert.ok((await stat(new URL(asset, pageUrl))).isFile(), `${page}.html references ${asset}`);
  }
  for (const [,href] of markup.matchAll(/<a\b[^>]*\bhref="([^"]+\.html)"/g)) {
    const file=href.startsWith('http://127.0.0.1:4181/')?new URL('..'+new URL(href).pathname,import.meta.url):new URL(href,pageUrl);
    assert.ok((await stat(file)).isFile(), `${path} links to ${href}`);
  }
}
const html=await readFile(new URL('../pages/advanced.html',import.meta.url),'utf8');
const main=await readFile(new URL('../studio/advanced/main.js',import.meta.url),'utf8');
const ids=[...html.matchAll(/\bid="([^"\s]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'Every HTML id must be unique');
for(const [,id]of main.matchAll(/\$\('#([a-zA-Z0-9_-]+)'\)/g))assert.ok(ids.includes(id),`Missing DOM id: ${id}`);
for(const file of ['../src/core/index.js','../src/core/worker-client.js','../studio/export/download.js'])assert.ok((await readFile(new URL(file,import.meta.url))).length>0);
const zip=await zipBlob({'project.vfx.json':'{"schema":"test"}','assets/color.bin':new Uint8Array([0,1,2,255]),'한글.txt':'Pixel VFX Studio'});
const bytes=new DataView(await zip.arrayBuffer());assert.equal(bytes.getUint32(0,true),0x04034b50);assert.equal(bytes.getUint32(bytes.byteLength-22,true),0x06054b50);assert.equal(bytes.getUint16(bytes.byteLength-12,true),3);
assert.match(main,/event\.persisted\?renderer\.cancel\(\):renderer\.dispose\(\)/,'BFCache must preserve render client');
assert.match(main,/startRevision!==revision/,'Async source/import must reject stale responses');
assert.match(main,/마지막으로 적용한 코드를 저장할까요/);assert.match(main,/마지막으로 적용한 코드를 내보낼까요/);
assert.doesNotMatch(main,/clip\.style\.left=`Math/,'Timeline start must interpolate');
console.log(`PASS: ${ids.length} unique DOM ids, all static control bindings, ZIP structure, interrupted-flow guards.`);

const recipeHtml=await readFile(new URL('../pages/recipe.html',import.meta.url),'utf8'),recipeMain=await readFile(new URL('../studio/recipe/recipe-editor.js',import.meta.url),'utf8');
const recipeIds=[...recipeHtml.matchAll(/\bid="([^"\s]+)"/g)].map(m=>m[1]);
assert.equal(recipeIds.length,new Set(recipeIds).size,'Recipe IDs must be unique');
for(const [,id] of recipeMain.matchAll(/\$\('#([a-zA-Z0-9_-]+)'\)/g))assert.ok(recipeIds.includes(id),`Missing Recipe DOM id: ${id}`);
console.log(`PASS: ${recipeIds.length} Recipe DOM IDs and static bindings. This is not a browser check.`);
