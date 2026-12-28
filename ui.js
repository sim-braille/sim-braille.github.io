// Pembantu DOM. Data selalu masuk sebagai teks, tidak pernah sebagai HTML.
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false).map(x => x instanceof Node ? x : document.createTextNode(String(x))));
  if (tag === 'select' && attrs && attrs.value !== undefined) el.value = attrs.value;
  return el;
}
const icon = name => h('i', { class: 'bi bi-' + name, 'aria-hidden': 'true' });
const button = (label, onclick, cls, type) => h('button', { type: type || 'button', class: 'btn ' + (cls || ''), onclick }, label);
const link = (label, href, cls) => h('a', { class: 'btn ' + (cls || ''), href }, label);
let fieldId = 0;
function field(label, name, value, opt = {}) {
  const id = 'f' + (++fieldId);
  let input;
  if (opt.options) {
    input = h('select', { id, name }, h('option', { value: '' }, opt.empty || '(kosong)'),
      opt.options.map(o => Array.isArray(o) ? h('option', { value: o[0] }, o[1]) : h('option', { value: o }, o)));
    input.value = value || '';
  } else if (opt.type === 'textarea') input = h('textarea', { id, name, rows: 3, value: value || '' });
  else input = h('input', { id, name, type: opt.type || 'text', value: value || '', required: opt.required, autocomplete: opt.autocomplete || 'off', inputmode: opt.inputmode, maxlength: opt.maxlength });
  return h('div', { class: 'field' }, h('label', { for: id }, label + (opt.required ? ' (wajib)' : '')), input);
}
function announce(text) { const a = document.getElementById('announce'); a.textContent = ''; setTimeout(() => { a.textContent = text; }, 50); }
let snackTimer;
function snack(text, bad) {
  const s = document.getElementById('snackbar');
  clearTimeout(snackTimer);
  s.className = 'snackbar' + (bad ? ' bad' : '');
  s.replaceChildren(h('span', {}, text), h('button', { class: 'btn', type: 'button', 'aria-label': 'Tutup pesan', onclick: () => { s.hidden = true; } }, icon('x-lg')));
  s.hidden = false;
  announce(text);
  if (!bad) snackTimer = setTimeout(() => { s.hidden = true; }, 5000);
}
function dialog(title, ...body) {
  const id = 'd' + (++fieldId);
  const d = h('dialog', { 'aria-labelledby': id });
  d.append(h('div', { class: 'head' }, h('h2', { id }, title), h('button', { class: 'btn', type: 'button', 'aria-label': 'Tutup', onclick: () => d.close() }, icon('x-lg'))), ...body);
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}
// Form dengan pesan galat terhubung; isian tetap ada saat gagal.
function form(fields, submitLabel, onSubmit, cancel) {
  const id = 'e' + (++fieldId);
  const error = h('p', { class: 'error', id, role: 'alert' });
  const submit = button(submitLabel, null, 'primary', 'submit');
  let key = null, last = '';
  const f = h('form', { 'aria-describedby': id, novalidate: false }, fields, error,
    h('div', { class: 'actions' }, cancel || h('span'), submit));
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(f));
    f.querySelectorAll('input[type=checkbox]').forEach(c => { data[c.name] = c.checked; });
    const sig = JSON.stringify(data);
    // Kunci yang sama dipakai untuk kirim ulang isian yang sama.
    if (sig !== last) { key = crypto.randomUUID(); last = sig; }
    error.textContent = '';
    submit.disabled = true;
    try { await onSubmit(data, key); }
    catch (e) { error.textContent = e.message; }
    finally { submit.disabled = false; }
  });
  return f;
}
const badge = s => h('span', { class: 'badge ' + (s || '') }, icon({ SUDAH: 'check-circle', SEDANG: 'clock', BELUM: 'circle' }[s] || 'question-circle'), s ? s[0] + s.slice(1).toLowerCase() : 'Status kosong');
function page(title, ...body) {
  const actions = [];
  document.title = title + ' · Katalog Buku Braille';
  return [h('div', { class: 'head' }, h('h1', {}, title), actions), ...body];
}
