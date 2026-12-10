import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const CLASSES = ['8', '9', '10'];

const PLANS = {
  basic: { amount: 149, label: 'SPC Basic' },
  premium: { amount: 354, label: 'Premium' },
};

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
  const [socialFolder, setSocialFolder] = useState('History');
  const [paperCategory, setPaperCategory] = useState('study');
  const [pdfs, setPdfs] = useState([]);

  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [planPicker, setPlanPicker] = useState(null);
  const [subClass, setSubClass] = useState('8');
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

  const headers = () => ({
    Authorization: `Bearer ${token}`,
  });

  async function request(path, options = {}) {
    const r = await fetch(API + path, {
      ...options,
      headers: {
        ...headers(),
        ...(options.headers || {}),
      },
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      throw new Error(data.error || 'Request failed');
    }
    return data;
  }

  function changeClass(value) {
    setClassNo(value);
    if (value === '8') {
      setSubject('Science');
      setSocialFolder('History');
    } else {
      setSubject('Science');
    }
    setPaperCategory('study');
  }

  function changeSocialFolder(value) {
    setSocialFolder(value);
    setSubject(value);
  }

  async function submitAuth(e) {
    e.preventDefault();
    setMessage('');
