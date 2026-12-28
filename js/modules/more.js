const F = (name, label, opt) => ({ name, label, opt });
const DATA = {
  publishers: { title: 'Penerbit', perm: 'masters', main: 'nama', sub: ['kota', 'telepon'], fields: [F('nama', 'Nama', { required: true }), F('alamat', 'Alamat'), F('kota', 'Kota'), F('provinsi', 'Provinsi'), F('kode_pos', 'Kode pos'), F('telepon', 'Telepon'), F('fax', 'Fax'), F('website', 'Situs web'), F('email', 'Email')] },
  dewey: { title: 'Dewey', perm: 'masters', main: 'kode', sub: ['subjek'], fields: [F('kode', 'Kode', { required: true }), F('subjek', 'Subjek')] },
  volunteers: { title: 'Relawan', perm: 'volunteers', main: 'nama', sub: ['hp', 'status'], fields: [F('nama', 'Nama', { required: true }), F('jenis_kelamin', 'Jenis kelamin'), F('tempat_lahir', 'Tempat lahir'), F('tgl_lahir', 'Tanggal lahir', { type: 'date' }), F('alamat', 'Alamat'), F('telepon', 'Telepon'), F('hp', 'HP'), F('pendidikan', 'Pendidikan'), F('pekerjaan', 'Pekerjaan'), F('mulai', 'Mulai', { type: 'date' }), F('status', 'Status')] },
  orders: { title: 'Pesanan', perm: 'orders', main: 'pemesan', sub: ['snapshot_judul', 'tgl_pesan', 'status'], fields: [F('pemesan', 'Pemesan', { required: true }), F('nomor_buku', 'Nomor buku', { inputmode: 'numeric' }), F('snapshot_judul', 'Judul'), F('alamat_sekolah', 'Alamat atau sekolah'), F('telepon', 'Telepon'), F('tgl_pesan', 'Tanggal pesan', { type: 'date' }), F('jumlah_copy', 'Jumlah salinan', { inputmode: 'numeric' }), F('kirim_buku', 'Tanggal kirim buku', { type: 'date' }), F('kirim_file', 'Tanggal kirim file', { type: 'date' }), F('status', 'Status'), F('catatan', 'Catatan', { type: 'textarea' })] },
  contributions: { title: 'Kontribusi klien', perm: 'contributions', main: 'nama_klien', sub: ['judul_buku', 'tanggal', 'biaya'], fields: [F('tanggal', 'Tanggal', { type: 'date' }), F('nama_klien', 'Nama klien', { required: true }), F('judul_buku', 'Judul buku'), F('biaya', 'Biaya (Rupiah)', { inputmode: 'numeric' }), F('status_keuangan', 'Status keuangan'), F('waktu', 'Waktu')] }
};
function dataView(kind) {
  const cfg = DATA[kind];
  if (!cfg) return page('Halaman tidak ditemukan');
  const edit = can(cfg.perm + '.edit');
  const out = h('div', {});
  let q = '', p = 1;
  const open = async rec => {
    const d = dialog((rec.id ? 'Ubah ' : 'Tambah ') + cfg.title.toLowerCase(), form(cfg.fields.map(f => field(f.label, f.name, rec[f.name], f.opt || {})), 'Simpan', async (data, key) => {
      await api(kind + '.save', Object.assign(data, { id: rec.id, versi: rec.versi }), key); d.close(); snack('Tersimpan.'); load();
    }));
    if (kind === 'publishers' && rec.id) {
      const all = await api('publishers.list', { all: true });
      d.append(h('h2', {}, 'Gabungkan nama ganda'), form([field('Pindahkan semua buku ke', 'to_id', '', { options: all.items.filter(x => x.id !== rec.id).map(x => [x.id, x.nama]), required: true })], 'Gabungkan dan hapus nama ini',
        async (data, key) => { const r = await api('publishers.merge', { from_id: rec.id, to_id: data.to_id }, key); d.close(); snack(`Digabung. ${r.moved} buku dipindahkan.`); load(); }));
    }
  };
  const load = async () => {
    try {
      const d = await api(kind + '.list', { q, page: p });
      out.replaceChildren(h('p', {}, `${d.total} data`), h('ul', { class: 'list' }, d.items.map(r => h('li', {}, h(edit ? 'button' : 'div', { class: 'item', type: edit && 'button', onclick: edit && (() => open(r)) },
        h('b', {}, r[cfg.main] || '-'), h('span', { class: 'meta' }, cfg.sub.map(k => r[k]).filter(Boolean).join(' · ')))))), pager(d, n => { p = n; load(); }) || '');
      announce(`${d.total} data`);
    } catch (e) { out.replaceChildren(h('p', { class: 'error', role: 'alert' }, e.message)); }
  };
  load();
  return page(cfg.title, h('form', { role: 'search', onsubmit: e => { e.preventDefault(); q = e.target.elements.q.value; p = 1; load(); } }, field('Cari', 'q', '', { type: 'search' }),
    h('div', { class: 'actions' }, button('Cari', null, '', 'submit'), edit && button('Tambah', () => open({}), 'primary'))), out);
}

