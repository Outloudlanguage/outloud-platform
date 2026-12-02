import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { resolveVocabDeck, VocabPresetVisual } from '../constants/vocabCardPresets';

// Deterministic shuffle per element so quiz distractors stay stable during a session
function pickQuizRounds(cards, maxItems) {
  const total = cards.length;
  if (total === 0) return [];
  const targetCount = maxItems && maxItems < total ? maxItems : total;

  // Evenly sample across the full deck if Smart Check (e.g. 12 from 26 or 47)
  let selected = [];
  if (targetCount < total) {
    const step = total / targetCount;
    for (let i = 0; i < targetCount; i++) {
      selected.push(cards[Math.min(total - 1, Math.floor(i * step))]);
    }
  } else {
    selected = [...cards];
  }

  // Deterministic scramble for quiz order
  const order = [...selected];
  for (let i = order.length - 1; i > 0; i--) {
    const j = (i * 7 + 3) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }

  // Build 6-card board per question (1 target + up to 5 distractors)
  return order.map((target, qIdx) => {
    const pool = cards.filter((c) => c.key !== target.key);
    const distractors = [];
    const step = Math.max(1, Math.floor(pool.length / 5));
    for (let k = 0; k < pool.length && distractors.length < 5; k++) {
      const candidate = pool[(qIdx * 3 + k * step) % pool.length];
      if (candidate && !distractors.some((d) => d.key === candidate.key)) {
        distractors.push(candidate);
      }
    }
    // Fill remaining slots if pool was small
    for (const c of pool) {
      if (distractors.length >= 5) break;
      if (!distractors.some((d) => d.key === c.key)) distractors.push(c);
    }

    const choices = [target, ...distractors];
    // Deterministic position placement so target isn't always slot 0
    for (let i = choices.length - 1; i > 0; i--) {
      const j = (qIdx + i * 5 + 1) % (i + 1);
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }

    return { target, choices };
  });
}

