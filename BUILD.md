# MindMe — Dokumentasi Build

Dokumen ini menjelaskan stack, keputusan arsitektur, isi tiap folder dan file, pemetaan dari mockup ke kode, dan hal-hal yang wajib dipertahankan. Dibaca bersama:

- `docs/reference/MindMe.html` — mockup. **Sumber kebenaran visual dan perilaku.**
- `docs/reference/MindMe-spec.md` — spec. **Sumber kebenaran aturan data dan edge case.**
- `PROMPTS.md` — prompt bertahap (Stage 0–13) untuk **AI chat** (AI hanya menulis kode; kamu yang menyalin file, menjalankan perintah, dan melapor error). `docs/API.md` dipakai sebagai ingatan antar stage.

Kalau ada konflik: UI dan perilaku → mockup menang. Aturan data, rumus, edge case → spec menang.

---

## 1. Tujuan dan aturan emas

1. Hasil akhir **harus sama persis** dengan mockup: piksel, warna, radius, jarak, tipografi, animasi, urutan elemen, teks, toast, dan perilaku interaksi. UI ini sudah disepakati; tidak boleh "diperbaiki", dimodernisasi, atau disederhanakan.
2. Semua fitur, halaman, dan menu di mockup dan spec §3 harus berfungsi.
3. **Full offline**: tidak ada request jaringan saat runtime (font, ikon, script semua lokal). Data di IndexedDB.
4. **SPA + PWA** sekarang, **Capacitor** nanti tanpa menulis ulang UI.

### Strategi kesamaan UI (paling penting)

Mockup ditulis dengan string HTML + CSS global. Cara paling aman supaya hasilnya identik:

- **CSS diekstrak otomatis dan verbatim** oleh `scripts/extract-mockup.mjs` (`npm run extract`) ke `src/styles/mockup.css` (satu file, urutan cascade asli utuh). Tidak ada yang mengetik ulang CSS, jadi tidak ada risiko salah salin. Nama class dipertahankan: `.card`, `.chk`, `.tile`, `.sheet`, dst. Blok `<style>` pertama di mockup adalah wrapper viewer (reset `html`/`body` terang + padding safe-area) dan dipisah ke `mockup-host.css` yang **tidak diimpor**.
- **Ikon (objek `P`) juga diekstrak otomatis** ke `src/components/iconPaths.ts` (39 ikon).
- **Struktur DOM dan nama class** pada komponen React dibuat sama dengan HTML yang dihasilkan fungsi `*HTML()` di mockup (atribut `style`, `aria-*`, urutan anak, ikon SVG).
- Karena itu **tidak memakai Tailwind, CSS Modules, atau UI library**. Itu sengaja: semuanya akan mengubah hasil render atau menambah risiko selisih.
- Path SVG ikon (objek `P` di mockup) disalin verbatim ke `iconPaths.ts`. Perhatikan: beberapa angka di mockup tertulis seperti `2.800`, biarkan apa adanya.

---

## 2. Stack

| Kebutuhan | Pilihan | Alasan |
|---|---|---|
| Build tool | **Vite 6** | cepat, standar Capacitor |
| UI | **React 18 + TypeScript (strict)** | ekosistem terbesar, contoh Capacitor melimpah |
| Routing | **react-router-dom 6, `HashRouter`** | SPA tanpa rewrite server; jalan di shared hosting, PWA, dan WebView Capacitor |
| State UI | **Zustand** | state ringan (sort, range, sheet, draft, confirm) tanpa boilerplate |
| Data | **Dexie 4 (IndexedDB) + dexie-react-hooks** | offline, kapasitas besar (foto, log setahun+), `useLiveQuery` reaktif |
| PWA | **vite-plugin-pwa (Workbox)** | precache semua aset, autoUpdate, manifest |
| Test | **Vitest + jsdom + fake-indexeddb** | tes rumus (streak, rasio, next reminder) dan repo |
| Tanggal | helper sendiri + `Intl` | sama persis dengan mockup; tanpa date-fns |
| Chart | SVG buatan sendiri | sama persis dengan mockup; tanpa library chart |
| Native (Stage 12) | **Capacitor 6/7**: `@capacitor/core`, `cli`, `ios`, `android`, `haptics`, `local-notifications`, `share`, `splash-screen`, `status-bar` | haptic, notifikasi terjadwal, share |

Yang **sengaja tidak dipakai**: Tailwind, UI kit, framer-motion, library chart, date-fns, Redux, React Query, backend apa pun.

---

## 3. Keputusan arsitektur

