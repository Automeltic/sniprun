import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSnippetStore, useRunStore } from '../store';
import CodeEditor from '../components/CodeEditor';
import toast from 'react-hot-toast';
import { Language, Visibility, LANGUAGE_LABELS } from '../types';

export default function SnippetEditorPage() {
  const { id } = useParams<{ id: string }>();
  const { currentSnippet, fetchSnippet, createSnippet, updateSnippet, isLoading } = useSnippetStore();
  const { executeCode, subscribeToStream, clearStreamBuffer, streamBuffer, isRunning } = useRunStore();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<Language>('js');
  const [dependencies, setDependencies] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [hasChanges, setHasChanges] = useState(false);
  const [showOutput, setShowOutput] = useState(false);

  const isEditing = Boolean(id);

  useEffect(() => {
    if (id) {
      fetchSnippet(id);
    }
  }, [id]);

  useEffect(() => {
    if (currentSnippet && isEditing) {
      setTitle(currentSnippet.title);
      setDescription(currentSnippet.description || '');
      setCode(currentSnippet.code);
      setLanguage(currentSnippet.language);
      setDependencies(
        Object.entries(currentSnippet.dependencies || {})
          .map(([k, v]) => `${k}:${v}`)
          .join(', ')
      );
      setVisibility(currentSnippet.visibility);
    }
  }, [currentSnippet, isEditing]);

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error('Please enter a title');
      return;
    }
    if (!code.trim()) {
      toast.error('Please enter some code');
      return;
    }

    const deps: Record<string, string> = {};
    if (dependencies.trim()) {
      dependencies.split(',').forEach((dep) => {
        const [name, version] = dep.trim().split(':');
        if (name) {
          deps[name] = version || 'latest';
        }
      });
    }

    try {
      if (isEditing && id) {
        await updateSnippet(id, {
          title,
          description,
          language,
          code,
          dependencies: deps,
          visibility,
        });
        toast.success('Snippet updated!');
      } else {
        const snippet = await createSnippet({
          title,
          description,
          language,
          code,
          dependencies: deps,
          visibility,
        });
        toast.success('Snippet created!');
        navigate(`/snippets/${snippet.id}`);
      }
      setHasChanges(false);
    } catch {
      toast.error('Failed to save snippet');
    }
  };

  const handleRun = async () => {
    if (!code.trim()) {
      toast.error('Please enter some code');
      return;
    }

    clearStreamBuffer();
    setShowOutput(true);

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

      const runId = await executeCode({ language, code, dependencies: deps, snippet_id: id });
      subscribeToStream(runId);
    } catch {
      toast.error('Failed to execute code');
    }
  };

  const handleCodeChange = (newCode: string) => {
    setCode(newCode);
    setHasChanges(true);
  };

  return (
    <div className="page">
      <div className="container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title" style={{ fontSize: '1.5rem' }}>
              {isEditing ? 'Edit Snippet' : 'New Snippet'}
            </h1>
            {isEditing && currentSnippet && (
              <p className="text-sm text-secondary">
                Version {currentSnippet.updated_at ? new Date(currentSnippet.updated_at).toLocaleDateString() : ''}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/snippets')}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={isLoading}
            >
              {isLoading ? <span className="spinner" /> : 'Save Snippet'}
            </button>
          </div>
        </div>

        <div className="grid" style={{ gridTemplateColumns: '1fr 350px', gap: '2rem' }}>
          <div>
            <div className="card mb-4">
              <div className="form-group">
                <label className="label">Title</label>
                <input
                  type="text"
                  className="input"
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); setHasChanges(true); }}
                  placeholder="My awesome snippet"
                />
              </div>

              <div className="form-group">
                <label className="label">Description (optional)</label>
                <textarea
                  className="input"
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); setHasChanges(true); }}
                  placeholder="What does this snippet do?"
                  rows={2}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className="grid grid-2" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="label">Language</label>
                  <select
                    className="select"
                    value={language}
                    onChange={(e) => { setLanguage(e.target.value as Language); setHasChanges(true); }}
                  >
                    {(Object.keys(LANGUAGE_LABELS) as Language[]).map((lang) => (
                      <option key={lang} value={lang}>
                        {LANGUAGE_LABELS[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="label">Visibility</label>
                  <select
                    className="select"
                    value={visibility}
                    onChange={(e) => { setVisibility(e.target.value as Visibility); setHasChanges(true); }}
                  >
                    <option value="private">Private</option>
                    <option value="public">Public</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="label">Dependencies (optional)</label>
                <input
                  type="text"
                  className="input"
                  value={dependencies}
                  onChange={(e) => { setDependencies(e.target.value); setHasChanges(true); }}
                  placeholder="lodash:^4.17.21, axios:^1.6.0"
                />
                <p className="text-xs text-secondary" style={{ marginTop: '0.25rem' }}>
                  Comma-separated: package:version
                </p>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <label className="label" style={{ margin: 0 }}>Code</label>
                <button
                  className="btn btn-secondary text-sm"
                  onClick={handleRun}
                  disabled={isRunning}
                >
                  {isRunning ? (
                    <>
                      <span className="spinner" style={{ width: '0.875rem', height: '0.875rem' }} />
                      Running...
                    </>
                  ) : (
                    <>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                      Run
                    </>
                  )}
                </button>
              </div>
              <div className="editor-container">
                <CodeEditor
                  value={code}
                  onChange={handleCodeChange}
                  language={language}
                />
              </div>
            </div>
          </div>

          <div>
            {showOutput && (
              <div className="card">
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Output</h2>
                <div className="output-console" style={{ maxHeight: '400px' }}>
                  {streamBuffer ? (
                    streamBuffer.split('\n').map((line, i) => (
                      <div key={i} className="output-line">{line || '\u00A0'}</div>
                    ))
                  ) : (
                    <div className="text-secondary text-sm">Running...</div>
                  )}
                </div>
              </div>
            )}

            {isEditing && currentSnippet && (
              <div className="card mt-4">
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Actions</h2>
                <div className="flex flex-col gap-2">
                  <button
                    className="btn btn-secondary"
                    style={{ width: '100%' }}
                    onClick={() => navigate(`/snippets/${id}/versions`)}
                  >
                    View Version History
                  </button>
                  {currentSnippet.visibility === 'public' && (
                    <button
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/explore`);
                        toast.success('Link copied!');
                      }}
                    >
                      Copy Share Link
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
