// Root. Stage 1: hanya defs SVG global + <div class="app"> kosong.
// Stage 4: HashRouter + AppShell + provider/hook global.
import { SvgDefs } from './components/SvgDefs';

export function App() {
  return (
    <>
      <SvgDefs />
      <div className="app" />
    </>
  );
}
