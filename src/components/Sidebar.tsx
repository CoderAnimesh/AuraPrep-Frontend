import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { BookOpen, Award, BarChart2, CheckSquare, Sun, Moon, LogOut, LogIn, Compass, Settings } from 'lucide-react';
import { TypewriterText } from './TypewriterText';

interface SidebarProps {
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    onClose?.();
    navigate('/');
  };

  const navItems = [
    { to: '/', label: 'Explore', icon: Compass },
    ...(isAuthenticated ? [
      { to: '/dashboard', label: 'Dashboard', icon: BarChart2 },
      { to: '/plans', label: 'Study Plans', icon: CheckSquare },
      { to: '/vocab', label: 'Vocab Hub', icon: BookOpen },
      { to: '/practice', label: 'Practice Area', icon: Award },
      { to: '/settings', label: 'Settings', icon: Settings }
    ] : [])
  ];

  return (
    <aside className="glass-panel" style={{
      height: 'calc(100vh - 40px)',
      margin: '20px',
      width: '260px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      position: 'sticky',
      top: '20px',
      zIndex: 10,
      padding: '24px 16px'
    }}>
      <div>
        {/* Logo */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '0 8px 24px 8px',
          borderBottom: '1px solid var(--border-color)',
          marginBottom: '24px'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
            width: '38px',
            height: '38px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 900,
            fontSize: '1.25rem',
            boxShadow: '0 4px 15px var(--border-color-glow)'
          }}>
            A
          </div>
          <div>
            <h2 style={{ fontSize: '1.2rem', lineHeight: 1.2, fontWeight: 800 }}>
              <TypewriterText text="AuraPrep" className="cosmic-text-gradient" />
            </h2>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>GRE Mastery Ecosystem</span>
          </div>
        </div>

        {/* Nav list */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => onClose?.()}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                background: isActive ? 'var(--accent-glow)' : 'transparent',
                border: isActive ? '1px solid var(--border-color-glow)' : '1px solid transparent',
                fontWeight: isActive ? 600 : 500,
                transition: 'all var(--transition-fast)'
              })}
            >
              <item.icon size={20} style={{ color: 'var(--accent-primary)' }} />
              <span style={{ fontSize: '0.95rem' }}>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div>
        {/* Theme and Profile */}
        <div style={{
          borderTop: '1px solid var(--border-color)',
          paddingTop: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}>
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="btn btn-secondary"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              padding: '10px'
            }}
          >
            {theme === 'light' ? (
              <>
                <Moon size={18} />
                <span>Dark Mode</span>
              </>
            ) : (
              <>
                <Sun size={18} />
                <span>Light Mode</span>
              </>
            )}
          </button>

          {/* User Badge */}
          {isAuthenticated && user ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(99, 102, 241, 0.05)',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', gap: '2px' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{user.username || user.name}</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{user.email}</span>
                <div style={{ display: 'flex', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                  {user.loginStreak !== undefined && (
                    <span style={{ fontSize: '0.65rem', background: 'rgba(236, 72, 153, 0.1)', color: 'var(--accent-secondary)', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>
                      🔥 {user.loginStreak} Day{user.loginStreak > 1 ? 's' : ''}
                    </span>
                  )}
                  {user.preparationLevel && (
                    <span style={{ fontSize: '0.65rem', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>
                      ⚡ {user.preparationLevel}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={handleLogout}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--accent-error)',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center'
                }}
                title="Log Out"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => navigate('/login')}
                className="btn btn-primary"
                style={{ width: '100%', padding: '10px' }}
              >
                <LogIn size={16} />
                <span>Login</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
