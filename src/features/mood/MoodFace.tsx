// SVG wajah viewMood() mockup: .mface(.pop) > circle.mr1, circle.mr2, g.mink (2 rect), path.mmouth.
// Warna dan mulut digambar imperatif (paintMood) lewat paint(x) agar drag dial tidak me-render ulang React.
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { mix, mouthPath } from '../../domain/mood';

export interface MoodFaceHandle {
  paint: (x: number) => void;
}

/** paintMood bagian wajah: stroke mr1, fill mr2, fill mink #0d1408, stroke + d mulut. */
export function paintFace(svg: SVGSVGElement, x: number): void {
  const c = mix(x);
  (svg.querySelector('.mr1') as SVGElement).style.stroke = c;
  (svg.querySelector('.mr2') as SVGElement).style.fill = c;
  (svg.querySelector('.mink') as SVGElement).style.fill = '#0d1408';
  const m = svg.querySelector('.mmouth') as SVGPathElement;
  m.style.stroke = '#0d1408';
  m.setAttribute('d', mouthPath(x));
}

export const MoodFace = forwardRef<MoodFaceHandle, { pop: boolean }>(function MoodFace({ pop }, ref) {
  const svg = useRef<SVGSVGElement>(null);
  useImperativeHandle(ref, () => ({ paint: (x) => svg.current && paintFace(svg.current, x) }), []);
  return (
    <svg className={'mface' + (pop ? ' pop' : '')} viewBox="0 0 100 100" aria-hidden="true" ref={svg}>
      <circle className="mr1" cx="50" cy="50" r="46" fill="none" strokeWidth="6"></circle>
      <circle className="mr2" cx="50" cy="50" r="37"></circle>
      <g className="mink">
        <rect x="38" y="33" width="7" height="17" rx="3.500"></rect>
        <rect x="55" y="33" width="7" height="17" rx="3.500"></rect>
      </g>
      <path className="mmouth" fill="none" strokeWidth="6" strokeLinecap="round"></path>
    </svg>
  );
});
