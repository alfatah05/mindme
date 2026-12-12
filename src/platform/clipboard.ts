// Clipboard satu pintu. Stage 4A: web (Clipboard API). Gagal → toast "Copy is blocked here" (mockup copy()).
import { toast } from '../store/toastStore';

/** Salin teks; sukses → toast(okMsg). Mengembalikan true bila berhasil. */
export async function copy(text: string, okMsg: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg);
    return true;
  } catch {
    toast('Copy is blocked here');
    return false;
  }
}
