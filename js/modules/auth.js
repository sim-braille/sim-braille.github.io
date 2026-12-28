function saveSession(r, remember) {
  Store.clearSession();
  Store.set('token', r.token, remember);
  State.user = null;
}
function loginView() {
  const gbox = h('div', {});
  const help = h('p', {});
  const f = form([
    field('Username', 'username', '', { required: true, autocomplete: 'username' }),
    field('Password', 'password', '', { required: true, type: 'password', autocomplete: 'current-password', maxlength: 128 }),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: e => { const p = e.target.closest('form').elements.password; p.type = e.target.checked ? 'text' : 'password'; } }), 'Lihat password'),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'remember' }), 'Ingat saya 30 hari')
  ], 'Masuk', async data => {
    const r = await api('auth.login', { username: data.username, password: data.password, remember: data.remember, device: navigator.userAgent });
    saveSession(r, data.remember); await start();
  });
  api('helpdesk.public').then(r => { if (r.wa) help.append(h('a', { href: 'https://wa.me/' + r.wa, rel: 'noreferrer', target: '_blank' }, 'Hubungi Help Desk lewat WhatsApp')); }).catch(() => {});
  googleButton(gbox, f);
  return h('div', { class: 'center card' }, h('h1', {}, 'Katalog Buku Braille'), h('p', {}, 'Masuk untuk melanjutkan.'), f, gbox, help);
}
async function googleButton(box, f) {
  try {
    const n = await api('auth.nonce');
    if (!n.client_id) return;
    const render = () => {
      google.accounts.id.initialize({ client_id: n.client_id, nonce: n.nonce, callback: async res => {
        try {
          const remember = f.elements.remember.checked;
          const r = await api('auth.google', { credential: res.credential, remember, device: navigator.userAgent });
          saveSession(r, remember); await start();
        } catch (e) {
          if (e.code === 'ACCOUNT_PENDING') location.hash = '#/menunggu';
          else { snack(e.message, true); googleButton(box, f); }
        }
      } });
      box.replaceChildren();
      google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'id' });
    };
    if (window.google && google.accounts) render();
    else document.head.append(h('script', { src: 'https://accounts.google.com/gsi/client', async: true, onload: render }));
  } catch (e) { /* login password tetap tersedia */ }
}
function pendingView() {
  return h('div', { class: 'center card' }, h('h1', {}, 'Menunggu persetujuan'), h('p', {}, 'Akun Anda menunggu persetujuan. Coba masuk lagi setelah disetujui.'), link('Keluar', '#/masuk'));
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