1. **HashRouter + `base: './'`** — URL `index.html#/notes`. Tidak butuh konfigurasi server, aman di subfolder hosting dan di Capacitor.
2. **Tab dan sub halaman = route.** Sheet, menu, toast = state UI (Zustand), bukan route. Sheet ditutup juga dengan `Esc` dan klik scrim.
3. **Tidak ada animasi pindah halaman** (spec §2). Pindah tab mengganti isi dan scroll ke atas (`#main.scrollTo(0,0)`).
4. **Lapisan repository.** UI tidak pernah menyentuh Dexie langsung; semua lewat `src/repo/*`. Nanti Dexie bisa diganti SQLite (`@capacitor-community/sqlite`) tanpa mengubah UI.
5. **Domain murni.** `src/domain/*` berisi fungsi murni (tanpa React, tanpa Dexie). Fungsi menerima data (habit + log) sebagai argumen, sehingga mudah dites. Rumus mengikuti spec §5 dan hasil harus sama dengan mockup.
6. **Reaktivitas** lewat `useLiveQuery`. Hindari render ulang seluruh halaman untuk hal yang di mockup tidak merender ulang (toggle switch, countdown reminder, dial mood, auto-grow textarea).
7. **Hari ini** lewat hook `useToday` (ganti hari tengah malam + saat `visibilitychange`), meniru mockup yang merender ulang saat tab kembali aktif.
8. **Satu pintu platform.** Haptic, notifikasi, share, clipboard lewat `src/platform/*` dengan fallback web.
9. **Data awal**: pada instalasi pertama, DB diisi data contoh persis seperti mockup (`seed.ts`), karena mockup yang disepakati menampilkan data tersebut. Fitur "Reset to sample data" tetap ada (spec §5.8 menyarankan menggantinya di produk akhir; ikuti mockup sekarang, tandai sebagai TODO di `docs`).
10. **Migrasi lama**: jika ada `localStorage['habitgrid.v1']` (dari mockup), diimpor ke Dexie sekali. Nama key `habitgrid.v1` sengaja tidak diganti: itu nama lama di mockup dan dibutuhkan untuk membaca data lama.

### Catatan perbaikan spec yang diterapkan atau ditunda

- Rasio hari yang dibagi hanya habit yang sudah ada pada hari itu (spec §5.4, catatan perbaikan): **ditunda** supaya angka sama dengan mockup. Pasang di belakang satu fungsi `habitsActiveOn(d)` di `metrics.ts` sehingga mudah dinyalakan nanti.
- Semua poin spec §8 (belum ada di mockup) **tidak dikerjakan** kecuali tertulis di stage.

---

## 4. Struktur folder

```
mindme/
├─ BUILD.md                  dokumen ini
├─ PROMPTS.md                prompt bertahap untuk AI
├─ README.md                 ringkasan singkat
├─ package.json              dependensi dan script
├─ vite.config.ts            Vite + PWA + Vitest
├─ tsconfig.json             TypeScript strict, alias @/ -> src/
├─ capacitor.config.ts       konfigurasi Capacitor (dipakai Stage 12)
├─ index.html                shell HTML, meta PWA/iOS, viewport-fit=cover
├─ .nvmrc / .gitignore / .prettierrc
├─ docs/reference/           MindMe.html + MindMe-spec.md (taruh manual)
├─ public/
│  ├─ icons/                 icon PWA (192, 512, maskable, apple-touch)
│  └─ fonts/                 Inter .woff2 self-host
└─ src/
   ├─ main.tsx, App.tsx, vite-env.d.ts
   ├─ app/  styles/  domain/  db/  repo/  store/  hooks/  platform/  components/  features/  test/
```

### Isi tiap file

#### Root
| File | Isi |
|---|---|
| `package.json` | Script: `dev`, `build` (tsc + vite), `preview`, `typecheck`, `test`. |
| `vite.config.ts` | `base: './'`, plugin React, `VitePWA` (autoUpdate, manifest, precache `js,css,html,svg,png,woff2`, `navigateFallback`), konfigurasi Vitest (jsdom + fake-indexeddb). |
| `index.html` | Meta viewport `viewport-fit=cover`, theme-color hitam, meta iOS standalone, link apple-touch-icon. Background hitam inline supaya tidak berkedip putih. |
| `capacitor.config.ts` | `appId`, `appName`, `webDir: 'dist'`, background hitam. |

