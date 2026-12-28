// Data katalog dan data pribadi tidak disimpan di perangkat. Hanya token, tema, dan draf form.
const Store = {
  get(k) { try { return sessionStorage.getItem(k) || localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v, keep) { try { (keep ? localStorage : sessionStorage).setItem(k, v); } catch (e) { /* diabaikan */ } },
  del(k) { try { sessionStorage.removeItem(k); localStorage.removeItem(k); } catch (e) { /* diabaikan */ } },
  clearSession() { const theme = this.get('tema'); try { sessionStorage.clear(); localStorage.clear(); } catch (e) { /* diabaikan */ } if (theme) this.set('tema', theme, true); }
};
