import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import type { PageBgSetting, StoredFileRef } from '../../types/lms';
import { resolveFileUrl } from '../../services/storage/indexedDb';
import { useLms } from '../../context/LmsContext';

export function useResolvedFileUrl(ref?: StoredFileRef | null): string | null {
  const [url, setUrl] = useState<string | null>(ref?.source === 'url' ? ref.url || null : null);

  useEffect(() => {
    let active = true;
    if (!ref) {
      setUrl(null);
      return;
    }
    if (ref.source === 'url') {
      setUrl(ref.url || null);
      return;
    }
    resolveFileUrl(ref).then((resolved) => {
      if (active) setUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [ref?.id, ref?.source, ref?.url]);

  return url;
}

export const ResolvedImage: React.FC<{
  fileRef?: StoredFileRef | null;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}> = ({ fileRef, alt, className, fallback }) => {
  const url = useResolvedFileUrl(fileRef);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!url || failed) {
    return <>{fallback ?? null}</>;
  }

  return (
    <img
      src={url}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
};

export const PageBackgroundLayer: React.FC<{ setting?: PageBgSetting }> = ({ setting }) => {
  const url = useResolvedFileUrl(setting?.image);
  if (!url || !setting || setting.opacity <= 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="h-full w-full bg-cover bg-center bg-no-repeat transition-all duration-300"
        style={{
          backgroundImage: `url("${url}")`,
          opacity: Math.max(0, Math.min(1, setting.opacity / 100)),
          filter: setting.blur > 0 ? `blur(${setting.blur}px)` : undefined,
          transform: setting.blur > 0 ? 'scale(1.06)' : undefined,
        }}
      />
    </div>
  );
};

export const StopMotionLoader: React.FC<{ label?: string }> = ({
  label = 'Memuat ruang belajar...',
}) => (
  <div className="flex flex-col items-center justify-center gap-3 py-10">
    <div className="animate-stop-motion-book flex h-14 w-14 items-center justify-center rounded-2xl hero-gradient text-white shadow-lg">
      <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none">
        <path
          d="M8 12C8 9.8 9.8 8 12 8H22V38H12C9.8 38 8 36.2 8 34V12Z"
          fill="rgba(255,255,255,0.22)"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <path
          d="M40 12C40 9.8 38.2 8 36 8H26V38H36C38.2 38 40 36.2 40 34V12Z"
          fill="rgba(255,255,255,0.34)"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <path d="M24 9V38" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    </div>
    <p className="text-sm font-semibold text-slate-600">{label}</p>
  </div>
);

export const StopMotionEmptyState: React.FC<{
  variant?: 'books' | 'exam' | 'folder' | 'graduation';
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ variant = 'books', title, description, action }) => {
  return (
    <div className="emboss-card animate-stop-motion-enter flex flex-col items-center justify-center rounded-3xl px-6 py-12 text-center">
      <div className="animate-stop-motion-float mb-4 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-100 to-indigo-50/90 shadow-inner">
        {variant === 'books' && (
          <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
            <rect x="14" y="46" width="52" height="14" rx="4" fill="#1E3A8A" />
            <rect x="18" y="49" width="44" height="3" rx="1.5" fill="#93C5FD" />
            <rect x="18" y="32" width="46" height="13" rx="4" fill="#D97706" />
            <rect x="22" y="36" width="32" height="3" rx="1.5" fill="#FEF3C7" />
            <rect x="22" y="18" width="40" height="13" rx="4" fill="#059669" />
            <circle cx="54" cy="24" r="3" fill="#A7F3D0" />
          </svg>
        )}
        {variant === 'exam' && (
          <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
            <rect x="18" y="14" width="44" height="54" rx="8" fill="#1E3A8A" />
            <rect x="24" y="22" width="32" height="38" rx="4" fill="#F8FAFC" />
            <rect x="30" y="10" width="20" height="8" rx="4" fill="#D97706" />
            <path d="M29 33H51M29 41H47M29 49H43" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="53" cy="53" r="9" fill="#059669" />
            <path d="M49 53L52 56L57 50" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {variant === 'folder' && (
          <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
            <path d="M12 24C12 20.7 14.7 18 18 18H33L39 24H62C65.3 24 68 26.7 68 30V58C68 61.3 65.3 64 62 64H18C14.7 64 12 61.3 12 58V24Z" fill="#1E3A8A" />
            <rect x="20" y="32" width="40" height="24" rx="4" fill="#F8FAFC" />
            <path d="M28 42H52M28 49H44" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}
        {variant === 'graduation' && (
          <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
            <path d="M40 16L70 30L40 44L10 30L40 16Z" fill="#1E3A8A" />
            <path d="M22 37V52C22 57 30 61 40 61C50 61 58 57 58 52V37L40 46L22 37Z" fill="#312E81" />
            <path d="M64 33V52" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="64" cy="55" r="4" fill="#D97706" />
          </svg>
        )}
      </div>
      <h3 className="text-lg font-bold text-slate-800">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useLms();
  if (toasts.length === 0) return null;

  return (
    <div className="no-print pointer-events-none fixed right-4 bottom-20 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 md:bottom-6">
      {toasts.map((t) => {
        const iconMap = {
          success: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />,
          error: <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />,
          warning: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />,
          info: <Info className="h-5 w-5 shrink-0 text-indigo-600" />,
        };
        const accentMap = {
          success: 'border-l-4 border-l-emerald-500',
          error: 'border-l-4 border-l-rose-500',
          warning: 'border-l-4 border-l-amber-500',
          info: 'border-l-4 border-l-indigo-500',
        };
        return (
          <div
            key={t.id}
            className={`emboss-card animate-stop-motion-enter pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5 ${accentMap[t.type]}`}
          >
            {iconMap[t.type]}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-800">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 text-xs text-slate-600">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
