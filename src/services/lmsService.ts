import type {
  AssessmentAttempt,
  AssessmentItem,
  AuthConfig,
  AuthSession,
  CmsConfig,
  Jenjang,
  LmsDatabase,
  MaterialItem,
  StudentAccount,
  StudyLog,
} from '../types/lms';
import { createId } from '../utils/formatters';
import { createSeedDatabase, DEFAULT_CMS_CONFIG } from './seedData';

const DB_STORAGE_KEY = 'lms_pkbm_ybti_database_v1';
const SESSION_STORAGE_KEY = 'lms_pkbm_ybti_session_v1';

/**
 * Service Layer Abstraksi Penyimpanan Data (LocalStorage + IndexedDB).
 * Struktur bersih berbasis method agar mudah diganti ke adapter Supabase / Firebase
 * tanpa mengubah komponen UI.
 */
export const lmsService = {
  loadDatabase(): LmsDatabase {
    try {
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LmsDatabase;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.students)) {
          return parsed;
        }
      }
    } catch {
      // Fallback ke seed data jika korup
    }
    const seeded = createSeedDatabase();
    this.saveDatabase(seeded);
    return seeded;
  },

  saveDatabase(db: LmsDatabase): void {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.error('Gagal menyimpan database ke LocalStorage:', err);
    }
  },

  resetAllData(): LmsDatabase {
    const seeded = createSeedDatabase();
    this.saveDatabase(seeded);
    return seeded;
  },

  getDefaultCms(): CmsConfig {
    return structuredClone(DEFAULT_CMS_CONFIG);
  },

  loadSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  },

  saveSession(session: AuthSession | null): void {
    try {
      if (!session) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      }
    } catch {
      // ignore
    }
  },

  generateStudentAccounts(
    existingStudents: StudentAccount[],
    count: number,
    defaultJenjang: '' | Jenjang = ''
  ): StudentAccount[] {
    const clamped = Math.max(1, Math.min(5, count));
    const usedUsernames = new Set(existingStudents.map((s) => s.username.toLowerCase()));
    const created: StudentAccount[] = [];
    const prefix =
      defaultJenjang === 'Paket A'
        ? 'pkta'
        : defaultJenjang === 'Paket B'
          ? 'pktb'
          : defaultJenjang === 'Paket C'
            ? 'pktc'
            : 'siswa';

    const randomPass = () => {
      const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
      let out = 'ybti';
      for (let i = 0; i < 4; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
      }
      return out;
    };

    for (let i = 0; i < clamped; i++) {
      let num = existingStudents.length + i + 1;
      let candidate = `${prefix}_${String(num).padStart(2, '0')}`;
      while (usedUsernames.has(candidate.toLowerCase())) {
        num += 1;
        candidate = `${prefix}_${String(num).padStart(2, '0')}`;
      }
      usedUsernames.add(candidate.toLowerCase());

      created.push({
        id: createId('stu'),
        username: candidate,
        password: randomPass(),
        status: 'draft',
        createdAt: new Date().toISOString(),
        avatar: null,
        biodata: {
          namaLengkap: '',
          gender: '',
          jenjang: defaultJenjang,
          tempatLahir: '',
          tanggalLahir: '',
          alamatLengkap: '',
          provinsiId: '',
          provinsiNama: '',
          kotaId: '',
          kotaNama: '',
          kecamatanId: '',
          kecamatanNama: '',
          kelurahanId: '',
          kelurahanNama: '',
          nik: '',
          namaIbuKandung: '',
          ijazahTerakhir: '',
          tahunLulus: '',
          nomorWhatsapp: '',
          email: '',
        },
        documents: {},
      });
    }

    return created;
  },

  upsertStudyDuration(
    logs: StudyLog[],
    payload: {
      studentId: string;
      material: MaterialItem;
      addSeconds: number;
    }
  ): StudyLog[] {
    if (payload.addSeconds <= 0) return logs;
    const nowIso = new Date().toISOString();
    const existingIdx = logs.findIndex(
      (l) => l.studentId === payload.studentId && l.materialId === payload.material.id
    );
    if (existingIdx >= 0) {
      const next = [...logs];
      next[existingIdx] = {
        ...next[existingIdx],
        durationSeconds: next[existingIdx].durationSeconds + payload.addSeconds,
        updatedAt: nowIso,
      };
      return next;
    }
    return [
      {
        id: createId('log'),
        studentId: payload.studentId,
        materialId: payload.material.id,
        materialTitle: payload.material.materiTentang,
        mataPelajaran: payload.material.mataPelajaran,
        jenjang: payload.material.jenjang,
        jenis: payload.material.jenis,
        durationSeconds: payload.addSeconds,
        updatedAt: nowIso,
      },
      ...logs,
    ];
  },

  gradeAssessment(
    assessment: AssessmentItem,
    student: StudentAccount,
    answers: Record<number, string>,
    durationSeconds: number
  ): AssessmentAttempt {
    let totalQuestions = 0;
    let correctCount = 0;

    if (assessment.mode === 'bulk' && assessment.questions) {
      totalQuestions = assessment.questions.length;
      for (const q of assessment.questions) {
        if ((answers[q.number] || '').toUpperCase() === q.answerKey.toUpperCase()) {
          correctCount += 1;
        }
      }
    } else if (assessment.mode === 'pdf_ljk' && assessment.answerKeys) {
      totalQuestions = assessment.questionCount || Object.keys(assessment.answerKeys).length;
      for (let num = 1; num <= totalQuestions; num++) {
        const expected = assessment.answerKeys[num];
        if (expected && (answers[num] || '').toUpperCase() === expected.toUpperCase()) {
          correctCount += 1;
        }
      }
    }

    const score =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;

    return {
      id: createId('att'),
      assessmentId: assessment.id,
      assessmentTitle: assessment.title,
      assessmentType: assessment.type,
      assessmentMode: assessment.mode,
      jenjang: assessment.jenjang,
      mataPelajaran: assessment.mataPelajaran,
      studentId: student.id,
      studentName: student.biodata.namaLengkap || student.username,
      answers,
      correctCount,
      totalQuestions,
      score,
      submittedAt: new Date().toISOString(),
      durationSeconds,
    };
  },

  validateLogin(
    db: LmsDatabase,
    role: 'siswa' | 'guru' | 'admin',
    credentials: { token?: string; username?: string; password?: string }
  ): { ok: true; session: AuthSession } | { ok: false; error: string } {
    if (role === 'admin') {
      if ((credentials.token || '').trim() === db.authConfig.adminToken) {
        return {
          ok: true,
          session: { role: 'admin', loggedInAt: new Date().toISOString() },
        };
      }
      return { ok: false, error: 'Token Admin tidak sesuai. Periksa kembali token Anda.' };
    }

    if (role === 'guru') {
      if ((credentials.token || '').trim() === db.authConfig.guruToken) {
        return {
          ok: true,
          session: { role: 'guru', loggedInAt: new Date().toISOString() },
        };
      }
      return { ok: false, error: 'Token Guru tidak sesuai. Hubungi Admin untuk konfirmasi token.' };
    }

    // Siswa login
    const uname = (credentials.username || '').trim().toLowerCase();
    const pwd = (credentials.password || '').trim();
    if (!uname || !pwd) {
      return { ok: false, error: 'Username dan Password wajib diisi.' };
    }

    const student = db.students.find((s) => s.username.toLowerCase() === uname);
    if (!student || student.password !== pwd) {
      return { ok: false, error: 'Username atau Password siswa salah.' };
    }

    if (student.status !== 'published') {
      return {
        ok: false,
        error:
          'Akun Anda masih berstatus Draft dan belum dipublikasikan oleh Admin. Silakan hubungi Admin PKBM YBTI.',
      };
    }

    return {
      ok: true,
      session: {
        role: 'siswa',
        studentId: student.id,
        loggedInAt: new Date().toISOString(),
      },
    };
  },

  updateAuthTokens(db: LmsDatabase, tokens: AuthConfig): LmsDatabase {
    const next: LmsDatabase = {
      ...db,
      authConfig: {
        adminToken: tokens.adminToken.trim() || db.authConfig.adminToken,
        guruToken: tokens.guruToken.trim() || db.authConfig.guruToken,
      },
    };
    this.saveDatabase(next);
    return next;
  },
};
