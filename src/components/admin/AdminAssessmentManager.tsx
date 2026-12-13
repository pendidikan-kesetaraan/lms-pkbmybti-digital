import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AnswerOption, Jenjang } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import {
  formatDateTimeID,
  getExamStatus,
  SUBJECTS_BY_JENJANG,
} from '../../utils/formatters';
import { parseBulkQuestions, SAMPLE_BULK_QUESTIONS } from '../../utils/questionParser';
import { convertMediaUrl } from '../../services/mediaConverter';
import { StopMotionEmptyState } from '../shared/StopMotionUI';

const ALL_OPTS: AnswerOption[] = ['A', 'B', 'C', 'D', 'E'];

function toLocalDateTimeInput(offsetHours: number): string {
  const d = new Date(Date.now() + offsetHours * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const AdminAssessmentManager: React.FC = () => {
  const { db, addAssessment, deleteAssessment, pushToast } = useLms();

  const [type, setType] = useState<'latihan' | 'ujian'>('latihan');
  const [mode, setMode] = useState<'bulk' | 'pdf_ljk'>('bulk');
  const [jenjang, setJenjang] = useState<Jenjang>('Paket C');
  const [mataPelajaran, setMataPelajaran] = useState<string>(SUBJECTS_BY_JENJANG['Paket C'][0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Exam Scheduling
  const [startAtLocal, setStartAtLocal] = useState(() => toLocalDateTimeInput(0));
  const [endAtLocal, setEndAtLocal] = useState(() => toLocalDateTimeInput(6));
  const [durationMinutes, setDurationMinutes] = useState<number>(45);

  // Mode 1: Bulk Copy-Paste Text
  const [bulkText, setBulkText] = useState('');

  // Mode 2: PDF + Digital LJK
  const [pdfUrl, setPdfUrl] = useState('');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [optionCount, setOptionCount] = useState<4 | 5>(4);
  const [answerKeys, setAnswerKeys] = useState<Record<number, AnswerOption>>({
    1: 'A',
    2: 'B',
    3: 'C',
    4: 'D',
    5: 'A',
  });
  const [quickKeyString, setQuickKeyString] = useState('');

  const [listFilter, setListFilter] = useState<'semua' | 'latihan' | 'ujian'>('semua');

  const parsedBulk = useMemo(() => parseBulkQuestions(bulkText), [bulkText]);
  const pdfConversion = useMemo(
    () => (pdfUrl.trim() ? convertMediaUrl(pdfUrl, 'PDF') : null),
    [pdfUrl]
  );
  const optionLetters = useMemo(() => ALL_OPTS.slice(0, optionCount), [optionCount]);

  const handleJenjangChange = (j: Jenjang) => {
    setJenjang(j);
    setMataPelajaran(SUBJECTS_BY_JENJANG[j][0]);
  };

  const handleQuestionCountChange = (val: number) => {
    const clamped = Math.max(1, Math.min(100, val || 1));
    setQuestionCount(clamped);
    setAnswerKeys((prev) => {
      const next: Record<number, AnswerOption> = {};
      for (let i = 1; i <= clamped; i++) {
        next[i] = prev[i] || 'A';
      }
      return next;
    });
  };

  const applyQuickKeys = () => {
    const letters = quickKeyString
      .toUpperCase()
      .replace(/[^A-E]/g, '')
      .split('') as AnswerOption[];
    if (letters.length === 0) return;

    const allowed = new Set(optionLetters);
    const nextKeys: Record<number, AnswerOption> = { ...answerKeys };
    const limit = Math.min(letters.length, 100);
    if (limit > questionCount) setQuestionCount(limit);

    for (let i = 0; i < limit; i++) {
      const k = allowed.has(letters[i]) ? letters[i] : 'A';
      nextKeys[i + 1] = k;
    }
    setAnswerKeys(nextKeys);
    pushToast({
      type: 'success',
      title: `${limit} kunci jawaban LJK berhasil diterapkan!`,
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      pushToast({ type: 'error', title: 'Judul Latihan / Ujian wajib diisi.' });
      return;
    }

    if (type === 'ujian') {
      const startMs = new Date(startAtLocal).getTime();
      const endMs = new Date(endAtLocal).getTime();
      if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
        pushToast({
          type: 'error',
          title: 'Jadwal tidak valid',
          description: 'Waktu Selesai Ujian harus lebih lambat daripada Waktu Mulai.',
        });
        return;
      }
    }

    if (mode === 'bulk') {
      if (parsedBulk.questions.length === 0) {
        pushToast({
          type: 'error',
          title: 'Belum ada soal yang berhasil diparsing',
          description: 'Tempel soal sesuai contoh format atau klik "Muat Contoh Format".',
        });
        return;
      }

      addAssessment({
        type,
        mode: 'bulk',
        title: title.trim(),
        jenjang,
        mataPelajaran,
        description: description.trim() || undefined,
        questions: parsedBulk.questions,
        ...(type === 'ujian'
          ? {
              startAt: new Date(startAtLocal).toISOString(),
              endAt: new Date(endAtLocal).toISOString(),
              durationMinutes: Math.max(5, durationMinutes),
            }
          : {}),
      });
    } else {
      if (!pdfUrl.trim()) {
        pushToast({ type: 'error', title: 'Link PDF Soal wajib diisi untuk Mode PDF + LJK.' });
        return;
      }

      const finalKeys: Record<number, AnswerOption> = {};
      for (let i = 1; i <= questionCount; i++) {
        finalKeys[i] = answerKeys[i] || 'A';
      }

      addAssessment({
        type,
        mode: 'pdf_ljk',
        title: title.trim(),
        jenjang,
        mataPelajaran,
        description: description.trim() || undefined,
        pdfUrl: pdfUrl.trim(),
        questionCount,
        optionCount,
        answerKeys: finalKeys,
        ...(type === 'ujian'
          ? {
              startAt: new Date(startAtLocal).toISOString(),
              endAt: new Date(endAtLocal).toISOString(),
              durationMinutes: Math.max(5, durationMinutes),
            }
          : {}),
      });
    }

    pushToast({
      type: 'success',
      title: `${type === 'ujian' ? 'Ujian Terjadwal' : 'Latihan Soal'} berhasil diterbitkan!`,
      description: `${jenjang} • ${mataPelajaran} — ${title.trim()}`,
    });
    setTitle('');
    setDescription('');
    setBulkText('');
    setPdfUrl('');
  };

  const filteredList = useMemo(() => {
    if (listFilter === 'semua') return db.assessments;
    return db.assessments.filter((a) => a.type === listFilter);
  }, [db.assessments, listFilter]);

  return (
    <div className="space-y-6 animate-stop-motion-enter">
      {/* Builder Form */}
      <form onSubmit={handleCreate} className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="hero-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                Buat Soal Latihan & Ujian Terjadwal (2 Mode Input)
              </h2>
              <p className="text-xs text-slate-500">
                Pilih Mode 1 (Copy-Paste Cepat / Bulk Text) atau Mode 2 (PDF Soal + Lembar Jawaban Digital LJK).
              </p>
            </div>
          </div>

          {/* Toggle Tipe: Latihan vs Ujian */}
          <div className="emboss-inset flex gap-1 rounded-2xl p-1">
            {(
              [
                ['latihan', 'Latihan Soal Umum'],
                ['ujian', 'Ujian Terjadwal'],
              ] as const
            ).map(([t, lbl]) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all ${
                  type === t ? 'emboss-btn-primary text-white' : 'text-slate-600'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Metadata Soal */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Jenjang Paket</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Paket A', 'Paket B', 'Paket C'] as Jenjang[]).map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => handleJenjangChange(j)}
                  className={`rounded-xl py-2 text-xs font-bold ${
                    jenjang === j
                      ? 'hero-gradient text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {j}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Mata Pelajaran
            </label>
            <select
              value={mataPelajaran}
              onChange={(e) => setMataPelajaran(e.target.value)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium"
            >
              {SUBJECTS_BY_JENJANG[jenjang].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Judul {type === 'ujian' ? 'Ujian' : 'Latihan'} <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'ujian'
                  ? 'Contoh: Ujian Akhir Semester Matematika'
                  : 'Contoh: Latihan Bab 2 Persamaan Linear'
              }
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Petunjuk / Deskripsi Singkat (Opsional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Bacalah soal dengan teliti sebelum memilih jawaban."
              className="emboss-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        {/* Jadwal Ujian (Hanya tampil jika type === 'ujian') */}
        {type === 'ujian' && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-amber-900">
              <CalendarClock className="h-4 w-4" /> Pengaturan Jadwal & Durasi Ujian (Otomatis Mengunci Akses Siswa di Luar Jadwal)
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tanggal & Jam Mulai
                </label>
                <input
                  type="datetime-local"
                  value={startAtLocal}
                  onChange={(e) => setStartAtLocal(e.target.value)}
                  className="emboss-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tanggal & Jam Selesai
                </label>
                <input
                  type="datetime-local"
                  value={endAtLocal}
                  onChange={(e) => setEndAtLocal(e.target.value)}
                  className="emboss-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Durasi Pengerjaan (Menit)
                </label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="emboss-input w-full rounded-xl px-3 py-2 font-mono text-xs font-bold"
                />
              </div>
            </div>
          </div>
        )}

        {/* Mode Selector: Mode 1 vs Mode 2 */}
        <div className="mt-6">
          <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Pilih Mode Input Soal
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('bulk')}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                mode === 'bulk'
                  ? 'border-indigo-500 bg-indigo-50/75 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  mode === 'bulk' ? 'hero-gradient text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  Mode 1 — Copy-Paste Cepat (Bulk Text)
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tempel soal dari Excel/Word/Notepad, otomatis diparsing menjadi kuis pilihan ganda interaktif.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('pdf_ljk')}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                mode === 'pdf_ljk'
                  ? 'border-amber-500 bg-amber-50/75 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  mode === 'pdf_ljk'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  Mode 2 — PDF Soal + Lembar Jawaban Digital (LJK)
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Masukkan link PDF soal & kunci jawaban A–E; siswa melihat split-screen PDF & LJK otomatis.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* === MODE 1 CONTENT === */}
        {mode === 'bulk' ? (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600">
                Format didukung:{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold">
                  1. Pertanyaan | A. ... | B. ... | C. ... | D. ... | Kunci: A
                </code>{' '}
                (atau copy-paste kolom Excel / multi-baris).
              </div>
              <button
                type="button"
                onClick={() => setBulkText(SAMPLE_BULK_QUESTIONS)}
                className="emboss-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-indigo-800"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Muat Contoh Format
              </button>
            </div>

            <textarea
              rows={7}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={`Tempel soal di sini...\nContoh:\n1. Hasil dari 12 x 4 adalah... | A. 36 | B. 42 | C. 48 | D. 54 | Kunci: C`}
              className="emboss-input w-full rounded-2xl p-3.5 font-mono text-xs leading-relaxed"
            />

            {/* Live Parser Status & Preview */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      parsedBulk.questions.length > 0 ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                  Hasil Parsing Otomatis: {parsedBulk.questions.length} Soal Terdeteksi
                </span>
              </div>

              {parsedBulk.warnings.length > 0 && (
                <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                  <p className="flex items-center gap-1 font-bold">
                    <AlertTriangle className="h-3.5 w-3.5" /> Catatan Parser:
                  </p>
                  <ul className="mt-1 list-disc pl-4">
                    {parsedBulk.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {parsedBulk.questions.length > 0 && (
                <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                  {parsedBulk.questions.map((q) => (
                    <div
                      key={q.number}
                      className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-900">
                          {q.number}. {q.question}
                        </p>
                        <span className="shrink-0 rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-800">
                          Kunci: {q.answerKey}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-600">
                        {q.options.map((o) => (
                          <span
                            key={o.key}
                            className={`rounded-md px-2 py-0.5 ${
                              o.key === q.answerKey
                                ? 'bg-emerald-50 font-bold text-emerald-800'
                                : 'bg-slate-100'
                            }`}
                          >
                            {o.key}. {o.text}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* === MODE 2 CONTENT: PDF + LJK DIGITAL === */
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Link PDF Naskah Soal (Google Drive / Link PDF){' '}
                  <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view atau /docs/ujian-paket-c-matematika-ljk.pdf"
                  className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPdfUrl('./docs/ujian-paket-c-matematika-ljk.pdf')}
                    className="text-[11px] font-bold text-indigo-700 underline"
                  >
                    Pakai Contoh PDF Naskah Ujian
                  </button>
                  {pdfConversion && (
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {pdfConversion.conversionNote}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Jumlah Soal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={questionCount}
                    onChange={(e) => handleQuestionCountChange(Number(e.target.value))}
                    className="emboss-input w-full rounded-xl px-3 py-2.5 font-mono text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Opsi LJK
                  </label>
                  <select
                    value={optionCount}
                    onChange={(e) => setOptionCount(Number(e.target.value) as 4 | 5)}
                    className="emboss-input w-full rounded-xl px-2.5 py-2.5 text-sm font-bold"
                  >
                    <option value={4}>A – D</option>
                    <option value={5}>A – E</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Quick Bulk Answer Key Bar */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
              <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-800">
                    Kunci Jawaban Digital (LJK — {questionCount} Nomor)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Klik huruf kunci di bawah, atau tempel urutan cepat misal: <code>B,C,C,C,C</code>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={quickKeyString}
                    onChange={(e) => setQuickKeyString(e.target.value)}
                    placeholder="Ketik cepat: A,B,C,D,A..."
                    className="emboss-input w-44 rounded-xl px-3 py-1.5 font-mono text-xs uppercase"
                  />
                  <button
                    type="button"
                    onClick={applyQuickKeys}
                    className="emboss-btn-soft rounded-xl px-3 py-1.5 text-xs font-bold text-indigo-800"
                  >
                    Terapkan
                  </button>
                </div>
              </div>

              <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: questionCount }, (_, idx) => {
                  const num = idx + 1;
                  const chosen = answerKeys[num] || 'A';
                  return (
                    <div
                      key={num}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2"
                    >
                      <span className="font-mono text-xs font-extrabold text-slate-700">
                        No. {String(num).padStart(2, '0')}
                      </span>
                      <div className="flex gap-1">
                        {optionLetters.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setAnswerKeys((prev) => ({ ...prev, [num]: opt }))
                            }
                            className={`h-7 w-7 rounded-lg font-mono text-xs font-extrabold transition-all ${
                              chosen === opt
                                ? 'hero-gradient text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-indigo-50'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            className="emboss-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
          >
            <Plus className="h-4 w-4" />
            Simpan & Terbitkan {type === 'ujian' ? 'Ujian Terjadwal' : 'Latihan Soal'}
          </button>
        </div>
      </form>

      {/* Daftar Latihan & Ujian Terbit */}
      <div className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-slate-900">
            Daftar Bank Latihan & Ujian Terjadwal ({filteredList.length})
          </h3>
          <div className="flex gap-1.5">
            {(
              [
                ['semua', 'Semua'],
                ['latihan', 'Latihan Soal'],
                ['ujian', 'Ujian Terjadwal'],
              ] as const
            ).map(([f, lbl]) => (
              <button
                key={f}
                type="button"
                onClick={() => setListFilter(f)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  listFilter === f
                    ? 'hero-gradient text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {filteredList.length === 0 ? (
          <StopMotionEmptyState
            variant="exam"
            title="Belum ada latihan atau ujian"
            description="Buat latihan soal atau jadwal ujian baru melalui formulir di atas."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {filteredList.map((item) => {
              const status =
                item.type === 'ujian' ? getExamStatus(item.startAt, item.endAt) : null;
              const qCount =
                item.mode === 'bulk'
                  ? item.questions?.length || 0
                  : item.questionCount || 0;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            item.type === 'ujian'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {item.type === 'ujian' ? 'Ujian' : 'Latihan'}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {item.jenjang}
                        </span>
                        <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          {item.mode === 'pdf_ljk' ? 'PDF + LJK' : 'Bulk Interaktif'}
                        </span>
                      </div>

                      {status && (
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                            status === 'sedang_berlangsung'
                              ? 'bg-emerald-100 text-emerald-800'
                              : status === 'belum_dimulai'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {status === 'sedang_berlangsung'
                            ? 'Sedang Berlangsung'
                            : status === 'belum_dimulai'
                              ? 'Belum Dimulai'
                              : 'Selesai'}
                        </span>
                      )}
                    </div>

                    <h4 className="mt-2.5 text-sm font-extrabold text-slate-900">
                      {item.title}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.mataPelajaran} • {qCount} Butir Soal
                    </p>

                    {item.type === 'ujian' && (
                      <p className="mt-2 font-mono text-[11px] text-slate-600">
                        Jadwal: {formatDateTimeID(item.startAt)} s/d{' '}
                        {formatDateTimeID(item.endAt)} ({item.durationMinutes} mnt)
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex justify-end border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Hapus "${item.title}" beserta seluruh riwayat nilainya?`)) {
                          deleteAssessment(item.id);
                          pushToast({ type: 'info', title: 'Soal telah dihapus.' });
                        }
                      }}
                      className="emboss-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
