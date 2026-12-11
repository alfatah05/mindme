# Habitgrid — Product & System Spec

> Dokumen ini adalah spesifikasi universal (tanpa stack) untuk aplikasi **Habitgrid**, habit tracker pribadi bergaya iOS.
> Pasangannya adalah mockup interaktif `Habitgrid.html` (satu file, HTML/CSS/JS murni). Mockup itu adalah **sumber kebenaran visual dan perilaku**. Dokumen ini menjelaskan *apa* isi tiap layar, *data* yang dibutuhkan, *aturan bisnis*, dan *skema database* supaya bisa dibangun di stack apa pun.
>
> **Cara memakai dengan AI:** kirim dokumen ini bersama `Habitgrid.html`. Kalau ada konflik, perilaku di mockup menang untuk UI, dokumen ini menang untuk aturan data dan edge case.

---

## 1. Ringkasan produk

| Hal | Isi |
|---|---|
| Nama | Habitgrid |
| Jenis | Aplikasi mobile (target iOS look & feel), satu pengguna, personal |
| Inti | Tiap habit punya kartu berwarna dengan heatmap seperti GitHub contributions. Pengguna check-in setiap hari dan melihat konsistensinya |
| Mode tampilan | Dark only |
| Bahasa UI | Inggris (label seperti di mockup) |
| Cakupan | Habits, Notes (dengan folder), Mood, Reminders (event dan rutinitas), Analyze, Recap (termasuk recap mood), Profile, More |
| Di luar cakupan versi 1 | Sosial, gamifikasi, multi-user, sinkronisasi antar perangkat |

**Prinsip desain**
- Minimalis, gelap, bahasa visual iOS: sudut sangat membulat, tombol pill, tab bar melayang.
- Satu habit = satu warna. Warna itu dipakai konsisten di kartu, heatmap, tombol, dan detail.
- Permukaan gelap **flat** (satu warna abu gelap, tanpa gradien, tanpa blur, tanpa shadow). Gradien hanya dipakai di belakang tab bar (header solid hitam), serta latar kartu habit (§10). Kartu Notes, Mood, dan Reminders flat tanpa gradien.
- Aksi utama (check-in) harus bisa dilakukan dengan satu ketukan dari layar utama.

---

## 2. Peta navigasi

```
Tab bar (melayang, icon saja, 4 tab)     Header (semua halaman)
 ├─ Habits   (home)                       ├─ judul rata kiri
 ├─ Notes                                 ├─ pill aksi (icon saja, tanpa label)
 ├─ Mood                                  └─ lingkaran avatar → halaman Profile
 └─ Reminders

Isi pill aksi di halaman utama (selalu diakhiri tombol More):
 Habits     sort · add (+)  → sheet "New habit"
 Notes      sort · add (+)  → menu "New note" / "New folder"
 Mood       (hanya More)
 Reminders  add (+)         → sheet "New reminder"

Sub halaman (chevron tanpa lingkaran di kiri judul; ketuk untuk kembali):
 More ─┬─ Analyze   (kembali → More)
       └─ Recap     (kembali → More)
 Profile            (dari avatar; kembali → halaman asal)
 Folder di Notes    (isi satu folder; kembali → daftar Notes)
```

- Tab bar berisi 4 icon: grid (Habits), dokumen (Notes), wajah (Mood), lonceng (Reminders). Tab aktif = pill putih dengan icon hitam; pill itu meluncur antar tab. Di sub halaman (More, Analyze, Recap, Profile, Edit profile, folder Notes), tab bar disembunyikan.
- More dibuka dari tombol More (tiga titik) di ujung pill header halaman utama; More berisi tautan ke Analyze dan Recap. Kembali dari More ke halaman utama tempat ia dibuka.
- Tidak ada animasi pindah halaman. Pindah tab langsung mengganti isi dan scroll kembali ke atas.
- Sheet muncul dari bawah, ditutup dengan tombol X, ketuk area gelap di luar sheet, atau tombol `Esc`. Ada 4 jenis sheet: Habit detail, New/Edit habit, Folder (baru/ubah), Reminder (baru/ubah). Note memakai halaman editor.
- Tidak ada subjudul/keterangan di atas isi halaman (tanggal dan "n of N done" sudah dihapus di semua halaman).

---

## 3. Inventaris layar

Untuk tiap layar: tujuan, isi, data yang dibaca, aksi, dan state khusus.

### 3.1 Habits (home)

**Tujuan:** melihat semua habit hari ini dan check-in cepat.

**Header:** judul "Habits" (kiri) · pill aksi: icon sort, icon add (+), icon More · avatar. Tidak ada subjudul.

**Strip minggu:** panel flat di atas grid berisi 7 hari terakhir (hari ini paling kanan). Tiap hari punya cincin progres (rasio hari, §5.4): hijau untuk hari terpilih, abu gelap `#58585D` untuk lainnya, tanpa isi putih. Hanya **hari ini** dan **kemarin** yang bisa dipilih; tombol kartu mengikuti hari terpilih. Pindah tab mengembalikan pilihan ke hari ini.

**Grid:** 2 kolom, jarak 12px. Kartu tanpa border, latar gradien warna habit (§10).

**Anatomi kartu habit**
1. Icon + nama (satu baris, elipsis).
2. Heatmap mini: **10 minggu**, 7 baris (Senin di atas), 1 kolom = 1 minggu. Hari depan disembunyikan, hari ini diberi outline di dalam kotak. Sel selesai warna penuh, sebagian ±48%, kosong putih tipis.
3. Tombol check-in (pill penuh, 44px).

| Kondisi hari terpilih | Tampilan | Ketuk |
|---|---|---|
| `count = 0` | "Check In" | `count + 1` |
| `0 < count < target` | "Check In" + `count/target` | `count + 1` |
| `count >= target` | Centang hitam di lingkaran putih, `×count` bila target > 1, api + angka streak (diam, tidak bergantian) | Reset hari itu |

**Level api:** streak 1 = redup tanpa animasi; 2–3 = level 1; 4–5 = level 2 (inti kuning); 6+ = level 3 (gradien terang + percikan). Tanpa blur/shadow. Mati bila reduce-motion.

**Menu sort (icon sort di pill; hanya tampilan, tidak disimpan)**
- Default order (urutan buatan pengguna)
- Longest streak (streak aktif terpanjang dulu)
- Not done first (yang belum selesai hari ini di atas)

**Empty state (tidak ada habit):** teks tengah "No habits yet. Tap Add to create your first one." (Add = icon + di pill header)

**Data dibaca:** semua habit (tidak diarsipkan), log 70 hari terakhir per habit, streak aktif per habit.

---

### 3.2 Habit detail (bottom sheet)

**Tujuan:** melihat riwayat dan statistik satu habit, check-in/undo, hapus.

