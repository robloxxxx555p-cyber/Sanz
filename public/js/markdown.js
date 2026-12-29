/* ---------- Markdown ---------- */
function inline(s) {
  const codes = [];
  s = s.replace(/`([^`\n]+)`/g, (m, c) => { codes.push(c); return '\u0001' + (codes.length - 1) + '\u0001'; });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)"]+)\)/g, (m, a, u) => '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + a + '</a>');
  s = s.replace(/\*\*\*(.+?)\*\*\*/g, (m, a) => '<strong><em>' + a + '</em></strong>');
  s = s.replace(/\*\*(.+?)\*\*/g, (m, a) => '<strong>' + a + '</strong>');
  s = s.replace(/(^|[^\w*])\*(?!\s)([^*]+?)\*(?!\w)/g, (m, p, a) => p + '<em>' + a + '</em>');
  s = s.replace(/(^|[^\w])_(?!\s)([^_]+?)_(?!\w)/g, (m, p, a) => p + '<em>' + a + '</em>');
  s = s.replace(/\u0001(\d+)\u0001/g, (m, i) => '<code>' + esc(codes[+i]) + '</code>');
  return s;
}
const HL_RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(function|const|let|var|return|if|else|for|while|class|import|from|export|def|print|in|of|new|async|await|try|catch|throw|true|false|null|None|True|False|self|this|public|private|static|void|int|string|bool|float|double|elif|lambda|with|as|switch|case|break|continue|default|struct|fn|use|interface|extends|typeof|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|TABLE)\b|\b(\d+(?:\.\d+)?)\b/g;
function hl(code, lang) {
  const hashLang = /^(py|python|sh|bash|shell|zsh|ruby|rb|yaml|yml|r|perl|toml|ini|makefile|dockerfile)$/i.test(lang || '');
  const re = new RegExp(HL_RE.source, 'g');
  let out = '', last = 0, m;
  while ((m = re.exec(code)) !== null) {
    if (m[0] === '') { re.lastIndex++; continue; }
    out += esc(code.slice(last, m.index));
    if (m[1] !== undefined) {
      if (m[1].charAt(0) === '#' && !hashLang) out += esc(m[1]); else out += '<span class="tk-c">' + esc(m[1]) + '</span>';
    } else if (m[2] !== undefined) out += '<span class="tk-s">' + esc(m[2]) + '</span>';
    else if (m[3] !== undefined) out += '<span class="tk-k">' + esc(m[3]) + '</span>';
    else out += '<span class="tk-n">' + esc(m[4]) + '</span>';
    last = re.lastIndex;
  }
  return out + esc(code.slice(last));
}
function codeBlock(b) {
  return '<div class="code"><div class="code-h"><span>' + esc(b.l || 'code') + '</span><button class="copy-code">' + ic('copy', 14) + '<span data-i18n="copy">' + esc(t('copy')) + '</span></button></div><pre><code>' + hl(b.c, b.l) + '</code></pre></div>';
}
function parseTable(lines) {
  const cells = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
  const head = cells(lines[0]); const rows = lines.slice(2).map(cells);
  return '<div class="tbl"><table><thead><tr>' + head.map(h => '<th>' + inline(h) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr>' + r.map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
}
function mdRender(src) {
  const blocks = [];
  src = src.replace(/```([^\n`]*)\n?([\s\S]*?)(?:```|$)/g, (m, l, c) => {
    blocks.push({ l: l.trim().split(/\s/)[0], c: c.replace(/\n$/, '') });
    return '\n\u0002' + (blocks.length - 1) + '\u0002\n';
  });
  const L = src.split('\n'); let out = '', i = 0;
  const HR = /^\s*([-*_])(\s*\1){2,}\s*$/;
  const UL = /^\s*[-*+•]\s+/, OL = /^\s*\d+[.)]\s+/;
  const isTblSep = s => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(s) && s.indexOf('-') >= 0;
  const isBlockStart = s => /^\s*(#{1,6}\s|>|\u0002)/.test(s) || UL.test(s) || OL.test(s) || HR.test(s);
  while (i < L.length) {
    const ln = L[i];
    if (!ln.trim()) { i++; continue; }
    let m;
    if ((m = ln.match(/^\u0002(\d+)\u0002$/))) { out += codeBlock(blocks[+m[1]]); i++; continue; }
    if ((m = ln.match(/^\s*(#{1,6})\s+(.*)$/))) { const lv = Math.min(m[1].length, 3); out += '<h' + lv + '>' + inline(m[2].replace(/\s+#+\s*$/, '')) + '</h' + lv + '>'; i++; continue; }
    if (HR.test(ln)) { out += '<hr>'; i++; continue; }
    if (/^\s*>/.test(ln)) {
      const q = []; while (i < L.length && /^\s*>/.test(L[i])) { q.push(L[i].replace(/^\s*>\s?/, '')); i++; }
      out += '<blockquote>' + inline(q.join('\n')).replace(/\n/g, '<br>') + '</blockquote>'; continue;
    }
    if (ln.indexOf('|') >= 0 && i + 1 < L.length && isTblSep(L[i + 1])) {
      const tb = [ln, L[i + 1]]; i += 2;
      while (i < L.length && L[i].trim() && L[i].indexOf('|') >= 0) { tb.push(L[i]); i++; }
      out += parseTable(tb); continue;
    }
    if (UL.test(ln)) {
      const it = []; while (i < L.length && UL.test(L[i])) { it.push(L[i].replace(UL, '')); i++; }
      out += '<ul>' + it.map(x => '<li>' + inline(x) + '</li>').join('') + '</ul>'; continue;
    }
    if (OL.test(ln)) {
      const start = parseInt(ln.match(/\d+/)[0], 10); const it = [];
      while (i < L.length && OL.test(L[i])) { it.push(L[i].replace(OL, '')); i++; }
      out += '<ol start="' + start + '">' + it.map(x => '<li>' + inline(x) + '</li>').join('') + '</ol>'; continue;
    }
    const p = [];
    while (i < L.length && L[i].trim() && !(p.length && (isBlockStart(L[i]) || (L[i].indexOf('|') >= 0 && i + 1 < L.length && isTblSep(L[i + 1]))))) { p.push(L[i]); i++; }
    out += '<p>' + p.map(inline).join('<br>') + '</p>';
  }
  return out;
}
function splitThink(raw) {
  raw = raw || '';
  let th = '', ans = raw, open = false;
  const m = raw.match(/<think>([\s\S]*?)(<\/think>|$)/);
  if (m) {
    th = m[1].trim(); open = !m[2];
    ans = (raw.slice(0, m.index) + raw.slice(m.index + m[0].length)).trim();
  } else {
    ans = raw.replace(/<\/?t?h?i?n?k?$/, '').trim();
  }
  return { th: th, ans: ans, open: open };
}