#### `src/app/`
| File | Isi |
|---|---|
| `router.tsx` | Route: `/` (habits), `/notes`, `/notes/folder/:id`, `/notes/edit/:id?`, `/mood`, `/reminders`, `/more`, `/more/analyze`, `/more/recap`, `/profile`, `/more/edit-profile`. Meniru `SUBT` dan `tabOf()` di mockup (asal navigasi untuk tombol kembali). |
| `AppShell.tsx` | `.app > main.scroller#main > #stage`, TabBar, dockfade, Toast, layer sheet dan menu; mengatur class `body.nodock` dan `body.prof` (meniru `paintProfile()`). |
| `routes.ts` | Konstanta path dan helper `go()`, `back()`, penyimpanan `from`. |

#### `src/styles/`
| File | Isi |
|---|---|
| `fonts.css` | `@font-face` Inter self-host (ditulis di Stage 1). |
| `mockup.css` | **Seluruh CSS mockup, verbatim, hasil ekstraksi otomatis.** Berisi token `:root`, semua komponen, `@keyframes`, dan `prefers-reduced-motion`. Jangan diedit; jangan ditambah CSS baru kecuali terpaksa. |
| `mockup-host.css` | Wrapper viewer dari mockup. **Tidak diimpor.** Hanya arsip. |

`main.tsx` mengimpor `fonts.css` lalu `mockup.css`.

#### `scripts/`
`extract-mockup.mjs`: membaca `docs/reference/MindMe.html`, menulis `mockup.css`, `mockup-host.css`, dan `iconPaths.ts`. Jalankan ulang (`npm run extract`) bila mockup berubah.

#### `src/domain/` (murni, dites)
| File | Isi (nama fungsi sama dengan mockup bila ada) |
|---|---|
| `types.ts` | Tipe data. |
| `constants.ts` | `PICK`, `COLORS`, `MN`, `MC`, `TAGS`, `DL`, `DN`, kunci storage lama. |
| `dates.ts` | `pad, tk, addD, mid, parseK, T`, formatter Intl. |
| `metrics.ts` | `cnt, isDone, streak, bestStreak, total, ratioDay, rateRange, eachDay`. |
| `analyze.ts` | `periodFor, points, sumRange, avgRange, xLabel, valColor, lerpC`. |
| `recap.ts` | `LV`, `recapColor`, agregasi tahunan, teks share. |
| `mood.ts` | `moodOf, mix`, rekap mood. |
| `reminders.ts` | `atOf, fmtCD, whenTxt, freqTxt, nextRem, remSub`. |
| `habitSort.ts` | Sort default / streak / todo. |
| `__tests__/*` | Vitest untuk rumus kritis. |

#### `src/db/`
| File | Isi |
|---|---|
| `schema.ts` | Tipe record Dexie. |
| `db.ts` | `class MindMeDB extends Dexie`, `version(1).stores({ ... })` (lihat §6). |
| `seed.ts` | `mulberry`, `seed`, `extras` identik dengan mockup (RNG deterministik) agar data contoh sama. |
| `migrateLegacy.ts` | Impor `localStorage['habitgrid.v1']` dan JSON ekspor. |
| `bootstrap.ts` | Dijalankan sebelum render pertama: DB kosong → seed, atau migrasi lama. |

#### `src/repo/`
`habitRepo`, `noteRepo`, `folderRepo`, `moodRepo`, `reminderRepo`, `settingsRepo`, `profileRepo`, `dataRepo` — operasi pada spec §7. Setiap fungsi `async`, tidak mengandung logika tampilan.

#### `src/store/` dan `src/hooks/`
- `uiStore.ts`: state sementara yang di mockup ada di objek `ui` (`sort, range, off, year, sel, nsort, folder, back, confirm, draft, sheet, intro, pop, mx`).
- `toastStore.ts`: pesan toast + timer 1,9 dtk.
- `useLive`, `useToday`, `useTick` (15 dtk), `useEscape`, `useAutoGrow`.

#### `src/platform/`
`platform.ts` (`isNative()`), `haptics.ts`, `notifications.ts`, `share.ts`, `clipboard.ts`. Di web: `navigator.vibrate(12)`, Clipboard API, Web Share bila ada. Stage 12 menambah implementasi Capacitor melalui dynamic import agar build web tidak membutuhkan paketnya.

#### `src/components/` (dipakai lintas fitur)
`Icon`, `iconPaths`, `Flame`, `TopBar`, `TabBar`, `Toast`, `Menu`, `Sheet`, `SheetHeader`, `Switch`, `Segmented`, `Stepper`, `Ring`, `Heatmap`, `Avatar`, `ColorDots`, `ConfirmButton`.

#### `src/features/`
| Folder | Layar (spec §3) |
|---|---|
| `habits/` | 3.1 Habits, 3.2 Habit detail, 3.3 New/Edit habit |
| `notes/` | 3.8 Notes, folder, editor, sheet folder |
| `mood/` | 3.9 Mood (picker, dial, This week) |
| `reminders/` | 3.10 Reminders (event, routine, sheet) |
| `analyze/` | 3.4 Analyze |
| `recap/` | 3.5 Recap + Mood recap |
| `profile/` | 3.11 Profile dan Edit profile |
| `more/` | 3.6 More |

