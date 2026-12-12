// Ekstrak CSS dan path ikon dari mockup secara VERBATIM (tanpa diketik ulang oleh siapa pun).
// Jalankan: node scripts/extract-mockup.mjs
// Output:
//   src/styles/mockup-host.css   blok <style> pertama (wrapper dari viewer artifact; TIDAK diimpor, lihat BUILD.md)
//   src/styles/mockup.css        semua blok <style> berikutnya, urutan asli
//   src/components/iconPaths.ts  objek P (path SVG ikon)
import { readFileSync, writeFileSync } from 'node:fs';

const html = readFileSync('docs/reference/MindMe.html', 'utf8');

const blocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
if (blocks.length < 2) throw new Error('Blok <style> kurang dari 2, mockup berubah?');

writeFileSync('src/styles/mockup-host.css', blocks[0].trim() + '\n');
writeFileSync('src/styles/mockup.css', blocks.slice(1).map((b) => b.trim()).join('\n\n') + '\n');

const p = html.match(/var P=\{([\s\S]*?)\n\};/);
if (!p) throw new Error('Objek P tidak ditemukan');
writeFileSync(
  'src/components/iconPaths.ts',
  '// Disalin verbatim dari mockup oleh scripts/extract-mockup.mjs. Jangan diedit manual.\n' +
    'export const P: Record<string, string> = {' + p[1] + '\n};\n'
);

console.log('style blocks:', blocks.length, '| icons:', (p[1].match(/^\s*\w+:'/gm) || []).length);
