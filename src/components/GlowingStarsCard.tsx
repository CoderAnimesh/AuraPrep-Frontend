import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface GlowingStarsCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  accentColor?: string;
}

export const GlowingStarsCard: React.FC<GlowingStarsCardProps> = ({
  children,
  className = '',
  style = {},
  accentColor = '#818cf8',
}) => {
  const [mouseEnter, setMouseEnter] = useState(false);

  return (
    <div
      onMouseEnter={() => setMouseEnter(true)}
      onMouseLeave={() => setMouseEnter(false)}
      className={`cosmic-card ${className}`}
      style={{
        position: 'relative',
        background: 'rgba(15, 18, 40, 0.65)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(129, 140, 248, 0.2)',
        borderRadius: '24px',
        padding: '32px',
        overflow: 'hidden',
        transition: 'all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
        ...style,
      }}
    >
      {/* Animated Star Matrix background illustration */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: mouseEnter ? 0.8 : 0.45,
          pointerEvents: 'none',
          transition: 'opacity 0.4s ease',
          zIndex: 0,
        }}
      >
        <StarMatrix mouseEnter={mouseEnter} accentColor={accentColor} />
      </div>

      {/* Card Content Overlay */}
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
    </div>
  );
};

const StarMatrix: React.FC<{ mouseEnter: boolean; accentColor: string }> = ({ mouseEnter, accentColor }) => {
  const totalStars = 72;
  const columns = 12;
  const [glowingStars, setGlowingStars] = useState<number[]>([]);
  const highlightedRef = useRef<number[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      highlightedRef.current = Array.from({ length: 6 }, () =>
        Math.floor(Math.random() * totalStars)
      );
      setGlowingStars([...highlightedRef.current]);
    }, 2500);

    return () => clearInterval(interval);
  }, [totalStars]);

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gap: '4px',
        width: '100%',
        height: '100%',
        padding: '16px',
      }}
    >
      {Array.from({ length: totalStars }).map((_, idx) => {
        const isGlowing = glowingStars.includes(idx);
        const delay = (idx % 8) * 0.08;
        return (
          <div
            key={idx}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <motion.div
              initial={{ scale: 1 }}
              animate={{
                scale: mouseEnter || isGlowing ? [1, 1.8, 1.3] : 1,
                backgroundColor: mouseEnter || isGlowing ? accentColor : 'rgba(255, 255, 255, 0.15)',
              }}
              transition={{ duration: 1.5, delay, ease: 'easeInOut' }}
              style={{
                width: '2px',
                height: '2px',
                borderRadius: '50%',
              }}
            />

            <AnimatePresence>
              {(isGlowing || mouseEnter) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 0.8, scale: 1 }}
                  exit={{ opacity: 0, scale: 0 }}
                  transition={{ duration: 1.2, delay }}
                  style={{
                    position: 'absolute',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: accentColor,
                    filter: 'blur(2px)',
                    boxShadow: `0 0 10px ${accentColor}`,
                  }}
                />
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};
