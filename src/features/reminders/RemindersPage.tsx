// viewRem() mockup: event upcoming (terdekat dulu, tanpa judul) → "Routines" → "Passed" (terbaru dulu, redup).
// Bagian kosong tidak tampil. Empty state bila tidak ada reminder sama sekali. Footer prototipe.
// Setelah waktu reminder lewat, angka countdown diganti tombol Done selama 1 jam; setelah itu kartu pindah ke Passed
// dengan status Done / Missed. Switch on/off routine ada di sheet edit.
// render() mockup (simpan/hapus, visibilitychange tanpa sheet) = waktu render halaman baru; begitu pula saat ada kartu
// yang berganti fase (cek tiap 5 dtk, halaman hanya render ulang bila ada perubahan).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar, TopButton } from '../../components/TopBar';
import { Sheet } from '../../components/Sheet';
import { EmptyState } from '../../components/EmptyState';
import { useUi, randomColor, type ReminderDraft } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { useAppData } from '../../hooks/useAppData';
import { groupReminders, phaseSig } from '../../domain/reminders';
import { tk, today } from '../../domain/dates';
import type { Reminder } from '../../domain/types';
import * as reminderRepo from '../../repo/reminderRepo';
import { usePageIntro } from '../../app/pageIntro';
import { buzz } from '../../platform/haptics';
import { PassedCard, ReminderCard } from './ReminderCard';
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

/**
 * #r-save mockup: validasi, simpan, tutup sheet, toast.
 * Catatan Done ikut dipertahankan saat ubah: event hanya dihapus bila tanggal/jam berubah; routine mulai dilacak ulang
 * (since) bila jadwalnya berubah atau baru dinyalakan lagi, supaya tidak ada Missed untuk masa lalu.
 */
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
  const prev = q.id ? await reminderRepo.get(q.id) : undefined;
  if (q.kind === 'event') {
    const old = prev && prev.kind === 'event' ? prev : undefined;
    const doneAt = old && old.date === q.date && old.time === time ? old.doneAt : undefined;
    await reminderRepo.save({ id: q.id, kind: 'event', title, time, color: q.color, on, date: q.date, ...(doneAt ? { doneAt } : {}) });
  } else {
    const days = q.days.slice().sort();
    const old = prev && prev.kind === 'routine' ? prev : undefined;
    const sameSchedule = !!old && old.time === time && old.freq === q.freq && old.dom === q.dom && old.days.join() === days.join();
    const now = Date.now();
    const since = old && sameSchedule && !(on && !old.on) ? (old.since ?? now) : now;
    await reminderRepo.save({ id: q.id, kind: 'routine', title, time, color: q.color, on, freq: q.freq, days, dom: q.dom, since, ...(old?.done ? { done: old.done } : {}) });
  }
  toast(q.id ? 'Reminder saved' : 'Reminder added');
}

/** [data-rdel] ketukan kedua: hapus, tutup sheet, toast. */
export async function deleteReminder(id: string): Promise<void> {
  useUi.getState().closeSheet();
  await reminderRepo.remove(id);
  toast('Reminder deleted');
}

/** Tanda tangan daftar tanpa on/off: mengubah on/off di sheet tidak dihitung sebagai render() halaman. */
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

  const remRef = useRef<Reminder[]>([]);
  remRef.current = data?.rem ?? [];

  // Kartu berganti fase (countdown → Done → Passed) saat waktu berjalan: halaman render ulang hanya bila itu terjadi.
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    let last = phaseSig(remRef.current, new Date());
    const id = setInterval(() => {
      const cur = phaseSig(remRef.current, new Date());
      if (cur !== last) {
        last = cur;
        setPhase((x) => x + 1);
      }
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const sig = data ? remSig(data.rem) : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [sig, vis, phase]);

  // class intro hanya sampai render() berikutnya.
  const first = useRef<{ sig: string | null; vis: number; gone: boolean }>({ sig: null, vis: 0, gone: false });
  if (sig !== null && first.current.sig === null) first.current = { sig, vis, gone: false };
  else if (first.current.sig !== null && (first.current.sig !== sig || first.current.vis !== vis)) first.current.gone = true;
  const intro = introOnce && !first.current.gone;

  const onOpen = useCallback((id: string) => openReminderSheet(remRef.current.find((x) => x.id === id)), []);
  const onDone = useCallback((id: string, atMs: number) => {
    buzz();
    void reminderRepo.markDone(id, atMs).then(() => toast('Marked as done'));
  }, []);

  let body = null;
  if (data) {
    const g = groupReminders(data.rem, now);
    let i = 0;
    const card = (r: Reminder) => <ReminderCard key={r.id} r={r} now={now} i={i++} onOpen={onOpen} onDone={onDone} />;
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
        {g.passed.length ? (
          <>
            <h2 style={{ marginTop: 22, ['--i' as string]: i }}>Passed</h2>
            {g.passed.map((p) => (
              <PassedCard key={p.key} item={p} now={now} i={i++} onOpen={onOpen} />
            ))}
          </>
        ) : null}
        {g.upcoming.length || g.routines.length || g.passed.length ? null : (
          <EmptyState
            icon="bell"
            color="#5FA8C8"
            title="Nothing to remember yet"
            text="Add one-time events or daily routines and never miss what matters."
            action="New reminder"
            onAction={() => openReminderSheet()}
          />
        )}
        <p className="foot">Notifications fire on the installed app (Android/iOS). Browser preview does not send them.</p>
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
