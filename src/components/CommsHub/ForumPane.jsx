import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '../../SupabaseClient';
import { validateContent } from '../../utils/ContentFilter';
import { EMOJI_CATEGORIES } from './commsEmojis';

export default function ForumPane({
  currentUser,
  userRole = 'student',
  onOpenMobileMenu,
  onCloseModal,
  onToast,
}) {
  const role = String(userRole || currentUser?.role || 'student').toLowerCase();
  const isAdmin = role === 'admin';
  const isModerator = role === 'admin' || role === 'teacher';
  const normalizedLevel = currentUser?.level
    ? String(currentUser.level).split(':')[0].trim().toUpperCase()
    : 'A1';

  const [myReputation, setMyReputation] = useState(0);
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [posts, setPosts] = useState([]);
  const [activePost, setActivePost] = useState(null);
  const [replies, setReplies] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Feed Controls
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('latest'); // 'latest' | 'top' | 'pinned'
  const [isComposerExpanded, setIsComposerExpanded] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');

  // Thread Reply Controls
  const [newReplyContent, setNewReplyContent] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedEmojiCategory, setSelectedEmojiCategory] = useState('Expressions');

  // Admin Channel Creator Drawer
  const [isChannelCreatorOpen, setIsChannelCreatorOpen] = useState(false);
  const [newChannelTitle, setNewChannelTitle] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const [newChannelType, setNewChannelType] = useState('qa');
  const [newChannelLevel, setNewChannelLevel] = useState('ALL');

  const replyInputRef = useRef(null);
  const repliesEndRef = useRef(null);

  // =========================================================================
  // 1. DATA FETCHING
  // =========================================================================
  const fetchMyReputation = useCallback(async () => {
    if (!currentUser?.id) return;
    const { data } = await supabase
      .from('profiles')
      .select('forum_reputation')
      .eq('id', currentUser.id)
      .single();
    if (data) setMyReputation(data.forum_reputation || 0);
  }, [currentUser?.id]);

  const fetchChannels = useCallback(async () => {
    setIsLoading(true);
    const { data } = await supabase
      .from('forum_channels')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true });

    if (data) {
      const visible = data.filter((c) => {
        if (isModerator) return true;
        if (c.target_level === 'STAFF') return false;
        if (c.target_level === 'ALL') return true;
        return c.target_level === normalizedLevel;
      });
      setChannels(visible);
      setActiveChannel((prev) => {
        if (prev && visible.some((c) => c.id === prev.id)) return prev;
        return visible[0] || null;
      });
    }
    setIsLoading(false);
  }, [isModerator, normalizedLevel]);

  const fetchPosts = useCallback(async (channelId) => {
    const { data } = await supabase
      .from('forum_posts')
      .select('*, author:profiles!author_id(first_name, last_name, role, level, avatar_url, forum_reputation)')
      .eq('channel_id', channelId)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });

    if (data) setPosts(data);
  }, []);

  const fetchReplies = useCallback(async (postId) => {
    const { data } = await supabase
      .from('forum_replies')
      .select('*, author:profiles!author_id(first_name, last_name, role, level, avatar_url, forum_reputation)')
      .eq('post_id', postId)
      .order('is_teacher_approved', { ascending: false })
      .order('created_at', { ascending: true });

    if (data) setReplies(data);
  }, []);

  useEffect(() => {
    fetchChannels();
    fetchMyReputation();
  }, [fetchChannels, fetchMyReputation]);

  useEffect(() => {
    if (activeChannel?.id) {
      fetchPosts(activeChannel.id);
    }
  }, [activeChannel?.id, fetchPosts]);

  useEffect(() => {
    if (activePost?.id) {
      fetchReplies(activePost.id);
    } else {
      setReplies([]);
    }
  }, [activePost?.id, fetchReplies]);

  // =========================================================================
  // 2. FILTERING & SORTING
  // =========================================================================
  const displayedPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = posts.filter((p) => {
      if (sortBy === 'pinned' && !p.is_pinned) return false;
      if (!q) return true;
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.content || '').toLowerCase().includes(q) ||
        `${p.author?.first_name || ''} ${p.author?.last_name || ''}`.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'top') {
      list = [...list].sort((a, b) => (b.upvote_count || 0) - (a.upvote_count || 0));
    }
    return list;
  }, [posts, searchQuery, sortBy]);

  // =========================================================================
  // 3. SUBMISSIONS & MODERATION
  // =========================================================================
  const handleCreatePost = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!newPostTitle.trim() || !newPostContent.trim() || !activeChannel) return;

    const isDebate = activeChannel.channel_type === 'debate';
    const { isValid, error } = validateContent(newPostContent, isDebate);
    if (!isValid) {
      setFormError(error);
      return;
    }

    setIsSubmitting(true);
    const { error: dbError } = await supabase.from('forum_posts').insert({
      channel_id: activeChannel.id,
      author_id: currentUser.id,
      title: newPostTitle.trim(),
      content: newPostContent.trim(),
    });

    if (dbError) {
      setFormError('Database rejected the post. Check your permissions.');
    } else {
      setNewPostTitle('');
      setNewPostContent('');
      setIsComposerExpanded(false);
      fetchPosts(activeChannel.id);
      if (onToast) onToast('Post published to channel!', 'success');
    }
    setIsSubmitting(false);
  };

  const handleCreateReply = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!newReplyContent.trim() || !activePost) return;

    const isDebate = activeChannel?.channel_type === 'debate';
    const { isValid, error } = validateContent(newReplyContent, isDebate);
    if (!isValid) {
      setFormError(error);
      return;
    }

    setIsSubmitting(true);
    const { error: dbError } = await supabase.from('forum_replies').insert({
      post_id: activePost.id,
      author_id: currentUser.id,
      content: newReplyContent.trim(),
    });

    if (dbError) {
      setFormError('Database rejected the reply.');
    } else {
      setNewReplyContent('');
      setShowEmojiPicker(false);
      if (replyInputRef.current) replyInputRef.current.style.height = 'auto';
      await fetchReplies(activePost.id);
      setTimeout(() => repliesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
    setIsSubmitting(false);
  };

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    if (!isAdmin || !newChannelTitle.trim()) return;
    setIsSubmitting(true);
    const { error } = await supabase.from('forum_channels').insert({
      title: newChannelTitle.trim(),
      description: newChannelDesc.trim(),
      channel_type: newChannelType,
      target_level: newChannelLevel,
      created_by: currentUser.id,
    });
    if (!error) {
      setNewChannelTitle('');
      setNewChannelDesc('');
      setIsChannelCreatorOpen(false);
      fetchChannels();
      if (onToast) onToast('Forum channel created.', 'success');
    }
    setIsSubmitting(false);
  };

  const handleDeleteChannel = async (channelId, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;
    if (!window.confirm('Delete this channel and all of its posts permanently?')) return;
    await supabase.from('forum_channels').delete().eq('id', channelId);
    if (activeChannel?.id === channelId) {
      setActiveChannel(null);
      setActivePost(null);
    }
    fetchChannels();
    if (onToast) onToast('Channel deleted.', 'info');
  };

  const handleUpvote = async (itemId, type) => {
    const sourceList = type === 'post' ? posts : replies;
    const existing = sourceList.find((i) => i.id === itemId);
    const prevCount = existing?.upvote_count || 0;

    if (type === 'post') {
      setPosts((prev) => prev.map((p) => (p.id === itemId ? { ...p, upvote_count: prevCount + 1 } : p)));
      if (activePost?.id === itemId) {
        setActivePost((prev) => ({ ...prev, upvote_count: prevCount + 1 }));
      }
    } else {
      setReplies((prev) => prev.map((r) => (r.id === itemId ? { ...r, upvote_count: prevCount + 1 } : r)));
    }

    const { error } = await supabase.from('forum_upvotes').insert({
      user_id: currentUser.id,
      [type === 'post' ? 'post_id' : 'reply_id']: itemId,
    });

    if (!error) {
      const table = type === 'post' ? 'forum_posts' : 'forum_replies';
      await supabase.from(table).update({ upvote_count: prevCount + 1 }).eq('id', itemId);
    } else {
      if (type === 'post' && activeChannel) {
        fetchPosts(activeChannel.id);
        if (activePost?.id === itemId) {
          setActivePost((prev) => ({ ...prev, upvote_count: prevCount }));
        }
      }
      if (type === 'reply' && activePost) fetchReplies(activePost.id);
    }
  };

  const handleGoldenApple = async (replyId, currentStatus) => {
    if (!isModerator || !activePost) return;
    await supabase.from('forum_replies').update({ is_teacher_approved: !currentStatus }).eq('id', replyId);
    fetchReplies(activePost.id);
    if (onToast) onToast(!currentStatus ? 'Golden Apple awarded! 🍎' : 'Golden Apple removed.', 'success');
  };

  const handleTogglePin = async (post, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin || !activeChannel) return;
    await supabase.from('forum_posts').update({ is_pinned: !post.is_pinned }).eq('id', post.id);
    fetchPosts(activeChannel.id);
    if (activePost?.id === post.id) {
      setActivePost((prev) => ({ ...prev, is_pinned: !post.is_pinned }));
    }
  };

  const handleDeleteItem = async (itemId, type, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;
    if (!window.confirm('Delete this permanently?')) return;
    const table = type === 'post' ? 'forum_posts' : 'forum_replies';
    await supabase.from(table).delete().eq('id', itemId);

    if (type === 'post' && activeChannel) {
      if (activePost?.id === itemId) setActivePost(null);
      fetchPosts(activeChannel.id);
    }
    if (type === 'reply' && activePost) fetchReplies(activePost.id);
    if (onToast) onToast('Removed permanently.', 'info');
  };

  const getRoleChip = (authorRole, authorLevel) => {
    const r = String(authorRole || '').toLowerCase();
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
        {authorLevel ? String(authorLevel).split(':')[0] : 'A1'}
      </span>
    );
  };

  const getRepChip = (rep = 0) => {
    if (rep >= 500) {
      return (
        <span className="text-[8.5px] font-extrabold uppercase bg-[#ffc749] text-[#1e2246] border border-[#1e2246] px-2 py-0.5 rounded-full">
          ★ Scholar
        </span>
      );
    }
    if (rep >= 150) {
      return (
        <span className="text-[8.5px] font-extrabold uppercase bg-[#5b64a0] text-[#ffc749] px-2 py-0.5 rounded-full">
          ◆ Debater
        </span>
      );
    }
    if (rep >= 50) {
      return (
        <span className="text-[8.5px] font-extrabold uppercase bg-[#e7faf3] text-[#128063] border border-[#16a37f]/40 px-2 py-0.5 rounded-full">
          ● Contributor
        </span>
      );
    }
    return null;
  };

  const renderAuthorLine = (author, dateStr) => {
    const isStaff = ['admin', 'teacher'].includes(String(author?.role || '').toLowerCase());
    return (
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-[#e8eaf7] border-2 border-white shadow-sm overflow-hidden shrink-0">
          {author?.avatar_url ? (
            <img src={author.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs font-extrabold text-[#454d82]">
              {author?.first_name?.[0] || 'U'}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold text-[#1e2246] truncate">
              {author?.first_name} {author?.last_name}
            </span>
            {getRoleChip(author?.role, author?.level)}
            {!isStaff && getRepChip(author?.forum_reputation || 0)}
          </div>
          <span className="text-[10px] font-semibold text-[#626a9f] block leading-tight mt-0.5">
            {new Date(dateStr).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
      </div>
    );
  };

  const isContributor = myReputation >= 50;
  const canPostHere =
    isModerator ||
    activeChannel?.channel_type === 'qa' ||
    (activeChannel?.channel_type === 'debate' && isContributor);

  return (
    <div className="flex h-full w-full min-w-0 relative overflow-hidden">
      {/* ==========================================
          CENTER FORUM FEED COLUMN
      ========================================== */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Sticky Top Bar */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-white/65 backdrop-blur-xl border-b border-white/80 flex flex-wrap items-center justify-between gap-2.5 z-20">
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

            <div className="w-9 h-9 rounded-xl bg-[#e8eaf7] border-2 border-[#1e2246] shadow-[0_2px_0_#1e2246] flex items-center justify-center text-[#1e2246] font-extrabold shrink-0">
              #
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#1e2246] truncate">
                  {activeChannel?.title || 'Q&A & Debates'}
                </h2>
                {activeChannel?.channel_type === 'debate' && (
                  <span className="hidden sm:inline-block text-[9px] font-extrabold uppercase tracking-wider bg-[#fff2f1] text-[#c93f34] border border-[#ee665b]/45 px-2 py-0.5 rounded-full shrink-0">
                    English Only
                  </span>
                )}
              </div>
              <p className="text-[11px] font-medium text-[#4c5384] truncate">
                {activeChannel?.description || 'Ask questions, help peers, and earn reputation.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-48">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search threads..."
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

            {!isModerator && (
              <span className="hidden md:inline-flex items-center gap-1 bg-[#fff3d1] border border-[#ffc749] rounded-full px-3 py-1.5 text-[10.5px] font-extrabold text-[#1e2246] shrink-0">
                ★ {myReputation} Rep
              </span>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setActivePost(null);
                  setIsChannelCreatorOpen((v) => !v);
                }}
                className="px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] text-[10.5px] font-extrabold uppercase tracking-wider shrink-0 cursor-pointer"
              >
                + Channel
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

        {/* Forum Channels Horizontal Pill Strip + Sort Controls */}
        <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-white/40 border-b border-white/60 flex flex-wrap items-center justify-between gap-2 z-20">
          <div className="flex items-center gap-1.5 overflow-x-auto ola-ch-no-scroll max-w-full">
            {channels.map((c) => {
              const selected = activeChannel?.id === c.id;
              const isDebate = c.channel_type === 'debate';
              return (
                <div
                  key={c.id}
                  onClick={() => {
                    setActiveChannel(c);
                    setActivePost(null);
                    setFormError('');
                    setIsComposerExpanded(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-[10.5px] font-extrabold whitespace-nowrap cursor-pointer transition-all border inline-flex items-center gap-1.5 ${
                    selected
                      ? isDebate
                        ? 'bg-gradient-to-r from-[#747db8] to-[#5b64a0] text-[#ffc749] border-[#1e2246] shadow-sm'
                        : 'bg-[#1e2246] text-[#ffc749] border-[#1e2246] shadow-sm'
                      : 'bg-white/80 text-[#3b4170] border-white hover:bg-white'
                  }`}
                >
                  <span># {c.title}</span>
                  {isDebate && (
                    <span
                      className={`text-[8px] uppercase px-1.5 py-0.5 rounded-full ${
                        selected ? 'bg-white/20 text-white' : 'bg-[#fff2f1] text-[#c93f34]'
                      }`}
                    >
                      Debate
                    </span>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={(e) => handleDeleteChannel(c.id, e)}
                      className="text-[10px] text-[#ee665b] hover:scale-125 ml-0.5 cursor-pointer"
                      title="Delete channel"
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-1 bg-white/75 border border-white rounded-full p-0.5 shrink-0">
            {[
              { id: 'latest', label: 'Latest' },
              { id: 'top', label: 'Top' },
              { id: 'pinned', label: 'Pinned' },
            ].map((opt) => (
              <button
                type="button"
                key={opt.id}
                onClick={() => setSortBy(opt.id)}
                className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider cursor-pointer ${
                  sortBy === opt.id ? 'bg-[#1e2246] text-[#ffc749]' : 'text-[#454d82] hover:text-[#1e2246]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Validation Alert Banner */}
        {formError && (
          <div className="shrink-0 px-5 py-2.5 bg-[#fff2f1] border-b border-[#ee665b]/45 text-[#c93f34] text-xs font-extrabold flex items-center justify-between gap-2 z-20">
            <span>⚠️ {formError}</span>
            <button type="button" onClick={() => setFormError('')} className="cursor-pointer">
              ✕
            </button>
          </div>
        )}

        {/* Scrollable Feed */}
        <div className="flex-1 overflow-y-auto ola-ch-scroll p-4 sm:p-6 space-y-4">
          {isLoading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 py-16">
              <div className="w-9 h-9 border-4 border-[#626a9f] border-t-[#ffc749] rounded-full animate-spin" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#454d82]">
                Loading forum boards...
              </span>
            </div>
          ) : !activeChannel ? (
            <div className="py-16 text-center text-xs font-bold uppercase tracking-widest text-[#626a9f]">
              No forum channels available yet.
            </div>
          ) : (
            <>
              {/* SLIM EXPANDABLE COMPOSER BAR (Reclaims viewport!) */}
              {canPostHere ? (
                !isComposerExpanded ? (
                  <button
                    type="button"
                    onClick={() => setIsComposerExpanded(true)}
                    className="ola-ch-glass-card w-full rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#e8eaf7] border-2 border-white overflow-hidden flex items-center justify-center shrink-0">
                        {currentUser?.avatar_url ? (
                          <img src={currentUser.avatar_url} alt="Me" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs font-extrabold text-[#454d82]">
                            {(currentUser?.first_name || currentUser?.full_name || 'U')[0]}
                          </span>
                        )}
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-[#626a9f] group-hover:text-[#1e2246] truncate">
                        {activeChannel.channel_type === 'debate'
                          ? 'Start a thoughtful debate in English...'
                          : 'Ask a grammar, pronunciation, or vocabulary question...'}
                      </span>
                    </div>
                    <span className="ola-ch-btn-yellow px-4 py-1.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider shrink-0">
                      + New Post
                    </span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleCreatePost}
                    className="ola-ch-glass-card rounded-[1.85rem] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#454d82]">
                        New Thread in #{activeChannel.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsComposerExpanded(false)}
                        className="text-xs font-extrabold text-[#626a9f] hover:text-[#1e2246] cursor-pointer"
                      >
                        ✕ Collapse
                      </button>
                    </div>
                    <input
                      type="text"
                      value={newPostTitle}
                      onChange={(e) => setNewPostTitle(e.target.value)}
                      placeholder="Give your thread a clear title..."
                      maxLength={100}
                      required
                      className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-4 py-2.5 text-sm font-bold text-[#1e2246] outline-none placeholder-[#626a9f]/55"
                    />
                    <textarea
                      rows={3}
                      value={newPostContent}
                      onChange={(e) => setNewPostContent(e.target.value)}
                      placeholder={
                        activeChannel.channel_type === 'debate'
                          ? 'Write your opening argument in English...'
                          : 'Share context or an example sentence...'
                      }
                      required
                      className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium text-[#1e2246] outline-none resize-none placeholder-[#626a9f]/55"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsComposerExpanded(false)}
                        className="px-4 py-2 rounded-full text-xs font-bold text-[#454d82] hover:text-[#1e2246] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting || !newPostTitle.trim() || !newPostContent.trim()}
                        className="ola-ch-btn-yellow px-5 py-2 rounded-full text-[11px] font-extrabold uppercase tracking-widest disabled:opacity-45 cursor-pointer"
                      >
                        {isSubmitting ? 'Posting...' : 'Publish Thread →'}
                      </button>
                    </div>
                  </form>
                )
              ) : (
                <div className="ola-ch-glass-gold rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#1e2246] block">
                      ★ Contributor Rank Required for Debates
                    </span>
                    <p className="text-xs font-medium text-[#3b4170]">
                      Earn 50 Rep in Q&amp;A channels to start new debates ({Math.min(myReputation, 50)} / 50 Rep).
                    </p>
                  </div>
                  <div className="w-full sm:w-36 h-2.5 bg-white/80 rounded-full overflow-hidden border border-[#1e2246]/20 shrink-0">
                    <div
                      className="h-full bg-gradient-to-r from-[#5b64a0] to-[#16a37f]"
                      style={{ width: `${Math.min(100, Math.round((myReputation / 50) * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* POSTS LIST */}
              {displayedPosts.length === 0 ? (
                <div className="ola-ch-glass-card rounded-3xl py-14 text-center text-xs font-bold uppercase tracking-widest text-[#626a9f]">
                  No matching discussions yet. Start the first thread!
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedPosts.map((post) => {
                    const isSelected = activePost?.id === post.id;
                    return (
                      <article
                        key={post.id}
                        onClick={() => {
                          setIsChannelCreatorOpen(false);
                          setActivePost(post);
                          setFormError('');
                        }}
                        className={`ola-ch-glass-card rounded-[1.6rem] p-3.5 sm:p-4 flex gap-3.5 cursor-pointer transition-all hover:-translate-y-0.5 group ${
                          isSelected ? 'ring-2 ring-[#1e2246] bg-white/95' : ''
                        }`}
                      >
                        {/* Vertical Tactile Upvote Keycap */}
                        <div className="flex flex-col items-center justify-start pt-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpvote(post.id, 'post');
                            }}
                            className="w-10 py-2 rounded-xl bg-white/90 hover:bg-[#ffc749] border-2 border-[#dfe2f2] hover:border-[#1e2246] flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 cursor-pointer shadow-sm"
                            aria-label="Upvote post"
                          >
                            <svg className="w-3.5 h-3.5 text-[#1e2246]" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                            </svg>
                            <span className="text-xs font-extrabold text-[#1e2246] leading-none">
                              {post.upvote_count || 0}
                            </span>
                          </button>
                        </div>

                        {/* Thread Summary */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            {renderAuthorLine(post.author, post.created_at)}
                            {post.is_pinned && (
                              <span className="text-[9px] font-extrabold uppercase tracking-wider bg-[#fff3d1] text-[#1e2246] border border-[#ffc749] px-2.5 py-0.5 rounded-full shrink-0">
                                📌 Pinned
                              </span>
                            )}
                          </div>

                          <h3 className="text-sm sm:text-base font-extrabold text-[#1e2246] group-hover:text-[#5b64a0] transition-colors leading-snug mb-1">
                            {post.title}
                          </h3>
                          <p className="text-xs text-[#4c5384] font-medium line-clamp-2 leading-relaxed">
                            {post.content}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#626a9f]/12">
                            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#454d82] group-hover:text-[#1e2246]">
                              {isSelected ? 'Viewing Thread ●' : 'Open Discussion →'}
                            </span>

                            {isAdmin && (
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={(e) => handleTogglePin(post, e)}
                                  className="text-[10px] font-extrabold uppercase text-[#454d82] hover:text-[#1e2246] cursor-pointer"
                                >
                                  {post.is_pinned ? 'Unpin' : 'Pin'}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteItem(post.id, 'post', e)}
                                  className="text-[10px] font-extrabold uppercase text-[#c93f34] hover:underline cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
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
          RIGHT SPLIT-PANE INSPECTOR: THREAD & REPLIES
      ========================================== */}
      {activePost && !isChannelCreatorOpen && (
        <aside className="absolute inset-0 xl:static xl:w-[460px] 2xl:w-[520px] z-30 bg-white/94 xl:bg-white/78 backdrop-blur-2xl border-l border-white/85 flex flex-col shrink-0 ola-ch-slide-in">
          {/* Thread Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#626a9f]/15 bg-white/70 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="xl:hidden px-3 py-1 rounded-full bg-white border-2 border-[#1e2246] text-[10.5px] font-extrabold uppercase text-[#1e2246] cursor-pointer shrink-0"
              >
                ← Feed
              </button>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#454d82] truncate">
                Thread • {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setActivePost(null)}
              className="hidden xl:flex w-8 h-8 rounded-full bg-white hover:bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] font-bold items-center justify-center cursor-pointer"
              aria-label="Close thread"
            >
              ✕
            </button>
          </div>

          {/* Scrollable OP + Replies */}
          <div className="flex-1 overflow-y-auto ola-ch-scroll p-4 sm:p-5 space-y-4 select-text">
            {/* Original Post Card */}
            <div className="rounded-[1.6rem] bg-white/95 border-2 border-white shadow-sm p-4 sm:p-5 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-[#ffc749]" />
              {renderAuthorLine(activePost.author, activePost.created_at)}
              <h3 className="text-base sm:text-lg font-extrabold text-[#1e2246] mt-3 mb-2 leading-snug">
                {activePost.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#282d57] font-medium leading-relaxed whitespace-pre-wrap">
                {activePost.content}
              </p>

              <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#626a9f]/12">
                <button
                  type="button"
                  onClick={() => handleUpvote(activePost.id, 'post')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f4f6fc] hover:bg-[#fff3d1] border border-[#dfe2f2] hover:border-[#1e2246] text-xs font-extrabold text-[#1e2246] cursor-pointer"
                >
                  <span>▲</span>
                  <span>{activePost.upvote_count || 0} Upvotes</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteItem(activePost.id, 'post', e)}
                    className="text-[10.5px] font-extrabold uppercase text-[#c93f34] hover:underline cursor-pointer"
                  >
                    Delete Thread
                  </button>
                )}
              </div>
            </div>

            {/* Replies Stream */}
            <div className="space-y-3">
              {replies.length === 0 ? (
                <div className="text-center py-8 text-xs font-semibold text-[#626a9f]">
                  No replies yet. Be the first to answer!
                </div>
              ) : (
                replies.map((reply) => (
                  <div
                    key={reply.id}
                    className={`rounded-2xl p-4 transition-all ${
                      reply.is_teacher_approved
                        ? 'ola-ch-glass-gold'
                        : 'bg-white/90 border border-white shadow-sm'
                    }`}
                  >
                    {reply.is_teacher_approved && (
                      <div className="inline-flex items-center gap-1.5 bg-[#1e2246] text-[#ffc749] px-3 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider mb-2.5">
                        <span>🍎</span>
                        <span>Teacher Approved</span>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2 mb-2">
                      {renderAuthorLine(reply.author, reply.created_at)}
                      <button
                        type="button"
                        onClick={() => handleUpvote(reply.id, 'reply')}
                        className="px-2.5 py-1 rounded-full bg-[#f4f6fc] hover:bg-[#ffc749] border border-[#dfe2f2] text-[10.5px] font-extrabold text-[#1e2246] cursor-pointer shrink-0"
                      >
                        ▲ {reply.upvote_count || 0}
                      </button>
                    </div>

                    <div className="text-xs sm:text-sm text-[#282d57] font-medium leading-relaxed whitespace-pre-wrap">
                      {String(reply.content || '')
                        .split('\n')
                        .map((line, i) =>
                          line.startsWith('> ') ? (
                            <span
                              key={i}
                              className="block text-[11px] font-bold text-[#454d82] bg-[#fff3d1]/90 border-l-4 border-[#ffc749] px-2.5 py-1 rounded-lg mb-1.5"
                            >
                              {line.slice(2)}
                            </span>
                          ) : (
                            <React.Fragment key={i}>
                              {line}
                              <br />
                            </React.Fragment>
                          )
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-3 pt-2.5 border-t border-[#626a9f]/12">
                      <button
                        type="button"
                        onClick={() => {
                          const targetName = reply.author?.first_name || 'Member';
                          setNewReplyContent((prev) => `> Replying to @${targetName}\n\n${prev}`);
                          replyInputRef.current?.focus();
                        }}
                        className="text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] hover:text-[#1e2246] cursor-pointer"
                      >
                        ↩ Quote Reply
                      </button>

                      {isModerator && (
                        <button
                          type="button"
                          onClick={() => handleGoldenApple(reply.id, reply.is_teacher_approved)}
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border cursor-pointer ${
                            reply.is_teacher_approved
                              ? 'bg-white border-[#dfe2f2] text-[#4c5384]'
                              : 'bg-[#fff3d1] border-[#ffc749] text-[#1e2246] hover:bg-[#ffc749]'
                          }`}
                        >
                          🍎 {reply.is_teacher_approved ? 'Revoke' : 'Approve'}
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteItem(reply.id, 'reply', e)}
                          className="text-[10px] font-extrabold uppercase text-[#c93f34] hover:underline ml-auto cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
              <div ref={repliesEndRef} className="h-2" />
            </div>
          </div>

          {/* Inline Emoji Picker for Thread Replies */}
          {showEmojiPicker && (
            <div className="mx-3 mb-2 rounded-2xl bg-white/95 border-2 border-white shadow-lg p-3 z-30">
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#dfe2f2]">
                <div className="flex gap-1 overflow-x-auto ola-ch-no-scroll">
                  {Object.keys(EMOJI_CATEGORIES).map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setSelectedEmojiCategory(cat)}
                      className={`px-2.5 py-1 rounded-full text-[9.5px] font-extrabold uppercase shrink-0 whitespace-nowrap cursor-pointer ${
                        selectedEmojiCategory === cat ? 'bg-[#1e2246] text-[#ffc749]' : 'bg-[#f4f6fc] text-[#454d82]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(false)}
                  className="text-xs font-extrabold text-[#626a9f] shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-8 sm:grid-cols-10 gap-1 max-h-48 overflow-y-auto ola-ch-scroll">
                {EMOJI_CATEGORIES[selectedEmojiCategory].map((emoji, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => {
                      setNewReplyContent((prev) => prev + emoji);
                      replyInputRef.current?.focus();
                    }}
                    className="text-lg hover:scale-125 transition-transform p-1 rounded-lg hover:bg-[#fff3d1] cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Docked Reply Composer */}
          <div
            className="shrink-0 p-3 border-t border-[#626a9f]/15 bg-white/75 backdrop-blur-xl"
            style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <form onSubmit={handleCreateReply} className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => setShowEmojiPicker((v) => !v)}
                className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer ${
                  showEmojiPicker ? 'bg-[#ffc749] border-[#1e2246]' : 'bg-white border-white shadow-sm'
                }`}
                aria-label="Emoji picker"
              >
                <span className="text-base">😊</span>
              </button>

              <textarea
                ref={replyInputRef}
                rows={1}
                value={newReplyContent}
                onChange={(e) => setNewReplyContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleCreateReply(e);
                  }
                }}
                onInput={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(112, e.target.scrollHeight)}px`;
                }}
                placeholder={
                  activeChannel?.channel_type === 'debate'
                    ? 'Reply in English...'
                    : 'Write a helpful reply...'
                }
                className="flex-1 bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#1e2246] outline-none resize-none max-h-28 ola-ch-scroll"
              />

              <button
                type="submit"
                disabled={isSubmitting || !newReplyContent.trim()}
                aria-label="Send reply"
                className="ola-ch-btn-yellow w-10 h-10 rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer"
              >
                <svg className="w-4 h-4 translate-x-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                </svg>
              </button>
            </form>
          </div>
        </aside>
      )}

      {/* ==========================================
          RIGHT SLIDE-OVER INSPECTOR: CREATE CHANNEL (Admin)
      ========================================== */}
      {isAdmin && isChannelCreatorOpen && (
        <aside className="absolute inset-0 xl:static xl:w-96 z-30 bg-white/94 xl:bg-white/80 backdrop-blur-2xl border-l border-white/85 flex flex-col shrink-0 ola-ch-slide-in">
          <div className="px-5 py-4 border-b border-[#626a9f]/15 flex items-center justify-between gap-2 shrink-0">
            <div>
              <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-[#454d82] block">
                Forum Setup
              </span>
              <h3 className="text-sm font-extrabold text-[#1e2246]">Create Forum Channel</h3>
            </div>
            <button
              type="button"
              onClick={() => setIsChannelCreatorOpen(false)}
              className="w-8 h-8 rounded-full bg-white hover:bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] font-bold flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleCreateChannel} className="p-5 space-y-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                Channel Name
              </label>
              <input
                type="text"
                value={newChannelTitle}
                onChange={(e) => setNewChannelTitle(e.target.value)}
                placeholder="e.g. Grammar Questions"
                required
                className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#1e2246] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                Description
              </label>
              <input
                type="text"
                value={newChannelDesc}
                onChange={(e) => setNewChannelDesc(e.target.value)}
                placeholder="Ask anything about the rules of English"
                className="w-full bg-white border-2 border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#1e2246] outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                  Format
                </label>
                <select
                  value={newChannelType}
                  onChange={(e) => setNewChannelType(e.target.value)}
                  className="w-full bg-white border-2 border-[#dfe2f2] rounded-xl px-3 py-2 text-xs font-bold text-[#1e2246] outline-none cursor-pointer"
                >
                  <option value="qa">Q&amp;A (Bilingual)</option>
                  <option value="debate">Debate (EN Only)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#454d82] mb-1">
                  Target Level
                </label>
                <select
                  value={newChannelLevel}
                  onChange={(e) => setNewChannelLevel(e.target.value)}
                  className="w-full bg-white border-2 border-[#dfe2f2] rounded-xl px-3 py-2 text-xs font-bold text-[#1e2246] outline-none cursor-pointer"
                >
                  <option value="ALL">ALL Levels</option>
                  <option value="STAFF">STAFF Only</option>
                  <option value="A1">Level A1</option>
                  <option value="A2">Level A2</option>
                  <option value="B1">Level B1</option>
                  <option value="B2">Level B2</option>
                  <option value="C1">Level C1</option>
                  <option value="C2">Level C2</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="ola-ch-btn-yellow w-full py-3 rounded-full text-xs font-extrabold uppercase tracking-widest cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create Channel →'}
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}