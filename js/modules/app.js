let navSeq = 0;
function renderNav(name) {
  const nav = document.getElementById('nav');
  nav.hidden = !State.user || State.user.must_change_password;
  const items = [['beranda', 'Beranda', 'house', true], ['katalog', 'Katalog', 'book', true], ['tambah', 'Tambah', 'plus-circle', can('books.create')], ['produksi', 'Produksi', 'list-check', can('production.view')], ['lainnya', 'Lainnya', 'three-dots', true]];
  nav.replaceChildren(...items.filter(i => i[3]).map(([id, label, ic]) => h('a', { href: '#/' + id, 'aria-current': id === name && 'page' }, icon(ic), label)));
}
async function route() {
  const seq = ++navSeq;
  const main = document.getElementById('main');
  const [name, arg] = location.hash.replace(/^#\//, '').split('/');
  document.querySelectorAll('dialog').forEach(d => d.close());
  let view;
  try {
    if (!State.user) view = () => name === 'menunggu' ? pendingView() : name === 'daftar' ? registerView() : loginView();
    else if (State.user.must_change_password) view = () => passwordView(true);
    else view = () => ({
      beranda: homeView, katalog: catalogView, buku: () => detailView(arg), tambah: () => bookFormView(), ubah: () => bookFormView(arg),
      produksi: productionView, lainnya: moreView, data: () => dataView(arg), akun: usersView, audit: () => auditView(), sistem: systemView, password: () => passwordView(false)
    }[name] || homeView)();
    renderNav(name || 'beranda');
    main.setAttribute('aria-busy', 'true');
    const out = await view();
    if (seq !== navSeq) return;
    main.replaceChildren(...[out].flat().filter(Boolean));
    main.focus();
  } catch (e) {
    if (seq === navSeq && State.user) main.replaceChildren(h('p', { class: 'error', role: 'alert' }, e.message), button('Coba lagi', route));
  } finally { if (seq === navSeq) main.removeAttribute('aria-busy'); }
}
async function start() {
  if (Store.get('token')) {
    try { Object.assign(State, await api('app.bootstrap')); }
    catch (e) { if (e.code) Store.clearSession(); else snack(e.message, true); }
  }
  if (State.user && ['', '#/masuk', '#/menunggu', '#/daftar'].includes(location.hash)) history.replaceState(null, '', '#/beranda');
  route();
}
setTheme(Store.get('tema') || 'sistem');
addEventListener('hashchange', route);
document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); document.getElementById('main').focus(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('service-worker.js');
start();
