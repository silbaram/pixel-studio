// The favourites of the materials while pages of an earlier version are still open. Those keep one list, know the parts of the originals only
// and write all of what they know or remember each time a star is pressed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {followFavorites,loadShelf,setFavorite,starPrefix} from '../studio/materials/storage.js';
import {getMaterial} from '../src/effects/material-parts/catalog.js';
import {parseProject,projectEntries,projectText,restoreProject} from '../studio/project.js';

const LIST='pixel-vfx-studio.material-library.v1.favorites';
const [bolt,spear,nuke,flame]=['lightning/lightning-strike#bolt','ice/ice-lance#spear','explosions/nuke#glow','fire/campfire#flame-tongue'];
const [body,smoke,crumb]=['part-body','part-smoke','kit-earth-crumb'];

/** One browser: a storage, newer pages that hear of what others write, and older ones that write the way they did. */
function browser(start){
  const map=new Map(start?[[LIST,JSON.stringify(start)]]:[]),pages=[];
  const view=page=>({get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem(k,v){write(page,k,String(v));},removeItem(k){write(page,k,null);}});
  function write(from,key,newValue){
    const oldValue=map.get(key)??null;
    if(oldValue===newValue)return;
    if(newValue===null)map.delete(key);else map.set(key,newValue);
    const event={key,oldValue,newValue,url:'http://studio/'+from.path};
    for(const p of pages)if(p!==from&&p.open){if(p.asleep)p.missed.push(event);else followFavorites(p.storage,event);}
  }
  const listed=knows=>new Set(JSON.parse(map.get(LIST)??'[]').filter(knows));
  const toggle=(set,id)=>{if(!set.delete(id))set.add(id);};
  function older(knows){
    // The editor reads the list at each press. The materials page read it once, when it was opened.
    return {path:'pages/easy.html?layers=1',star(id){const set=listed(knows);toggle(set,id);write(this,LIST,JSON.stringify([...set]));},
      page(){const mine=listed(knows);return {path:'pages/materials.html',star(id){toggle(mine,id);write(this,LIST,JSON.stringify([...mine]));}};}};
  }
  return {map,older:older(id=>!!getMaterial(id)),of192:older(()=>true),
    open(path='pages/easy.html'){
      const p={path,open:true,missed:[],close(){p.open=false;},star(id){setFavorite(p.storage,id,!p.has(id));},has:id=>loadShelf(p.storage).favorites.has(id),
        all:()=>[...loadShelf(p.storage).favorites].sort(),wake(){p.asleep=false;for(const e of p.missed.splice(0))followFavorites(p.storage,e);}};
      p.storage=view(p);pages.push(p);followFavorites(p.storage);
      return p;
    }};
}
const is=(page,...ids)=>assert.deepEqual(page.all(),ids.sort());

