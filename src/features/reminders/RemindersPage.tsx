// viewRem() mockup: event upcoming (terdekat dulu, tanpa judul) → "Routines" → "Passed" (terbaru dulu, redup).
// Bagian kosong tidak tampil. Empty state bila tidak ada reminder sama sekali. Footer prototipe.
// Toggle routine menyimpan ke DB; hanya kartu itu yang render ulang (waktu render halaman tidak berubah).
// render() mockup (simpan/hapus, visibilitychange tanpa sheet) = waktu render halaman baru.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar, TopButton } from '../../components/TopBar';
import { Sheet } from '../../components/Sheet';
import { EmptyState } from '../../components/EmptyState';
import { useUi, randomColor, type ReminderDraft } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { useAppData } from '../../hooks/useAppData';
import { groupReminders } from '../../domain/reminders';
import { tk, today } from '../../domain/dates';
import type { Reminder } from '../../domain/types';
import * as reminderRepo from '../../repo/reminderRepo';
import { usePageIntro } from '../../app/pageIntro';
import { ReminderCard } from './ReminderCard';
import { ReminderSheet } from './ReminderSheet';

/** openRem(r?) mockup: draft dari reminder lama, atau event baru (hari ini, 09:00, Senin–Jumat, warna acak). */
export function openReminderSheet(r?: Reminder): void {
  const t = tk(today());
  const d: ReminderDraft = r
    ? {
        id: r.id,
        kind: r.kind,
        title: r.title,
        date: (r.kind === 'event' && r.date) || t,
        time: r.time,
        freq: (r.kind === 'routine' && r.freq) || 'daily',
        days: (r.kind === 'routine' && r.days ? r.days : [0, 1, 2, 3, 4]).slice(),
        dom: (r.kind === 'routine' && r.dom) || 1,
        color: r.color,
        on: r.on,
      }
    : { kind: 'event', title: '', date: t, time: '09:00', freq: 'daily', days: [0, 1, 2, 3, 4], dom: 1, color: randomColor(), on: true };
  useUi.getState().openSheet({ type: 'rem' }, d);
}

/** #r-save mockup: validasi, simpan (on lama dipertahankan saat ubah), tutup sheet, toast. */
export async function saveReminderDraft(q: ReminderDraft): Promise<void> {
  const title = q.title.trim();
  if (!title) return;
  if (q.kind === 'event' && !q.date) {
    toast('Pick a date');
    return;
  }
  if (q.kind === 'routine' && q.freq === 'weekly' && !q.days.length) {
    toast('Pick at least one day');
    return;
  }
  const time = q.time || '09:00';
  const on = q.id ? q.on : true;
  useUi.getState().closeSheet();
  if (q.kind === 'event') await reminderRepo.save({ id: q.id, kind: 'event', title, time, color: q.color, on, date: q.date });
  else await reminderRepo.save({ id: q.id, kind: 'routine', title, time, color: q.color, on, freq: q.freq, days: q.days.slice().sort(), dom: q.dom });
  toast(q.id ? 'Reminder saved' : 'Reminder added');
}

/** [data-rdel] ketukan kedua: hapus, tutup sheet, toast. */
export async function deleteReminder(id: string): Promise<void> {
  useUi.getState().closeSheet();
  await reminderRepo.remove(id);
  toast('Reminder deleted');
}

/** Tanda tangan daftar tanpa on/off: toggle tidak dihitung sebagai render() halaman. */
const remSig = (rem: Reminder[]): string => JSON.stringify(rem.map(({ on: _on, ...r }) => r));

export function RemindersPage() {
  const introOnce = usePageIntro('main');
  const data = useAppData();
  const sheet = useUi((s) => s.sheet);
  const draft = useUi((s) => s.draft);

  const [vis, setVis] = useState(0);
  useEffect(() => {
    const on = () => {
      if (!document.hidden && !useUi.getState().sheet) setVis((x) => x + 1);
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  const sig = data ? remSig(data.rem) : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [sig, vis]);

  // class intro hanya sampai render() berikutnya.
  const first = useRef<{ sig: string | null; vis: number; gone: boolean }>({ sig: null, vis: 0, gone: false });
  if (sig !== null && first.current.sig === null) first.current = { sig, vis, gone: false };
  else if (first.current.sig !== null && (first.current.sig !== sig || first.current.vis !== vis)) first.current.gone = true;
  const intro = introOnce && !first.current.gone;

  const remRef = useRef<Reminder[]>([]);
  remRef.current = data?.rem ?? [];
  const onOpen = useCallback((id: string) => openReminderSheet(remRef.current.find((x) => x.id === id)), []);
  const onToggle = useCallback((id: string) => void reminderRepo.toggle(id), []);

  let body = null;
  if (data) {
    const g = groupReminders(data.rem, now);
    let i = 0;
    const card = (r: Reminder) => <ReminderCard key={r.id} r={r} now={now} i={i++} onOpen={onOpen} onToggle={onToggle} />;
    const sec = (t: string, a: Reminder[]) =>
      a.length ? (
        <>
          <h2 style={{ marginTop: 22, ['--i' as string]: i }}>{t}</h2>
          {a.map(card)}
        </>
      ) : null;
    body = (
      <>
        {g.upcoming.map(card)}
        {sec('Routines', g.routines)}
        {sec('Passed', g.passed)}
        {data.rem.length ? null : (
          <EmptyState
            icon="bell"
            color="#5FA8C8"
            title="Nothing to remember yet"
            text="Add one-time events or daily routines and never miss what matters."
            action="New reminder"
            onAction={() => openReminderSheet()}
          />
        )}
        <p className="foot">Prototype · reminders are saved but do not send notifications yet</p>
      </>
    );
  }

  const showSheet = sheet?.type === 'rem' && !!draft && 'kind' in draft;
  const patch = useCallback((p: Partial<ReminderDraft> | ((d: ReminderDraft) => Partial<ReminderDraft>)) => {
    const ui = useUi.getState();
    const d = ui.draft as ReminderDraft | null;
    if (d) ui.patchDraft(typeof p === 'function' ? p(d) : p);
  }, []);
  const submit = useCallback(() => {
    const d = useUi.getState().draft as ReminderDraft | null;
    if (d) void saveReminderDraft(d);
  }, []);
  const del = useCallback(() => {
    const d = useUi.getState().draft as ReminderDraft | null;
    if (d?.id) void deleteReminder(d.id);
  }, []);

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="Reminders" actions={<TopButton id="b-addrem" icon="plus" label="Add reminder" onClick={() => openReminderSheet()} />} />
      <section>{body}</section>
      <Sheet show={showSheet}>{showSheet ? <ReminderSheet draft={draft as ReminderDraft} onChange={patch} onSubmit={submit} onDelete={del} /> : null}</Sheet>
    </div>
  );
}
