(() => {
const $ = s => document.querySelector(s), isi = $('#isi');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => Number(n || 0).toLocaleString('id-ID');
const STAGES = ['Proses Ketik','Koreksi','Cetak Jilid','Selesai','Tertunda'];
const ROLES = ['Administrator','Operator Pengetik','Korektor','Viewer'];
let sesi = JSON.parse(localStorage.getItem('sesi') || 'null'), installer;

const say = (t, salah) => { const p = $('#pesan'); p.textContent = t; p.hidden = !t; p.className = salah ? 'salah' : ''; };
async function api(action, data) {
  let r;
  try { r = await (await fetch(API_URL, {method:'POST', headers:{'Content-Type':'text/plain'}, body:JSON.stringify({action, data, token:sesi?.token})})).json(); }
  catch { throw new Error('Server tidak dapat dihubungi. Periksa koneksi, lalu coba lagi.'); }
  if (!r.ok) { if (r.error === 'SESI_HABIS') { keluar(); throw new Error('Sesi berakhir. Silakan masuk lagi.'); } throw new Error(r.error); }
  return r.data;
}
const run = async f => { try { await f(); } catch (e) { say(e.message, true); } };
function keluar() { localStorage.removeItem('sesi'); sesi = null; location.hash = '#masuk'; }
const tema = t => { localStorage.setItem('tema', t); document.documentElement.dataset.theme = t; };
tema(localStorage.getItem('tema') || 'system');

const table = (head, rows) => `<div class="tabel"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${head.length}">Belum ada data.</td></tr>`}</table></div>`;
const opts = (list, v) => list.map(x => { const [val, text] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(text)}</option>`; }).join('');
const input = (k, label, v = '', type = 'text', extra = '') => `<label>${label}<input name="${k}" type="${type}" value="${esc(v)}" ${extra}></label>`;
const select = (k, label, list, v) => `<label>${label}<select name="${k}">${opts(list, v)}</select></label>`;
const data = f => Object.fromEntries(new FormData(f));
const onSubmit = (sel, f) => $(sel).addEventListener('submit', e => { e.preventDefault(); const b = e.submitter; if (b) b.disabled = true; say(''); run(() => f(data(e.target), e.target)).finally(() => { if (b) b.disabled = false; }); });
const onClick = (sel, f) => $(sel).addEventListener('click', e => { const b = e.target.closest('button'); if (b) run(() => f(b)); });
const sum = (rows, key, val) => rows.reduce((o, r) => (o[r[key] || '-'] = (o[r[key] || '-'] || 0) + val(r), o), {});

