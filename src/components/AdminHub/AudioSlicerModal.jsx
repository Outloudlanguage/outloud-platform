import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';

const LAME_PRIMARY = 'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js';
const LAME_FALLBACK = 'https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js';
const JSZIP_PRIMARY = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
const JSZIP_FALLBACK = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';

const VALID_MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

const scriptPromises = {};

function loadExternalScript(key, checkGlobal, primaryUrl, fallbackUrl) {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser only'));
  if (checkGlobal()) return Promise.resolve();
  if (scriptPromises[key]) return scriptPromises[key];

  const inject = (src) =>
    new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.onload = () => (checkGlobal() ? resolve() : reject(new Error(`${key} failed to initialize`)));
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });

  scriptPromises[key] = inject(primaryUrl).catch(() => inject(fallbackUrl));
  return scriptPromises[key];
}

function sanitizePrefix(raw) {
  const cleaned = (raw || 'Lesson')
    .trim()
    .replace(/[:/\\*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'Lesson';
}

function formatSec(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0.00s';
  if (sec >= 60) {
    const mins = Math.floor(sec / 60);
    const rem = (sec % 60).toFixed(2).padStart(5, '0');
    return `${mins}:${rem}`;
  }
  return `${sec.toFixed(2)}s`;
}

function parseDialogueLines(text) {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

// Detect active speech segments separated by silences >= minSilenceSec
function detectSpeechSegments(audioBuffer, { thresholdDb, minSilenceSec, minSpeechSec, padSec }) {
  const sampleRate = audioBuffer.sampleRate;
  const totalSamples = audioBuffer.length;
  const duration = audioBuffer.duration;
  const numChannels = audioBuffer.numberOfChannels;

  const channels = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(audioBuffer.getChannelData(c));
  }

  const winSec = 0.02; // 20ms analysis frames
  const winSamples = Math.max(1, Math.floor(sampleRate * winSec));
  const numWindows = Math.ceil(totalSamples / winSamples);
  const activeFlags = new Uint8Array(numWindows);

  for (let w = 0; w < numWindows; w++) {
    const start = w * winSamples;
    const end = Math.min(totalSamples, start + winSamples);
    const len = end - start;
    if (len <= 0) continue;

    let maxRms = 0;
    for (let c = 0; c < numChannels; c++) {
      const data = channels[c];
      let sumSq = 0;
      for (let i = start; i < end; i++) {
        const v = data[i];
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / len);
      if (rms > maxRms) maxRms = rms;
    }

    const db = 20 * Math.log10(maxRms + 1e-10);
    if (db >= thresholdDb) activeFlags[w] = 1;
  }

  // Group contiguous active windows
  const rawRegions = [];
  let inSpeech = false;
  let regionStart = 0;

  for (let w = 0; w < numWindows; w++) {
    if (activeFlags[w] === 1 && !inSpeech) {
      inSpeech = true;
      regionStart = w * winSec;
    } else if (activeFlags[w] === 0 && inSpeech) {
      inSpeech = false;
      rawRegions.push({ start: regionStart, end: w * winSec });
    }
  }
  if (inSpeech) {
    rawRegions.push({ start: regionStart, end: duration });
  }

  if (rawRegions.length === 0) return [];

  // Merge regions whose gap is shorter than minSilenceSec
  const merged = [rawRegions[0]];
  for (let i = 1; i < rawRegions.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = rawRegions[i];
    if (curr.start - prev.end < minSilenceSec) {
      prev.end = curr.end;
    } else {
      merged.push({ ...curr });
    }
  }

  // Drop tiny mic clicks / cough spikes shorter than minSpeechSec
  const filtered = merged.filter((r) => r.end - r.start >= minSpeechSec);

  // Add subtle edge padding without overlapping neighboring clips
  return filtered.map((seg, idx) => {
    const prevEnd = idx > 0 ? filtered[idx - 1].end : 0;
    const nextStart = idx < filtered.length - 1 ? filtered[idx + 1].start : duration;

    const leftLimit = idx > 0 ? (prevEnd + seg.start) / 2 : 0;
    const rightLimit = idx < filtered.length - 1 ? (seg.end + nextStart) / 2 : duration;

    const paddedStart = Math.max(leftLimit, seg.start - padSec);
    const paddedEnd = Math.min(rightLimit, seg.end + padSec);

    return {
      id: `seg_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      start: Number(paddedStart.toFixed(3)),
      end: Number(paddedEnd.toFixed(3)),
    };
  });
}

// Compute downsampled peak envelope for crisp waveform rendering
function buildWaveformPeaks(audioBuffer, bars = 900) {
  const data = audioBuffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(data.length / bars));
  const peaks = new Float32Array(bars);
  let maxPeak = 0.01;

  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const end = Math.min(data.length, start + blockSize);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const v = Math.abs(data[j]);
      if (v > peak) peak = v;
    }
    peaks[i] = peak;
    if (peak > maxPeak) maxPeak = peak;
  }

  for (let i = 0; i < bars; i++) {
    peaks[i] = peaks[i] / maxPeak;
  }
  return peaks;
}

// Resample segment cleanly if source sampleRate is non-standard for MP3
async function extractSliceBuffer(audioBuffer, startSec, endSec, forceMono) {
  const srcRate = audioBuffer.sampleRate;
  const targetRate = VALID_MP3_RATES.includes(srcRate) ? srcRate : 44100;
  const targetChannels = forceMono ? 1 : Math.min(2, audioBuffer.numberOfChannels);

  const startSample = Math.max(0, Math.floor(startSec * srcRate));
  const endSample = Math.min(audioBuffer.length, Math.ceil(endSec * srcRate));
  const sliceLen = Math.max(1, endSample - startSample);

  // Fast direct copy when rate matches
  if (srcRate === targetRate) {
    const out = [];
    if (targetChannels === 1) {
      const mono = new Float32Array(sliceLen);
      const chCount = audioBuffer.numberOfChannels;
      for (let c = 0; c < chCount; c++) {
        const chData = audioBuffer.getChannelData(c);
        for (let i = 0; i < sliceLen; i++) {
          mono[i] += chData[startSample + i] / chCount;
        }
      }
      out.push(mono);
    } else {
      out.push(audioBuffer.getChannelData(0).slice(startSample, endSample));
      out.push(audioBuffer.getChannelData(1).slice(startSample, endSample));
    }
    return { channels: out, sampleRate: targetRate };
  }

  // OfflineAudioContext resample fallback for rare 96kHz+ interfaces
  const sliceDur = sliceLen / srcRate;
  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const offline = new OfflineCtx(targetChannels, Math.max(1, Math.ceil(sliceDur * targetRate)), targetRate);
  const temp = offline.createBuffer(audioBuffer.numberOfChannels, sliceLen, srcRate);
  for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
    temp.copyToChannel(audioBuffer.getChannelData(c).slice(startSample, endSample), c);
  }
  const srcNode = offline.createBufferSource();
  srcNode.buffer = temp;
  srcNode.connect(offline.destination);
  srcNode.start(0);
  const rendered = await offline.startRendering();

  const out = [];
  for (let c = 0; c < targetChannels; c++) {
    out.push(rendered.getChannelData(c));
  }
  return { channels: out, sampleRate: targetRate };
}

function floatTo16BitPCM(float32) {
  const out = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return out;
}

async function encodeSliceToMp3Blob(audioBuffer, startSec, endSec, { kbps = 128, forceMono = true }) {
  await loadExternalScript('lamejs', () => Boolean(window.lamejs?.Mp3Encoder), LAME_PRIMARY, LAME_FALLBACK);

  const { channels, sampleRate } = await extractSliceBuffer(audioBuffer, startSec, endSec, forceMono);
  const numChannels = channels.length;
  const encoder = new window.lamejs.Mp3Encoder(numChannels, sampleRate, kbps);

  const left = floatTo16BitPCM(channels[0]);
  const right = numChannels === 2 ? floatTo16BitPCM(channels[1]) : null;

  const mp3Parts = [];
  const blockSize = 1152;

  for (let i = 0; i < left.length; i += blockSize) {
    const leftChunk = left.subarray(i, i + blockSize);
    const mp3buf =
      numChannels === 2
        ? encoder.encodeBuffer(leftChunk, right.subarray(i, i + blockSize))
        : encoder.encodeBuffer(leftChunk);
    if (mp3buf.length > 0) {
      mp3Parts.push(new Uint8Array(mp3buf));
    }
  }

  const flushed = encoder.flush();
  if (flushed.length > 0) {
    mp3Parts.push(new Uint8Array(flushed));
  }

  return new Blob(mp3Parts, { type: 'audio/mpeg' });
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function AudioSlicerModal({
  isOpen,
  onClose,
  defaultLevel = 'A1',
  defaultUnit = 'Unit 1',
  onToast,
}) {
  const computeDefaultPrefix = useCallback(() => {
    const lvl = String(defaultLevel || 'A1').split(':')[0].trim().toUpperCase();
    const uNum = String(defaultUnit || '1').replace(/[^0-9]/g, '') || '1';
    return `${lvl}:U${uNum}`;
  }, [defaultLevel, defaultUnit]);

  const [lessonName, setLessonName] = useState(computeDefaultPrefix);
  const [zeroPadNumbers, setZeroPadNumbers] = useState(false);
  const [forceMono, setForceMono] = useState(true);
  const [bitrate, setBitrate] = useState(128);
  const [includeTranscriptFile, setIncludeTranscriptFile] = useState(false);

  const [fileName, setFileName] = useState('');
  const [audioBuffer, setAudioBuffer] = useState(null);
  const [waveformPeaks, setWaveformPeaks] = useState(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Silence Detection Controls (tuned for 2.0s dialogue gaps)
  const [minSilenceSec, setMinSilenceSec] = useState(1.4);
  const [thresholdDb, setThresholdDb] = useState(-38);
  const [padSec, setPadSec] = useState(0.15);
  const [minSpeechSec, setMinSpeechSec] = useState(0.35);

  // Dialogue & Slices
  const [dialogueText, setDialogueText] = useState('');
  const [segments, setSegments] = useState([]);
  const [playingId, setPlayingId] = useState(null);

  // Export State
  const [exportStatus, setExportStatus] = useState('');
  const [exportProgress, setExportProgress] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const playbackCtxRef = useRef(null);
  const activeSourceRef = useRef(null);

  // Sync default prefix when opened on a different Studio unit
  useEffect(() => {
    if (isOpen && !audioBuffer) {
      setLessonName(computeDefaultPrefix());
    }
  }, [isOpen, audioBuffer, computeDefaultPrefix]);

  const stopPlayback = useCallback(() => {
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.onended = null;
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch (_e) {}
      activeSourceRef.current = null;
    }
    setPlayingId(null);
  }, []);

  // Cleanup audio context on unmount / close
  useEffect(() => {
    if (!isOpen) {
      stopPlayback();
    }
    return () => {
      stopPlayback();
    };
  }, [isOpen, stopPlayback]);

  useEffect(() => {
    return () => {
      if (playbackCtxRef.current) {
        playbackCtxRef.current.close?.().catch(() => {});
        playbackCtxRef.current = null;
      }
    };
  }, []);

  // Run silence slicing
  const runAutoSlice = useCallback(
    (bufferOverride = null) => {
      const targetBuf = bufferOverride || audioBuffer;
      if (!targetBuf) return;
      stopPlayback();
      const detected = detectSpeechSegments(targetBuf, {
        thresholdDb,
        minSilenceSec,
        minSpeechSec,
        padSec,
      });
      setSegments(detected);
    },
    [audioBuffer, thresholdDb, minSilenceSec, minSpeechSec, padSec, stopPlayback]
  );

  // Decode uploaded file
  const handleFileLoad = async (file) => {
    if (!file) return;
    stopPlayback();
    setIsDecoding(true);
    setFileName(file.name);

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!playbackCtxRef.current) {
        playbackCtxRef.current = new AudioCtx();
      }
      const arrayBuf = await file.arrayBuffer();
      const decoded = await playbackCtxRef.current.decodeAudioData(arrayBuf.slice(0));
      setAudioBuffer(decoded);
      setWaveformPeaks(buildWaveformPeaks(decoded, 900));

      const detected = detectSpeechSegments(decoded, {
        thresholdDb,
        minSilenceSec,
        minSpeechSec,
        padSec,
      });
      setSegments(detected);
      onToast?.(`Audio cargado: ${detected.length} segmentos detectados.`, 'success');
    } catch (err) {
      console.error('Audio decode error:', err);
      onToast?.('No se pudo decodificar este archivo de audio. Usa MP3, WAV o M4A.', 'error');
    } finally {
      setIsDecoding(false);
    }
  };

  // Play a single slice cleanly via Web Audio API
  const playSegment = (seg) => {
    if (!audioBuffer) return;
    if (playingId === seg.id) {
      stopPlayback();
      return;
    }

    stopPlayback();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!playbackCtxRef.current) {
      playbackCtxRef.current = new AudioCtx();
    }
    const ctx = playbackCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(ctx.destination);

    const dur = Math.max(0.05, seg.end - seg.start);
    src.onended = () => {
      if (activeSourceRef.current === src) {
        activeSourceRef.current = null;
        setPlayingId(null);
      }
    };

    activeSourceRef.current = src;
    setPlayingId(seg.id);
    src.start(0, seg.start, dur);
  };

  // Draw waveform + segment overlays
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !waveformPeaks || !audioBuffer) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 720;
    const height = canvas.clientHeight || 128;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#f4f6fc';
    ctx.fillRect(0, 0, width, height);

    const dur = audioBuffer.duration || 1;
    const midY = height / 2 + 6;
    const maxBarH = height * 0.36;

    // Highlight active speech regions
    segments.forEach((seg, idx) => {
      const x1 = (seg.start / dur) * width;
      const x2 = (seg.end / dur) * width;
      const isPlaying = seg.id === playingId;

      ctx.fillStyle = isPlaying ? 'rgba(255, 199, 73, 0.45)' : 'rgba(98, 106, 159, 0.14)';
      ctx.fillRect(x1, 0, Math.max(2, x2 - x1), height);

      // Left / right boundary markers
      ctx.strokeStyle = isPlaying ? '#1e2246' : 'rgba(98, 106, 159, 0.48)';
      ctx.lineWidth = isPlaying ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.lineTo(x1, height);
      ctx.moveTo(x2, 0);
      ctx.lineTo(x2, height);
      ctx.stroke();

      // Number badge on top edge
      if (x2 - x1 >= 14) {
        const badgeW = idx + 1 >= 10 ? 20 : 16;
        ctx.fillStyle = isPlaying ? '#ffc749' : '#1e2246';
        ctx.fillRect(x1 + 2, 4, badgeW, 15);
        ctx.fillStyle = isPlaying ? '#1e2246' : '#ffc749';
        ctx.font = '800 9px Montserrat, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), x1 + 2 + badgeW / 2, 11.5);
      }
    });

    // Draw waveform bars
    const step = width / waveformPeaks.length;
    for (let i = 0; i < waveformPeaks.length; i++) {
      const t = (i / waveformPeaks.length) * dur;
      const activeSeg = segments.find((s) => t >= s.start && t <= s.end);
      const isPlayingSeg = activeSeg && activeSeg.id === playingId;

      const amp = waveformPeaks[i] * maxBarH;
      ctx.fillStyle = isPlayingSeg
        ? '#1e2246'
        : activeSeg
        ? '#454d82'
        : 'rgba(155, 163, 212, 0.55)';
      ctx.fillRect(i * step, midY - amp, Math.max(1, step * 0.78), Math.max(1.5, amp * 2));
    }
  }, [waveformPeaks, audioBuffer, segments, playingId]);

  // Click waveform to audition the clicked segment
  const handleWaveformClick = (e) => {
    if (!canvasRef.current || !audioBuffer) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const clickTime = ratio * audioBuffer.duration;
    const hit = segments.find((s) => clickTime >= s.start && clickTime <= s.end);
    if (hit) playSegment(hit);
  };

  // Segment editing helpers
  const updateSegmentTime = (id, field, nextVal) => {
    if (!audioBuffer) return;
    const maxDur = audioBuffer.duration;
    setSegments((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const clamped = Math.max(0, Math.min(maxDur, Number(nextVal) || 0));
        if (field === 'start') {
          return { ...s, start: Number(Math.min(clamped, s.end - 0.05).toFixed(3)) };
        }
        return { ...s, end: Number(Math.max(clamped, s.start + 0.05).toFixed(3)) };
      })
    );
  };

  const nudgeSegment = (id, field, delta) => {
    const seg = segments.find((s) => s.id === id);
    if (!seg) return;
    updateSegmentTime(id, field, seg[field] + delta);
  };

  const splitSegmentInHalf = (idx) => {
    stopPlayback();
    setSegments((prev) => {
      const seg = prev[idx];
      if (!seg || seg.end - seg.start < 0.2) return prev;
      const mid = Number(((seg.start + seg.end) / 2).toFixed(3));
      const first = { ...seg, end: mid };
      const second = {
        id: `seg_${Date.now()}_split_${Math.random().toString(36).slice(2, 6)}`,
        start: mid,
        end: seg.end,
      };
      const copy = [...prev];
      copy.splice(idx, 1, first, second);
      return copy;
    });
  };

  const mergeWithNext = (idx) => {
    stopPlayback();
    setSegments((prev) => {
      if (idx >= prev.length - 1) return prev;
      const copy = [...prev];
      copy[idx] = { ...copy[idx], end: copy[idx + 1].end };
      copy.splice(idx + 1, 1);
      return copy;
    });
  };

  const deleteSegment = (id) => {
    if (playingId === id) stopPlayback();
    setSegments((prev) => prev.filter((s) => s.id !== id));
  };

  const getClipFileName = (index) => {
    const safeBase = sanitizePrefix(lessonName);
    const num = zeroPadNumbers ? String(index + 1).padStart(2, '0') : String(index + 1);
    return `${safeBase}(${num}).mp3`;
  };

  // Single MP3 Download
  const handleDownloadSingle = async (seg, idx) => {
    if (!audioBuffer || isExporting) return;
    setIsExporting(true);
    const clipName = getClipFileName(idx);
    setExportStatus(`Codificando ${clipName}...`);
    setExportProgress(50);

    try {
      const mp3Blob = await encodeSliceToMp3Blob(audioBuffer, seg.start, seg.end, {
        kbps: bitrate,
        forceMono,
      });
      triggerBlobDownload(mp3Blob, clipName);
      onToast?.(`Descargado ${clipName}`, 'success');
    } catch (err) {
      console.error('Single MP3 export error:', err);
      onToast?.('Error codificando el archivo MP3.', 'error');
    } finally {
      setIsExporting(false);
      setExportStatus('');
      setExportProgress(0);
    }
  };

  // Bulk ZIP of all MP3s
  const handleDownloadAllZip = async () => {
    if (!audioBuffer || segments.length === 0 || isExporting) return;
    stopPlayback();
    setIsExporting(true);
    setExportProgress(2);
    setExportStatus('Cargando motor MP3 + ZIP...');

    try {
      await Promise.all([
        loadExternalScript('lamejs', () => Boolean(window.lamejs?.Mp3Encoder), LAME_PRIMARY, LAME_FALLBACK),
        loadExternalScript('jszip', () => Boolean(window.JSZip), JSZIP_PRIMARY, JSZIP_FALLBACK),
      ]);

      const zip = new window.JSZip();
      const lines = parseDialogueLines(dialogueText);
      const manifestRows = [];

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        const clipName = getClipFileName(i);
        setExportStatus(`Codificando ${clipName} (${i + 1} / ${segments.length})...`);
        setExportProgress(Math.round(((i + 0.5) / segments.length) * 90));

        // Yield to UI thread so progress bar renders smoothly
        await new Promise((r) => setTimeout(r, 12));

        const mp3Blob = await encodeSliceToMp3Blob(audioBuffer, seg.start, seg.end, {
          kbps: bitrate,
          forceMono,
        });
        zip.file(clipName, mp3Blob);

        const line = lines[i] ? ` — ${lines[i]}` : '';
        manifestRows.push(
          `${clipName} | ${seg.start.toFixed(2)}s -> ${seg.end.toFixed(2)}s (${(seg.end - seg.start).toFixed(2)}s)${line}`
        );
      }

      if (includeTranscriptFile) {
        zip.file(`${sanitizePrefix(lessonName)}_index.txt`, manifestRows.join('\n'));
      }

      setExportStatus('Empaquetando archivo ZIP...');
      setExportProgress(95);

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipFilename = `${sanitizePrefix(lessonName)}.zip`;
      triggerBlobDownload(zipBlob, zipFilename);

      setExportProgress(100);
      onToast?.(`¡Listo! ${segments.length} MP3s descargados en ${zipFilename}`, 'success');
    } catch (err) {
      console.error('ZIP export error:', err);
      onToast?.('Error generando los archivos MP3 / ZIP.', 'error');
    } finally {
      setIsExporting(false);
      setExportStatus('');
      setExportProgress(0);
    }
  };

  if (!isOpen) return null;

  const dialogueLines = parseDialogueLines(dialogueText);
  const safeBasePreview = sanitizePrefix(lessonName);
  const hasColonNotice = /[:/\\*?"<>|]/.test(lessonName);
  const scriptCountMatches = dialogueLines.length > 0 && dialogueLines.length === segments.length;

  const modalContent = (
    <div
      onClick={(e) => e.target === e.currentTarget && !isExporting && onClose()}
      className="fixed inset-0 z-[900] bg-[#1e2246]/65 backdrop-blur-xl flex items-center justify-center p-2 sm:p-5 font-montserrat"
    >
      <div className="ola-adm-card-pearl w-full max-w-6xl h-[94dvh] sm:h-[90vh] rounded-[2rem] sm:rounded-[2.25rem] flex flex-col overflow-hidden">
        {/* TOP HEADER */}
        <div className="px-5 sm:px-7 py-4 border-b border-[#626a9f]/15 bg-white/85 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="px-2.5 py-0.5 rounded-full bg-[#1e2246] text-[#ffc749] text-[9.5px] font-extrabold uppercase tracking-widest">
                Studio Audio Utility
              </span>
              {audioBuffer && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#e7faf3] text-[#128063] text-[9.5px] font-extrabold uppercase tracking-wider">
                  {formatSec(audioBuffer.duration)} • {segments.length} Clips
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1e2246] tracking-tight truncate">
              Dialogue Silence Slicer &amp; MP3 Exporter
            </h2>
          </div>

          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white hover:bg-[#ee665b] hover:text-white border-2 border-[#1e2246] text-[#1e2246] font-extrabold flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40 shrink-0"
          >
            ✕
          </button>
        </div>

        {/* BODY: TWO-COLUMN WORKSPACE */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* LEFT PANEL: UPLOAD, NAMING, SILENCE CONTROLS & SCRIPT */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#626a9f]/15 bg-white/55 p-4 sm:p-5 overflow-y-auto custom-scrollbar flex flex-col gap-4">
            {/* 1. Audio File Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileLoad(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition-all ${
                isDraggingFile
                  ? 'bg-[#fff9e8] border-[#1e2246]'
                  : audioBuffer
                  ? 'bg-[#e7faf3]/70 border-[#16a37f]/60 hover:bg-[#e7faf3]'
                  : 'bg-[#f4f6fc] border-[#626a9f]/45 hover:border-[#1e2246] hover:bg-white'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileLoad(f);
                  e.target.value = '';
                }}
              />
              {isDecoding ? (
                <div className="flex items-center justify-center gap-2.5 py-2">
                  <div className="w-5 h-5 border-2 border-[#626a9f] border-t-[#ffc749] rounded-full animate-spin" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#1e2246]">
                    Analizando Audio...
                  </span>
                </div>
              ) : audioBuffer ? (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#128063]">
                    ✓ Audio Cargado (Click para cambiar)
                  </span>
                  <span className="text-xs font-extrabold text-[#1e2246] truncate max-w-full">{fileName}</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1 py-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#1e2246]">
                    + Subir Audio del Diálogo
                  </span>
                  <span className="text-[11px] font-medium text-[#4c5384]">
                    Arrastra tu MP3 / WAV / M4A aquí o haz clic
                  </span>
                </div>
              )}
            </div>

            {/* 2. Naming & MP3 Settings */}
            <div className="bg-white border border-[#dfe2f2] rounded-2xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-[#454d82]">
                  Nombre de la Lección (Prefijo)
                </label>
                <span className="text-[10px] font-bold text-[#128063] bg-[#e7faf3] px-2 py-0.5 rounded-full">
                  {getClipFileName(0)}
                </span>
              </div>

              <input
                type="text"
                value={lessonName}
                onChange={(e) => setLessonName(e.target.value)}
                placeholder="Ej: A1-U2"
                className="w-full bg-[#f4f6fc] border-2 border-[#dfe2f2] focus:border-[#1e2246] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm font-extrabold text-[#1e2246] outline-none"
              />

              {hasColonNotice && (
                <p className="text-[10.5px] font-semibold text-[#626a9f] leading-snug">
                  Nota: Windows/R2 no permiten <code className="font-extrabold">:</code> en archivos — se exportará como{' '}
                  <strong className="text-[#1e2246]">{safeBasePreview}(1).mp3</strong>.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setZeroPadNumbers((v) => !v)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border cursor-pointer ${
                    zeroPadNumbers
                      ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246]'
                      : 'bg-[#f4f6fc] text-[#454d82] border-[#dfe2f2]'
                  }`}
                >
                  {zeroPadNumbers ? 'Orden: (01), (02)' : 'Orden: (1), (2)'}
                </button>

                <button
                  type="button"
                  onClick={() => setForceMono((v) => !v)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border cursor-pointer ${
                    forceMono
                      ? 'bg-[#1e2246] text-[#ffc749] border-[#1e2246]'
                      : 'bg-[#f4f6fc] text-[#454d82] border-[#dfe2f2]'
                  }`}
                >
                  {forceMono ? 'Mono (Voz Ligera)' : 'Estéreo'}
                </button>

                <select
                  value={bitrate}
                  onChange={(e) => setBitrate(Number(e.target.value))}
                  className="bg-[#f4f6fc] border border-[#dfe2f2] rounded-full px-2.5 py-1 text-[10px] font-extrabold text-[#1e2246] outline-none cursor-pointer"
                >
                  <option value={96}>96 kbps</option>
                  <option value={128}>128 kbps</option>
                  <option value={192}>192 kbps</option>
                </select>
              </div>
            </div>

            {/* 3. Silence Detection Controls */}
            <div className="bg-white border border-[#dfe2f2] rounded-2xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#454d82]">
                  Detección de Silencios
                </span>
                <button
                  type="button"
                  disabled={!audioBuffer}
                  onClick={() => runAutoSlice()}
                  className="px-3 py-1 rounded-full bg-[#ffc749] border-2 border-[#1e2246] text-[#1e2246] text-[10px] font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-40"
                >
                  Re-Cortar ↻
                </button>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#1e2246] mb-1">
                    <span>Silencio mínimo entre líneas</span>
                    <span className="text-[#454d82]">{minSilenceSec.toFixed(2)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={3.0}
                    step={0.05}
                    value={minSilenceSec}
                    onChange={(e) => setMinSilenceSec(parseFloat(e.target.value))}
                    className="w-full accent-[#1e2246] cursor-pointer"
                  />
                  <span className="text-[10px] text-[#626a9f] font-medium">
                    Para pausas de 2.0s en el guion, 1.30s – 1.60s es ideal.
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[10.5px] font-bold text-[#1e2246] mb-1">
                      <span>Umbral</span>
                      <span className="text-[#454d82]">{thresholdDb} dB</span>
                    </div>
                    <input
                      type="range"
                      min={-55}
                      max={-20}
                      step={1}
                      value={thresholdDb}
                      onChange={(e) => setThresholdDb(parseInt(e.target.value, 10))}
                      className="w-full accent-[#626a9f] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[10.5px] font-bold text-[#1e2246] mb-1">
                      <span>Margen borde</span>
                      <span className="text-[#454d82]">{padSec.toFixed(2)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={0.4}
                      step={0.02}
                      value={padSec}
                      onChange={(e) => setPadSec(parseFloat(e.target.value))}
                      className="w-full accent-[#626a9f] cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10.5px] font-bold text-[#1e2246] mb-1">
                    <span>Ignorar ruidos menores a</span>
                    <span className="text-[#454d82]">{minSpeechSec.toFixed(2)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1.2}
                    step={0.05}
                    value={minSpeechSec}
                    onChange={(e) => setMinSpeechSec(parseFloat(e.target.value))}
                    className="w-full accent-[#626a9f] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* 4. Optional Written Dialogue Mapper */}
            <div className="bg-white border border-[#dfe2f2] rounded-2xl p-4 flex flex-col gap-2 shadow-sm flex-1 min-h-[160px]">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-[#454d82]">
                  Guion Escrito (Opcional, 1 línea por turno)
                </label>
                {dialogueLines.length > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase ${
                      scriptCountMatches
                        ? 'bg-[#e7faf3] text-[#128063]'
                        : 'bg-[#fff3d1] text-[#b37a00] border border-[#ffc749]'
                    }`}
                  >
                    {dialogueLines.length} líneas {audioBuffer ? `/ ${segments.length} cortes` : ''}
                  </span>
                )}
              </div>
              <textarea
                value={dialogueText}
                onChange={(e) => setDialogueText(e.target.value)}
                placeholder={'Pega aquí las líneas del diálogo (una por renglón)...\nEj:\nGood morning! Welcome to OutLoud Airlines.\nHello! Here is my passport.'}
                className="w-full flex-1 min-h-[105px] bg-[#f4f6fc] border border-[#dfe2f2] focus:border-[#1e2246] focus:bg-white rounded-xl p-3 text-xs font-medium text-[#1e2246] resize-none outline-none leading-relaxed"
              />
              <label className="flex items-center gap-2 text-[10.5px] font-bold text-[#4c5384] cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={includeTranscriptFile}
                  onChange={(e) => setIncludeTranscriptFile(e.target.checked)}
                  className="accent-[#1e2246] rounded cursor-pointer"
                />
                <span>Incluir archivo índice (.txt) dentro del ZIP</span>
              </label>
            </div>
          </div>

          {/* RIGHT PANEL: WAVEFORM PREVIEW & EDITABLE SEGMENT LIST */}
          <div className="lg:col-span-7 flex flex-col min-h-0 bg-[#f7f8fd]">
            {/* Waveform Preview Bar */}
            <div className="p-4 sm:p-5 border-b border-[#626a9f]/15 bg-white/80 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#454d82]">
                  Mapa de Onda (Haz clic en cualquier bloque para escuchar)
                </span>
                {playingId && (
                  <button
                    type="button"
                    onClick={stopPlayback}
                    className="px-2.5 py-0.5 rounded-full bg-[#ee665b] text-white text-[10px] font-extrabold uppercase cursor-pointer"
                  >
                    ■ Detener
                  </button>
                )}
              </div>

              <div className="w-full h-28 sm:h-32 rounded-2xl border-2 border-[#dfe2f2] overflow-hidden bg-[#f4f6fc] relative">
                {audioBuffer ? (
                  <canvas
                    ref={canvasRef}
                    onClick={handleWaveformClick}
                    className="w-full h-full block cursor-pointer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold uppercase tracking-widest text-[#626a9f]/70">
                    Sube un audio para visualizar los silencios
                  </div>
                )}
              </div>
            </div>

            {/* Segment Cards List */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-2.5">
              {!audioBuffer ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#626a9f]">
                  <p className="text-sm font-extrabold text-[#1e2246] mb-1">
                    Listo para cortar tus diálogos automáticamente
                  </p>
                  <p className="text-xs font-medium max-w-md leading-relaxed">
                    Deja ~2.0s de silencio entre cada intervención al generar tu audio, súbelo a la izquierda, ajusta los cortes si hace falta y descarga todos los MP3s en un solo ZIP.
                  </p>
                </div>
              ) : segments.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#626a9f]">
                  <p className="text-sm font-extrabold text-[#1e2246] mb-1">No se detectaron segmentos</p>
                  <p className="text-xs font-medium max-w-sm">
                    Baja el umbral de silencio (ej. -45 dB) o reduce el silencio mínimo y pulsa Re-Cortar.
                  </p>
                </div>
              ) : (
                segments.map((seg, idx) => {
                  const isPlaying = playingId === seg.id;
                  const clipName = getClipFileName(idx);
                  const matchedLine = dialogueLines[idx] || '';
                  const clipDur = Math.max(0, seg.end - seg.start);

                  return (
                    <div
                      key={seg.id}
                      className={`rounded-2xl border-2 p-3 sm:p-3.5 transition-all flex flex-col gap-2.5 ${
                        isPlaying
                          ? 'bg-[#fff9e8] border-[#1e2246] shadow-[0_4px_0_#1e2246]'
                          : 'bg-white border-[#dfe2f2] hover:border-[#626a9f]/45 shadow-sm'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {/* Left: Play + Filename + Duration */}
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => playSegment(seg)}
                            className={`w-9 h-9 rounded-full border-2 border-[#1e2246] flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 ${
                              isPlaying ? 'bg-[#1e2246] text-[#ffc749]' : 'bg-[#ffc749] text-[#1e2246]'
                            }`}
                            title={isPlaying ? 'Detener' : 'Escuchar corte'}
                          >
                            {isPlaying ? '■' : '▶'}
                          </button>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs sm:text-sm font-extrabold text-[#1e2246] truncate">
                                {clipName}
                              </span>
                              <span className="text-[10px] font-extrabold text-[#454d82] bg-[#e8eaf7] px-2 py-0.5 rounded-full shrink-0">
                                {clipDur.toFixed(2)}s
                              </span>
                            </div>
                            {matchedLine && (
                              <p className="text-[11px] font-semibold text-[#4c5384] truncate max-w-md mt-0.5">
                                “{matchedLine}”
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Right: Quick Tools */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => splitSegmentInHalf(idx)}
                            title="Dividir este corte en 2"
                            className="px-2.5 py-1 rounded-full bg-[#f4f6fc] hover:bg-[#e8eaf7] text-[#454d82] text-[10px] font-extrabold uppercase cursor-pointer"
                          >
                            ✂ Split
                          </button>
                          {idx < segments.length - 1 && (
                            <button
                              type="button"
                              onClick={() => mergeWithNext(idx)}
                              title="Unir con el siguiente corte"
                              className="px-2.5 py-1 rounded-full bg-[#f4f6fc] hover:bg-[#e8eaf7] text-[#454d82] text-[10px] font-extrabold uppercase cursor-pointer"
                            >
                              ⊕ Unir
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isExporting}
                            onClick={() => handleDownloadSingle(seg, idx)}
                            title="Descargar solo este MP3"
                            className="px-2.5 py-1 rounded-full bg-[#e7faf3] hover:bg-[#16a37f] text-[#128063] hover:text-white text-[10px] font-extrabold uppercase cursor-pointer disabled:opacity-40 transition-colors"
                          >
                            ↓ MP3
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSegment(seg.id)}
                            title="Eliminar corte"
                            className="w-7 h-7 rounded-full bg-[#fff2f1] hover:bg-[#ee665b] text-[#c93f34] hover:text-white text-xs font-extrabold flex items-center justify-center cursor-pointer transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      {/* Precision Start / End Trim Bar */}
                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#dfe2f2]/80 text-[10.5px] font-bold text-[#454d82]">
                        <div className="flex items-center gap-1">
                          <span className="uppercase tracking-wider text-[9.5px]">Inicio:</span>
                          <button
                            type="button"
                            onClick={() => nudgeSegment(seg.id, 'start', -0.1)}
                            className="w-6 h-6 rounded-lg bg-[#f4f6fc] hover:bg-[#dfe2f2] font-extrabold cursor-pointer"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            step="0.05"
                            value={seg.start}
                            onChange={(e) => updateSegmentTime(seg.id, 'start', e.target.value)}
                            className="w-16 text-center bg-[#f4f6fc] border border-[#dfe2f2] rounded-lg py-0.5 text-[#1e2246] font-extrabold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => nudgeSegment(seg.id, 'start', 0.1)}
                            className="w-6 h-6 rounded-lg bg-[#f4f6fc] hover:bg-[#dfe2f2] font-extrabold cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="uppercase tracking-wider text-[9.5px]">Fin:</span>
                          <button
                            type="button"
                            onClick={() => nudgeSegment(seg.id, 'end', -0.1)}
                            className="w-6 h-6 rounded-lg bg-[#f4f6fc] hover:bg-[#dfe2f2] font-extrabold cursor-pointer"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            step="0.05"
                            value={seg.end}
                            onChange={(e) => updateSegmentTime(seg.id, 'end', e.target.value)}
                            className="w-16 text-center bg-[#f4f6fc] border border-[#dfe2f2] rounded-lg py-0.5 text-[#1e2246] font-extrabold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => nudgeSegment(seg.id, 'end', 0.1)}
                            className="w-6 h-6 rounded-lg bg-[#f4f6fc] hover:bg-[#dfe2f2] font-extrabold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* FOOTER: BULK ZIP EXPORT BAR */}
            <div className="px-4 sm:px-6 py-4 border-t border-[#626a9f]/15 bg-white/90 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              {isExporting ? (
                <div className="w-full flex flex-col gap-1.5">
                  <div className="flex justify-between text-[11px] font-extrabold text-[#1e2246]">
                    <span>{exportStatus}</span>
                    <span>{exportProgress}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-[#e8eaf7] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#626a9f] via-[#16a37f] to-[#ffc749] transition-all duration-150"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="text-center sm:text-left">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#626a9f] block">
                      Paquete de Salida
                    </span>
                    <span className="text-xs font-extrabold text-[#1e2246]">
                      {segments.length > 0
                        ? `${safeBasePreview}.zip (${segments.length} MP3s listos para extraer)`
                        : 'Esperando segmentos de audio'}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!audioBuffer || segments.length === 0}
                    onClick={handleDownloadAllZip}
                    className="ola-adm-btn-yellow w-full sm:w-auto px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-widest cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    Descargar Todo (.ZIP) →
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}