**Layout (atas ke bawah)**
1. **Header sticky**, background solid (tidak ikut tergulung): tombol edit (kiri) · icon + nama habit · tombol X. Edit membuka form seperti New habit (judul "Edit habit", tombol "Save changes"); setelah disimpan kembali ke detail, toast "Habit saved". Riwayat tetap ada.
2. **Heatmap besar** dalam panel flat `#1C1C1E` tanpa border dan gradien: **17 minggu**, 7 baris (Senin di atas), tiap kolom = satu minggu. Label baris `M`, `W`, `F`. Hari hari ini diberi outline. Hari di masa depan (di minggu berjalan) disembunyikan.
3. **4 tile statistik (grid 2×2):**
   | Tile | Angka besar | Catatan kecil |
   |---|---|---|
   | Streak | streak aktif | `Longest: {best streak}` |
   | Total check-ins | jumlah seluruh `count` | `Target: {target}× a day` |
   | Last 30 days | persen hari selesai dalam 30 hari terakhir (termasuk hari ini) | `of days completed` |
   | Month goal | persen = hari selesai bulan ini ÷ jumlah hari **dalam sebulan penuh** | progress bar + `{x} of {N} days` |
   Angka besar berwarna habit.
4. **Tombol Check in / Undo today (sticky di bawah):** saat sheet dibuka tombol langsung tampak menempel di dasar layar. Ketika pengguna menggulung sampai posisi aslinya (di atas tombol Delete), tombol menempel di posisi aslinya. Di belakangnya ada gradien tipis supaya konten yang lewat tidak bertabrakan.
   - Belum selesai → "Check in" (putih), ketuk = `count + 1`.
   - Sudah selesai → "Undo today" (abu gelap), ketuk = reset hari ini.
5. **Delete habit:** tombol merah transparan. Ketuk pertama berubah jadi "Tap again to delete" (kembali normal setelah 3 detik). Ketuk kedua menghapus habit beserta seluruh lognya, menutup sheet, toast "Habit deleted".

Setelah check-in dari sheet, kartu di belakang dan isi sheet ikut diperbarui.

---

### 3.3 New habit (bottom sheet)

**Field**

| Field | Aturan | Default |
|---|---|---|
| Name | teks, wajib, maks 28 karakter, di-trim | kosong |
| Icon | pilih satu dari 12 | `star` |
| Color | pilih satu dari 8 | acak dari 8 warna |
| Times per day (target) | stepper 1–6 | 1 |

- Tombol "Create habit" nonaktif selama nama kosong. `Enter` di kolom nama = Create.
- Setelah dibuat: sheet menutup, pindah ke tab Habits, urutan kembali ke default, habit baru berada di **paling bawah** (layar digulung ke bawah), toast `Added {nama}`.
- Habit baru mulai tanpa riwayat.

**Pilihan icon (12):** `run, drop, book, lotus (meditasi), leaf, stretch, heart, moon, sun, flame, star, bolt`.
**Pilihan warna (8):** `#FF7A1A` oranye, `#FFC61A` kuning, `#7BE05A` hijau, `#3DD6C6` teal, `#5FA8C8` biru, `#8A86E8` indigo, `#B06CF0` ungu, `#FF5C7C` pink.

---

### 3.4 Analyze

**Tujuan:** melihat tren penyelesaian habit dalam satu periode.

**Header:** sub halaman dari More: chevron + "Analyze" · pill berisi satu icon range (slider) yang membuka menu Week / Month / Year (centang pada yang aktif). Mengganti rentang mengatur ulang periode ke yang terbaru.

**Chip periode (scroll horizontal, yang terbaru di kanan dan terpilih default):**
- Week: 4 chip, minggu **Senin–Minggu**. Contoh `DEC 7-13`, `NOV 30-DEC 6`.
- Month: 4 chip, contoh `DECEMBER 2026`.
- Year: 2 chip (tahun ini dan tahun lalu).

**Grafik "Completion over time"** (garis halus, gradien warna biru → hijau-kuning menurut nilai, sumbu Y 0–100, gridline tiap 25)
- Week: satu titik per hari (7 slot). Label X `Dec 7`…
- Month: satu titik per hari. Label X tiap 5 hari.
- Year: satu titik per bulan (rata-rata rasio harian bulan itu). Label `Jan`…`Dec`.
- Hari/bulan yang belum terjadi **tidak digambar** (slot sumbu tetap ada).
- Nilai titik = **rasio hari** × 100 (lihat §5.4).
- Ketuk titik → baris di atas grafik berubah menjadi `Dec 9 · 83% of habits done` dan titik membesar. Default teks: "Tap a point for details".
- Saat tab dibuka, garis tergambar bertahap dari kiri ke kanan.

**Tile (2 kolom)**
- *Average rate:* cincin persen = rata-rata rasio harian selama hari yang sudah lewat dalam periode. Label di bawahnya: ≥ 75% "Strong", ≥ 50% "Steady", selain itu "Room to grow".
- *Total check-ins:* jumlah seluruh `count` dalam periode + `Last period: {n}` (periode sebelumnya dengan panjang sama).

**By habit:** satu baris per habit: icon berwarna, nama, bar progres, persen = (hari selesai ÷ hari yang sudah lewat dalam periode). Bar memanjang dari kiri saat muncul.

---

### 3.5 Recap

**Tujuan:** gambaran satu tahun penuh dalam satu heatmap.

**Header:** sub halaman dari More: chevron + `{tahun} Recap` · pill berisi dua icon: `‹` (tahun sebelumnya) dan `›` (tahun berikutnya, nonaktif di tahun berjalan).

**Heatmap tahunan**
- Satu sel = satu hari. Grid **19 kolom**, diisi per baris mulai 1 Jan (kiri atas) sampai 31 Des. Label `Jan 01` di kiri atas, `Dec 31` di kanan bawah.
- **5 level hitam → putih** berdasarkan rasio hari (§5.4). Sel paling terang = hari paling rajin.

  | Level | Rasio hari | Warna |
  |---|---|---|
  | 0 | 0 | `#232326` |
  | 1 | > 0 – 25% | `#58585D` |
  | 2 | > 25 – 50% | `#8E8E94` |
  | 3 | > 50 – 75% | `#C6C6CB` |
  | 4 | > 75% | `#FFFFFF` |
  | – | hari di masa depan | `#0F0F10` (lebih gelap dari level 0) |

- Legend `Less ▪▪▪▪▪ More` di bawah grid.
- Ketuk sel → teks kecil di kanan atas grid: `Dec 9 · 5 of 6 habits` (kosong bila hari masa depan).

**Tile (grid 2×2)**
| Tile | Isi |
|---|---|
| Year average | cincin persen: rata-rata rasio harian untuk hari yang sudah lewat · "of habits done per day" |
| Total check-ins | jumlah seluruh `count` tahun itu · `across {n} habits` |
| Perfect days | jumlah hari dengan rasio = 100% (dan habit > 0) · "every habit done" |
| Best streak | streak terbaik tertinggi dari semua habit · "days in a row" |

