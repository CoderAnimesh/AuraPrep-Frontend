import React, { useState, useEffect, useRef } from 'react';

interface ScrambleTextProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  scrambleOnHover?: boolean;
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789//_#-[]{}*+<>';

export const ScrambleText: React.FC<ScrambleTextProps> = ({
  text,
  className = '',
  style = {},
  scrambleOnHover = true,
}) => {
  const [displayText, setDisplayText] = useState(text);
  const isAnimating = useRef(false);

  const triggerScramble = () => {
    if (isAnimating.current) return;
    isAnimating.current = true;

    let iteration = 0;
    const maxIterations = text.length * 3;

    const interval = setInterval(() => {
      setDisplayText(
        text
          .split('')
          .map((char, index) => {
            if (char === ' ') return ' ';
            if (index < iteration / 3) return text[index];
            return CHARS[Math.floor(Math.random() * CHARS.length)];
          })
          .join('')
      );

      iteration += 1;
      if (iteration > maxIterations) {
        clearInterval(interval);
        setDisplayText(text);
        isAnimating.current = false;
      }
    }, 25);
  };

  useEffect(() => {
    triggerScramble();
  }, [text]);

  return (
    <span
      className={className}
      style={{ ...style, cursor: scrambleOnHover ? 'pointer' : 'default' }}
      onMouseEnter={scrambleOnHover ? triggerScramble : undefined}
    >
      {displayText}
    </span>
  );
};
