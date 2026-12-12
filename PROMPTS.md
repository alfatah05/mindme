# MindMe — Prompt Bertahap (untuk AI chat)

File ini dibuat untuk **AI chat** (bukan agent). Artinya AI **tidak bisa** menjalankan `npm`, membuka foldermu, atau menjalankan tes. AI hanya membaca file yang kamu kirim dan menulis kode. Kamu yang menyalin kodenya ke project, menjalankan perintah, dan melapor kembali.

## Alur kerja

1. Kerjakan **Stage 0** sendiri.
2. Untuk tiap stage: buka chat baru (disarankan satu chat per stage), lampirkan file sesuai baris **Lampirkan** di stage itu, lalu tempel isi blok **Prompt**-nya.
3. AI menjawab dengan file lengkap. Salin tiap file ke path yang disebut.
4. Jalankan **Cek manual** yang ditulis AI. Kalau ada error, tempel pesan errornya ke chat yang sama dan minta perbaikan.
5. Simpan **RINGKASAN API** dari AI ke `docs/API.md` (tambahkan di bawahnya). File ini dilampirkan di stage berikutnya supaya AI tahu nama fungsi dan tipe yang sudah ada tanpa harus melihat semua kode.
6. Commit git, lanjut stage berikutnya.

### Lampiran yang selalu dibawa
- `docs/reference/MindMe.html` (mockup)
- `docs/reference/MindMe-spec.md` (spec)
- `BUILD.md`
- `docs/API.md` (mulai Stage 3A; berisi ringkasan API stage sebelumnya)

Kalau AI butuh isi file lain yang belum dilampirkan, dia akan meminta. Tempel saja isinya.

---

## ATURAN GLOBAL (AI wajib membaca dulu, berlaku untuk semua stage)

1. **Sumber kebenaran:** `MindMe.html` untuk UI dan perilaku, `MindMe-spec.md` untuk aturan data dan edge case, `BUILD.md` untuk arsitektur dan struktur file. Konflik: UI → mockup menang, aturan data → spec menang. Kalau masih ambigu, ikuti perilaku mockup dan catat.
2. **UI harus sama persis dengan mockup.** Jangan memperbaiki, memodernisasi, menyederhanakan, atau menambah teks/fitur yang tidak ada di mockup. Semua animasi dan perilaku `prefers-reduced-motion` dipertahankan.
3. **CSS dan ikon SUDAH ADA** dan tidak boleh ditulis ulang atau diubah: `src/styles/mockup.css` (seluruh CSS mockup, verbatim) dan `src/components/iconPaths.ts` (objek `P`). Komponen React cukup **memakai nama class yang sama** dengan HTML di mockup, dengan struktur DOM dan atribut `style`/`aria-*` yang sama persis seperti string HTML yang dihasilkan fungsi di mockup. Dilarang menambah CSS baru, kecuali benar-benar tidak ada padanannya (jelaskan alasannya).
4. **Kamu tidak bisa menjalankan apa pun.** Jangan pernah menulis "sudah saya jalankan/tes/cek". Semua verifikasi ditulis sebagai langkah **Cek manual** untuk saya.
5. **Format jawaban kode:** untuk setiap file tulis judul `### path/file.ext` lalu satu blok kode berisi isi file **LENGKAP**. Dilarang `// ...sisanya sama`, `// dst`, atau potongan. Untuk mengubah file yang sudah ada: kirim file lengkap pengganti bila ≤ 250 baris; bila lebih panjang, kirim blok `CARI:` / `GANTI JADI:` yang teks pencariannya unik dan persis.
6. **Panjang jawaban:** kalau tidak muat dalam satu balasan, **berhenti di batas antar-file** (jangan memotong file di tengah), tulis `LANJUT: file berikutnya = <path>`, lalu tunggu saya mengetik "lanjut".
7. **Paket:** hanya pakai yang ada di `package.json`. Butuh paket baru → tanya dulu, jangan menyuruh install diam-diam.
8. **Kerjakan hanya stage yang diminta.** Jangan menyentuh stage lain. Jangan membuat file di luar daftar stage tanpa alasan.
9. **Tidak menebak.** Kalau butuh signature atau isi file yang tidak ada di `docs/API.md` atau lampiran, minta dulu.
10. **Penutup setiap stage (wajib):**
    - **File:** daftar semua file yang dibuat atau diubah beserta path.
    - **Cek manual:** langkah bernomor yang jelas (perintah yang kujalankan dan apa yang harus terlihat/terjadi).
    - **RINGKASAN API:** daftar `export` baru (nama, parameter, tipe kembalian, satu kalimat fungsi), format singkat untuk disimpan di `docs/API.md`.
    - **Hal yang tidak bisa kamu verifikasi / selisih yang diketahui dari mockup** (jujur, boleh kosong).
