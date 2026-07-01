import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSnippetStore } from '../store';
import toast from 'react-hot-toast';
import { LANGUAGE_LABELS } from '../types';

export default function SnippetListPage() {
  const { snippets, fetchSnippets, deleteSnippet, totalPages, totalSnippets, page, isLoading } = useSnippetStore();
  const navigate = useNavigate();
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    fetchSnippets({ page: 1, limit: 20 });
  }, []);

  const handlePageChange = (newPage: number) => {
    fetchSnippets({ page: newPage, limit: 20 });
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSnippet(id);
      toast.success('Snippet deleted');
      setDeleteConfirm(null);
    } catch {
      toast.error('Failed to delete snippet');
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  return (
    <div className="page">
      <div className="container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">My Snippets</h1>
            <p className="text-sm text-secondary">{totalSnippets} snippets total</p>
          </div>
          <Link to="/snippets/new" className="btn btn-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Snippet
          </Link>
        </div>

        {snippets.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <p>No snippets yet</p>
              <Link to="/snippets/new" className="btn btn-primary" style={{ marginTop: '1rem' }}>
                Create Your First Snippet
              </Link>
            </div>
          </div>
        ) : (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Language</th>
                  <th>Visibility</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {snippets.map((snippet) => (
                  <tr key={snippet.id}>
                    <td>
                      <div>
                        <p className="font-medium">{snippet.title}</p>
                        <p className="text-xs text-secondary truncate" style={{ maxWidth: '200px' }}>
                          {snippet.description || 'No description'}
                        </p>
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-${snippet.language}`}>
                        {LANGUAGE_LABELS[snippet.language]}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${snippet.visibility}`}>
                        {snippet.visibility}
                      </span>
                    </td>
                    <td className="text-sm text-secondary">{formatDate(snippet.created_at)}</td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          className="btn btn-secondary text-sm"
                          onClick={() => navigate(`/snippets/${snippet.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-secondary text-sm"
                          onClick={() => navigate(`/snippets/${snippet.id}/versions`)}
                        >
                          History
                        </button>
                        {deleteConfirm === snippet.id ? (
                          <div className="flex gap-1">
                            <button
                              className="btn btn-danger text-sm"
                              onClick={() => handleDelete(snippet.id)}
                            >
                              Confirm
                            </button>
                            <button
                              className="btn btn-secondary text-sm"
                              onClick={() => setDeleteConfirm(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn btn-secondary text-sm"
                            onClick={() => setDeleteConfirm(snippet.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => handlePageChange(page - 1)}
                >
                  Previous
                </button>
                <span className="pagination-info">
                  Page {page} of {totalPages}
                </span>
                <button
                  className="pagination-btn"
                  disabled={page === totalPages}
                  onClick={() => handlePageChange(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
