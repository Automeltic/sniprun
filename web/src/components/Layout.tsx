import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useUserStore } from '../store';
import { useState, useRef, useEffect } from 'react';

export default function Layout() {
  const { user, isAuthenticated, logout } = useUserStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setDropdownOpen(false);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <nav className="navbar">
        <div className="container navbar-content">
          <Link to="/" className="navbar-brand">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            SnipRun
          </Link>

          <div className="navbar-links">
            <Link
              to="/explore"
              className={`navbar-link ${isActive('/explore') ? 'text-primary' : ''}`}
              style={{ color: isActive('/explore') ? '#6366f1' : undefined }}
            >
              Explore
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className={`navbar-link ${isActive('/dashboard') ? 'text-primary' : ''}`}
                  style={{ color: isActive('/dashboard') ? '#6366f1' : undefined }}
                >
                  Dashboard
                </Link>
                <Link
                  to="/snippets"
                  className={`navbar-link ${isActive('/snippets') ? 'text-primary' : ''}`}
                  style={{ color: isActive('/snippets') ? '#6366f1' : undefined }}
                >
                  Snippets
                </Link>

                <div className="dropdown" ref={dropdownRef}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    style={{ minWidth: '140px', justifyContent: 'space-between' }}
                  >
                    <span>{user?.email}</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>

                  {dropdownOpen && (
                    <div className="dropdown-menu">
                      <Link
                        to="/settings"
                        className="dropdown-item"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Settings
                      </Link>
                      {user?.role === 'admin' && (
                        <Link
                          to="/admin"
                          className="dropdown-item"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Admin
                        </Link>
                      )}
                      <button
                        className="dropdown-item dropdown-item-danger"
                        onClick={handleLogout}
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="navbar-link">
                  Login
                </Link>
                <Link to="/signup" className="btn btn-primary">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <main>
        <Outlet />
      </main>

      <footer style={{ padding: '2rem 0', borderTop: '1px solid var(--color-border)', marginTop: '4rem' }}>
        <div className="container text-center text-sm text-secondary">
          <p>SnipRun - Instantly execute sandboxed code snippets</p>
          <p style={{ marginTop: '0.5rem' }}>Built with Node.js, Docker, and React</p>
        </div>
      </footer>
    </div>
  );
}
