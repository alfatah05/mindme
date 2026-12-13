// Root: HashRouter (jalan di subfolder, PWA, Capacitor) + definisi SVG global + AppShell.
import { HashRouter } from 'react-router-dom';
import { SvgDefs } from './components/SvgDefs';
import { AppShell } from './app/AppShell';
import { MoodReminder } from './features/mood/MoodReminder';

export default function App() {
  return (
    <HashRouter>
      <SvgDefs />
      <AppShell />
      <MoodReminder />
    </HashRouter>
  );
}
