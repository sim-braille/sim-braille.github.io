v5# Cara unggah
1. Spreadsheet baru > Ekstensi > Apps Script. Tempel `backend/Code.gs`, jalankan `setup` sekali, catat kata sandi admin di Log.
2. Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone). Salin URL `/exec`.
3. Tempel URL itu ke `config.js`.
4. Unggah semua berkas kecuali folder `backend` ke GitHub Pages, Netlify, atau hosting HTTPS lain.

Mode offline hanya membuka tampilan; data tetap memerlukan internet.