const pages = {
  async masuk() {
    isi.innerHTML = `<h1>Masuk</h1><form id="in" class="grid">${input('email','Email','','email','required')}${input('password','Kata sandi','','password','required')}<button class="utama">Masuk</button></form>
    <h2>Daftar akun baru</h2><form id="reg" class="grid">${input('nama','Nama lengkap','','text','required')}${input('email','Email','','email','required')}${input('password','Kata sandi (min. 8 karakter)','','password','required minlength="8"')}${select('role','Peran',ROLES.slice(1))}<button>Ajukan akun</button></form>`;
    onSubmit('#in', async d => { sesi = await api('login', d); localStorage.setItem('sesi', JSON.stringify(sesi)); location.hash = '#katalog'; });
    onSubmit('#reg', async (d, f) => { await api('register', d); f.reset(); say('Pendaftaran terkirim. Tunggu persetujuan Administrator.'); });
  },
  async katalog(ok) {
    const all = await api('list'); if (!ok()) return;
    let tahap = '';
    isi.innerHTML = `<h1>Katalog buku</h1><div id="rail" class="rail"></div><div class="baris"><input id="q" type="search" aria-label="Cari buku" placeholder="Cari judul, nomor, pengarang">${sesi.role !== 'Viewer' ? '<a class="btn utama" href="#form">Tambah buku</a>' : ''}</div><div id="list"></div><div id="rekap"></div>`;
    const draw = () => {
      $('#rail').innerHTML = STAGES.map(s => `<button data-s="${s}" aria-pressed="${s === tahap}"><b>${all.filter(r => r.status === s).length}</b>${s}</button>`).join('');
      const q = $('#q').value.toLowerCase();
      const rows = all.filter(r => (!tahap || r.status === tahap) && `${r.judul} ${r.nomor} ${r.pengarang}`.toLowerCase().includes(q)).reverse();
      $('#list').innerHTML = table(['Nomor','Judul','Kategori','Hal. awas / Braille','Status'], rows.map(r => [esc(r.nomor), `<a class="btn" href="#form/${esc(r.id)}">${esc(r.judul)}</a><br>${esc(r.pengarang)}`, esc(r.kategori), `${num(r.halawas)} / ${num(r.halbrl)}`, esc(r.status)]));
    };
    onClick('#rail', b => { tahap = tahap === b.dataset.s ? '' : b.dataset.s; draw(); });
    $('#q').addEventListener('input', draw); draw();
    const jadi = all.filter(r => r.tgljadi).map(r => ({...r, bulan:r.tgljadi.slice(0,7), tahun:r.tgljadi.slice(0,4)}));
    const bar = (title, o) => { const max = Math.max(1, ...Object.values(o)); return `<h2>${title}</h2>` + table(['Periode','Jumlah',''], Object.keys(o).sort().map(k => [esc(k), num(o[k]), `<meter max="${max}" value="${o[k]}"></meter>`])); };
    const awas = sum(jadi,'tahun',r => +r.halawas || 0), brl = sum(jadi,'tahun',r => +r.halbrl || 0), judul = sum(all,'pengetik',() => 1), hal = sum(all,'pengetik',r => +r.halbrl || 0);
    $('#rekap').innerHTML = bar('Judul selesai per bulan', sum(jadi.filter(r => r.status === 'Selesai'),'bulan',() => 1)) +
      '<h2>Halaman per tahun</h2>' + table(['Tahun','Awas','Braille'], Object.keys(awas).sort().map(t => [esc(t), num(awas[t]), num(brl[t])])) +
      '<h2>Produksi pengetik</h2>' + table(['Pengetik','Judul','Halaman Braille'], Object.keys(judul).map(p => [esc(p), judul[p], num(hal[p])]));
  },
  async form(ok, id) {
    const [master, all] = await Promise.all([api('master'), api('list')]); if (!ok()) return;
    const i = all.findIndex(r => r.id === id), r = all[i] || {};
    const pick = (k, label, grup) => { const l = master.filter(m => m.grup === grup && m.status === 'Aktif').map(m => grup === 'dewey' ? [m.kode, `${m.kode} ${m.nama}`] : [m.nama, m.nama]); if (r[k] && !l.some(x => x[0] === r[k])) l.push([r[k], r[k]]); return select(k, label, l, r[k]); };
    const t = (k, label, type, extra) => input(k, label, r[k], type, extra);
    const edit = sesi.role !== 'Viewer';
    isi.innerHTML = `<h1>${r.id ? 'Ubah buku ' + esc(r.nomor) : 'Buku baru'}</h1><form id="f"><fieldset ${edit ? '' : 'disabled'} class="grid">
    <input type="hidden" name="id" value="${esc(r.id)}">${t('nomor','Nomor katalog (kosongkan agar otomatis)')}${t('judul','Judul','text','required')}${t('subjudul','Subjudul')}${t('pengarang','Pengarang')}${t('penerbit','Penerbit')}${t('cetakan','Cetakan')}${t('thnterbit','Tahun terbit','number')}${pick('dewey','Dewey','dewey')}${pick('kategori','Kategori','kategori')}${pick('jenis','Jenis','jenis')}${pick('status','Status','status')}${t('halawas','Halaman awas','number','min="0"')}${t('halbrl','Halaman Braille','number','min="0"')}${t('pengetik','Pengetik')}${t('penyalin','Penyalin / korektor')}${pick('formathal','Format halaman','format_hal')}${pick('jenistulisan','Jenis tulisan','jenis_tulisan')}${pick('formatcetakan','Format cetakan','format_cetakan')}${t('tgljadi','Tanggal jadi','date')}${t('kebi','Nama atau tautan berkas KEBI')}<label>Keterangan<textarea name="keterangan">${esc(r.keterangan)}</textarea></label></fieldset>
    <div class="baris">${edit ? '<button class="utama">Simpan buku</button>' : ''}<a class="btn" href="#katalog">Kembali</a>${all[i-1] ? `<a class="btn" href="#form/${esc(all[i-1].id)}">Sebelumnya</a>` : ''}${i >= 0 && all[i+1] ? `<a class="btn" href="#form/${esc(all[i+1].id)}">Berikutnya</a>` : ''}</div></form>
    ${r.id && sesi.role === 'Administrator' ? '<div class="baris" id="hapus"><button class="bahaya">Hapus buku ini</button></div>' : ''}`;
    onSubmit('#f', async d => { const s = await api('save', d); if (r.id) await render(); else location.hash = '#form/' + s.id; say('Buku disimpan.'); });
    if ($('#hapus')) onClick('#hapus', async () => { if (confirm(`Hapus "${r.judul}"?`)) { await api('remove', {id:r.id}); location.hash = '#katalog'; } });
  },
  async master(ok) {
    const all = await api('master'); if (!ok()) return;
    const groups = ['dewey','kategori','jenis','status','format_hal','jenis_tulisan','format_cetakan'];
    isi.innerHTML = `<h1>Master data</h1><p>Isi kode yang sudah ada untuk mengubah opsinya.</p><form id="m" class="grid">${select('grup','Kelompok',groups)}${input('kode','Kode','','text','required')}${input('nama','Nama','','text','required')}${select('status','Status',['Aktif','Nonaktif'])}<button class="utama">Simpan opsi</button></form><div id="list"></div>`;
    const g = $('#m [name=grup]');
    const draw = () => $('#list').innerHTML = table(['Kode','Nama','Status',''], all.filter(m => m.grup === g.value).map(m => [esc(m.kode), esc(m.nama), esc(m.status), `<button class="bahaya" data-k="${esc(m.kode)}">Hapus</button>`]));
    g.addEventListener('change', draw); draw();
    onSubmit('#m', async d => { await api('masterSave', d); const j = all.findIndex(m => m.grup === d.grup && m.kode === d.kode); if (j < 0) all.push(d); else all[j] = d; draw(); say('Opsi disimpan.'); });
    onClick('#list', async b => { if (!confirm('Hapus opsi ini?')) return; await api('masterRemove', {grup:g.value, kode:b.dataset.k}); all.splice(all.findIndex(m => m.grup === g.value && m.kode === b.dataset.k), 1); draw(); });
  },
  async laporan(ok) {
    const y = new Date().getFullYear();
    isi.innerHTML = `<h1>Laporan produksi</h1><div class="baris">${select('t','Tahun jadi',[['','Semua'],...[y+1,y,y-1,y-2].map(n => [String(n), String(n)])],String(y))}<button id="csv">Unduh CSV (Excel)</button><button id="cetak">Cetak / PDF</button></div><div id="list"></div>`;
    let rows = [], seq = 0;
    const head = ['Kategori','Jenis','Judul','Hal. awas','Hal. Braille','Selesai'];
    const cells = r => [r.kategori, r.jenis, r.judul, r.halawas, r.halbrl, r.selesai];
    const load = async () => { const n = ++seq; const res = await api('report', {tahun:$('[name=t]').value}); if (n !== seq || !ok()) return; rows = res; $('#list').innerHTML = table(head, rows.map(r => cells(r).map(esc))); };
    $('[name=t]').addEventListener('change', () => run(load));
    $('#cetak').onclick = () => print();
    $('#csv').onclick = () => { const q = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeffsep=;\n' + [head, ...rows.map(cells)].map(r => r.map(q).join(';')).join('\n')], {type:'text/csv'})); a.download = 'laporan-braille.csv'; a.click(); };
    await load();
  },
  async user(ok) {
    const all = await api('users'); if (!ok()) return;
    isi.innerHTML = `<h1>Pengguna</h1><div id="list">${table(['Nama','Email','Peran','Status','Aksi'], all.map(u => [esc(u.nama), esc(u.email), `<select aria-label="Peran ${esc(u.nama)}" data-e="${esc(u.email)}">${opts(ROLES,u.role)}</select>`, esc(u.status), `<button data-e="${esc(u.email)}" data-s="${u.status === 'Aktif' ? 'Nonaktif' : 'Aktif'}">${u.status === 'Menunggu' ? 'Setujui akun' : u.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button> <button data-e="${esc(u.email)}">Reset sandi</button>`]))}</div>`;
    onClick('#list', async b => {
      if (b.dataset.s) { await api('userSet', {email:b.dataset.e, status:b.dataset.s}); await render(); }
      else if (confirm('Reset kata sandi ' + b.dataset.e + '?')) say(`Kata sandi sementara untuk ${b.dataset.e}: ${await api('userReset', {email:b.dataset.e})}`);
    });
    $('#list').addEventListener('change', e => run(async () => { await api('userSet', {email:e.target.dataset.e, role:e.target.value}); say('Peran disimpan.'); }));
  },
  async pengaturan() {
    isi.innerHTML = `<h1>Pengaturan</h1><div class="baris">${select('tema','Tema',[['system','Ikuti perangkat'],['light','Terang'],['dark','Gelap']],localStorage.getItem('tema'))}<button id="pasang">Pasang aplikasi</button><button id="out">Keluar</button></div><h2>Ubah kata sandi</h2><form id="pw" class="grid">${input('lama','Kata sandi lama','','password','required')}${input('baru','Kata sandi baru','','password','required minlength="8"')}<button class="utama">Ubah kata sandi</button></form>`;
    $('[name=tema]').onchange = e => tema(e.target.value);
    $('#pasang').onclick = () => installer ? installer.prompt() : say('Buka menu browser, lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama".');
    $('#out').onclick = keluar;
    onSubmit('#pw', async (d, f) => { await api('password', d); f.reset(); say('Kata sandi diubah.'); });
  }
};
let versi = 0;
async function render() {
  let [page, id] = location.hash.slice(1).split('/');
  if (!sesi) page = 'masuk'; else if (!pages[page] || page === 'masuk') page = 'katalog';
  const role = sesi?.role, menu = !sesi ? [] : [['katalog','Katalog'],['form','Buku baru',role !== 'Viewer'],['laporan','Laporan',['Administrator','Operator Pengetik'].includes(role)],['master','Master data',role === 'Administrator'],['user','Pengguna',role === 'Administrator'],['pengaturan','Pengaturan']].filter(m => m[2] !== false);
  $('#menu').innerHTML = menu.map(([k, t]) => `<a href="#${k}" ${k === page ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  const n = ++versi;
  isi.replaceChildren(); isi.textContent = 'Memuat…';
  await run(() => pages[page](() => n === versi, id));
}
addEventListener('hashchange', () => { say(''); render(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
render();
})();
