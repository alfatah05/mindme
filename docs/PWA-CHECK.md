# PWA-CHECK — uji instal dan offline (Stage 11)

Target: MindMe bisa diinstal dan berjalan 100% offline tanpa perubahan UI. Service worker hanya aktif pada build produksi (`npm run dev` sengaja tanpa SW).

## 1. Build dan preview

```bash
npm run build
npm run preview
```

Yang harus terlihat di akhir `npm run build`:

```
PWA v0.21.x
mode      generateSW
precache  28 entries (± 1.1 MiB)
files generated
  dist/sw.js
  dist/workbox-*.js
```

`npm run preview` mencetak alamat lokal dan alamat jaringan (`--host`). Buka alamat lokalnya di Chrome.

## 2. Uji offline (Chrome DevTools)

1. Buka aplikasi, tunggu 2–3 detik.
2. DevTools → **Application → Service workers**: `sw.js` berstatus **activated and is running**.
3. **Application → Manifest**: nama MindMe, 3 ikon (192, 512, maskable 512), tidak ada error/peringatan.
4. **Application → Cache storage**: ada cache `workbox-precache-v2-…` berisi index.html, assets/*.js, *.css, fonts/*.woff2, icons/*.png, manifest.webmanifest.
5. Check In satu habit (data masuk IndexedDB).
6. **Network** → pilih **Offline** → reload (Ctrl+R / Cmd+R).
7. Harus tetap tampil penuh: 6 kartu habit, check-in tadi masih ada, font Inter (bukan font sistem), ikon tampil.
8. Masih offline, buka setiap halaman: Notes, Mood, Reminders, More → Analyze, Recap, Profile, Edit profile. Semua berjalan dan grafik tampil.
9. Tab Network (filter "All"): tidak ada request berstatus gagal, dan tidak ada domain selain localhost.
10. Kembalikan Network ke **No throttling**.

### Uji update diam-diam

1. Ubah teks kecil (mis. komentar di satu file), `npm run build`, biarkan preview tetap jalan (atau jalankan ulang).
2. Reload tab aplikasi sekali. SW baru terpasang lalu halaman dimuat ulang otomatis, tanpa banner/tombol.
3. Application → Service workers: hanya ada satu SW aktif; cache precache lama terhapus.

## 3. Uji instal

Instal perlu HTTPS (kecuali `localhost`). Untuk HP pakai hosting HTTPS (shared hosting, Netlify, GitHub Pages) atau tunnel HTTPS. Folder `dist/` bisa diunggah ke subfolder mana saja karena `base: './'` dan HashRouter.

### Android (Chrome)

1. Buka URL HTTPS aplikasi.
2. Menu ⋮ → **Install app** / **Add to Home screen**.
3. Ikon MindMe muncul di layar utama (ikon maskable, tidak terpotong).
4. Buka dari ikon: tampil standalone (tanpa bilah alamat), latar hitam, orientasi potret.
5. Aktifkan Airplane mode → tutup aplikasi dari recent apps → buka lagi dari ikon: tetap berjalan dengan data yang sama.

### iOS (Safari)

1. Buka URL HTTPS di **Safari** (bukan Chrome iOS).
2. Tombol Share → **Add to Home Screen** → Add.
3. Ikon memakai `apple-touch-icon.png` (180×180), judul "MindMe".
4. Buka dari ikon: layar penuh, status bar transparan di atas latar hitam (safe-area tetap rapi seperti mockup).
5. Aktifkan Airplane mode → tutup aplikasi (swipe up) → buka lagi: tetap berjalan.
6. Catatan iOS: data PWA di Home Screen terpisah dari data di tab Safari. Bila aplikasi tidak dibuka beberapa minggu, iOS bisa menghapus penyimpanan situs; pakai More → Copy data as JSON untuk cadangan.

## 4. Periksa tidak ada URL eksternal di dist

Jalankan setelah `npm run build`.

### bash (macOS / Linux / Git Bash)

```bash
grep -rhoE "https?://[a-zA-Z0-9./_-]+" dist --exclude=*.png --exclude=*.ico --exclude=*.woff2 | sort | uniq -c
```

### Windows PowerShell

```powershell
Get-ChildItem dist -Recurse -File -Include *.js,*.css,*.html,*.webmanifest |
  Select-String -Pattern 'https?://[a-zA-Z0-9./_-]+' -AllMatches |
  ForEach-Object { $_.Matches.Value } | Group-Object | Sort-Object Count -Descending | Format-Table Count, Name
```

Hasil yang **boleh** muncul (bukan request jaringan, hanya teks di dalam kode library):

- `http://www.w3.org/2000/svg`, `/1999/xhtml`, `/1999/xlink`, `/XML/1998/namespace`, `/1998/Math/MathML` (namespace SVG/XML)
- `https://reactjs.org/docs/error-decoder.html` (teks pesan error React)
- `https://bit.ly/wb-precache`, `http://bit.ly/2kdckMn`, `https://tinyurl.com/y2uuvskb` (teks pesan error Workbox/Dexie)

Yang **tidak boleh** muncul: `fonts.googleapis.com`, `fonts.gstatic.com`, CDN (`unpkg`, `jsdelivr`, `cdnjs`), atau API apa pun.

## 5. Ukuran precache

Ukuran saat Stage 11 (sekitar 28 entri, ±1.16 MiB tanpa kompresi):

| Bagian | Ukuran kira-kira |
|---|---|
| `assets/index-*.js` (React, Dexie, aplikasi) | 355 KB (gzip 117 KB) |
| `assets/index-*.css` (mockup.css + fonts.css) | 28 KB |
| `fonts/Inter-*.woff2` (5 berat) | 580 KB |
| `icons/*` (192, 512, maskable, apple-touch, favicon) | 230 KB |
| `sw.js`, `workbox-*.js`, `workbox-window` | ±30 KB |
| `index.html`, `manifest.webmanifest` | < 2 KB |

- Unduhan pertama sekali saja; berikutnya hanya file yang berubah (hash nama file berubah).
- Batas per file `maximumFileSizeToCacheInBytes` = 3 MB. Bila build memperingatkan "will not be precached", file itu terlalu besar.
- Foto profil dan semua data tidak masuk precache; disimpan di IndexedDB.
