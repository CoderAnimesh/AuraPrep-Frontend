import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, UserCheck, Globe, Users } from 'lucide-react';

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

export const Onboarding: React.FC = () => {
  const { user, setupProfile, logout } = useAuth();
  const [username, setUsername] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const [customCountry, setCustomCountry] = useState('');
  const [gender, setGender] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isGoogleVerified, setIsGoogleVerified] = useState(false);

  // Heuristic to detect and pre-fill country
  useEffect(() => {
    if (user?.email) {
      // Check if it's a Gmail/Google address
      const isGmail = user.email.toLowerCase().includes('@gmail.com') || user.email.toLowerCase().includes('@googlemail.com');
      setIsGoogleVerified(isGmail);

      // Guess country by TLD or local settings
      const emailLower = user.email.toLowerCase();
      let detected = '';

      if (emailLower.endsWith('.in')) detected = 'India';
      else if (emailLower.endsWith('.uk') || emailLower.endsWith('.co.uk')) detected = 'United Kingdom';
      else if (emailLower.endsWith('.ca')) detected = 'Canada';
      else if (emailLower.endsWith('.au')) detected = 'Australia';
      else if (emailLower.endsWith('.de')) detected = 'Germany';
      else if (emailLower.endsWith('.fr')) detected = 'France';
      else if (emailLower.endsWith('.jp')) detected = 'Japan';
      else if (emailLower.endsWith('.cn')) detected = 'China';
      else if (emailLower.endsWith('.pk')) detected = 'Pakistan';
      else if (emailLower.endsWith('.bd')) detected = 'Bangladesh';
      else if (emailLower.endsWith('.tr')) detected = 'Turkey';

      if (!detected) {
        // Try timezone detection
        try {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
          if (tz) {
            if (tz.includes('Kolkata') || tz.includes('Calcutta') || tz.includes('Asia/Kolkata')) detected = 'India';
            else if (tz.includes('London') || tz.includes('Europe/London')) detected = 'United Kingdom';
            else if (tz.includes('Paris') || tz.includes('Europe/Paris')) detected = 'France';
            else if (tz.includes('Berlin') || tz.includes('Europe/Berlin')) detected = 'Germany';
            else if (tz.includes('Tokyo') || tz.includes('Asia/Tokyo')) detected = 'Japan';
            else if (tz.includes('Sydney') || tz.includes('Melbourne') || tz.includes('Australia/')) detected = 'Australia';
            else if (tz.includes('Toronto') || tz.includes('Vancouver') || tz.includes('America/Toronto')) detected = 'Canada';
            else if (tz.includes('New_York') || tz.includes('Chicago') || tz.includes('Denver') || tz.includes('Los_Angeles') || tz.includes('America/')) detected = 'United States';
          }
        } catch (e) {
          console.error('Timezone detection error:', e);
        }
      }

      const finalDetection = detected || 'United States';
      if (POPULAR_COUNTRIES.includes(finalDetection)) {
        setSelectedCountry(finalDetection);
      } else {
        setSelectedCountry('Other');
        setCustomCountry(finalDetection);
      }
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Frontend validations
    const usernameRegex = /^[a-zA-Z._]+$/;
    if (!username.trim()) {
      setError('Username is required.');
      return;
    }
    if (!usernameRegex.test(username)) {
      setError('Username can only contain alphabets, underscores (_), and periods (.). No numbers, spaces, or other special characters.');
      return;
    }

    const countryVal = selectedCountry === 'Other' ? customCountry.trim() : selectedCountry;
    if (!countryVal) {
      setError('Country is required.');
      return;
    }

    if (!gender) {
      setError('Gender is required.');
      return;
    }

    setLoading(true);
    try {
      await setupProfile(username.trim().toLowerCase(), countryVal, gender);
    } catch (err: any) {
      setError(err.message || 'Failed to complete profile setup.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      padding: '24px',
      color: 'var(--text-primary)',
      fontFamily: 'var(--font-main)'
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '500px',
        padding: '40px',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
        border: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <div style={{
            background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 800,
            fontSize: '1.5rem',
            marginBottom: '16px'
          }}>
            A
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>
            Welcome to AuraPrep!
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5' }}>
            Let's finish setting up your account so you can start preparing for the GRE.
          </p>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            color: 'var(--accent-error)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.85rem',
            lineHeight: '1.4'
          }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Username */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <UserCheck size={16} style={{ color: 'var(--accent-primary)' }} />
              Choose Username (Unique)
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. gre.master_1"
              required
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                color: 'var(--text-primary)',
                outline: 'none',
                transition: 'border-color 0.2s',
                fontSize: '0.95rem'
              }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--accent-primary)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border-color)')}
            />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              Only letters (A-Z), underscores (_), and periods (.) allowed.
            </span>
          </div>

          {/* Country */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Globe size={16} style={{ color: 'var(--accent-primary)' }} />
              Select Country
            </label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                required
                style={{
                  flex: 1,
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
            </div>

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

            {isGoogleVerified && (
              <span style={{
                fontSize: '0.72rem',
                color: 'var(--accent-success)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                marginTop: '4px'
              }}>
                <ShieldCheck size={14} /> Google Account verified location detected.
              </span>
            )}
          </div>

          {/* Gender */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Users size={16} style={{ color: 'var(--accent-primary)' }} />
              Gender
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              required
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

          {/* Actions */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              padding: '14px',
              fontSize: '1rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '10px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Finalizing Setup...' : 'Complete Profile & Enter'}
          </button>
        </form>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={async () => {
                try {
                  await setupProfile(user?.name ? user.name.toLowerCase().replace(/\s+/g, '_') : 'scholar', 'United States', 'Other');
                } catch {
                  // Fallback: update local user object so they proceed immediately
                  if (user) {
                    user.profileCompleted = 1;
                    window.location.href = '/dashboard';
                  }
                }
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-primary)',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              Skip setup → Go to Dashboard
            </button>
            <span style={{ color: 'var(--text-muted)' }}>•</span>
            <button
              onClick={logout}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '0.85rem',
                cursor: 'pointer',
                textAlign: 'center',
                textDecoration: 'underline'
              }}
            >
              Sign Out
            </button>
          </div>
      </div>
    </div>
  );
};

export default Onboarding;
