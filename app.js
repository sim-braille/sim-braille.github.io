(() => {
const page = document.currentScript.dataset.page, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sesi = JSON.parse(localStorage.getItem('sesi') || sessionStorage.getItem('sesi') || 'null');
if (page !== 'login' && !sesi) return location.replace('index.html');
if (page === 'login' && sesi) return location.replace('katalog.html');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => (+n || 0).toLocaleString('id-ID');
const ROLES = ['Administrator','Operator Pengetik','Korektor','Viewer'], admin = sesi?.role === 'Administrator', edit = sesi?.role !== 'Viewer', lapor = admin || sesi?.role === 'Operator Pengetik';
const hide = (...e) => e.forEach(x => x && (x.style.display = 'none'));
const byText = (t, sel = 'button,a') => $$(sel).filter(e => e.textContent.includes(t));
const keluar = () => { localStorage.removeItem('sesi'); sessionStorage.removeItem('sesi'); location.href = 'index.html'; };
function say(t, salah) {
  let p = $('#toast'); if (!p) { p = document.body.appendChild(document.createElement('p')); p.id = 'toast'; p.setAttribute('role', 'status'); }
  p.textContent = t; p.style.cssText = `position:fixed;right:16px;bottom:16px;z-index:99;max-width:90vw;padding:12px 16px;border-radius:12px;font-weight:600;background:${salah ? '#FEE2E2;color:#7F1D1D' : '#DCFCE7;color:#14532D'}`;
}
async function api(action, data) {
  let r;
  try { r = await (await fetch(API_URL, {method:'POST', headers:{'Content-Type':'text/plain'}, body:JSON.stringify({action, data, token:sesi?.token})})).json(); }
  catch { throw new Error('Server tidak dapat dihubungi. Periksa koneksi, lalu coba lagi.'); }
  if (!r.ok) { if (r.error === 'SESI_HABIS') keluar(); throw new Error(r.error); }
  return r.data;
}
const run = async f => { try { await f(); } catch (e) { say(e.message, true); } };
const on = (el, f, ev = 'click') => el && el.addEventListener(ev, e => { e.preventDefault(); run(() => f(e)); });
const td = c => `<td class="px-4 py-3">${c}</td>`, rows = (l, n) => l.map(r => `<tr class="border-b">${r.map(td).join('')}</tr>`).join('') || `<tr><td class="px-4 py-3" colspan="${n}">Belum ada data.</td></tr>`;
const BTN = 'class="rounded border px-3 py-2 font-semibold"';
const opts = (l, v) => l.map(x => { const [a, b] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`; }).join('');
const val = (label, v) => { const e = $$('main span, main strong').find(x => !x.children.length && x.textContent.trim().startsWith(label)); if (e?.nextElementSibling) e.nextElementSibling.textContent = v; };
const card = t => $$('main h2, main h3').find(h => h.textContent.includes(t))?.closest('[class*="border"]');
const csv = (name, data) => { const q = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeffsep=;\n' + data.map(r => r.map(q).join(';')).join('\n')], {type:'text/csv'})); a.download = name; a.click(); };
let installer; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });
const tema = t => { localStorage.setItem('tema', t); document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)); };
tema(localStorage.getItem('tema') || 'system');
// HURUF KAPITAL, kecuali email, username, sandi, kode master, tautan KEBI
addEventListener('input', e => { const el = e.target; if (e.isComposing || !el.matches('input[type=text],input[type=search],input:not([type]),textarea') || /mail|user|sandi|pass|pw|login|kode|kebi|endpoint/i.test(el.id + el.name)) return; const a = el.selectionStart, b = el.selectionEnd, up = el.value.toUpperCase(); if (up !== el.value) { el.value = up; el.setSelectionRange(a, b); } }, true);

// kerangka bersama; fitur tanpa backend disembunyikan
hide($('#notifBtn'), $('#helpDeskWidget'), $('#btnEditProfile'), $('#btnStartTour'), $('#avatarUploadInput')?.closest('label'), ...byText('Help Desk'), ...byText('Unggah Avatar', 'button,label'));
if (!admin) hide(...$$('aside a[href="master.html"],aside a[href="user.html"]'));
if (!lapor) hide(...$$('aside a[href="laporan.html"]'));
byText('Pasang').forEach(b => on(b, () => installer ? installer.prompt() : say('Buka menu browser, lalu pilih "Instal aplikasi".')));
$$('span').filter(e => e.textContent.trim() === 'Petugas Katalog').forEach(e => e.textContent = sesi.nama);
on($('#profileBtn'), () => $('#profileMenu').classList.toggle('hidden'));
[['Pagi','light'],['Malam','dark'],['Sistem','system']].forEach(([l, t]) => $$('#profileMenu button').filter(b => b.textContent.includes(l)).forEach(b => on(b, () => tema(t))));
$$('#profileMenu button, #profileMenu a').filter(b => b.textContent.includes('Keluar')).forEach(b => on(b, keluar));
const modal = $('#passwordEditModal'), tutup = () => modal.classList.add('hidden');
on($('#btnEditPassword'), () => { modal.classList.remove('hidden'); $('#pw_current').focus(); });
on($('#pwCloseBtn'), tutup); on($('#pwCancelBtn'), tutup);
on($('#passwordEditForm'), async () => { if ($('#pw_new').value !== $('#pw_confirm').value) throw new Error('Konfirmasi kata sandi belum cocok.'); await api('password', {lama:$('#pw_current').value, baru:$('#pw_new').value}); $('#passwordEditForm').reset(); tutup(); say('Kata sandi diubah.'); }, 'submit');
addEventListener('click', e => { const b = e.target.closest('button'); if (b && /password|sandi/i.test(b.getAttribute('aria-label') || '')) { const i = b.parentElement.querySelector('input'); if (i) i.type = i.type === 'password' ? 'text' : 'password'; } });

const pages = {
  login() {
    const tab = daftar => { $('#formLogin').classList.toggle('hidden', daftar); $('#formRegister').classList.toggle('hidden', !daftar); $('#tabLogin').setAttribute('aria-selected', !daftar); $('#tabRegister').setAttribute('aria-selected', daftar); };
    on($('#tabLogin'), () => tab(false)); on($('#tabRegister'), () => tab(true));
    $('#loginPw').value = ''; const user = $('#formLogin input:not([type=password]):not([type=checkbox])'); user.value = ''; user.id ||= 'loginEmail';
    $('#regPwConfirm').closest('form').querySelector('[type=submit], button:last-of-type').insertAdjacentHTML('beforebegin', `<label class="block">Pengajuan Role<select id="regRole" class="w-full rounded border p-2 bg-transparent">${opts(ROLES.slice(1))}</select></label>`);
    on($('#formLogin'), async () => { const s = await api('login', {email:user.value, password:$('#loginPw').value}); ($('#rememberMe').checked ? localStorage : sessionStorage).setItem('sesi', JSON.stringify(s)); location.href = 'katalog.html'; }, 'submit');
    on($('#formRegister'), async () => { if ($('#regPw').value !== $('#regPwConfirm').value) throw new Error('Konfirmasi kata sandi belum cocok.'); await api('register', {nama:$('#regName').value, email:$('#regEmail').value, password:$('#regPw').value, role:$('#regRole').value}); $('#formRegister').reset(); tab(false); say('Pendaftaran terkirim. Tunggu persetujuan Administrator.'); }, 'submit');
  },
  async katalog() {
    const [all, master] = await Promise.all([api('list'), api('master')]);
    const n = (...s) => all.filter(r => s.includes(r.status)).length, names = (g, l) => opts([['', l], ...master.filter(m => m.grup === g).map(m => [m.nama, m.nama])]);
    const year = String(new Date().getFullYear());
    val('Total Judul Terdaftar', num(all.length) + ' Judul'); val('Selesai Cetak', num(n('Selesai'))); val('Proses Ketik', num(n('Proses Ketik','Koreksi'))); val('Total Halaman Braille', num(all.reduce((a, r) => a + (+r.halbrl || 0), 0)));
    if (!edit) hide(...$$('main a[href="form.html"]')); if (!admin) hide(...$$('main a[href="master.html"],main a[href="user.html"]')); if (!lapor) hide(...$$('main a[href="laporan.html"]'));
    $('#filterKategori').innerHTML = $('#chartFilterKategori').innerHTML = names('kategori', 'Semua Kategori'); $('#filterStatus').innerHTML = names('status', 'Semua Status'); $('#chartFilterJenis').innerHTML = names('jenis', 'Semua Jenis');
    let hal = 0;
    const info = $('#catalogCountInfo'), prev = byText('Sebelumnya', 'main button')[0], next = byText('Berikutnya', 'main button')[0];
    const draw = () => {
      const q = $('#searchCatalog').value.toLowerCase(), k = $('#filterKategori').value, s = $('#filterStatus').value;
      const f = all.filter(r => (!k || r.kategori === k) && (!s || r.status === s) && `${r.judul} ${r.nomor} ${r.pengarang}`.toLowerCase().includes(q)).reverse(), last = Math.max(0, Math.ceil(f.length / 10) - 1);
      hal = Math.max(0, Math.min(hal, last));
      $('#catalogBody').innerHTML = rows(f.slice(hal * 10, hal * 10 + 10).map(r => [esc(r.nomor), `<b>${esc(r.judul)}</b><br><small>${esc(r.pengarang)}</small>`, esc(r.dewey), esc(r.kategori), `${num(r.halawas)} / ${num(r.halbrl)}`, esc(r.status), `<a ${BTN} href="form.html?id=${encodeURIComponent(r.id)}" aria-label="Buka ${esc(r.judul)}">Buka</a>`]), 7);
      info.textContent = `${f.length} buku, halaman ${hal + 1} dari ${last + 1}`;
    };
    ['searchCatalog','filterKategori','filterStatus'].forEach(i => $('#' + i).addEventListener('input', () => { hal = 0; draw(); }));
    on(prev, () => { hal--; draw(); }); on(next, () => { hal++; draw(); }); [prev, next].forEach(b => b && (b.disabled = false)); draw();
    const bar = (v, max, l) => `<div style="flex:1;height:100%;display:flex;flex-direction:column;justify-content:end;text-align:center"><span>${v}</span><div class="bg-light-primary dark:bg-dark-primary" style="height:${v / max * 75}%"></div><span>${l}</span></div>`;
    const month = Array(12).fill(0); all.forEach(r => r.tgljadi.startsWith(year) && month[+r.tgljadi.slice(5, 7) - 1]++);
    const mc = card('per Bulan'); if (mc) mc.innerHTML = `<h2 class="font-bold">Judul Selesai per Bulan (${year})</h2><div style="display:flex;gap:6px;height:200px">${month.map((v, i) => bar(v, Math.max(1, ...month), 'Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' ')[i])).join('')}</div>`;
    const tahun = () => {
      const k = $('#chartFilterKategori').value, j = $('#chartFilterJenis').value, y = {};
      all.filter(r => r.tgljadi && (!k || r.kategori === k) && (!j || r.jenis === j)).forEach(r => { const x = y[r.tgljadi.slice(0, 4)] ||= [0, 0]; x[0] += +r.halawas || 0; x[1] += +r.halbrl || 0; });
      $('#yearlyPagesChart').innerHTML = Object.keys(y).sort().map(t => `<p>${esc(t)}: Awas ${num(y[t][0])}, Braille ${num(y[t][1])}</p>`).join('') || '<p>Belum ada tanggal jadi.</p>';
    };
    $('#chartFilterKategori').onchange = $('#chartFilterJenis').onchange = tahun; tahun();
    const p = {}; all.forEach(r => { const x = p[r.pengetik || '-'] ||= {n:0, h:0, k:new Set, j:new Set}; x.n++; x.h += +r.halbrl || 0; x.k.add(r.kategori); x.j.add(r.jenis); });
    const t = $$('main tbody')[1]; if (t) t.innerHTML = rows(Object.entries(p).map(([nama, x]) => [esc(nama), x.n, esc([...x.k].join(', ')), esc([...x.j].join(', ')), num(x.h)]), 5);
    byText('Pengetik Aktif', 'main span').forEach(e => e.textContent = `${Object.keys(p).length} Pengetik`);
  },
  async form() {
    const [all, master] = await Promise.all([api('list'), api('master')]);
    const id = new URLSearchParams(location.search).get('id'), i = all.findIndex(r => r.id === id), r = all[i] || {};
    const G = {dewey:'dewey', kategori:'kategori', jenis:'jenis', status:'status', formathal:'format_hal', jenistulisan:'jenis_tulisan', formatcetakan:'format_cetakan'};
    const fields = $$('#brailleForm [id^=f_]');
    fields.forEach(el => { const k = el.id.slice(2); if (G[k]) { const l = master.filter(m => m.grup === G[k] && m.status === 'Aktif').map(m => k === 'dewey' ? [m.kode, `${m.kode} ${m.nama}`] : [m.nama, m.nama]); if (r[k] && !l.some(x => x[0] === r[k])) l.push([r[k], r[k]]); el.innerHTML = opts(l, r[k]); } else el.value = r[k] || ''; el.disabled = !edit; });
    $('#f_id').readOnly = true; hide($('#saveBanner'));
    $('#recordStatusBadge').textContent = r.id ? 'Rekam #' + r.id : 'Rekam Baru'; $('#recordCounter').textContent = r.id ? `Rekam ${i + 1} dari ${all.length}` : `${all.length} rekam`;
    const simpan = async () => { if (!edit) return; const d = Object.fromEntries(fields.map(el => [el.id.slice(2), el.value])); const s = await api('save', d); if (r.id) say('Data produksi disimpan.'); else location.href = 'form.html?id=' + s.id; };
    on($('#btnSimpan'), simpan); on($('#brailleForm'), simpan, 'submit');
    on($('#btnTambah'), () => location.href = 'form.html'); on($('#btnEdit'), () => $('#f_judul').focus()); on($('#btnBatal'), () => location.reload());
    on($('#btnHapus'), async () => { if (confirm(`Hapus "${r.judul}"?`)) { await api('remove', {id:r.id}); location.href = 'katalog.html'; } });
    byText('Tutup Form').forEach(b => on(b, () => location.href = 'katalog.html'));
    if (!edit) hide($('#btnSimpan'), $('#btnTambah'), $('#btnEdit'), $('#btnBatal')); if (!admin || !r.id) hide($('#btnHapus'));
    [['Awal', 0], ['Sebelum', i - 1], ['Sesudah', i < 0 ? -1 : i + 1], ['Akhir', all.length - 1]].forEach(([k, t]) => { const b = $('#nav' + k); b.disabled = !all[t] || t === i; on(b, () => location.href = 'form.html?id=' + all[t].id); });
  },
  async master() {
    let [all, books] = await Promise.all([api('master'), api('list')]), g = 'dewey';
    const G = {dewey:['Dewey','dewey'], kategori:['Kategori','kategori'], jenis:['Jenis','jenis'], status:['Status','status'], format_hal:['Format Halaman','formathal'], jenis_tulisan:['Jenis Tulisan','jenistulisan'], format_cetakan:['Format Cetakan','formatcetakan']};
    const draw = () => {
      $('#masterTabs').innerHTML = Object.entries(G).map(([k, v]) => `<button ${BTN} data-g="${k}" aria-pressed="${k === g}" style="${k === g ? 'background:#123C35;color:#fff' : ''}">${v[0]} (${all.filter(m => m.grup === k).length})</button>`).join('');
      $('#activeGroupTitle').textContent = 'Master Data: ' + G[g][0];
      const q = $('#searchMaster').value.toLowerCase();
      $('#masterBody').innerHTML = rows(all.filter(m => m.grup === g && `${m.kode} ${m.nama}`.toLowerCase().includes(q)).map(m => [esc(m.kode), esc(m.nama), books.filter(b => b[G[g][1]] === (g === 'dewey' ? m.kode : m.nama)).length + ' buku', esc(m.status), `<button ${BTN} data-e="${esc(m.kode)}">Ubah</button> <button ${BTN} data-h="${esc(m.kode)}">Hapus</button>`]), 5);
    };
    on($('#masterTabs'), e => { const b = e.target.closest('[data-g]'); if (b) { g = b.dataset.g; draw(); } });
    on($('#masterBody'), async e => { const d = e.target.dataset; if (d.e) { const m = all.find(x => x.grup === g && x.kode === d.e); ['kode','nama','status'].forEach(k => $('#m_' + k).value = m[k]); } else if (d.h && confirm('Hapus opsi ini?')) { await api('masterRemove', {grup:g, kode:d.h}); all = await api('master'); draw(); } });
    on($('#addMasterForm'), async () => { await api('masterSave', {grup:g, kode:$('#m_kode').value, nama:$('#m_nama').value, status:$('#m_status').value}); all = await api('master'); $('#addMasterForm').reset(); draw(); say('Opsi disimpan.'); }, 'submit');
    $('#searchMaster').oninput = draw; draw();
  },
  async laporan() {
    const master = await api('master'), [t, k, j] = $$('main select'), y = new Date().getFullYear(), some = (g, l) => opts([['', l], ...master.filter(m => m.grup === g).map(m => [m.nama, m.nama])]);
    t.innerHTML = opts([['', 'Semua'], ...[y, y - 1, y - 2].map(String)], String(y)); k.innerHTML = some('kategori', 'Semua Kategori'); j.innerHTML = some('jenis', 'Semua Jenis');
    let all = [], f = [];
    const draw = () => {
      f = all.filter(r => (!k.value || r.kategori === k.value) && (!j.value || r.jenis === j.value));
      const sum = key => num(f.reduce((a, r) => a + r[key], 0));
      val('Total Judul', sum('judul') + ' Judul'); val('Total Hal. Awas', sum('halawas')); val('Total Hal. Braille', sum('halbrl')); val('Akumulasi Halaman Awas', sum('halawas') + ' Hal.'); val('Akumulasi Halaman Braille', sum('halbrl') + ' Hal.');
      $('main tbody').innerHTML = rows(f.map(r => [esc(r.kategori), esc(r.jenis), r.judul, num(r.halawas), num(r.halbrl), r.selesai + ' judul']), 6);
    };
    const load = async () => { all = await api('report', {tahun:t.value}); draw(); };
    t.onchange = () => run(load); k.onchange = j.onchange = draw;
    const x = $('#btnExportExcel'); x.textContent = 'Unduh Excel (CSV)';
    on(x, () => csv('laporan-braille.csv', [['Kategori','Jenis','Judul','Hal. Awas','Hal. Braille','Selesai'], ...f.map(r => [r.kategori, r.jenis, r.judul, r.halawas, r.halbrl, r.selesai])])); on($('#btnExportPdf'), () => print());
    await load();
  },
  async user() {
    const tab = rbac => { $('#panelUsers').classList.toggle('hidden', rbac); $('#panelRbac').classList.toggle('hidden', !rbac); };
    on($('#tabUsers'), () => tab(false)); on($('#tabRbac'), () => tab(true)); hide($('#btnTambahUser'), $('#btnSaveRbac'));
    $$('#panelRbac input').forEach(c => c.disabled = true);
    const antre = card('Menunggu Persetujuan'), body = $('#panelUsers tbody');
    const b = (u, s, l) => `<button ${BTN} data-e="${esc(u.email)}" data-s="${s}">${l}</button>`;
    const draw = async () => {
      const all = await api('users'), w = all.filter(u => u.status === 'Menunggu');
      antre.innerHTML = `<h2 class="font-bold">Menunggu Persetujuan (${w.length})</h2>` + (w.map(u => `<p class="py-2">${esc(u.nama)}, ${esc(u.email)}, ${esc(u.role)} ${b(u, 'Aktif', 'ACC User')} ${b(u, 'Nonaktif', 'Tolak')}</p>`).join('') || '<p>Tidak ada permintaan.</p>');
      body.innerHTML = rows(all.filter(u => u.status !== 'Menunggu').map(u => [esc(u.nama), esc(u.email), `<select aria-label="Role ${esc(u.nama)}" data-e="${esc(u.email)}" class="rounded border p-2 bg-transparent">${opts(ROLES, u.role)}</select>`, esc(u.status), `${b(u, u.status === 'Aktif' ? 'Nonaktif' : 'Aktif', u.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan')} <button ${BTN} data-e="${esc(u.email)}">Reset Password</button>`]), 5);
    };
    on($('#panelUsers'), async e => { const d = e.target.closest('button')?.dataset; if (!d?.e) return; if (d.s) await api('userSet', {email:d.e, status:d.s}); else if (confirm('Reset kata sandi ' + d.e + '?')) return say(`Kata sandi sementara: ${await api('userReset', {email:d.e})}`); await draw(); });
    body.addEventListener('change', e => run(async () => { await api('userSet', {email:e.target.dataset.e, role:e.target.value}); say('Role disimpan.'); }));
    await draw();
  },
  pengaturan() { hide($('#btnConvertAllUppercase')?.closest('div'), $('#btnSaveSettings')); $$('main input[type=text], main input[type=url]').forEach(i => hide(i.closest('label') || i.parentElement)); }
};
run(async () => { await pages[page](); document.body.classList.add('siap'); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
