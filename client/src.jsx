import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const BRAND = 'Study PDF Club';

const SUBJECTS_BY_CLASS = {
  '8': ['Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Sanskrit'],
  '9': ['Hindi', 'English', 'Mathematics', 'Science', 'History', 'Geography', 'Economics', 'Sanskrit'],
  '10': ['Hindi', 'English', 'Mathematics', 'Science', 'History', 'Geography', 'Political Science', 'Economics', 'Sanskrit'],
};

const CLASS8_SOCIAL_FOLDERS = ['History', 'Political Science', 'Geography'];

const PDF_CATEGORIES = [
  { value: 'study', label: 'Regular Study Material' },
  { value: 'previous-year', label: 'Bihar Board Previous Year Paper' },
  { value: 'model-paper', label: 'Bihar Board Model Paper' },
];

const PLANS = {
  basic: { amount: 149, label: 'SPC Basic' },
  premium: { amount: 354, label: 'Premium' },
};

const MENU_ITEMS = [
  { id: 'profile', label: 'Student Profile' },
  { id: 'downloads', label: 'My Downloads' },
  { id: 'contact', label: 'Contact Us' },
  { id: 'purchases', label: 'My Purchase' },
  { id: 'refer', label: 'Refer and Earn' },
  { id: 'quiz', label: 'Quiz Test' },
];

