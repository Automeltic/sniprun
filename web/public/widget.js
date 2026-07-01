class SnipRunWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.code = '';
    this.language = 'js';
    this.theme = 'dark';
    this.output = '';
    this.isRunning = false;
  }

  static get observedAttributes() {
    return ['code', 'language', 'theme'];
  }

  connectedCallback() {
    this.code = this.getAttribute('code') || 'console.log("Hello from SnipRun!");';
    this.language = this.getAttribute('language') || 'js';
    this.theme = this.getAttribute('theme') || 'dark';
    this.render();
  }

  attributeChangedCallback() {
    this.code = this.getAttribute('code') || 'console.log("Hello from SnipRun!");';
    this.language = this.getAttribute('language') || 'js';
    this.theme = this.getAttribute('theme') || 'dark';
    if (this.shadowRoot) {
      this.render();
    }
  }

  getStyles() {
    const isDark = this.theme === 'dark';
    const bgColor = isDark ? '#0f0f0f' : '#ffffff';
    const textColor = isDark ? '#e0e0e0' : '#1a1a1a';
    const borderColor = isDark ? '#333' : '#e5e5e5';
    const buttonBg = isDark ? '#6366f1' : '#4f46e5';
    const buttonHover = isDark ? '#4f46e5' : '#4338ca';

    return `
      :host {
        display: block;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        max-width: 100%;
      }
      .container {
        background: ${bgColor};
        border: 1px solid ${borderColor};
        border-radius: 8px;
        overflow: hidden;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.75rem 1rem;
        background: ${isDark ? '#1a1a1a' : '#f5f5f5'};
        border-bottom: 1px solid ${borderColor};
      }
      .logo {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-weight: 600;
        font-size: 0.875rem;
        color: ${textColor};
      }
      .logo svg {
        width: 20px;
        height: 20px;
      }
      .run-btn {
        display: flex;
        align-items: center;
        gap: 0.375rem;
        padding: 0.375rem 0.75rem;
        background: ${buttonBg};
        color: white;
        border: none;
        border-radius: 4px;
        font-size: 0.75rem;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.2s;
      }
      .run-btn:hover:not(:disabled) {
        background: ${buttonHover};
      }
      .run-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .code-container {
        padding: 1rem;
        background: ${isDark ? '#0d0d0d' : '#fafafa'};
        font-family: 'SF Mono', 'Fira Code', monospace;
        font-size: 0.8125rem;
        line-height: 1.6;
        white-space: pre-wrap;
        word-break: break-all;
        max-height: 200px;
        overflow-y: auto;
        color: ${textColor};
      }
      .output-container {
        padding: 1rem;
        background: ${bgColor};
        border-top: 1px solid ${borderColor};
        min-height: 60px;
        max-height: 150px;
        overflow-y: auto;
        font-family: 'SF Mono', 'Fira Code', monospace;
        font-size: 0.8125rem;
        white-space: pre-wrap;
        word-break: break-all;
        color: ${textColor};
      }
      .output-line {
        margin-bottom: 0.25rem;
      }
      .output-stderr {
        color: #ef4444;
      }
      .output-header {
        font-size: 0.75rem;
        font-weight: 600;
        color: ${isDark ? '#888' : '#666'};
        margin-bottom: 0.5rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .spinner {
        width: 12px;
        height: 12px;
        border: 2px solid rgba(255,255,255,0.3);
        border-top-color: white;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
      .status {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 1rem;
        background: ${isDark ? '#1a1a1a' : '#f5f5f5'};
        border-top: 1px solid ${borderColor};
        font-size: 0.75rem;
        color: ${isDark ? '#888' : '#666'};
      }
      .status-badge {
        padding: 0.125rem 0.5rem;
        border-radius: 4px;
        font-weight: 500;
      }
      .status-queued { background: #f59e0b20; color: #f59e0b; }
      .status-running { background: #6366f120; color: #6366f1; }
      .status-completed { background: #10b98120; color: #10b981; }
      .status-failed { background: #ef444420; color: #ef4444; }
    `;
  }

  render() {
    const styles = this.getStyles();
    this.shadowRoot.innerHTML = `
      <style>${styles}</style>
      <div class="container">
        <div class="header">
          <div class="logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            SnipRun
          </div>
          <button class="run-btn" id="runBtn" ${this.isRunning ? 'disabled' : ''}>
            ${this.isRunning ? '<div class="spinner"></div> Running...' : `
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Run
            `}
          </button>
        </div>
        <div class="code-container">${this.escapeHtml(this.code)}</div>
        <div class="output-container" id="output">
          <div class="output-header">Output</div>
          <div id="outputContent"></div>
        </div>
        <div class="status">
          <span class="status-badge status-queued">Ready</span>
          <span id="statusText">Click Run to execute</span>
        </div>
      </div>
    `;

    this.shadowRoot.getElementById('runBtn')?.addEventListener('click', () => this.runCode());
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async runCode() {
    if (this.isRunning) return;

    const runBtn = this.shadowRoot.getElementById('runBtn');
    const outputContent = this.shadowRoot.getElementById('outputContent');
    const statusText = this.shadowRoot.getElementById('statusText');

    if (!runBtn || !outputContent || !statusText) return;

    this.isRunning = true;
    runBtn.disabled = true;
    runBtn.innerHTML = '<div class="spinner"></div> Running...';
    outputContent.innerHTML = '';
    statusText.textContent = 'Executing...';

    try {
      const apiUrl = this.getAttribute('api-url') || 'http://localhost:3000';

      const response = await fetch(`${apiUrl}/v1/runs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: this.language,
          code: this.code,
          dependencies: {}
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create run');
      }

      const { run_id: runId } = await response.json();

      statusText.textContent = 'Waiting for output...';

      await this.streamOutput(runId, outputContent, statusText, runBtn);
    } catch (error) {
      outputContent.innerHTML = `<div class="output-line output-stderr">Error: ${error.message}</div>`;
      statusText.textContent = 'Execution failed';
    } finally {
      this.isRunning = false;
      runBtn.disabled = false;
      runBtn.innerHTML = `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3" />
        </svg>
        Run
      `;
    }
  }

  async streamOutput(runId, outputContent, statusText, runBtn) {
    const apiUrl = this.getAttribute('api-url') || 'http://localhost:3000';
    let completed = false;

    const eventSource = new EventSource(`${apiUrl}/v1/runs/${runId}/stream`);

    eventSource.addEventListener('output', (event) => {
      const data = JSON.parse(event.data);
      const line = document.createElement('div');
      line.className = 'output-line';
      line.textContent = data.content;
      outputContent.appendChild(line);
      outputContent.parentElement.scrollTop = outputContent.parentElement.scrollHeight;
    });

    eventSource.addEventListener('done', (event) => {
      const data = JSON.parse(event.data);
      completed = true;
      eventSource.close();

      const statusBadge = this.shadowRoot.querySelector('.status-badge');
      if (statusBadge) {
        statusBadge.className = `status-badge status-${data.status}`;
        statusBadge.textContent = data.status;
      }
      statusText.textContent = `Exit code: ${data.exit_code}`;
    });

    eventSource.addEventListener('error', () => {
      if (!completed) {
        outputContent.innerHTML += `<div class="output-line output-stderr">Connection lost</div>`;
      }
      eventSource.close();
    });

    await new Promise((resolve) => setTimeout(resolve, 30000));
    if (!completed) {
      eventSource.close();
      statusText.textContent = 'Timeout - no response';
    }
  }
}

if (!customElements.get('sniprun-widget')) {
  customElements.define('sniprun-widget', SnipRunWidget);
}
