function pager(data, go) {
  if (data.pages <= 1) return null;
  const prev = button('‹ Sebelumnya', () => go(data.page - 1)), next = button('Berikutnya ›', () => go(data.page + 1));
  prev.disabled = data.page <= 1; next.disabled = data.page >= data.pages;
  return h('div', { class: 'pager' }, prev, h('span', {}, `Halaman ${data.page} dari ${data.pages}`), next);
}
function bookList(items) {
  return h('ul', { class: 'list' }, items.map(b => h('li', {}, h('a', { class: 'item', href: '#/buku/' + b.id },
    h('b', {}, (b.nomor ? '#' + b.nomor : 'Nomor bentrok (lama ' + (b.nomor_lama || '-') + ')') + ' ' + b.judul),
    h('span', { class: 'meta' }, h('span', {}, [b.pengarang, b.penerbit, b.kategori].filter(Boolean).join(' · ')), badge(b.status))))));
}
