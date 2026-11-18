import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { neonAuth } from '../neon';
import {
  Sparkles,
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Copy,
  Check,
  KeyRound,
  QrCode,
  RotateCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TypewriterText } from '../components/TypewriterText';
import {
  generateTOTPSecret,
  verifyTOTP,
  saveLocalTOTP,
  getLocalTOTP,
  getOtpAuthUrl,
} from '../utils/totp';

export const Login: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // TOTP Two-Factor Authentication state
  const [step, setStep] = useState<'credentials' | 'totp'>('credentials');
  const [isTotpSetup, setIsTotpSetup] = useState(false);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [totpSecret, setTotpSecret] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [showManualKey, setShowManualKey] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const { login, register, loginWithGoogle, verifyTOTPLogin, completeTOTPLogin, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Helper to reliably get active user email across all sources
  const resolveCurrentEmail = (fallbackParam?: string): string => {
    if (fallbackParam && fallbackParam.trim()) return fallbackParam.trim().toLowerCase();
    if (email && email.trim()) return email.trim().toLowerCase();
    try {
      const searchParams = new URLSearchParams(location.search);
      const paramEmail = searchParams.get('email');
      if (paramEmail && paramEmail.trim()) return paramEmail.trim().toLowerCase();
    } catch {}
    const pendingEmail = sessionStorage.getItem('pending_auth_email');
    if (pendingEmail && pendingEmail.trim()) return pendingEmail.trim().toLowerCase();
    const rawPending = sessionStorage.getItem('pending_auth_user');
    if (rawPending) {
      try {
        const parsed = JSON.parse(rawPending);
        if (parsed.email) return parsed.email.trim().toLowerCase();
      } catch {}
    }
    if (user?.email) return user.email.trim().toLowerCase();
    return '';
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlError = params.get('error_description') || params.get('error') || params.get('message');
    const isTotpParam = params.get('totp') === 'true';
    const emailParam = params.get('email') || '';
    const setupParam = params.get('setup');

    if (urlError) {
      setError(decodeURIComponent(urlError));
    }

    if (isTotpParam) {
      let targetEmail = resolveCurrentEmail(emailParam);
      if (targetEmail) {
        setEmail(targetEmail);
        sessionStorage.setItem('pending_auth_email', targetEmail);
      } else {
        // Fallback: If query param or session didn't have email yet, query Neon Auth directly
        neonAuth.getSession().then((sessionRes: any) => {
          const sUser = sessionRes?.data?.user || sessionRes?.user || sessionRes?.session?.user;
          const sEmail = sUser?.email || sUser?.user_metadata?.email || sUser?.emailAddress;
          if (sEmail) {
            const clean = sEmail.trim().toLowerCase();
            setEmail(clean);
            sessionStorage.setItem('pending_auth_email', clean);
          }
        }).catch(() => {});
      }

      // Check if user has already enabled TOTP
      const local = targetEmail ? getLocalTOTP(targetEmail) : null;
      const isAlreadyConfigured = setupParam === 'false' || (local && local.enabled);

      setIsTotpSetup(!isAlreadyConfigured);

      // Only generate or fetch secret if setup is required
      let secret = sessionStorage.getItem('pending_totp_secret');
      if (!secret && local?.secret) {
        secret = local.secret;
      }
      if (!secret && !isAlreadyConfigured) {
        secret = generateTOTPSecret(20);
        if (targetEmail) {
          saveLocalTOTP(targetEmail, secret, false);
        }
      }

      setTotpSecret(secret || '');
      setStep('totp');
    } else if (isAuthenticated && step !== 'totp') {
      navigate('/dashboard');
    }
  }, [location.search, isAuthenticated, navigate, step]);

  // Auto focus first OTP input when entering TOTP step
  useEffect(() => {
    if (step === 'totp') {
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 150);
    }
  }, [step]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      if (isRegister) {
        if (!name.trim()) throw new Error('Full name is required.');
        await register(cleanEmail, name, password);

        const secret = generateTOTPSecret(20);
        saveLocalTOTP(cleanEmail, secret, false);
        setTotpSecret(secret);
        setIsTotpSetup(true);
        setDigits(['', '', '', '', '', '']);
        setStep('totp');
      } else {
        const result = await login(cleanEmail, password);

        if (result && result.requiresTOTP) {
          const needsSetup = !!result.setupTOTP;
          setIsTotpSetup(needsSetup);
          if (needsSetup && result.secret) {
            setTotpSecret(result.secret);
            saveLocalTOTP(cleanEmail, result.secret, false);
          } else {
            const local = getLocalTOTP(cleanEmail);
            setTotpSecret(local?.secret || '');
          }
          setDigits(['', '', '', '', '', '']);
          setStep('totp');
        } else {
          // If server didn't challenge with TOTP, check local policy
          const local = getLocalTOTP(cleanEmail);
          if (local && local.enabled) {
            setIsTotpSetup(false);
            setTotpSecret(local.secret);
          } else {
            const secret = local?.secret || generateTOTPSecret(20);
            saveLocalTOTP(cleanEmail, secret, false);
            setTotpSecret(secret);
            setIsTotpSetup(true);
          }
          setDigits(['', '', '', '', '', '']);
          setStep('totp');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (index: number, val: string) => {
    const char = val.replace(/[^0-9]/g, '').slice(-1);
    const newDigits = [...digits];
    newDigits[index] = char;
    setDigits(newDigits);

    if (char && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    const fullCode = newDigits.join('');
    if (fullCode.length === 6) {
      triggerVerification(fullCode);
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleDigitPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pasted) return;

    const newDigits = [...digits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pasted[i] || '';
    }
    setDigits(newDigits);

    const nextIndex = Math.min(pasted.length, 5);
    inputRefs.current[nextIndex]?.focus();

    if (pasted.length === 6) {
      triggerVerification(pasted);
    }
  };

  const triggerVerification = async (codeToVerify?: string) => {
    const cleanCode = (codeToVerify || digits.join('')).replace(/\s+/g, '');
    if (cleanCode.length !== 6) {
      setError('Please enter all 6 digits from your authenticator app.');
      return;
    }

    const targetEmail = resolveCurrentEmail();
    if (!targetEmail) {
      setError('Session email missing. Please return to login.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      // 1. Primary verification: Verify against backend database secret (with clientSecret sync fallback)
      try {
        await verifyTOTPLogin(targetEmail, cleanCode, totpSecret || undefined);
        saveLocalTOTP(targetEmail, totpSecret || 'configured', true);
        navigate('/dashboard');
        return;
      } catch (backendErr: any) {
        // If server actively returned invalid code error, report it directly
        const msg = backendErr.message || '';
        if (msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('authenticator') || msg.toLowerCase().includes('code')) {
          throw backendErr;
        }
      }

      // 2. Secondary fallback: In case backend is temporarily unreachable
      if (totpSecret) {
        const isValid = verifyTOTP(cleanCode, totpSecret, 1);
        if (!isValid) {
          throw new Error('Invalid 6-digit code. Check that the code is current and your phone clock is accurate.');
        }

        saveLocalTOTP(targetEmail, totpSecret, true);
        completeTOTPLogin(targetEmail);
        navigate('/dashboard');
      } else {
        throw new Error('Verification failed. Please check the code in your authenticator app.');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid 6-digit authenticator code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopySecret = async () => {
    if (!totpSecret) return;
    try {
      await navigator.clipboard.writeText(totpSecret);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2500);
    } catch (err) {
      console.error('Failed to copy key:', err);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      console.error('Google Sign-in error:', err);
      setError(err.message || 'Google Auth is currently unavailable. Please verify your connection or try again.');
      setLoading(false);
    }
  };

  const currentActiveEmail = resolveCurrentEmail();
  const otpauthUrl = totpSecret && currentActiveEmail ? getOtpAuthUrl(currentActiveEmail, totpSecret) : '';
  const isCodeComplete = digits.join('').length === 6;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 'calc(100vh - 100px)',
        padding: '20px 16px',
        boxSizing: 'border-box',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: step === 'totp' && isTotpSetup && currentActiveEmail ? '740px' : '460px',
          padding: '36px 32px',
          borderRadius: '24px',
          boxShadow: '0 24px 70px -15px rgba(0, 0, 0, 0.14), 0 0 0 1px var(--border-color)',
          transition: 'max-width 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <AnimatePresence mode="wait">
          {step === 'credentials' ? (
            <motion.div
              key="step-credentials"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '26px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    boxShadow: '0 8px 20px rgba(59, 130, 246, 0.3)',
                  }}
                >
                  <Sparkles size={22} />
                </div>
                <h2
                  style={{
                    fontSize: '1.75rem',
                    fontFamily: 'var(--font-heading)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    margin: 0,
                  }}
                >
                  <span>{isRegister ? 'Join' : 'Welcome to'}</span>
                  <TypewriterText text="AuraPrep" className="cosmic-text-gradient" />
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                  {isRegister
                    ? 'Join AuraPrep and start your customized preparation.'
                    : 'Log in to continue your path to higher GRE scores.'}
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    color: 'var(--accent-error)',
                    fontSize: '0.84rem',
                    marginBottom: '18px',
                    textAlign: 'center',
                  }}
                >
                  {error}
                </div>
              )}

              {/* Credentials Form */}
              <form onSubmit={handleCredentialsSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {isRegister && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Full Name
                    </label>
                    <div style={{ position: 'relative' }}>
                      <User
                        size={18}
                        style={{
                          position: 'absolute',
                          left: '16px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-muted)',
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Ajay Kumar"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '12px 16px 12px 46px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          outline: 'none',
                          fontSize: '0.92rem',
                        }}
                      />
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Email Address
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail
                      size={18}
                      style={{
                        position: 'absolute',
                        left: '16px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                      }}
                    />
                    <input
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px 12px 46px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        outline: 'none',
                        fontSize: '0.92rem',
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock
                      size={18}
                      style={{
                        position: 'absolute',
                        left: '16px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                      }}
                    />
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px 12px 46px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        outline: 'none',
                        fontSize: '0.92rem',
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                  style={{
                    width: '100%',
                    padding: '12px',
                    marginTop: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <span>{loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Continue to Authenticator'}</span>
                  <ArrowRight size={18} />
                </button>
              </form>

              {/* Divider */}
              <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0 16px', gap: '10px' }}>
                <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border-color)' }} />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>OR</span>
                <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border-color)' }} />
              </div>

              {/* Google Sign-in */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="btn btn-secondary"
                style={{
                  width: '100%',
                  padding: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path
                    d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.47h4.84c-.21 1.12-.84 2.07-1.79 2.7l2.78 2.16c1.63-1.5 2.57-3.71 2.57-6.49z"
                    fill="#4285F4"
                  />
                  <path
                    d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.78-2.16c-.77.52-1.75.83-2.92.83-2.25 0-4.15-1.52-4.83-3.57L1.39 12.8A8.99 8.99 0 009 18z"
                    fill="#34A853"
                  />
                  <path
                    d="M4.17 10.92A5.4 5.4 0 013.9 9c0-.67.11-1.32.32-1.92L1.39 5.2A8.99 8.99 0 001.39 12.8l2.78-1.88z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59C13.46.89 11.43 0 9 0 5.39 0 2.23 2.08 1.39 5.2l2.78 1.88c.68-2.05 2.58-3.5 4.83-3.5z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              {/* Mode Toggle */}
              <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.86rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {isRegister ? 'Already have an account? ' : "Don't have an account? "}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(!isRegister);
                    setError('');
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--accent-primary)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {isRegister ? 'Log In' : 'Sign Up'}
                </button>
              </div>
            </motion.div>
          ) : !currentActiveEmail ? (
            <motion.div
              key="step-loading"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                padding: '24px 8px',
              }}
            >
              <div
                style={{
                  background: 'rgba(59, 130, 246, 0.1)',
                  width: '54px',
                  height: '54px',
                  borderRadius: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary)',
                  marginBottom: '18px',
                }}
              >
                <RotateCw className="animate-spin" size={26} />
              </div>

              <h3
                style={{
                  fontSize: '1.25rem',
                  fontFamily: 'var(--font-heading)',
                  margin: '0 0 8px 0',
                  color: 'var(--text-primary)',
                  fontWeight: 700,
                }}
              >
                Connecting Security Session...
              </h3>

              <p
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.85rem',
                  margin: '0 0 24px 0',
                  lineHeight: 1.5,
                  maxWidth: '340px',
                }}
              >
                Synchronizing your account credentials with AuraPrep 2FA.
              </p>

              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setError('');
                  navigate('/login', { replace: true });
                }}
                className="btn btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.84rem',
                  padding: '10px 18px',
                  borderRadius: '10px',
                }}
              >
                <ArrowLeft size={14} />
                <span>Return to Login</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="step-totp"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              {/* CASE A: FIRST TIME SETUP ONLY (Shows QR Code pairing) */}
              {isTotpSetup ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                    gap: '28px',
                    alignItems: 'center',
                  }}
                >
                  {/* LEFT COLUMN: QR Code & Authenticator Pairing */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      background: 'var(--bg-secondary)',
                      padding: '22px 18px',
                      borderRadius: '18px',
                      border: '1px solid var(--border-color)',
                      textAlign: 'center',
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        background: 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        borderRadius: '999px',
                        color: '#10B981',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        marginBottom: '14px',
                      }}
                    >
                      <QrCode size={13} />
                      <span>First-Time Authenticator Setup</span>
                    </div>

                    {/* QR Code Container */}
                    <div
                      style={{
                        background: '#ffffff',
                        padding: '10px',
                        borderRadius: '14px',
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
                        border: '1px solid rgba(0, 0, 0, 0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {otpauthUrl ? (
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=4&data=${encodeURIComponent(
                            otpauthUrl
                          )}`}
                          alt={`Scan QR Code for ${currentActiveEmail}`}
                          width={140}
                          height={140}
                          style={{ display: 'block', borderRadius: '6px' }}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = `https://quickchart.io/qr?text=${encodeURIComponent(
                              otpauthUrl
                            )}&size=140`;
                          }}
                        />
                      ) : (
                        <div style={{ width: 140, height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: '0.8rem', color: '#666' }}>Loading QR...</span>
                        </div>
                      )}
                    </div>

                    <p
                      style={{
                        margin: '12px 0 6px',
                        fontSize: '0.78rem',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.4,
                      }}
                    >
                      Scan with <strong>Google Authenticator</strong>, <strong>Microsoft</strong>, or <strong>Authy</strong>.
                    </p>

                    <button
                      type="button"
                      onClick={() => setShowManualKey(!showManualKey)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent-primary)',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        marginTop: '4px',
                        padding: '4px',
                      }}
                    >
                      <KeyRound size={12} />
                      <span>{showManualKey ? 'Hide manual key' : "Can't scan QR? Use setup key"}</span>
                    </button>

                    {showManualKey && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{
                          marginTop: '10px',
                          width: '100%',
                          padding: '8px 10px',
                          background: 'var(--bg-primary)',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '6px',
                        }}
                      >
                        <code
                          style={{
                            fontSize: '0.75rem',
                            fontFamily: 'monospace',
                            letterSpacing: '0.08em',
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            userSelect: 'all',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {totpSecret}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopySecret}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            background: copiedKey ? '#10B981' : 'var(--bg-secondary)',
                            color: copiedKey ? '#fff' : 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '5px',
                            padding: '3px 8px',
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          {copiedKey ? <Check size={11} /> : <Copy size={11} />}
                          <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                        </button>
                      </motion.div>
                    )}
                  </div>

                  {/* RIGHT COLUMN: 6-Digit Segmented Input */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      padding: '8px 0',
                    }}
                  >
                    <div style={{ marginBottom: '20px' }}>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginBottom: '8px',
                        }}
                      >
                        <div
                          style={{
                            background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#fff',
                          }}
                        >
                          <ShieldCheck size={18} />
                        </div>
                        <h3
                          style={{
                            fontSize: '1.35rem',
                            fontFamily: 'var(--font-heading)',
                            margin: 0,
                            color: 'var(--text-primary)',
                            fontWeight: 700,
                          }}
                        >
                          Link Authenticator App
                        </h3>
                      </div>
                      <p
                        style={{
                          color: 'var(--text-secondary)',
                          fontSize: '0.82rem',
                          margin: 0,
                          lineHeight: 1.45,
                        }}
                      >
                        Scan the QR code once with Google Authenticator, then enter the 6-digit code shown for <strong>{currentActiveEmail}</strong>.
                      </p>
                    </div>

                    {error && (
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: '10px',
                          background: 'rgba(239, 68, 68, 0.08)',
                          border: '1px solid rgba(239, 68, 68, 0.2)',
                          color: 'var(--accent-error)',
                          fontSize: '0.82rem',
                          marginBottom: '16px',
                          lineHeight: 1.4,
                        }}
                      >
                        {error}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        triggerVerification();
                      }}
                      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
                    >
                      <div>
                        <label
                          style={{
                            display: 'block',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--text-muted)',
                            marginBottom: '10px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                          }}
                        >
                          Enter 6-Digit Code
                        </label>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            justifyContent: 'space-between',
                          }}
                        >
                          {digits.map((digit, idx) => (
                            <React.Fragment key={idx}>
                              <input
                                ref={(el) => {
                                  inputRefs.current[idx] = el;
                                }}
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={1}
                                value={digit}
                                onChange={(e) => handleDigitChange(idx, e.target.value)}
                                onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                                onPaste={handleDigitPaste}
                                style={{
                                  width: '44px',
                                  height: '52px',
                                  textAlign: 'center',
                                  fontSize: '1.45rem',
                                  fontWeight: 700,
                                  fontFamily: 'monospace',
                                  color: 'var(--text-primary)',
                                  background: 'var(--bg-secondary)',
                                  border: digit
                                    ? '2px solid var(--accent-primary)'
                                    : '1.5px solid var(--border-color)',
                                  borderRadius: '12px',
                                  outline: 'none',
                                  transition: 'all 0.15s ease',
                                  boxShadow: digit ? '0 0 0 3px rgba(59, 130, 246, 0.15)' : 'none',
                                }}
                              />
                              {idx === 2 && (
                                <span
                                  style={{
                                    fontSize: '1.2rem',
                                    fontWeight: 600,
                                    color: 'var(--text-muted)',
                                    userSelect: 'none',
                                  }}
                                >
                                  &ndash;
                                </span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <button
                          type="submit"
                          disabled={loading || !isCodeComplete}
                          className="btn btn-primary"
                          style={{
                            width: '100%',
                            padding: '13px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            fontSize: '0.92rem',
                            fontWeight: 600,
                            borderRadius: '12px',
                            opacity: isCodeComplete ? 1 : 0.6,
                          }}
                        >
                          <span>{loading ? 'Verifying...' : 'Link & Continue'}</span>
                          <ArrowRight size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setStep('credentials');
                            setError('');
                            setDigits(['', '', '', '', '', '']);
                            const url = new URL(window.location.href);
                            url.searchParams.delete('totp');
                            url.searchParams.delete('setup');
                            window.history.replaceState({}, '', url.pathname);
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-secondary)',
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            padding: '6px',
                          }}
                        >
                          <ArrowLeft size={14} />
                          <span>Cancel & back to login</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              ) : (
                /* CASE B: RETURNING LOGIN (No QR Code! Clean 6-digit code entry only) */
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                      width: '48px',
                      height: '48px',
                      borderRadius: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      boxShadow: '0 8px 20px rgba(16, 185, 129, 0.3)',
                      marginBottom: '16px',
                    }}
                  >
                    <ShieldCheck size={26} />
                  </div>

                  <h3
                    style={{
                      fontSize: '1.45rem',
                      fontFamily: 'var(--font-heading)',
                      margin: '0 0 8px 0',
                      color: 'var(--text-primary)',
                      fontWeight: 700,
                      textAlign: 'center',
                    }}
                  >
                    Two-Factor Authentication
                  </h3>

                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: '0.85rem',
                      margin: '0 0 24px 0',
                      textAlign: 'center',
                      lineHeight: 1.45,
                    }}
                  >
                    Enter the 6-digit rolling code from your authenticator app for <strong>{currentActiveEmail}</strong>.
                  </p>

                  {error && (
                    <div
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        background: 'rgba(239, 68, 68, 0.08)',
                        border: '1px solid rgba(239, 68, 68, 0.2)',
                        color: 'var(--accent-error)',
                        fontSize: '0.82rem',
                        marginBottom: '18px',
                        textAlign: 'center',
                        lineHeight: 1.4,
                      }}
                    >
                      {error}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      triggerVerification();
                    }}
                    style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '22px' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        justifyContent: 'center',
                      }}
                    >
                      {digits.map((digit, idx) => (
                        <React.Fragment key={idx}>
                          <input
                            ref={(el) => {
                              inputRefs.current[idx] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleDigitChange(idx, e.target.value)}
                            onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                            onPaste={handleDigitPaste}
                            style={{
                              width: '46px',
                              height: '54px',
                              textAlign: 'center',
                              fontSize: '1.5rem',
                              fontWeight: 700,
                              fontFamily: 'monospace',
                              color: 'var(--text-primary)',
                              background: 'var(--bg-secondary)',
                              border: digit
                                ? '2px solid var(--accent-primary)'
                                : '1.5px solid var(--border-color)',
                              borderRadius: '12px',
                              outline: 'none',
                              transition: 'all 0.15s ease',
                              boxShadow: digit ? '0 0 0 3px rgba(59, 130, 246, 0.15)' : 'none',
                            }}
                          />
                          {idx === 2 && (
                            <span
                              style={{
                                fontSize: '1.2rem',
                                fontWeight: 600,
                                color: 'var(--text-muted)',
                                userSelect: 'none',
                              }}
                            >
                              &ndash;
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <button
                        type="submit"
                        disabled={loading || !isCodeComplete}
                        className="btn btn-primary"
                        style={{
                          width: '100%',
                          padding: '13px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          fontSize: '0.92rem',
                          fontWeight: 600,
                          borderRadius: '12px',
                          opacity: isCodeComplete ? 1 : 0.6,
                        }}
                      >
                        <span>{loading ? 'Verifying...' : 'Verify & Sign In'}</span>
                        <ArrowRight size={18} />
                      </button>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setStep('credentials');
                            setError('');
                            setDigits(['', '', '', '', '', '']);
                            const url = new URL(window.location.href);
                            url.searchParams.delete('totp');
                            url.searchParams.delete('setup');
                            window.history.replaceState({}, '', url.pathname);
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-secondary)',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px',
                          }}
                        >
                          <ArrowLeft size={13} />
                          <span>Back to login</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsTotpSetup(true);
                            if (!totpSecret) {
                              const local = getLocalTOTP(currentActiveEmail);
                              const secret = local?.secret || generateTOTPSecret(20);
                              saveLocalTOTP(currentActiveEmail, secret, false);
                              setTotpSecret(secret);
                            }
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-muted)',
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px',
                          }}
                        >
                          <RotateCw size={12} />
                          <span>Re-link QR Code</span>
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
