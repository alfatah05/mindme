// Header persisten (renderTop() mockup) untuk slot halaman aktif.
// Dipecah dua (permintaan UI): header.hbar (sticky, tinggi 0) memuat .tr (.apill aksi + #b-gomore, avatar #b-prof) dan
// pill judul .tpill; .top (di aliran halaman) memuat .tl (h1.ttl / button.tback#b-back) sehingga judul ikut ter-scroll
// sedangkan avatar + pill aksi menempel di atas. Saat judul sudah tergulir keluar, .tpill turun dari atas di tempat
// judul; judul asli disembunyikan, dan baru muncul lagi setelah pill menutup (gulir kembali ke atas / pindah halaman).
// Animasi ala iOS (tambahan di luar mockup):
// - judul lama memudar + bergeser keluar, judul baru masuk dari arah navigasi;
// - lebar pill aksi berubah halus (ikon langsung berganti, tanpa fade); pill/avatar menyusut bila tidak dipakai;
// - avatar tidak pernah dipasang ulang (tanpa kedip foto).
// Kurva: var(--ease) (cubic-bezier(.32,.72,0,1)), sama dengan tab bar dan sheet.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { TopButton } from './TopBar';
import { useNav } from '../app/routes';
import { useAppData } from '../hooks/useAppData';
import { useHeader, type HeaderProps } from '../store/headerStore';
import { canAnimate, headerDir, HEADER_MS } from '../app/motion';

interface TitleItem {
  id: number;
  title: string;
  sub: boolean;
  dx: number;
  anim: boolean;
}

const EMPTY: HeaderProps = { title: '', sub: false, avatar: true };