**Bagian Mood (di bawah tile statistik; mengikuti tahun yang dipilih)**
- Heatmap mood setahun, 19 kolom, pola sama dengan heatmap habit. Warna sel = warna mood hari itu; tanpa entri = abu gelap; hari depan lebih gelap. Label `Jan 01` / `Dec 31`, legend `Awful ▪▪▪▪▪ Great`. Ketuk sel → teks kanan atas: `Dec 9 · Good · Calm, Tired` atau `Dec 9 · No entry`.
- Tile: **Average mood** (angka 1.0–5.0, berwarna sesuai mood terdekat, catatan `Mostly {Good}`) dan **Days logged** (jumlah hari yang punya entri tahun itu).
- **By mood:** 5 baris (Great → Awful): icon wajah, nama, bar (persen dari hari yang tercatat), jumlah hari.

**Tombol "Share summary":** menyalin teks ke clipboard (toast "Summary copied"):
`My {tahun} habit recap: {total} check-ins, {avg}% average completion, {perfect} perfect days.`
Di aplikasi nyata ini bisa diganti share sheet / gambar.

---

### 3.6 More (sebelumnya Settings)

**Tujuan:** pintu ke halaman sekunder dan pengaturan. Sub halaman: dibuka dari tombol More di header, chevron kembali ke halaman asal.

**Header:** chevron + "More" · avatar (tanpa pill).

Empat grup gaya list iOS:

1. **Navigasi:** `Analyze ›` dan `Recap ›` (icon berwarna dalam kotak membulat, panah di kanan).
2. **Daily check-in** (toggle) — "One nudge to check in every day" · **Time** (input jam, default `07:30`). Dipindah dari halaman Reminders.
3. **Haptic feedback** (toggle) — "Short buzz on check-in, where supported".
4. **Copy data as JSON** (menyalin seluruh data) · **Reset to sample data** · **Delete all habits**.
   - Reset dan Delete memakai konfirmasi dua ketukan: ketuk pertama mengubah label jadi "Tap again to reset" / "Tap again to delete everything", batal otomatis setelah 3 detik.
   - Reset mengembalikan *seluruh* data contoh (habit, folder, note, mood, reminder) dan mengosongkan profil. Delete all habits hanya menghapus habit; note, mood, dan reminder tetap.

Footer kecil: "Habitgrid prototype · data stays in this browser".

**Catatan:** toggle bergeser dengan animasi tanpa render ulang halaman. Daily check-in dan jamnya hanya menyimpan pengaturan (belum mengirim notifikasi). Haptic memakai getar 12 ms bila perangkat mendukung.

---

### 3.7 Komponen global

| Komponen | Perilaku |
|---|---|
| Header (ikut tergulung) | Kiri: judul rata kiri 30px/700. Di sub halaman: satu pill (tinggi 44px) berisi chevron 14px + judul kecil 17px/600, satu area ketuk untuk kembali. Kanan: **pill aksi** (tinggi 44px, tiap tombol 40px, **icon saja tanpa label**, pill hilang bila tidak ada aksi) lalu **avatar** 44px (tidak tampil di halaman Profile). Latar hitam solid, padding atas 12px (+ safe area) dan bawah 12px, sama dengan jarak antar kartu; padding kiri-kanan 20px |
| Avatar | Lingkaran 44px. Isi: foto profil, atau huruf pertama nama, atau icon orang bila nama kosong. Ketuk → Profile |
| Segmented control | Pill gelap, segmen aktif putih dengan teks hitam. Dipakai di sheet Reminder (Event/Routine, Daily/Weekly/Monthly) |
| Tab bar | Melayang di bawah, 4 tab, tanpa tombol + di sampingnya. Di belakangnya ada gradien gelap (transparan → hitam) agar terbaca di atas konten |
| Toast | Pill gelap di atas tab bar, muncul ±1,9 detik, animasi naik dengan pegas |
| Menu popover | Muncul di bawah tombol pemicunya, rata kanan, animasi skala. Tertutup saat klik di luar atau `Esc` |
| Bottom sheet | Naik dari bawah (±0,55 dtk, kurva iOS), lebar maks 480px, sudut atas 34px, scrim gelap di belakang. Jenis: detail, new habit, note, folder, reminder |
| Konfirmasi dua ketukan | Pola untuk aksi destruktif di sheet/halaman (hapus habit, note, reminder, reset, hapus semua). Tidak ada dialog modal. Pengecualian: Delete di menu titik tiga (note/folder) langsung menghapus, lihat §8 |

---

### 3.8 Notes

**Tujuan:** catatan cepat yang bisa dikelompokkan ke folder.

**Header:** "Notes" · pill: sort, add, More · avatar. Add membuka menu `New note` / `New folder`. Di dalam folder header jadi sub halaman (chevron + nama folder) dengan pill sort dan add; add langsung membuat note di folder itu.

**Layout:** di root, folder dalam satu baris geser horizontal di atas, lalu note tanpa folder dalam dua kolom (jarak 12px). Di dalam folder: note milik folder itu, bergradien kiri ke kanan sewarna folder. Note yang di-pin selalu paling atas.

**Kartu note:** flat `#1C1C1E`, tanpa gradien dan border, radius 26. Judul 19px/700, pratinjau isi abu 12.5px maksimum 8 baris, footer: tanggal huruf kapital (`TODAY` atau `WED, DEC 9`), icon pin bila di-pin, tombol titik tiga. Judul kosong tampil "Untitled".

**Kartu folder:** tinggi 150, lebar setengah kolom, tab berwarna penuh, badan bergradien gelap seperti kartu habit, dua kertas redup mengintip, pita bawah bernuansa warna folder berisi nama, jumlah note, dan tombol titik tiga. Ketuk → isi folder.

**Menu titik tiga note:** Pin to top / Unpin · Edit · Move to folder (submenu: No folder + daftar folder dengan centang; bila belum ada folder → toast "Create a folder first") · Delete (langsung, toast "Note deleted").
**Menu titik tiga folder:** Rename or recolor (sheet Folder) · New note here · Delete folder (note di dalamnya kembali ke root, toast "Folder deleted · notes kept").
**Sort (icon sort di pill, hanya tampilan):** Newest first (default, berdasar waktu ubah), Oldest first, Title A–Z. Pin tetap di atas.

**Editor note (halaman penuh, sub halaman):** dibuka dari kartu note, "New note", atau "Edit". Header: pill kembali (nama folder atau "Notes") + pill pin dan titik tiga (pindah folder, Delete note). Isi: judul besar (maks 40), tanggal, isi tanpa kotak. **Auto save** setiap ketikan, tanpa tombol simpan. Note kosong tidak disimpan (note lama yang dikosongkan dihapus). Tanpa tab bar.
**Sheet Folder:** Name (maks 20, wajib) · 8 warna · "Save folder". Toast `Folder added` / `Folder saved`.
**Empty state:** "Nothing here yet. Tap Add to write a note."

---

### 3.9 Mood

**Tujuan:** log mood harian dengan satu ketukan. Halaman hanya berisi dua blok; heatmap dan statistik ada di Recap (§3.5).

