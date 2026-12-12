// ringHTML(pct) mockup: .ringbox > .ring[--p] + span persen.
export function Ring({ pct }: { pct: number }) {
  const p = Math.round(pct);
  return (
    <div className="ringbox">
      <div className="ring" style={{ ['--p' as string]: p }}></div>
      <span>{p}%</span>
    </div>
  );
}
