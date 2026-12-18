import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  User,
  Globe,
  Users,
  ShieldAlert,
  BadgeCheck,
  Check,
  Info,
  CreditCard,
  Clock,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  Zap,
  Calendar,
  Plus,
} from 'lucide-react';
import RazorpayModal from '../components/RazorpayModal';

const LANGUAGE_INFO_MAP: Record<string, { label: string; sublabel: string; flag: string }> = {
  hindi: { label: 'Hindi', sublabel: 'हिन्दी', flag: '🇮🇳' },
  english: { label: 'English', sublabel: 'GRE Standard', flag: '🇬🇧' },
  spanish: { label: 'Spanish', sublabel: 'Español', flag: '🇪🇸' },
  french: { label: 'French', sublabel: 'Français', flag: '🇫🇷' },
  german: { label: 'German', sublabel: 'Deutsch', flag: '🇩🇪' },
  japanese: { label: 'Japanese', sublabel: '日本語', flag: '🇯🇵' },
};

const getLangMeta = (langKey: string) => {
  const normalized = langKey.toLowerCase();
  return (
    LANGUAGE_INFO_MAP[normalized] || {
      label: langKey.charAt(0).toUpperCase() + langKey.slice(1),
      sublabel: 'Language Pack',
      flag: '🌐',
    }
  );
};

const POPULAR_COUNTRIES = [
  'India',
  'United States',
  'Canada',
  'United Kingdom',
  'Australia',
  'Germany',
  'France',
  'Japan',
  'China',
  'Brazil',
  'Pakistan',
  'Nigeria',
  'Bangladesh',
  'Saudi Arabia',
  'Turkey',
  'Other',
];

