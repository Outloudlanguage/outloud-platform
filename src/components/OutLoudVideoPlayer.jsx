import React, { useState, useEffect, useRef, useCallback } from 'react';
import { OutLoudIcon } from './OutLoudBrand';
import SecurityWatermark from './SecurityWatermark';

const SPEED_OPTIONS = [0.75, 1, 1.25];

const extractEmbedUrl = (rawInput) => {
  if (!rawInput || typeof rawInput !== 'string') return '';
  let url = rawInput.trim();
  if (url.includes('<iframe') && url.includes('src=')) {
    const match = url.match(/src=["'](.*?)["']/);
    if (match && match[1]) url = match[1].trim();
  }

  // Cloudflare Stream: transparent letterbox + OutLoud gold controls
  if (/cloudflarestream\.com|videodelivery\.net/i.test(url)) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set('letterboxColor', 'transparent');
      parsed.searchParams.set('primaryColor', '#ffc749');
      return parsed.toString();
    } catch {
      const sep = url.includes('?') ? '&' : '?';
      return `${url}${sep}letterboxColor=transparent&primaryColor=%23ffc749`;
    }
  }

  return url;
};

const isDirectVideoUrl = (url) => {
  if (!url) return false;
  const cleanPath = url.split('?')[0].split('#')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogg)$/.test(cleanPath);
};

