// Sheet restore: penjelasan singkat + file picker. Pakai Sheet + SheetHeader yang sudah ada.
import { useRef, useState, type ChangeEvent } from 'react';
import { SheetHeader } from '../../components/SheetHeader';
import { importBackupText, readPickedFile } from '../../platform/backup';
import { useUi } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { buzz } from '../../platform/haptics';

export function RestoreSheet() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const pick = () => {
    setErr('');
    inputRef.current?.click();
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f || busy) return;
    setBusy(true);
    setErr('');
    try {
      const text = await readPickedFile(f);
      const ok = await importBackupText(text);
      if (!ok) {
        setErr('That file is not a valid MindMe backup.');
        return;
      }
      buzz();
      useUi.getState().closeSheet();
      toast('Backup restored');
    } catch {
      setErr('Could not read that file. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SheetHeader title="Restore backup" />
      <div className="sbody">
        <p className="hint" style={{ marginTop: 4 }}>
          MindMe saves a backup file on this phone when data changes. After reinstall, pick that file to bring
          your habits, notes, mood, and reminders back.
        </p>
        <p className="hint">
          Look for <b>mindme-backup.json</b> — often under Documents or a MindMe folder. On Android 11+, the system
          file picker is required; the app cannot open the old install's files by itself.
        </p>
        <input type="file" accept="application/json,.json,text/json" hidden ref={inputRef} onChange={onFile} />
        <button type="button" className="mgo" style={{ width: '100%', marginTop: 16 }} disabled={busy} onClick={pick}>
          {busy ? 'Restoring…' : 'Choose backup file'}
        </button>
        {err ? (
          <p className="hint" style={{ color: 'var(--danger)', marginTop: 12 }}>
            {err}
          </p>
        ) : null}
      </div>
    </>
  );
}
