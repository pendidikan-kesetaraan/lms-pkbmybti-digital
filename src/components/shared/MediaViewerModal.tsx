import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Clock,
  Edit3,
  Eye,
  FileText,
  Maximize2,
  Pause,
  Play,
  PlayCircle,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type { MaterialItem } from '../../types/lms';
import { convertMediaUrl, type ConvertedMedia } from '../../services/mediaConverter';
import { formatDurationHMS, formatTimerClock } from '../../utils/formatters';

function buildCleanPdfPreviewUrl(url: string): string {
  const base = (url || '').split('#')[0];
  return `${base}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`;
}

function getProviderLabel(provider: ConvertedMedia['provider'], isVideo: boolean): string {
  if (provider === 'youtube') return 'YouTube Auto-Embed';
  if (provider === 'gdrive') return 'Google Drive Auto-Preview';
  if (provider === 'video_direct') return 'Video Langsung Inline';
  if (provider === 'pdf_direct') return 'Modul PDF Inline';
  return isVideo ? 'Video Pembelajaran Inline' : 'Materi Inline Siap';
}

interface PopupCoords {
  top: number;
  left: number;
  width: number;
}

function calculateViewportPopupCoords(
  rect: DOMRect,
  pointer: { x: number; y: number } | null,
  measuredHeight?: number
): PopupCoords {
  const pad = 14;
  const gap = 14;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(376, Math.max(260, vw - pad * 2));
  const height = measuredHeight || 364;

  // Gunakan bagian kartu yang benar-benar terlihat di layar aktif (viewport)
  const visibleTop = Math.max(pad, rect.top);
  const visibleBottom = Math.min(vh - pad, rect.bottom);
  const visibleCenterY =
    visibleBottom > visibleTop
      ? (visibleTop + visibleBottom) / 2
      : pointer?.y ?? vh / 2;

  const clampX = (x: number) => Math.max(pad, Math.min(x, Math.max(pad, vw - width - pad)));
  const clampY = (y: number) => Math.max(pad, Math.min(y, Math.max(pad, vh - height - pad)));

  const spaceRight = vw - rect.right - pad;
  const spaceLeft = rect.left - pad;

  // Prioritas 1: Di samping kanan kartu tepat di depan pandangan layar aktif
  if (spaceRight >= width + gap) {
    return {
      left: clampX(rect.right + gap),
      top: clampY(visibleCenterY - height / 2),
      width,
    };
  }

  // Prioritas 2: Di samping kiri kartu tepat di depan pandangan layar aktif
  if (spaceLeft >= width + gap) {
    return {
      left: clampX(rect.left - width - gap),
      top: clampY(visibleCenterY - height / 2),
      width,
    };
  }

  // Prioritas 3: Di atas atau di bawah kartu (untuk layar menengah/tablet/baris lebar)
  const anchorX = pointer?.x ?? rect.left + rect.width / 2;
  const centeredLeft = clampX(anchorX - width / 2);

  if (rect.top - pad >= height + 12) {
    return {
      left: centeredLeft,
      top: clampY(rect.top - height - 10),
      width,
    };
  }

  if (vh - rect.bottom - pad >= height + 12) {
    return {
      left: centeredLeft,
      top: clampY(rect.bottom + 10),
      width,
    };
  }

  // Fallback: Tepat di tengah-depan layar aktif (viewport) agar tidak pernah terpotong
  return {
    left: clampX((vw - width) / 2),
    top: clampY((vh - height) / 2),
    width,
  };
}

interface MaterialFloatingPreviewProps {
  material: MaterialItem;
  converted: ConvertedMedia;
  coords: PopupCoords;
  watchedSeconds?: number;
  popupRef: React.RefObject<HTMLDivElement | null>;
}

