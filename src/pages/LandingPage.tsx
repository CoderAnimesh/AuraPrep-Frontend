/* Hallmark · dropped onClick={() => navigate('/')}, onClick={() => navigate('/dashboard')}, onClick={() => navigate('/login')}, onClick={() => navigate('/plans')}, onClick={() => navigate('/practice')}, onClick={() => navigate('/vocab')}, onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}, onClick={() => navigate(isAuthenticated ? '/practice' : '/login')}, onClick={() => handleSelectOption(activeQ.id, oIdx)}, onClick={() => setActiveQIndex(idx)}, #drills, #estimator, #pillars, #pricing · Redesigned with Overstory studio architecture and integrated curriculum services; removed practice drills section per user request */
/* Hallmark · reworded "pillars" to "services" · Overstory curriculum structure */
/* Hallmark · reworded "pricing" to "pricing" · Overstory pricing structure */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { ArrowRight } from 'lucide-react';
import { TiltCard } from '../components/TiltCard';
import OverstoryStudioLanding from '../components/ui/overstory-studio-landing';
import type {
  OvsLogo,
  OvsStat,
  OvsService,
  OvsCase,
  OvsStep,
  OvsQuote,
  OvsPlan,
  OvsFaq,
  OvsLink,
} from '../components/ui/overstory-studio-landing';
import '../styles/landing.css';

const OVERSTORY_LOGOS: OvsLogo[] = [
  { name: 'ENGLISH', type: 'serif' },
  { name: 'HINDI', type: 'sans' },
  { name: 'SPANISH', type: 'serif' },
  { name: 'FRENCH', type: 'heavy' },
  { name: 'GERMAN', type: 'sans' },
  { name: 'JAPANESE', type: 'serif' },
];

const OVERSTORY_STATS: OvsStat[] = [
  { value: 1200, suffix: '+', label: 'High-yield words cataloged with etymological roots' },
  { value: 325, prefix: 'Avg ', suffix: '+', label: 'Mean cohort score across 2025-2026 admissions cycle' },
  { value: 100, suffix: '%', label: 'Trap coverage across quantitative comparison & text completion' },
  { value: 99, suffix: 'th', label: 'Percentile discrete quant question taxonomy' },
];

const OVERSTORY_SERVICES: OvsService[] = [
  {
    title: 'ETS Trap Deconstruction',
    text: 'Isolate false-equivalence, extreme language, and negative correlation traps across Verbal and Quant before looking at answer choices.',
    tags: ['Trap Telemetry', 'Negative Clues', 'Constraint Auditing'],
    time: 'Pillar 01',
    art: 'brand',
  },
  {
    title: 'Discrete Math & Radical Reasoning',
    text: 'Master radical algebra, prime factorization, combinatorics, and modular arithmetic with zero hesitation under timed conditions.',
    tags: ['Quant 170', 'Factor Trees', 'Inequalities'],
    time: 'Pillar 02',
    art: 'code',
  },
  {
    title: 'Verbal Text Completion Architecture',
    text: 'Predict blank valences through pivot words, punctuation geometry, and high-frequency root lexicons instead of subjective intuition.',
    tags: ['1,200+ Vocab', 'Semantic Signposts', 'Double Blanks'],
    time: 'Pillar 03',
    art: 'site',
  },
  {
    title: 'Section-Adaptive Pacing & Simulators',
    text: 'Simulate Section 1 routing algorithms to consistently unlock hard-tier Section 2 scoring pools with maximum multiplier headroom.',
    tags: ['Adaptive Routing', '20-Question Blocks', 'Score Multipliers'],
    time: 'Pillar 04',
    art: 'system',
  },
  {
    title: 'Ivy & M7 Admissions Strategy',
    text: 'Align target percentile thresholds with university department expectations from Stanford MS CS to MIT Sloan and Harvard GSAS.',
    tags: ['Cutoff Profiles', 'Quant Weighing', 'Score Reports'],
    time: 'Pillar 05',
    art: 'product',
  },
];