**Header:** "Mood" · pill: hanya More · avatar.

1. **Mood picker** — panel dengan gradien warna mood: pill tanggal+jam, wajah besar, nama mood, dial busur bergaris, tombol putih.
   - Geser dial (atau tombol panah) untuk memilih; warna dan mulut wajah berubah mulus, lalu mengunci ke level terdekat (Awful, Bad, Okay, Good, Great).
   - "Continue" menyimpan mood hari ini dan memunculkan chip **tag** multi-pilih: Calm, Energized, Focused, Grateful, Tired, Stressed, Anxious, Social.
   - Bila nilai di dial sama dengan yang tersimpan, tombol menjadi "Clear mood".
2. **This week** — panel flat berisi 7 hari Senin–Minggu; tiap hari lingkaran berisi wajah mood berwarna (kosong bila tanpa entri). Hari ini diberi outline putih, hari depan diredupkan.

Warna mood: Awful `#FF5C7C`, Bad `#FF7A1A`, Okay `#FFC61A`, Good `#7BE05A`, Great `#3DD6C6`. Hanya hari ini yang bisa dicatat.

---

### 3.10 Reminders

**Tujuan:** pengingat custom untuk kegiatan. Dua jenis: **Event** (sekali, tanggal + jam, dengan countdown) dan **Routine** (berulang harian/mingguan/bulanan).

**Header:** "Reminders" · pill: add, More · avatar.

**Isi (berurutan, bagian kosong tidak tampil):** event yang belum lewat (tanpa judul, terdekat dulu) · `Routines` · `Passed` (event lewat, redup, terbaru dulu). Empty: "No reminders yet. Tap Add to create one."

**Kartu event:** icon kalender berwarna, judul, `Today · 14:30` / `Tomorrow · …` / `Fri, Dec 18 · …`, dan **countdown besar** di kanan berwarna event: `1h 11m`, `2d 3h`, `45m`; `Passed` bila sudah lewat. Countdown diperbarui tiap 15 detik tanpa render ulang.
**Kartu routine:** icon lonceng, judul, `{pola} · {jam}` (`Every day` / `Mon, Wed, Fri` / `Monthly · day 1`), di kanan teks kecil `in 5h 10m` (kemunculan berikutnya, atau `Off`) dan switch on/off yang bergeser dengan animasi. Routine off diredupkan.
Ketuk kartu → sheet ubah.

**Sheet Reminder:** segmented `Event | Routine` · Title (maks 40, wajib) ·
- *Event:* Date (default hari ini), Time (default 09:00).
- *Routine:* segmented `Daily | Weekly | Monthly`; Weekly = 7 lingkaran hari M–S (minimal 1, default Senin–Jumat); Monthly = stepper "Day of month" 1–31; "Remind me at" (jam).
- Color (8 warna) · "Save reminder". Mode ubah: "Delete reminder" (dua ketukan). Toast `Reminder added/saved/deleted`.

**Catatan:** prototipe hanya menyimpan, belum mengirim notifikasi (§8).

---

### 3.11 Profile (kartu pamer) dan Edit profile

**Profile** (dari avatar, hanya tampilan): layout profil biasa (tanpa kartu pembungkus) yang muat dalam satu screenshot: avatar di tengah, nama, "Since", streak tertinggi, empat statistik, heatmap 22 minggu, 3 habit teratas. Gradien tipis di 40% layar bagian atas sesuai warna habit dengan streak aktif tertinggi. Header punya tombol edit yang membuka Edit profile (kembali → Profile).

**Edit profile** (More → Edit profile; kembali → More): foto (Change/Remove) dan nama (maks 28, tersimpan saat mengetik). Foto dipotong persegi, 192px, JPEG 0,82.

---

## 4. Model data

### 4.1 Entitas dan field

**Habit**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | id unik | |
| `name` | string(28) | wajib, tidak kosong setelah trim |
| `icon` | enum | salah satu dari 12 kunci icon (§3.3) |
| `color` | string hex `#RRGGBB` | salah satu dari 8 warna (boleh diperluas) |
| `target_per_day` | integer 1–6 | berapa kali per hari agar dianggap selesai |
| `position` | integer | urutan default; habit baru di akhir |
| `created_at` | timestamp | |
| `archived_at` | timestamp, nullable | (lihat §8, belum ada di mockup) |

**HabitLog** (satu baris per habit per hari yang punya check-in)

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | id unik | |
| `habit_id` | FK → Habit | hapus habit = hapus lognya |
| `log_date` | date (tanggal lokal pengguna, tanpa jam) | |
| `count` | integer ≥ 1 | jumlah check-in hari itu. Baris dihapus kalau kembali ke 0 |
| `updated_at` | timestamp | |
| Unik | `(habit_id, log_date)` | |

**UserSettings** (satu baris)

| Field | Tipe | Default |
|---|---|---|
| `reminder_enabled` | boolean | true |
| `reminder_time` | `HH:MM` | `07:30` |
| `haptics_enabled` | boolean | true |
| `timezone` | string IANA | zona perangkat |
| `week_starts_on` | enum | Monday (di mockup tetap Senin) |

**Folder**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | id unik | |
| `name` | string(20) | wajib |
| `color` | hex | salah satu dari 8 warna |

**Note**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | id unik | |
| `title` | string(40) | boleh kosong (tampil "Untitled") bila `body` ada |
| `body` | text | boleh kosong bila `title` ada |
| `folder_id` | FK → Folder, nullable | kosong = di root. Hapus folder → `folder_id` dikosongkan |
| `pinned` | boolean | |
| `updated_at` | timestamp | dasar urutan dan tanggal di kartu |

**MoodEntry** (satu per hari): `log_date` (unik), `value` 1–5, `tags` (daftar string dari 8 tag).

**Reminder**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | id unik | |
| `kind` | enum `event` / `routine` | |
| `title` | string(40) | wajib |
| `color` | hex | |
| `remind_time` | `HH:MM` | |
| `event_date` | date | hanya event |
| `freq` | enum `daily` / `weekly` / `monthly` | hanya routine |
| `weekdays` | integer[] 0=Senin … 6=Minggu | routine weekly |
| `day_of_month` | integer 1–31 | routine monthly |
| `enabled` | boolean | routine; event selalu aktif |

**Profile** (satu baris): `display_name` string(28), `photo` data URL atau URL (nullable).

`UserSettings.reminder_enabled` / `reminder_time` kini dikenal sebagai **Daily check-in** di halaman More.

