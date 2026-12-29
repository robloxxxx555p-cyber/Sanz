/* ---------- Name screen ---------- */
const nameInput = qs('#nameInput'), nameBtn = qs('#nameBtn');
nameInput.addEventListener('input', () => { nameBtn.disabled = nameInput.value.trim().length < 2; });
function reveal(el) {
  el.classList.remove('hidden');
  el.style.transition = 'none'; el.style.opacity = '0'; void el.offsetWidth;
  el.style.transition = 'opacity .6s ease';
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => { el.style.transition = ''; el.style.opacity = ''; }, 800);
}
qs('#nameForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = nameInput.value.trim();
  if (v.length < 2) return;
  S.name = v; LS.set('user-name', v);
  updateUserUI(); renderSettings();
  const ns = qs('#nameScreen');
  ns.style.transition = 'opacity .4s ease'; ns.style.opacity = '0';
  setTimeout(() => { ns.classList.add('hidden'); reveal(qs('#app')); }, 400);
});

/* ---------- Boot ---------- */
function setFavicon() {
  try {
    const d = qs('#logoPath').getAttribute('d');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#0d0d0d"/><g transform="translate(3.6 3.6) scale(0.7)"><path fill="#ff3b30" d="' + d + '"/></g></svg>';
    qs('#favicon').setAttribute('href', 'data:image/svg+xml;base64,' + btoa(svg));
  } catch (e) {}
}
function initApp() {
  updateUserUI(); renderSettings(); renderLangList(); renderVoicePicker(); renderArchived(); renderHistory();
  renderAll(); updateInputState(); updateChips(); updateDemoBanner(); autoResize();
}
function boot() {
  setFavicon();
  if (!synthOK) qsa('.read-wrap').forEach(e => e.remove());
  qs('#btnMic').hidden = !SR;
  setTheme(S.theme);
  applyLanguage(S.lang, true);
  if (synthOK) { speechSynthesis.onvoiceschanged = loadVoices; loadVoices(); }
  initApp();
  setTimeout(() => {
    if (S.name) reveal(qs('#app'));
    else { reveal(qs('#nameScreen')); setTimeout(() => { try { nameInput.focus(); } catch (e) {} }, 700); }
    qs('#loader').classList.add('out');
  }, 900);
  setTimeout(() => { const l = qs('#loader'); if (l) l.remove(); }, 1600);
}
window.addEventListener('beforeunload', () => { try { saveCurrent(); } catch (e) {} });
boot();
