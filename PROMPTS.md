# Habitgrid — Prompt Bertahap

Cara pakai:

1. Kerjakan **Stage 0** sendiri di komputer (manual, tidak lewat AI).
2. Kirim ke AI: `Habitgrid.html` (mockup), `BUILD.md`, dan file ini (`PROMPTS.md`), plus folder project (hasil unzip).
3. Perintahkan: **"Jalankan Stage 1."** Setelah selesai dan kamu cek, lanjut **"Jalankan Stage 2."**, dan seterusnya. Satu stage per perintah.

---

## ATURAN GLOBAL (berlaku untuk semua stage, AI wajib membaca dulu)

1. Sumber kebenaran: `docs/reference/Habitgrid.html` untuk UI dan perilaku, `docs/reference/Habitgrid-spec.md` untuk aturan data dan edge case. Arsitektur dan struktur file mengikuti `BUILD.md`.
2. **Hasil UI harus sama persis dengan mockup.** CSS disalin verbatim (nilai, urutan, nama class). DOM dan class komponen sama dengan HTML yang dihasilkan fungsi di mockup. Jangan "memperbaiki", memodernisasi, mengganti library styling, atau menyederhanakan animasi. Jangan menambah fitur atau teks yang tidak ada di mockup.
3. Semua teks UI Inggris persis seperti mockup. Semua animasi, transisi, dan perilaku `prefers-reduced-motion` dipertahankan.
4. Tidak ada request jaringan saat runtime. Tidak boleh ada Google Fonts atau CDN.
5. Kerjakan **hanya stage yang diminta**. Jangan mengerjakan stage lain, kecuali perbaikan kecil yang wajib agar stage ini berjalan (sebut di laporan).
6. Jangan mengubah file di `docs/reference/`.
7. Jangan memasang paket baru di luar `package.json`. Kalau dirasa perlu paket tambahan, **berhenti dan tanya**, jangan install sendiri. (Instalasi dilakukan manual oleh pemilik, lihat Stage 0.)
8. Setelah selesai: jalankan `npm run typecheck` dan `npm test` (kalau ada tes), perbaiki error, lalu lapor dalam format:
   - **Selesai:** daftar file dibuat/diubah.
   - **Dicek:** apa yang sudah diverifikasi dan bagaimana.
   - **Selisih dari mockup:** jujur sebutkan jika ada (idealnya kosong).
   - **Cara coba:** langkah singkat untuk pemilik mengetes.
9. Bila mockup dan spec bertentangan: UI → mockup menang, aturan data → spec menang. Bila masih ambigu, ikuti perilaku mockup dan catat di laporan.
10. Kode: TypeScript strict, logika di `src/domain` (fungsi murni), akses data hanya lewat `src/repo`, komponen tipis.

---

## STAGE 0 — Setup manual (dikerjakan pemilik, BUKAN prompt AI)

**A. Instal di komputer**
1. Node.js 20 LTS atau lebih baru (cek `node -v`). Disarankan pakai nvm dan `nvm use` (ada `.nvmrc`).
2. npm (ikut Node). Git (opsional tapi disarankan).
3. Editor (VS Code). Browser Chrome untuk uji PWA/offline.
4. Nanti untuk Capacitor (Stage 12), siapkan sesuai target:
   - Android: Android Studio + Android SDK + JDK 17.
   - iOS: Mac + Xcode + CocoaPods (iOS tidak bisa dibuild di Windows/Linux).

**B. Siapkan project**
1. Unzip `habitgrid.zip`, buka foldernya di terminal.
2. Salin dua file referensi ke `docs/reference/`: `Habitgrid.html` dan `Habitgrid-spec.md` (ganti nama sesuai README di folder itu).
3. Jalankan `npm install`.
4. Font: unduh Inter (Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800), konversi/ambil versi `.woff2` subset latin, simpan ke `public/fonts/` dengan nama `Inter-Regular.woff2`, `Inter-Medium.woff2`, `Inter-SemiBold.woff2`, `Inter-Bold.woff2`, `Inter-ExtraBold.woff2`.
5. Icon PWA: buat PNG sesuai `public/icons/README.md` (192, 512, maskable 512, apple-touch 180, favicon 32). Latar hitam, motif grid kecil berwarna sudah cukup.
6. `git init && git add -A && git commit -m "stage 0"` (opsional).
7. Cek `npm run dev` terbuka tanpa error (layar masih kosong, itu normal).

