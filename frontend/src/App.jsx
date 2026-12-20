import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/common/ProtectedRoute';

import AuthPage from './pages/AuthPage';
import HomePage from './pages/HomePage';
import EventDetailsPage from './pages/EventDetailsPage';
import AttendeeDashboard from './pages/attendee/AttendeeDashboard';
import OrganizerDashboard from './pages/organizer/OrganizerDashboard';
import OrganizerEventManage from './pages/organizer/OrganizerEventManage';
import AdminDashboard from './pages/admin/AdminDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/auth" element={<AuthPage defaultMode="login" />} />
            <Route path="/login" element={<AuthPage defaultMode="login" />} />
            <Route path="/register" element={<AuthPage defaultMode="register" />} />

            {/* Attendee Portal */}
            <Route
              path="/attendee"
              element={
                <ProtectedRoute allowedRoles={['attendee']}>
                  <AttendeeDashboard />
                </ProtectedRoute>
              }
            />

            {/* Organizer Portal */}
            <Route
              path="/organizer"
              element={
                <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                  <OrganizerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizer/events/:id/attendees"
              element={
                <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                  <OrganizerEventManage />
                </ProtectedRoute>
              }
            />

            {/* Admin Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
