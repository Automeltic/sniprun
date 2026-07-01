import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div className="page">
      <section style={{
        textAlign: 'center',
        padding: '4rem 0',
        background: 'linear-gradient(180deg, var(--color-bg-secondary) 0%, var(--color-bg) 100%)'
      }}>
        <div className="container">
          <h1 style={{
            fontSize: '3.5rem',
            fontWeight: 800,
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Execute Code Instantly
          </h1>
          <p style={{
            fontSize: '1.25rem',
            color: 'var(--color-text-secondary)',
            maxWidth: '600px',
            margin: '0 auto 2rem',
            lineHeight: 1.8
          }}>
            Transform arbitrary code snippets into instantly executable, sandboxed micro-services.
            Built on Docker with strict resource quotas and network isolation.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link to="/signup" className="btn btn-primary" style={{ padding: '0.875rem 2rem', fontSize: '1rem' }}>
              Get Started Free
            </Link>
            <Link to="/explore" className="btn btn-secondary" style={{ padding: '0.875rem 2rem', fontSize: '1rem' }}>
              Explore Snippets
            </Link>
          </div>
        </div>
      </section>

      <section style={{ padding: '4rem 0' }}>
        <div className="container">
          <h2 style={{ fontSize: '2rem', fontWeight: 700, textAlign: 'center', marginBottom: '3rem' }}>
            Supported Languages
          </h2>
          <div className="grid grid-4">
            {[
              { name: 'JavaScript', badge: 'badge-js', icon: 'JS' },
              { name: 'TypeScript', badge: 'badge-ts', icon: 'TS' },
              { name: 'Python', badge: 'badge-py', icon: 'PY' },
              { name: 'Go', badge: 'badge-go', icon: 'GO' },
            ].map((lang) => (
              <div key={lang.name} className="card" style={{ textAlign: 'center' }}>
                <span className={`badge ${lang.badge}`} style={{ fontSize: '1.5rem', padding: '1rem 1.5rem' }}>
                  {lang.icon}
                </span>
                <p style={{ marginTop: '1rem', fontWeight: 500 }}>{lang.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '4rem 0', background: 'var(--color-bg-secondary)' }}>
        <div className="container">
          <h2 style={{ fontSize: '2rem', fontWeight: 700, textAlign: 'center', marginBottom: '3rem' }}>
            Key Features
          </h2>
          <div className="grid grid-3">
            {[
              {
                title: 'Sandboxed Execution',
                description: 'Run untrusted code safely in isolated Docker containers with strict resource limits.',
                icon: '🔒'
              },
              {
                title: 'Real-time Streaming',
                description: 'Get instant feedback with SSE streaming for stdout, stderr, and execution metrics.',
                icon: '⚡'
              },
              {
                title: 'Dependency Support',
                description: 'Install npm packages, Python libraries, or Go modules before execution.',
                icon: '📦'
              },
              {
                title: 'Version History',
                description: 'Every snippet save creates a new version. Browse and restore previous versions.',
                icon: '📜'
              },
              {
                title: 'Embeddable Widgets',
                description: 'Embed run-code widgets in documentation, blogs, or education platforms.',
                icon: '🎨'
              },
              {
                title: 'API-first Design',
                description: 'Full REST API with JWT auth and API keys for programmatic access.',
                icon: '🔌'
              },
            ].map((feature) => (
              <div key={feature.title} className="card">
                <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>{feature.icon}</div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                  {feature.title}
                </h3>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '4rem 0' }}>
        <div className="container">
          <h2 style={{ fontSize: '2rem', fontWeight: 700, textAlign: 'center', marginBottom: '3rem' }}>
            Quick Example
          </h2>
          <div className="grid grid-2" style={{ gap: '2rem', alignItems: 'center' }}>
            <div>
              <p style={{ marginBottom: '1rem', fontFamily: 'var(--font-mono)', fontSize: '0.875rem' }}>
                POST /v1/runs
              </p>
              <pre className="code-block" style={{ whiteSpace: 'pre-wrap' }}>
{`{
  "language": "js",
  "code": "console.log('Hello, World!');",
  "dependencies": {
    "lodash": "^4.17.21"
  }
}`}
              </pre>
            </div>
            <div>
              <p style={{ marginBottom: '1rem', fontWeight: 500 }}>Response (stream):</p>
              <div className="output-console">
                <div className="output-line">Hello, World!</div>
                <div className="output-line" style={{ color: 'var(--color-success)', marginTop: '0.5rem' }}>
                  ✓ Completed in 45ms
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section style={{
        padding: '4rem 0',
        background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
        textAlign: 'center'
      }}>
        <div className="container">
          <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '1rem', color: 'white' }}>
            Ready to Get Started?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', marginBottom: '2rem' }}>
            Create your free account and start executing code in seconds.
          </p>
          <Link
            to="/signup"
            className="btn"
            style={{
              padding: '0.875rem 2rem',
              fontSize: '1rem',
              background: 'white',
              color: '#6366f1'
            }}
          >
            Create Free Account
          </Link>
        </div>
      </section>
    </div>
  );
}
