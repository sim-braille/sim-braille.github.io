# Katalog Buku Braille

- `backend/` Google Apps Script (API dan database di Google Spreadsheet)
- `frontend/` aplikasi web (PWA), untuk GitHub Pages atau hosting statis lain
- `tests/` uji backend (`node tests/backend.test.js`)
- `docs/` PRD dan TRD

Jangan pernah memasukkan data, file CSV, atau file .mdb ke repositori.

## Memasang

### 1. Backend
Gunakan akun Google khusus dengan **verifikasi 2 langkah** aktif.

1. Pasang Node.js, lalu `npm i -g @google/clasp` dan `clasp login`.
2. Aktifkan Apps Script API di https://script.google.com/home/usersettings
3. Di folder `backend/`: `clasp create --type standalone --title "Katalog Braille"`, lalu `clasp push -f`.
4. Di editor Apps Script, jalankan fungsi `setup` dan beri izin. Lihat log: password sementara `superadmin` muncul sekali.
5. Jalankan `ujiArgon2`. **Targetnya di bawah 3000 ms.** Jika lebih lambat atau galat memori, jangan lanjut ke pemakaian nyata; hashing perlu dipindah ke layanan terpisah atau pakai login Google saja.
6. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Salin URL yang berakhiran `/exec`.

"Anyone" berarti alamat API bisa dipanggil siapa saja, tetapi data hanya keluar setelah sesi dan izin diperiksa. Spreadsheet dan folder backup jangan dibagikan.

### 2. Frontend
1. Isi `API_URL` di `frontend/config.js`.
2. Unggah isi folder `frontend/` ke GitHub Pages.
3. Buka situsnya, masuk sebagai `superadmin`, ganti password.

### 3. Login Google (opsional)
1. Di Google Cloud Console buat OAuth Client ID jenis Web application. Authorized JavaScript origins: alamat situs Anda (tanpa path).
2. Di Apps Script > Project Settings > Script properties, tambahkan `GOOGLE_CLIENT_ID`.

Akun Google baru berstatus MENUNGGU sampai disetujui di menu Lainnya > Akun pengguna.

## Migrasi dari Access
Lakukan percobaan dulu pada salinan.

1. Simpan salinan asli .mdb. Jalankan `SELECT COUNT(*)` pada `tbl_buku` dan `tblPesanan`, catat hasilnya.
2. Ekspor tiap tabel ke CSV UTF-8 dengan baris judul kolom.
3. Impor tiap CSV ke sheet baru di spreadsheet database, **matikan "Convert text to numbers, dates, and formulas"**. Nama sheet: `raw_tbl_buku`, `raw_Paste_Errors`, `raw_PENERBIT`, `raw_Dewey`, `raw_tblRelawan`, `raw_tblPesanan`, `raw_KLIEN_CONTRIBUTION`.
4. `raw_Paste_Errors` harus punya baris judul F1 sampai F10.
5. Jalankan `migrasiPeriksa`. Jika ada kolom tidak ditemukan, tambahkan nama kolom asli Anda ke `PETA` di `Migrate.js`.
6. Jalankan `migrasiJalankan`. Jika waktu habis, jalankan lagi: yang sudah masuk dilewati.
7. Cocokkan jumlah baris, total halaman, dan total biaya; periksa sampel 100 baris. Tinjau nomor bentrok dari Beranda.
8. Setelah rekonsiliasi, hapus sheet `raw_*`.

## Pemulihan dari backup
Backup harian ada di folder Drive "Backup Buku Braille" (disimpan 30 hari). Untuk memulihkan: buka salinan yang dipilih, lalu ganti Script property `SPREADSHEET_ID` dengan ID salinan itu.

## Merilis perubahan
Naikkan `VERSI` di `config.js` dan nama `CACHE` di `service-worker.js`. Backend: `clasp push`, lalu buat versi baru pada deployment yang sama.

## Perbedaan dari TRD
- Role dan izin ditulis di `Config.js`, bukan di sheet terpisah.
- Katalog tidak disimpan di perangkat (tidak ada snapshot luring), demi keamanan data.
- Ekspor berupa CSV (bisa dibuka di Spreadsheet). PDF lewat "Cetak atau PDF", hanya halaman daftar yang sedang tampil.

## Yang belum diuji
- Berjalan di Apps Script dan Google sungguhan (uji memakai tiruan di Node).
- Waktu Argon2id di Apps Script dan beban 10 pengguna serentak.
- Migrasi dengan data asli.
- NVDA, TalkBack, VoiceOver, dan zoom 200%. Pemeriksaan otomatis axe tidak menggantikan uji ini.
