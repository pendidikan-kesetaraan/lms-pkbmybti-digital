import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import type { UserRole } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import { PageBackgroundLayer, ResolvedImage } from '../shared/StopMotionUI';

export const LoginPage: React.FC = () => {
  const { db, login } = useLms();
  const [activeRole, setActiveRole] = useState<UserRole>('siswa');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showDemoHelper, setShowDemoHelper] = useState(false);

  const cms = db.cmsConfig;
  const loginGallery = cms.gallery.filter((g) => g.showOnLogin);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const result = login(activeRole, { username, password, token });
    if (!result.ok && result.error) {
      setErrorMsg(result.error);
    }
  };

  const applyDemo = (creds: { username: string; password: string }) => {
    setActiveRole('siswa');
    setErrorMsg('');
    setUsername(creds.username);
    setPassword(creds.password);
  };

  const roleTabs: { id: UserRole; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      id: 'siswa',
      label: 'Siswa',
      icon: <GraduationCap className="h-4 w-4" />,
      desc: 'Username & Password akun terpublikasi',
    },
    {
      id: 'guru',
      label: 'Guru',
      icon: <BookOpen className="h-4 w-4" />,
      desc: 'Masuk dengan Token Guru',
    },
    {
      id: 'admin',
      label: 'Admin',
      icon: <ShieldCheck className="h-4 w-4" />,
      desc: 'Masuk dengan Token Administrator',
    },
  ];

  return (
    <div
      className="relative flex min-h-screen flex-col justify-between overflow-x-hidden"
      style={{ backgroundColor: 'var(--lms-bg)' }}
    >
      <PageBackgroundLayer setting={cms.backgrounds.login} />

      {/* Subtle ambient decorative glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 12% 18%, color-mix(in srgb, var(--lms-grad-from) 14%, transparent), transparent 42%), radial-gradient(circle at 88% 82%, color-mix(in srgb, var(--lms-accent) 12%, transparent), transparent 42%)',
        }}
      />

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Hero / Brand Showcase */}
          <section className="space-y-6 lg:col-span-7">
            <div className="flex items-center gap-4">
              <div className="emboss-card flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-3xl p-1.5 sm:h-20 sm:w-20">
                <ResolvedImage
                  fileRef={cms.logo}
                  alt={cms.title}
                  className="h-full w-full rounded-2xl object-contain"
                  fallback={<GraduationCap className="h-10 w-10 text-indigo-800" />}
                />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  {cms.title}
                </h1>
                <p className="mt-1 text-xs font-semibold text-slate-600 sm:text-sm">
                  {cms.subtitle}
                </p>
              </div>
            </div>

            <div className="emboss-card rounded-3xl p-5 sm:p-6">
              <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
                {cms.welcomeText}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { label: 'Paket A', sub: 'Setara SD' },
                  { label: 'Paket B', sub: 'Setara SMP' },
                  { label: 'Paket C', sub: 'Setara SMA' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="emboss-inset rounded-2xl px-3 py-2.5 text-center"
                  >
                    <p className="text-xs font-extrabold text-indigo-900 sm:text-sm">
                      {item.label}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">{item.sub}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Galeri Dokumentasi / Banner Informasi dari CMS */}
            {loginGallery.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {loginGallery.slice(0, 4).map((item) => (
                  <figure
                    key={item.id}
                    className="emboss-card emboss-card-interactive overflow-hidden rounded-3xl"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-200">
                      <ResolvedImage
                        fileRef={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                      {item.badge && (
                        <span className="absolute top-2.5 left-2.5 rounded-xl bg-slate-900/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <figcaption className="p-3.5">
                      <h3 className="line-clamp-1 text-xs font-extrabold text-slate-900 sm:text-sm">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                        {item.caption}
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          {/* Right Login Card */}
          <section className="lg:col-span-5">
            <div className="emboss-card animate-stop-motion-enter rounded-3xl p-6 sm:p-7">
              <div className="mb-5 text-center">
                <h2 className="text-xl font-extrabold text-slate-900">Masuk ke Portal LMS</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Pilih peran akses Anda di bawah ini untuk memulai sesi.
                </p>
              </div>

              {/* 3 Role Tabs */}
              <div
                role="tablist"
                aria-label="Pilih Role Login"
                className="emboss-inset mb-5 grid grid-cols-3 gap-1.5 rounded-2xl p-1.5"
              >
                {roleTabs.map((tab) => {
                  const active = activeRole === tab.id;
                  return (
                    <button
                      key={tab.id}
                      id={`login-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setActiveRole(tab.id);
                        setToken('');
                        setShowSecret(false);
                        setErrorMsg('');
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                        active
                          ? 'emboss-btn-primary text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Error Message */}
              {errorMsg && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {activeRole === 'siswa' ? (
                  <>
                    <div>
                      <label
                        htmlFor="siswa-username"
                        className="mb-1.5 block text-xs font-bold text-slate-700"
                      >
                        Username Siswa
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                        <input
                          id="siswa-username"
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Contoh: siswa_c1"
                          autoComplete="username"
                          className="emboss-input w-full rounded-xl py-2.5 pr-4 pl-10 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="siswa-password"
                        className="mb-1.5 block text-xs font-bold text-slate-700"
                      >
                        Password Siswa
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                        <input
                          id="siswa-password"
                          type={showSecret ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Masukkan password dari Admin"
                          autoComplete="current-password"
                          className="emboss-input w-full rounded-xl py-2.5 pr-11 pl-10 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSecret((s) => !s)}
                          className="absolute top-2.5 right-3 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                          aria-label="Tampilkan atau sembunyikan password"
                        >
                          {showSecret ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Hanya akun berstatus <strong className="text-emerald-700">Published</strong> oleh Admin yang dapat masuk.
                      </p>
                    </div>
                  </>
                ) : (
                  <div>
                    <label
                      htmlFor="role-token"
                      className="mb-1.5 block text-xs font-bold text-slate-700"
                    >
                      Token Akses {activeRole === 'admin' ? 'Administrator' : 'Guru / Tutor'}
                    </label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                      <input
                        id="role-token"
                        type={showSecret ? 'text' : 'password'}
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder={
                          activeRole === 'admin'
                            ? 'Masukkan token Admin...'
                            : 'Masukkan token Guru...'
                        }
                        className="emboss-input w-full rounded-xl py-2.5 pr-11 pl-10 font-mono text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecret((s) => !s)}
                        className="absolute top-2.5 right-3 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                        aria-label="Tampilkan atau sembunyikan token"
                      >
                        {showSecret ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      {activeRole === 'admin'
                        ? 'Token Admin dapat diubah kapan saja melalui menu Pengaturan Token Akses.'
                        : 'Token Guru dikelola oleh Administrator PKBM YBTI.'}
                    </p>
                  </div>
                )}

                <button
                  id="login-submit-btn"
                  type="submit"
                  className="emboss-btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold"
                >
                  <UserCheck className="h-4 w-4" />
                  Masuk sebagai {activeRole === 'admin' ? 'Admin' : activeRole === 'guru' ? 'Guru' : 'Siswa'}
                </button>
              </form>

              {/* Collapsible Quick Demo Credentials Helper */}
              <div className="mt-5 border-t border-slate-200/70 pt-4">
                <button
                  type="button"
                  onClick={() => setShowDemoHelper((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                    Info Akses & Akun Demo Siswa
                  </span>
                  {showDemoHelper ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>

                {showDemoHelper && (
                  <div className="mt-2.5 space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3 text-[11px]">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveRole('admin');
                          setToken('');
                          setShowSecret(false);
                          setErrorMsg('');
                        }}
                        className="emboss-btn-soft rounded-xl px-2.5 py-2 text-left"
                      >
                        <p className="font-extrabold text-indigo-900">Admin</p>
                        <p className="font-mono text-[10px] text-slate-500">Token: ****</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveRole('guru');
                          setToken('');
                          setShowSecret(false);
                          setErrorMsg('');
                        }}
                        className="emboss-btn-soft rounded-xl px-2.5 py-2 text-left"
                      >
                        <p className="font-extrabold text-amber-800">Guru</p>
                        <p className="font-mono text-[10px] text-slate-500">Token: ****</p>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          applyDemo({ username: 'siswa_a1', password: 'paketa123' })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:border-indigo-300"
                      >
                        <p className="font-bold text-slate-800">Siswa Paket A</p>
                        <p className="font-mono text-[10px] text-slate-500">siswa_a1 / paketa123</p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyDemo({ username: 'siswa_b1', password: 'paketb123' })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:border-indigo-300"
                      >
                        <p className="font-bold text-slate-800">Siswa Paket B</p>
                        <p className="font-mono text-[10px] text-slate-500">siswa_b1 / paketb123</p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyDemo({ username: 'siswa_c1', password: 'paketc123' })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:border-indigo-300"
                      >
                        <p className="font-bold text-slate-800">Siswa Paket C</p>
                        <p className="font-mono text-[10px] text-slate-500">siswa_c1 / paketc123</p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyDemo({ username: 'siswa_draft1', password: 'draft123' })
                        }
                        className="rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-left hover:border-rose-300"
                      >
                        <p className="font-bold text-rose-800">Uji Akun Draft</p>
                        <p className="font-mono text-[10px] text-rose-600">
                          siswa_draft1 (ditolak)
                        </p>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="relative z-10 border-t border-slate-200/70 bg-white/75 px-4 py-3.5 text-center text-xs text-slate-500 backdrop-blur-sm">
        {cms.footerText}
      </footer>
    </div>
  );
};
