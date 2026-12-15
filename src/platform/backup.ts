// Backup otomatis AppData ke filesystem native.
// IndexedDB tetap utama. Setiap perubahan → timpa file yang sama (bukan buat file baru).
// Restore: manual lewat file picker di welcome card (Android 11+ tidak bisa baca file
// milik instalasi app lama tanpa user memilih file).
// Web: no-op.
import { isNative } from './platform';

/** Satu path tetap — selalu ditimpa. */
const FILE = 'Documents/MindMe/mindme-backup.json';
const FILE_ALT = 'MindMe/mindme-backup.json';
const DEBOUNCE_MS = 600;

let timer: ReturnType<typeof setTimeout> | null = null;
let chain: Promise<void> = Promise.resolve();

/** Target terakhir yang berhasil ditulis — dipakai lagi agar selalu timpa file yang sama. */
let lastOk: { directory: string; path: string } | null = null;

async function fs() {
  return import('@capacitor/filesystem');
}

async function ensureFolder(directory: string, folderPath: string): Promise<void> {
  const { Filesystem } = await fs();
  try {
    await Filesystem.mkdir({
      path: folderPath,
      directory: directory as never,
      recursive: true,
    });
  } catch {
    /* sudah ada */
  }
}

function folderOf(path: string): string {
  return path.includes('/') ? path.replace(/\/[^/]+$/, '') : 'MindMe';
}

/** Tulis JSON — timpa file yang sama (lastOk dulu, lalu target cadangan). */
export async function writeBackupNow(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const { exportJSON } = await import('../repo/dataRepo');
    const data = await exportJSON();
    const { Filesystem, Directory } = await fs();

    const candidates: { directory: string; path: string }[] = [];
    if (lastOk) candidates.push(lastOk);
    candidates.push(
      { directory: Directory.ExternalStorage, path: FILE },
      { directory: Directory.Documents, path: FILE_ALT },
      { directory: Directory.External, path: FILE_ALT },
    );

    const tried = new Set<string>();
    for (const t of candidates) {
      const key = t.directory + '|' + t.path;
      if (tried.has(key)) continue;
      tried.add(key);
      try {
        await ensureFolder(t.directory, folderOf(t.path));
        await Filesystem.writeFile({
          path: t.path,
          directory: t.directory as never,
          data,
          encoding: 'utf8' as never,
        });
        lastOk = t;
        console.info('MindMe backup overwrote', t.directory, t.path);
        return true;
      } catch (e) {
        console.warn('MindMe backup target failed', t.directory, e);
      }
    }
    return false;
  } catch (e) {
    console.warn('MindMe backup failed', e);
    return false;
  }
}

/** Debounce: banyak mutasi → satu tulis (timpa file yang sama). */
export function scheduleBackup(): void {
  if (!isNative()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    chain = chain
      .then(async () => {
        await writeBackupNow();
      })
      .catch(() => undefined);
  }, DEBOUNCE_MS);
}

/**
 * Impor teks JSON yang dipilih user (file picker).
 * Mengembalikan true bila valid dan berhasil ditulis ke IndexedDB.
 */
export async function importBackupText(text: string): Promise<boolean> {
  const trimmed = (text || '').trim();
  if (!trimmed.startsWith('{')) return false;
  try {
    const { importJSON } = await import('../repo/dataRepo');
    await importJSON(trimmed);
    // Setelah restore, tulis ulang backup ke lokasi app saat ini (timpa/create).
    void writeBackupNow();
    return true;
  } catch (e) {
    console.warn('MindMe import backup failed', e);
    return false;
  }
}

/** Baca file dari input HTML (user pick). */
export function readPickedFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error || new Error('read failed'));
    r.readAsText(file);
  });
}
