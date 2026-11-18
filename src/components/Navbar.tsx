import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Trophy, Flame, Award, X, Menu, Clock, AlertTriangle, Sparkles, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { API_BASE_URL } from '../config';
import RazorpayModal from './RazorpayModal';

interface NavbarProps {
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileMenu, isMobileMenuOpen }) => {
  const { user, token, isAuthenticated, refreshUser } = useAuth();
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Expiry & Razorpay renewal modal states
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [showExpiryWarningPopup, setShowExpiryWarningPopup] = useState(false);

  useEffect(() => {
    if (showLeaderboard && token) {
      fetchLeaderboard();
    }
  }, [showLeaderboard, token]);

  // Calculate days remaining on active plan
  const getDaysRemaining = (expiryDateStr: string | null | undefined): number | null => {
    if (!expiryDateStr) return null;
    const expiry = new Date(expiryDateStr).getTime();
    if (isNaN(expiry)) return null;
    const now = Date.now();
    const diffMs = expiry - now;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  const daysRemaining = user?.vocabExpiresAt ? getDaysRemaining(user.vocabExpiresAt) : null;
  const isExpiringSoon = daysRemaining !== null && daysRemaining <= 5 && daysRemaining > 0;
  const isExpired = daysRemaining !== null && daysRemaining <= 0;

  // Auto-trigger 5-day warning popup once per session
  useEffect(() => {
    if (user && daysRemaining !== null && daysRemaining <= 5 && daysRemaining >= 0) {
      const isDismissed = sessionStorage.getItem(`auraprep_dismissed_expiry_${user.id}`);
      if (!isDismissed) {
        setShowExpiryWarningPopup(true);
      }
    }
  }, [user, daysRemaining]);

  const handleDismissPopup = () => {
    if (user) {
      sessionStorage.setItem(`auraprep_dismissed_expiry_${user.id}`, 'true');
    }
    setShowExpiryWarningPopup(false);
  };

  const handleRenewFromPopup = () => {
    setShowExpiryWarningPopup(false);
    setShowRazorpayModal(true);
  };

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/leaderboard`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLeaderboardData(data);
      }
    } catch (e) {
      console.error('Failed to fetch leaderboard:', e);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated || !user) return null;

  // Level Medal Colors
  const getLevelBadgeStyle = (level: string) => {
    switch (level) {
      case 'GRE Legend':
        return { bg: 'rgba(217, 119, 6, 0.12)', text: '#b45309', border: '1px solid rgba(217, 119, 6, 0.3)' };
      case 'Diamond':
        return { bg: 'rgba(2, 132, 199, 0.1)', text: '#0284c7', border: '1px solid rgba(2, 132, 199, 0.25)' };
      case 'Platinum':
        return { bg: 'rgba(15, 23, 42, 0.08)', text: '#0f172a', border: '1px solid rgba(15, 23, 42, 0.2)' };
      case 'Gold':
        return { bg: 'rgba(217, 119, 6, 0.1)', text: '#d97706', border: '1px solid rgba(217, 119, 6, 0.25)' };
      case 'Silver':
        return { bg: 'rgba(148, 163, 184, 0.15)', text: '#475569', border: '1px solid rgba(148, 163, 184, 0.3)' };
      default: // Bronze
        return { bg: 'rgba(180, 83, 9, 0.1)', text: '#b45309', border: '1px solid rgba(180, 83, 9, 0.25)' };
    }
  };

  const badge = getLevelBadgeStyle(user.preparationLevel || 'Bronze');

  return (
    <>
      <header className="navbar-header" style={{
        height: '65px',
        width: '100%',
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 32px',
        position: 'sticky',
        top: 0,
        zIndex: 5
      }}>
        {/* Mobile menu toggle + Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {onToggleMobileMenu && (
            <button
              className="mobile-menu-btn"
              onClick={onToggleMobileMenu}
              aria-label="Toggle Navigation"
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img
              src="/auraprep-logo.png"
              alt="AuraPrep Logo"
              style={{
                width: '26px',
                height: '26px',
                objectFit: 'contain',
                borderRadius: '4px',
                display: 'block',
              }}
            />
            <span>AuraPrep</span>
            <span className="navbar-hide-mobile" style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 500 }}>Workspace</span>
          </h2>
        </div>

        {/* Status panel */}
        <div className="navbar-status-panel" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Streak */}
          {user.loginStreak !== undefined && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} title="Daily Login Streak">
              <Flame size={18} style={{ color: '#d97706' }} />
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                {user.loginStreak}<span className="navbar-hide-mobile"> Day{user.loginStreak > 1 ? 's' : ''}</span>
              </span>
            </div>
          )}

          {/* Level */}
          {user.preparationLevel && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: badge.bg,
              color: badge.text,
              border: badge.border,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              fontWeight: 700
            }} title="Game Level">
              <Award size={14} />
              <span style={{ textTransform: 'uppercase' }}>{user.preparationLevel}</span>
            </div>
          )}

          {/* Plan Countdown / Expiry Badge - Only starts showing when 5 or fewer days left */}
          {daysRemaining !== null && daysRemaining <= 5 && (
            <button
              onClick={() => setShowRazorpayModal(true)}
              title={
                isExpired
                  ? 'Your subscription has expired. Click here to renew immediately.'
                  : `Subscription expires in ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}. Click to renew.`
              }
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                outline: 'none',
                transition: 'all 0.2s ease',
                border: isExpiringSoon
                  ? '1.5px solid rgba(245, 158, 11, 0.7)'
                  : isExpired
                  ? '1.5px solid rgba(239, 68, 68, 0.7)'
                  : '1px solid rgba(99, 102, 241, 0.4)',
                background: isExpiringSoon
                  ? 'rgba(245, 158, 11, 0.15)'
                  : isExpired
                  ? 'rgba(239, 68, 68, 0.15)'
                  : 'rgba(99, 102, 241, 0.12)',
                color: isExpiringSoon
                  ? '#fbbf24'
                  : isExpired
                  ? '#f87171'
                  : '#a5b4fc',
                boxShadow: isExpiringSoon
                  ? '0 0 14px rgba(245, 158, 11, 0.25)'
                  : isExpired
                  ? '0 0 14px rgba(239, 68, 68, 0.25)'
                  : 'none',
              }}
            >
              {isExpiringSoon ? (
                <Clock size={14} style={{ color: '#fbbf24', animation: 'spin 3s linear infinite' }} />
              ) : isExpired ? (
                <AlertTriangle size={14} style={{ color: '#f87171' }} />
              ) : (
                <Sparkles size={14} style={{ color: '#818cf8' }} />
              )}
              <span>
                {isExpired
                  ? 'Plan Expired'
                  : daysRemaining === 1
                  ? '1 Day Remaining'
                  : `${daysRemaining} Days Remaining`}
              </span>
            </button>
          )}

          {/* Leaderboard Button */}
          <button
            onClick={() => setShowLeaderboard(true)}
            className="btn btn-secondary"
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Trophy size={16} style={{ color: '#eab308' }} />
            <span className="navbar-hide-mobile">Leaderboard</span>
          </button>
        </div>
      </header>

      {/* Leaderboard Modal */}
      <AnimatePresence>
        {showLeaderboard && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(4px)'
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel"
              style={{
                width: '90%',
                maxWidth: '600px',
                maxHeight: '80vh',
                overflow: 'hidden',
                padding: 0,
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              {/* Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '24px',
                borderBottom: '1px solid var(--border-color)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Trophy size={24} style={{ color: '#eab308' }} />
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Global Leaderboard</h3>
                </div>
                <button
                  onClick={() => setShowLeaderboard(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  <X size={24} />
                </button>
              </div>

              {/* Leaderboard List */}
              <div style={{
                padding: '24px',
                overflowY: 'auto',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {loading ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>Loading rankings...</div>
                ) : leaderboardData.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>No rankings available yet.</div>
                ) : (
                  leaderboardData.map((item, idx) => {
                    const isCurrentUser = item.id === user.id;
                    const itemBadge = getLevelBadgeStyle(item.level);

                    return (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 16px',
                          borderRadius: 'var(--radius-md)',
                          background: isCurrentUser ? 'var(--accent-glow)' : 'rgba(255, 255, 255, 0.02)',
                          border: isCurrentUser ? '1px solid var(--border-color-glow)' : '1px solid var(--border-color)',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {/* Left Info */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          {/* Rank */}
                          <span style={{
                            fontSize: '1.1rem',
                            fontWeight: 800,
                            color: idx === 0 ? '#ffd700' : idx === 1 ? '#c0c0c0' : idx === 2 ? '#cd7f32' : 'var(--text-secondary)',
                            width: '28px',
                            textAlign: 'center'
                          }}>
                            {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                          </span>

                          {/* Avatar & Name */}
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {item.username || item.name} {isCurrentUser && <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 600 }}>(You)</span>}
                            </span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              🔥 {item.loginStreak} day streak
                            </span>
                          </div>
                        </div>

                        {/* Right Info */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          {/* Level Badge */}
                          <span style={{
                            fontSize: '0.7rem',
                            background: itemBadge.bg,
                            color: itemBadge.text,
                            border: itemBadge.border,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontWeight: 700,
                            textTransform: 'uppercase'
                          }}>
                            {item.level}
                          </span>

                          {/* Points */}
                          <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                            {item.points} pts
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Expiry Warning Popup Modal (Triggered when 5 or fewer days remaining) */}
      <AnimatePresence>
        {showExpiryWarningPopup && (
          <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(4, 7, 18, 0.82)',
            backdropFilter: 'blur(12px)',
            padding: '16px'
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 15 }}
              style={{
                width: '100%',
                maxWidth: '460px',
                background: 'linear-gradient(180deg, #131726 0%, #0d101b 100%)',
                border: '1.5px solid rgba(245, 158, 11, 0.45)',
                borderRadius: '22px',
                boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 40px rgba(245, 158, 11, 0.18)',
                padding: '28px',
                position: 'relative',
                color: '#ffffff',
                textAlign: 'center',
                boxSizing: 'border-box'
              }}
            >
              {/* Close Icon */}
              <button
                onClick={handleDismissPopup}
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>

              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'rgba(245, 158, 11, 0.15)',
                border: '1.5px solid rgba(245, 158, 11, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px auto',
                color: '#fbbf24',
                boxShadow: '0 0 20px rgba(245, 158, 11, 0.2)'
              }}>
                <Clock size={28} />
              </div>

              <h3 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: '8px', color: '#ffffff' }}>
                Subscription Expiring Soon!
              </h3>

              <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5, marginBottom: '20px' }}>
                Your <strong style={{ color: '#fbbf24' }}>VocabHub Premium Plan</strong> will expire in{' '}
                <strong style={{ color: '#ffffff', textDecoration: 'underline' }}>
                  {daysRemaining === 1 ? '1 day' : `${daysRemaining} days`}
                </strong>
                {user.vocabExpiresAt && (
                  <span> ({new Date(user.vocabExpiresAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })})</span>
                )}.
                Renew today to ensure you don't lose access to your study momentum!
              </p>

              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '14px 16px',
                textAlign: 'left',
                marginBottom: '24px',
                fontSize: '0.8rem',
                color: '#cbd5e1',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#34d399', fontWeight: 700 }}>✓</span> 20+ English Vocabulary Modules & Flashcards
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#34d399', fontWeight: 700 }}>✓</span> Foreign Language Mastery (Spanish, French, etc.)
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#34d399', fontWeight: 700 }}>✓</span> Sentence Framing Exams & AI Tutor Analytics
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={handleDismissPopup}
                  className="btn btn-secondary"
                  style={{ flex: 1, padding: '12px', borderRadius: '12px', fontSize: '0.9rem' }}
                >
                  Remind Later
                </button>
                <button
                  onClick={handleRenewFromPopup}
                  className="btn btn-primary"
                  style={{
                    flex: 1.6,
                    padding: '12px',
                    borderRadius: '12px',
                    fontSize: '0.9rem',
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    border: 'none',
                    fontWeight: 700,
                    boxShadow: '0 6px 20px rgba(245, 158, 11, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  <CreditCard size={16} />
                  <span>Renew Now</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Global Razorpay Renewal Modal */}
      <RazorpayModal
        isOpen={showRazorpayModal}
        onClose={() => setShowRazorpayModal(false)}
        mode="vocab"
        onSuccess={async () => {
          await refreshUser();
          setShowRazorpayModal(false);
        }}
      />
    </>
  );
};

export default Navbar;
