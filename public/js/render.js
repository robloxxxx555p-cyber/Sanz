/* ---------- Message rendering ---------- */
const chatEl = qs('#chat'), messagesEl = qs('#messages'), ta = qs('#ta');
const fmtTime = (iso) => { try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
const fmtSize = (n) => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const nearBottom = () => chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < 80;
const scrollBottom = (smooth) => { chatEl.scrollTo({ top: chatEl.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); };

function filesHTML(files) {
  if (!files || !files.length) return '';
  return files.map(f => {
    if (f.kind === 'image' && f.url) return '<div class="bf"><img src="' + f.url + '" alt=""></div>';
    return '<div class="bf"><div class="fchip">' + ic('doc', 18) + '<span class="fn">' + esc(f.name) + '</span><span class="fs">' + fmtSize(f.size || 0) + '</span></div></div>';
  }).join('');
}
function userMsgEl(msg) {
  const d = document.createElement('div');
  d.className = 'msg user'; d.dataset.id = msg.id;
  d.innerHTML = '<div class="bubble">' + filesHTML(msg.files) + (msg.content ? '<div class="utext"></div>' : '') + '</div><div class="mtime">' + fmtTime(msg.timestamp) + '</div>';
  if (msg.content) d.querySelector('.utext').textContent = msg.content;
  return d;
}
function aiMsgEl(msg) {
  const d = document.createElement('div');
  d.className = 'msg ai'; d.dataset.id = msg.id;
  d.innerHTML =
    '<div class="ai-head"><div class="av">' + logoSvg(16) + '</div><span class="nm">WromGPT</span><span class="ts">' + fmtTime(msg.timestamp) + '</span></div>' +
    '<div class="ai-body"><div class="stat hidden"></div>' +
    '<div class="think hidden"><button class="think-h"><span class="th-label" data-i18n="thoughts"></span><span class="dots"><i></i><i></i><i></i></span>' + ic('chev-d', 16, 'th-chev') + '</button><div class="think-b"></div></div>' +
    '<div class="md"></div><div class="src hidden"></div></div>' +
    '<div class="actions hidden">' +
    '<button class="act act-copy" data-a="copy" data-i18n-title="copy" title=""><span class="i-copy">' + ic('copy', 18) + '</span><span class="i-check">' + ic('check', 18) + '</span></button>' +
    '<span class="read-wrap" data-id="' + msg.id + '"><button class="act act-read" data-a="read" data-i18n-title="readAloud" title=""><span class="i-speak">' + ic('speaker', 18) + '</span><span class="i-stop">' + ic('stop', 16) + '</span></button><span class="wave"><i></i><i></i><i></i></span></span>' +
    '<button class="act act-regen hidden" data-a="regen" data-i18n-title="regenerate" title="">' + ic('refresh', 18) + '</button></div>';
  qsa('[data-i18n-title]', d).forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', el.title); });
  qsa('[data-i18n]', d).forEach(el => { el.textContent = t(el.dataset.i18n); });
  return d;
}
function updateAI(el, msg, streaming) {
  const sp = splitThink(msg.content || '');
  const md = el.querySelector('.md'), tb = el.querySelector('.think'), stat = el.querySelector('.stat');
  if (streaming && !sp.ans && !sp.th && !sp.open) {
    stat.classList.remove('hidden');
    if (msg.mode === 'search') stat.innerHTML = '<span data-i18n="searchingWeb">' + esc(t('searchingWeb')) + '</span><span class="dots"><i></i><i></i><i></i></span>';
    else if (msg.mode === 'think') stat.innerHTML = '<span data-i18n="thinking">' + esc(t('thinking')) + '</span><span class="dots"><i></i><i></i><i></i></span>';
    else stat.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
  } else stat.classList.add('hidden');
  if (sp.th || sp.open) {
    tb.classList.remove('hidden');
    const tbd = tb.querySelector('.think-b');
    tbd.textContent = sp.th;
    const live = sp.open && streaming;
    const lb = tb.querySelector('.th-label');
    lb.dataset.i18n = live ? 'thinking' : 'thoughts'; lb.textContent = t(lb.dataset.i18n);
    tb.classList.toggle('live', live);
    if (live) tbd.scrollTop = tbd.scrollHeight;
  }
  md.innerHTML = sp.ans ? mdRender(sp.ans) : '';
  md.classList.toggle('streaming', !!streaming && !!sp.ans);
  const src = el.querySelector('.src');
  if (msg.sources && msg.sources.length && !streaming) {
    src.classList.remove('hidden');
    src.innerHTML = '<div class="src-t" data-i18n="sources">' + esc(t('sources')) + '</div><ol>' +
      msg.sources.map((s, i) => '<li><b>[' + (i + 1) + ']</b><a href="' + esc(s.uri) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title || s.uri) + '</a></li>').join('') + '</ol>';
  } else if (!msg.sources || !msg.sources.length) src.classList.add('hidden');
}
function finishAI(el, msg) {
  el.querySelector('.actions').classList.remove('hidden');
}
function refreshRegen() {
  qsa('.act-regen').forEach(b => b.classList.add('hidden'));
  const all = qsa('.msg.ai', messagesEl); const last = all[all.length - 1];
  if (last && !S.streaming) { const b = last.querySelector('.act-regen'); if (b) b.classList.remove('hidden'); }
}
function showError(key) {
  const d = document.createElement('div');
  d.className = 'err-msg';
  d.innerHTML = '<span>[!] </span><span data-i18n="' + key + '">' + esc(t(key)) + '</span>';
  messagesEl.appendChild(d); scrollBottom();
}
