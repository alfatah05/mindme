// Onboarding + pengingat mood harian.
// - Nama kosong → welcome → profile → hello (restore opsional) → mood.
// - Kartu 3: tanya pernah pakai MindMe; tombol pick file backup (Documents).
// - Nama sudah diisi, mood hari ini belum → langsung mood.
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icon';
import { Avatar } from '../../components/Avatar';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { useEscape } from '../../hooks/useEscape';
import { useUi } from '../../store/uiStore';
import { buzz } from '../../platform/haptics';
import { importBackupText, readPickedFile } from '../../platform/backup';
import { COLORS, MN } from '../../domain/constants';
import { mix } from '../../domain/mood';
import { pickMoodMessage } from '../../domain/moodMessages';
import { tk } from '../../domain/dates';
import * as moodRepo from '../../repo/moodRepo';
import * as profileRepo from '../../repo/profileRepo';
import { cropPhoto } from '../profile/EditProfilePage';
import { MoodFace, type MoodFaceHandle } from './MoodFace';
import { MoodDial, type MoodDialHandle } from './MoodDial';
import { chooseMood, moodDate } from './MoodPage';

const SHOW_DELAY = 900;
const DONE_MS = 3600;
const LEAVE_MS = 700;
const STEP_MS = 380;

const C_WELCOME = COLORS[5];
const C_PROFILE = COLORS[4];
const C_HELLO = COLORS[2];

type Phase = 'off' | 'pre' | 'open' | 'leave';
type Step = 'welcome' | 'profile' | 'hello' | 'mood';

export function isUnsetName(name: string | undefined | null): boolean {
  const n = (name || '').trim().toLowerCase();
  return !n || n === 'my habits' || n === 'my habit';
}

