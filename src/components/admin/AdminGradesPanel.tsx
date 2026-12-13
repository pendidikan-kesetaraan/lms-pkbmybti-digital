import React, { useMemo, useState } from 'react';
import {
  Award,
  Download,
  Printer,
  Table2,
  Trophy,
} from 'lucide-react';
import type { Jenjang } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import { formatDateTimeID, formatTimerClock } from '../../utils/formatters';
import { StopMotionEmptyState } from '../shared/StopMotionUI';

const JENJANG_LIST: Jenjang[] = ['Paket A', 'Paket B', 'Paket C'];

export const AdminGradesPanel: React.FC = () => {
  const { db, pushToast } = useLms();
  const [viewMode, setViewMode] = useState<'detail' | 'rekap'>('detail');
  const [filterJenjang, setFilterJenjang] = useState<'Semua' | Jenjang>('Semua');
  const [filterType, setFilterType] = useState<'semua' | 'latihan' | 'ujian'>('semua');

  const filteredAttempts = useMemo(() => {
    return db.attempts.filter((a) => {
      if (filterJenjang !== 'Semua' && a.jenjang !== filterJenjang) return false;
      if (filterType !== 'semua' && a.assessmentType !== filterType) return false;
      return true;
    });
  }, [db.attempts, filterJenjang, filterType]);

  // Rekapan Nilai per Jenjang (Paket A, B, C) per Siswa
  const rekapByJenjang = useMemo(() => {
    return JENJANG_LIST.map((jenjang) => {
      const students = db.students.filter((s) => s.biodata.jenjang === jenjang);
      const studentRows = students.map((s) => {
        const myAttempts = db.attempts.filter((a) => a.studentId === s.id);
        const latihan = myAttempts.filter((a) => a.assessmentType === 'latihan');
        const ujian = myAttempts.filter((a) => a.assessmentType === 'ujian');
        const avg = (arr: typeof myAttempts) =>
          arr.length > 0
            ? Math.round((arr.reduce((sum, x) => sum + x.score, 0) / arr.length) * 10) / 10
            : null;
        const avgLatihan = avg(latihan);
        const avgUjian = avg(ujian);
        const overall = avg(myAttempts);
        return {
          student: s,
          latihanCount: latihan.length,
          ujianCount: ujian.length,
          avgLatihan,
          avgUjian,
          overall,
        };
      });

      const jenjangAttempts = db.attempts.filter((a) => a.jenjang === jenjang);
      const avgAll =
        jenjangAttempts.length > 0
          ? Math.round(
              (jenjangAttempts.reduce((sum, a) => sum + a.score, 0) /
                jenjangAttempts.length) *
                10
            ) / 10
          : 0;
      const highest =
        jenjangAttempts.length > 0
          ? Math.max(...jenjangAttempts.map((a) => a.score))
          : 0;
      const lowest =
        jenjangAttempts.length > 0
          ? Math.min(...jenjangAttempts.map((a) => a.score))
          : 0;

      return {
        jenjang,
        studentRows,
        totalAttempts: jenjangAttempts.length,
        avgAll,
        highest,
        lowest,
      };
    });
  }, [db.students, db.attempts]);

  const exportCsv = () => {
    const csvEscape = (v: string | number | null) =>
      `"${String(v ?? '').replace(/"/g, '""')}"`;

    let rows: string[][] = [];
    let filename = '';

    if (viewMode === 'detail') {
      filename = `Detail_Nilai_${filterJenjang.replace(/\s+/g, '_')}.csv`;
      rows = [
        [
          'Nama Peserta',
          'Jenjang',
          'Tipe',
          'Mode',
          'Mata Pelajaran',
          'Judul Soal',
          'Benar',
          'Total Soal',
          'Nilai',
          'Durasi',
          'Waktu Submit',
        ],
        ...filteredAttempts.map((a) => [
          a.studentName,
          a.jenjang,
          a.assessmentType.toUpperCase(),
          a.assessmentMode === 'pdf_ljk' ? 'PDF + LJK' : 'Interaktif',
          a.mataPelajaran,
          a.assessmentTitle,
          String(a.correctCount),
          String(a.totalQuestions),
          String(a.score),
          formatTimerClock(a.durationSeconds),
          formatDateTimeID(a.submittedAt),
        ]),
      ];
    } else {
      filename = 'Rekap_Nilai_Per_Jenjang_PKBM_YBTI.csv';
      rows = [
        [
          'Jenjang',
          'Nama Peserta',
          'Username',
          'Jumlah Latihan',
          'Rata-rata Latihan',
          'Jumlah Ujian',
          'Rata-rata Ujian',
          'Nilai Rata-rata Keseluruhan',
        ],
        ...rekapByJenjang.flatMap((group) =>
          group.studentRows.map((r) => [
            group.jenjang,
            r.student.biodata.namaLengkap || r.student.username,
            r.student.username,
            String(r.latihanCount),
            r.avgLatihan !== null ? String(r.avgLatihan) : '-',
            String(r.ujianCount),
            r.avgUjian !== null ? String(r.avgUjian) : '-',
            r.overall !== null ? String(r.overall) : '-',
          ])
        ),
      ];
    }

    const csvContent = '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    pushToast({
      type: 'success',
      title: 'File CSV Excel berhasil diekspor!',
      description: filename,
    });
  };

  return (
    <div className="space-y-6 animate-stop-motion-enter">
      {/* Header Controls */}
      <div className="no-print emboss-card flex flex-col gap-3 rounded-3xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('detail')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all ${
              viewMode === 'detail'
                ? 'emboss-btn-primary text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Table2 className="h-4 w-4" /> Detail Nilai Peserta
          </button>
          <button
            type="button"
            onClick={() => setViewMode('rekap')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all ${
              viewMode === 'rekap'
                ? 'emboss-btn-primary text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Trophy className="h-4 w-4" /> Rekapan per Jenjang (A/B/C)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="emboss-btn-accent inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
          >
            <Download className="h-4 w-4" /> Ekspor CSV / Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="emboss-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700"
          >
            <Printer className="h-4 w-4" /> Cetak Rekap
          </button>
        </div>
      </div>

      {viewMode === 'detail' ? (
        <div className="space-y-4">
          {/* Sub-filters */}
          <div className="no-print flex flex-wrap items-center gap-2">
            {(['Semua', 'Paket A', 'Paket B', 'Paket C'] as const).map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => setFilterJenjang(j)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  filterJenjang === j
                    ? 'hero-gradient text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {j}
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-slate-300" />
            {(
              [
                ['semua', 'Semua Tipe'],
                ['latihan', 'Latihan Soal'],
                ['ujian', 'Ujian Terjadwal'],
              ] as const
            ).map(([t, lbl]) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  filterType === t
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {filteredAttempts.length === 0 ? (
            <StopMotionEmptyState
              variant="exam"
              title="Belum ada hasil nilai pada filter ini"
              description="Nilai otomatis muncul segera setelah peserta didik menyelesaikan Latihan Soal atau Ujian Terjadwal."
            />
          ) : (
            <div className="emboss-card overflow-hidden rounded-3xl p-5">
              <h3 className="mb-4 text-base font-extrabold text-slate-900">
                Daftar Nilai Peserta Didik ({filteredAttempts.length} entri)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-3 font-bold">Peserta</th>
                      <th className="py-2.5 pr-3 font-bold">Jenjang</th>
                      <th className="py-2.5 pr-3 font-bold">Tipe & Mode</th>
                      <th className="py-2.5 pr-3 font-bold">Mapel & Judul</th>
                      <th className="py-2.5 pr-3 font-bold">Benar</th>
                      <th className="py-2.5 pr-3 font-bold">Nilai</th>
                      <th className="py-2.5 font-bold">Waktu Submit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAttempts.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 font-bold text-slate-900 whitespace-nowrap">
                          {a.studentName}
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span className="inline-block whitespace-nowrap rounded-lg bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700">
                            {a.jenjang}
                          </span>
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span
                            className={`inline-block rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                              a.assessmentType === 'ujian'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {a.assessmentType}
                          </span>
                          <span className="ml-1.5 text-[11px] text-slate-500">
                            {a.assessmentMode === 'pdf_ljk' ? 'PDF+LJK' : 'Interaktif'}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-bold text-slate-800">{a.assessmentTitle}</p>
                          <p className="text-[11px] text-slate-500">{a.mataPelajaran}</p>
                        </td>
                        <td className="py-3 pr-3 font-mono font-semibold text-slate-700">
                          {a.correctCount}/{a.totalQuestions}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`rounded-lg px-2.5 py-1 font-mono font-extrabold ${
                              a.score >= 70
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {a.score}
                          </span>
                        </td>
                        <td className="py-3 font-mono text-slate-500">
                          {formatDateTimeID(a.submittedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* === REKAPAN PER JENJANG (PAKET A, B, C) === */
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {rekapByJenjang.map((g) => (
              <div key={g.jenjang} className="emboss-card rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-xl bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-800">
                    {g.jenjang}
                  </span>
                  <Award className="h-5 w-5 text-amber-600" />
                </div>
                <p className="mt-3 font-mono text-3xl font-extrabold text-slate-900">
                  {g.avgAll}
                </p>
                <p className="text-xs text-slate-500">
                  Rata-rata jenjang • {g.totalAttempts} hasil nilai
                </p>
                <div className="mt-3 flex justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="text-emerald-700 font-bold">Tertinggi: {g.highest}</span>
                  <span className="text-slate-500 font-semibold">Terendah: {g.lowest}</span>
                </div>
              </div>
            ))}
          </div>

          {rekapByJenjang.map((g) => (
            <section key={g.jenjang} className="emboss-card overflow-hidden rounded-3xl p-5">
              <h3 className="mb-3 text-base font-extrabold text-slate-900">
                Rekap Nilai Peserta Didik — {g.jenjang}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-bold">Nama Peserta</th>
                      <th className="py-2 pr-3 font-bold">Rata-rata Latihan</th>
                      <th className="py-2 pr-3 font-bold">Rata-rata Ujian</th>
                      <th className="py-2 font-bold">Nilai Akhir Rata-rata</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {g.studentRows.map((r) => (
                      <tr key={r.student.id}>
                        <td className="py-2.5 pr-3 font-bold text-slate-900">
                          {r.student.biodata.namaLengkap || r.student.username}
                        </td>
                        <td className="py-2.5 pr-3 font-mono">
                          {r.avgLatihan !== null ? `${r.avgLatihan} (${r.latihanCount}x)` : '-'}
                        </td>
                        <td className="py-2.5 pr-3 font-mono">
                          {r.avgUjian !== null ? `${r.avgUjian} (${r.ujianCount}x)` : '-'}
                        </td>
                        <td className="py-2.5">
                          {r.overall !== null ? (
                            <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 font-mono font-extrabold text-emerald-800">
                              {r.overall}
                            </span>
                          ) : (
                            <span className="text-slate-400">Belum ada nilai</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
