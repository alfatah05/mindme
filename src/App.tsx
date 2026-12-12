// Root: HashRouter (jalan di subfolder, PWA, Capacitor) + definisi SVG global + AppShell.
import { HashRouter } from 'react-router-dom';
import { SvgDefs } from './components/SvgDefs';
import { AppShell } from './app/AppShell';

export default function App() {
  return (
    <HashRouter>
      <SvgDefs />
      <AppShell />
    </HashRouter>
  );
}
