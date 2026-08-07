import React, { useState } from 'react';
import { Bot, CheckCircle2, RefreshCw } from 'lucide-react';

interface QuestionSample {
  sentence: string;
  options: string[];
  correct: string;
  explanation: string;
}

const samples: QuestionSample[] = [
  {
    sentence: "Although the professor's lecture was initially ________, the engaging Q&A session ultimately clarified the intricate theoretical framework.",
    options: ['opaque', 'lucid', 'pellucid', 'comprehensible', 'transparent'],
    correct: 'opaque',
    explanation: 'The sentence sets up a contrast with "Although" against "clarified". Therefore, the blank requires a word meaning hard to understand or unclear ("opaque").',
  },
  {
    sentence: "Far from being ________, the candidate was surprisingly taciturn during the debate, answering questions with brief, single-word responses.",
    options: ['garrulous', 'reserved', 'laconic', 'reticent', 'uncommunicative'],
    correct: 'garrulous',
    explanation: 'The phrase "Far from being" indicates an antonym to "taciturn" (habitually silent/reserved). "Garrulous" means excessively talkative.',
  },
];

export const InteractiveAITutorDemo: React.FC = () => {
  const [sampleIdx, setSampleIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    {
      sender: 'ai',
      text: 'Hello! I am your AuraPrep AI Verbal Tutor. Select an answer choice above to test your sentence breakdown logic!',
    },
  ]);

  const currentSample = samples[sampleIdx];

  const handleSelectOption = (opt: string) => {
    setSelectedOption(opt);
    const isCorrect = opt === currentSample.correct;

    const newMsgs: Array<{ sender: 'user' | 'ai'; text: string }> = [
      { sender: 'user', text: `Selected choice: "${opt}"` },
    ];

    if (isCorrect) {
      newMsgs.push({
        sender: 'ai',
        text: `✨ Spot on! "${opt}" is correct. ${currentSample.explanation}`,
      });
    } else {
      newMsgs.push({
        sender: 'ai',
        text: `❌ Not quite. "${opt}" doesn't fit the contrast clue. The correct answer is "${currentSample.correct}". ${currentSample.explanation}`,
      });
    }

    setMessages((prev) => [...prev, ...newMsgs]);
  };

  const nextQuestion = () => {
    setSampleIdx((prev) => (prev + 1) % samples.length);
    setSelectedOption(null);
    setMessages([
      {
        sender: 'ai',
        text: 'New GRE Text Completion loaded! Analyze the contrast clues and pick an option.',
      },
    ]);
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '24px',
        alignItems: 'stretch',
      }}
    >
      {/* Left: Question Box */}
      <div
        style={{
          background: 'rgba(10, 14, 32, 0.8)',
          borderRadius: '20px',
          padding: '24px',
          border: '1px solid rgba(129, 140, 248, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <span style={{ fontSize: '0.8rem', color: '#c084fc', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>
              GRE Text Completion • Medium
            </span>
            <button
              onClick={nextQuestion}
              className="btn btn-secondary"
              style={{ padding: '4px 12px', fontSize: '0.8rem', gap: '6px' }}
            >
              <RefreshCw size={12} /> Next Question
            </button>
          </div>

          <p style={{ fontSize: '1.05rem', color: '#f1f5f9', lineHeight: 1.6, marginBottom: '20px' }}>
            "{currentSample.sentence}"
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {currentSample.options.map((opt) => {
              const isSelected = selectedOption === opt;
              const isCorrect = opt === currentSample.correct;
              let bg = 'rgba(255, 255, 255, 0.04)';
              let border = 'rgba(255, 255, 255, 0.1)';

              if (selectedOption) {
                if (isCorrect) {
                  bg = 'rgba(16, 185, 129, 0.2)';
                  border = '#10b981';
                } else if (isSelected) {
                  bg = 'rgba(239, 68, 68, 0.2)';
                  border = '#ef4444';
                }
              }

              return (
                <button
                  key={opt}
                  onClick={() => handleSelectOption(opt)}
                  disabled={selectedOption !== null}
                  style={{
                    padding: '12px 18px',
                    borderRadius: '12px',
                    background: bg,
                    border: `1px solid ${border}`,
                    color: '#ffffff',
                    textAlign: 'left',
                    cursor: selectedOption ? 'default' : 'pointer',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>{opt}</span>
                  {selectedOption && isCorrect && <CheckCircle2 size={18} color="#10b981" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: AI Chat Breakdown */}
      <div
        style={{
          background: 'rgba(12, 16, 36, 0.85)',
          borderRadius: '20px',
          padding: '24px',
          border: '1px solid rgba(168, 85, 247, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '380px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '12px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <Bot size={22} color="#c084fc" />
          <span style={{ color: '#ffffff', fontWeight: 700, fontSize: '1rem' }}>AI Tutor Logic Assistant</span>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px 0' }}>
          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                background: m.sender === 'user' ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'rgba(255, 255, 255, 0.06)',
                border: m.sender === 'ai' ? '1px solid rgba(168, 85, 247, 0.25)' : 'none',
                color: '#ffffff',
                padding: '10px 16px',
                borderRadius: m.sender === 'user' ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                maxWidth: '85%',
                fontSize: '0.88rem',
                lineHeight: 1.5,
              }}
            >
              {m.text}
            </div>
          ))}
        </div>

        <div style={{ fontSize: '0.78rem', color: '#94a3b8', textAlign: 'center' }}>
          💡 AI breaks down logic, roots, and contrast triggers instantly.
        </div>
      </div>
    </div>
  );
};
