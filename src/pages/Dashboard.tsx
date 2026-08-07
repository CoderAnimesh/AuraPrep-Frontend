import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar, BookOpen, TrendingUp, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Loader from '../components/Loader';
import { API_BASE_URL } from '../config';

interface VocabStats {
  totalPracticed: number;
  mastered: number;
  learning: number;
  streakWordsCount?: number;
}

interface QuizAttempt {
  id: string;
  section: string;
  totalQuestions: number;
  score: number;
  attemptedAt?: string;
  quizType?: string;
  correctAnswers?: number;
  timeSpentSeconds?: number;
  createdAt?: string;
}

interface PlanTask {
  id: string;
  title: string;
  category: string;
  estimatedMinutes: number;
  completed: boolean;
}

interface PlanDay {
  dayNumber: number;
  title: string;
  focusArea: string;
  completed: boolean;
  tasks: PlanTask[];
}

interface PlanDetails {
  plan: {
    id: string;
    title: string;
    description: string;
  };
  days: PlanDay[];
}

export const Dashboard: React.FC = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [vocabStats, setVocabStats] = useState<VocabStats | null>(null);
  const [quizzes, setQuizzes] = useState<QuizAttempt[]>([]);
  const [planDetails, setPlanDetails] = useState<PlanDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const headers = { 'Authorization': `Bearer ${token}` };

        // Run fetches in parallel using Promise.all
        const vocabPromise = fetch(`${API_BASE_URL}/api/vocab/stats`, { headers }).then(r => r.json());
        const quizPromise = fetch(`${API_BASE_URL}/api/practice/quiz/history`, { headers }).then(r => r.json());
        const plansPromise = fetch(`${API_BASE_URL}/api/study-plans`, { headers }).then(r => r.json());

        const [vocabData, quizData, plans] = await Promise.all([vocabPromise, quizPromise, plansPromise]);

        setVocabStats(vocabData);
        setQuizzes(quizData);

        if (plans.length > 0) {
          const detailRes = await fetch(`${API_BASE_URL}/api/study-plans/${plans[0].id}/days`, { headers });
          const detailData = await detailRes.json();
          setPlanDetails(detailData);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  if (loading) {
    return <Loader message="Loading Dashboard..." />;
  }

  const totalTasks = planDetails?.days.reduce((acc, d) => acc + d.tasks.length, 0) || 0;
  const completedTasks = planDetails?.days.reduce((acc, d) => acc + d.tasks.filter(t => t.completed).length, 0) || 0;
  const planProgressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const renderQuizChart = () => {
    if (quizzes.length === 0) {
      return (
        <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          No quiz scores recorded yet. Go practice to see your performance chart!
        </div>
      );
    }

    const chartData = [...quizzes].slice(0, 5).reverse();
    const width = 400;
    const height = 150;
    const padding = 20;

    const points = chartData.map((q, idx) => {
      const x = padding + (idx * (width - padding * 2)) / Math.max(1, chartData.length - 1);
      const scorePct = q.score / q.totalQuestions;
      const y = height - padding - scorePct * (height - padding * 2);
      return { x, y, ...q };
    });

    const pathD = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

    return (
      <div style={{ position: 'relative', marginTop: '12px' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
          {/* Grid lines */}
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="4 4" />
          <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="4 4" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--border-color)" strokeWidth="0.5" />

          {/* Line Path */}
          {points.length > 1 && (
            <motion.path
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1, ease: 'easeOut' }}
              d={pathD}
              fill="none"
              stroke="url(#chartGradient)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Gradients */}
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--accent-primary)" />
              <stop offset="100%" stopColor="var(--accent-secondary)" />
            </linearGradient>
          </defs>

          {/* Score dots */}
          {points.map((p) => (
            <g key={p.id}>
              <circle
                cx={p.x}
                cy={p.y}
                r="6"
                fill="var(--bg-secondary)"
                stroke="var(--accent-primary)"
                strokeWidth="2.5"
                style={{ cursor: 'pointer' }}
              />
              <text
                x={p.x}
                y={p.y - 12}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="10"
                fontWeight="700"
              >
                {Math.round((p.score / p.totalQuestions) * 100)}%
              </text>
              <text
                x={p.x}
                y={height - 2}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="8"
              >
                {(p.section || p.quizType || 'QUIZ').toUpperCase()}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '2.25rem', marginBottom: '8px' }}>Welcome, {user?.username || user?.name}!</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Track your GRE study schedules, review word progress, and practice questions.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {user?.loginStreak !== undefined && (
            <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-color)', padding: '10px 16px', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center', minWidth: '120px' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Login Streak</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-secondary)' }}>🔥 {user.loginStreak} Day{user.loginStreak > 1 ? 's' : ''}</span>
            </div>
          )}
          {user?.preparationLevel && (
            <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-color)', padding: '10px 16px', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center', minWidth: '120px' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Prep Level</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-primary)' }}>⚡ {user.preparationLevel}</span>
            </div>
          )}
        </div>
      </div>

      {/* Grid Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '24px'
      }}>
        {/* Study Plan Widget */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <Calendar size={22} style={{ color: 'var(--accent-primary)' }} />
              <h3 style={{ fontSize: '1.2rem' }}>Active Study Plan</h3>
            </div>
            {planDetails ? (
              <>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                  {planDetails.plan.title}
                </h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.4 }}>
                  {planDetails.plan.description}
                </p>

                {/* Progress bar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Tasks Complete</span>
                    <span style={{ color: 'var(--accent-primary)' }}>{completedTasks} / {totalTasks} ({planProgressPct}%)</span>
                  </div>
                  <div style={{ height: '8px', borderRadius: 'var(--radius-full)', background: 'var(--border-color)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${planProgressPct}%`, background: 'var(--accent-primary)', transition: 'width 0.5s ease' }} />
                  </div>
                </div>
              </>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No active plans assigned yet.</p>
            )}
          </div>

          <button
            onClick={() => navigate('/plans')}
            className="btn btn-secondary"
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifySelf: 'flex-end', justifyContent: 'center', gap: '8px', padding: '10px' }}
          >
            <span>Continue Plan</span>
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Vocab Tracker Widget */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <BookOpen size={22} style={{ color: 'var(--accent-secondary)' }} />
              <h3 style={{ fontSize: '1.2rem' }}>Vocabulary Center</h3>
            </div>
            {vocabStats ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-color)' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Words Practiced:</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>{vocabStats.totalPracticed}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-color)' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Mastered Words:</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-success)' }}>{vocabStats.mastered}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Currently Learning:</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-warning)' }}>{vocabStats.learning}</span>
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading word statistics...</p>
            )}
          </div>

          <button
            onClick={() => navigate('/vocab')}
            className="btn btn-secondary"
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifySelf: 'flex-end', justifyContent: 'center', gap: '8px', padding: '10px' }}
          >
            <span>Learn Vocabulary</span>
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Practice Performance Widget */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <TrendingUp size={22} style={{ color: 'var(--accent-success)' }} />
              <h3 style={{ fontSize: '1.2rem' }}>Performance History</h3>
            </div>
            {renderQuizChart()}
          </div>

          <button
            onClick={() => navigate('/practice')}
            className="btn btn-secondary"
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifySelf: 'flex-end', justifyContent: 'center', gap: '8px', padding: '10px' }}
          >
            <span>Practice Questions</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
