import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [me, setMe] = useState(null);
  const [message, setMessage] = useState('');
  const [classNo, setClassNo] = useState('8');
  const [subject, setSubject] = useState('Science');
  const [pdfs, setPdfs] = useState([]);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);

  const headers = () => ({ Authorization: `Bearer ${token}` });

  async function request(path, options = {}) {
    const r = await fetch(API + path, {
      ...options,
      headers: { ...headers(), ...(options.headers || {}) },
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  async function submitAuth(e) {
    e.preventDefault();
    setMessage('');
    try {
      const payload =
        mode === 'register' ? { name, mobile, password } : { mobile, password };
      const data = await request(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setMessage('Login successful');
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function load() {
    try {
      const u = await request('/api/me');
      setMe(u);
    } catch {
      setToken('');
      localStorage.removeItem('token');
    }
  }

  useEffect(() => {
    if (token) load();
  }, [token]);

  async function loadPdfs() {
    try {
      setPdfs(await request(`/api/pdfs?classNo=${classNo}&subject=${subject}`));
    } catch (e) {
      setMessage(e.message);
      setPdfs([]);
    }
  }

  // Naya: plan 'premium' (354) ya 'basic' (149) leta hai
  async function subscribe(plan = 'premium') {
    try {
      const amount = plan === 'basic' ? 149 : 354;
      const d = await request('/api/payments/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => {
        const checkout = new window.Razorpay({
          key: d.keyId,
          subscription_id: d.subscriptionId,
          name: 'StudyPDFClub',
          description: `₹${amount} monthly subscription`,
          handler: () =>
            setMessage(
              'Payment submitted. Subscription activates after verified Razorpay webhook.'
            ),
          theme: { color: '#2457d6' },
        });
        checkout.open();
      };
      document.body.appendChild(script);
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function upload(e) {
    e.preventDefault();
    if (!file) return setMessage('Select a PDF first');
    const fd = new FormData();
    fd.append('title', title);
    fd.append('classNo', classNo);
    fd.append('subject', subject);
    fd.append('pdf', file);
    try {
      await request('/api/admin/pdfs', { method: 'POST', body: fd });
      setMessage('PDF uploaded');
      setTitle('');
      setFile(null);
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function downloadPdf(e, p) {
    e.preventDefault();
    try {
      const r = await fetch(`${API}/api/pdfs/${p.id}/download`, {
        headers: headers(),
      });
      if (!r.ok) throw new Error('Download failed');
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${p.title}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (!token)
    return (
      <main className="auth">
        <section className="panel">
          <h1>
            Study<span>PDF</span>Club
          </h1>
          <p>Learn smarter. Prepare better.</p>
          <form onSubmit={submitAuth}>
            {mode === 'register' && (
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                maxLength="50"
              />
            )}
            <input
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10-digit mobile number"
              maxLength="10"
            />
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (minimum 8 characters)"
            />
            <button>{mode === 'login' ? 'Login' : 'Create account'}</button>
          </form>
          <button
            className="link"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          >
            {mode === 'login'
              ? 'New student? Create account'
              : 'Already registered? Login'}
          </button>
          {message && <p className="msg">{message}</p>}
        </section>
      </main>
    );

  return (
    <main>
      <header>
        <h1>
          Study<span>PDF</span>Club
        </h1>
        <div>
          {me?.name ? `नमस्ते, ${me.name}` : me?.mobile}{' '}
          <button
            className="small"
            onClick={() => {
              localStorage.removeItem('token');
              setToken('');
              setMe(null);
            }}
          >
            Logout
          </button>
        </div>
      </header>

      {message && <p className="msg">{message}</p>}

      <section className="panel">
        <h2>Student Library</h2>
        <div className="filters">
          <select value={classNo} onChange={(e) => setClassNo(e.target.value)}>
            <option value="8">Class 8</option>
            <option value="9">Class 9</option>
            <option value="10">Class 10</option>
          </select>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option>Science</option>
            <option>Mathematics</option>
          </select>
          <button onClick={loadPdfs}>Show PDFs</button>
        </div>

        {/* Naya: do subscribe button */}
        <button onClick={() => subscribe('basic')}>SPC Basic — ₹149 / month</button>
        <button onClick={() => subscribe('premium')}>Subscribe — ₹354 / month</button>

        <div className="pdfs">
          {pdfs.map((p) => (
            <article key={p.id}>
              <b>{p.title}</b>
              <p>
                Class {p.classNo} · {p.subject}
              </p>
              <a
                href={`${API}/api/pdfs/${p.id}/download`}
                onClick={(e) => downloadPdf(e, p)}
              >
                Download
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Admin: Upload PDF</h2>
        <form onSubmit={upload}>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="PDF title"
          />
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
          <button>Upload</button>
        </form>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
