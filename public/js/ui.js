/* ---------- Toast ---------- */
const toastQ = []; let toastBusy = false;
function toast(msg, o) {
  toastQ.push(Object.assign({ msg: msg }, o || {}));
  if (!toastBusy) nextToast();
}
function nextToast() {
  const it = toastQ.shift();
  if (!it) { toastBusy = false; return; }
  toastBusy = true;
  const el = document.createElement('div');
  el.className = 'toast ' + (it.type || 'info');
  el.innerHTML = (it.type === 'success' ? ic('check', 16) : '') + '<span></span>' + (it.undo ? '<button class="t-undo"></button>' : '');
  el.querySelector('span').textContent = it.msg;
  qs('#toast').appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  let done = false, tm = null;
  const end = () => {
    if (done) return; done = true; clearTimeout(tm);
    el.classList.remove('show'); el.classList.add('hide');
    setTimeout(() => { el.remove(); nextToast(); }, 300);
  };
  if (it.undo) {
    const b = el.querySelector('.t-undo');
    b.textContent = t('undo');
    b.onclick = () => { it.undo(); end(); };
  }
  tm = setTimeout(end, it.dur || 3000);
}

/* ---------- Sheet & modal ---------- */
function openSheet(title, items) {
  const tt = qs('#sheetTitle');
  tt.textContent = title || ''; tt.style.display = title ? '' : 'none';
  const box = qs('#sheetItems'); box.innerHTML = '';
  items.forEach(it => {
    const b = document.createElement('button');
    b.className = 'sheet-item' + (it.danger ? ' danger' : '') + (it.active ? ' active' : '');
    b.innerHTML = (it.icon ? ic(it.icon, 22) : '') + '<span class="grow"></span>' + (it.active ? ic('check', 20) : '');
    b.querySelector('.grow').textContent = it.label;
    b.onclick = () => { closeSheet(); if (it.onClick) setTimeout(it.onClick, 130); };
    box.appendChild(b);
  });
  qs('#sheetBd').classList.add('open'); qs('#sheet').classList.add('open');
}
function closeSheet() { qs('#sheetBd').classList.remove('open'); qs('#sheet').classList.remove('open'); }
qs('#sheetBd').addEventListener('click', closeSheet);

let modalOk = null;
function openModal(o) {
  qs('#mTitle').textContent = o.title || '';
  const body = qs('#mBody'); body.innerHTML = '';
  let inp = null;
  if (o.input) {
    inp = document.createElement('input'); inp.type = 'text'; inp.value = o.value || ''; inp.maxLength = 80;
    body.appendChild(inp);
  }
  qs('#modal').classList.add('open');
  modalOk = () => { const v = inp ? inp.value.trim() : ''; if (inp && !v) return; closeModal(); if (o.onOk) o.onOk(v); };
  if (inp) { setTimeout(() => { inp.focus(); inp.select(); }, 60); inp.onkeydown = (e) => { if (e.key === 'Enter') modalOk(); }; }
}
function closeModal() { qs('#modal').classList.remove('open'); modalOk = null; }
qs('#mCancel').addEventListener('click', closeModal);
qs('#mOk').addEventListener('click', () => { if (modalOk) modalOk(); });
qs('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

/* ---------- Overlays ---------- */
function openOv(id) { qs('#' + id).classList.add('open'); }
function closeOv(id) { qs('#' + id).classList.remove('open'); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-back]'); if (b) closeOv(b.dataset.back); });

/* ---------- Clipboard ---------- */
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); return true; } catch (e) {
    try {
      const x = document.createElement('textarea'); x.value = s; x.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(x); x.focus(); x.select();
      const ok = document.execCommand('copy'); x.remove(); return ok;
    } catch (e2) { return false; }
  }
}

