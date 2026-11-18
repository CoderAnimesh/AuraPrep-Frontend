import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Volume2,
  VolumeX,
  Sparkles,
  Send,
  RefreshCw,
  X,
  BookOpen,
  Brain,
  Lightbulb,
  Copy,
  Check,
  ChevronDown,
  MessageSquare,
  HelpCircle,
  Play,
  Flame,
  FileText,
} from 'lucide-react';
import { API_BASE_URL, GEMINI_API_KEY } from '../config';


interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  vocabCards?: VocabBreakdown[];
  passageAnalysis?: PassageAnalysis;
}

interface VocabBreakdown {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  synonyms: string[];
  antonyms: string[];
  mnemonic: string;
  exampleSentence: string;
  greTrap?: string;
}

interface PassageAnalysis {
  mainIdea: string;
  tone: string;
  pivotWords: string[];
  keyVocab: string[];
  simplifiedMeaning: string;
}

// Comprehensive GRE High-Frequency Vocabulary Bank for instant, reliable offline response
const GRE_VOCAB_DATABASE: Record<string, VocabBreakdown> = {
  laconic: {
    word: 'laconic',
    phonetic: '/ləˈkɒn.ɪk/',
    partOfSpeech: 'adjective',
    definition: 'Using very few words; concise to the point of seeming rude or mysterious.',
    synonyms: ['taciturn', 'reticent', 'terse', 'succinct', 'curt'],
    antonyms: ['garrulous', 'loquacious', 'verbose', 'voluble'],
    mnemonic: 'Think "LACK of words on an ICONIC stage" — a speaker who says almost nothing.',
    exampleSentence: 'The general was famous for his laconic dispatches, often replying with a single word.',
    greTrap: 'Do not confuse with "luconic" or "lethargic". In GRE Sentence Equivalence, laconic frequently pairs with taciturn.',
  },
  opaque: {
    word: 'opaque',
    phonetic: '/oʊˈpeɪk/',
    partOfSpeech: 'adjective',
    definition: 'Not able to be seen through; not transparent; hard to understand or explain.',
    synonyms: ['obscure', 'inscrutable', 'unfathomable', 'recondite'],
    antonyms: ['pellucid', 'lucid', 'transparent', 'limpid'],
    mnemonic: 'Think "O-Pack" — tightly packed box you cannot see inside.',
    exampleSentence: 'The legislation was filled with such opaque jargon that even lawyers could not interpret its intent.',
    greTrap: 'Often used metaphorically for concepts, texts, or motives rather than physical glass.',
  },
  garrulous: {
    word: 'garrulous',
    phonetic: '/ˈɡær.əl.əs/',
    partOfSpeech: 'adjective',
    definition: 'Excessively talkative, especially on trivial matters; pointlessly chatty.',
    synonyms: ['loquacious', 'voluble', 'effusive', 'verbose'],
    antonyms: ['taciturn', 'laconic', 'reticent', 'uncommunicative'],
    mnemonic: 'Think "GARR-ulous" like a parrot that goes "Garr! Garr!" nonstop without stopping.',
    exampleSentence: 'The garrulous passenger next to me recounted his entire family genealogy during the three-hour flight.',
    greTrap: 'Differs from "eloquent" (which is persuasive/well-spoken). Garrulous implies annoying or pointless babbling.',
  },
  taciturn: {
    word: 'taciturn',
    phonetic: '/ˈtæs.ɪ.tɜːrn/',
    partOfSpeech: 'adjective',
    definition: 'Reserved or uncommunicative in speech; saying little by habit or disposition.',
    synonyms: ['laconic', 'reticent', 'uncommunicative', 'silent'],
    antonyms: ['garrulous', 'loquacious', 'talkative', 'effusive'],
    mnemonic: 'Think "TACIT" (unspoken/silent) + "TURN" — it is always their turn to stay silent.',
    exampleSentence: 'Far from being friendly, the mentor was austere and taciturn, rarely giving verbal compliments.',
    greTrap: 'Direct antonym to garrulous and loquacious in ETS sentence equivalence.',
  },
  pellucid: {
    word: 'pellucid',
    phonetic: '/pəˈluː.sɪd/',
    partOfSpeech: 'adjective',
    definition: 'Translucently clear; easily understood; free from confusion or obscurity.',
    synonyms: ['lucid', 'limpid', 'transparent', 'crystal-clear'],
    antonyms: ['opaque', 'murky', 'turbid', 'obscure'],
    mnemonic: 'Think "PELLUCID = PURE LUCID" — so lucid you can see right through it.',
    exampleSentence: 'The author wrote in a pellucid style that rendered the most intricate quantum theories accessible.',
    greTrap: 'High-frequency GRE word contrasting with opaque or arcane.',
  },
  mitigate: {
    word: 'mitigate',
    phonetic: '/ˈmɪt.ɪ.ɡeɪt/',
    partOfSpeech: 'verb',
    definition: 'Make less severe, serious, or painful; lessen the gravity of an offense or mistake.',
    synonyms: ['alleviate', 'palliate', 'assuage', 'mollify', 'attenuate'],
    antonyms: ['exacerbate', 'aggravate', 'intensify', 'worsen'],
    mnemonic: 'Think "MIGHTY GATE" that blocks the flood to mitigate the disaster.',
    exampleSentence: 'Planting mangrove trees along the coastline significantly mitigated typhoon storm surges.',
    greTrap: 'Do not confuse with "militate" (militate against means to act as a decisive hindrance).',
  },
  exacerbate: {
    word: 'exacerbate',
    phonetic: '/ɪɡˈzæs.ər.beɪt/',
    partOfSpeech: 'verb',
    definition: 'Make a problem, bad situation, or negative feeling worse.',
    synonyms: ['aggravate', 'worsen', 'inflame', 'intensify'],
    antonyms: ['mitigate', 'alleviate', 'assuage', 'ameliorate'],
    mnemonic: 'Think "EX + ACERBIC (sharp/acidic)" — pouring acid onto an existing wound.',
    exampleSentence: 'The government\'s hasty remarks served only to exacerbate the economic panic.',
    greTrap: 'Exact opposite of ameliorate and mitigate in GRE text completions.',
  },
  alacrity: {
    word: 'alacrity',
    phonetic: '/əˈlæk.rə.ti/',
    partOfSpeech: 'noun',
    definition: 'Brisk and cheerful readiness; eager and enthusiastic willingness.',
    synonyms: ['eagerness', 'readiness', 'promptitude', 'celerity'],
    antonyms: ['lethargy', 'torpor', 'reluctance', 'apathy'],
    mnemonic: 'Think "A-LUCKY-CITY" where people run to work with happy alacrity.',
    exampleSentence: 'Having studied all weekend, she accepted the difficult verbal mock exam with eager alacrity.',
    greTrap: 'Pairs with "celerity" and "eagerness".',
  },
  ephemeral: {
    word: 'ephemeral',
    phonetic: '/ɪˈfem.ər.əl/',
    partOfSpeech: 'adjective',
    definition: 'Lasting for a very short time; fleeting; transitory.',
    synonyms: ['transient', 'evanescent', 'fugacious', 'momentary'],
    antonyms: ['perennial', 'permanent', 'everlasting', 'enduring'],
    mnemonic: 'Think "E-phone is temporary" — tech trends are ephemeral.',
    exampleSentence: 'Fame in the digital era is famously ephemeral, evaporating with the next trending topic.',
    greTrap: 'Often tested against "perennial" or "inveterate" in GRE contrast questions.',
  },
  anomalous: {
    word: 'anomalous',
    phonetic: '/əˈnɒm.ə.ləs/',
    partOfSpeech: 'adjective',
    definition: 'Deviating from what is standard, normal, or expected; irregular.',
    synonyms: ['aberrant', 'atypical', 'divergent', 'exceptional'],
    antonyms: ['normative', 'orthodox', 'typical', 'conforming'],
    mnemonic: 'Think "A-NORMAL-LESS" -> no normal, completely odd.',
    exampleSentence: 'Scientists retested the sample three times to confirm that the spike was genuine and not an anomalous reading.',
    greTrap: 'Pairs directly with aberrant in GRE sentence equivalence.',
  },
  aberrant: {
    word: 'aberrant',
    phonetic: '/æˈber.ənt/',
    partOfSpeech: 'adjective',
    definition: 'Departing from an accepted standard or normal behavior.',
    synonyms: ['anomalous', 'deviant', 'divergent', 'eccentric'],
    antonyms: ['typical', 'normal', 'orthodox', 'standard'],
    mnemonic: 'Think "A-BEAR-IN-ANT-HILL" — completely aberrant behavior!',
    exampleSentence: 'His aberrant behavior during the formal gala astonished the faculty members.',
    greTrap: 'Frequent pair with anomalous in Sentence Equivalence.',
  },
  bellicose: {
    word: 'bellicose',
    phonetic: '/ˈbel.ɪ.koʊs/',
    partOfSpeech: 'adjective',
    definition: 'Demonstrating aggression and willingness to fight; pugnacious.',
    synonyms: ['pugnacious', 'truculent', 'combative', 'belligerent'],
    antonyms: ['pacific', 'conciliatory', 'peaceable', 'irenic'],
    mnemonic: 'Think "BELLI" (Latin for war, like rebellion) + "COSE" -> looking for a war.',
    exampleSentence: 'The foreign minister\'s bellicose rhetoric stoked tensions along the disputed border.',
    greTrap: 'Pairs with pugnacious or truculent.',
  },
};

