/* ---------- Helpers ---------- */
const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => Array.from(r.querySelectorAll(s));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  getJSON(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  setJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const sleep = (ms, signal) => new Promise((res, rej) => {
  const tm = setTimeout(() => { if (signal && signal.aborted) rej(new DOMException('Aborted', 'AbortError')); else res(); }, ms);
  if (signal) signal.addEventListener('abort', () => { clearTimeout(tm); rej(new DOMException('Aborted', 'AbortError')); }, { once: true });
});
const ic = (n, s = 22, cls = '') => '<svg class="ic ' + cls + '" width="' + s + '" height="' + s + '"><use href="#i-' + n + '"/></svg>';
const logoSvg = (s) => '<svg class="logo" style="width:' + s + 'px;height:' + s + 'px"><use href="#i-logo"/></svg>';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isDemo = () => false;
const RTL = ['ar', 'he', 'fa', 'ur'];

const LANGS = [
['en','English','English','en-US'],['id','Bahasa Indonesia','Indonesian','id-ID'],['es','Español','Spanish','es-ES'],['fr','Français','French','fr-FR'],
['de','Deutsch','German','de-DE'],['pt','Português','Portuguese','pt-BR'],['it','Italiano','Italian','it-IT'],['nl','Nederlands','Dutch','nl-NL'],
['ru','Русский','Russian','ru-RU'],['zh','中文','Chinese','zh-CN'],['ja','日本語','Japanese','ja-JP'],['ko','한국어','Korean','ko-KR'],
['ar','العربية','Arabic','ar-SA'],['hi','हिन्दी','Hindi','hi-IN'],['th','ภาษาไทย','Thai','th-TH'],['vi','Tiếng Việt','Vietnamese','vi-VN'],
['fil','Filipino','Filipino','fil-PH'],['tr','Türkçe','Turkish','tr-TR'],['pl','Polski','Polish','pl-PL'],['uk','Українська','Ukrainian','uk-UA'],
['fi','Suomi','Finnish','fi-FI'],['sv','Svenska','Swedish','sv-SE'],['no','Norsk','Norwegian','nb-NO'],['da','Dansk','Danish','da-DK'],
['hu','Magyar','Hungarian','hu-HU'],['cs','Čeština','Czech','cs-CZ'],['ro','Română','Romanian','ro-RO'],['el','Ελληνικά','Greek','el-GR'],
['he','עברית','Hebrew','he-IL'],['fa','فارسی','Persian','fa-IR'],['bn','বাংলা','Bengali','bn-BD'],['ta','தமிழ்','Tamil','ta-IN'],
['te','తెలుగు','Telugu','te-IN'],['mr','मराठी','Marathi','mr-IN'],['ur','اردو','Urdu','ur-PK'],['sw','Kiswahili','Swahili','sw-KE'],
['ms','Melayu','Malay','ms-MY'],['ca','Català','Catalan','ca-ES'],['sr','Srpski','Serbian','sr-RS'],['sk','Slovenčina','Slovak','sk-SK'],
['sl','Slovenščina','Slovenian','sl-SI'],['tl','Bahasa Tagalog','Tagalog','tl-PH']
].map(a => ({ c: a[0], n: a[1], en: a[2], loc: a[3] })).filter(l => i18n[l.c]);

/* ---------- State ---------- */
const S = {
  lang: LS.get('app-language', 'en'),
  theme: LS.get('theme', 'dark') === 'light' ? 'light' : 'dark',
  name: LS.get('user-name', ''),
  chats: LS.getJSON('wromgpt-history', []),
  id: uid(), messages: [], mode: null, files: [],
  streaming: false, ctrl: null, chatToken: 0,
  haptic: LS.get('haptic', '1') === '1',
  autoRead: LS.get('auto-read', '0') === '1',
  saveHist: LS.get('save-history', '1') === '1',
  speed: parseFloat(LS.get('read-speed', '0.92')) || 0.92,
  unread: 0
};
if (!Array.isArray(S.chats)) S.chats = [];
if (!LANGS.some(l => l.c === S.lang)) S.lang = 'en';
const curLang = () => LANGS.find(l => l.c === S.lang) || LANGS[0];
function t(k) { const d = i18n[S.lang]; return (d && d[k]) || i18n.en[k] || k; }

/* ---------- Theme ---------- */
function setTheme(th) {
  S.theme = th === 'light' ? 'light' : 'dark';
  document.body.classList.toggle('light-mode', S.theme === 'light');
  LS.set('theme', S.theme);
  const bg = S.theme === 'light' ? '#ffffff' : '#0d0d0d';
  qs('#metaTheme').setAttribute('content', bg);
  document.documentElement.style.background = bg;
}

/* ---------- Haptic ---------- */
function haptic(ms) { if (S.haptic && navigator.vibrate) { try { navigator.vibrate(ms || 10); } catch (e) {} } }
document.addEventListener('click', (e) => { if (e.target.closest('button, .row, .card')) haptic(8); }, true);

/* ---------- Language ---------- */
function applyLanguage(code, silent) {
  if (!LANGS.some(l => l.c === code)) code = 'en';
  S.lang = code;
  LS.set('app-language', code);
  const rtl = RTL.indexOf(code) >= 0;
  document.documentElement.lang = code;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  document.body.dir = rtl ? 'rtl' : 'ltr';
  qsa('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  qsa('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  qsa('[data-i18n-title]').forEach(el => { const v = t(el.dataset.i18nTitle); el.title = v; el.setAttribute('aria-label', v); });
  try { if (rec.r) rec.r.lang = curLang().loc; } catch (e) {}
  if (!silent) { renderSettings(); renderHistory(); renderLangList(); renderVoicePicker(); renderArchived(); refreshSpeakUI(); }
}