const WHY_CHOOSE = [
  { title: 'Bihar Board Focused', text: 'Class 8, 9 और 10 के लिए सही सिलेबस के PDF।' },
  { title: 'Previous Year Papers', text: 'पिछले साल के प्रश्न पत्र और मॉडल पेपर एक जगह।' },
  { title: 'Easy Download', text: 'एक टैप में PDF डाउनलोड करें और कभी भी पढ़ें।' },
  { title: 'Affordable Plans', text: '2 दिन का फ्री ट्रायल और कम कीमत के प्लान।' },
];

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [me, setMe] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const [classNo, setClassNo] = useState('8');
  const [subject, setSubject] = useState('Science');
  const [socialFolder, setSocialFolder] = useState('History');
  const [paperCategory, setPaperCategory] = useState('study');
  const [pdfs, setPdfs] = useState([]);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);

  const [page, setPage] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    classNo: '8',
    mobile: '',
    email: '',
    state: '',
    district: '',
  });

  const headers = () => ({
    Authorization: `Bearer ${token}`,
  });

  async function request(path, options = {}) {
    const response = await fetch(API + path, {
      ...options,
      headers: {
        ...headers(),
        ...(options.headers || {}),
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || data.message || 'Request failed');
    }
    return data;
  }

  function changeClass(value) {
    setClassNo(value);
    setSubject('Science');
    setSocialFolder('History');
    setPaperCategory('study');
  }

  function changeSocialFolder(value) {
    setSocialFolder(value);
    setSubject(value);
  }

  function goTo(id) {
    setPage(id);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submitAuth(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const body = mode === 'register' ? { name, mobile, password } : { mobile, password };
      const data = await request(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setMessage(mode === 'register' ? 'Registration successful' : 'Login successful');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    setToken('');
    setMe(null);
    setPdfs([]);
    setPage('home');
    setMenuOpen(false);
  }

  async function loadMe() {
    try {
      const data = await request('/api/me');
      setMe(data);
      setProfileForm((p) => ({
        ...p,
        name: data.name || '',
        mobile: data.mobile || '',
      }));
    } catch (err) {
      logout();
    }
  }

  async function loadPdfs() {
    try {
      const params = new URLSearchParams({ classNo, subject });
      const data = await request(`/api/pdfs?${params.toString()}`);
      setPdfs(Array.isArray(data) ? data : data.pdfs || []);
      setMessage('');
    } catch (err) {
      setPdfs([]);
      setMessage(err.message);
    }
  }

  async function downloadPdf(p) {
    try {
      const response = await fetch(`${API}/api/pdfs/${p.id}/download`, {
        headers: headers(),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Download failed');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${p.title}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function uploadPdf(e) {
    e.preventDefault();
    if (!file) {
      setMessage('Please choose a PDF file');
      return;
    }
    setLoading(true);
    try {
      const form = new FormData();
      form.append('title', title);
      form.append('classNo', classNo);
      form.append('subject', subject);
      form.append('pdf', file);
      await request('/api/admin/pdfs', { method: 'POST', body: form });
      setTitle('');
      setFile(null);
      setMessage('PDF uploaded');
      loadPdfs();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    setMessage('Profile saving is not available yet.');
  }

  async function subscribe(planKey) {
    const plan = PLANS[planKey];
    if (!plan) return;
    setLoading(true);
    setMessage('');
    try {
      const ok = await loadRazorpayScript();
      if (!ok) throw new Error('Could not load Razorpay. Check your internet.');

      const data = await request('/api/payments/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planKey, classNo: Number(classNo) }),
      });

      const options = {
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: BRAND,
        description: `${plan.label} - Class ${classNo}`,
        prefill: {
          name: me?.name || '',
          contact: me?.mobile || '',
        },
        theme: { color: '#0756D8' },
        handler: function () {
          setMessage('Payment received. Your subscription will be active shortly.');
          setTimeout(loadMe, 3000);
        },
        modal: {
          ondismiss: () => setMessage('Payment cancelled'),
        },
      };

      const rz = new window.Razorpay(options);
      rz.open();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadMe();
  }, [token]);

  useEffect(() => {
    if (token) loadPdfs();
  }, [token, classNo, subject, paperCategory]);

  const subjects = SUBJECTS_BY_CLASS[classNo] || [];
  const subscriptions = me?.subscriptions || [];
  const subscribedClasses = me?.subscribedClasses || [];

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="logo">
            <span className="logo-mark">S</span>
            <h1>{BRAND}</h1>
          </div>
          <p className="tagline">Dream Big, Prepare Smart.</p>
          <form onSubmit={submitAuth} className="auth-form">
            {mode === 'register' && (
              <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            )}
            <input placeholder="Mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'register' ? 'Sign Up' : 'Login'}
            </button>
          </form>
          <button className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'New user? Sign Up' : 'Already have an account? Login'}
          </button>
          {message && <p className="message">{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon-btn" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        <div className="logo" onClick={() => goTo('home')}>
          <span className="logo-mark">S</span>
          <h1>{BRAND}</h1>
        </div>
        <nav className="top-links">
          <button onClick={() => goTo('home')}>Home</button>
          <button onClick={() => goTo('home')}>Courses</button>
          <button onClick={() => goTo('quiz')}>Mock Tests</button>
          <button onClick={() => goTo('downloads')}>Study Material</button>
          <button onClick={() => goTo('contact')}>Contact</button>
        </nav>
        <span className="user-name">{me?.name}</span>
      </header>

      {menuOpen && (
        <nav className="side-menu">
          <button onClick={() => goTo('home')}>Home</button>
          {MENU_ITEMS.map((item) => (
            <button key={item.id} onClick={() => goTo(item.id)}>
              {item.label}
            </button>
          ))}
          <button className="logout" onClick={logout}>Logout</button>
        </nav>
      )}

      {message && <p className="message">{message}</p>}

      {page === 'profile' && (
        <section className="page-section">
          <h2>Student Profile</h2>
          <form onSubmit={saveProfile} className="profile-form">
            <input value={profileForm.name} placeholder="Name"
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
            <input value={profileForm.mobile} placeholder="Mobile"
              onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })} />
            <input value={profileForm.email} placeholder="Email"
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} />
            <input value={profileForm.state} placeholder="State"
              onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} />
            <input value={profileForm.district} placeholder="District"
              onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })} />
            <button type="submit" className="btn-primary">Save</button>
          </form>
        </section>
      )}

      {page === 'purchases' && (
        <section className="page-section">
          <h2>My Purchase</h2>

          <label className="field-label">
            Class:{' '}
            <select value={classNo} onChange={(e) => changeClass(e.target.value)}>
              {Object.keys(SUBJECTS_BY_CLASS).map((c) => (
                <option key={c} value={c}>Class {c}</option>
              ))}
            </select>
          </label>

          {subscriptions.length > 0 ? (
            <ul className="sub-list">
              {subscriptions.map((s) => (
                <li key={s.id || `${s.classNo}-${s.plan}`}>
                  Class {s.classNo}: {PLANS[s.plan]?.label || s.plan} ({s.status})
                </li>
              ))}
            </ul>
          ) : (
            <p>You have not subscribed yet.</p>
          )}

          {subscribedClasses.includes(classNo) ? (
            <p className="active-note">Class {classNo} is already active.</p>
          ) : (
            <div className="plans">
              {Object.entries(PLANS).map(([key, plan]) => (
                <div key={key} className={`plan-card ${key === 'premium' ? 'featured' : ''}`}>
                  {key === 'premium' && <span className="badge">Best Value</span>}
                  <h3>{plan.label}</h3>
                  <p className="price">₹{plan.amount}<small> / month</small></p>
                  <p>2 days free trial</p>
                  <button className="btn-accent" onClick={() => subscribe(key)} disabled={loading}>
                    {loading ? 'Please wait...' : `Subscribe for Class ${classNo}`}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {['downloads', 'contact', 'refer', 'quiz'].includes(page) && (
        <section className="page-section">
          <h2>{MENU_ITEMS.find((m) => m.id === page)?.label}</h2>
          <p>Coming soon.</p>
        </section>
      )}

      {page === 'home' && (
        <main>
          <section className="hero">
            <h2>Dream Big, Prepare Smart.</h2>
            <p>Bihar Board Class 8, 9 और 10 के लिए PDF, Previous Year Papers और Model Papers।</p>
            <button className="btn-accent" onClick={() => goTo('purchases')}>Start Free Trial</button>
          </section>

          <section className="page-section">
            <h2>Choose Your Class</h2>
            <div className="category-grid">
              {Object.keys(SUBJECTS_BY_CLASS).map((c) => (
                <button
                  key={c}
                  className={`category-card ${classNo === c ? 'active' : ''}`}
                  onClick={() => changeClass(c)}
                >
                  Class {c}
                </button>
              ))}
            </div>
          </section>

          <section className="page-section">
            <h2>Popular Subjects</h2>
            <div className="chip-row">
              {subjects.map((s) => (
                <button
                  key={s}
                  className={`chip ${subject === s ? 'active' : ''}`}
                  onClick={() => setSubject(s)}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="filters">
              {classNo === '8' && subject === 'Social Science' && (
                <select value={socialFolder} onChange={(e) => changeSocialFolder(e.target.value)}>
                  {CLASS8_SOCIAL_FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              )}

              <select value={paperCategory} onChange={(e) => setPaperCategory(e.target.value)}>
                {PDF_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <ul className="pdf-list">
              {pdfs.map((p) => (
                <li key={p.id}>
                  <span>{p.title}</span>
                  <button className="btn-primary" onClick={() => downloadPdf(p)}>Download</button>
                </li>
              ))}
              {pdfs.length === 0 && <li>No PDFs found.</li>}
            </ul>

            {me?.role === 'ADMIN' && (
              <form onSubmit={uploadPdf} className="upload-form">
                <h3>Upload PDF</h3>
                <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
                <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0])} />
                <button type="submit" className="btn-primary" disabled={loading}>Upload</button>
              </form>
            )}
          </section>

          <section className="page-section why">
            <h2>Why Choose {BRAND}</h2>
            <div className="why-grid">
              {WHY_CHOOSE.map((w) => (
                <div key={w.title} className="why-card">
                  <h3>{w.title}</h3>
                  <p>{w.text}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      <footer className="footer">
        <p>© {BRAND}</p>
        <div>
          <button onClick={() => goTo('contact')}>Contact</button>
          <button onClick={() => goTo('contact')}>Privacy Policy</button>
          <button onClick={() => goTo('contact')}>Terms &amp; Conditions</button>
        </div>
      </footer>

      <nav className="bottom-nav">
        <button onClick={() => goTo('home')}>Home</button>
        <button onClick={() => goTo('home')}>Courses</button>
        <button onClick={() => goTo('quiz')}>Tests</button>
        <button onClick={() => goTo('profile')}>Profile</button>
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
