const State = { user: null, choices: {}, roles: [], helpdesk: '' };
const can = p => !!State.user && (State.user.permissions.includes('*') || State.user.permissions.includes(p));
const isSuper = () => State.user && State.user.role === 'SUPER_ADMIN';

async function api(action, payload, key) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  let out;
  try {
    const res = await fetch(CONFIG.API_URL, {
      method: 'POST', redirect: 'follow', signal: ctrl.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, payload: payload || {}, token: Store.get('token'), idempotency_key: key })
    });
    out = await res.json();
  } catch (e) {
    throw new Error(key ? 'Belum pasti tersimpan. Tekan Simpan lagi dengan isian yang sama.' : 'Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.');
  } finally { clearTimeout(timer); }
  if (out.success) return out.data;
  const err = new Error(out.error.message);
  err.code = out.error.code;
  if ((err.code === 'SESSION_EXPIRED' || err.code === 'AUTH_REQUIRED') && State.user) {
    State.user = null; Store.clearSession(); location.hash = '#/masuk'; snack(err.message, true);
  }
  throw err;
}
