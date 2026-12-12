# API ringkas (ingatan antar stage)

Isi file ini diisi dari bagian "RINGKASAN API" di akhir jawaban AI pada setiap stage.
Lampirkan file ini di stage berikutnya supaya AI tahu nama fungsi, parameter, dan tipe yang sudah ada.

## Stage 1
- `src/components/Icon.tsx`: `Icon({ name: string; size?: number = 16; strokeWidth?: number = 2 }): JSX.Element` (juga default export). `<svg class="ic">` persis `ic(n,s,sw)` mockup; isi dari `P[name]` lewat dangerouslySetInnerHTML. Tipe props: `IconProps`.
- `src/components/SvgDefs.tsx`: `SvgDefs(): JSX.Element` (juga default export). SVG 0×0 berisi `linearGradient#fg` (#FF4D1F → #FFB000) untuk api streak. Dirender sekali di App.
- `src/styles/fonts.css`: `@font-face` 'Inter' 400/500/600/700/800 dari `/fonts/*.woff2`, `font-display: swap`. Saat build url menjadi relatif (`../fonts/...`).
- `src/main.tsx`: impor `fonts.css` → `mockup.css`, render `<App/>` ke `#root` (StrictMode). Belum ada bootstrap/SW.
- `src/App.tsx`: default export `App`: `<SvgDefs/>` + `<div className="app"/>`.
- `index.html`: apple-touch-icon dan script entry relatif (`./`), ditambah `<link rel="icon" href="./icons/favicon.ico">`.

## Stage 2 (src/domain, semua fungsi murni; "today"/"now" selalu argumen)

**types.ts**: `DayKey`, `Habit {id,name,icon,color,target,log}`, `Note {id,title,body,color?,pin,ts,folder?}`, `Folder {id,name,color}`, `MoodEntry {v,tags}`, `MoodMap`, `ReminderFreq`, `EventReminder {kind:'event',date,...}`, `RoutineReminder {kind:'routine',freq,days(0=Sen),dom,...}`, `Reminder`, `LegacyReminder {id,label,time,days,habit?,on}`, `ReminderLike`, `Profile {name,img}`, `Settings {reminder,time,haptics}`, `AppData {habits,set,folders,notes,mood,rem,profile}`, `AnalyzeRange`, `HabitSortMode`.

**constants.ts**: `PICK`, `COLORS`, `MN`, `MC`, `TAGS`, `DL`, `DN`, `LV`, `STORAGE_KEY='habitgrid.v1'`, `MONTHS`.

**dates.ts**: `pad(n)`, `tk(d):DayKey`, `addD(d,n)`, `mid(d)`, `today(now?)` (alias `T`), `parseK(k)`, `dowMon(d)` (0=Senin), formatter `fmtMD`, `fmtLong`, `fmtRow`, `fmtWd`, `fmtSince`, `fmtMonthYear`.

**metrics.ts**: `cnt(h,d)`, `isDone(h,d)`, `isPartial(h,d)`, `streak(h,today)`, `bestStreak(h,today)`, `total(h)`, `habitsActiveOn(habits,d)` (kini semua habit; lihat §5.4), `ratioDay(habits,d)`, `rateRange(h,days,today)`, `eachDay(s,e,today,fn)`, `monthGoal(h,today):{done,days,pct}`. `d` = Date atau DayKey.

**habitSort.ts**: `sortHabits(habits, mode, day, today): Habit[]` (default/streak/todo; salinan, stabil).

**analyze.ts**: `Period {s,e,n,label}`, `periodFor(r,o,today)`, `sumRange(habits,p,today)`, `avgRange(habits,p,today)` (0..1), `points(habits,p,r,today):(number|null)[]` (0..100), `lerpC(a,b,t)`, `valColor(v)`, `xLabel(i,p,r)`, `rateNote(avgPct)`, `byHabit(habits,p,today):{habit,pc}[]`, `CHART`, `chartGeometry(pts,p,r,sel):ChartGeometry` ({W,H,L,R,Tp,B,iw,ih,grid[{v,y}],vlines[],xLabels[{i,x,text}],xFont,d,dots[{i,x,y,v,r,strokeWidth,stroke,sel}]}).

**recap.ts**: `LV`, `recapLevel(r)`, `recapColor(r)`, `recapYear(habits,y,today):{year,cells[{key,fut,ratio,color}],days,total,perfect,avg(0..100),best}`, `recapSummaryText(y,total,avg,perfect)`.

**mood.ts**: `moodOf(mood,d)`, `mix(x)`, `mouthPath(x)`, `dialTicks(x):DialTick[]` ({x1,y1,x2,y2,stroke,strokeWidth,opacity}), `moodRecapYear(mood,y,today):{cells[{key,fut,v,color}],n,avg,avgColor,avgName,counts,rows[{v,name,color,count,pct}]}`.

**reminders.ts**: `atOf(r,now):Date|null`, `fmtCD(ms)`, `whenTxt(at,now)`, `freqTxt(r)`, `nextRem(rem,set,now):{title,at}|null`, `remSub(rem,set,now)`, `groupReminders(rem,now):{upcoming,routines,passed}`.

## Stage 3A (src/db)

**schema.ts**: `HabitRecord {id,name,icon,color,target,position,createdAt}`, `LogRecord {habitId,date,count,updatedAt}` (PK `[habitId+date]`), `NoteRecord {id,title,body,color?,pin,updatedAt(=ts),folderId('' = root)}`, `FolderRecord`, `MoodRecord {date,v,tags}`, `ReminderRecord` (= Reminder mockup), `Meta {legacy?:'imported'|'none'|'invalid', seededAt?}`, `SingletonRecord` (`{key:'settings',value:Settings}` | `'profile'` | `'meta'`), `SingletonKey`, `DEFAULT_SETTINGS`, `DEFAULT_PROFILE`, `DbRecords`, `appDataToRecords(data, now?):DbRecords` (bentuk mockup → record; position = indeks).

**db.ts**: `DB_NAME='mindme'`, `class MindMeDB extends Dexie` (tabel `habits, logs, notes, folders, mood, reminders, singletons`; getter `allTables`), `db` (instance tunggal).

**seed.ts**: `mulberry(a)`, `seed(now?):Habit[]`, `extras(hs, now?):{notes,mood,rem,folders}`, `fresh(now?):AppData` (identik mockup), `writeAppData(db, data, now?)` (ganti isi semua tabel data + settings/profile, satu transaksi), `seedDatabase(db, now?)` (fresh + meta.seededAt).

**migrateLegacy.ts**: `LegacyData`, `fillLegacy(o, now?):AppData` (= fill() mockup), `readLegacy(storage?)`: `LegacyData | null | 'invalid'`, `migrateLegacy(db, now?, storage?):Promise<boolean>` (sekali; tandai meta.legacy; localStorage tidak dihapus).

**bootstrap.ts**: `bootstrap(db?, now?):Promise<{migrated,seeded}>`: migrasi lalu seed bila belum pernah di-seed/impor dan habits kosong; satu transaksi, aman dipanggil berulang.

**main.tsx**: `await bootstrap()` (error dicatat di konsol) lalu render.

## Stage 3B (src/repo, src/hooks) — semua fungsi repo async; UI tidak menyentuh Dexie langsung

**ids.ts**: `newId(prefix:'h'|'n'|'f'|'r'):string` (prefix + Date.now().toString(36), selalu naik).

**habitRepo**: `HabitInput {name,icon,color,target}`, `list():HabitRecord[]` (urut position), `get(id)`, `create(input):id` (position terakhir+1), `update(id, patch)`, `remove(id)` (cascade log, transaksi), `checkIn(id, dayKey):number` (count baru; 0 = reset; -1 = habit tidak ada; transaksi §5.2), `getLogs(habitId?, from?, to?):LogRecord[]`.

**noteRepo**: `NoteDraft {id,title,body,folder('' = root),pin}`, `newNoteId()`, `list()`, `get(id)`, `save(draft):'saved'|'deleted'|'skipped'` (autosave mockup; perbarui updatedAt; warna seed dipertahankan), `remove(id)`, `pin(id, pinned)`, `move(id, folderId)` (pin/move TIDAK mengubah ts, sama mockup).

**folderRepo**: `list()`, `save({id?,name,color}):id`, `remove(id)` (note → root, transaksi).

**moodRepo**: `get(date)`, `list()`, `set(date, v)` (tag dipertahankan), `clear(date)`, `choose(date, v):'set'|'cleared'` (nilai sama = hapus), `setTags(date, tags)`, `toggleTag(date, tag)`.

**reminderRepo**: `ReminderInput` (Reminder dengan id opsional), `list()`, `get(id)`, `save(r):id`, `remove(id)`, `toggle(id):boolean|undefined`.

**settingsRepo**: `get():Settings`, `update(patch):Settings`. **profileRepo**: `get():Profile`, `update(patch):Profile`.

**dataRepo**: `toHabit(rec, logs):Habit`, `toNote(rec):Note`, `toMoodMap(rows)`, `RawTables`, `assemble(tables):AppData` (murni; urutan kunci habits,set,notes,mood,rem,folders,profile), `readTables()`, `exportData():AppData`, `exportJSON():string` (`JSON.stringify(S,null,1)`), `importJSON(text)` (fill() untuk field hilang; ganti semua data; throw `Error('Invalid data')`), `resetToSample(now?)` (= fresh(), profil kosong, settings default), `deleteAllHabits()` (hanya habits + logs).

**hooks/useLive.ts**: `useLive(query, deps?, initial?)`: useLiveQuery dengan default.
**hooks/useAppData.ts**: `useAppData():AppData|undefined` (objek S reaktif; undefined hanya sebelum query pertama), `reuseAppData(prev, next):AppData` (mempertahankan referensi habit/note/folder/reminder/set/mood/profile yang tidak berubah agar komponen memo tidak render ulang).

## Stage 4A — Store, hooks, platform web, router, shell

### src/store/uiStore.ts
- `useUi` (Zustand) state: `intro, sort, range, off, year, sel, nsort ('new'|'old'|'az'), folder, back, confirm ('del'|'rdel'|'reset'|'wipe'|null), pop, mx, from, editFrom, sheet, draft, menu`.
- Tipe: `TabName`, `NoteSort`, `HabitDraft`, `FolderDraft`, `ReminderDraft`, `NoteEditDraft`, `Draft`, `SheetState` (`detail{id}|add|rem|fld`), `MenuItem{label,danger?,sel?,fn}`, `MenuState{anchor,items,seq}`, `ConfirmKey`.
- Aksi: `set, setSort, setNoteSort, setRange (off=0, sel=null), setOff (sel=null), setSel, setYear, setBack, setPop, setMx, askConfirm(k) (batal otomatis 3 dtk), clearConfirm, openSheet(s,draft?), swapSheet(s,draft?), closeSheet (sheet & confirm null), setDraft, patchDraft, openAdd (draft star/warna acak/target 1), openMenu(el,items), closeMenu, resetForNav`.
- `randomColor()`, `useIntroOnce()` (nilai intro saat halaman dipasang; class `intro` tidak hilang di tengah animasi).

### src/store/toastStore.ts
- `useToastStore` `{msg, show, seq}`; `toast(msg)` tampil 1,9 dtk, timer di-reset.

### src/hooks
- `useToday(): Date` — tengah malam lokal; ganti hari setelah 00:00 dan saat `visibilitychange` (terlihat).
- `useTick(ms=15000): Date`.
- `useEscape(handler, active=true)`.
- `grow(el)`, `useAutoGrow(ref, value)` — scrollTop #main dipertahankan.

### src/platform (web)
- `haptics.ts`: `buzz()` (vibrate(12) bila aktif), `setHapticsEnabled(on)`, `hapticsEnabled()`.
- `clipboard.ts`: `copy(text, okMsg): Promise<boolean>`; gagal → toast "Copy is blocked here".

### src/app/routes.ts
- `PATHS`, `folderPath(id)`, `notePath(id?)`, `SUBT`, `isSub(t)`, `TABS` ([tab, ikon, label]), `routeInfo(pathname) → {tab, folderId?, noteId?}`, `pathOf(t)`, `tabOf(t, from)`, `scrollMainTop()`, `backTarget(info, ui)` (murni).
- `useNav() → {info, active, go(t), back(), openFolder(id), openNote(id?), editProfileFromProfile()}`.
  - `go`: no-op bila tab sama; catat `from` saat tab utama → sub halaman; reset `sel/back/mx`; ke Notes → `folder=null`.
  - `back`: editor note → Notes/folder asal; editprofile dari Profile → Profile; folder → root Notes; analyze/recap/editprofile → More; More/Profile → `from` atau Habits.

### src/app/router.tsx
- `AppRoutes()` — route BUILD.md §4; path tak dikenal → `/`. Halaman diimpor sebagai named export (`HabitsPage`, `NotesPage` (root + folder), `NoteEditorPage`, `MoodPage`, `RemindersPage`, `MorePage`, `AnalyzePage`, `RecapPage`, `ProfilePage`, `EditProfilePage`).

### src/app/AppShell.tsx / src/App.tsx
- DOM mockup: `.app > main.scroller#main > #stage`, `.dockfade`, `nav.tabbar[aria-label=Main]` berisi `<TabBar/>` (merender `.tabs#tabs`), lalu `<Toast/>` (`.toast#toast`) dan `<Menu/>` di luar `.app`.
- `body.nodock` (sub halaman / folder Notes), `body.prof` + `--pc` (warna habit streak tertinggi) di Profile; scroll #main ke atas tiap ganti path; menu ditutup; `intro=false` setelah mount; sinkron haptics dari settings.
- `App`: `HashRouter > SvgDefs + AppShell`.
- Kontrak untuk Stage 4B: `TabBar` merender `<div className="tabs" id="tabs">`; `Toast` membaca `useToastStore`; `Menu` membaca `useUi().menu`.

## Stage 4B — Komponen shell dan umum, halaman placeholder

### src/components
- `TopBar({title, sub?, actions?, avatar=true})` — tidak merender DOM; mendaftarkan isi header ke `store/headerStore` (`useHeader.put/drop`, per slot `SlotContext`). Header dirender oleh `HeaderBar`.
- `HeaderBar({slot})` (di AppShell, sebelum `#stage`, persisten) — `header.top > .tl > .hd-tw` (judul aktif `.hd-t`: `h1.ttl` atau `button.tback#b-back` ikon left 14/2.6 + `span.ttl` → `useNav().back`; judul lama `.hd-g` aria-hidden memudar keluar) + `.tr` (`.apill.hd-p` berisi `actions` + `#b-gomore` bila bukan sub, lebar dianimasikan, ikon langsung berganti tanpa fade; `.off` bila kosong) + avatar `#b-prof` yang selalu terpasang (`.hd-off` + tabIndex -1 bila `avatar=false`). Tambahan di luar mockup: animasi ala iOS, kurva `var(--ease)`, CSS di `styles/motion.css`.
- `app/motion.ts` — `canAnimate()` (matchMedia + reduced motion), `slideDir(from,to)` (±1 hanya antar akar 4 tab utama), `headerDir(from,to)` (arah tab / kedalaman navigasi), `SLIDE_MS=550`, `HEADER_MS=450`.
- `app/useSwipeTabs.ts` — `useSwipeTabs({main, stage, canStart, peek, commit, cancel})`: geser jari antar 4 tab utama (touch event, kunci arah setelah 8px). Selama geser `#stage` di-transform langsung per frame (tanpa render React), indikator `.ind` + `.sel` tab ikut; halaman tetangga `div.pslot.peek.l/.r` dipasang saat arah horizontal terkunci; setelah pindah, slot tetangga dipromosikan jadi slot aktif (key sama, tidak dipasang ulang → tanpa kedip). Lepas: snap ke halaman yang paling terlihat (proyeksi kecepatan 160 ms, flick > 0,4 px/ms), karet di ujung, kurva `var(--ease)`. Tidak aktif saat sheet/menu terbuka, saat animasi tab berjalan, atau mulai dari `.dial`, `.chips`, `.frow`, input, `[data-noswipe]`. `resetStage(el)` dipanggil setelah pindah lewat geser.
- `Sheet({show, sheetRef?, swapKey?})` — bila `swapKey` berubah saat terbuka (Habits: `detail` ↔ `add`), sheet lama turun dulu dengan isi lamanya (380 ms), lalu isi baru naik (scrollTop 0); scrim tetap gelap (`.overlay.hold`). Tanpa animasi: isi langsung diganti + scrollTop 0.
- HabitDetailSheet: jarak Check in → Delete 10px (sama dengan Save → Delete di sheet reminder).
- AppShell: halaman dirender dalam `div.pslot` per slot (`AppRoutes location`). Pindah antar akar 4 tab utama → slot baru `.enter-r/.enter-l`, slot lama `.out.exit-l/.exit-r` (absolute, inert, aria-hidden, offset scroll lama) dihapus setelah `SLIDE_MS`; .55s `var(--ease)`, geser `±(100% + 32px)`. Navigasi lain tanpa geser (tanpa animasi saat reduced motion / jsdom).
- `TopButton({id, icon, label, ...button})` — `ib()` mockup, ikon 22/2.1.
- `TabBar()` — `.tabs#tabs` + `i.ind` (lebar `calc((100% - 12px)/4)`, `translateX(idx*100%)`) + 4 `button.tab[data-t]`; tab aktif = `tabOf`.
- `Avatar({img?, name?, big?, as='button'|'span', ...})` — foto / inisial `<b>` / ikon user (22/2 atau 44/1.8 bila big).
- `Toast()` — `.toast#toast[role=status][aria-live=polite]` dari `useToastStore`.
- `Menu()` — global (dipasang AppShell), portal ke body dari `useUi().menu`; posisi `top = bawah pemicu + 8`, `left = clamp(12, innerWidth - w - 12, kanan pemicu - w)`; klik item → tutup lalu `fn`; klik berikutnya di dokumen atau Esc → tutup. `MenuItem.danger` → label merah, `sel` → centang `.ck`.
- `Sheet({show, children, sheetRef?})` — portal `.overlay > .scrim + .sheet[role=dialog][aria-modal=true]`; `open` setelah dua rAF; tutup: lepas `open`, buang setelah 420 ms (isi terakhir dipertahankan); scrim/Esc → `closeSheet()`. Satu `Sheet` per halaman dengan isi diganti sesuai `ui.sheet.type` (seperti renderSheet).
- `SheetHeader({title, left?, titleStyle?})` — `.shead` (slot kiri default `<span>`, `h3`, `button.gbtn.round[data-close]` ikon close 20/2.2).
- `Switch({on})` — `span.sw(.on)`.
- `Segmented({options:[v,label][], value, onChange, dataAttr?})` — `.seg`, tombol aktif `class="sel"`.
- `Stepper({label, value, min, max, onChange})` — `.step` dengan `data-st` Less/More (ikon 18/2.4) + `output`.
- `ColorDots({value, onChange})` — `.dots` 8 `button.dot[data-co]` (`--c`, `sel`, aria-label "Color #hex").
- `ConfirmButton({confirmKey, onConfirm, children:(armed)=>node, ...button})` — dua ketukan lewat `askConfirm` (reset 3 dtk).
- `Heatmap({className, cells: HeatCell[], style?})`, `HeatCell{cls, style?, data?}` — `<div class> <i>…`.
- `Ring({pct})` — `.ringbox > .ring[--p] + span`.
- `Flame({n})`, `flameLevel(n)` — persis `flame()`.

### src/features (placeholder, diganti stage berikutnya)
- Named export: `HabitsPage, NotesPage (root + folder), NoteEditorPage, MoodPage, RemindersPage, MorePage, AnalyzePage, RecapPage, ProfilePage, EditProfilePage`. Masing-masing `div.page(.intro via useIntroOnce) > TopBar + section` dengan header persis renderTop (aksi tiap halaman). MorePage berisi grup navigasi mockup (Edit profile, Analyze, Recap); RecapPage tombol tahun aktif.

### index.html
- `#root` diberi `style="display:contents"` agar `.app{height:100%}` dihitung dari body seperti di mockup (tanpa mengubah mockup.css).

## Stage 5A — Habits: grid, week strip, kartu, check-in

### src/features/habits
- `HabitsPage()` — `div.page(.intro) > TopBar (#b-more sort, #b-add → openAdd) + section` berisi `WeekStrip` + `.grid` atau `.empty` ("No habits yet.<br>Tap Add to create your first one."). Ketuk kartu → `openSheet({type:'detail', id})` (isi sheet Stage 5B). Menu sort: Default order / Longest streak / Not done first (centang, tidak disimpan).
- `nextView(prev, habits, sort, back, todayKey, vis): ViewState` — model render mockup. "Render penuh" (`seq++`: ganti sort/hari/tanggal, habit bertambah/berkurang, visibilitychange tanpa sheet, habit berubah saat sort ≠ default) memasang ulang strip + semua kartu dan menghapus class `intro`. Habit berubah saat sort default → hanya kartu itu dipasang ulang (`key id:ver`, `--i:0`), strip tetap (cincin bertransisi). Stage 5B (tambah/edit/hapus/check-in dari sheet) otomatis ikut model ini karena berbasis data.
- `WeekStrip({habits, today, back, onPick(i)})` — `.week` 7 `button.dy[data-day=i]` (i=6..0), `.sel`, `.lock` (i>1), cincin `.pr` (`stroke-dashoffset:100-r*100; opacity`), aria-label `"{fmtLong}, {n}% done"`.
- `HabitCard({habit, i, today, day, onOpen, onCheck})` (memo) — `.card[--c,--i][data-open]` role button, Enter/Space membuka detail; `.hd`, `.heat` 70 sel, `CheckInButton`. `ui.pop` dibaca saat render tanpa berlangganan.
- `cardCells(h, today, day, pop): HeatCell[]` — sel heatmap 10 minggu (start = today − ((getDay()+6)%7) − 63; `c fut` / `on` / `part` / `today` / `pop`).
- `CheckInButton({habitId, count, target, streak, fresh, onCheck})` — `button.chk(.done)(.fresh)[data-chk]`: "Check In", "Check In <small>n/t</small>", atau `.dn` (`.okc` centang, `<small>×n</small>` bila target>1, `.stk` Flame + angka). Klik tidak membuka detail.
- `useHabitActions(today) → { checkIn(h, fromSheet=false): Promise<void> }` — hari = `selDay` (atau hari ini bila fromSheet); set `ui.pop` + `buzz()` sebelum menulis, `habitRepo.checkIn`, toast dari count baru, `ui.pop=null` 500 ms kemudian tanpa render ulang.
- `selDay(today, back): Date`, `checkInToast(h, dayKey, n, today): string | null` ("Undone: {name}", "{name} done", "+ · N day streak" bila streak>1).
- Tes: `src/features/habits/__tests__/habits.test.tsx` (8 tes).

## Stage 5B — Habits: detail sheet dan form

### src/features/habits
- `HabitDetailSheet({habit, today, onCheck, onEdit, onDelete})` — isi sheet detailHTML: `SheetHeader` (kiri `button.gbtn.round[data-edit]` ikon edit 19/2.1; judul ikon 18/2.1 + `span` putih, `h3` berwarna habit), `div[--c] > .dwrap (.dlab M/W/F + .dheat 119 sel)`, `.tiles` 4 tile (min-height 132px; Streak + Longest, Total check-ins + Target, Last 30 days, Month goal + `.bar` + "x of N days"), `.stick > .cta[data-chk]` ("Check in" / "Undo today" abu #2a2a2d, selalu hari ini), `ConfirmButton.cta.danger[data-del]` (confirmKey `del`, "Tap again to delete").
- `detailCells(h, today): HeatCell[]` — 17 kolom × 7 baris (Senin di atas), `fut` / `on` / `part` / `today`.
- `HabitFormSheet({draft, onChange, onSubmit})` — isi addHTML: judul "New habit"/"Edit habit", `input.field#f-name` (maks 28), `.icons[--c]` 12 `button.ibtn[data-ic]`, `ColorDots`, `Stepper` "Daily target" 1–6, `button.cta#f-create` ("Create habit"/"Save changes", disabled bila nama kosong). Enter di nama = simpan.
- `HabitsPage` kini memasang satu `<Sheet>` untuk `sheet.type` `detail` dan `add`:
  - ketuk kartu → detail; edit → `swapSheet({type:'add'}, draft habit)` + scrollTop 0; Delete kedua → tutup sheet, `habitRepo.remove`, toast "Habit deleted".
  - Create → tutup sheet, sort default, `habitRepo.create` (paling bawah), toast "Added {nama}", 150 ms kemudian `#main.scrollTo({top:99999, behavior:'smooth'})`.
  - Save edit → `habitRepo.update`, render penuh grid (`forceFull`), kembali ke detail scrollTop 0, toast "Habit saved".
  - Isi detail dipasang ulang setiap objek habit berubah (renderSheet mockup; tanpa transisi `.bar`), scrollTop sheet dipertahankan. Habit hilang → sheet ditutup.
  - `nextView(..., forceFull = false)` — parameter baru: perubahan habit dipaksa jadi render penuh.

### src/components
- `SheetHeader`: tombol X kini `data-close=""` (sama dengan atribut mockup).

## Stage 6 — Notes

### src/domain/notes.ts (baru; logika murni sesuai aturan global no. 12)
- `NoteSortMode` = `'new'|'old'|'az'`.
- `noteDate(ts, today?): string` — "Today" atau `fmtRow` ("Wed, Dec 9"; kapital lewat CSS).
- `notesIn(notes, folder, sort): Note[]` — filter folder (`''` = root), pin di atas, Newest / Oldest / Title A–Z (localeCompare).
- Tes: `src/domain/__tests__/notes.test.ts` (2 tes).

### src/features/notes
- `NotesPage()` — root (`/notes`): `.frow` FolderCard (bila ada folder) + `.notes` NoteCard root; folder (`/notes/folder/:id`): sub header nama folder, note folder `.nc.tinted --c`; folder tidak ada → `replace` ke `/notes`. Empty: "Nothing here yet.<br>Tap Add to write a note.". `#b-nsort` → `sortItems`; `#b-addnote` → root: menu `addItems`, folder: note baru langsung. Memasang `<Sheet>` untuk `sheet.type === 'fld'`.
- `openFolderSheet(f?)` — draft folder (lama / baru warna acak) + `openSheet({type:'fld'})`.
- `saveFolderDraft(d): Promise<void>` — trim nama, tutup sheet, `folderRepo.save`, toast "Folder saved"/"Folder added".
- `NoteCard({note, tint?, today, onOpen, onMenu})` (memo) — `.nc(.tinted)[data-note]`, h4 / "Untitled", p isi, `.nf` tanggal + pin 14/2.1 + `button.dots3[data-nm]` (dots 20/2.4). Klik titik tiga tidak membuka editor.
- `FolderCard({folder, count, onOpen, onMenu})` (memo) — `.fld[--c][data-fld] > .fb0 > .pp (3+2 garis) + .fb (strong nama, small jumlah, dots3[data-fm])`.
- `FolderSheet({draft, onChange, onSubmit})` — "New folder"/"Edit folder", `input.field#fo-name` (maks 20), `ColorDots`, `button.cta#fo-save` "Save folder" (disabled bila kosong; Enter tidak menyimpan, sama mockup).
- `noteMenus.ts`: `NOTE_SORTS`, `sortItems(cur)`, `addItems({newNote,newFolder})`, `moveItems(note, folders)` (No folder + folder, centang; toast "Removed from folder"/"Moved to {nama}"), `noteItems(note, folders, {anchor, edit})` (Pin to top/Unpin · Edit · Move to folder (submenu 10 ms kemudian; tanpa folder → toast "Create a folder first") · Delete langsung, toast "Note deleted"), `folderItems(folder, {edit, newNoteHere})` (Rename or recolor · New note here · Delete folder, toast "Folder deleted · notes kept"), `editorItems(curFolder, folders, {move, del})` (No folder + folder · Delete note). Semua `MenuItem[]`.
- `NoteEditorPage()` — `/notes/edit/:id?`; id tidak dikenal (atau tanpa id) = note baru di `ui.folder`, judul difokuskan. `textarea#n-title` (rows 1, maks 40, `\n`→spasi, Enter → fokus isi), `.nmeta` tanggal, `textarea#n-body`; autosave tiap input; header pill kembali (nama folder / "Notes"), `#b-npin[aria-pressed]` (toast "Pinned"/"Unpinned", tanpa render ulang), `#b-nmore` → `editorItems` (pindah folder = render ulang: judul header, tanggal, textarea dipasang ulang; Delete note → daftar asal + toast). Tanpa tab bar, tanpa avatar.
- `grow(el)` — auto-grow textarea, scroll `#main` dipertahankan. `autosave(draft)` — `ts = now`, `noteRepo.save`.
- Note baru dari daftar memakai `nav.openNote(noteRepo.newNoteId())` sehingga URL editor sudah berisi id.
- Tes: `src/features/notes/__tests__/notes.test.tsx` (5 tes).

## Stage 7 — Mood

### src/features/mood
- `MoodFace` (forwardRef `{paint(x)}`, prop `pop`) — `svg.mface(.pop)` viewBox 0 0 100 100: `circle.mr1`, `circle.mr2`, `g.mink` (2 rect mata), `path.mmouth`. `paintFace(svg, x)` mewarnai persis seperti `paintMood` mockup (`mix`, `mouthPath`).
- `MoodDial` (forwardRef `{paint(x), glide(to), stop()}`, props `{getX, setX}`) — `svg.dial` viewBox 0 0 360 112, `role="slider"`, `tabIndex=0`, `aria-valuemin=1`, `aria-valuemax=5`, `aria-valuenow`/`aria-valuetext` diperbarui saat paint.
  - `dialHTML(x)` — string garis busur + rect penunjuk yang sama persis dengan mockup; `paintDial(d, x)` memasangnya ke innerHTML.
  - Drag: pointer capture, 90 px per level, kecepatan diabaikan bila jeda >80 ms, lepas → `glide(round(x − s·0.8))`.
  - `glide`: requestAnimationFrame 380 ms ease-out cubic; `prefers-reduced-motion` langsung lompat. Panah kiri/bawah −1, kanan/atas +1. `mousedown` di-preventDefault.
  - Perubahan dial dicat imperatif (tidak me-render ulang halaman); `buzz()` saat level bulat berubah.
- `WeekMood({mood, today})` — `.panel > .wk`, 7 `.wd(.fut)`: label hari + `span.wc(.on)(.tdy)` `--c` + ikon `m{v}`.
- `moodDate(now)` — "Dec 12, 09:41".
- `chooseMood(day, v): Promise<void>` — membaca entri terbaru dari `moodRepo.get(day)`; nilai sama → hapus entri + tag, toast "Mood cleared"; nilai lain → simpan (tag dipertahankan), `ui.pop='m'` (500 ms), `buzz()`, toast "Feeling {nama} today".
- `MoodPage()` — `.mp[--c]` (pill tanggal, face, `.mname[aria-live]`, dial, `button.mgo#m-go` "Continue"/"Clear mood" `.clr`), `.mtags(.rv)` chip `TAGS` (`moodRepo.toggleTag`) hanya bila hari ini sudah tersimpan, lalu "This week" + `WeekMood`. Halaman dipasang ulang (seperti `render()` mockup) saat data mood, hari, atau `visibilitychange` berubah; `ui.mx` disimpan di store tanpa berlangganan.
- Tes: `src/features/mood/__tests__/mood.test.tsx` (3 tes).

## Stage 8 — Reminders

### src/features/reminders
- `RemindersPage()` — `/reminders`: event upcoming (terdekat dulu, tanpa judul) → `h2 Routines` → `h2 Passed` (terbaru dulu, `.rem.off`), memakai `groupReminders`. Bagian kosong tidak tampil. Tanpa reminder: `.empty` "No reminders yet.<br>Tap Add to create one.". Footer `p.foot` "Prototype · reminders are saved but do not send notifications yet". `#b-addrem` → `openReminderSheet()`. Memasang `<Sheet>` untuk `sheet.type === 'rem'`. Waktu render halaman baru hanya saat daftar berubah (selain on/off) atau `visibilitychange` tanpa sheet.
- `openReminderSheet(r?: Reminder): void` — draft dari reminder lama, atau event baru (hari ini, 09:00, freq daily, hari Senin–Jumat, dom 1, warna acak), lalu `openSheet({type:'rem'})`.
- `saveReminderDraft(d: ReminderDraft): Promise<void>` — judul di-trim (kosong = tidak apa-apa). Toast "Pick a date" untuk event tanpa tanggal, "Pick at least one day" untuk weekly tanpa hari. Simpan event `{date}` / routine `{freq, days (urut), dom}`; `on` lama dipertahankan saat ubah. Tutup sheet, toast "Reminder added"/"Reminder saved".
- `deleteReminder(id: string): Promise<void>` — tutup sheet, `reminderRepo.remove`, toast "Reminder deleted".
- `ReminderCard({r, now, onOpen, onToggle})` (memo) — `.rem(.off)[--c][data-rem][role=button][tabindex=0]`, `span.ico` (cal/bell 19/2), `.rb > .rl2 + .rs` (whenTxt / freqTxt · jam). Event: `.cd[data-cd]` countdown besar. Routine: `.cdw > .cd.sm[data-cd]` ("in …"/"Off") + `button.rtog[data-rt]` dengan `Switch`. Toggle → `reminderRepo.toggle`: hanya kartu itu yang render ulang (switch bergeser lewat CSS). Enter/Spasi membuka sheet.
- `Countdown({at, sm?, text, now})` — `.cd(.sm)[data-cd=at]`, teks diperbarui tiap 15 dtk lewat `useTick` bila `at ≠ 0` (hanya komponen ini yang render ulang, tanpa animasi).
- `ReminderSheet({draft, onChange, onSubmit, onDelete})` — "New reminder"/"Edit reminder", `Segmented` Event|Routine (`data-rk`), `input.field#r-label` (maks 40, placeholder per jenis, Enter = Save bila judul tidak kosong). Event: `lbl When`, Date `#r-date`, Time `#r-time`. Routine: `lbl Repeat`, Daily|Weekly|Monthly (`data-rf`), Weekly `.dsel[--c]` 7 tombol `data-rd` (aria Mon…Sun), Monthly stepper "Day of month" `data-dm` (Earlier/Later, 1–31), "Remind me at" `#r-time`. Lalu `ColorDots`, `button.cta#r-save` "Save reminder" (disabled bila judul kosong), dan di mode ubah `ConfirmButton` `cta danger [data-rdel]` 'rdel' ("Delete reminder"/"Tap again to delete"). `onChange` menerima patch atau fungsi `(draft) => patch`, sehingga klik beruntun dihitung dari draft terbaru.
- `toggleDay(days, i): number[]` — tambah hari di akhir atau buang (diurutkan saat simpan).
- Tes: `src/features/reminders/__tests__/reminders.test.tsx` (4 tes).

## Stage 9A — Analyze

### src/features/analyze
- `AnalyzePage()` — `/more/analyze`: `TopBar` sub + `#b-range` (ikon sliders) → menu Week/Month/Year (centang; `setRange` → off=0, sel=null). Isi `<section>` = `AnalyzeBody` yang dipasang ulang (key) setiap render() mockup: ganti rentang/periode (juga bila sama), data habit berubah, ganti hari, `visibilitychange` tanpa sheet → garis digambar ulang, bar tumbuh, readout kembali "Tap a point for details".
  - `.chips#chips` (`chipOffsets`: week/month [3,2,1,0], year [1,0]; `button.chip(.sel)[data-off]`, label `periodFor().label`), `h2` "Completion over time" (margin-top 20), `.readout#readout` ("{label} · <b>n%</b> of habits done" setelah titik diketuk), `.chartwrap#chart`, `.tiles` (Average rate: ikon half 16 + `Ring` + `rateNote`; Total check-ins: ikon list 16 + `.big` + "Last period: <b>n</b>"), `h2 By habit` + `.row[--c]` (`.ico` 17/2.1, `.nm`, `.bar.g > i[width]`, `.pc`) atau `.empty` "No habits yet.".
  - Ketuk titik → `setSel(i)`, readout diperbarui, grafik render ulang tanpa class `draw`.
- `RANGES: [AnalyzeRange, string][]`, `chipOffsets(r): number[]`, `pointLabel(i, p, r): string` (nama bulan penuh untuk year, `fmtMD` untuk week/month).
- `CompletionChart({pts, p, r, sel, anim, onPick})` (memo) — SVG persis `chartSVG` dari `chartGeometry`: `linearGradient#lg`, grid + label Y, garis vertikal (week), label X, `path.line(.draw)` pathLength 1, titik (`circle` + `circle.hit[data-i]` r=14).
- Tes: `src/features/analyze/__tests__/analyze.test.tsx` (3 tes).

## Stage 9B — Recap dan Mood recap

### src/features/recap
- `RecapPage()` — `/more/recap`: `TopBar` sub + `#b-yp` / `#b-yn` (nonaktif + opacity .35 di tahun berjalan; `setYear`). Isi = `RecapBody` yang dipasang ulang (key) setiap render() mockup: ganti tahun, habits/mood berubah, ganti hari, `visibilitychange` tanpa sheet (readout dikosongkan, bar mood tumbuh lagi).
  - `.dl` (Jan 01 + `span#rr` muted), `.recapgrid#rg` (`i.c(.fut)[data-d]`, `background: recapColor`), `.dl` (Dec 31), `.legend` Less + 5 `LV` + More, `.tiles` (Year average `Ring` + "of habits done per day"; Total check-ins + "across N habits"; Perfect days + "every habit done"; Best streak + "days in a row"), `MoodRecap`, `button.cta#b-share` "Share summary" → `copy(recapSummaryText(...), 'Summary copied')`.
- `recapReadout(habits, key, today): string` — "Dec 9 · n of N habits"; hari depan = ''.
- `MoodRecap({mood, year, today})` — `h2 Mood`, `.dl` + `span#mr`, `.recapgrid#mg` (`i.c(.fut)[data-md]`, `background: MC` bila ada entri), legend Awful + 5 `MC` + Great, tile Average mood (`.big` berwarna `avgColor`, `avg.toFixed(1)` / "–", "Mostly <b>Mood</b>" / "No entries yet") + Days logged ("mood entries in {y}"), `h2 By mood` 5 `.row` (ikon m1–m5 19/2, `.bar.g`, `.pc` = jumlah hari).
- `moodReadout(mood, key): {date, name|null, tags}` — isi #mr: "{tanggal} · <b>{Mood}</b> · tag, tag" atau "{tanggal} · No entry".
- Tes: `src/features/recap/__tests__/recap.test.tsx` (2 tes).

## Stage 10 — Profile, Edit profile, More

### src/features/profile
- `ProfilePage()` — `/profile`: `TopBar` sub tanpa avatar + `#b-editprof` → `editProfileFromProfile` (kembali → Profile). `.prf`: `Avatar as=span big`, `h2` nama / "My habits", `small` "Since {fmtSince}", `.fxs` (Flame + streak tertinggi + "day streak<small>nama</small>") bila ada habit, `.fxg` 4 stat (Check-ins `toLocaleString`, Perfect days, Last 30 days %, Best streak), `.fxm` 154 sel (`color-mix(in srgb,var(--accent) N%,#1c2a19)`), `.fxl` 3 `.fxr` teratas. body.prof/--pc tetap di AppShell.
- `profileStats(habits, today): ProfileStats` — `{first, tot, perfect, last30, best, rows[{h,s}] (streak menurun), cells[{fut, mix}]}` persis viewProfile().
- `EditProfilePage()` — `/more/edit-profile`: `Avatar big[data-pick]` + `input#p-file[hidden]`, `.gbtn[data-pick]` "Change photo", `.gbtn#p-rm` "Remove" bila ada foto, `.lbl Name`, `input.field#p-name` (maks 28, placeholder "Your name", disimpan tiap input tanpa render ulang halaman). Foto baru → toast "Photo updated".
- `cropPhoto(file, z=192, q=0.82): Promise<string>` — crop persegi tengah → data URL JPEG.
- Tes: `src/features/profile/__tests__/profile.test.tsx` (3 tes; termasuk More).

### src/features/more
- `MorePage()` — `/more`: grup Edit profile; Analyze + Recap (`button.set[data-go]`), grup Daily check-in (`button.set[data-s=reminder]` + `Switch`, `.set` label + `input#rtime[type=time]`), Haptic feedback (`[data-s=haptics]`), grup `[data-a=export]` "Copy data as JSON" (ikon share 20), `ConfirmButton [data-a=reset]` ('reset', "Tap again to reset" merah tebal), `ConfirmButton [data-a=wipe]` ('wipe', merah, "Tap again to delete everything"), `p.foot` "MindMe prototype · data stays in this browser".
- `toggleSetting(k: 'reminder'|'haptics'): Promise<void>`, `copyData(): Promise<void>` (toast "Data copied").
- Reset → `resetToSample()` (semua data contoh, profil kosong), toast "Sample data restored". Delete → `deleteAllHabits()` (hanya habit + log), toast "All habits deleted".

## Stage 11 — PWA offline

- `vite.config.ts`: `VitePWA` generateSW, `registerType:'autoUpdate'`, `injectRegister:false` (registrasi manual), `includeAssets` icon/favicon/font, manifest (`id/start_url/scope './'`, ikon 192/512 any + maskable-512), workbox `globPatterns **/*.{js,css,html,svg,png,ico,woff2,webmanifest}`, `navigateFallback:'index.html'`, `cleanupOutdatedCaches`, `clientsClaim`, `skipWaiting`, `maximumFileSizeToCacheInBytes` 3 MB, tanpa runtimeCaching.
- `src/main.tsx`: `registerSW({ immediate: true })` dari `virtual:pwa-register`, cek update tiap 1 jam (`reg.update()`), tanpa UI; error registrasi dicatat di konsol.
- `index.html`: tambah `mobile-web-app-capable`, `description`, `link rel=icon` PNG 32 (`./icons/favicon.png`); favicon.ico + apple-touch-icon relatif tetap.
- `public/icons/maskable-512.png` (ikon 80% tengah, latar hitam), `public/icons/favicon.png` (32×32) dibuat dari icon-512.
- `docs/PWA-CHECK.md`: langkah uji offline, update diam-diam, instal Android/iOS, perintah cek URL eksternal (bash + PowerShell), ukuran precache.
