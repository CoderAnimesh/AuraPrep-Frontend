import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';
import {
  Volume2,
  Trophy,
  Brain,
  List,
  Sparkles,
  Globe,
  Lock,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  Play,
  Clock,
  GripVertical,
  AlertTriangle,
} from 'lucide-react';
import Loader from '../components/Loader';
import RazorpayModal from '../components/RazorpayModal';

interface Word {
  id: string;
  word: string;
  partOfSpeech: string;
  definition: string;
  synonyms: string;
  exampleSentence: string;
  groupNumber: number;
  status: 'not_started' | 'learning' | 'mastered';
  streak: number;
}

type TabType = 'flashcards' | 'list' | 'sentence_test';

const LANGUAGE_MAP = [
  { code: 'english', label: 'English (GRE Standard)', locale: 'en-US', langCode: 'en' },
  { code: 'hindi', label: 'Hindi (हिन्दी)', locale: 'hi-IN', langCode: 'hi' },
  { code: 'spanish', label: 'Spanish (Español)', locale: 'es-ES', langCode: 'es' },
  { code: 'french', label: 'French (Français)', locale: 'fr-FR', langCode: 'fr' },
  { code: 'german', label: 'German (Deutsch)', locale: 'de-DE', langCode: 'de' },
  { code: 'japanese', label: 'Japanese (日本語)', locale: 'ja-JP', langCode: 'ja' },
];

