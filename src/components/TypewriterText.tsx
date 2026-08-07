import React, { useState, useEffect } from 'react';

interface TypewriterTextProps {
  text?: string;
  speed?: number;
  pauseDuration?: number;
  className?: string;
  style?: React.CSSProperties;
  loop?: boolean;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text = 'AuraPrep',
  speed = 100,
  pauseDuration = 4000,
  className = '',
  style = {},
  loop = true,
}) => {
  const [displayedText, setDisplayedText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [charIdx, setCharIdx] = useState(0);

  useEffect(() => {
    let timer: number;

    if (!isDeleting && charIdx <= text.length) {
      setDisplayedText(text.slice(0, charIdx));
      timer = window.setTimeout(() => {
        setCharIdx((prev) => prev + 1);
      }, speed);
    } else if (!isDeleting && charIdx > text.length) {
      if (loop) {
        timer = window.setTimeout(() => {
          setIsDeleting(true);
        }, pauseDuration);
      }
    } else if (isDeleting && charIdx >= 0) {
      setDisplayedText(text.slice(0, charIdx));
      timer = window.setTimeout(() => {
        setCharIdx((prev) => prev - 1);
      }, speed / 2);
    } else if (isDeleting && charIdx < 0) {
      setIsDeleting(false);
      setCharIdx(1);
    }

    return () => clearTimeout(timer);
  }, [charIdx, isDeleting, text, speed, pauseDuration, loop]);

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontWeight: 800,
        letterSpacing: '-0.02em',
        ...style,
      }}
    >
      <span>{displayedText}</span>
      <span
        style={{
          display: 'inline-block',
          width: '2px',
          height: '1em',
          backgroundColor: 'var(--accent-primary)',
          marginLeft: '3px',
          animation: 'typewriterBlink 0.9s infinite',
        }}
      />
    </span>
  );
};