11. Saat saya melapor error: perbaiki hanya yang relevan, beri file atau blok CARI/GANTI, jangan menulis ulang yang tidak bermasalah.
12. Kode: TypeScript strict, logika di `src/domain` (fungsi murni), akses data hanya lewat `src/repo`, komponen tipis, nama class dan id sama dengan mockup.

---

## STAGE 0 — Setup manual (kamu kerjakan sendiri, bukan prompt)

**A. Instal di komputer**
1. Node.js 20 LTS atau lebih baru (`node -v`). Opsional nvm (`.nvmrc` sudah ada).
2. Git (disarankan), VS Code, browser Chrome.
3. Nanti untuk Capacitor (Stage 12): Android Studio + SDK + JDK 17 (Android), atau Mac + Xcode + CocoaPods (iOS).

**B. Siapkan project**
1. Unzip `mindme.zip`, buka foldernya di terminal.
2. `npm install` (warning deprecated dan "vulnerabilities" boleh diabaikan; **jangan** `npm audit fix --force`).
3. `docs/reference/` sudah berisi mockup dan spec. `src/styles/mockup.css` dan `src/components/iconPaths.ts` sudah dihasilkan dari mockup. Kalau suatu hari mockup berubah: `npm run extract`.
4. **Font:** unduh Inter (400, 500, 600, 700, 800) sebagai `.woff2` (subset latin), simpan ke `public/fonts/` dengan nama `Inter-Regular.woff2`, `Inter-Medium.woff2`, `Inter-SemiBold.woff2`, `Inter-Bold.woff2`, `Inter-ExtraBold.woff2`.
5. **Icon PWA** ke `public/icons/`: `icon-192.png` (192), `icon-512.png` (512), `maskable-512.png` (512, area aman 80% tengah, latar hitam), `apple-touch-icon.png` (180), `favicon.png` (32).
6. `git init && git add -A && git commit -m "stage 0"`.
7. `npm run dev` harus terbuka tanpa error (layar kosong itu normal).

**C. Nanti sebelum Stage 12 (jangan sekarang)**
```
npm i @capacitor/core @capacitor/haptics @capacitor/local-notifications @capacitor/share @capacitor/status-bar @capacitor/splash-screen
npm i -D @capacitor/cli @capacitor/ios @capacitor/android
```

---

## STAGE 1 — Fondasi: font, ikon, entry

**Lampirkan:** mockup, spec, BUILD.md, isi `package.json`.

**Prompt:**
```
Jalankan STAGE 1. Baca ATURAN GLOBAL di PROMPTS.md dulu.

Konteks: src/styles/mockup.css dan src/components/iconPaths.ts sudah ada dan tidak boleh diubah.
Catatan tentang CSS: blok <style> pertama di mockup (yang berisi :root{color-scheme:light;...padding-top:env(safe-area-inset-top)...}) kemungkinan dari wrapper viewer, sudah dipisah ke mockup-host.css dan TIDAK diimpor, supaya safe-area tidak terhitung dua kali (header mockup sudah menambah safe-area sendiri).

Tulis file lengkap:
1. src/styles/fonts.css: @font-face Inter 400/500/600/700/800 dari /fonts/*.woff2 (nama file di PROMPTS.md Stage 0), font-display: swap, family 'Inter'. Tanpa Google Fonts.
2. src/components/Icon.tsx: komponen <Icon name size strokeWidth /> yang menghasilkan <svg> persis seperti fungsi ic(n,s,sw) di mockup (atribut, class "ic", aria-hidden, dangerouslySetInnerHTML untuk isi path dari P). Default s=16, sw=2.
3. src/components/SvgDefs.tsx: <svg width=0 height=0 style position absolute aria-hidden> berisi linearGradient #fg persis seperti di body mockup (dipakai api streak).
4. src/main.tsx: impor fonts.css lalu mockup.css (urutan itu), render <App/> ke #root. (Belum ada bootstrap data dan service worker.)
5. src/App.tsx: render <SvgDefs/> dan <div className="app"> kosong.
6. index.html: periksa isi yang saya tempel di bawah; beri blok CARI/GANTI hanya bila ada yang salah (contoh: path apple-touch-icon harus relatif './icons/...' agar jalan di subfolder dan Capacitor).

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual harus mencakup: npm run dev layar hitam tanpa error di konsol, Network tab tidak ada request ke domain luar, font Inter termuat dari /fonts.

[tempel isi package.json dan index.html di sini]
```

---

## STAGE 2 — Domain: tanggal, rumus, konstanta, tes

**Lampirkan:** mockup, spec, BUILD.md.