> Mockup menyimpan seluruh data sebagai satu objek JSON di penyimpanan browser:
> ```json
> {
>   "habits": [
>     { "id": "h0", "name": "Morning Run", "icon": "run", "color": "#FF7A1A",
>       "target": 1, "log": { "2026-12-10": 1, "2026-12-11": 1 } }
>   ],
>   "set": { "reminder": true, "time": "07:30", "haptics": true },
>   "folders": [ { "id": "f0", "name": "Personal", "color": "#B06CF0" } ],
>   "notes": [ { "id": "n1", "title": "Books to read", "body": "...", "folder": "f0", "pin": false, "ts": 1796900000000 } ],
>   "mood": { "2026-12-10": { "v": 4, "tags": ["Calm"] } },
>   "rem": [
>     { "id": "r0", "kind": "event", "title": "Team meeting", "date": "2026-12-11", "time": "15:30", "color": "#5FA8C8", "on": true },
>     { "id": "r4", "kind": "routine", "title": "Morning run", "freq": "weekly", "time": "07:30", "days": [0,1,2,3,4,5], "dom": 1, "color": "#FF7A1A", "on": true }
>   ],
>   "profile": { "name": "", "img": "" }
> }
> ```
> Data lama tanpa field baru diisi data contoh saat dimuat. Reminder lama bentuk `{label, time, days, habit}` dimigrasi menjadi routine mingguan.
>
> Itu juga format hasil "Copy data as JSON". Bentuk ini bisa dijadikan format impor/ekspor.

### 4.2 Skema tabel (netral SQL)

```sql
habits (
  id              PK,
  name            VARCHAR(28)  NOT NULL,
  icon            VARCHAR(16)  NOT NULL,
  color           CHAR(7)      NOT NULL,
  target_per_day  SMALLINT     NOT NULL CHECK (target_per_day BETWEEN 1 AND 6),
  position        INTEGER      NOT NULL,
  created_at      TIMESTAMP    NOT NULL,
  archived_at     TIMESTAMP    NULL
)

habit_logs (
  id          PK,
  habit_id    FK -> habits(id) ON DELETE CASCADE,
  log_date    DATE      NOT NULL,
  count       SMALLINT  NOT NULL CHECK (count >= 1),
  updated_at  TIMESTAMP NOT NULL,
  UNIQUE (habit_id, log_date)
)
INDEX habit_logs (habit_id, log_date)
INDEX habit_logs (log_date)          -- untuk Analyze/Recap lintas habit

user_settings (
  id                PK,
  reminder_enabled  BOOLEAN  NOT NULL DEFAULT true,
  reminder_time     TIME     NOT NULL DEFAULT '07:30',
  haptics_enabled   BOOLEAN  NOT NULL DEFAULT true,
  timezone          VARCHAR(64) NOT NULL,
  week_starts_on    SMALLINT NOT NULL DEFAULT 1   -- 1 = Senin
)
```

```sql
folders (
  id     PK,
  name   VARCHAR(20) NOT NULL,
  color  CHAR(7)     NOT NULL
)

notes (
  id          PK,
  title       VARCHAR(40) NOT NULL DEFAULT '',
  body        TEXT        NOT NULL DEFAULT '',
  folder_id   FK -> folders(id) ON DELETE SET NULL,
  pinned      BOOLEAN     NOT NULL DEFAULT false,
  updated_at  TIMESTAMP   NOT NULL,
  CHECK (title <> '' OR body <> '')
)

mood_entries (
  log_date  DATE PRIMARY KEY,
  value     SMALLINT NOT NULL CHECK (value BETWEEN 1 AND 5),
  tags      TEXT[]            -- atau tabel mood_entry_tags
)

reminders (
  id            PK,
  kind          VARCHAR(8)  NOT NULL CHECK (kind IN ('event','routine')),
  title         VARCHAR(40) NOT NULL,
  color         CHAR(7)     NOT NULL,
  remind_time   TIME        NOT NULL,
  event_date    DATE        NULL,                -- event
  freq          VARCHAR(8)  NULL,                -- routine: daily | weekly | monthly
  weekdays      SMALLINT[]  NULL,                -- routine weekly, 0 = Senin
  day_of_month  SMALLINT    NULL CHECK (day_of_month BETWEEN 1 AND 31),
  enabled       BOOLEAN     NOT NULL DEFAULT true
)

user_profile (
  display_name  VARCHAR(28),
  photo         TEXT NULL
)
```

Jika nanti butuh banyak perangkat atau banyak pengguna, tambahkan `user_id` (FK) di semua tabel dan tabel `users`. Mockup tidak butuh itu.

**Yang sengaja tidak disimpan (dihitung dari log):** streak, best streak, total check-ins, rasio hari, persentase, level heatmap, kemunculan berikutnya dan countdown reminder, rata-rata mood. Lihat §5.

---

## 5. Aturan bisnis dan rumus

Semua tanggal adalah **tanggal lokal pengguna**. "Hari ini" ditentukan oleh zona waktu pengguna dan berganti pada tengah malam lokal.

### 5.1 Status sebuah hari untuk satu habit
- `count(h, d)` = `count` pada log, atau 0 bila tidak ada baris.
- **Selesai:** `count >= target_per_day`
- **Sebagian:** `0 < count < target_per_day`
- **Kosong:** `count = 0`

### 5.2 Check-in (ketukan pada tombol)
```
today = tanggal lokal sekarang
c = count(habit, today)
jika c >= target  → hapus baris log hari ini        (undo / reset ke 0)
selain itu        → upsert log hari ini dengan count = c + 1
```
`today` di atas bisa diganti hari terpilih di strip: **hari ini atau kemarin**. Tombol di Habit detail selalu hari ini.

### 5.3 Streak
- **Streak aktif:** mulai dari hari ini bila hari ini selesai, kalau tidak mulai dari **kemarin**. Hitung mundur selama hari berturut-turut berstatus selesai. *Hari ini yang belum selesai tidak memutus streak.*
- **Best streak:** run terpanjang hari berturut-turut berstatus selesai sepanjang riwayat habit.
- **Best streak (Recap):** nilai terbesar dari best streak semua habit.

### 5.4 Rasio hari (dasar Analyze dan Recap)
```
rasio(d) = jumlah habit yang selesai pada hari d / jumlah habit
```
Hari tanpa habit → 0.

> **Catatan perbaikan untuk versi nyata:** mockup membagi dengan *semua* habit yang ada sekarang, termasuk untuk hari sebelum habit itu dibuat. Di produk nyata, bagi hanya dengan habit yang sudah ada pada hari itu (`created_at <= d`, dan belum diarsipkan pada `d`). Kalau tidak, menambah habit baru akan menurunkan persentase riwayat lama.

### 5.5 Statistik habit (Habit detail)
- **Total check-ins** = jumlah semua `count` habit itu.
- **Last 30 days** = (jumlah hari selesai dalam 30 hari terakhir, termasuk hari ini) ÷ 30.
- **Month goal** = (hari selesai bulan ini sampai hari ini) ÷ (jumlah hari dalam bulan itu, **bulan penuh**).

### 5.6 Statistik Analyze
- **Periode:** week = Senin–Minggu; month = tanggal 1 sampai akhir bulan; year = 1 Jan–31 Des. Offset 0 = periode berjalan, 1 = sebelumnya, dst.
- **Hari yang dihitung:** hanya hari yang sudah lewat atau hari ini; hari depan diabaikan.
- **Average rate** = rata-rata `rasio(d)` untuk hari yang dihitung.
- **Total check-ins** = jumlah seluruh `count` semua habit pada hari yang dihitung. **Last period** = hal yang sama pada periode sebelumnya.
- **By habit** = hari selesai habit ÷ hari yang dihitung.
- **Titik grafik:** week/month → `rasio(d) × 100` per hari. Year → rata-rata `rasio` per bulan (hanya bulan yang sudah dimulai).

