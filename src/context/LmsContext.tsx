import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
  UserRole,
} from '../types/lms';
import { lmsService } from '../services/lmsService';
import { createId } from '../utils/formatters';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

interface LmsContextValue {
  db: LmsDatabase;
  session: AuthSession | null;
  currentStudent: StudentAccount | null;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  login: (
    role: UserRole,
    credentials: { token?: string; username?: string; password?: string }
  ) => { ok: boolean; error?: string };
  logout: () => void;
  // Student Account & Biodata Management
  generateStudents: (count: number, defaultJenjang?: '' | Jenjang) => StudentAccount[];
  updateStudent: (studentId: string, updater: (prev: StudentAccount) => StudentAccount) => void;
  publishStudent: (studentId: string, publish?: boolean) => void;
  publishAllDrafts: () => number;
  deleteStudent: (studentId: string) => void;
  // Materials
  addMaterial: (item: Omit<MaterialItem, 'id' | 'createdAt'>) => void;
  updateMaterial: (id: string, patch: Partial<Omit<MaterialItem, 'id' | 'createdAt'>>) => void;
  deleteMaterial: (id: string) => void;
  // Assessments & Attempts
  addAssessment: (item: Omit<AssessmentItem, 'id' | 'createdAt'>) => void;
  updateAssessment: (id: string, patch: Partial<Omit<AssessmentItem, 'id' | 'createdAt'>>) => void;
  deleteAssessment: (id: string) => void;
  submitAssessmentAttempt: (
    assessment: AssessmentItem,
    student: StudentAccount,
    answers: Record<number, string>,
    durationSeconds: number
  ) => AssessmentAttempt;
  // Study Logs
  recordStudySeconds: (studentId: string, material: MaterialItem, addSeconds: number) => void;
  // Auth Tokens
  updateAuthTokens: (tokens: AuthConfig) => void;
  // CMS
  updateCms: (updater: (prev: CmsConfig) => CmsConfig) => void;
  resetCmsToDefault: () => void;
  resetEntireDatabase: () => void;
}

const LmsContext = createContext<LmsContextValue | null>(null);

