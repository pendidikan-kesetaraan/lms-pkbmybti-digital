import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Clock,
  FileText,
  Users,
  Video,
} from 'lucide-react';
import type { Jenjang } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import { formatDateTimeID, formatDurationHMS } from '../../utils/formatters';
import { StopMotionEmptyState } from '../shared/StopMotionUI';

export const AdminMonitoringPanel: React.FC = () => {
  const { db } = useLms();
  const [filterJenjang, setFilterJenjang] = useState<'Semua' | Jenjang>('Semua');

  const rows = useMemo(() => {
    const filteredStudents = db.students.filter(
      (s) => filterJenjang === 'Semua' || s.biodata.jenjang === filterJenjang
    );

    return filteredStudents
      .map((s) => {
        const logs = db.studyLogs.filter((l) => l.studentId === s.id);
        let pdfSeconds = 0;
        let videoSeconds = 0;
        let lastActivity = '';

        for (const l of logs) {
          if (l.jenis === 'PDF') pdfSeconds += l.durationSeconds;
          else videoSeconds += l.durationSeconds;
          if (!lastActivity || l.updatedAt > lastActivity) {
            lastActivity = l.updatedAt;
          }
        }

        const attempts = db.attempts.filter((a) => a.studentId === s.id);
        const avgScore =
          attempts.length > 0
            ? Math.round(
                (attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length) * 10
              ) / 10
            : null;

        return {
          student: s,
          pdfSeconds,
          videoSeconds,
          totalSeconds: pdfSeconds + videoSeconds,
          lastActivity,
          attemptCount: attempts.length,
          avgScore,
        };
      })
      .sort((a, b) => b.totalSeconds - a.totalSeconds);
  }, [db.students, db.studyLogs, db.attempts, filterJenjang]);

  const kpi = useMemo(() => {
    const published = db.students.filter((s) => s.status === 'published').length;
    const draft = db.students.filter((s) => s.status === 'draft').length;
    const totalPdf = rows.reduce((acc, r) => acc + r.pdfSeconds, 0);
    const totalVideo = rows.reduce((acc, r) => acc + r.videoSeconds, 0);
    const filteredAttempts = db.attempts.filter(
      (a) => filterJenjang === 'Semua' || a.jenjang === filterJenjang
    );
    const avgScore =
      filteredAttempts.length > 0
        ? Math.round(
            (filteredAttempts.reduce((acc, a) => acc + a.score, 0) /
              filteredAttempts.length) *
              10
          ) / 10
        : 0;
    return { published, draft, totalPdf, totalVideo, avgScore };
  }, [db.students, db.attempts, rows, filterJenjang]);

  const maxBarSeconds = useMemo(() => {
    return Math.max(60, ...rows.map((r) => Math.max(r.pdfSeconds, r.videoSeconds)));
  }, [rows]);

  return (
    <div className="space-y-6 animate-stop-motion-enter">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="emboss-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Akun Siswa</span>
            <div className="hero-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-extrabold text-slate-900">
            {kpi.published}{' '}
            <span className="text-xs font-semibold text-emerald-600">Published</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {kpi.draft} akun masih berstatus Draft
          </p>
        </div>

        <div className="emboss-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total Baca PDF</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md">
              <FileText className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-mono text-base font-extrabold text-slate-900 sm:text-lg">
            {formatDurationHMS(kpi.totalPdf)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Filter aktif: {filterJenjang}
          </p>
        </div>

        <div className="emboss-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total Tonton Video</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-600 text-white shadow-md">
              <Video className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-mono text-base font-extrabold text-slate-900 sm:text-lg">
            {formatDurationHMS(kpi.totalVideo)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {db.materials.length} total materi PDF & Video tersedia
          </p>
        </div>

        <div className="emboss-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Rata-Rata Nilai</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-extrabold text-emerald-700">
            {kpi.avgScore}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Dari {db.attempts.length} pengerjaan latihan & ujian
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="emboss-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-indigo-700" />
          <span className="text-sm font-extrabold text-slate-900">
            Monitoring Aktivitas Belajar per Jenjang
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['Semua', 'Paket A', 'Paket B', 'Paket C'] as const).map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => setFilterJenjang(j)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                filterJenjang === j
                  ? 'emboss-btn-primary text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {j}
            </button>
          ))}
        </div>
      </div>

      {/* Grafik Perbandingan Durasi Baca PDF vs Tonton Video */}
      <div className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Grafik Durasi Membaca PDF vs Menonton Video
            </h3>
            <p className="text-xs text-slate-500">
              Visualisasi real-time akumulasi waktu belajar setiap peserta didik.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-indigo-800">
              <span className="h-3 w-3 rounded-sm hero-gradient" /> Membaca PDF
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="h-3 w-3 rounded-sm bg-amber-500" /> Menonton Video
            </span>
          </div>
        </div>

        {rows.length === 0 ? (
          <StopMotionEmptyState
            variant="books"
            title="Belum ada peserta didik pada jenjang ini"
            description="Pilih filter jenjang lain atau buat akun siswa baru pada menu Manajemen Akun Siswa."
          />
        ) : (
          <div className="space-y-4">
            {rows.map((r) => {
              const pdfPct = Math.round((r.pdfSeconds / maxBarSeconds) * 100);
              const vidPct = Math.round((r.videoSeconds / maxBarSeconds) * 100);
              return (
                <div
                  key={r.student.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-800">
                        {r.student.biodata.namaLengkap || r.student.username}
                      </span>
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700">
                        {r.student.biodata.jenjang || 'Belum pilih'}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-600">
                      Total: {formatDurationHMS(r.totalSeconds)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px] font-bold text-indigo-700">PDF</span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className="hero-gradient h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(r.pdfSeconds > 0 ? 3 : 0, pdfPct)}%` }}
                        />
                      </div>
                      <span className="w-36 text-right font-mono text-[11px] text-slate-600">
                        {formatDurationHMS(r.pdfSeconds)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px] font-bold text-amber-700">Video</span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
                          style={{ width: `${Math.max(r.videoSeconds > 0 ? 3 : 0, vidPct)}%` }}
                        />
                      </div>
                      <span className="w-36 text-right font-mono text-[11px] text-slate-600">
                        {formatDurationHMS(r.videoSeconds)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tabel Detail Monitoring */}
      <div className="emboss-card overflow-hidden rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-emerald-600" />
          <h3 className="text-base font-extrabold text-slate-900">
            Tabel Rekap Durasi Belajar Peserta Didik
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-3 font-bold">Nama Siswa</th>
                <th className="py-2.5 pr-3 font-bold">Jenjang</th>
                <th className="py-2.5 pr-3 font-bold">Durasi Baca PDF</th>
                <th className="py-2.5 pr-3 font-bold">Durasi Tonton Video</th>
                <th className="py-2.5 pr-3 font-bold">Total Durasi</th>
                <th className="py-2.5 pr-3 font-bold">Rata-rata Nilai</th>
                <th className="py-2.5 font-bold">Aktivitas Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.student.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-3">
                    <p className="font-bold text-slate-900">
                      {r.student.biodata.namaLengkap || '(Belum diisi)'}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">@{r.student.username}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                      {r.student.biodata.jenjang || '-'}
                    </span>
                  </td>
                  <td className="py-3 pr-3 font-mono text-slate-700">
                    {formatDurationHMS(r.pdfSeconds)}
                  </td>
                  <td className="py-3 pr-3 font-mono text-slate-700">
                    {formatDurationHMS(r.videoSeconds)}
                  </td>
                  <td className="py-3 pr-3 font-mono font-extrabold text-indigo-900">
                    {formatDurationHMS(r.totalSeconds)}
                  </td>
                  <td className="py-3 pr-3">
                    {r.avgScore !== null ? (
                      <span className="rounded-lg bg-emerald-100 px-2 py-0.5 font-mono font-extrabold text-emerald-800">
                        {r.avgScore} ({r.attemptCount}x)
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="py-3 font-mono text-slate-500">
                    {r.lastActivity ? formatDateTimeID(r.lastActivity) : 'Belum aktif'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
