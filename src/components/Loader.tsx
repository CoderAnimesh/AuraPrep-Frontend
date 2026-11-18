import React from 'react';
import LoaderOne from './ui/loader-one';

interface LoaderProps {
  fullScreen?: boolean;
  message?: string;
}

export const Loader: React.FC<LoaderProps> = ({ fullScreen = false, message = 'Loading...' }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        boxSizing: 'border-box',
        ...(fullScreen
          ? {
              position: 'fixed',
              inset: 0,
              backgroundColor: 'var(--color-bg, #ffffff)',
              zIndex: 99999,
              minHeight: '100vh',
              padding: '2rem',
            }
          : {
              minHeight: '160px',
              padding: '2rem 1rem',
              backgroundColor: 'transparent',
            }),
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
        <LoaderOne />
        {message && (
          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--color-muted, #64748b)',
              fontWeight: 500,
              letterSpacing: '0.02em',
              margin: 0,
            }}
          >
            {message}
          </p>
        )}
      </div>
    </div>
  );
};

export default Loader;
