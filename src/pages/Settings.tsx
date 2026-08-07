import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { User, Globe, Users, ShieldAlert, BadgeCheck, Check, Info } from 'lucide-react';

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
  'Other'
];

export const Settings: React.FC = () => {
  const { user, updateUsername, updateProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();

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

    // Front-end formatting regex (letters, underscore, periods only)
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '800px' }}>
      <div>
        <h1 style={{ fontSize: '2.25rem', marginBottom: '8px' }}>Settings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Manage your profile credentials, usernames, and themes.</p>
      </div>

      {/* Main Settings Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Section 1: Username Setup */}
        <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-primary)', marginBottom: '6px' }}>
              <User size={20} style={{ color: 'var(--accent-primary)' }} />
              Username Management
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Your unique username is displayed across the platform instead of your original name. It can only be changed once every 30 days.
            </p>
          </div>

          {isUsernameLocked && (
            <div style={{
              background: 'rgba(234, 179, 8, 0.08)',
              border: '1px solid rgba(234, 179, 8, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 16px',
              fontSize: '0.85rem',
              color: 'var(--accent-warning)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              lineHeight: 1.4
            }}>
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Username Locked:</strong> You updated your username recently. You will be able to edit it again in <strong>{daysRemaining} day{daysRemaining > 1 ? 's' : ''}</strong>.
              </div>
            </div>
          )}

          {usernameSuccess && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 16px',
              fontSize: '0.85rem',
              color: 'var(--accent-success)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Check size={18} />
              Username updated successfully!
            </div>
          )}

          {usernameError && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 16px',
              fontSize: '0.85rem',
              color: 'var(--accent-error)'
            }}>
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
                  fontSize: '0.95rem'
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
            <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-primary)', marginBottom: '6px' }}>
              <BadgeCheck size={20} style={{ color: 'var(--accent-primary)' }} />
              Profile Details
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Update your region and gender attributes. Changing these does not affect login.
            </p>
          </div>

          {profileSuccess && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 16px',
              fontSize: '0.85rem',
              color: 'var(--accent-success)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Check size={18} />
              Profile details updated successfully!
            </div>
          )}

          {profileError && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 16px',
              fontSize: '0.85rem',
              color: 'var(--accent-error)'
            }}>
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
                  fontSize: '0.95rem'
                }}
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--accent-success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Info size={12} /> Email identity cannot be changed.
              </span>
            </div>

            {/* Country selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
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
                  fontSize: '0.95rem'
                }}
              >
                <option value="" disabled>-- Select Country --</option>
                {POPULAR_COUNTRIES.map(c => (
                  <option key={c} value={c}>{c}</option>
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
                    marginTop: '6px'
                  }}
                />
              )}
            </div>

            {/* Gender Selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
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
                  fontSize: '0.95rem'
                }}
              >
                <option value="" disabled>-- Select Gender --</option>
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
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '6px' }}>
              Theme Preference
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Switch the site between Light and Dark interface modes.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={() => { if (theme === 'light') toggleTheme(); }}
              className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '10px 24px', fontSize: '0.9rem' }}
            >
              🌙 Dark Mode
            </button>
            <button
              onClick={() => { if (theme === 'dark') toggleTheme(); }}
              className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '10px 24px', fontSize: '0.9rem' }}
            >
              ☀️ Light Mode
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Settings;
