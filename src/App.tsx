import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { routerBase } from './lib/url';
import PublicLayout from './components/PublicLayout';
import Home from './pages/Home';
import PrayerSchedule from './pages/PrayerSchedule';
import Finance from './pages/Finance';
import Taalim from './pages/Taalim';
import Khutbah from './pages/Khutbah';
import Announcements from './pages/Announcements';
import TvDisplay from './pages/TvDisplay';
import Admin from './pages/Admin';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter basename={routerBase}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/jadwal-sholat" element={<PrayerSchedule />} />
            <Route path="/keuangan" element={<Finance />} />
            <Route path="/taalim" element={<Taalim />} />
            <Route path="/khutbah" element={<Khutbah />} />
            <Route path="/pengumuman" element={<Announcements />} />
          </Route>
          <Route path="/tv" element={<TvDisplay />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