**C. Nanti sebelum Stage 12 (jangan sekarang)**
```
npm i @capacitor/core @capacitor/haptics @capacitor/local-notifications @capacitor/share @capacitor/status-bar @capacitor/splash-screen
npm i -D @capacitor/cli @capacitor/ios @capacitor/android
```

Selesai Stage 0 → mulai Stage 1.

---

## STAGE 1 — Fondasi visual: CSS, token, font, ikon

```
Jalankan STAGE 1 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: fondasi visual yang identik dengan mockup.

Kerjakan:
1. Pecah seluruh CSS di Habitgrid.html (semua blok <style>, termasuk :root, @keyframes, @media) ke file di src/styles/ sesuai BUILD.md §4 (fonts, tokens, base, habits, analyze, recap, sheet, notes, mood, reminders, profile, settings, overlays, motion). Salin VERBATIM: nilai, urutan aturan, nama class. Urutan impor harus mempertahankan urutan cascade aslinya (jika aturan yang sama ditimpa di tempat lain, urutan harus sama seperti di mockup). Rangkai impor di src/main.tsx.
2. fonts.css: @font-face untuk Inter 400/500/600/700/800 dari /fonts/*.woff2 (font-display: swap). Hapus ketergantungan Google Fonts. Pertahankan font stack -apple-system dst di tokens.
3. src/components/iconPaths.ts: salin objek P verbatim. src/components/Icon.tsx: komponen yang menghasilkan <svg> persis seperti fungsi ic(n,s,sw) (atribut sama, class "ic", aria-hidden).
4. Tambahkan juga svg defs gradient #fg (api streak) yang ada di body mockup ke komponen/entry yang dirender sekali.
5. src/main.tsx + src/App.tsx minimal: render <div class="app"> kosong supaya build berjalan. Pastikan <html>/<body> mengikuti aturan base (padding safe-area, overflow hidden pada body, background #000).

Jangan membuat halaman atau logika apa pun di stage ini.
Selesai bila: npm run dev jalan, npm run build sukses, tidak ada request ke domain luar, dan diff CSS antara mockup dan src/styles tidak menunjukkan selisih nilai (cek dengan skrip perbandingan atau pengecekan manual per aturan; sebutkan metodenya di laporan).
```

---

## STAGE 2 — Domain: tanggal, rumus, konstanta, tes

