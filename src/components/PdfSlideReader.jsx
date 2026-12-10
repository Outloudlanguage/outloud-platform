import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import SecurityWatermark, {
  buildWatermarkLines,
  formatWatermarkTimestamp,
  getDeviceSignature,
} from './SecurityWatermark';

const PDFJS_VERSION = '3.11.174';
const PDFJS_CDN_PRIMARY = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
const PDFJS_WORKER_PRIMARY = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;
const PDFJS_CDN_FALLBACK = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.js`;
const PDFJS_WORKER_FALLBACK = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.js`;

let pdfJsPromise = null;

function loadPdfJs() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser only'));
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfJsPromise) return pdfJsPromise;

  const injectScript = (src, workerSrc) =>
    new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('PDF engine did not initialize.'));
        }
      };
      script.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(script);
    });

  pdfJsPromise = injectScript(PDFJS_CDN_PRIMARY, PDFJS_WORKER_PRIMARY).catch(() =>
    injectScript(PDFJS_CDN_FALLBACK, PDFJS_WORKER_FALLBACK)
  );

  return pdfJsPromise;
}

const MAX_CACHE_ENTRIES = 16;

export default function PdfSlideReader({
  url = '',
  title = '',
  badge = '',
  heightClass = 'h-[72vh] min-h-[480px] max-h-[820px]',
  defaultPresent = false,
  onClosePresent,
}) {
  const cleanUrl = (url || '').trim();

  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [isLoadingDoc, setIsLoadingDoc] = useState(false);
  const [isRenderingPage, setIsRenderingPage] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [useFallbackIframe, setUseFallbackIframe] = useState(false);
  const [isPresentMode, setIsPresentMode] = useState(defaultPresent);
  const [isPageMenuOpen, setIsPageMenuOpen] = useState(false);
  const [jumpInput, setJumpInput] = useState('');
  const [stageBox, setStageBox] = useState({ width: 0, height: 0 });

  const stageRef = useRef(null);
  const displayCanvasRef = useRef(null);
  const pdfDocRef = useRef(null);
  const cacheRef = useRef(new Map());
  const renderIdRef = useRef(0);
  const touchStartRef = useRef(null);

  // Sync external defaultPresent prop if used inside a modal
  useEffect(() => {
    setIsPresentMode(defaultPresent);
  }, [defaultPresent]);

  // Measure the available stage cleanly on resize & Present toggle
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return undefined;

    const updateSize = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageBox((prev) =>
          Math.abs(prev.width - rect.width) > 4 || Math.abs(prev.height - rect.height) > 4
            ? { width: Math.floor(rect.width), height: Math.floor(rect.height) }
            : prev
        );
      }
    };

    updateSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    if (ro) ro.observe(node);
    window.addEventListener('resize', updateSize);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [isPresentMode, cleanUrl]);

  // Load PDF Document whenever URL changes
  useEffect(() => {
    let cancelled = false;
    setLoadError('');
    setUseFallbackIframe(false);
    setNumPages(0);
    setPageNum(1);
    setZoom(1);
    setIsPageMenuOpen(false);
    cacheRef.current.clear();

    if (pdfDocRef.current) {
      pdfDocRef.current.destroy?.();
      pdfDocRef.current = null;
    }

    if (!cleanUrl) return undefined;

    // Google Drive links cannot be fetched via canvas due to Google CORS rules
    if (cleanUrl.includes('drive.google.com') || cleanUrl.includes('docs.google.com')) {
      setUseFallbackIframe(true);
      return undefined;
    }

    setIsLoadingDoc(true);

    (async () => {
      try {
        const pdfjsLib = await loadPdfJs();
        if (cancelled) return;

        const loadingTask = pdfjsLib.getDocument({
          url: cleanUrl,
          withCredentials: false,
        });

        const doc = await loadingTask.promise;
        if (cancelled) {
          doc.destroy?.();
          return;
        }

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setPageNum(1);
      } catch (err) {
        if (cancelled) return;
        console.error('PdfSlideReader load error:', err);
        setLoadError(
          'Direct slide view was blocked (usually missing Cloudflare R2 CORS headers or an unreachable URL).'
        );
      } finally {
        if (!cancelled) setIsLoadingDoc(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cleanUrl]);

  // Render a single PDF page into a cached offscreen canvas
  const renderPageToCache = useCallback(async (targetPage, boxWidth, boxHeight, currentZoom) => {
    const doc = pdfDocRef.current;
    if (!doc || !boxWidth || !boxHeight) return null;

    const padX = boxWidth < 520 ? 16 : 36;
    const padY = 20;
    const availW = Math.max(200, boxWidth - padX);
    const availH = Math.max(200, boxHeight - padY);

    const cacheKey = `${targetPage}_${Math.round(availW / 8)}_${Math.round(availH / 8)}_${currentZoom.toFixed(2)}`;
    const existing = cacheRef.current.get(cacheKey);
    if (existing) return existing;

    const page = await doc.getPage(targetPage);
    const baseViewport = page.getViewport({ scale: 1 });
    const fitScale = Math.min(availW / baseViewport.width, availH / baseViewport.height);
    const cssScale = Math.max(0.25, fitScale * currentZoom);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const viewport = page.getViewport({ scale: cssScale * dpr });
    const cssWidth = Math.floor(baseViewport.width * cssScale);
    const cssHeight = Math.floor(baseViewport.height * cssScale);

    const offscreen = document.createElement('canvas');
    offscreen.width = Math.floor(viewport.width);
    offscreen.height = Math.floor(viewport.height);
    const offCtx = offscreen.getContext('2d', { alpha: false });
    offCtx.fillStyle = '#ffffff';
    offCtx.fillRect(0, 0, offscreen.width, offscreen.height);

    await page.render({ canvasContext: offCtx, viewport }).promise;

    // Stamp ultra-faint traceable watermark onto slide pixels for non-admin users
    const wmUser = !window.__OLA_IS_ADMIN__ ? window.__OLA_WATERMARK_USER__ : null;
    const wmLines = wmUser
      ? buildWatermarkLines(wmUser, formatWatermarkTimestamp(), getDeviceSignature())
      : null;

    if (Array.isArray(wmLines) && wmLines.length > 0) {
      offCtx.save();
      const baseFont = Math.max(9, Math.round(offscreen.width * 0.011));
      offCtx.font = `600 ${baseFont}px Montserrat, Arial, sans-serif`;
      offCtx.textAlign = 'center';
      offCtx.textBaseline = 'middle';
      offCtx.fillStyle = 'rgba(30, 34, 70, 0.038)';

      const stepX = Math.max(320, Math.round(offscreen.width * 0.56));
      const stepY = Math.max(220, Math.round(offscreen.height * 0.36));

      for (let y = -stepY; y < offscreen.height + stepY; y += stepY) {
        for (let x = -stepX; x < offscreen.width + stepX; x += stepX) {
          offCtx.save();
          offCtx.translate(x, y);
          offCtx.rotate((-24 * Math.PI) / 180);
          wmLines.forEach((line, idx) => {
            offCtx.fillText(line, 0, (idx - 1) * (baseFont * 1.38));
          });
          offCtx.restore();
        }
      }
      offCtx.restore();
    }

    const entry = { canvas: offscreen, cssWidth, cssHeight };
    if (cacheRef.current.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cacheRef.current.keys().next().value;
      cacheRef.current.delete(oldestKey);
    }
    cacheRef.current.set(cacheKey, entry);
    return entry;
  }, []);

  // Paint active page + silently pre-cache neighbors for 0ms flips
  useEffect(() => {
    if (!numPages || !stageBox.width || !stageBox.height || useFallbackIframe) return undefined;

    const currentRenderId = ++renderIdRef.current;
    let prefetchTimer = null;

    (async () => {
      setIsRenderingPage(true);
      try {
        const entry = await renderPageToCache(pageNum, stageBox.width, stageBox.height, zoom);
        if (!entry || currentRenderId !== renderIdRef.current) return;

        const targetCanvas = displayCanvasRef.current;
        if (targetCanvas) {
          targetCanvas.width = entry.canvas.width;
          targetCanvas.height = entry.canvas.height;
          targetCanvas.style.width = `${entry.cssWidth}px`;
          targetCanvas.style.height = `${entry.cssHeight}px`;
          const ctx = targetCanvas.getContext('2d', { alpha: false });
          ctx.drawImage(entry.canvas, 0, 0);
        }
      } catch (err) {
        if (currentRenderId === renderIdRef.current) {
          console.error('PdfSlideReader page render error:', err);
        }
      } finally {
        if (currentRenderId === renderIdRef.current) {
          setIsRenderingPage(false);
        }
      }

      // Quietly pre-render next & previous pages in the background
      prefetchTimer = setTimeout(() => {
        if (currentRenderId !== renderIdRef.current) return;
        if (pageNum < numPages) {
          renderPageToCache(pageNum + 1, stageBox.width, stageBox.height, zoom).catch(() => {});
        }
        if (pageNum > 1) {
          renderPageToCache(pageNum - 1, stageBox.width, stageBox.height, zoom).catch(() => {});
        }
      }, 80);
    })();

    return () => {
      if (prefetchTimer) clearTimeout(prefetchTimer);
    };
  }, [numPages, pageNum, stageBox.width, stageBox.height, zoom, useFallbackIframe, renderPageToCache]);

  // Navigation Helpers
  const goToPage = useCallback(
    (target) => {
      if (!numPages) return;
      const clamped = Math.max(1, Math.min(numPages, target));
      setPageNum(clamped);
      setIsPageMenuOpen(false);
    },
    [numPages]
  );

  const goPrev = useCallback(() => goToPage(pageNum - 1), [goToPage, pageNum]);
  const goNext = useCallback(() => goToPage(pageNum + 1), [goToPage, pageNum]);

  const handleTogglePresent = useCallback(() => {
    setIsPageMenuOpen(false);
    setZoom(1);
    if (isPresentMode && typeof onClosePresent === 'function' && defaultPresent) {
      onClosePresent();
    } else {
      setIsPresentMode((prev) => !prev);
    }
  }, [isPresentMode, onClosePresent, defaultPresent]);

  // Keyboard Navigation (Left / Right / Escape)
  useEffect(() => {
    if (!numPages || useFallbackIframe) return undefined;

    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        if (isPageMenuOpen) {
          setIsPageMenuOpen(false);
        } else if (isPresentMode) {
          handleTogglePresent();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [numPages, useFallbackIframe, goNext, goPrev, isPageMenuOpen, isPresentMode, handleTogglePresent]);

  // Touch Swipe Navigation on Mobile/iPad (when fit to page)
  const handleTouchStart = (e) => {
    if (zoom > 1.01 || e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current || zoom > 1.01) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const handleDirectJumpSubmit = (e) => {
    e.preventDefault();
    const parsed = parseInt(jumpInput, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
      setJumpInput('');
    }
  };

  if (!cleanUrl) return null;

  const wrapperClasses = isPresentMode
    ? 'fixed inset-0 z-[9999] flex flex-col select-none font-montserrat overflow-hidden'
    : `relative w-full ${heightClass} rounded-[1.85rem] flex flex-col select-none font-montserrat overflow-hidden border-2 border-white shadow-[0_20px_42px_-18px_rgba(55,63,118,0.22)]`;

  const ambientBgStyle = {
    background: 'linear-gradient(135deg, #fdebc0 0%, #f6eff5 45%, #e5e8fa 78%, #d9dff8 100%)',
  };

  const isAdminUser = typeof window !== 'undefined' && Boolean(window.__OLA_IS_ADMIN__);

  const readerContent = (
    <div
      className={`${wrapperClasses}${isAdminUser ? '' : ' ola-pdf-protected'}`}
      style={
        isAdminUser
          ? ambientBgStyle
          : { ...ambientBgStyle, WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }
      }
      onContextMenu={(e) => {
        if (!window.__OLA_IS_ADMIN__) e.preventDefault();
      }}
      onDragStart={(e) => {
        if (!window.__OLA_IS_ADMIN__) e.preventDefault();
      }}
    >
      {!isAdminUser && <style>{`@media print { .ola-pdf-protected { display: none !important; } }`}</style>}
      {/* Subtle Architectural Dot Pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-60"
        style={{
          backgroundImage: 'radial-gradient(rgba(82, 91, 146, 0.2) 1.5px, transparent 1.5px)',
          backgroundSize: '26px 26px',
        }}
      />

      {/* SLIM TOP BAR (Only shown when Title/Badge or Present Exit is active) */}
      {(title || badge || isPresentMode) && (
        <div className="relative z-20 shrink-0 px-3.5 sm:px-5 pt-3 pb-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {badge && (
              <span className="px-2.5 py-1 rounded-full bg-[#1e2246] text-[#ffc749] text-[9.5px] font-extrabold uppercase tracking-widest shrink-0">
                {badge}
              </span>
            )}
            {title && (
              <span className="text-xs sm:text-sm font-extrabold text-[#1e2246] truncate bg-white/75 backdrop-blur-md border border-white px-3 py-1 rounded-full">
                {title}
              </span>
            )}
          </div>

          {isPresentMode && (
            <button
              type="button"
              onClick={handleTogglePresent}
              className="px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-[#ffc749] border-2 border-[#1e2246] shadow-[0_2px_0_#1e2246] text-[#1e2246] text-[10.5px] font-extrabold uppercase tracking-wider cursor-pointer shrink-0 transition-all"
            >
              ✕ Exit Present
            </button>
          )}
        </div>
      )}

      {/* ISOLATED SINGLE-PAGE STAGE */}
      <div
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`relative z-10 flex-1 min-h-0 w-full flex ${
          zoom > 1.01 ? 'overflow-auto items-start justify-start p-4' : 'overflow-hidden items-center justify-center p-2.5 sm:p-4'
        }`}
      >
        {useFallbackIframe ? (
          <div className="relative w-full h-full rounded-2xl overflow-hidden">
            <iframe
              src={
                cleanUrl.includes('google.com')
                  ? cleanUrl.replace('/view', '/preview')
                  : `${cleanUrl}#page=${pageNum}&toolbar=0&navpanes=0`
              }
              title={title || 'PDF Viewer'}
              className="w-full h-full rounded-2xl bg-white border-2 border-white shadow-md"
            />
            <SecurityWatermark scoped />
          </div>
        ) : loadError ? (
          <div className="max-w-md w-full bg-white/90 backdrop-blur-xl border-2 border-white rounded-3xl p-6 text-center shadow-lg space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[#fff2f1] text-[#c93f34] border border-[#ee665b]/40 text-[10px] font-extrabold uppercase tracking-widest">
              CORS / Network Notice
            </span>
            <p className="text-xs sm:text-sm font-bold text-[#1e2246] leading-relaxed">{loadError}</p>
            <p className="text-[11px] font-medium text-[#4c5384] leading-relaxed">
              Add a CORS rule allowing GET requests in your Cloudflare R2 bucket settings for instant single-page slide switching.
            </p>
            <button
              type="button"
              onClick={() => setUseFallbackIframe(true)}
              className="px-5 py-2.5 rounded-full bg-[#ffc749] border-2 border-[#1e2246] shadow-[0_3px_0_#1e2246] text-[#1e2246] text-[11px] font-extrabold uppercase tracking-wider cursor-pointer"
            >
              Open Standard Viewer
            </button>
          </div>
        ) : isLoadingDoc ? (
          <div className="flex flex-col items-center justify-center gap-3 bg-white/80 backdrop-blur-xl border-2 border-white rounded-3xl px-8 py-7 shadow-md">
            <div className="w-8 h-8 border-4 border-[#626a9f] border-t-[#ffc749] rounded-full animate-spin" />
            <span className="text-[10.5px] font-extrabold uppercase tracking-widest text-[#454d82]">
              Preparing Slide Deck...
            </span>
          </div>
        ) : (
          <div
            onContextMenu={(e) => {
              if (!window.__OLA_IS_ADMIN__) e.preventDefault();
            }}
            onDragStart={(e) => {
              if (!window.__OLA_IS_ADMIN__) e.preventDefault();
            }}
            style={
              isAdminUser
                ? undefined
                : { WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }
            }
            className={`relative rounded-2xl bg-white p-1.5 sm:p-2 shadow-[0_22px_48px_-16px_rgba(30,34,70,0.3)] border-2 border-white transition-opacity duration-150 select-none ${
              zoom > 1.01 ? 'm-auto' : ''
            }`}
          >
            <canvas
              ref={displayCanvasRef}
              draggable={isAdminUser}
              style={isAdminUser ? undefined : { WebkitUserDrag: 'none', WebkitTouchCallout: 'none' }}
              className={`block rounded-xl ${isAdminUser ? '' : 'select-none pointer-events-none'}`}
            />
            {!isAdminUser && (
              <div
                aria-hidden="true"
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                className="absolute inset-0 z-10 rounded-2xl bg-transparent"
              />
            )}
            {isRenderingPage && (
              <div className="absolute top-3 right-3 z-20 w-5 h-5 border-2 border-[#626a9f]/30 border-t-[#1e2246] rounded-full animate-spin bg-white/80" />
            )}
          </div>
        )}
      </div>

      {/* SINGLE COMPACT FLOATING GLASS CONTROL DOCK */}
      {!useFallbackIframe && numPages > 0 && (
        <div
          className="relative z-30 shrink-0 px-3 pb-3 pt-1 flex justify-center"
          style={{ paddingBottom: isPresentMode ? 'calc(0.9rem + env(safe-area-inset-bottom, 0px))' : '0.85rem' }}
        >
          {/* Direct Page Jump Grid Popover */}
          {isPageMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsPageMenuOpen(false)} />
              <div className="absolute bottom-[calc(100%+4px)] left-1/2 -translate-x-1/2 z-20 w-[290px] sm:w-[340px] max-w-[92vw] bg-white/95 backdrop-blur-2xl border-2 border-[#1e2246] rounded-3xl p-3.5 shadow-[0_20px_42px_-12px_rgba(30,34,70,0.38)]">
                <div className="flex items-center justify-between mb-2.5 px-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#454d82]">
                    Jump to Page ({numPages} total)
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsPageMenuOpen(false)}
                    className="text-xs font-extrabold text-[#626a9f] hover:text-[#1e2246] cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5 max-h-44 overflow-y-auto p-0.5">
                  {Array.from({ length: numPages }, (_, idx) => {
                    const n = idx + 1;
                    const active = n === pageNum;
                    return (
                      <button
                        type="button"
                        key={n}
                        onClick={() => goToPage(n)}
                        className={`h-9 rounded-xl text-xs font-extrabold transition-all cursor-pointer border-2 ${
                          active
                            ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246] shadow-sm'
                            : 'bg-[#f4f6fc] text-[#1e2246] border-transparent hover:bg-[#fff3d1] hover:border-[#ffc749]'
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>

                {numPages > 12 && (
                  <form onSubmit={handleDirectJumpSubmit} className="mt-2.5 pt-2.5 border-t border-[#dfe2f2] flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={numPages}
                      value={jumpInput}
                      onChange={(e) => setJumpInput(e.target.value)}
                      placeholder={`Go to 1–${numPages}...`}
                      className="flex-1 bg-[#f4f6fc] border border-[#dfe2f2] focus:border-[#1e2246] rounded-xl px-3 py-1.5 text-xs font-bold text-[#1e2246] outline-none"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-xl bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] text-[10.5px] font-extrabold uppercase cursor-pointer"
                    >
                      Go
                    </button>
                  </form>
                )}
              </div>
            </>
          )}

          {/* Sleek Translucent Pill Bar */}
          <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-white/88 backdrop-blur-2xl border-2 border-white shadow-[0_14px_32px_-10px_rgba(30,34,70,0.28),inset_0_2px_2px_#ffffff] rounded-full px-2 py-1.5 max-w-full">
            {/* Prev Page */}
            <button
              type="button"
              onClick={goPrev}
              disabled={pageNum <= 1}
              aria-label="Previous page"
              className="h-9 px-3 sm:px-3.5 rounded-full bg-white hover:bg-[#f2f4fc] border-2 border-[#1e2246] text-[#1e2246] text-[11px] font-extrabold uppercase tracking-wider disabled:opacity-30 cursor-pointer inline-flex items-center gap-1 transition-all active:scale-95"
            >
              <span>←</span>
              <span className="hidden sm:inline">Prev</span>
            </button>

            {/* Page Jump Selector Trigger */}
            <button
              type="button"
              onClick={() => setIsPageMenuOpen((v) => !v)}
              className={`h-9 px-3.5 sm:px-4 rounded-full text-xs font-extrabold tracking-wide cursor-pointer inline-flex items-center gap-1.5 transition-colors border-2 ${
                isPageMenuOpen
                  ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246]'
                  : 'bg-[#f4f6fc] hover:bg-[#fff3d1] text-[#1e2246] border-transparent'
              }`}
              title="Jump directly to any page"
            >
              <span>
                {pageNum} <span className="opacity-55">/</span> {numPages}
              </span>
              <svg className="w-3 h-3 opacity-75" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Next Page (Gold Keycap) */}
            <button
              type="button"
              onClick={goNext}
              disabled={pageNum >= numPages}
              aria-label="Next page"
              className="h-9 px-3.5 sm:px-4 rounded-full bg-gradient-to-b from-[#ffd66b] to-[#ffc749] border-2 border-[#1e2246] shadow-[0_2px_0_#1e2246] text-[#1e2246] text-[11px] font-extrabold uppercase tracking-wider disabled:opacity-30 cursor-pointer inline-flex items-center gap-1 transition-all active:translate-y-0.5"
            >
              <span className="hidden sm:inline">Next</span>
              <span>→</span>
            </button>

            <span className="hidden sm:block w-px h-5 bg-[#626a9f]/25 mx-0.5" />

            {/* Compact Zoom Controls (Desktop / Tablet) */}
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                disabled={zoom <= 0.75}
                className="w-8 h-8 rounded-full bg-white hover:bg-[#f2f4fc] border border-[#dfe2f2] text-[#1e2246] font-extrabold text-sm disabled:opacity-30 cursor-pointer"
                title="Zoom out"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="px-2 h-8 rounded-full hover:bg-[#f2f4fc] text-[10.5px] font-extrabold text-[#454d82] cursor-pointer"
                title="Reset to Fit"
              >
                {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
                disabled={zoom >= 2.25}
                className="w-8 h-8 rounded-full bg-white hover:bg-[#f2f4fc] border border-[#dfe2f2] text-[#1e2246] font-extrabold text-sm disabled:opacity-30 cursor-pointer"
                title="Zoom in"
              >
                +
              </button>
            </div>

            <span className="w-px h-5 bg-[#626a9f]/25 mx-0.5" />

            {/* Clean Screen-Share Present Toggle */}
            <button
              type="button"
              onClick={handleTogglePresent}
              className={`h-9 px-3 rounded-full border-2 text-[10.5px] font-extrabold uppercase tracking-wider cursor-pointer inline-flex items-center gap-1 transition-colors ${
                isPresentMode
                  ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246]'
                  : 'bg-white hover:bg-[#1e2246] text-[#1e2246] hover:text-[#ffc749] border-[#1e2246]'
              }`}
              title={isPresentMode ? 'Exit clean screen-share view' : 'Expand for live screen sharing'}
            >
              <span>{isPresentMode ? '✕' : '⤢'}</span>
              <span className="hidden md:inline">{isPresentMode ? 'Exit' : 'Present'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (isPresentMode && typeof document !== 'undefined') {
    return createPortal(readerContent, document.body);
  }

  return readerContent;
}