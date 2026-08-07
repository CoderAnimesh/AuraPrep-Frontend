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
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Loader from '../components/Loader';

interface Task {
  id: string;
  title: string;
  taskType: 'video' | 'quiz' | 'read';
  contentUrl: string;
  duration: number;
  completed: boolean;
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

// Fallback Study Plan Data covering 4 Weeks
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
          title: 'Gregmat Quant Foundations: Prime Factorization & Exponents',
          taskType: 'video',
          contentUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          duration: 45,
          completed: true,
        },
        {
          id: 'task-1-2',
          title: '3D Vocabulary Drill: Group 1 Words (30 Core Terms)',
          taskType: 'read',
          contentUrl: '/vocab',
          duration: 25,
          completed: true,
        },
        {
          id: 'task-1-3',
          title: 'Adaptive Math Practice Set: Algebra & Exponents',
          taskType: 'quiz',
          contentUrl: '/practice',
          duration: 20,
          completed: true,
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
          contentUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          duration: 50,
          completed: true,
        },
        {
          id: 'task-2-2',
          title: '3D Vocabulary Drill: Group 2 Words (30 Core Terms)',
          taskType: 'read',
          contentUrl: '/vocab',
          duration: 25,
          completed: false,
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
          contentUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          duration: 60,
          completed: false,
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
          contentUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          duration: 45,
          completed: false,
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
          contentUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          duration: 40,
          completed: false,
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
          contentUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          duration: 45,
          completed: false,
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
          title: 'Full Section Mock Test: Quant + Verbal Review',
          taskType: 'quiz',
          contentUrl: '/practice',
          duration: 70,
          completed: false,
        },
      ],
    },
  ],
};

export const StudyPlans: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [planData, setPlanData] = useState<PlanData>(fallbackPlanData);
  const [selectedDayId, setSelectedDayId] = useState<string>('day-2');
  const [selectedTrack, setSelectedTrack] = useState<'2month' | '1month' | 'ai'>('2month');
  const [loading, setLoading] = useState(false);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string>('');
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);

  // Gamified XP State
  const [userXp, setUserXp] = useState(1450);
  const streakDays = 14;

  useEffect(() => {
    fetchPlanDetails();
  }, [token]);

  const fetchPlanDetails = async () => {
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
          setPlanData(detailData);
          setSelectedDayId(detailData.days[1]?.id || detailData.days[0].id);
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

    // Optimistic UI update + XP reward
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

      if (taskWasCompleted) {
        setUserXp((xp) => xp + 50);
      } else {
        setUserXp((xp) => Math.max(0, xp - 50));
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '36px', paddingBottom: '60px' }}>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Clock size={20} color="var(--accent-primary)" />
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Spaced Repetition Memory Matrix (Ebbinghaus Decay Curve)
          </h3>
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
                <div style={{ width: '70%', height: '6px', borderRadius: '9999px', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
                  <div style={{ width: `${card.score}%`, height: '100%', background: card.color, borderRadius: '9999px' }} />
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {card.score}% Stability
                </span>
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

          <div className="cosmic-glass" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--accent-primary)', fontWeight: 700 }}>
                  WEEK {selectedDay.weekNumber} • DAY {selectedDay.dayNumber} SPRINT
                </span>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-primary)', marginTop: '4px' }}>
                  {selectedDay.tasks[0]?.title || `Day ${selectedDay.dayNumber} Target`}
                </h2>
              </div>

              <div style={{ padding: '6px 14px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)', fontSize: '0.82rem', fontWeight: 700 }}>
                +150 Quest XP Total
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
                      gap: '16px',
                      background: task.completed ? 'rgba(16, 185, 129, 0.06)' : 'var(--bg-glass)',
                      borderColor: task.completed ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-color)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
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
                    <div style={{ display: 'flex', gap: '10px' }}>
                      {task.taskType === 'video' && (
                        <button
                          onClick={() => {
                            setActiveVideoUrl(task.contentUrl);
                            setActiveVideoTitle(task.title);
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <Play size={14} color="var(--accent-primary)" />
                          <span>Watch Concept</span>
                        </button>
                      )}

                      {task.taskType === 'read' && (
                        <button
                          onClick={() => navigate('/vocab')}
                          className="btn btn-secondary"
                          style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <BookOpen size={14} color="var(--accent-secondary)" />
                          <span>Launch 3D Vocab</span>
                        </button>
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

      {/* 5. Embedded Concept Video Player Modal Overlay */}
      {activeVideoUrl && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999,
            background: 'rgba(5, 7, 20, 0.85)',
            backdropFilter: 'blur(16px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            className="cosmic-glass"
            style={{
              width: '100%',
              maxWidth: '800px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.8)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', fontWeight: 800 }}>
                {activeVideoTitle || 'Gregmat Concept Video Checkpoint'}
              </h3>
              <button
                onClick={() => setActiveVideoUrl(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                <X size={24} />
              </button>
            </div>

            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: '16px', background: '#000' }}>
              <iframe
                src={activeVideoUrl}
                title="Concept Video Player"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
