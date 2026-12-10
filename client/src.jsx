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
