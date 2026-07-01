import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSnippetStore } from '../store';
import CodeEditor from '../components/CodeEditor';
import toast from 'react-hot-toast';
import { LANGUAGE_LABELS } from '../types';

export default function SnippetVersionPage() {
  const { id } = useParams<{ id: string }>();
  const { versions, fetchVersions, fetchSnippet, currentSnippet, isLoading } = useSnippetStore();
  const navigate = useNavigate();
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);

  useEffect(() => {
    if (id) {
      fetchSnippet(id);
      fetchVersions(id);
    }
  }, [id]);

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

  const displayCode = selectedVersion
    ? versions.find((v) => v.version_number === selectedVersion)?.code || ''
    : currentSnippet?.code || '';

  const displayDeps = selectedVersion
    ? versions.find((v) => v.version_number === selectedVersion)?.dependencies || {}
    : currentSnippet?.dependencies || {};

  return (
    <div className="page">
      <div className="container">
        <div className="flex items-center gap-4 mb-6">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="page-title" style={{ fontSize: '1.5rem' }}>
              Version History
            </h1>
            <p className="text-sm text-secondary">
              {currentSnippet?.title} - {versions.length} versions
            </p>
          </div>
        </div>

        <div className="grid" style={{ gridTemplateColumns: '250px 1fr', gap: '2rem' }}>
          <div>
            <div className="card">
              <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Versions</h2>
              <div className="flex flex-col gap-2">
                <button
                  className={`dropdown-item ${selectedVersion === null ? 'tab-active' : ''}`}
                  onClick={() => setSelectedVersion(null)}
                  style={{
                    textAlign: 'left',
                    background: selectedVersion === null ? 'var(--color-bg-tertiary)' : 'transparent',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-md)',
                    border: selectedVersion === null ? '1px solid var(--color-primary)' : '1px solid transparent',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Current</span>
                  </div>
                  <div className="text-xs text-secondary" style={{ marginTop: '0.25rem' }}>
                    {currentSnippet?.updated_at ? formatDate(currentSnippet.updated_at) : 'N/A'}
                  </div>
                </button>

                {versions.map((version) => (
                  <button
                    key={version.id}
                    className={`dropdown-item ${selectedVersion === version.version_number ? 'tab-active' : ''}`}
                    onClick={() => setSelectedVersion(version.version_number)}
                    style={{
                      textAlign: 'left',
                      background: selectedVersion === version.version_number ? 'var(--color-bg-tertiary)' : 'transparent',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: selectedVersion === version.version_number ? '1px solid var(--color-primary)' : '1px solid transparent',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">v{version.version_number}</span>
                    </div>
                    <div className="text-xs text-secondary" style={{ marginTop: '0.25rem' }}>
                      {formatDate(version.created_at)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="card mb-4">
              <div className="flex items-center justify-between mb-4">
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>
                  {selectedVersion ? `Version ${selectedVersion}` : 'Current Version'}
                </h2>
                {selectedVersion && (
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      const versionCode = versions.find((v) => v.version_number === selectedVersion)?.code;
                      if (versionCode && id) {
                        navigator.clipboard.writeText(versionCode);
                        toast.success('Code copied to clipboard');
                      }
                    }}
                  >
                    Copy Code
                  </button>
                )}
              </div>

              {Object.keys(displayDeps).length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium mb-2">Dependencies:</p>
                  <div className="flex flex-col gap-1">
                    {Object.entries(displayDeps).map(([name, version]) => (
                      <div key={name} className="flex items-center gap-2 text-sm">
                        <span className="font-mono">{name}</span>
                        <span className="text-secondary">{version}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="editor-container">
                <CodeEditor
                  value={displayCode}
                  onChange={() => {}}
                  language={currentSnippet?.language || 'js'}
                  readOnly
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
