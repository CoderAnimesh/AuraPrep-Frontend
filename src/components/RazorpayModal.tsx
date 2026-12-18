import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';
import {
  Sparkles,
  CheckCircle2,
  X,
  ShieldCheck,
  Zap,
  CreditCard,
  Check,
  AlertCircle,
  Loader2,
  Globe,
  Tag,
} from 'lucide-react';

interface RazorpayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  mode: 'vocab' | 'practice';
  initialPlan?: 'vocab_monthly' | 'vocab_yearly' | 'practice_pass';
  initialLanguage?: string;
  title?: string;
  subtitle?: string;
}

const AVAILABLE_LANGUAGES = [
  { code: 'hindi', label: 'Hindi', sublabel: 'हिन्दी', flag: '🇮🇳' },
  { code: 'english', label: 'English', sublabel: 'GRE Standard', flag: '🇬🇧' },
  { code: 'spanish', label: 'Spanish', sublabel: 'Español', flag: '🇪🇸' },
  { code: 'french', label: 'French', sublabel: 'Français', flag: '🇫🇷' },
  { code: 'german', label: 'German', sublabel: 'Deutsch', flag: '🇩🇪' },
  { code: 'japanese', label: 'Japanese', sublabel: '日本語', flag: '🇯🇵' },
];