---

## 5. Pemetaan mockup → kode

| Mockup | Kode React |
|---|---|
| `P`, `ic()` | `components/iconPaths.ts`, `Icon.tsx` |
| `seed()`, `extras()`, `fill()`, `fresh()` | `db/seed.ts`, `db/migrateLegacy.ts` |
| `load()`, `save()`, `S` | `db/db.ts` + `repo/*` + `useLiveQuery` |
| `ui` | `store/uiStore.ts` |
| `streak`, `bestStreak`, `total`, `ratioDay`, `rateRange`, `eachDay` | `domain/metrics.ts` |
| `periodFor`, `points`, `chartSVG`, `avgRange`, `sumRange`, `valColor` | `domain/analyze.ts`, `features/analyze/*` |
| `recapColor`, `viewRecap`, `moodRecap` | `domain/recap.ts`, `features/recap/*` |
| `atOf`, `fmtCD`, `whenTxt`, `freqTxt`, `nextRem`, `remCard`, `viewRem`, `remSheet` | `domain/reminders.ts`, `features/reminders/*` |
| `renderTop`, `ib`, `avatarBtn`, `SUBT`, `tabOf` | `components/TopBar.tsx`, `app/routes.ts` |
| `renderTabs` | `components/TabBar.tsx` |
| `weekHTML`, `cardHTML`, `checkIn`, `flame` | `features/habits/*`, `components/Flame.tsx` |
| `detailHTML`, `addHTML`, `openSheet`, `renderSheet` | `HabitDetailSheet`, `HabitFormSheet`, `components/Sheet.tsx` |
| `menu`, `closeMenu`, `toast`, `buzz`, `copy` | `Menu`, `Toast`, `platform/*` |
| `viewNotes`, `noteHTML`, `folderHTML`, `viewNote`, `autosave`, `noteMenu`, `fldSheet` | `features/notes/*` |
| `viewMood`, `paintMood`, `setMx`, `glide`, handler pointer | `features/mood/*` |
| `viewProfile`, `viewEditProfile`, `paintProfile` | `features/profile/*` |
| `viewMore` | `features/more/MorePage.tsx` |

---

## 6. Data dan penyimpanan

### Skema Dexie (`version(1)`)

```ts
habits:    'id, position'
logs:      '[habitId+date], habitId, date'      // { habitId, date:'YYYY-MM-DD', count }
notes:     'id, folderId, updatedAt'
folders:   'id'
mood:      'date'                               // { date, v, tags }
reminders: 'id, kind'
singletons:'key'                                // key: 'settings' | 'profile' | 'meta'
```

- Bentuk record mengikuti spec §4.1; nama field internal boleh camelCase, tetapi **export JSON harus sama dengan format mockup** (`habits[].log{}`, `set`, `folders`, `notes[].ts/pin/folder`, `mood`, `rem`, `profile`) supaya impor/ekspor kompatibel.
- Hapus habit = hapus log (transaksi). Hapus folder = `folderId` note dikosongkan (transaksi).
- `checkIn` harus transaksi tunggal: baca count, upsert atau hapus.
- Foto profil disimpan sebagai data URL 192px JPEG 0,82 (spec 3.11).
- Setiap versi skema di masa depan = `version(n+1)` dengan `upgrade`.

---

## 7. Perilaku mockup yang WAJIB dipertahankan

Daftar periksa untuk setiap stage dan audit akhir:

**Global**
- Kolom maks 480px di tengah; gutter 16px; safe-area atas, bawah, kiri, kanan.
- Header ikut tergulung, latar hitam solid; judul 30px/700; sub halaman = pill chevron + judul 17px/600.
- Tab bar melayang, 4 tab, indikator putih meluncur 0,55 dtk; `dockfade` di belakangnya; disembunyikan di sub halaman (`body.nodock`).
- Tidak ada animasi pindah tab. Animasi "intro" kartu (stagger 50 ms, naik 22px) hanya saat aplikasi pertama dibuka.
- `prefers-reduced-motion` mematikan semua animasi dan transisi.
- Toast 1,9 dtk; menu popover rata kanan dengan animasi skala; `Esc` menutup sheet dan menu; klik di luar menutup menu.
- Konfirmasi dua ketukan (3 dtk) di semua aksi destruktif yang disebut spec; Delete di menu titik tiga note/folder langsung menghapus.
- Haptic 12 ms pada check-in, mood, dan perubahan level dial bila diaktifkan.
- `visibilitychange` → render ulang bila tidak ada sheet dan bukan editor note.

