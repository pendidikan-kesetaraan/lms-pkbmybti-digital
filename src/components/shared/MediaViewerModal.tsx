import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Edit3,
  FileText,
  Pause,
  Play,
  PlayCircle,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type { MaterialItem } from '../../types/lms';
import { convertMediaUrl } from '../../services/mediaConverter';
import { formatDurationHMS, formatTimerClock } from '../../utils/formatters';

interface MediaViewerModalProps {
  material: MaterialItem | null;
  onClose: () => void;
  trackStudy?: boolean;
  onFlushStudySeconds?: (material: MaterialItem, seconds: number) => void;
  accumulatedSeconds?: number;
}

/**
 * Inline Modal Viewer untuk PDF dan Video.
 * Tidak pernah pindah tab/halaman, otomatis mengonversi link Google Drive & YouTube,
 * dan merekam durasi belajar siswa secara real-time saat terbuka.
 */
export const MediaViewerModal: React.FC<MediaViewerModalProps> = ({
  material,
  onClose,
  trackStudy = false,
  onFlushStudySeconds,
  accumulatedSeconds = 0,
}) => {
  const [paused, setPaused] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const unsavedRef = useRef(0);
  const materialRef = useRef<MaterialItem | null>(material);

  useEffect(() => {
    materialRef.current = material;
    setSessionSeconds(0);
    setPaused(false);
    unsavedRef.current = 0;
  }, [material?.id]);

  // Real-time study timer tracker
  useEffect(() => {
    if (!material || !trackStudy) return;

    const timer = window.setInterval(() => {
      if (paused || document.hidden) return;
      setSessionSeconds((s) => s + 1);
      unsavedRef.current += 1;

      // Auto-save setiap 5 detik agar akurat walau modal ditutup tiba-tiba
      if (unsavedRef.current >= 5 && onFlushStudySeconds && materialRef.current) {
        const delta = unsavedRef.current;
        unsavedRef.current = 0;
        onFlushStudySeconds(materialRef.current, delta);
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
      if (unsavedRef.current > 0 && onFlushStudySeconds && materialRef.current) {
        const delta = unsavedRef.current;
        unsavedRef.current = 0;
        onFlushStudySeconds(materialRef.current, delta);
      }
    };
  }, [material?.id, paused, trackStudy, onFlushStudySeconds]);

  const converted = useMemo(
    () => (material ? convertMediaUrl(material.rawUrl, material.jenis) : null),
    [material]
  );

  if (!material || !converted) return null;

  const handleClose = () => {
    if (trackStudy && unsavedRef.current > 0 && onFlushStudySeconds) {
      const delta = unsavedRef.current;
      unsavedRef.current = 0;
      onFlushStudySeconds(material, delta);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/75 p-2 sm:p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="emboss-card animate-stop-motion-enter flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-md"
              style={{
                background:
                  material.jenis === 'Video'
                    ? 'var(--lms-accent)'
                    : 'linear-gradient(135deg, var(--lms-grad-from), var(--lms-grad-to))',
                color: 'var(--lms-btn-text)',
              }}
            >
              {material.jenis === 'Video' ? (
                <Video className="h-5 w-5" />
              ) : (
                <FileText className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                  {material.jenjang}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {material.mataPelajaran}
                </span>
              </div>
              <h3 className="mt-0.5 truncate text-sm font-bold text-slate-900 sm:text-base">
                {material.materiTentang}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {trackStudy && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-3 py-1.5">
                <Clock className="h-4 w-4 text-emerald-600" />
                <div className="leading-tight">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    {paused ? 'Timer Dijeda' : 'Merekam Durasi'}
                  </p>
                  <p className="font-mono text-xs font-bold text-emerald-900">
                    +{formatTimerClock(sessionSeconds)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="ml-1 rounded-lg bg-white p-1 text-emerald-700 shadow-xs hover:bg-emerald-100"
                  title={paused ? 'Lanjutkan perekaman waktu' : 'Jeda timer'}
                >
                  {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="emboss-btn-soft rounded-xl p-2 text-slate-600"
              aria-label="Tutup viewer materi"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Auto-converter banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 bg-slate-50/90 px-4 py-2 text-xs text-slate-600 sm:px-6">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            <span className="font-medium">
              {converted.conversionNote || 'Viewer inline aktif'}
            </span>
          </div>
          {trackStudy && (
            <span className="text-[11px] font-semibold text-slate-500">
              Total tercatat materi ini:{' '}
              <span className="font-mono text-slate-800">
                {formatDurationHMS(accumulatedSeconds + unsavedRef.current)}
              </span>
            </span>
          )}
        </div>

        {/* Inline Media Stage */}
        <div className="relative flex-1 bg-slate-900/95">
          {converted.provider === 'video_direct' ? (
            <video
              src={converted.embedUrl}
              controls
              className="h-full w-full bg-black object-contain"
            />
          ) : (
            <iframe
              src={converted.embedUrl}
              title={material.materiTentang}
              className="h-full w-full border-0 bg-white"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          )}
        </div>
      </div>
    </div>
  );
};

interface MaterialVisualCardProps {
  material: MaterialItem;
  onOpen: (material: MaterialItem) => void;
  watchedSeconds?: number;
  onEdit?: (material: MaterialItem) => void;
  onDelete?: (material: MaterialItem) => void;
}

/**
 * Kartu Visual Materi PDF & Video dengan Thumbnail / Live Preview
 * Digunakan bersama di Dashboard Siswa, Dashboard Admin, dan Dashboard Guru.
 */
export const MaterialVisualCard: React.FC<MaterialVisualCardProps> = ({
  material,
  onOpen,
  watchedSeconds,
  onEdit,
  onDelete,
}) => {
  const converted = useMemo(
    () => convertMediaUrl(material.rawUrl, material.jenis),
    [material.rawUrl, material.jenis]
  );
  const [thumbError, setThumbError] = useState(false);

  const isVideo = material.jenis === 'Video';

  return (
    <article className="emboss-card emboss-card-interactive animate-stop-motion-enter group flex flex-col overflow-hidden rounded-3xl">
      {/* Visual Preview Thumbnail Area */}
      <button
        type="button"
        onClick={() => onOpen(material)}
        className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900 text-left focus:outline-none"
      >
        {converted.thumbnailUrl && !thumbError ? (
          <img
            src={converted.thumbnailUrl}
            alt={material.materiTentang}
            onError={() => setThumbError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : converted.provider === 'pdf_direct' ? (
          <div className="relative h-full w-full overflow-hidden bg-slate-100">
            <iframe
              src={`${converted.embedUrl}&toolbar=0&navpanes=0&scrollbar=0`}
              title={`Thumbnail ${material.materiTentang}`}
              className="pointer-events-none h-[150%] w-[150%] origin-top-left scale-[0.67] border-0 bg-white"
              tabIndex={-1}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-slate-900/15" />
          </div>
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center p-5 text-white ${
              isVideo
                ? 'bg-gradient-to-br from-slate-900 via-indigo-950 to-amber-900'
                : 'hero-gradient'
            }`}
          >
            <div className="mb-2 rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
              {isVideo ? <PlayCircle className="h-9 w-9" /> : <FileText className="h-9 w-9" />}
            </div>
            <p className="line-clamp-2 text-center text-xs font-semibold text-white/90">
              {material.mataPelajaran}
            </p>
          </div>
        )}

        {/* Overlay Gradient & Play/Read Pill */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent transition-opacity group-hover:from-slate-950/80" />

        {/* Top badges */}
        <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
          <span className="rounded-xl bg-white/92 px-2.5 py-1 text-[11px] font-extrabold text-slate-900 shadow-sm backdrop-blur-sm">
            {material.jenjang}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold text-white shadow-sm ${
              isVideo ? 'bg-amber-600/95' : 'bg-indigo-700/95'
            }`}
          >
            {isVideo ? <Video className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
            {material.jenis}
          </span>
        </div>

        {/* Center Play/View CTA */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/90 text-slate-900 shadow-xl backdrop-blur-sm transition-transform duration-200 group-hover:scale-110">
            {isVideo ? (
              <Play className="h-5 w-5 fill-amber-600 text-amber-600" />
            ) : (
              <FileText className="h-5 w-5 text-indigo-700" />
            )}
          </span>
        </div>

        {/* Bottom overlay label */}
        <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between text-[11px] font-semibold text-white/95">
          <span className="truncate">{material.mataPelajaran}</span>
          {typeof watchedSeconds === 'number' && watchedSeconds > 0 && (
            <span className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600/90 px-2 py-0.5 font-mono text-[10px]">
              <Clock className="h-3 w-3" />
              {formatTimerClock(watchedSeconds)}
            </span>
          )}
        </div>
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h4 className="line-clamp-2 text-sm font-bold text-slate-900 sm:text-base">
            {material.materiTentang}
          </h4>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {converted.provider === 'youtube'
              ? 'YouTube Auto-Embed'
              : converted.provider === 'gdrive'
                ? 'Google Drive Auto-Preview'
                : 'Preview Inline Siap'}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onOpen(material)}
            className="emboss-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
          >
            {isVideo ? <Play className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
            {isVideo ? 'Putar Video' : 'Baca Modul PDF'}
          </button>

          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(material)}
              className="emboss-btn-soft rounded-xl p-2 text-slate-600 hover:text-indigo-700"
              title="Edit materi"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(material)}
              className="emboss-btn-soft rounded-xl p-2 text-slate-600 hover:text-rose-600"
              title="Hapus materi"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