```
Jalankan STAGE 2 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: seluruh logika murni (tanpa React, tanpa Dexie) yang hasilnya sama persis dengan fungsi di mockup dan spec §5.

Kerjakan di src/domain/:
1. types.ts: Habit {id,name,icon,color,target}, Log map, Note {id,title,body,color?,pin,ts,folder}, Folder, MoodEntry {v,tags}, Reminder (event/routine seperti mockup), Profile, Settings {reminder,time,haptics}, serta tipe period/analyze.
2. constants.ts: PICK, COLORS, MN, MC, TAGS, DL, DN, MOOD names/colors, LV (level recap), KEY lama 'habitgrid.v1'.
3. dates.ts: pad, tk, addD, mid, parseK, T (hari ini), formatter Intl (fmtMD, fmtLong, fmtRow, fmtWd, fmtSince) dengan locale 'en-US' persis seperti mockup.
4. metrics.ts: cnt, isDone, streak, bestStreak, total, ratioDay, rateRange, eachDay. Fungsi menerima data sebagai argumen (habits, log), bukan state global. Sediakan habitsActiveOn(d) yang SAAT INI mengembalikan semua habit (perilaku mockup), dengan komentar bahwa spec §5.4 menyarankan filter created_at.
5. analyze.ts: periodFor, points, sumRange, avgRange, xLabel, lerpC, valColor, geometri kurva (fungsi yang menghasilkan atribut d path seperti chartSVG).
6. recap.ts: recapColor, agregasi tahun (total, perfect, avg, best streak, teks share persis: "My {y} habit recap: {n} check-ins, {avg}% average completion, {perfect} perfect days.").
7. mood.ts: moodOf, mix, rekap mood (avg, jumlah, distribusi).
8. reminders.ts: atOf, fmtCD, whenTxt, freqTxt, nextRem, remSub (menerima "now" sebagai parameter agar bisa dites).
9. habitSort.ts.
10. Tes Vitest di src/domain/__tests__ (ganti describe.todo dengan tes nyata): streak (hari ini belum selesai tidak memutus), bestStreak, ratioDay, target >1 (sebagian vs selesai), periodFor week Senin–Minggu/month/year + offset, points (hari depan null), atOf daily/weekly/monthly (31 → 30/28), fmtCD semua cabang, recapColor batas 0/.25/.5/.75, perfect days. Pakai fake timers / parameter now.

Selesai bila: npm test hijau, typecheck bersih, dan untuk input yang sama hasil fungsi sama dengan fungsi sumber di mockup (jelaskan bagaimana kamu memverifikasi, mis. menjalankan fungsi mockup dan versi baru pada data seed yang sama).
```

---

## STAGE 3 — Data: Dexie, seed, repo, migrasi, ekspor

```
Jalankan STAGE 3 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: lapisan data offline yang lengkap.

Kerjakan:
1. src/db/schema.ts dan db.ts: Dexie versi 1 sesuai BUILD.md §6 (habits, logs [habitId+date], notes, folders, mood, reminders, singletons).
2. src/db/seed.ts: salin mulberry, seed(), extras() PERSIS dari mockup (RNG deterministik, 6 habit, ±400 hari riwayat, 6 note, 3 folder, mood 90 hari, 3 event + 4 routine, profil kosong, settings default). Tulis ke Dexie dalam transaksi bulk.
3. src/db/migrateLegacy.ts: jika localStorage['habitgrid.v1'] ada, impor ke Dexie (termasuk migrasi reminder bentuk lama {label,time,days,habit} menjadi routine mingguan, dan pengisian field yang hilang seperti fungsi fill() mockup). Setelah sukses tandai di singleton 'meta' agar tidak diimpor ulang.
4. src/db/bootstrap.ts: fungsi async dipanggil sebelum render pertama: migrasi bila ada, jika DB kosong → seed.
5. src/repo/*: habitRepo (list berurut position, create posisi terakhir+1, update, remove cascade log, checkIn(id, day) transaksi sesuai spec §5.2, getLogs), noteRepo (save/autosave, remove, pin, move), folderRepo (save, remove → note kembali ke root), moodRepo (set mempertahankan tag, clear, setTags), reminderRepo (save, remove, toggle), settingsRepo, profileRepo, dataRepo (exportJSON dengan FORMAT MOCKUP persis, importJSON, resetToSample, deleteAllHabits sesuai spec §5.8).
6. src/hooks/useLive.ts dan hooks data yang membungkus useLiveQuery agar komponen memperoleh bentuk data yang sama dengan objek S di mockup (habits dengan log map, notes, mood map, rem, folders, profile, set).
7. Tes repo dengan fake-indexeddb: checkIn naik hingga target lalu reset, hapus habit menghapus log, hapus folder mengembalikan note ke root, export lalu import menghasilkan data yang sama.

Jangan membuat UI.
Selesai bila: tes hijau, data seed identik dengan keluaran mockup untuk seed yang sama (bandingkan beberapa nilai: streak tiap habit dan jumlah log), export JSON cocok dengan format di spec §4.1.
```

---

## STAGE 4 — Shell aplikasi: router, header, tab bar, overlay, toast, menu

