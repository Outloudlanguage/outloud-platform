import React, { useState, useMemo, useEffect } from 'react';
import { OutLoudIcon } from '../OutLoudBrand';
import NoticeBoardPane from './NoticeBoardPane';
import LiveChatPane from './LiveChatPane';
import ForumPane from './ForumPane';

const ALL_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const CommsHubStyles = () => (
  <style>{`
    .ola-ch-ambient {
      background: linear-gradient(125deg, #fdebc0 0%, #f6eff5 44%, #e5e8fa 76%, #d9dff8 100%);
    }
    .ola-ch-shell {
      background: linear-gradient(155deg, rgba(255, 255, 255, 0.78) 0%, rgba(242, 244, 253, 0.66) 100%);
      backdrop-filter: blur(26px) saturate(180%);
      -webkit-backdrop-filter: blur(26px) saturate(180%);
      border: 2px solid rgba(255, 255, 255, 0.92);
      box-shadow: 0 26px 60px -20px rgba(45, 51, 96, 0.26), inset 0 2px 2px rgba(255, 255, 255, 0.95);
    }
    .ola-ch-rail {
      background: linear-gradient(175deg, rgba(255, 255, 255, 0.72) 0%, rgba(238, 241, 253, 0.58) 100%);
      backdrop-filter: blur(22px) saturate(175%);
      -webkit-backdrop-filter: blur(22px) saturate(175%);
    }
    .ola-ch-glass-card {
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.88) 0%, rgba(244, 246, 254, 0.74) 100%);
      backdrop-filter: blur(18px) saturate(170%);
      -webkit-backdrop-filter: blur(18px) saturate(170%);
      border: 2px solid rgba(255, 255, 255, 0.95);
      box-shadow: 0 14px 30px -16px rgba(55, 63, 118, 0.22), inset 0 2px 2px #ffffff;
    }
    .ola-ch-glass-gold {
      background: linear-gradient(155deg, rgba(255, 250, 232, 0.92) 0%, rgba(255, 232, 162, 0.78) 100%);
      backdrop-filter: blur(20px) saturate(175%);
      -webkit-backdrop-filter: blur(20px) saturate(175%);
      border: 2px solid rgba(255, 255, 255, 0.96);
      box-shadow: 0 18px 38px -16px rgba(196, 138, 12, 0.28), inset 0 2px 2px #ffffff;
    }
    .ola-ch-btn-yellow {
      background: linear-gradient(180deg, #ffd66b 0%, #ffc749 100%);
      color: #1e2246;
      border: 2px solid #1e2246;
      box-shadow: 0 3px 0 #1e2246, 0 8px 18px -6px rgba(255, 199, 73, 0.55);
      transition: transform 0.14s ease, box-shadow 0.14s ease, filter 0.14s ease;
    }
    .ola-ch-btn-yellow:hover {
      filter: brightness(1.04);
      transform: translateY(-1px);
      box-shadow: 0 4px 0 #1e2246, 0 12px 22px -6px rgba(255, 199, 73, 0.7);
    }
    .ola-ch-btn-yellow:active {
      transform: translateY(2px);
      box-shadow: 0 1px 0 #1e2246;
    }
    .ola-ch-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
    .ola-ch-scroll::-webkit-scrollbar-track { background: transparent; }
    .ola-ch-scroll::-webkit-scrollbar-thumb { background: rgba(98, 106, 159, 0.26); border-radius: 99px; }
    .ola-ch-scroll::-webkit-scrollbar-thumb:hover { background: #626a9f; }
    .ola-ch-no-scroll { -ms-overflow-style: none; scrollbar-width: none; }
    .ola-ch-no-scroll::-webkit-scrollbar { display: none; }

    @keyframes olaChSlideIn {
      from { opacity: 0; transform: translateX(18px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes olaChDrawerIn {
      from { opacity: 0; transform: translateX(-18px); }
      to { opacity: 1; transform: translateX(0); }
    }
    .ola-ch-slide-in { animation: olaChSlideIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    .ola-ch-drawer-in { animation: olaChDrawerIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
  `}</style>
);

