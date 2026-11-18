import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';
import {
  BookOpen,
  Check,
  Loader2,
  Sparkles,
  Flame,
  Trophy,
  Zap,
  Clock,
  Brain,
  ChevronRight,
  Play,
  CheckCircle2,
  Compass,
  X,
  Target,
  Bot,
  Volume2,
  Lightbulb,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Loader from '../components/Loader';
import VocabStudyChatbot from '../components/VocabStudyChatbot';

interface Task {
  id: string;
  title: string;
  taskType: 'video' | 'quiz' | 'read';
  contentUrl: string;
  duration: number;
  completed: boolean;
  conceptNotes?: string[];
  vocabKeywords?: string[];
}

interface Day {
  id: string;
  dayNumber: number;
  weekNumber: number;
  tasks: Task[];
}

interface PlanData {
  plan: {
    id: string;
    title: string;
    description: string;
  };
  days: Day[];
}

// Professional High-Yield Study Plan Data covering Core GRE Curriculum
const fallbackPlanData: PlanData = {
  plan: {
    id: 'plan-gregmat-2month',
    title: '2-Month Gregmat GRE Mastery Quest',
    description:
      'A structured, spaced-repetition study path covering Quantitative Reasoning, Verbal Logic, 3D Vocabulary Flashcards, and AWA Analytical Writing.',
  },
  days: [
    {
      id: 'day-1',
      dayNumber: 1,
      weekNumber: 1,
      tasks: [
        {
          id: 'task-1-1',
          title: 'Gregmat Quant Foundations: Prime Factorization & Exponent Rules',
          taskType: 'video',
          contentUrl: 'https://www.youtube.com/embed/oX_n2lG_j3I',
          duration: 45,
          completed: false,
          conceptNotes: [
            'Prime factor decomposition & factor tree techniques',
            'Total positive factors formula: (a+1)(b+1)(c+1) for N = p1^a * p2^b * p3^c',
            'Exponent multiplication & division laws (x^a * x^b = x^(a+b))',
            'Even power sign-traps: x^2 = 9 implies x = +3 or -3',
          ],
        },
        {
          id: 'task-1-2',
          title: '3D Vocabulary Drill: Group 1 Words (30 Core Terms)',
          taskType: 'read',
          contentUrl: '/vocab',
          duration: 25,
          completed: false,
          vocabKeywords: ['opaque', 'laconic', 'garrulous', 'taciturn', 'pellucid', 'mitigate'],
        },
        {
          id: 'task-1-3',
          title: 'Adaptive Math Practice Set: Algebra & Exponents',
          taskType: 'quiz',
          contentUrl: '/practice',
          duration: 20,
          completed: false,
        },
      ],
    },
    {
      id: 'day-2',
      dayNumber: 2,
      weekNumber: 1,
      tasks: [
        {
          id: 'task-2-1',
          title: 'Text Completion Strategies: Sentence Equivalence & Contrast Clues',
          taskType: 'video',
          contentUrl: 'https://www.youtube.com/embed/7V2435f79_M',
          duration: 50,
          completed: false,
          conceptNotes: [
            'Math Strategy: assign (+) or (-) charge to the blank before reading answer choices',
            'Identify contrast pivot words: Although, However, Far from, Paradoxically, Despite',
            'Sentence Equivalence pairing strategy: identify two words that produce identical meaning',
            'Eliminate near-synonyms that do not fit the specific contrast charge',
          ],
        },
        {
          id: 'task-2-2',
          title: '3D Vocabulary Drill: Group 2 Words (30 Core Terms)',
          taskType: 'read',
          contentUrl: '/vocab',
          duration: 25,
          completed: false,
          vocabKeywords: ['exacerbate', 'alacrity', 'ephemeral', 'anomalous', 'aberrant', 'bellicose'],
        },
        {
          id: 'task-2-3',
          title: 'Verbal Reasoning Practice: Sentence Equivalence Sprint',
          taskType: 'quiz',
          contentUrl: '/practice',
          duration: 20,
          completed: false,
        },
      ],
    },
    {
      id: 'day-3',
      dayNumber: 3,
      weekNumber: 1,
      tasks: [
        {
          id: 'task-3-1',
          title: 'Geometry Masterclass: Triangles, Angles & Polygon Formulas',
          taskType: 'video',
          contentUrl: 'https://www.youtube.com/embed/O_1vR-9vKtc',
          duration: 60,
          completed: false,
          conceptNotes: [
            'Special right triangles: 30-60-90 (1 : √3 : 2) and 45-45-90 (1 : 1 : √2)',
            'Third Side Rule: |a - b| < c < a + b for any triangle with sides a and b',
            'Interior angle sum formula: (n - 2) * 180° for n-sided polygon',
            'Circle arc length = (θ/360) * 2πr and sector area = (θ/360) * πr^2',
          ],
        },
        {
          id: 'task-3-2',
          title: 'Geometry Whiteboard Scratchpad Practice Session',
          taskType: 'quiz',
          contentUrl: '/practice',
          duration: 30,
          completed: false,
        },
      ],
    },
    {
      id: 'day-4',
      dayNumber: 4,
      weekNumber: 1,
      tasks: [
        {
          id: 'task-4-1',
          title: 'Reading Comprehension: Passage Breakdown & Tone Analysis',
          taskType: 'video',
          contentUrl: 'https://www.youtube.com/embed/jZf_H1uJbHw',
          duration: 45,
          completed: false,
          conceptNotes: [
            'Identify Primary Purpose vs Supporting Evidence in the opening paragraph',
            'Track concession markers: Granted, Admittedly, Of course, To be sure',
            'Classify author tone: Distinguish between objective, skeptical, and laudatory',
            'Eliminate out-of-scope and overly extreme answer choices (always, never)',
          ],
        },
        {
          id: 'task-4-2',
          title: 'AI Verbal Tutor Passage Logic Simulation',
          taskType: 'quiz',
          contentUrl: '/practice',
          duration: 25,
          completed: false,
        },
      ],
    },
    {
      id: 'day-5',
      dayNumber: 5,
      weekNumber: 1,
      tasks: [
        {
          id: 'task-5-1',
          title: 'Data Interpretation: Charts, Tables & Percent Changes',
          taskType: 'video',
          contentUrl: 'https://www.youtube.com/embed/q0_tL1p0N2g',
          duration: 40,
          completed: false,
          conceptNotes: [
            'Percent change formula: ((New - Old) / Old) * 100%',
            'Verify graph axis units: check for thousands vs millions labels',
            'Weighted averages: balance beam method for fast estimation',
            'Avoid visual misinterpretations: look at numeric labels, not bar heights alone',
          ],
        },
        {
          id: 'task-5-2',
          title: 'Data Analysis & Chart Interpretation Practice',
          taskType: 'quiz',
          contentUrl: '/practice',
          duration: 30,
          completed: false,
        },
      ],
    },
    {
      id: 'day-6',
      dayNumber: 6,
      weekNumber: 2,
      tasks: [
        {
          id: 'task-6-1',
          title: 'AWA Analytical Writing: Issue Task Essay Structure & Outlining',
          taskType: 'video',
          contentUrl: 'https://www.youtube.com/embed/c0JzV5vQc9w',
          duration: 45,
          completed: false,
          conceptNotes: [
            '4-paragraph architecture: Introduction, Point 1, Point 2, Concession & Rebuttal',
            'Formulate a nuanced, non-binary thesis statement with explicit scope',
            'Anchor arguments in concrete historical, scientific, or literary examples',
            'Address the strongest counterargument directly to score 5.0+',
          ],
        },
        {
          id: 'task-6-2',
          title: 'AWA Issue Essay Brainstorming & Argument Drafting',
          taskType: 'read',
          contentUrl: '/practice',
          duration: 30,
          completed: false,
        },
      ],
    },
    {
      id: 'day-7',
      dayNumber: 7,
      weekNumber: 2,
      tasks: [
        {
          id: 'task-7-1',
          title: 'Full Section Mock Test: Quant + Verbal Review & Pacing',
          taskType: 'video',
          contentUrl: 'https://www.youtube.com/embed/tM0Q8fC_75E',
          duration: 70,
          completed: false,
          conceptNotes: [
            '2-Pass Strategy: complete all straightforward questions in pass 1 (60% time)',
            'Strict time budgets: 1 min 30 sec per Quant, 1 min 15 sec per Verbal question',
            'Never leave any question blank (no negative marking on GRE)',
            'Systematic error logging: classify into careless, conceptual, or time pressure',
          ],
        },
        {
          id: 'task-7-2',
          title: 'Comprehensive Review Exam: Timed Verbal & Quant Sprint',
          taskType: 'quiz',
          contentUrl: '/practice',
          duration: 45,
          completed: false,
        },
      ],
    },
  ],
};

export const StudyPlans: React.FC = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  // Helper to read local user completion set
  const getSavedCompletedTaskIds = (userId?: string): Set<string> => {
    try {
      const raw = localStorage.getItem(`gregmat_completed_tasks_${userId || 'guest'}`);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch (e) {
      return new Set();
    }
  };

  const [planData, setPlanData] = useState<PlanData>(() => {
    const savedIds = getSavedCompletedTaskIds(user?.id);
    return {
      ...fallbackPlanData,
      days: fallbackPlanData.days.map((d) => ({
        ...d,
        tasks: d.tasks.map((t) => ({
          ...t,
          completed: savedIds.has(t.id),
        })),
      })),
    };
  });

  const [selectedDayId, setSelectedDayId] = useState<string>('day-1');
  const [selectedTrack, setSelectedTrack] = useState<'2month' | '1month' | 'ai'>('2month');
  const [loading, setLoading] = useState(false);

  // Video Player Modal State
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string>('');
  const [activeVideoConceptNotes, setActiveVideoConceptNotes] = useState<string[]>([]);
  const [activeVideoTaskId, setActiveVideoTaskId] = useState<string | null>(null);
  const [activeVideoDuration, setActiveVideoDuration] = useState<number>(45);

  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);

  // Chatbot State
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [chatbotInitialTopic, setChatbotInitialTopic] = useState<string | undefined>(undefined);

  // Local Study Scratchpad Notes
  const [userNotes, setUserNotes] = useState<Record<string, string>>({});
  const [currentNoteText, setCurrentNoteText] = useState('');

  // Gamified XP State (starts at 0 for new user, increments +50 per completed task)
  const [userXp, setUserXp] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`gregmat_user_xp_${user?.id || 'guest'}`);
      return saved ? parseInt(saved, 10) : 0;
    } catch (e) {
      return 0;
    }
  });
  const streakDays = user?.streak || 1;

  useEffect(() => {
    fetchPlanDetails();
  }, [token, user?.id]);

  const fetchPlanDetails = async () => {
    const localSavedIds = getSavedCompletedTaskIds(user?.id);

    if (!token) return;
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const plansRes = await fetch(`${API_BASE_URL}/api/study-plans`, { headers });
      const plans = await plansRes.json();

      if (Array.isArray(plans) && plans.length > 0) {
        const detailRes = await fetch(`${API_BASE_URL}/api/study-plans/${plans[0].id}/days`, { headers });
        const detailData = await detailRes.json();

        if (detailData && detailData.days && detailData.days.length > 0) {
          // Merge rich fallback notes into backend days if needed
          const enrichedDays = detailData.days.map((d: Day, idx: number) => {
            const fallbackDay = fallbackPlanData.days[idx];
            return {
              ...d,
              tasks: d.tasks.map((t: Task, tIdx: number) => {
                const fbTask = fallbackDay?.tasks[tIdx];
                // Task is completed only if recorded in backend progress OR local user completed set
                const isCompleted = t.completed || localSavedIds.has(t.id);
                return {
                  ...t,
                  completed: isCompleted,
                  contentUrl: fbTask?.contentUrl || t.contentUrl,
                  conceptNotes: fbTask?.conceptNotes || t.conceptNotes,
                  vocabKeywords: fbTask?.vocabKeywords || t.vocabKeywords,
                };
              }),
            };
          });

          setPlanData({ ...detailData, days: enrichedDays });
          setSelectedDayId(detailData.days[0]?.id || 'day-1');
        }
      }
    } catch (error) {
      console.warn('Using fallback study plan structure:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    setTogglingTaskId(taskId);

    // Optimistic UI update + XP reward + Local Storage Sync
    setPlanData((prev) => {
      let taskWasCompleted = false;
      const updatedDays = prev.days.map((d) => {
        const updatedTasks = d.tasks.map((t) => {
          if (t.id === taskId) {
            taskWasCompleted = !t.completed;
            return { ...t, completed: !t.completed };
          }
          return t;
        });
        return { ...d, tasks: updatedTasks };
      });

      // Save updated completed tasks set to localStorage
      const allCompletedIds = updatedDays
        .flatMap((d) => d.tasks)
        .filter((t) => t.completed)
        .map((t) => t.id);

      try {
        localStorage.setItem(
          `gregmat_completed_tasks_${user?.id || 'guest'}`,
          JSON.stringify(allCompletedIds)
        );
      } catch (e) {}

      if (taskWasCompleted) {
        setUserXp((xp) => {
          const next = xp + 50;
          try {
            localStorage.setItem(`gregmat_user_xp_${user?.id || 'guest'}`, String(next));
          } catch (e) {}
          return next;
        });
      } else {
        setUserXp((xp) => {
          const next = Math.max(0, xp - 50);
          try {
            localStorage.setItem(`gregmat_user_xp_${user?.id || 'guest'}`, String(next));
          } catch (e) {}
          return next;
        });
      }

      return { ...prev, days: updatedDays };
    });

    if (token) {
      try {
        await fetch(`${API_BASE_URL}/api/study-plans/tasks/${taskId}/toggle`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
      } catch (error) {
        console.error('Error toggling task on backend:', error);
      }
    }

    setTogglingTaskId(null);
  };

  const handleOpenVideo = (task: Task) => {
    setActiveVideoUrl(task.contentUrl);
    setActiveVideoTitle(task.title);
    setActiveVideoConceptNotes(task.conceptNotes || []);
    setActiveVideoTaskId(task.id);
    setActiveVideoDuration(task.duration);
    setCurrentNoteText(userNotes[task.id] || '');
  };

  const handleSaveVideoNote = () => {
    if (activeVideoTaskId) {
      setUserNotes((prev) => ({ ...prev, [activeVideoTaskId]: currentNoteText }));
    }
  };

  const handleOpenChatWithTopic = (topic: string) => {
    setChatbotInitialTopic(topic);
    setIsChatbotOpen(true);
  };

  if (loading) {
    return <Loader message="Initializing Learning Quest Engine..." />;
  }

  const days = planData?.days || fallbackPlanData.days;
  const selectedDay = days.find((d) => d.id === selectedDayId) || days[0];

  // Calculate stats
  const totalTasks = days.reduce((acc, d) => acc + d.tasks.length, 0);
  const completedTasks = days.reduce(
    (acc, d) => acc + d.tasks.filter((t) => t.completed).length,
    0
  );
  const overallProgressPct = Math.round((completedTasks / Math.max(1, totalTasks)) * 100);

  const spacedRepetitionCards = [
    { title: 'Prime Factorization & Exponents', score: 96, status: 'Optimal', reviewDays: 5, color: '#34d399' },
    { title: 'Text Completion & Vocab Group 1', score: 88, status: 'Good', reviewDays: 2, color: '#818cf8' },
    { title: 'Geometry & Circle Formulas', score: 74, status: 'Review Needed Today', reviewDays: 0, color: '#f472b6' },
  ];

  const activeTaskObj = selectedDay.tasks.find((t) => t.id === activeVideoTaskId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '36px', paddingBottom: '80px' }}>
      {/* 1. Header Banner & Gamified Mastery Bar */}
      <div
        className="cosmic-glass"
        style={{
          padding: '32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '24px',
          background: 'linear-gradient(135deg, var(--bg-glass) 0%, var(--accent-glow) 100%)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxWidth: '640px' }}>
          <div className="cosmic-badge">
            <Brain size={16} />
            <span>Spaced Repetition & Quest Progression System</span>
          </div>

          <h1 style={{ fontSize: '2.4rem', fontWeight: 900, lineHeight: 1.15 }} className="cosmic-text-gradient">
            {planData.plan.title}
          </h1>

          <p style={{ color: 'var(--text-secondary)', fontSize: '1.02rem', lineHeight: 1.6 }}>
            {planData.plan.description}
          </p>
        </div>

        {/* Gamified Mastery Stats Card */}
        <div
          style={{
            padding: '20px 24px',
            borderRadius: '20px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color-glow)',
            display: 'flex',
            alignItems: 'center',
            gap: '24px',
            boxShadow: 'var(--card-shadow)',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
              Mastery Rank
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--accent-primary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Trophy size={18} color="#fbbf24" />
              <span>Quant Alchemist II</span>
            </div>
          </div>

          <div style={{ width: '1px', height: '40px', background: 'var(--border-color)' }} />

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
              Study Streak
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#f59e0b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Flame size={18} color="#f59e0b" />
              <span>{streakDays} Days</span>
            </div>
          </div>

          <div style={{ width: '1px', height: '40px', background: 'var(--border-color)' }} />

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
              Total Quest XP
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--accent-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Zap size={18} color="#e879f9" />
              <span>{userXp} XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Track Mode Switcher & Overall Quest Progress Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {[
              { id: '2month', label: '2-Month Gregmat Mastery', icon: Target },
              { id: '1month', label: '1-Month Intensive Sprint', icon: Flame },
              { id: 'ai', label: 'AI Adaptive Weakness Focus', icon: Brain },
            ].map((track) => {
              const Icon = track.icon;
              const active = selectedTrack === track.id;
              return (
                <button
                  key={track.id}
                  onClick={() => setSelectedTrack(track.id as any)}
                  className={`cosmic-tab ${active ? 'active' : ''}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}
                >
                  <Icon size={16} />
                  <span>{track.label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
              Quest Progress: {completedTasks} / {totalTasks} Tasks ({overallProgressPct}%)
            </span>
          </div>
        </div>

        {/* Progress Fill Bar */}
        <div style={{ width: '100%', height: '10px', borderRadius: '9999px', background: 'var(--bg-secondary)', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
          <div
            style={{
              width: `${overallProgressPct}%`,
              height: '100%',
              background: 'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
              transition: 'width 0.4s ease',
              borderRadius: '9999px',
            }}
          />
        </div>
      </div>

      {/* 3. Spaced Repetition Memory Matrix (Ebbinghaus Forgetting Curve Alert) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Clock size={20} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Spaced Repetition Memory Matrix (Ebbinghaus Decay Curve)
            </h3>
          </div>

          <button
            onClick={() => handleOpenChatWithTopic('Review Ebbinghaus spaced repetition memory matrix')}
            className="btn"
            style={{
              padding: '6px 14px',
              fontSize: '0.8rem',
              fontWeight: 700,
              borderRadius: '8px',
              background: 'rgba(99, 102, 241, 0.16)',
              color: '#c7d2fe',
              border: '1px solid rgba(99, 102, 241, 0.35)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Bot size={14} />
            <span>AI Memory Review</span>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
          {spacedRepetitionCards.map((card, idx) => (
            <div
              key={idx}
              className="cosmic-glass"
              style={{
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                borderLeft: `4px solid ${card.color}`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: card.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {card.status}
                </span>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {card.reviewDays === 0 ? 'Review Needed Today ⚡' : `Review in ${card.reviewDays} Days`}
                </span>
              </div>

              <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '1.05rem' }}>
                {card.title}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                <div style={{ width: '65%', height: '6px', borderRadius: '9999px', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
                  <div style={{ width: `${card.score}%`, height: '100%', background: card.color, borderRadius: '9999px' }} />
                </div>
                <button
                  onClick={() => handleOpenChatWithTopic(`Review topic: ${card.title}`)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: card.color,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: 0,
                  }}
                >
                  <span>Review Drill</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Interactive Quest Progression Map & Micro-Sprint Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '32px' }}>
        {/* Left Column: Interactive Milestone Skill Map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={20} color="var(--accent-primary)" />
            <span>Interactive Quest Progression Map</span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {days.map((day) => {
              const dayTasks = day.tasks || [];
              const completedCount = dayTasks.filter((t) => t.completed).length;
              const totalCount = dayTasks.length;
              const isFullyDone = totalCount > 0 && completedCount === totalCount;
              const isSelected = day.id === selectedDayId;

              return (
                <button
                  key={day.id}
                  onClick={() => {
                    setSelectedDayId(day.id);
                    setActiveVideoUrl(null);
                  }}
                  className="cosmic-glass"
                  style={{
                    padding: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    borderRadius: '18px',
                    border: isSelected
                      ? '2px solid var(--accent-primary)'
                      : '1px solid var(--border-color)',
                    background: isSelected
                      ? 'linear-gradient(135deg, var(--bg-glass) 0%, var(--accent-glow) 100%)'
                      : 'var(--bg-glass)',
                    transform: isSelected ? 'translateY(-3px)' : 'none',
                    transition: 'all 0.25s ease',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    {/* Node Milestone Circle */}
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '14px',
                        background: isFullyDone
                          ? 'rgba(16, 185, 129, 0.18)'
                          : isSelected
                          ? 'rgba(99, 102, 241, 0.25)'
                          : 'var(--bg-secondary)',
                        border: `1px solid ${
                          isFullyDone ? '#34d399' : isSelected ? 'var(--accent-primary)' : 'var(--border-color)'
                        }`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isFullyDone ? '#34d399' : isSelected ? 'var(--accent-primary)' : 'var(--text-muted)',
                        fontWeight: 900,
                        fontSize: '1rem',
                      }}
                    >
                      {isFullyDone ? <CheckCircle2 size={22} /> : `D${day.dayNumber}`}
                    </div>

                    <div>
                      <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
                        Week {day.weekNumber} • Day {day.dayNumber} Milestone
                      </div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                        {dayTasks[0]?.title || `Day ${day.dayNumber} Micro-Sprint`}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: isFullyDone ? '#34d399' : 'var(--text-secondary)' }}>
                      {completedCount} / {totalCount} Done
                    </span>
                    <ChevronRight size={18} color={isSelected ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Day Micro-Sprint Workspace */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Zap size={20} color="var(--accent-secondary)" />
            <span>Day {selectedDay.dayNumber} Micro-Sprint Dashboard</span>
          </h3>

          <div className="cosmic-glass" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--accent-primary)', fontWeight: 700 }}>
                  WEEK {selectedDay.weekNumber} • DAY {selectedDay.dayNumber} SPRINT
                </span>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text-primary)', marginTop: '4px' }}>
                  {selectedDay.tasks[0]?.title || `Day ${selectedDay.dayNumber} Target`}
                </h2>
              </div>

              <div style={{ padding: '6px 14px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)', fontSize: '0.82rem', fontWeight: 700 }}>
                +150 Quest XP Total
              </div>
            </div>

            {/* AI Vocab & Reading Assistant Quick-Bar */}
            <div
              style={{
                padding: '14px 18px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.14) 0%, rgba(168, 85, 247, 0.1) 100%)',
                border: '1px solid rgba(129, 140, 248, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
                  }}
                >
                  <Bot size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    VocabMentor AI Copilot
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    Need help reading vocabulary, pronunciations, or sentence logic?
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleOpenChatWithTopic(`Day ${selectedDay.dayNumber} high-frequency vocabulary reading drill`)}
                  className="btn"
                  style={{
                    padding: '6px 12px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    borderRadius: '8px',
                    background: 'rgba(99, 102, 241, 0.2)',
                    color: '#c7d2fe',
                    border: '1px solid rgba(99, 102, 241, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <Volume2 size={13} />
                  <span>Pronounce & Read</span>
                </button>
                <button
                  onClick={() => handleOpenChatWithTopic(`Explain reading comprehension and sentence equivalence contrast clues`)}
                  className="btn"
                  style={{
                    padding: '6px 12px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    borderRadius: '8px',
                    background: 'rgba(168, 85, 247, 0.2)',
                    color: '#f0abfc',
                    border: '1px solid rgba(168, 85, 247, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <BookOpen size={13} />
                  <span>Passage Clues</span>
                </button>
              </div>
            </div>

            {/* Task Checklist Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {selectedDay.tasks.map((task) => {
                const isToggling = togglingTaskId === task.id;

                return (
                  <div
                    key={task.id}
                    className="cosmic-card"
                    style={{
                      padding: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '16px',
                      background: task.completed ? 'rgba(16, 185, 129, 0.06)' : 'var(--bg-glass)',
                      borderColor: task.completed ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-color)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: '240px' }}>
                      {/* Checkbox Trigger */}
                      <button
                        onClick={() => handleToggleTask(task.id)}
                        disabled={isToggling}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '8px',
                          border: `2px solid ${task.completed ? '#34d399' : 'var(--border-color)'}`,
                          background: task.completed ? '#34d399' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          color: '#ffffff',
                          flexShrink: 0,
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {isToggling ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : task.completed ? (
                          <Check size={18} />
                        ) : null}
                      </button>

                      <div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', textDecoration: task.completed ? 'line-through' : 'none', opacity: task.completed ? 0.7 : 1 }}>
                          {task.title}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={14} /> {task.duration} mins
                          </span>
                          <span>•</span>
                          <span style={{ textTransform: 'uppercase', color: 'var(--accent-primary)', fontWeight: 700 }}>
                            {task.taskType}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Launch Action Buttons */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      {task.taskType === 'video' && (
                        <>
                          <button
                            onClick={() => handleOpenVideo(task)}
                            className="btn btn-secondary"
                            style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          >
                            <Play size={14} color="var(--accent-primary)" />
                            <span>Watch Concept</span>
                          </button>
                          <button
                            onClick={() => handleOpenChatWithTopic(`Explain the key concepts of: ${task.title}`)}
                            title="Ask AI concept tutor"
                            style={{
                              background: 'rgba(99, 102, 241, 0.15)',
                              border: '1px solid rgba(99, 102, 241, 0.35)',
                              color: '#c7d2fe',
                              padding: '8px 12px',
                              borderRadius: 'var(--radius-full)',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                            }}
                          >
                            <Bot size={13} />
                            <span>Ask AI</span>
                          </button>
                        </>
                      )}

                      {task.taskType === 'read' && (
                        <>
                          <button
                            onClick={() => navigate('/vocab')}
                            className="btn btn-secondary"
                            style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          >
                            <BookOpen size={14} color="var(--accent-secondary)" />
                            <span>Launch 3D Vocab</span>
                          </button>
                          <button
                            onClick={() => handleOpenChatWithTopic(`Read and pronounce words for: ${task.title}`)}
                            style={{
                              background: 'rgba(168, 85, 247, 0.15)',
                              border: '1px solid rgba(168, 85, 247, 0.35)',
                              color: '#f0abfc',
                              padding: '8px 12px',
                              borderRadius: 'var(--radius-full)',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                            }}
                          >
                            <Volume2 size={13} />
                            <span>Read with AI</span>
                          </button>
                        </>
                      )}

                      {task.taskType === 'quiz' && (
                        <button
                          onClick={() => navigate('/practice')}
                          className="btn-cosmic"
                          style={{ padding: '8px 18px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <Sparkles size={14} />
                          <span>Start Quiz Sprint</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Professional Video Player Modal Overlay */}
      {activeVideoUrl && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(5, 7, 20, 0.88)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            className="cosmic-glass"
            style={{
              width: '100%',
              maxWidth: '920px',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              boxShadow: '0 30px 90px rgba(0,0,0,0.9), 0 0 40px rgba(99, 102, 241, 0.25)',
              borderRadius: '24px',
              border: '1.5px solid rgba(129, 140, 248, 0.35)',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: 'rgba(99, 102, 241, 0.2)',
                      color: '#a5b4fc',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    Interactive Video Module • {activeVideoDuration} mins
                  </span>
                  {activeTaskObj?.completed && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        background: 'rgba(34, 197, 94, 0.2)',
                        color: '#4ade80',
                        fontWeight: 700,
                      }}
                    >
                      ✓ Completed
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: '1.35rem', color: 'var(--text-primary)', fontWeight: 800, marginTop: '6px' }}>
                  {activeVideoTitle || 'Gregmat Concept Video Checkpoint'}
                </h3>
              </div>

              <button
                onClick={() => setActiveVideoUrl(null)}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '10px',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Embedded 16:9 Video Player */}
            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: '18px', background: '#000', boxShadow: '0 10px 40px rgba(0,0,0,0.6)' }}>
              <iframe
                src={activeVideoUrl}
                title="Concept Video Player"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
              />
            </div>

            {/* Video Lesson Key Takeaways & Actions */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '16px',
              }}
            >
              {/* Left: Key Takeaways */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.65)',
                  borderRadius: '14px',
                  padding: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <Lightbulb size={16} color="#fbbf24" />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Core Concepts & Formulas
                  </span>
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                  {activeVideoConceptNotes.length > 0 ? (
                    activeVideoConceptNotes.map((note, idx) => (
                      <li key={idx} style={{ marginBottom: '4px' }}>
                        {note}
                      </li>
                    ))
                  ) : (
                    <>
                      <li>Follow Gregmat foundational step-by-step problem deconstruction.</li>
                      <li>Write down known constraints before evaluating answer choices.</li>
                      <li>Use process of elimination to discard extreme traps.</li>
                    </>
                  )}
                </ul>
              </div>

              {/* Right: Actions & Notes */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    onClick={() => {
                      if (activeVideoTaskId) {
                        handleToggleTask(activeVideoTaskId);
                      }
                    }}
                    className="btn btn-primary"
                    style={{
                      padding: '12px 18px',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      background: activeTaskObj?.completed
                        ? 'rgba(16, 185, 129, 0.2)'
                        : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      border: activeTaskObj?.completed ? '1px solid #10b981' : 'none',
                      color: '#ffffff',
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>{activeTaskObj?.completed ? '✓ Lesson Completed (+50 XP Claimed)' : 'Mark Lesson as Watched (+50 XP)'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveVideoUrl(null);
                      handleOpenChatWithTopic(`Explain video concept: ${activeVideoTitle}`);
                    }}
                    className="btn btn-secondary"
                    style={{
                      padding: '10px 18px',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                    }}
                  >
                    <Bot size={15} color="var(--accent-primary)" />
                    <span>Ask VocabMentor AI About This Video</span>
                  </button>
                </div>

                {/* Quick Lesson Scratchpad Note */}
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    value={currentNoteText}
                    onChange={(e) => setCurrentNoteText(e.target.value)}
                    placeholder="Jot down a quick personal note..."
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'rgba(0, 0, 0, 0.4)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      fontSize: '0.78rem',
                      outline: 'none',
                    }}
                  />
                  <button
                    onClick={handleSaveVideoNote}
                    className="btn"
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'rgba(99, 102, 241, 0.2)',
                      color: '#c7d2fe',
                      border: '1px solid rgba(99, 102, 241, 0.4)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Floating AI Vocab Copilot Trigger Button */}
      <button
        onClick={() => {
          setChatbotInitialTopic(undefined);
          setIsChatbotOpen(!isChatbotOpen);
        }}
        title="Open VocabMentor AI Copilot"
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 999,
          padding: '12px 22px',
          borderRadius: '9999px',
          background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
          color: '#ffffff',
          border: '1.5px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 10px 30px rgba(99, 102, 241, 0.5), 0 0 20px rgba(168, 85, 247, 0.35)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontWeight: 800,
          fontSize: '0.92rem',
          cursor: 'pointer',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
        onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
      >
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Bot size={20} />
          <span
            style={{
              position: 'absolute',
              top: '-3px',
              right: '-3px',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#4ade80',
              boxShadow: '0 0 8px #4ade80',
            }}
          />
        </div>
        <span>VocabMentor AI</span>
      </button>

      {/* 7. Dedicated Vocab & Reading AI Chatbot Drawer/Panel */}
      <VocabStudyChatbot
        isOpen={isChatbotOpen}
        onClose={() => setIsChatbotOpen(false)}
        initialTopic={chatbotInitialTopic}
        selectedDayNumber={selectedDay.dayNumber}
      />
    </div>
  );
};

export default StudyPlans;