```
Jalankan STAGE 4 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: kerangka navigasi dan komponen global yang identik dengan mockup, dengan halaman-halaman sementara kosong.

Kerjakan:
1. src/main.tsx: await bootstrap() lalu render. Daftarkan service worker nanti di Stage 11 (jangan sekarang).
2. src/app/router.tsx + routes.ts: HashRouter dengan route di BUILD.md §4. Implementasi logika tombol kembali persis mockup (SUBT, ui.from, tabOf, kembali dari analyze/recap/editprofile → More; editprofile dari Profile → kembali ke Profile; folder notes → daftar notes; editor note → notes). Pindah tab: scroll #main ke atas, tanpa animasi.
3. AppShell.tsx: struktur .app > main.scroller#main > #stage, .dockfade, nav.tabbar. Atur body.nodock dan body.prof / --pc sebagai paintProfile().
4. Komponen: TopBar (judul 30px / tombol kembali pill, apill dengan ikon-ikon aksi per halaman persis spec §2, avatar), TabBar (4 tab, indikator .ind meluncur dengan lebar calc((100% - 12px)/4)), Avatar, Toast (+ toastStore), Menu (popover posisi dan animasi sama), Sheet/SheetHeader (overlay, scrim, animasi naik 0,55 dtk, tutup via X/scrim/Esc), Switch, Segmented, Stepper, ColorDots, ConfirmButton (dua ketukan 3 dtk), Heatmap, Ring.
5. uiStore.ts (state seperti objek ui di mockup), hooks useToday (ganti hari tengah malam + visibilitychange), useTick, useEscape, useAutoGrow.
6. Halaman placeholder untuk semua route (hanya judul) supaya navigasi bisa diuji: header, apill, avatar, dan tab bar harus sudah tampil benar di tiap halaman dan sub halaman.

Selesai bila: semua tab dan sub halaman dapat dibuka dan ditutup, tombol kembali mengikuti aturan mockup, tab bar tersembunyi di sub halaman, toast/menu/sheet (uji dengan tombol sementara) tampil dan beranimasi seperti mockup, dan tampilan header di tiap halaman sama dengan mockup. Hapus tombol uji sementara sebelum melapor.
```

---

## STAGE 5 — Habits: grid, check-in, detail, form

```
Jalankan STAGE 5 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: layar Habits lengkap (spec §3.1–3.3).

Kerjakan di src/features/habits/ dan components/Flame.tsx:
1. HabitsPage: WeekStrip (7 hari, cincin progres, pilih hari ini/kemarin, toast yang sama, lock hari lain, aria-label sama), grid 2 kolom, animasi intro stagger hanya pada pembukaan pertama, empty state "No habits yet. Tap Add to create your first one.".
2. HabitCard: heatmap 10 minggu (7 baris, Senin di atas, hari depan tersembunyi, hari ini outline, sel part/on), tombol check-in dengan tiga state (Check In / Check In n/target / selesai dengan centang animasi + ×n + api streak). Animasi pop pada sel dan class fresh pada tombol persis mockup. Flame level 0–3 dengan percikan.
3. Menu sort di apill (Default order / Longest streak / Not done first, tidak disimpan, centang pada yang aktif).
4. useHabitActions.checkIn: aturan spec §5.2 untuk hari terpilih; toast "{name} done" + " · N day streak" bila streak > 1, "Undone: {name}"; haptic. Hindari render ulang yang menghilangkan animasi (seperti mockup yang hanya mengganti kartu terkait).
5. HabitDetailSheet: header sticky (edit kiri, ikon+nama berwarna, X), heatmap 17 minggu dengan label M/W/F, 4 tile (Streak, Total check-ins, Last 30 days, Month goal dengan bar), tombol check-in sticky (.stick) "Check in"/"Undo today" (selalu hari ini), Delete dua ketukan (toast "Habit deleted"). Setelah check-in, kartu di belakang dan isi sheet ikut diperbarui.
6. HabitFormSheet: New/Edit (nama maks 28, 12 ikon, 8 warna acak default, stepper 1–6), tombol nonaktif bila nama kosong, Enter = simpan, setelah create: tutup sheet, tab Habits, sort default, toast "Added {nama}", gulung ke bawah (smooth). Edit: simpan lalu kembali ke detail dengan toast "Habit saved".
7. Tombol add (+) di apill membuka form.

Selesai bila semua item acceptance spec §12 yang menyangkut Habits lolos, dan tampilan kartu, tombol, sheet, serta animasinya sama dengan mockup. Laporkan hasil perbandingan.
```