export default function VocabCardsActivity({
  elementId,
  data = {},
  activityType = 'Lesson',
  showFeedback = false,
  savedState = null,
  onStateChange,
}) {
  const deck = useMemo(() => resolveVocabDeck(data), [data]);
  const cards = deck.cards;

  // Auto-select Explore in Lessons and Quiz in Workbooks unless overridden in composer
  const resolvedMode =
    data.mode === 'explore' || data.mode === 'quiz'
      ? data.mode
      : String(activityType).toLowerCase() === 'workbook'
      ? 'quiz'
      : 'explore';

  const isQuiz = resolvedMode === 'quiz';
  const quizLimit = data.quizLength === 'full' ? cards.length : Math.min(12, cards.length);

  // Explore Mode State (Groups of 6)
  const GROUP_SIZE = 6;
  const groups = useMemo(() => {
    const chunks = [];
    for (let i = 0; i < cards.length; i += GROUP_SIZE) {
      chunks.push(cards.slice(i, i + GROUP_SIZE));
    }
    return chunks;
  }, [cards]);

  const [groupIndex, setGroupIndex] = useState(0);
  const [exploredKeys, setExploredKeys] = useState(() => savedState?.exploredKeys || []);
  const [activeCardKey, setActiveCardKey] = useState(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  // Quiz Mode State
  const quizRounds = useMemo(
    () => (isQuiz ? pickQuizRounds(cards, quizLimit) : []),
    [isQuiz, cards, quizLimit]
  );
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState(() => savedState?.quizAnswers || {});
  const [isPlayingPrompt, setIsPlayingPrompt] = useState(false);

  // Audio Sprite Engine Refs (Web Audio API + HTML5 <audio> CORS-safe fallback)
  const audioCtxRef = useRef(null);
  const spriteBufferRef = useRef(null);
  const spriteSourceRef = useRef(null);
  const fallbackAudioRef = useRef(null);
  const stopTimerRef = useRef(null);
  const autoPlayTimersRef = useRef([]);

  const stopAllAudio = useCallback(() => {
    if (stopTimerRef.current) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    autoPlayTimersRef.current.forEach((t) => clearTimeout(t));
    autoPlayTimersRef.current = [];
    setIsAutoPlaying(false);

    if (spriteSourceRef.current) {
      try {
        spriteSourceRef.current.stop();
      } catch {}
      spriteSourceRef.current = null;
    }
    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.pause();
    }
  }, []);

  // Preload Audio Sprite buffer once per deck
  useEffect(() => {
    let cancelled = false;
    spriteBufferRef.current = null;

    const url = deck.sprite?.audioSpriteUrl;
    if (!url) return () => stopAllAudio();

    // Prepare fallback HTML5 audio element immediately
    const htmlAudio = new Audio(url);
    htmlAudio.preload = 'auto';
    fallbackAudioRef.current = htmlAudio;

    // Try Web Audio API decode (works when R2 CORS allows fetch)
    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const arrBuf = await res.arrayBuffer();
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
        const decoded = await audioCtxRef.current.decodeAudioData(arrBuf);
        if (!cancelled) spriteBufferRef.current = decoded;
      } catch {
        // Silently rely on HTML5 <audio> slice fallback if R2 CORS isn't configured
      }
    })();

    return () => {
      cancelled = true;
      stopAllAudio();
    };
  }, [deck.sprite?.audioSpriteUrl, stopAllAudio]);

  // Play a card's MP3 slice or custom audioUrl (zero TTS fallback)
  const playCardAudio = useCallback(
    (card, onDone) => {
      if (!card) return;
      stopAllAudio();

      // 1. Custom standalone MP3 URL
      if (card.audioUrl) {
        const clip = new Audio(card.audioUrl);
        fallbackAudioRef.current = clip;
        clip.onended = () => {
          setActiveCardKey(null);
          setIsPlayingPrompt(false);
          if (onDone) onDone();
        };
        clip.play().catch(() => {
          setActiveCardKey(null);
          setIsPlayingPrompt(false);
          if (onDone) onDone();
        });
        return;
      }

      // 2. Preset Audio Sprite [start, end]
      const slice = deck.sprite?.slices?.[card.key];
      const spriteUrl = deck.sprite?.audioSpriteUrl;
      if (!slice || !spriteUrl) {
        if (onDone) onDone();
        return;
      }

      const [start, end] = slice;
      const duration = Math.max(0.15, end - start);

      // Prefer Web Audio API for sample-accurate zero-latency cuts
      if (spriteBufferRef.current && audioCtxRef.current) {
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') ctx.resume();
        const src = ctx.createBufferSource();
        src.buffer = spriteBufferRef.current;
        src.connect(ctx.destination);
        src.start(0, start, duration);
        spriteSourceRef.current = src;
        src.onended = () => {
          if (spriteSourceRef.current === src) {
            spriteSourceRef.current = null;
            setActiveCardKey(null);
            setIsPlayingPrompt(false);
            if (onDone) onDone();
          }
        };
        return;
      }

      // CORS-safe HTML5 <audio> time-sliced fallback
      const el = fallbackAudioRef.current || new Audio(spriteUrl);
      fallbackAudioRef.current = el;
      const playAtOffset = () => {
        try {
          el.currentTime = start;
        } catch {}
        el.play().catch(() => {});
        stopTimerRef.current = setTimeout(() => {
          el.pause();
          setActiveCardKey(null);
          setIsPlayingPrompt(false);
          if (onDone) onDone();
        }, Math.ceil(duration * 1000) + 60);
      };

      if (el.readyState >= 1) {
        playAtOffset();
      } else {
        el.onloadedmetadata = playAtOffset;
        el.load();
      }
    },
    [deck.sprite, stopAllAudio]
  );

  // Sync progress back to StudentPlayer's studentAnswers
  const emitState = useCallback(
    (nextExplore, nextQuiz) => {
      if (typeof onStateChange !== 'function') return;
      if (isQuiz) {
        const total = quizRounds.length;
        let correctCount = 0;
        quizRounds.forEach((r, idx) => {
          if (nextQuiz[idx] === r.target.key) correctCount++;
        });
        onStateChange({
          mode: 'quiz',
          total,
          answeredCount: Object.keys(nextQuiz).length,
          correctCount,
          quizAnswers: nextQuiz,
          expectedKeys: quizRounds.map((r) => r.target.key),
        });
      } else {
        onStateChange({
          mode: 'explore',
          total: cards.length,
          exploredCount: nextExplore.length,
          exploredKeys: nextExplore,
        });
      }
    },
    [isQuiz, quizRounds, cards.length, onStateChange]
  );

  // Initialize state on mount so StudentPlayer knows expected count
  useEffect(() => {
    emitState(exploredKeys, quizAnswers);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elementId, isQuiz, cards.length]);

  // ==========================================
  // EXPLORE MODE HANDLERS
  // ==========================================
  const currentGroup = groups[groupIndex] || [];
  const allInGroupExplored =
    currentGroup.length > 0 && currentGroup.every((c) => exploredKeys.includes(c.key));

  const handleExploreCardTap = (card) => {
    setActiveCardKey(card.key);
    playCardAudio(card);
    if (!exploredKeys.includes(card.key)) {
      const updated = [...exploredKeys, card.key];
      setExploredKeys(updated);
      emitState(updated, quizAnswers);
    }
  };

  const handlePlayGroupSequentially = () => {
    if (isAutoPlaying) {
      stopAllAudio();
      setActiveCardKey(null);
      return;
    }
    if (currentGroup.length === 0) return;

    setIsAutoPlaying(true);
    let idx = 0;
    const updatedKeys = [...exploredKeys];

    const step = () => {
      if (idx >= currentGroup.length) {
        setIsAutoPlaying(false);
        setActiveCardKey(null);
        return;
      }
      const card = currentGroup[idx++];
      setActiveCardKey(card.key);
      if (!updatedKeys.includes(card.key)) {
        updatedKeys.push(card.key);
        setExploredKeys([...updatedKeys]);
        emitState([...updatedKeys], quizAnswers);
      }
      playCardAudio(card, () => {
        const t = setTimeout(step, 340);
        autoPlayTimersRef.current.push(t);
      });
    };

    step();
  };

  // ==========================================
  // QUIZ MODE HANDLERS
  // ==========================================
  const currentRound = quizRounds[quizIndex];
  const selectedForRound = quizAnswers[quizIndex];

  const handlePlayQuizPrompt = useCallback(() => {
    if (!currentRound) return;
    setIsPlayingPrompt(true);
    playCardAudio(currentRound.target);
  }, [currentRound, playCardAudio]);

  const handleQuizChoiceTap = (choice) => {
    if (showFeedback || !currentRound) return;
    const nextAnswers = { ...quizAnswers, [quizIndex]: choice.key };
    setQuizAnswers(nextAnswers);
    emitState(exploredKeys, nextAnswers);

    // Advance cleanly to next unanswered question after brief visual glow
    if (quizIndex < quizRounds.length - 1) {
      const t = setTimeout(() => {
        setQuizIndex((prev) => Math.min(quizRounds.length - 1, prev + 1));
      }, 420);
      autoPlayTimersRef.current.push(t);
    }
  };

  return (
    <div className="w-full font-montserrat text-[#1e2246] select-none">
      <style>{`
        /* Backlit Translucent Glass Card System */
        .ola-vc-card {
          position: relative;
          background: linear-gradient(155deg, rgba(255, 255, 255, 0.86) 0%, rgba(242, 244, 253, 0.68) 100%);
          backdrop-filter: blur(18px) saturate(175%);
          -webkit-backdrop-filter: blur(18px) saturate(175%);
          border: 2px solid rgba(255, 255, 255, 0.95);
          box-shadow:
            0 12px 28px -12px rgba(55, 63, 118, 0.22),
            inset 0 2px 3px rgba(255, 255, 255, 0.96),
            inset 0 -8px 20px rgba(255, 199, 73, 0.08);
          transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, border-color 0.2s ease;
        }
        .ola-vc-card::before {
          content: '';
          position: absolute;
          inset: -2px;
          border-radius: inherit;
          background: radial-gradient(circle at 50% 42%, rgba(255, 199, 73, 0.42), rgba(255, 199, 73, 0) 68%);
          opacity: 0;
          transition: opacity 0.24s ease;
          pointer-events: none;
        }
        .ola-vc-card:hover {
          transform: translateY(-3px);
          border-color: #1e2246;
          box-shadow:
            0 6px 0 #1e2246,
            0 0 26px rgba(255, 199, 73, 0.38),
            inset 0 2px 3px #ffffff;
        }
        .ola-vc-card:hover::before { opacity: 0.75; }
        .ola-vc-card:active { transform: translateY(1px) scale(0.985); }

        /* Retro-illuminated active playing / selected state */
        .ola-vc-card.is-lit {
          background: linear-gradient(155deg, rgba(255, 250, 232, 0.96) 0%, rgba(255, 232, 160, 0.88) 100%);
          border-color: #1e2246;
          box-shadow:
            0 5px 0 #1e2246,
            0 0 34px rgba(255, 199, 73, 0.78),
            inset 0 0 22px rgba(255, 255, 255, 0.9);
          transform: translateY(-3px);
        }
        .ola-vc-card.is-lit::before { opacity: 1; }

        .ola-vc-card.is-done {
          border-color: rgba(22, 163, 127, 0.65);
          box-shadow:
            0 10px 24px -12px rgba(22, 163, 127, 0.3),
            0 0 18px rgba(22, 163, 127, 0.16),
            inset 0 2px 3px #ffffff;
        }
        .ola-vc-card.is-correct {
          background: linear-gradient(155deg, rgba(231, 250, 243, 0.96) 0%, rgba(196, 242, 224, 0.88) 100%);
          border-color: #16a37f;
          box-shadow: 0 4px 0 #16a37f, 0 0 26px rgba(22, 163, 127, 0.42);
        }
        .ola-vc-card.is-wrong {
          background: linear-gradient(155deg, rgba(255, 242, 241, 0.96) 0%, rgba(253, 214, 210, 0.86) 100%);
          border-color: #ee665b;
          box-shadow: 0 4px 0 #ee665b, 0 0 24px rgba(238, 102, 91, 0.35);
        }

        @keyframes olaVcPulse {
          0%, 100% { transform: scaleY(0.35); }
          50% { transform: scaleY(1); }
        }
        .ola-vc-eq {
          transform-origin: center;
          animation: olaVcPulse 0.85s ease-in-out infinite;
        }
      `}</style>

      {/* ============================================================
          MODE A: LESSON — EXPLORE & LEARN (Groups of 6 Backlit Cards)
      ============================================================ */}
      {!isQuiz ? (
        <div className="flex flex-col gap-5">
          {/* Top Instructional Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white/60 backdrop-blur-md border-2 border-white rounded-2xl px-4 py-3 shadow-sm">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1e2246] leading-tight">
                {deck.title}
              </h3>
              <p className="text-[11px] sm:text-xs font-semibold text-[#4c5384]">
                Tap each illuminated card to hear and practice ({exploredKeys.length}/{cards.length} listened)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayGroupSequentially}
                className={`px-3.5 py-2 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider border-2 border-[#1e2246] cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                  isAutoPlaying
                    ? 'bg-[#ee665b] text-white shadow-[0_3px_0_#1e2246]'
                    : 'bg-[#ffc749] text-[#1e2246] shadow-[0_3px_0_#1e2246] hover:-translate-y-0.5'
                }`}
              >
                <span>{isAutoPlaying ? '■ Stop' : '▶ Listen Group'}</span>
              </button>
              {groups.length > 1 && (
                <span className="text-[10px] font-extrabold uppercase tracking-widest bg-[#1e2246] text-[#ffc749] px-3 py-2 rounded-full">
                  {groupIndex + 1} / {groups.length}
                </span>
              )}
            </div>
          </div>

          {/* 3×2 Desktop / 2×3 Mobile Backlit Card Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
            {currentGroup.map((card) => {
              const isLit = activeCardKey === card.key;
              const isDone = exploredKeys.includes(card.key);

              return (
                <button
                  type="button"
                  key={card.key}
                  onClick={() => handleExploreCardTap(card)}
                  className={`ola-vc-card rounded-[1.65rem] p-3.5 sm:p-4 flex flex-col items-center justify-between gap-2.5 min-h-[158px] sm:min-h-[176px] cursor-pointer text-center ${
                    isLit ? 'is-lit' : isDone ? 'is-done' : ''
                  }`}
                >
                  {/* Top status row: Audio indicator + Check */}
                  <div className="w-full flex items-center justify-between relative z-10">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] border ${
                        isLit
                          ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246]'
                          : 'bg-white/80 text-[#454d82] border-[#dfe2f2]'
                      }`}
                    >
                      {isLit ? (
                        <span className="flex items-center gap-[1.5px] h-2.5">
                          <span className="ola-vc-eq w-[2px] h-2 bg-[#ffc749] rounded-full" />
                          <span className="ola-vc-eq w-[2px] h-2.5 bg-[#ffc749] rounded-full" style={{ animationDelay: '0.15s' }} />
                          <span className="ola-vc-eq w-[2px] h-2 bg-[#ffc749] rounded-full" style={{ animationDelay: '0.3s' }} />
                        </span>
                      ) : (
                        '🔊'
                      )}
                    </span>

                    {isDone && (
                      <span className="w-5 h-5 rounded-full bg-[#16a37f] text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
                        ✓
                      </span>
                    )}
                  </div>

                  {/* Center Vector / Visual Stage */}
                  <div className="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center relative z-10">
                    <VocabPresetVisual card={card} />
                  </div>

                  {/* Written English Label (hidden on Days/Months since card already displays full word) */}
                  {card.visualKind !== 'day' && card.visualKind !== 'month' && (
                    <span className="relative z-10 text-xs sm:text-sm font-extrabold text-[#1e2246] leading-tight bg-white/75 px-3 py-1 rounded-full border border-white max-w-full truncate">
                      {card.visualKind === 'alphabet' ? card.display : card.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Group Pagination Stepper */}
          {groups.length > 1 && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={groupIndex === 0}
                onClick={() => {
                  stopAllAudio();
                  setGroupIndex((g) => Math.max(0, g - 1));
                }}
                className="px-4 py-2.5 rounded-full bg-white/90 border-2 border-[#1e2246] text-[#1e2246] text-[11px] font-extrabold uppercase tracking-wider disabled:opacity-35 cursor-pointer"
              >
                ← Prev 6
              </button>

              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                {groups.map((grp, idx) => {
                  const grpDone = grp.every((c) => exploredKeys.includes(c.key));
                  return (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => {
                        stopAllAudio();
                        setGroupIndex(idx);
                      }}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        idx === groupIndex
                          ? 'w-7 bg-[#1e2246]'
                          : grpDone
                          ? 'w-2.5 bg-[#16a37f]'
                          : 'w-2.5 bg-[#626a9f]/35'
                      }`}
                      aria-label={`Group ${idx + 1}`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                disabled={groupIndex === groups.length - 1}
                onClick={() => {
                  stopAllAudio();
                  setGroupIndex((g) => Math.min(groups.length - 1, g + 1));
                }}
                className={`px-4 py-2.5 rounded-full border-2 border-[#1e2246] text-[11px] font-extrabold uppercase tracking-wider disabled:opacity-35 cursor-pointer ${
                  allInGroupExplored
                    ? 'bg-[#ffc749] text-[#1e2246] shadow-[0_3px_0_#1e2246]'
                    : 'bg-white/90 text-[#1e2246]'
                }`}
              >
                Next 6 →
              </button>
            </div>
          )}
        </div>
      ) : (
        /* ============================================================
           MODE B: WORKBOOK — QUIZ & EVALUATE (Listen & Tap)
        ============================================================ */
        <div className="flex flex-col gap-5">
          {/* Illuminated Audio Prompt Stage */}
          <div className="bg-gradient-to-br from-[#747db8]/90 to-[#5b64a0]/90 backdrop-blur-xl border-2 border-white/50 rounded-[1.85rem] p-4 sm:p-5 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
            <div className="flex items-center gap-3.5 text-center sm:text-left">
              <button
                type="button"
                onClick={handlePlayQuizPrompt}
                className={`w-14 h-14 rounded-2xl border-2 border-[#1e2246] flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 ${
                  isPlayingPrompt
                    ? 'bg-[#16a37f] text-white shadow-[0_0_24px_rgba(22,163,127,0.75)]'
                    : 'bg-[#ffc749] text-[#1e2246] shadow-[0_4px_0_#1e2246,0_0_24px_rgba(255,199,73,0.6)] hover:-translate-y-0.5'
                }`}
                aria-label="Play audio prompt"
              >
                {isPlayingPrompt ? (
                  <span className="flex items-center gap-[3px] h-5">
                    <span className="ola-vc-eq w-1 h-3 bg-white rounded-full" />
                    <span className="ola-vc-eq w-1 h-5 bg-white rounded-full" style={{ animationDelay: '0.15s' }} />
                    <span className="ola-vc-eq w-1 h-3.5 bg-white rounded-full" style={{ animationDelay: '0.3s' }} />
                  </span>
                ) : (
                  <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77zM3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
                  </svg>
                )}
              </button>

              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#ffc749] block">
                  Listen &amp; Tap • Question {quizIndex + 1} of {quizRounds.length}
                </span>
                <h3 className="text-base sm:text-lg font-extrabold leading-tight">
                  Tap the card you hear
                </h3>
                <p className="text-[11px] text-white/80 font-semibold mt-0.5">
                  {Object.keys(quizAnswers).length}/{quizRounds.length} answered
                </p>
              </div>
            </div>

            {/* Question Navigator Dots */}
            <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-xs">
              {quizRounds.map((r, idx) => {
                const ans = quizAnswers[idx];
                const isCurr = idx === quizIndex;
                const isRight = ans === r.target.key;

                let pillClass = 'bg-white/25 text-white';
                if (showFeedback) {
                  pillClass = isRight ? 'bg-[#16a37f] text-white' : 'bg-[#ee665b] text-white';
                } else if (isCurr) {
                  pillClass = 'bg-[#ffc749] text-[#1e2246] ring-2 ring-white';
                } else if (ans) {
                  pillClass = 'bg-white text-[#1e2246]';
                }

                return (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => {
                      stopAllAudio();
                      setQuizIndex(idx);
                    }}
                    className={`w-7 h-7 rounded-full text-[10px] font-extrabold cursor-pointer transition-all ${pillClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6-Card Choice Board */}
          {currentRound && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
              {currentRound.choices.map((choice) => {
                const isSelected = selectedForRound === choice.key;
                const isCorrectChoice = choice.key === currentRound.target.key;

                let stateClass = '';
                if (showFeedback) {
                  if (isCorrectChoice) stateClass = 'is-correct';
                  else if (isSelected && !isCorrectChoice) stateClass = 'is-wrong';
                } else if (isSelected) {
                  stateClass = 'is-lit';
                }

                const showWordText =
                  showFeedback ||
                  (!deck.hideLabelInQuiz && choice.visualKind !== 'day' && choice.visualKind !== 'month');

                return (
                  <button
                    type="button"
                    key={choice.key}
                    disabled={showFeedback}
                    onClick={() => handleQuizChoiceTap(choice)}
                    className={`ola-vc-card rounded-[1.65rem] p-4 flex flex-col items-center justify-center gap-2.5 min-h-[152px] sm:min-h-[168px] cursor-pointer text-center ${stateClass}`}
                  >
                    {showFeedback && isCorrectChoice && (
                      <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#16a37f] text-white text-xs font-extrabold flex items-center justify-center">
                        ✓
                      </span>
                    )}
                    {showFeedback && isSelected && !isCorrectChoice && (
                      <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#ee665b] text-white text-xs font-extrabold flex items-center justify-center">
                        ✕
                      </span>
                    )}

                    <div className="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center relative z-10">
                      <VocabPresetVisual card={choice} />
                    </div>

                    {showWordText && (
                      <span className="relative z-10 text-xs sm:text-sm font-extrabold text-[#1e2246] bg-white/85 px-3 py-1 rounded-full border border-white max-w-full truncate">
                        {choice.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Bottom Question Stepper */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={quizIndex === 0}
              onClick={() => {
                stopAllAudio();
                setQuizIndex((q) => Math.max(0, q - 1));
              }}
              className="px-4 py-2 rounded-full bg-white/90 border-2 border-[#1e2246] text-[#1e2246] text-[10.5px] font-extrabold uppercase tracking-wider disabled:opacity-35 cursor-pointer"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={handlePlayQuizPrompt}
              className="px-4 py-2 rounded-full bg-[#fff3d1] border-2 border-[#1e2246] text-[#1e2246] text-[10.5px] font-extrabold uppercase tracking-wider cursor-pointer"
            >
              🔊 Replay Audio
            </button>
            <button
              type="button"
              disabled={quizIndex === quizRounds.length - 1}
              onClick={() => {
                stopAllAudio();
                setQuizIndex((q) => Math.min(quizRounds.length - 1, q + 1));
              }}
              className="px-4 py-2 rounded-full bg-white/90 border-2 border-[#1e2246] text-[#1e2246] text-[10.5px] font-extrabold uppercase tracking-wider disabled:opacity-35 cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}