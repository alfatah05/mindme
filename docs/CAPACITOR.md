# MindMe — Capacitor (Stage 12)

UI web tetap sama. Di native, haptics, share, notifikasi lokal, status bar, dan splash aktif.

## Prasyarat

- Paket sudah di `package.json` (Stage 0C): `@capacitor/core`, `haptics`, `local-notifications`, `share`, `status-bar`, `splash-screen`, CLI, `ios`, `android`.
- `capacitor.config.ts` sudah ada (`appId: com.mindme.app`, `webDir: dist`, background hitam).
- Android: Android Studio, SDK, JDK 17.
- iOS: Mac, Xcode, CocoaPods.

## Inisialisasi project native (sekali)

```bash
npm install
npx cap add android   # dan/atau
npx cap add ios
```

`npx cap init` **tidak perlu** jika `capacitor.config.ts` sudah benar; `cap add` memakai config itu.

## Alur build → sync → buka

```bash
npm run build
npx cap sync
npx cap open android
# atau
npx cap open ios
```

Ubah kode web → ulang `npm run build && npx cap sync` (atau `npx cap copy` jika hanya aset web).

## Izin

### Android (`android/app/src/main/AndroidManifest.xml`)

Pastikan ada (Capacitor plugin biasanya menambahkannya saat sync; cek manual):

- `POST_NOTIFICATIONS` (Android 13+)
- `SCHEDULE_EXACT_ALARM` atau `USE_EXACT_ALARM` (Android 12+) agar reminder tepat waktu
- `VIBRATE`

Contoh cuplikan:

```xml
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
<uses-permission android:name="android.permission.VIBRATE" />
```

Di Android 13+, izinkan notifikasi saat diminta app (pertama kali ada reminder aktif).

### iOS (`ios/App/App/Info.plist`)

- Notifikasi: sistem meminta izin lewat API; tidak selalu perlu key tambahan untuk local notifications dasar.
- Share: tidak perlu key khusus untuk teks.

## Perilaku kode

| Fitur | Web | Native |
|--------|-----|--------|
| Haptics | `navigator.vibrate(12)` | `Haptics.impact(Light)` |
| Share Recap | `navigator.share` → clipboard | `@capacitor/share` |
| Copy JSON | Clipboard API | sama |
| Notifikasi | no-op | `LocalNotifications` jadwal ulang saat buka app + ubah reminder/settings |
| Status bar | — | gelap, overlay webview |
| Splash | — | hitam, di-hide setelah bootstrap |

Plugin diimpor **dynamic** (`import()`), build web tidak memuat native bridge.

## Debug

- Android: Android Studio Logcat; Chrome `chrome://inspect` untuk WebView.
- iOS: Xcode console; Safari → Develop → simulator.
- Notifikasi: pastikan izin granted; cek pending lewat plugin / log `rescheduleAll`.
- Exact alarm: di Android 12+ user mungkin harus mengizinkan “Alarms & reminders” di pengaturan sistem.

## Ikon & splash dari satu gambar 1024px

```bash
npm i -D @capacitor/assets
# letakkan icon-only.png 1024×1024 (dan opsional splash)
npx capacitor-assets generate --iconBackgroundColor '#000000' --splashBackgroundColor '#000000'
npx cap sync
```

Sesuaikan path aset sesuai dokumentasi `@capacitor/assets` versi yang terpasang.

## Catatan produk

- Footer teks di More (“data stays in this browser”) **tidak diubah** di Stage 12 (keputusan sadar; ganti di stage nanti bila perlu).
- PWA service worker **tidak** didaftarkan di native (`main.tsx` cek `!isNative()`).
