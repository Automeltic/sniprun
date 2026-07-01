import { useState, useEffect } from 'react';
import { useUserStore } from '../store';
import api from '../utils/api';
import toast from 'react-hot-toast';

interface ApiKey {
  id: string;
  name: string | null;
  last_used_at: string | null;
  created_at: string;
}

export default function SettingsPage() {
  const { user } = useUserStore();
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKey, setNewKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchApiKeys();
  }, []);

  const fetchApiKeys = async () => {
    try {
      const data = await api.listApiKeys();
      setApiKeys(data);
    } catch {
      console.error('Failed to fetch API keys');
    }
  };

  const handleCreateApiKey = async () => {
    setIsLoading(true);
    try {
      const data = await api.createApiKey(newKeyName || undefined);
      setNewKey(data.api_key);
      setNewKeyName('');
      toast.success('API key created!');
      fetchApiKeys();
    } catch {
      toast.error('Failed to create API key');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteApiKey = async (id: string) => {
    try {
      await api.deleteApiKey(id);
      toast.success('API key deleted');
      fetchApiKeys();
    } catch {
      toast.error('Failed to delete API key');
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: '800px' }}>
        <h1 className="page-title mb-6">Settings</h1>

        <div className="card mb-4">
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Profile</h2>
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div>
              <p className="text-xs text-secondary">Email</p>
              <p className="font-medium">{user?.email}</p>
            </div>
            <div>
              <p className="text-xs text-secondary">Role</p>
              <p className="font-medium" style={{ textTransform: 'capitalize' }}>{user?.role}</p>
            </div>
            <div>
              <p className="text-xs text-secondary">Member Since</p>
              <p className="font-medium">{user?.created_at ? formatDate(user.created_at) : 'N/A'}</p>
            </div>
          </div>
        </div>

        <div className="card mb-4">
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>API Keys</h2>

          {newKey && (
            <div className="alert alert-success mb-4">
              <p style={{ marginBottom: '0.5rem' }}>Save this API key securely. You won't see it again:</p>
              <div className="code-block" style={{ wordBreak: 'break-all', background: 'var(--color-bg)' }}>
                {newKey}
              </div>
              <button
                className="btn btn-secondary text-sm"
                style={{ marginTop: '0.5rem' }}
                onClick={() => {
                  navigator.clipboard.writeText(newKey);
                  toast.success('Copied to clipboard');
                }}
              >
                Copy
              </button>
            </div>
          )}

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              className="input"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key name (optional)"
              style={{ flex: 1 }}
            />
            <button
              className="btn btn-primary"
              onClick={handleCreateApiKey}
              disabled={isLoading}
            >
              {isLoading ? <span className="spinner" /> : 'Create Key'}
            </button>
          </div>

          {apiKeys.length === 0 ? (
            <p className="text-secondary text-sm">No API keys yet</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Created</th>
                  <th>Last Used</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {apiKeys.map((key) => (
                  <tr key={key.id}>
                    <td className="font-mono text-sm">{key.name || 'Unnamed'}</td>
                    <td className="text-sm text-secondary">{formatDate(key.created_at)}</td>
                    <td className="text-sm text-secondary">
                      {key.last_used_at ? formatDate(key.last_used_at) : 'Never'}
                    </td>
                    <td>
                      <button
                        className="btn btn-danger text-sm"
                        onClick={() => handleDeleteApiKey(key.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Quick Reference</h2>
          <p className="text-sm text-secondary mb-4">
            Use your API key to authenticate requests:
          </p>
          <div className="code-block mb-2">
{`curl -X POST https://api.sniprun.io/v1/runs \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: your-api-key" \\
  -d '{"language": "js", "code": "console.log(42)"}'`}
          </div>
          <p className="text-sm text-secondary">
            Or use Bearer token authentication after logging in:
          </p>
          <div className="code-block">
{`curl -X POST https://api.sniprun.io/v1/runs \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer your-jwt-token" \\
  -d '{"language": "js", "code": "console.log(42)"}'`}
          </div>
        </div>
      </div>
    </div>
  );
}
