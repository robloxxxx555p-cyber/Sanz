/* ---------- Generate / send ---------- */
function afterMessagesChange() {
  const has = S.messages.some(m => (m.role === 'user') || (m.role === 'model' && m.content));
  qs('#welcome').classList.toggle('hidden', has);
  qs('#btnDl').classList.toggle('hidden', !has);
}
function updateUnread() {
  const u = qs('#unread');
  u.textContent = S.unread > 9 ? '9+' : String(S.unread);
  u.classList.toggle('hidden', S.unread <= 0);
}
function abortGen() { if (S.ctrl) { try { S.ctrl.abort(); } catch (e) {} } }
async function generate() {
  const token = S.chatToken;
  S.streaming = true; updateInputState();
  const ctrl = new AbortController(); S.ctrl = ctrl;
  const lastUser = S.messages.slice().reverse().find(m => m.role === 'user');
  const mode = S.mode;
  const msg = { id: uid(), role: 'model', content: '', timestamp: new Date().toISOString(), mode: mode };
  S.messages.push(msg);
  const el = aiMsgEl(msg);
  messagesEl.appendChild(el);
  updateAI(el, msg, true); refreshRegen(); scrollBottom();
  let pending = false;
  const upd = () => {
    if (pending) return; pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (token !== S.chatToken || !S.streaming) return;
      const st = nearBottom(); updateAI(el, msg, true); if (st) scrollBottom();
    });
  };
  let errKey = null;
  try {
    const q = lastUser ? (lastUser.content || '') : '';
    if (isIdentityQuery(q)) await typeOut(identityText(), msg, upd, ctrl.signal);
    else if (isDemo()) await demoRun(q, msg, upd, ctrl.signal, mode);
    else await apiRun(msg, upd, ctrl.signal, mode);
  } catch (e) {
    if (!(e && e.name === 'AbortError') && !ctrl.signal.aborted) errKey = errorKeyFor(e);
  }
  S.streaming = false; S.ctrl = null;
  if (token !== S.chatToken) { updateInputState(); return; }
  const empty = !splitThink(msg.content).ans && !splitThink(msg.content).th;
  if (empty) {
    S.messages = S.messages.filter(m => m !== msg); el.remove();
    if (errKey) showError(errKey);
    afterMessagesChange(); updateInputState(); refreshRegen(); saveCurrent();
    return;
  }
  const st = nearBottom();
  updateAI(el, msg, false); finishAI(el, msg); refreshRegen(); updateInputState();
  if (errKey) showError(errKey);
  if (st) scrollBottom(); else { S.unread++; updateUnread(); }
  saveCurrent();
  if (S.autoRead && !errKey) ttsStart(msg.content, msg.id);
}
async function send() {
  if (S.streaming) { abortGen(); return; }
  const text = ta.value.trim();
  if (!text && !S.files.length) return;
  if (rec.on) stopRec();
  ttsStop();
  qsa('.err-msg').forEach(e => e.remove());
  const msg = { id: uid(), role: 'user', content: text, timestamp: new Date().toISOString(), files: S.files.slice() };
  S.files = []; renderFiles();
  S.messages.push(msg);
  ta.value = ''; autoResize(); updateInputState();
  afterMessagesChange();
  messagesEl.appendChild(userMsgEl(msg));
  scrollBottom();
  saveCurrent();
  await generate();
}
async function regenerate() {
  if (S.streaming) return;
  const last = S.messages[S.messages.length - 1];
  if (!last || last.role !== 'model') return;
  ttsStop();
  S.messages.pop();
  const els = qsa('.msg.ai', messagesEl); const le = els[els.length - 1]; if (le) le.remove();
  qsa('.err-msg').forEach(e => e.remove());
  await generate();
}

/* ---------- Input ---------- */
function autoResize() {
  ta.style.height = 'auto';
  ta.style.height = Math.min(ta.scrollHeight, 136) + 'px';
}
function updateInputState() {
  const has = ta.value.trim().length > 0 || S.files.length > 0;
  const send = qs('#btnSend'), mic = qs('#btnMic');
  if (S.streaming) {
    send.classList.remove('hidden'); send.classList.add('on'); mic.classList.add('hidden');
    if (send.dataset.mode !== 'stop') { send.innerHTML = ic('stop', 14); send.dataset.mode = 'stop'; }
    return;
  }
  if (send.dataset.mode !== 'send') { send.innerHTML = ic('arrow-up', 18); send.dataset.mode = 'send'; }
  send.classList.toggle('hidden', !has);
  send.classList.toggle('on', has);
  mic.classList.toggle('hidden', has && !rec.on);
}
function updateChips() {
  qsa('.chip').forEach(c => c.classList.toggle('active', S.mode === c.dataset.mode));
}
qsa('.chip').forEach(c => c.addEventListener('click', () => { S.mode = S.mode === c.dataset.mode ? null : c.dataset.mode; updateChips(); }));
ta.addEventListener('input', () => { autoResize(); updateInputState(); });
ta.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia('(pointer:fine)').matches) { e.preventDefault(); send(); }
});
qs('#btnSend').addEventListener('click', send);
qsa('.card').forEach(c => c.addEventListener('click', () => {
  ta.value = t(c.dataset.k) + ': '; autoResize(); updateInputState(); ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
}));