export function HeaderBar({ slot }: { slot: string }) {
  const nav = useNav();
  const { pathname } = useLocation();
  const data = useAppData();
  const prof = data?.profile;
  const entry = useHeader((s) => s.entries[slot]);
  const last = useRef<HeaderProps>(EMPTY);
  if (entry) last.current = entry;
  const p = entry ?? last.current;
  const motion = canAnimate();

  // Arah navigasi terakhir (dipakai judul dan pill).
  const nav0 = useRef({ path: pathname, dx: 1 });
  if (nav0.current.path !== pathname) nav0.current = { path: pathname, dx: headerDir(nav0.current.path, pathname) };
  const dx = nav0.current.dx;

  /* ---------- judul: item terakhir = aktif, sisanya bayangan yang memudar ---------- */
  const [titles, setTitles] = useState<TitleItem[]>(() => [{ id: 0, title: p.title, sub: p.sub, dx, anim: false }]);
  const cur = titles[titles.length - 1];
  if (cur.title !== p.title || cur.sub !== p.sub) {
    const first = cur.title === '';
    const keep = motion && !first ? titles.slice(-2) : [];
    setTitles([...keep, { id: cur.id + 1, title: p.title, sub: p.sub, dx, anim: motion && !first }]);
  }
  useEffect(() => {
    if (titles.length < 2) return;
    const t = setTimeout(() => setTitles((x) => x.slice(-1)), HEADER_MS + 30);
    return () => clearTimeout(t);
  }, [titles]);

  /* ---------- pill aksi: lebar dianimasikan, isi lama jadi bayangan ---------- */
  const hasActs = !!p.actions || !p.sub;
  const pillRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const pill = pillRef.current;
    const inner = innerRef.current;
    if (!pill || !inner) return;
    const w = hasActs ? inner.offsetWidth + 20 : 0;
    if (pill.style.width !== w + 'px') pill.style.width = w + 'px';
    // Kontrol menempel di atas judul (di luar aliran): cadangkan ruangnya di baris judul supaya tidak bertabrakan.
    const trw = w + (p.avatar ? 44 : 0) + (w > 0 && p.avatar ? 8 : 0);
    topRef.current?.style.setProperty('--trw', trw + 'px');
  });

  /* ---------- pill judul: muncul saat judul asli sudah tergulir keluar dari baris header ---------- */
  const barRef = useRef<HTMLElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const twRef = useRef<HTMLDivElement>(null);
  const [pillOn, setPillOn] = useState(false);
  const pillOnRef = useRef(false);
  const calcRef = useRef<() => void>(() => {});
  useEffect(() => {
    const main = document.getElementById('main');
    if (!main) return;
    let raf = 0;
    const calc = () => {
      raf = 0;
      const tw = twRef.current;
      const top = topRef.current;
      if (!tw || !top || !main.clientHeight) return;
      barRef.current?.classList.toggle('sc', main.scrollTop > 2);
      const pad = parseFloat(getComputedStyle(top).paddingTop) || 12;
      // Jarak bawah judul ke tepi atas layar; histeresis supaya tidak berkedip di sekitar ambang.
      const rel = tw.getBoundingClientRect().bottom - main.getBoundingClientRect().top;
      const on = pillOnRef.current ? rel < pad + 20 : rel < pad + 4;
      if (on !== pillOnRef.current) {
        pillOnRef.current = on;
        setPillOn(on);
      }
    };
    calcRef.current = calc;
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(calc);
    };
    main.addEventListener('scroll', onScroll, { passive: true });
    calc();
    return () => {
      main.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  // Judul / halaman berganti (tinggi baris bisa berubah): hitung ulang.
  useEffect(() => {
    calcRef.current();
  }, [p.title, p.sub, pathname]);

  const vars = { ['--dx' as string]: dx } as CSSProperties;

  return (
    <>
      <header className="hbar" ref={barRef} style={vars}>
        <div className="hbar-in">
          {p.sub ? (
            <button
              type="button"
              className={'tpill btn' + (pillOn ? ' on' : '')}
              aria-label="Back"
              aria-hidden={pillOn ? undefined : true}
              tabIndex={pillOn ? 0 : -1}
              onClick={nav.back}
            >
              <Icon name="left" size={14} strokeWidth={2.6} />
              <span key={p.title} className="tpill-t">
                {p.title}
              </span>
            </button>
          ) : (
            <div className={'tpill' + (pillOn ? ' on' : '')} aria-hidden="true">
              <span key={p.title} className="tpill-t">
                {p.title}
              </span>
            </div>
          )}
          <div className="tr">
            <div className={'apill hd-p' + (hasActs ? '' : ' off')} ref={pillRef} aria-hidden={hasActs ? undefined : true}>
              <div className="hd-pi" ref={innerRef}>
                {p.actions}
                {!p.sub && <TopButton id="b-gomore" icon="more" label="More" onClick={() => nav.go('more')} />}
              </div>
            </div>
            <Avatar
              id="b-prof"
              aria-label="Profile"
              className={p.avatar ? undefined : 'hd-off'}
              aria-hidden={p.avatar ? undefined : true}
              tabIndex={p.avatar ? undefined : -1}
              img={prof?.img}
              name={prof?.name}
              onClick={() => nav.go('profile')}
            />
          </div>
        </div>
      </header>
      <div className={'top' + (pillOn ? ' pill-on' : '')} ref={topRef} style={vars}>
        <div className="tl">
          <div className="hd-tw" ref={twRef}>
            {titles.map((t, i) =>
              i === titles.length - 1 ? (
                <div key={t.id} className={'hd-t' + (t.anim ? ' in' : '')} style={{ ['--dx' as string]: t.dx } as CSSProperties}>
                  {t.sub ? (
                    <button className="tback" id="b-back" aria-label="Back" onClick={nav.back}>
                      <Icon name="left" size={14} strokeWidth={2.6} />
                      <span className="ttl">{t.title}</span>
                    </button>
                  ) : (
                    <h1 className="ttl">{t.title}</h1>
                  )}
                </div>
              ) : (
                <div key={t.id} className="hd-g" aria-hidden="true" style={{ ['--dx' as string]: titles[titles.length - 1].dx } as CSSProperties}>
                  {t.sub ? (
                    <span className="tback">
                      <Icon name="left" size={14} strokeWidth={2.6} />
                      <span className="ttl">{t.title}</span>
                    </span>
                  ) : (
                    <span className="ttl">{t.title}</span>
                  )}
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </>
  );
}
