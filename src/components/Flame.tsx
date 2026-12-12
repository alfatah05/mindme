// flame(n) mockup: level 0 (<2), 1 (2-3), 2 (4-5), 3 (>=6); lapisan o/m/w dan percikan sp di level 3.
export const flameLevel = (n: number): 0 | 1 | 2 | 3 => (n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0);

export function Flame({ n }: { n: number }) {
  const lv = flameLevel(n);
  return (
    <svg className={'fl lv' + lv} viewBox="0 0 24 26" aria-hidden="true">
      <path className="o" d="M12 2c1 5 8 7 8 14a8 8 0 0 1-16 0c0-3 1.500-5 3-6 0 2 1 3 2 3 0-4 0-8 3-11z" />
      {lv > 0 && <path className="m" d="M12 11c1 3 4.500 5 4.500 8.500a4.500 4.500 0 0 1-9 0C7.500 16 11 15 12 11z" />}
      {lv > 1 && <path className="w" d="M12 17c.5 2 2.300 2.500 2.300 4.300a2.300 2.300 0 0 1-4.600 0C9.700 19.500 11.500 19 12 17z" />}
      {lv > 2 && (
        <>
          <circle className="sp" cx="5" cy="9" r="1" />
          <circle className="sp s2" cx="19" cy="8" r="1.2" />
          <circle className="sp s3" cx="15" cy="4" r=".9" />
        </>
      )}
    </svg>
  );
}