---

## STAGE 6 — Notes: folder, kartu, editor, menu

```
Jalankan STAGE 6 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: seluruh fitur Notes (spec §3.8).

Kerjakan di src/features/notes/:
1. NotesPage: di root baris folder geser horizontal (.frow) di atas, lalu note tanpa folder dua kolom (.notes, columns). Di dalam folder: note milik folder, gradien kiri→kanan sewarna folder (.nc.tinted), header jadi sub halaman (nama folder). Empty state "Nothing here yet. Tap Add to write a note.". Pin selalu di atas; sort Newest/Oldest/Title A–Z via apill (tidak disimpan).
2. NoteCard (judul "Untitled" bila kosong, pratinjau maks 8 baris, tanggal huruf kapital, ikon pin, titik tiga), FolderCard (tab berwarna, kertas intip, pita bawah berisi nama + jumlah note).
3. Tombol add: di root membuka menu "New note"/"New folder"; di dalam folder langsung note baru di folder itu.
4. Menu titik tiga note: Pin to top/Unpin, Edit, Move to folder (submenu dengan centang, toast "Create a folder first" bila belum ada folder, toast "Removed from folder"/"Moved to {nama}"), Delete (langsung, toast "Note deleted"). Menu folder: Rename or recolor, New note here, Delete folder (toast "Folder deleted · notes kept").
5. NoteEditorPage: judul (maks 40, Enter pindah ke isi), meta tanggal, isi, autosave setiap ketikan, note kosong tidak disimpan (note lama yang dikosongkan dihapus), auto-grow textarea, header pill kembali (nama folder atau "Notes") + pin (aria-pressed, toast "Pinned"/"Unpinned") + titik tiga (folder, Delete note). Tanpa tab bar.
6. FolderSheet (nama maks 20 wajib, 8 warna, toast "Folder added"/"Folder saved").
7. Perilaku scroll dan fokus: note baru memfokuskan judul.

Selesai bila fitur pin, pindah folder, hapus folder (note kembali ke root), autosave, sort, dan semua toast berfungsi, dan tampilan sama dengan mockup.
```

---

## STAGE 7 — Mood: dial, wajah, tag, minggu ini

```
Jalankan STAGE 7 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: halaman Mood persis seperti mockup (spec §3.9, §5.10).

Kerjakan di src/features/mood/:
1. MoodPage: panel .mp (pill tanggal+jam, wajah, nama mood, dial, tombol), chip tag setelah mood tersimpan, panel "This week" (7 hari Senin–Minggu, hari ini outline putih, hari depan redup).
2. MoodFace: SVG dengan mr1, mr2, mink, mmouth; warna dan bentuk mulut interpolasi dari nilai kontinu (mix, rumus mulut sama persis dengan paintMood).
3. MoodDial: render garis busur persis (rentang val, derajat, opacity) dari paintMood; interaksi pointer (setPointerCapture, drag 90 px per level, momentum dengan glide 380 ms ease-out cubic, reduced-motion = langsung), keyboard panah, aria slider (valuenow/valuetext), haptic saat level berubah. Pastikan paint dial TIDAK merender ulang seluruh halaman (gunakan ref/state lokal).
4. Tombol: "Continue" menyimpan mood hari ini, toast "Feeling {nama huruf kecil} today", haptic, animasi pop wajah dan kemunculan tag (class rv); bila nilai sama dengan yang tersimpan tombol jadi "Clear mood" (toast "Mood cleared"). Tag multi-pilih tersimpan. Mengganti nilai mempertahankan tag, nilai sama menghapus entri beserta tag.
5. Kartu mendapat class tint dengan warna ambient setelah tersimpan (animasi amb 0,6 dtk).

Selesai bila dial terasa sama dengan mockup (drag, momentum, snap), semua state dan toast sama, dan data tersimpan di Dexie.
```

