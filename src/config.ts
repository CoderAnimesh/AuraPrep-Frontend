const isExplicitLocal = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  import.meta.env.VITE_USE_LOCAL_BACKEND === 'true';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (isExplicitLocal ? 'http://localhost:5000' : 'https://auraprep-backend.onrender.com')
).replace(/\/$/, '');

export const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || '').trim();