export const LmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<LmsDatabase>(() => lmsService.loadDatabase());
  const [session, setSession] = useState<AuthSession | null>(() => lmsService.loadSession());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist database whenever it changes
  useEffect(() => {
    lmsService.saveDatabase(db);
  }, [db]);

  // Apply dynamic CMS colors & document title in real time
  useEffect(() => {
    const root = document.documentElement;
    const { colors, title } = db.cmsConfig;
    root.style.setProperty('--lms-primary', colors.primary);
    root.style.setProperty('--lms-secondary', colors.secondary);
    root.style.setProperty('--lms-accent', colors.accent);
    root.style.setProperty('--lms-success', colors.success);
    root.style.setProperty('--lms-bg', colors.background);
    root.style.setProperty('--lms-text', colors.text);
    root.style.setProperty('--lms-grad-from', colors.gradFrom);
    root.style.setProperty('--lms-grad-to', colors.gradTo);
    document.title = `${title || 'LMS PKBM YBTI'} — Portal Pembelajaran`;
  }, [db.cmsConfig]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const login = useCallback(
    (
      role: UserRole,
      credentials: { token?: string; username?: string; password?: string }
    ) => {
      const result = lmsService.validateLogin(db, role, credentials);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      setSession(result.session);
      lmsService.saveSession(result.session);
      pushToast({
        type: 'success',
        title: `Berhasil masuk sebagai ${role === 'admin' ? 'Administrator' : role === 'guru' ? 'Guru / Tutor' : 'Siswa'}`,
      });
      return { ok: true };
    },
    [db, pushToast]
  );

  const logout = useCallback(() => {
    setSession(null);
    lmsService.saveSession(null);
    pushToast({ type: 'info', title: 'Anda telah keluar dari sesi LMS.' });
  }, [pushToast]);

  const currentStudent = useMemo(() => {
    if (session?.role !== 'siswa' || !session.studentId) return null;
    return db.students.find((s) => s.id === session.studentId) || null;
  }, [db.students, session]);

  // If a logged-in student is deleted or reverted to draft, sign them out safely
  useEffect(() => {
    if (session?.role === 'siswa') {
      const found = db.students.find((s) => s.id === session.studentId);
      if (!found || found.status !== 'published') {
        setSession(null);
        lmsService.saveSession(null);
      }
    }
  }, [db.students, session]);

  const generateStudents = useCallback((count: number, defaultJenjang: '' | Jenjang = '') => {
    let created: StudentAccount[] = [];
    setDb((prev) => {
      created = lmsService.generateStudentAccounts(prev.students, count, defaultJenjang);
      return { ...prev, students: [...created, ...prev.students] };
    });
    return created;
  }, []);

  const updateStudent = useCallback(
    (studentId: string, updater: (prev: StudentAccount) => StudentAccount) => {
      setDb((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === studentId ? updater(s) : s)),
      }));
    },
    []
  );

  const publishStudent = useCallback((studentId: string, publish = true) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              status: publish ? 'published' : 'draft',
              publishedAt: publish ? new Date().toISOString() : undefined,
            }
          : s
      ),
    }));
  }, []);

  const publishAllDrafts = useCallback(() => {
    let count = 0;
    const nowIso = new Date().toISOString();
    setDb((prev) => {
      const nextStudents = prev.students.map((s) => {
        if (s.status === 'draft') {
          count += 1;
          return { ...s, status: 'published' as const, publishedAt: nowIso };
        }
        return s;
      });
      return { ...prev, students: nextStudents };
    });
    return count;
  }, []);

  const deleteStudent = useCallback((studentId: string) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
      attempts: prev.attempts.filter((a) => a.studentId !== studentId),
      studyLogs: prev.studyLogs.filter((l) => l.studentId !== studentId),
    }));
  }, []);

  const addMaterial = useCallback((item: Omit<MaterialItem, 'id' | 'createdAt'>) => {
    const created: MaterialItem = {
      ...item,
      id: createId('mat'),
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, materials: [created, ...prev.materials] }));
  }, []);

  const updateMaterial = useCallback(
    (id: string, patch: Partial<Omit<MaterialItem, 'id' | 'createdAt'>>) => {
      setDb((prev) => ({
        ...prev,
        materials: prev.materials.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    []
  );

  const deleteMaterial = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== id),
    }));
  }, []);

  const addAssessment = useCallback((item: Omit<AssessmentItem, 'id' | 'createdAt'>) => {
    const created: AssessmentItem = {
      ...item,
      id: createId('asm'),
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, assessments: [created, ...prev.assessments] }));
  }, []);

  const updateAssessment = useCallback(
    (id: string, patch: Partial<Omit<AssessmentItem, 'id' | 'createdAt'>>) => {
      setDb((prev) => ({
        ...prev,
        assessments: prev.assessments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }));
    },
    []
  );

  const deleteAssessment = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      assessments: prev.assessments.filter((a) => a.id !== id),
      attempts: prev.attempts.filter((att) => att.assessmentId !== id),
    }));
  }, []);

  const submitAssessmentAttempt = useCallback(
    (
      assessment: AssessmentItem,
      student: StudentAccount,
      answers: Record<number, string>,
      durationSeconds: number
    ) => {
      const attempt = lmsService.gradeAssessment(assessment, student, answers, durationSeconds);
      setDb((prev) => ({
        ...prev,
        attempts: [attempt, ...prev.attempts],
      }));
      return attempt;
    },
    []
  );

  const recordStudySeconds = useCallback(
    (studentId: string, material: MaterialItem, addSeconds: number) => {
      if (addSeconds <= 0) return;
      setDb((prev) => ({
        ...prev,
        studyLogs: lmsService.upsertStudyDuration(prev.studyLogs, {
          studentId,
          material,
          addSeconds,
        }),
      }));
    },
    []
  );

  const updateAuthTokens = useCallback((tokens: AuthConfig) => {
    setDb((prev) => ({
      ...prev,
      authConfig: {
        adminToken: tokens.adminToken.trim() || prev.authConfig.adminToken,
        guruToken: tokens.guruToken.trim() || prev.authConfig.guruToken,
      },
    }));
  }, []);

  const updateCms = useCallback((updater: (prev: CmsConfig) => CmsConfig) => {
    setDb((prev) => ({
      ...prev,
      cmsConfig: updater(prev.cmsConfig),
    }));
  }, []);

  const resetCmsToDefault = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      cmsConfig: lmsService.getDefaultCms(),
    }));
  }, []);

  const resetEntireDatabase = useCallback(() => {
    const fresh = lmsService.resetAllData();
    setDb(fresh);
  }, []);

  const value = useMemo<LmsContextValue>(
    () => ({
      db,
      session,
      currentStudent,
      toasts,
      pushToast,
      dismissToast,
      login,
      logout,
      generateStudents,
      updateStudent,
      publishStudent,
      publishAllDrafts,
      deleteStudent,
      addMaterial,
      updateMaterial,
      deleteMaterial,
      addAssessment,
      updateAssessment,
      deleteAssessment,
      submitAssessmentAttempt,
      recordStudySeconds,
      updateAuthTokens,
      updateCms,
      resetCmsToDefault,
      resetEntireDatabase,
    }),
    [
      db,
      session,
      currentStudent,
      toasts,
      pushToast,
      dismissToast,
      login,
      logout,
      generateStudents,
      updateStudent,
      publishStudent,
      publishAllDrafts,
      deleteStudent,
      addMaterial,
      updateMaterial,
      deleteMaterial,
      addAssessment,
      updateAssessment,
      deleteAssessment,
      submitAssessmentAttempt,
      recordStudySeconds,
      updateAuthTokens,
      updateCms,
      resetCmsToDefault,
      resetEntireDatabase,
    ]
  );

  return <LmsContext.Provider value={value}>{children}</LmsContext.Provider>;
};

export function useLms(): LmsContextValue {
  const ctx = useContext(LmsContext);
  if (!ctx) throw new Error('useLms must be used inside LmsProvider');
  return ctx;
}
