import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AnswerOption,
  AssessmentAttempt,
  AssessmentItem,
  StudentAccount,
} from '../../types/lms';
import { convertMediaUrl } from '../../services/mediaConverter';
import { formatTimerClock } from '../../utils/formatters';

interface AssessmentRunnerModalProps {
  assessment: AssessmentItem;
  student: StudentAccount;
  onSubmit: (
    answers: Record<number, string>,
    durationSeconds: number
  ) => AssessmentAttempt;
  onClose: () => void;
}

const ALL_OPTIONS: AnswerOption[] = ['A', 'B', 'C', 'D', 'E'];

/**
 * Runner Latihan Soal & Ujian:
 * - Mode 1 (bulk): Soal pilihan ganda interaktif dengan navigasi nomor
 * - Mode 2 (pdf_ljk): Split-screen di desktop (Viewer PDF + Lembar Jawaban Digital LJK)
 *   dan collapsible PDF panel di layar mobile
 * - Countdown timer aktif & auto-submit otomatis untuk Ujian Terjadwal
 */
export const AssessmentRunnerModal: React.FC<AssessmentRunnerModalProps> = ({
  assessment,
  student,
  onSubmit,
  onClose,
}) => {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [mobilePdfOpen, setMobilePdfOpen] = useState(true);
  const [resultAttempt, setResultAttempt] = useState<AssessmentAttempt | null>(null);
  const hasAutoSubmitted = useRef(false);

  const totalQuestions =
    assessment.mode === 'bulk'
      ? assessment.questions?.length || 0
      : assessment.questionCount || Object.keys(assessment.answerKeys || {}).length;

  const optionLetters = useMemo(() => {
    const count = assessment.optionCount || 4;
    return ALL_OPTIONS.slice(0, count);
  }, [assessment.optionCount]);

  // Hitung sisa waktu untuk Ujian Terjadwal (dibatasi oleh durationMinutes dan endAt)
  const initialRemainingSeconds = useMemo(() => {
    if (assessment.type !== 'ujian') return null;
    const durSec = (assessment.durationMinutes || 45) * 60;
    if (assessment.endAt) {
      const untilEnd = Math.floor((new Date(assessment.endAt).getTime() - Date.now()) / 1000);
      return Math.max(10, Math.min(durSec, untilEnd));
    }
    return durSec;
  }, [assessment]);

  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(
    initialRemainingSeconds
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const elapsedRef = useRef(elapsedSeconds);
  elapsedRef.current = elapsedSeconds;

  useEffect(() => {
    if (resultAttempt) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
      if (initialRemainingSeconds !== null) {
        setRemainingSeconds((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            if (!hasAutoSubmitted.current) {
              hasAutoSubmitted.current = true;
              const attempt = onSubmit(answersRef.current, elapsedRef.current + 1);
              setResultAttempt(attempt);
            }
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [initialRemainingSeconds, onSubmit, resultAttempt]);

  const convertedPdf = useMemo(
    () => (assessment.pdfUrl ? convertMediaUrl(assessment.pdfUrl, 'PDF') : null),
    [assessment.pdfUrl]
  );

  const answeredCount = Object.keys(answers).length;

  const handleManualSubmit = () => {
    if (answeredCount < totalQuestions) {
      const ok = window.confirm(
        `Baru ${answeredCount} dari ${totalQuestions} soal yang dijawab. Yakin ingin mengumpulkan sekarang?`
      );
      if (!ok) return;
    }
    const attempt = onSubmit(answers, elapsedSeconds);
    setResultAttempt(attempt);
  };

  // === TAMPILAN HASIL NILAI LANGSUNG SETELAH SUBMIT ===
  if (resultAttempt) {
    const passed = resultAttempt.score >= 70;
    return createPortal(
      <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div className="emboss-card animate-stop-motion-enter max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-7">
          <div className="text-center">
            <div
              className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl text-white shadow-lg ${
                passed
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                  : 'bg-gradient-to-br from-amber-500 to-orange-600'
              }`}
            >
              <Award className="h-9 w-9" />
            </div>
            <span className="rounded-xl bg-indigo-50 px-3 py-1 text-xs font-extrabold uppercase text-indigo-700">
              {assessment.type === 'ujian' ? 'Hasil Ujian Terjadwal' : 'Hasil Latihan Soal'}
            </span>
            <h3 className="mt-2 text-xl font-extrabold text-slate-900">
              {assessment.title}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Peserta: <strong>{student.biodata.namaLengkap || student.username}</strong> • Nilai
              otomatis tercatat di riwayat siswa & Dashboard Admin.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="emboss-inset rounded-2xl p-4 text-center">
              <p className="text-[11px] font-bold uppercase text-slate-500">Nilai Akhir</p>
              <p
                className={`mt-1 font-mono text-3xl font-extrabold ${
                  passed ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {resultAttempt.score}
              </p>
            </div>
            <div className="emboss-inset rounded-2xl p-4 text-center">
              <p className="text-[11px] font-bold uppercase text-slate-500">Jawaban Benar</p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
                {resultAttempt.correctCount}/{resultAttempt.totalQuestions}
              </p>
            </div>
            <div className="emboss-inset rounded-2xl p-4 text-center">
              <p className="text-[11px] font-bold uppercase text-slate-500">Durasi</p>
              <p className="mt-1 font-mono text-xl font-extrabold text-indigo-900">
                {formatTimerClock(resultAttempt.durationSeconds)}
              </p>
            </div>
          </div>

          {/* Ringkasan Jawaban per Nomor */}
          <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Ringkasan Pencocokan Kunci Jawaban
            </h4>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {Array.from({ length: totalQuestions }, (_, idx) => {
                const num = idx + 1;
                const userAns = resultAttempt.answers[num] || '-';
                const expected =
                  assessment.mode === 'bulk'
                    ? assessment.questions?.find((q) => q.number === num)?.answerKey
                    : assessment.answerKeys?.[num];
                const ok = expected && userAns.toUpperCase() === expected.toUpperCase();
                return (
                  <div
                    key={num}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-xs font-bold ${
                      ok
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-800'
                    }`}
                  >
                    <span>No. {num}</span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      {userAns}
                      {ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-rose-600" />
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="emboss-btn-primary rounded-2xl px-6 py-2.5 text-sm font-extrabold"
            >
              Kembali ke Ruang Belajar
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  const urgentTime = remainingSeconds !== null && remainingSeconds <= 300;

  return createPortal(
    <div className="fixed inset-0 z-[148] flex flex-col bg-slate-100">
      {/* Top Sticky Runner Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-extrabold text-indigo-700">
              {assessment.type === 'ujian' ? 'UJIAN TERJADWAL' : 'LATIHAN SOAL'}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {assessment.jenjang} • {assessment.mataPelajaran}
            </span>
            {assessment.mode === 'pdf_ljk' && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                Mode PDF + LJK Digital
              </span>
            )}
          </div>
          <h2 className="mt-0.5 truncate text-sm font-extrabold text-slate-900 sm:text-base">
            {assessment.title}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Progress */}
          <div className="hidden rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 sm:block">
            Terjawab:{' '}
            <span className="font-mono text-indigo-700">
              {answeredCount}/{totalQuestions}
            </span>
          </div>

          {/* Timer */}
          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-extrabold ${
              urgentTime
                ? 'border-rose-300 bg-rose-50 text-rose-700 animate-pulse'
                : 'border-indigo-200 bg-indigo-50 text-indigo-900'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>
              {remainingSeconds !== null
                ? `Sisa ${formatTimerClock(remainingSeconds)}`
                : formatTimerClock(elapsedSeconds)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleManualSubmit}
            className="emboss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
          >
            <Send className="h-3.5 w-3.5" />
            Submit Jawaban
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Keluar dari pengerjaan? Jawaban belum tersimpan.')) {
                onClose();
              }
            }}
            className="emboss-btn-soft rounded-xl p-2 text-slate-500"
            aria-label="Keluar dari pengerjaan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Body Area */}
      {assessment.mode === 'pdf_ljk' ? (
        /* === MODE 2: SPLIT-SCREEN PDF + LEMBAR JAWABAN DIGITAL (LJK) === */
        <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
          {/* Mobile Collapsible PDF Toggle */}
          <div className="border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePdfOpen((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold text-indigo-800"
            >
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-4 w-4" />
                Naskah Soal PDF ({mobilePdfOpen ? 'Sembunyikan' : 'Tampilkan'})
              </span>
              {mobilePdfOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Left Pane: PDF Viewer */}
          <div
            className={`${
              mobilePdfOpen ? 'h-[48vh]' : 'hidden'
            } border-b border-slate-200 bg-slate-900 lg:block lg:h-full lg:w-[62%] lg:border-r lg:border-b-0`}
          >
            {convertedPdf ? (
              <iframe
                src={convertedPdf.embedUrl}
                title={`Naskah Soal ${assessment.title}`}
                className="h-full w-full border-0 bg-white"
              />
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-sm text-white">
                Link PDF soal belum tersedia.
              </div>
            )}
          </div>

          {/* Right Pane: Lembar Jawaban Digital (LJK) */}
          <div className="flex flex-1 flex-col overflow-y-auto bg-slate-50 p-4 sm:p-5 lg:w-[38%]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Lembar Jawaban Digital (LJK)
                </h3>
                <p className="text-xs text-slate-500">
                  Pilih huruf jawaban sesuai nomor soal pada dokumen PDF.
                </p>
              </div>
              <span className="rounded-xl bg-indigo-100 px-2.5 py-1 font-mono text-xs font-extrabold text-indigo-800">
                {answeredCount}/{totalQuestions}
              </span>
            </div>

            <div className="space-y-2.5">
              {Array.from({ length: totalQuestions }, (_, idx) => {
                const num = idx + 1;
                const selected = answers[num];
                return (
                  <div
                    key={num}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 transition-all ${
                      selected
                        ? 'border-indigo-300 bg-white shadow-xs'
                        : 'border-slate-200/80 bg-white/75'
                    }`}
                  >
                    <span className="w-12 font-mono text-xs font-extrabold text-slate-700">
                      No. {String(num).padStart(2, '0')}
                    </span>
                    <div className="flex flex-1 flex-wrap justify-end gap-1.5">
                      {optionLetters.map((opt) => {
                        const isPicked = selected === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [num]: opt }))}
                            className={`h-9 w-9 rounded-xl font-mono text-xs font-extrabold transition-all ${
                              isPicked
                                ? 'emboss-btn-primary text-white scale-105'
                                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleManualSubmit}
              className="emboss-btn-primary mt-6 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold"
            >
              <Send className="h-4 w-4" /> Selesai & Hitung Nilai Otomatis
            </button>
          </div>
        </div>
      ) : (
        /* === MODE 1: INTERACTIVE BULK QUESTIONS === */
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-3xl space-y-5">
            {/* Quick Question Number Navigator */}
            <div className="emboss-card rounded-2xl p-4">
              <p className="mb-2 text-xs font-bold text-slate-600">Navigasi Nomor Soal:</p>
              <div className="flex flex-wrap gap-1.5">
                {(assessment.questions || []).map((q) => {
                  const done = Boolean(answers[q.number]);
                  return (
                    <a
                      key={q.number}
                      href={`#q-card-${q.number}`}
                      className={`flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-extrabold transition-all ${
                        done
                          ? 'hero-gradient text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
                      }`}
                    >
                      {q.number}
                    </a>
                  );
                })}
              </div>
            </div>

            {/* Question Cards */}
            {(assessment.questions || []).map((q) => (
              <section
                id={`q-card-${q.number}`}
                key={q.number}
                className="emboss-card rounded-3xl p-5 sm:p-6"
              >
                <div className="flex items-start gap-3">
                  <span className="hero-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-extrabold text-white shadow-sm">
                    {q.number}
                  </span>
                  <p className="pt-0.5 text-sm font-bold leading-relaxed text-slate-900 sm:text-base">
                    {q.question}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 pl-0 sm:pl-11">
                  {q.options.map((opt) => {
                    const isSelected = answers[q.number] === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.number]: opt.key }))
                        }
                        className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left text-sm transition-all ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/90 font-bold text-indigo-950 shadow-sm'
                            : 'border-slate-200/90 bg-white/90 text-slate-700 hover:border-indigo-300 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-extrabold ${
                            isSelected
                              ? 'hero-gradient text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="flex-1">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}

            <div className="flex justify-end pb-8">
              <button
                type="button"
                onClick={handleManualSubmit}
                className="emboss-btn-primary inline-flex items-center gap-2 rounded-2xl px-7 py-3 text-sm font-extrabold"
              >
                <Send className="h-4 w-4" />
                Submit & Lihat Nilai Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
