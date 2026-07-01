import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRunStore } from '../store';
import CodeEditor from '../components/CodeEditor';
import { LANGUAGE_LABELS } from '../types';

export default function RunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { currentRun, fetchRun, subscribeToStream, streamBuffer, clearStreamBuffer, isStreaming } = useRunStore();
  const navigate = useNavigate();
  const [output, setOutput] = useState('');

  useEffect(() => {
    if (id) {
      fetchRun(id).then(() => {
        const unsubscribe = subscribeToStream(id!);
        return () => {
          unsubscribe();
          clearStreamBuffer();
        };
      });
    }
  }, [id]);

  useEffect(() => {
    setOutput(streamBuffer);
  }, [streamBuffer]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  if (!currentRun) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div className="spinner" style={{ margin: '0 auto' }} />
            <p style={{ marginTop: '1rem' }}>Loading run details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="flex items-center gap-4 mb-6">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="page-title" style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
              Run Details
            </h1>
            <p className="text-sm text-secondary font-mono">{id}</p>
          </div>
        </div>

        <div className="grid grid-2" style={{ gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          <div>
            <div className="card mb-4">
              <div className="flex items-center justify-between mb-4">
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Run Information</h2>
                <span className={`badge badge-${currentRun.status}`}>{currentRun.status}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p className="text-xs text-secondary">Language</p>
                  <p className="font-mono">
                    <span className={`badge badge-${currentRun.language}`} style={{ marginTop: '0.25rem' }}>
                      {LANGUAGE_LABELS[currentRun.language]}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-secondary">Exit Code</p>
                  <p className="font-mono" style={{ color: currentRun.exit_code === 0 ? 'var(--color-success)' : 'var(--color-error)' }}>
                    {currentRun.exit_code ?? 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-secondary">Created</p>
                  <p className="text-sm">{formatDate(currentRun.created_at)}</p>
                </div>
                <div>
                  <p className="text-xs text-secondary">Completed</p>
                  <p className="text-sm">
                    {currentRun.completed_at ? formatDate(currentRun.completed_at) : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {currentRun.metrics && (
              <div className="card mb-4">
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Metrics</h2>
                <div className="metrics-grid">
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
                    <div className="metric-label">Memory Peak</div>
                  </div>
                </div>
              </div>
            )}

            {currentRun.dependencies && Object.keys(currentRun.dependencies).length > 0 && (
              <div className="card">
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Dependencies</h2>
                <div className="flex flex-col gap-2">
                  {Object.entries(currentRun.dependencies).map(([name, version]) => (
                    <div key={name} className="flex items-center justify-between">
                      <span className="font-mono text-sm">{name}</span>
                      <span className="text-secondary text-sm">{version}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="card mb-4">
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Code</h2>
              <div className="editor-container">
                <CodeEditor
                  value={currentRun.code}
                  onChange={() => {}}
                  language={currentRun.language}
                  readOnly
                />
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Output</h2>
                {isStreaming && <span className="spinner" style={{ width: '1rem', height: '1rem' }} />}
              </div>

              <div className="output-console" style={{ maxHeight: '300px' }}>
                {output ? (
                  output.split('\n').map((line, i) => (
                    <div key={i} className="output-line">{line || '\u00A0'}</div>
                  ))
                ) : currentRun.stdout ? (
                  currentRun.stdout.split('\n').map((line, i) => (
                    <div key={i} className="output-line">{line || '\u00A0'}</div>
                  ))
                ) : (
                  <div className="text-secondary text-sm">No output</div>
                )}
              </div>

              {currentRun.stderr && (
                <div className="output-console" style={{ marginTop: '1rem', borderColor: 'var(--color-error)' }}>
                  <div className="output-line output-stderr">STDERR:</div>
                  {currentRun.stderr.split('\n').map((line, i) => (
                    <div key={i} className="output-line output-stderr">{line || '\u00A0'}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