**Prompt:**
```
Jalankan STAGE 2. Baca ATURAN GLOBAL dulu.

Tujuan: seluruh logika murni (tanpa React, tanpa Dexie) yang hasilnya sama persis dengan fungsi di mockup dan spec §5.

Tulis file lengkap di src/domain/ (stub-nya sudah ada, ganti isinya):
1. types.ts: Habit {id,name,icon,color,target,log:Record<string,number>} untuk bentuk mockup, plus tipe Note, Folder, MoodEntry {v,tags}, Reminder (event/routine seperti objek rem di mockup), Profile {name,img}, Settings {reminder,time,haptics}, AppData (bentuk objek S di mockup).
2. constants.ts: PICK, COLORS, MN, MC, TAGS, DL, DN, LV, STORAGE_KEY 'habitgrid.v1'.
3. dates.ts: pad, tk, addD, mid, parseK, today(now?), formatter Intl en-US persis (fmtMD, fmtLong, fmtRow, fmtWd, fmtSince).
4. metrics.ts: cnt, isDone, streak, bestStreak, total, ratioDay, rateRange, eachDay. Semua menerima data dan "today" sebagai argumen (tidak membaca state global). Tambahkan habitsActiveOn(habits, d) yang saat ini mengembalikan semua habit (perilaku mockup) dengan komentar tentang spec §5.4.
5. analyze.ts: periodFor, points, sumRange, avgRange, xLabel, lerpC, valColor, dan fungsi yang menghasilkan string atribut d dan koordinat titik seperti chartSVG (tanpa JSX).
6. recap.ts: recapColor, agregasi tahunan (total, perfect, avg, best), recapSummaryText persis "My {y} habit recap: {n} check-ins, {avg}% average completion, {perfect} perfect days."
7. mood.ts: moodOf, mix, rekap mood tahunan (avg, n, distribusi).
8. reminders.ts: atOf, fmtCD, whenTxt, freqTxt, nextRem, remSub. Parameter "now" eksplisit.
9. habitSort.ts: default / streak / todo.
10. Tes Vitest (ganti describe.todo dengan tes nyata) di src/domain/__tests__/: metrics, analyze, reminders, recap. Cakup: hari ini belum selesai tidak memutus streak, bestStreak, target>1 (sebagian vs selesai), periode week Senin–Minggu/month/year + offset, titik hari depan null, atOf daily/weekly/monthly (31→30/28), semua cabang fmtCD, batas recapColor 0/.25/.5/.75, perfect days.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: npm test (sebutkan jumlah tes yang seharusnya lulus), npm run typecheck. Karena kamu tidak bisa menjalankan, tunjukkan juga 3 contoh input→output yang bisa saya cocokkan dengan konsol browser pada mockup (mis. streak untuk data kecil buatan sendiri).
```

---

## STAGE 3A — Data: skema Dexie dan seed

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md` (hasil Stage 2).

**Prompt:**
```
Jalankan STAGE 3A. Baca ATURAN GLOBAL dulu.

Tujuan: skema IndexedDB dan data contoh.

Tulis file lengkap:
1. src/db/schema.ts dan src/db/db.ts: Dexie versi 1 sesuai BUILD.md §6 (habits, logs [habitId+date], notes, folders, mood, reminders, singletons key-value untuk 'settings','profile','meta'). Tipe record rapi.
2. src/db/seed.ts: salin mulberry, seed(), extras() PERSIS dari mockup (RNG deterministik, 6 habit, ±400 hari riwayat, hari ini Morning Run selesai/Drink Water 2/2/Stretch selesai, 6 note, 3 folder, mood 90 hari, 3 event + 4 routine, profil kosong, settings default). Fungsi seedDatabase(db) menulis lewat transaksi bulk.
3. src/db/migrateLegacy.ts: jika localStorage['habitgrid.v1'] ada, impor ke Dexie (termasuk migrasi reminder bentuk lama {label,time,days,habit} menjadi routine mingguan dan pengisian field hilang seperti fill() mockup); tandai di 'meta' agar tidak diulang.
4. src/db/bootstrap.ts: bootstrap() async: migrasi bila ada, jika DB kosong → seed.
5. Pasang bootstrap di src/main.tsx (await sebelum render). Kirim file main.tsx lengkap.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: npm run dev, buka DevTools → Application → IndexedDB → harus ada database dengan 6 habit dan ratusan baris logs; reload tidak menduplikasi; hapus database lalu reload memunculkan seed lagi.
```

---

## STAGE 3B — Data: repository, ekspor/impor, hooks

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`, isi `src/db/db.ts` dan `src/db/schema.ts`.

