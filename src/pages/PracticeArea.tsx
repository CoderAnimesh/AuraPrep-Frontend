import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';
import {
  Edit3,
  Clock,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Globe,
  FileText,
  PieChart,
  BookOpen,
  Calculator,
  Award,
  Flag,
  RotateCcw,
  Infinity as InfinityIcon,
  Plus,
  CheckCircle2,
  XCircle,
  Lightbulb,
} from 'lucide-react';

interface Question {
  id: string;
  questionText: string;
  options: string; // JSON string or array
  correctAnswer: string;
  section: 'quant' | 'verbal' | 'awa' | 'di' | 'trivia' | string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
}

// Fallback base question dataset
const fallbackQuestions: Question[] = [
  {
    id: 'f-quant-1',
    questionText: 'If 3x + 7 = 22, what is the value of 6x - 5?',
    options: JSON.stringify(['25', '27', '30', '35']),
    correctAnswer: '25',
    section: 'quant',
    category: 'Algebra',
    difficulty: 'easy',
    explanation: '3x + 7 = 22 => 3x = 15 => x = 5. Therefore 6(5) - 5 = 25.',
  },
  {
    id: 'f-quant-2',
    questionText: 'A circle has an area of 49π. What is its circumference?',
    options: JSON.stringify(['7π', '14π', '28π', '49π']),
    correctAnswer: '14π',
    section: 'quant',
    category: 'Geometry',
    difficulty: 'medium',
    explanation: 'Area = π*r^2 = 49π => r = 7. Circumference = 2*π*7 = 14π.',
  },
  {
    id: 'f-verb-1',
    questionText: 'The researcher was remarkably ________, carefully noting every minute anomaly in the experimental dataset.',
    options: JSON.stringify(['fastidious', 'cursory', 'hasty', 'negligent']),
    correctAnswer: 'fastidious',
    section: 'verbal',
    category: 'Text Completion',
    difficulty: 'medium',
    explanation: '"Fastidious" means showing great attention to detail and accuracy.',
  },
  {
    id: 'f-awa-1',
    questionText: 'Issue Task: "Governments should offer free university tuition to all citizens." Evaluate the position.',
    options: JSON.stringify([
      'Option A: Strongly Agree',
      'Option B: Strongly Disagree',
      'Option C: Qualify with targeted income thresholds',
      'Option D: Alternate - Focus on vocational training',
    ]),
    correctAnswer: 'Option C: Qualify with targeted income thresholds',
    section: 'awa',
    category: 'Issue Essay Analysis',
    difficulty: 'hard',
    explanation: 'Qualifying arguments with targeted nuances yields top GRE AWA scores.',
  },
  {
    id: 'f-di-1',
    questionText: 'Data Analysis: Company revenue increased from $400,000 to $650,000. What is the percent increase?',
    options: JSON.stringify(['37.5%', '62.5%', '50.0%', '75.0%']),
    correctAnswer: '62.5%',
    section: 'di',
    category: 'Percentages & Charts',
    difficulty: 'medium',
    explanation: '((650,000 - 400,000) / 400,000) * 100 = 62.5%.',
  },
];