export default function CommsHub({
  currentUser,
  userRole = 'student', // 'admin' | 'teacher' | 'student'
  embedded = false, // true inside AdminHub tab, false for floating modal in Student/Teacher hubs
  initialSection = 'notices', // 'notices' | 'chat' | 'forum'
  onClose,
  onToast,
}) {
  const role = String(userRole || 'student').toLowerCase();
  const userLevelCode = useMemo(() => {
    const raw = currentUser?.level || 'A1';
    return String(raw).split(':')[0].trim().toUpperCase();
  }, [currentUser?.level]);

  // Build role-scoped Notice Board channels
  const noticeChannels = useMemo(() => {
    if (role === 'admin') {
      return [
        { id: 'notice_general', label: 'General', audience: 'EVERYONE_WITH_STAFF', desc: 'Academy-wide broadcasts for students & staff.' },
        { id: 'notice_staff', label: 'Staff Internal', audience: 'STAFF_ONLY', desc: 'Private guidelines & memos for teachers and admins.' },
        ...ALL_LEVELS.map((lvl) => ({
          id: `notice_${lvl}`,
          label: `Level ${lvl}`,
          audience: `LEVEL_${lvl}`,
          desc: `Targeted announcements for ${lvl} students.`,
        })),
      ];
    }
    if (role === 'teacher') {
      return [
        { id: 'notice_general', label: 'General', audience: 'EVERYONE_WITH_STAFF', desc: 'Official academy announcements.' },
        { id: 'notice_staff', label: 'Staff Internal', audience: 'STAFF_ONLY', desc: 'Internal updates and rules for OutLoud instructors.' },
      ];
    }
    return [
      { id: 'notice_general', label: 'General', audience: 'EVERYONE_WITH_STAFF', desc: 'Official news, events, and promos from OutLoud.' },
      { id: `notice_${userLevelCode}`, label: `Level ${userLevelCode}`, audience: `LEVEL_${userLevelCode}`, desc: `Updates tailored for your ${userLevelCode} cohort.` },
    ];
  }, [role, userLevelCode]);

  // Build role-scoped Live Chat rooms (wired to real SeminarRoom tables in Stage 2)
  const chatChannels = useMemo(() => {
    if (role === 'admin' || role === 'teacher') {
      return [
        { id: 'chat_student_lounge', label: 'Student Lounge', scope: 'students', desc: 'Live English practice lounge with students.' },
        { id: 'chat_staff_lounge', label: 'Staff Lounge', scope: 'staff', desc: 'Real-time coordination room for teachers & admins.' },
      ];
    }
    return [
      { id: 'chat_student_lounge', label: 'Seminar Lounge', scope: 'student', desc: 'Practice English live with classmates and instructors.' },
    ];
  }, [role]);

  const [activeSection, setActiveSection] = useState(initialSection);
  const [activeNoticeId, setActiveNoticeId] = useState(() => noticeChannels[0]?.id || 'notice_general');
  const [activeChatId, setActiveChatId] = useState(() => chatChannels[0]?.id || 'chat_student_lounge');
  const [isMobileRailOpen, setIsMobileRailOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState({ notices: false, chat: false, forum: false });
  const [internalToast, setInternalToast] = useState(null);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  const triggerToast = (message, tone = 'success') => {
    if (onToast) {
      onToast(message, tone);
      return;
    }
    setInternalToast({ message, tone });
    setTimeout(() => {
      setInternalToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
  };

  const toggleGroup = (key) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeNoticeChannel =
    noticeChannels.find((c) => c.id === activeNoticeId) || noticeChannels[0];
  const activeChatChannel =
    chatChannels.find((c) => c.id === activeChatId) || chatChannels[0];

  const selectChannel = (section, channelId) => {
    setActiveSection(section);
    if (section === 'notices' && channelId) setActiveNoticeId(channelId);
    if (section === 'chat' && channelId) setActiveChatId(channelId);
    setIsMobileRailOpen(false);
  };

  const roleBadge =
    role === 'admin'
      ? { label: 'ADMIN', cls: 'bg-[#ffc749] text-[#1e2246] border-[#1e2246]' }
      : role === 'teacher'
      ? { label: 'TEACHER', cls: 'bg-[#16a37f] text-white border-[#1e2246]' }
      : { label: userLevelCode, cls: 'bg-[#626a9f] text-white border-[#1e2246]' };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Sidebar Brand Header */}
      <div className="px-4 py-4 border-b border-white/75 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <OutLoudIcon className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-[#1e2246] tracking-tight leading-none truncate">
              OutLoud Comms
            </h1>
            <span className="text-[9.5px] font-bold uppercase tracking-widest text-[#626a9f] block mt-0.5">
              Community Hub
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsMobileRailOpen(false)}
          className="lg:hidden w-8 h-8 rounded-full bg-white border-2 border-[#1e2246] text-[#1e2246] font-bold flex items-center justify-center cursor-pointer"
          aria-label="Close channel menu"
        >
          ✕
        </button>
      </div>

      {/* Quick 3-Pillar Segment Switcher (Instant jump on narrow screens) */}
      <div className="px-3 pt-3 pb-1 shrink-0">
        <div className="grid grid-cols-3 gap-1 bg-white/75 border border-white rounded-2xl p-1 shadow-inner">
          {[
            { id: 'notices', label: 'Notices' },
            { id: 'chat', label: 'Chat' },
            { id: 'forum', label: 'Forum' },
          ].map((pill) => (
            <button
              type="button"
              key={pill.id}
              onClick={() => selectChannel(pill.id)}
              className={`py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition-all ${
                activeSection === pill.id
                  ? 'bg-[#1e2246] text-[#ffc749] shadow-sm'
                  : 'text-[#454d82] hover:text-[#1e2246]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Channel Groups */}
      <div className="flex-1 overflow-y-auto ola-ch-scroll px-3 py-3 space-y-4">
        {/* GROUP 1: NOTICE BOARD */}
        <div>
          <button
            type="button"
            onClick={() => toggleGroup('notices')}
            className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#626a9f] hover:text-[#1e2246] cursor-pointer"
          >
            <span>Notice Board</span>
            <span>{collapsedGroups.notices ? '+' : '−'}</span>
          </button>

          {!collapsedGroups.notices && (
            <div className="mt-1 space-y-1">
              {noticeChannels.map((ch) => {
                const isActive = activeSection === 'notices' && activeNoticeId === ch.id;
                return (
                  <button
                    type="button"
                    key={ch.id}
                    onClick={() => selectChannel('notices', ch.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#1e2246] text-[#ffc749] shadow-[0_6px_16px_-8px_rgba(30,34,70,0.65)]'
                        : 'text-[#3b4170] hover:bg-white/80 hover:text-[#1e2246]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className={`text-xs ${isActive ? 'text-[#ffc749]' : 'text-[#626a9f]'}`}>✦</span>
                      <span className="truncate">{ch.label}</span>
                    </span>
                    {ch.audience === 'STAFF_ONLY' && (
                      <span
                        className={`text-[8.5px] font-extrabold uppercase px-1.5 py-0.5 rounded-full ${
                          isActive ? 'bg-white/15 text-[#ffc749]' : 'bg-[#e8eaf7] text-[#454d82]'
                        }`}
                      >
                        Staff
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* GROUP 2: LIVE CHAT */}
        <div>
          <button
            type="button"
            onClick={() => toggleGroup('chat')}
            className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#626a9f] hover:text-[#1e2246] cursor-pointer"
          >
            <span>Live Chat</span>
            <span>{collapsedGroups.chat ? '+' : '−'}</span>
          </button>

          {!collapsedGroups.chat && (
            <div className="mt-1 space-y-1">
              {chatChannels.map((room) => {
                const isActive = activeSection === 'chat' && activeChatId === room.id;
                return (
                  <button
                    type="button"
                    key={room.id}
                    onClick={() => selectChannel('chat', room.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#1e2246] text-[#ffc749] shadow-[0_6px_16px_-8px_rgba(30,34,70,0.65)]'
                        : 'text-[#3b4170] hover:bg-white/80 hover:text-[#1e2246]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="w-2 h-2 rounded-full bg-[#16a37f] shrink-0" />
                      <span className="truncate">{room.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* GROUP 3: FORUMS */}
        <div>
          <button
            type="button"
            onClick={() => toggleGroup('forum')}
            className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#626a9f] hover:text-[#1e2246] cursor-pointer"
          >
            <span>Q&amp;A &amp; Debates</span>
            <span>{collapsedGroups.forum ? '+' : '−'}</span>
          </button>

          {!collapsedGroups.forum && (
            <div className="mt-1 space-y-1">
              <button
                type="button"
                onClick={() => selectChannel('forum')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                  activeSection === 'forum'
                    ? 'bg-[#1e2246] text-[#ffc749] shadow-[0_6px_16px_-8px_rgba(30,34,70,0.65)]'
                    : 'text-[#3b4170] hover:bg-white/80 hover:text-[#1e2246]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className={`font-extrabold ${activeSection === 'forum' ? 'text-[#ffc749]' : 'text-[#626a9f]'}`}>
                    #
                  </span>
                  <span className="truncate">All Forum Channels</span>
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom User Identity Footer + Back to Hub Button (Modal mode) */}
      <div className="p-3 border-t border-white/75 bg-white/45 shrink-0 space-y-2">
        <div className="flex items-center gap-2.5 px-1.5">
          <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-[#1e2246] bg-[#e8eaf7] flex items-center justify-center shrink-0">
            {currentUser?.avatar_url ? (
              <img src={currentUser.avatar_url} alt="User" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-extrabold text-[#454d82]">
                {(currentUser?.first_name || currentUser?.full_name || 'U')[0]}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-[#1e2246] truncate">
              {currentUser?.full_name ||
                `${currentUser?.first_name || ''} ${currentUser?.last_name || ''}`.trim() ||
                'OutLoud Member'}
            </p>
            <span
              className={`inline-block text-[8.5px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border mt-0.5 ${roleBadge.cls}`}
            >
              {roleBadge.label}
            </span>
          </div>
        </div>

        {!embedded && typeof onClose === 'function' && (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-full bg-white hover:bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] text-[10.5px] font-extrabold uppercase tracking-widest transition-colors cursor-pointer"
          >
            ← Back to Hub
          </button>
        )}
      </div>
    </div>
  );

  const ShellBody = (
    <div
      className={`ola-ch-shell w-full flex overflow-hidden font-montserrat text-[#1e2246] relative ${
        embedded
          ? 'h-[calc(100dvh-160px)] lg:h-[calc(100dvh-106px)] rounded-[2rem] lg:rounded-[2.25rem]'
          : 'h-full md:h-[calc(100dvh-32px)] lg:h-[calc(100dvh-48px)] max-w-[1440px] mx-auto rounded-none md:rounded-[2.25rem]'
      }`}
    >
      {/* DESKTOP LEFT GLASS CHANNEL RAIL */}
      <aside className="ola-ch-rail hidden lg:flex flex-col w-64 shrink-0 border-r border-white/80">
        {SidebarContent}
      </aside>

      {/* MOBILE SLIDE-OVER GLASS DRAWER */}
      {isMobileRailOpen && (
        <div
          onClick={() => setIsMobileRailOpen(false)}
          className="lg:hidden fixed inset-0 z-[950] bg-[#1e2246]/45 backdrop-blur-md flex"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="ola-ch-rail ola-ch-drawer-in w-72 max-w-[84vw] h-full border-r-2 border-white shadow-2xl"
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* MAIN ACTIVE WORKSPACE STREAM */}
      <section className="flex-1 flex flex-col min-w-0 h-full relative overflow-hidden">
        {activeSection === 'notices' && activeNoticeChannel && (
          <NoticeBoardPane
            audience={activeNoticeChannel.audience}
            channelTitle={activeNoticeChannel.label}
            channelDesc={activeNoticeChannel.desc}
            userRole={role}
            onOpenMobileMenu={() => setIsMobileRailOpen(true)}
            onCloseModal={!embedded ? onClose : null}
            onToast={triggerToast}
          />
        )}

        {activeSection === 'chat' && activeChatChannel && (
          <LiveChatPane
            currentUser={currentUser}
            userRole={role}
            scope={activeChatChannel.scope}
            channelTitle={activeChatChannel.label}
            channelDesc={activeChatChannel.desc}
            onOpenMobileMenu={() => setIsMobileRailOpen(true)}
            onCloseModal={!embedded ? onClose : null}
            onToast={triggerToast}
          />
        )}

        {activeSection === 'forum' && (
          <ForumPane
            currentUser={currentUser}
            userRole={role}
            onOpenMobileMenu={() => setIsMobileRailOpen(true)}
            onCloseModal={!embedded ? onClose : null}
            onToast={triggerToast}
          />
        )}

        {/* Internal Toast (for Student/Teacher modal mode) */}
        {internalToast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[1100] px-5 py-2.5 rounded-full bg-[#1e2246] text-white border-2 border-[#ffc749] shadow-2xl flex items-center gap-2 text-xs font-bold">
            <span
              className={`w-2 h-2 rounded-full ${
                internalToast.tone === 'error'
                  ? 'bg-[#ee665b]'
                  : internalToast.tone === 'info'
                  ? 'bg-[#ffc749]'
                  : 'bg-[#16a37f]'
              }`}
            />
            <span>{internalToast.message}</span>
          </div>
        )}
      </section>
    </div>
  );

  // Embedded inside AdminHub (sits cleanly below sticky navbar — zero obstruction)
  if (embedded) {
    return (
      <div className="w-full max-w-[1440px] mx-auto relative">
        <CommsHubStyles />
        {ShellBody}
      </div>
    );
  }

  // Fullscreen Floating Translucent Modal for StudentHub & TeacherHub (above all sticky headers)
  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
      className="fixed inset-0 z-[900] ola-ch-ambient flex items-center justify-center p-0 md:p-4 lg:p-6 overflow-hidden"
    >
      <CommsHubStyles />
      <div
        className="absolute inset-0 pointer-events-none opacity-65"
        style={{
          backgroundImage: 'radial-gradient(rgba(82, 91, 146, 0.22) 1.5px, transparent 1.5px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        {ShellBody}
      </div>
    </div>
  );
}