export const Settings: React.FC = () => {
  const { user, updateUsername, updateProfile, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  // Payment modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'vocab' | 'practice'>('vocab');
  const [paymentInitialPlan, setPaymentInitialPlan] = useState<
    'vocab_monthly' | 'vocab_yearly' | 'practice_pass' | undefined
  >(undefined);
  const [paymentInitialLang, setPaymentInitialLang] = useState<string | undefined>(undefined);

  // Profile forms
  const [selectedCountry, setSelectedCountry] = useState('');
  const [customCountry, setCustomCountry] = useState('');
  const [gender, setGender] = useState('');

  // Username form
  const [newUsername, setNewUsername] = useState('');

  // Status & Feedback
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [usernameSuccess, setUsernameSuccess] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [usernameLoading, setUsernameLoading] = useState(false);

  // Parse username lock status
  const [isUsernameLocked, setIsUsernameLocked] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState(0);

  useEffect(() => {
    if (user) {
      // Prefill country
      if (POPULAR_COUNTRIES.includes(user.country || '')) {
        setSelectedCountry(user.country || '');
      } else if (user.country) {
        setSelectedCountry('Other');
        setCustomCountry(user.country);
      }
      // Prefill gender
      setGender(user.gender || '');
      // Prefill username
      setNewUsername(user.username || '');

      // Check username limit (30 days lock)
      if (user.lastUsernameChangedAt) {
        const lastChanged = new Date(user.lastUsernameChangedAt);
        const nextAllowed = new Date(lastChanged.getTime() + 30 * 24 * 60 * 60 * 1000);
        const now = new Date();

        if (now < nextAllowed) {
          setIsUsernameLocked(true);
          const diffMs = nextAllowed.getTime() - now.getTime();
          const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          setDaysRemaining(diffDays);
        } else {
          setIsUsernameLocked(false);
        }
      } else {
        setIsUsernameLocked(false);
      }
    }
  }, [user]);

  // Calculate Subscription Days Remaining
  const getPlanDaysRemaining = (expiryDateStr: string | null | undefined): number | null => {
    if (!expiryDateStr) return null;
    const expiry = new Date(expiryDateStr).getTime();
    if (isNaN(expiry)) return null;
    const now = Date.now();
    const diffMs = expiry - now;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  const unlockedLanguagesMap = React.useMemo<Record<string, { plan: string; expiresAt: string }>>(() => {
    try {
      if (user && user.unlockedLanguages) {
        return JSON.parse(user.unlockedLanguages);
      }
    } catch (e) {}
    return {};
  }, [user]);

  const languageEntries = Object.entries(unlockedLanguagesMap);

  const activeLanguagesList = languageEntries.filter(([_, data]) => {
    return data && data.expiresAt && new Date(data.expiresAt).getTime() > Date.now();
  });

  // Calculate language-specific expiries
  const expiringSoonLangs = languageEntries
    .map(([lang, data]) => ({ lang, days: getPlanDaysRemaining(data.expiresAt), plan: data.plan }))
    .filter((item) => item.days !== null && item.days <= 5 && item.days > 0);

  const expiredLangs = languageEntries
    .map(([lang, data]) => ({ lang, days: getPlanDaysRemaining(data.expiresAt), plan: data.plan }))
    .filter((item) => item.days !== null && item.days <= 0);

  const planDaysRemaining = user?.vocabExpiresAt ? getPlanDaysRemaining(user.vocabExpiresAt) : null;
  const isPlanExpiringSoon =
    expiringSoonLangs.length > 0 || (planDaysRemaining !== null && planDaysRemaining <= 5 && planDaysRemaining > 0);
  const isPlanExpired =
    (languageEntries.length > 0 &&
      languageEntries.every(([_, d]) => {
        const days = getPlanDaysRemaining(d.expiresAt);
        return days !== null && days <= 0;
      })) ||
    (languageEntries.length === 0 && planDaysRemaining !== null && planDaysRemaining <= 0);

  const hasVocabPlan = (user?.vocabPlanType && user.vocabPlanType !== 'none') || languageEntries.length > 0;
  const isPracticeUnlocked = user?.practiceAccess === 1;

  const handleOpenPayment = (
    mode: 'vocab' | 'practice',
    plan?: 'vocab_monthly' | 'vocab_yearly' | 'practice_pass',
    lang?: string
  ) => {
    setPaymentMode(mode);
    setPaymentInitialPlan(plan);
    setPaymentInitialLang(lang);
    setIsPaymentModalOpen(true);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess(false);
    setProfileError(null);

    const countryVal = selectedCountry === 'Other' ? customCountry.trim() : selectedCountry;
    if (!countryVal) {
      setProfileError('Country selection is required.');
      return;
    }
    if (!gender) {
      setProfileError('Gender selection is required.');
      return;
    }

    setProfileLoading(true);
    try {
      await updateProfile(countryVal, gender);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err.message || 'Failed to update profile details.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsernameSuccess(false);
    setUsernameError(null);

    const usernameRegex = /^[a-zA-Z._]+$/;
    if (!newUsername.trim()) {
      setUsernameError('Username is required.');
      return;
    }
    if (!usernameRegex.test(newUsername)) {
      setUsernameError('Username can only contain letters, underscores (_), and periods (.).');
      return;
    }

    setUsernameLoading(true);
    try {
      await updateUsername(newUsername.trim().toLowerCase());
      setUsernameSuccess(true);
      setTimeout(() => setUsernameSuccess(false), 3000);
    } catch (err: any) {
      setUsernameError(err.message || 'Failed to update username.');
    } finally {
      setUsernameLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '840px' }}>
      <div>
        <h1 style={{ fontSize: '2.25rem', marginBottom: '8px' }}>Settings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Manage your membership plans, profile credentials, usernames, and themes.
        </p>
      </div>

      {/* Main Settings Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Section 0: Subscription & Current Plan */}
        <div
          className="glass-panel"
          style={{
            padding: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '22px',
            position: 'relative',
            border: isPlanExpiringSoon
              ? '1.5px solid rgba(245, 158, 11, 0.5)'
              : '1px solid var(--border-color)',
          }}
        >
          {/* Card Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3
                style={{
                  fontSize: '1.3rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: 'var(--text-primary)',
                  marginBottom: '4px',
                }}
              >
                <CreditCard size={22} style={{ color: 'var(--accent-primary)' }} />
                Subscription & Current Plan
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                Manage your active subscription plan, expiration schedule, and renewal status.
              </p>
            </div>

            {/* Overall Status Pill */}
            {hasVocabPlan && !isPlanExpired ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: isPlanExpiringSoon ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                  border: isPlanExpiringSoon
                    ? '1px solid rgba(245, 158, 11, 0.5)'
                    : '1px solid rgba(16, 185, 129, 0.4)',
                  color: isPlanExpiringSoon ? '#fbbf24' : '#34d399',
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: isPlanExpiringSoon ? '#fbbf24' : '#34d399',
                    boxShadow: isPlanExpiringSoon ? '0 0 8px #fbbf24' : '0 0 8px #34d399',
                  }}
                />
                {isPlanExpiringSoon
                  ? planDaysRemaining === 1
                    ? 'Expiring in 1 Day'
                    : `Expiring in ${planDaysRemaining} Days`
                  : 'Active Plan'}
              </div>
            ) : isPlanExpired ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#f87171',
                }}
              >
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }} />
                Expired
              </div>
            ) : (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: 'var(--text-secondary)',
                }}
              >
                Free Tier
              </div>
            )}
          </div>

          {/* 5-Day Expiry Urgent Warning Banner */}
          {isPlanExpiringSoon && (
            <div
              style={{
                background: 'rgba(245, 158, 11, 0.12)',
                border: '1.5px solid rgba(245, 158, 11, 0.4)',
                borderRadius: 'var(--radius-md)',
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Clock size={22} style={{ color: theme === 'light' ? '#d97706' : '#fbbf24', flexShrink: 0 }} />
                <div>
                  <div style={{ color: theme === 'light' ? '#b45309' : '#fbbf24', fontWeight: 700, fontSize: '0.92rem' }}>
                    {expiringSoonLangs.length > 0
                      ? `${getLangMeta(expiringSoonLangs[0].lang).label} Plan Expiring in ${
                          expiringSoonLangs[0].days === 1 ? '1 Day' : `${expiringSoonLangs[0].days} Days`
                        }!`
                      : `Plan Expiring in ${planDaysRemaining === 1 ? '1 Day' : `${planDaysRemaining} Days`}!`}
                  </div>
                  <div style={{ color: theme === 'light' ? '#78350f' : '#cbd5e1', fontSize: '0.82rem', marginTop: '2px' }}>
                    {expiringSoonLangs.length > 0
                      ? `Renew your ${getLangMeta(expiringSoonLangs[0].lang).label} plan via Razorpay to avoid losing access to its vocabulary modules and quizzes.`
                      : 'Renew now via Razorpay to avoid losing access to all English modules, foreign language decks, and sentence exams.'}
                  </div>
                </div>
              </div>
              <button
                onClick={() =>
                  expiringSoonLangs.length > 0
                    ? handleOpenPayment(
                        'vocab',
                        expiringSoonLangs[0].plan === 'yearly' ? 'vocab_yearly' : 'vocab_monthly',
                        expiringSoonLangs[0].lang
                      )
                    : handleOpenPayment('vocab')
                }
                className="btn btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  border: 'none',
                  padding: '8px 18px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 15px rgba(245, 158, 11, 0.35)',
                }}
              >
                Renew Now
              </button>
            </div>
          )}

          {/* Expired Alert Banner */}
          {isPlanExpired && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1.5px solid rgba(239, 68, 68, 0.4)',
                borderRadius: 'var(--radius-md)',
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <AlertTriangle size={22} style={{ color: '#ef4444', flexShrink: 0 }} />
                <div>
                  <div style={{ color: theme === 'light' ? '#b91c1c' : '#ef4444', fontWeight: 700, fontSize: '0.92rem' }}>
                    {expiredLangs.length > 0
                      ? `${getLangMeta(expiredLangs[0].lang).label} subscription has expired!`
                      : 'Your subscription has expired!'}
                  </div>
                  <div style={{ color: theme === 'light' ? '#7f1d1d' : '#cbd5e1', fontSize: '0.82rem', marginTop: '2px' }}>
                    Reactivate your plan to unlock your modules and continue your prep without interruption.
                  </div>
                </div>
              </div>
              <button
                onClick={() =>
                  expiredLangs.length > 0
                    ? handleOpenPayment(
                        'vocab',
                        expiredLangs[0].plan === 'yearly' ? 'vocab_yearly' : 'vocab_monthly',
                        expiredLangs[0].lang
                      )
                    : handleOpenPayment('vocab')
                }
                className="btn btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  border: 'none',
                  padding: '8px 18px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 15px rgba(239, 68, 68, 0.35)',
                }}
              >
                Reactivate Plan
              </button>
            </div>
          )}

          {/* Plan Details Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
            }}
          >
            {/* VocabHub Plan Box */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={16} style={{ color: 'var(--accent-primary)' }} />
                    <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)', fontWeight: 700 }}>
                      VocabHub Status
                    </span>
                  </div>
                  {languageEntries.length > 0 && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background: activeLanguagesList.length > 0 ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        color: activeLanguagesList.length > 0 ? (theme === 'light' ? '#15803d' : '#4ade80') : (theme === 'light' ? '#b91c1c' : '#f87171'),
                        border: activeLanguagesList.length > 0 ? '1px solid rgba(34, 197, 94, 0.35)' : '1px solid rgba(239, 68, 68, 0.35)',
                      }}
                    >
                      {activeLanguagesList.length} Active {activeLanguagesList.length === 1 ? 'Language' : 'Languages'}
                    </span>
                  )}
                </div>

                <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  {languageEntries.length > 0 ? 'Language Subscriptions' : user?.vocabPlanType === 'yearly' ? 'VocabHub Premium (Yearly)' : user?.vocabPlanType === 'monthly' ? 'VocabHub Premium (Monthly)' : 'Free Starter Plan'}
                </h4>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', margin: '0 0 12px 0', lineHeight: 1.45 }}>
                  {languageEntries.length > 0
                    ? 'Individual language plans, unlocked module access, and renewal schedules:'
                    : hasVocabPlan && !isPlanExpired
                    ? 'Active subscription unlocked for your chosen language(s).'
                    : 'Free access limited to English Module 1. Upgrade to unlock any language and its modules.'}
                </p>

                {/* If language subscriptions exist: render each separately */}
                {languageEntries.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {languageEntries.map(([langKey, data]) => {
                      const meta = getLangMeta(langKey);
                      const days = getPlanDaysRemaining(data.expiresAt);
                      const isExpired = days !== null && days <= 0;
                      const isSoon = days !== null && days <= 5 && days > 0;
                      const isYearly = data.plan === 'yearly';

                      return (
                        <div
                          key={langKey}
                          style={{
                            background: theme === 'light' ? '#f8fafc' : 'rgba(0, 0, 0, 0.32)',
                            border: isExpired
                              ? '1px solid rgba(239, 68, 68, 0.45)'
                              : isSoon
                              ? '1px solid rgba(245, 158, 11, 0.55)'
                              : theme === 'light'
                              ? '1px solid #e2e8f0'
                              : '1px solid rgba(99, 102, 241, 0.22)',
                            borderRadius: '10px',
                            padding: '12px 14px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                          }}
                        >
                          {/* Language Header & Renew Action */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span style={{ fontSize: '1.45rem', lineHeight: 1 }}>{meta.flag}</span>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-primary)' }}>
                                    {meta.label}
                                  </span>
                                  <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                                    • {meta.sublabel}
                                  </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                                  <span
                                    style={{
                                      fontSize: '0.7rem',
                                      padding: '2px 7px',
                                      borderRadius: '5px',
                                      fontWeight: 700,
                                      background: isYearly ? 'rgba(56, 189, 248, 0.16)' : 'rgba(168, 85, 247, 0.16)',
                                      color: isYearly ? (theme === 'light' ? '#0369a1' : '#38bdf8') : (theme === 'light' ? '#7e22ce' : '#c084fc'),
                                      border: isYearly ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(168, 85, 247, 0.35)',
                                    }}
                                  >
                                    {isYearly ? 'Yearly (365d)' : 'Monthly (30d)'}
                                  </span>
                                  <span style={{ fontSize: '0.72rem', color: theme === 'light' ? '#475569' : '#94a3b8', fontWeight: 500 }}>
                                    {isYearly ? 'Modules 1–10 Unlocked' : 'Modules 1–5 Unlocked'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() => handleOpenPayment('vocab', isYearly ? 'vocab_yearly' : 'vocab_monthly', langKey)}
                              className="btn"
                              style={{
                                padding: '5px 12px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                borderRadius: '6px',
                                background: isExpired
                                  ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
                                  : isSoon
                                  ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                                  : theme === 'light'
                                  ? 'rgba(99, 102, 241, 0.12)'
                                  : 'rgba(99, 102, 241, 0.16)',
                                color: isExpired || isSoon ? '#ffffff' : theme === 'light' ? '#4338ca' : '#c7d2fe',
                                border: isExpired || isSoon ? 'none' : '1px solid rgba(99, 102, 241, 0.35)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                                flexShrink: 0,
                              }}
                            >
                              <CreditCard size={12} />
                              <span>{isExpired ? 'Reactivate' : isSoon ? 'Renew' : 'Extend'}</span>
                            </button>
                          </div>

                          {/* Language Expiration and Status Row */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '8px',
                              paddingTop: '8px',
                              borderTop: theme === 'light' ? '1px solid #e2e8f0' : '1px solid rgba(255, 255, 255, 0.05)',
                              fontSize: '0.76rem',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--text-secondary)' }}>
                              <Calendar size={12} style={{ color: 'var(--text-secondary)' }} />
                              <span>
                                Expires:{' '}
                                <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                                  {data.expiresAt
                                    ? new Date(data.expiresAt).toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : 'Active'}
                                </strong>
                              </span>
                            </div>

                            <div
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '5px',
                                background: isExpired
                                  ? 'rgba(239, 68, 68, 0.15)'
                                  : isSoon
                                  ? 'rgba(245, 158, 11, 0.15)'
                                  : 'rgba(34, 197, 94, 0.12)',
                                color: isExpired
                                  ? (theme === 'light' ? '#b91c1c' : '#f87171')
                                  : isSoon
                                  ? (theme === 'light' ? '#b45309' : '#fbbf24')
                                  : (theme === 'light' ? '#15803d' : '#4ade80'),
                                border: isExpired
                                  ? '1px solid rgba(239, 68, 68, 0.3)'
                                  : isSoon
                                  ? '1px solid rgba(245, 158, 11, 0.3)'
                                  : '1px solid rgba(34, 197, 94, 0.25)',
                              }}
                            >
                              {isExpired
                                ? 'Expired'
                                : isSoon
                                ? `⚠️ ${days} ${days === 1 ? 'Day' : 'Days'} Remaining`
                                : `✓ ${days} ${days === 1 ? 'Day' : 'Days'} Remaining`}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Fallback for users without specific language entries */
                  <div
                    style={{
                      background: theme === 'light' ? '#f8fafc' : 'rgba(0, 0, 0, 0.25)',
                      border: theme === 'light' ? '1px solid #e2e8f0' : 'none',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Expiration Date:</span>
                      <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {user?.vocabExpiresAt
                          ? new Date(user.vocabExpiresAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'No active plan'}
                      </span>
                    </div>

                    {planDaysRemaining !== null && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Time Remaining:</span>
                        <span
                          style={{
                            fontWeight: 700,
                            color: isPlanExpiringSoon
                              ? '#fbbf24'
                              : isPlanExpired
                              ? '#f87171'
                              : 'var(--accent-primary)',
                          }}
                        >
                          {isPlanExpired
                            ? 'Expired'
                            : planDaysRemaining === 1
                            ? '1 Day Remaining'
                            : `${planDaysRemaining} Days Remaining`}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Button */}
              {languageEntries.length > 0 ? (
                <button
                  onClick={() => handleOpenPayment('vocab')}
                  className="btn btn-secondary"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    fontSize: '0.86rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    marginTop: '8px',
                    border: '1px dashed rgba(99, 102, 241, 0.45)',
                    color: theme === 'light' ? '#4338ca' : '#c7d2fe',
                  }}
                >
                  <Plus size={15} />
                  <span>Unlock Another Language / Plan</span>
                </button>
              ) : (
                <button
                  onClick={() => handleOpenPayment('vocab', user?.vocabPlanType === 'yearly' ? 'vocab_yearly' : 'vocab_monthly')}
                  className="btn btn-primary"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    fontSize: '0.88rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <CreditCard size={15} />
                  <span>{hasVocabPlan && !isPlanExpired ? 'Renew / Extend Subscription' : 'Upgrade to VocabHub Premium'}</span>
                </button>
              )}
            </div>

            {/* Practice Area Pass Box */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <Zap size={16} style={{ color: '#a855f7' }} />
                  <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)', fontWeight: 700 }}>
                    Practice Area Status
                  </span>
                </div>

                <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Practice Area Pass
                </h4>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', margin: 0, lineHeight: 1.45 }}>
                  {isPracticeUnlocked
                    ? 'Lifetime access unlocked for Quantitative Reasoning, Verbal Reasoning, AWA, and Data Interpretation.'
                    : 'Unlimited questions for Quant, Verbal, AWA writing prompt evaluations, and Charts analyzer.'}
                </p>
              </div>

              {/* Access Status Info */}
              <div
                style={{
                  background: theme === 'light' ? '#f8fafc' : 'rgba(0, 0, 0, 0.25)',
                  border: theme === 'light' ? '1px solid #e2e8f0' : 'none',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  fontSize: '0.82rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Access Status:</span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: isPracticeUnlocked ? (theme === 'light' ? '#047857' : '#34d399') : 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    {isPracticeUnlocked ? (
                      <>
                        <CheckCircle2 size={14} style={{ color: theme === 'light' ? '#047857' : '#34d399' }} /> Lifetime Unlocked
                      </>
                    ) : (
                      'Locked'
                    )}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Expiration:</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {isPracticeUnlocked ? 'Never (Lifetime Access)' : 'Activation Required'}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              {isPracticeUnlocked ? (
                <div
                  style={{
                    padding: '10px',
                    textAlign: 'center',
                    fontSize: '0.84rem',
                    color: theme === 'light' ? '#047857' : '#34d399',
                    fontWeight: 700,
                    background: 'rgba(16, 185, 129, 0.08)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                  }}
                >
                  ✓ Lifetime Pass Active
                </div>
              ) : (
                <button
                  onClick={() => handleOpenPayment('practice', 'practice_pass')}
                  className="btn btn-secondary"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    fontSize: '0.88rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    borderColor: 'rgba(168, 85, 247, 0.4)',
                    color: theme === 'light' ? '#6d28d9' : '#c084fc',
                  }}
                >
                  <CreditCard size={15} />
                  <span>Unlock Practice Pass (₹1,499)</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Section 1: Username Setup */}
        <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3
              style={{
                fontSize: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: 'var(--text-primary)',
                marginBottom: '6px',
              }}
            >
              <User size={20} style={{ color: 'var(--accent-primary)' }} />
              Username Management
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Your unique username is displayed across the platform instead of your original name. It can only be changed once every 30 days.
            </p>
          </div>

          {isUsernameLocked && (
            <div
              style={{
                background: 'rgba(234, 179, 8, 0.08)',
                border: '1px solid rgba(234, 179, 8, 0.2)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                fontSize: '0.85rem',
                color: 'var(--accent-warning)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                lineHeight: 1.4,
              }}
            >
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Username Locked:</strong> You updated your username recently. You will be able to edit it again in{' '}
                <strong>
                  {daysRemaining} day{daysRemaining > 1 ? 's' : ''}
                </strong>
                .
              </div>
            </div>
          )}

          {usernameSuccess && (
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                fontSize: '0.85rem',
                color: 'var(--accent-success)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Check size={18} />
              Username updated successfully!
            </div>
          )}

          {usernameError && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                fontSize: '0.85rem',
                color: 'var(--accent-error)',
              }}
            >
              ⚠️ {usernameError}
            </div>
          )}

          <form onSubmit={handleUsernameSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Username</label>
              <input
                type="text"
                disabled={isUsernameLocked || usernameLoading}
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="Unique username..."
                style={{
                  background: isUsernameLocked ? 'rgba(255, 255, 255, 0.01)' : 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 16px',
                  color: isUsernameLocked ? 'var(--text-muted)' : 'var(--text-primary)',
                  cursor: isUsernameLocked ? 'not-allowed' : 'text',
                  outline: 'none',
                  fontSize: '0.95rem',
                }}
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                Only alphabets, underscores (_), and periods (.) are allowed.
              </span>
            </div>

            {!isUsernameLocked && (
              <button
                type="submit"
                disabled={usernameLoading || newUsername === user?.username}
                className="btn btn-primary"
                style={{ alignSelf: 'flex-start', padding: '10px 20px', fontSize: '0.9rem' }}
              >
                {usernameLoading ? 'Saving...' : 'Update Username'}
              </button>
            )}
          </form>
        </div>

        {/* Section 2: Personal Profile Details */}
        <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3
              style={{
                fontSize: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: 'var(--text-primary)',
                marginBottom: '6px',
              }}
            >
              <BadgeCheck size={20} style={{ color: 'var(--accent-primary)' }} />
              Profile Details
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Update your region and gender attributes. Changing these does not affect login.
            </p>
          </div>

          {profileSuccess && (
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                fontSize: '0.85rem',
                color: 'var(--accent-success)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Check size={18} />
              Profile details updated successfully!
            </div>
          )}

          {profileError && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                fontSize: '0.85rem',
                color: 'var(--accent-error)',
              }}
            >
              ⚠️ {profileError}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Email Address (ReadOnly) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Registered Email</label>
              <input
                type="text"
                disabled
                value={user?.email || ''}
                style={{
                  background: 'rgba(255, 255, 255, 0.01)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 16px',
                  color: 'var(--text-muted)',
                  cursor: 'not-allowed',
                  fontSize: '0.95rem',
                }}
              />
              <span
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--accent-success)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Info size={12} /> Email identity cannot be changed.
              </span>
            </div>

            {/* Country selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Globe size={16} style={{ color: 'var(--accent-primary)' }} />
                Country
              </label>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 16px',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  fontSize: '0.95rem',
                }}
              >
                <option value="" disabled>
                  -- Select Country --
                </option>
                {POPULAR_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {selectedCountry === 'Other' && (
                <input
                  type="text"
                  value={customCountry}
                  onChange={(e) => setCustomCountry(e.target.value)}
                  placeholder="Type your country name..."
                  required
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px 16px',
                    color: 'var(--text-primary)',
                    outline: 'none',
                    fontSize: '0.95rem',
                    marginTop: '6px',
                  }}
                />
              )}
            </div>

            {/* Gender Selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Users size={16} style={{ color: 'var(--accent-primary)' }} />
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 16px',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  fontSize: '0.95rem',
                }}
              >
                <option value="" disabled>
                  -- Select Gender --
                </option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Non-Binary">Non-Binary</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={profileLoading}
              className="btn btn-primary"
              style={{ alignSelf: 'flex-start', padding: '10px 20px', fontSize: '0.9rem' }}
            >
              {profileLoading ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>

        {/* Section 3: Preference Toggling */}
        <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '6px' }}>Theme Preference</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Switch the site between Light and Dark interface modes.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={() => {
                if (theme === 'light') toggleTheme();
              }}
              className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '10px 24px', fontSize: '0.9rem' }}
            >
              🌙 Dark Mode
            </button>
            <button
              onClick={() => {
                if (theme === 'dark') toggleTheme();
              }}
              className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '10px 24px', fontSize: '0.9rem' }}
            >
              ☀️ Light Mode
            </button>
          </div>
        </div>
      </div>

      {/* Razorpay Checkout Modal for Settings */}
      <RazorpayModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        mode={paymentMode}
        initialPlan={paymentInitialPlan}
        initialLanguage={paymentInitialLang}
        onSuccess={async () => {
          await refreshUser();
        }}
      />
    </div>
  );
};

export default Settings;
