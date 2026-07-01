import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../store';
import api from '../utils/api';
import toast from 'react-hot-toast';

interface AdminStats {
  runs: {
    totalRuns: number;
    runsToday: number;
    runsByLanguage: { language: string; count: string }[];
    averageExecutionTime: number;
  };
  queue: {
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  };
  containers: {
    running: number;
    stopped: number;
  };
}

interface User {
  id: string;
  email: string;
  role: string;
  created_at: string;
}

interface Run {
  id: string;
  language: string;
  status: string;
  user_id: string | null;
  created_at: string;
}

export default function AdminDashboard() {
  const { user } = useUserStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'runs'>('stats');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statsData, usersData, runsData] = await Promise.all([
        api.getAdminStats(),
        api.listAllUsers(),
        api.listAllRuns({ limit: 50 }),
      ]);

      setStats(statsData);
      setUsers(usersData.data || []);
      setRuns(runsData.data || []);
    } catch {
      toast.error('Failed to fetch admin data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try {
      await api.updateUserRole(userId, newRole);
      toast.success('User role updated');
      fetchData();
    } catch {
      toast.error('Failed to update user role');
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  if (isLoading) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div className="spinner" style={{ margin: '0 auto' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="text-sm text-secondary">Welcome, {user?.email}</p>
          </div>
          <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
            ← Back to Dashboard
          </button>
        </div>

        <div className="tabs">
          <button
            className={`tab ${activeTab === 'stats' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            Statistics
          </button>
          <button
            className={`tab ${activeTab === 'users' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Users ({users.length})
          </button>
          <button
            className={`tab ${activeTab === 'runs' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('runs')}
          >
            Recent Runs
          </button>
        </div>

        {activeTab === 'stats' && stats && (
          <div className="grid grid-3">
            <div className="card">
              <h3 style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>
                Total Runs
              </h3>
              <p style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.runs.totalRuns}</p>
              <p className="text-sm text-secondary">{stats.runs.runsToday} today</p>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>
                Queue Status
              </h3>
              <div className="flex gap-4">
                <div>
                  <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-warning)' }}>
                    {stats.queue.waiting}
                  </p>
                  <p className="text-xs text-secondary">waiting</p>
                </div>
                <div>
                  <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                    {stats.queue.active}
                  </p>
                  <p className="text-xs text-secondary">active</p>
                </div>
                <div>
                  <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-success)' }}>
                    {stats.queue.completed}
                  </p>
                  <p className="text-xs text-secondary">completed</p>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>
                Containers
              </h3>
              <div className="flex gap-4">
                <div>
                  <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-success)' }}>
                    {stats.containers.running}
                  </p>
                  <p className="text-xs text-secondary">running</p>
                </div>
                <div>
                  <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                    {stats.containers.stopped}
                  </p>
                  <p className="text-xs text-secondary">stopped</p>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
                Runs by Language
              </h3>
              <div className="flex flex-col gap-2">
                {stats.runs.runsByLanguage.map((item) => (
                  <div key={item.language} className="flex items-center justify-between">
                    <span className={`badge badge-${item.language}`}>{item.language.toUpperCase()}</span>
                    <span className="font-mono">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>
                Avg. Execution Time
              </h3>
              <p style={{ fontSize: '2rem', fontWeight: 700 }}>
                {stats.runs.averageExecutionTime}ms
              </p>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
                Queue Health
              </h3>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Failed (all time)</span>
                  <span style={{ color: 'var(--color-error)' }}>{stats.queue.failed}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Delayed</span>
                  <span style={{ color: 'var(--color-warning)' }}>{stats.queue.delayed}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-completed' : 'badge-queued'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="text-sm text-secondary">{formatDate(u.created_at)}</td>
                    <td>
                      <select
                        className="select"
                        value={u.role}
                        onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'runs' && (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Language</th>
                  <th>Status</th>
                  <th>User</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.id}>
                    <td>
                      <span className="font-mono text-sm truncate" style={{ maxWidth: '80px', display: 'inline-block' }}>
                        {run.id.slice(0, 8)}...
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${run.language}`}>{run.language.toUpperCase()}</span>
                    </td>
                    <td>
                      <span className={`badge badge-${run.status}`}>{run.status}</span>
                    </td>
                    <td className="text-sm text-secondary">
                      {run.user_id ? run.user_id.slice(0, 8) + '...' : 'Anonymous'}
                    </td>
                    <td className="text-sm text-secondary">{formatDate(run.created_at)}</td>
                    <td>
                      <button
                        className="btn btn-secondary text-sm"
                        onClick={() => navigate(`/runs/${run.id}`)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
