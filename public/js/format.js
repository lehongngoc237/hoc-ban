// format.js — hiển thị văn bản giáo viên nhập: công thức hóa học tự viết chỉ số dưới,
// **đậm**, *nghiêng/nhấn*, ^+ ^- (điện tích), danh sách "- ", bảng "| a | b |", đoạn văn.
const ELS = new Set(['H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca','Fe','Cu','Zn','Ag','Ba','Pb','Hg','Mn','Br','Au','Cr','Ni','Sn','I']);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function chem(s) {
  // Chỉ số: chữ số đứng sau kí hiệu nguyên tố hoặc dấu ")" trong một "từ" công thức
  s = s.replace(/(?<![\p{L}\p{N}])((?:[A-Z][a-z]?\d*|\(|\)\d*)+)(?![\p{L}])/gu, (tok) => {
    const syms = tok.match(/[A-Z][a-z]?/g) || [];
    if (!/\d/.test(tok) || !syms.every((x) => ELS.has(x))) return tok;
    return tok.replace(/([A-Za-z\)])(\d+)/g, '$1<sub>$2</sub>');
  });
  // Điện tích: Na^+, Cl^-, Ca^2+
  s = s.replace(/\^(\d*[+\-])/g, (_, c) => `<sup>${c.replace('-', '−')}</sup>`);
  return s;
}

export function fmt(text = '', inline = false) {
  let s = chem(esc(text));
  s = s.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1').replace(/\|\|/g, ' ');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
  if (inline) return s;
  const lines = s.split('\n');
  let html = '', list = false, table = false, first = true;
  const close = () => { if (list) { html += '</ul>'; list = false; } if (table) { html += '</table></div>'; table = false; } };
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('- ')) { if (table) close(); if (!list) { html += '<ul>'; list = true; } html += `<li>${line.slice(2)}</li>`; continue; }
    if (line.startsWith('|')) {
      if (list) close();
      const cells = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^-+$/.test(c))) continue;
      if (!table) { html += '<div class="tbl"><table>'; table = true; first = true; }
      html += `<tr>${cells.map((c) => (first ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`;
      first = false;
      continue;
    }
    close();
    if (line) html += `<p>${line}</p>`;
  }
  close();
  return html;
}
export { esc };
