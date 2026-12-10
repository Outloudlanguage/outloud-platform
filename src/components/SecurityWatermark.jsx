import React, { useState, useEffect, useRef } from 'react';

export function getDeviceSignature() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'Unknown Device';

  const ua = navigator.userAgent || '';
  const platform = navigator.userAgentData?.platform || navigator.platform || '';

  let os = 'Unknown OS';
  if (/iPhone/i.test(ua)) {
    os = 'iPhone iOS';
  } else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    os = 'iPadOS';
  } else if (/Android/i.test(ua)) {
    os = 'Android';
  } else if (/Win/i.test(platform) || /Windows/i.test(ua)) {
    os = 'Windows';
  } else if (/Mac/i.test(platform) || /Macintosh/i.test(ua)) {
    os = 'macOS';
  } else if (/CrOS/i.test(ua)) {
    os = 'ChromeOS';
  } else if (/Linux/i.test(platform) || /Linux/i.test(ua)) {
    os = 'Linux';
  }

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
  else if (/CriOS|Chrome/i.test(ua)) browser = 'Chrome';
  else if (/FxiOS|Firefox/i.test(ua)) browser = 'Firefox';
  else if (/Safari/i.test(ua)) browser = 'Safari';

  const w = window.screen?.width || window.innerWidth || 0;
  const h = window.screen?.height || window.innerHeight || 0;
  const res = w && h ? `${w}x${h}` : '';

  return [os, browser, res].filter(Boolean).join(' • ');
}

export function formatWatermarkTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function buildWatermarkLines(user, timestamp, device) {
  if (!user) return null;
  const name = (user.fullName || 'OutLoud User').trim();
  const role = (user.role || 'USER').toUpperCase();
  const acctCode = user.id ? `#${String(user.id).slice(0, 8).toUpperCase()}` : '#LOCAL';
  const email = user.email || 'No email';

  return [
    `${name} • ${role} ${acctCode}`,
    email,
    `${timestamp} • ${device}`,
  ];
}

export default function SecurityWatermark({ user = null, scoped = false, tone = 'light' }) {
  const [resolvedUser, setResolvedUser] = useState(() =>
    user || (typeof window !== 'undefined' ? window.__OLA_WATERMARK_USER__ || null : null)
  );
  const [isAdmin, setIsAdmin] = useState(() =>
    typeof window !== 'undefined' ? Boolean(window.__OLA_IS_ADMIN__) : false
  );
  const [timestamp, setTimestamp] = useState(() => formatWatermarkTimestamp());
  const [device] = useState(() => getDeviceSignature());
  const [svgDataUrl, setSvgDataUrl] = useState('');
  const [restoreTick, setRestoreTick] = useState(0);
  const overlayRef = useRef(null);

  // Sync with auth / role updates
  useEffect(() => {
    const syncIdentity = () => {
      setIsAdmin(Boolean(window.__OLA_IS_ADMIN__));
      setResolvedUser(user || window.__OLA_WATERMARK_USER__ || null);
    };
    syncIdentity();
    window.addEventListener('ola-security-change', syncIdentity);
    return () => window.removeEventListener('ola-security-change', syncIdentity);
  }, [user]);

  // Keep timestamp fresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setTimestamp(formatWatermarkTimestamp());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Build ultra-faint, wide-spaced diagonal forensic tile (no distracting white outline)
  useEffect(() => {
    if (!resolvedUser || isAdmin) {
      setSvgDataUrl('');
      return;
    }

    const lines = buildWatermarkLines(resolvedUser, timestamp, device);
    const escapeXml = (str) =>
      String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const [line1, line2, line3] = lines.map(escapeXml);
    const fill1 = tone === 'dark' ? 'rgba(255, 255, 255, 0.045)' : 'rgba(30, 34, 70, 0.038)';
    const fill2 = tone === 'dark' ? 'rgba(255, 255, 255, 0.040)' : 'rgba(30, 34, 70, 0.034)';
    const fill3 = tone === 'dark' ? 'rgba(255, 255, 255, 0.036)' : 'rgba(30, 34, 70, 0.030)';

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
        <g transform="rotate(-24 240 150)" font-family="Montserrat, Arial, sans-serif" font-weight="600" text-anchor="middle">
          <text x="240" y="135" font-size="9.5" fill="${fill1}">${line1}</text>
          <text x="240" y="149" font-size="8.5" fill="${fill2}">${line2}</text>
          <text x="240" y="162" font-size="8" fill="${fill3}">${line3}</text>
        </g>
      </svg>
    `.trim();

    setSvgDataUrl(`url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`);
  }, [resolvedUser, isAdmin, timestamp, device, tone]);

  // Self-healing guard if someone hides or removes the node via DevTools
  useEffect(() => {
    if (!resolvedUser || isAdmin || typeof MutationObserver === 'undefined') return undefined;

    const targetRoot = overlayRef.current?.parentElement || document.body;
    const observer = new MutationObserver(() => {
      const el = overlayRef.current;
      if (!el || !document.body.contains(el)) {
        setRestoreTick((t) => t + 1);
        return;
      }
      const computed = window.getComputedStyle(el);
      if (
        computed.display === 'none' ||
        computed.visibility === 'hidden' ||
        parseFloat(computed.opacity || '1') < 0.85
      ) {
        el.style.display = 'block';
        el.style.visibility = 'visible';
        el.style.opacity = '1';
      }
    });

    observer.observe(targetRoot, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });

    return () => observer.disconnect();
  }, [resolvedUser, isAdmin, restoreTick]);

  if (!resolvedUser || isAdmin || !svgDataUrl) return null;

  return (
    <div
      key={restoreTick}
      ref={overlayRef}
      aria-hidden="true"
      data-ola-guard="true"
      style={{
        position: scoped ? 'absolute' : 'fixed',
        inset: 0,
        zIndex: scoped ? 25 : 99998,
        pointerEvents: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        backgroundImage: svgDataUrl,
        backgroundRepeat: 'repeat',
        backgroundSize: '480px 300px',
        opacity: 1,
        display: 'block',
        visibility: 'visible',
      }}
    />
  );
}