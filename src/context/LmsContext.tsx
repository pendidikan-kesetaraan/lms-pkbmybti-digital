import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import { normalizeCmsColors } from '../services/seedData';
import { supabaseRepository, type CloudSyncResult } from '../services/supabaseRepository';
import { createId } from '../utils/formatters';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export type CloudSyncStatus = 'syncing' | 'synced' | 'offline';

interface LmsContextValue {
  db: LmsDatabase;
  session: AuthSession | null;
  currentStudent: StudentAccount | null;
  syncStatus: CloudSyncStatus;
  refreshFromCloud: () => Promise<void>;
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
  saveCmsNow: () => Promise<boolean>;
  resetCmsToDefault: () => void;
  resetEntireDatabase: () => void;
}

const LmsContext = createContext<LmsContextValue | null>(null);

let initialCloudBootstrapPromise: Promise<CloudSyncResult> | null = null;

export const LmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<LmsDatabase>(() => lmsService.loadDatabase());
  const [session, setSession] = useState<AuthSession | null>(() => lmsService.loadSession());
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('syncing');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dbRef = useRef(db);
  dbRef.current = db;
  const hasHydratedCloudRef = useRef(false);
  const cmsSaveTimerRef = useRef<number | null>(null);
  const cmsDirtyUntilRef = useRef<number>(0);

  // Persist local cache whenever db changes
  useEffect(() => {
    lmsService.saveDatabase(db);
  }, [db]);

  // Apply ALL dynamic CMS element colors & document title in real time across Login, Admin, Guru, Siswa
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('lms-app-root');
    const c = normalizeCmsColors(db.cmsConfig.colors);
    root.style.setProperty('--lms-primary', c.primary);
    root.style.setProperty('--lms-secondary', c.secondary);
    root.style.setProperty('--lms-accent', c.accent);
    root.style.setProperty('--lms-success', c.success);
    root.style.setProperty('--lms-bg', c.background);
    root.style.setProperty('--lms-text', c.text);
    root.style.setProperty('--lms-text-muted', c.mutedText);
    root.style.setProperty('--lms-grad-from', c.gradFrom);
    root.style.setProperty('--lms-grad-to', c.gradTo);
    root.style.setProperty('--lms-sidebar-bg', c.sidebarBg);
    root.style.setProperty('--lms-header-bg', c.headerBg);
    root.style.setProperty('--lms-card-bg', c.cardBg);
    root.style.setProperty('--lms-inset-bg', c.insetBg);
    root.style.setProperty('--lms-border', c.borderColor);
    root.style.setProperty('--lms-menu-box-bg', c.menuBoxBg);
    root.style.setProperty('--lms-menu-box-text', c.menuBoxText);
    root.style.setProperty('--lms-menu-active-bg', c.menuActiveBg);
    root.style.setProperty('--lms-menu-active-text', c.menuActiveText);
    root.style.setProperty('--lms-input-bg', c.inputBg);
    root.style.setProperty('--lms-input-text', c.inputText);
    root.style.setProperty('--lms-input-border', c.inputBorder);
    root.style.setProperty('--lms-btn-text', c.buttonText);
    document.title = `${db.cmsConfig.title || 'LMS PKBM YBTI'} — Portal Pembelajaran`;
  }, [db.cmsConfig]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshFromCloud = useCallback(async () => {
    try {
      setSyncStatus('syncing');
      const cloudDb = await supabaseRepository.fetchRawDatabase();
      if (cloudDb) {
        const preserveLocalCms = Date.now() < cmsDirtyUntilRef.current;
        setDb((prev) => ({
          ...cloudDb,
          cmsConfig: preserveLocalCms ? prev.cmsConfig : cloudDb.cmsConfig,
        }));
      }
      setSyncStatus('synced');
    } catch (err) {
      console.error('Gagal sinkronisasi dari Supabase:', err);
      setSyncStatus('offline');
    }
  }, []);

  const persistToCloud = useCallback(
    (action: () => Promise<void>, errorLabel: string) => {
      setSyncStatus('syncing');
      void action()
        .then(() => {
          setSyncStatus('synced');
        })
        .catch((err) => {
          console.error(`Gagal menyimpan ${errorLabel} ke Supabase:`, err);
          setSyncStatus('offline');
          pushToast({
            type: 'warning',
            title: `Gagal menyimpan ${errorLabel} ke Cloud`,
            description: 'Perubahan tersimpan sementara di browser lokal. Periksa koneksi internet Anda.',
          });
        });
    },
    [pushToast]
  );

  // Initial load from Supabase + auto-migrate any pre-existing localStorage data (e.g., previously added materials)
  useEffect(() => {
    let active = true;
    if (!initialCloudBootstrapPromise) {
      initialCloudBootstrapPromise = supabaseRepository.loadAndMigrateFromLocal();
    }

    initialCloudBootstrapPromise
      .then((result) => {
        if (!active) return;
        hasHydratedCloudRef.current = true;
        setDb(result.db);
        setSyncStatus('synced');
        if (result.migratedMaterials > 0) {
          pushToast({
            type: 'success',
            title: `${result.migratedMaterials} materi lokal berhasil disinkronkan ke Cloud!`,
            description: 'Semua materi sekarang otomatis tampil di Dashboard Siswa lintas perangkat.',
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('Gagal memuat database Supabase:', err);
        setSyncStatus('offline');
        initialCloudBootstrapPromise = null;
      });

    // Subscribe to Supabase Realtime so changes from Admin/Guru immediately appear on Student dashboards
    const unsubscribeRealtime = supabaseRepository.subscribeRealtime(() => {
      if (active) {
        void refreshFromCloud();
      }
    });

    // Refresh when returning to browser tab or when another tab writes localStorage
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && hasHydratedCloudRef.current) {
        void refreshFromCloud();
      }
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'lms_pkbm_ybti_database_v1' && event.newValue) {
        try {
          const next = JSON.parse(event.newValue) as LmsDatabase;
          if (next && next.version === 1 && Array.isArray(next.students)) {
            setDb(next);
          }
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('storage', handleStorage);

    return () => {
      active = false;
      unsubscribeRealtime();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('storage', handleStorage);
    };
  }, [pushToast, refreshFromCloud]);

  const login = useCallback(
    (
      role: UserRole,
      credentials: { token?: string; username?: string; password?: string }
    ) => {
      const result = lmsService.validateLogin(dbRef.current, role, credentials);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      setSession(result.session);
      lmsService.saveSession(result.session);
      pushToast({
        type: 'success',
        title: `Berhasil masuk sebagai ${role === 'admin' ? 'Administrator' : role === 'guru' ? 'Guru / Tutor' : 'Siswa'}`,
      });
      void refreshFromCloud();
      return { ok: true };
    },
    [pushToast, refreshFromCloud]
  );

  const logout = useCallback(() => {
    if (cmsSaveTimerRef.current !== null) {
      window.clearTimeout(cmsSaveTimerRef.current);
      cmsSaveTimerRef.current = null;
      void supabaseRepository.upsertConfig(dbRef.current.authConfig, dbRef.current.cmsConfig);
    }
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

  const generateStudents = useCallback(
    (count: number, defaultJenjang: '' | Jenjang = '') => {
      const created = lmsService.generateStudentAccounts(
        dbRef.current.students,
        count,
        defaultJenjang
      );
      setDb((prev) => ({ ...prev, students: [...created, ...prev.students] }));
      persistToCloud(() => supabaseRepository.upsertStudents(created), 'akun siswa');
      return created;
    },
    [persistToCloud]
  );

  const updateStudent = useCallback(
    (studentId: string, updater: (prev: StudentAccount) => StudentAccount) => {
      const existing = dbRef.current.students.find((s) => s.id === studentId);
      if (!existing) return;
      const updated = updater(existing);
      setDb((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === studentId ? updated : s)),
      }));
      persistToCloud(() => supabaseRepository.upsertStudents([updated]), 'data siswa');
    },
    [persistToCloud]
  );

  const publishStudent = useCallback(
    (studentId: string, publish = true) => {
      const existing = dbRef.current.students.find((s) => s.id === studentId);
      if (!existing) return;
      const updated: StudentAccount = {
        ...existing,
        status: publish ? 'published' : 'draft',
        publishedAt: publish ? new Date().toISOString() : undefined,
      };
      setDb((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === studentId ? updated : s)),
      }));
      persistToCloud(() => supabaseRepository.upsertStudents([updated]), 'status akun siswa');
    },
    [persistToCloud]
  );

  const publishAllDrafts = useCallback(() => {
    const nowIso = new Date().toISOString();
    const updatedList: StudentAccount[] = [];
    const nextStudents = dbRef.current.students.map((s) => {
      if (s.status === 'draft') {
        const next: StudentAccount = { ...s, status: 'published', publishedAt: nowIso };
        updatedList.push(next);
        return next;
      }
      return s;
    });
    if (updatedList.length > 0) {
      setDb((prev) => ({ ...prev, students: nextStudents }));
      persistToCloud(() => supabaseRepository.upsertStudents(updatedList), 'publikasi akun');
    }
    return updatedList.length;
  }, [persistToCloud]);

  const deleteStudent = useCallback(
    (studentId: string) => {
      setDb((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
        attempts: prev.attempts.filter((a) => a.studentId !== studentId),
        studyLogs: prev.studyLogs.filter((l) => l.studentId !== studentId),
      }));
      persistToCloud(() => supabaseRepository.deleteStudent(studentId), 'hapus siswa');
    },
    [persistToCloud]
  );

  const addMaterial = useCallback(
    (item: Omit<MaterialItem, 'id' | 'createdAt'>) => {
      const created: MaterialItem = {
        ...item,
        id: createId('mat'),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, materials: [created, ...prev.materials] }));
      persistToCloud(() => supabaseRepository.upsertMaterial(created), 'materi baru');
    },
    [persistToCloud]
  );

  const updateMaterial = useCallback(
    (id: string, patch: Partial<Omit<MaterialItem, 'id' | 'createdAt'>>) => {
      const existing = dbRef.current.materials.find((m) => m.id === id);
      if (!existing) return;
      const updated: MaterialItem = { ...existing, ...patch };
      setDb((prev) => ({
        ...prev,
        materials: prev.materials.map((m) => (m.id === id ? updated : m)),
      }));
      persistToCloud(() => supabaseRepository.upsertMaterial(updated), 'perubahan materi');
    },
    [persistToCloud]
  );

  const deleteMaterial = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        materials: prev.materials.filter((m) => m.id !== id),
      }));
      persistToCloud(() => supabaseRepository.deleteMaterial(id), 'hapus materi');
    },
    [persistToCloud]
  );

  const addAssessment = useCallback(
    (item: Omit<AssessmentItem, 'id' | 'createdAt'>) => {
      const created: AssessmentItem = {
        ...item,
        id: createId('asm'),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, assessments: [created, ...prev.assessments] }));
      persistToCloud(() => supabaseRepository.upsertAssessment(created), 'soal/ujian baru');
    },
    [persistToCloud]
  );

  const updateAssessment = useCallback(
    (id: string, patch: Partial<Omit<AssessmentItem, 'id' | 'createdAt'>>) => {
      const existing = dbRef.current.assessments.find((a) => a.id === id);
      if (!existing) return;
      const updated: AssessmentItem = { ...existing, ...patch };
      setDb((prev) => ({
        ...prev,
        assessments: prev.assessments.map((a) => (a.id === id ? updated : a)),
      }));
      persistToCloud(() => supabaseRepository.upsertAssessment(updated), 'perubahan soal/ujian');
    },
    [persistToCloud]
  );

  const deleteAssessment = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        assessments: prev.assessments.filter((a) => a.id !== id),
        attempts: prev.attempts.filter((att) => att.assessmentId !== id),
      }));
      persistToCloud(() => supabaseRepository.deleteAssessment(id), 'hapus soal/ujian');
    },
    [persistToCloud]
  );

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
      persistToCloud(() => supabaseRepository.upsertAttempt(attempt), 'hasil ujian/latihan');
      return attempt;
    },
    [persistToCloud]
  );

  const recordStudySeconds = useCallback(
    (studentId: string, material: MaterialItem, addSeconds: number) => {
      if (addSeconds <= 0) return;
      const nextLogs = lmsService.upsertStudyDuration(dbRef.current.studyLogs, {
        studentId,
        material,
        addSeconds,
      });
      const updatedLog = nextLogs.find(
        (l) => l.studentId === studentId && l.materialId === material.id
      );
      setDb((prev) => ({
        ...prev,
        studyLogs: lmsService.upsertStudyDuration(prev.studyLogs, {
          studentId,
          material,
          addSeconds,
        }),
      }));
      if (updatedLog) {
        void supabaseRepository.upsertStudyLog(updatedLog).catch((err) => {
          console.error('Gagal menyimpan durasi belajar ke Supabase:', err);
        });
      }
    },
    []
  );

  const updateAuthTokens = useCallback(
    (tokens: AuthConfig) => {
      const nextAuth: AuthConfig = {
        adminToken: tokens.adminToken.trim() || dbRef.current.authConfig.adminToken,
        guruToken: tokens.guruToken.trim() || dbRef.current.authConfig.guruToken,
      };
      setDb((prev) => ({ ...prev, authConfig: nextAuth }));
      persistToCloud(
        () => supabaseRepository.upsertConfig(nextAuth, dbRef.current.cmsConfig),
        'token akses'
      );
    },
    [persistToCloud]
  );

  const saveCmsNow = useCallback(async () => {
    if (cmsSaveTimerRef.current !== null) {
      window.clearTimeout(cmsSaveTimerRef.current);
      cmsSaveTimerRef.current = null;
    }
    cmsDirtyUntilRef.current = Date.now() + 2000;
    try {
      setSyncStatus('syncing');
      await supabaseRepository.upsertConfig(dbRef.current.authConfig, dbRef.current.cmsConfig);
      setSyncStatus('synced');
      return true;
    } catch (err) {
      console.error('Gagal menyimpan CMS ke Supabase:', err);
      setSyncStatus('offline');
      pushToast({
        type: 'warning',
        title: 'Gagal menyimpan CMS ke Cloud',
        description: 'Perubahan tersimpan di lokal. Periksa koneksi lalu klik Simpan & Terapkan.',
      });
      return false;
    }
  }, [pushToast]);

  const updateCms = useCallback(
    (updater: (prev: CmsConfig) => CmsConfig) => {
      const nextCms = updater(dbRef.current.cmsConfig);
      cmsDirtyUntilRef.current = Date.now() + 2500;
      setDb((prev) => ({ ...prev, cmsConfig: nextCms }));
      setSyncStatus('syncing');

      if (cmsSaveTimerRef.current !== null) {
        window.clearTimeout(cmsSaveTimerRef.current);
      }
      cmsSaveTimerRef.current = window.setTimeout(() => {
        cmsSaveTimerRef.current = null;
        void supabaseRepository
          .upsertConfig(dbRef.current.authConfig, dbRef.current.cmsConfig)
          .then(() => {
            setSyncStatus('synced');
          })
          .catch((err) => {
            console.error('Gagal menyimpan pengaturan CMS ke Supabase:', err);
            setSyncStatus('offline');
          });
      }, 220);
    },
    []
  );

  const resetCmsToDefault = useCallback(() => {
    if (cmsSaveTimerRef.current !== null) {
      window.clearTimeout(cmsSaveTimerRef.current);
      cmsSaveTimerRef.current = null;
    }
    cmsDirtyUntilRef.current = Date.now() + 2000;
    const defaultCms = lmsService.getDefaultCms();
    setDb((prev) => ({ ...prev, cmsConfig: defaultCms }));
    persistToCloud(
      () => supabaseRepository.upsertConfig(dbRef.current.authConfig, defaultCms),
      'reset CMS'
    );
  }, [persistToCloud]);

  const resetEntireDatabase = useCallback(() => {
    const fresh = lmsService.resetAllData();
    setDb(fresh);
    persistToCloud(() => supabaseRepository.resetDatabaseToSeed(fresh), 'reset database');
  }, [persistToCloud]);

  const value = useMemo<LmsContextValue>(
    () => ({
      db,
      session,
      currentStudent,
      syncStatus,
      refreshFromCloud,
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
      saveCmsNow,
      resetCmsToDefault,
      resetEntireDatabase,
    }),
    [
      db,
      session,
      currentStudent,
      syncStatus,
      refreshFromCloud,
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
      saveCmsNow,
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