---

## STAGE 8 — Reminders: event, routine, countdown

```
Jalankan STAGE 8 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: Reminders lengkap (spec §3.10, §5.11).

Kerjakan di src/features/reminders/:
1. RemindersPage: urutan event upcoming (terdekat dulu, tanpa judul) → "Routines" → "Passed" (terbaru dulu, redup); bagian kosong tidak tampil; empty state "No reminders yet. Tap Add to create one."; footer "Prototype · reminders are saved but do not send notifications yet" persis seperti mockup (diganti di Stage 12 hanya bila notifikasi sudah aktif).
2. ReminderCard: event (ikon kalender, judul, whenTxt, countdown besar berwarna) dan routine (ikon lonceng, freqTxt · jam, teks kecil "in ..."/"Off", Switch yang bergeser tanpa render ulang halaman, redup saat off).
3. Countdown: perbarui teks setiap 15 dtk lewat useTick TANPA render ulang halaman dan tanpa animasi (event yang lewat pindah ke Passed saat halaman dirender berikutnya, seperti mockup).
4. ReminderSheet: segmented Event|Routine, Title (maks 40), Event: Date (default hari ini) + Time (09:00); Routine: Daily/Weekly/Monthly, Weekly = 7 lingkaran hari (min 1, default Senin–Jumat, toast "Pick at least one day"), Monthly = stepper 1–31, "Remind me at"; warna 8; Save (nonaktif bila judul kosong; toast "Reminder added"/"Reminder saved"; validasi "Pick a date"); mode ubah: Delete dua ketukan, toast "Reminder deleted".
5. Toggle routine menyimpan ke DB dan memperbarui countdown kartu terkait.

Selesai bila next(r) benar untuk daily/weekly/monthly, countdown berjalan sendiri, dan tampilan sama dengan mockup.
```

---

## STAGE 9 — Analyze dan Recap (termasuk Mood recap)

```
Jalankan STAGE 9 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: Analyze dan Recap (spec §3.4, §3.5).

Kerjakan:
1. features/analyze/AnalyzePage + CompletionChart: apill dengan ikon sliders → menu Week/Month/Year (centang; ganti rentang mengatur ulang periode terbaru), chip periode (4/4/2, terbaru di kanan dan terpilih), readout "Tap a point for details" → "{label} · {n}% of habits done", grafik SVG persis chartSVG (grid, label sumbu, kurva halus Catmull-Rom tn=.18 dengan clamp, gradien garis, titik dengan ukuran/stroke bergantung jumlah titik, titik terpilih membesar, area hit r=14), animasi draw hanya saat halaman/rentang dibuka (tidak saat titik diketuk), tile Average rate (Ring + Strong/Steady/Room to grow) dan Total check-ins (+ Last period), By habit dengan bar yang tumbuh.
2. features/recap/RecapPage: header "‹ ›" tahun (tombol › nonaktif di tahun berjalan, opacity .35), heatmap 19 kolom (sesuai CSS .recapgrid di mockup, hari depan memakai class fut); legend Less/More; ketuk sel → "{tanggal} · n of N habits" di kanan atas; 4 tile (Year average, Total check-ins, Perfect days, Best streak); tombol "Share summary" menyalin teks (lewat platform/share atau clipboard; toast "Summary copied", fallback "Copy is blocked here").
3. features/recap/MoodRecap: heatmap mood (warna per level), ketuk sel menampilkan "{tanggal} · {Mood} · tag" atau "No entry", tile Average mood (berwarna) dan Days logged, By mood 5 baris.
4. Judul sub halaman sesuai mockup (SUBT) dan teks tahun mengikuti mockup.

Catatan: bila ada angka di spec yang berbeda dari mockup untuk hal visual, mockup yang benar.
Selesai bila angka Analyze/Recap sama dengan mockup untuk data seed yang sama (bandingkan beberapa titik dan tile) dan visual sama.
```

