import { Routes, Route, Navigate } from 'react-router-dom';
import { useUserStore } from './store';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import RunDetailPage from './pages/RunDetailPage';
import SnippetEditorPage from './pages/SnippetEditorPage';
import SnippetListPage from './pages/SnippetListPage';
import SnippetVersionPage from './pages/SnippetVersionPage';
import SettingsPage from './pages/SettingsPage';
import PublicSnippetsPage from './pages/PublicSnippetsPage';
import AdminDashboard from './pages/AdminDashboard';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useUserStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useUserStore();

  if (!isAuthenticated || user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useUserStore();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<LandingPage />} />
        <Route
          path="login"
          element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          }
        />
        <Route
          path="signup"
          element={
            <PublicRoute>
              <SignupPage />
            </PublicRoute>
          }
        />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="runs/:id"
          element={
            <ProtectedRoute>
              <RunDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="snippets"
          element={
            <ProtectedRoute>
              <SnippetListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="snippets/new"
          element={
            <ProtectedRoute>
              <SnippetEditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="snippets/:id"
          element={
            <ProtectedRoute>
              <SnippetEditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="snippets/:id/versions"
          element={
            <ProtectedRoute>
              <SnippetVersionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="explore" element={<PublicSnippetsPage />} />
        <Route
          path="admin"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default App;