### 5.7 Statistik Recap (satu tahun)
- Hari yang dihitung: 1 Jan sampai hari ini (atau 31 Des untuk tahun lampau).
- **Year average** = rata-rata `rasio(d)`.
- **Total check-ins** = jumlah semua `count`.
- **Perfect days** = jumlah hari dengan `rasio = 1` (dan ada minimal satu habit).
- Level sel heatmap: 0 → level 0; ≤ 0,25 → 1; ≤ 0,5 → 2; ≤ 0,75 → 3; > 0,75 → 4.

### 5.8 Penghapusan
- Hapus habit → hapus semua lognya (cascade). Tidak ada tempat sampah di mockup.
- "Delete all habits" → kosongkan semua habit dan log, pengaturan tetap.
- "Reset to sample data" → di mockup mengisi data contoh. **Di produk nyata hapus fitur ini atau ganti menjadi "Reset all data".**

### 5.9 Notes dan folder
- Note valid bila judul atau isi tidak kosong (setelah trim). Satu note berada di paling banyak satu folder; tidak ada folder bersarang.
- Urutan: pinned dulu, lalu sesuai sort (Newest first memakai `updated_at` menurun). Menyimpan perubahan memperbarui `updated_at`.
- Hapus folder → semua note di dalamnya dipindah ke root (tidak ikut terhapus). Jumlah di kartu folder = jumlah note di dalamnya.

### 5.10 Mood
- Maksimal satu entri per hari, hanya untuk hari ini. Memilih nilai berbeda mengganti `value` dan **mempertahankan tag**; memilih nilai yang sama menghapus entri (beserta tag).
- Statistik Recap (satu tahun, hanya hari yang sudah lewat atau hari ini): **Average mood** = rata-rata `value` entri; warna memakai mood terdekat `round(avg)`. **Days logged** = jumlah entri. **By mood** = jumlah entri per nilai, persen = jumlah ÷ total entri.

### 5.11 Reminder
- **Kemunculan berikutnya** `next(r)`:
  - *event:* tanggal + jam lokal. `Upcoming` bila lebih besar dari sekarang, selain itu `Passed`. Event lewat tidak dihapus otomatis.
  - *daily:* hari ini pada jam itu bila belum lewat, kalau tidak besok.
  - *weekly:* hari terdekat (cek 8 hari ke depan) yang termasuk `weekdays` dengan waktu belum lewat.
  - *monthly:* tanggal `day_of_month` bulan ini (dijepit ke panjang bulan, mis. 31 → 30 atau 28) bila belum lewat, kalau tidak bulan berikutnya.
  - routine nonaktif tidak punya kemunculan berikutnya.
- **Format countdown** (`next − sekarang`): ≥ 1 hari → `{d}d {h}h`; ≥ 1 jam → `{h}h {m}m`; selain itu `{m}m` (minimal `1m`); ≤ 0 → `Passed`. Routine menampilkan awalan `in `.
- Daily check-in diperlakukan sebagai routine harian dari `UserSettings`; tidak muncul sebagai kartu.

### 5.12 Profile
- Inisial avatar = huruf pertama `display_name` (huruf besar). Bila ada foto, foto menang.

---

## 6. Kebutuhan data per layar

| Layar | Baca | Tulis |
|---|---|---|
| Habits | semua habit aktif; log 70 hari terakhir per habit; streak aktif per habit; jumlah habit selesai hari ini | upsert/hapus log hari ini |
| Habit detail | 1 habit; log 17 minggu terakhir; total, best streak, streak aktif; 30 hari terakhir; log bulan ini; 6 record terbaru | upsert/hapus log hari ini; hapus habit |
| New habit | – | buat habit |
| Analyze | log seluruh periode terpilih + periode sebelumnya; daftar habit | – |
| Recap | log satu tahun; daftar habit; best streak per habit; entri mood setahun | – |
| Notes | semua folder dan note (atau isi satu folder) | buat/ubah/hapus note dan folder; pin; pindah folder |
| Mood | entri hari ini; entri 7 hari minggu berjalan | set/hapus mood hari ini; ubah tag |
| Reminders | semua reminder | buat/ubah/hapus reminder; toggle routine |
| More | user_settings | ubah user_settings (daily check-in, haptic); ekspor; reset; hapus semua habit |
| Profile | profile; habit (untuk jumlah dan best streak) | ubah nama dan foto |

**Saran:** hitung statistik di sisi klien dari log yang dimuat (ukuran datanya kecil: ≤ habit × 366 baris per tahun), atau sediakan endpoint ringkasan. Keduanya valid.

---

## 7. Operasi sistem (kontrak, tanpa memaksa gaya API)

| Operasi | Input | Efek / output |
|---|---|---|
| `listHabits` | – | habit aktif berurut `position` |
| `createHabit` | name, icon, color, target | habit baru, `position` = terakhir + 1 |
| `deleteHabit` | habitId | hapus habit + log |
| `checkIn` | habitId, tanggal = hari ini | upsert `count + 1`, atau hapus bila sudah `>= target` (lihat §5.2). Mengembalikan `count` terbaru dan streak |
| `getLogs` | habitId? , from, to | daftar `{habitId, date, count}` |
| `getHabitStats` | habitId | streak, best streak, total, rate 30 hari, month goal, 6 record terbaru |
| `getAnalyze` | range (week/month/year), offset | titik grafik, average rate, total, total periode lalu, persen per habit |
| `getRecap` | year | level per hari, average, total, perfect days, best streak |
| `getSettings` / `updateSettings` | | |
| `exportData` | – | JSON seperti §4.1 |
| `resetAll` | | hapus data (konfirmasi dua langkah di UI) |
| `listNotes` | folderId? | folder dan note terurut (pin dulu) |
| `saveNote` / `deleteNote` | id?, title, body, folderId, pinned | buat atau ubah note (`updated_at` diperbarui); hapus |
| `moveNote` / `pinNote` | noteId, folderId / pinned | |
| `saveFolder` / `deleteFolder` | id?, name, color | hapus folder → note dikembalikan ke root |
| `setMood` / `clearMood` | value, tags (tanggal = hari ini) | upsert / hapus entri hari ini |
| `getMoodRecap` | year | entri setahun, rata-rata, jumlah hari, distribusi |
| `listReminders` / `saveReminder` / `deleteReminder` | id?, field §4 | event + routine, berikut `next(r)` |
| `toggleReminder` | id | aktif/nonaktif routine |
| `getProfile` / `updateProfile` | name, photo | |

