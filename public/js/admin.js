const $ = (id) => document.getElementById(id);
let pw = '';
async function call(body) {
  $('msg').textContent = 'Memuat...';
  try {
    const res = await fetch('/api/admin', { method: 'POST', headers: { Authorization: 'Bearer ' + encodeURIComponent(pw), 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error.message);
    render(d);
    $('msg').textContent = body && body.action ? 'Tersimpan.' : '';
  } catch (e) { $('msg').textContent = 'Gagal: ' + e.message; }
}
function render(d) {
  $('login').hidden = true; $('panel').hidden = false;
  $('total').textContent = d.total;
  $('enabled').checked = d.cfg.enabled;
  $('perMinute').value = d.cfg.perMinute;
  $('dailyLimit').value = d.cfg.dailyLimit;
  const ids = new Map(d.blocked.map(id => [id, 0]));
  d.users.forEach(u => ids.set(u.id, u.count));
  $('users').replaceChildren(...[...ids].map(([id, count]) => {
    const li = document.createElement('li'), b = document.createElement('button'), blocked = d.blocked.includes(id);
    li.textContent = id.slice(0, 8) + ' · ' + count + ' chat';
    b.textContent = blocked ? 'Buka blokir' : 'Blokir';
    b.onclick = () => call({ action: blocked ? 'unblock' : 'block', id });
    li.append(b);
    return li;
  }));
}
$('login').onsubmit = (e) => { e.preventDefault(); pw = $('pw').value; call(); };
$('cfg').onsubmit = (e) => { e.preventDefault(); call({ action: 'save', enabled: $('enabled').checked, perMinute: +$('perMinute').value, dailyLimit: +$('dailyLimit').value }); };
$('refresh').onclick = () => call();
