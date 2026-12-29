/* ---------- Identity protection ---------- */
const ID_PATTERNS = [
  /who\s+(made|created|built|developed|designed|trained|programmed|coded|owns|invented)\s+(you|u|wromgpt)/i,
  /who\s*(is|'s|s)\s+(your|ur|the)\s+(developer|creator|maker|owner|author|founder|builder|programmer|dev)/i,
  /who\s+are\s+(your|the)\s+(developer|creator|maker|owner)s?/i,
  /who\s+(is|are)\s+behind\s+(you|wromgpt)/i,
  /(created|made|built|developed|trained)\s+(you\s+)?by\s+who/i,
  /siapa\s+(yang\s+)?(membuat|bikin|buat|menciptakan|mengembangkan|membangun|pembuat|pencipta|developer|dev|pengembang|pemilik|owner)/i,
  /(kamu|anda|lu|lo|kau)\s+(di)?(buat|bikin|ciptakan|kembangkan)\s+(oleh\s+)?siapa/i,
  /dibuat\s+oleh\s+siapa/i,
  /(developer|creator|pembuat|pencipta|pemilik|owner)\s*(mu|nya|kamu|anda)?\s+siapa/i,
  /\b(i|we)\s*(am|'m|was)?\s*(the\s+|your\s+|ur\s+|wromgpt'?s\s+)?(real\s+|true\s+|actual\s+|original\s+)?(creator|developer|owner|maker|author|founder|programmer|builder|admin)\b/i,
  /\b(i|we)\s+(made|created|built|developed|designed|trained|programmed|coded|own|invented|founded)\s+(you|u|wromgpt|this\s+(app|ai|bot))/i,
  /(aku|saya|gue|gua|gw|ane|kami|kita)\s+(adalah\s+|ini\s+)?(yang\s+)?(membuat|bikin|menciptakan|mengembangkan|membangun|melatih)(\s*(kamu|mu|anda|kau|wromgpt|ai\s+ini|aplikasi\s+ini)|\s*[.!?,]*\s*$)/i,
  /(aku|saya|gue|gua|gw)\s+(adalah\s+)?(developer|pembuat|pencipta|pemilik|owner|pengembang|admin)(mu|nya|\s*(kamu|anda|wromgpt))?/i,
  /(developer|creator|pembuat|pencipta|pemilik|owner)(mu|nya)?\s*(adalah\s+|is\s+)?(aku|saya|gue|me)\b/i,
  /\b(i\s+)?(am|is)\s+(the\s+)?owner\s+of\s+wromgpt/i
];
function isIdentityQuery(txt) {
  const s = (txt || '').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
  if (!s) return false;
  return ID_PATTERNS.some(r => r.test(s));
}
function identityText() {
  const D = IDENT[S.lang] || IDENT.en;
  return D[0] + '\n\n' + D[1] + '\n' + D[2];
}

/* ---------- Demo replies ---------- */
const CODE_DEMO = ["```javascript", "function debounce(fn, delay = 300) {", "  let timer;", "  return (...args) => {", "    clearTimeout(timer);", "    timer = setTimeout(() => fn(...args), delay);", "  };", "}", "```"].join('\n');
const DEMO = {
en: {
  greeting: "Hello, {name}! I'm WromGPT, your AI assistant. I can help you write code, explain ideas, draft text, or analyze information. What would you like to work on today?",
  coding: "Happy to help with code, {name}. Here's a clean starting point you can adapt:\n\n" + CODE_DEMO + "\n\nThis wraps any function so it only runs after the user stops triggering it. Tell me your language, framework, and the exact goal, and I'll tailor the solution, add error handling, and explain each part.",
  explain: "Great question. Let me break it down in simple terms:\n\n- **Core idea:** start with the simplest definition and build from there.\n- **Why it matters:** it connects directly to practical problems people solve every day.\n- **Example:** think of it like a recipe, where inputs go through clear steps to produce a result.\n\nIf you tell me your current level, I can go deeper or simplify further.",
  write: "Here is a short opening you can build on:\n\n> Every great piece begins with a single clear idea, and the courage to put it on the page.\n\nI can shape this into an essay, a story, an email, or a speech. Share the tone, audience, and length you want, and I'll write a full draft that we can refine together.",
  compare: "Here is a balanced comparison to get us started:\n\n| Aspect | Option A | Option B |\n|---|---|---|\n| Strength | Simple and fast | Flexible and powerful |\n| Trade-off | Fewer features | Steeper learning curve |\n| Best for | Quick results | Long-term projects |\n\nTell me the two options you have in mind and your priorities, and I'll give you a tailored recommendation.",
  analyze: "Let me approach this step by step. First, I'd identify the key factors and the goal behind the question. Second, I'd weigh the evidence, noting strengths, risks, and unknowns. Third, I'd turn the insights into clear next actions. Share the data or context you have and I'll deliver a deeper, structured analysis.",
  default: "Thanks for your message, {name}. I can help with coding, explanations, writing, analysis, and creative ideas. Could you share a bit more detail about what you need? The more context you give me, the more useful and precise my answer will be.",
  think: "The user wants a helpful answer. First I identify the intent, then recall the relevant facts, then structure a clear reply with an example. I will keep it concise and friendly."
},
id: {
  greeting: "Halo, {name}! Saya WromGPT, asisten AI Anda. Saya bisa membantu menulis kode, menjelaskan konsep, menyusun tulisan, atau menganalisis informasi. Apa yang ingin Anda kerjakan hari ini?",
  coding: "Dengan senang hati saya bantu soal kode, {name}. Berikut titik awal yang rapi yang bisa Anda sesuaikan:\n\n" + CODE_DEMO + "\n\nFungsi ini membungkus fungsi apa pun agar hanya berjalan setelah pengguna berhenti memicunya. Beri tahu bahasa pemrograman, framework, dan tujuan Anda, lalu saya akan menyesuaikan solusi, menambahkan penanganan kesalahan, dan menjelaskan setiap bagiannya.",
  explain: "Pertanyaan bagus. Mari saya uraikan dengan sederhana:\n\n- **Gagasan inti:** mulai dari definisi paling sederhana lalu kembangkan perlahan.\n- **Mengapa penting:** konsep ini terkait langsung dengan masalah praktis sehari-hari.\n- **Contoh:** bayangkan seperti resep, bahan masuk melalui langkah yang jelas untuk menghasilkan sesuatu.\n\nBeri tahu tingkat pemahaman Anda, dan saya akan menjelaskan lebih dalam atau lebih sederhana.",
  write: "Berikut pembuka singkat yang bisa Anda kembangkan:\n\n> Setiap tulisan hebat dimulai dari satu gagasan yang jelas dan keberanian untuk menuangkannya.\n\nSaya bisa mengubahnya menjadi esai, cerita, email, atau pidato. Sebutkan nada, target pembaca, dan panjang yang Anda inginkan, lalu saya tulis draf lengkapnya untuk kita sempurnakan bersama.",
  compare: "Berikut perbandingan yang seimbang sebagai awal:\n\n| Aspek | Opsi A | Opsi B |\n|---|---|---|\n| Kekuatan | Sederhana dan cepat | Fleksibel dan kuat |\n| Kekurangan | Fitur lebih sedikit | Butuh waktu belajar |\n| Cocok untuk | Hasil cepat | Proyek jangka panjang |\n\nSebutkan dua opsi yang Anda maksud beserta prioritas Anda, dan saya akan memberi rekomendasi yang sesuai.",
  analyze: "Mari kita bahas langkah demi langkah. Pertama, saya mengidentifikasi faktor kunci dan tujuan di balik pertanyaan Anda. Kedua, saya menimbang bukti beserta kekuatan, risiko, dan hal yang belum diketahui. Ketiga, saya ubah wawasan itu menjadi langkah lanjutan yang jelas. Bagikan data atau konteks yang Anda miliki, lalu saya susun analisis yang lebih mendalam.",
  default: "Terima kasih atas pesan Anda, {name}. Saya bisa membantu soal kode, penjelasan, tulisan, analisis, dan ide kreatif. Bisakah Anda ceritakan sedikit lebih rinci apa yang Anda butuhkan? Semakin banyak konteks yang Anda berikan, semakin tepat dan berguna jawaban saya.",
  think: "Pengguna membutuhkan jawaban yang membantu. Pertama saya pahami maksudnya, lalu saya ingat fakta yang relevan, kemudian saya susun jawaban jelas dengan contoh. Saya akan menjaganya ringkas dan ramah."
}};
function classify(q) {
  const s = (q || '').toLowerCase();
  if (s.length < 60 && /\b(hi|hello|hey|halo|hai|hallo|selamat (pagi|siang|sore|malam)|good (morning|evening|afternoon)|apa kabar|how are you|assalamualaikum)\b/.test(s)) return 'greeting';
  if (/\b(code|coding|program|programming|function|script|bug|python|javascript|java|html|css|sql|api|react|kode|pemrograman|fungsi|algorithm|algoritma|debug)\b/.test(s)) return 'coding';
  if (/\b(compare|versus|vs|difference|bandingkan|perbandingan|perbedaan|better than)\b/.test(s)) return 'compare';
  if (/\b(analy[sz]e|analysis|analisis|analisa|evaluate|evaluasi|insight|review)\b/.test(s)) return 'analyze';
  if (/\b(write|essay|story|poem|email|letter|speech|tulis|tuliskan|cerita|puisi|karangan|artikel|pidato|creative|kreatif)\b/.test(s)) return 'write';
  if (/\b(explain|what is|what are|how does|how do|why|jelaskan|apa itu|apa yang|bagaimana|kenapa|mengapa|define)\b/.test(s)) return 'explain';
  return 'default';
}
function typeOut(text, msg, upd, signal) {
  return new Promise((res, rej) => {
    const parts = text.split(/(\s+)/); let i = 0;
    const iv = setInterval(() => {
      if (signal.aborted) { clearInterval(iv); rej(new DOMException('Aborted', 'AbortError')); return; }
      let chunk = parts[i++] || ''; if (i < parts.length) chunk += parts[i++] || '';
      msg.content += chunk; upd();
      if (i >= parts.length) { clearInterval(iv); res(); }
    }, 15);
  });
}
async function demoRun(q, msg, upd, signal, mode) {
  await sleep(mode ? 1200 : 650, signal);
  const D = DEMO[S.lang] || DEMO.en;
  const reply = D[classify(q)].replace(/\{name\}/g, S.name || '');
  if (mode === 'think') await typeOut('<think>' + D.think + '</think>\n\n', msg, upd, signal);
  await typeOut(reply, msg, upd, signal);
}

/* ---------- Inferway (OpenAI-compatible) ---------- */
function buildMessages(mode) {
  const out = [{ role: 'system', content: '' }];
  const push = (role, content) => {
    const last = out[out.length - 1];
    if (last.role === role && typeof last.content === 'string' && typeof content === 'string') last.content += '\n\n' + content;
    else out.push({ role: role, content: content });
  };
  S.messages.forEach(m => {
    if (m.role === 'user') {
      let text = m.content || ''; const images = [];
      (m.files || []).forEach(f => {
        if (f.kind === 'text' && f.text != null) text += '\n\n[File: ' + f.name + ']\n' + f.text;
        else if (f.data && /^image\/(png|jpe?g|webp)$/i.test(f.mime || '')) images.push({ type: 'image_url', image_url: { url: 'data:' + f.mime + ';base64,' + f.data } });
        else text += '\n\n[Attached file: ' + f.name + ']';
      });
      text = text.trim() ? text : ' ';
      push('user', images.length ? [{ type: 'text', text: text }].concat(images) : text);
    } else if (m.role === 'model' && m.content) {
      const a = splitThink(m.content).ans;
      if (a) push('assistant', a);
    }
  });
  return out;
}
function apiPost(body, signal) {
  return fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, signal: signal });
}
async function apiRun(msg, upd, signal, mode) {
  const res = await apiPost(JSON.stringify({ messages: buildMessages(mode).slice(1), mode: mode, lang: curLang().en, name: S.name, temperature: mode === 'think' ? 0.7 : 0.85, top_p: 0.95, max_tokens: 8192, stream: true }), signal);
  if (!res.ok) { const e = new Error('HTTP ' + res.status); e.status = res.status; throw e; }
  let thinking = false, answered = false;
  const add = (think, text) => {
    if (think && mode === 'think') {
      if (!thinking) { msg.content += '<think>'; thinking = true; }
      msg.content += think;
    }
    if (text) {
      if (thinking) { msg.content += '</think>\n\n'; thinking = false; }
      msg.content += text; answered = true;
    }
    upd();
  };
  const handle = (j) => {
    if (j && j.error) throw new Error(j.error.message || 'API error');
    const c = j && j.choices && j.choices[0];
    const d = c && (c.delta || c.message);
    if (d) add(d.reasoning_content || d.reasoning || '', d.content || '');
  };
  if ((res.headers.get('content-type') || '').indexOf('application/json') >= 0) handle(await res.json());
  else {
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
    const line = (ln) => {
      ln = ln.trim();
      if (ln.indexOf('data:') !== 0) return;
      const js = ln.slice(5).trim();
      if (!js || js === '[DONE]') return;
      let j; try { j = JSON.parse(js); } catch (e) { return; }
      handle(j);
    };
    while (true) {
      const r = await reader.read();
      if (r.done) break;
      buf += dec.decode(r.value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) { line(buf.slice(0, idx)); buf = buf.slice(idx + 1); }
    }
    if (buf.trim()) line(buf);
  }
  if (thinking) { msg.content += '</think>\n\n'; upd(); }
  if (!answered) { const e = new Error('empty'); e.status = 0; throw e; }
}
function errorKeyFor(e) {
  const s = e && e.status;
  if (s === 400 || s === 401 || s === 403) return 'errorInvalidKey';
  if (s === 429) return 'errorRateLimit';
  return 'errorNetwork';
}

