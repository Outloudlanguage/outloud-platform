import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../../SupabaseClient';

export const NOTICE_CATEGORIES = [
  'General Information',
  'Upcoming Events',
  'Academy Rules',
  'Promos & Discounts',
  'Website Functionality',
  'Financial Data',
];

const CATEGORY_STYLES = {
  'General Information': 'bg-[#e8eaf7] text-[#3b4170] border-[#626a9f]/30',
  'Upcoming Events': 'bg-[#fff3d1] text-[#1e2246] border-[#ffc749]',
  'Academy Rules': 'bg-[#feeceb] text-[#b9382e] border-[#ee665b]/40',
  'Promos & Discounts': 'bg-[#e7faf3] text-[#128063] border-[#16a37f]/40',
  'Website Functionality': 'bg-[#edf2ff] text-[#3b4cca] border-[#626a9f]/35',
  'Financial Data': 'bg-[#fff3d1] text-[#8c5a00] border-[#ffc749]',
};

const AUDIENCE_LABELS = {
  EVERYONE_WITH_STAFF: 'General (Everyone)',
  STAFF_ONLY: 'Staff Only',
  LEVEL_A1: 'Level A1',
  LEVEL_A2: 'Level A2',
  LEVEL_B1: 'Level B1',
  LEVEL_B2: 'Level B2',
  LEVEL_C1: 'Level C1',
  LEVEL_C2: 'Level C2',
};

const formatNoticeDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// Avoids showing duplicate "GENERAL INFORMATION" header on legacy posts
const getDisplayHeadline = (ann) => {
  const title = (ann.title || '').trim();
  const cat = (ann.category || '').trim();
  if (!title || title.toLowerCase() === cat.toLowerCase()) {
    const firstLine = (ann.content || '').split('\n').find((l) => l.trim().length > 0) || '';
    if (firstLine.length > 0 && firstLine.length <= 72) return firstLine.trim();
    return cat || 'Official Academy Update';
  }
  return title;
};

const getDisplayBody = (ann, headline) => {
  const content = (ann.content || '').trim();
  const title = (ann.title || '').trim();
  const cat = (ann.category || '').trim();
  if ((!title || title.toLowerCase() === cat.toLowerCase()) && content.startsWith(headline)) {
    const rest = content.slice(headline.length).trim();
    return rest || content;
  }
  return content;
};

