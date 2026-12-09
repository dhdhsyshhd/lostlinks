import React from 'react';
import { Navbar } from './components/Navbar';
import { StoreProvider, useLostLinkStore } from './lib/store';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { HandoverPage } from './pages/HandoverPage';
import { HomePage } from './pages/HomePage';
import { MatchesPage } from './pages/MatchesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ReportFoundPage } from './pages/ReportFoundPage';
import { ReportLostPage } from './pages/ReportLostPage';
import { VerificationPage } from './pages/VerificationPage';

const AppContent: React.FC = () => {
  const { currentPage } = useLostLinkStore();

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage />;
      case 'report-lost':
        return <ReportLostPage />;
      case 'report-found':
        return <ReportFoundPage />;
      case 'matches':
        return <MatchesPage />;
      case 'verification':
        return <VerificationPage />;
      case 'admin':
        return <AdminDashboardPage />;
      case 'handover':
        return <HandoverPage />;
      case 'notifications':
        return <NotificationsPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-7">
        {renderPage()}
      </main>
    </div>
  );
};

export function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}

export default App;
