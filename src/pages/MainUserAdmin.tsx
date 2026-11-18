import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  Tag,
  Sparkles,
  Calendar,
  Percent,
  PlusCircle,
  Copy,
  Check,
  Trash2,
  ToggleLeft,
  ToggleRight,
  TrendingUp,
  Users,
  DollarSign,
  AlertTriangle,
  ArrowRight,
  Lock,
  LogOut,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';

const SUPERUSER_EMAIL = 'animeshpathak78@gmail.com';

interface Coupon {
  id: string;
  code: string;
  description: string;
  discountPercent: number;
  startDate: string;
  endDate: string;
  maxUses: number;
  usedCount: number;
  isActive: number;
  createdBy: string;
  createdAt: string;
}

interface Analytics {
  totalCoupons: number;
  activeCoupons: number;
  totalRedemptions: number;
  totalDiscountGrantedINR: number;
  totalRevenueFromCouponsINR: number;
  discountedOrdersCount: number;
  recentDiscountedOrders: any[];
}

export const MainUserAdmin: React.FC = () => {
  const { user, token, login, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Login form state for unauthorized / unauthenticated users
  const [adminEmail, setAdminEmail] = useState(SUPERUSER_EMAIL);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminTotp, setAdminTotp] = useState('');
  const [showTotpField, setShowTotpField] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Coupon Generator Form State
  const [description, setDescription] = useState('GRE 330 Breakthrough Summit Promo');
  const [discountPercent, setDiscountPercent] = useState<number>(25);
  const [code, setCode] = useState('GRE330');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [maxUses, setMaxUses] = useState<number>(0);
  const [suggestedAlternatives, setSuggestedAlternatives] = useState<string[]>([]);

  // Management State
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [generatingName, setGeneratingName] = useState(false);
  const [submittingCoupon, setSubmittingCoupon] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const isSuperuser =
    isAuthenticated && user?.email?.toLowerCase().trim() === SUPERUSER_EMAIL.toLowerCase().trim();

  // Load superuser dashboard data if authenticated as animeshpathak78@gmail.com
  useEffect(() => {
    if (isSuperuser && token) {
      fetchCouponsAndAnalytics();
    }
  }, [isSuperuser, token]);

  const fetchCouponsAndAnalytics = async () => {
    setLoadingData(true);
    try {
      const activeToken = token || localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken}`,
      };

      const [couponsRes, analyticsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/admin/coupons`, { headers }),
        fetch(`${API_BASE_URL}/api/admin/analytics`, { headers }),
      ]);

      if (couponsRes.ok) {
        const couponsData = await couponsRes.json();
        setCoupons(couponsData.coupons || []);
      }
      if (analyticsRes.ok) {
        const analyticsData = await analyticsRes.json();
        setAnalytics(analyticsData);
      }
    } catch (err) {
      console.error('[Admin] Error fetching dashboard data:', err);
    } finally {
      setLoadingData(false);
    }
  };

  // Handle In-Place Admin Sign-in
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);

    try {
      const res = await login(adminEmail.trim(), adminPassword, showTotpField ? adminTotp.trim() : undefined);
      if (res && res.requiresTOTP) {
        setShowTotpField(true);
        setAuthError(res.message || 'Please enter the 6-digit TOTP authenticator code.');
        setAuthLoading(false);
        return;
      }
    } catch (err: any) {
      setAuthError(err.message || 'Failed to authenticate. Only animeshpathak78@gmail.com is authorized.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Generate Trendy Code dynamically via backend
  const handleGenerateTrendyName = async () => {
    setGeneratingName(true);
    setFeedback(null);
    try {
      const activeToken = token || localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admin/generate-coupon-name`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({
          description,
          discountPercent,
        }),
      });

      const data = await res.json();
      if (res.ok && data.suggested) {
        setCode(data.suggested);
        setSuggestedAlternatives(data.alternatives || []);
        setFeedback({
          type: 'success',
          message: `Generated trendy coupon "${data.suggested}"! You can also click any alternative below.`,
        });
      } else {
        throw new Error(data.message || 'Failed to generate trendy coupon code.');
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Error generating trendy code.' });
    } finally {
      setGeneratingName(false);
    }
  };

  // Create Coupon
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setFeedback({ type: 'error', message: 'Coupon code cannot be empty.' });
      return;
    }
    if (discountPercent <= 0 || discountPercent > 100) {
      setFeedback({ type: 'error', message: 'Discount percentage must be between 1% and 100%.' });
      return;
    }
    if (!startDate || !endDate) {
      setFeedback({ type: 'error', message: 'Start and end dates are required.' });
      return;
    }

    setSubmittingCoupon(true);
    setFeedback(null);

    try {
      const activeToken = token || localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admin/coupons`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description: description.trim(),
          discountPercent,
          startDate,
          endDate,
          maxUses: Number(maxUses) || 0,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: `Success! Coupon "${code.trim().toUpperCase()}" with ${discountPercent}% discount is now active.`,
        });
        fetchCouponsAndAnalytics();
      } else {
        throw new Error(data.message || 'Failed to create coupon.');
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to create coupon.' });
    } finally {
      setSubmittingCoupon(false);
    }
  };

  // Toggle Active Status
  const handleToggleCoupon = async (couponId: string) => {
    try {
      const activeToken = token || localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admin/coupons/${couponId}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
      });
      if (res.ok) {
        fetchCouponsAndAnalytics();
      }
    } catch (err) {
      console.error('[Admin] Error toggling coupon status:', err);
    }
  };

  // Delete Coupon
  const handleDeleteCoupon = async (couponId: string, couponCode: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete coupon "${couponCode}"?`)) {
      return;
    }

    try {
      const activeToken = token || localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admin/coupons/${couponId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
      });
      if (res.ok) {
        fetchCouponsAndAnalytics();
        setFeedback({ type: 'success', message: `Coupon "${couponCode}" deleted successfully.` });
      }
    } catch (err) {
      console.error('[Admin] Error deleting coupon:', err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // CASE 1: Visitor is logged in as someone else (NOT animeshpathak78@gmail.com) -> STRICT 403 BLOCKED
  if (isAuthenticated && !isSuperuser) {
    return (
      <div className="admin-page-container">
        <div className="admin-blocked-card">
          <div className="admin-blocked-icon">
            <ShieldAlert size={48} color="#ef4444" />
          </div>
          <h2 className="admin-blocked-title">403 Access Forbidden</h2>
          <p className="admin-blocked-desc">
            This administrative route is strictly restricted to the AuraPrep superuser{' '}
            <strong>{SUPERUSER_EMAIL}</strong>.
          </p>
          <div className="admin-blocked-info">
            <span>Currently signed in as:</span>
            <strong>{user?.email || 'Unauthorized Account'}</strong>
          </div>
          <p className="admin-blocked-note">
            Your current account does not have permission to generate coupons, view billing telemetry, or modify
            pricing structures. All unauthorized requests are intercepted and blocked.
          </p>
          <div className="admin-blocked-actions">
            <button
              onClick={() => {
                logout();
                setAdminEmail(SUPERUSER_EMAIL);
              }}
              className="admin-btn admin-btn-danger"
            >
              <LogOut size={16} />
              <span>Sign Out & Switch to {SUPERUSER_EMAIL}</span>
            </button>
            <button onClick={() => navigate('/dashboard')} className="admin-btn admin-btn-secondary">
              <span>Return to Student Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // CASE 2: Visitor is NOT logged in -> Superuser Login Portal
  if (!isAuthenticated) {
    return (
      <div className="admin-page-container">
        <div className="admin-login-card">
          <div className="admin-login-badge">
            <Lock size={14} />
            <span>Restricted Superuser Portal</span>
          </div>
          <h2 className="admin-login-title">AuraPrep Command Center</h2>
          <p className="admin-login-subtitle">
            Sign in with the authorized master credentials for <strong>{SUPERUSER_EMAIL}</strong> to manage coupon codes
            and pricing telemetry.
          </p>

          {authError && (
            <div className="admin-alert admin-alert-error">
              <AlertTriangle size={18} />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="admin-form">
            <div className="admin-input-group">
              <label>Superuser Email</label>
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="animeshpathak78@gmail.com"
                required
              />
            </div>

            <div className="admin-input-group">
              <label>Password</label>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••••••"
                required
              />
            </div>

            {showTotpField && (
              <div className="admin-input-group">
                <label>6-Digit Authenticator TOTP Code</label>
                <input
                  type="text"
                  maxLength={6}
                  value={adminTotp}
                  onChange={(e) => setAdminTotp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  required
                  autoFocus
                />
              </div>
            )}

            <button type="submit" disabled={authLoading} className="admin-btn admin-btn-primary admin-btn-block">
              {authLoading ? (
                <>
                  <RefreshCw size={16} className="admin-spin" />
                  <span>Authenticating Superuser...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  <span>{showTotpField ? 'Verify TOTP & Unlock Console' : 'Access Superuser Portal'}</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // CASE 3: Authenticated as animeshpathak78@gmail.com -> FULL SUPERUSER DASHBOARD
  return (
    <div className="admin-page-container">
      {/* Superuser Top Navigation Banner */}
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <div className="admin-brand-pill">
            <ShieldCheck size={16} className="text-emerald-500" />
            <span>Master Console</span>
          </div>
          <h1 className="admin-main-heading">Coupon & Discount Control Center</h1>
          <span className="admin-auth-tag">Authorized: {SUPERUSER_EMAIL}</span>
        </div>

        <div className="admin-topbar-actions">
          <button onClick={fetchCouponsAndAnalytics} className="admin-btn admin-btn-secondary" title="Refresh Data">
            <RefreshCw size={15} className={loadingData ? 'admin-spin' : ''} />
            <span>Sync</span>
          </button>
          <button onClick={() => navigate('/dashboard')} className="admin-btn admin-btn-secondary">
            <span>Student App</span>
            <ExternalLink size={14} />
          </button>
          <button onClick={() => logout()} className="admin-btn admin-btn-danger-outline" title="Sign Out">
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Analytics KPI Metric Cards */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <div className="admin-kpi-icon indigo">
            <Tag size={22} />
          </div>
          <div className="admin-kpi-content">
            <span className="admin-kpi-label">Active / Total Coupons</span>
            <h3 className="admin-kpi-value">
              {analytics?.activeCoupons ?? 0} <span className="admin-kpi-sub">/ {analytics?.totalCoupons ?? 0}</span>
            </h3>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon emerald">
            <Users size={22} />
          </div>
          <div className="admin-kpi-content">
            <span className="admin-kpi-label">Total Redemptions</span>
            <h3 className="admin-kpi-value">{analytics?.totalRedemptions ?? 0}</h3>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon amber">
            <TrendingUp size={22} />
          </div>
          <div className="admin-kpi-content">
            <span className="admin-kpi-label">Discount Granted</span>
            <h3 className="admin-kpi-value">₹{(analytics?.totalDiscountGrantedINR ?? 0).toLocaleString()}</h3>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon violet">
            <DollarSign size={22} />
          </div>
          <div className="admin-kpi-content">
            <span className="admin-kpi-label">Revenue from Discounted Orders</span>
            <h3 className="admin-kpi-value">₹{(analytics?.totalRevenueFromCouponsINR ?? 0).toLocaleString()}</h3>
          </div>
        </div>
      </div>

      {feedback && (
        <div className={`admin-alert ${feedback.type === 'success' ? 'admin-alert-success' : 'admin-alert-error'}`}>
          {feedback.type === 'success' ? <Check size={18} /> : <AlertTriangle size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Coupon Generator & Campaign Creator */}
      <div className="admin-generator-card">
        <div className="admin-card-header">
          <div>
            <div className="admin-badge-row">
              <span className="admin-badge-purple">
                <Sparkles size={12} />
                AI Trendy Code Engine
              </span>
            </div>
            <h2 className="admin-card-title">Generate & Deploy Trendy Coupon</h2>
            <p className="admin-card-subtitle">
              Specify your promotional campaign topic, discount percentage, and active dates. The algorithm will
              generate catchy, high-converting GRE coupon codes instantly.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateCoupon} className="admin-generator-form">
          <div className="admin-form-grid-3">
            {/* 1. Campaign Description */}
            <div className="admin-input-group col-span-2">
              <label>Campaign / Offer Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. GRE 330 Breakthrough Summit Promo, Stanford Verbal Sprint, Diwali Flash 25"
                required
              />
              <span className="admin-hint">Keywords in description are used to generate trendy, contextual codes.</span>
            </div>

            {/* 2. Discount % */}
            <div className="admin-input-group">
              <label>Discount Percentage (%)</label>
              <div className="admin-pct-input-wrap">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Math.max(1, Math.min(100, Number(e.target.value))))}
                  required
                />
                <span className="admin-pct-symbol">% OFF</span>
              </div>
              <div className="admin-preset-pills">
                {[10, 20, 25, 33, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDiscountPercent(pct)}
                    className={`admin-preset-btn ${discountPercent === pct ? 'active' : ''}`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Trendy Code Generator Row */}
          <div className="admin-trendy-generator-row">
            <div className="admin-code-input-container">
              <label>Active Coupon Code</label>
              <div className="admin-code-box">
                <Tag size={18} className="admin-code-icon" />
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
                  placeholder="GRE330"
                  required
                  className="admin-code-input"
                />
                <button
                  type="button"
                  onClick={handleGenerateTrendyName}
                  disabled={generatingName}
                  className="admin-btn admin-btn-sparkle"
                  title="Generate dynamic trendy coupon names based on description and discount"
                >
                  <Sparkles size={15} />
                  <span>{generatingName ? 'Generating...' : 'Auto-Generate Trendy Name'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Trendy Alternatives Pill Selector */}
          {suggestedAlternatives.length > 0 && (
            <div className="admin-alternatives-container">
              <span className="admin-alt-label">Trendy Code Alternatives (Click to select):</span>
              <div className="admin-alt-pills">
                {suggestedAlternatives.map((alt) => (
                  <button
                    key={alt}
                    type="button"
                    onClick={() => setCode(alt)}
                    className={`admin-alt-pill ${code === alt ? 'selected' : ''}`}
                  >
                    <Sparkles size={12} />
                    <span>{alt}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Dates & Usage Limits */}
          <div className="admin-form-grid-3">
            <div className="admin-input-group">
              <label>
                <Calendar size={14} />
                <span>Start Date</span>
              </label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>

            <div className="admin-input-group">
              <label>
                <Calendar size={14} />
                <span>End Date (Expiry)</span>
              </label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>

            <div className="admin-input-group">
              <label>Max Usages (0 = Unlimited)</label>
              <input
                type="number"
                min="0"
                value={maxUses}
                onChange={(e) => setMaxUses(Math.max(0, Number(e.target.value)))}
                placeholder="0"
              />
              <span className="admin-hint">Set to 0 for unlimited student redemptions.</span>
            </div>
          </div>

          <div className="admin-form-submit-row">
            <button
              type="submit"
              disabled={submittingCoupon}
              className="admin-btn admin-btn-primary admin-btn-deploy"
            >
              {submittingCoupon ? (
                <>
                  <RefreshCw size={17} className="admin-spin" />
                  <span>Deploying Coupon to Production...</span>
                </>
              ) : (
                <>
                  <PlusCircle size={18} />
                  <span>Deploy Coupon "{code}" ({discountPercent}% Discount)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Live Coupons Management Table */}
      <div className="admin-table-card">
        <div className="admin-card-header">
          <div>
            <h2 className="admin-card-title">Live & Historical Coupons</h2>
            <p className="admin-card-subtitle">
              All coupons active across AuraPrep checkout. Toggle status or permanently remove deprecated promotions.
            </p>
          </div>
          <span className="admin-count-pill">{coupons.length} Total Registered</span>
        </div>

        {coupons.length === 0 ? (
          <div className="admin-empty-state">
            <Tag size={40} className="text-slate-400" />
            <p>No coupons found. Generate and deploy your first coupon above!</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Coupon Code</th>
                  <th>Discount</th>
                  <th>Campaign & Purpose</th>
                  <th>Validity Window</th>
                  <th>Redemptions</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => {
                  const todayStr = new Date().toISOString().split('T')[0];
                  const isExpired = c.endDate && todayStr > c.endDate;
                  const isNotStarted = c.startDate && todayStr < c.startDate;

                  return (
                    <tr key={c.id} className={c.isActive === 0 ? 'row-disabled' : ''}>
                      <td>
                        <div className="admin-code-cell">
                          <span className="admin-code-badge">{c.code}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(c.code)}
                            className="admin-copy-icon-btn"
                            title="Copy code"
                          >
                            {copiedCode === c.code ? (
                              <Check size={14} className="text-emerald-500" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        </div>
                      </td>

                      <td>
                        <span className="admin-discount-badge">
                          <Percent size={12} />
                          {c.discountPercent}% OFF
                        </span>
                      </td>

                      <td>
                        <div className="admin-desc-cell">
                          <span className="admin-desc-title">{c.description}</span>
                          <span className="admin-desc-author">By {c.createdBy}</span>
                        </div>
                      </td>

                      <td>
                        <div className="admin-dates-cell">
                          <span>{c.startDate}</span>
                          <ArrowRight size={12} />
                          <span>{c.endDate}</span>
                        </div>
                        {isExpired && <span className="admin-status-badge expired">Expired</span>}
                        {isNotStarted && <span className="admin-status-badge upcoming">Upcoming</span>}
                      </td>

                      <td>
                        <div className="admin-uses-cell">
                          <strong>{c.usedCount}</strong>
                          <span className="text-slate-400"> / {c.maxUses > 0 ? c.maxUses : '∞'}</span>
                        </div>
                      </td>

                      <td>
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(c.id)}
                          className={`admin-status-toggle ${c.isActive === 1 ? 'active' : 'disabled'}`}
                          title={c.isActive === 1 ? 'Click to disable coupon' : 'Click to enable coupon'}
                        >
                          {c.isActive === 1 ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                          <span>{c.isActive === 1 ? 'Active' : 'Disabled'}</span>
                        </button>
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c.id, c.code)}
                          className="admin-btn-delete"
                          title="Delete coupon"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        .admin-page-container {
          max-width: 1240px;
          margin: 0 auto;
          padding: 28px 20px 80px;
          font-family: var(--sans, 'Plus Jakarta Sans', system-ui, sans-serif);
          color: #0f172a;
          box-sizing: border-box;
        }

        .admin-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          padding-bottom: 24px;
          border-bottom: 1px solid rgba(0, 0, 0, 0.08);
          margin-bottom: 24px;
        }

        .admin-topbar-left {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .admin-brand-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(16, 185, 129, 0.1);
          border: 1px solid rgba(16, 185, 129, 0.25);
          color: #059669;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 999px;
          width: fit-content;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .admin-main-heading {
          font-size: 1.85rem;
          font-weight: 800;
          color: #0f172a;
          margin: 0;
          letter-spacing: -0.02em;
        }

        .admin-auth-tag {
          font-size: 0.85rem;
          color: #64748b;
          font-weight: 500;
        }

        .admin-topbar-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .admin-kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 16px;
          margin-bottom: 28px;
        }

        .admin-kpi-card {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          border-radius: 16px;
          padding: 20px;
          display: flex;
          align-items: center;
          gap: 16px;
          box-shadow: 0 4px 14px -2px rgba(0, 0, 0, 0.04);
        }

        .admin-kpi-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .admin-kpi-icon.indigo {
          background: rgba(99, 102, 241, 0.1);
          color: #6366f1;
        }

        .admin-kpi-icon.emerald {
          background: rgba(16, 185, 129, 0.1);
          color: #10b981;
        }

        .admin-kpi-icon.amber {
          background: rgba(245, 158, 11, 0.1);
          color: #d97706;
        }

        .admin-kpi-icon.violet {
          background: rgba(139, 92, 246, 0.1);
          color: #8b5cf6;
        }

        .admin-kpi-label {
          font-size: 0.8rem;
          color: #64748b;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .admin-kpi-value {
          font-size: 1.5rem;
          font-weight: 800;
          color: #0f172a;
          margin: 4px 0 0 0;
        }

        .admin-kpi-sub {
          font-size: 1rem;
          color: #94a3b8;
          font-weight: 500;
        }

        .admin-generator-card,
        .admin-table-card {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          border-radius: 20px;
          padding: 28px;
          box-shadow: 0 6px 20px -3px rgba(0, 0, 0, 0.05);
          margin-bottom: 28px;
        }

        .admin-card-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 24px;
        }

        .admin-badge-purple {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(139, 92, 246, 0.1);
          border: 1px solid rgba(139, 92, 246, 0.25);
          color: #7c3aed;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 999px;
          margin-bottom: 8px;
        }

        .admin-card-title {
          font-size: 1.35rem;
          font-weight: 800;
          color: #0f172a;
          margin: 0 0 6px 0;
        }

        .admin-card-subtitle {
          font-size: 0.92rem;
          color: #64748b;
          line-height: 1.5;
          margin: 0;
          max-width: 780px;
        }

        .admin-generator-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .admin-form-grid-3 {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 18px;
        }

        .col-span-2 {
          grid-column: span 2;
        }

        @media (max-width: 768px) {
          .col-span-2 {
            grid-column: span 1;
          }
        }

        .admin-input-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .admin-input-group label {
          font-size: 0.85rem;
          font-weight: 700;
          color: #334155;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .admin-input-group input {
          width: 100%;
          padding: 11px 14px;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          font-size: 0.92rem;
          color: #0f172a;
          background: #f8fafc;
          outline: none;
          transition: all 0.15s ease;
          box-sizing: border-box;
        }

        .admin-input-group input:focus {
          border-color: #6366f1;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
        }

        .admin-pct-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .admin-pct-input-wrap input {
          padding-right: 76px;
          font-weight: 700;
        }

        .admin-pct-symbol {
          position: absolute;
          right: 12px;
          font-size: 0.82rem;
          font-weight: 700;
          color: #6366f1;
          pointer-events: none;
        }

        .admin-preset-pills {
          display: flex;
          gap: 6px;
          margin-top: 6px;
        }

        .admin-preset-btn {
          border: 1px solid #e2e8f0;
          background: #f1f5f9;
          color: #475569;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .admin-preset-btn:hover {
          background: #e2e8f0;
          color: #1e293b;
        }

        .admin-preset-btn.active {
          background: #6366f1;
          color: #ffffff;
          border-color: #6366f1;
        }

        .admin-hint {
          font-size: 0.75rem;
          color: #94a3b8;
        }

        .admin-code-box {
          display: flex;
          align-items: center;
          background: #f8fafc;
          border: 2px solid #6366f1;
          border-radius: 12px;
          padding: 4px 6px 4px 14px;
          gap: 10px;
        }

        .admin-code-icon {
          color: #6366f1;
        }

        .admin-code-input {
          flex: 1;
          border: none !important;
          background: transparent !important;
          font-size: 1.15rem !important;
          font-weight: 800 !important;
          letter-spacing: 0.05em !important;
          color: #1e293b !important;
          box-shadow: none !important;
          padding: 8px 0 !important;
          text-transform: uppercase;
        }

        .admin-btn-sparkle {
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          color: #ffffff;
          border: none;
          padding: 10px 16px;
          border-radius: 9px;
          font-weight: 700;
          font-size: 0.86rem;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          cursor: pointer;
          transition: opacity 0.15s ease;
          white-space: nowrap;
        }

        .admin-btn-sparkle:hover {
          opacity: 0.92;
        }

        .admin-alternatives-container {
          background: #f8fafc;
          border: 1px dashed #cbd5e1;
          border-radius: 12px;
          padding: 14px 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .admin-alt-label {
          font-size: 0.8rem;
          font-weight: 700;
          color: #475569;
        }

        .admin-alt-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .admin-alt-pill {
          background: #ffffff;
          border: 1px solid #cbd5e1;
          padding: 6px 14px;
          border-radius: 8px;
          font-size: 0.84rem;
          font-weight: 700;
          color: #334155;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .admin-alt-pill:hover {
          border-color: #6366f1;
          color: #6366f1;
          background: rgba(99, 102, 241, 0.05);
        }

        .admin-alt-pill.selected {
          border-color: #6366f1;
          background: #6366f1;
          color: #ffffff;
        }

        .admin-form-submit-row {
          display: flex;
          justify-content: flex-end;
          padding-top: 10px;
        }

        .admin-btn-deploy {
          padding: 13px 28px;
          font-size: 0.98rem;
          font-weight: 700;
          border-radius: 12px;
        }

        .admin-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 0.88rem;
          font-weight: 600;
          padding: 9px 16px;
          border-radius: 10px;
          cursor: pointer;
          border: none;
          transition: all 0.15s ease;
        }

        .admin-btn-primary {
          background: #0f172a;
          color: #ffffff;
        }

        .admin-btn-primary:hover {
          background: #1e293b;
        }

        .admin-btn-secondary {
          background: #f1f5f9;
          color: #334155;
          border: 1px solid #e2e8f0;
        }

        .admin-btn-secondary:hover {
          background: #e2e8f0;
          color: #0f172a;
        }

        .admin-btn-danger {
          background: #ef4444;
          color: #ffffff;
        }

        .admin-btn-danger:hover {
          background: #dc2626;
        }

        .admin-btn-danger-outline {
          background: transparent;
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.3);
        }

        .admin-btn-danger-outline:hover {
          background: rgba(239, 68, 68, 0.08);
        }

        .admin-btn-block {
          width: 100%;
          justify-content: center;
          padding: 13px;
        }

        .admin-table-wrap {
          overflow-x: auto;
        }

        .admin-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }

        .admin-table th {
          font-size: 0.78rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #64748b;
          font-weight: 700;
          padding: 12px 16px;
          border-bottom: 2px solid #f1f5f9;
        }

        .admin-table td {
          padding: 16px;
          border-bottom: 1px solid #f1f5f9;
          font-size: 0.9rem;
          vertical-align: middle;
        }

        .admin-table tr:hover td {
          background: #fafafa;
        }

        .row-disabled td {
          opacity: 0.6;
        }

        .admin-code-cell {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .admin-code-badge {
          background: #f1f5f9;
          border: 1px solid #cbd5e1;
          color: #0f172a;
          font-family: monospace;
          font-weight: 800;
          font-size: 0.92rem;
          padding: 4px 10px;
          border-radius: 6px;
          letter-spacing: 0.05em;
        }

        .admin-copy-icon-btn {
          background: transparent;
          border: none;
          color: #64748b;
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;
        }

        .admin-copy-icon-btn:hover {
          color: #0f172a;
        }

        .admin-discount-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: rgba(16, 185, 129, 0.12);
          color: #059669;
          font-weight: 800;
          font-size: 0.82rem;
          padding: 4px 10px;
          border-radius: 999px;
        }

        .admin-desc-cell {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .admin-desc-title {
          font-weight: 600;
          color: #1e293b;
        }

        .admin-desc-author {
          font-size: 0.76rem;
          color: #94a3b8;
        }

        .admin-dates-cell {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.82rem;
          color: #475569;
          font-family: monospace;
        }

        .admin-status-badge {
          display: inline-block;
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          padding: 2px 6px;
          border-radius: 4px;
          margin-top: 4px;
        }

        .admin-status-badge.expired {
          background: #fee2e2;
          color: #dc2626;
        }

        .admin-status-badge.upcoming {
          background: #fef3c7;
          color: #d97706;
        }

        .admin-status-toggle {
          background: transparent;
          border: none;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-weight: 700;
          font-size: 0.84rem;
        }

        .admin-status-toggle.active {
          color: #10b981;
        }

        .admin-status-toggle.disabled {
          color: #94a3b8;
        }

        .admin-btn-delete {
          background: transparent;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          padding: 8px;
          border-radius: 8px;
          transition: all 0.15s ease;
        }

        .admin-btn-delete:hover {
          color: #ef4444;
          background: #fee2e2;
        }

        .admin-empty-state {
          text-align: center;
          padding: 48px 16px;
          color: #64748b;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .admin-count-pill {
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          color: #475569;
          font-size: 0.8rem;
          font-weight: 700;
          padding: 4px 12px;
          border-radius: 999px;
        }

        .admin-alert {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 18px;
          border-radius: 12px;
          font-size: 0.9rem;
          font-weight: 600;
          margin-bottom: 24px;
        }

        .admin-alert-success {
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #065f46;
        }

        .admin-alert-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #991b1b;
        }

        .admin-spin {
          animation: adminSpin 1s linear infinite;
        }

        @keyframes adminSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* Blocked & Login Cards */
        .admin-blocked-card,
        .admin-login-card {
          max-width: 520px;
          margin: 60px auto;
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          border-radius: 24px;
          padding: 36px 32px;
          text-align: center;
          box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.08);
        }

        .admin-blocked-icon {
          width: 72px;
          height: 72px;
          background: #fef2f2;
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
        }

        .admin-blocked-title {
          font-size: 1.5rem;
          font-weight: 800;
          color: #0f172a;
          margin: 0 0 10px 0;
        }

        .admin-blocked-desc {
          font-size: 0.94rem;
          color: #475569;
          line-height: 1.55;
          margin: 0 0 16px 0;
        }

        .admin-blocked-info {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 10px 14px;
          display: flex;
          justify-content: space-between;
          font-size: 0.88rem;
          margin-bottom: 16px;
        }

        .admin-blocked-note {
          font-size: 0.82rem;
          color: #94a3b8;
          line-height: 1.5;
          margin-bottom: 24px;
        }

        .admin-blocked-actions {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .admin-login-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(99, 102, 241, 0.1);
          color: #6366f1;
          font-size: 0.78rem;
          font-weight: 700;
          padding: 4px 12px;
          border-radius: 999px;
          margin-bottom: 16px;
        }

        .admin-login-title {
          font-size: 1.6rem;
          font-weight: 800;
          color: #0f172a;
          margin: 0 0 8px 0;
        }

        .admin-login-subtitle {
          font-size: 0.9rem;
          color: #64748b;
          line-height: 1.5;
          margin: 0 0 24px 0;
        }

        .admin-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
          text-align: left;
        }
      `}</style>
    </div>
  );
};

export default MainUserAdmin;

