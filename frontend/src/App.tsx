
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import Layout from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProfilesPage from './pages/ProfilesPage';
import ProfileFormPage from './pages/ProfileFormPage';
import ProfileDetailPage from './pages/ProfileDetailPage';
import NewApplicationPage from './pages/NewApplicationPage';
import KanbanPage from './pages/KanbanPage';
import MatchingJobsPage from './pages/MatchingJobsPage';
import JobsPage from './pages/JobsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { TagsPage, UsersPage, ApprovalsPage } from './pages/AdminPages';
import ChatPage from './pages/ChatPage';
import { FeatureRequestsPage, TicketsPage } from './pages/TicketPages';
import ActivityLogPage from './pages/ActivityLogPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profiles" element={<ProfilesPage />} />
              <Route path="/profiles/new" element={<ProfileFormPage />} />
              <Route path="/profiles/:id" element={<ProfileDetailPage />} />
              <Route path="/profiles/:id/edit" element={<ProfileFormPage />} />
              <Route path="/applications/new" element={<NewApplicationPage />} />
              <Route path="/kanban" element={<KanbanPage />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/matching-jobs" element={<MatchingJobsPage />} />
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/tags" element={<TagsPage />} />
              <Route path="/admin/users" element={<UsersPage />} />
              <Route path="/admin/approvals" element={<ApprovalsPage />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/feature-requests" element={<FeatureRequestsPage />} />
              <Route path="/tickets" element={<TicketsPage />} />
              <Route path="/activity" element={<ActivityLogPage />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