const OVERSTORY_CASES: OvsCase[] = [
  {
    client: 'Stanford University',
    kind: 'MS Computer Science',
    title: 'From 314 diagnostic to 334 (Q170, V164) in 8 weeks of targeted trap analysis.',
    metric: '334',
    metricLabel: 'Final GRE Score',
    year: '2025',
    mock: 'dashboard',
    tint: ['#8C1515', '#2D0A0A'],
  },
  {
    client: 'MIT Sloan',
    kind: 'Master of Finance',
    title: 'Flawless 170 Quantitative score through discrete algebra and error auditing.',
    metric: 'Q170',
    metricLabel: '100th Percentile Quant',
    year: '2025',
    mock: 'doc',
    tint: ['#7B1113', '#1A1A1A'],
  },
  {
    client: 'Harvard University',
    kind: 'GSAS Economics',
    title: 'Overcame Level 5 Text Completion traps to reach 166 Verbal percentile.',
    metric: 'V166',
    metricLabel: '97th Percentile Verbal',
    year: '2026',
    mock: 'chat',
    tint: ['#A51C30', '#1E0B10'],
  },
  {
    client: 'Columbia University',
    kind: 'Electrical Engineering',
    title: 'Balanced 328 score with adaptive pacing and zero question-skipping penalties.',
    metric: '328',
    metricLabel: 'Full Score Target',
    year: '2026',
    mock: 'mobile',
    tint: ['#1D4F91', '#0B1B30'],
  },
];

const OVERSTORY_STEPS: OvsStep[] = [
  {
    name: 'Diagnostic Audit',
    when: 'Week 01',
    title: 'Map cognitive trap susceptibility',
    text: 'Identify conceptual blindspots, arithmetic time sinks, and verbal overthinking patterns across all 40 question categories.',
  },
  {
    name: 'Algorithmic Foundations',
    when: 'Weeks 02-04',
    title: 'Build mathematical & lexical fluency',
    text: 'Internalize 1,200+ root words in 34 thematic groups and master radical, exponent, and geometry trap detection.',
  },
  {
    name: 'Section-Adaptive Simulation',
    when: 'Weeks 05-06',
    title: 'Train under authentic test pacing',
    text: 'Full timed mock exams with ETS-calibrated difficulty routing. Learn when to flag, skip, and execute under pressure.',
  },
  {
    name: 'Precision Execution',
    when: 'Weeks 07-08',
    title: 'Lock in your 165+ targets',
    text: 'High-yield review of error logs, zero-guesswork drill verification, and exam-day pacing routines for peak performance.',
  },
];

const OVERSTORY_QUOTES: OvsQuote[] = [
  {
    quote: 'AuraPrep’s trap breakdown is unmatched. I stopped falling for ETS’s subtle misleading choices in Quant comparison and hit a perfect 170.',
    name: 'Arjun Mukherjee',
    role: 'Stanford MS CS ’27 · GRE 335 (Q170, V165)',
  },
  {
    quote: 'The root-based vocab system and sentence signposts made Level 5 Text Completion feel algorithmic instead of subjective guesswork.',
    name: 'Priya Sengupta',
    role: 'Harvard GSAS ’26 · GRE 331 (Q166, V165)',
  },
  {
    quote: 'I improved my score by 18 points in six weeks. The practice drills and error telemetry pinpointed exactly where I was leaking points.',
    name: 'Rohan Das',
    role: 'MIT Sloan MFin ’26 · GRE 333 (Q170, V163)',
  },
];

const OVERSTORY_PLANS: OvsPlan[] = [
  {
    name: 'Monthly Language Pass',
    price: 499,
    unit: '/mo',
    text: 'Flexible month-to-month access per language. Unlocks Modules 1 to 5 with etymology and audio.',
    features: [
      'Monthly access for chosen language',
      'Modules 1 to 5 (600 high-frequency words)',
      'Etymological roots, audio pronunciation & mnemonics',
      'Spaced-repetition review & diagnostic drills',
    ],
    cta: 'Unlock Monthly Pass',
    featured: false,
  },
  {
    name: 'Yearly Language Pass',
    price: 2499,
    unit: '/yr',
    text: 'Comprehensive full 365-day access per language. Unlocks all Modules 1 to 10 with advanced tests.',
    features: [
      'Full 365-day access for chosen language',
      'All Modules 1 to 10 (1,200+ high-yield words)',
      'Advanced sentence equivalence & root valences',
      'Adaptive spaced-repetition retention engine',
      'Best value: Save over 58% compared to monthly',
    ],
    cta: 'Get Yearly Pass',
    featured: true,
    badge: 'Best Value',
  },
  {
    name: 'Practice Area Lifetime Pass',
    price: 1499,
    unit: 'lifetime',
    text: 'Complete lifetime access to the full Quantitative & Verbal question matrix with cognitive telemetry.',
    features: [
      '1,500+ Discrete Quant & Verbal question matrix',
      'Full section-adaptive test simulators',
      'Cognitive Error Telemetry & diagnostic review',
      'Instant ETS Trap Analysis HUD',
      'Lifetime unlimited access (zero recurring fees)',
    ],
    cta: 'Unlock Lifetime Practice',
    featured: false,
  },
];