const MaterialFloatingPreview: React.FC<MaterialFloatingPreviewProps> = ({
  material,
  converted,
  coords,
  watchedSeconds,
  popupRef,
}) => {
  const [thumbFailed, setThumbFailed] = useState(false);
  const isVideo = material.jenis === 'Video';

  useEffect(() => {
    setThumbFailed(false);
  }, [material.id, material.rawUrl]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={popupRef}
      role="tooltip"
      data-testid={`material-hover-popup-${material.id}`}
      style={{
        position: 'fixed',
        top: coords.top,
        left: coords.left,
        width: coords.width,
        backgroundColor: 'var(--lms-card-bg)',
        color: 'var(--lms-text)',
        borderColor: 'var(--lms-border)',
      }}
      className="emboss-card pointer-events-none fixed z-[9990] overflow-hidden rounded-3xl border p-3.5 shadow-[0_28px_70px_-12px_rgba(0,0,0,0.6)] ring-1 ring-white/15 backdrop-blur-xl animate-stop-motion-enter"
    >
      {/* Top Status & Badges */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            Preview Materi
          </span>
          <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700">
            {material.jenjang}
          </span>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase text-white shadow-xs ${
            isVideo ? 'bg-amber-600' : 'bg-indigo-700'
          }`}
        >
          {isVideo ? <Video className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
          {material.jenis}
        </span>
      </div>

      {/* Live Visual Preview Stage */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-900 shadow-inner">
        {converted.provider === 'pdf_direct' ? (
          <div className="relative h-full w-full overflow-hidden bg-white">
            <iframe
              src={buildCleanPdfPreviewUrl(converted.originalUrl)}
              title={`Hover Preview ${material.materiTentang}`}
              className="pointer-events-none h-[145%] w-[145%] origin-top-left scale-[0.69] border-0 bg-white"
              tabIndex={-1}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-950/65 to-transparent" />
          </div>
        ) : converted.provider === 'video_direct' ? (
          <video
            src={converted.embedUrl}
            muted
            autoPlay
            loop
            playsInline
            preload="metadata"
            className="h-full w-full bg-black object-cover"
          />
        ) : converted.thumbnailUrl && !thumbFailed ? (
          <>
            <img
              src={converted.thumbnailUrl}
              alt={material.materiTentang}
              onError={() => setThumbFailed(true)}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/92 text-slate-900 shadow-xl backdrop-blur-sm">
                {isVideo ? (
                  <Play className="h-5 w-5 fill-amber-600 text-amber-600" />
                ) : (
                  <FileText className="h-5 w-5 text-indigo-700" />
                )}
              </span>
            </div>
          </>
        ) : converted.provider === 'gdrive' ? (
          <div className="relative h-full w-full overflow-hidden bg-white">
            <iframe
              src={converted.embedUrl}
              title={`Drive Preview ${material.materiTentang}`}
              className="pointer-events-none h-[145%] w-[145%] origin-top-left scale-[0.69] border-0 bg-white"
              tabIndex={-1}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-950/65 to-transparent" />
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
            <p className="text-center text-xs font-bold text-white/95">
              {material.mataPelajaran}
            </p>
          </div>
        )}

        {/* Subject & Duration Overlay */}
        <div className="absolute right-2.5 bottom-2 left-2.5 flex items-center justify-between gap-2 text-[11px] font-bold text-white">
          <span className="truncate rounded-lg bg-slate-950/65 px-2 py-0.5 backdrop-blur-xs">
            {material.mataPelajaran}
          </span>
          {typeof watchedSeconds === 'number' && watchedSeconds > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600/95 px-2 py-0.5 font-mono text-[10px] shadow-xs">
              <Clock className="h-3 w-3" />
              {formatTimerClock(watchedSeconds)}
            </span>
          )}
        </div>
      </div>

      {/* Full Material Title & Action Prompt */}
      <div className="mt-3 space-y-2 px-0.5">
        <div>
          <h5 className="text-sm leading-snug font-extrabold text-slate-900">
            {material.materiTentang}
          </h5>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Eye className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <span>{getProviderLabel(converted.provider, isVideo)}</span>
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px]">
          <span className="font-medium text-slate-500">
            {typeof watchedSeconds === 'number'
              ? watchedSeconds > 0
                ? `Tercatat: ${formatDurationHMS(watchedSeconds)}`
                : 'Belum dipelajari'
              : `Oleh: ${material.createdBy === 'guru' ? 'Guru' : 'Admin'}`}
          </span>
          <span className="inline-flex items-center gap-1 font-extrabold text-indigo-700">
            <Maximize2 className="h-3 w-3 shrink-0" />
            {isVideo ? 'Klik untuk putar' : 'Klik untuk baca'}
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface UseMaterialHoverOptions {
  material: MaterialItem | null;
  suppressed?: boolean;
}

function useMaterialHoverPopup({ material, suppressed = false }: UseMaterialHoverOptions) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const [coords, setCoords] = useState<PopupCoords | null>(null);

  const updateCoords = useCallback((measuredHeight?: number) => {
    if (!triggerRef.current || typeof window === 'undefined') return null;
    const rect = triggerRef.current.getBoundingClientRect();
    return calculateViewportPopupCoords(rect, pointerRef.current, measuredHeight);
  }, []);

  const openHover = useCallback(
    (e?: React.MouseEvent) => {
      if (!material || suppressed) return;
      if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) return;
      if (e) {
        pointerRef.current = { x: e.clientX, y: e.clientY };
      }
      const next = updateCoords();
      if (next) setCoords(next);
    },
    [material, suppressed, updateCoords]
  );

  const moveHover = useCallback(
    (e: React.MouseEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      if (!coords && !suppressed && material) {
        if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) return;
        const next = updateCoords();
        if (next) setCoords(next);
      }
    },
    [coords, suppressed, material, updateCoords]
  );

  const closeHover = useCallback(() => {
    pointerRef.current = null;
    setCoords(null);
  }, []);

  useEffect(() => {
    if (suppressed && coords) {
      setCoords(null);
    }
  }, [suppressed, coords]);

  useLayoutEffect(() => {
    if (!coords || !popupRef.current) return;
    const next = updateCoords(popupRef.current.offsetHeight);
    if (
      next &&
      (Math.abs(next.top - coords.top) > 1 ||
        Math.abs(next.left - coords.left) > 1 ||
        Math.abs(next.width - coords.width) > 1)
    ) {
      setCoords(next);
    }
  }, [coords, updateCoords]);

  useEffect(() => {
    if (!coords) return;
    const handleViewportChange = () => {
      if (!triggerRef.current) {
        setCoords(null);
        return;
      }
      const rect = triggerRef.current.getBoundingClientRect();
      const ptr = pointerRef.current;
      const outOfViewport = rect.bottom < 0 || rect.top > window.innerHeight;
      const pointerLeftCard =
        ptr &&
        (ptr.x < rect.left - 8 ||
          ptr.x > rect.right + 8 ||
          ptr.y < rect.top - 8 ||
          ptr.y > rect.bottom + 8);

      if (outOfViewport || pointerLeftCard) {
        setCoords(null);
        return;
      }
      const next = updateCoords(popupRef.current?.offsetHeight);
      if (next) setCoords(next);
    };

    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);
    return () => {
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [coords, updateCoords]);

  return {
    triggerRef,
    popupRef,
    coords: suppressed ? null : coords,
    openHover,
    moveHover,
    closeHover,
  };
}

interface MaterialHoverTriggerProps {
  material: MaterialItem;
  watchedSeconds?: number;
  onOpen?: (material: MaterialItem) => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * Pembungkus serbaguna agar elemen materi apa pun (mis. baris riwayat belajar atau tombol uji preview)
 * langsung memunculkan popup preview materi tepat di depan layar saat kursor diarahkan.
 */
export const MaterialHoverTrigger: React.FC<MaterialHoverTriggerProps> = ({
  material,
  watchedSeconds,
  onOpen,
  className = '',
  children,
}) => {
  const converted = useMemo(
    () => convertMediaUrl(material.rawUrl, material.jenis),
    [material.rawUrl, material.jenis]
  );
  const { triggerRef, popupRef, coords, openHover, moveHover, closeHover } =
    useMaterialHoverPopup({ material });

  return (
    <>
      <div
        ref={(node) => {
          triggerRef.current = node;
        }}
        onMouseEnter={openHover}
        onMouseMove={moveHover}
        onMouseLeave={closeHover}
        onClick={
          onOpen
            ? () => {
                closeHover();
                onOpen(material);
              }
            : undefined
        }
        role={onOpen ? 'button' : undefined}
        tabIndex={onOpen ? 0 : undefined}
        onKeyDown={
          onOpen
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  closeHover();
                  onOpen(material);
                }
              }
            : undefined
        }
        className={className}
      >
        {children}
      </div>

      {coords && (
        <MaterialFloatingPreview
          material={material}
          converted={converted}
          coords={coords}
          watchedSeconds={watchedSeconds}
          popupRef={popupRef}
        />
      )}
    </>
  );
};

interface MediaViewerModalProps {
  material: MaterialItem | null;
  onClose: () => void;
  trackStudy?: boolean;
  onFlushStudySeconds?: (material: MaterialItem, seconds: number) => void;
  accumulatedSeconds?: number;
}

/**
 * Inline Modal Viewer untuk PDF dan Video (Portaled langsung ke document.body).
 * Selalu muncul tepat di tengah layar aktif (viewport) tanpa terpengaruh scroll/transform halaman,
 * otomatis mengonversi link Google Drive & YouTube, dan merekam durasi belajar siswa secara real-time.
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

  const handleClose = useCallback(() => {
    if (material && trackStudy && unsavedRef.current > 0 && onFlushStudySeconds) {
      const delta = unsavedRef.current;
      unsavedRef.current = 0;
      onFlushStudySeconds(material, delta);
    }
    onClose();
  }, [material, trackStudy, onFlushStudySeconds, onClose]);

  // Lock body scroll & izinkan tombol Escape saat viewer terbuka
  useEffect(() => {
    if (!material) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [material, handleClose]);

  const converted = useMemo(
    () => (material ? convertMediaUrl(material.rawUrl, material.jenis) : null),
    [material]
  );

  if (!material || !converted || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={material.materiTentang}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
      }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 p-3 sm:p-6 backdrop-blur-md"
      onClick={handleClose}
    >
      <div
        className="emboss-card animate-stop-motion-enter m-auto flex h-[85vh] max-h-[85dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl shadow-[0_32px_90px_-12px_rgba(0,0,0,0.75)]"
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
    </div>,
    document.body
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
 * Kartu Visual Materi PDF & Video dengan Thumbnail + Auto Hover Popup di Depan Layar (Viewport Portal).
 * Digunakan bersama di Dashboard Siswa, Dashboard Admin, dan Dashboard Guru untuk semua materi pembelajaran.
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
  const [suppressHover, setSuppressHover] = useState(false);

  const { triggerRef, popupRef, coords, openHover, moveHover, closeHover } =
    useMaterialHoverPopup({
      material,
      suppressed: suppressHover,
    });

  const isVideo = material.jenis === 'Video';

  const handleOpen = () => {
    closeHover();
    onOpen(material);
  };

  return (
    <>
      <article
        ref={(node) => {
          triggerRef.current = node;
        }}
        onMouseEnter={openHover}
        onMouseMove={moveHover}
        onMouseLeave={() => {
          setSuppressHover(false);
          closeHover();
        }}
        className="emboss-card emboss-card-interactive animate-stop-motion-enter group flex flex-col overflow-hidden rounded-3xl"
      >
        {/* Visual Preview Thumbnail Area */}
        <button
          type="button"
          onClick={handleOpen}
          className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-slate-900 text-left focus:outline-none"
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
                src={buildCleanPdfPreviewUrl(converted.originalUrl)}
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
          <div onClick={handleOpen} className="cursor-pointer">
            <h4 className="line-clamp-2 text-sm font-bold text-slate-900 transition-colors group-hover:text-indigo-700 sm:text-base">
              {material.materiTentang}
            </h4>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {getProviderLabel(converted.provider, isVideo)}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={handleOpen}
              className="emboss-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
            >
              {isVideo ? <Play className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
              {isVideo ? 'Putar Video' : 'Baca Modul PDF'}
            </button>

            {onEdit && (
              <button
                type="button"
                onMouseEnter={() => setSuppressHover(true)}
                onMouseLeave={() => setSuppressHover(false)}
                onClick={() => {
                  closeHover();
                  onEdit(material);
                }}
                className="emboss-btn-soft rounded-xl p-2 text-slate-600 hover:text-indigo-700"
                title="Edit materi"
              >
                <Edit3 className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onMouseEnter={() => setSuppressHover(true)}
                onMouseLeave={() => setSuppressHover(false)}
                onClick={() => {
                  closeHover();
                  onDelete(material);
                }}
                className="emboss-btn-soft rounded-xl p-2 text-slate-600 hover:text-rose-600"
                title="Hapus materi"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </article>

      {/* Auto Hover Preview Popup — Muncul langsung di depan layar aktif (Viewport Portal) */}
      {coords && (
        <MaterialFloatingPreview
          material={material}
          converted={converted}
          coords={coords}
          watchedSeconds={watchedSeconds}
          popupRef={popupRef}
        />
      )}
    </>
  );
};
