// Backup otomatis AppData ke filesystem native (Documents/MindMe).
// IndexedDB tetap utama. Di native: setiap perubahan data → tulis backup (debounce).
// Saat app dibuka dengan DB kosong → cari backup; ada → restore, tidak → biarkan bootstrap seed.
// Web: no-op.
//
// Android 11+: folder publik dibatasi scoped storage. Kita coba ExternalStorage lalu Documents,
// lalu External (app). requestLegacyExternalStorage membantu di Android 10.
import { isNative } from './platform';

const FOLDER = 'Documents/MindMe';
const FILE = 'Documents/Mindme/mindme-backup.json';
const FILE_ALT = 'MindMe/mindme-backup.json';
const DEBOUNCE_MS = 600;

let timer: ReturnType<typeof setTimeout> | null = null;
let chain: Promise<void> = Promise.resolve();

type Dir = 'EXTERNAL_STORAGE' | 'DOCUMENTS' | 'EXTERNAL';

interface Target {
  directory: Dir;
  path: string;
}

/** Urutan target tulis/baca (paling tahan uninstall dulu). */
const TARGETS: Target[] = [
  { directory: 'EXTERNAL_STORAGE', path: FILE },
  { directory: 'DOCUMENTS', path: FILE_ALT },
  { directory: 'EXTERNAL', path: FILE_ALT },
];

function dirEnum(d: Dir): string {
  // Nilai string Directory di @capacitor/filesystem
  return d;
}

async function fs() {
  return import('@capacitor/filesystem');
}

async function ensureFolder(directory: Dir, folderPath: string): Promise<void> {
  const { Filesystem } = await fs();
  try {
    await Filesystem.mkdir({
      path: folderPath,
      directory: dirEnum(directory) as never,
      recursive: true,
    });
  } catch {
    /* sudah ada / tidak didukung */
  }
}

/** Tulis JSON backup ke target pertama yang berhasil. */
export async function writeBackupNow(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const { exportJSON } = await import('../repo/dataRepo');
    const data = await exportJSON();
    const { Filesystem, Directory } = await fs();
    const map: Record<Dir, string> = {
      EXTERNAL_STORAGE: Directory.ExternalStorage,
      DOCUMENTS: Directory.Documents,
      EXTERNAL: Directory.External,
    };
    for (const t of TARGETS) {
      try {
        const directory = map[t.directory];
        if (!directory) continue;
        const folder = t.path.includes('/') ? t.path.replace(/\/[^/]+$/, '') : 'MindMe';
        await ensureFolder(t.directory, folder);
        await Filesystem.writeFile({
          path: t.path,
          directory,
          data,
          encoding: 'utf8' as never,
        });
        console.info('MindMe backup wrote', t.directory, t.path);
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

/** Debounce: banyak mutasi beruntun → satu tulis. */
export function scheduleBackup(): void {
  if (!isNative()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    chain = chain.then(() => writeBackupNow()).catch(() => undefined);
  }, DEBOUNCE_MS);
}

/** Baca backup mentah dari target pertama yang ada. */
export async function readBackupText(): Promise<string | null> {
  if (!isNative()) return null;
  try {
    const { Filesystem, Directory } = await fs();
    const map: Record<Dir, string> = {
      EXTERNAL_STORAGE: Directory.ExternalStorage,
      DOCUMENTS: Directory.Documents,
      EXTERNAL: Directory.External,
    };
    for (const t of TARGETS) {
      try {
        const directory = map[t.directory];
        if (!directory) continue;
        const res = await Filesystem.readFile({
          path: t.path,
          directory,
          encoding: 'utf8' as never,
        });
        const text = typeof res.data === 'string' ? res.data : null;
        if (text && text.trim().startsWith('{')) {
          console.info('MindMe backup found', t.directory, t.path);
          return text;
        }
      } catch {
        /* coba target berikutnya */
      }
    }
    // Pastikan folder ada untuk backup ke depan.
    try {
      await ensureFolder('EXTERNAL_STORAGE', FOLDER);
    } catch {
      try {
        await ensureFolder('DOCUMENTS', 'MindMe');
      } catch {
        /* ignore */
      }
    }
    return null;
  } catch (e) {
    console.warn('MindMe backup read failed', e);
    return null;
  }
}

/**
 * Restore ke IndexedDB bila ada backup valid.
 * Mengembalikan true bila berhasil diimpor.
 */
export async function restoreFromBackupIfAny(): Promise<boolean> {
  if (!isNative()) return false;
  const text = await readBackupText();
  if (!text) return false;
  try {
    const { importJSON } = await import('../repo/dataRepo');
    await importJSON(text);
    console.info('MindMe backup restored');
    return true;
  } catch (e) {
    console.warn('MindMe backup restore failed', e);
    return false;
  }
}
