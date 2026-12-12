import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import ExploreEventsPage from './pages/ExploreEventsPage';
import EventDetailsPage from './pages/EventDetailsPage';
import MyRegistrationsPage from './pages/MyRegistrationsPage';
import OrganiserDashboardPage from './pages/OrganiserDashboardPage';
import EventFormPage from './pages/EventFormPage';
import ManageParticipantsPage from './pages/ManageParticipantsPage';
import CheckInPage from './pages/CheckInPage';
import DirectRegisterPage from './pages/DirectRegisterPage';
import ToastContainer from './components/ToastContainer';

function RootRedirect() {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === 'Organiser' ? '/organiser' : '/events'}
      replace
    />
  );
}

function AppRoutes() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 dark:text-slate-100 relative overflow-x-hidden transition-colors">
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100/70 via-purple-50/40 to-transparent dark:from-indigo-950/50 dark:via-purple-950/20" />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register/:id" element={<DirectRegisterPage />} />

          {/* Participant Routes */}
          <Route
            path="/events"
            element={
              <ProtectedRoute allowedRole="Participant">
                <ExploreEventsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id"
            element={
              <ProtectedRoute allowedRole="Participant">
                <EventDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-registrations"
            element={
              <ProtectedRoute allowedRole="Participant">
                <MyRegistrationsPage />
              </ProtectedRoute>
            }
          />

          {/* Organiser Routes */}
          <Route
            path="/organiser"
            element={
              <ProtectedRoute allowedRole="Organiser">
                <OrganiserDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organiser/events/new"
            element={
              <ProtectedRoute allowedRole="Organiser">
                <EventFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organiser/events/:id/edit"
            element={
              <ProtectedRoute allowedRole="Organiser">
                <EventFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organiser/events/:id/participants"
            element={
              <ProtectedRoute allowedRole="Organiser">
                <ManageParticipantsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organiser/check-in"
            element={
              <ProtectedRoute allowedRole="Organiser">
                <CheckInPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </main>
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
