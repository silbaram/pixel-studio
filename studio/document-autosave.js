// Keep the existing primary document key. Divergent edits get their own durable
// key and URL, so refreshing either tab restores the document it was editing.
export function createDocumentAutosave(key, status, copies) {
  const prefix = key + '.copy.';
  const pendingKey = key + '.pending';
  const journalPrefix = pendingKey + '.';
  const url = window.location ? new URL(window.location.href) : null;
  const requested = url?.searchParams.get('draft');
  const validId = id => typeof id === 'string' && /^(?:[a-f\d]{32}|[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})$/i.test(id);
  let slot = validId(requested) ? prefix + requested : key;
  let base = null, pending = null, saving = false;
  let lastJournal = null;
  let recovery = [], restoreView = null;
  const message = text => { status.textContent = text; };

  function address(id) {
    const target = new URL(window.location.href);
    if (id === key) target.searchParams.delete('draft');
    else target.searchParams.set('draft', id.slice(prefix.length));
    return target;
  }

  function storageKeys(start) {
    const ids = [];
    for (let i = 0; i < localStorage.length; i++) {
      const id = localStorage.key(i);
      if (id?.startsWith(start)) ids.push(id);
    }
    return ids.sort();
  }

  function listCopies() {
    const ids = storageKeys(prefix);
    copies.hidden = ids.length === 0;
    if (copies.hidden) return;
    const options = [new Option('기본 작업', key)];
    for (const id of ids) {
      let name;
      try { name = JSON.parse(localStorage.getItem(id))?.name; } catch { /* Damaged copy remains available. */ }
      options.push(new Option((name || '작업') + ' · 사본 ' + id.slice(-6), id));
    }
    copies.replaceChildren(...options);
    copies.value = slot;
  }

  function inheritedSlot(entry) {
    // If an ancestor forked, later edits follow that copy even after its
    // journal has been committed and removed by another tab.
    const fork = entry.ancestors.findLast(id => localStorage.getItem(prefix + id) !== null);
    return fork ? prefix + fork : entry.slot;
  }

  function readRecovery() {
    const entries = [];
    for (const journal of storageKeys(journalPrefix)) {
      let entry;
      try { entry = JSON.parse(localStorage.getItem(journal)); } catch { continue; }
      const id = journal.slice(journalPrefix.length);
      if (!validId(id) || typeof entry?.text !== 'string' || !(entry.base === null || typeof entry.base === 'string')) continue;
      if (entry.slot !== key && !(typeof entry.slot === 'string' && entry.slot.startsWith(prefix) && validId(entry.slot.slice(prefix.length)))) continue;
      if (entry.ancestors !== undefined && !(Array.isArray(entry.ancestors) && entry.ancestors.every(validId))) continue;
      entries.push({...entry, id, journaled:true});
    }
    // Older journals only recorded before/after text. Follow unambiguous
    // predecessors back to the durable document, keeping independent edits.
    for (const entry of entries) {
      if (entry.ancestors) continue;
      const durable = localStorage.getItem(entry.slot);
      const ancestors = [];
      let before = entry.base;
      while (before !== durable) {
        const matches = entries.filter(other => other.slot === entry.slot && other.text === before && other !== entry);
        if (matches.length !== 1 || ancestors.includes(matches[0].id)) break;
        const previous = matches[0];
        ancestors.unshift(previous.id);
        before = previous.base;
      }
      entry.ancestors = ancestors;
    }
    return entries.sort((a, b) => a.ancestors.length - b.ancestors.length);
  }

  // Called under the editor lock. A reopened tab may already have committed
  // this immutable journal entry. Its ID also identifies its conflict copy.
  function commit(entry) {
    const copy = prefix + entry.id;
    const journal = journalPrefix + entry.id;
    if (localStorage.getItem(copy) !== null) {
      if (entry.journaled) localStorage.removeItem(journal);
      return copy;
    }
    const origin = inheritedSlot(entry);
    if (entry.journaled && localStorage.getItem(journal) === null) return origin;
    const current = localStorage.getItem(origin);
    const target = current === entry.base || current === entry.text ? origin : copy;
    if (localStorage.getItem(target) !== entry.text) localStorage.setItem(target, entry.text);
    if (entry.journaled) localStorage.removeItem(journal);
    return target;
  }

  function selectSlot(target) {
    if (slot !== target) {
      slot = target;
      window.history.replaceState(window.history.state, '', address(slot));
    }
  }

  function flush() {
    let restoredSlot = slot;
    for (const entry of recovery) {
      const target = commit(entry);
      if (entry.id === pending?.id) restoredSlot = target;
    }
    recovery = [];
    if (restoreView) {
      selectSlot(restoredSlot);
      const current = localStorage.getItem(slot);
      if (current !== null && current !== (pending?.text ?? base)) restoreView(current);
      base = current;
      restoreView = null;
    } else if (pending) {
      selectSlot(commit(pending));
      base = pending.text;
    }
    if (lastJournal) localStorage.removeItem(lastJournal);
    lastJournal = null;
    pending = null;
    try { window.sessionStorage?.removeItem(pendingKey); } catch { /* The durable write succeeded. */ }
    listCopies();
    message(slot === key ? '브라우저에 저장됨' : '다른 탭의 작업과 별도 사본으로 저장됨');
  }

  function schedule() {
    const failed = () => message('자동 저장 실패 · 현재 작업을 파일로 저장하세요.');
    if (!window.navigator?.locks) {
      try { flush(); } catch { failed(); }
      return;
    }
    message(pending && !pending.journaled ? '복구본 저장 실패 · 탭을 닫기 전에 작업을 파일로 저장하세요.' : '저장 중…');
    if (saving) return;
    saving = true;
    return window.navigator.locks.request(key, () => {
      try { flush(); } finally { saving = false; }
    }).catch(() => { saving = false; failed(); });
  }

  function save(text) {
    restoreView = null;
    let ancestors = pending?.ancestors ?? [];
    if (pending?.journaled && localStorage.getItem(journalPrefix + pending.id) === null) {
      // Another tab recovered our previous edit before this change.
      selectSlot(commit(pending));
      base = pending.text;
      ancestors = [];
    } else if (pending?.journaled && !lastJournal) {
      // An edit to a recovered snapshot continues that particular revision.
      base = pending.text;
      ancestors = [...ancestors, pending.id];
    }
    const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const entry = {slot, base, text, ancestors, id};
    pending = entry;
    if (window.navigator?.locks) {
      const journal = journalPrefix + entry.id;
      try {
        localStorage.setItem(journal, JSON.stringify(entry));
        entry.journaled = true;
        if (lastJournal) localStorage.removeItem(lastJournal);
        lastJournal = journal;
      } catch { /* Keep the last durable revision and try the normal save. */ }
      try {
        window.sessionStorage?.setItem(pendingKey, JSON.stringify(entry.journaled ? {slot, id, ancestors} : entry));
      } catch { /* The journal can also be found by a fresh tab. */ }
    }
    return schedule();
  }

  copies.onfocus = listCopies;
  copies.onchange = () => {
    const next = copies.value;
    copies.value = slot;
    if (pending !== null) { message('저장 상태를 확인한 뒤 작업을 전환하세요.'); return; }
    window.location.assign(address(next));
  };
  window.addEventListener('storage', event => {
    if (event.key === null || (event.key?.startsWith(prefix) && (event.oldValue === null || event.newValue === null))) listCopies();
    if ((event.key === slot || event.key === null) && localStorage.getItem(slot) !== base)
      message('다른 탭에서 작업이 바뀌었습니다. 여기서 수정하면 별도 사본에 저장됩니다.');
  });
  return {
    save,
    get hasUnsavedChanges() { return pending !== null; },
    // If the user declined the saved code, their next edit starts a new draft.
    preserveOriginal() {
      base = pending = restoreView = null;
      // Leave a recovered revision in the journal for the existing workspace.
      lastJournal = null;
    },
    restore(load) {
      listCopies();
      recovery = readRecovery();
      let unfinished;
      try { unfinished = JSON.parse(window.sessionStorage?.getItem(pendingKey) ?? 'null'); } catch { /* Use the durable document. */ }
      if (unfinished?.slot === slot) {
        const ancestors = Array.isArray(unfinished.ancestors) ? unfinished.ancestors.filter(validId) : [];
        if (validId(unfinished.id)) selectSlot(inheritedSlot({slot, ancestors:[...ancestors, unfinished.id]}));
        // Old sessions and saves that exceeded the local quota contain full text.
        if (typeof unfinished.text === 'string') {
          load(unfinished.text);
          base = unfinished.base;
          pending = {...unfinished, ancestors, journaled:false};
          return save(unfinished.text);
        }
      }
      const text = localStorage.getItem(slot);
      const own = recovery.find(entry => entry.id === unfinished?.id && inheritedSlot(entry) === slot);
      pending = own ?? recovery.find(entry => entry.base === text && inheritedSlot(entry) === slot) ?? null;
      if (pending) {
        for (const entry of recovery) {
          if (entry.ancestors.at(-1) === pending.id) pending = entry;
        }
        load(pending.text);
        base = pending.base;
      } else if (text !== null) {
        load(text);
        base = text;
        message(slot === key ? '저장된 작업을 복원함' : '저장된 사본을 복원함');
      }
      if (recovery.length) {
        restoreView = load;
        return schedule();
      }
    }
  };
}
