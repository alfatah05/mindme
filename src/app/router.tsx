// Route aplikasi (BUILD.md §4). Halaman dirender di dalam #stage oleh AppShell.
import { Navigate, Route, Routes, type Location } from 'react-router-dom';
import { PATHS } from './routes';
import { HabitsPage } from '../features/habits/HabitsPage';
import { NotesPage } from '../features/notes/NotesPage';
import { NoteEditorPage } from '../features/notes/NoteEditorPage';
import { MoodPage } from '../features/mood/MoodPage';
import { RemindersPage } from '../features/reminders/RemindersPage';
import { MorePage } from '../features/more/MorePage';
import { AnalyzePage } from '../features/analyze/AnalyzePage';
import { RecapPage } from '../features/recap/RecapPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { EditProfilePage } from '../features/profile/EditProfilePage';

export function AppRoutes({ location }: { location?: Location }) {
  return (
    <Routes location={location}>
      <Route path={PATHS.habits} element={<HabitsPage />} />
      <Route path={PATHS.notes} element={<NotesPage />} />
      <Route path={PATHS.folder} element={<NotesPage />} />
      <Route path={PATHS.note} element={<NoteEditorPage />} />
      <Route path={PATHS.mood} element={<MoodPage />} />
      <Route path={PATHS.reminder} element={<RemindersPage />} />
      <Route path={PATHS.more} element={<MorePage />} />
      <Route path={PATHS.analyze} element={<AnalyzePage />} />
      <Route path={PATHS.recap} element={<RecapPage />} />
      <Route path={PATHS.profile} element={<ProfilePage />} />
      <Route path={PATHS.editprofile} element={<EditProfilePage />} />
      <Route path="*" element={<Navigate to={PATHS.habits} replace />} />
    </Routes>
  );
}
