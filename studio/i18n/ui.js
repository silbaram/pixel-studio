// Classic entry point so the home page also works when opened from disk.
// Bind only authored UI copy. Never parse HTML, modify input values or re-run an editor.
(() => {
  const table = globalThis.studioEnglish;
  const key = 'pixel-studio.ui.language';
  const query = new URLSearchParams(location.search);
  const valid = lang => lang === 'ko' || lang === 'en';
  let preferred;
  try { preferred = localStorage.getItem(key); } catch { /* explicit URLs still work */ }
  let lang = [query.get('lang'), preferred, 'ko'].find(valid);
  let explicit = valid(query.get('lang'));
  const names = Object.keys(table).sort((a,b) => b.length-a.length);
  const start = new Map();
  for (const name of names) {
    if (!start.has(name[0])) start.set(name[0], []);
    start.get(name[0]).push(name);
  }
  const count = {
    '개': ['item','items'], '종':['type','types'], '장':['fr','fr'], '프레임':['frame','frames'],
    '초':['s','s'], '개 레이어':['layer','layers'], '층':['layer','layers'], '발':['shot','shots'],
    '회':['time','times'], '배':['×','×'], '가지':['option','options'], '칸':['px','px'],
    '픽셀':['px','px'], '개 효과':['effect','effects'], '번째 줄':['track','track']
  };
  const ko = /[가-힣]/;
  const own = source => Object.hasOwn(table, source);
  // Version hints in the picker refer to the previous artwork rather than a source file.
  const previousArt=new Map(names.filter(k=>k.includes('원본')&&k.endsWith('.')).map(k=>[k.replaceAll('원본','이전 그림'),table[k]]));
  for(const name of previousArt.keys()){
    if(!start.has(name[0]))start.set(name[0],[]);
    start.get(name[0]).unshift(name);
  }
  const find = tail => start.get(tail[0])?.find(s=>tail.startsWith(s));
  const plural=(n,word)=>n+' '+word+(Number(n)===1?'':'s');
  // Whole messages take precedence over fragments, especially for names entered by the user.
  const templates=[
    [/^레이어 (\d+)줄$/, n=>plural(n,'layer')],
    [/^조립 (\d+)줄$/, n=>'Assembly · '+plural(n,'track')],
    [/^「(.+)」 · (\d+)개 효과로 시작합니다\. 현재 작업은 백업됩니다\.$/, (name,n)=>'Start “'+name+'” with '+plural(n,'effect')+'. Your current work will be backed up.'],
    [/^「(.+)」 · (\d+)개 효과의 모양, 시간, 배치를 유지하고 구간을 새 유형에 맞춥니다\.$/, (name,n)=>'“'+name+'” · '+plural(n,'effect')+'. Keep the artwork, timing and placement. Update the triggers for the new type.'],
    [/^(\d+)개 효과는 이 유형의 사건이나 시간과 맞지 않아 보이지 않습니다\.$/, n=>plural(n,'effect')+' will be hidden because the events or timing do not match this type.'],
    [/^표적에 사용 시 (명중|빗나감|중간 취소) 예상 ([\d.]+)초$/, (event,s)=>'Est. '+({명중:'hit',빗나감:'miss','중간 취소':'cancellation'})[event]+' on cast: '+s+' s'],
    [/^묶음 (\d+)개 스킬 제작으로 →$/, n=>'Use '+plural(n,'layer')+' in Create Skill →'],
    [/^pixelfx (Particles|Bits) 네이티브 렌더러를 독립 이미터로 사용합니다\.$/, kind=>'Use the native pixelfx '+kind+' renderer as a standalone emitter.'],
    [/^기존 Studio 프리셋 · Legacy Studio · (.+)$/, description=>'Legacy Studio preset · '+english(description)],
    [/^(.+) · 시작 ([\d.]+)초 · 종료까지 반복 · 주기 ([\d.]+)초$/, (label,start,cycle)=>english(label)+' · Start '+start+' s · Loop to end every '+cycle+' s'],
    [/^새로 그린 조각입니다\. 완성 효과에 함께 나오는 작은 원은 파티클을 새로 만들고 입자 모양을 「(.+)」(?:으로|로) 고르면 만들 수 있습니다\.$/, kind=>'Redrawn fragment. For the small circles in the full effect, create a particle and select '+english(kind)+'.'],
    [/^그림은 「(.+)」[과와] 같고, 기준점과 원래 시작 시점이 다릅니다\.$/, title=>'Same art as '+english(title)+', with a different anchor and start time.'],
    [/^(.+) 완성 효과 「(.+)」에서 쓰는 움직임입니다\.$/,(note,title)=>english(note)+' Used in '+english(title)+'.'],
    [/^(.+) · (\d+)번째 줄$/, (name,n)=>english(name)+' · Track '+n],
    [/^「(.+) · (\d+)번째 줄」 따라가기$/,(name,n)=>'Follow '+english(name)+' · Track '+n],
    [/^(.+) · 일부 레이어가 먼저 끝납니다\. 스킬 제작에서 종료까지 반복을 선택하세요\.$/, prefix=>english(prefix)+' · Some layers end early. Choose Loop until end in Create Skill.'],
    [/^(?:내 VFX (\d+)개 · )?(?:현재 조립 (\d+)개 · )?기본 목록 현재 (\d+)개 \/ 전체 (\d+)개 · (.+) · 카드를 눌러 미리보기$/, (saved,current,n,total,filter)=>[saved&&'My VFX '+saved,current&&'In use '+current,n+' / '+total,english(filter),'Click to preview'].filter(Boolean).join(' · ')],
    [/^으로 (\d+)px을 넘습니다$/, n=>'exceeds '+n+' px'],
    [/^이 ZIP은 레이어끼리 크기를 맞춰야 해서 줄여 담지 않습니다\. 모두 담으려면 레이어의 「(전체 크기|크기)」를 지금의 (.+) 이하로 낮추세요\.$/,(setting,scale)=>'This ZIP preserves relative layer sizes. Reduce '+english(setting)+' to '+scale+' or less to fit every frame.'],
    [/^(.+)에 「(.+)」에 맞는 것이 없습니다\. 다른 이름이나 분류로 찾아보세요\.$/,(area,search)=>'No results for “'+search+'” in '+english(area)+'. Try another name or category.'],
    [/^(.+)입니다\. 파티클을 새로 만들고 입자 모양을 「(.+)」(?:으로|로) 고르면 .+$/, (what,kind)=>english(what)+'. Create a particle and select '+english(kind)+' to adjust count and spread.'],
    [/^고를 수 있는 그림이 (\d+)개 있습니다\..+$/, n=>'Choose one of '+n+' designs to see the changes here.'],
    [/^(.+)에서 「(.+)」[을를] 열까요\? 그곳의 이전 작업을 백업하고 현재 작업은 그대로 유지합니다\.$/,(where,name)=>'Open “'+name+'” in '+english(where)+'? Its previous work will be backed up. This work stays open.'],
    [/^「(.+)」의 레이어 (\d+)개를 추가했어요\.(.*)$/, (name,n,note)=>'Added '+plural(n,'layer')+' from “'+name+'”.'+english(note)],
    [/^「(.+)」(?:을|를) 내 묶음에 저장했습니다\.$/, name=>'Saved “'+name+'” to My bundles.'],
    [/^「(.+)」(?:을|를) 내 재료에 저장했습니다\.$/, name=>'Saved “'+name+'” to My materials.'],
    [/^v(\d+)[을를] v(\d+)(?:으로|로) 복원$/, (a,b)=>'Restore v'+a+' as v'+b],
    [/^v(\d+)(?:으로|로) 저장$/, n=>'Save as v'+n],
    [/^(\d+)개 재료를 추가했어요\.$/, n=>'Added '+plural(n,'material')+'.'],
    [/^(\d+)개 레이어를 붙여 넣었어요\.(.*)$/, (n,note)=>'Pasted '+plural(n,'layer')+'.'+english(note)],
    [/^(\d+)개 레이어 변경 · 실행 취소로 되돌릴 수 있어요\.(.*)$/, (n,note)=>'Changed '+plural(n,'layer')+'. Undo available.'+english(note)],
    [/^(\d+)개 함께 이동 중( · Esc 취소)?$/, (n,esc)=>'Moving '+plural(n,'layer')+(esc?' · Esc to cancel':'')],
    [/^재료 (\d+)장이 모여 한 효과가 됩니다\. 원래 순서와 시간 그대로 레이어 (\d+)개로 들어갑니다\.$/, (n,layers)=>'Add '+plural(n,'material')+' as '+plural(layers,'layer')+' in the original order and timing.'],
    [/^(\d+)번째 줄$/, n=>'Track '+n],
    [/^(\d+)개$/, n=>plural(n,'item')],
    [/^(.+)에서 관측한 ([A-Z0-9_ -]+) 방출값을 추출한 독립 이미터\. 원본 전체 효과\/물리 재현은 아닙니다\.$/, (name,kind)=>'Standalone '+kind+' emitter sampled from '+name+'. It does not reproduce the entire effect or its physics.'],
    [/^레이어 (\d+)개$/, n=>plural(n,'layer')],
    [/^레이어 (\d+)개 · (?:비행 (\d+)장 · )?(?:충돌 (\d+)장 · )?전체 (\d+)장\(([\d.]+)초\)$/,
      (n,flight,hit,frames,t)=>[plural(n,'layer'),flight&&'Flight '+flight+' fr',hit&&'Impact F'+hit,frames+' fr ('+t+' s)'].filter(Boolean).join(' · ')],
    [/^(\d+)개 묶음$/, n=>'Group of '+n],
    [/^(\d+)개 선택$/, n=>n+' selected'],
    [/^(\d+)안 선택 · (.+)$/, (n,action)=>'Choose '+n+' · '+english(action)],
    [/^(\d+)안 전투 테스트$/, n=>'Battle test for option '+n],
    [/^(\d+)안 미리보기$/, n=>'Preview option '+n],
    [/^지금 (\d+)개 \+ 초안 (\d+)개 = 레이어 (\d+)개$/, (a,b,c)=>a+' current + '+b+' draft = '+plural(c,'layer')],
    [/^지금 (\d+)개 \+ 초안 (\d+)개는 16개를 넘어 추가할 수 없습니다$/, (a,b)=>a+' current + '+b+' draft exceeds the 16-layer limit.'],
    [/^초안 (\d+)개만 열고 지금 (\d+)개는 이전 작업으로 보관$/, (a,b)=>'Open '+plural(a,'draft layer')+'. Back up '+plural(b,'current layer')+'.'],
    [/^「(.+)」[을를] (내 VFX|내 스킬)에서 삭제할까요\? (.+)$/, (name,shelf,note)=>'Delete “'+name+'” from '+english(shelf)+'? '+english(note)],
    [/^「(.+)」의 모든 버전 (\d+)개를 삭제할까요\?.+$/, (name,n)=>'Delete all versions of “'+name+'” ('+n+')? Existing VFX and skills keep their copies.'],
    [/^「(.+)」 묶음을 보관함에서 삭제할까요\?$/, name=>'Delete “'+name+'” from your saved bundles?'],
    [/^「(.+)」(?:으로|로) 현재 VFX와 스킬 작업, 보관함, 재료 설정을 교체할까요\?.+$/, name=>'Replace current VFX, skills, libraries and material settings with “'+name+'”? Close other editor tabs first.'],
    [/^내 스킬의 「(.+)」[을를] 현재 작업으로 덮어쓸까요\?.+$/, name=>'Overwrite “'+name+'” in My Skills? To keep both, cancel and rename the current skill.'],
    [/^현재 작업을 백업하고 「(.+)」의 편집용 복사본을 열까요\?.+$/, name=>'Back up this work and open an editable copy of “'+name+'”? You can undo this.'],
    [/^「(.+)」(?:[을를] 편집할까요| 복사본을 열까요)\? 현재 작업 「(.+)」[은는] 이전 작업 복구에 보관됩니다\.$/, (name,old,full)=>(full.includes('복사본을 열까요')?'Open a copy of “':'Edit “')+name+'”? “'+old+'” will be backed up.'],
    [/^현재 스킬 「(.+)」[을를] 백업하고 새 파이어볼로 바꿀까요\?$/, name=>'Back up “'+name+'” and start a new Fireball?'],
    [/^현재 작업을 「(.+)」 예제로 바꿀까요\? 실행 취소로 되돌릴 수 있습니다\.$/, name=>'Replace your work with the “'+english(name)+'” example? You can undo this.']
  ];
  // Composite captions consist of registered fragments, quantities and punctuation.
  // Keep quoted names opaque, and don't guess at the meaning of unknown strings.
  function english(source) {
    if (!source || !ko.test(source)) return source;
    const input = source.trim();
    if (own(input)&&!/^\d+개$/.test(input)) return source.replace(input, () => table[input]);
    for (const [pattern,format] of templates) {
      const match = pattern.exec(input);
      if(match) return source.replace(input,()=>format(...match.slice(1),input));
    }
    const result = [];
    let at = 0;
    while (at < input.length) {
      const tail = input.slice(at);
      const token = /^\d+(?:[.,]\d+)*(?:개|프레임|[종장초층발회배칸])/.test(tail)?undefined:find(tail);
      if(token && !token.endsWith('「')){
        result.push(table[token]??previousArt.get(token));at+=token.length;continue;
      }
      if(tail.startsWith('「')||token?.endsWith('「')){
        const open=token?.length??1,close=tail.indexOf('」',open);
        if(close<0)return source;
        result.push(token?table[token]:'“',tail.slice(open,close));
        at+=close;
        if(!find(input.slice(at))){
          result.push('”');
          at+=/^」(?:으로|[이가은는을를로])?/.exec(input.slice(at))[0].length;
        }
        continue;
      }
      const unit = /^(\d+(?:[.,]\d+)*)(개 레이어|개 효과|번째 줄|프레임|가지|픽셀|[개종장초층발회배칸])/.exec(tail);
      if (unit) {
        const suffix=find(tail.slice(unit[1].length));
        if(suffix&&suffix.length>unit[2].length&&suffix!=='개 효과 ·'){
          result.push(unit[1]+' ');at+=unit[1].length;continue;
        }
        result.push(unit[1]+' '+count[unit[2]][Number(unit[1])===1?0:1]);
        at+=unit[0].length;continue;
      }
      if(result.length&&/^(?:으로|[을를은는이가])(?=\s|$)/.test(tail)){
        at+=tail.startsWith('으로')?2:1;continue;
      }
      if (ko.test(input[at])) return source;
      const plain = /^[A-Za-z]+/.exec(tail)?.[0] ?? input[at];
      result.push(plain);at+=plain.length;
    }
    return source.replace(input, () => result.join('').replace(/([a-zA-Z])(\d+(?:\.\d+)? (?:s|fr)\b)/g,'$1 $2'));
  }
  const text = value => lang==='en' ? english(value) : value;
  const attrs = ['title','aria-label','aria-description','aria-valuetext','placeholder','alt','label'];
  const literal = [
    'script','style','textarea','code','[contenteditable]','[data-literal]','.user-label','.group-label',
    '#recent strong','#shelf-title','#shelf-list [data-key]','#preset-info','#trust-source','#source-code',
    '.model-output #ai-name','.model-output #ai-summary','.model-output .ai-role b',
    '.composition-card-main strong','.layer-label span','#selected-layer-name','#animation-layer-label',
    '.ws-advanced #effect-name','.ws-skeleton #project-name','.layer-group strong','span.layer-group',
    '#mcp-code','#project-name:not(input)','#preset-item option','#saved-skills option',
    '#saved-material-list button','#saved-bundle-list button','small.layer-group',
    '#bone option','#socket option','#source-list strong','#source-inspect option','#scenario-select option'
  ].join(',');
  const captions = 'title,h1,h2,h3,h4,h5,h6,li,ul,td,th,dt,dd,summary,legend,button,label,a,span,div,strong,b,i,em,small,p,option,optgroup,output,time,footer,section,aside,header,figcaption,pre,mark,sup,sub,s,label,nav,main,article';
  // The header, editor, owned dialogs and transient panels are the only translation roots.
  // Files, embedded tools and arbitrary siblings in the page are outside this boundary.
  const roots='header,main,.studio-bar,#app,dialog,#notice,#toast,#mcp-panel,#file-drop-hint,.carried-material,.graph-tag';
  const originals = new WeakMap();
  function bind(node,attr,raw) {
    const previous = originals.get(node)?.get(attr);
    const value = previous?.translated===raw ? previous.value : raw;
    const data = (attr?node:node.parentElement).dataset;
    const alternate = !attr ? data.uiEn : attr==='aria-label' ? data.uiAria : undefined;
    // Only cache a live English substitution. Restoring Korean or receiving new
    // application text (including an ASCII value) invalidates that substitution.
    if (previous && (lang==='ko'||previous.translated!==raw)) originals.get(node).delete(attr);
    else if (previous && previous.alternate===alternate) return;
    if (!ko.test(value)&&!alternate) return;
    const {userSuffix:suffix,userPrefix:prefix}=data;
    let translated;
    if (lang==='ko') translated=value;
    else if (alternate) translated=alternate;
    else if (suffix && value.endsWith(suffix)) translated=text(value.slice(0,-suffix.length))+suffix;
    else if (prefix && value.startsWith(prefix)) translated=prefix+text(value.slice(prefix.length));
    else translated=text(value);
    if (translated===raw) return;
    if (lang==='en') {
      if (!originals.has(node)) originals.set(node,new Map());
      originals.get(node).set(attr,{value,translated,alternate});
    }
    if (attr) node.setAttribute(attr,translated);
    else {
      const parent = node.parentElement;
      // An option with no explicit value inherits its label, including Korean style keys.
      if (parent.localName==='option'&&!parent.hasAttribute('value')) parent.value=parent.value;
      node.data=translated;
    }
  }
  function caption(node) {
    const el=node.parentElement;
    if (!el || (!ko.test(node.data)&&!originals.has(node)&&!el.dataset.uiEn) || !el.matches(captions)) return;
    if (el.matches(literal) || el.closest('script,style,textarea,[contenteditable],[data-literal],code')) return;
    bind(node,'',node.data);
  }
  function route(value) {
    if (!explicit && lang==='ko') return value;
    const url = new URL(value, location.href);
    url.searchParams.set('lang',lang);
    return url.href;
  }
  function link(a) {
    if (!a.hasAttribute('href') || a.hasAttribute('download')) return;
    const path = a.getAttribute('href');
    if (!/^(?:\.\.\/|\.\/|http:\/\/127\.0\.0\.1:4181\/)?(?:pages\/)?(?:index|easy|advanced|combat|components|guided|materials|particles|recipe|shelf|skeleton|skills)\.html(?:[?#]|$)/.test(path)) return;
    const url = new URL(route(path),location.href);
    if (a.href!==url.href) a.setAttribute('href',path.split(/[?#]/)[0]+url.search+url.hash);
  }
  function visit(node) {
    if (node.nodeType===3) { caption(node);return; }
    if (node.nodeType!==1 || node.matches('script,style,[data-literal],code,[contenteditable]')) return;
    if (node.localName==='a') link(node);
    for (const attr of attrs) if(node.hasAttribute(attr)) bind(node,attr,node.getAttribute(attr));
    if(!node.matches('textarea,svg,canvas'))for (const child of node.childNodes) visit(child);
  }
  const watch={subtree:true,childList:true,characterData:true,attributeFilter:[...attrs,'href']};
  function register(node) {
    if(node.nodeType!==1 || !node.matches(roots))return;
    visit(node);
    if(lang==='en'||explicit)observer.observe(node,watch);
  }
  const observer = new MutationObserver(changes => {
    for (const {target,type,addedNodes,attributeName} of changes) {
      if (!target.isConnected || target.nodeType===1 && target.closest('[data-literal],[contenteditable],code,script,style')) continue;
      if(target===document.body){
        for(const node of addedNodes)if(node.isConnected)register(node);
        continue;
      }
      if (type==='childList') {
        for(const node of addedNodes) if(node.isConnected) visit(node);
      } else if(type==='characterData') caption(target);
      else if(attributeName==='href') { if(target.localName==='a') link(target); }
      else if(target.hasAttribute(attributeName)) bind(target,attributeName,target.getAttribute(attributeName));
    }
  });
  let picker;
  function refresh() {
    observer.disconnect();
    document.documentElement.lang=lang;
    for (const button of picker.children) button.setAttribute('aria-pressed',String(button.lang===lang));
    picker.setAttribute('aria-label',text('언어'));
    const guide=document.querySelector('#studio-tools a[href*="QUICK-START-"]:not([href*="#"])');
    if(guide)guide.href='docs/QUICK-START-'+lang.toUpperCase()+'.html';
    const title=document.querySelector('title');
    if(title)visit(title);
    for(const node of document.body.children)register(node);
    if (lang==='en'||explicit){
      if(title)observer.observe(title,watch);
      observer.observe(document.body,{childList:true});
    }
  }
  function select(next) {
    lang=next;explicit=true;
    try {localStorage.setItem(key,lang);} catch { /* retain in the link */ }
    try {history.replaceState(history.state,'',route(location.href));} catch { /* file URLs */ }
    refresh();
  }
  function mount(nav) {
    picker=document.createElement('div');
    picker.className='studio-language';
    picker.setAttribute('role','group');
    for (const [id,label] of [['ko','한국어'],['en','English']]) {
      const b=document.createElement('button');
      b.type='button';b.lang=id;b.textContent=label;b.dataset.literal='';
      b.setAttribute('aria-pressed',String(lang===id));
      b.addEventListener('click',()=>select(id));
      picker.append(b);
    }
    nav.append(picker);
    document.addEventListener('DOMContentLoaded',refresh,{once:true});
  }
  document.documentElement.lang=lang;
  const source = el => originals.get(el.firstChild)?.get('')?.value ?? el.textContent;
  globalThis.studioLocale = Object.freeze({mount,english,text,route,source});
})();
