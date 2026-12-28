function saveSession(r, remember) {
  Store.clearSession();
  Store.set('token', r.token, remember);
  State.user = null;
}
const showPasswordToggle = () => h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: e => { e.target.closest('form').querySelectorAll('[autocomplete$=password]').forEach(p => { p.type = e.target.checked ? 'text' : 'password'; }); } }), 'Lihat password');
function loginView() {
  const help = h('p', {});
  const f = form([
    field('Username', 'username', '', { required: true, autocomplete: 'username' }),
    field('Password', 'password', '', { required: true, type: 'password', autocomplete: 'current-password', maxlength: 128 }),
    showPasswordToggle(),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'remember' }), 'Ingat saya 30 hari')
  ], 'Masuk', async data => {
    try {
      const r = await api('auth.login', { username: data.username, password: data.password, remember: data.remember, device: navigator.userAgent });
      saveSession(r, data.remember); await start();
    } catch (e) {
      if (e.code === 'ACCOUNT_PENDING') location.hash = '#/menunggu'; else throw e;
    }
  });
  api('helpdesk.public').then(r => { if (r.wa) help.append(h('a', { href: 'https://wa.me/' + r.wa, rel: 'noreferrer', target: '_blank' }, 'Hubungi Help Desk lewat WhatsApp')); }).catch(() => {});
  return h('div', { class: 'center card' }, h('h1', {}, 'Katalog Buku Braille'), h('p', {}, 'Masuk untuk melanjutkan.'), f, h('p', {}, 'Belum punya akun? ', h('a', { href: '#/daftar' }, 'Daftar')), help);
}
function registerView() {
  return h('div', { class: 'center card' }, h('h1', {}, 'Daftar akun'), h('p', {}, 'Akun baru bisa dipakai setelah disetujui Super Admin.'),
    form([
      field('Nama lengkap', 'full_name', '', { required: true, autocomplete: 'name' }),
      field('Username', 'username', '', { required: true, autocomplete: 'username' }),
      field('Password, minimal 12 karakter', 'password', '', { required: true, type: 'password', autocomplete: 'new-password', maxlength: 128 }),
      field('Ulangi password', 'password2', '', { required: true, type: 'password', autocomplete: 'new-password', maxlength: 128 }),
      showPasswordToggle()
    ], 'Daftar', async d => {
      if (d.password !== d.password2) throw new Error('Kedua password tidak sama.');
      await api('auth.register', { full_name: d.full_name, username: d.username, password: d.password });
      location.hash = '#/menunggu';
    }, link('Kembali', '#/masuk')));
}
function pendingView() {
  return h('div', { class: 'center card' }, h('h1', {}, 'Menunggu persetujuan'), h('p', {}, 'Akun Anda menunggu persetujuan. Coba masuk lagi setelah disetujui.'), link('Ke halaman masuk', '#/masuk'));
}
function passwordView(forced) {
  const has = State.user.has_password;
  return h('div', { class: 'center card' }, h('h1', {}, 'Ganti password'), forced && h('p', {}, 'Ganti password sementara sebelum melanjutkan.'),
    form([
      has && field('Password lama', 'old_password', '', { required: true, type: 'password', autocomplete: 'current-password' }),
      field('Password baru, minimal 12 karakter', 'new_password', '', { required: true, type: 'password', autocomplete: 'new-password', maxlength: 128 })
    ], 'Simpan', async (d, key) => { State.user = (await api('auth.changePassword', d, key)).user; snack('Password diganti.'); location.hash = '#/beranda'; route(); },
      forced ? button('Keluar', logout) : link('Batal', '#/lainnya')));
}
async function logout() {
  try { await api('auth.logout'); } catch (e) { /* tetap keluar */ }
  State.user = null; Store.clearSession(); location.hash = '#/masuk'; route();
}