/* ---------- Files ---------- */
qs('#btnAttach').addEventListener('click', () => qs('#fileInput').click());
qs('#fileInput').addEventListener('change', (e) => { addFiles(Array.from(e.target.files || [])); e.target.value = ''; });
function guessMime(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  const map = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', wav: 'audio/wav', mp4: 'video/mp4', zip: 'application/zip', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
  return map[ext] || 'application/octet-stream';
}
function readFile(f) {
  return new Promise((res, rej) => {
    const mime = f.type || guessMime(f.name);
    const isImg = mime.indexOf('image/') === 0;
    const isText = !isImg && (mime.indexOf('text/') === 0 || mime === 'application/json' || /\.(txt|md|json|csv|js|ts|jsx|tsx|py|java|c|cpp|h|cs|go|rs|rb|php|html|css|xml|yml|yaml|sql|sh|log|ini|toml)$/i.test(f.name));
    const fr = new FileReader(); fr.onerror = rej;
    if (isText) {
      fr.onload = () => res({ id: uid(), name: f.name, mime: 'text/plain', size: f.size, kind: 'text', text: String(fr.result) });
      fr.readAsText(f);
    } else {
      fr.onload = () => {
        const url = String(fr.result);
        res({ id: uid(), name: f.name, mime: mime, size: f.size, kind: isImg ? 'image' : 'bin', url: isImg ? url : null, data: url.split(',')[1] || '' });
      };
      fr.readAsDataURL(f);
    }
  });
}
async function addFiles(list) {
  for (const f of list) {
    if (f.size > 3 * 1024 * 1024) { toast(t('fileTooBig'), { type: 'error' }); continue; }
    try {
      const x = await readFile(f);
      if (x.kind === 'bin') { toast('Hanya gambar dan file teks / images and text only', { type: 'error' }); continue; }
      S.files.push(x);
    } catch (e) {}
  }
  renderFiles(); updateInputState();
}
function renderFiles() {
  const box = qs('#files'); box.innerHTML = '';
  S.files.forEach(f => {
    const d = document.createElement('div'); d.dataset.id = f.id;
    if (f.kind === 'image' && f.url) {
      d.className = 'fp img';
      d.innerHTML = '<img src="' + f.url + '" alt=""><button class="fx" aria-label="Remove">' + ic('x', 12) + '</button>';
    } else {
      d.className = 'fp file';
      d.innerHTML = '<div class="fchip">' + ic('doc', 18) + '<span class="fn">' + esc(f.name) + '</span><span class="fs">' + fmtSize(f.size) + '</span></div><button class="fx" aria-label="Remove">' + ic('x', 12) + '</button>';
    }
    d.querySelector('.fx').addEventListener('click', () => { S.files = S.files.filter(x => x.id !== f.id); renderFiles(); updateInputState(); });
    box.appendChild(d);
  });
}

/* ---------- Message actions ---------- */
messagesEl.addEventListener('click', async (e) => {
  const cc = e.target.closest('.copy-code');
  if (cc) {
    const code = cc.closest('.code').querySelector('code').textContent;
    await copyText(code);
    cc.innerHTML = ic('check', 14) + '<span>' + esc(t('copied')) + '</span>';
    setTimeout(() => { cc.innerHTML = ic('copy', 14) + '<span data-i18n="copy">' + esc(t('copy')) + '</span>'; }, 1500);
    return;
  }
  const th = e.target.closest('.think-h');
  if (th) { th.parentElement.classList.toggle('open'); return; }
  const a = e.target.closest('.act');
  if (a) {
    const el = a.closest('.msg'); const msg = S.messages.find(m => m.id === el.dataset.id);
    if (!msg) return;
    const act = a.dataset.a;
    if (act === 'copy') {
      await copyText(splitThink(msg.content).ans);
      a.classList.add('done'); setTimeout(() => a.classList.remove('done'), 1500);
    } else if (act === 'up' || act === 'down') {
      msg.liked = msg.liked === act ? null : act;
      el.querySelector('.act-up').classList.toggle('liked-up', msg.liked === 'up');
      el.querySelector('.act-down').classList.toggle('liked-down', msg.liked === 'down');
      saveCurrent();
    } else if (act === 'read') {
      if (TTS.key === msg.id) ttsStop(); else ttsStart(msg.content, msg.id);
    } else if (act === 'regen') regenerate();
    return;
  }
  const ub = e.target.closest('.msg.user .bubble');
  if (ub && !e.target.closest('img')) ub.closest('.msg').classList.toggle('show-time');
});
qs('#scrollBtn').addEventListener('click', () => { scrollBottom(true); S.unread = 0; updateUnread(); });
chatEl.addEventListener('scroll', () => {
  const far = chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight > 80;
  qs('#scrollBtn').classList.toggle('show', far);
  if (!far && S.unread) { S.unread = 0; updateUnread(); }
}, { passive: true });