**Habits**: week strip (cincin progres `stroke-dashoffset`, hanya hari ini dan kemarin bisa dipilih, toast "You can edit today and yesterday" / "Editing yesterday" / "Back to today"), kartu bergradien `color-mix`, heatmap 10 minggu, tombol `Check In` → centang animasi + api streak, urutan sort tidak disimpan, kartu baru muncul paling bawah dan layar digulung.
**Detail sheet**: header sticky, heatmap 17 minggu, 4 tile, tombol check-in sticky `.stick`, edit → form lalu kembali ke detail.
**Notes**: autosave tiap ketikan, note kosong tidak disimpan, pin, pindah folder (submenu), folder bertab, gradien tinted di dalam folder, sort Newest/Oldest/A–Z.
**Mood**: dial dengan drag pointer (momentum + glide 380 ms), keyboard panah, warna dan mulut wajah interpolasi, tombol "Continue"/"Clear mood", tag muncul setelah simpan, kartu `tint` dengan animasi ambient.
**Reminders**: countdown update tiap 15 dtk tanpa render ulang, switch routine tanpa render ulang halaman, bagian Upcoming/Routines/Passed.
**Analyze**: chip periode (4/4/2), garis tergambar 1,1 dtk (hanya saat halaman dibuka/rentang diganti, tidak saat ketuk titik), titik ketuk memperbarui readout.
**Recap**: heatmap 19 kolom, ketuk sel → teks kanan atas, share = salin teks, bagian Mood.
**Profile**: gradien latar mengikuti warna habit dengan streak tertinggi (`--pc`), `body.prof`.
**More**: toggle tanpa render ulang halaman, input time, Copy JSON, Reset dan Delete dua ketukan.

---

## 8. PWA offline

- `vite-plugin-pwa` mode `generateSW`, `registerType: 'autoUpdate'`.
- Precache seluruh aset hasil build, termasuk font dan icon.
- Tidak ada request eksternal (hapus `<link>` Google Fonts dari semua tempat).
- Uji: `npm run build && npm run preview`, buka, matikan jaringan di DevTools, reload → harus tetap jalan penuh.
- Instal ke layar utama (Android Chrome / iOS Safari "Add to Home Screen").
- Catatan: notifikasi terjadwal tidak andal di PWA (terutama iOS); reminder baru benar-benar menyala setelah Capacitor (Stage 12).

## 9. Roadmap Capacitor

1. `npm i @capacitor/core @capacitor/cli` lalu `npx cap init` (pakai `capacitor.config.ts` yang ada).
2. `npm i @capacitor/ios @capacitor/android` → `npx cap add ios|android`.
3. Plugin: haptics, local-notifications, share, status-bar, splash-screen.
4. Alur: `npm run build` → `npx cap sync` → `npx cap open ios|android`.
5. Reminder: jadwalkan ulang notifikasi setiap reminder/daily check-in berubah, dan saat app dibuka (`notifications.ts`).
6. Status bar gelap/transparan, `StatusBar.setOverlaysWebView` agar safe-area bekerja seperti mockup.
7. (Opsional) ganti Dexie ke SQLite lewat repository tanpa mengubah UI.

## 10. Testing dan QA

- **Vitest**: metrics (streak aktif tidak putus oleh hari ini yang belum selesai, best streak), analyze (periode Senin–Minggu, titik hari depan = null), recap (level), reminders (daily, weekly 8 hari, monthly dijepit ke akhir bulan, `fmtCD`), repo (checkIn, hapus habit cascade, hapus folder).
- **Audit visual**: buka mockup dan hasil build berdampingan di lebar 390px dan 360px; bandingkan tiap halaman, sheet, menu, dan state (kosong, sebagian, selesai, streak level 0–3, mood tiap level, event passed).
- **Audit fungsi**: jalankan seluruh daftar periksa spec §12.
- **Audit offline**: lihat §8.

## 11. Konvensi kode

- Nama class dan id **sama dengan mockup**; jangan diganti.
- Tidak ada inline `style` yang tidak ada di mockup; inline `style` yang ada di mockup dipertahankan.
- Komponen kecil, satu file satu tanggung jawab; logika di `domain`, bukan di komponen.
- TypeScript strict, tanpa `any` kecuali di batas dengan DOM/Dexie yang terdokumentasi.
- Teks UI Inggris persis seperti mockup (huruf besar-kecil, tanda titik tengah `·`, ellipsis).
- Commit per stage dengan pesan `stage N: ...`.
