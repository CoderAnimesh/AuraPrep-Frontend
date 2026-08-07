import React, { useEffect, useState } from 'react';

export const Cursor3D: React.FC = () => {
  const [position, setPosition] = useState({ x: -100, y: -100 });
  const [ringPosition, setRingPosition] = useState({ x: -100, y: -100 });
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    let animFrameId: number;

    const onMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
      setHidden(false);

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'A' ||
          target.closest('button') ||
          target.closest('a') ||
          target.closest('.interactive-3d') ||
          target.closest('.carousel-3d-item'))
      ) {
        setHovered(true);
      } else {
        setHovered(false);
      }
    };

    const onMouseLeave = () => setHidden(true);

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseleave', onMouseLeave);

    const followMouse = () => {
      setRingPosition((prev) => ({
        x: prev.x + (position.x - prev.x) * 0.15,
        y: prev.y + (position.y - prev.y) * 0.15,
      }));
      animFrameId = requestAnimationFrame(followMouse);
    };

    animFrameId = requestAnimationFrame(followMouse);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseleave', onMouseLeave);
      cancelAnimationFrame(animFrameId);
    };
  }, [position.x, position.y]);

  if (hidden) return null;

  return (
    <>
      {/* Small precise dot cursor */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '8px',
          height: '8px',
          backgroundColor: 'var(--accent-primary)',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 99999,
          transform: `translate3d(${position.x - 4}px, ${position.y - 4}px, 0) scale(${hovered ? 0.5 : 1})`,
          transition: 'transform 0.15s ease-out, background-color 0.2s ease',
          boxShadow: '0 0 10px var(--accent-primary)',
        }}
      />
      {/* Outer smooth trailing ring */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: hovered ? '48px' : '32px',
          height: hovered ? '48px' : '32px',
          border: '1.5px solid var(--accent-primary)',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 99998,
          transform: `translate3d(${ringPosition.x - (hovered ? 24 : 16)}px, ${ringPosition.y - (hovered ? 24 : 16)}px, 0)`,
          transition: 'width 0.2s ease-out, height 0.2s ease-out, border-color 0.2s ease',
          boxShadow: hovered ? '0 0 20px var(--accent-glow)' : 'none',
          opacity: 0.7,
        }}
      />
    </>
  );
};