const formatTime = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export default function OutLoudVideoPlayer({
  url = '',
  title = 'Lesson Video',
  badge = '',
  poster = '',
  onEnded,
  onFirstPlay,
  strictPrep = false,
  showWatermark = true,
}) {
  const resolvedUrl = extractEmbedUrl(url);
  const directVideo = isDirectVideoUrl(resolvedUrl);
  const isStrict = Boolean(strictPrep && !(typeof window !== 'undefined' && window.__OLA_IS_ADMIN__));

  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hideTimerRef = useRef(null);
  const maxWatchedRef = useRef(0);
  const completedFiredRef = useRef(false);
  const firstPlayFiredRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [videoError, setVideoError] = useState('');

  // Reset player state when video URL changes
  useEffect(() => {
    setIsPlaying(false);
    setHasStarted(false);
    setIsBuffering(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);
    setPlaybackRate(1);
    setShowControls(true);
    setVideoError('');
    maxWatchedRef.current = 0;
    completedFiredRef.current = false;
    firstPlayFiredRef.current = false;
  }, [resolvedUrl]);

  // Listen for iframe player completion (Cloudflare Stream / Bunny embeds)
  useEffect(() => {
    if (directVideo || typeof onEnded !== 'function') return undefined;
    const onMsg = (e) => {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (data && (data.event === 'ended' || data.type === 'ended' || data.event === 'videoEnded')) {
          if (!completedFiredRef.current) {
            completedFiredRef.current = true;
            onEnded();
          }
        }
      } catch (_err) {}
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [directVideo, onEnded]);

  // Sync Fullscreen state across Chrome & Safari
  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      setIsFullscreen(Boolean(fsEl && containerRef.current && fsEl === containerRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setShowControls(true);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setShowControls(false);
      }
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      const p = v.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          setVideoError('Tap play again to start the video.');
        });
      }
      scheduleHideControls();
    } else {
      v.pause();
      setShowControls(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    }
  }, [scheduleHideControls]);

  const skipBy = useCallback(
    (delta) => {
      const v = videoRef.current;
      if (!v || !Number.isFinite(v.duration)) return;
      const maxAllowed = isStrict ? Math.min(v.duration, maxWatchedRef.current) : v.duration;
      const target = v.currentTime + delta;
      v.currentTime = Math.max(0, Math.min(delta > 0 ? maxAllowed : v.duration, target));
      setCurrentTime(v.currentTime);
      scheduleHideControls();
    },
    [scheduleHideControls, isStrict]
  );

  const handleSeek = (e) => {
    const v = videoRef.current;
    const rawTime = parseFloat(e.target.value);
    if (!v || Number.isNaN(rawTime)) return;
    const nextTime = isStrict ? Math.min(rawTime, maxWatchedRef.current) : rawTime;
    v.currentTime = nextTime;
    setCurrentTime(nextTime);
    scheduleHideControls();
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !v.muted;
    v.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && v.volume === 0) {
      v.volume = 0.8;
      setVolume(0.8);
    }
  };

  const handleVolumeChange = (e) => {
    const v = videoRef.current;
    const nextVol = parseFloat(e.target.value);
    if (!v || Number.isNaN(nextVol)) return;
    v.volume = nextVol;
    v.muted = nextVol === 0;
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
  };

  const cycleSpeed = () => {
    if (isStrict) return;
    const v = videoRef.current;
    if (!v) return;
    const idx = SPEED_OPTIONS.indexOf(playbackRate);
    const nextSpeed = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    v.playbackRate = nextSpeed;
    setPlaybackRate(nextSpeed);
    scheduleHideControls();
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    const v = videoRef.current;
    if (!container) return;

    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      return;
    }

    if (container.requestFullscreen) {
      container.requestFullscreen().catch(() => {});
    } else if (container.webkitRequestFullscreen) {
      container.webkitRequestFullscreen();
    } else if (v && typeof v.webkitEnterFullscreen === 'function') {
      // iPhone Safari native video fullscreen fallback
      v.webkitEnterFullscreen();
    }
  };

  const handleKeyDown = (e) => {
    if (!directVideo) return;
    if (e.key === ' ' || e.key === 'k') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      skipBy(-5);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      skipBy(5);
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggleMute();
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      toggleFullscreen();
    }
  };

  if (!resolvedUrl) return null;

  // =========================================================================
  // 1. IFRAME FALLBACK (Cloudflare Stream / Bunny.net / Embedded Streams)
  // =========================================================================
  if (!directVideo) {
    const isBunnyEmbed = /mediadelivery\.net/i.test(resolvedUrl);
    return (
      <div className="relative w-full rounded-[1.5rem] overflow-hidden bg-transparent flex items-center justify-center">
        <iframe
          src={resolvedUrl}
          title={title}
          allowTransparency="true"
          className={`border-0 rounded-[1.15rem] bg-transparent ${
            isBunnyEmbed
              ? 'w-full max-w-[740px] aspect-[4/3] mx-auto shadow-md'
              : 'w-full aspect-video shadow-md'
          }`}
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
          allowFullScreen
        />
        {showWatermark && <SecurityWatermark scoped tone="dark" />}
      </div>
    );
  }

  // =========================================================================
  // 2. CUSTOM OUTLOUD BACKLIT GLASS PLAYER (Direct R2 MP4 / WebM)
  // =========================================================================
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying) setShowControls(false);
      }}
      onContextMenu={(e) => {
        if (!window.__OLA_IS_ADMIN__) e.preventDefault();
      }}
      className={`relative w-full overflow-hidden bg-[#141733] select-none outline-none font-montserrat group ${
        isFullscreen
          ? 'h-full flex items-center justify-center rounded-none'
          : 'aspect-video rounded-[1.5rem] border-2 border-white shadow-[0_20px_44px_-16px_rgba(30,34,70,0.38),0_0_24px_rgba(255,199,73,0.18)]'
      }`}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        src={resolvedUrl}
        poster={poster || undefined}
        playsInline
        preload="metadata"
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        onClick={togglePlay}
        onPlay={() => {
          setIsPlaying(true);
          setHasStarted(true);
          setVideoError('');
          if (isStrict && videoRef.current && videoRef.current.playbackRate !== 1) {
            videoRef.current.playbackRate = 1;
            setPlaybackRate(1);
          }
          if (!firstPlayFiredRef.current && typeof onFirstPlay === 'function') {
            firstPlayFiredRef.current = true;
            onFirstPlay();
          }
          scheduleHideControls();
        }}
        onPause={() => {
          setIsPlaying(false);
          setShowControls(true);
        }}
        onRateChange={(e) => {
          if (isStrict && e.currentTarget.playbackRate !== 1) {
            e.currentTarget.playbackRate = 1;
            setPlaybackRate(1);
          }
        }}
        onSeeking={(e) => {
          const v = e.currentTarget;
          if (isStrict && v.currentTime > maxWatchedRef.current + 0.5) {
            v.currentTime = maxWatchedRef.current;
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          setShowControls(true);
          if (!completedFiredRef.current && typeof onEnded === 'function') {
            completedFiredRef.current = true;
            onEnded();
          }
        }}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onCanPlay={() => setIsBuffering(false)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (isStrict) {
            if (v.currentTime <= maxWatchedRef.current + 1.5) {
              maxWatchedRef.current = Math.max(maxWatchedRef.current, v.currentTime);
            } else {
              v.currentTime = maxWatchedRef.current;
            }
            if (v.duration > 0 && maxWatchedRef.current >= v.duration * 0.96 && !completedFiredRef.current) {
              completedFiredRef.current = true;
              if (typeof onEnded === 'function') onEnded();
            }
          }
          setCurrentTime(v.currentTime || 0);
          if (v.buffered && v.buffered.length > 0) {
            setBufferedEnd(v.buffered.end(v.buffered.length - 1));
          }
        }}
        onError={() => {
          setIsBuffering(false);
          setVideoError('Could not load this video. Check that the R2 URL is public and valid.');
        }}
        className="w-full h-full object-contain bg-[#141733] cursor-pointer"
      />

      {/* Ultra-faint forensic watermark inside Lesson Videos & Fullscreen */}
      {(showWatermark || isFullscreen) && <SecurityWatermark scoped tone="dark" />}

      {/* Top Brand Pill (fades cleanly while watching) */}
      <div
        className={`pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2 transition-opacity duration-300 z-20 ${
          showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1e2246]/75 backdrop-blur-xl border border-white/25 text-white shadow-md">
          <OutLoudIcon className="w-5 h-5 shrink-0" backlit={false} />
          <span className="text-[10.5px] font-extrabold uppercase tracking-wider truncate max-w-[180px] sm:max-w-xs">
            {title}
          </span>
          {badge && (
            <span className="text-[9px] font-extrabold uppercase tracking-widest bg-[#ffc749] text-[#1e2246] px-2 py-0.5 rounded-full">
              {badge}
            </span>
          )}
        </div>

        {playbackRate !== 1 && (
          <span className="px-2.5 py-1 rounded-full bg-[#ffc749] text-[#1e2246] border border-[#1e2246] text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
            {playbackRate}x Speed
          </span>
        )}
      </div>

      {/* Buffering Spinner */}
      {isBuffering && !videoError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20 bg-[#141733]/25">
          <div className="w-12 h-12 rounded-full border-4 border-white/30 border-t-[#ffc749] animate-spin" />
        </div>
      )}

      {/* Error State */}
      {videoError && (
        <div className="absolute inset-0 flex items-center justify-center p-4 z-30 bg-[#141733]/85 backdrop-blur-md">
          <div className="bg-white/95 border-2 border-white rounded-3xl p-5 max-w-sm text-center shadow-xl">
            <span className="inline-block px-3 py-1 rounded-full bg-[#fff2f1] text-[#c93f34] text-[10px] font-extrabold uppercase tracking-widest mb-2">
              Video Notice
            </span>
            <p className="text-xs sm:text-sm font-bold text-[#1e2246] mb-3">{videoError}</p>
            <button
              type="button"
              onClick={() => {
                setVideoError('');
                videoRef.current?.load();
                togglePlay();
              }}
              className="px-5 py-2 rounded-full bg-[#ffc749] border-2 border-[#1e2246] shadow-[0_3px_0_#1e2246] text-[#1e2246] text-[11px] font-extrabold uppercase tracking-wider cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Center Tactile Backlit Play Button (shown when paused / before first play) */}
      {!isPlaying && !isBuffering && !videoError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 flex items-center justify-center z-20 cursor-pointer bg-gradient-to-t from-[#141733]/55 via-transparent to-[#141733]/20 transition-opacity"
        >
          <span className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute -inset-4 rounded-full blur-2xl opacity-80"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,199,73,0.75) 0%, rgba(255,255,255,0.35) 55%, transparent 100%)',
              }}
            />
            <span className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-b from-[#ffd66b] to-[#ffc749] border-[3px] border-[#1e2246] shadow-[0_5px_0_#1e2246,0_14px_30px_rgba(255,199,73,0.5)] flex items-center justify-center text-[#1e2246] transition-transform duration-150 hover:scale-105 active:scale-95">
              <svg className="w-7 h-7 sm:w-9 sm:h-9 translate-x-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
            </span>
          </span>
        </button>
      )}

      {/* Bottom Floating Glass Control Dock */}
      {!videoError && (hasStarted || showControls) && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3.5 sm:left-3.5 sm:right-3.5 z-30 transition-all duration-250 ${
            showControls || !isPlaying
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
        >
          <div className="bg-[#1e2246]/82 backdrop-blur-2xl border border-white/25 rounded-2xl px-3 py-2.5 sm:px-4 sm:py-2.5 shadow-[0_14px_32px_-8px_rgba(14,17,38,0.65)] flex flex-col gap-2">
            {/* Custom Gold Scrub Bar */}
            <div className="relative w-full h-4 flex items-center group/bar">
              <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden relative">
                <div
                  className="absolute inset-y-0 left-0 bg-white/35 rounded-full"
                  style={{ width: `${bufferedPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ffd66b] to-[#ffc749] rounded-full"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                aria-label="Video timeline"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-3.5 h-3.5 rounded-full bg-[#ffc749] border-2 border-[#1e2246] shadow-md -translate-x-1/2 transition-transform group-hover/bar:scale-125"
                style={{ left: `${progressPct}%` }}
              />
            </div>

            {/* Controls Row */}
            <div className="flex items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Play / Pause */}
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#ffc749] hover:bg-[#ffd66b] text-[#1e2246] border-2 border-[#1e2246] flex items-center justify-center cursor-pointer transition-transform active:scale-95 shrink-0"
                >
                  {isPlaying ? (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 translate-x-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  )}
                </button>

                {/* -10s / +10s Quick Dialogue Replay */}
                <button
                  type="button"
                  onClick={() => skipBy(-10)}
                  title="Rewind 10 seconds"
                  className="px-2 h-8 rounded-full bg-white/12 hover:bg-white/25 text-[10px] font-extrabold tracking-wide cursor-pointer transition-colors"
                >
                  -10s
                </button>
                {!isStrict && (
                  <button
                    type="button"
                    onClick={() => skipBy(10)}
                    title="Forward 10 seconds"
                    className="hidden sm:inline-flex items-center px-2 h-8 rounded-full bg-white/12 hover:bg-white/25 text-[10px] font-extrabold tracking-wide cursor-pointer transition-colors"
                  >
                    +10s
                  </button>
                )}

                {/* Time Readout */}
                <span className="text-[10.5px] sm:text-xs font-bold tabular-nums text-white/90 pl-1">
                  {formatTime(currentTime)} <span className="text-white/45">/</span> {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Playback Speed Pill (Locked to 1x during mandatory first-watch prep) */}
                {isStrict ? (
                  <span
                    title="Locked to 1x during required prep watch"
                    className="px-2.5 h-8 rounded-full text-[10px] font-extrabold tracking-wider inline-flex items-center bg-[#ffc749]/20 text-[#ffc749] border border-[#ffc749]/40"
                  >
                    1x Lock
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    title="Change playback speed"
                    className={`px-2.5 h-8 rounded-full text-[10.5px] font-extrabold tracking-wider cursor-pointer transition-colors border ${
                      playbackRate !== 1
                        ? 'bg-[#ffc749] text-[#1e2246] border-[#1e2246]'
                        : 'bg-white/12 hover:bg-white/25 text-white border-white/15'
                    }`}
                  >
                    {playbackRate}x
                  </button>
                )}

                {/* Mute + Desktop Volume */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    {isMuted || volume === 0 ? (
                      <svg className="w-4 h-4 text-[#ee665b]" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M16.5 12A4.5 4.5 0 0014 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0021 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 003.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                      </svg>
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    aria-label="Volume"
                    className="hidden md:block w-16 accent-[#ffc749] cursor-pointer"
                  />
                </div>

                {/* Fullscreen */}
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isFullscreen ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 9L4 4m0 0v5m0-5h5m6 5l5-5m0 0h-5m5 0v5M9 15l-5 5m0 0h5m-5 0v-5m11 0l5 5m0 0v-5m0 5h-5" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4h4m8 0h4v4m0 8v4h-4M8 20H4v-4" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}