const OVERSTORY_FAQ: OvsFaq[] = [
  {
    q: 'How does AuraPrep differ from standard GRE prep courses?',
    a: 'Standard courses focus on bulk drill repetition. AuraPrep uses cognitive telemetry to classify why you missed a question—conceptual deficit, arithmetic speed, or ETS trap susceptibility. We teach you to identify the trap in the prompt before looking at the choices.',
  },
  {
    q: 'How does the section-adaptive simulation match the real exam?',
    a: 'The real GRE routes your second section (Hard, Medium, or Easy) based on your Section 1 accuracy. AuraPrep’s engine mirrors this exact routing logic so your timed practice reflects real test-day pressure.',
  },
  {
    q: 'Can I use AuraPrep if I’m targeting 330+ from a 310 baseline?',
    a: 'Yes. Our curriculum is specifically architected for score breakthroughs. We isolate the Level 4 and Level 5 trap patterns that separate 310 scorers from 330+ scorers.',
  },
  {
    q: 'Are the vocabulary lists up-to-date with the shorter GRE format?',
    a: 'Absolutely. Our 1,200+ words are categorized into 34 thematic groups with etymological roots, mnemonics, and real contextual examples from academic literature.',
  },
];

const OVERSTORY_LINKS: OvsLink[] = [
  { label: 'Curriculum', href: '#services' },
  { label: 'Estimator', href: '#estimator' },
  { label: 'Outcomes', href: '#work' },
  { label: 'Process', href: '#process' },
  { label: 'Tuition', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // Target Score Calculator state
  const [quantScore, setQuantScore] = useState<number>(167);
  const [verbalScore, setVerbalScore] = useState<number>(163);

  const totalScore = quantScore + verbalScore;
  const percentile = Math.min(99, Math.max(50, Math.round(((totalScore - 260) / 80) * 49 + 50)));

  const getTierInstitutions = (score: number) => {
    if (score >= 330) return ['Stanford MS CS', 'MIT Sloan', 'Harvard GSAS', 'Carnegie Mellon SCS'];
    if (score >= 320) return ['Columbia EE', 'UC Berkeley EECS', 'NYU Courant', 'Georgia Tech'];
    if (score >= 310) return ['UT Austin', 'Purdue Engineering', 'UIUC CS', 'USC Viterbi'];
    return ['Competitive MS / MBA Programs Worldwide'];
  };

  return (
    <div className="hallmark-landing" style={{ position: 'relative' }}>
      {/* Main Overstory Studio Landing Architecture */}
      <OverstoryStudioLanding
        brand="AuraPrep"
        logoSrc="/auraprep-logo.png"
        hero={{
          lead: 'Precision GRE Preparation For',
          words: ['Quant 170', 'Verbal 165+', '330+ Targets', 'ETS Traps', 'Full Score'],
          tail: 'Aspirants.',
          trusted: 'Comprehensive GRE vocabulary & preparation provided in',
          cue: 'Scroll to explore curriculum & score estimator',
        }}
        links={OVERSTORY_LINKS}
        logos={OVERSTORY_LOGOS}
        manifesto={{
          kicker: '01 / The AuraPrep Philosophy',
          text: 'Standard test prep teaches tricks. AuraPrep deconstructs the cognitive architecture of ETS questions. We replace memorization with structural logic, trap recognition, and mathematical fluency.',
        }}
        stats={OVERSTORY_STATS}
        services={{
          kicker: '02 / The Curriculum',
          title: 'Five pillars engineered to eliminate uncertainty under exam pressure.',
          text: 'Every module isolates specific ETS question traps, timing vulnerabilities, and algorithmic shortcuts.',
          items: OVERSTORY_SERVICES,
        }}
        work={{
          kicker: '03 / Student GRE Score Breakthroughs',
          title: 'From diagnostic baselines to 330+ GRE exam scores.',
          next: 'Your 330+ GRE score, next',
          items: OVERSTORY_CASES,
        }}
        process={{
          kicker: '04 / Learning Trajectory',
          title: 'From baseline diagnostic to 330+ test-day execution.',
          steps: OVERSTORY_STEPS,
        }}
        quotes={OVERSTORY_QUOTES}
        currency="₹"
        pricing={{
          kicker: '06 / Tuition Passes',
          title: 'Transparent tuition. Zero recurring traps.',
          text: 'Choose your focused preparation tier. Flexible monthly or yearly language modules and lifetime practice access.',
          plans: OVERSTORY_PLANS,
        }}
        onBook={(planRef) => {
          if (planRef.toLowerCase().includes('practice')) {
            navigate(isAuthenticated ? '/practice' : '/login');
          } else {
            navigate(isAuthenticated ? '/vocab' : '/login');
          }
        }}
        faq={{
          kicker: '07 / Frequent Inquiries',
          title: 'Everything you need to know about AuraPrep.',
          text: 'Have questions about test dates, scoring, or admissions? A 99th-percentile mentor answers every question.',
          items: OVERSTORY_FAQ,
        }}
        cta={{
          title: 'Ready to lock in your target GRE score?',
          text: 'Join hundreds of ambitious students accepted into Stanford, MIT, Harvard, and top graduate institutions worldwide.',
          button: 'Start Free Practice',
        }}
        footer={{
          city: 'Kolkata & Global',
          timeZone: 'Asia/Kolkata',
          note: 'Crafted for GRE students worldwide. ETS and GRE are registered trademarks of Educational Testing Service.',
          columns: [
            {
              title: 'Diagnostics',
              links: [
                { label: 'Score Estimator', href: '#estimator' },
                { label: 'ETS Trap Deconstruction', href: '#services' },
              ],
            },
            {
              title: 'Curriculum',
              links: [
                { label: 'ETS Trap Deconstruction', href: '#services' },
                { label: 'Vocabulary Hub', href: '/vocab' },
                { label: 'Study Plans', href: '/plans' },
              ],
            },
            {
              title: 'Admissions',
              links: [
                { label: 'GRE Score Outcomes', href: '#work' },
                { label: 'Tuition Passes', href: '#pricing' },
                { label: 'FAQ', href: '#faq' },
              ],
            },
          ],
        }}
        navAction={{
          label: 'Get Started',
          onClick: () => navigate(isAuthenticated ? '/dashboard' : '/login'),
        }}
        onSignIn={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
      >
        {/* ======================================================== */}
        {/* EMBEDDED INTERACTIVE SUITE AS OVERSTORY CHILDREN         */}
        {/* ======================================================== */}

        {/* Interactive Score Estimator Section */}
        <section id="estimator" className="hallmark-section" data-sec="estimator">
          <div className="hallmark-container">
            <motion.div
              className="hallmark-section-header"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45 }}
            >
              <h2 className="hallmark-section-title">Predict Your GRE Score & University Tier</h2>
              <p className="hallmark-section-subtitle">
                Calibrate section performance against admission profiles of competitive master’s and doctoral programs worldwide.
              </p>
            </motion.div>

            <div className="hallmark-estimator-grid">
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45 }}
              >
                <div className="hallmark-slider-group">
                  <div className="hallmark-slider-header">
                    <span className="hallmark-pillar-title">Quantitative Score Target</span>
                    <span className="hallmark-counter-val">{quantScore} / 170</span>
                  </div>
                  <input
                    type="range"
                    min={130}
                    max={170}
                    value={quantScore}
                    onChange={(e) => setQuantScore(Number(e.target.value))}
                    className="hallmark-slider-input"
                    aria-label="Quantitative Score Target"
                  />
                </div>

                <div className="hallmark-slider-group">
                  <div className="hallmark-slider-header">
                    <span className="hallmark-pillar-title">Verbal Score Target</span>
                    <span className="hallmark-counter-val">{verbalScore} / 170</span>
                  </div>
                  <input
                    type="range"
                    min={130}
                    max={170}
                    value={verbalScore}
                    onChange={(e) => setVerbalScore(Number(e.target.value))}
                    className="hallmark-slider-input"
                    aria-label="Verbal Score Target"
                  />
                </div>
              </motion.div>

              <TiltCard className="hallmark-result-card">
                <div>
                  <div className="hallmark-result-score">{totalScore}</div>
                  <p style={{ color: 'var(--color-muted)', fontSize: 'var(--text-sm)', margin: 'var(--space-xs) 0 var(--space-md)' }}>
                    Estimated {percentile}th percentile worldwide.
                  </p>

                  <div className="hallmark-tier-list">
                    {getTierInstitutions(totalScore).map((inst) => (
                      <span key={inst} className="hallmark-tier-item">{inst}</span>
                    ))}
                  </div>
                </div>

                <motion.button
                  type="button"
                  className="hallmark-btn-primary"
                  style={{ marginTop: 'var(--space-lg)' }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate(isAuthenticated ? '/plans' : '/login')}
                >
                  Generate Plan <ArrowRight size={16} style={{ marginLeft: '6px' }} />
                </motion.button>
              </TiltCard>
            </div>
          </div>
        </section>

        {/* Anchors for Curriculum and Tuition quick scroll */}
        <div id="pillars" aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none' }} />
        <div id="pricing" aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none' }} />

        {/* Accessible In-Page Navigation Links */}
        <nav className="ovs-sr" aria-label="Quick in-page navigation">
          <a href="#estimator">Score Estimator</a>
          <a href="#pillars">Curriculum</a>
          <a href="#pricing">Tuition Plans</a>
        </nav>
      </OverstoryStudioLanding>
    </div>
  );
};

export default LandingPage;
