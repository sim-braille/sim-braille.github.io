const filters = { q: '', kategori: '', status: '', ukuran: '', tahun: '', bentrok: false, page: 1, size: 25 };

async function homeView() {
  const s = await api('app.summary');
  const num = n => Number(n || 0).toLocaleString('id-ID');
  return page('Beranda',
    h('form', { role: 'search', onsubmit: e => { e.preventDefault(); Object.assign(filters, { q: e.target.elements.q.value, kategori: '', status: '', ukuran: '', tahun: '', bentrok: false, page: 1 }); location.hash = '#/katalog'; } },
      field('Cari buku', 'q', '', { type: 'search' }), button('Cari', null, 'primary', 'submit')),
    h('div', { class: 'hero', style: 'margin-top:16px' }, 'Total buku di katalog', h('strong', {}, num(s.total))),
    h('div', { class: 'stats' }, ['SUDAH', 'SEDANG', 'BELUM', 'KOSONG'].map(k => h('div', { class: 'card' }, badge(k === 'KOSONG' ? '' : k), h('b', { style: 'display:block;font-size:20px' }, num(s.status[k]))))),
    h('h2', {}, 'Per kategori'),
    h('div', { class: 'stats' }, Object.entries(s.kategori).map(([k, v]) => h('div', { class: 'card' }, k === 'KOSONG' ? 'Tanpa kategori' : k, h('b', { style: 'display:block;font-size:20px' }, num(v))))),
    s.bentrok > 0 && can('books.edit') && h('p', {}, button(`Tinjau ${s.bentrok} nomor bentrok`, () => { Object.assign(filters, { q: '', kategori: '', status: '', bentrok: true, page: 1 }); location.hash = '#/katalog'; })),
    h('h2', {}, 'Buku terbaru'), bookList(s.terbaru));
}

function catalogView() {
  const out = h('div', {});
  let seq = 0;
  const load = async () => {
    const mine = ++seq;
    out.setAttribute('aria-busy', 'true');
    try {
      const d = await api('books.list', filters);
      if (mine !== seq) return;
      filters.page = d.page;
      const text = d.total ? `${d.total} buku ditemukan` : 'Tidak ada buku yang cocok. Ubah kata kunci atau filter.';
      out.replaceChildren(h('p', {}, text), bookList(d.items), pager(d, p => { filters.page = p; load(); }) || '');
      announce(text + (d.total ? `, halaman ${d.page}` : ''));
    } catch (e) { out.replaceChildren(h('p', { class: 'error', role: 'alert' }, e.message), button('Coba lagi', load)); }
    finally { out.removeAttribute('aria-busy'); }
  };
  const c = State.choices;
  const f = h('form', { role: 'search', class: 'filters', onsubmit: e => { e.preventDefault(); Object.assign(filters, Object.fromEntries(new FormData(e.target)), { page: 1 }); filters.bentrok = !!(e.target.elements.bentrok && e.target.elements.bentrok.checked); load(); } },
    field('Cari judul, pengarang, penerbit, atau nomor', 'q', filters.q, { type: 'search' }),
    h('div', { class: 'grid' },
      field('Kategori', 'kategori', filters.kategori, { options: c.kategori, empty: 'Semua' }),
      field('Status', 'status', filters.status, { options: [...c.status, ['KOSONG', 'Status kosong']], empty: 'Semua' }),
      field('Ukuran', 'ukuran', filters.ukuran, { options: c.ukuran, empty: 'Semua' }),
      field('Tahun terbit', 'tahun', filters.tahun, { inputmode: 'numeric', maxlength: 4 }),
      field('Per halaman', 'size', String(filters.size), { options: ['25', '50', '100'], empty: '25' })),
    can('books.edit') && h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'bentrok', checked: filters.bentrok }), 'Hanya nomor bentrok'),
    h('div', { class: 'actions' }, button('Terapkan', null, 'primary', 'submit'), can('reports.view') && h('span', {}, button('Unduh CSV', exportCsv), ' ', button('Cetak atau PDF', () => window.print()))));
  load();
  return page('Katalog', f, out);
}
async function exportCsv() {
  try {
    const r = await api('reports.export', filters);
    const url = URL.createObjectURL(new Blob([r.csv], { type: 'text/csv;charset=utf-8' }));
    h('a', { href: url, download: r.filename }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    snack(`${r.total} buku diekspor. Simpan file ini di tempat aman.`);
  } catch (e) { snack(e.message, true); }
}

async function detailView(id) {
  const b = await api('books.get', { id });
  const rows = [['Nomor', b.nomor || 'Bentrok, belum diberi nomor'], ['Nomor lama', b.nomor_lama], ['Sub judul', b.sub_judul], ['Pengarang', b.pengarang], ['Penerbit', b.penerbit], ['Cetakan', b.cetakan], ['Tahun terbit', b.tahun_terbit], ['Dewey', b.dewey], ['Kategori', b.kategori], ['Jenis', b.jenis], ['Jenis tulisan', b.jenis_tulisan], ['Versi aplikasi', b.versi_aplikasi], ['Ukuran', b.ukuran], ['Format cetak', b.format_cetak], ['Halaman awas', b.hal_awas], ['Halaman braille', b.hal_braille], ['Tahap', b.tahap], ['Penyalin', b.penyalin], ['Pengetik braille', b.pengetik], ['Tanggal jadi', b.tgl_jadi], ['Unggah KEBI', [b.kebi_status, b.kebi_tanggal].filter(Boolean).join(', ')], ['Keterangan', b.keterangan]];
  return page(b.judul, h('p', {}, badge(b.status), b.arsip ? ' Diarsipkan' : ''),
    h('div', { class: 'card' }, h('dl', {}, rows.filter(r => r[1]).map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))),
    h('div', { class: 'actions' }, link('Kembali ke katalog', '#/katalog'),
      h('span', {},
        can('books.delete') && button(b.arsip ? 'Pulihkan' : 'Arsipkan', () => {
          const d = dialog(b.arsip ? 'Pulihkan buku?' : 'Arsipkan buku?', h('p', {}, b.judul), button('Ya, lanjutkan', async () => {
            try { await api('books.archive', { id: b.id, versi: b.versi, arsip: !b.arsip }, crypto.randomUUID()); d.close(); snack('Tersimpan.'); route(); }
            catch (e) { snack(e.message, true); }
          }, 'danger'));
        }, 'danger'), ' ',
        can('books.edit') && link('Ubah', '#/ubah/' + b.id, 'primary'))));
}