export const PracticeArea: React.FC = () => {
  const { token } = useAuth();
  const [questions, setQuestions] = useState<Question[]>(fallbackQuestions);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);

  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');

  const [quizActive, setQuizActive] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
  const [showScratchpad, setShowScratchpad] = useState(false);

  const [quizFinished, setQuizFinished] = useState(false);
  const [quizResultScore, setQuizResultScore] = useState<number | null>(null);

  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const timerRef = useRef<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const lastX = useRef(0);
  const lastY = useRef(0);

  useEffect(() => {
    setPage(1);
    fetchQuestions(1, false);
    return () => {
      stopTimer();
    };
  }, [sectionFilter, difficultyFilter]);

  useEffect(() => {
    if (showScratchpad && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#818cf8';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.lineWidth = 3.5;
      }
    }
  }, [showScratchpad]);

  const fetchQuestions = async (pageNum = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);

    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      let url = `${API_BASE_URL}/api/practice/questions/infinite?amount=10&page=${pageNum}&section=${sectionFilter}`;

      const res = await fetch(url, { headers });
      const data = await res.json();

      if (Array.isArray(data) && data.length > 0) {
        if (append) {
          setQuestions((prev) => [...prev, ...data]);
        } else {
          setQuestions(data);
        }
      } else {
        fallbackFilter(append);
      }
    } catch (err) {
      console.warn('Error fetching questions, using procedural infinite engine fallback:', err);
      fallbackFilter(append);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const fallbackFilter = (append: boolean) => {
    let filtered = [...fallbackQuestions];
    if (sectionFilter !== 'all') {
      filtered = filtered.filter((q) => q.section === sectionFilter);
    }
    if (difficultyFilter !== 'all') {
      filtered = filtered.filter((q) => q.difficulty === difficultyFilter);
    }
    const finalSet = filtered.length > 0 ? filtered : fallbackQuestions;
    if (append) {
      setQuestions((prev) => [...prev, ...finalSet]);
    } else {
      setQuestions(finalSet);
    }
  };

  // Fetch Infinite Live Questions (Free OpenTDB API + Engine)
  const fetchInfiniteApiQuestions = async () => {
    setLoading(true);
    const nextPage = page + 1;
    setPage(nextPage);

    try {
      const url = `${API_BASE_URL}/api/practice/questions/infinite?amount=10&page=${nextPage}&section=${sectionFilter}`;
      const res = await fetch(url);
      const data = await res.json();

      const newBatch = Array.isArray(data) && data.length > 0 ? data : fallbackQuestions;
      setQuestions(newBatch);
      setQuizQuestions(newBatch); // Full batch, no 5 question limit!

      setCurrentIdx(0);
      setSelectedAnswers({});
      setFlaggedQuestions({});
      setQuizActive(true);
      setQuizFinished(false);
      setQuizResultScore(null);
      setSecondsElapsed(0);
      startTimer();
    } catch (err) {
      console.warn('Error fetching infinite API questions, using fallback:', err);
      fallbackFilter(false);
      setQuizQuestions(fallbackQuestions);
      setQuizActive(true);
      startTimer();
    } finally {
      setLoading(false);
    }
  };

  const loadMoreInfiniteQuestions = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchQuestions(nextPage, true);
  };

  // Start Quiz with ALL questions in current stream (No 5-question limit!)
  const startQuiz = () => {
    const pool = Array.isArray(questions) && questions.length > 0 ? questions : fallbackQuestions;
    setQuizQuestions([...pool]); // Use ALL loaded questions!
    setCurrentIdx(0);
    setSelectedAnswers({});
    setFlaggedQuestions({});
    setQuizActive(true);
    setQuizFinished(false);
    setQuizResultScore(null);
    setSecondsElapsed(0);
    startTimer();
  };

  // Dynamically append 10 more questions during active quiz session
  const appendMoreToActiveQuiz = async () => {
    const nextPage = page + 1;
    setPage(nextPage);
    try {
      const url = `${API_BASE_URL}/api/practice/questions/infinite?amount=10&page=${nextPage}&section=${sectionFilter}`;
      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setQuizQuestions((prev) => [...prev, ...data]);
        setQuestions((prev) => [...prev, ...data]);
      }
    } catch (err) {
      console.warn('Error appending questions to quiz:', err);
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx < quizQuestions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      // Reached current end -> auto append 10 more questions seamlessly!
      appendMoreToActiveQuiz();
      setCurrentIdx((prev) => prev + 1);
    }
  };

  const startTimer = () => {
    stopTimer();
    timerRef.current = window.setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSelectOption = (qId: string, option: string) => {
    const question = quizQuestions.find((q) => q.id === qId);
    if (!question) return;

    if (question.category === 'Sentence Equivalence') {
      const currentSelection = selectedAnswers[qId] ? selectedAnswers[qId].split(',') : [];
      let nextSelection = [...currentSelection];
      if (nextSelection.includes(option)) {
        nextSelection = nextSelection.filter((o) => o !== option);
      } else {
        if (nextSelection.length < 2) {
          nextSelection.push(option);
        } else {
          nextSelection[1] = option;
        }
      }
      setSelectedAnswers({
        ...selectedAnswers,
        [qId]: nextSelection.join(','),
      });
    } else {
      setSelectedAnswers({
        ...selectedAnswers,
        [qId]: option,
      });
    }
  };

  const toggleFlag = (qId: string) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  const handleFinishQuiz = async () => {
    stopTimer();
    let score = 0;

    quizQuestions.forEach((q) => {
      const userAns = selectedAnswers[q.id] || '';

      if (q.category === 'Sentence Equivalence') {
        const userSet = new Set(userAns.split(','));
        const correctSet = new Set(q.correctAnswer.split(','));
        let match = userSet.size === correctSet.size;
        correctSet.forEach((item) => {
          if (!userSet.has(item)) match = false;
        });
        if (match) score += 1;
      } else {
        if (userAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()) {
          score += 1;
        }
      }
    });

    setQuizResultScore(score);
    setQuizFinished(true);
    setQuizActive(false);

    if (token) {
      try {
        await fetch(`${API_BASE_URL}/api/practice/quiz/submit`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            score,
            totalQuestions: quizQuestions.length,
            section: quizQuestions[0]?.section || 'mixed',
          }),
        });
      } catch (error) {
        console.error('Error submitting quiz results:', error);
      }
    }
  };

  // Scratchpad drawing logic
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const coords = getCanvasCoords(e);
    lastX.current = coords.x;
    lastY.current = coords.y;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCanvasCoords(e);
    ctx.beginPath();
    ctx.moveTo(lastX.current, lastY.current);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();

    lastX.current = coords.x;
    lastY.current = coords.y;
  };

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const parseOptions = (raw: any): string[] => {
    if (Array.isArray(raw)) return raw;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // fallback
    }
    return typeof raw === 'string' ? raw.split(',') : [];
  };

  const currentQ = quizQuestions[currentIdx];
  const displayQuestions = Array.isArray(questions) ? questions : fallbackQuestions;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span className="cosmic-badge">
            <InfinityIcon size={16} />
            <span>Infinite GRE Practice Engine • Full Questions Stream</span>
          </span>
        </div>
        <h1 style={{ fontSize: '2.25rem', marginBottom: '8px' }} className="cosmic-text-gradient">
          Infinite Adaptive Practice & Test Engine
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Solve infinitely generated Quant, Verbal, AWA, Data Interpretation, and OpenTDB API questions under authentic exam conditions.
        </p>
      </div>

      {/* Main Section Selection & Filter Dashboard */}
      {!quizActive && !quizFinished && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Section Filter Tabs */}
          <div
            className="cosmic-glass"
            style={{
              padding: '16px 24px',
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'All Questions', icon: BookOpen },
                { id: 'quant', label: 'Quantitative (Quant)', icon: Calculator },
                { id: 'verbal', label: 'Verbal Reasoning', icon: Sparkles },
                { id: 'awa', label: 'Analytical Writing (AWA)', icon: FileText },
                { id: 'di', label: 'Data Interpretation (DI)', icon: PieChart },
                { id: 'trivia', label: 'Live Science API (OpenTDB)', icon: Globe },
              ].map((sec) => {
                const Icon = sec.icon;
                const active = sectionFilter === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => setSectionFilter(sec.id)}
                    className={`cosmic-tab ${active ? 'active' : ''}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                  >
                    <Icon size={16} />
                    <span>{sec.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Difficulty Filter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Difficulty:
              </span>
              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Action Hero Bar for Infinite Generation */}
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
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <InfinityIcon size={20} color="var(--accent-primary)" />
                <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>
                  {displayQuestions.length} Infinite Questions Loaded (Batch Page {page})
                </h2>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                Click below to start an infinite practice session with complete step-by-step explanations on submission!
              </p>
            </div>

            <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
              <button
                onClick={fetchInfiniteApiQuestions}
                className="btn btn-secondary"
                style={{ padding: '14px 24px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                <InfinityIcon size={18} color="var(--accent-primary)" />
                <span>Fetch New Infinite Batch</span>
              </button>

              <button
                onClick={startQuiz}
                disabled={loading}
                className="btn-cosmic"
                style={{ padding: '14px 32px' }}
              >
                <Sparkles size={18} />
                <span>Start Full Infinite Practice Set ({displayQuestions.length} Questions)</span>
              </button>
            </div>
          </div>

          {/* Question Items Grid Preview */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>
              Active Infinite Question Stream ({displayQuestions.length} Items)
            </h3>

            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                Generating infinite practice questions...
              </div>
            ) : displayQuestions.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No questions found. Click "Fetch New Infinite Batch" to synthesize a fresh question set.
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '18px' }}>
                  {displayQuestions.map((q, i) => (
                    <div
                      key={q.id || i}
                      className="cosmic-card"
                      style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--accent-primary)', fontWeight: 700 }}>
                            {(q.section || 'quant').toUpperCase()} • {q.category}
                          </span>
                          <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.08)', color: 'var(--text-secondary)' }}>
                            {q.difficulty}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.5, fontWeight: 500 }}>
                          {q.questionText}
                        </p>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '8px' }}>
                        {parseOptions(q.options).length} Choices Available
                      </div>
                    </div>
                  ))}
                </div>

                {/* Infinite Load More Button */}
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                  <button
                    onClick={loadMoreInfiniteQuestions}
                    disabled={loadingMore}
                    className="btn btn-secondary"
                    style={{ padding: '14px 36px', fontSize: '1rem', borderRadius: '9999px', display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    <Plus size={18} />
                    <span>{loadingMore ? 'Loading Infinite Batch...' : 'Load 10 More Questions (Infinite)'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Active Quiz Session Workspace */}
      {quizActive && currentQ && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Quiz Top Action Bar */}
          <div
            className="cosmic-glass"
            style={{
              padding: '16px 24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '1.1rem' }}>
                Question {currentIdx + 1} of {quizQuestions.length}
              </span>
              <span style={{ padding: '4px 12px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)', fontSize: '0.82rem', fontWeight: 700 }}>
                {(currentQ.section || 'quant').toUpperCase()} • {currentQ.category}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-warning)', fontWeight: 700 }}>
                <Clock size={18} />
                <span>{formatTime(secondsElapsed)}</span>
              </div>

              <button
                className="btn btn-secondary"
                onClick={() => setShowScratchpad(!showScratchpad)}
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                <Edit3 size={16} />
                <span>{showScratchpad ? 'Hide Scratchpad' : 'Show Scratchpad'}</span>
              </button>

              <button
                className="btn btn-danger"
                onClick={handleFinishQuiz}
                style={{ padding: '8px 20px', fontSize: '0.85rem' }}
              >
                Finish Exam & View Explanations
              </button>
            </div>
          </div>

          {/* Question & Scratchpad Split Layout */}
          <div className="quiz-practice-grid" style={{ display: 'grid', gridTemplateColumns: showScratchpad ? '1fr 1fr' : '1fr', gap: '20px' }}>
            {/* Question Card */}
            <div className="cosmic-glass" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Difficulty: {(currentQ.difficulty || 'medium').toUpperCase()}
                </div>
                <button
                  onClick={() => toggleFlag(currentQ.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'transparent',
                    border: 'none',
                    color: flaggedQuestions[currentQ.id] ? '#ef4444' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  <Flag size={16} fill={flaggedQuestions[currentQ.id] ? '#ef4444' : 'none'} />
                  <span>{flaggedQuestions[currentQ.id] ? 'Flagged' : 'Flag Question'}</span>
                </button>
              </div>

              <h2 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                {currentQ.questionText}
              </h2>

              {/* Answer Choices */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {parseOptions(currentQ.options).map((opt: string) => {
                  const isSelected = selectedAnswers[currentQ.id]?.split(',').includes(opt);

                  return (
                    <button
                      key={opt}
                      onClick={() => handleSelectOption(currentQ.id, opt)}
                      style={{
                        padding: '16px 20px',
                        borderRadius: '14px',
                        background: isSelected
                          ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.25) 0%, rgba(168, 85, 247, 0.25) 100%)'
                          : 'var(--bg-secondary)',
                        border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                        color: 'var(--text-primary)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontWeight: 500,
                        fontSize: '1rem',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {/* Navigation Controls */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px', alignItems: 'center' }}>
                <button
                  className="btn btn-secondary"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                >
                  <ChevronLeft size={18} />
                  <span>Previous</span>
                </button>

                <button
                  className="btn btn-primary"
                  onClick={handleNextQuestion}
                >
                  <span>
                    {currentIdx < quizQuestions.length - 1
                      ? 'Next Question'
                      : 'Load More & Next Question (Infinite)'}
                  </span>
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            {/* Whiteboard Scratchpad */}
            {showScratchpad && (
              <div className="cosmic-glass" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                    Scratchpad Whiteboard
                  </span>
                  <button className="btn btn-secondary" onClick={clearCanvas} style={{ padding: '4px 12px', fontSize: '0.8rem' }}>
                    <RotateCcw size={14} /> Clear
                  </button>
                </div>

                <div style={{ border: '1px solid var(--border-color)', borderRadius: '14px', background: '#090b18', overflow: 'hidden' }}>
                  <canvas
                    ref={canvasRef}
                    width={500}
                    height={400}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={() => setIsDrawing(false)}
                    onMouseLeave={() => setIsDrawing(false)}
                    style={{ cursor: 'crosshair', display: 'block', width: '100%' }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quiz Results & Detailed Question-by-Question Explanations Screen */}
      {quizFinished && quizResultScore !== null && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Header Score Overview Banner */}
          <div
            className="cosmic-glass"
            style={{
              padding: '40px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '20px',
              background: 'linear-gradient(135deg, var(--bg-glass) 0%, var(--accent-glow) 100%)',
            }}
          >
            <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34d399' }}>
              <Award size={32} />
            </div>

            <h2 style={{ fontSize: '2.4rem', color: 'var(--text-primary)', fontWeight: 900 }} className="cosmic-text-gradient">
              Practice Session Completed!
            </h2>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontSize: '3.6rem', fontWeight: 900, color: 'var(--accent-primary)' }}>
                {quizResultScore} / {quizQuestions.length}
              </span>
              <span style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                ({Math.round((quizResultScore / quizQuestions.length) * 100)}% Accuracy)
              </span>
            </div>

            <p style={{ color: 'var(--text-secondary)', maxWidth: '520px', fontSize: '1.02rem' }}>
              Time Elapsed: <strong>{formatTime(secondsElapsed)}</strong>. Below is your detailed itemized breakdown with full step-by-step explanations for every question!
            </p>

            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="btn btn-secondary" onClick={() => setQuizFinished(false)}>
                <RotateCcw size={18} />
                <span>Back to Question Bank</span>
              </button>

              <button className="btn-cosmic" onClick={fetchInfiniteApiQuestions} style={{ padding: '14px 32px' }}>
                <InfinityIcon size={18} />
                <span>Start Next Infinite Practice Set</span>
              </button>
            </div>
          </div>

          {/* Detailed Question-by-Question Explanations List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h3 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', fontWeight: 800 }}>
              Question Breakdown & Step-by-Step Explanations ({quizQuestions.length} Items)
            </h3>

            {quizQuestions.map((q, idx) => {
              const userAns = selectedAnswers[q.id] || 'No Answer Selected';
              const isCorrect = userAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();

              return (
                <div
                  key={q.id || idx}
                  className="cosmic-glass"
                  style={{
                    padding: '28px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '18px',
                    borderLeft: `5px solid ${isCorrect ? '#34d399' : '#ef4444'}`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                        Question #{idx + 1}
                      </span>
                      <span style={{ padding: '4px 10px', borderRadius: '6px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)', fontSize: '0.78rem', fontWeight: 700 }}>
                        {(q.section || 'quant').toUpperCase()} • {q.category}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isCorrect ? '#34d399' : '#ef4444', fontWeight: 700, fontSize: '0.92rem' }}>
                      {isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                      <span>{isCorrect ? 'Correct (+1 Point)' : 'Incorrect'}</span>
                    </div>
                  </div>

                  <h4 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', lineHeight: 1.55 }}>
                    {q.questionText}
                  </h4>

                  {/* Answers Comparison */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                    <div style={{ padding: '14px 18px', borderRadius: '12px', background: isCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', border: `1px solid ${isCorrect ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}` }}>
                      <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '4px' }}>
                        Your Answer
                      </div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: isCorrect ? '#34d399' : '#ef4444' }}>
                        {userAns}
                      </div>
                    </div>

                    <div style={{ padding: '14px 18px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                      <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#34d399', fontWeight: 700, marginBottom: '4px' }}>
                        Correct Answer
                      </div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#34d399' }}>
                        {q.correctAnswer}
                      </div>
                    </div>
                  </div>

                  {/* Explanation Box */}
                  <div
                    style={{
                      padding: '18px 22px',
                      borderRadius: '14px',
                      background: 'rgba(99, 102, 241, 0.08)',
                      border: '1px solid var(--border-color-glow)',
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                    }}
                  >
                    <Lightbulb size={20} color="var(--accent-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-primary)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Step-by-Step Explanation
                      </div>
                      <div style={{ fontSize: '0.98rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        {q.explanation}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
