import type {
  AssessmentAttempt,
  AssessmentItem,
  AuthConfig,
  CmsConfig,
  Jenjang,
  LmsDatabase,
  MaterialItem,
  StudentAccount,
  StudyLog,
} from '../types/lms';
import { createSeedDatabase, DEFAULT_CMS_CONFIG } from './seedData';
import { supabase } from './supabaseClient';

const MIGRATION_FLAG_KEY = 'lms_pkbm_ybti_supabase_migrated_v1';
const LOCAL_DB_KEY = 'lms_pkbm_ybti_database_v1';

interface ConfigRow {
  id: string;
  auth_config: AuthConfig;
  cms_config: CmsConfig;
  updated_at?: string;
}

interface StudentRow {
  id: string;
  username: string;
  password: string;
  status: 'draft' | 'published';
  created_at: string;
  published_at: string | null;
  avatar: StudentAccount['avatar'];
  biodata: StudentAccount['biodata'];
  documents: StudentAccount['documents'];
  updated_at?: string;
}

interface MaterialRow {
  id: string;
  jenjang: Jenjang;
  mata_pelajaran: string;
  materi_tentang: string;
  jenis: 'PDF' | 'Video';
  raw_url: string;
  created_by: 'admin' | 'guru';
  created_at: string;
}

interface AssessmentRow {
  id: string;
  type: 'latihan' | 'ujian';
  mode: 'bulk' | 'pdf_ljk';
  title: string;
  jenjang: Jenjang;
  mata_pelajaran: string;
  description: string | null;
  questions: AssessmentItem['questions'] | null;
  pdf_url: string | null;
  question_count: number | null;
  option_count: 4 | 5 | null;
  answer_keys: AssessmentItem['answerKeys'] | null;
  start_at: string | null;
  end_at: string | null;
  duration_minutes: number | null;
  created_at: string;
}

interface AttemptRow {
  id: string;
  assessment_id: string;
  assessment_title: string;
  assessment_type: 'latihan' | 'ujian';
  assessment_mode: 'bulk' | 'pdf_ljk';
  jenjang: Jenjang;
  mata_pelajaran: string;
  student_id: string;
  student_name: string;
  answers: Record<number, string>;
  correct_count: number;
  total_questions: number;
  score: number;
  submitted_at: string;
  duration_seconds: number;
}

interface StudyLogRow {
  id: string;
  student_id: string;
  material_id: string;
  material_title: string;
  mata_pelajaran: string;
  jenjang: Jenjang;
  jenis: 'PDF' | 'Video';
  duration_seconds: number;
  updated_at: string;
}

function toStudentRow(s: StudentAccount): StudentRow {
  return {
    id: s.id,
    username: s.username,
    password: s.password,
    status: s.status,
    created_at: s.createdAt,
    published_at: s.publishedAt ?? null,
    avatar: s.avatar ?? null,
    biodata: s.biodata,
    documents: s.documents ?? {},
    updated_at: new Date().toISOString(),
  };
}

function fromStudentRow(r: StudentRow): StudentAccount {
  return {
    id: r.id,
    username: r.username,
    password: r.password,
    status: r.status,
    createdAt: r.created_at,
    publishedAt: r.published_at ?? undefined,
    avatar: r.avatar ?? null,
    biodata: r.biodata,
    documents: r.documents ?? {},
  };
}

function toMaterialRow(m: MaterialItem): MaterialRow {
  return {
    id: m.id,
    jenjang: m.jenjang,
    mata_pelajaran: m.mataPelajaran,
    materi_tentang: m.materiTentang,
    jenis: m.jenis,
    raw_url: m.rawUrl,
    created_by: m.createdBy,
    created_at: m.createdAt,
  };
}

function fromMaterialRow(r: MaterialRow): MaterialItem {
  return {
    id: r.id,
    jenjang: r.jenjang,
    mataPelajaran: r.mata_pelajaran,
    materiTentang: r.materi_tentang,
    jenis: r.jenis,
    rawUrl: r.raw_url,
    createdBy: r.created_by,
    createdAt: r.created_at,
  };
}

