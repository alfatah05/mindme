// viewProfile() mockup: avatar besar, nama (atau "My habits"), "Since {Mon YYYY}", streak tertinggi dengan Flame,
// 4 statistik, heatmap 22 minggu (color-mix aksen), 3 habit teratas. Latar gradien (body.prof + --pc) diatur AppShell.
// Tombol edit di header → Edit profile (kembali → Profile).
import { TopBar, TopButton } from '../../components/TopBar';
import { Avatar } from '../../components/Avatar';
import { Flame } from '../../components/Flame';
import { Icon } from '../../components/Icon';
import { useNav } from '../../app/routes';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { addD, fmtSince, parseK } from '../../domain/dates';
import { bestStreak, ratioDay, streak, total } from '../../domain/metrics';
import type { Habit } from '../../domain/types';
import { usePageIntro } from '../../app/pageIntro';

export interface ProfileStats {
  /** tanggal log paling awal (atau hari ini) */
  first: Date;
  tot: number;
  perfect: number;
  /** persen 30 hari terakhir (dibulatkan) */
  last30: number;
  best: number;
  /** habit diurutkan streak aktif menurun (stabil) */
  rows: { h: Habit; s: number }[];
  /** 154 sel heatmap: fut dan persen color-mix (0 = tanpa warna) */
  cells: { fut: boolean; mix: number }[];
}

/** Perhitungan viewProfile() mockup (murni). */
export function profileStats(habits: Habit[], today: Date): ProfileStats {
  const t = today;
  let tot = 0;
  let best = 0;
  let perfect = 0;
  let first = t;
  let done30 = 0;
  const rows = habits
    .map((h) => {
      tot += total(h);
      best = Math.max(best, bestStreak(h, t));
      Object.keys(h.log).forEach((k) => {
        const d = parseK(k);
        if (d < first) first = d;
      });
      return { h, s: streak(h, t) };
    })
    .sort((a, b) => b.s - a.s);
  for (let d = first; d <= t; d = addD(d, 1)) if (habits.length && ratioDay(habits, d) === 1) perfect++;
  for (let j = 0; j < 30; j++) done30 += ratioDay(habits, addD(t, -j));
  const W = 22;
  const start = addD(t, -((t.getDay() + 6) % 7) - 7 * (W - 1));
  const cells: ProfileStats['cells'] = [];
  for (let i = 0; i < W * 7; i++) {
    const day = addD(start, i);
    const r = day > t ? 0 : ratioDay(habits, day);
    cells.push({ fut: day > t, mix: r ? Math.ceil(r * 4) * 25 : 0 });
  }
  return { first, tot, perfect, last30: Math.round((done30 / 30) * 100), best, rows, cells };
}

const Stat = ({ v, l }: { v: string | number; l: string }) => (
  <div>
    <b>{v}</b>
    <span>{l}</span>
  </div>
);

export function ProfilePage() {
  const intro = usePageIntro('sub');
  const nav = useNav();
  const data = useAppData();
  const today = useToday();

  let body = null;
  if (data) {
    const p = data.profile;
    const n = (p.name || '').trim();
    const st = profileStats(data.habits, today);
    const top = st.rows[0];
    body = (
      <div className="prf">
        <div style={{ ['--i' as string]: 0 }}>
          <Avatar as="span" big img={p.img} name={n} />
        </div>
        <h2 style={{ ['--i' as string]: 1 }}>{n || 'My habits'}</h2>
        <small style={{ ['--i' as string]: 2 }}>Since {fmtSince.format(st.first)}</small>
        {top && (
          <div className="fxs" style={{ ['--i' as string]: 3 }}>
            <Flame n={top.s} />
            <strong>{top.s}</strong>
            <span>
              day streak<small>{top.h.name}</small>
            </span>
          </div>
        )}
        <div className="fxg" style={{ ['--i' as string]: 4 }}>
          <Stat v={st.tot.toLocaleString('en-US')} l="Check-ins" />
          <Stat v={st.perfect} l="Perfect days" />
          <Stat v={st.last30 + '%'} l="Last 30 days" />
          <Stat v={st.best} l="Best streak" />
        </div>
        <div className="fxm" style={{ ['--i' as string]: 5 }}>
          {st.cells.map((c, i) => (
            <i
              key={i}
              className={'c' + (c.fut ? ' fut' : '')}
              style={
                c.mix ? { background: 'color-mix(in srgb,var(--accent) ' + c.mix + '%,#1c2a19)' } : undefined
              }
            ></i>
          ))}
        </div>
        <div className="fxl" style={{ ['--i' as string]: 6 }}>
          {st.rows.slice(0, 3).map((x) => (
            <div key={x.h.id} className="fxr" style={{ ['--c' as string]: x.h.color }}>
              <Icon name={x.h.icon} size={17} strokeWidth={2.1} />
              <span>{x.h.name}</span>
              <Flame n={x.s} />
              <b>{x.s}</b>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title="Profile"
        sub
        avatar={false}
        actions={
          <TopButton id="b-editprof" icon="edit" label="Edit profile" onClick={nav.editProfileFromProfile} />
        }
      />
      <section>{body}</section>
    </div>
  );
}
