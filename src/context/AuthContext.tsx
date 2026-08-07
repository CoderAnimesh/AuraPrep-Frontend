import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { neonAuth } from '../neon';
import { API_BASE_URL } from '../config';

interface User {
  id: string;
  email: string;
  name: string;
  username?: string | null;
  country?: string | null;
  gender?: string | null;
  themePreference: 'light' | 'dark';
  profileCompleted: number;
  lastUsernameChangedAt?: string | null;
  loginStreak?: number;
  preparationLevel?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, name: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => void;
  setupProfile: (username: string, country: string, gender: string) => Promise<void>;
  updateUsername: (username: string) => Promise<void>;
  updateProfile: (country: string, gender: string) => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const initializedRef = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const checkAuth = async () => {
      const storedToken = localStorage.getItem('token');

      try {
        // 1. First, check if standard local token exists and verify it
        if (storedToken) {
          try {
            const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
              headers: {
                'Authorization': `Bearer ${storedToken}`
              }
            });

            if (res.ok) {
              const userData = await res.json();
              setUser(userData);
              setToken(storedToken);
              document.documentElement.setAttribute('data-theme', userData.themePreference || 'dark');
              localStorage.setItem('theme', userData.themePreference || 'dark');
              setLoading(false);
              return;
            } else if (res.status === 401 || res.status === 403) {
              // Token invalid or expired, clear it
              localStorage.removeItem('token');
              setToken(null);
            }
          } catch (err) {
            console.error('Verify user session error:', err);
          }
        }

        // 2. Second, check if there's a social/Neon Auth session
        try {
          console.log('[Auth] Checking Neon Auth session...');
          const sessionRes: any = await neonAuth.getSession();
          console.log('[Auth] Neon Auth getSession result:', sessionRes);

          const socialUser = sessionRes?.data?.user || sessionRes?.user || sessionRes?.session?.user;
          const userEmail = socialUser?.email || socialUser?.user_metadata?.email || socialUser?.emailAddress;
          const userName = socialUser?.name || socialUser?.user_metadata?.name || socialUser?.displayName || (userEmail ? userEmail.split('@')[0] : 'User');

          if (userEmail) {
            console.log('[Auth] Found social user email:', userEmail, 'Name:', userName);

            // Retry up to 3 times in case Render backend is cold-starting
            let socialLoginRes: Response | null = null;
            for (let attempt = 0; attempt < 3; attempt++) {
              try {
                socialLoginRes = await fetch(`${API_BASE_URL}/api/auth/social-login`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    email: userEmail,
                    name: userName
                  })
                });
                if (socialLoginRes.ok) break;
                console.warn(`[Auth] Social login attempt ${attempt + 1} returned status ${socialLoginRes.status}`);
              } catch (e) {
                console.warn(`[Auth] Social login attempt ${attempt + 1} network error, retrying...`, e);
                await new Promise(r => setTimeout(r, 1500));
              }
            }

            if (socialLoginRes && socialLoginRes.ok) {
              const data = await socialLoginRes.json();
              console.log('[Auth] Social login succeeded! Token set.');
              localStorage.setItem('token', data.token);
              setToken(data.token);
              setUser(data.user);
              document.documentElement.setAttribute('data-theme', data.user.themePreference || 'dark');
              localStorage.setItem('theme', data.user.themePreference || 'dark');
              setLoading(false);
              navigate('/dashboard', { replace: true });
              return;
            } else {
              console.error('[Auth] Social login failed on backend:', socialLoginRes?.status);
            }
          } else {
            console.log('[Auth] No social user email found in sessionRes.');
          }
        } catch (err) {
          console.error('[Auth] Neon Auth session verification error:', err);
        }

        // 3. Neither local token nor social session was valid
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.message || 'Login failed.');
    }

    const data = await res.json();
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    document.documentElement.setAttribute('data-theme', data.user.themePreference);
    localStorage.setItem('theme', data.user.themePreference);
  };

  const register = async (email: string, name: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, password })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.message || 'Registration failed.');
    }

    const data = await res.json();
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    document.documentElement.setAttribute('data-theme', data.user.themePreference);
    localStorage.setItem('theme', data.user.themePreference);
  };

  const loginWithGoogle = async () => {
    try {
      const callbackURL = `${window.location.origin.replace(/\/$/, '')}/dashboard`;
      await neonAuth.signIn.social({
        provider: 'google',
        callbackURL,
      });
    } catch (e) {
      console.error('Google Sign-in error:', e);
      throw e;
    }
  };

  const logout = async () => {
    try {
      await neonAuth.signOut();
    } catch (e) {
      console.error('Error signing out from Neon Auth:', e);
    }
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const setupProfile = async (username: string, country: string, gender: string) => {
    if (!token) throw new Error('Not authenticated');
    const res = await fetch(`${API_BASE_URL}/api/auth/setup-profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ username, country, gender })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.message || 'Setup profile failed.');
    }

    const data = await res.json();
    setUser(data.user);
  };

  const updateUsername = async (username: string) => {
    if (!token) throw new Error('Not authenticated');
    const res = await fetch(`${API_BASE_URL}/api/auth/update-username`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ username })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.message || 'Update username failed.');
    }

    const data = await res.json();
    setUser(data.user);
  };

  const updateProfile = async (country: string, gender: string) => {
    if (!token) throw new Error('Not authenticated');
    const res = await fetch(`${API_BASE_URL}/api/auth/update-profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ country, gender })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.message || 'Update profile failed.');
    }

    const data = await res.json();
    setUser(data.user);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      register,
      loginWithGoogle,
      logout,
      setupProfile,
      updateUsername,
      updateProfile,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
