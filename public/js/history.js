/* ---------- History ---------- */
function stripMsg(m) {
  const o = { id: m.id, role: m.role, content: m.content, timestamp: m.timestamp };
  if (m.liked) o.liked = m.liked;
  if (m.sources) o.sources = m.sources;
  if (m.mode) o.mode = m.mode;
  if (m.files && m.files.length) o.files = m.files.map(f => ({ id: f.id, name: f.name, mime: f.mime, size: f.size, kind: f.kind, text: f.kind === 'text' ? (f.text || '').slice(0, 30000) : undefined }));
  return o;
}
function persist() {
  let ok = LS.setJSON('wromgpt-history', S.chats), guard = 0;
  while (!ok && S.chats.length > 1 && guard++ < 60) {
    let idx = -1;
    for (let i = S.chats.length - 1; i >= 0; i--) { if (!S.chats[i].pinned) { idx = i; break; } }
    if (idx < 0) idx = S.chats.length - 1;
    S.chats.splice(idx, 1);
    ok = LS.setJSON('wromgpt-history', S.chats);
  }
}
function saveCurrent() {
  if (!S.saveHist) return;
  const msgs = S.messages.filter(m => m.role === 'user' || (m.role === 'model' && m.content));
  if (!msgs.length) return;
  let c = S.chats.find(x => x.id === S.id);
  if (!c) {
    const first = msgs.find(m => m.role === 'user');
    const base = ((first && (first.content || (first.files && first.files[0] && first.files[0].name))) || 'Chat').replace(/\s+/g, ' ').trim();
    c = { id: S.id, title: base.slice(0, 36), timestamp: new Date().toISOString(), pinned: false, archived: false, messages: [] };
    S.chats.unshift(c);
  }
  c.messages = msgs.map(stripMsg);
  c.timestamp = msgs[msgs.length - 1].timestamp;
  S.chats.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  while (S.chats.length > 50) {
    let idx = -1;
    for (let i = S.chats.length - 1; i >= 0; i--) { if (!S.chats[i].pinned) { idx = i; break; } }
    if (idx < 0) idx = S.chats.length - 1;
    S.chats.splice(idx, 1);
  }
  persist(); renderHistory();
}
function groupChats(list) {
  const now = new Date(); const day = 864e5;
  const st = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const g = { pinned: [], today: [], yesterday: [], w: [], m: [], older: {} };
  list.forEach(c => {
    if (c.pinned) { g.pinned.push(c); return; }
    const ts = new Date(c.timestamp).getTime();
    if (ts >= st) g.today.push(c);
    else if (ts >= st - day) g.yesterday.push(c);
    else if (ts >= st - 7 * day) g.w.push(c);
    else if (ts >= st - 30 * day) g.m.push(c);
    else {
      let k = '';
      try { k = new Date(ts).toLocaleDateString(S.lang, { month: 'long', year: 'numeric' }); } catch (e) { k = new Date(ts).getFullYear() + ''; }
      (g.older[k] = g.older[k] || []).push(c);
    }
  });
  return g;
}
function itemHTML(c) {
  const ti = (c.title || '').length > 36 ? c.title.slice(0, 36) + '…' : (c.title || '');
  return '<div class="hi-wrap" data-id="' + c.id + '"><div class="hi-actions"><button class="hia pin" data-a="pin" aria-label="Pin">' + ic('pin', 20) + '</button><button class="hia del" data-a="del" aria-label="Delete">' + ic('trash', 20) + '</button></div>' +
    '<div class="hi' + (c.id === S.id ? ' active' : '') + '"><span class="hi-t">' + esc(ti) + '</span><button class="hi-more" data-a="more" aria-label="More">' + ic('more', 20) + '</button></div></div>';
}
function renderHistory() {
  const box = qs('#histList'); if (!box) return;
  const q = (qs('#sbSearch').value || '').trim().toLowerCase();
  let list = S.chats.filter(c => !c.archived);
  if (q) list = list.filter(c => (c.title || '').toLowerCase().indexOf(q) >= 0 || ((c.messages && c.messages[0] && c.messages[0].content) || '').toLowerCase().indexOf(q) >= 0);
  if (!list.length) { box.innerHTML = '<div class="empty" data-i18n="noChats">' + esc(t('noChats')) + '</div>'; return; }
  list = list.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const g = groupChats(list); let html = '';
  const sec = (label, key, arr, icon) => {
    if (!arr.length) return;
    html += '<div class="grp">' + (icon ? ic(icon, 12) : '') + (key ? '<span data-i18n="' + key + '">' + esc(label) + '</span>' : '<span>' + esc(label) + '</span>') + '</div>' + arr.map(itemHTML).join('');
  };
  sec(t('pinned'), 'pinned', g.pinned, 'pin');
  sec(t('today'), 'today', g.today);
  sec(t('yesterday'), 'yesterday', g.yesterday);
  sec(t('prev7Days'), 'prev7Days', g.w);
  sec(t('prev30Days'), 'prev30Days', g.m);
  Object.keys(g.older).forEach(k => sec(k, null, g.older[k]));
  box.innerHTML = html;
}
qs('#sbSearch').addEventListener('input', renderHistory);

