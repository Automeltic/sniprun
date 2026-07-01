import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRunStore, useSnippetStore, useUserStore } from '../store';
import CodeEditor from '../components/CodeEditor';
import toast from 'react-hot-toast';
import { Language, LANGUAGE_LABELS } from '../types';

export default function DashboardPage() {
  const { runs, fetchRuns, executeCode, subscribeToStream, streamBuffer, clearStreamBuffer, isRunning, currentRun } = useRunStore();
  const { snippets, fetchSnippets } = useSnippetStore();
  const { user } = useUserStore();
  const navigate = useNavigate();

  const [code, setCode] = useState('console.log("Hello, World!");');
  const [language, setLanguage] = useState<Language>('js');
  const [dependencies, setDependencies] = useState('');
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'runs' | 'snippets' | 'new'>('new');

  useEffect(() => {
    fetchRuns({ page: 1, limit: 10 });
    fetchSnippets({ page: 1, limit: 5 });
  }, []);

  const handleRun = async () => {
    if (!code.trim()) {
      toast.error('Please enter some code');
      return;
    }

    clearStreamBuffer();

    try {
      const deps: Record<string, string> = {};
      if (dependencies.trim()) {
        dependencies.split(',').forEach((dep) => {
          const [name, version] = dep.trim().split(':');
          if (name) {
            deps[name] = version || 'latest';
          }
        });
      }

      const runId = await executeCode({ language, code, dependencies: deps });
      setSelectedRunId(runId);

      subscribeToStream(runId);
    } catch {
      toast.error('Failed to execute code');
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-description">Welcome back, {user?.email}</p>
        </div>

        <div className="tabs">
          <button
            className={`tab ${activeTab === 'new' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('new')}
          >
            New Run
          </button>
          <button
            className={`tab ${activeTab === 'runs' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('runs')}
          >
            Recent Runs
          </button>
          <button
            className={`tab ${activeTab === 'snippets' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('snippets')}
          >
            Recent Snippets
          </button>
        </div>

        {activeTab === 'new' && (
          <div className="grid grid-2" style={{ gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
            <div>
              <div className="card">
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Code Editor</h2>

                <div className="form-group">
                  <label className="label">Language</label>
                  <div className="language-selector">
                    {(Object.keys(LANGUAGE_LABELS) as Language[]).map((lang) => (
                      <button
                        key={lang}
                        className={`language-btn ${language === lang ? 'language-btn-active' : ''}`}
                        onClick={() => setLanguage(lang)}
                      >
                        {lang.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="label">Dependencies (optional)</label>
                  <input
                    type="text"
                    className="input"
                    value={dependencies}
                    onChange={(e) => setDependencies(e.target.value)}
                    placeholder="lodash:^4.17.21, axios:^1.6.0"
                  />
                  <p className="text-xs text-secondary" style={{ marginTop: '0.25rem' }}>
                    Comma-separated: package:version
                  </p>
                </div>

                <div className="form-group">
                  <label className="label">Code</label>
                  <div className="editor-container">
                    <CodeEditor
                      value={code}
                      onChange={setCode}
                      language={language}
                    />
                  </div>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={handleRun}
                  disabled={isRunning}
                  style={{ width: '100%' }}
                >
                  {isRunning ? (
                    <>
                      <span className="spinner" />
                      Running...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                      Run Code
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Output</h2>
                  {selectedRunId && (
                    <Link to={`/runs/${selectedRunId}`} className="text-sm">
                      View Details →
                    </Link>
                  )}
                </div>

                {currentRun?.metrics && (
                  <div className="metrics-grid mb-4">
                    <div className="metric-card">
                      <div className="metric-value">{currentRun.metrics.wall_time_ms}ms</div>
                      <div className="metric-label">Wall Time</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-value">{currentRun.metrics.cpu_time_ms}ms</div>
                      <div className="metric-label">CPU Time</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-value">{Math.round(currentRun.metrics.memory_peak_kb / 1024)}MB</div>
                      <div className="metric-label">Memory</div>
                    </div>
                  </div>
                )}

                <div className="output-console" style={{ minHeight: '300px' }}>
                  {streamBuffer ? (
                    streamBuffer.split('\n').map((line, i) => (
                      <div key={i} className="output-line">{line || '\u00A0'}</div>
                    ))
                  ) : (
                    <div className="text-secondary text-sm">Output will appear here...</div>
                  )}
                </div>

                {currentRun?.status && (
                  <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className={`badge badge-${currentRun.status}`}>
                      {currentRun.status}
                    </span>
                    {currentRun.exit_code !== null && (
                      <span className="text-sm text-secondary">
                        Exit code: {currentRun.exit_code}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'runs' && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Recent Runs</h2>
              <Link to="/runs" className="btn btn-secondary text-sm">View All</Link>
            </div>

            {runs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📋</div>
                <p>No runs yet. Execute some code!</p>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Language</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.id}>
                      <td>
                        <span className="font-mono text-sm truncate" style={{ maxWidth: '100px', display: 'inline-block' }}>
                          {run.id.slice(0, 8)}...
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${run.language}`}>{run.language.toUpperCase()}</span>
                      </td>
                      <td>
                        <span className={`badge badge-${run.status}`}>{run.status}</span>
                      </td>
                      <td className="text-sm text-secondary">{formatDate(run.created_at)}</td>
                      <td>
                        <Link to={`/runs/${run.id}`} className="btn btn-secondary text-sm">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'snippets' && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Recent Snippets</h2>
              <Link to="/snippets" className="btn btn-secondary text-sm">View All</Link>
            </div>

            {snippets.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📝</div>
                <p>No snippets yet. Save some code!</p>
              </div>
            ) : (
              <div className="grid grid-3">
                {snippets.map((snippet) => (
                  <div
                    key={snippet.id}
                    className="card snippet-card"
                    onClick={() => navigate(`/snippets/${snippet.id}`)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`badge badge-${snippet.language}`}>
                        {snippet.language.toUpperCase()}
                      </span>
                      <span className={`badge badge-${snippet.visibility}`}>
                        {snippet.visibility}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                      {snippet.title}
                    </h3>
                    <p className="text-sm text-secondary truncate">{snippet.description || 'No description'}</p>
                    <p className="text-xs text-secondary" style={{ marginTop: '0.5rem' }}>
                      {formatDate(snippet.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
