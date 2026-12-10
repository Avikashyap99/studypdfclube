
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
  const [planPicker, setPlanPicker] = useState(null);
  const [page, setPage] = useState('main');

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
    setSubject(value === '8' ? 'Science' : 'Science');
    setSocialFolder('History');
    setPaperCategory('study');
  }

  function changeSocialFolder(value) {
    setSocialFolder(value);
    setSubject(value);
  }

  async function submitAuth(e) {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const endpoint = mode === 'login'
        ? '/api/auth/login'
        : '/api/auth/register';

      const body = mode === 'login'
        ? { mobile, password }
        : { name, mobile, password };

      const data = await fetch(API + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const result = await data.json().catch(() => ({}));

      if (!data.ok) {
        throw new Error(result.error || result.message || 'Login failed');
      }

      const newToken = result.token || result.accessToken;

      if (!newToken) {
        throw new Error('Server ने login token नहीं भेजा।');
      }

      localStorage.setItem('token', newToken);
      setToken(newToken);
      setMessage('Login successful');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadProfile() {
    try {
      const data = await request('/api/me');
      setMe(data.user || data);
    } catch (error) {
      setMessage(error.message);
      logout();
    }
  }

  async function loadPdfs() {
    try {
      setMessage('');
      const params = new URLSearchParams({
        classNo,
        subject,
        category: paperCategory,
      });

      const data = await request('/api/pdfs?' + params.toString());
      setPdfs(Array.isArray(data) ? data : (data.pdfs || []));
    } catch (error) {
      setPdfs([]);
      setMessage(error.message);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    setToken('');
    setMe(null);
    setPdfs([]);
    setPage('main');
  }

  async function uploadPdf(e) {
    e.preventDefault();

    if (!file || !title.trim()) {
      setMessage('PDF का नाम और फाइल दोनों चुनें।');
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('file', file);
    formData.append('classNo', classNo);
    formData.append('subject', subject);
    formData.append('category', paperCategory);

    try {
      setLoading(true);
      await request('/api/admin/pdfs', {
        method: 'POST',
        body: formData,
      });

      setMessage('PDF सफलतापूर्वक अपलोड हो गई।');
      setTitle('');
      setFile(null);
      await loadPdfs();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function subscribe(planName) {
    try {
      setLoading(true);
      setMessage('');

      const data = await request('/api/payments/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planName }),
      });

      const subscriptionId = data.subscriptionId || data.id;
      const key = data.keyId || data.key;

      if (!subscriptionId || !key) {
        throw new Error(
          'Subscription बना, लेकिन Razorpay की key या subscription ID नहीं मिली। Backend response जाँचें।'
        );
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout उपलब्ध नहीं है। पेज को refresh करके फिर कोशिश करें।');
      }

      const checkout = new window.Razorpay({
        key,
        subscription_id: subscriptionId,
        name: 'Study PDF Club',
        description: PLANS[planName].label,
        handler: function () {
          setMessage('Payment response मिल गया। Subscription status server से verify होना बाकी है।');
          loadProfile();
        },
        modal: {
          ondismiss: function () {
            setMessage('Payment window बंद कर दी गई।');
          },
        },
        theme: { color: '#2563eb' },
      });

      checkout.open();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      loadProfile();
    }
  }, [token]);

  useEffect(() => {
    if (token && me) {
      loadPdfs();
    }
  }, [token, me, classNo, subject, paperCategory]);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const isAdmin = me?.role === 'admin';

  if (!token) {
    return (
      <main className="auth-container">
        <div className="auth-card">
          <h1>Study PDF Club</h1>
          <p>आपकी पढ़ाई, आपकी सफलता</p>

          <div className="auth-tabs">
            <button onClick={() => setMode('login')}>Login</button>
            <button onClick={() => setMode('register')}>Register</button>
          </div>

          <form onSubmit={submitAuth}>
            {mode === 'register' && (
              <input
                type="text"
                placeholder="पूरा नाम"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}

            <input
              type="tel"
              placeholder="Mobile Number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>

          {message && <p className="message">{message}</p>}
        </div>
      </main>
    );
  }

  if (!me) {
    return <main className="app-container"><p>Account लोड हो रहा है...</p>{message && <p>{message}</p>}</main>;
  }

  return (
    <main className="app-container">
      <header className="app-header">
        <div>
          <h1>Study PDF Club</h1>
          <p>Welcome, {me.name || me.mobile || 'Student'}</p>
        </div>
        <button onClick={logout}>Logout</button>
      </header>

      <nav className="main-nav">
        <button onClick={() => setPage('main')}>Study Material</button>
        <button onClick={() => setPage('plans')}>Subscription Plans</button>
        {isAdmin && (
          <button onClick={() => setPage('admin')}>Admin Upload</button>
        )}
      </nav>

      {message && <p className="message">{message}</p>}

      {page === 'main' && (
        <section>
          <h2>Study Material</h2>

          <label>अपनी Class चुनें</label>
          <select value={classNo} onChange={(e) => changeClass(e.target.value)}>
            <option value="8">Class 8</option>
            <option value="9">Class 9</option>
            <option value="10">Class 10</option>
          </select>

          {classNo === '8' && subject === 'Social Science' && (
            <div>
              <label>Social Science Section</label>
              <select
                value={socialFolder}
                onChange={(e) => changeSocialFolder(e.target.value)}
              >
                {CLASS8_SOCIAL_FOLDERS.map((folder) => (
                  <option key={folder} value={folder}>{folder}</option>
                ))}
              </select>
            </div>
          )}

          <label>Subject चुनें</label>
          <select
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              if (e.target.value === 'Social Science') {
                setSocialFolder('History');
              }
            }}
          >
            {SUBJECTS_BY_CLASS[classNo].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>

          {classNo === '10' && (
            <div>
              <label>PDF Category</label>
              <select
                value={paperCategory}
                onChange={(e) => setPaperCategory(e.target.value)}
              >
                {PDF_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button onClick={loadPdfs}>Search PDFs</button>

          <div className="pdf-list">
            <h3>Available PDFs</h3>
            {pdfs.length === 0 ? (
              <p>अभी इस विषय की कोई PDF उपलब्ध नहीं है।</p>
            ) : (
              pdfs.map((pdf) => (
                <article className="pdf-card" key={pdf._id || pdf.id}>
                  <h4>{pdf.title}</h4>
                  <p>{pdf.subject || subject}</p>
                  <button
                    onClick={() => {
                      const id = pdf._id || pdf.id;
                      window.open(
                        `${API}/api/pdfs/${encodeURIComponent(id)}/download`,
                        '_blank'
                      );
                    }}
                  >
                    Download PDF
                  </button>
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {page === 'plans' && (
        <section>
          <h2>Subscription Plans</h2>
          <div className="plans">
            {Object.entries(PLANS).map(([key, plan]) => (
              <article className="plan-card" key={key}>
                <h3>{plan.label}</h3>
                <h2>₹{plan.amount}/month</h2>
                <button disabled={loading} onClick={() => subscribe(key)}>
                  {loading ? 'Please wait...' : 'Subscribe'}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {page === 'admin' && isAdmin && (
        <section>
          <h2>Admin PDF Upload</h2>

          <form onSubmit={uploadPdf}>
            <label>PDF का नाम</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="PDF Title"
              required
            />

            <label>Class</label>
            <select value={classNo} onChange={(e) => changeClass(e.target.value)}>
              <option value="8">Class 8</option>
              <option value="9">Class 9</option>
              <option value="10">Class 10</option>
            </select>

            <label>Subject</label>
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              {SUBJECTS_BY_CLASS[classNo].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            {classNo === '10' && (
              <>
                <label>PDF Category</label>
                <select
                  value={paperCategory}
                  onChange={(e) => setPaperCategory(e.target.value)}
                >
                  {PDF_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </>
            )}

            <label>PDF File</label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Uploading...' : 'Upload PDF'}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
