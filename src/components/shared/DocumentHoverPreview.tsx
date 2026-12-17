import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Eye, FileText, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import type { StoredFileRef } from '../../types/lms';
import { formatFileSize } from '../../utils/formatters';
import { downloadSingleDocument } from '../../services/zipService';
import { useResolvedFileUrl } from './StopMotionUI';

interface DocumentHoverPreviewProps {
  fileRef?: StoredFileRef | null;
  label?: string;
  compact?: boolean;
  allowDownload?: boolean;
  className?: string;
}

/**
 * Komponen Dokumen dengan:
 * 1. Hover Preview Otomatis via Portal ke document.body (selalu muncul tepat di depan layar aktif / viewport)
 * 2. Klik untuk Lightbox Full-Screen Preview (gambar maupun PDF inline)
 * 3. Opsional tombol Download Satuan
 */
export const DocumentHoverPreview: React.FC<DocumentHoverPreviewProps> = ({
  fileRef,
  label,
  compact = false,
  allowDownload = true,
  className = '',
}) => {
  const url = useResolvedFileUrl(fileRef);
  const triggerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const [hoverPos, setHoverPos] = useState<{ top: number; left: number } | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const computePosition = useCallback((measuredHeight?: number) => {
    if (!triggerRef.current || typeof window === 'undefined') return null;
    const rect = triggerRef.current.getBoundingClientRect();
    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const popupWidth = Math.min(300, vw - pad * 2);
    const popupHeight = measuredHeight || popupRef.current?.offsetHeight || 292;

    let left = rect.left + rect.width / 2 - popupWidth / 2;
    left = Math.max(pad, Math.min(left, vw - popupWidth - pad));

    let top = rect.top - popupHeight - 10;
    if (top < pad) {
      top = rect.bottom + 10;
    }
    if (top + popupHeight > vh - pad) {
      top = Math.max(pad, vh - popupHeight - pad);
    }

    return { top, left };
  }, []);

  const openHover = useCallback(
    (e?: React.MouseEvent) => {
      if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) return;
      if (e) {
        pointerRef.current = { x: e.clientX, y: e.clientY };
      }
      const next = computePosition();
      if (next) setHoverPos(next);
    },
    [computePosition]
  );

  const closeHover = useCallback(() => {
    pointerRef.current = null;
    setHoverPos(null);
  }, []);

  useLayoutEffect(() => {
    if (!hoverPos || !popupRef.current) return;
    const next = computePosition(popupRef.current.offsetHeight);
    if (
      next &&
      (Math.abs(next.top - hoverPos.top) > 1 || Math.abs(next.left - hoverPos.left) > 1)
    ) {
      setHoverPos(next);
    }
  }, [hoverPos, computePosition]);

  useEffect(() => {
    if (!hoverPos) return;
    const handleViewportChange = () => {
      if (!triggerRef.current) {
        setHoverPos(null);
        return;
      }
      const rect = triggerRef.current.getBoundingClientRect();
      const ptr = pointerRef.current;
      if (
        rect.bottom < 0 ||
        rect.top > window.innerHeight ||
        (ptr &&
          (ptr.x < rect.left - 4 ||
            ptr.x > rect.right + 4 ||
            ptr.y < rect.top - 4 ||
            ptr.y > rect.bottom + 4))
      ) {
        setHoverPos(null);
        return;
      }
      const next = computePosition();
      if (next) setHoverPos(next);
    };

    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);
    return () => {
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [hoverPos, computePosition]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen]);

  if (!fileRef) {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-400">
        Belum diunggah
      </span>
    );
  }

  const isPdf =
    fileRef.mimeType.includes('pdf') || fileRef.name.toLowerCase().endsWith('.pdf');
  const isImage =
    fileRef.mimeType.startsWith('image/') ||
    /\.(png|jpe?g|gif|webp|svg)$/i.test(fileRef.name);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await downloadSingleDocument(fileRef);
  };

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={openHover}
        onMouseMove={(e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY };
        }}
        onMouseLeave={closeHover}
        onClick={() => {
          closeHover();
          setLightboxOpen(true);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            closeHover();
            setLightboxOpen(true);
          }
        }}
        className={`group relative inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200/80 bg-white/95 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
        } ${className}`}
        title="Arahkan kursor untuk preview cepat • Klik untuk layar penuh"
      >
        {/* Mini thumbnail */}
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 ${
            compact ? 'h-6 w-6' : 'h-9 w-9'
          }`}
        >
          {isImage && url ? (
            <img src={url} alt={fileRef.name} className="h-full w-full object-cover" />
          ) : isPdf ? (
            <FileText className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} text-rose-600`} />
          ) : (
            <ImageIcon className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} text-indigo-600`} />
          )}
        </div>

        <div className="min-w-0 flex-1 text-left">
          <p className="truncate font-semibold text-slate-700 group-hover:text-indigo-700">
            {label || fileRef.name}
          </p>
          {!compact && (
            <p className="truncate text-[11px] text-slate-400">
              {fileRef.name} • {formatFileSize(fileRef.size)}
            </p>
          )}
        </div>

        <Eye className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-indigo-600" />

        {allowDownload && (
          <button
            type="button"
            onClick={handleDownload}
            className="rounded-lg p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"
            title="Unduh berkas ini"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Floating Auto Hover Preview Popup — Portaled to document.body */}
      {hoverPos &&
        url &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popupRef}
            style={{
              position: 'fixed',
              top: hoverPos.top,
              left: hoverPos.left,
              width: 'min(300px, calc(100vw - 24px))',
              backgroundColor: 'var(--lms-card-bg)',
              color: 'var(--lms-text)',
              borderColor: 'var(--lms-border)',
            }}
            className="emboss-card pointer-events-none fixed z-[9990] rounded-2xl border p-3 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] ring-1 ring-white/15 backdrop-blur-xl animate-stop-motion-enter"
          >
            <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
              <span className="truncate text-xs font-bold text-slate-800">
                {label || fileRef.name}
              </span>
              <span className="shrink-0 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                {isPdf ? 'PDF' : 'GAMBAR'}
              </span>
            </div>
            <div className="relative h-44 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              {isImage ? (
                <img
                  src={url}
                  alt={fileRef.name}
                  className="h-full w-full bg-slate-50 object-contain"
                />
              ) : isPdf ? (
                <iframe
                  src={`${url.split('#')[0]}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                  title={`Preview ${fileRef.name}`}
                  className="pointer-events-none h-full w-full border-0 bg-white"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-4 text-center text-xs text-slate-500">
                  <FileText className="mb-2 h-8 w-8 text-slate-400" />
                  {fileRef.name}
                </div>
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between px-0.5 pb-0.5 text-[11px] leading-normal text-slate-500">
              <span className="shrink-0">{formatFileSize(fileRef.size)}</span>
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                <Maximize2 className="h-3 w-3 shrink-0" /> Klik untuk layar penuh
              </span>
            </div>
          </div>,
          document.body
        )}

      {/* Full-Screen Lightbox Modal — Portaled to document.body */}
      {lightboxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            style={{ position: 'fixed', inset: 0, zIndex: 9999 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 p-3 sm:p-6 backdrop-blur-md"
            onClick={() => setLightboxOpen(false)}
          >
            <div
              className="emboss-card animate-stop-motion-enter relative m-auto flex h-[85vh] max-h-[85dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl shadow-[0_32px_90px_-12px_rgba(0,0,0,0.75)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-5 py-3.5">
                <div className="min-w-0">
                  <h4 className="truncate text-base font-bold text-slate-900">
                    {label ? `${label} — ${fileRef.name}` : fileRef.name}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {fileRef.mimeType} • {formatFileSize(fileRef.size)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {allowDownload && (
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="emboss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                    >
                      <Download className="h-4 w-4" /> Unduh Berkas
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    className="emboss-btn-soft rounded-xl p-2 text-slate-600"
                    aria-label="Tutup lightbox"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
                {!url ? (
                  <p className="text-sm text-slate-500">Memuat berkas...</p>
                ) : isImage ? (
                  <img
                    src={url}
                    alt={fileRef.name}
                    className="max-h-full max-w-full rounded-xl object-contain shadow-lg"
                  />
                ) : isPdf ? (
                  <iframe
                    src={`${url.split('#')[0]}#toolbar=1&view=FitH`}
                    title={fileRef.name}
                    className="h-full w-full rounded-xl border border-slate-200 bg-white shadow-inner"
                  />
                ) : (
                  <div className="text-center">
                    <FileText className="mx-auto mb-3 h-14 w-14 text-slate-400" />
                    <p className="text-sm font-semibold text-slate-700">{fileRef.name}</p>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="emboss-btn-primary mt-4 rounded-xl px-4 py-2 text-sm font-bold"
                    >
                      Unduh untuk Membuka
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

