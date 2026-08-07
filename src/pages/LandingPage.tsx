import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { GLSLHills } from '../components/ui/glsl-hills';
import { GlowingStarsCard } from '../components/GlowingStarsCard';
import { InteractiveAITutorDemo } from '../components/InteractiveAITutorDemo';
import { ScoreEstimatorWidget } from '../components/ScoreEstimatorWidget';
import { TypewriterText } from '../components/TypewriterText';
import {
  ArrowRight,
  Sparkles,
  Zap,
  Trophy,
  Edit3,
  Brain,
  Target,
  BarChart3,
  RotateCw,
  Star,
  Compass,
  Flame,
  ShieldCheck,
  Award,
  ChevronDown,
  Users,
  MessageSquare,
} from 'lucide-react';
import gsap from 'gsap';

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const bentoRef = useRef<HTMLDivElement>(null);

  // Showcase state
  const [activeTab, setActiveTab] = useState<'vocab' | 'ai' | 'scratchpad'>('vocab');
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Mini Scratchpad Canvas
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const tl = gsap.timeline();
    tl.fromTo(
      titleRef.current,
      { opacity: 0, y: 35 },
      { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out' }
    );
    tl.fromTo(
      subtitleRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' },
      '-=0.6'
    );
    tl.fromTo(
      buttonRef.current,
      { opacity: 0, scale: 0.9 },
      { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.7)' },
      '-=0.4'
    );

    if (bentoRef.current) {
      const cards = bentoRef.current.children;
      gsap.fromTo(
        cards,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out', delay: 0.3 }
      );
    }
  }, []);

  // Handle mini scratchpad drawing
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.strokeStyle = theme === 'dark' ? '#c084fc' : '#4f46e5';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearMiniCanvas = () => {
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const faqs = [
    {
      q: 'What is AuraPrep and how does it relate to Gregmat?',
      a: 'AuraPrep is an advanced GRE study platform built specifically around Gregmat’s battle-tested 1-Month and 2-Month prep strategies. It enhances your study routine with 3D interactive vocabulary flashcards, real-time math scratchpads, and AI-powered sentence breakdown tools.',
    },
    {
      q: 'Can I access the 3D Vocab flipcards for free?',
      a: 'Yes! All vocabulary groups (1 to 30+) with 3D flipcards, audio pronunciations, contextual GRE sentences, and matching quizzes are accessible for free upon creating an account.',
    },
    {
      q: 'How does the AI Verbal Logic Assistant help with Reading Comprehension?',
      a: 'The AI Verbal Tutor breaks down complex GRE passage sentences into plain English, analyzes tone/attitude, highlights key contrast triggers ("although", "nevertheless"), and explains why incorrect answer choices are traps.',
    },
    {
      q: 'Is AuraPrep mobile and tablet friendly?',
      a: 'Absolutely. All 3D canvas rendering, responsive scratchpads, study plan timelines, and practice test tools are optimized for mobile, tablet, and desktop viewports with light and dark mode support.',
    },
  ];

  const reviews = [
    {
      name: 'Elena Rostova',
      score: 'GRE 334 (Quant 170 / Verbal 164)',
      text: 'AuraPrep’s 3D Vocab flashcards and interactive scratchpad transformed my preparation. Being able to draft geometry formulas alongside timed practice problems gave me test-day confidence.',
      university: 'Stanford MS CS Admit',
    },
    {
      name: 'Marcus Chen',
      score: 'GRE 331 (Quant 168 / Verbal 163)',
      text: 'The AI Verbal Tutor logic breakdowns saved me hours of frustration on Reading Comprehension. The daily Gregmat study plan structure kept me disciplined every single day.',
      university: 'MIT Sloan MBA Admit',
    },
    {
      name: 'Aisha Patel',
      score: 'GRE 328 (Quant 167 / Verbal 161)',
      text: 'The score estimator and weakness heatmaps pinpointed my exact weak spots in prime factorization and sentence equivalence. Highly recommended for serious GRE test takers.',
      university: 'Columbia MS Data Science',
    },
  ];

  return (
    <div style={{ position: 'relative', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: '90px', paddingBottom: '90px' }}>
      {/* 1. GLSL Hills 3D Procedural Background (Theme Adaptive) */}
      <GLSLHills speed={0.45} cameraZ={130} theme={theme} />

      {/* 2. Sleek Dual-Column Hero Section */}
      <section
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '40px',
          alignItems: 'center',
          marginTop: '20px',
          minHeight: '70vh',
        }}
      >
        {/* Left Hero Content */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '24px' }}>
          <div className="cosmic-badge">
            <Sparkles size={16} />
            <span><TypewriterText text="AuraPrep" /> v2.0 • Ultra GRE Ecosystem</span>
          </div>

          <h1
            ref={titleRef}
            className="cosmic-text-gradient"
            style={{
              fontSize: 'clamp(2.8rem, 5.8vw, 4.8rem)',
              lineHeight: 1.1,
              fontWeight: 900,
              letterSpacing: '-0.03em',
            }}
          >
            <span style={{ fontStyle: 'italic', fontWeight: 300, fontSize: '0.85em', color: 'var(--text-secondary)', display: 'block' }}>
              Prep Strategies That Speak
            </span>
            Louder Than Words.
          </h1>

          <p
            ref={subtitleRef}
            style={{
              fontSize: '1.25rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.65,
              maxWidth: '580px',
            }}
          >
            We craft stunning 3D vocabulary visual tools, adaptive Gregmat study plans, and instant AI verbal logic assistants to elevate your GRE score beyond expectations.
          </p>

          <div ref={buttonRef} style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
              className="btn-cosmic"
            >
              <span>{isAuthenticated ? 'Enter Dashboard' : 'Launch Free Account'}</span>
              <ArrowRight size={22} />
            </button>

            <button
              onClick={() => navigate('/vocab')}
              className="btn btn-secondary"
              style={{
                padding: '16px 30px',
                borderRadius: '9999px',
                fontWeight: 600,
              }}
            >
              <Compass size={18} />
              <span>Explore 3D Vocab</span>
            </button>
          </div>

          {/* Social Proof Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginTop: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 600 }}>
              <ShieldCheck size={16} color="#34d399" />
              <span>Gregmat Methodology</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 600 }}>
              <Award size={16} color="#fbbf24" />
              <span>Target 330+ Score</span>
            </div>
          </div>
        </div>

        {/* Right Hero Feature Preview Card */}
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
          <div
            className="cosmic-glass"
            style={{
              width: '100%',
              maxWidth: '460px',
              padding: '32px',
              display: 'flex',
              flexDirection: 'column',
              gap: '24px',
              boxShadow: 'var(--card-shadow)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: 'rgba(99, 102, 241, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Trophy size={22} />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Active Goal
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                    GRE Quant 170 / Verbal 165
                  </div>
                </div>
              </div>
              <div style={{ padding: '4px 10px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontSize: '0.78rem', fontWeight: 700 }}>
                On Track
              </div>
            </div>

            {/* Quick Metrics Progress */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '14px' }}>
              <div style={{ padding: '14px', borderRadius: '14px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Daily Streak</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '2px' }}>
                  14 Days 🔥
                </div>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>3D Vocab Mastered</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-secondary)', marginTop: '2px' }}>
                  480 Words
                </div>
              </div>
            </div>

            {/* Featured Vocab Snapshot */}
            <div style={{ padding: '16px', borderRadius: '16px', background: 'rgba(129, 140, 248, 0.08)', border: '1px solid var(--border-color-glow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 700, marginBottom: '6px' }}>
                <span>FLASHCARD SNAPSHOT</span>
                <span>Group 1</span>
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)' }}>Equivocal</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                adj. Open to more than one interpretation; ambiguous.
              </div>
            </div>

            <button
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: '0.95rem' }}
            >
              <span>{isAuthenticated ? 'Go to Dashboard' : 'Start Your Free Trial'}</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Interactive Score Estimator Section */}
      <section style={{ position: 'relative', zIndex: 2 }}>
        <ScoreEstimatorWidget />
      </section>

      {/* 4. Live Interactive Feature Sandbox */}
      <section style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div className="cosmic-badge" style={{ marginBottom: '12px' }}>
            <Flame size={14} />
            <span>Interactive Live Playground</span>
          </div>
          <h2 style={{ fontSize: '2.4rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: 800 }}>
            Experience Core Features Live
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '620px', margin: '0 auto', fontSize: '1.05rem' }}>
            Test interactive 3D Vocab flipcards, simulate the AI Verbal Logic Assistant, or draw on the scratchpad right here.
          </p>

          {/* Tab Switcher */}
          <div
            style={{
              display: 'inline-flex',
              gap: '12px',
              padding: '8px',
              background: 'var(--bg-glass)',
              borderRadius: '20px',
              border: '1px solid var(--border-color)',
              marginTop: '28px',
              flexWrap: 'wrap',
            }}
          >
            <button
              className={`cosmic-tab ${activeTab === 'vocab' ? 'active' : ''}`}
              onClick={() => setActiveTab('vocab')}
            >
              <Sparkles size={16} style={{ display: 'inline', marginRight: '8px' }} />
              3D Vocab Flipcard
            </button>
            <button
              className={`cosmic-tab ${activeTab === 'ai' ? 'active' : ''}`}
              onClick={() => setActiveTab('ai')}
            >
              <Brain size={16} style={{ display: 'inline', marginRight: '8px' }} />
              AI Verbal Assistant
            </button>
            <button
              className={`cosmic-tab ${activeTab === 'scratchpad' ? 'active' : ''}`}
              onClick={() => setActiveTab('scratchpad')}
            >
              <Edit3 size={16} style={{ display: 'inline', marginRight: '8px' }} />
              Digital Scratchpad
            </button>
          </div>
        </div>

        {/* Sandbox Content Container */}
        <div className="cosmic-glass" style={{ padding: '40px', minHeight: '380px' }}>
          {activeTab === 'vocab' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>
                Group 1 • Word 4 of 30
              </div>

              <div
                className={`card-perspective ${isCardFlipped ? 'flipped' : ''}`}
                onClick={() => setIsCardFlipped(!isCardFlipped)}
                style={{ maxWidth: '520px', height: '240px' }}
              >
                <div className="card-inner">
                  {/* Front */}
                  <div
                    className="card-face card-front"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--card-shadow)',
                    }}
                  >
                    <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--text-primary)', marginBottom: '8px' }}>
                      Aberration
                    </div>
                    <div style={{ fontSize: '1rem', color: 'var(--accent-secondary)', fontStyle: 'italic', fontWeight: 600 }}>
                      noun • /ˌæb.əˈreɪ.ʃən/
                    </div>
                    <div style={{ marginTop: '20px', fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <RotateCw size={15} /> Click card to flip and view GRE definitions & synonyms
                    </div>
                  </div>

                  {/* Back */}
                  <div
                    className="card-face card-back"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--card-shadow)',
                    }}
                  >
                    <div style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '14px', lineHeight: 1.45, fontWeight: 500 }}>
                      "A departure from what is normal, usual, or expected, typically one that is unwelcome."
                    </div>
                    <div style={{ fontSize: '0.95rem', color: 'var(--accent-secondary)', fontWeight: 700 }}>
                      Synonyms: Anomaly, Deviation, Divergence
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <button className="btn btn-secondary" onClick={() => setIsCardFlipped(!isCardFlipped)}>
                  <RotateCw size={18} />
                  <span>Flip Card</span>
                </button>
                <button className="btn-cosmic" onClick={() => navigate('/vocab')} style={{ padding: '12px 28px', fontSize: '0.95rem' }}>
                  <span>Launch 3D Vocab Hub</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'ai' && <InteractiveAITutorDemo />}

          {activeTab === 'scratchpad' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', maxWidth: '640px', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '1rem' }}>
                  Interactive Geometry & Formula Scratchpad (Draw directly below):
                </span>
                <button className="btn btn-secondary" onClick={clearMiniCanvas} style={{ padding: '6px 18px', fontSize: '0.85rem' }}>
                  Clear Canvas
                </button>
              </div>

              <div
                style={{
                  border: '1px solid var(--border-color-glow)',
                  borderRadius: '20px',
                  background: 'var(--bg-secondary)',
                  overflow: 'hidden',
                  boxShadow: 'var(--card-shadow)',
                }}
              >
                <canvas
                  ref={miniCanvasRef}
                  width={640}
                  height={240}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  style={{ cursor: 'crosshair', display: 'block', width: '100%', maxWidth: '640px' }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Bento Feature Grid */}
      <section style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '40px' }}>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--text-primary)', marginBottom: '14px', fontWeight: 800 }}>
            Master Every GRE Section Like a Pro
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '680px', margin: '0 auto', fontSize: '1.08rem' }}>
            Built ground-up with cutting-edge tools to streamline your GRE score growth.
          </p>
        </div>

        <div
          ref={bentoRef}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '32px',
          }}
        >
          <GlowingStarsCard accentColor="#818cf8">
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(99, 102, 241, 0.15)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-primary)',
                marginBottom: '22px',
              }}
            >
              <Zap size={28} />
            </div>
            <h3 style={{ fontSize: '1.45rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: 800 }}>
              Adaptive Study Schedules
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.65 }}>
              Structured day-by-day learning templates with video lecture checkpoints, vocabulary checklists, and targeted quantitative assignments.
            </p>
          </GlowingStarsCard>

          <GlowingStarsCard accentColor="#f472b6">
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(236, 72, 153, 0.15)',
                border: '1px solid rgba(236, 72, 153, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-secondary)',
                marginBottom: '22px',
              }}
            >
              <Sparkles size={28} />
            </div>
            <h3 style={{ fontSize: '1.45rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: 800 }}>
              3D Interactive Vocab Engine
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.65 }}>
              Memorize Gregmat's core word lists through 3D flipping flashcards with audio pronunciations, contextual sentences, and gamified test sets.
            </p>
          </GlowingStarsCard>

          <GlowingStarsCard accentColor="#34d399">
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#34d399',
                marginBottom: '22px',
              }}
            >
              <Edit3 size={28} />
            </div>
            <h3 style={{ fontSize: '1.45rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: 800 }}>
              Authentic Math Scratchpad
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.65 }}>
              Draft formulas and geometry diagrams right alongside practice problems using our built-in ETS calculator and scratchpad workspace.
            </p>
          </GlowingStarsCard>

          <GlowingStarsCard accentColor="#38bdf8">
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8',
                marginBottom: '22px',
              }}
            >
              <Brain size={28} />
            </div>
            <h3 style={{ fontSize: '1.45rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: 800 }}>
              AI Sentence Logic Tutor
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.65 }}>
              Receive instant sentence breakdown analysis, tone evaluation, and logic explanations for tricky Reading Comprehension passages.
            </p>
          </GlowingStarsCard>

          <GlowingStarsCard accentColor="#fbbf24">
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(251, 191, 36, 0.15)',
                border: '1px solid rgba(251, 191, 36, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fbbf24',
                marginBottom: '22px',
              }}
            >
              <Target size={28} />
            </div>
            <h3 style={{ fontSize: '1.45rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: 800 }}>
              Full GRE Practice Engine
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.65 }}>
              Simulate actual test-day conditions with timed Quantitative and Verbal practice sets, realistic pacing timers, and scoring models.
            </p>
          </GlowingStarsCard>

          <GlowingStarsCard accentColor="#c084fc">
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(168, 85, 247, 0.15)',
                border: '1px solid rgba(168, 85, 247, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#c084fc',
                marginBottom: '22px',
              }}
            >
              <BarChart3 size={28} />
            </div>
            <h3 style={{ fontSize: '1.45rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: 800 }}>
              Weakness Analytics & Heatmaps
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.65 }}>
              Track accuracy across topic tags, identify weak spots in geometry or vocabulary, and generate targeted remedial practice sets.
            </p>
          </GlowingStarsCard>
        </div>
      </section>

      {/* 6. Student Reviews / Testimonials Section */}
      <section style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '32px' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="cosmic-badge" style={{ marginBottom: '12px' }}>
            <Users size={14} />
            <span>Wall of Success</span>
          </div>
          <h2 style={{ fontSize: '2.4rem', color: 'var(--text-primary)', fontWeight: 800, marginBottom: '10px' }}>
            What 330+ Scorers Say About AuraPrep
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto' }}>
            Real reviews from students who hit their dream graduate school admissions target.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          {reviews.map((r, i) => (
            <div
              key={i}
              className="cosmic-glass"
              style={{
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', gap: '4px', color: '#fbbf24' }}>
                {[...Array(5)].map((_, s) => (
                  <Star key={s} size={16} fill="#fbbf24" />
                ))}
              </div>

              <p style={{ color: 'var(--text-secondary)', fontSize: '0.98rem', lineHeight: 1.6, fontStyle: 'italic' }}>
                "{r.text}"
              </p>

              <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '1rem' }}>{r.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.university}</div>
                </div>
                <div style={{ padding: '4px 10px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.12)', color: 'var(--accent-primary)', fontSize: '0.78rem', fontWeight: 700 }}>
                  {r.score}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. FAQ Accordion Section */}
      <section style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '28px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="cosmic-badge" style={{ marginBottom: '12px' }}>
            <MessageSquare size={14} />
            <span>Clear Answers</span>
          </div>
          <h2 style={{ fontSize: '2.4rem', color: 'var(--text-primary)', fontWeight: 800, marginBottom: '10px' }}>
            Frequently Asked Questions
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="cosmic-glass"
                style={{
                  padding: '20px 24px',
                  cursor: 'pointer',
                  borderRadius: '16px',
                }}
                onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>{faq.q}</span>
                  <ChevronDown
                    size={20}
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.3s ease',
                      color: 'var(--accent-primary)',
                    }}
                  />
                </div>

                {isOpen && (
                  <p style={{ color: 'var(--text-secondary)', marginTop: '14px', fontSize: '0.96rem', lineHeight: 1.6 }}>
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Galactic CTA Banner */}
      <section
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '70px 40px',
          borderRadius: '32px',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25) 0%, rgba(168, 85, 247, 0.25) 50%, rgba(236, 72, 153, 0.25) 100%)',
          border: '1px solid var(--border-color-glow)',
          boxShadow: 'var(--card-shadow)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '26px',
        }}
      >
        <div className="cosmic-badge">
          <Star size={16} />
          <span>Unlock Your Full Potential</span>
        </div>

        <h2 style={{ fontSize: 'clamp(2.2rem, 4.5vw, 3.2rem)', color: 'var(--text-primary)', maxWidth: '750px', lineHeight: 1.2, fontWeight: 900 }}>
          Ready to Elevate Your GRE Score to 330+?
        </h2>

        <p style={{ color: 'var(--text-secondary)', fontSize: '1.15rem', maxWidth: '620px', lineHeight: 1.6 }}>
          Join thousands of students aiming for top scores with AuraPrep’s cosmic study ecosystem.
        </p>

        <button
          onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
          className="btn-cosmic"
          style={{ padding: '20px 48px', fontSize: '1.15rem', marginTop: '12px' }}
        >
          <span>{isAuthenticated ? 'Go to Your Dashboard' : 'Get Started for Free'}</span>
          <ArrowRight size={24} />
        </button>
      </section>
    </div>
  );
};
