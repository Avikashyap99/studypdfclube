import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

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
        email: data.email || '',
        classNo: data.classNo || p.classNo,
        state: data.state || '',
        district: data.district || '',
      }));
    } catch (err) {
      logout();
    }
  }

  async function loadPdfs() {
    try {
      const params = new URLSearchParams({ classNo, subject, category: paperCategory });
      const data = await request(`/api/pdfs?${params.toString()}`);
      setPdfs(Array.isArray(data) ? data : data.pdfs || []);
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
      form.append('category', paperCategory);
      form.append('file', file);
      await request('/api/pdfs', { method: 'POST', body: form });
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
    try {
      await request('/api/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      setMessage('Profile saved');
      loadMe();
    } catch (err) {
      setMessage(err.message);
    }
  }

  useEffect(() => {
    if (token) loadMe();
  }, [token]);

  useEffect(() => {
    if (token) loadPdfs();
  }, [token, classNo, subject, paperCategory]);

  const subjects = SUBJECTS_BY_CLASS[classNo] || [];

  if (!token) {
    return (
      <div className="auth-page">
        <h1>StudyPDFClub</h1>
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
          <button type="submit" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'register' ? 'Register' : 'Login'}
          </button>
        </form>
        <button className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'New user? Register' : 'Already have an account? Login'}
        </button>
        {message && <p className="message">{message}</p>}
      </div>
    );
  }

  return (
    <div className="app">
      <header>
        <button onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        <h1>StudyPDFClub</h1>
        <span>{me?.name}</span>
      </header>

      {menuOpen && (
        <nav className="menu">
          {MENU_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setPage(item.id);
                setMenuOpen(false);
              }}
            >
              {item.label}
            </button>
          ))}
          <button onClick={() => { setPage('home'); setMenuOpen(false); }}>Home</button>
          <button onClick={logout}>Logout</button>
        </nav>
      )}

      {message && <p className="message">{message}</p>}

      {page === 'profile' && (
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
          <button type="submit">Save</button>
        </form>
      )}

      {['downloads', 'contact', 'purchases', 'refer', 'quiz'].includes(page) && (
        <section>
          <h2>{MENU_ITEMS.find((m) => m.id === page)?.label}</h2>
          <p>Coming soon.</p>
        </section>
      )}

      {page === 'home' && (
        <main>
          <div className="filters">
            <select value={classNo} onChange={(e) => changeClass(e.target.value)}>
              {Object.keys(SUBJECTS_BY_CLASS).map((c) => (
                <option key={c} value={c}>Class {c}</option>
              ))}
            </select>

            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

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
              <li key={p.id || p._id}>
                <span>{p.title}</span>
                <a href={p.url || `${API}/api/pdfs/${p.id || p._id}/download`} target="_blank" rel="noreferrer">
                  Download
                </a>
              </li>
            ))}
            {pdfs.length === 0 && <li>No PDFs found.</li>}
          </ul>

          {me?.role === 'admin' && (
            <form onSubmit={uploadPdf} className="upload-form">
              <h3>Upload PDF</h3>
              <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0])} />
              <button type="submit" disabled={loading}>Upload</button>
            </form>
          )}
        </main>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