function togglePin(id) {
  const c = S.chats.find(x => x.id === id); if (!c) return;
  c.pinned = !c.pinned; persist(); renderHistory();
}
function renameChat(id) {
  const c = S.chats.find(x => x.id === id); if (!c) return;
  openModal({ title: t('rename'), input: true, value: c.title, onOk: (v) => { c.title = v.slice(0, 36); persist(); renderHistory(); } });
}
function archiveChat(id, flag) {
  const c = S.chats.find(x => x.id === id); if (!c) return;
  c.archived = flag; persist(); renderHistory(); renderArchived();
  if (flag && S.id === id) newChat(true);
}
function resetCurrent() {
  ttsStop(); if (S.streaming) abortGen();
  S.chatToken++; S.streaming = false; S.id = uid(); S.messages = []; S.files = []; S.mode = null;
  renderFiles(); renderAll(); updateInputState();
}
function deleteChat(id) {
  const idx = S.chats.findIndex(x => x.id === id); if (idx < 0) return;
  const chat = S.chats[idx];
  const el = qs('.hi-wrap[data-id="' + id + '"]');
  const doRemove = () => {
    const i2 = S.chats.findIndex(x => x.id === id); if (i2 < 0) return;
    S.chats.splice(i2, 1); persist();
    if (S.id === id) resetCurrent();
    renderHistory(); renderArchived();
    toast(t('chatDeleted'), { dur: 4000, undo: () => { S.chats.splice(Math.min(idx, S.chats.length), 0, chat); persist(); renderHistory(); renderArchived(); } });
  };
  if (el) { el.classList.add('removing'); setTimeout(doRemove, 260); } else doRemove();
}
function prepSwitch() {
  if (S.streaming) abortGen();
  saveCurrent(); ttsStop(); S.chatToken++; S.streaming = false; S.files = []; renderFiles();
}
function newChat(force) {
  if (!force && !S.messages.length) { closeSidebar(); return; }
  prepSwitch();
  S.id = uid(); S.messages = []; S.mode = null; S.unread = 0; updateUnread();
  renderAll(); updateInputState(); closeSidebar();
}
function openChat(id) {
  const c = S.chats.find(x => x.id === id); if (!c) return;
  if (c.id !== S.id) {
    prepSwitch();
    S.id = c.id; S.messages = c.messages.map(m => Object.assign({}, m)); S.mode = null;
    renderAll(); updateInputState();
  }
  closeSidebar();
}
function renderAll() {
  messagesEl.innerHTML = '';
  S.messages.forEach(m => {
    if (m.role === 'user') messagesEl.appendChild(userMsgEl(m));
    else if (m.role === 'model') { const el = aiMsgEl(m); messagesEl.appendChild(el); updateAI(el, m, false); finishAI(el, m); }
  });
  afterMessagesChange(); refreshRegen(); updateChips(); renderHistory(); refreshSpeakUI();
  requestAnimationFrame(() => scrollBottom());
}

/* Context menu */
const ctxEl = qs('#ctx');
function closeCtx() { ctxEl.classList.add('hidden'); }
function openCtx(id, anchor) {
  const c = S.chats.find(x => x.id === id); if (!c) return;
  const items = [
    { icon: 'pin', key: c.pinned ? 'unpin' : 'pin', fn: () => togglePin(id) },
    { icon: 'pencil', key: 'rename', fn: () => renameChat(id) },
    { icon: 'archive', key: 'archive', fn: () => archiveChat(id, true) },
    { icon: 'trash', key: 'delete_chat', fn: () => deleteChat(id), danger: true }
  ];
  ctxEl.innerHTML = items.map((it, i) => '<button data-i="' + i + '" class="' + (it.danger ? 'danger' : '') + '">' + ic(it.icon, 20) + '<span data-i18n="' + it.key + '">' + esc(t(it.key)) + '</span></button>').join('');
  ctxEl.querySelectorAll('button').forEach(b => b.onclick = () => { closeCtx(); items[+b.dataset.i].fn(); });
  ctxEl.classList.remove('hidden');
  const r = anchor.getBoundingClientRect(); const w = 200, h = 4 * 44 + 12;
  let top = r.bottom + 4; if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
  let left = document.documentElement.dir === 'rtl' ? r.left : r.right - w;
  left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
  ctxEl.style.top = top + 'px'; ctxEl.style.left = left + 'px'; ctxEl.style.width = w + 'px';
}
let lastGesture = 0;
document.addEventListener('click', (e) => { if (Date.now() - lastGesture < 400) return; if (!e.target.closest('#ctx') && !e.target.closest('.hi-more')) closeCtx(); }, true);

