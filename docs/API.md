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