**Prompt:**
```
Jalankan STAGE 3B. Baca ATURAN GLOBAL dulu.

Tulis file lengkap:
1. src/repo/habitRepo.ts: list (berurut position), create (position terakhir+1), update, remove (cascade log, transaksi), checkIn(id, dayKey) transaksi sesuai spec §5.2 (kembalikan count baru), getLogs.
2. noteRepo.ts (save yang memperbarui updated/ts, remove, pin, move), folderRepo.ts (save, remove → note kembali ke root, transaksi), moodRepo.ts (set mempertahankan tag, clear, setTags), reminderRepo.ts (save, remove, toggle), settingsRepo.ts, profileRepo.ts, dataRepo.ts (exportJSON dengan FORMAT MOCKUP persis seperti spec §4.1, importJSON, resetToSample yang juga mengosongkan profil, deleteAllHabits hanya habit dan lognya).
3. src/hooks/useLive.ts dan src/hooks/useAppData.ts: membungkus useLiveQuery sehingga komponen mendapat bentuk data sama dengan objek S di mockup (habits dengan log map, notes, mood map, rem, folders, profile, set).
4. Tes Vitest repo dengan fake-indexeddb di src/repo/__tests__/repo.test.ts: checkIn naik sampai target lalu reset, hapus habit menghapus log, hapus folder mengembalikan note ke root, mood set mempertahankan tag, export→import menghasilkan data yang sama, deleteAllHabits tidak menyentuh note/mood/reminder.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: npm test, npm run typecheck.
```

---

## STAGE 4A — Shell: router, store, hooks, platform dasar

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt:**
```
Jalankan STAGE 4A. Baca ATURAN GLOBAL dulu.

Tulis file lengkap:
1. src/store/uiStore.ts (Zustand): state sama dengan objek ui di mockup (intro, sort, range, off, year, sel, nsort, folder, back, confirm, pop, mx) dan aksi yang diperlukan. Draft/sheet/menu juga di sini.
2. src/store/toastStore.ts: toast(msg) dengan timer 1,9 dtk.
3. src/hooks/useToday.ts (hari ini; ganti hari tengah malam dan saat visibilitychange), useTick.ts (interval 15 dtk), useEscape.ts, useAutoGrow.ts.
4. src/platform/haptics.ts dan clipboard.ts versi WEB saja (navigator.vibrate(12) bila pengaturan haptics aktif; Clipboard API dengan toast "Copy is blocked here" saat gagal). Interface-nya harus stabil agar Stage 12 hanya menambah implementasi native.
5. src/app/routes.ts + router.tsx: HashRouter dan route di BUILD.md §4. Logika tombol kembali persis mockup (SUBT, ui.from, tabOf): analyze/recap/editprofile → More; editprofile yang dibuka dari Profile → kembali ke Profile; folder Notes → daftar Notes; editor note → Notes; Profile → halaman asal. Pindah tab: scroll #main ke atas tanpa animasi.
6. src/app/AppShell.tsx: struktur .app > main.scroller#main > #stage, .dockfade, nav.tabbar (komponen TabBar dibuat di Stage 4B; sementara impor dan pakai, kamu akan menulisnya di 4B, jadi tulis AppShell dengan asumsi komponen itu ada), pengaturan body.nodock, body.prof, --pc.
7. src/App.tsx lengkap.

Penutup sesuai ATURAN GLOBAL no. 10. Karena komponen belum lengkap, Cek manual cukup: npm run typecheck harus hanya mengeluhkan komponen 4B yang belum ada, tuliskan daftar tepat error yang wajar.
```

---

## STAGE 4B — Shell: header, tab bar, sheet, menu, komponen umum

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`, isi `src/store/uiStore.ts`, `src/app/routes.ts`, `src/app/AppShell.tsx`.

**Prompt:**
```
Jalankan STAGE 4B. Baca ATURAN GLOBAL dulu.

