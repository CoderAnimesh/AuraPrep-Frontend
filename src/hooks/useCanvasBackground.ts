import { useEffect, type RefObject } from 'react';

export function useCanvasBackground(canvasRef: RefObject<HTMLCanvasElement | null>, theme: 'light' | 'dark') {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const mouse = { x: -1000, y: -1000, active: false };
    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };
    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
      mouse.active = false;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    // Particles Array
    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
      originalRadius: number;
    }

    const particlesCount = theme === 'dark' ? 80 : 15;
    const particles: Particle[] = [];

    const colors = theme === 'dark' 
      ? ['rgba(129, 140, 248, 0.4)', 'rgba(244, 114, 182, 0.4)', 'rgba(14, 165, 233, 0.3)'] 
      : ['rgba(99, 102, 241, 0.08)', 'rgba(236, 72, 153, 0.08)', 'rgba(56, 189, 248, 0.06)'];

    for (let i = 0; i < particlesCount; i++) {
      const radius = theme === 'dark' ? Math.random() * 2 + 1.5 : Math.random() * 80 + 40;
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (theme === 'dark' ? 0.6 : 0.2),
        vy: (Math.random() - 0.5) * (theme === 'dark' ? 0.6 : 0.2),
        radius,
        originalRadius: radius,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      if (theme === 'dark') {
        // Constellation Lines for Dark Mode
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();

          // Connect nearby particles
          for (let j = i + 1; j < particles.length; j++) {
            const p2 = particles[j];
            const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
            if (dist < 120) {
              const alpha = (1 - dist / 120) * 0.12;
              ctx.strokeStyle = `rgba(129, 140, 248, ${alpha})`;
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }

          // Connect to mouse
          if (mouse.active) {
            const mDist = Math.hypot(p.x - mouse.x, p.y - mouse.y);
            if (mDist < 180) {
              const alpha = (1 - mDist / 180) * 0.2;
              ctx.strokeStyle = `rgba(244, 114, 182, ${alpha})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(mouse.x, mouse.y);
              ctx.stroke();
            }
          }
        }
      } else {
        // Soft Blurred Bokeh Orbs for Light Mode
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;

          if (p.x - p.radius < -100 || p.x + p.radius > width + 100) p.vx *= -1;
          if (p.y - p.radius < -100 || p.y + p.radius > height + 100) p.vy *= -1;

          const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          gradient.addColorStop(0, p.color);
          gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = gradient;
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme, canvasRef]);
}
