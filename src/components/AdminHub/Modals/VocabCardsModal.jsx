import React, { useState, useEffect } from 'react';
import { VOCAB_PRESET_LIST, VOCAB_PRESET_TEMPLATES, VocabPresetVisual } from '../../../constants/vocabCardPresets';

export default function VocabCardsModal({ isOpen, onClose, onSave, initialData, studioType = 'Lesson' }) {
  const [sourceType, setSourceType] = useState('preset'); // 'preset' | 'custom'
  const [presetId, setPresetId] = useState('alphabet');
  const [mode, setMode] = useState('auto'); // 'auto' | 'explore' | 'quiz'
  const [quizLength, setQuizLength] = useState('smart'); // 'smart' (12) | 'full'

  // Custom R2 Deck State
  const [customTitle, setCustomTitle] = useState('');
  const [hideLabelInQuiz, setHideLabelInQuiz] = useState(true);
  const [customCards, setCustomCards] = useState([
    { id: 'c1', label: '', imageUrl: '', audioUrl: '' },
    { id: 'c2', label: '', imageUrl: '', audioUrl: '' },
  ]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setSourceType(initialData.sourceType || 'preset');
      setPresetId(initialData.presetId || 'alphabet');
      setMode(initialData.mode || 'auto');
      setQuizLength(initialData.quizLength || 'smart');
      setCustomTitle(initialData.title || '');
      setHideLabelInQuiz(initialData.hideLabelInQuiz !== false);
      if (Array.isArray(initialData.customCards) && initialData.customCards.length > 0) {
        setCustomCards(initialData.customCards);
      }
    } else {
      setSourceType('preset');
      setPresetId('alphabet');
      setMode('auto');
      setQuizLength('smart');
      setCustomTitle('');
      setHideLabelInQuiz(true);
      setCustomCards([
        { id: 'c1', label: '', imageUrl: '', audioUrl: '' },
        { id: 'c2', label: '', imageUrl: '', audioUrl: '' },
      ]);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const selectedTemplate = VOCAB_PRESET_TEMPLATES[presetId] || VOCAB_PRESET_TEMPLATES.alphabet;

  const updateCustomCard = (idx, field, value) => {
    setCustomCards((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));
  };

  const addCustomCard = () => {
    setCustomCards((prev) => [
      ...prev,
      { id: `c_${Date.now()}_${prev.length}`, label: '', imageUrl: '', audioUrl: '' },
    ]);
  };

  const removeCustomCard = (idx) => {
    setCustomCards((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    if (sourceType === 'preset') {
      onSave({
        sourceType: 'preset',
        presetId: selectedTemplate.id,
        title: selectedTemplate.title,
        mode,
        quizLength,
      });
    } else {
      const cleaned = customCards
        .filter((c) => c.label.trim() !== '')
        .map((c, idx) => ({
          id: c.id || `custom_${idx}`,
          label: c.label.trim(),
          imageUrl: c.imageUrl.trim(),
          audioUrl: c.audioUrl.trim(),
        }));
      if (cleaned.length < 2) {
        alert('Add at least 2 custom vocabulary cards with an English word.');
        return;
      }
      onSave({
        sourceType: 'custom',
        title: customTitle.trim() || 'Custom Vocabulary Deck',
        mode,
        quizLength,
        hideLabelInQuiz,
        customCards: cleaned,
      });
    }
    onClose();
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[400] bg-[#1e2246]/55 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 font-montserrat text-[#1e2246]"
    >
      <div className="bg-gradient-to-br from-white/95 to-[#f2f4fd]/90 backdrop-blur-2xl border-2 border-white shadow-[0_24px_54px_-16px_rgba(30,34,70,0.36),inset_0_2px_2px_#ffffff] rounded-[2.25rem] w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#626a9f]/15 bg-white/75 flex items-center justify-between gap-4 shrink-0">
          <div>
            <span className="inline-block text-[9.5px] font-extrabold uppercase tracking-widest bg-[#1e2246] text-[#ffc749] px-3 py-0.5 rounded-full mb-1">
              Studio Tool • {studioType}
            </span>
            <h2 className="text-xl font-extrabold text-[#1e2246] tracking-tight">
              Interactive Vocab &amp; Preset Cards
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white hover:bg-[#ffc749] border-2 border-[#1e2246] font-extrabold flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Source Switcher + Behavior Settings */}
        <div className="px-6 py-3.5 bg-white/50 border-b border-[#626a9f]/15 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex gap-1 bg-[#e8eaf7] p-1 rounded-full border border-white">
            <button
              type="button"
              onClick={() => setSourceType('preset')}
              className={`px-4 py-2 rounded-full text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors ${
                sourceType === 'preset' ? 'bg-[#1e2246] text-[#ffc749]' : 'text-[#454d82]'
              }`}
            >
              16 Hardcoded Presets
            </button>
            <button
              type="button"
              onClick={() => setSourceType('custom')}
              className={`px-4 py-2 rounded-full text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors ${
                sourceType === 'custom' ? 'bg-[#1e2246] text-[#ffc749]' : 'text-[#454d82]'
              }`}
            >
              Custom R2 Deck
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="bg-white border-2 border-[#dfe2f2] rounded-full px-3.5 py-1.5 text-[11px] font-extrabold text-[#1e2246] outline-none cursor-pointer"
            >
              <option value="auto">Mode: Auto ({studioType === 'Workbook' ? 'Quiz' : 'Explore'})</option>
              <option value="explore">Force: Explore &amp; Learn</option>
              <option value="quiz">Force: Listen &amp; Tap Quiz</option>
            </select>

            <select
              value={quizLength}
              onChange={(e) => setQuizLength(e.target.value)}
              className="bg-white border-2 border-[#dfe2f2] rounded-full px-3.5 py-1.5 text-[11px] font-extrabold text-[#1e2246] outline-none cursor-pointer"
            >
              <option value="smart">Quiz Pace: Smart (12 items)</option>
              <option value="full">Quiz Pace: Full Deck</option>
            </select>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 custom-scrollbar">
          {sourceType === 'preset' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {VOCAB_PRESET_LIST.map((tpl) => {
                const active = presetId === tpl.id;
                const sampleCard = tpl.cards.find((c) => c.key === tpl.previewKey) || tpl.cards[0];
                const groupCount = Math.ceil(tpl.cards.length / 6);

                return (
                  <button
                    type="button"
                    key={tpl.id}
                    onClick={() => setPresetId(tpl.id)}
                    className={`rounded-2xl p-3.5 border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-br from-[#fff9e8] to-[#ffe69e] border-[#1e2246] shadow-[0_4px_0_#1e2246] -translate-y-0.5'
                        : 'bg-white/85 border-white hover:border-[#626a9f]/50 shadow-sm'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-xl bg-white border border-[#dfe2f2] p-1.5 flex items-center justify-center shrink-0">
                      <VocabPresetVisual card={sampleCard} compact={true} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#626a9f]">
                          {tpl.cefrHint}
                        </span>
                        <span className="text-[9px] font-extrabold bg-[#e8eaf7] text-[#454d82] px-2 py-0.5 rounded-full">
                          {tpl.cards.length} • {groupCount}g
                        </span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-extrabold text-[#1e2246] truncate mt-0.5">
                        {tpl.title}
                      </h4>
                      <p className="text-[10.5px] font-semibold text-[#4c5384] truncate">
                        {tpl.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-white/80 border border-white rounded-2xl p-4">
                <div className="flex-1 w-full">
                  <label className="block text-[10px] font-extrabold uppercase text-[#454d82] mb-1">
                    Deck Title
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. Fruits & Vegetables (A1)"
                    className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2 text-xs font-bold outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-bold text-[#1e2246] cursor-pointer pt-4">
                  <input
                    type="checkbox"
                    checked={hideLabelInQuiz}
                    onChange={(e) => setHideLabelInQuiz(e.target.checked)}
                    className="w-4 h-4 accent-[#1e2246]"
                  />
                  <span>Hide word during Quiz</span>
                </label>
              </div>

              <div className="space-y-2.5">
                {customCards.map((card, idx) => (
                  <div
                    key={card.id || idx}
                    className="bg-white/90 border border-[#dfe2f2] rounded-2xl p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
                  >
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={card.label}
                        onChange={(e) => updateCustomCard(idx, 'label', e.target.value)}
                        placeholder={`Word #${idx + 1} (e.g. Apple)`}
                        className="w-full bg-[#f6f7fc] border border-[#dfe2f2] rounded-xl px-3 py-2 text-xs font-bold outline-none"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        value={card.imageUrl}
                        onChange={(e) => updateCustomCard(idx, 'imageUrl', e.target.value)}
                        placeholder="Image URL (.webp on R2)"
                        className="w-full bg-[#f6f7fc] border border-[#dfe2f2] rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        value={card.audioUrl}
                        onChange={(e) => updateCustomCard(idx, 'audioUrl', e.target.value)}
                        placeholder="Audio URL (.mp3 on R2)"
                        className="w-full bg-[#f6f7fc] border border-[#dfe2f2] rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                      />
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeCustomCard(idx)}
                        disabled={customCards.length <= 2}
                        className="w-8 h-8 rounded-xl bg-[#fff2f1] text-[#c93f34] font-extrabold text-xs disabled:opacity-35 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addCustomCard}
                className="w-full py-2.5 rounded-2xl border-2 border-dashed border-[#626a9f] text-[#454d82] hover:bg-white font-extrabold text-xs uppercase tracking-wider cursor-pointer"
              >
                + Add Custom Card
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#626a9f]/15 bg-white/80 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs font-bold text-[#4c5384]">
            {sourceType === 'preset'
              ? `Selected: ${selectedTemplate.title} (${selectedTemplate.cards.length} cards • MP3 Sprite Ready)`
              : `${customCards.filter((c) => c.label.trim()).length} custom cards ready`}
          </span>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-white border-2 border-[#1e2246] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-2.5 rounded-full bg-gradient-to-b from-[#ffd66b] to-[#ffc749] border-2 border-[#1e2246] shadow-[0_3px_0_#1e2246] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              Insert Card Deck ✓
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}