function toAssessmentRow(a: AssessmentItem): AssessmentRow {
  return {
    id: a.id,
    type: a.type,
    mode: a.mode,
    title: a.title,
    jenjang: a.jenjang,
    mata_pelajaran: a.mataPelajaran,
    description: a.description ?? null,
    questions: a.questions ?? null,
    pdf_url: a.pdfUrl ?? null,
    question_count: a.questionCount ?? null,
    option_count: a.optionCount ?? null,
    answer_keys: a.answerKeys ?? null,
    start_at: a.startAt ?? null,
    end_at: a.endAt ?? null,
    duration_minutes: a.durationMinutes ?? null,
    created_at: a.createdAt,
  };
}

function fromAssessmentRow(r: AssessmentRow): AssessmentItem {
  return {
    id: r.id,
    type: r.type,
    mode: r.mode,
    title: r.title,
    jenjang: r.jenjang,
    mataPelajaran: r.mata_pelajaran,
    description: r.description ?? undefined,
    questions: r.questions ?? undefined,
    pdfUrl: r.pdf_url ?? undefined,
    questionCount: r.question_count ?? undefined,
    optionCount: r.option_count ?? undefined,
    answerKeys: r.answer_keys ?? undefined,
    startAt: r.start_at ?? undefined,
    endAt: r.end_at ?? undefined,
    durationMinutes: r.duration_minutes ?? undefined,
    createdAt: r.created_at,
  };
}

function toAttemptRow(a: AssessmentAttempt): AttemptRow {
  return {
    id: a.id,
    assessment_id: a.assessmentId,
    assessment_title: a.assessmentTitle,
    assessment_type: a.assessmentType,
    assessment_mode: a.assessmentMode,
    jenjang: a.jenjang,
    mata_pelajaran: a.mataPelajaran,
    student_id: a.studentId,
    student_name: a.studentName,
    answers: a.answers ?? {},
    correct_count: a.correctCount,
    total_questions: a.totalQuestions,
    score: Number(a.score),
    submitted_at: a.submittedAt,
    duration_seconds: a.durationSeconds,
  };
}

function fromAttemptRow(r: AttemptRow): AssessmentAttempt {
  return {
    id: r.id,
    assessmentId: r.assessment_id,
    assessmentTitle: r.assessment_title,
    assessmentType: r.assessment_type,
    assessmentMode: r.assessment_mode,
    jenjang: r.jenjang,
    mataPelajaran: r.mata_pelajaran,
    studentId: r.student_id,
    studentName: r.student_name,
    answers: r.answers ?? {},
    correctCount: r.correct_count,
    totalQuestions: r.total_questions,
    score: Number(r.score),
    submittedAt: r.submitted_at,
    durationSeconds: r.duration_seconds,
  };
}

function toStudyLogRow(l: StudyLog): StudyLogRow {
  return {
    id: l.id,
    student_id: l.studentId,
    material_id: l.materialId,
    material_title: l.materialTitle,
    mata_pelajaran: l.mataPelajaran,
    jenjang: l.jenjang,
    jenis: l.jenis,
    duration_seconds: l.durationSeconds,
    updated_at: l.updatedAt,
  };
}

function fromStudyLogRow(r: StudyLogRow): StudyLog {
  return {
    id: r.id,
    studentId: r.student_id,
    materialId: r.material_id,
    materialTitle: r.material_title,
    mataPelajaran: r.mata_pelajaran,
    jenjang: r.jenjang,
    jenis: r.jenis,
    durationSeconds: r.duration_seconds,
    updatedAt: r.updated_at,
  };
}

function readRawLocalDatabase(): LmsDatabase | null {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LmsDatabase;
    if (parsed && parsed.version === 1 && Array.isArray(parsed.students)) {
      return parsed;
    }
  } catch {
    // ignore malformed local cache
  }
  return null;
}

export interface CloudSyncResult {
  db: LmsDatabase;
  migratedMaterials: number;
  migratedOtherCount: number;
}