/* List interactions: click, swipe, long-press */
const histList = qs('#histList');
const dirF = () => document.documentElement.dir === 'rtl' ? -1 : 1;
let sw = null;
histList.addEventListener('contextmenu', (e) => e.preventDefault());
histList.addEventListener('click', (e) => {
  if (Date.now() - lastGesture < 400) return;
  const w = e.target.closest('.hi-wrap'); if (!w) return;
  const id = w.dataset.id; const act = e.target.closest('[data-a]');
  if (act) {
    const a = act.dataset.a;
    if (a === 'more') openCtx(id, act); else if (a === 'pin') { w.classList.remove('swiped'); togglePin(id); } else if (a === 'del') deleteChat(id);
    return;
  }
  if (w.classList.contains('swiped')) { w.classList.remove('swiped'); return; }
  openChat(id);
});
histList.addEventListener('touchstart', (e) => {
  const w = e.target.closest('.hi-wrap');
  if (!w || e.target.closest('.hia')) { sw = null; return; }
  const p = e.touches[0];
  qsa('.hi-wrap.swiped').forEach(o => { if (o !== w) o.classList.remove('swiped'); });
  sw = { w: w, x: p.clientX, y: p.clientY, lock: null, open: w.classList.contains('swiped'), moved: false, x2: 0, lp: null };
  const mine = sw;
  sw.lp = setTimeout(() => { if (sw === mine && !mine.moved) { lastGesture = Date.now(); openCtx(w.dataset.id, w.querySelector('.hi')); } }, 520);
}, { passive: true });
histList.addEventListener('touchmove', (e) => {
  if (!sw) return;
  const p = e.touches[0]; const dx = (p.clientX - sw.x) * dirF(), dy = p.clientY - sw.y;
  if (sw.lock === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) { sw.lock = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'; clearTimeout(sw.lp); }
  if (sw.lock === 'h') {
    sw.moved = true;
    const base = sw.open ? -96 : 0; const x = Math.max(-96, Math.min(0, base + dx));
    const hi = sw.w.querySelector('.hi'); hi.style.transition = 'none'; hi.style.transform = 'translateX(' + (x * dirF()) + 'px)'; sw.x2 = x;
  }
}, { passive: true });
function endSwipe() {
  if (!sw) return;
  clearTimeout(sw.lp);
  const hi = sw.w.querySelector('.hi');
  if (sw.moved) { lastGesture = Date.now(); hi.style.transition = ''; hi.style.transform = ''; sw.w.classList.toggle('swiped', sw.x2 < -48); }
  sw = null;
}
histList.addEventListener('touchend', endSwipe);
histList.addEventListener('touchcancel', endSwipe);

/* ---------- Sidebar ---------- */
const sidebar = qs('#sidebar'), backdrop = qs('#backdrop');
function openSidebar() { sidebar.classList.add('open'); backdrop.classList.add('open'); document.body.classList.add('lock'); renderHistory(); }
function closeSidebar() { sidebar.classList.remove('open'); backdrop.classList.remove('open'); document.body.classList.remove('lock'); closeCtx(); qsa('.hi-wrap.swiped').forEach(o => o.classList.remove('swiped')); }
qs('#btnMenu').addEventListener('click', openSidebar);
backdrop.addEventListener('click', closeSidebar);
qs('#btnNew').addEventListener('click', () => newChat());
qs('#sbNew').addEventListener('click', () => newChat());
let sbX = 0, sbY = 0;
sidebar.addEventListener('touchstart', (e) => { const p = e.touches[0]; sbX = p.clientX; sbY = p.clientY; }, { passive: true });
sidebar.addEventListener('touchend', (e) => {
  const p = e.changedTouches[0]; const dx = (p.clientX - sbX) * dirF(), dy = p.clientY - sbY;
  if (dx < -60 && Math.abs(dy) < 50 && !e.target.closest('.hi-wrap')) closeSidebar();
});
let eX = 0, eY = 0, eEdge = false;
document.addEventListener('touchstart', (e) => { const p = e.touches[0]; eX = p.clientX; eY = p.clientY; eEdge = (document.documentElement.dir === 'rtl' ? window.innerWidth - p.clientX : p.clientX) < 22; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!eEdge || sidebar.classList.contains('open')) return;
  const p = e.changedTouches[0]; const dx = (p.clientX - eX) * dirF();
  if (dx > 70 && Math.abs(p.clientY - eY) < 60) openSidebar();
});
function updateUserUI() {
  const letter = (S.name || 'W').charAt(0).toUpperCase();
  qs('#sbAvatar').textContent = letter; qs('#sbName').textContent = S.name || 'WromGPT';
}
qs('#sbGear').addEventListener('click', () => { renderSettings(); openOv('settings'); });
qs('#sbAvatar').addEventListener('click', () => editName());
qs('#sbName').addEventListener('click', () => editName());

