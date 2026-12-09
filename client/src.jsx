import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const CLASSES = ['8', '9', '10'];
const PLANS = {
  basic: { amount: 149, label: 'SPC Basic' },
  premium: { amount: 354, label: 'Premium' },
};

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
  // नया: सब्सक्रिप्शन के समय क्लास चुनने का बॉक्स
  const [planPicker, setPlanPicker] = useState(null); // 'basic' | 'premium' | null
  const [subClass, setSubClass] = useState('8');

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

  // नया: टैब या विषय बदलते ही PDF अपने आप लोड होंगी
  useEffect(() => {
    if (token) loadPdfs();
  }, [token, classNo, subject]);

  async function loadPdfs() {
    try {
      setPdfs(await request(`/api/pdfs?classNo=${classNo}&subject=${subject}`));
    } catch (e) {
      setMessage(e.message);
      setPdfs([]);
    }
  }

  // नया: बैकएंड subscribedClasses दे तो उसे इस्तेमाल करो
  function isUnlocked(c) {
    if (!me || !Array.isArray(me.subscribedClasses)) return true;
    return me.subscribedClasses.map(String).includes(String(c));
  }

  async function subscribe(plan, chosenClass) {
    try {
      const amount = PLANS[plan].amount;
      const d = await request('/api/payments/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, classNo: chosenClass }),
      });
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => {
        const checkout = new window.Razorpay({
          key: d.keyId,
          subscription_id: d.subscriptionId,
          name: 'StudyPDFClub',
          description: `Class ${chosenClass} — ₹${amount} monthly subscription`,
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

        {/* नया: क्लास के टैब */}
        <div className="tabs" style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          {CLASSES.map((c) => (
            <button
              key={c}
              className={c === classNo ? 'tab active' : 'tab'}
              style={{
                fontWeight: c === classNo ? 'bold' : 'normal',
                opacity: c === classNo ? 1 : 0.7,
              }}
              onClick={() => setClassNo(c)}
            >
              Class {c} {isUnlocked(c) ? '' : '🔒'}
            </button>
          ))}
        </div>

        <div className="filters">
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option>Science</option>
            <option>Mathematics</option>
          </select>
        </div>

        {/* नया: सब्सक्रिप्शन बटन — पहले क्लास पूछेंगे */}
        <button
          onClick={() => {
            setSubClass(classNo);
            setPlanPicker('basic');
          }}
        >
          SPC Basic — ₹149 / month
        </button>
        <button
          onClick={() => {
            setSubClass(classNo);
            setPlanPicker('premium');
          }}
        >
          Subscribe — ₹354 / month
        </button>

        {planPicker && (
          <div
            className="panel"
            style={{ border: '1px solid #ccc', padding: 12, marginTop: 12 }}
          >
            <h3>किस क्लास का सब्सक्रिप्शन लेना है?</h3>
            <p>
              {PLANS[planPicker].label} — ₹{PLANS[planPicker].amount} / month
            </p>
            <select value={subClass} onChange={(e) => setSubClass(e.target.value)}>
              {CLASSES.map((c) => (
                <option key={c} value={c}>
                  Class {c}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                const p = planPicker;
                setPlanPicker(null);
                subscribe(p, subClass);
              }}
            >
              आगे बढ़ें
            </button>
            <button className="small" onClick={() => setPlanPicker(null)}>
              Cancel
            </button>
          </div>
        )}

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

      {me?.role === 'ADMIN' && (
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
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