export const RazorpayModal: React.FC<RazorpayModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  mode,
  initialPlan,
  initialLanguage,
  title,
  subtitle,
}) => {
  const { user, token, refreshUser } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<'vocab_monthly' | 'vocab_yearly' | 'practice_pass'>(
    initialPlan || (mode === 'vocab' ? 'vocab_monthly' : 'practice_pass')
  );
  const [selectedLanguage, setSelectedLanguage] = useState<string>(
    initialLanguage || 'english'
  );
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentSlipSent, setPaymentSlipSent] = useState<{
    invoiceNumber: string;
    message: string;
  } | null>(null);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountPercent: number;
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
    message: string;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const PLAN_PRICES: Record<string, number> = {
    vocab_monthly: 499,
    vocab_yearly: 2499,
    practice_pass: 1499,
  };

  // Parse user's active language subscriptions
  const unlockedMap = React.useMemo<Record<string, { plan: string; expiresAt: string }>>(() => {
    try {
      if (user?.unlockedLanguages) {
        return JSON.parse(user.unlockedLanguages);
      }
    } catch {
      // ignore invalid json
    }
    return {};
  }, [user?.unlockedLanguages]);

  const getLangSub = (langCode: string) => {
    const entry = unlockedMap[langCode.toLowerCase()];
    const expiresMs = entry?.expiresAt ? new Date(entry.expiresAt).getTime() : 0;
    const isActive = Boolean(expiresMs > Date.now());
    const remainingDays = isActive
      ? Math.min(30, Math.max(0, Math.ceil((expiresMs - Date.now()) / (1000 * 60 * 60 * 24))))
      : 0;
    return {
      isActive,
      plan: isActive ? entry.plan : null,
      isYearlyOwned: isActive && entry?.plan === 'yearly',
      isMonthlyOwned: isActive && entry?.plan === 'monthly',
      remainingDays,
    };
  };

  const currentLangSub = getLangSub(selectedLanguage);
  const allLanguagesYearlyOwned = AVAILABLE_LANGUAGES.every((l) => getLangSub(l.code).isYearlyOwned);
  const isCurrentPlanBlockedForLang =
    mode === 'vocab' &&
    (currentLangSub.isYearlyOwned || (selectedPlan === 'vocab_monthly' && currentLangSub.isMonthlyOwned));

  const upgradeCredit =
    mode === 'vocab' && selectedPlan === 'vocab_yearly' && currentLangSub.isMonthlyOwned
      ? Math.min(499, Math.round((499 * currentLangSub.remainingDays) / 30))
      : 0;

  const basePrice = PLAN_PRICES[selectedPlan] || (mode === 'vocab' ? (selectedPlan === 'vocab_yearly' ? 2499 : 499) : 1499);
  const priceAfterUpgrade = Math.max(1, basePrice - upgradeCredit);
  const discountAmount = appliedCoupon ? Math.round((priceAfterUpgrade * appliedCoupon.discountPercent) / 100) : 0;
  const finalPrice = Math.max(1, priceAfterUpgrade - discountAmount);

  // Re-calculate coupon discount if plan or upgrade credit changes
  useEffect(() => {
    if (appliedCoupon) {
      const newDiscount = Math.round((priceAfterUpgrade * appliedCoupon.discountPercent) / 100);
      setAppliedCoupon((prev) =>
        prev
          ? {
            ...prev,
            originalAmount: priceAfterUpgrade,
            discountAmount: newDiscount,
            finalAmount: Math.max(1, priceAfterUpgrade - newDiscount),
          }
          : null
      );
    }
  }, [selectedPlan, priceAfterUpgrade]);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    setCouponLoading(true);
    setCouponError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/payments/apply-coupon`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          couponCode: couponInput.trim().toUpperCase(),
          planType: selectedPlan,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Invalid coupon code.');
      }

      setAppliedCoupon({
        code: data.code,
        discountPercent: data.discountPercent,
        originalAmount: data.originalAmount,
        discountAmount: data.discountAmount,
        finalAmount: data.finalAmount,
        message: data.message,
      });
      setCouponInput('');
    } catch (err: any) {
      setCouponError(err.message || 'Failed to apply coupon.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  // Update selected language, plan, and reset confirmation state when modal opens/props change
  useEffect(() => {
    if (!isOpen) return;
    const requested = (initialLanguage || 'english').toLowerCase();
    if (mode === 'vocab' && getLangSub(requested).isYearlyOwned) {
      const firstAvailable = AVAILABLE_LANGUAGES.find((l) => !getLangSub(l.code).isYearlyOwned);
      setSelectedLanguage(firstAvailable ? firstAvailable.code : requested);
    } else {
      setSelectedLanguage(requested);
    }
  }, [initialLanguage, isOpen, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const targetPlan = initialPlan || (mode === 'vocab' ? 'vocab_monthly' : 'practice_pass');
    if (mode === 'vocab' && targetPlan === 'vocab_monthly' && getLangSub(selectedLanguage).isMonthlyOwned) {
      setSelectedPlan('vocab_yearly');
    } else {
      setSelectedPlan(targetPlan);
    }
  }, [initialPlan, mode, isOpen, selectedLanguage]);

  useEffect(() => {
    if (isOpen) {
      setPaymentSlipSent(null);
      setError(null);
      setLoading(false);
      setVerifying(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentLangObj = AVAILABLE_LANGUAGES.find((l) => l.code === selectedLanguage) || AVAILABLE_LANGUAGES[0];

  // Load Razorpay JS SDK dynamically
  const loadRazorpaySDK = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const existingScript = document.getElementById('razorpay-checkout-sdk');
      if (existingScript) {
        existingScript.onload = () => resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.id = 'razorpay-checkout-sdk';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    setLoading(true);
    setError(null);

    try {
      const isSDKLoaded = await loadRazorpaySDK();
      if (!isSDKLoaded) {
        throw new Error('Failed to load Razorpay Payment Gateway. Please check your internet connection.');
      }

      // Safe JSON parsing helper to prevent unexpected HTML DOCTYPE parse errors
      const parseJsonSafely = async (response: Response, _actionName: string) => {
        const text = await response.text();
        try {
          return JSON.parse(text);
        } catch {
          if (response.status === 502 || response.status === 503) {
            throw new Error('Backend server is waking up from idle (Render cold-start). Please wait 10 seconds and try again.');
          }
          if (response.status === 404) {
            throw new Error(`The payment API route was not found on the backend (${response.status}). Please check server deployment.`);
          }
          if (response.status === 401 || response.status === 403) {
            throw new Error('Your session expired. Please log in again to continue.');
          }
          throw new Error(`Server returned an unexpected response (${response.status} ${response.statusText}).`);
        }
      };

      // 1. Create Order on Backend with planType and chosen target language
      let orderRes: Response | null = null;
      let orderData: any = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          orderRes = await fetch(`${API_BASE_URL}/api/payments/create-order`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token || localStorage.getItem('token')}`,
            },
            body: JSON.stringify({
              planType: selectedPlan,
              language: mode === 'vocab' ? selectedLanguage : undefined,
              couponCode: appliedCoupon?.code,
            }),
          });

          orderData = await parseJsonSafely(orderRes, 'Order Creation');
          if (orderRes.ok) break;
        } catch (fetchErr: any) {
          if (attempt === 0 && (fetchErr.message?.includes('cold-start') || fetchErr.message?.includes('502') || fetchErr.message?.includes('503'))) {
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
          throw fetchErr;
        }
      }

      if (!orderRes || !orderRes.ok || !orderData) {
        throw new Error(orderData?.message || 'Failed to initialize payment order with server.');
      }

      const activeKey =
        orderData.keyId ||
        (import.meta.env.VITE_RAZORPAY_KEY_ID && import.meta.env.VITE_RAZORPAY_KEY_ID !== 'rzp_test_YOUR_KEY_ID'
          ? import.meta.env.VITE_RAZORPAY_KEY_ID
          : '');

      // 2. Configure Official Razorpay Checkout Options
      const options = {
        key: activeKey,
        amount: orderData.amount, // in paise
        currency: orderData.currency || 'INR',
        name: 'AuraPrep VocabHub',
        description:
          mode === 'vocab'
            ? `${selectedPlan === 'vocab_yearly' ? 'Yearly' : 'Monthly'} Access for ${currentLangObj.label}`
            : orderData.description || 'Access Plan Activation',
        order_id: orderData.orderId,
        prefill: {
          name: user?.name || 'AuraPrep Student',
          email: user?.email || '',
          contact: (user as any)?.phone || '9999999999',
        },
        notes: {
          planType: selectedPlan,
          language: selectedLanguage,
          userId: user?.id || '',
        },
        theme: {
          color: '#6366f1',
          backdrop_color: 'rgba(0, 0, 0, 0.75)',
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
          escape: true,
          backdropclose: false,
        },
        handler: async function (response: any) {
          setLoading(true);
          setVerifying(true);
          try {
            const verifyRes = await fetch(`${API_BASE_URL}/api/payments/verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token || localStorage.getItem('token')}`,
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id || orderData.orderId,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planType: selectedPlan,
                language: selectedLanguage,
                couponCode: appliedCoupon?.code,
              }),
            });

            const verifyData = await parseJsonSafely(verifyRes, 'Payment Verification');

            if (!verifyRes.ok) {
              throw new Error(verifyData.message || 'Payment signature verification failed.');
            }

            setPaymentSlipSent({
              invoiceNumber: verifyData.invoiceNumber || `INV-AP-${Date.now().toString().slice(-6)}`,
              message: verifyData.message || 'Payment verified! Your official payment slip has been dispatched to your email.',
            });
            setLoading(false);
            setVerifying(false);

            try {
              await refreshUser();
              if (onSuccess) onSuccess();
            } catch (refreshErr) {
              console.warn('[Razorpay] Post-payment refresh warning:', refreshErr);
            }
          } catch (err: any) {
            console.error('[Razorpay] Verification Error:', err);
            setError(err.message || 'Payment verification failed.');
          } finally {
            setLoading(false);
            setVerifying(false);
          }
        },
      };

      const rzp = new (window as any).Razorpay(options);

      rzp.on('payment.failed', function (resp: any) {
        console.warn('Razorpay payment failed:', resp.error);
        setError(resp.error?.description || 'Payment was cancelled or failed.');
        setLoading(false);
      });

      rzp.open();
    } catch (err: any) {
      console.error('[Razorpay Checkout Error]:', err);
      setError(err.message || 'Failed to start payment checkout.');
      setLoading(false);
    }
  };

  return (
    <div className="rzp-modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rzp-modal-card">
        {/* Top Accent Gradient Bar */}
        <div className="rzp-accent-bar" />

        {/* Close Button */}
        <button onClick={onClose} aria-label="Close" className="rzp-close-btn">
          <X size={18} />
        </button>

        <div className="rzp-modal-body">
          {/* Header */}
          <div className="rzp-modal-header">
            <div className="rzp-badge">
              <Sparkles size={13} />
              <span>Razorpay Verified Gateway</span>
            </div>
            <h2 className="rzp-modal-title">
              {title || (mode === 'vocab' ? 'Unlock VocabHub Plan' : 'Unlock Practice Area Access')}
            </h2>
            <p className="rzp-modal-subtitle">
              {subtitle ||
                (mode === 'vocab'
                  ? 'Choose your desired language and plan duration below.'
                  : 'Get instant lifetime access to Quant, Verbal, AWA & Data Interpretation practice.')}
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="rzp-error-banner">
              <AlertCircle size={18} className="rzp-error-icon" />
              <span>{error}</span>
            </div>
          )}

          {/* Payment Success & Official Slip Generated View */}
          {paymentSlipSent ? (
            <div style={{ textAlign: 'center', padding: '24px 12px 12px' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '20px',
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#10b981',
                  margin: '0 auto 16px',
                }}
              >
                <CheckCircle2 size={36} />
              </div>

              <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a', margin: '0 0 8px 0' }}>
                Payment Confirmed & Verified!
              </h3>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 12px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: '999px',
                  color: '#059669',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  marginBottom: '16px',
                }}
              >
                <span>Invoice: {paymentSlipSent.invoiceNumber}</span>
              </div>

              <p style={{ color: '#475569', fontSize: '0.9rem', lineHeight: 1.55, margin: '0 0 24px 0' }}>
                {mode === 'practice' ? (
                  <>
                    Your <strong>Practice Area Pass (Lifetime Access)</strong> is now unlocked! An official payment slip and tax invoice has been generated and dispatched to <strong>{user?.email}</strong> via Unitpost.
                  </>
                ) : (
                  <>
                    Your access to <strong>{currentLangObj.label} ({currentLangObj.sublabel})</strong> is now unlocked! An official payment slip and tax invoice has been generated and dispatched to <strong>{user?.email}</strong> via Unitpost.
                  </>
                )}
              </p>

              {appliedCoupon && (
                <div
                  style={{
                    background: 'rgba(16, 185, 129, 0.08)',
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    marginBottom: '16px',
                    fontSize: '0.85rem',
                    color: '#065f46',
                    fontWeight: 600,
                  }}
                >
                  Coupon Discount "{appliedCoupon.code}" Applied: -₹{discountAmount} ({appliedCoupon.discountPercent}% Off) itemized on your official invoice.
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setPaymentSlipSent(null);
                  onClose();
                }}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  padding: '13px',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  borderRadius: '12px',
                }}
              >
                {mode === 'practice' ? 'Continue to Practice Area' : `Start Learning ${currentLangObj.label} Now`}
              </button>
            </div>
          ) : (
            <>
              {/* Mode 1: VocabHub Plans */}
              {mode === 'vocab' && (
                <div className="rzp-vocab-container">
                  {/* Language Selection Section */}
                  <div className="rzp-language-section">
                    <label className="rzp-lang-label">
                      <Globe size={15} style={{ color: 'var(--accent-primary, #6366f1)' }} />
                      <span>Which language do you want to learn?</span>
                    </label>
                    <div className="rzp-language-grid">
                      {AVAILABLE_LANGUAGES.map((lang) => {
                        const sub = getLangSub(lang.code);
                        const isBlocked = sub.isYearlyOwned;
                        const isSelected = selectedLanguage === lang.code && !isBlocked;
                        return (
                          <div
                            key={lang.code}
                            onClick={() => {
                              if (isBlocked) return;
                              setSelectedLanguage(lang.code);
                              if (sub.isMonthlyOwned && selectedPlan === 'vocab_monthly') {
                                setSelectedPlan('vocab_yearly');
                              }
                            }}
                            title={
                              isBlocked
                                ? `${lang.label} Yearly plan is already active`
                                : sub.isMonthlyOwned
                                ? `Monthly active (${sub.remainingDays}d left) — upgrade to Yearly with ₹${Math.min(499, Math.round((499 * sub.remainingDays) / 30))} credit`
                                : `Select ${lang.label}`
                            }
                            className={`rzp-lang-chip ${isSelected ? 'active' : ''} ${isBlocked ? 'blocked' : ''}`}
                            style={
                              isBlocked
                                ? {
                                    opacity: 0.5,
                                    cursor: 'not-allowed',
                                    background: '#f1f5f9',
                                    borderColor: '#cbd5e1',
                                  }
                                : undefined
                            }
                          >
                            <span className="rzp-lang-flag">{lang.flag}</span>
                            <div className="rzp-lang-texts">
                              <span className="rzp-lang-title">{lang.label}</span>
                              <span className="rzp-lang-sub">
                                {isBlocked
                                  ? 'Yearly Active'
                                  : sub.isMonthlyOwned
                                  ? `Monthly (${sub.remainingDays}d left)`
                                  : lang.sublabel}
                              </span>
                            </div>
                            {isSelected && <Check size={14} className="rzp-lang-check" strokeWidth={3} />}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Plan Choice Cards */}
                  <div className="rzp-plans-group">
                    {/* Monthly Plan */}
                    <div
                      onClick={() => {
                        if (currentLangSub.isMonthlyOwned || currentLangSub.isYearlyOwned) return;
                        setSelectedPlan('vocab_monthly');
                      }}
                      className={`rzp-plan-card ${selectedPlan === 'vocab_monthly' && !currentLangSub.isMonthlyOwned && !currentLangSub.isYearlyOwned ? 'selected' : ''}`}
                      style={
                        currentLangSub.isMonthlyOwned || currentLangSub.isYearlyOwned
                          ? { opacity: 0.55, cursor: 'not-allowed', background: '#f8fafc' }
                          : undefined
                      }
                    >
                      <div className="rzp-plan-main">
                        <div className="rzp-plan-left">
                          <div className={`rzp-radio-circle ${selectedPlan === 'vocab_monthly' && !currentLangSub.isMonthlyOwned && !currentLangSub.isYearlyOwned ? 'checked' : ''}`}>
                            {selectedPlan === 'vocab_monthly' && !currentLangSub.isMonthlyOwned && !currentLangSub.isYearlyOwned && <Check size={13} strokeWidth={3} />}
                          </div>
                          <div>
                            <h4 className="rzp-plan-name">
                              Monthly Plan ({currentLangObj.label})
                              {(currentLangSub.isMonthlyOwned || currentLangSub.isYearlyOwned) && (
                                <span style={{ marginLeft: '8px', fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>
                                  • Already Active
                                </span>
                              )}
                            </h4>
                            <p className="rzp-plan-desc">
                              {currentLangSub.isMonthlyOwned
                                ? `Active (${currentLangSub.remainingDays} days remaining) — select Yearly below to upgrade with pro-rated credit`
                                : `30-day access to ${currentLangObj.label} Modules 1–5`}
                            </p>
                          </div>
                        </div>
                        <div className="rzp-plan-price-block">
                          <span className="rzp-price">₹499</span>
                          <span className="rzp-period">/ month</span>
                        </div>
                      </div>

                      <ul className="rzp-features-list">
                        <li>
                          <CheckCircle2 size={14} className="rzp-check-icon" />
                          <span>Unlocks {currentLangObj.label} Modules 1 to 5</span>
                        </li>
                        <li>
                          <CheckCircle2 size={14} className="rzp-check-icon" />
                          <span>30 Days Full Access for {currentLangObj.label}</span>
                        </li>
                        <li>
                          <CheckCircle2 size={14} className="rzp-check-icon" />
                          <span>Sentence Framing Tests & Audio</span>
                        </li>
                        <li>
                          <CheckCircle2 size={14} className="rzp-check-icon" />
                          <span>Renews automatically next month</span>
                        </li>
                      </ul>
                    </div>

                    {/* Yearly Plan */}
                    <div
                      onClick={() => {
                        if (currentLangSub.isYearlyOwned) return;
                        setSelectedPlan('vocab_yearly');
                      }}
                      className={`rzp-plan-card ${selectedPlan === 'vocab_yearly' && !currentLangSub.isYearlyOwned ? 'selected' : ''}`}
                      style={
                        currentLangSub.isYearlyOwned
                          ? { opacity: 0.55, cursor: 'not-allowed', background: '#f8fafc' }
                          : undefined
                      }
                    >
                      <div className="rzp-save-tag">
                        {currentLangSub.isMonthlyOwned
                          ? `Upgrade Credit: -₹${Math.min(499, Math.round((499 * currentLangSub.remainingDays) / 30))} (${currentLangSub.remainingDays}d left)`
                          : 'Best Value • Save 51%'}
                      </div>

                      <div className="rzp-plan-main">
                        <div className="rzp-plan-left">
                          <div className={`rzp-radio-circle ${selectedPlan === 'vocab_yearly' && !currentLangSub.isYearlyOwned ? 'checked' : ''}`}>
                            {selectedPlan === 'vocab_yearly' && !currentLangSub.isYearlyOwned && <Check size={13} strokeWidth={3} />}
                          </div>
                          <div>
                            <h4 className="rzp-plan-name">
                              Yearly Plan ({currentLangObj.label})
                              {currentLangSub.isYearlyOwned && (
                                <span style={{ marginLeft: '8px', fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>
                                  • Already Active
                                </span>
                              )}
                            </h4>
                            <p className="rzp-plan-desc">365-day access to ALL {currentLangObj.label} Modules 1–10</p>
                          </div>
                        </div>
                        <div className="rzp-plan-price-block">
                          {currentLangSub.isMonthlyOwned ? (
                            <>
                              <span style={{ fontSize: '0.82rem', textDecoration: 'line-through', color: '#94a3b8', marginRight: '6px' }}>₹2,499</span>
                              <span className="rzp-price highlight">
                                ₹{(2499 - Math.min(499, Math.round((499 * currentLangSub.remainingDays) / 30))).toLocaleString()}
                              </span>
                            </>
                          ) : (
                            <span className="rzp-price highlight">₹2,499</span>
                          )}
                          <span className="rzp-period">/ year</span>
                        </div>
                      </div>

                      <ul className="rzp-features-list">
                        <li>
                          <CheckCircle2 size={14} className="rzp-check-icon" />
                          <span>ALL Modules 1 to 10 Unlocked (Full Deck)</span>
                        </li>
                        <li>
                          <CheckCircle2 size={14} className="rzp-check-icon" />
                          <span>365 Days Unlimited Access for {currentLangObj.label}</span>
                        </li>
                        <li>
                          <CheckCircle2 size={14} className="rzp-check-icon" />
                          <span>Sentence Framing Exam & AI Analytics</span>
                        </li>
                        <li>
                          <CheckCircle2 size={14} className="rzp-check-icon" />
                          <span>Equivalent to only ₹245/month</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Mode 2: Practice Area Pass */}
              {mode === 'practice' && (
                <div className="rzp-practice-box">
                  <div className="rzp-practice-header">
                    <div>
                      <span className="rzp-practice-badge">One-Time Activation</span>
                      <h4 className="rzp-practice-title">Practice Area Pass</h4>
                    </div>
                    <div className="rzp-plan-price-block">
                      <span className="rzp-price highlight">₹1,499</span>
                      <span className="rzp-period">one-time</span>
                    </div>
                  </div>

                  <ul className="rzp-practice-list">
                    <li>
                      <CheckCircle2 size={15} className="rzp-check-icon" />
                      <span>Unlimited Quantitative Reasoning problem sets</span>
                    </li>
                    <li>
                      <CheckCircle2 size={15} className="rzp-check-icon" />
                      <span>Verbal Reasoning & Text Completion database</span>
                    </li>
                    <li>
                      <CheckCircle2 size={15} className="rzp-check-icon" />
                      <span>Analytical Writing (AWA) prompt evaluations</span>
                    </li>
                    <li>
                      <CheckCircle2 size={15} className="rzp-check-icon" />
                      <span>Data Interpretation & Charts analyzer</span>
                    </li>
                    <li>
                      <CheckCircle2 size={15} className="rzp-check-icon" />
                      <span>Permanent lifetime activation on your account</span>
                    </li>
                  </ul>
                </div>
              )}

              {/* Coupon Code Input & Live Pricing Breakdown */}
              <div className="rzp-coupon-section">
                {appliedCoupon ? (
                  <div className="rzp-coupon-applied-box">
                    <div className="rzp-coupon-applied-left">
                      <div className="rzp-coupon-applied-tag">
                        <Tag size={13} />
                        <span>{appliedCoupon.code}</span>
                      </div>
                      <div className="rzp-coupon-applied-texts">
                        <span className="rzp-coupon-applied-title">
                          {appliedCoupon.discountPercent}% Discount Applied!
                        </span>
                        <span className="rzp-coupon-applied-sub">
                          You save ₹{discountAmount.toLocaleString()} on this order
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="rzp-coupon-remove-btn"
                      title="Remove coupon"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <div className="rzp-coupon-input-wrap">
                    <div className="rzp-coupon-field">
                      <Tag size={15} className="rzp-coupon-icon" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
                        placeholder="Have a coupon code? (e.g. GRE330)"
                        className="rzp-coupon-input"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyCoupon();
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={couponLoading || !couponInput.trim()}
                        className="rzp-coupon-apply-btn"
                      >
                        {couponLoading ? <Loader2 size={13} className="rzp-spinner" /> : 'Apply'}
                      </button>
                    </div>
                    {couponError && <span className="rzp-coupon-error">{couponError}</span>}
                  </div>
                )}

                {/* Price Breakdown */}
                <div className="rzp-order-summary">
                  <div className="rzp-summary-row">
                    <span className="rzp-summary-label">
                      {mode === 'vocab'
                        ? selectedPlan === 'vocab_yearly'
                          ? `VocabHub 1-Year Pass (${currentLangObj.label})`
                          : `VocabHub 1-Month Pass (${currentLangObj.label})`
                        : 'Practice Area Lifetime Access'}
                    </span>
                    <span className={`rzp-summary-val ${appliedCoupon || upgradeCredit > 0 ? 'strikethrough' : ''}`}>
                      ₹{basePrice.toLocaleString()}
                    </span>
                  </div>

                  {upgradeCredit > 0 && (
                    <div className="rzp-summary-row discount">
                      <span className="rzp-summary-label">
                        Monthly Plan Credit ({currentLangSub.remainingDays} days remaining)
                      </span>
                      <span className="rzp-summary-val discount">-₹{upgradeCredit.toLocaleString()}</span>
                    </div>
                  )}

                  {appliedCoupon && (
                    <div className="rzp-summary-row discount">
                      <span className="rzp-summary-label">
                        Coupon Discount ({appliedCoupon.code} • {appliedCoupon.discountPercent}% OFF)
                      </span>
                      <span className="rzp-summary-val discount">-₹{discountAmount.toLocaleString()}</span>
                    </div>
                  )}

                  <div className="rzp-summary-row total">
                    <span className="rzp-summary-label">Total Amount Payable</span>
                    <span className="rzp-summary-val total">₹{finalPrice.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Pay Action Button */}
              <button
                onClick={handlePayment}
                disabled={loading || allLanguagesYearlyOwned || isCurrentPlanBlockedForLang}
                className="rzp-pay-button"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="rzp-spinner" />
                    <span>{verifying ? 'Verifying Payment & Generating Invoice...' : 'Opening Razorpay Secure Checkout...'}</span>
                  </>
                ) : allLanguagesYearlyOwned && mode === 'vocab' ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>All Languages Already Unlocked (Yearly)</span>
                  </>
                ) : isCurrentPlanBlockedForLang ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>Plan Already Active for {currentLangObj.label}</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={18} />
                    <span>
                      {upgradeCredit > 0
                        ? `Pay ₹${finalPrice.toLocaleString()} to Upgrade ${currentLangObj.label} (Saved ₹${(upgradeCredit + discountAmount).toLocaleString()})`
                        : appliedCoupon
                        ? `Pay ₹${finalPrice.toLocaleString()} (Save ₹${discountAmount.toLocaleString()})`
                        : mode === 'vocab'
                          ? selectedPlan === 'vocab_monthly'
                            ? `Pay ₹499 to Unlock ${currentLangObj.label} (30 Days)`
                            : `Pay ₹2,499 to Unlock ${currentLangObj.label} (365 Days)`
                          : 'Pay ₹1,499 via Razorpay'}
                    </span>
                  </>
                )}
              </button>

              {/* Security & Reassurance Footer */}
              <div className="rzp-modal-footer">
                <div className="rzp-footer-item">
                  <ShieldCheck size={14} className="rzp-footer-icon success" />
                  <span>256-Bit SSL Encrypted</span>
                </div>
                <span className="rzp-footer-dot">•</span>
                <div className="rzp-footer-item">
                  <Zap size={14} className="rzp-footer-icon warning" />
                  <span>Instant Language Activation</span>
                </div>
                <span className="rzp-footer-dot">•</span>
                <div className="rzp-footer-item">
                  <span>UPI / Cards / Netbanking / Wallets</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        .rzp-modal-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(15, 23, 42, 0.45);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: rzpFadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          box-sizing: border-box;
          overflow-y: auto;
        }

        @keyframes rzpFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .rzp-modal-card {
          position: relative;
          width: 100%;
          max-width: 580px;
          max-height: 92vh;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          box-shadow: 0 20px 50px -10px rgba(15, 23, 42, 0.18), 0 0 1px rgba(15, 23, 42, 0.1);
          overflow-y: auto;
          color: #0f172a;
          box-sizing: border-box;
          animation: rzpScaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes rzpScaleIn {
          from { transform: scale(0.96) translateY(10px); }
          to { transform: scale(1) translateY(0); }
        }

        .rzp-accent-bar {
          position: sticky;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #d97706, #f59e0b, #b45309);
          z-index: 10;
        }

        .rzp-close-btn {
          position: absolute;
          top: 18px;
          right: 18px;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          color: #64748b;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
          z-index: 20;
        }

        .rzp-close-btn:hover {
          background: #f1f5f9;
          color: #0f172a;
          transform: rotate(90deg);
        }

        .rzp-modal-body {
          padding: 24px 24px 22px 24px;
          box-sizing: border-box;
        }

        .rzp-modal-header {
          text-align: center;
          margin-bottom: 18px;
        }

        .rzp-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 9999px;
          background: rgba(217, 119, 6, 0.08);
          border: 1px solid rgba(217, 119, 6, 0.25);
          color: #b45309;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.02em;
          margin-bottom: 8px;
        }

        .rzp-modal-title {
          font-size: 1.55rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: #0f172a;
          margin: 0 0 6px 0;
          line-height: 1.25;
        }

        .rzp-modal-subtitle {
          color: #64748b;
          font-size: 0.86rem;
          margin: 0;
          line-height: 1.4;
        }

        .rzp-error-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
          padding: 12px 16px;
          border-radius: 12px;
          font-size: 0.84rem;
          margin-bottom: 16px;
        }

        .rzp-error-icon {
          color: #ef4444;
          flex-shrink: 0;
        }

        /* Language Selector in Modal */
        .rzp-language-section {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 14px 16px;
          margin-bottom: 16px;
          box-sizing: border-box;
        }

        .rzp-lang-label {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 0.82rem;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 10px;
        }

        .rzp-language-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }

        @media (max-width: 520px) {
          .rzp-language-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .rzp-lang-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border-radius: 10px;
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          cursor: pointer;
          transition: all 0.18s ease;
          position: relative;
        }

        .rzp-lang-chip:hover {
          border-color: #cbd5e1;
          background: #f1f5f9;
        }

        .rzp-lang-chip.active {
          border-color: #d97706;
          background: rgba(217, 119, 6, 0.08);
          box-shadow: 0 0 0 1px #d97706;
        }

        .rzp-lang-flag {
          font-size: 1.2rem;
          line-height: 1;
        }

        .rzp-lang-texts {
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .rzp-lang-title {
          font-size: 0.8rem;
          font-weight: 700;
          color: #0f172a;
          white-space: nowrap;
          text-overflow: ellipsis;
          overflow: hidden;
        }

        .rzp-lang-sub {
          font-size: 0.65rem;
          color: #64748b;
          white-space: nowrap;
          text-overflow: ellipsis;
          overflow: hidden;
        }

        .rzp-lang-check {
          margin-left: auto;
          color: #d97706;
          flex-shrink: 0;
        }

        .rzp-plans-group {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 18px;
        }

        .rzp-plan-card {
          position: relative;
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-radius: 14px;
          padding: 16px 18px;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          box-sizing: border-box;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
        }

        .rzp-plan-card:hover {
          border-color: #cbd5e1;
          background: #fafafa;
          transform: translateY(-1px);
        }

        .rzp-plan-card.selected {
          background: rgba(217, 119, 6, 0.04);
          border-color: #d97706;
          box-shadow: 0 4px 15px -3px rgba(217, 119, 6, 0.15);
        }

        .rzp-save-tag {
          position: absolute;
          top: -10px;
          right: 18px;
          background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
          color: #ffffff;
          font-size: 0.68rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          padding: 3px 10px;
          border-radius: 9999px;
          box-shadow: 0 2px 6px rgba(217, 119, 6, 0.3);
        }

        .rzp-plan-main {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .rzp-plan-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .rzp-radio-circle {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 2px solid #cbd5e1;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.2s ease;
        }

        .rzp-radio-circle.checked {
          border-color: #d97706;
          background: #d97706;
          color: #ffffff;
        }

        .rzp-plan-name {
          font-size: 0.98rem;
          font-weight: 700;
          margin: 0;
          color: #0f172a;
        }

        .rzp-plan-desc {
          font-size: 0.74rem;
          color: #64748b;
          margin: 2px 0 0 0;
        }

        .rzp-plan-price-block {
          text-align: right;
          flex-shrink: 0;
        }

        .rzp-price {
          font-size: 1.45rem;
          font-weight: 800;
          color: #0f172a;
        }

        .rzp-price.highlight {
          color: #d97706;
        }

        .rzp-period {
          font-size: 0.72rem;
          color: #64748b;
          display: block;
        }

        .rzp-features-list {
          list-style: none;
          margin: 12px 0 0 0;
          padding: 10px 0 0 0;
          border-top: 1px solid #f1f5f9;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }

        .rzp-features-list li {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          color: #334155;
        }

        .rzp-check-icon {
          color: #059669;
          flex-shrink: 0;
        }

        .rzp-practice-box {
          background: #f8fafc;
          border: 1.5px solid #e2e8f0;
          border-radius: 14px;
          padding: 18px 20px;
          margin-bottom: 20px;
          box-sizing: border-box;
        }

        .rzp-practice-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .rzp-practice-badge {
          display: inline-block;
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 2px 8px;
          border-radius: 6px;
          background: rgba(217, 119, 6, 0.1);
          color: #b45309;
          margin-bottom: 4px;
        }

        .rzp-practice-title {
          font-size: 1.25rem;
          font-weight: 700;
          margin: 0;
          color: #0f172a;
        }

        .rzp-practice-list {
          list-style: none;
          margin: 0;
          padding: 12px 0 0 0;
          border-top: 1px solid #e2e8f0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .rzp-practice-list li {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.82rem;
          color: #334155;
        }

        .rzp-pay-button {
          width: 100%;
          padding: 14px 20px;
          border-radius: 12px;
          background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
          color: #ffffff;
          font-size: 1rem;
          font-weight: 700;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          box-shadow: 0 4px 14px rgba(217, 119, 6, 0.3);
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .rzp-pay-button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(217, 119, 6, 0.4);
          filter: brightness(0.96);
        }

        .rzp-pay-button:active:not(:disabled) {
          transform: translateY(0);
        }

        .rzp-pay-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .rzp-spinner {
          animation: rzpSpin 1s linear infinite;
        }

        @keyframes rzpSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .rzp-modal-footer {
          margin-top: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
          font-size: 0.72rem;
          color: #64748b;
        }

        .rzp-footer-item {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .rzp-footer-icon.success {
          color: #059669;
        }

        .rzp-footer-icon.warning {
          color: #d97706;
        }

        .rzp-footer-dot {
          color: #cbd5e1;
        }

        /* Coupon Section Styles */
        .rzp-coupon-section {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 14px;
          margin-bottom: 16px;
        }

        .rzp-coupon-applied-box {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          border-radius: 10px;
          padding: 10px 14px;
          margin-bottom: 12px;
        }

        .rzp-coupon-applied-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .rzp-coupon-applied-tag {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: #059669;
          color: #ffffff;
          font-family: monospace;
          font-weight: 800;
          font-size: 0.82rem;
          padding: 4px 10px;
          border-radius: 6px;
          letter-spacing: 0.05em;
        }

        .rzp-coupon-applied-texts {
          display: flex;
          flex-direction: column;
        }

        .rzp-coupon-applied-title {
          font-size: 0.85rem;
          font-weight: 700;
          color: #065f46;
        }

        .rzp-coupon-applied-sub {
          font-size: 0.76rem;
          color: #047857;
        }

        .rzp-coupon-remove-btn {
          background: transparent;
          border: none;
          color: #059669;
          cursor: pointer;
          padding: 6px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          transition: background 0.15s ease;
        }

        .rzp-coupon-remove-btn:hover {
          background: #d1fae5;
          color: #047857;
        }

        .rzp-coupon-input-wrap {
          margin-bottom: 12px;
        }

        .rzp-coupon-field {
          display: flex;
          align-items: center;
          background: #ffffff;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 3px 5px 3px 12px;
          gap: 8px;
          transition: border-color 0.15s ease;
        }

        .rzp-coupon-field:focus-within {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
        }

        .rzp-coupon-icon {
          color: #94a3b8;
          flex-shrink: 0;
        }

        .rzp-coupon-input {
          flex: 1;
          border: none !important;
          background: transparent !important;
          font-size: 0.88rem !important;
          font-weight: 600 !important;
          color: #0f172a !important;
          outline: none !important;
          padding: 6px 0 !important;
          text-transform: uppercase;
        }

        .rzp-coupon-apply-btn {
          background: #0f172a;
          color: #ffffff;
          border: none;
          padding: 7px 15px;
          border-radius: 7px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          transition: opacity 0.15s ease;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .rzp-coupon-apply-btn:hover:not(:disabled) {
          opacity: 0.9;
        }

        .rzp-coupon-apply-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .rzp-coupon-error {
          display: block;
          font-size: 0.76rem;
          color: #dc2626;
          font-weight: 600;
          margin-top: 5px;
          padding-left: 4px;
        }

        .rzp-order-summary {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding-top: 10px;
          border-top: 1px dashed #e2e8f0;
        }

        .rzp-summary-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.84rem;
          color: #64748b;
        }

        .rzp-summary-val.strikethrough {
          text-decoration: line-through;
          color: #94a3b8;
        }

        .rzp-summary-row.discount {
          color: #059669;
          font-weight: 600;
        }

        .rzp-summary-val.discount {
          color: #059669;
          font-weight: 700;
        }

        .rzp-summary-row.total {
          font-size: 0.96rem;
          font-weight: 800;
          color: #0f172a;
          padding-top: 6px;
          border-top: 1px solid #e2e8f0;
          margin-top: 2px;
        }

        .rzp-summary-val.total {
          color: #6366f1;
          font-size: 1.12rem;
        }
      `}</style>
    </div>
  );
};

export default RazorpayModal;
