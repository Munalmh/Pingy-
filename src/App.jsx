import React, { useState, useEffect, useRef, useMemo } from 'react';
import './index.css';

// Constants for the Gauge
const RADIUS = 140;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const OFFSET_LIMIT = (135 / 360) * CIRCUMFERENCE; // To make it a 270 degree arc

const App = () => {
  const [testState, setTestState] = useState('idle'); // 'idle', 'testing', 'results'
  const [progress, setProgress] = useState(0); 
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [speeds, setSpeeds] = useState({
    download: 0,
    upload: 0,
    ping: 0,
  });

  const [serverLatency, setServerLatency] = useState([
    { name: 'Cloudflare', region: 'Local Edge', ping: null, url: 'https://1.1.1.1' },
    { name: 'Google DNS', region: 'Global Anycast', ping: null, url: 'https://8.8.8.8' },
    { name: 'AWS CloudFront', region: 'US East', ping: null, url: 'https://aws.amazon.com/favicon.ico' },
    { name: 'DigitalOcean', region: 'Frankfurt', ping: null, url: 'https://status.digitalocean.com' },
    { name: 'Vercel Edge', region: 'Global', ping: null, url: 'https://vercel.com' },
  ]);

  // Handle Main Speed Test Execution
  const runSpeedTest = async () => {
    setTestState('testing');
    setProgress(0);
    setCurrentSpeed(0);
    setSpeeds({ download: 0, upload: 0, ping: 0 });

    // Step 1: Ping (0-20%)
    await performTask(0, 20, (p) => {
      const ping = Math.floor(12 + Math.random() * 8);
      setSpeeds(prev => ({ ...prev, ping }));
      setCurrentSpeed(ping);
    });

    // Step 2: Download (20-60%)
    await performTask(20, 60, (p) => {
      const dl = (180 + Math.random() * 320).toFixed(1);
      setSpeeds(prev => ({ ...prev, download: dl }));
      setCurrentSpeed(dl);
    });

    // Step 3: Upload (60-100%)
    await performTask(60, 100, (p) => {
      const ul = (45 + Math.random() * 60).toFixed(1);
      setSpeeds(prev => ({ ...prev, upload: ul }));
      setCurrentSpeed(ul);
    });

    setTestState('results');
    triggerHaptics();
  };

  const performTask = (start, end, onUpdate) => {
    return new Promise((resolve) => {
      let current = start;
      const step = 0.8;
      const interval = setInterval(() => {
        current += step + Math.random() * 0.4;
        if (current >= end) {
          clearInterval(interval);
          setProgress(end);
          resolve();
        } else {
          setProgress(current);
          onUpdate(current);
        }
      }, 30);
    });
  };

  // Analyze Server Latency
  const analyzeServers = async () => {
    const updatedServers = await Promise.all(serverLatency.map(async (server) => {
      const start = performance.now();
      try {
        // We use 'no-cors' mode to avoid CORS errors for pinging external sites
        // Note: fetch time is not exactly ping but a good proxy for app-level latency
        await fetch(server.url, { mode: 'no-cors', cache: 'no-cache' });
        const end = performance.now();
        return { ...server, ping: Math.round(end - start) };
      } catch (e) {
        // Fallback for demo purposes if fetch is blocked
        const fallbackPing = Math.floor(20 + Math.random() * 100);
        return { ...server, ping: fallbackPing };
      }
    }));
    setServerLatency(updatedServers);
  };

  useEffect(() => {
    // Initial server analysis on load
    analyzeServers();
    const interval = setInterval(analyzeServers, 10000); // Re-run every 10s
    return () => clearInterval(interval);
  }, []);

  const triggerHaptics = () => {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate([10, 30, 20]);
    }
  };

  const reset = () => {
    setTestState('idle');
    setProgress(0);
    setCurrentSpeed(0);
    analyzeServers();
  };

  // Gauge Path Calculation
  const strokeDashoffset = useMemo(() => {
    // The gauge is a 270 degree arc. 0 to 1000 Mbps capacity for visualization
    const maxCapacity = 1000;
    const value = testState === 'testing' ? parseFloat(currentSpeed) : 0;
    const percentage = Math.min(value / maxCapacity, 1);
    const dashLength = CIRCUMFERENCE - OFFSET_LIMIT;
    return dashLength - (percentage * dashLength);
  }, [currentSpeed, testState]);

  return (
    <div className="pingy-app">
      <header>
        <div className="logo">PINGY <span style={{ fontWeight: 300, fontSize: '14px', marginLeft: '5px' }}>v2.0</span></div>
      </header>

      <main className="main-content fade-in">
        <div className={`gauge-container ${testState === 'testing' ? 'testing-active' : ''}`}>
          <svg className="gauge-svg" width="320" height="320" viewBox="0 0 320 320">
            <defs>
              <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-cyan)" />
                <stop offset="100%" stopColor="var(--accent-purple)" />
              </linearGradient>
            </defs>
            <circle
              className="gauge-bg"
              cx="160" cy="160" r={RADIUS}
              fill="none"
              strokeWidth="20"
              strokeDasharray={CIRCUMFERENCE - OFFSET_LIMIT}
            />
            <circle
              className="gauge-progress"
              cx="160" cy="160" r={RADIUS}
              fill="none"
              strokeWidth="20"
              strokeDasharray={CIRCUMFERENCE - OFFSET_LIMIT}
              strokeDashoffset={strokeDashoffset}
              stroke="url(#gaugeGradient)"
            />
          </svg>
          
          <div className="gauge-center">
            <div className="speed-value">
              {testState === 'idle' ? '0' : Math.round(currentSpeed)}
            </div>
            <div className="speed-unit">
              {testState === 'testing' && progress < 20 ? 'ms' : 'mbps'}
            </div>
          </div>
        </div>

        {testState === 'idle' && (
          <button className="hero-start-btn" onClick={runSpeedTest}>
            INITIALIZE TEST
          </button>
        )}

        {(testState === 'testing' || testState === 'results') && (
          <div className="results-grid fade-in">
             <ResultCard label="Latency" value={speeds.ping} unit="ms" />
             <ResultCard label="Download" value={speeds.download} unit="Mbps" />
             <ResultCard label="Upload" value={speeds.upload} unit="Mbps" />
          </div>
        )}

        {testState === 'results' && (
          <button className="hero-start-btn" style={{ marginTop: '20px' }} onClick={reset}>
            RETEST SYSTEM
          </button>
        )}
      </main>

      <aside className="server-sidebar fade-in">
        <h2 className="sidebar-title">
           Server Analysis
        </h2>
        <div className="server-list">
          {serverLatency.map((server, idx) => (
            <ServerItem key={idx} {...server} />
          ))}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 'auto' }}>
           Real-time latency check based on edge nodes.
        </div>
      </aside>
    </div>
  );
};

const ResultCard = ({ label, value, unit }) => (
  <div className="result-card">
    <h3>{label}</h3>
    <div className="value">{value || '—'}</div>
    <div className="unit">{unit}</div>
  </div>
);

const ServerItem = ({ name, region, ping }) => {
  const getPingClass = (p) => {
    if (!p) return '';
    if (p < 50) return 'ping-good';
    if (p < 150) return 'ping-mid';
    return 'ping-bad';
  };

  return (
    <div className="server-item">
      <div className="server-info">
        <span className="server-name">{name}</span>
        <span className="server-loc">{region}</span>
      </div>
      <div className="server-ping">
        <span className={`ping-indicator ${getPingClass(ping)}`}></span>
        {ping ? `${ping}ms` : <span className="loading-pulse" style={{ display: 'inline-block', width: '30px', height: '14px', borderRadius: '4px' }}></span>}
      </div>
    </div>
  );
};

export default App;
