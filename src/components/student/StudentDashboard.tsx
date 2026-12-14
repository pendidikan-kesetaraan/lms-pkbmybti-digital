import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cloud,
  FileText,
  Lock,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  UserCircle2,
  Video,
} from 'lucide-react';
import type { AssessmentItem, MaterialItem } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import {
  formatCountdownMs,
  formatDateTimeID,
  formatDurationHMS,
  getExamStatus,
} from '../../utils/formatters';
import { AppShell, type NavItem } from '../shared/AppShell';
import { StudentBiodataForm } from '../shared/StudentBiodataForm';
import { MaterialVisualCard, MediaViewerModal } from '../shared/MediaViewerModal';
import { ResolvedImage, StopMotionEmptyState } from '../shared/StopMotionUI';
import { AssessmentRunnerModal } from './AssessmentRunnerModal';

type StudentMainMenu = 'profil' | 'ruang_belajar';
type RuangBelajarSubmenu = 'statistik' | 'materi' | 'latihan' | 'ujian';

export const StudentDashboard: React.FC = () => {
  const {
    db,
    currentStudent,
    syncStatus,
    refreshFromCloud,
    updateStudent,
    recordStudySeconds,
    submitAssessmentAttempt,
    pushToast,
  } = useLms();

  const [mainMenu, setMainMenu] = useState<StudentMainMenu>('ruang_belajar');
  const [subMenu, setSubMenu] = useState<RuangBelajarSubmenu>('statistik');

  // Materi filters & inline viewer
  const [materialTypeFilter, setMaterialTypeFilter] = useState<'Semua' | 'PDF' | 'Video'>('Semua');
  const [materialSubjectFilter, setMaterialSubjectFilter] = useState<string>('Semua');
  const [materialSearch, setMaterialSearch] = useState('');
  const [showAllJenjang, setShowAllJenjang] = useState(false);
  const [activeMaterial, setActiveMaterial] = useState<MaterialItem | null>(null);

  // Active Quiz / Exam Runner
  const [activeAssessment, setActiveAssessment] = useState<AssessmentItem | null>(null);

  // Live 1-second clock for scheduled exams countdown & lock status
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!currentStudent) return null;

  const cms = db.cmsConfig;
  const studentJenjang = currentStudent.biodata.jenjang;

  // Study logs milik siswa ini
  const studentLogs = useMemo(
    () => db.studyLogs.filter((l) => l.studentId === currentStudent.id),
    [db.studyLogs, currentStudent.id]
  );

  const studyTotals = useMemo(() => {
    let pdfSeconds = 0;
    let videoSeconds = 0;
    for (const log of studentLogs) {
      if (log.jenis === 'PDF') pdfSeconds += log.durationSeconds;
      else videoSeconds += log.durationSeconds;
    }
    return {
      pdfSeconds,
      videoSeconds,
      totalSeconds: pdfSeconds + videoSeconds,
    };
  }, [studentLogs]);

  // Materi sesuai jenjang siswa (Paket A, B, atau C), dengan opsi melihat semua jenjang
  const ownJenjangMaterials = useMemo(() => {
    if (!studentJenjang) return db.materials;
    return db.materials.filter((m) => m.jenjang === studentJenjang);
  }, [db.materials, studentJenjang]);

  const jenjangMaterials = useMemo(() => {
    if (!studentJenjang || showAllJenjang) return db.materials;
    return ownJenjangMaterials;
  }, [db.materials, ownJenjangMaterials, studentJenjang, showAllJenjang]);

  const availableSubjects = useMemo(() => {
    const set = new Set(jenjangMaterials.map((m) => m.mataPelajaran));
    return ['Semua', ...Array.from(set)];
  }, [jenjangMaterials]);

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    return jenjangMaterials.filter((m) => {
      if (materialTypeFilter !== 'Semua' && m.jenis !== materialTypeFilter) return false;
      if (materialSubjectFilter !== 'Semua' && m.mataPelajaran !== materialSubjectFilter) {
        return false;
      }
      if (
        q &&
        !m.mataPelajaran.toLowerCase().includes(q) &&
        !m.materiTentang.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [jenjangMaterials, materialTypeFilter, materialSubjectFilter, materialSearch]);

  // Latihan & Ujian sesuai jenjang siswa
  const studentLatihan = useMemo(
    () =>
      db.assessments.filter(
        (a) => a.type === 'latihan' && (!studentJenjang || a.jenjang === studentJenjang)
      ),
    [db.assessments, studentJenjang]
  );

  const studentUjian = useMemo(
    () =>
      db.assessments.filter(
        (a) => a.type === 'ujian' && (!studentJenjang || a.jenjang === studentJenjang)
      ),
    [db.assessments, studentJenjang]
  );

  const studentAttempts = useMemo(
    () => db.attempts.filter((att) => att.studentId === currentStudent.id),
    [db.attempts, currentStudent.id]
  );

  const dashboardGallery = useMemo(
    () => cms.gallery.filter((g) => g.showOnDashboard),
    [cms.gallery]
  );

  // 2 Menu Utama Dashboard Siswa
  const navItems: NavItem[] = [
    {
      id: 'profil',
      label: cms.menuLabels.siswaProfil,
      shortLabel: 'Profil',
      icon: <UserCircle2 className="h-5 w-5" />,
    },
    {
      id: 'ruang_belajar',
      label: cms.menuLabels.siswaRuangBelajar,
      shortLabel: 'Ruang Belajar',
      icon: <BookOpen className="h-5 w-5" />,
      badge: studentUjian.filter((u) => getExamStatus(u.startAt, u.endAt, nowMs) === 'sedang_berlangsung').length || undefined,
    },
  ];

  const watchedMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of studentLogs) {
      map.set(l.materialId, (map.get(l.materialId) || 0) + l.durationSeconds);
    }
    return map;
  }, [studentLogs]);

  const handleSaveBiodata = (updated: typeof currentStudent) => {
    updateStudent(currentStudent.id, () => updated);
    pushToast({
      type: 'success',
      title: 'Profil & Biodata berhasil disimpan!',
      description: 'Seluruh data diri dan dokumen persyaratan telah diperbarui.',
    });
  };

  return (
    <AppShell
      roleBadge={`Siswa • ${studentJenjang || 'Jenjang Belum Dipilih'}`}
      userTitle={currentStudent.biodata.namaLengkap || currentStudent.username}
      userSubtitle={`@${currentStudent.username} • ${studentJenjang || 'Lengkapi Profil'}`}
      navItems={navItems}
      activeNavId={mainMenu}
      onSelectNav={(id) => setMainMenu(id as StudentMainMenu)}
      pageBg={cms.backgrounds.siswa}
    >
      {mainMenu === 'profil' ? (
        /* === MENU 1: PROFIL & BIODATA === */
        <StudentBiodataForm student={currentStudent} onSave={handleSaveBiodata} />
      ) : (
        /* === MENU 2: RUANG BELAJAR SISWA === */
        <div className="space-y-6 animate-stop-motion-enter">
          {/* Welcome Banner */}
          <div className="hero-gradient relative overflow-hidden rounded-3xl p-5 text-white shadow-xl sm:p-6">
            <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  {studentJenjang
                    ? `Kurikulum Aktif: ${studentJenjang}`
                    : 'Pilih Jenjang di Menu Profil & Biodata'}
                </span>
                <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">
                  {`Halo, ${currentStudent.biodata.namaLengkap || currentStudent.username}!`}
                </h2>
                <p className="mt-1 max-w-xl text-xs text-white/85 sm:text-sm">
                  Pantau durasi belajar otomatis, akses materi PDF & Video inline, kerjakan latihan soal, dan ikuti ujian terjadwal Anda.
                </p>
              </div>
              {!studentJenjang && (
                <button
                  type="button"
                  onClick={() => setMainMenu('profil')}
                  className="emboss-btn-accent shrink-0 rounded-2xl px-4 py-2.5 text-xs font-extrabold"
                >
                  Pilih Jenjang Paket Sekarang
                </button>
              )}
            </div>
          </div>

          {/* 4 Submenu Tabs Ruang Belajar */}
          <div className="emboss-card grid grid-cols-2 gap-2 rounded-3xl p-2 sm:grid-cols-4">
            {(
              [
                {
                  id: 'statistik',
                  label: 'Statistik Durasi',
                  icon: <BarChart3 className="h-4 w-4" />,
                },
                {
                  id: 'materi',
                  label: 'Materi PDF & Video',
                  icon: <BookOpen className="h-4 w-4" />,
                  count: jenjangMaterials.length,
                },
                {
                  id: 'latihan',
                  label: 'Latihan Soal',
                  icon: <ClipboardCheck className="h-4 w-4" />,
                  count: studentLatihan.length,
                },
                {
                  id: 'ujian',
                  label: 'Ujian Terjadwal',
                  icon: <CalendarClock className="h-4 w-4" />,
                  count: studentUjian.length,
                },
              ] as const
            ).map((tab) => {
              const active = subMenu === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`siswa-subtab-${tab.id}`}
                  type="button"
                  onClick={() => setSubMenu(tab.id)}
                  className={`flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-xs font-extrabold transition-all sm:text-sm ${
                    active
                      ? 'emboss-btn-primary text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span className="truncate">{tab.label}</span>
                  {'count' in tab && (
                    <span
                      className={`rounded-lg px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* === SUBMENU 1: STATISTIK DURASI BELAJAR === */}
          {subMenu === 'statistik' && (
            <div className="space-y-6 animate-stop-motion-enter">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="emboss-card rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Durasi Membaca Materi / PDF
                    </span>
                    <div className="hero-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md">
                      <FileText className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 font-mono text-lg font-extrabold text-slate-900 sm:text-xl">
                    {formatDurationHMS(studyTotals.pdfSeconds)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Terekam otomatis setiap kali Anda membuka modul PDF.
                  </p>
                </div>

                <div className="emboss-card rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Durasi Menonton Video
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
                      <Video className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 font-mono text-lg font-extrabold text-slate-900 sm:text-xl">
                    {formatDurationHMS(studyTotals.videoSeconds)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Terekam otomatis saat memutar video pembelajaran inline.
                  </p>
                </div>

                <div className="emboss-card rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Total Akumulasi Belajar
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
                      <Clock className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 font-mono text-lg font-extrabold text-emerald-700 sm:text-xl">
                    {formatDurationHMS(studyTotals.totalSeconds)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {studentAttempts.length} latihan & ujian telah diselesaikan.
                  </p>
                </div>
              </div>

              {/* Proporsi Visual Membaca vs Menonton */}
              <div className="emboss-card rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-slate-900">
                    Proporsi & Riwayat Aktivitas Belajar
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSubMenu('materi')}
                    className="emboss-btn-primary rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    Lanjut Belajar Materi →
                  </button>
                </div>

                {studyTotals.totalSeconds > 0 ? (
                  <>
                    <div className="mt-4">
                      <div className="flex justify-between text-xs font-bold text-slate-600">
                        <span>
                          PDF (
                          {Math.round((studyTotals.pdfSeconds / studyTotals.totalSeconds) * 100)}%)
                        </span>
                        <span>
                          Video (
                          {Math.round(
                            (studyTotals.videoSeconds / studyTotals.totalSeconds) * 100
                          )}
                          %)
                        </span>
                      </div>
                      <div className="mt-1.5 flex h-4 w-full overflow-hidden rounded-full bg-slate-200 shadow-inner">
                        <div
                          className="hero-gradient h-full transition-all"
                          style={{
                            width: `${(studyTotals.pdfSeconds / studyTotals.totalSeconds) * 100}%`,
                          }}
                        />
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all"
                          style={{
                            width: `${(studyTotals.videoSeconds / studyTotals.totalSeconds) * 100}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="mt-5 divide-y divide-slate-100">
                      {studentLogs.map((log) => (
                        <div
                          key={log.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${
                                log.jenis === 'Video' ? 'bg-amber-600' : 'hero-gradient'
                              }`}
                            >
                              {log.jenis === 'Video' ? (
                                <Video className="h-4 w-4" />
                              ) : (
                                <FileText className="h-4 w-4" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-800">
                                {log.materialTitle}
                              </p>
                              <p className="text-xs text-slate-500">
                                {log.mataPelajaran} • Diperbarui {formatDateTimeID(log.updatedAt)}
                              </p>
                            </div>
                          </div>
                          <span className="rounded-xl bg-slate-100 px-3 py-1.5 font-mono text-xs font-extrabold text-slate-800">
                            {formatDurationHMS(log.durationSeconds)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="mt-4">
                    <StopMotionEmptyState
                      variant="books"
                      title="Belum ada catatan durasi belajar"
                      description="Mulai buka materi PDF atau Video di submenu Materi PDF & Video untuk merekam waktu belajar Anda secara otomatis."
                      action={
                        <button
                          type="button"
                          onClick={() => setSubMenu('materi')}
                          className="emboss-btn-primary rounded-2xl px-5 py-2.5 text-xs font-extrabold"
                        >
                          Buka Materi Pembelajaran
                        </button>
                      }
                    />
                  </div>
                )}
              </div>

              {/* CMS Gallery / Banner Informasi */}
              {dashboardGallery.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                    Informasi & Galeri PKBM YBTI
                  </h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {dashboardGallery.map((g) => (
                      <div
                        key={g.id}
                        className="emboss-card flex flex-col overflow-hidden rounded-3xl sm:flex-row"
                      >
                        <div className="aspect-[16/10] w-full shrink-0 bg-slate-200 sm:aspect-auto sm:w-44">
                          <ResolvedImage
                            fileRef={g.image}
                            alt={g.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex flex-col justify-center p-4">
                          {g.badge && (
                            <span className="mb-1.5 w-fit rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              {g.badge}
                            </span>
                          )}
                          <h4 className="text-sm font-extrabold text-slate-900">{g.title}</h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-500">
                            {g.caption}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* === SUBMENU 2: MATERI PDF & VIDEO === */}
          {subMenu === 'materi' && (
            <div className="space-y-5 animate-stop-motion-enter">
              <div className="emboss-card flex flex-col gap-3 rounded-3xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {studentJenjang && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAllJenjang(false);
                            setMaterialSubjectFilter('Semua');
                          }}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                            !showAllJenjang
                              ? 'hero-gradient text-white shadow-sm'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          Khusus {studentJenjang} ({ownJenjangMaterials.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAllJenjang(true);
                            setMaterialSubjectFilter('Semua');
                          }}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                            showAllJenjang
                              ? 'bg-amber-600 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          Semua Jenjang ({db.materials.length})
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold ${
                        syncStatus === 'synced'
                          ? 'bg-emerald-50 text-emerald-700'
                          : syncStatus === 'syncing'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      <Cloud className="h-3.5 w-3.5" />
                      {syncStatus === 'synced'
                        ? 'Sinkron Cloud'
                        : syncStatus === 'syncing'
                          ? 'Menyinkronkan...'
                          : 'Offline'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void refreshFromCloud()}
                      className="emboss-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                      />
                      Muat Ulang
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    {(['Semua', 'PDF', 'Video'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setMaterialTypeFilter(t)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                          materialTypeFilter === t
                            ? 'hero-gradient text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {t === 'Semua' ? 'Semua Media' : t}
                      </button>
                    ))}

                    <select
                      value={materialSubjectFilter}
                      onChange={(e) => setMaterialSubjectFilter(e.target.value)}
                      className="emboss-input rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      {availableSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj === 'Semua' ? 'Semua Mata Pelajaran' : subj}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="relative min-w-[210px]">
                    <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={materialSearch}
                      onChange={(e) => setMaterialSearch(e.target.value)}
                      placeholder="Cari materi pelajaran..."
                      className="emboss-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
                    />
                  </div>
                </div>
              </div>

              {filteredMaterials.length === 0 ? (
                <StopMotionEmptyState
                  variant="books"
                  title="Belum ada materi untuk filter ini"
                  description="Materi akan tampil otomatis menyesuaikan Jenjang Paket Anda saat ditambahkan oleh Guru atau Admin. Anda juga bisa klik 'Semua Jenjang' atau 'Muat Ulang'."
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredMaterials.map((mat) => (
                    <MaterialVisualCard
                      key={mat.id}
                      material={mat}
                      watchedSeconds={watchedMap.get(mat.id) || 0}
                      onOpen={(item) => setActiveMaterial(item)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === SUBMENU 3: LATIHAN SOAL UMUM === */}
          {subMenu === 'latihan' && (
            <div className="space-y-5 animate-stop-motion-enter">
              {studentLatihan.length === 0 ? (
                <StopMotionEmptyState
                  variant="exam"
                  title="Belum ada latihan soal tersedia"
                  description="Latihan soal umum untuk jenjang Anda belum diinput oleh Admin."
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {studentLatihan.map((item) => {
                    const myAttempts = studentAttempts.filter(
                      (a) => a.assessmentId === item.id
                    );
                    const latest = myAttempts[0];
                    const totalQ =
                      item.mode === 'bulk'
                        ? item.questions?.length || 0
                        : item.questionCount || 0;

                    return (
                      <article
                        key={item.id}
                        className="emboss-card emboss-card-interactive flex flex-col justify-between rounded-3xl p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-xl bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-700">
                              {item.jenjang} • {item.mataPelajaran}
                            </span>
                            <span className="rounded-xl bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                              {item.mode === 'pdf_ljk' ? 'PDF + LJK Digital' : 'Pilihan Ganda'}
                            </span>
                          </div>

                          <h3 className="mt-3 text-base font-extrabold text-slate-900">
                            {item.title}
                          </h3>
                          {item.description && (
                            <p className="mt-1 text-xs leading-relaxed text-slate-500">
                              {item.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                            <span className="font-semibold">{totalQ} Butir Soal</span>
                            <span>•</span>
                            <span>{myAttempts.length}x dikerjakan</span>
                          </div>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                          {latest ? (
                            <div className="flex items-center gap-2">
                              <Trophy className="h-4 w-4 text-emerald-600" />
                              <div>
                                <p className="text-[10px] font-bold uppercase text-slate-400">
                                  Nilai Terakhir
                                </p>
                                <p className="font-mono text-sm font-extrabold text-emerald-700">
                                  {latest.score} ({latest.correctCount}/{latest.totalQuestions})
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400">
                              Belum dikerjakan
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setActiveAssessment(item)}
                            className="emboss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                          >
                            <Play className="h-3.5 w-3.5" />
                            {latest ? 'Kerjakan Ulang' : 'Mulai Latihan'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Riwayat Nilai Latihan */}
              {studentAttempts.filter((a) => a.assessmentType === 'latihan').length > 0 && (
                <div className="emboss-card rounded-3xl p-5">
                  <h3 className="mb-3 text-sm font-extrabold text-slate-900">
                    Riwayat Nilai Latihan Soal Anda
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-3 font-bold">Judul Latihan</th>
                          <th className="py-2 pr-3 font-bold">Mapel</th>
                          <th className="py-2 pr-3 font-bold">Benar</th>
                          <th className="py-2 pr-3 font-bold">Nilai</th>
                          <th className="py-2 font-bold">Waktu Submit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {studentAttempts
                          .filter((a) => a.assessmentType === 'latihan')
                          .map((att) => (
                            <tr key={att.id}>
                              <td className="py-2.5 pr-3 font-bold text-slate-800">
                                {att.assessmentTitle}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-600">{att.mataPelajaran}</td>
                              <td className="py-2.5 pr-3 font-mono">
                                {att.correctCount}/{att.totalQuestions}
                              </td>
                              <td className="py-2.5 pr-3">
                                <span className="rounded-lg bg-emerald-100 px-2 py-0.5 font-mono font-extrabold text-emerald-800">
                                  {att.score}
                                </span>
                              </td>
                              <td className="py-2.5 font-mono text-slate-500">
                                {formatDateTimeID(att.submittedAt)}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* === SUBMENU 4: UJIAN TERJADWAL === */}
          {subMenu === 'ujian' && (
            <div className="space-y-5 animate-stop-motion-enter">
              {studentUjian.length === 0 ? (
                <StopMotionEmptyState
                  variant="graduation"
                  title="Belum ada Ujian yang dijadwalkan"
                  description="Ujian hanya akan aktif setelah diinput dan dijadwalkan oleh Admin PKBM YBTI untuk jenjang Anda."
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {studentUjian.map((exam) => {
                    const status = getExamStatus(exam.startAt, exam.endAt, nowMs);
                    const submitted = studentAttempts.find((a) => a.assessmentId === exam.id);
                    const startMs = exam.startAt ? new Date(exam.startAt).getTime() : 0;
                    const endMs = exam.endAt ? new Date(exam.endAt).getTime() : 0;
                    const canStart = status === 'sedang_berlangsung' && !submitted;
                    const totalQ =
                      exam.mode === 'bulk'
                        ? exam.questions?.length || 0
                        : exam.questionCount || 0;

                    return (
                      <article
                        key={exam.id}
                        className="emboss-card flex flex-col justify-between rounded-3xl p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                              {exam.jenjang} • {exam.mataPelajaran}
                            </span>
                            {submitted ? (
                              <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Selesai Dikerjakan
                              </span>
                            ) : status === 'sedang_berlangsung' ? (
                              <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm">
                                <Clock className="h-3.5 w-3.5" /> Sedang Berlangsung
                              </span>
                            ) : status === 'belum_dimulai' ? (
                              <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-800">
                                <Lock className="h-3.5 w-3.5" /> Belum Dimulai
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-xl bg-slate-200 px-2.5 py-1 text-[11px] font-extrabold text-slate-600">
                                <Lock className="h-3.5 w-3.5" /> Selesai
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 text-base font-extrabold text-slate-900">
                            {exam.title}
                          </h3>
                          {exam.description && (
                            <p className="mt-1 text-xs text-slate-500">{exam.description}</p>
                          )}

                          <div className="mt-4 space-y-1.5 rounded-2xl bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200/60">
                            <div className="flex justify-between">
                              <span>Mulai:</span>
                              <span className="font-mono font-bold text-slate-800">
                                {formatDateTimeID(exam.startAt)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Berakhir:</span>
                              <span className="font-mono font-bold text-slate-800">
                                {formatDateTimeID(exam.endAt)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Durasi & Format:</span>
                              <span className="font-bold text-indigo-800">
                                {exam.durationMinutes || 45} Menit • {totalQ} Soal (
                                {exam.mode === 'pdf_ljk' ? 'PDF + LJK' : 'Interaktif'})
                              </span>
                            </div>
                          </div>

                          {/* Countdown Box */}
                          {!submitted && status === 'belum_dimulai' && (
                            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-900">
                              Dibuka dalam:{' '}
                              <span className="font-mono">
                                {formatCountdownMs(startMs - nowMs)}
                              </span>
                            </div>
                          )}
                          {!submitted && status === 'sedang_berlangsung' && (
                            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-bold text-emerald-900">
                              Batas jendela ujian tersisa:{' '}
                              <span className="font-mono">
                                {formatCountdownMs(endMs - nowMs)}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                          {submitted ? (
                            <div className="flex w-full items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2.5">
                              <span className="text-xs font-bold text-emerald-800">
                                Nilai Ujian Anda
                              </span>
                              <span className="font-mono text-base font-extrabold text-emerald-700">
                                {submitted.score} ({submitted.correctCount}/{submitted.totalQuestions})
                              </span>
                            </div>
                          ) : canStart ? (
                            <button
                              type="button"
                              onClick={() => setActiveAssessment(exam)}
                              className="emboss-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold"
                            >
                              <Play className="h-4 w-4" /> Mulai Kerjakan Ujian Sekarang
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 py-2.5 text-xs font-bold text-slate-500"
                            >
                              <Lock className="h-4 w-4" />
                              {status === 'belum_dimulai'
                                ? 'Ujian Terkunci Hingga Jadwal Mulai'
                                : 'Waktu Ujian Telah Berakhir'}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Inline Media Viewer Modal dengan Study Timer Otomatis */}
      <MediaViewerModal
        material={activeMaterial}
        onClose={() => setActiveMaterial(null)}
        trackStudy={true}
        accumulatedSeconds={activeMaterial ? watchedMap.get(activeMaterial.id) || 0 : 0}
        onFlushStudySeconds={(mat, sec) => recordStudySeconds(currentStudent.id, mat, sec)}
      />

      {/* Interactive Assessment Runner (Bulk & Split-Screen PDF + LJK) */}
      {activeAssessment && (
        <AssessmentRunnerModal
          assessment={activeAssessment}
          student={currentStudent}
          onSubmit={(answers, durationSeconds) => {
            const attempt = submitAssessmentAttempt(
              activeAssessment,
              currentStudent,
              answers,
              durationSeconds
            );
            pushToast({
              type: 'success',
              title: `Nilai Anda: ${attempt.score}`,
              description: `${attempt.correctCount} benar dari ${attempt.totalQuestions} soal telah tercatat.`,
            });
            return attempt;
          }}
          onClose={() => setActiveAssessment(null)}
        />
      )}
    </AppShell>
  );
};
