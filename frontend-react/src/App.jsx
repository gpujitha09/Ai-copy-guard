import { useState, useEffect } from 'react';
import { Shield, UploadCloud, Play, FileText, Printer, Loader2 } from 'lucide-react';
import './index.css';

const API = "http://localhost:8000";

const COLORS = { safe: '#10b981', warning: '#fbbf24', danger: '#f97316', critical: '#ef4444' };
const DESCS = {
  safe: 'Human written. Text shows natural variance and low predictability.',
  warning: 'Some uniform patterns detected. May contain mild paraphrasing.',
  danger: 'High predictability structure. Suspicious of AI generation or copying.',
  critical: 'Strong evidence of AI generation or exact copy-pasting.'
};

function App() {
  const [tab, setTab] = useState('text');
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState({ msg: '', show: false });

  useEffect(() => {
    loadHistory();
  }, []);

  const showToast = (msg) => {
    setToast({ msg, show: true });
    setTimeout(() => setToast({ msg: '', show: false }), 3000);
  };

  const loadHistory = async () => {
    try {
      const res = await fetch(`${API}/history`);
      const data = await res.json();
      if (data.history) {
        setHistory([...data.history].reverse());
      }
    } catch(e) {
      console.warn("Unable to fetch history");
    }
  };

  const clearHistory = async () => {
    try {
      await fetch(`${API}/clear`, { method: 'DELETE' });
      setHistory([]);
      showToast('✓ Session Logs Cleared');
    } catch(e) {}
  };

  const clearAll = () => {
    setText('');
    setFile(null);
    setResult(null);
  };

  const analyze = async () => {
    let data, endpoint;

    if (tab === 'text') {
      if (!text.trim()) { showToast('⚠️ Please enter text to analyze'); return; }
      endpoint = `${API}/detect`;
      data = { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ text: text.trim(), label: "Text Input" }) };
    } else {
      if (!file) { showToast('⚠️ Please select a file first'); return; }
      endpoint = `${API}/detect-files`;
      const fd = new FormData();
      fd.append('file', file);
      data = { method: 'POST', body: fd };
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(endpoint, data);
      const resJson = await res.json();
      
      setLoading(false);
      if (resJson.error) { showToast('❌ ' + resJson.error); return; }
      
      setResult(resJson);
      loadHistory();
      
      setTimeout(() => {
        document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);

    } catch (e) {
      setLoading(false);
      showToast('❌ Backend offline. Please start FastAPI on port 8000.');
    }
  };

  return (
    <>
      <div className="glow-orb orb-top"></div>
      <div className="glow-orb orb-bottom"></div>

      <main className="container" style={{ marginTop: '40px' }}>
        <div className="hero">
          <div className="logo" style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
            <div className="logo-icon" style={{ width: 64, height: 64, borderRadius: 16 }}><Shield size={36} color="white" /></div>
            <div className="logo-text" style={{ fontSize: 56 }}>Copy<span>Guard</span></div>
          </div>
          <p>Analyze academic papers, code files, or documents using our advanced NLP detection engine. Seamless, fast, and highly accurate.</p>
        </div>

        <div className="dashboard-grid">
          <div className="main-content">
            <div className="glass-panel">
              
              <div className="tabs-wrapper">
                <button className={`tab-btn ${tab === 'text' ? 'active' : ''}`} onClick={() => setTab('text')}>Text Input</button>
                <button className={`tab-btn ${tab === 'file' ? 'active' : ''}`} onClick={() => setTab('file')}>File Upload</button>
              </div>

              {tab === 'text' ? (
                <div className="tab-panel active">
                  <div className="input-header">
                    <span className="input-label">Document Content</span>
                    <span className="char-count">{text.length} chars</span>
                  </div>
                  <textarea 
                    value={text} 
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Paste the content you want to analyze here..."
                  />
                </div>
              ) : (
                <div className="tab-panel active">
                  <div className="input-header">
                    <span className="input-label">Supported Extensions: .txt, .py, .js, .cpp, .md</span>
                  </div>
                  <div className={`file-drop ${file ? 'has-file' : ''}`}>
                    <input 
                      type="file" 
                      accept=".txt,.py,.js,.java,.cpp,.c,.md,.html,.css" 
                      onChange={(e) => setFile(e.target.files[0])}
                    />
                    <UploadCloud />
                    <h3>Drag & drop a file here</h3>
                    <p>or click to browse from your computer</p>
                    {file && <div className="file-name">✓ {file.name}</div>}
                  </div>
                </div>
              )}

              <div className="actions-bar">
                <button className="btn-clear" onClick={clearAll}>Clear Fields</button>
                <button className="btn-analyze" onClick={analyze} disabled={loading}>
                  {loading ? <Loader2 className="animate-spin" size={20}/> : <Play size={20}/>}
                  {loading ? 'Processing...' : 'Run AI Analysis'}
                </button>
              </div>
            </div>

            {loading && (
              <div className="loading-overlay show">
                <div className="spinner"></div>
                <h3 style={{fontFamily: 'Outfit'}}>Running NLP Algorithms...</h3>
                <p style={{color: 'var(--muted)', fontSize: 14, marginTop: 8}}>Comparing text semantics and structure</p>
              </div>
            )}

            {result && (
              <div id="results-section" className="results-anim">
                <div className="report-actions">
                  <button className="btn-export" onClick={() => window.print()}>
                    <Printer size={16} /> Export PDF Report
                  </button>
                </div>

                <div className={`result-hero ${result.level}`}>
                  <div className="score-circle">
                    <svg viewBox="0 0 140 140">
                      <circle className="score-track" cx="70" cy="70" r="60"/>
                      <circle 
                        className="score-fill" 
                        cx="70" cy="70" r="60"
                        style={{ stroke: COLORS[result.level], strokeDashoffset: 377 - (result.score / 100) * 377 }}
                      />
                    </svg>
                    <div className="score-content">
                      <span className="score-num">{result.score}</span>
                      <span className="score-mark">% AI</span>
                    </div>
                  </div>
                  <div className="verdict-info">
                    <div className="verdict-label">AI Analysis Verdict</div>
                    <div className="verdict-text">{result.verdict}</div>
                    <div className="verdict-desc">{DESCS[result.level]}</div>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-box">
                    <div className="stat-title">🤖 Predicted AI Prob</div>
                    <div className="stat-value">{result.ai_prob}%</div>
                    <div className="progress-bar-bg"><div className="progress-bar-fill" style={{width: `${result.ai_prob}%`}}></div></div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-title">📈 Text Burstiness</div>
                    <div className="stat-value">{result.burstiness}%</div>
                    <div className="progress-bar-bg"><div className="progress-bar-fill" style={{width: `${result.burstiness}%`}}></div></div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-title">📖 Structural Rigidness</div>
                    <div className="stat-value">{result.readability}%</div>
                    <div className="progress-bar-bg"><div className="progress-bar-fill" style={{width: `${result.readability}%`}}></div></div>
                  </div>
                </div>

                <div className="heatmap-section">
                  <div className="heatmap-header">
                    <div className="heatmap-title">📊 Sentence Probability Heatmap</div>
                    <div className="heatmap-legend">
                      <div className="legend-item"><div className="legend-box cb-human"></div> Human Written</div>
                      <div className="legend-item"><div className="legend-box cb-mix"></div> Unsure</div>
                      <div className="legend-item"><div className="legend-box cb-ai"></div> Highly Robotic</div>
                    </div>
                  </div>
                  <div className="heatmap-container">
                    {result.heatmap && result.heatmap.length > 0 ? (
                      result.heatmap.map((item, idx) => {
                        let colorClass = ''; let borderClass = '';
                        if (item.score <= 35) { colorClass = `rgba(16, 185, 129, 0.3)`; } 
                        else if (item.score <= 65) { colorClass = `rgba(245, 158, 11, 0.4)`; } 
                        else { colorClass = `rgba(239, 68, 68, ${(item.score / 100) * 0.6})`; borderClass = item.score > 85 ? 'border-bottom: 2px solid rgba(239,68,68,0.8)' : ''; }
                        
                        return (
                          <span 
                            key={idx} 
                            className="hm-sent" 
                            style={{ backgroundColor: colorClass, borderBottom: borderClass ? '2px solid rgba(239,68,68,0.8)' : 'none' }} 
                            title={`AI Risk: ${item.score}%`}
                          >
                            {item.text}
                          </span>
                        );
                      })
                    ) : (
                      <span style={{color: 'var(--muted)'}}>Text not long enough to generate mapping.</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="glass-panel history-panel">
            <div className="history-header">
              <h3>Session Logs</h3>
              <button className="btn-clear-hist" onClick={clearHistory}>Clear All</button>
            </div>
            <div className="history-list">
              {history.length > 0 ? (
                history.map((item, i) => (
                  <div key={i} className="history-item">
                    <div className="h-score" style={{color: COLORS[item.level]}}>{item.score}%</div>
                    <div className="h-info">
                      <div className="h-title">{item.label}</div>
                      <div className="h-time">{item.timestamp}</div>
                    </div>
                    <div className={`h-badge badge-${item.level}`}>{item.verdict}</div>
                  </div>
                ))
              ) : (
                <div className="empty-history">No documents analyzed yet.</div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer>
        <div className="container">&copy; 2026 CopyGuard AI — React Enterprise</div>
      </footer>

      <div className={`toast ${toast.show ? 'show' : ''}`}>{toast.msg}</div>
    </>
  );
}

export default App;