export const supabaseRepository = {
  async fetchRawDatabase(): Promise<LmsDatabase | null> {
    const [configRes, studentsRes, materialsRes, assessmentsRes, attemptsRes, logsRes] =
      await Promise.all([
        supabase.from('lms_config').select('*').eq('id', 'default').maybeSingle(),
        supabase.from('lms_students').select('*').order('created_at', { ascending: false }),
        supabase.from('lms_materials').select('*').order('created_at', { ascending: false }),
        supabase.from('lms_assessments').select('*').order('created_at', { ascending: false }),
        supabase.from('lms_attempts').select('*').order('submitted_at', { ascending: false }),
        supabase.from('lms_study_logs').select('*').order('updated_at', { ascending: false }),
      ]);

    const firstError =
      configRes.error ||
      studentsRes.error ||
      materialsRes.error ||
      assessmentsRes.error ||
      attemptsRes.error ||
      logsRes.error;
    if (firstError) {
      throw firstError;
    }

    if (!configRes.data) {
      return null;
    }

    const cfg = configRes.data as ConfigRow;
    return {
      version: 1,
      authConfig: cfg.auth_config,
      cmsConfig: cfg.cms_config,
      students: ((studentsRes.data ?? []) as StudentRow[]).map(fromStudentRow),
      materials: ((materialsRes.data ?? []) as MaterialRow[]).map(fromMaterialRow),
      assessments: ((assessmentsRes.data ?? []) as AssessmentRow[]).map(fromAssessmentRow),
      attempts: ((attemptsRes.data ?? []) as AttemptRow[]).map(fromAttemptRow),
      studyLogs: ((logsRes.data ?? []) as StudyLogRow[]).map(fromStudyLogRow),
    };
  },

  async seedEntireDatabase(db: LmsDatabase): Promise<void> {
    const { error: cfgErr } = await supabase.from('lms_config').upsert(
      {
        id: 'default',
        auth_config: db.authConfig,
        cms_config: db.cmsConfig,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (cfgErr) throw cfgErr;

    if (db.students.length > 0) {
      const { error } = await supabase
        .from('lms_students')
        .upsert(db.students.map(toStudentRow), { onConflict: 'id' });
      if (error) throw error;
    }

    if (db.materials.length > 0) {
      const { error } = await supabase
        .from('lms_materials')
        .upsert(db.materials.map(toMaterialRow), { onConflict: 'id' });
      if (error) throw error;
    }

    if (db.assessments.length > 0) {
      const { error } = await supabase
        .from('lms_assessments')
        .upsert(db.assessments.map(toAssessmentRow), { onConflict: 'id' });
      if (error) throw error;
    }

    if (db.attempts.length > 0) {
      const { error } = await supabase
        .from('lms_attempts')
        .upsert(db.attempts.map(toAttemptRow), { onConflict: 'id' });
      if (error) throw error;
    }

    if (db.studyLogs.length > 0) {
      const { error } = await supabase
        .from('lms_study_logs')
        .upsert(db.studyLogs.map(toStudyLogRow), { onConflict: 'student_id,material_id' });
      if (error) throw error;
    }
  },

  /**
   * Memuat database dari Supabase.
   * - Jika database cloud masih kosong, otomatis mengisi dari data lokal (jika ada) atau seed bawaan.
   * - Jika browser pengguna sebelumnya sudah menyimpan materi/data di localStorage sebelum koneksi Supabase,
   *   data non-seed lokal otomatis digabungkan dan diunggah ke Supabase agar langsung tampil di semua siswa.
   */
  async loadAndMigrateFromLocal(): Promise<CloudSyncResult> {
    const seed = createSeedDatabase();
    const localDb = readRawLocalDatabase();
    const alreadyMigrated = localStorage.getItem(MIGRATION_FLAG_KEY) === '1';

    let cloudDb = await this.fetchRawDatabase();

    if (!cloudDb) {
      const initialDb = localDb ?? seed;
      await this.seedEntireDatabase(initialDb);
      localStorage.setItem(MIGRATION_FLAG_KEY, '1');
      const seededMaterialsCount = localDb
        ? localDb.materials.filter((m) => !seed.materials.some((sm) => sm.id === m.id)).length
        : 0;
      cloudDb = (await this.fetchRawDatabase()) ?? initialDb;
      return {
        db: cloudDb,
        migratedMaterials: seededMaterialsCount,
        migratedOtherCount: 0,
      };
    }

    let migratedMaterials = 0;
    let migratedOtherCount = 0;

    if (localDb && !alreadyMigrated) {
      const seedMaterialIds = new Set(seed.materials.map((m) => m.id));
      const seedStudentIds = new Set(seed.students.map((s) => s.id));
      const seedAssessmentIds = new Set(seed.assessments.map((a) => a.id));
      const seedAttemptIds = new Set(seed.attempts.map((a) => a.id));
      const seedLogIds = new Set(seed.studyLogs.map((l) => l.id));

      const cloudMaterialIds = new Set(cloudDb.materials.map((m) => m.id));
      const cloudStudentIds = new Set(cloudDb.students.map((s) => s.id));
      const cloudStudentUsernames = new Set(
        cloudDb.students.map((s) => s.username.toLowerCase())
      );
      const cloudAssessmentIds = new Set(cloudDb.assessments.map((a) => a.id));
      const cloudAttemptIds = new Set(cloudDb.attempts.map((a) => a.id));
      const cloudLogKeys = new Set(
        cloudDb.studyLogs.map((l) => `${l.studentId}::${l.materialId}`)
      );

      const extraStudents = localDb.students.filter(
        (s) =>
          !seedStudentIds.has(s.id) &&
          !cloudStudentIds.has(s.id) &&
          !cloudStudentUsernames.has(s.username.toLowerCase())
      );
      const extraMaterials = localDb.materials.filter(
        (m) => !seedMaterialIds.has(m.id) && !cloudMaterialIds.has(m.id)
      );
      const extraAssessments = localDb.assessments.filter(
        (a) => !seedAssessmentIds.has(a.id) && !cloudAssessmentIds.has(a.id)
      );

      const validStudentIds = new Set([
        ...cloudStudentIds,
        ...extraStudents.map((s) => s.id),
      ]);
      const validAssessmentIds = new Set([
        ...cloudAssessmentIds,
        ...extraAssessments.map((a) => a.id),
      ]);

      const extraAttempts = localDb.attempts.filter(
        (att) =>
          !seedAttemptIds.has(att.id) &&
          !cloudAttemptIds.has(att.id) &&
          validStudentIds.has(att.studentId) &&
          validAssessmentIds.has(att.assessmentId)
      );

      const extraLogs = localDb.studyLogs.filter(
        (l) =>
          !seedLogIds.has(l.id) &&
          !cloudLogKeys.has(`${l.studentId}::${l.materialId}`) &&
          validStudentIds.has(l.studentId)
      );

      if (extraStudents.length > 0) {
        const { error } = await supabase
          .from('lms_students')
          .upsert(extraStudents.map(toStudentRow), { onConflict: 'id' });
        if (error) throw error;
        migratedOtherCount += extraStudents.length;
      }

      if (extraMaterials.length > 0) {
        const { error } = await supabase
          .from('lms_materials')
          .upsert(extraMaterials.map(toMaterialRow), { onConflict: 'id' });
        if (error) throw error;
        migratedMaterials = extraMaterials.length;
      }

      if (extraAssessments.length > 0) {
        const { error } = await supabase
          .from('lms_assessments')
          .upsert(extraAssessments.map(toAssessmentRow), { onConflict: 'id' });
        if (error) throw error;
        migratedOtherCount += extraAssessments.length;
      }

      if (extraAttempts.length > 0) {
        const { error } = await supabase
          .from('lms_attempts')
          .upsert(extraAttempts.map(toAttemptRow), { onConflict: 'id' });
        if (error) throw error;
        migratedOtherCount += extraAttempts.length;
      }

      if (extraLogs.length > 0) {
        const { error } = await supabase
          .from('lms_study_logs')
          .upsert(extraLogs.map(toStudyLogRow), { onConflict: 'student_id,material_id' });
        if (error) throw error;
        migratedOtherCount += extraLogs.length;
      }

      // Migrate custom auth/CMS config only if cloud is still at defaults and local was customized
      const cloudHasDefaultAuth =
        cloudDb.authConfig.adminToken === 'admin123' &&
        cloudDb.authConfig.guruToken === 'guru123';
      const localHasCustomAuth =
        localDb.authConfig.adminToken !== 'admin123' ||
        localDb.authConfig.guruToken !== 'guru123';
      const cloudHasDefaultCms =
        cloudDb.cmsConfig.title === DEFAULT_CMS_CONFIG.title &&
        cloudDb.cmsConfig.subtitle === DEFAULT_CMS_CONFIG.subtitle;
      const localHasCustomCms =
        localDb.cmsConfig.title !== DEFAULT_CMS_CONFIG.title ||
        localDb.cmsConfig.subtitle !== DEFAULT_CMS_CONFIG.subtitle ||
        localDb.cmsConfig.welcomeText !== DEFAULT_CMS_CONFIG.welcomeText;

      if ((cloudHasDefaultAuth && localHasCustomAuth) || (cloudHasDefaultCms && localHasCustomCms)) {
        await this.upsertConfig(
          cloudHasDefaultAuth && localHasCustomAuth ? localDb.authConfig : cloudDb.authConfig,
          cloudHasDefaultCms && localHasCustomCms ? localDb.cmsConfig : cloudDb.cmsConfig
        );
        migratedOtherCount += 1;
      }

      localStorage.setItem(MIGRATION_FLAG_KEY, '1');

      if (migratedMaterials > 0 || migratedOtherCount > 0) {
        cloudDb = (await this.fetchRawDatabase()) ?? cloudDb;
      }
    } else if (!alreadyMigrated) {
      localStorage.setItem(MIGRATION_FLAG_KEY, '1');
    }

    return { db: cloudDb, migratedMaterials, migratedOtherCount };
  },

  async upsertConfig(authConfig: AuthConfig, cmsConfig: CmsConfig): Promise<void> {
    const { error } = await supabase.from('lms_config').upsert(
      {
        id: 'default',
        auth_config: authConfig,
        cms_config: cmsConfig,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
  },

  async upsertStudents(students: StudentAccount[]): Promise<void> {
    if (students.length === 0) return;
    const { error } = await supabase
      .from('lms_students')
      .upsert(students.map(toStudentRow), { onConflict: 'id' });
    if (error) throw error;
  },

  async deleteStudent(studentId: string): Promise<void> {
    const { error } = await supabase.from('lms_students').delete().eq('id', studentId);
    if (error) throw error;
  },

  async upsertMaterial(material: MaterialItem): Promise<void> {
    const { error } = await supabase
      .from('lms_materials')
      .upsert(toMaterialRow(material), { onConflict: 'id' });
    if (error) throw error;
  },

  async deleteMaterial(materialId: string): Promise<void> {
    const { error } = await supabase.from('lms_materials').delete().eq('id', materialId);
    if (error) throw error;
  },

  async upsertAssessment(assessment: AssessmentItem): Promise<void> {
    const { error } = await supabase
      .from('lms_assessments')
      .upsert(toAssessmentRow(assessment), { onConflict: 'id' });
    if (error) throw error;
  },

  async deleteAssessment(assessmentId: string): Promise<void> {
    const { error } = await supabase.from('lms_assessments').delete().eq('id', assessmentId);
    if (error) throw error;
  },

  async upsertAttempt(attempt: AssessmentAttempt): Promise<void> {
    const { error } = await supabase
      .from('lms_attempts')
      .upsert(toAttemptRow(attempt), { onConflict: 'id' });
    if (error) throw error;
  },

  async upsertStudyLog(log: StudyLog): Promise<void> {
    const { error } = await supabase
      .from('lms_study_logs')
      .upsert(toStudyLogRow(log), { onConflict: 'student_id,material_id' });
    if (error) throw error;
  },

  async resetDatabaseToSeed(seed: LmsDatabase): Promise<void> {
    // Delete child tables first, then parent tables
    const tables = [
      'lms_attempts',
      'lms_study_logs',
      'lms_materials',
      'lms_assessments',
      'lms_students',
    ] as const;
    for (const table of tables) {
      const { error } = await supabase.from(table).delete().neq('id', '__never__');
      if (error) throw error;
    }
    await this.seedEntireDatabase(seed);
  },

  subscribeRealtime(onRemoteChange: () => void): () => void {
    let debounceTimer: number | null = null;
    const scheduleRefresh = () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        debounceTimer = null;
        onRemoteChange();
      }, 300);
    };

    const channel = supabase
      .channel('lms-pkbm-ybti-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lms_materials' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lms_students' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lms_assessments' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lms_attempts' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lms_study_logs' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lms_config' }, scheduleRefresh)
      .subscribe();

    return () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      void supabase.removeChannel(channel);
    };
  },
};