---

## STAGE 10 — Profile, Edit profile, More

```
Jalankan STAGE 10 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: sisa halaman (spec §3.6, §3.11).

Kerjakan:
1. features/profile/ProfilePage: avatar besar, nama (atau "My habits"), "Since {Mon YYYY}", streak tertinggi dengan Flame, 4 statistik (Check-ins, Perfect days, Last 30 days, Best streak), heatmap 22 minggu dengan warna color-mix aksen, 3 habit teratas; latar gradien (--pc dari habit dengan streak aktif tertinggi, body.prof), tombol edit di header → Edit profile (kembali → Profile).
2. features/profile/EditProfilePage: foto (Change photo / Remove, input file tersembunyi, crop persegi 192px, JPEG 0,82, toast "Photo updated"), nama maks 28 tersimpan saat mengetik. Avatar di header ikut berubah.
3. features/more/MorePage: grup navigasi (Edit profile; Analyze; Recap), Daily check-in (Switch + input time), Haptic feedback, Copy data as JSON (toast "Data copied"), Reset to sample data (dua ketukan, label "Tap again to reset", toast "Sample data restored"), Delete all habits (dua ketukan, toast "All habits deleted"), footer "Habitgrid prototype · data stays in this browser". Toggle bergeser tanpa render ulang halaman. Reset mengembalikan seluruh data contoh dan mengosongkan profil; Delete hanya habit.
4. Pastikan alur kembali antar halaman (Profile ↔ Edit profile ↔ More) sama dengan mockup.

Selesai bila seluruh halaman dan menu di aplikasi sudah dapat dibuka dan berfungsi.
```

---

## STAGE 11 — PWA offline penuh

```
Jalankan STAGE 11 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: aplikasi dapat diinstal dan berjalan 100% offline.

Kerjakan:
1. Verifikasi konfigurasi VitePWA di vite.config.ts (autoUpdate, manifest, precache font/icon/js/css/html), sesuaikan bila perlu. Pastikan path icon sesuai public/icons.
2. Registrasi service worker di main.tsx (registerSW) tanpa mengubah UI. Tidak boleh ada banner/UI baru; update berjalan diam-diam (autoUpdate).
3. Pastikan tidak ada URL eksternal di seluruh hasil build (cari "http" dan "googleapis" di dist).
4. Perilaku PWA: theme-color, status bar iOS, safe-area, tidak ada zoom/overscroll aneh, display standalone, orientasi portrait.
5. Tulis docs/PWA-CHECK.md: langkah uji offline (build → preview → matikan jaringan → reload), uji instal Android/iOS, dan hasil yang kamu verifikasi.

Selesai bila npm run build menghasilkan sw.js dan manifest valid, dan di preview aplikasi tetap penuh fungsi saat offline (jelaskan cara verifikasimu; bila tidak bisa menjalankan browser, jelaskan batasannya dan beri langkah uji manual untuk pemilik).
```

---

## STAGE 12 — Lapisan platform dan persiapan Capacitor