Contoh pemetaan REST kalau dibutuhkan: `GET/POST /habits`, `DELETE /habits/{id}`, `PUT /habits/{id}/logs/{date}` (set count), `GET /logs?from&to`, `GET /stats/analyze?range&offset`, `GET /stats/recap?year`, `GET/POST /folders`, `PATCH/DELETE /folders/{id}`, `GET/POST /notes`, `PATCH/DELETE /notes/{id}`, `PUT /mood/{date}`, `DELETE /mood/{date}`, `GET /stats/mood?year`, `GET/POST /reminders`, `PATCH/DELETE /reminders/{id}`, `GET/PATCH /profile`, `GET/PATCH /settings`, `GET /export`.

---

## 8. Hal yang belum ada di mockup (perlu keputusan sebelum build)

Ini bukan bagian dari tampilan mockup, tetapi hampir pasti dibutuhkan:

1. ~~Edit habit~~ sudah ada di mockup (§3.2). `updateHabit(id, name, icon, color, target)`.
2. **Ubah urutan habit** (drag) dan menyimpan `position`. Mockup hanya punya sort tampilan sementara.
3. **Arsipkan habit** sebagai alternatif hapus (menjaga riwayat dan statistik).
4. **Perubahan target setelah ada riwayat.** Sekarang status hari dihitung terhadap target *saat ini*, jadi mengubah target bisa membalik status hari lampau. Opsi: simpan `target_snapshot` di tiap log, atau tabel riwayat target.
5. **Koreksi hari lampau** (check-in manual untuk kemarin). Mockup hanya mengizinkan hari ini.
6. **Notifikasi sungguhan** untuk event, routine, dan Daily check-in (jadwal lokal atau push), termasuk izin notifikasi dan perilaku saat zona waktu berubah. Mockup hanya menyimpan datanya.
7. **Backup/sinkronisasi** antar perangkat; impor dari JSON ekspor.
8. **Onboarding & data awal kosong.** Mockup memakai 6 habit contoh dan ±400 hari riwayat acak. Produk nyata sebaiknya mulai kosong dengan empty state / saran template habit.
9. **Zona waktu & ganti hari:** tentukan perilaku saat pengguna bepergian atau saat aplikasi dibuka melewati tengah malam (mockup merender ulang saat tab kembali aktif).
10. **Share Recap** sebagai gambar/share sheet, bukan hanya teks.
11. **Aksesibilitas:** label untuk tombol icon di tab bar (di mockup ada `aria-label`), ukuran sentuh ≥ 44px, dukungan reduce-motion (di mockup animasi dimatikan bila diminta sistem).
12. **Lokalisasi** (bahasa Indonesia) dan awal minggu yang bisa dipilih.
13. **Undo untuk penghapusan.** Delete note/folder dari menu titik tiga langsung menghapus tanpa konfirmasi; pertimbangkan undo atau tempat sampah.
14. **Notes lanjutan:** pencarian, rich text/lampiran, folder bersarang, pindah folder dengan drag.
15. **Mood lanjutan:** edit mood hari lampau, catatan teks per entri, tag kustom.
16. **Reminder lanjutan:** event berulang kustom, snooze, tandai selesai, arsip otomatis untuk event yang sudah lewat, tautan reminder ke habit.
17. **Penyimpanan foto profil** di server/CDN (mockup memakai data URL di data lokal) dan batas ukuran.
18. **Reset ke data contoh** juga mengosongkan profil; putuskan apakah profil harus dipertahankan.

---

## 9. Data contoh (seed) di mockup

Enam habit awal, urutan seperti di layar:

| # | Name | Icon | Color | Target/hari |
|---|---|---|---|---|
| 1 | Morning Run | run | `#FF7A1A` | 1 |
| 2 | Drink Water | drop | `#5FA8C8` | 2 |
| 3 | Read 20 min | book | `#8A86E8` | 1 |
| 4 | Meditate | lotus | `#FF5C7C` | 1 |
| 5 | No Sugar | leaf | `#7BE05A` | 1 |
| 6 | Stretch | stretch | `#FFC61A` | 1 |

Hari ini pada data awal: Morning Run selesai, Drink Water 2/2, Stretch selesai, sisanya belum. Riwayat ±400 hari dibuat acak (deterministik) supaya heatmap terlihat ramai; probabilitas harian per habit berkisar 42–80%.

Data contoh lain:
- **Folder:** Personal `#B06CF0` (2 note), Work `#FF7A1A` (1 note), Shared `#FF5C7C` (kosong). **Note:** 6 buah (Morning routine yang di-pin, Books to read, Why I started, Sleep experiment, Meditation tips, Weekly review).
- **Mood:** ±78% dari 90 hari terakhir terisi, nilainya condong mengikuti proporsi habit yang selesai hari itu; hari ini kosong supaya bisa dicoba.
- **Reminder:** 3 event (Team meeting ±71 menit setelah data dibuat, Dentist +2 hari 10:00, Family dinner +5 hari 19:00) dan 4 routine (Drink water harian 12:30; Morning run Senin–Sabtu 07:30; Weekly review Minggu 18:00; Pay rent bulanan tanggal 1 09:00).

---

## 10. Panduan visual (design tokens)

**Warna**
| Token | Nilai | Dipakai untuk |
|---|---|---|
| Background | `#000000` | latar aplikasi |
| Surface | `#1C1C1E` | tile, tombol bulat, tab bar, menu, toast, chip, grup Settings (satu warna flat) |
| Sheet | `#111113` | latar bottom sheet dan header sheet |
| Teks utama | `#FFFFFF` | |
| Teks sekunder | putih/abu 62% | subjudul, catatan |
| Teks redup | putih/abu 32% | label sumbu, placeholder |
| Accent | `#7BE05A` | cincin persen, fokus |
| Api (streak) | `#FF9F0A` | icon api di tombol check-in |
| Bahaya | `#FF5C5C` | Delete habit, konfirmasi hapus |
| Heatmap Recap | 5 level abu gelap → putih (§3.5) | |
| Warna habit | 8 warna (§3.3) | kartu, heatmap, tombol, angka besar di detail; juga warna folder, event, dan routine |
| Warna mood | `#FF5C7C` `#FF7A1A` `#FFC61A` `#7BE05A` `#3DD6C6` (Awful → Great) | wajah, heatmap mood, ambient kartu Mood |

**Kartu habit:** latar gradien lembut dari warna habit (±26% di kiri atas menuju ±9% di kanan bawah, di atas hampir-hitam) **tanpa border**. Kartu Reminders juga bergradien tipis kiri ke kanan: warna item ±26% di kiri menuju ±9% di kanan (sama seperti kartu habit). Kartu Notes dan semua tile flat `#1C1C1E`; folder memakai warna flat penuh.

**Tipografi:** sistem Apple (`-apple-system`, SF Pro) dengan cadangan Inter. Judul halaman 30px/700 rata kiri. Angka statistik besar 52px/800 dengan jarak huruf rapat dan angka tabular. Label tile 14px/600.

