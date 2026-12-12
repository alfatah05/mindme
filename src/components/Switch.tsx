// sw(on) mockup: span.sw(.on). Geser lewat transisi CSS; hanya class yang berubah.
export function Switch({ on }: { on: boolean }) {
  return <span className={'sw' + (on ? ' on' : '')}></span>;
}
