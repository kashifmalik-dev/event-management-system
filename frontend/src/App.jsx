import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/common/ProtectedRoute/ProtectedRoute';

import AuthPage from './pages/AuthPage/AuthPage';
import HomePage from './pages/HomePage/HomePage';
import EventDetailsPage from './pages/EventDetailsPage/EventDetailsPage';
import AttendeeDashboard from './pages/attendee/AttendeeDashboard/AttendeeDashboard';
import OrganizerDashboard from './pages/organizer/OrganizerDashboard/OrganizerDashboard';
import OrganizerEventManage from './pages/organizer/OrganizerEventManage/OrganizerEventManage';
import AdminDashboard from './pages/admin/AdminDashboard/AdminDashboard';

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
                <ProtectedRoute allowedRoles={['organizer']}>
                  <OrganizerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizer/events/:id/attendees"
              element={
                <ProtectedRoute allowedRoles={['organizer']}>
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
            <Route
              path="/admin/events/:id/attendees"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <OrganizerEventManage />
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