**Bentuk:** pill aksi tinggi 44px (tombol 40px), avatar 44px, kartu habit, note, dan folder radius 26px (folder tinggi 150px), panel 28px, tile 28px, sheet 34px (sudut atas), tombol pill 999px, sel heatmap radius ±28% dari ukuran sel. Jarak grid 12px; gutter layar 16px.

**Tanpa:** blur/backdrop-filter, drop shadow, border terang ("shine"). Pembeda antarpermukaan hanya warna flat.

**Gerak (semua mematuhi `prefers-reduced-motion`)**
| Elemen | Gerak |
|---|---|
| Tombol & kartu ditekan | skala turun ±0,95–0,97, kembali dengan kurva pegas |
| Sheet | naik/turun 0,55 dtk kurva `cubic-bezier(.32,.72,0,1)` |
| Highlight tab | meluncur antar tab 0,55 dtk |
| Check-in | efek "pop" pada tombol dan sel hari ini |
| Tombol selesai | centang muncul memantul lalu digambar; api berkedip sesuai level |
| Kartu saat aplikasi pertama dibuka | muncul bergantian (stagger) naik 22px |
| Grafik Analyze | garis tergambar 1,1 dtk |
| Bar "By habit" | memanjang dari kiri 0,9 dtk |
| Menu, toast, toggle | skala/geser dengan kurva pegas |
| Pindah tab | **tidak ada animasi** |
| Toggle switch (More, Reminders) | knob bergeser dengan pegas, tanpa render ulang halaman |
| Kartu Mood | transisi dari abu ke warna ambient 0,6 dtk, wajah terpilih pop, chip tag naik |
| Countdown reminder | teks diperbarui tiap 15 dtk, tanpa animasi |

**Responsif:** satu kolom selebar maksimum 480px di tengah layar, tanpa bingkai perangkat. Konten memakai safe-area. Layar kecil (≈ 360px) tetap 2 kolom kartu.

---

## 11. Peta kode mockup (`Habitgrid.html`)

Untuk AI yang membaca mockup, bagian penting dan fungsinya:

| Bagian / fungsi | Fungsi |
|---|---|
| `seed()` / `fresh()` | membuat data contoh |
| `S`, `load()`, `save()` | state aplikasi (habits + settings), penyimpanan browser |
| `ui` | state tampilan sementara: tab aktif, rentang Analyze, offset, sort, sheet terbuka, draft habit, konfirmasi |
| `streak()`, `bestStreak()`, `total()`, `ratioDay()`, `rateRange()` | rumus §5 |
| `periodFor()`, `points()`, `chartSVG()`, `avgRange()`, `sumRange()` | Analyze |
| `viewHabits()`, `cardHTML()`, `checkIn()` | layar Habits dan aturan check-in |
| `viewAnalyze()`, `viewRecap()`, `recapColor()`, `viewSettings()` | layar lain |
| `openSheet()`, `renderSheet()`, `detailHTML()`, `addHTML()` | bottom sheet detail dan new habit |
| `render()`, `go()`, `renderTabs()`, `renderTop()` | rendering dan navigasi |
| `toast()`, `menu()`, `buzz()`, `copy()` | komponen kecil |
| `renderTop()`, `ib()`, `avatarBtn()`, `SUBT`, `tabOf()` | header (judul, pill aksi, avatar), daftar sub halaman, tab yang menyala |
| `viewMore()`, `viewProfile()` | halaman More dan Profile |
| `notesIn()`, `noteHTML()`, `folderHTML()`, `viewNotes()`, `openNote()`, `openFolder()`, `noteSheet()`, `fldSheet()` | Notes dan folder |
| `viewMood()`, `moodRecap()`, `moodOf()` | halaman Mood dan bagian mood di Recap |
| `atOf()`, `fmtCD()`, `whenTxt()`, `freqTxt()`, `nextRem()`, `remCard()`, `viewRem()`, `openRem()`, `remSheet()` | Reminders: kemunculan berikutnya, countdown, kartu, sheet |
| `extras()`, `fill()` | data contoh baru dan migrasi data lama |

Mockup dirender dengan string HTML dan satu event listener global (delegasi lewat atribut `data-*`). Saat membangun versi nyata, pecah menjadi komponen sesuai tabel layar di §3.

---

## 12. Daftar periksa penerimaan (acceptance)

- [ ] Check-in di kartu menaikkan `count` hari ini; setelah mencapai target, ketukan berikutnya mengembalikan ke 0.
- [ ] Habit target > 1 menampilkan `Check In n/target` saat sebagian, `✓ × n` saat selesai.
- [ ] Tombol selesai menampilkan ✓ dalam lingkaran putih dan api+streak sesuai level; streak benar sesuai §5.3.
- [ ] Hari ini yang belum selesai tidak memutus streak aktif.
- [ ] Heatmap kartu = 10 minggu (7 baris, Senin di atas), detail = 17 minggu (Senin di atas), Recap = setahun (19 kolom).
- [ ] Analyze: pilihan Week/Month/Year, 4/4/2 chip periode, hari depan tidak digambar, ketuk titik menampilkan nilai.
- [ ] Recap memakai 5 level hitam-putih, perfect days dan best streak sesuai rumus.
- [ ] Habit detail: header sticky solid, tombol check-in sticky di bawah lalu kembali ke tempat asli di atas Delete.
- [ ] Hapus habit dan reset butuh dua ketukan; batal otomatis 3 detik.
- [ ] Data tersimpan dan tetap ada setelah aplikasi ditutup.
- [ ] Tidak ada blur, shadow, atau border terang; permukaan gelap satu warna flat.
- [ ] Mematuhi pengaturan reduce-motion sistem.
- [ ] Header: judul rata kiri; aksi hanya icon di dalam satu pill; avatar di kanan pill membuka Profile; More ada di ujung pill halaman utama. Sub halaman memakai chevron tanpa lingkaran di kiri judul.
- [ ] Navbar hanya 4 tab (Habits, Notes, Mood, Reminders), tanpa tombol +. Tidak ada subjudul di atas halaman mana pun.
- [ ] More berisi Analyze dan Recap di paling atas, lalu Daily check-in, Haptic, dan menu data.
- [ ] Kartu habit tanpa border namun tetap bergradien.
- [ ] Notes: kartu note flat; folder tampil sebagai kartu berwarna; titik tiga note/folder membuka menu sesuai §3.8; pin, pindah folder, dan hapus folder (note kembali ke root) berfungsi.
- [ ] Mood: kartu flat sebelum memilih, mendapat warna ambient setelah memilih, ketuk lagi menghapus; hanya kartu dan "This week" di halaman Mood.
- [ ] Recap memuat bagian Mood setahun (heatmap, Average mood, Days logged, By mood) yang mengikuti tahun terpilih.
- [ ] Reminders: event menampilkan countdown yang berjalan sendiri dan pindah ke Passed saat lewat; routine daily/weekly/monthly punya `next` yang benar; switch routine tampil utuh dan bergeser dengan animasi.
- [ ] Profile: foto dan nama tersimpan; avatar header ikut berubah.
