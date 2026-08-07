import React, { useState } from 'react';
import { TrendingUp, Sparkles } from 'lucide-react';

export const ScoreEstimatorWidget: React.FC = () => {
  const [currentQuant, setCurrentQuant] = useState(152);
  const [currentVerbal, setCurrentVerbal] = useState(148);
  const [studyDays, setStudyDays] = useState(45);

  // Projected score boost calculation
  const quantBoost = Math.min(170 - currentQuant, Math.floor((studyDays / 30) * 8));
  const verbalBoost = Math.min(170 - currentVerbal, Math.floor((studyDays / 30) * 7));

  const targetQuant = currentQuant + quantBoost;
  const targetVerbal = currentVerbal + verbalBoost;
  const totalTarget = targetQuant + targetVerbal;
  const totalCurrent = currentQuant + currentVerbal;
  const pointGain = totalTarget - totalCurrent;

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, rgba(13, 17, 38, 0.9) 0%, rgba(30, 20, 50, 0.9) 100%)',
        border: '1px solid rgba(168, 85, 247, 0.4)',
        borderRadius: '24px',
        padding: '36px',
        boxShadow: '0 25px 60px -15px rgba(99, 102, 241, 0.3)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '36px',
        alignItems: 'center',
      }}
    >
      {/* Left: Interactive Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c084fc', fontWeight: 700, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <Sparkles size={16} /> Interactive GRE Target Estimator
        </div>

        <h3 style={{ fontSize: '1.6rem', color: '#ffffff', lineHeight: 1.25 }}>
          Calculate Your Score Target Boost
        </h3>

        {/* Quant Slider */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#f1f5f9', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
            <span>Current Quant Score</span>
            <span style={{ color: '#818cf8', fontWeight: 800 }}>{currentQuant} / 170</span>
          </div>
          <input
            type="range"
            min={130}
            max={168}
            value={currentQuant}
            onChange={(e) => setCurrentQuant(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#818cf8', cursor: 'pointer' }}
          />
        </div>

        {/* Verbal Slider */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#f1f5f9', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
            <span>Current Verbal Score</span>
            <span style={{ color: '#f472b6', fontWeight: 800 }}>{currentVerbal} / 170</span>
          </div>
          <input
            type="range"
            min={130}
            max={168}
            value={currentVerbal}
            onChange={(e) => setCurrentVerbal(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#f472b6', cursor: 'pointer' }}
          />
        </div>

        {/* Duration Slider */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#f1f5f9', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
            <span>Prep Duration</span>
            <span style={{ color: '#38bdf8', fontWeight: 800 }}>{studyDays} Days</span>
          </div>
          <input
            type="range"
            min={15}
            max={90}
            step={15}
            value={studyDays}
            onChange={(e) => setStudyDays(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#38bdf8', cursor: 'pointer' }}
          />
        </div>
      </div>

      {/* Right: Score Output Display */}
      <div
        style={{
          background: 'rgba(15, 20, 45, 0.75)',
          borderRadius: '20px',
          padding: '32px',
          border: '1px solid rgba(129, 140, 248, 0.3)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div style={{ padding: '10px 20px', borderRadius: '9999px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontWeight: 700, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <TrendingUp size={16} /> Projected Gain: +{pointGain} Points
        </div>

        <div style={{ fontSize: '3.6rem', fontWeight: 900, color: '#ffffff', letterSpacing: '-0.02em', lineHeight: 1 }}>
          {totalTarget}{' '}
          <span style={{ fontSize: '1.2rem', color: '#94a3b8', fontWeight: 500 }}>/ 340</span>
        </div>

        <div style={{ display: 'flex', gap: '20px', marginTop: '8px' }}>
          <div style={{ padding: '10px 18px', borderRadius: '12px', background: 'rgba(129, 140, 248, 0.15)', border: '1px solid rgba(129, 140, 248, 0.3)' }}>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Quant Target</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#818cf8' }}>{targetQuant}</div>
          </div>
          <div style={{ padding: '10px 18px', borderRadius: '12px', background: 'rgba(244, 114, 182, 0.15)', border: '1px solid rgba(244, 114, 182, 0.3)' }}>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Verbal Target</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#f472b6' }}>{targetVerbal}</div>
          </div>
        </div>

        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '10px' }}>
          Based on historical AuraPrep student score trajectories following the 2-Month Gregmat plan.
        </p>
      </div>
    </div>
  );
};