export default function NoticeBoardPane({
  audience = 'EVERYONE_WITH_STAFF',
  channelTitle = 'General Notices',
  channelDesc = 'Official broadcasts, events, and updates from OutLoud.',
  userRole = 'student',
  onOpenMobileMenu,
  onCloseModal,
  onToast,
}) {
  const isAdmin = String(userRole).toLowerCase() === 'admin';

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [lightboxImage, setLightboxImage] = useState(null);
  const [activeNotice, setActiveNotice] = useState(null);

  // Admin Slide-Over Composer State
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState('General Information');
  const [draftAudience, setDraftAudience] = useState(audience);
  const [draftImageUrl, setDraftImageUrl] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    setDraftAudience(audience);
    setActiveNotice(null);
    setActiveCategory('ALL');
  }, [audience]);

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('audience', audience)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAnnouncements(data || []);
    } catch (err) {
      console.error('NoticeBoard fetch error:', err);
      if (onToast) onToast('Could not load announcements.', 'error');
    } finally {
      setLoading(false);
    }
  }, [audience, onToast]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return announcements.filter((ann) => {
      const matchesCat = activeCategory === 'ALL' || ann.category === activeCategory;
      const matchesQuery =
        !q ||
        (ann.title || '').toLowerCase().includes(q) ||
        (ann.content || '').toLowerCase().includes(q) ||
        (ann.category || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [announcements, activeCategory, searchQuery]);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!draftTitle.trim() || !draftContent.trim()) {
      if (onToast) onToast('Headline and message are required.', 'error');
      return;
    }

    setIsPublishing(true);
    try {
      const { error } = await supabase.from('announcements').insert({
        title: draftTitle.trim(),
        content: draftContent.trim(),
        audience: draftAudience,
        category: draftCategory,
        image_url: draftImageUrl.trim() || null,
      });

      if (error) throw error;

      setDraftTitle('');
      setDraftContent('');
      setDraftImageUrl('');
      setIsComposerOpen(false);
      if (onToast) onToast('Notice published to official board.', 'success');
      if (draftAudience === audience) {
        fetchNotices();
      }
    } catch (err) {
      console.error('Publish error:', err);
      if (onToast) onToast('Error publishing notice: ' + err.message, 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Delete this announcement permanently?')) return;
    try {
      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
      setAnnouncements((prev) => prev.filter((item) => item.id !== id));
      if (activeNotice?.id === id) setActiveNotice(null);
      if (onToast) onToast('Announcement removed.', 'info');
    } catch (err) {
      console.error('Delete error:', err);
      if (onToast) onToast('Could not delete announcement.', 'error');
    }
  };

  const spotlightNotice = filteredNotices.length > 0 ? filteredNotices[0] : null;
  const gridNotices = filteredNotices.length > 1 ? filteredNotices.slice(1) : [];

  return (
    <div className="flex h-full w-full min-w-0 relative overflow-hidden">
      {/* ==========================================
          CENTER STREAM (HEADER + FILTERS + CARDS)
      ========================================== */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Sticky Channel Top Bar */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-white/65 backdrop-blur-xl border-b border-white/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden w-9 h-9 rounded-xl bg-white/90 border-2 border-[#1e2246] flex items-center justify-center text-[#1e2246] shrink-0 cursor-pointer"
              aria-label="Open channels"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h12M4 18h16" />
              </svg>
            </button>

            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ffd66b] to-[#ffc749] border-2 border-[#1e2246] shadow-[0_2px_0_#1e2246] flex items-center justify-center text-[#1e2246] shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
              </svg>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#1e2246] truncate">
                  {channelTitle}
                </h2>
                <span className="hidden sm:inline-block text-[9.5px] font-extrabold uppercase tracking-widest bg-[#e8eaf7] text-[#454d82] px-2 py-0.5 rounded-full">
                  {announcements.length}
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#4c5384] truncate">{channelDesc}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Compact Search */}
            <div className="relative flex-1 sm:w-52">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notices..."
                className="w-full bg-white/85 border border-white focus:border-[#454d82] rounded-full pl-8 pr-3 py-1.5 text-xs font-semibold text-[#1e2246] placeholder-[#626a9f]/65 outline-none shadow-sm"
              />
              <svg
                className="w-3.5 h-3.5 text-[#626a9f] absolute left-2.5 top-1/2 -translate-y-1/2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setActiveNotice(null);
                  setIsComposerOpen(true);
                }}
                className="ola-ch-btn-yellow px-4 py-1.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider shrink-0 cursor-pointer"
              >
                + New Notice
              </button>
            )}

            {onCloseModal && (
              <button
                type="button"
                onClick={onCloseModal}
                aria-label="Close Comms Hub"
                className="lg:hidden w-9 h-9 rounded-full bg-white border-2 border-[#1e2246] text-[#1e2246] font-extrabold flex items-center justify-center shrink-0 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Horizontal Category Filter Strip */}
        <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-white/40 border-b border-white/60 flex items-center gap-1.5 overflow-x-auto ola-ch-no-scroll">
          <button
            type="button"
            onClick={() => setActiveCategory('ALL')}
            className={`px-3.5 py-1.5 rounded-full text-[10.5px] font-extrabold whitespace-nowrap cursor-pointer transition-all border ${
              activeCategory === 'ALL'
                ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246] shadow-sm'
                : 'bg-white/75 text-[#454d82] border-white hover:bg-white'
            }`}
          >
            All ({announcements.length})
          </button>
          {NOTICE_CATEGORIES.map((cat) => {
            const count = announcements.filter((a) => a.category === cat).length;
            const active = activeCategory === cat;
            return (
              <button
                type="button"
                key={cat}
                onClick={() => setActiveCategory(active ? 'ALL' : cat)}
                className={`px-3.5 py-1.5 rounded-full text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-all border inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246] shadow-sm'
                    : 'bg-white/75 text-[#454d82] border-white hover:bg-white'
                }`}
              >
                <span>{cat}</span>
                {count > 0 && !active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ffc749] ring-1 ring-[#1e2246]/30" />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Editorial Feed */}
        <div className="flex-1 overflow-y-auto ola-ch-scroll p-4 sm:p-6 space-y-5">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 py-16">
              <div className="w-9 h-9 border-4 border-[#626a9f] border-t-[#ffc749] rounded-full animate-spin" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#454d82]">
                Loading broadcasts...
              </span>
            </div>
          ) : filteredNotices.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="w-16 h-16 rounded-2xl bg-white/80 border-2 border-white shadow-sm flex items-center justify-center text-[#626a9f] mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                </svg>
              </div>
              <h3 className="text-base font-extrabold text-[#1e2246] mb-1">No notices in this channel yet</h3>
              <p className="text-xs font-medium text-[#4c5384] max-w-xs">
                {searchQuery || activeCategory !== 'ALL'
                  ? 'Try clearing your search or category filter.'
                  : isAdmin
                  ? 'Click "+ New Notice" above to publish the first broadcast here.'
                  : 'Official updates for this channel will appear here as soon as they are posted.'}
              </p>
            </div>
          ) : (
            <>
              {/* SPOTLIGHT LATEST NOTICE CARD */}
              {spotlightNotice && (() => {
                const headline = getDisplayHeadline(spotlightNotice);
                const body = getDisplayBody(spotlightNotice, headline);
                const catStyle = CATEGORY_STYLES[spotlightNotice.category] || CATEGORY_STYLES['General Information'];
                const isSelected = activeNotice?.id === spotlightNotice.id;

                return (
                  <article
                    onClick={() => {
                      setIsComposerOpen(false);
                      setActiveNotice(spotlightNotice);
                    }}
                    className={`ola-ch-glass-gold rounded-[2rem] p-5 sm:p-6 cursor-pointer transition-all hover:-translate-y-0.5 relative group ${
                      isSelected ? 'ring-2 ring-[#1e2246]' : ''
                    }`}
                  >
                    <div className="flex flex-col md:flex-row gap-5 items-stretch">
                      {spotlightNotice.image_url && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxImage({ url: spotlightNotice.image_url, title: headline });
                          }}
                          className="w-full md:w-64 h-48 md:h-auto min-h-[175px] rounded-[1.4rem] overflow-hidden border-2 border-white shadow-md shrink-0 relative group/img cursor-zoom-in"
                        >
                          <img
                            src={spotlightNotice.image_url}
                            alt={headline}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                          />
                          <span className="absolute bottom-2.5 right-2.5 bg-[#1e2246]/80 text-[#ffc749] text-[9px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md">
                            Expand ⤢
                          </span>
                        </div>
                      )}

                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[9.5px] font-extrabold uppercase tracking-widest bg-[#1e2246] text-[#ffc749] px-2.5 py-1 rounded-full">
                                Latest Broadcast
                              </span>
                              <span className={`text-[9.5px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border ${catStyle}`}>
                                {spotlightNotice.category || 'Update'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-[#454d82]">
                                {formatNoticeDate(spotlightNotice.created_at)}
                              </span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => handleDelete(spotlightNotice.id, e)}
                                  className="w-7 h-7 rounded-full bg-white/80 hover:bg-[#ee665b] text-[#c93f34] hover:text-white border border-[#ee665b]/30 flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
                                  title="Delete notice"
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          </div>

                          <h3 className="text-xl sm:text-2xl font-extrabold text-[#1e2246] tracking-tight leading-snug mb-2">
                            {headline}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#323863] font-medium leading-relaxed whitespace-pre-wrap line-clamp-4">
                            {body}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#1e2246]/10">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#454d82]">
                            {AUDIENCE_LABELS[spotlightNotice.audience] || channelTitle}
                          </span>
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1e2246] group-hover:translate-x-1 transition-transform">
                            Read Full Notice →
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })()}

              {/* 2-COLUMN EDITORIAL GLASS GRID FOR REMAINING NOTICES */}
              {gridNotices.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {gridNotices.map((ann) => {
                    const headline = getDisplayHeadline(ann);
                    const body = getDisplayBody(ann, headline);
                    const catStyle = CATEGORY_STYLES[ann.category] || CATEGORY_STYLES['General Information'];
                    const isSelected = activeNotice?.id === ann.id;

                    return (
                      <article
                        key={ann.id}
                        onClick={() => {
                          setIsComposerOpen(false);
                          setActiveNotice(ann);
                        }}
                        className={`ola-ch-glass-card rounded-[1.75rem] p-4 sm:p-5 flex flex-col justify-between gap-3.5 cursor-pointer transition-all hover:-translate-y-0.5 group ${
                          isSelected ? 'ring-2 ring-[#1e2246]' : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className={`text-[9.5px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border truncate ${catStyle}`}>
                              {ann.category || 'Update'}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10.5px] font-semibold text-[#626a9f]">
                                {formatNoticeDate(ann.created_at)}
                              </span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => handleDelete(ann.id, e)}
                                  className="w-6 h-6 rounded-full bg-[#ee665b]/12 hover:bg-[#ee665b] text-[#c93f34] hover:text-white flex items-center justify-center text-[10px] font-bold transition-colors cursor-pointer"
                                  title="Delete notice"
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-3.5 items-start">
                            {ann.image_url && (
                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLightboxImage({ url: ann.image_url, title: headline });
                                }}
                                className="w-20 h-20 rounded-xl overflow-hidden border border-white shadow-sm shrink-0 cursor-zoom-in"
                              >
                                <img src={ann.image_url} alt={headline} className="w-full h-full object-cover" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <h4 className="text-sm sm:text-base font-extrabold text-[#1e2246] leading-snug mb-1 line-clamp-2">
                                {headline}
                              </h4>
                              <p className="text-xs text-[#4c5384] font-medium leading-relaxed whitespace-pre-wrap line-clamp-3">
                                {body}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#626a9f]/12 text-[10.5px] font-extrabold uppercase tracking-wider text-[#454d82]">
                          <span>Open Details</span>
                          <span className="group-hover:translate-x-1 transition-transform">→</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ==========================================
          RIGHT SLIDE-OVER INSPECTOR: FULL NOTICE READER
      ========================================== */}
      {activeNotice && !isComposerOpen && (() => {
        const headline = getDisplayHeadline(activeNotice);
        const body = getDisplayBody(activeNotice, headline);
        const catStyle = CATEGORY_STYLES[activeNotice.category] || CATEGORY_STYLES['General Information'];

        return (
          <aside className="absolute inset-0 xl:static xl:w-[400px] z-30 bg-white/90 xl:bg-white/75 backdrop-blur-2xl border-l border-white/85 flex flex-col shrink-0 ola-ch-slide-in">
            <div className="px-5 py-4 border-b border-[#626a9f]/15 flex items-center justify-between gap-2 shrink-0">
              <span className={`text-[9.5px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border ${catStyle}`}>
                {activeNotice.category || 'Broadcast'}
              </span>
              <button
                type="button"
                onClick={() => setActiveNotice(null)}
                className="w-8 h-8 rounded-full bg-white hover:bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] font-bold flex items-center justify-center cursor-pointer"
                aria-label="Close reader"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto ola-ch-scroll p-5 sm:p-6 space-y-4">
              {activeNotice.image_url && (
                <div
                  onClick={() => setLightboxImage({ url: activeNotice.image_url, title: headline })}
                  className="w-full h-52 rounded-2xl overflow-hidden border-2 border-white shadow-md cursor-zoom-in relative"
                >
                  <img src={activeNotice.image_url} alt={headline} className="w-full h-full object-cover" />
                </div>
              )}
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-widest text-[#626a9f] block mb-1">
                  {formatNoticeDate(activeNotice.created_at)} • {AUDIENCE_LABELS[activeNotice.audience] || channelTitle}
                </span>
                <h3 className="text-xl font-extrabold text-[#1e2246] leading-snug">{headline}</h3>
              </div>
              <div className="text-sm text-[#2c325e] font-medium leading-relaxed whitespace-pre-wrap bg-white/70 border border-white rounded-2xl p-4">
                {body}
              </div>
            </div>

            {isAdmin && (
              <div className="p-4 border-t border-[#626a9f]/15 bg-white/60 shrink-0">
                <button
                  type="button"
                  onClick={(e) => handleDelete(activeNotice.id, e)}
                  className="w-full py-2.5 rounded-full bg-[#fff2f1] hover:bg-[#ee665b] text-[#c93f34] hover:text-white border-2 border-[#ee665b]/45 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Delete Announcement
                </button>
              </div>
            )}
          </aside>
        );
      })()}

      {/* ==========================================
          RIGHT SLIDE-OVER INSPECTOR: ADMIN COMPOSER
      ========================================== */}
      {isAdmin && isComposerOpen && (
        <aside className="absolute inset-0 xl:static xl:w-[420px] z-30 bg-white/92 xl:bg-white/80 backdrop-blur-2xl border-l border-white/85 flex flex-col shrink-0 ola-ch-slide-in">
          <div className="px-5 py-4 border-b border-[#626a9f]/15 flex items-center justify-between gap-2 shrink-0">
            <div>
              <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-[#454d82] block">
                Official Broadcast
              </span>
              <h3 className="text-base font-extrabold text-[#1e2246]">Publish New Notice</h3>
            </div>
            <button
              type="button"
              onClick={() => setIsComposerOpen(false)}
              className="w-8 h-8 rounded-full bg-white hover:bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] font-bold flex items-center justify-center cursor-pointer"
              aria-label="Close composer"
            >
              ✕
            </button>
          </div>

          <form onSubmit={handlePublish} className="flex-1 overflow-y-auto ola-ch-scroll p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                  Target Channel
                </label>
                <select
                  value={draftAudience}
                  onChange={(e) => setDraftAudience(e.target.value)}
                  className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3 py-2 text-xs font-bold text-[#1e2246] outline-none cursor-pointer"
                >
                  {Object.entries(AUDIENCE_LABELS).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                  Category Tag
                </label>
                <select
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value)}
                  className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3 py-2 text-xs font-bold text-[#1e2246] outline-none cursor-pointer"
                >
                  {NOTICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                Headline
              </label>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="e.g. Welcome to the New Cohort!"
                required
                className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#1e2246] outline-none placeholder-[#626a9f]/50"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                Cover Image URL (Optional)
              </label>
              <input
                type="url"
                value={draftImageUrl}
                onChange={(e) => setDraftImageUrl(e.target.value)}
                placeholder="https://...r2.dev/cover.webp"
                className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#1e2246] outline-none placeholder-[#626a9f]/50"
              />
              {draftImageUrl.trim() && (
                <div className="mt-2 h-28 rounded-xl overflow-hidden border border-[#dfe2f2] bg-[#f4f6fc]">
                  <img
                    src={draftImageUrl.trim()}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                Message
              </label>
              <textarea
                rows={6}
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                placeholder="Write your official announcement here..."
                required
                className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl p-3.5 text-sm font-medium text-[#1e2246] outline-none resize-none placeholder-[#626a9f]/50"
              />
            </div>

            {/* Live Card Mini-Preview */}
            {(draftTitle || draftContent) && (
              <div className="rounded-2xl bg-gradient-to-br from-[#fff9e8]/90 to-[#ffe69e]/75 border border-white p-3.5 shadow-sm">
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#454d82] block mb-1">
                  Live Preview • {draftCategory}
                </span>
                <p className="text-sm font-extrabold text-[#1e2246] truncate">
                  {draftTitle || 'Untitled Notice'}
                </p>
                <p className="text-xs text-[#3b4170] font-medium line-clamp-2 mt-0.5">
                  {draftContent}
                </p>
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="flex-1 py-3 rounded-full bg-white border-2 border-[#1e2246] text-[#1e2246] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPublishing}
                className="ola-ch-btn-yellow flex-[1.4] py-3 rounded-full text-xs font-extrabold uppercase tracking-widest cursor-pointer disabled:opacity-50"
              >
                {isPublishing ? 'Publishing...' : 'Publish Notice →'}
              </button>
            </div>
          </form>
        </aside>
      )}

      {/* ==========================================
          IMAGE LIGHTBOX ZOOM OVERLAY
      ========================================== */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[1200] bg-[#1e2246]/75 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white/90 backdrop-blur-2xl border-2 border-white rounded-[2rem] p-3 sm:p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-3.5 -right-3.5 w-10 h-10 rounded-full bg-[#ffc749] border-2 border-[#1e2246] shadow-[0_3px_0_#1e2246] text-[#1e2246] font-extrabold flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.title}
              className="w-full max-h-[78vh] object-contain rounded-[1.4rem]"
            />
            {lightboxImage.title && (
              <p className="text-center text-xs sm:text-sm font-extrabold text-[#1e2246] mt-3 pb-1">
                {lightboxImage.title}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}