export const VocabHub: React.FC = () => {
  const { user, token } = useAuth();
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('flashcards');

  const unlockedLanguagesMap = React.useMemo<Record<string, { plan: string; expiresAt: string }>>(() => {
    try {
      if (user && user.unlockedLanguages) {
        return JSON.parse(user.unlockedLanguages);
      }
    } catch (e) {}
    return {};
  }, [user]);

  const isLanguageUnlocked = (langCode: string): boolean => {
    const code = langCode.toLowerCase();
    if (code === 'english') return true; // English module 1 is always free

    const langData = unlockedLanguagesMap[code];
    if (langData && langData.expiresAt && new Date(langData.expiresAt).getTime() > Date.now()) {
      return true;
    }

    // Backwards-compatibility with old subscriptions
    if (
      user?.vocabPlanType &&
      user.vocabPlanType !== 'none' &&
      user.vocabExpiresAt &&
      new Date(user.vocabExpiresAt).getTime() > Date.now()
    ) {
      return true;
    }

    return false;
  };

  const getLanguagePlan = (langCode: string): 'monthly' | 'yearly' | 'none' => {
    const code = langCode.toLowerCase();
    const langData = unlockedLanguagesMap[code];
    if (langData && langData.expiresAt && new Date(langData.expiresAt).getTime() > Date.now()) {
      return langData.plan === 'yearly' ? 'yearly' : 'monthly';
    }
    if (
      code === 'english' &&
      user?.vocabPlanType &&
      user.vocabPlanType !== 'none' &&
      user.vocabExpiresAt &&
      new Date(user.vocabExpiresAt).getTime() > Date.now()
    ) {
      return user.vocabPlanType === 'yearly' ? 'yearly' : 'monthly';
    }
    return 'none';
  };

  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    return localStorage.getItem('vocab_selected_language') || 'english';
  });
  const [selectedGroup, setSelectedGroup] = useState<number>(() => {
    const saved = localStorage.getItem('vocab_selected_group');
    return saved ? Number(saved) : 1;
  });
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);


  // Cache
  const [cache, setCache] = useState<Record<string, Word[]>>({});

  // Module unlocking system (Module 1 unlocked by default for ALL languages)
  const [unlockedModulesMap, setUnlockedModulesMap] = useState<Record<string, number[]>>(() => {
    const saved = localStorage.getItem('shabdaura_unlocked_modules');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.english) return parsed;
      } catch (e) {}
    }
    return {
      english: [1],
      hindi: [1],
      spanish: [1],
      french: [1],
      german: [1],
      japanese: [1],
    };
  });

  // Persist selected language & module group
  useEffect(() => {
    localStorage.setItem('vocab_selected_language', selectedLanguage);
  }, [selectedLanguage]);

  useEffect(() => {
    localStorage.setItem('vocab_selected_group', String(selectedGroup));
  }, [selectedGroup]);

  // Flashcards state
  const [flippedWordIds, setFlippedWordIds] = useState<Record<string, boolean>>({});

  // List filter state
  const [listSearchQuery, setListSearchQuery] = useState('');

  // Sentence Framing Test (Formal Exam Mode)
  const [sentenceTestActive, setSentenceTestActive] = useState(false);
  const [showTestInstructions, setShowTestInstructions] = useState(true);
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [sentenceScore, setSentenceScore] = useState(0);
  const [testCompleted, setTestCompleted] = useState(false);
  const [testPassed, setTestPassed] = useState(false);

  // Drag & Drop / Tap token chips state for current question
  const [availableTokens, setAvailableTokens] = useState<string[]>([]);
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [targetSentenceTokens, setTargetSentenceTokens] = useState<string[]>([]);
  const [sentenceFeedback, setSentenceFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);

  // Stopwatch timer state (counts UP from 0 seconds)
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finalElapsedTime, setFinalElapsedTime] = useState('00:00');

  // Interactive Notification Alert State
  const [failureNotice, setFailureNotice] = useState<string | null>(null);

  // Check if testing is actively in progress
  const isTestingActive = sentenceTestActive && !showTestInstructions && !testCompleted;

  // Check if all 3D tiles in current module are studied
  const studiedCount = words.filter((w) => w.status === 'learning' || w.status === 'mastered').length;
  const isAllTilesLearned = words.length > 0 && studiedCount === words.length;

  // Stopwatch Timer Interval (Counts UP per second)
  useEffect(() => {
    let timer: any;
    if (isTestingActive) {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTestingActive]);

  // Save active mid-test progress session to localStorage
  useEffect(() => {
    if (isTestingActive) {
      const sessionData = {
        language: selectedLanguage,
        group: selectedGroup,
        sentenceIndex,
        sentenceScore,
        elapsedSeconds,
      };
      localStorage.setItem('vocab_active_test_session', JSON.stringify(sessionData));
    }
  }, [isTestingActive, selectedLanguage, selectedGroup, sentenceIndex, sentenceScore, elapsedSeconds]);

  // Restore mid-test active session on page reload/refresh
  useEffect(() => {
    if (words.length > 0 && !testCompleted) {
      const savedSession = localStorage.getItem('vocab_active_test_session');
      if (savedSession) {
        try {
          const parsed = JSON.parse(savedSession);
          if (parsed.language === selectedLanguage && parsed.group === selectedGroup) {
            const restoredIndex = Math.min(parsed.sentenceIndex || 0, words.length - 1);
            setSentenceIndex(restoredIndex);
            setSentenceScore(parsed.sentenceScore || 0);
            setElapsedSeconds(parsed.elapsedSeconds || 0);
            setActiveTab('sentence_test');
            setShowTestInstructions(false);
            setSentenceTestActive(true);

            // Re-setup token chips for restored question index
            const word = words[restoredIndex];
            if (word) {
              let sentenceStr = word.exampleSentence || `${word.word} is an essential vocabulary term.`;
              const tokens = sentenceStr.split(/\s+/).filter(Boolean);
              setTargetSentenceTokens(tokens);
              const shuffled = [...tokens].sort(() => 0.5 - Math.random());
              setAvailableTokens(shuffled);
              setSelectedTokens([]);
              setSentenceFeedback(null);
            }
          }
        } catch (e) {
          console.error('Failed to restore active test session:', e);
        }
      }
    }
  }, [words, selectedLanguage, selectedGroup]);

  // Check if current group is unlocked
  const isModuleUnlocked = (groupNum: number, lang: string = selectedLanguage): boolean => {
    if (groupNum === 99) return true;
    const isEnglish = lang.toLowerCase() === 'english';
    const isModule1 = groupNum === 1;

    // English Module 1 is FREE for all users
    if (isEnglish && isModule1) return true;

    // If language is not unlocked for this user, modules are locked
    if (!isLanguageUnlocked(lang)) return false;

    // Check modules unlocked according to active plan:
    const plan = getLanguagePlan(lang);
    if (plan === 'yearly') {
      // Yearly plan unlocks all modules (1 to 10)
      return true;
    }
    if (plan === 'monthly') {
      // Monthly plan unlocks Modules 1 to 5
      return groupNum <= 5;
    }

    return false;
  };

  const handleLanguageChange = (newLang: string) => {
    setSelectedLanguage(newLang);
    setSelectedGroup(1);
  };

  const handleGroupChange = (newGroup: number) => {
    setSelectedGroup(newGroup);
  };

  const unlockNextModule = (lang: string, currentGroupNum: number) => {
    const nextGroup = currentGroupNum + 1;
    if (nextGroup > 10) return;

    setUnlockedModulesMap((prev) => {
      const existing = prev[lang] || [1];
      if (existing.includes(nextGroup)) return prev;

      const updated = {
        ...prev,
        [lang]: [...existing, nextGroup],
      };
      localStorage.setItem('shabdaura_unlocked_modules', JSON.stringify(updated));
      return updated;
    });
  };

  // Sync active language / group changes
  useEffect(() => {
    fetchWords();
  }, [selectedLanguage, selectedGroup, token]);

  const fetchWords = async (forceRefresh = false) => {
    const cacheKey = `${selectedLanguage}_${selectedGroup}`;

    if (cache[cacheKey] && !forceRefresh) {
      setWords(cache[cacheKey]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const url = `${API_BASE_URL}/api/vocab/groups/${selectedGroup}/words?language=${selectedLanguage}`;
      const res = await fetch(url, { headers });

      if (res.ok) {
        const data = await res.json();
        setWords(data);
        setCache((prev) => ({
          ...prev,
          [cacheKey]: data,
        }));
      } else if (res.status === 403) {
        setWords([]);
        setIsPaymentModalOpen(true);
      }
    } catch (err) {
      console.error('Error fetching vocabulary:', err);
    } finally {
      setLoading(false);
    }
  };


  const handleUpdateStatus = async (wordId: string, status: 'learning' | 'mastered' | 'not_started') => {
    const backendStatus = status === 'not_started' ? 'learning' : status;

    try {
      const res = await fetch(`${API_BASE_URL}/api/vocab/words/${wordId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: backendStatus, incrementStreak: status === 'mastered' }),
      });

      if (res.ok) {
        const data = await res.json();
        const updatedWords = words.map((w) =>
          w.id === wordId ? { ...w, status: status, streak: data.streak } : w
        );

        setWords(updatedWords);
        const cacheKey = `${selectedLanguage}_${selectedGroup}`;
        setCache((prev) => ({
          ...prev,
          [cacheKey]: updatedWords,
        }));
      }
    } catch (err) {
      console.error('Error updating word status:', err);
    }
  };

  const handleMarkAllTilesLearned = () => {
    const updatedWords = words.map((w) => ({ ...w, status: 'mastered' as const }));
    setWords(updatedWords);
    const cacheKey = `${selectedLanguage}_${selectedGroup}`;
    setCache((prev) => ({
      ...prev,
      [cacheKey]: updatedWords,
    }));
  };

  // Speak text using SpeechSynthesis
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const cleanText = text.split('(')[0].trim();
      const utterance = new SpeechSynthesisUtterance(cleanText);

      const activeLangObj = LANGUAGE_MAP.find((l) => l.code === selectedLanguage);
      utterance.lang = activeLangObj ? activeLangObj.locale : 'en-US';
      utterance.rate = selectedLanguage === 'hindi' ? 0.85 : 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const toggleFlip = (wordId: string, e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.no-flip')) return;

    setFlippedWordIds((prev) => ({
      ...prev,
      [wordId]: !prev[wordId],
    }));
  };

  // Helper to extract English & Hindi meanings for individual drag & drop word chips
  const getTokenDetails = (tokenStr: string) => {
    const cleanToken = tokenStr.toLowerCase().replace(/[.,!?:;()]/g, '').trim();

    // Match against current module words
    const matched = words.find((w) => {
      const cleanW = w.word.toLowerCase().replace(/[.,!?:;()]/g, '').trim();
      return cleanW === cleanToken || cleanW.includes(cleanToken) || cleanToken.includes(cleanW);
    });

    let engDef = '';
    let hinDef = '';

    if (matched) {
      if (matched.definition && matched.definition.includes('|')) {
        const parts = matched.definition.split('|');
        for (const p of parts) {
          const trimmed = p.trim();
          if (trimmed.startsWith('English:')) {
            engDef = trimmed.replace('English:', '').trim();
          } else if (trimmed.startsWith('हिन्दी:')) {
            hinDef = trimmed.replace('हिन्दी:', '').trim();
          }
        }
      } else {
        engDef = matched.definition;
      }
    }

    // Common multilingual sentence glossary for quick translations of connector words
    if (!engDef) {
      const COMMON_GLOSSARY: Record<string, { eng: string; hin: string }> = {
        // Spanish
        el: { eng: 'the', hin: 'वह / यह' },
        la: { eng: 'the', hin: 'वह / यह' },
        los: { eng: 'the (plural)', hin: 'वे' },
        las: { eng: 'the (plural)', hin: 'वे' },
        un: { eng: 'a / an', hin: 'एक' },
        una: { eng: 'a / an', hin: 'एक' },
        de: { eng: 'of / from', hin: 'का / से' },
        en: { eng: 'in / at', hin: 'में / पर' },
        y: { eng: 'and', hin: 'और' },
        es: { eng: 'is', hin: 'है' },
        son: { eng: 'are', hin: 'हैं' },
        con: { eng: 'with', hin: 'के साथ' },
        por: { eng: 'for / by', hin: 'के लिए' },
        para: { eng: 'for / in order to', hin: 'के लिए' },
        nunca: { eng: 'never', hin: 'कभी नहीं' },
        debemos: { eng: 'we must', hin: 'हमें चाहिए' },
        perder: { eng: 'to lose', hin: 'खोना' },
        anciano: { eng: 'old man', hin: 'बुजुर्ग व्यक्ति' },
        compartió: { eng: 'shared', hin: 'साझा किया' },
        su: { eng: 'his / her / your', hin: 'उनका / अपना' },
        bombero: { eng: 'firefighter', hin: 'अग्निशामक' },
        realizó: { eng: 'performed', hin: 'किया' },
        acto: { eng: 'act', hin: 'कार्य' },
        muy: { eng: 'very', hin: 'बहुत' },
        salvar: { eng: 'to save', hin: 'बचाना' },
        familia: { eng: 'family', hin: 'परिवार' },
        momentos: { eng: 'moments', hin: 'लम्हे' },
        más: { eng: 'more / most', hin: 'अधिक / सबसे' },
        difíciles: { eng: 'difficult', hin: 'कठिन' },
        jóvenes: { eng: 'young people', hin: 'युवा' },
        aldea: { eng: 'village', hin: 'गांव' },
        // French
        le: { eng: 'the', hin: 'वह' },
        les: { eng: 'the', hin: 'वे' },
        du: { eng: 'of the', hin: 'का' },
        et: { eng: 'and', hin: 'और' },
        est: { eng: 'is', hin: 'है' },
        avec: { eng: 'with', hin: 'के साथ' },
        une: { eng: 'a / an', hin: 'एक' },
        grande: { eng: 'great / big', hin: 'बड़ा' },
        vieux: { eng: 'old', hin: 'पुराना / बुजुर्ग' },
        maître: { eng: 'master', hin: 'गुरु' },
        conseils: { eng: 'advice', hin: 'सलाह' },
        débordaient: { eng: 'overflowed with', hin: 'से भरा था' },
        accueille: { eng: 'welcomes', hin: 'स्वागत करता है' },
        nouveaux: { eng: 'new', hin: 'नए' },
        venus: { eng: 'comers', hin: 'आने वाले' },
        elle: { eng: 'she', hin: 'वह' },
        méditation: { eng: 'meditation', hin: 'ध्यान' },
        quotidienne: { eng: 'daily', hin: 'दैनिक' },
        lui: { eng: 'to him/her', hin: 'उसे' },
        apporte: { eng: 'brings', hin: 'लाता है' },
        profonde: { eng: 'profound', hin: 'गहरी' },
        "c'est": { eng: 'it is', hin: 'यह है' },
        grâce: { eng: 'thanks', hin: 'बदौलत' },
        à: { eng: 'to', hin: 'को' },
        sa: { eng: 'his/her', hin: 'अपनी' },
        "qu'il": { eng: 'that he', hin: 'कि उसने' },
        a: { eng: 'has', hin: 'है' },
        réussi: { eng: 'passed', hin: 'सफल हुआ' },
        cet: { eng: 'this', hin: 'यह' },
        examen: { eng: 'exam', hin: 'परीक्षा' },
        difficile: { eng: 'difficult', hin: 'कठिन' },
        // German
        der: { eng: 'the', hin: 'वह' },
        die: { eng: 'the', hin: 'वह' },
        das: { eng: 'the', hin: 'यह / वह' },
        und: { eng: 'and', hin: 'और' },
        ist: { eng: 'is', hin: 'है' },
        sind: { eng: 'are', hin: 'हैं' },
        mit: { eng: 'with', hin: 'के साथ' },
        nach: { eng: 'to / after', hin: 'की ओर' },
        große: { eng: 'great / big', hin: 'बड़ा' },
        hatte: { eng: 'had', hin: 'था' },
        er: { eng: 'he', hin: 'वह' },
        sie: { eng: 'she / they', hin: 'वह / वे' },
        bei: { eng: 'at / with', hin: 'पास / साथ' },
        ihren: { eng: 'her / their', hin: 'उनके' },
        großeltern: { eng: 'grandparents', hin: 'दादा-दादी' },
        empfand: { eng: 'felt', hin: 'महसूस किया' },
        stets: { eng: 'always', hin: 'हमेशा' },
        tief: { eng: 'deep', hin: 'गहरा' },
        empfundene: { eng: 'felt', hin: 'अनुभूत' },
        bergen: { eng: 'mountains', hin: 'पहाड़ों' },
        seiner: { eng: 'his', hin: 'अपने' },
        heimat: { eng: 'homeland', hin: 'मातृभूमि' },
        // Japanese
        '満開の': { eng: 'full bloom', hin: 'पूरा खिला हुआ' },
        '桜の': { eng: 'cherry blossom', hin: 'चेरी का फूल' },
        '木の下で': { eng: 'under tree', hin: 'पेड़ के नीचे' },
        '家族と': { eng: 'with family', hin: 'परिवार के साथ' },
        'お花見を': { eng: 'flower viewing', hin: 'फूल देखने का उत्सव' },
        '楽しみました': { eng: 'enjoyed', hin: 'आनंद लिया' },
        'どんな': { eng: 'whatever', hin: 'कोई भी' },
        '困難な': { eng: 'difficult', hin: 'कठिन' },
        '状況でも': { eng: 'situation', hin: 'स्थिति में' },
        '未来への': { eng: 'towards future', hin: 'भविष्य की ओर' },
        '希望を': { eng: 'hope', hin: 'आशा' },
        '捨ててはいけません': { eng: 'must not give up', hin: 'छोड़ना नहीं चाहिए' },
        // Hindi
        सच्चा: { eng: 'true', hin: 'सच्चा' },
        ज्ञान: { eng: 'knowledge', hin: 'ज्ञान' },
        मनुष्य: { eng: 'man', hin: 'इंसान' },
        को: { eng: 'to', hin: 'को' },
        विनम्र: { eng: 'humble', hin: 'विनम्र' },
        बनाता: { eng: 'makes', hin: 'बनाता' },
        है: { eng: 'is', hin: 'है' },
      };

      const matchG = COMMON_GLOSSARY[cleanToken];
      if (matchG) {
        engDef = matchG.eng;
        hinDef = matchG.hin;
      }
    }

    return { engDef, hinDef };
  };

  // Setup Sentence Framing Tokens for current question index
  const setupSentenceTokens = (qIndex: number) => {
    const word = words[qIndex];
    if (!word) return;

    let sentenceStr = word.exampleSentence || `${word.word} is an essential vocabulary term.`;
    const tokens = sentenceStr.split(/\s+/).filter(Boolean);
    setTargetSentenceTokens(tokens);

    const shuffled = [...tokens].sort(() => 0.5 - Math.random());
    setAvailableTokens(shuffled);
    setSelectedTokens([]);
    setSentenceFeedback(null);
  };

  // Start Sentence Test
  const startSentenceTest = () => {
    localStorage.removeItem('vocab_active_test_session');
    setSentenceIndex(0);
    setSentenceScore(0);
    setSentenceFeedback(null);
    setTestCompleted(false);
    setTestPassed(false);
    setElapsedSeconds(0);
    setFinalElapsedTime('00:00');
    setFailureNotice(null);
    setShowTestInstructions(false);
    setSentenceTestActive(true);
    setupSentenceTokens(0);
  };

  // Move token chip from available pool to selected bay
  const handleSelectToken = (token: string, index: number) => {
    setAvailableTokens((prev) => prev.filter((_, i) => i !== index));
    setSelectedTokens((prev) => [...prev, token]);
  };

  // Return token chip from selected bay back to available pool
  const handleDeselectToken = (token: string, index: number) => {
    setSelectedTokens((prev) => prev.filter((_, i) => i !== index));
    setAvailableTokens((prev) => [...prev, token]);
  };

  // Check constructed sentence (Strict Order Verification)
  const handleCheckSentence = () => {
    if (sentenceFeedback?.isCorrect) return; // Prevent double scoring on already answered question

    const cleanWord = (w: string) => w.trim().toLowerCase().replace(/[.,!?:;()""'']/g, '');

    const constructedStr = selectedTokens.map(cleanWord).join(' ');
    const expectedStr = targetSentenceTokens.map(cleanWord).join(' ');

    const isCorrectOrder = constructedStr.length > 0 && constructedStr === expectedStr;

    if (isCorrectOrder) {
      setSentenceFeedback({
        isCorrect: true,
        message: '🎉 Perfect! Correct Sentence Order!',
      });
      setSentenceScore((prev) => prev + 1);
      speakText(selectedTokens.join(' '));
      handleUpdateStatus(words[sentenceIndex].id, 'mastered');
    } else {
      setSentenceFeedback({
        isCorrect: false,
        message: '❌ Incorrect word order! Tap tokens to reorder into the correct sentence structure.',
      });
    }
  };

  // End & Evaluate Test
  const handleEndTest = () => {
    localStorage.removeItem('vocab_active_test_session');
    const timeTaken = formatTime(elapsedSeconds);
    setFinalElapsedTime(timeTaken);

    setTestCompleted(true);
    setSentenceTestActive(false);

    // Require >= 15 correct answers (or >= 50% score) to pass and unlock next module
    const passed = sentenceScore >= 15 || (words.length > 0 && sentenceScore >= Math.ceil(words.length * 0.5));
    setTestPassed(passed);

    if (passed) {
      unlockNextModule(selectedLanguage, selectedGroup);
      setFailureNotice(null);
    } else {
      // FAILED TEST: Reset all 3D tiles back to normal ('not_started')
      const resetWords = words.map((w) => ({ ...w, status: 'not_started' as const }));
      setWords(resetWords);
      const cacheKey = `${selectedLanguage}_${selectedGroup}`;
      setCache((prev) => ({
        ...prev,
        [cacheKey]: resetWords,
      }));

      // Reset statuses in backend database
      resetWords.forEach((w) => {
        fetch(`${API_BASE_URL}/api/vocab/words/${w.id}/status`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: 'learning', incrementStreak: false }),
        }).catch(() => {});
      });

      const activeLangObj = LANGUAGE_MAP.find((l) => l.code === selectedLanguage);
      const langLabel = activeLangObj ? activeLangObj.label : selectedLanguage;
      setFailureNotice(
        `❌ Module ${selectedGroup} Test Failed (${sentenceScore}/${words.length} correct in ${timeTaken}). All 3D flashcard tiles for ${langLabel} Module ${selectedGroup} have been reset to normal. Please re-study the 3D tiles to retake the test.`
      );
    }
  };

  const handleNextSentence = () => {
    setSentenceFeedback(null);
    if (sentenceIndex + 1 < words.length) {
      const nextIdx = sentenceIndex + 1;
      setSentenceIndex(nextIdx);
      setupSentenceTokens(nextIdx);
    } else {
      handleEndTest();
    }
  };

  // Format Timer MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const activeLang = LANGUAGE_MAP.find((l) => l.code === selectedLanguage) || LANGUAGE_MAP[0];
  const unlockedCurrentModule = isModuleUnlocked(selectedGroup);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', paddingBottom: '60px' }}>
      {/* Header Branding */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', borderRadius: '99px', background: 'rgba(217, 119, 6, 0.08)', border: '1px solid rgba(217, 119, 6, 0.25)', color: '#b45309', fontSize: '0.78rem', fontWeight: 700, marginBottom: '10px' }}>
            <BookOpen size={14} />
            <span>GRE HIGH-FREQUENCY VOCABULARY</span>
          </div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
            GRE Vocabulary Studio
          </h1>
          <p style={{ color: '#64748b', marginTop: '4px', fontSize: '0.98rem', maxWidth: '640px' }}>
            Master high-yield GRE word groups, definitions, audio pronunciations, and contextual mastery drills.
          </p>
        </div>

        {/* Controls: Language & 30-Word Batch Selectors */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Language Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '10px', background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.03)', opacity: isTestingActive ? 0.6 : 1 }}>
            <Globe size={16} color="#d97706" />
            <select
              disabled={isTestingActive}
              value={selectedLanguage}
              onChange={(e) => handleLanguageChange(e.target.value)}
              title={isTestingActive ? 'Finish or End your current test before switching languages' : 'Select Language'}
              style={{ background: 'transparent', border: 'none', color: '#0f172a', fontSize: '0.9rem', fontWeight: 600, outline: 'none', cursor: isTestingActive ? 'not-allowed' : 'pointer' }}
            >
              {LANGUAGE_MAP.map((lang) => {
                const unlocked = isLanguageUnlocked(lang.code);
                const plan = getLanguagePlan(lang.code);
                return (
                  <option key={lang.code} value={lang.code} style={{ background: '#ffffff', color: '#0f172a' }}>
                    {lang.label} {unlocked ? (plan === 'yearly' ? '✓ (Yearly)' : plan === 'monthly' ? '✓ (Monthly)' : '✓ Unlocked') : '🔒 (Locked)'}
                  </option>
                );
              })}
            </select>
          </div>

          {/* 30-Word Batch Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '10px', background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.03)', opacity: isTestingActive ? 0.6 : 1 }}>
            <BookOpen size={16} color="#0f172a" />
            <select
              disabled={isTestingActive}
              value={selectedGroup}
              onChange={(e) => handleGroupChange(Number(e.target.value))}
              title={isTestingActive ? 'Finish or End your current test before switching modules' : 'Select Module'}
              style={{ background: 'transparent', border: 'none', color: '#0f172a', fontSize: '0.9rem', fontWeight: 600, outline: 'none', cursor: isTestingActive ? 'not-allowed' : 'pointer' }}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((gNum) => {
                const unlocked = isModuleUnlocked(gNum);
                const isFree = selectedLanguage === 'english' && gNum === 1;
                const langPlan = getLanguagePlan(selectedLanguage);
                return (
                  <option key={gNum} value={gNum} style={{ background: '#ffffff', color: '#0f172a' }}>
                    Group {gNum} (30 Words) {isFree ? 'FREE ✓' : unlocked ? '✓ Unlocked' : langPlan === 'monthly' ? '🔒 Locked (Yearly)' : '🔒 Locked'}
                  </option>
                );
              })}
              <option value={99} style={{ background: '#ffffff', color: '#0f172a' }}>
                ⭐ Custom Deck (Imported)
              </option>
            </select>
          </div>

        </div>
      </div>

      {/* Active Testing Banner Notice */}
      {isTestingActive && (
        <div style={{ padding: '10px 18px', borderRadius: '10px', background: 'rgba(217, 119, 6, 0.08)', border: '1px solid rgba(217, 119, 6, 0.3)', color: '#b45309', fontSize: '0.88rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>⚠️ Test in Progress! Language switching is disabled until you submit or end your test.</span>
          <button onClick={handleEndTest} className="btn" style={{ padding: '4px 12px', fontSize: '0.8rem', background: '#ffffff', border: '1px solid #e2e8f0', color: '#dc2626' }}>
            End Test & Submit
          </button>
        </div>
      )}

      {/* Interactive Failure Notification Banner */}
      {failureNotice && (
        <div
          style={{
            padding: '14px 18px',
            borderRadius: '12px',
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#0f172a',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertTriangle size={22} color="#dc2626" />
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#dc2626' }}>
                Test Incomplete — Flashcards Reset
              </h4>
              <p style={{ fontSize: '0.88rem', color: '#475569', marginTop: '2px' }}>
                {failureNotice}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setActiveTab('flashcards');
              setFailureNotice(null);
            }}
            className="btn btn-primary"
            style={{ padding: '6px 14px', fontSize: '0.82rem', whiteSpace: 'nowrap' }}
          >
            Review Flashcards
          </button>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', overflowX: 'auto' }}>
        <button
          onClick={() => !isTestingActive && setActiveTab('flashcards')}
          disabled={isTestingActive}
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            fontSize: '0.88rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: isTestingActive ? 'not-allowed' : 'pointer',
            background: activeTab === 'flashcards' ? '#0f172a' : '#ffffff',
            color: activeTab === 'flashcards' ? '#ffffff' : '#64748b',
            border: activeTab === 'flashcards' ? '1px solid #0f172a' : '1px solid #e2e8f0',
            boxShadow: activeTab === 'flashcards' ? '0 1px 3px rgba(15, 23, 42, 0.08)' : '0 1px 2px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease'
          }}
        >
          <Brain size={16} style={{ color: activeTab === 'flashcards' ? '#d97706' : '#94a3b8' }} />
          <span>Flashcards ({studiedCount}/{words.length || 30})</span>
        </button>
        <button
          onClick={() => !isTestingActive && setActiveTab('list')}
          disabled={isTestingActive}
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            fontSize: '0.88rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: isTestingActive ? 'not-allowed' : 'pointer',
            background: activeTab === 'list' ? '#0f172a' : '#ffffff',
            color: activeTab === 'list' ? '#ffffff' : '#64748b',
            border: activeTab === 'list' ? '1px solid #0f172a' : '1px solid #e2e8f0',
            boxShadow: activeTab === 'list' ? '0 1px 3px rgba(15, 23, 42, 0.08)' : '0 1px 2px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease'
          }}
        >
          <List size={16} />
          <span>Word Vault</span>
        </button>
        <button
          onClick={() => setActiveTab('sentence_test')}
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            fontSize: '0.88rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            background: activeTab === 'sentence_test' ? '#0f172a' : '#ffffff',
            color: activeTab === 'sentence_test' ? '#ffffff' : '#64748b',
            border: activeTab === 'sentence_test' ? '1px solid #0f172a' : '1px solid #e2e8f0',
            boxShadow: activeTab === 'sentence_test' ? '0 1px 3px rgba(15, 23, 42, 0.08)' : '0 1px 2px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease'
          }}
        >
          <CheckCircle2 size={16} />
          <span>Sentence Test {isAllTilesLearned ? '' : '🔒'}</span>
        </button>
      </div>

      {/* Locked Module Alert */}
      {!unlockedCurrentModule && (
        <div
          className="glass-panel"
          style={{
            textAlign: 'center',
            padding: '60px 32px',
            borderColor: 'rgba(99, 102, 241, 0.4)',
            background: 'rgba(99, 102, 241, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '20px',
          }}
        >
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1' }}>
            <Lock size={32} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '8px' }}>
              {!isLanguageUnlocked(selectedLanguage)
                ? `${activeLang.label} is Currently Locked!`
                : `Module ${selectedGroup} is Locked on the Monthly Plan!`}
            </h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '540px', margin: '0 auto', lineHeight: 1.5 }}>
              {!isLanguageUnlocked(selectedLanguage)
                ? `Learning ${activeLang.label} requires unlocking this language. Choose a Monthly Plan (₹499/mo, Modules 1–5) or Yearly Plan (₹2944/yr, All Modules 1–10).`
                : `Your Monthly Plan unlocks Modules 1–5 for ${activeLang.label}. Upgrade to the Yearly Plan (₹2944/yr) to unlock all Modules 6 to 10 and advanced sentence tests.`}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              onClick={() => setIsPaymentModalOpen(true)}
              className="btn btn-primary"
              style={{
                padding: '12px 28px',
                fontSize: '0.95rem',
                fontWeight: 700,
                background: '#0f172a',
                color: '#ffffff',
                border: '1px solid rgba(15, 23, 42, 0.1)',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.1)',
              }}
            >
              <Sparkles size={16} />
              <span>
                {!isLanguageUnlocked(selectedLanguage)
                  ? `Unlock ${activeLang.label} Plan (₹499/mo or ₹2944/yr)`
                  : `Upgrade to Yearly Plan (Unlock All Modules)`}
              </span>
            </button>
            {selectedLanguage === 'english' && selectedGroup > 1 && (
              <button
                onClick={() => {
                  setSelectedGroup(selectedGroup - 1);
                  setActiveTab('sentence_test');
                }}
                className="btn btn-secondary"
                style={{ padding: '12px 22px' }}
              >
                <span>Start Group {selectedGroup - 1} Test</span>
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      )}


      {/* Flashcards View */}
      {unlockedCurrentModule && activeTab === 'flashcards' && (
        <div>
          {loading ? (
            <Loader message={`Loading Group ${selectedGroup}...`} />
          ) : (
            <div>
              {/* Progress Bar Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', padding: '14px 20px', borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)' }}>
                <div>
                  <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#64748b' }}>Group {selectedGroup} Study Progress:</span>
                  <span style={{ marginLeft: '8px', color: '#d97706', fontWeight: 800 }}>{studiedCount} / {words.length} Words Learned</span>
                </div>
                {!isAllTilesLearned && (
                  <button onClick={handleMarkAllTilesLearned} className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.8rem' }}>
                    Mark All as Learned ✓
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
                {words.map((w) => {
                  const isFlipped = flippedWordIds[w.id];
                  const isMastered = w.status === 'mastered';

                  // Parse Multilingual details (Pronunciations & Dual Meanings)
                  let engPron = '';
                  let hinPron = '';
                  let engDef = w.definition;
                  let hinDef = '';

                  if (w.synonyms && w.synonyms.includes('Pronunciation:')) {
                    const pStr = w.synonyms.replace('Pronunciation:', '').trim();
                    const parts = pStr.split('/');
                    engPron = parts[0]?.trim() || '';
                    hinPron = parts[1]?.trim() || '';
                  }

                  if (w.definition && w.definition.includes('|')) {
                    const parts = w.definition.split('|');
                    for (const p of parts) {
                      const trimmed = p.trim();
                      if (trimmed.startsWith('English:')) {
                        engDef = trimmed.replace('English:', '').trim();
                      } else if (trimmed.startsWith('हिन्दी:')) {
                        hinDef = trimmed.replace('हिन्दी:', '').trim();
                      }
                    }
                  }

                  const showPronunciation = engPron || hinPron;

                  return (
                    <div
                      key={w.id}
                      className={`card-perspective ${isFlipped ? 'flipped' : ''}`}
                      onClick={(e) => toggleFlip(w.id, e)}
                      style={{
                        opacity: isMastered ? 0.6 : 1,
                        filter: isMastered ? 'grayscale(20%)' : 'none',
                        transition: 'opacity 0.3s ease, filter 0.3s ease, transform 0.3s ease',
                      }}
                    >
                      <div className="card-inner">
                        {/* Front Face */}
                        <div
                          className="card-face card-front"
                          style={
                            isMastered
                              ? {
                                  background: '#f0fdf4',
                                  borderColor: '#86efac',
                                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.1)',
                                }
                              : {
                                  background: '#ffffff',
                                  borderColor: '#e2e8f0',
                                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                                }
                          }
                        >
                          <div style={{ position: 'absolute', top: '14px', right: '14px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                            {isMastered && (
                              <span
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: '99px',
                                  background: '#059669',
                                  color: '#ffffff',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                }}
                              >
                                MASTERED ✓
                              </span>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                speakText(w.word);
                              }}
                              className="no-flip btn-secondary"
                              style={{ width: '34px', height: '34px', borderRadius: '50%', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                              title="Hear Vocal Pronunciation"
                            >
                              <Volume2 size={15} />
                            </button>
                          </div>

                          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1.5px', color: isMastered ? '#059669' : '#d97706', fontWeight: 700, marginBottom: '6px' }}>
                            {w.partOfSpeech}
                          </span>
                          <h3 style={{ fontSize: '2.1rem', fontWeight: 800, marginBottom: '6px', color: '#0f172a' }}>{w.word}</h3>

                          {/* Pronunciation Badges */}
                          {showPronunciation && (
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center', margin: '4px 0 8px' }}>
                              {engPron && (
                                <span style={{ padding: '2px 8px', borderRadius: '6px', background: 'rgba(217, 119, 6, 0.08)', border: '1px solid rgba(217, 119, 6, 0.2)', color: '#b45309', fontSize: '0.75rem', fontWeight: 600 }}>
                                  Eng: {engPron}
                                </span>
                              )}
                              {hinPron && (
                                <span style={{ padding: '2px 8px', borderRadius: '6px', background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#475569', fontSize: '0.75rem', fontWeight: 600 }}>
                                  हिं: {hinPron}
                                </span>
                              )}
                            </div>
                          )}

                          <p style={{ fontSize: '0.82rem', color: isMastered ? '#059669' : '#64748b' }}>
                            {isMastered ? '✓ Mastered (Click to flip)' : 'Click card to reveal definition'}
                          </p>
                        </div>

                        {/* Back Face */}
                        <div
                          className="card-face card-back"
                          style={
                            isMastered
                              ? {
                                  background: '#f0fdf4',
                                  borderColor: '#86efac',
                                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.1)',
                                }
                              : {
                                  background: '#f8fafc',
                                  borderColor: '#e2e8f0',
                                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                                }
                          }
                        >
                          <h4 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '6px', color: isMastered ? '#059669' : '#0f172a' }}>
                            {w.word}
                          </h4>

                          {/* Meanings */}
                          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px', textAlign: 'left' }}>
                            <p style={{ fontSize: '0.88rem', lineHeight: 1.4, color: '#0f172a' }}>
                              <strong style={{ color: '#d97706' }}>Definition:</strong> {engDef}
                            </p>
                            {hinDef && (
                              <p style={{ fontSize: '0.85rem', lineHeight: 1.4, color: '#475569' }}>
                                <strong style={{ color: '#64748b' }}>हिन्दी:</strong> {hinDef}
                              </p>
                            )}
                          </div>

                          {w.exampleSentence && (
                            <p style={{ fontSize: '0.82rem', fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: '14px' }}>
                              "{w.exampleSentence}"
                            </p>
                          )}

                          <div className="no-flip" style={{ display: 'flex', gap: '8px' }}>
                            <button
                              onClick={() => handleUpdateStatus(w.id, 'learning')}
                              className="btn btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            >
                              Learning
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(w.id, 'mastered')}
                              className="btn"
                              style={{
                                padding: '6px 14px',
                                fontSize: '0.8rem',
                                background: '#10b981',
                                color: '#ffffff',
                                border: 'none',
                                fontWeight: 700,
                                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                              }}
                            >
                              Mastered ✓
                            </button>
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
      )}

      {/* Module Word Vault List */}
      {unlockedCurrentModule && activeTab === 'list' && (
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <input
              type="text"
              placeholder="Search in module words..."
              value={listSearchQuery}
              onChange={(e) => setListSearchQuery(e.target.value)}
              style={{ padding: '10px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', width: '280px' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {words
              .filter((w) => w.word.toLowerCase().includes(listSearchQuery.toLowerCase()))
              .map((w) => {
                const isMastered = w.status === 'mastered';
                let engPron = '';
                let hinPron = '';
                let engDef = w.definition;
                let hinDef = '';

                if (w.synonyms && w.synonyms.includes('Pronunciation:')) {
                  const pStr = w.synonyms.replace('Pronunciation:', '').trim();
                  const parts = pStr.split('/');
                  engPron = parts[0]?.trim() || '';
                  hinPron = parts[1]?.trim() || '';
                }

                if (w.definition && w.definition.includes('|')) {
                  const parts = w.definition.split('|');
                  for (const p of parts) {
                    const trimmed = p.trim();
                    if (trimmed.startsWith('English:')) {
                      engDef = trimmed.replace('English:', '').trim();
                    } else if (trimmed.startsWith('हिन्दी:')) {
                      hinDef = trimmed.replace('हिन्दी:', '').trim();
                    }
                  }
                }

                return (
                  <div
                    key={w.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '16px 20px',
                      borderRadius: 'var(--radius-md)',
                      background: isMastered ? 'rgba(16, 185, 129, 0.14)' : 'var(--bg-secondary)',
                      border: isMastered ? '1px solid #10b981' : '1px solid var(--border-color)',
                      boxShadow: isMastered ? '0 4px 16px rgba(16, 185, 129, 0.2)' : 'none',
                      opacity: isMastered ? 0.6 : 1,
                      transition: 'opacity 0.3s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <button onClick={() => speakText(w.word)} className="btn btn-secondary" style={{ width: '36px', height: '36px', borderRadius: '50%', padding: 0 }}>
                        <Volume2 size={16} />
                      </button>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{w.word}</h4>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>({w.partOfSpeech})</span>
                          {isMastered && (
                            <span style={{ padding: '2px 8px', borderRadius: '99px', background: '#10b981', color: '#ffffff', fontSize: '0.7rem', fontWeight: 800 }}>
                              MASTERED ✓
                            </span>
                          )}
                        </div>

                        {(engPron || hinPron) && (
                          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                            {engPron && <span style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 600 }}>🗣️ Eng: {engPron}</span>}
                            {hinPron && <span style={{ fontSize: '0.78rem', color: '#ec4899', fontWeight: 600 }}>🇮🇳 हिं: {hinPron}</span>}
                          </div>
                        )}

                        <p style={{ color: 'var(--text-primary)', fontSize: '0.92rem', marginTop: '4px' }}>
                          🇬🇧 {engDef}
                        </p>
                        {hinDef && (
                          <p style={{ color: '#f472b6', fontSize: '0.9rem', marginTop: '2px' }}>
                            🇮🇳 {hinDef}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleUpdateStatus(w.id, w.status === 'mastered' ? 'learning' : 'mastered')}
                      className="btn"
                      style={{
                        padding: '8px 18px',
                        fontSize: '0.85rem',
                        background: isMastered ? '#10b981' : 'var(--bg-glass)',
                        color: isMastered ? '#ffffff' : 'var(--text-primary)',
                        border: isMastered ? 'none' : '1px solid var(--border-color)',
                        fontWeight: 700,
                      }}
                    >
                      {w.status === 'mastered' ? 'Mastered ✓' : 'Mark Mastered'}
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Drag & Drop Formal Module Test */}
      {unlockedCurrentModule && activeTab === 'sentence_test' && (
        <div>
          {/* Prerequisite Check: Must Learn All 3D Tiles First */}
          {!isAllTilesLearned ? (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '60px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-error)' }}>
                <Lock size={32} />
              </div>
              <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>Module Test Currently Locked!</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '520px', margin: '0 auto', lineHeight: 1.6 }}>
                You must flip and study all 3D word tiles in <strong>Module {selectedGroup} ({activeLang.label})</strong> before unlocking the formal Drag & Drop sentence test.
              </p>
              <div style={{ padding: '12px 24px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', fontSize: '1rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                Study Progress: {studiedCount} / {words.length} Tiles Learned
              </div>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <button onClick={() => setActiveTab('flashcards')} className="btn btn-primary" style={{ padding: '14px 28px' }}>
                  <span>Study 3D Flashcards</span>
                  <ArrowRight size={18} />
                </button>
                <button onClick={handleMarkAllTilesLearned} className="btn btn-secondary" style={{ padding: '14px 28px' }}>
                  Mark All as Learned ✓
                </button>
              </div>
            </div>
          ) : showTestInstructions ? (
            /* Test Instructions Screen */
            <div className="glass-panel" style={{ padding: '40px', maxWidth: '750px', margin: '0 auto' }}>
              <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(129, 140, 248, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)', margin: '0 auto 16px' }}>
                  <Trophy size={32} />
                </div>
                <h2 style={{ fontSize: '2.2rem', fontWeight: 800 }}>Official Module {selectedGroup} Sentence Test</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '6px' }}>
                  Target Language: <strong>{activeLang.label}</strong>
                </p>
              </div>

              {/* Instructions Box */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '36px', padding: '24px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '1rem', color: 'var(--accent-primary)', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 700 }}>
                  EXAM INSTRUCTIONS & RULES:
                </h4>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <Clock size={20} color="var(--accent-primary)" style={{ marginTop: '2px' }} />
                  <span style={{ fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    <strong>Unlimited Completion Time</strong>: Take your time. A live stopwatch timer will track your exact completion speed.
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <GripVertical size={20} color="var(--accent-secondary)" style={{ marginTop: '2px' }} />
                  <span style={{ fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    <strong>Drag & Drop Sentence Builder</strong>: Tap or drag token chips into the correct sentence order to frame sentences in {activeLang.label}.
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <Volume2 size={20} color="var(--accent-success)" style={{ marginTop: '2px' }} />
                  <span style={{ fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    <strong>Vocal Audio Synthesis</strong>: Click 🔊 to listen to target language sentence pronunciation.
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <CheckCircle2 size={20} color="var(--accent-warning)" style={{ marginTop: '2px' }} />
                  <span style={{ fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    <strong>Passing Requirement</strong>: Score <strong>15 or more correct answers</strong> to pass and unlock <strong>Module {selectedGroup + 1}</strong>! <em>(Failing resets 3D flashcard tiles to normal).</em>
                  </span>
                </div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <button onClick={startSentenceTest} className="btn btn-primary" style={{ padding: '16px 40px', fontSize: '1.05rem' }}>
                  <span>START OFFICIAL MODULE TEST</span>
                  <Play size={18} />
                </button>
              </div>
            </div>
          ) : testCompleted ? (
            /* Pass / Fail Results Screen */
            <div className="glass-panel" style={{ textAlign: 'center', padding: '50px 32px' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: testPassed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: testPassed ? 'var(--accent-success)' : 'var(--accent-error)', margin: '0 auto 24px' }}>
                {testPassed ? <Trophy size={40} /> : <Lock size={40} />}
              </div>
              <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: testPassed ? 'var(--accent-success)' : 'var(--accent-error)', marginBottom: '16px' }}>
                {testPassed ? 'Module Test Passed! 🎉' : 'Module Test Failed ❌'}
              </h2>

              {/* Score & Time Elapsed Stat Chips */}
              <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginBottom: '20px', flexWrap: 'wrap' }}>
                <div style={{ padding: '12px 24px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', fontSize: '1.1rem', fontWeight: 700 }}>
                  🏆 Score: <span style={{ color: 'var(--accent-primary)' }}>{sentenceScore} / {words.length}</span> ({Math.round((sentenceScore / words.length) * 100)}%)
                </div>
                <div style={{ padding: '12px 24px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', fontSize: '1.1rem', fontWeight: 700 }}>
                  ⏱️ Time Taken: <span style={{ color: 'var(--accent-secondary)' }}>{finalElapsedTime}</span>
                </div>
              </div>

              <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '32px', maxWidth: '540px', margin: '0 auto 32px', lineHeight: 1.5 }}>
                {testPassed
                  ? `Congratulations! You finished the test in ${finalElapsedTime} with ${sentenceScore} correct answers (>= 15). Module ${selectedGroup + 1} (${activeLang.label}) is now UNLOCKED!`
                  : `You scored ${sentenceScore} correct answers in ${finalElapsedTime}. All 3D flashcard tiles for Module ${selectedGroup} have been reset to normal. You must re-study the 3D tiles before retaking the test.`}
              </p>
              <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                {testPassed ? (
                  <button
                    onClick={() => {
                      setSelectedGroup(selectedGroup + 1);
                      setSentenceTestActive(false);
                      setShowTestInstructions(true);
                      setActiveTab('flashcards');
                    }}
                    className="btn btn-primary"
                    style={{ padding: '16px 36px', fontSize: '1rem' }}
                  >
                    <span>Advance to Module {selectedGroup + 1}</span>
                    <ArrowRight size={18} />
                  </button>
                ) : (
                  <>
                    <button onClick={() => { setActiveTab('flashcards'); setSentenceTestActive(false); }} className="btn btn-primary" style={{ padding: '14px 28px' }}>
                      Re-Study 3D Flashcards Now
                    </button>
                    <button onClick={startSentenceTest} className="btn btn-secondary" style={{ padding: '14px 28px' }}>
                      Retry Module Test
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            /* Interactive Drag & Drop Test Canvas */
            <div className="glass-panel" style={{ padding: '36px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
              {/* Exam Header Bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-primary)', letterSpacing: '1px', textTransform: 'uppercase' }}>
                  QUESTION {sentenceIndex + 1} OF {words.length} | SCORE: {sentenceScore}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '99px', background: 'var(--accent-glow)', border: '1px solid var(--border-color-glow)', color: 'var(--accent-primary)', fontWeight: 800, fontFamily: 'monospace' }}>
                    <Clock size={16} />
                    <span>Time Elapsed: {formatTime(elapsedSeconds)}</span>
                  </div>
                  <button onClick={handleEndTest} className="btn" style={{ padding: '8px 16px', fontSize: '0.85rem', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid var(--accent-error)', color: 'var(--accent-error)', fontWeight: 700 }}>
                    End & Submit Test
                  </button>
                </div>
              </div>

              {words[sentenceIndex] && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {/* Word Card Prompt */}
                  <div style={{ padding: '24px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-primary)', fontWeight: 700 }}>
                        {words[sentenceIndex].partOfSpeech}
                      </span>
                      <h3 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '4px' }}>
                        {words[sentenceIndex].word}
                      </h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '4px' }}>
                        {words[sentenceIndex].definition}
                      </p>
                    </div>
                    <button onClick={() => speakText(words[sentenceIndex].word)} className="btn btn-secondary" style={{ width: '44px', height: '44px', borderRadius: '50%', padding: 0 }}>
                      <Volume2 size={20} />
                    </button>
                  </div>

                  {/* Assembled Sentence Bay (Target Drop Zone) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        ASSEMBLED SENTENCE (Target Language: {activeLang.label}):
                      </label>
                      {selectedTokens.length > 0 && (
                        <button onClick={() => speakText(selectedTokens.join(' '))} className="btn btn-secondary" style={{ padding: '4px 12px', fontSize: '0.8rem' }}>
                          <Volume2 size={14} />
                          <span>Hear Sentence</span>
                        </button>
                      )}
                    </div>

                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const data = e.dataTransfer.getData('text/plain');
                        if (data && data.includes(':::')) {
                          const [token, indexStr] = data.split(':::');
                          handleSelectToken(token, Number(indexStr));
                        }
                      }}
                      style={{
                        minHeight: '80px',
                        padding: '16px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-secondary)',
                        border: '2px dashed var(--border-color-glow)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '10px',
                        alignItems: 'center',
                      }}
                    >
                      {selectedTokens.length === 0 ? (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
                          Tap or drag word chips from below to build your sentence...
                        </span>
                      ) : (
                        selectedTokens.map((token, idx) => {
                          const { engDef, hinDef } = getTokenDetails(token);
                          return (
                            <div
                              key={idx}
                              onClick={() => handleDeselectToken(token, idx)}
                              title="Click or tap ✕ to remove token"
                              style={{
                                padding: '8px 14px',
                                borderRadius: '12px',
                                background: token === words[sentenceIndex].word ? 'linear-gradient(135deg, var(--accent-primary) 0%, #4f46e5 100%)' : 'var(--bg-glass)',
                                border: '1px solid var(--border-color-glow)',
                                color: '#fff',
                                fontWeight: 700,
                                fontSize: '0.95rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '3px',
                                boxShadow: 'var(--card-shadow)',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span>{token}</span>
                                <span style={{ fontSize: '0.85rem', color: '#f472b6', fontWeight: 800 }}>✕</span>
                              </div>
                              {(engDef || hinDef) && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', fontSize: '0.7rem', opacity: 0.9, textAlign: 'center' }}>
                                  {engDef && <span style={{ color: '#a5b4fc' }}>🇬🇧 {engDef}</span>}
                                  {hinDef && <span style={{ color: '#f472b6' }}>🇮🇳 {hinDef}</span>}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Available Tokens Pool */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                      AVAILABLE WORD CHIPS (TAP OR DRAG TO PLACE):
                    </label>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                      {availableTokens.map((token, idx) => {
                        const { engDef, hinDef } = getTokenDetails(token);
                        return (
                          <div
                            key={idx}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', `${token}:::${idx}`);
                            }}
                            onClick={() => handleSelectToken(token, idx)}
                            title="Tap or Drag into target bay"
                            style={{
                              padding: '10px 16px',
                              borderRadius: '12px',
                              background: 'var(--bg-glass)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                              fontWeight: 600,
                              fontSize: '0.95rem',
                              cursor: 'grab',
                              transition: 'all var(--transition-fast)',
                              boxShadow: 'var(--card-shadow)',
                              display: 'inline-flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <span style={{ fontWeight: 700 }}>{token}</span>
                            {(engDef || hinDef) && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', fontSize: '0.72rem', textAlign: 'center' }}>
                                {engDef && <span style={{ color: 'var(--accent-primary)' }}>🇬🇧 {engDef}</span>}
                                {hinDef && <span style={{ color: '#ec4899' }}>🇮🇳 {hinDef}</span>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Feedback Box */}
                  {sentenceFeedback && (
                    <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: sentenceFeedback.isCorrect ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)', color: sentenceFeedback.isCorrect ? 'var(--accent-success)' : 'var(--accent-error)', fontWeight: 700, fontSize: '1rem' }}>
                      {sentenceFeedback.message}
                    </div>
                  )}

                  {/* Action Controls */}
                  <div style={{ display: 'flex', gap: '16px', marginTop: '12px' }}>
                    {!sentenceFeedback?.isCorrect ? (
                      <button onClick={handleCheckSentence} className="btn btn-primary" style={{ padding: '14px 32px' }}>
                        Check Sentence Order
                      </button>
                    ) : (
                      <button onClick={handleNextSentence} className="btn btn-primary" style={{ padding: '14px 32px' }}>
                        <span>Next Question</span>
                        <ArrowRight size={18} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {/* Razorpay Subscription Modal */}
      <RazorpayModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        mode="vocab"
        initialLanguage={selectedLanguage}
        onSuccess={() => fetchWords(true)}
      />
    </div>
  );
};