Tulis file lengkap di src/components/ (struktur DOM, class, dan animasi sama dengan mockup):
TopBar (judul 30px atau tombol kembali pill, apill dengan ikon-ikon aksi per halaman persis spec §2 dan renderTop, avatar), TabBar (4 tab, indikator .ind dengan transform translateX(idx*100%) dan lebar calc((100% - 12px)/4)), Avatar (foto/inisial/ikon), Toast, Menu (popover rata kanan di bawah tombol pemicu, animasi, tutup klik luar/Esc), Sheet dan SheetHeader (overlay, scrim, naik 0,55 dtk, tutup lewat X/scrim/Esc, class open ditambah dua requestAnimationFrame seperti openSheet), Switch (bergeser tanpa render ulang halaman), Segmented, Stepper, ColorDots, ConfirmButton (dua ketukan, reset 3 dtk), Heatmap (grid sel generik: menerima daftar sel dengan class/style), Ring (cincin persen), Flame (api level 0–3 + percikan, persis fungsi flame()).
Halaman placeholder untuk semua route (hanya judul) di src/features/*/ supaya navigasi bisa dicoba (nanti diganti stage lain). Tulis file placeholder-nya juga.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: semua tab dan sub halaman bisa dibuka; kembali bekerja sesuai aturan; tab bar tersembunyi di sub halaman; bandingkan header tiap halaman dengan mockup berdampingan di lebar 390px.
```

---

## STAGE 5A — Habits: grid, week strip, kartu, check-in

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt:**
```
Jalankan STAGE 5A. Baca ATURAN GLOBAL dulu.

Tulis file lengkap di src/features/habits/:
1. HabitsPage.tsx: WeekStrip + grid 2 kolom, animasi intro stagger HANYA pada pembukaan pertama (ui.intro), empty state "No habits yet. Tap Add to create your first one.", apill: sort dan add.
2. WeekStrip.tsx: 7 hari, cincin progres (stroke-dashoffset dan opacity), hari ini/kemarin bisa dipilih, hari lain terkunci dengan toast "You can edit today and yesterday", toast "Editing yesterday"/"Back to today", aria-label sama.
3. HabitCard.tsx: heatmap 10 minggu (start = hari ini minus ((getDay()+6)%7) minus 63, 70 sel, hari depan fut, hari ini today, on/part), tombol check-in.
4. CheckInButton.tsx: tiga state (Check In / Check In n/target / selesai: centang animasi + ×n bila target>1 + Flame streak). Class fresh dan pop persis.
5. useHabitActions.ts: checkIn sesuai spec §5.2 untuk hari terpilih; toast "{name} done" + " · N day streak" bila streak>1, "Undone: {name}"; haptic. Hanya kartu terkait yang berubah (jangan remount seluruh grid agar animasi tidak hilang).
6. Menu sort (Default order / Longest streak / Not done first; tidak disimpan; centang pada yang aktif).
Tombol add (+) memanggil openAdd dari store; form dikerjakan di Stage 5B.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: bandingkan dengan mockup untuk 6 habit seed (heatmap, streak, api level), coba check-in sampai target pada Drink Water, undo, pilih kemarin, tiga opsi sort.
```

---

## STAGE 5B — Habits: detail sheet dan form

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`, isi `HabitsPage.tsx` dan `useHabitActions.ts`.

**Prompt:**
```
Jalankan STAGE 5B. Baca ATURAN GLOBAL dulu.

Tulis file lengkap di src/features/habits/:
1. HabitDetailSheet.tsx: header sticky (edit kiri, ikon+nama berwarna, X), heatmap 17 minggu dengan label M/W/F dan panel .dwrap, 4 tile (Streak + Longest, Total check-ins + Target, Last 30 days, Month goal dengan bar dan "x of N days"; angka berwarna habit), tombol check-in sticky (.stick) "Check in"/"Undo today" (selalu hari ini), Delete dua ketukan (toast "Habit deleted"). Setelah check-in, kartu di belakang dan isi sheet ikut diperbarui (scrollTop sheet dipertahankan).
2. HabitFormSheet.tsx: New/Edit habit (nama maks 28, 12 ikon PICK, 8 warna dengan default acak, stepper 1–6), tombol nonaktif bila nama kosong, Enter = simpan. Create: tutup sheet, tab Habits, sort default, toast "Added {nama}", gulung #main ke bawah smooth. Edit: simpan lalu kembali ke detail (scrollTop 0), toast "Habit saved".
3. Sambungkan: ketuk kartu membuka detail; tombol edit di detail membuka form edit; add (+) membuka form baru. Kirim file HabitsPage.tsx yang diperbarui bila perlu.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: seluruh butir spec §12 yang menyangkut Habits; bandingkan sheet dengan mockup (sticky header dan tombol bawah saat digulung).
```

---

## STAGE 6 — Notes

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt:**
```
Jalankan STAGE 6. Baca ATURAN GLOBAL dulu.

Tulis file lengkap di src/features/notes/:
1. NotesPage.tsx: root: baris folder geser horizontal (.frow) lalu note tanpa folder dua kolom (.notes). Di dalam folder: note milik folder, gradien tinted (.nc.tinted), header sub halaman (nama folder), tombol add langsung membuat note di folder itu. Empty state "Nothing here yet. Tap Add to write a note.". Pin selalu di atas; sort Newest/Oldest/Title A–Z via apill (tidak disimpan).
2. NoteCard.tsx, FolderCard.tsx (tab berwarna, kertas intip, pita bawah berisi nama+jumlah, titik tiga).
3. noteMenus.ts: builder item menu. Note: Pin to top/Unpin, Edit, Move to folder (submenu dengan centang; toast "Create a folder first" bila belum ada folder; toast "Removed from folder"/"Moved to {nama}"), Delete (langsung, toast "Note deleted"). Folder: Rename or recolor, New note here, Delete folder (toast "Folder deleted · notes kept"). Tombol add di root: menu "New note"/"New folder".
4. NoteEditorPage.tsx: judul (maks 40, Enter pindah fokus ke isi), meta tanggal, isi, autosave setiap ketikan (note kosong tidak disimpan, note lama yang dikosongkan dihapus), auto-grow, header: pill kembali (nama folder atau "Notes") + pin (aria-pressed, toast "Pinned"/"Unpinned") + titik tiga (pindah folder, Delete note). Tanpa tab bar. Note baru memfokuskan judul.
5. FolderSheet.tsx: nama maks 20 wajib, 8 warna, toast "Folder added"/"Folder saved".

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: semua alur di atas, termasuk menutup dan membuka ulang aplikasi (data tetap).
```

---

## STAGE 7 — Mood

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt:**
```
Jalankan STAGE 7. Baca ATURAN GLOBAL dulu.

Tulis file lengkap di src/features/mood/:
1. MoodPage.tsx: panel .mp (pill tanggal+jam, wajah, nama mood, dial, tombol), chip tag setelah tersimpan, panel "This week" (7 hari Senin–Minggu, hari ini outline putih, hari depan redup).
2. MoodFace.tsx: SVG (mr1, mr2, mink, mmouth) warna dan mulut interpolasi persis paintMood (mix, rumus mulut).
3. MoodDial.tsx: garis busur persis paintMood (rentang val, derajat, opacity, stroke); interaksi pointer: setPointerCapture, 90 px per level, momentum glide 380 ms ease-out cubic, reduced-motion = langsung; keyboard panah; aria slider (valuenow/valuetext); haptic saat level berubah. Perubahan dial TIDAK boleh merender ulang seluruh halaman (state lokal/ref).
4. Tombol: "Continue" menyimpan mood hari ini, toast "Feeling {nama huruf kecil} today", haptic, animasi pop wajah dan kemunculan tag (class rv); nilai sama dengan tersimpan → "Clear mood" (toast "Mood cleared"). Mengganti nilai mempertahankan tag; nilai sama menghapus entri beserta tag. Kartu mendapat class tint warna ambient (animasi amb 0,6 dtk).
5. WeekMood.tsx.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: drag dial di HP dan desktop, bandingkan rasa momentum dan snap dengan mockup, semua toast.
```

---

## STAGE 8 — Reminders

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt:**
```
Jalankan STAGE 8. Baca ATURAN GLOBAL dulu.

Tulis file lengkap di src/features/reminders/:
1. RemindersPage.tsx: urutan event upcoming (terdekat dulu, tanpa judul) → "Routines" → "Passed" (terbaru dulu, redup); bagian kosong tidak tampil; empty state "No reminders yet. Tap Add to create one."; footer "Prototype · reminders are saved but do not send notifications yet" persis.
2. ReminderCard.tsx: event (ikon kalender, judul, whenTxt, countdown besar berwarna) dan routine (ikon lonceng, freqTxt · jam, teks kecil "in ..."/"Off", Switch bergeser tanpa render ulang halaman, redup saat off). Toggle menyimpan ke DB dan memperbarui countdown kartu itu.
3. Countdown diperbarui setiap 15 dtk lewat useTick tanpa render ulang halaman dan tanpa animasi.
4. ReminderSheet.tsx: segmented Event|Routine; Title maks 40; Event: Date (default hari ini) + Time (09:00); Routine: Daily/Weekly/Monthly, Weekly = 7 lingkaran hari (min 1, default Senin–Jumat, toast "Pick at least one day"), Monthly = stepper 1–31, "Remind me at"; warna 8; Save (nonaktif bila judul kosong; toast "Reminder added"/"Reminder saved"; validasi "Pick a date"); mode ubah: Delete dua ketukan (toast "Reminder deleted").

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: buat event 2 menit dari sekarang dan lihat countdown berjalan; routine daily/weekly/monthly menampilkan "in ..." yang benar.
```

---

## STAGE 9A — Analyze

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt:**
```
Jalankan STAGE 9A. Baca ATURAN GLOBAL dulu.

Tulis file lengkap di src/features/analyze/:
1. AnalyzePage.tsx: apill dengan ikon sliders → menu Week/Month/Year (centang; ganti rentang mengatur ulang ke periode terbaru), chip periode (4/4/2, terbaru di kanan dan terpilih), readout "Tap a point for details" → "{label} · {n}% of habits done", tile Average rate (Ring + Strong/Steady/Room to grow) dan Total check-ins (+ "Last period: n"), "By habit" dengan bar tumbuh (.bar.g).
2. CompletionChart.tsx: SVG persis chartSVG (grid, label sumbu, kurva halus Catmull-Rom tn=.18 dengan clamp, gradien garis, titik dan ukuran bergantung jumlah titik, titik terpilih membesar, area hit r=14). Animasi draw HANYA saat halaman/rentang dibuka, bukan saat titik diketuk.
Pakai fungsi dari src/domain/analyze.ts; jangan menulis ulang rumus.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: bandingkan dengan mockup untuk data seed yang sama (lihat beberapa titik dan dua tile pada minggu ini, bulan ini, tahun ini).
```

---

## STAGE 9B — Recap dan Mood recap

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt:**
```
Jalankan STAGE 9B. Baca ATURAN GLOBAL dulu.

Tulis file lengkap di src/features/recap/:
1. RecapPage.tsx: judul sub halaman dan tombol tahun ‹ › di apill (› nonaktif di tahun berjalan, opacity .35) persis mockup; heatmap 19 kolom (.recapgrid, hari depan class fut, warna recapColor); label Jan 01 / Dec 31; ketuk sel → teks kanan atas "{tanggal} · n of N habits"; legend Less/More; 4 tile (Year average, Total check-ins, Perfect days, Best streak); tombol "Share summary" menyalin teks via platform/clipboard (toast "Summary copied").
2. MoodRecap.tsx: heatmap mood (warna per level), ketuk sel → "{tanggal} · {Mood} · tag" atau "No entry", tile Average mood (berwarna) dan Days logged, "By mood" 5 baris.
Pakai fungsi dari src/domain/recap.ts dan mood.ts.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: bandingkan angka tile dengan mockup untuk tahun ini dan tahun lalu.
```

---

## STAGE 10 — Profile, Edit profile, More

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt:**
```
Jalankan STAGE 10. Baca ATURAN GLOBAL dulu.

Tulis file lengkap:
1. src/features/profile/ProfilePage.tsx: avatar besar, nama (atau "My habits"), "Since {Mon YYYY}", streak tertinggi dengan Flame, 4 statistik, heatmap 22 minggu (color-mix aksen), 3 habit teratas; latar gradien lewat body.prof dan --pc (habit dengan streak aktif tertinggi); tombol edit di header → Edit profile (kembali → Profile).
2. src/features/profile/EditProfilePage.tsx: foto (Change photo/Remove, input file tersembunyi, crop persegi 192px JPEG 0,82, toast "Photo updated"), nama maks 28 tersimpan saat mengetik; avatar header ikut berubah.
3. src/features/more/MorePage.tsx: grup navigasi (Edit profile; Analyze; Recap), Daily check-in (Switch + input time), Haptic feedback, Copy data as JSON (toast "Data copied"), Reset to sample data (dua ketukan "Tap again to reset", toast "Sample data restored"), Delete all habits (dua ketukan "Tap again to delete everything", toast "All habits deleted"), footer "MindMe prototype · data stays in this browser". Toggle bergeser tanpa render ulang halaman. Reset mengembalikan seluruh data contoh dan mengosongkan profil; Delete hanya habit.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: semua halaman dan menu di aplikasi sudah bisa dibuka dan berfungsi; alur kembali Profile ↔ Edit profile ↔ More sama dengan mockup.
```

---

## STAGE 11 — PWA offline

**Lampirkan:** BUILD.md, `docs/API.md`, isi `vite.config.ts`, `index.html`, `src/main.tsx`.

**Prompt:**
```
Jalankan STAGE 11. Baca ATURAN GLOBAL dulu.

Tujuan: dapat diinstal dan 100% offline, tanpa mengubah UI.

Tulis:
1. vite.config.ts final (VitePWA autoUpdate, manifest, precache js/css/html/svg/png/woff2, navigateFallback, path icon benar) dan beri penjelasan singkat setiap opsi.
2. src/main.tsx dengan registerSW (virtual:pwa-register) tanpa UI/banner baru; update diam-diam.
3. index.html: meta/link yang diperlukan (favicon, apple-touch-icon relatif './icons/...').
4. docs/PWA-CHECK.md: langkah uji offline lewat npm run build → npm run preview → DevTools Network Offline → reload; uji instal Android Chrome dan iOS Safari; periksa tidak ada URL eksternal di dist (perintah pencarian untuk Windows PowerShell DAN bash); catatan ukuran precache.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual = isi PWA-CHECK.md; saya yang menjalankan dan melapor.
```

---

## STAGE 12 — Platform native dan persiapan Capacitor

**Prasyarat:** Stage 0 bagian C sudah dijalankan (paket Capacitor terpasang).

**Lampirkan:** BUILD.md, `docs/API.md`, isi `src/platform/*`, `capacitor.config.ts`, `package.json`.

**Prompt:**
```
Jalankan STAGE 12. Baca ATURAN GLOBAL dulu. Paket Capacitor sudah terpasang (core, haptics, local-notifications, share, status-bar, splash-screen, cli, ios, android).

Tujuan: UI tetap sama, fitur native menyala di Capacitor, web tetap jalan.

Tulis file lengkap:
1. src/platform/platform.ts (isNative via Capacitor.isNativePlatform), haptics.ts (native: Haptics.impact light; web: navigator.vibrate(12); hormati pengaturan), clipboard.ts, share.ts (native Share; web navigator.share → fallback clipboard), notifications.ts. Plugin Capacitor dipakai lewat dynamic import agar build web tidak bergantung padanya.
2. notifications.ts: jadwalkan ulang SEMUA notifikasi saat reminder/daily check-in disimpan, diubah, di-toggle, dihapus, dan saat app dibuka: event (sekali), routine daily/weekly/monthly (jadwalkan N kemunculan ke depan lewat nextRem bila plugin tidak mendukung pola bulanan), Daily check-in dari settings. Izin notifikasi diminta saat pertama ada reminder aktif. Di web no-op.
3. Perubahan kecil di tempat yang memanggil modul platform (kirim blok CARI/GANTI).
4. Status bar gelap + overlay web view, splash hitam (kode inisialisasi di main.tsx, hanya di native).
5. docs/CAPACITOR.md: perintah npx cap init (pakai capacitor.config.ts yang ada), cap add ios/android, alur build → cap sync → cap open, izin di Info.plist/AndroidManifest (termasuk exact alarm Android 12+), cara debug, cara membuat ikon/splash dari satu gambar 1024px dengan @capacitor/assets.
Footer Reminders: biarkan sama dan catat sebagai keputusan untuk saya.

Penutup sesuai ATURAN GLOBAL no. 10. Cek manual: npm run build dan npm test tetap lulus; langkah uji di emulator Android.
```

---

## STAGE 13 — Audit akhir (dikerjakan bersama)

AI chat tidak bisa membandingkan layar, jadi pengujian dilakukan **kamu**, perbaikan dilakukan AI.

**Lampirkan:** mockup, spec, BUILD.md, `docs/API.md`.

**Prompt 1 — buat daftar uji:**
```
Jalankan STAGE 13, langkah 1. Baca ATURAN GLOBAL dulu.

Buat docs/ACCEPTANCE.md: daftar uji manual berbentuk tabel (Nomor | Langkah | Hasil yang seharusnya | Lulus?). Cakup: seluruh butir spec §12; setiap halaman, sheet, menu, toast, dan animasi di mockup (intro stagger, pop, flame level 0–3, draw grafik, bar grow, swap, indikator tab, sheet, dial mood, countdown); state khusus (target>1, hari kemarin, event passed, routine off, folder kosong, mood tiap level, tahun lalu di Recap, profil dengan/tanpa foto); reduced-motion; data (tutup-buka, export lalu import, reset, delete all, ganti hari); offline. Untuk tiap baris UI sebutkan "bandingkan dengan MindMe.html di lebar 390px dan 360px". Urutkan dari yang paling berisiko beda dari mockup. Bagi menjadi bagian yang bisa diuji per sesi 15 menit.
Penutup sesuai ATURAN GLOBAL no. 10 (tanpa RINGKASAN API).
```

**Prompt 2 — perbaikan (ulangi sesuai temuan):**
```
STAGE 13, perbaikan. Temuan dari pengujian saya (nomor ACCEPTANCE.md, apa yang terjadi, apa yang seharusnya sesuai mockup, screenshot bila ada):
[tempel temuan]

Lampiran tambahan: isi file yang terkait (saya tempel di bawah).
Perbaiki hanya temuan ini dengan blok CARI/GANTI atau file lengkap. Jangan mengubah hal lain. Jelaskan akar masalah satu kalimat per temuan dan langkah cek ulang.
[tempel file terkait]
```

Selesai bila semua baris ACCEPTANCE.md lulus.

---

## Tips

- **Satu chat per stage** supaya konteks tidak penuh. Bawa `docs/API.md` sebagai ingatan antar stage.
- Kalau jawaban AI terputus: ketik **"lanjut"**.
- Kalau AI melenceng dari mockup: *"Selisih dari mockup pada X. Ikuti MindMe.html persis; perbaiki hanya itu."*
- Kalau AI menulis CSS baru atau mengubah `mockup.css`: tolak, minta pakai class yang sudah ada.
- Kalau AI bilang "sudah saya tes": ingatkan bahwa dia tidak bisa menjalankan kode, minta ganti jadi Cek manual.
- Commit git setelah tiap stage supaya mudah rollback.