async function usersView() {
  const [users, vols] = await Promise.all([api('users.list'), api('volunteers.list', { all: true })]);
  const names = vols.items.map(v => [v.id, v.nama]);
  const roles = State.roles;
  const showPassword = pw => dialog('Password sementara', h('p', {}, 'Catat dan serahkan kepada pengguna. Password ini tidak ditampilkan lagi.'), h('p', {}, h('code', { style: 'font-size:18px' }, pw)));
  const done = msg => { snack(msg); route(); };
  const pending = users.filter(u => u.account_status === 'MENUNGGU').map(u => {
    const role = field('Role untuk ' + u.full_name, 'role', 'PEMBACA', { options: roles });
    const act = async (a, msg) => { try { await api(a, { id: u.id, role: role.querySelector('select').value }, crypto.randomUUID()); done(msg); } catch (e) { snack(e.message, true); } };
    return h('li', { class: 'item' }, h('b', {}, u.full_name), h('p', {}, `${u.email} · daftar ${u.created_at.slice(0, 10)}`), role,
      h('div', { class: 'actions' }, button('Tolak', () => act('users.reject', 'Akun ditolak.'), 'danger'), button('Setujui', () => act('users.approve', 'Akun disetujui.'), 'primary')));
  });
  const edit = u => {
    const d = dialog('Kelola ' + u.full_name, form([
      field('Role', 'role', u.role || 'PEMBACA', { options: roles }),
      field('Status akun', 'account_status', u.account_status === 'AKTIF' ? 'AKTIF' : 'NONAKTIF', { options: ['AKTIF', 'NONAKTIF'] }),
      field('Terhubung ke relawan', 'relawan_id', u.relawan_id, { options: names })
    ], 'Simpan', async (data, key) => { await api('users.update', Object.assign(data, { id: u.id }), key); d.close(); done('Akun diperbarui.'); }),
      u.username && button('Reset password', async () => { try { const r = await api('users.resetPassword', { id: u.id }, crypto.randomUUID()); d.close(); showPassword(r.temporary_password); } catch (e) { snack(e.message, true); } }));
  };
  const add = () => {
    const d = dialog('Akun baru', form([field('Nama lengkap', 'full_name', '', { required: true }), field('Username', 'username', '', { required: true }), field('Role', 'role', 'PEMBACA', { options: roles }), field('Terhubung ke relawan', 'relawan_id', '', { options: names })],
      'Buat akun', async (data, key) => { const r = await api('users.create', data, key); d.close(); if (r.temporary_password) showPassword(r.temporary_password); route(); }));
  };
  return page('Akun pengguna', h('h2', {}, 'Menunggu persetujuan'), pending.length ? h('ul', { class: 'list' }, pending) : h('p', {}, 'Tidak ada akun yang menunggu.'),
    h('h2', {}, 'Semua akun'), h('p', {}, button('Tambah akun', add, 'primary')),
    h('ul', { class: 'list' }, users.filter(u => u.account_status !== 'MENUNGGU').map(u => h('li', {}, h('button', { class: 'item', type: 'button', onclick: () => edit(u) }, h('b', {}, u.full_name), h('span', { class: 'meta' }, [u.username || u.email, u.role, u.account_status].filter(Boolean).join(' · ')))))));
}
async function auditView(p = 1) {
  const d = await api('audit.list', { page: p });
  const main = document.getElementById('main');
  return page('Log audit', h('ul', { class: 'list' }, d.items.map(a => h('li', { class: 'item' }, h('b', {}, a.aksi + (a.status === 'GAGAL' ? ' (gagal)' : '')), h('span', { class: 'meta' }, `${a.pengguna} · ${new Date(a.waktu).toLocaleString('id-ID')}`)))),
    pager(d, async n => main.replaceChildren(...(await auditView(n)).filter(Boolean))));
}
async function systemView() {
  const [b, hd] = await Promise.all([api('backup.status'), api('helpdesk.public')]);
  return page('Backup dan Help Desk',
    h('p', {}, 'Backup terakhir: ' + (b.terakhir ? new Date(b.terakhir).toLocaleString('id-ID') : 'belum pernah')),
    button('Backup sekarang', async e => { const t = e.currentTarget; t.disabled = true; try { await api('backup.run', {}, crypto.randomUUID()); snack('Backup dibuat.'); route(); } catch (x) { snack(x.message, true); t.disabled = false; } }),
    h('h2', {}, 'Help Desk'), form([field('Nomor WhatsApp, diawali 62', 'wa', hd.wa, { inputmode: 'numeric' })], 'Simpan', async (d, key) => { await api('helpdesk.save', d, key); snack('Tersimpan.'); }));
}
function setTheme(t) {
  Store.set('tema', t, true);
  document.documentElement.dataset.theme = t === 'sistem' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
}
function moreView() {
  const theme = field('Tema', 'tema', Store.get('tema') || 'sistem', { options: [['sistem', 'Ikuti sistem'], ['light', 'Terang'], ['dark', 'Gelap']] });
  theme.querySelector('select').addEventListener('change', e => setTheme(e.target.value || 'sistem'));
  const links = [
    ['Penerbit', '#/data/publishers', can('books.view')], ['Dewey', '#/data/dewey', can('books.view')], ['Relawan', '#/data/volunteers', can('volunteers.view')],
    ['Pesanan', '#/data/orders', can('orders.view')], ['Kontribusi klien', '#/data/contributions', can('contributions.view')],
    ['Akun pengguna', '#/akun', isSuper()], ['Log audit', '#/audit', isSuper()], ['Backup dan Help Desk', '#/sistem', isSuper()], ['Ganti password', '#/password', State.user.has_password]];
  return page('Lainnya', h('p', {}, `${State.user.full_name} · ${State.user.role}`),
    h('ul', { class: 'list' }, links.filter(l => l[2]).map(l => h('li', {}, h('a', { class: 'item', href: l[1] }, l[0])))),
    h('h2', {}, 'Tampilan'), theme, button('Keluar', logout, 'danger'), h('p', { class: 'meta' }, 'Versi ' + CONFIG.VERSI));
}
