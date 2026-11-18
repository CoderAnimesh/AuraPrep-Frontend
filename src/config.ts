const isLocalhost = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const forceRemote = import.meta.env.VITE_FORCE_REMOTE_BACKEND === 'true';

export const API_BASE_URL = (
  (isLocalhost && !forceRemote)
    ? (import.meta.env.VITE_LOCAL_API_URL || 'http://localhost:5000')
    : (import.meta.env.VITE_API_BASE_URL || 'https://auraprep-backend.onrender.com')
).replace(/\/$/, '');

export const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || '').trim();