test('an older editor leaves the favourites it does not know alone, and what it adds and takes away is followed',()=>{
  const b=browser([bolt]),a=b.open(),other=b.open();
  for(const id of [body,crumb,nuke])a.star(id);
  b.older.star(spear);is(a,bolt,body,crumb,nuke,spear);
  b.older.star(spear);is(a,bolt,body,crumb,nuke);
  // Taken away here: it stays away, however often the older page writes its list with it.
  a.star(bolt);a.star(crumb);b.older.star(flame);b.older.star(spear);b.older.star(flame);
  is(a,body,nuke,spear);is(other,body,nuke,spear);is(b.open(),body,nuke,spear);
  // Set again on the older page, which takes two presses there.
  b.older.star(bolt);is(a,body,nuke,spear);b.older.star(bolt);is(a,body,nuke,spear,bolt);
});
test('an older materials page loses nothing by the list it remembers, and what it leaves out can be turned off here',()=>{
  // It was opened while there were no favourites. The bolt is on already when it is pressed there, so only the others are gone from the list.
  for(const [editor,...ids] of [['of192',body,bolt],['older',spear,bolt]]){
    const b=browser(),page=b.older.page(),a=b.open();
    a.star(crumb);
    for(const id of ids)b[editor].star(id);
    page.star(bolt);
    assert.equal(b.map.get(LIST),JSON.stringify([bolt]));
    is(a,crumb,...ids);a.close();is(b.open(),crumb,...ids);
    const again=b.open();
    again.star(ids[0]);page.star(flame);is(again,crumb,bolt,flame);is(b.open(),crumb,bolt,flame);
  }
  const b=browser([bolt,spear]),page=b.older.page(),a=b.open();
  for(const id of [body,smoke,nuke])a.star(id);
  a.star(spear);page.star(flame);is(a,bolt,body,smoke,nuke,flame);
  // Whether it took the bolt away or only forgot it cannot be told: it stays until it is turned off here.
  page.star(bolt);is(a,bolt,body,smoke,nuke,flame);
  a.star(bolt);page.star(nuke);is(a,body,smoke,nuke,flame);
});
test('a star that is off stays off when an older page brings it back, until somebody presses it in an editor',()=>{
  const b=browser(),forgets=b.older.page();
  b.older.star(bolt);
  const remembers=b.older.page(),a=b.open();
  a.star(bolt);is(a);
  forgets.star(spear);remembers.star(nuke);
  assert.ok(b.map.get(LIST).includes(bolt));is(a,spear,nuke);is(b.open(),spear,nuke);
  b.older.star(bolt);b.older.star(bolt);is(a,spear,nuke,bolt);
  // The same for one that was taken away in an older editor.
  b.older.star(bolt);remembers.star(flame);is(a,spear,nuke,flame);
  // One that no older list ever had can only have been set there.
  a.star(body);a.star(body);b.of192.star(body);is(a,spear,nuke,flame,body);
});
test('two older pages that write over each other lose nothing while a newer one is open',()=>{
  const b=browser([bolt]),page=b.older.page(),a=b.open(),other=b.open();
  b.older.star(spear);b.older.star(nuke);a.star(body);page.star(flame);
  for(const p of [a,other])is(p,bolt,spear,nuke,body,flame);
  a.star(spear);b.older.star(flame);
  for(const p of [a,other])is(p,bolt,nuke,body);
  b.older.star(spear);is(a,bolt,nuke,body,spear);
});
test('while no newer page is open, only what is new in the older list is known the next time',()=>{
  const b=browser([bolt,body]),first=b.open(),page=browser().older.page();
  first.star(nuke);first.close();
  // Taken away or left out: both stay, and are turned off here.
  b.older.star(bolt);b.older.star(spear);
  const second=b.open();
  is(second,bolt,body,nuke,spear);second.star(bolt);second.close();
  b.older.star(flame);is(b.open(),body,nuke,spear,flame);
  // What one older page set and another wrote over before anybody looked is not there any more.
  const c=browser([bolt]),forgets=c.older.page(),only=c.open();
  only.close();c.older.star(spear);forgets.star(flame);is(c.open(),bolt,flame);
});
test('favourites of the version that kept every material in the one list are carried over, and its open editors are followed',()=>{
  const b=browser([body,bolt,crumb]),list=b.map.get(LIST),a=b.open();
  is(a,body,bolt,crumb);assert.equal(b.map.get(LIST),list);
  b.older.star(spear);is(a,body,bolt,crumb,spear);
  a.star(body);b.older.star(nuke);is(a,bolt,crumb,spear,nuke);
  // It lost them from its own list with that. Set and taken away there again, they come and go here.
  b.of192.star(smoke);is(a,bolt,crumb,spear,nuke,smoke);
  b.of192.star(smoke);is(a,bolt,crumb,spear,nuke);
  // What was written over before a newer page was ever opened is not there any more.
  const lost=browser([body,bolt]);lost.older.star(spear);is(lost.open(),bolt,spear);
});
test('newer pages write one star each, so nothing is lost between them, and one that hears of a press late does not undo what came after',()=>{
  const b=browser(),a=b.open(),c=b.open(),keys=()=>[...b.map.keys()].sort();
  a.star(body);c.star(crumb);a.star(bolt);c.star(body);
  is(a,crumb,bolt);is(c,crumb,bolt);
  assert.deepEqual(keys(),[body,crumb,bolt].map(id=>starPrefix+id).sort());
  // Nothing is written by looking: the pages do not answer each other.
  const before=JSON.stringify([...b.map]);
  b.open();b.open();assert.equal(JSON.stringify([...b.map]),before);
  c.asleep=true;b.older.star(spear);b.older.star(spear);is(a,crumb,bolt);
  a.star(spear);c.wake();is(a,crumb,bolt,spear);is(c,crumb,bolt,spear);
});
test('a press is followed also when the older list reads the same as after one that was followed before',()=>{
  const b=browser([spear]),first=b.open();
  b.older.star(bolt);first.star(bolt);first.close();
  b.older.star(bolt);
  const a=b.open(),c=b.open();
  b.older.star(bolt);is(a,spear,bolt);is(c,spear,bolt);
  // The same after a project was restored, with the home page as the only newer one.
  c.close();a.close();
  const home=b.open('index.html');
  restoreProject(home.storage,projectText('하나',[[LIST,JSON.stringify([spear])]]),projectEntries(home.storage));is(home,spear);
  b.older.star(bolt);is(home,spear,bolt);
});
test('a project file holds the favourites as one list, the way every version reads and writes them',()=>{
  const b=browser([bolt,spear]),a=b.open();
  a.star(body);a.star(spear);
  const file=projectText('즐겨찾기',projectEntries(a.storage)),copy=browser().open('index.html');
  assert.ok(parseProject(file).summary.includes('즐겨찾기 2개'));
  assert.deepEqual(JSON.parse(file).entries,[[LIST,JSON.stringify([bolt,body])]]);
  restoreProject(copy.storage,file,[]);is(copy,body,bolt);
  assert.deepEqual(projectEntries(copy.storage),JSON.parse(file).entries);
  // One of an earlier version replaces them, in pages that are open as well.
  const earlier=projectText('이전',[[LIST,JSON.stringify([crumb,nuke])]]);
  const beside=b.open();b.older.star(flame);is(beside,bolt,body,flame);
  restoreProject(a.storage,earlier,projectEntries(a.storage));
  for(const p of [a,beside,b.open()])is(p,crumb,nuke);
  // A change in another tab since the file was chosen stops it, and a browser without room gets back exactly what it had.
  const known=projectEntries(a.storage);
  a.star(flame);assert.throws(()=>restoreProject(a.storage,file,known),/다른 탭/);
  const before=JSON.stringify([...b.map].sort()),full={...a.storage,get length(){return a.storage.length;},setItem(k,v){if(v===JSON.stringify([bolt,body]))throw Error('full');a.storage.setItem(k,v);}};
  beside.close();
  assert.throws(()=>restoreProject(full,file,projectEntries(a.storage)),/되돌렸/);
  assert.equal(JSON.stringify([...b.map].sort()),before);is(a,crumb,nuke,flame);
  // Turned on and off again there is nothing to keep, and an entry that cannot be read is left out.
  const empty=browser().open();
  empty.star(body);empty.star(body);assert.deepEqual(projectEntries(empty.storage),[]);
  copy.storage.setItem(starPrefix+crumb,'{');
  assert.equal(loadShelf(copy.storage).damaged,1);is(copy,body,bolt);
});
test('restored favourites are safe before an editor opens, and stay as somebody leaves them after that',()=>{
  const ids=[nuke,crumb,body,smoke],file=projectText('넷',[[LIST,JSON.stringify(ids)]]);
  for(const open of [false,true]){
    const b=browser([flame]),remembers=b.older.page(),home=b.open('index.html');
    restoreProject(home.storage,file,projectEntries(home.storage));
    if(!open)home.close();
    b.older.star(spear);
    const a=b.open();
    is(a,...ids,spear);
    // Turned off here, and what the file had left out: neither is brought back by any older page.
    a.star(body);a.star(nuke);b.older.star(bolt);remembers.star(bolt);
    is(a,crumb,smoke,spear,bolt);a.close();is(b.open(),crumb,smoke,spear,bolt);
    // Written out and read in again it is the same.
    const last=b.open(),clean=browser().open('index.html');
    restoreProject(clean.storage,projectText('다시',projectEntries(last.storage)),[]);is(clean,crumb,smoke,spear,bolt);
  }
});