async function bookFormView(id) {
  const b = id ? await api('books.get', { id }) : { status: 'BELUM' };
  const c = State.choices;
  const [pubs, dewey, vols] = await Promise.all([
    api('publishers.list', { all: true }), api('dewey.list', { all: true }),
    can('volunteers.view') ? api('volunteers.list', { all: true }) : { items: [] }]);
  const draftKey = 'draf-' + (id || 'baru');
  let draft = {};
  try { draft = JSON.parse(Store.get(draftKey)) || {}; } catch (e) { /* draf rusak diabaikan */ }
  const v = k => draft[k] !== undefined ? draft[k] : b[k];
  const opt = (label, key, o) => field(label, key, v(key), o);
  const dup = h('div', { role: 'status' });
  const names = vols.items.map(x => [x.id, x.nama]);
  // Urutan dan nama isian mengikuti form Access lama.
  const num = { inputmode: 'numeric' };
  const fields = [
    h('p', {}, 'Nomor: ', h('b', {}, b.nomor || (id ? 'bentrok, belum diberi nomor' : 'otomatis saat disimpan'))),
    id && !b.nomor && h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'beri_nomor_baru' }), 'Beri nomor baru'),
    h('div', { class: 'grid' },
      opt('Dewey', 'dewey', { options: dewey.items.map(x => [x.kode, x.kode + ' ' + x.subjek]).concat(v('dewey') && !dewey.items.some(x => x.kode === v('dewey')) ? [[v('dewey'), v('dewey') + ' (tidak ada di master)']] : []) }),
      opt('Kategori', 'kategori', { options: c.kategori })),
    opt('Judul', 'judul', { required: true }), opt('Sub judul', 'sub_judul'), opt('Pengarang', 'pengarang'), dup,
    h('div', { class: 'grid' },
      opt('Penerbit', 'penerbit_id', { options: pubs.items.map(x => [x.id, x.nama]) }),
      opt('Penerbit (ketik bila belum ada di daftar)', 'penerbit_teks'),
      opt('Cetakan', 'cetakan'), opt('Tahun terbit', 'tahun_terbit', num),
      opt('Halaman awas', 'hal_awas', num), opt('Halaman braille', 'hal_braille', num),
      opt('Jenis', 'jenis', { options: c.jenis }), opt('Status', 'status', { options: c.status }),
      opt('Tahap (saat Sedang)', 'tahap', { options: c.tahap }),
      opt('Pengetik braille (nama)', 'pengetik_teks'),
      can('volunteers.view') && opt('Pengetik dari daftar relawan', 'pengetik_id', { options: names }),
      opt('Versi aplikasi', 'versi_aplikasi', { options: c.versi_aplikasi }), opt('Ukuran', 'ukuran', { options: c.ukuran }),
      opt('Penyalin (nama)', 'penyalin_teks'),
      can('volunteers.view') && opt('Penyalin dari daftar relawan', 'penyalin_id', { options: names }),
      opt('Tanggal jadi', 'tgl_jadi', { type: 'date' }),
      opt('Jenis tulisan', 'jenis_tulisan', { options: c.jenis_tulisan }), opt('Format cetakan', 'format_cetak', { options: c.format_cetak }),
      opt('Unggah KEBI', 'kebi_status', { options: ['SUDAH'], empty: 'Belum' }), opt('Tanggal unggah KEBI', 'kebi_tanggal', { type: 'date' })),
    opt('Keterangan', 'keterangan', { type: 'textarea' })
  ];
  const f = form(fields, 'Simpan', async (data, key) => {
    const r = await api(id ? 'books.update' : 'books.create', Object.assign(data, { id, versi: b.versi }), key);
    Store.del(draftKey); snack('Buku tersimpan di katalog.'); location.hash = '#/buku/' + r.id;
  }, button('Batal', () => { Store.del(draftKey); location.hash = id ? '#/buku/' + id : '#/katalog'; }));
  f.addEventListener('input', () => Store.set(draftKey, JSON.stringify(Object.fromEntries(new FormData(f)))));
  const check = async () => {
    const judul = f.elements.judul.value.trim();
    if (!judul || !can('books.create')) return;
    try {
      const list = await api('books.checkDuplicate', { judul, pengarang: f.elements.pengarang.value, id });
      dup.replaceChildren(list.length ? h('div', { class: 'card' }, h('b', {}, 'Mungkin sudah ada di katalog:'), h('ul', {}, list.map(x => h('li', {}, h('a', { href: '#/buku/' + x.id }, `#${x.nomor || '-'} ${x.judul}, ${x.pengarang}`))))) : '');
    } catch (e) { /* peringatan bersifat tambahan */ }
  };
  ['judul', 'pengarang'].forEach(k => f.elements[k].addEventListener('change', check));
  return page(id ? 'Ubah buku' : 'Tambah buku', f);
}

