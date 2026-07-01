import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { LANGUAGE_LABELS } from '../types';

interface PublicSnippet {
  id: string;
  title: string;
  description: string | null;
  language: string;
  user_email?: string;
  created_at: string;
}

export default function PublicSnippetsPage() {
  const [snippets, setSnippets] = useState<PublicSnippet[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSnippets, setTotalSnippets] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const [languageFilter, setLanguageFilter] = useState<string>('');

  useEffect(() => {
    fetchPublicSnippets(1, '');
  }, []);

  const fetchPublicSnippets = async (p: number, lang: string) => {
    setIsLoading(true);
    try {
      const result = await api.listPublicSnippets({ page: p, limit: 20, language: lang || undefined });
      setSnippets(result.data);
      setPage(result.page);
      setTotalPages(result.totalPages);
      setTotalSnippets(result.total);
    } catch {
      console.error('Failed to fetch public snippets');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    fetchPublicSnippets(newPage, languageFilter);
  };

  const handleLanguageFilter = (lang: string) => {
    setLanguageFilter(lang);
    fetchPublicSnippets(1, lang);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header" style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 className="page-title" style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
            Explore Public Snippets
          </h1>
          <p className="page-description" style={{ maxWidth: '600px', margin: '0 auto' }}>
            Discover and run community-shared code snippets in multiple languages
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 mb-6">
          <button
            className={`language-btn ${languageFilter === '' ? 'language-btn-active' : ''}`}
            onClick={() => handleLanguageFilter('')}
          >
            All
          </button>
          {(['js', 'ts', 'py', 'go'] as const).map((lang) => (
            <button
              key={lang}
              className={`language-btn ${languageFilter === lang ? 'language-btn-active' : ''}`}
              onClick={() => handleLanguageFilter(lang)}
            >
              {LANGUAGE_LABELS[lang]}
            </button>
          ))}
        </div>

        {snippets.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-state-icon">🔍</div>
              <p>No public snippets found</p>
              <p className="text-sm text-secondary" style={{ marginTop: '0.5rem' }}>
                Be the first to share a snippet!
              </p>
            </div>
          </div>
        ) : (
          <>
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
                    <span className="text-xs text-secondary">
                      {formatDate(snippet.created_at)}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                    {snippet.title}
                  </h3>
                  <p className="text-sm text-secondary" style={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    marginBottom: '1rem'
                  }}>
                    {snippet.description || 'No description'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-secondary">
                      by {snippet.user_id ? 'User' : 'Anonymous'}
                    </span>
                    <button className="btn btn-secondary text-sm">
                      View & Run
                    </button>
                  </div>
                </div>
              ))}
            </div>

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
                  Page {page} of {totalPages} ({totalSnippets} snippets)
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
          </>
        )}
      </div>
    </div>
  );
}
