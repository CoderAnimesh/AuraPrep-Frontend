import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Trophy, Flame, Award, X, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TypewriterText } from './TypewriterText';
import { API_BASE_URL } from '../config';

interface NavbarProps {
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileMenu, isMobileMenuOpen }) => {
  const { user, token, isAuthenticated } = useAuth();
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (showLeaderboard && token) {
      fetchLeaderboard();
    }
  }, [showLeaderboard, token]);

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
        return { bg: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)', text: '#fff', border: '1px solid #fda4af' };
      case 'Diamond':
        return { bg: 'rgba(56, 189, 248, 0.15)', text: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.3)' };
      case 'Platinum':
        return { bg: 'rgba(168, 85, 247, 0.15)', text: '#a855f7', border: '1px solid rgba(168, 85, 247, 0.3)' };
      case 'Gold':
        return { bg: 'rgba(234, 179, 8, 0.15)', text: '#eab308', border: '1px solid rgba(234, 179, 8, 0.3)' };
      case 'Silver':
        return { bg: 'rgba(148, 163, 184, 0.15)', text: '#94a3b8', border: '1px solid rgba(148, 163, 184, 0.3)' };
      default: // Bronze
        return { bg: 'rgba(180, 83, 9, 0.15)', text: '#b45309', border: '1px solid rgba(180, 83, 9, 0.3)' };
    }
  };

  const badge = getLevelBadgeStyle(user.preparationLevel || 'Bronze');

  return (
    <>
      <header className="navbar-header" style={{
        height: '70px',
        width: '100%',
        background: 'var(--bg-glass)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border-color)',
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
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <TypewriterText text="AuraPrep" className="cosmic-text-gradient" />
            <span className="navbar-hide-mobile" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Workspace</span>
          </h2>
        </div>

        {/* Status panel */}
        <div className="navbar-status-panel" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {/* Streak */}
          {user.loginStreak !== undefined && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} title="Daily Login Streak">
              <Flame size={20} style={{ color: 'var(--accent-secondary)' }} />
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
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
    </>
  );
};

export default Navbar;
