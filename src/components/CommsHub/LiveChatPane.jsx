import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '../../SupabaseClient';
import { validateContent } from '../../utils/ContentFilter';
import { OutLoudIcon } from '../OutLoudBrand';
import { EMOJI_CATEGORIES } from './commsEmojis';

const formatDayLabel = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today - msgDay) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const renderMessageBody = (content, isMine) => {
  const lines = String(content || '').split('\n');
  const quoteLines = [];
  const bodyLines = [];
  let inQuote = true;

  lines.forEach((line) => {
    if (inQuote && line.startsWith('> ')) {
      quoteLines.push(line.slice(2));
    } else {
      if (inQuote && line.trim() === '' && quoteLines.length > 0) {
        inQuote = false;
        return;
      }
      inQuote = false;
      bodyLines.push(line);
    }
  });

  return (
    <div className="space-y-1.5">
      {quoteLines.length > 0 && (
        <div
          className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border-l-4 ${
            isMine
              ? 'bg-[#1e2246]/12 border-[#1e2246] text-[#1e2246]'
              : 'bg-[#fff3d1]/85 border-[#ffc749] text-[#454d82]'
          }`}
        >
          {quoteLines.join(' ')}
        </div>
      )}
      <p className="text-[13.5px] leading-relaxed break-words font-medium whitespace-pre-wrap">
        {bodyLines.join('\n')}
      </p>
    </div>
  );
};

export default function LiveChatPane({
  currentUser,
  userRole = 'student',
  scope = 'students', // 'students' | 'staff' | 'student'
  channelTitle = 'Live Chat',
  channelDesc = 'Real-time English seminar lounge.',
  onOpenMobileMenu,
  onCloseModal,
  onToast,
}) {
  const role = String(userRole || 'student').toLowerCase();
  const isModerator = role === 'admin' || role === 'teacher';
  const isAdmin = role === 'admin';
  const normalizedLevel = currentUser?.level
    ? String(currentUser.level).split(':')[0].trim().toUpperCase()
    : 'ALL';
  const displayName =
    currentUser?.full_name ||
    [currentUser?.first_name, currentUser?.last_name].filter(Boolean).join(' ') ||
    'Participant';

  const [roomsList, setRoomsList] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [activeMembers, setActiveMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [inputText, setInputText] = useState('');
  const [replyQuote, setReplyQuote] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [pinnedMessage, setPinnedMessage] = useState(null);

  // UI Popovers & Drawers
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedEmojiCategory, setSelectedEmojiCategory] = useState('Expressions');
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [isLaunchOpen, setIsLaunchOpen] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [newRoomLevel, setNewRoomLevel] = useState(scope === 'staff' ? 'STAFF' : 'ALL');
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const [unseenCount, setUnseenCount] = useState(0);

  const streamRef = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const isScrolledUpRef = useRef(false);

  const activeRoomId = activeRoom?.id || null;

  useEffect(() => {
    setNewRoomLevel(scope === 'staff' ? 'STAFF' : 'ALL');
    setActiveRoom(null);
    setPinnedMessage(null);
    setReplyQuote(null);
  }, [scope]);

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
    setIsScrolledUp(false);
    isScrolledUpRef.current = false;
    setUnseenCount(0);
  }, []);

  const handleStreamScroll = () => {
    const el = streamRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const away = distanceFromBottom > 140;
    setIsScrolledUp(away);
    isScrolledUpRef.current = away;
    if (!away) setUnseenCount(0);
  };

  // =========================================================================
  // 1. FETCH ACTIVE ROOMS & REALTIME ROOM LIFECYCLE
  // =========================================================================
  const fetchActiveRooms = useCallback(async () => {
    setIsLoading(true);
    try {
      let query = supabase.from('chat_rooms').select('*').eq('is_active', true);

      if (scope === 'staff') {
        query = query.eq('level_target', 'STAFF');
      } else if (role === 'student') {
        query = query.or(`level_target.eq.${normalizedLevel},level_target.eq.ALL`);
      } else {
        query = query.neq('level_target', 'STAFF');
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;

      setRoomsList(data || []);
      if (data && data.length > 0) {
        setActiveRoom((prev) => (prev ? data.find((r) => r.id === prev.id) || data[0] : data[0]));
      } else {
        setActiveRoom(null);
      }
    } catch (err) {
      console.error('LiveChat rooms fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [scope, role, normalizedLevel]);

  const fetchMessages = useCallback(async (roomId) => {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMessages(data);
      setTimeout(() => scrollToBottom('auto'), 40);
    }
  }, [scrollToBottom]);

  useEffect(() => {
    fetchActiveRooms();

    const chName = `comms_rooms_${scope}_${Math.random().toString(36).slice(2, 9)}`;
    const roomSub = supabase
      .channel(chName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_rooms' }, () => {
        fetchActiveRooms();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(roomSub);
    };
  }, [fetchActiveRooms, scope]);

  // =========================================================================
  // 2. REALTIME MESSAGES + PRESENCE ROSTER
  // =========================================================================
  useEffect(() => {
    if (!activeRoomId) {
      setMessages([]);
      setActiveMembers([]);
      return undefined;
    }

    fetchMessages(activeRoomId);

    const channel = supabase.channel(`room_${activeRoomId}`, {
      config: { presence: { key: currentUser?.id || 'anon' } },
    });

    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${activeRoomId}`,
        },
        (payload) => {
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
          if (isScrolledUpRef.current && payload.new.user_id !== currentUser?.id) {
            setUnseenCount((c) => c + 1);
          } else {
            setTimeout(() => scrollToBottom('smooth'), 40);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload) => {
          setMessages((prev) => prev.filter((msg) => msg.id !== payload.old.id));
        }
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const flat = Object.values(state).flat();
        // Deduplicate by user id
        const seen = new Set();
        const unique = flat.filter((m) => {
          const key = m.id || m.name;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setActiveMembers(unique);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            id: currentUser?.id,
            name: displayName,
            avatar: currentUser?.avatar_url,
            level: normalizedLevel,
            role,
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    activeRoomId,
    fetchMessages,
    scrollToBottom,
    currentUser?.id,
    currentUser?.avatar_url,
    displayName,
    normalizedLevel,
    role,
  ]);

  // =========================================================================
  // 3. ACTIONS (SEND, DELETE, CREATE ROOM, CLOSE ROOM)
  // =========================================================================
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    setChatError('');
    if (!inputText.trim() || !activeRoom || isSending) return;

    const rawText = inputText.trim();
    const { isValid, error: validationError } = validateContent(rawText, false);
    if (!isValid) {
      setChatError(validationError);
      return;
    }

    const finalContent = replyQuote
      ? `> ${replyQuote.author}: "${replyQuote.snippet}"\n\n${rawText}`
      : rawText;

    setIsSending(true);
    setInputText('');
    setReplyQuote(null);
    setShowEmojiPicker(false);
    if (inputRef.current) inputRef.current.style.height = 'auto';

    try {
      const { error } = await supabase.from('chat_messages').insert({
        room_id: activeRoom.id,
        user_id: currentUser.id,
        user_name: displayName,
        user_avatar: currentUser.avatar_url || '',
        user_level: normalizedLevel,
        user_role: role,
        content: finalContent,
      });

      if (error) throw error;
      scrollToBottom('smooth');
    } catch (err) {
      console.error('Error sending chat message:', err);
      setInputText(rawText);
      if (onToast) onToast('Failed to send message.', 'error');
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!isModerator) return;
    try {
      await supabase.from('chat_messages').delete().eq('id', messageId);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      if (onToast) onToast('Message removed.', 'info');
    } catch (err) {
      console.error('Delete message error:', err);
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!isModerator || !newRoomTitle.trim()) return;
    try {
      const targetLevel = scope === 'staff' ? 'STAFF' : newRoomLevel;
      const { data, error } = await supabase
        .from('chat_rooms')
        .insert({
          room_name: newRoomTitle.trim(),
          level_target: targetLevel,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;
      setNewRoomTitle('');
      setIsLaunchOpen(false);
      setActiveRoom(data);
      fetchActiveRooms();
      if (onToast) onToast(`Room "${data.room_name}" launched!`, 'success');
    } catch (err) {
      console.error('Create room error:', err);
      if (onToast) onToast('Could not launch room.', 'error');
    }
  };

  const handleCloseRoom = async (roomId) => {
    if (!isModerator) return;
    if (!window.confirm('Close and wipe this live seminar room for all participants?')) return;
    try {
      await supabase.from('chat_rooms').delete().eq('id', roomId);
      setActiveRoom(null);
      setPinnedMessage(null);
      fetchActiveRooms();
      if (onToast) onToast('Seminar room closed.', 'info');
    } catch (err) {
      console.error('Close room error:', err);
    }
  };

  const getRoleChip = (msgRole, msgLevel) => {
    const r = String(msgRole || '').toLowerCase();
    if (r === 'admin') {
      return (
        <span className="text-[8.5px] font-extrabold uppercase tracking-wider bg-[#fff2f1] text-[#c93f34] border border-[#ee665b]/45 px-2 py-0.5 rounded-full">
          Admin
        </span>
      );
    }
    if (r === 'teacher') {
      return (
        <span className="text-[8.5px] font-extrabold uppercase tracking-wider bg-[#e7faf3] text-[#128063] border border-[#16a37f]/45 px-2 py-0.5 rounded-full">
          Teacher
        </span>
      );
    }
    return (
      <span className="text-[8.5px] font-extrabold uppercase tracking-wider bg-[#e8eaf7] text-[#454d82] border border-[#626a9f]/25 px-2 py-0.5 rounded-full">
        {msgLevel || 'A1'}
      </span>
    );
  };

  // Precompute grouping + date dividers
  const groupedMessages = useMemo(() => {
    return messages.map((msg, idx) => {
      const prev = idx > 0 ? messages[idx - 1] : null;
      const curDay = formatDayLabel(msg.created_at);
      const prevDay = prev ? formatDayLabel(prev.created_at) : null;
      const showDateDivider = curDay !== prevDay;

      const sameSender = prev && prev.user_id === msg.user_id;
      const withinFiveMins =
        prev &&
        Math.abs(new Date(msg.created_at).getTime() - new Date(prev.created_at).getTime()) < 300000;
      const isGrouped = Boolean(!showDateDivider && sameSender && withinFiveMins);

      return { msg, curDay, showDateDivider, isGrouped };
    });
  }, [messages]);

  return (
    <div className="flex h-full w-full min-w-0 relative overflow-hidden">
      {/* ==========================================
          CENTER LIVE STREAM COLUMN
      ========================================== */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* Sticky Channel Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-white/65 backdrop-blur-xl border-b border-white/80 flex items-center justify-between gap-2.5 z-20">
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

            <div className="w-9 h-9 rounded-xl bg-[#e7faf3] border-2 border-[#1e2246] shadow-[0_2px_0_#1e2246] flex items-center justify-center text-[#128063] shrink-0">
              <span className={`w-2.5 h-2.5 rounded-full ${activeRoom ? 'bg-[#16a37f] animate-pulse' : 'bg-[#626a9f]/50'}`} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#1e2246] truncate">
                  {activeRoom ? activeRoom.room_name : channelTitle}
                </h2>
                {activeRoom && (
                  <span className="hidden sm:inline-block text-[9px] font-extrabold uppercase tracking-widest bg-[#fff3d1] text-[#1e2246] border border-[#ffc749] px-2 py-0.5 rounded-full shrink-0">
                    {activeRoom.level_target}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-medium text-[#4c5384] truncate">
                {activeRoom ? `${activeMembers.length} online in this room` : channelDesc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeRoom && (
              <button
                type="button"
                onClick={() => setIsRosterOpen((v) => !v)}
                className={`px-3 py-1.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider border-2 transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  isRosterOpen
                    ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246]'
                    : 'bg-white/85 text-[#1e2246] border-white hover:border-[#1e2246]'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#16a37f]" />
                <span>{activeMembers.length}</span>
                <span className="hidden sm:inline">Roster</span>
              </button>
            )}

            {isModerator && (
              <button
                type="button"
                onClick={() => {
                  setIsRosterOpen(false);
                  setIsLaunchOpen((v) => !v);
                }}
                className="ola-ch-btn-yellow px-3.5 py-1.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider cursor-pointer"
              >
                + Room
              </button>
            )}

            {onCloseModal && (
              <button
                type="button"
                onClick={onCloseModal}
                aria-label="Close Comms Hub"
                className="lg:hidden w-9 h-9 rounded-full bg-white border-2 border-[#1e2246] text-[#1e2246] font-extrabold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Multi-Room Quick Switcher Pill Bar (Only when 2+ rooms exist in this scope) */}
        {roomsList.length > 1 && (
          <div className="shrink-0 px-4 sm:px-6 py-2 bg-white/40 border-b border-white/60 flex items-center gap-1.5 overflow-x-auto ola-ch-no-scroll z-20">
            {roomsList.map((r) => {
              const selected = activeRoom?.id === r.id;
              return (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => {
                    setActiveRoom(r);
                    setPinnedMessage(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-[10.5px] font-extrabold whitespace-nowrap cursor-pointer transition-all border inline-flex items-center gap-1.5 ${
                    selected
                      ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246] shadow-sm'
                      : 'bg-white/75 text-[#454d82] border-white hover:bg-white'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16a37f]" />
                  <span>{r.room_name}</span>
                  <span className={`text-[8.5px] opacity-75 uppercase ${selected ? 'text-white' : 'text-[#626a9f]'}`}>
                    {r.level_target}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Pinned Message Banner */}
        {pinnedMessage && activeRoom && (
          <div className="shrink-0 px-4 sm:px-6 py-2 bg-gradient-to-r from-[#fff9e8]/95 to-[#ffe69e]/85 border-b border-[#ffc749] flex items-center justify-between gap-3 text-xs z-20">
            <div className="flex items-center gap-2 min-w-0">
              <span className="bg-[#1e2246] text-[#ffc749] text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0">
                Pinned
              </span>
              <span className="font-bold text-[#1e2246] truncate">{pinnedMessage}</span>
            </div>
            {isModerator && (
              <button
                type="button"
                onClick={() => setPinnedMessage(null)}
                className="text-[10px] font-extrabold uppercase text-[#454d82] hover:text-[#c93f34] cursor-pointer shrink-0"
              >
                Unpin
              </button>
            )}
          </div>
        )}

        {/* MAIN BODY: LOADING / EMPTY / MESSAGE STREAM */}
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8">
            <div className="w-9 h-9 border-4 border-[#626a9f] border-t-[#ffc749] rounded-full animate-spin" />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#454d82]">
              Connecting to live lounge...
            </span>
          </div>
        ) : !activeRoom ? (
          <div className="flex-1 flex items-center justify-center p-5 overflow-y-auto ola-ch-scroll">
            <div className="ola-ch-glass-card rounded-[2rem] p-6 sm:p-8 max-w-md w-full text-center flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-[#fff3d1] border-2 border-[#1e2246] shadow-[0_3px_0_#1e2246] flex items-center justify-center mb-4">
                <OutLoudIcon className="w-11 h-11" />
              </div>
              <span className="text-[9.5px] font-extrabold uppercase tracking-widest bg-[#1e2246] text-[#ffc749] px-3 py-1 rounded-full mb-2">
                {scope === 'staff' ? 'Staff Lounge' : 'Seminar Lounge'}
              </span>
              <h3 className="text-xl font-extrabold text-[#1e2246] mb-1.5">No Active Live Room</h3>
              <p className="text-xs sm:text-sm font-medium text-[#4c5384] leading-relaxed mb-5">
                {isModerator
                  ? 'Launch a real-time seminar room below so members can jump in and practice immediately.'
                  : 'Check back when your teacher or an administrator opens a live seminar chat session.'}
              </p>

              {isModerator && (
                <form onSubmit={handleCreateRoom} className="w-full space-y-2.5 text-left">
                  <input
                    type="text"
                    value={newRoomTitle}
                    onChange={(e) => setNewRoomTitle(e.target.value)}
                    placeholder={scope === 'staff' ? 'e.g. Weekly Teachers Huddle' : 'e.g. A1–A2 Coffee Chat'}
                    required
                    className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#1e2246] outline-none"
                  />
                  {scope !== 'staff' && (
                    <select
                      value={newRoomLevel}
                      onChange={(e) => setNewRoomLevel(e.target.value)}
                      className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#1e2246] outline-none cursor-pointer"
                    >
                      <option value="ALL">Cohort: Everyone (ALL)</option>
                      <option value="A1">Cohort: Level A1</option>
                      <option value="A2">Cohort: Level A2</option>
                      <option value="B1">Cohort: Level B1</option>
                      <option value="B2">Cohort: Level B2</option>
                      <option value="C1">Cohort: Level C1</option>
                      <option value="C2">Cohort: Level C2</option>
                    </select>
                  )}
                  <button
                    type="submit"
                    className="ola-ch-btn-yellow w-full py-3 rounded-full text-xs font-extrabold uppercase tracking-widest cursor-pointer"
                  >
                    Launch Live Room →
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Scrollable Live Message Feed */}
            <div
              ref={streamRef}
              onScroll={handleStreamScroll}
              className="flex-1 overflow-y-auto ola-ch-scroll px-4 sm:px-6 py-5 space-y-1.5 relative select-text"
            >
              {groupedMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="ola-ch-glass-card rounded-3xl p-6 max-w-xs flex flex-col items-center">
                    <OutLoudIcon className="w-12 h-12 mb-3" />
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#1e2246]">
                      Room is Live
                    </p>
                    <p className="text-xs text-[#4c5384] font-medium mt-1">
                      Say hello in English to kick off the conversation!
                    </p>
                  </div>
                </div>
              ) : (
                groupedMessages.map(({ msg, curDay, showDateDivider, isGrouped }, idx) => {
                  const isMine = msg.user_id === currentUser?.id;
                  const timeStr = new Date(msg.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <React.Fragment key={msg.id || idx}>
                      {showDateDivider && (
                        <div className="flex items-center justify-center py-3">
                          <span className="px-3.5 py-1 rounded-full bg-white/80 backdrop-blur-md border border-white text-[10px] font-extrabold uppercase tracking-widest text-[#454d82] shadow-sm">
                            {curDay}
                          </span>
                        </div>
                      )}

                      <div
                        className={`flex items-end gap-2.5 group ${isMine ? 'justify-end' : 'justify-start'} ${
                          isGrouped ? 'mt-0.5' : 'mt-3'
                        }`}
                      >
                        {/* Avatar slot (hidden when grouped to keep stream super clean) */}
                        {!isMine && (
                          <div className="w-8 shrink-0 flex items-end">
                            {!isGrouped && (
                              <div className="w-8 h-8 rounded-full overflow-hidden bg-[#e8eaf7] border-2 border-white shadow-sm">
                                {msg.user_avatar ? (
                                  <img src={msg.user_avatar} alt={msg.user_name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-xs font-extrabold text-[#454d82]">
                                    {msg.user_name?.[0] || 'U'}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Translucent Glass Bubble */}
                        <div
                          className={`relative max-w-[84%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 transition-all ${
                            isMine
                              ? `bg-gradient-to-br from-[#fff5d6]/95 to-[#ffe394]/88 backdrop-blur-xl border-2 border-white text-[#1e2246] shadow-[0_10px_24px_-12px_rgba(196,138,12,0.35)] ${
                                  isGrouped ? 'rounded-tr-md' : 'rounded-br-sm'
                                }`
                              : `bg-white/88 backdrop-blur-xl border-2 border-white text-[#1e2246] shadow-[0_10px_24px_-14px_rgba(55,63,118,0.22)] ${
                                  isGrouped ? 'rounded-tl-md' : 'rounded-bl-sm'
                                }`
                          }`}
                        >
                          {!isMine && !isGrouped && (
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="text-xs font-extrabold text-[#1e2246]">{msg.user_name}</span>
                              {getRoleChip(msg.user_role, msg.user_level)}
                            </div>
                          )}

                          {renderMessageBody(msg.content, isMine)}

                          <div className="flex items-center justify-end mt-1">
                            <span className="text-[9.5px] font-bold text-[#626a9f] select-none">
                              {timeStr}
                            </span>
                          </div>

                          {/* Floating Hover Action Pill (Quote + Moderator Pin/Delete) */}
                          <div
                            className={`absolute -top-3.5 ${
                              isMine ? 'left-2' : 'right-2'
                            } flex items-center gap-1 bg-white/95 border-2 border-[#1e2246] rounded-full px-1.5 py-0.5 shadow-md opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity z-20`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                const cleanSnippet = String(msg.content || '')
                                  .replace(/^> .*\n*/gm, '')
                                  .trim()
                                  .slice(0, 70);
                                setReplyQuote({ author: msg.user_name || 'Member', snippet: cleanSnippet });
                                inputRef.current?.focus();
                              }}
                              title="Reply to message"
                              className="w-6 h-6 rounded-full hover:bg-[#f2f4fc] flex items-center justify-center text-[#454d82] cursor-pointer text-xs"
                            >
                              ↩
                            </button>

                            {isModerator && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setPinnedMessage(msg.content)}
                                  title="Pin message"
                                  className="w-6 h-6 rounded-full hover:bg-[#fff3d1] flex items-center justify-center text-[11px] cursor-pointer"
                                >
                                  📌
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  title="Delete message"
                                  className="w-6 h-6 rounded-full hover:bg-[#fff2f1] flex items-center justify-center text-[#c93f34] cursor-pointer text-xs font-extrabold"
                                >
                                  ✕
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })
              )}
              <div ref={messagesEndRef} className="h-2" />
            </div>

            {/* Floating "Jump to Latest" Pill */}
            {isScrolledUp && (
              <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30">
                <button
                  type="button"
                  onClick={() => scrollToBottom('smooth')}
                  className="px-4 py-1.5 rounded-full bg-[#1e2246] text-[#ffc749] border-2 border-white shadow-xl text-[11px] font-extrabold uppercase tracking-wider cursor-pointer hover:scale-105 transition-transform"
                >
                  ↓ {unseenCount > 0 ? `${unseenCount} New Messages` : 'Jump to Latest'}
                </button>
              </div>
            )}

            {/* Floating Emoji Popover */}
            {showEmojiPicker && (
              <div className="mx-3 sm:mx-5 mb-2 rounded-3xl bg-white/95 backdrop-blur-2xl border-2 border-white shadow-xl p-3.5 z-30">
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#dfe2f2]">
                  <div className="flex gap-1.5 overflow-x-auto ola-ch-no-scroll">
                    {Object.keys(EMOJI_CATEGORIES).map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setSelectedEmojiCategory(cat)}
                        className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0 whitespace-nowrap cursor-pointer ${
                          selectedEmojiCategory === cat
                            ? 'bg-[#1e2246] text-[#ffc749]'
                            : 'bg-[#f4f6fc] text-[#454d82]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker(false)}
                    className="text-xs font-extrabold text-[#626a9f] hover:text-[#1e2246] px-1 shrink-0 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="grid grid-cols-8 sm:grid-cols-10 md:grid-cols-12 gap-1 max-h-52 overflow-y-auto ola-ch-scroll">
                  {EMOJI_CATEGORIES[selectedEmojiCategory].map((emoji, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => {
                        setInputText((prev) => prev + emoji);
                        inputRef.current?.focus();
                      }}
                      className="text-lg hover:scale-125 transition-transform p-1 rounded-lg hover:bg-[#fff3d1] cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Floating Glass Input Dock */}
            <div
              className="shrink-0 px-3 sm:px-5 py-3 bg-white/65 backdrop-blur-xl border-t border-white/80 z-30 relative"
              style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
            >
              {chatError && (
                <div className="mb-2 px-4 py-2 rounded-2xl bg-[#fff2f1] border border-[#ee665b]/50 text-[#c93f34] text-xs font-extrabold flex items-center justify-between gap-2">
                  <span>⚠️ {chatError}</span>
                  <button type="button" onClick={() => setChatError('')} className="cursor-pointer">
                    ✕
                  </button>
                </div>
              )}

              {replyQuote && (
                <div className="mb-2 px-3.5 py-2 rounded-2xl bg-[#fff9e8] border border-[#ffc749] flex items-center justify-between gap-2 text-xs">
                  <div className="truncate">
                    <span className="font-extrabold text-[#1e2246]">Replying to {replyQuote.author}: </span>
                    <span className="text-[#4c5384] font-medium">{replyQuote.snippet}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyQuote(null)}
                    className="text-[#454d82] hover:text-[#c93f34] font-extrabold cursor-pointer shrink-0"
                  >
                    ✕
                  </button>
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker((v) => !v)}
                  className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    showEmojiPicker
                      ? 'bg-[#ffc749] border-[#1e2246] shadow-[0_2px_0_#1e2246]'
                      : 'bg-white border-white hover:border-[#454d82] shadow-sm'
                  }`}
                  aria-label="Emoji picker"
                >
                  <span className="text-base">😊</span>
                </button>

                <textarea
                  ref={inputRef}
                  rows={1}
                  value={inputText}
                  onChange={(e) => {
                    setInputText(e.target.value);
                    if (chatError) setChatError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  onInput={(e) => {
                    e.target.style.height = 'auto';
                    e.target.style.height = `${Math.min(116, e.target.scrollHeight)}px`;
                  }}
                  placeholder="Write a message in English... (Enter to send)"
                  disabled={isSending}
                  className="flex-1 bg-white/95 border-2 border-white focus:border-[#1e2246] rounded-2xl px-4 py-2.5 text-sm font-semibold text-[#1e2246] placeholder-[#626a9f]/60 outline-none resize-none max-h-28 ola-ch-scroll shadow-sm"
                />

                <button
                  type="submit"
                  disabled={!inputText.trim() || isSending}
                  aria-label="Send message"
                  className="ola-ch-btn-yellow w-10 h-10 rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer"
                >
                  <svg className="w-4 h-4 translate-x-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                  </svg>
                </button>
              </form>
            </div>
          </>
        )}
      </div>

      {/* ==========================================
          RIGHT SLIDE-OVER INSPECTOR: ONLINE ROSTER & ROOM CONTROLS
      ========================================== */}
      {isRosterOpen && activeRoom && (
        <aside className="absolute inset-0 xl:static xl:w-80 z-30 bg-white/92 xl:bg-white/75 backdrop-blur-2xl border-l border-white/85 flex flex-col shrink-0 ola-ch-slide-in">
          <div className="px-5 py-4 border-b border-[#626a9f]/15 flex items-center justify-between gap-2 shrink-0">
            <div>
              <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-[#128063] block">
                Live Presence
              </span>
              <h3 className="text-sm font-extrabold text-[#1e2246]">
                Online Roster ({activeMembers.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsRosterOpen(false)}
              className="w-8 h-8 rounded-full bg-white hover:bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] font-bold flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto ola-ch-scroll p-4 space-y-2">
            {activeMembers.length === 0 ? (
              <p className="text-center text-xs font-semibold text-[#626a9f] py-8">
                Connecting to presence roster...
              </p>
            ) : (
              activeMembers.map((member, idx) => (
                <div
                  key={member.id || idx}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/90 border border-white shadow-sm"
                >
                  <div className="relative w-9 h-9 rounded-full overflow-hidden bg-[#e8eaf7] border-2 border-[#1e2246]/20 shrink-0">
                    {member.avatar ? (
                      <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-extrabold text-[#454d82]">
                        {member.name?.[0] || 'U'}
                      </div>
                    )}
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#16a37f] border-2 border-white rounded-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[#1e2246] truncate">{member.name}</p>
                    <div className="mt-0.5">{getRoleChip(member.role, member.level)}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          {isModerator && (
            <div className="p-4 border-t border-[#626a9f]/15 bg-white/60 shrink-0">
              <button
                type="button"
                onClick={() => handleCloseRoom(activeRoom.id)}
                className="w-full py-2.5 rounded-full bg-[#fff2f1] hover:bg-[#ee665b] text-[#c93f34] hover:text-white border-2 border-[#ee665b]/45 text-[11px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Close &amp; Wipe Room
              </button>
            </div>
          )}
        </aside>
      )}

      {/* ==========================================
          RIGHT SLIDE-OVER INSPECTOR: LAUNCH NEW ROOM (Moderators)
      ========================================== */}
      {isModerator && isLaunchOpen && (
        <aside className="absolute inset-0 xl:static xl:w-80 z-30 bg-white/94 xl:bg-white/80 backdrop-blur-2xl border-l border-white/85 flex flex-col shrink-0 ola-ch-slide-in">
          <div className="px-5 py-4 border-b border-[#626a9f]/15 flex items-center justify-between gap-2 shrink-0">
            <div>
              <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-[#454d82] block">
                Live Seminar
              </span>
              <h3 className="text-sm font-extrabold text-[#1e2246]">Launch New Room</h3>
            </div>
            <button
              type="button"
              onClick={() => setIsLaunchOpen(false)}
              className="w-8 h-8 rounded-full bg-white hover:bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] font-bold flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleCreateRoom} className="p-5 space-y-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                Room Title
              </label>
              <input
                type="text"
                value={newRoomTitle}
                onChange={(e) => setNewRoomTitle(e.target.value)}
                placeholder="e.g. B1 Pronunciation Club"
                required
                className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#1e2246] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                Audience Cohort
              </label>
              {scope === 'staff' ? (
                <div className="w-full bg-[#fff3d1] border-2 border-[#ffc749] rounded-xl px-3.5 py-2.5 text-xs font-extrabold text-[#1e2246] uppercase">
                  Internal Staff Only
                </div>
              ) : (
                <select
                  value={newRoomLevel}
                  onChange={(e) => setNewRoomLevel(e.target.value)}
                  className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#1e2246] outline-none cursor-pointer"
                >
                  <option value="ALL">Everyone (ALL Levels)</option>
                  {isAdmin && <option value="STAFF">Staff Only</option>}
                  <option value="A1">Level A1</option>
                  <option value="A2">Level A2</option>
                  <option value="B1">Level B1</option>
                  <option value="B2">Level B2</option>
                  <option value="C1">Level C1</option>
                  <option value="C2">Level C2</option>
                </select>
              )}
            </div>

            <button
              type="submit"
              className="ola-ch-btn-yellow w-full py-3 rounded-full text-xs font-extrabold uppercase tracking-widest cursor-pointer"
            >
              Launch Room →
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}