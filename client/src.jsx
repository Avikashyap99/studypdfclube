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
  const [planPicker, setPlanPicker] = useState(null);
  const [subClass, setSubClass] = useState('8');

  // नए states: नेविगेशन और प्रोफ़ाइल
  const [tab, setTab] = useState('study');
  const [menuOpen, setMenuOpen] = useState(false);
  const [page, setPage] = useState('main');
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    mobile: '',
    city: '',
    state: '',
    classNo: '',
  });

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
      setProfile({
        name: u.name || '',
        email: u.email || '',
        mobile: u.mobile || '',
        city: u.city || '',
        state: u.state || '',
        classNo: u.classNo ? String(u.classNo) : '',
      });
    } catch {
      setToken('');
      localStorage.removeItem('token');
    }
  }

  useEffect(() => {
    if (token) load();
  }, [token]);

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

  // प्रोफ़ाइल सेव (सर्वर में /api/me का PUT रूट जोड़ना होगा)
  async function saveProfile(e) {
    e.preventDefault();
    try {
      await request('/api/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      setMessage('Profile saved');
      load();
      setPage('main');
    } catch (err) {
      setMessage(err.message);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    setToken('');
    setMe(null);
    setMenuOpen(false);
  }

  function goMenu(target) {
    setMenuOpen(false);
    if (target === 'purchase') {
      setTab('batches');
      setPage('main');
    } else if (target === 'library') {
      setTab('library');
      setPage('main');
    } else {
      setPage(target);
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
            <button className={mode === 'login' ? 'btn-login' : 'btn-create'}>
              {mode === 'login' ? 'Login' : 'Create account'}
            </button>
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

  const pdfList = (
    <div className="pdfs">
      {pdfs.map((p) => (
        <article key={p.id}>
          <b>{p.title}</b>
          <p>
            Class {p.classNo} · {p.subject}
          </p>
          <a
            className="btn-download"
            href={`${API}/api/pdfs/${p.id}/download`}
            onClick={(e) => downloadPdf(e, p)}
          >
            Download
          </a>
        </article>
      ))}
    </div>
  );

  const classTabs = (
    <div className="tabs">
      {CLASSES.map((c) => (
        <button
          key={c}
          className={'tab tab-' + c + (c === classNo ? ' active' : '')}
          onClick={() => setClassNo(c)}
        >
          Class {c} {isUnlocked(c) ? '' : '🔒'}
        </button>
      ))}
    </div>
  );

  return (
    <div className="app">
      <header className="topbar">
        <button className="hamburger" onClick={() => setMenuOpen(true)}>
          ☰
        </button>
        <h1>
          Study<span>PDF</span>Club
        </h1>
        <span className="hello">{me?.name ? `नमस्ते, ${me.name}` : ''}</span>
      </header>

      {menuOpen && (
        <div className="overlay" onClick={() => setMenuOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-profile" onClick={() => goMenu('profile')}>
              <div className="avatar">
                {(me?.name || me?.mobile || 'S').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <b>{me?.name || 'Student'}</b>
                <small>प्रोफ़ाइल देखें / एडिट करें</small>
              </div>
            </div>
            <button onClick={() => goMenu('purchase')}>🛒 Purchase</button>
            <button onClick={() => goMenu('tests')}>📝 Test Series</button>
            <button onClick={() => goMenu('library')}>📚 Library</button>
            <button onClick={() => goMenu('downloads')}>⬇️ My Downloads</button>
            <hr />
            <button onClick={() => goMenu('support')}>💬 Support</button>
            <button onClick={() => goMenu('about')}>ℹ️ About</button>
            <button onClick={() => goMenu('refer')}>🎁 Refer & Earn</button>
            <hr />
            <button className="btn-logout" onClick={logout}>
              Logout
            </button>
          </aside>
        </div>
      )}

      <main className="content">
        {message && <p className="msg">{message}</p>}

        {page === 'profile' && (
          <section className="panel">
            <h2>मेरी प्रोफ़ाइल</h2>
            <form onSubmit={saveProfile}>
              <input
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                placeholder="Name"
              />
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                placeholder="Email ID"
              />
              <input
                value={profile.mobile}
                onChange={(e) => setProfile({ ...profile, mobile: e.target.value })}
                placeholder="Mobile number"
                maxLength="10"
              />
              <input
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                placeholder="City"
              />
              <input
                value={profile.state}
                onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                placeholder="State"
              />
              <select
                value={profile.classNo}
                onChange={(e) => setProfile({ ...profile, classNo: e.target.value })}
              >
                <option value="">Select class</option>
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
              </select>
              <button className="btn-go">Save</button>
              <button
                type="button"
                className="small btn-cancel"
                onClick={() => setPage('main')}
              >
                Back
              </button>
            </form>
          </section>
        )}

        {page === 'tests' && (
          <section className="panel">
            <h2>Test Series</h2>
            <p>जल्द आ रहा है।</p>
          </section>
        )}
        {page === 'downloads' && (
          <section className="panel">
            <h2>My Downloads</h2>
            <p>जल्द आ रहा है।</p>
          </section>
        )}
        {page === 'support' && (
          <section className="panel">
            <h2>Support</h2>
            <p>किसी भी मदद के लिए हमसे संपर्क करें।</p>
          </section>
        )}
        {page === 'about' && (
          <section className="panel">
            <h2>About</h2>
            <p>StudyPDFClub: Learn smarter. Prepare better.</p>
          </section>
        )}
        {page === 'refer' && (
          <section className="panel">
            <h2>Refer & Earn</h2>
            <p>जल्द आ रहा है।</p>
          </section>
        )}

        {page === 'main' && tab === 'study' && (
          <section className="panel">
            <h2>Study</h2>
            {classTabs}
            <div className="filters">
              <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option>Science</option>
                <option>Mathematics</option>
              </select>
            </div>
            {pdfList}
          </section>
        )}

        {page === 'main' && tab === 'batches' && (
          <section className="panel">
            <h2>Batches</h2>
            {classTabs}
            <div className="plan-row">
              <button
                className="btn-basic"
                onClick={() => {
                  setSubClass(classNo);
                  setPlanPicker('basic');
                }}
              >
                SPC Basic — ₹149 / month
              </button>
              <button
                className="btn-subscribe"
                onClick={() => {
                  setSubClass(classNo);
                  setPlanPicker('premium');
                }}
              >
                Subscribe — ₹354 / month
              </button>
            </div>
            {planPicker && (
              <div className="panel picker">
                <h3>किस क्लास का सब्सक्रिप्शन लेना है?</h3>
                <p>
                  {PLANS[planPicker].label} — ₹{PLANS[planPicker].amount} / month
                </p>
                <select
                  value={subClass}
                  onChange={(e) => setSubClass(e.target.value)}
                >
                  {CLASSES.map((c) => (
                    <option key={c} value={c}>
                      Class {c}
                    </option>
                  ))}
                </select>{' '}
                <button
                  className="btn-go"
                  onClick={() => {
                    const p = planPicker;
                    setPlanPicker(null);
                    subscribe(p, subClass);
                  }}
                >
                  आगे बढ़ें
                </button>
                <button
                  className="small btn-cancel"
                  onClick={() => setPlanPicker(null)}
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        )}

        {page === 'main' && tab === 'library' && (
          <section className="panel">
            <h2>Library</h2>
            {classTabs}
            <div className="filters">
              <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option>Science</option>
                <option>Mathematics</option>
              </select>
            </div>
            {pdfList}
          </section>
        )}

        {page === 'main' && me?.role === 'ADMIN' && (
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
              <button className="btn-upload">Upload</button>
            </form>
          </section>
        )}
      </main>

      <nav className="bottom-nav">
        <button
          className={tab === 'study' && page === 'main' ? 'active' : ''}
          onClick={() => {
            setTab('study');
            setPage('main');
          }}
        >
          <span>📖</span>Study
        </button>
        <button
          className={tab === 'batches' && page === 'main' ? 'active' : ''}
          onClick={() => {
            setTab('batches');
            setPage('main');
          }}
        >
          <span>🎓</span>Batches
        </button>
        <button
          className={tab === 'library' && page === 'main' ? 'active' : ''}
          onClick={() => {
            setTab('library');
            setPage('main');
          }}
        >
          <span>📚</span>Library
        </button>
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
