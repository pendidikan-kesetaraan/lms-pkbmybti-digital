import type { AnswerOption, QuestionItem } from '../types/lms';

export interface ParseResult {
  questions: QuestionItem[];
  warnings: string[];
}

export const SAMPLE_BULK_QUESTIONS = `1. Hasil dari 36 + 24 : 6 x 3 adalah... | A. 30 | B. 48 | C. 54 | D. 60 | Kunci: B
2. Kalimat utama yang terletak di awal paragraf disebut paragraf... | A. Induktif | B. Deduktif | C. Campuran | D. Naratif | Kunci: B
3. Organ pernapasan utama manusia tempat terjadinya pertukaran oksigen dan karbon dioksida adalah... | A. Trakea | B. Bronkus | C. Alveolus | D. Faring | Kunci: C
4. Semboyan Bhinneka Tunggal Ika diambil dari kitab Sutasoma karangan... | A. Mpu Prapanca | B. Mpu Tantular | C. Mpu Gandring | D. Mpu Sedah | Kunci: B
5. Nilai dari 3/4 + 1/2 dalam bentuk desimal adalah... | A. 1,05 | B. 1,15 | C. 1,25 | D. 1,50 | Kunci: C`;

const VALID_KEYS: AnswerOption[] = ['A', 'B', 'C', 'D', 'E'];

function normalizeKey(raw: string): AnswerOption | null {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-E]/g, '');
  if (VALID_KEYS.includes(cleaned as AnswerOption)) {
    return cleaned as AnswerOption;
  }
  return null;
}

/**
 * Parser cerdas Mode 1 (Copy-Paste Cepat / Bulk Text) yang mendukung:
 * 1) Format 1 baris berpemisah "|" atau Tab (Excel/Spreadsheet):
 *    1. Pertanyaan | A. Opsi A | B. Opsi B | C. Opsi C | D. Opsi D | Kunci: A
 *    atau kolom Excel (Tab): Pertanyaan <TAB> Opsi A <TAB> Opsi B <TAB> Opsi C <TAB> Opsi D <TAB> A
 * 2) Format multi-baris bernomor:
 *    1. Pertanyaan...
 *    A. Opsi A
 *    B. Opsi B
 *    C. Opsi C
 *    D. Opsi D
 *    Kunci: A
 */
export function parseBulkQuestions(rawText: string): ParseResult {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return { questions: [], warnings: [] };

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const questions: QuestionItem[] = [];
  const warnings: string[] = [];

  // Deteksi apakah input dominan memakai "|" atau Tab per baris
  const hasDelimitedLines = lines.some((l) => l.includes('|') || l.includes('\t'));

  if (hasDelimitedLines) {
    lines.forEach((line, idx) => {
      const separator = line.includes('|') ? '|' : '\t';
      const cols = line.split(separator).map((c) => c.trim()).filter(Boolean);

      // Skip kemungkinan baris header Excel
      if (
        idx === 0 &&
        /^(no|nomor|pertanyaan|soal)/i.test(cols[0] || '') &&
        cols.some((c) => /kunci|jawaban/i.test(c))
      ) {
        return;
      }

      if (cols.length < 4) {
        warnings.push(`Baris ${idx + 1}: kolom terlalu sedikit (${cols.length}), dilewati.`);
        return;
      }

      let cursor = 0;
      // Jika kolom pertama hanya angka nomor (mis. Excel: "1\tPertanyaan\t...")
      if (/^\d+\.?$/.test(cols[0]) && cols.length >= 6) {
        cursor = 1;
      }

      const rawQuestion = cols[cursor].replace(/^\d+[\.\)]\s*/, '').trim();
      const rest = cols.slice(cursor + 1);

      let answerKey: AnswerOption | null = null;
      const optionParts: string[] = [];

      for (const part of rest) {
        const keyMatch = part.match(/^(?:kunci|jawaban|key)\s*[:=\-]?\s*([A-Ea-e])/i);
        if (keyMatch) {
          answerKey = normalizeKey(keyMatch[1]);
        } else {
          optionParts.push(part);
        }
      }

      // Jika kolom terakhir hanya 1 huruf A-E tanpa label "Kunci:"
      if (!answerKey && optionParts.length >= 3) {
        const last = optionParts[optionParts.length - 1];
        if (/^[A-Ea-e]\.?$/.test(last)) {
          answerKey = normalizeKey(last);
          optionParts.pop();
        }
      }

      const options: { key: AnswerOption; text: string }[] = [];
      optionParts.slice(0, 5).forEach((optText, oIdx) => {
        const prefixMatch = optText.match(/^([A-Ea-e])[\.\)\:\-]\s*(.+)$/);
        if (prefixMatch) {
          const k = normalizeKey(prefixMatch[1]) || VALID_KEYS[oIdx];
          options.push({ key: k, text: prefixMatch[2].trim() });
        } else {
          options.push({ key: VALID_KEYS[oIdx], text: optText.trim() });
        }
      });

      if (!rawQuestion || options.length < 2) {
        warnings.push(`Baris ${idx + 1}: pertanyaan atau pilihan jawaban belum lengkap.`);
        return;
      }

      if (!answerKey) {
        answerKey = options[0].key;
        warnings.push(`Baris ${idx + 1}: kunci jawaban tidak ditemukan, sementara diatur ke ${answerKey}.`);
      }

      questions.push({
        number: questions.length + 1,
        question: rawQuestion,
        options,
        answerKey,
      });
    });

    return { questions, warnings };
  }

  // Fallback: format multi-baris bernomor
  let current: {
    question: string;
    options: { key: AnswerOption; text: string }[];
    answerKey: AnswerOption | null;
  } | null = null;

  const flushCurrent = () => {
    if (!current) return;
    if (!current.question || current.options.length < 2) {
      warnings.push(`Soal "${current.question.slice(0, 35)}..." dilewati karena opsi kurang dari 2.`);
    } else {
      const key = current.answerKey || current.options[0].key;
      if (!current.answerKey) {
        warnings.push(`Soal nomor ${questions.length + 1}: kunci belum diisi, sementara diatur ke ${key}.`);
      }
      questions.push({
        number: questions.length + 1,
        question: current.question,
        options: current.options,
        answerKey: key,
      });
    }
    current = null;
  };

  for (const line of lines) {
    const qMatch = line.match(/^\d+[\.\)]\s+(.+)$/);
    const optMatch = line.match(/^([A-Ea-e])[\.\)\:\-]\s+(.+)$/);
    const keyMatch = line.match(/^(?:kunci|jawaban|key)\s*[:=\-]?\s*([A-Ea-e])/i);

    if (qMatch) {
      flushCurrent();
      current = { question: qMatch[1].trim(), options: [], answerKey: null };
    } else if (keyMatch && current) {
      current.answerKey = normalizeKey(keyMatch[1]);
    } else if (optMatch && current) {
      const k = normalizeKey(optMatch[1]);
      if (k) current.options.push({ key: k, text: optMatch[2].trim() });
    } else if (current && current.options.length === 0) {
      current.question += ' ' + line;
    }
  }
  flushCurrent();

  return { questions, warnings };
}
