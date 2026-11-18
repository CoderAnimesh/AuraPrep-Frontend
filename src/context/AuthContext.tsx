import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { neonAuth } from '../neon';
import { API_BASE_URL } from '../config';
import { saveLocalTOTP } from '../utils/totp';

export interface User {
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
  streak?: number;
  preparationLevel?: string;
  vocabPlanType?: 'none' | 'monthly' | 'yearly';
  vocabExpiresAt?: string | null;
  practiceAccess?: number;
  autoRenew?: number;
  unlockedLanguages?: string | null;
  totpEnabled?: boolean;
}

export interface TOTPChallenge {
  requiresTOTP: true;
  setupTOTP?: boolean;
  secret?: string;
  otpauthUrl?: string;
  message?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string, totpCode?: string) => Promise<TOTPChallenge | void>;
  sendSignupOtp: (email: string, name: string) => Promise<string>;
  verifySignupOtp: (email: string, otp: string) => Promise<{ valid: boolean; totpSecret: string; otpauthUrl: string }>;
  register: (email: string, name: string, password: string, otp?: string, totpSecret?: string, totpCode?: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  verifyResetToken: (email: string, token: string) => Promise<boolean>;
  resetPassword: (email: string, token: string, newPassword: string) => Promise<string>;
  sendLeadKit: (email: string, delayMinutes?: number) => Promise<string>;
  loginWithGoogle: () => Promise<void>;
  verifyTOTPLogin: (email: string, totpCode: string, secret?: string) => Promise<void>;
  completeTOTPLogin: (email: string, user?: User, token?: string) => void;
  logout: () => void;
  setupProfile: (username: string, country: string, gender: string) => Promise<void>;
  updateUsername: (username: string) => Promise<void>;
  updateProfile: (country: string, gender: string) => Promise<void>;
  refreshUser: () => Promise<User | null>;
  demoLogin: () => void;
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
              document.documentElement.setAttribute('data-theme', 'light');
              localStorage.setItem('theme', 'light');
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
          const rawEmail = socialUser?.email || socialUser?.user_metadata?.email || socialUser?.emailAddress;
          const userEmail = rawEmail ? rawEmail.trim().toLowerCase() : '';
          const userName = socialUser?.name || socialUser?.user_metadata?.name || socialUser?.displayName || (userEmail ? userEmail.split('@')[0] : 'User');

          if (userEmail) {
            console.log('[Auth] Found social user email:', userEmail, 'Name:', userName);
            sessionStorage.setItem('pending_auth_email', userEmail);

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
              console.log('[Auth] Social login succeeded! Response:', data);

              // Persist TOTP secret if provided
              if (data.secret) {
                saveLocalTOTP(userEmail, data.secret, data.setupTOTP === false);
              }

              const isVerified = sessionStorage.getItem('totp_session_verified') === userEmail;
              if (!isVerified) {
                sessionStorage.setItem('pending_auth_email', userEmail);
                sessionStorage.setItem('pending_auth_token', data.token);
                sessionStorage.setItem('pending_auth_user', JSON.stringify(data.user));
                if (data.secret) {
                  sessionStorage.setItem('pending_totp_secret', data.secret);
                }
                setLoading(false);
                const setupQuery = data.setupTOTP === false ? '&setup=false' : '&setup=true';
                navigate(`/login?totp=true&email=${encodeURIComponent(userEmail)}&name=${encodeURIComponent(userName)}${setupQuery}`, { replace: true });
                return;
              }

              localStorage.setItem('token', data.token);
              setToken(data.token);
              setUser(data.user);
              document.documentElement.setAttribute('data-theme', 'light');
              localStorage.setItem('theme', 'light');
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

  const login = async (email: string, password: string, totpCode?: string): Promise<TOTPChallenge | void> => {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, totpCode })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'Login failed.');
    }

    const data = await res.json();

    if (data.requiresTOTP) {
      return {
        requiresTOTP: true,
        setupTOTP: data.setupTOTP,
        secret: data.secret,
        otpauthUrl: data.otpauthUrl,
        message: data.message,
      };
    }

    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    document.documentElement.setAttribute('data-theme', 'light');
    localStorage.setItem('theme', 'light');
  };

  const sendSignupOtp = async (email: string, name: string): Promise<string> => {
    const res = await fetch(`${API_BASE_URL}/api/auth/send-signup-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Failed to send verification code.');
    }
    return data.message || 'Verification code sent to your email.';
  };

  const verifySignupOtp = async (email: string, otp: string): Promise<{ valid: boolean; totpSecret: string; otpauthUrl: string }> => {
    const res = await fetch(`${API_BASE_URL}/api/auth/verify-signup-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otp.trim() }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Invalid or expired email verification code.');
    }
    return data;
  };

  const register = async (
    email: string,
    name: string,
    password: string,
    otp?: string,
    totpSecret?: string,
    totpCode?: string
  ) => {
    const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, password, otp, totpSecret, totpCode }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'Registration failed.');
    }

    const data = await res.json();
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    document.documentElement.setAttribute('data-theme', 'light');
    localStorage.setItem('theme', 'light');
  };

  const forgotPassword = async (email: string): Promise<string> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to process forgot password request.');
      }
      return data.message || 'Password reset link sent to your email.';
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error(`Server request timed out. Please ensure the backend server is running at ${API_BASE_URL}.`);
      }
      if (err.message && err.message.includes('Failed to fetch')) {
        throw new Error(`Unable to reach backend at ${API_BASE_URL}. If running locally, make sure your backend server is started on port 5000.`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const verifyResetToken = async (email: string, token: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-reset-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token }),
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  const resetPassword = async (email: string, token: string, newPassword: string): Promise<string> => {
    const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, token, newPassword }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Failed to reset password.');
    }
    return data.message || 'Password successfully updated.';
  };

  const sendLeadKit = async (email: string, delayMinutes?: number): Promise<string> => {
    const res = await fetch(`${API_BASE_URL}/api/auth/lead-kit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, delayMinutes }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Failed to send diagnostic kit.');
    }
    return data.message || 'Diagnostic kit dispatched!';
  };

  const loginWithGoogle = async () => {
    try {
      sessionStorage.removeItem('totp_session_verified');
      sessionStorage.removeItem('pending_auth_email');
      sessionStorage.removeItem('pending_auth_token');
      sessionStorage.removeItem('pending_auth_user');
      sessionStorage.removeItem('pending_totp_secret');

      const callbackURL = `${window.location.origin.replace(/\/$/, '')}/login`;
      await neonAuth.signIn.social({
        provider: 'google',
        callbackURL,
      });
    } catch (e) {
      console.error('Google Sign-in error:', e);
      throw e;
    }
  };

  const completeTOTPLogin = (verifiedEmail: string, explicitUser?: User, explicitToken?: string) => {
    const cleanEmail = verifiedEmail.toLowerCase().trim();
    sessionStorage.setItem('totp_session_verified', cleanEmail);
    const pendingToken = explicitToken || sessionStorage.getItem('pending_auth_token') || localStorage.getItem('token');
    const rawUser = sessionStorage.getItem('pending_auth_user');
    const pendingUser = explicitUser || (rawUser ? JSON.parse(rawUser) : user);

    if (pendingToken) {
      localStorage.setItem('token', pendingToken);
      setToken(pendingToken);
    }
    if (pendingUser) {
      setUser(pendingUser);
    }
    sessionStorage.removeItem('pending_auth_email');
    sessionStorage.removeItem('pending_auth_token');
    sessionStorage.removeItem('pending_auth_user');
    sessionStorage.removeItem('pending_totp_secret');
    document.documentElement.setAttribute('data-theme', 'light');
    localStorage.setItem('theme', 'light');
  };

  const verifyTOTPLogin = async (email: string, totpCode: string, secret?: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const res = await fetch(`${API_BASE_URL}/api/auth/totp/verify-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, totpCode, secret }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'Invalid 6-digit authenticator code.');
    }

    const data = await res.json();
    sessionStorage.setItem('totp_session_verified', cleanEmail);
    if (data.token) {
      localStorage.setItem('token', data.token);
      setToken(data.token);
    }
    if (data.user) {
      setUser(data.user);
    }
    sessionStorage.removeItem('pending_auth_email');
    sessionStorage.removeItem('pending_auth_token');
    sessionStorage.removeItem('pending_auth_user');
    sessionStorage.removeItem('pending_totp_secret');
    document.documentElement.setAttribute('data-theme', 'light');
    localStorage.setItem('theme', 'light');
  };

  const logout = async () => {
    try {
      await neonAuth.signOut();
    } catch (e) {
      console.error('Error signing out from Neon Auth:', e);
    }
    sessionStorage.removeItem('totp_session_verified');
    sessionStorage.removeItem('pending_auth_email');
    sessionStorage.removeItem('pending_auth_token');
    sessionStorage.removeItem('pending_auth_user');
    sessionStorage.removeItem('pending_totp_secret');
    sessionStorage.removeItem('pending_totp_secret');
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

  const refreshUser = async (): Promise<User | null> => {
    const storedToken = token || localStorage.getItem('token');
    if (!storedToken) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${storedToken}` },
      });
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
        return userData;
      }
    } catch (err) {
      console.error('Error refreshing user profile:', err);
    }
    return null;
  };

  const demoLogin = () => {
    const demoUser: User = {
      id: 'demo-student-001',
      email: 'demo.student@auraprep.com',
      name: 'Alex Mercer (GRE Scholar)',
      username: 'alex_mercer',
      country: 'United States',
      gender: 'Other',
      themePreference: 'light',
      profileCompleted: 1,
      loginStreak: 12,
      streak: 12,
      preparationLevel: 'Target 330+ (Advanced)',
      vocabPlanType: 'monthly',
      practiceAccess: 1,
    };
    const demoToken = 'demo-jwt-token-auraprep-session';
    localStorage.setItem('token', demoToken);
    localStorage.setItem('theme', 'light');
    document.documentElement.setAttribute('data-theme', 'light');
    setToken(demoToken);
    setUser(demoUser);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      sendSignupOtp,
      verifySignupOtp,
      register,
      forgotPassword,
      verifyResetToken,
      resetPassword,
      sendLeadKit,
      loginWithGoogle,
      verifyTOTPLogin,
      completeTOTPLogin,
      logout,
      setupProfile,
      updateUsername,
      updateProfile,
      refreshUser,
      demoLogin,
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
