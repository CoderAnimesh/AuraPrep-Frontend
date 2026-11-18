import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BookOpen, Award, BarChart2, CheckSquare, LogOut, LogIn, Compass, Settings } from 'lucide-react';

interface SidebarProps {
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const { user, logout, isAuthenticated } = useAuth();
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
    <aside style={{
      height: 'calc(100vh - 40px)',
      margin: '20px',
      width: '260px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      position: 'sticky',
      top: '20px',
      zIndex: 10,
      padding: '24px 18px',
      background: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: '16px',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
    }}>
      <div>
        {/* Clean Brand Logo */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '0 4px 20px 4px',
          borderBottom: '1px solid #e2e8f0',
          marginBottom: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 800,
            fontSize: '1.2rem',
            boxShadow: '0 2px 8px rgba(217, 119, 6, 0.25)'
          }}>
            A
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', lineHeight: 1.2, fontWeight: 800, color: '#0f172a' }}>
              AuraPrep
            </h2>
            <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 500 }}>GRE Prep Ecosystem</span>
          </div>
        </div>

        {/* Navigation list */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => onClose?.()}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 14px',
                borderRadius: '10px',
                color: isActive ? '#d97706' : '#64748b',
                background: isActive ? 'rgba(217, 119, 6, 0.08)' : 'transparent',
                border: isActive ? '1px solid rgba(217, 119, 6, 0.2)' : '1px solid transparent',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.92rem',
                transition: 'all 0.15s ease'
              })}
            >
              {({ isActive }) => (
                <>
                  <item.icon size={18} style={{ color: isActive ? '#d97706' : '#94a3b8' }} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div>
        {/* User Card */}
        <div style={{
          borderTop: '1px solid #e2e8f0',
          paddingTop: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          {isAuthenticated && user ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              borderRadius: '12px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', gap: '2px' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                  {user.username || user.name}
                </span>
                <span style={{ fontSize: '0.72rem', color: '#64748b', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                  {user.email}
                </span>
                <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                  {user.loginStreak !== undefined && (
                    <span style={{ fontSize: '0.68rem', background: 'rgba(217, 119, 6, 0.1)', color: '#d97706', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                      🔥 {user.loginStreak} Day{user.loginStreak > 1 ? 's' : ''}
                    </span>
                  )}
                  {user.preparationLevel && (
                    <span style={{ fontSize: '0.68rem', background: '#e2e8f0', color: '#334155', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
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
                  color: '#94a3b8',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: '6px',
                  transition: 'color 0.15s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                title="Log Out"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="btn btn-primary"
              style={{ width: '100%', padding: '10px' }}
            >
              <LogIn size={16} />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