interface VocabStudyChatbotProps {
  isOpen: boolean;
  onClose: () => void;
  initialTopic?: string;
  selectedDayNumber?: number;
}

export const VocabStudyChatbot: React.FC<VocabStudyChatbotProps> = ({
  isOpen,
  onClose,
  initialTopic,
  selectedDayNumber = 1,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `👋 Greetings! I am your **AuraPrep Vocab & Study Mentor**.\n\nI specialize in helping you read, pronounce, and master GRE vocabulary, sentence logic, and study plan lessons.\n\nAsk me about any word, paste a difficult sentence to analyze, or select a quick drill below!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeechEnabled, setIsSpeechEnabled] = useState(true);
  const [speechRate, setSpeechRate] = useState<number>(0.9);
  const [speakingWord, setSpeakingWord] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isGeminiActive, setIsGeminiActive] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  // Handle initial topic injection if passed
  useEffect(() => {
    if (initialTopic && isOpen) {
      handleUserQuery(`Analyze: "${initialTopic}"`);
    }
  }, [initialTopic, isOpen]);

  // Pronounce audio using browser SpeechSynthesis API
  const handleSpeak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    setSpeakingWord(text);

    const cleanText = text.replace(/[*_#`[\]()]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = speechRate;
    utterance.pitch = 1.0;
    utterance.lang = 'en-US';

    utterance.onend = () => setSpeakingWord(null);
    utterance.onerror = () => setSpeakingWord(null);

    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // GRE Vocab & Passage Analyzer Logic with Gemini Integration
  const handleUserQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    const lower = trimmed.toLowerCase();
    const foundWords = Object.keys(GRE_VOCAB_DATABASE).filter((w) =>
      lower.includes(w)
    );
    const detectedCards: VocabBreakdown[] = foundWords.length > 0 ? foundWords.map((w) => GRE_VOCAB_DATABASE[w]) : [];

    let aiResponseText = '';
    let geminiWorked = false;

    // 1. Try client-side Gemini call first if VITE_GEMINI_API_KEY is configured
    if (GEMINI_API_KEY && GEMINI_API_KEY !== 'your_gemini_api_key_here') {
      try {
        const clientRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `You are VocabMentor AI, a premier GRE verbal & quant reasoning tutor for AuraPrep. Explain clearly and concisely for: "${trimmed}". ${
                        initialTopic ? `Context: ${initialTopic}` : ''
                      }. Include phonetics, concise definition, pairing synonyms, antonyms, and a memorable mnemonic if explaining vocabulary.`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        const clientData = await clientRes.json();
        if (clientData.candidates?.[0]?.content?.parts?.[0]?.text) {
          aiResponseText = clientData.candidates[0].content.parts[0].text;
          geminiWorked = true;
          setIsGeminiActive(true);
        }
      } catch (err) {
        console.warn('Client Gemini call error, trying backend:', err);
      }
    }

    // 2. Try Backend Gemini endpoint if client call was not used
    if (!geminiWorked) {
      try {
        const response = await fetch(`${API_BASE_URL}/api/study-plans/ai-chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: messages.slice(-6).map((m) => ({ sender: m.sender, text: m.text })),
            context: initialTopic,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data && data.success && data.reply) {
            aiResponseText = data.reply;
            geminiWorked = true;
            setIsGeminiActive(true);
          }
        }
      } catch (e) {
        console.warn('Backend Gemini endpoint unreachable:', e);
      }
    }

    // 2. If Gemini API was not configured or offline, use our rich built-in GRE knowledge engine
    if (!geminiWorked) {
      let offlineText = '';
      if (foundWords.length > 0) {
        offlineText = `Here is the comprehensive GRE vocabulary breakdown for **${detectedCards
          .map((c) => c.word)
          .join(', ')}**:`;
      } else if (
        lower.includes('group 1') ||
        lower.includes('today') ||
        lower.includes('day 1') ||
        lower.includes('day 2')
      ) {
        detectedCards.push(
          GRE_VOCAB_DATABASE['opaque'],
          GRE_VOCAB_DATABASE['laconic'],
          GRE_VOCAB_DATABASE['garrulous'],
          GRE_VOCAB_DATABASE['pellucid']
        );
        offlineText = `Here are the foundational **High-Frequency GRE Words** for Day ${selectedDayNumber} Study Sprint:`;
      } else if (
        lower.includes('mnemonic') ||
        lower.includes('memory') ||
        lower.includes('trick')
      ) {
        detectedCards.push(
          GRE_VOCAB_DATABASE['mitigate'],
          GRE_VOCAB_DATABASE['exacerbate'],
          GRE_VOCAB_DATABASE['alacrity']
        );
        offlineText = `💡 Here are 3 memorable **GRE Mnemonic Hooks** that stick permanently in your memory:`;
      } else if (
        lower.includes('quant') ||
        lower.includes('prime') ||
        lower.includes('exponent')
      ) {
        offlineText = `📐 **Day 1 Quant Concept Review: Prime Factorization & Exponent Rules**\n\n` +
          `• **Prime Factor Formula**: If $N = p_1^a \\cdot p_2^b \\cdot p_3^c$, then total positive factors = $(a+1)(b+1)(c+1)$.\n` +
          `• **Key Exponent Rules**:\n` +
          `  - $x^a \\cdot x^b = x^{a+b}$\n` +
          `  - $\\frac{x^a}{x^b} = x^{a-b}$\n` +
          `  - $(x^a)^b = x^{ab}$\n` +
          `  - $x^{-a} = \\frac{1}{x^a}$\n` +
          `• **GRE Trap Alert**: Remember that $0^0$ is undefined, and $x^0 = 1$ for all $x \\neq 0$. Even exponents hide signs (e.g., $x^2 = 9 \\implies x = \\pm 3$).`;
      } else if (
        lower.includes('geometry') ||
        lower.includes('triangle')
      ) {
        offlineText = `📐 **Geometry Masterclass: Triangles & Polygons**\n\n` +
          `• **Third Side Rule**: In any triangle with sides $a$ and $b$, the third side $c$ satisfies: $|a - b| < c < a + b$.\n` +
          `• **Special Right Triangles**:\n` +
          `  - **45-45-90**: Ratio is $1 : 1 : \\sqrt{2}$\n` +
          `  - **30-60-90**: Ratio is $1 : \\sqrt{3} : 2$ (hypotenuse is opposite 90°, $1$ is opposite 30°)\n` +
          `• **Polygon Interior Angles**: Sum = $(n - 2) \\times 180^\\circ$. Each angle of a regular polygon = $\\frac{(n-2) \\times 180^\\circ}{n}$.`;
      } else if (
        lower.includes('contrast') ||
        lower.includes('passage') ||
        lower.includes('reading') ||
        lower.split(' ').length > 8
      ) {
        offlineText = `📖 **Reading Comprehension & Sentence Logic Breakdown**:\n\n` +
          `• **GRE Math Strategy**: Look for pivot clues (e.g. *Although*, *Far from*). They indicate that the first half of the clause is the **exact negative** of the second half.\n` +
          `• **Core Tone**: Analytical & Objective\n` +
          `• **Key Pivot Clues**: Although, Far from, Paradoxically, Nevertheless, Whereas\n` +
          `• **Simplified Meaning**: Surface appearances differ from reality; contrast clues require matching an opposite word.`;
      } else {
        offlineText = `🧠 **GRE Verbal Mentor Analysis for "${trimmed}"**:\n\n` +
          `• **In GRE Context**: When reading passages or sentence completions containing this concept, pay careful attention to **support clues** (*because, since, furthermore*) versus **contrast clues** (*however, despite, paradoxically*).\n\n` +
          `• **Gregmat Pairing Rule**: For Sentence Equivalence, always look for two words that are exact synonyms in this context and produce two sentences with identical meaning.\n\n` +
          `*(💡 Tip: To activate live Google Gemini AI, paste your API key in backend/.env: GEMINI_API_KEY=...)*`;
      }
      aiResponseText = offlineText;
    }

    const aiMsg: ChatMessage = {
      id: `ai-${Date.now()}`,
      sender: 'ai',
      text: aiResponseText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      vocabCards: detectedCards.length > 0 ? detectedCards : undefined,
    };

    setMessages((prev) => [...prev, aiMsg]);
    setIsTyping(false);

    // Auto pronounce first word if speech enabled
    if (isSpeechEnabled && detectedCards.length === 1) {
      handleSpeak(detectedCards[0].word);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        width: '420px',
        maxWidth: 'calc(100vw - 32px)',
        height: '640px',
        maxHeight: 'calc(100vh - 48px)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '24px',
        background: 'rgba(10, 15, 30, 0.94)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1.5px solid rgba(129, 140, 248, 0.35)',
        boxShadow: '0 25px 65px -10px rgba(0, 0, 0, 0.8), 0 0 30px rgba(99, 102, 241, 0.25)',
        overflow: 'hidden',
        animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Chatbot Top Header */}
      <div
        style={{
          padding: '16px 20px',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(168, 85, 247, 0.15) 100%)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)',
            }}
          >
            <Bot size={22} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                VocabMentor AI
              </h3>
              <span
                style={{
                  fontSize: '0.68rem',
                  padding: '2px 7px',
                  borderRadius: '9999px',
                  background: isGeminiActive ? 'rgba(56, 189, 248, 0.2)' : 'rgba(99, 102, 241, 0.2)',
                  color: isGeminiActive ? '#38bdf8' : '#a5b4fc',
                  border: isGeminiActive ? '1px solid rgba(56, 189, 248, 0.4)' : '1px solid rgba(99, 102, 241, 0.4)',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Sparkles size={11} />
                {isGeminiActive ? 'Gemini 1.5 Flash' : 'Gemini Ready'}
              </span>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#94a3b8', margin: 0 }}>
              {isGeminiActive ? 'Live Gemini AI Assistant' : 'Pronunciation • Reading • Mnemonics'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Audio Toggle */}
          <button
            onClick={() => setIsSpeechEnabled(!isSpeechEnabled)}
            title={isSpeechEnabled ? 'Speech Output Enabled (Click to Mute)' : 'Speech Output Muted'}
            style={{
              background: isSpeechEnabled ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              border: `1px solid ${isSpeechEnabled ? 'rgba(99, 102, 241, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
              borderRadius: '8px',
              padding: '6px',
              cursor: 'pointer',
              color: isSpeechEnabled ? '#818cf8' : '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isSpeechEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          {/* Close Window */}
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '6px',
              cursor: 'pointer',
              color: '#94a3b8',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Speed Rate Bar (if audio on) */}
      {isSpeechEnabled && (
        <div
          style={{
            padding: '6px 16px',
            background: 'rgba(0, 0, 0, 0.35)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.72rem',
            color: '#94a3b8',
          }}
        >
          <span>Speech Speed:</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { label: '0.8x (Slow)', val: 0.8 },
              { label: '1.0x (Normal)', val: 1.0 },
              { label: '1.2x (Fast)', val: 1.2 },
            ].map((rate) => (
              <button
                key={rate.val}
                onClick={() => setSpeechRate(rate.val)}
                style={{
                  background: speechRate === rate.val ? 'rgba(99, 102, 241, 0.25)' : 'transparent',
                  color: speechRate === rate.val ? '#c7d2fe' : '#64748b',
                  border: speechRate === rate.val ? '1px solid rgba(99, 102, 241, 0.4)' : 'none',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '0.7rem',
                  fontWeight: speechRate === rate.val ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {rate.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {messages.map((msg) => {
          const isAi = msg.sender === 'ai';

          return (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: isAi ? 'flex-start' : 'flex-end',
                gap: '4px',
              }}
            >
              <div
                style={{
                  maxWidth: '92%',
                  padding: '12px 16px',
                  borderRadius: isAi ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
                  background: isAi ? 'rgba(255, 255, 255, 0.05)' : 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                  border: isAi ? '1px solid rgba(255, 255, 255, 0.08)' : 'none',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  lineHeight: 1.5,
                  boxShadow: isAi ? 'none' : '0 4px 15px rgba(99, 102, 241, 0.3)',
                }}
              >
                {/* Message Body */}
                <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>

                {/* Vocab Breakdown Cards */}
                {msg.vocabCards && msg.vocabCards.length > 0 && (
                  <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {msg.vocabCards.map((card) => (
                      <div
                        key={card.word}
                        style={{
                          background: 'rgba(15, 23, 42, 0.75)',
                          borderRadius: '12px',
                          border: '1px solid rgba(129, 140, 248, 0.3)',
                          padding: '12px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        {/* Word + Pronounce CTA */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#fbbf24', textTransform: 'capitalize' }}>
                              {card.word}
                            </span>
                            <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontStyle: 'italic' }}>
                              {card.phonetic}
                            </span>
                            <span
                              style={{
                                fontSize: '0.68rem',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                background: 'rgba(99, 102, 241, 0.18)',
                                color: '#a5b4fc',
                              }}
                            >
                              {card.partOfSpeech}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              onClick={() => handleSpeak(card.word)}
                              title="Listen to American pronunciation"
                              style={{
                                background: speakingWord === card.word ? 'rgba(34, 197, 94, 0.25)' : 'rgba(99, 102, 241, 0.2)',
                                border: '1px solid rgba(99, 102, 241, 0.35)',
                                color: speakingWord === card.word ? '#4ade80' : '#c7d2fe',
                                borderRadius: '6px',
                                padding: '4px 8px',
                                fontSize: '0.72rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <Volume2 size={13} />
                              <span>Listen</span>
                            </button>
                            <button
                              onClick={() => handleCopy(`${card.word}: ${card.definition}`, card.word)}
                              style={{
                                background: 'rgba(255, 255, 255, 0.06)',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                color: '#94a3b8',
                                borderRadius: '6px',
                                padding: '4px 6px',
                                cursor: 'pointer',
                              }}
                            >
                              {copiedId === card.word ? <Check size={12} color="#4ade80" /> : <Copy size={12} />}
                            </button>
                          </div>
                        </div>

                        {/* Definition */}
                        <div style={{ fontSize: '0.82rem', color: '#e2e8f0', lineHeight: 1.4 }}>
                          {card.definition}
                        </div>

                        {/* Mnemonic Hook */}
                        <div
                          style={{
                            background: 'rgba(245, 158, 11, 0.12)',
                            borderLeft: '3px solid #f59e0b',
                            padding: '6px 10px',
                            borderRadius: '0 6px 6px 0',
                            fontSize: '0.76rem',
                            color: '#fef3c7',
                          }}
                        >
                          <strong style={{ color: '#fbbf24' }}>💡 Mnemonic: </strong>
                          {card.mnemonic}
                        </div>

                        {/* Synonyms & Antonyms */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '0.74rem' }}>
                          <div>
                            <span style={{ color: '#38bdf8', fontWeight: 700 }}>Pairs/Synonyms: </span>
                            <span style={{ color: '#cbd5e1' }}>{card.synonyms.join(', ')}</span>
                          </div>
                          <div>
                            <span style={{ color: '#f87171', fontWeight: 700 }}>Antonyms: </span>
                            <span style={{ color: '#cbd5e1' }}>{card.antonyms.join(', ')}</span>
                          </div>
                        </div>

                        {/* Example sentence with Listen */}
                        <div
                          style={{
                            fontSize: '0.76rem',
                            color: '#94a3b8',
                            fontStyle: 'italic',
                            paddingTop: '6px',
                            borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span>"{card.exampleSentence}"</span>
                          <button
                            onClick={() => handleSpeak(card.exampleSentence)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#818cf8',
                              cursor: 'pointer',
                              padding: '2px',
                              flexShrink: 0,
                            }}
                          >
                            <Volume2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Passage Analysis Result */}
                {msg.passageAnalysis && (
                  <div
                    style={{
                      marginTop: '10px',
                      background: 'rgba(15, 23, 42, 0.65)',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      border: '1px solid rgba(168, 85, 247, 0.3)',
                      fontSize: '0.78rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div>
                      <strong style={{ color: '#c084fc' }}>Simplified Meaning: </strong>
                      <span style={{ color: '#e2e8f0' }}>{msg.passageAnalysis.simplifiedMeaning}</span>
                    </div>
                  </div>
                )}
              </div>

              <span style={{ fontSize: '0.65rem', color: '#64748b', padding: '0 4px' }}>
                {msg.timestamp}
              </span>
            </div>
          );
        })}

        {isTyping && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px' }}>
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                background: 'rgba(99, 102, 241, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={15} color="#818cf8" />
            </div>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              <span className="typing-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#818cf8', animation: 'bounce 1s infinite' }} />
              <span className="typing-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#818cf8', animation: 'bounce 1s infinite 0.2s' }} />
              <span className="typing-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#818cf8', animation: 'bounce 1s infinite 0.4s' }} />
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '6px' }}>
                Analyzing vocabulary & logic...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompt Chips */}
      <div
        style={{
          padding: '8px 14px',
          background: 'rgba(0, 0, 0, 0.4)',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          display: 'flex',
          gap: '6px',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
        }}
      >
        {[
          { label: '🗣️ Pronounce Group 1 Vocab', query: 'Show and pronounce Group 1 vocabulary' },
          { label: '💡 Hard Vocab Mnemonics', query: 'Give me hard GRE words with mnemonics' },
          { label: '📖 Reading Passage Logic', query: 'How to break down contrast clues in reading passages?' },
          { label: '📐 Quant Exponents Review', query: 'Review prime factorization & exponents formulas' },
          { label: '⚡ Rapid Vocab Drill', query: 'Quiz me on laconic, opaque, and garrulous' },
        ].map((chip, idx) => (
          <button
            key={idx}
            onClick={() => handleUserQuery(chip.query)}
            style={{
              padding: '4px 10px',
              borderRadius: '9999px',
              background: 'rgba(99, 102, 241, 0.12)',
              border: '1px solid rgba(99, 102, 241, 0.25)',
              color: '#c7d2fe',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'all 0.15s ease',
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Input Text Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleUserQuery(inputValue);
        }}
        style={{
          padding: '12px 16px',
          background: 'rgba(15, 23, 42, 0.85)',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Ask a word (e.g. laconic), paste sentence, or ask video logic..."
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: '12px',
            background: 'rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            color: '#ffffff',
            fontSize: '0.84rem',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || isTyping}
          style={{
            padding: '10px 14px',
            borderRadius: '12px',
            background: inputValue.trim()
              ? 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)'
              : 'rgba(255, 255, 255, 0.08)',
            border: 'none',
            color: inputValue.trim() ? '#ffffff' : '#64748b',
            cursor: inputValue.trim() ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease',
          }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default VocabStudyChatbot;
