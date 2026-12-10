import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ExploreWorksPage } from './pages/ExploreWorksPage.tsx';
import { ProjectDetailPage } from './pages/ProjectDetailPage.tsx';
import { EventsPage } from './pages/EventsPage.tsx';
import { EventDetailPage } from './pages/EventDetailPage.tsx';
import { CreatorsPage } from './pages/CreatorsPage.tsx';
import { CreatorPortfolioPage } from './pages/CreatorPortfolioPage.tsx';
import { SubmitWorkPage } from './pages/SubmitWorkPage.tsx';
import { ClubVaultPage } from './pages/ClubVaultPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <div className="min-h-screen flex flex-col bg-transparent text-[#FFF6F7]">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/works" element={<ExploreWorksPage />} />
                <Route path="/works/:id" element={<ProjectDetailPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/events/:slug" element={<EventDetailPage />} />
                <Route path="/team" element={<CreatorsPage />} />
                <Route path="/team/:id" element={<CreatorPortfolioPage />} />
                <Route path="/submit" element={<SubmitWorkPage />} />
                <Route path="/vault" element={<ClubVaultPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