```
Jalankan STAGE 12 dari PROMPTS.md. Baca ATURAN GLOBAL dulu. Prasyarat: pemilik sudah menjalankan Stage 0 bagian C (paket Capacitor terpasang). Jika belum terpasang, berhenti dan minta pemilik memasangnya.

Tujuan: UI tetap sama, fitur native menyala di Capacitor, tetap jalan di web.

Kerjakan:
1. src/platform/*: isNative() (Capacitor.isNativePlatform), haptics.buzz (native: Haptics.impact light; web: navigator.vibrate(12); hormati pengaturan haptics), clipboard.copy, share.shareText (native Share; web: navigator.share → fallback clipboard), notifications (schedule/cancel). Paket Capacitor dipakai lewat dynamic import agar build web tidak gagal.
2. Ganti semua pemanggilan langsung navigator.vibrate/clipboard di UI dengan modul platform (tanpa mengubah perilaku web).
3. notifications.ts: jadwalkan ulang SEMUA notifikasi saat reminder/daily check-in disimpan, diubah, di-toggle, dihapus, dan saat app dibuka: event (sekali), routine daily/weekly/monthly (gunakan jadwal berulang yang didukung plugin, atau jadwalkan N kemunculan ke depan lewat nextRem), Daily check-in dari settings. Minta izin notifikasi saat pertama kali ada reminder aktif (tanpa UI baru selain dialog izin sistem). Di web no-op.
4. Teks footer Reminders: pertahankan persis di web; di native sembunyikan footer tersebut ATAU biarkan sama (pilih paling aman: biarkan sama dan catat sebagai TODO untuk keputusan pemilik).
5. Status bar gelap + overlay web view agar safe-area sama dengan mockup; splash hitam.
6. Tulis docs/CAPACITOR.md berisi perintah: npx cap init (pakai capacitor.config.ts), cap add ios/android, build → cap sync → cap open, izin yang ditambahkan (Info.plist/AndroidManifest untuk notifikasi), catatan exact alarm Android 12+, dan cara debug.
Jangan menjalankan cap add jika lingkungan tidak mendukung; cukup siapkan kode dan dokumen.

Selesai bila web tetap berfungsi seperti sebelumnya (tes dan build lulus) dan kode native siap dipakai.
```

---

## STAGE 13 — Audit akhir: kesamaan UI dan seluruh fitur

```
Jalankan STAGE 13 dari PROMPTS.md. Baca ATURAN GLOBAL dulu.

Tujuan: memastikan hasil akhir identik dengan mockup dan semua fitur berfungsi. Jangan menambah fitur.

Kerjakan:
1. Audit CSS: bandingkan setiap aturan CSS mockup dengan src/styles (nilai, urutan, class). Perbaiki selisih.
2. Audit DOM/visual halaman demi halaman pada lebar 390px dan 360px: Habits (semua state kartu, streak level 0–3, target >1), Detail sheet (sticky header dan tombol), Form habit, Notes (root, folder, editor, semua menu), Mood (tiap level, tag, clear), Reminders (event upcoming/passed, routine daily/weekly/monthly, on/off, sheet), Analyze (week/month/year, titik terpilih), Recap (tahun lalu, sel terpilih, mood recap), Profile (dengan/tanpa foto, nama), More (semua toggle dan aksi), semua toast, menu, animasi (intro stagger, pop, flame, draw, grow, swap, tab indikator, sheet), reduced-motion.
3. Audit fungsi: kerjakan seluruh daftar periksa spec §12 satu per satu dan tulis hasilnya (lulus/gagal + bukti) di docs/ACCEPTANCE.md.
4. Audit data: tutup dan buka ulang aplikasi → data tetap; export JSON lalu import → sama; reset dan delete all sesuai spec §5.8; ganti hari (simulasi tengah malam) → "hari ini" berubah.
5. Audit offline: lihat docs/PWA-CHECK.md, ulangi.
6. Jalankan npm run typecheck, npm test, npm run build; perbaiki semuanya.
7. Perbaiki setiap selisih yang ditemukan, lalu laporkan daftar perbaikan dan selisih yang tersisa (idealnya nol).

Selesai bila docs/ACCEPTANCE.md menunjukkan semua butir lulus.
```

---

## Tips menjalankan

- Satu stage = satu percakapan/perintah. Cek hasilnya (`npm run dev`) sebelum lanjut.
- Bila AI melenceng dari mockup, katakan: *"Selisih dari mockup pada X. Ikuti Habitgrid.html persis, perbaiki tanpa mengubah hal lain."*
- Commit di git setelah tiap stage supaya mudah rollback.
- Bila AI minta memasang paket baru, tolak kecuali memang perlu, lalu pasang manual sendiri.
