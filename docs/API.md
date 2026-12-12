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