async function productionView() {
  const tasks = await api('tasks.listMine');
  const items = tasks.map(b => h('li', { class: 'item' },
    h('a', { href: '#/buku/' + b.id }, h('b', {}, `#${b.nomor || '-'} ${b.judul}`)),
    h('div', { class: 'meta' }, h('span', {}, b.tahap || 'Belum dimulai'), badge(b.status)),
    can('production.edit') && button('Perbarui status', () => {
      const d = dialog('Perbarui status', h('p', {}, b.judul), form([
        field('Status', 'status', b.status, { options: State.choices.status }),
        field('Tahap (saat Sedang)', 'tahap', b.tahap, { options: State.choices.tahap }),
        field('Halaman awas', 'hal_awas', b.hal_awas, { inputmode: 'numeric' }),
        field('Halaman braille', 'hal_braille', b.hal_braille, { inputmode: 'numeric' }),
        field('Tanggal jadi', 'tgl_jadi', b.tgl_jadi, { type: 'date' })
      ], 'Simpan', async (data, key) => { await api('tasks.updateStatus', Object.assign(data, { id: b.id, versi: b.versi }), key); d.close(); snack('Status tersimpan.'); route(); }));
    })));
  return page('Produksi', can('orders.view') && h('p', {}, link('Pesanan', '#/data/orders')),
    tasks.length ? h('ul', { class: 'list' }, items) : h('p', {}, 'Belum ada tugas. Tugas muncul setelah admin menunjuk penyalin atau pengetik pada sebuah buku.'));
}
