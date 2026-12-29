/* ---------- Text-to-speech (chunk queue, smooth) ---------- */
const synthOK = ('speechSynthesis' in window) && ('SpeechSynthesisUtterance' in window);
let voices = [];
const TTS = { key: null, queue: [], idx: 0, token: 0, cur: null, next: null, ka: null };
const ALIAS = { he: ['he', 'iw'], no: ['no', 'nb', 'nn'], id: ['id', 'in'], fil: ['fil', 'tl'], tl: ['tl', 'fil'], zh: ['zh', 'cmn', 'yue'] };
function loadVoices() {
  if (!synthOK) return;
  voices = speechSynthesis.getVoices() || [];
  renderVoicePicker(); renderSettings();
}
function voicesFor(code) {
  const al = ALIAS[code] || [code];
  return voices.filter(v => al.indexOf(v.lang.toLowerCase().replace('_', '-').split('-')[0]) >= 0);
}
function pickVoice() {
  const list = voicesFor(S.lang);
  const saved = LS.get('selected-voice-' + S.lang, '');
  if (saved) { const v = list.find(x => x.name === saved) || voices.find(x => x.name === saved); if (v) return v; }
  if (!list.length) return null;
  const loc = curLang().loc.toLowerCase();
  const score = v => (!v.localService ? 100 : 0) + (v.lang.toLowerCase().replace('_', '-') === loc ? 20 : 0) + (/google|neural|natural|online|premium|enhanced/i.test(v.name) ? 10 : 0) + (v.default ? 1 : 0);
  return list.slice().sort((a, b) => score(b) - score(a))[0];
}
function cleanForSpeech(raw) {
  let s = splitThink(raw).ans;
  s = s.replace(/```[\s\S]*?(```|$)/g, ' ');
  s = s.replace(/`([^`]*)`/g, (m, a) => a);
  s = s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, (m, a) => a);
  s = s.replace(/https?:\/\/\S+/g, ' ');
  s = s.replace(/^\s*#{1,6}\s+(.*)$/gm, (m, a) => a + '.');
  s = s.replace(/^\s*[-*+•]\s+/gm, '');
  s = s.replace(/^\s*\d+[.)]\s+/gm, '');
  s = s.replace(/^\s*>\s?/gm, '');
  s = s.replace(/^[ \t]*\|?[ \t:|-]+\|[ \t:|-]*$/gm, ' ');
  s = s.replace(/\|/g, ', ');
  s = s.replace(/[*_~#]+/g, '');
  s = s.replace(/(\d)\.(\d)/g, (m, a, b) => a + ',' + b);
  s = s.replace(/[ \t]+/g, ' ');
  return s.trim();
}
function chunkText(raw) {
  const clean = cleanForSpeech(raw);
  if (!clean) return [];
  const sents = (clean.match(/[^\.!\?\n。！？]+[\.!\?\n。！？]+|[^\.!\?\n。！？]+$/g) || []).map(x => x.trim()).filter(x => /[\p{L}\p{N}]/u.test(x));
  const parts = [];
  sents.forEach(s => {
    if (s.length <= 180) { parts.push(s); return; }
    const words = s.split(/\s+/);
    if (words.length < 4) { for (let i = 0; i < s.length; i += 110) parts.push(s.slice(i, i + 110)); return; }
    let cur = '';
    words.forEach(w => { if (cur && (cur + ' ' + w).length > 160) { parts.push(cur.trim()); cur = w; } else cur += ' ' + w; });
    if (cur.trim()) parts.push(cur.trim());
  });
  const merged = []; let buf = '';
  parts.forEach(p => {
    if (buf && (buf + ' ' + p).length > 200) { merged.push(buf); buf = p; } else buf = buf ? buf + ' ' + p : p;
    if (buf.length >= 60) { merged.push(buf); buf = ''; }
  });
  if (buf) merged.push(buf);
  return merged;
}
function ttsStop() {
  TTS.token++; TTS.queue = []; TTS.key = null; TTS.cur = null; TTS.next = null;
  clearInterval(TTS.ka);
  if (synthOK) { try { speechSynthesis.cancel(); } catch (e) {} }
  refreshSpeakUI();
}
function ttsStart(text, key) {
  if (!synthOK) { toast(t('micError'), { type: 'error' }); return; }
  ttsStop();
  const chunks = chunkText(text);
  if (!chunks.length) return;
  const tok = ++TTS.token;
  TTS.queue = chunks; TTS.idx = 0; TTS.key = key;
  refreshSpeakUI();
  const speakChunk = (txt, useVoice) => {
    const u = new SpeechSynthesisUtterance(txt);
    const v = useVoice ? pickVoice() : null;
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = curLang().loc;
    u.rate = S.speed; u.pitch = 1.0; u.volume = 1.0;
    let started = false;
    u.onstart = () => { started = true; };
    u.onend = () => { if (tok === TTS.token) next(); };
    u.onerror = (e) => { if (tok !== TTS.token) return; if (e.error === 'interrupted' || e.error === 'canceled') return; next(); };
    TTS.cur = u;
    try { speechSynthesis.resume(); } catch (e) {}
    speechSynthesis.speak(u);
    setTimeout(() => {
      if (!started && useVoice && tok === TTS.token && TTS.cur === u) {
        try { speechSynthesis.cancel(); } catch (e) {}
        setTimeout(() => { if (tok === TTS.token) speakChunk(txt, false); }, 80);
      }
    }, 5000);
  };
  const next = () => {
    if (tok !== TTS.token) return;
    if (TTS.idx >= TTS.queue.length) { TTS.key = null; clearInterval(TTS.ka); refreshSpeakUI(); return; }
    speakChunk(TTS.queue[TTS.idx++], true);
  };
  TTS.next = next;
  const v0 = pickVoice();
  clearInterval(TTS.ka);
  if (v0 && !v0.localService && !/Android/i.test(navigator.userAgent)) {
    TTS.ka = setInterval(() => { if (speechSynthesis.speaking && !speechSynthesis.paused) { speechSynthesis.pause(); speechSynthesis.resume(); } }, 12000);
  }
  setTimeout(next, 90);
}
function refreshSpeakUI() {
  qsa('.read-wrap').forEach(w => {
    const on = w.dataset.id === TTS.key;
    w.classList.toggle('speaking', on);
    const b = w.querySelector('.act-read');
    const k = on ? 'stopReading' : 'readAloud';
    b.dataset.i18nTitle = k; b.title = t(k); b.setAttribute('aria-label', t(k));
  });
  qsa('.vrow').forEach(r => r.classList.toggle('playing', 'preview:' + r.dataset.name === TTS.key));
}
document.addEventListener('visibilitychange', () => {
  if (!synthOK) return;
  if (document.visibilityState === 'visible' && TTS.key) {
    try { speechSynthesis.resume(); } catch (e) {}
    setTimeout(() => {
      if (TTS.key && !speechSynthesis.speaking && !speechSynthesis.pending && TTS.next) { TTS.idx = Math.max(0, TTS.idx - 1); TTS.next(); }
    }, 250);
  }
});
window.addEventListener('pagehide', () => { if (synthOK) { try { speechSynthesis.cancel(); } catch (e) {} } });

/* ---------- Speech-to-text ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const rec = { on: false, r: null, base: '' };
function setRecUI() {
  qs('#btnMic').classList.toggle('rec', rec.on);
  qs('#recWave').classList.toggle('on', rec.on);
}
function startRec() {
  if (!SR) { toast(t('micError'), { type: 'error' }); return; }
  ttsStop();
  const r = new SR();
  r.continuous = true; r.interimResults = true; r.lang = curLang().loc;
  rec.base = ta.value; if (rec.base && !/\s$/.test(rec.base)) rec.base += ' ';
  r.onresult = (e) => {
    let fin = '', inte = '';
    for (let i = 0; i < e.results.length; i++) {
      const tr = (e.results[i][0].transcript || '').trim();
      if (!tr) continue;
      if (e.results[i].isFinal) {
        if (fin && tr.toLowerCase().indexOf(fin.toLowerCase()) === 0) fin = tr; else fin = fin ? fin + ' ' + tr : tr;
      } else inte = inte ? inte + ' ' + tr : tr;
    }
    ta.value = rec.base + fin + (inte ? (fin ? ' ' : '') + inte : '');
    ta.classList.toggle('interim', !!inte);
    autoResize(); updateInputState();
  };
  r.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast(t('micDenied'), { type: 'error', dur: 4000 });
    else if (e.error !== 'aborted') toast(t('micError'), { type: 'error' });
  };
  r.onend = () => { rec.on = false; ta.classList.remove('interim'); setRecUI(); updateInputState(); };
  try { r.start(); rec.on = true; rec.r = r; setRecUI(); updateInputState(); }
  catch (e) { toast(t('micError'), { type: 'error' }); }
}
function stopRec() { if (rec.r) { try { rec.r.stop(); } catch (e) {} } rec.on = false; ta.classList.remove('interim'); setRecUI(); updateInputState(); }
qs('#btnMic').addEventListener('click', () => { if (rec.on) stopRec(); else startRec(); });