function greeting(h: number): string {
  if (h < 5) return 'Still up?';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function helloLine(name: string, h: number): { title: string; body: string } {
  const n = name.trim() || 'there';
  if (h < 12) {
    return {
      title: 'Nice to meet you, ' + n,
      body: 'MindMe is your quiet corner for habits, notes, and how you feel — one small step at a time.',
    };
  }
  if (h < 18) {
    return {
      title: 'Hey ' + n + ', you are in',
      body: 'Track what matters, notice your mood, and keep the streak going without the noise.',
    };
  }
  return {
    title: 'Welcome aboard, ' + n,
    body: 'When the day winds down, this is a soft place to check in — habits done, feelings noted.',
  };
}

function Col({ grow, bleed, children }: { grow?: boolean; bleed?: boolean; children: ReactNode }) {
  return (
    <div className={'mr-col' + (grow ? ' grow' : '') + (bleed ? ' bleed' : '')}>
      <div className="mr-in">{children}</div>
    </div>
  );
}

function StepIcon({ name, color }: { name: string; color: string }) {
  return (
    <div className="mr-ico" style={{ ['--c' as string]: color }} aria-hidden="true">
      <Icon name={name} size={28} strokeWidth={2} />
    </div>
  );
}

export function MoodReminder() {
  const data = useAppData();
  const today = useToday();
  const key = tk(today);

  const [phase, setPhase] = useState<Phase>('off');
  const [step, setStep] = useState<Step>('mood');
  const [stepIn, setStepIn] = useState(true);
  const [chosen, setChosen] = useState(false);
  const [msg, setMsg] = useState('');
  const [nameDraft, setNameDraft] = useState('');
  const [imgDraft, setImgDraft] = useState('');
  const [savedName, setSavedName] = useState('');
  const [offered, setOffered] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreErr, setRestoreErr] = useState('');
  const [restoreOk, setRestoreOk] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!data || offered || phase !== 'off') return;
    const needsWelcome = isUnsetName(data.profile.name);
    const needsMood = !data.mood[key];
    if (!needsWelcome && !needsMood) return;

    let cancelled = false;
    const t = window.setTimeout(() => {
      if (cancelled) return;
      setOffered(true);
      if (needsWelcome) {
        setStep('welcome');
        setNameDraft('');
        setImgDraft('');
        setPhase('pre');
        return;
      }
      if (!data.mood[key]) {
        setStep('mood');
        setPhase('pre');
      }
    }, SHOW_DELAY);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [data, key, offered, phase]);

  useEffect(() => {
    if (phase !== 'pre') return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setPhase('open'));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'leave') return;
    const t = setTimeout(() => setPhase('off'), LEAVE_MS);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (!chosen) return;
    const t = setTimeout(() => setPhase((p) => (p === 'open' ? 'leave' : p)), DONE_MS);
    return () => clearTimeout(t);
  }, [chosen]);

  const close = () => {
    if (step !== 'mood') return;
    setPhase((p) => (p === 'open' ? 'leave' : p));
  };
  useEscape(close, phase === 'open' && step === 'mood');

  const goStep = (next: Step) => {
    setStepIn(false);
    window.setTimeout(() => {
      setStep(next);
      setStepIn(true);
    }, STEP_MS);
  };

  const onWelcomeNext = () => goStep('profile');

  const onProfileNext = () => {
    const n = nameDraft.trim();
    if (!n || isUnsetName(n)) return;
    void profileRepo.update({ name: n.slice(0, 28), img: imgDraft || '' }).then(() => {
      setSavedName(n.slice(0, 28));
      setRestoreErr('');
      setRestoreOk(false);
      goStep('hello');
    });
  };

  const onHelloNext = () => {
    if (data?.mood[key]) {
      setPhase('leave');
      return;
    }
    setChosen(false);
    goStep('mood');
  };

  const onPickPhoto = () => fileRef.current?.click();
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      setImgDraft(await cropPhoto(f));
    } catch {
      /* ignore */
    }
  };

  const onPickBackup = () => {
    setRestoreErr('');
    backupRef.current?.click();
  };

  const onBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f || restoreBusy) return;
    setRestoreBusy(true);
    setRestoreErr('');
    setRestoreOk(false);
    try {
      const text = await readPickedFile(f);
      const ok = await importBackupText(text);
      if (!ok) {
        setRestoreErr('That file is not a valid MindMe backup.');
        return;
      }
      setRestoreOk(true);
      buzz();
      // Data live akan refresh lewat useLiveQuery; tunggu sebentar lalu lanjut.
      window.setTimeout(() => {
        setChosen(false);
        // Setelah restore, langsung tutup onboarding — data lama sudah lengkap.
        setPhase('leave');
      }, 700);
    } catch {
      setRestoreErr('Could not read that file. Try again.');
    } finally {
      setRestoreBusy(false);
    }
  };

  const card = useRef<HTMLDivElement>(null);
  const face = useRef<MoodFaceHandle>(null);
  const nameEl = useRef<HTMLDivElement>(null);
  const dial = useRef<MoodDialHandle>(null);
  const x = useRef(3);

  const paint = () => {
    const c = card.current;
    if (!c) return;
    const v = Math.round(x.current);
    c.style.setProperty('--c', mix(x.current));
    face.current?.paint(x.current);
    if (nameEl.current) nameEl.current.textContent = MN[v - 1];
    dial.current?.paint(x.current);
  };
  const getX = () => x.current;
  const setX = (nx: number) => {
    const o = Math.round(x.current);
    x.current = Math.max(1, Math.min(5, nx));
    if (Math.round(x.current) !== o) buzz();
    paint();
  };

  const mounted = phase !== 'off';
  useLayoutEffect(() => {
    if (mounted && step === 'mood') paint();
  }, [mounted, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const onGo = () => {
    if (chosen || step !== 'mood') return;
    dial.current?.stop();
    const gv = Math.round(x.current);
    x.current = gv;
    paint();
    setMsg(pickMoodMessage(gv));
    requestAnimationFrame(() => setChosen(true));
    useUi.setState({ mx: gv });
    void chooseMood(key, gv);
  };

  const [now] = useState(() => new Date());
  if (!mounted) return null;

  const cls =
    'mr-overlay' +
    (phase === 'open' ? ' open' : '') +
    (chosen ? ' done' : '') +
    (step !== 'mood' ? ' onboarding' : '');

  const hi = helloLine(savedName || nameDraft, now.getHours());
  const stepColor = step === 'welcome' ? C_WELCOME : step === 'profile' ? C_PROFILE : C_HELLO;

  return createPortal(
    <div className={cls} role="presentation">
      <div className="mr-scrim"></div>
      <div className="mr-wrap" role="dialog" aria-modal="true" aria-labelledby="mr-title">
        {step !== 'mood' ? (
          <div
            className={'mp mr-card mr-onboard' + (stepIn ? ' in' : ' out')}
            key={step}
            style={{ ['--c' as string]: stepColor }}
          >
            {step === 'welcome' && (
              <>
                <StepIcon name="star" color={C_WELCOME} />
                <h3 className="mr-t" id="mr-title">
                  Welcome to MindMe
                </h3>
                <p className="mr-p">
                  A calm place for your habits, notes, and daily mood — built to stay with you offline, on your
                  phone.
                </p>
                <button className="mgo" onClick={onWelcomeNext}>
                  Get started
                </button>
              </>
            )}
            {step === 'profile' && (
              <>
                <StepIcon name="user" color={C_PROFILE} />
                <h3 className="mr-t" id="mr-title">
                  Make it yours
                </h3>
                <p className="mr-p">A name is enough. Photo is optional — you can change both later.</p>
                <div className="mr-avatar-wrap">
                  <Avatar big img={imgDraft} name={nameDraft} aria-label="Add photo" onClick={onPickPhoto} />
                  <input type="file" accept="image/*" hidden ref={fileRef} onChange={onFile} />
                  <button type="button" className="gbtn mr-photo-btn" onClick={onPickPhoto}>
                    {imgDraft ? 'Change photo' : 'Add photo'}
                  </button>
                </div>
                <div className="lbl" style={{ textAlign: 'left', width: '100%' }}>
                  Your name
                </div>
                <input
                  className="field"
                  maxLength={28}
                  placeholder="What should we call you?"
                  value={nameDraft}
                  autoComplete="name"
                  autoFocus
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onProfileNext();
                  }}
                />
                <button className="mgo" disabled={!nameDraft.trim() || isUnsetName(nameDraft)} onClick={onProfileNext}>
                  Continue
                </button>
              </>
            )}
            {step === 'hello' && (
              <>
                <StepIcon name="leaf" color={C_HELLO} />
                <h3 className="mr-t" id="mr-title">
                  {hi.title}
                </h3>
                <p className="mr-p">{hi.body}</p>

                <div className="mr-restore">
                  <p className="mr-restore-q">Used MindMe before on this phone?</p>
                  <p className="mr-restore-h">
                    If you still have a backup file in Documents, you can restore it now.
                  </p>
                  <input
                    type="file"
                    accept="application/json,.json,text/json"
                    hidden
                    ref={backupRef}
                    onChange={onBackupFile}
                  />
                  <button
                    type="button"
                    className="mgo mr-restore-btn"
                    disabled={restoreBusy || restoreOk}
                    onClick={onPickBackup}
                  >
                    {restoreBusy ? 'Restoring…' : restoreOk ? 'Restored' : 'Restore backup'}
                  </button>
                  {restoreErr ? <p className="mr-restore-err">{restoreErr}</p> : null}
                  {restoreOk ? <p className="mr-restore-ok">Data restored.</p> : null}
                </div>

                <button className="mgo" onClick={onHelloNext} disabled={restoreBusy}>
                  {restoreOk ? 'Continue' : "Let's begin"}
                </button>
              </>
            )}
          </div>
        ) : (
          <div
            className={'mp mr-card' + (stepIn ? ' mr-mood-in' : '')}
            ref={card}
            style={{ ['--c' as string]: mix(3) }}
          >
            <button className="gbtn round mr-x" aria-label="Close" tabIndex={chosen ? -1 : 0} onClick={close}>
              <Icon name="close" size={20} strokeWidth={2.2} />
            </button>
            <Col>
              <div className="mr-hi">{greeting(now.getHours())}</div>
              <h3 className="mr-t" id="mr-title">
                How are you feeling today?
              </h3>
              <p className="mr-p">Take a moment to check in with yourself. It only takes a few seconds.</p>
            </Col>
            <Col>
              <div className="mdate">{moodDate(now)}</div>
            </Col>
            <MoodFace ref={face} pop={false} />
            <div className="mname" aria-live="polite" ref={nameEl}></div>
            <Col grow>
              <p className="mr-msg">{msg}</p>
            </Col>
            <Col bleed>
              <MoodDial ref={dial} getX={getX} setX={setX} />
            </Col>
            <Col>
              <button className="mgo" tabIndex={chosen ? -1 : 0} onClick={onGo}>
                Continue
              </button>
            </Col>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
