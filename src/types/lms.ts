export type Jenjang = 'Paket A' | 'Paket B' | 'Paket C';
export type UserRole = 'siswa' | 'guru' | 'admin';
export type AnswerOption = 'A' | 'B' | 'C' | 'D' | 'E';

export type DocumentKey =
  | 'akteKelahiran'
  | 'kartuKeluarga'
  | 'ijazahSD'
  | 'ijazahSMP'
  | 'pasFoto3x4';

export interface StoredFileRef {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  source: 'indexeddb' | 'url';
  url?: string;
}

export interface StudentBiodata {
  namaLengkap: string;
  gender: '' | 'L' | 'P';
  jenjang: '' | Jenjang;
  tempatLahir: string;
  tanggalLahir: string; // ISO YYYY-MM-DD
  alamatLengkap: string;
  provinsiId: string;
  provinsiNama: string;
  kotaId: string;
  kotaNama: string;
  kecamatanId: string;
  kecamatanNama: string;
  kelurahanId: string;
  kelurahanNama: string;
  nik: string;
  namaIbuKandung: string;
  ijazahTerakhir: '' | 'SD' | 'SMP';
  tahunLulus: string;
  nomorWhatsapp: string;
  email: string;
}

export interface StudentAccount {
  id: string;
  username: string;
  password: string;
  status: 'draft' | 'published';
  createdAt: string;
  publishedAt?: string;
  avatar?: StoredFileRef | null;
  biodata: StudentBiodata;
  documents: Partial<Record<DocumentKey, StoredFileRef | null>>;
}

export interface MaterialItem {
  id: string;
  jenjang: Jenjang;
  mataPelajaran: string;
  materiTentang: string;
  jenis: 'PDF' | 'Video';
  rawUrl: string;
  createdBy: 'admin' | 'guru';
  createdAt: string;
}

export interface QuestionItem {
  number: number;
  question: string;
  options: { key: AnswerOption; text: string }[];
  answerKey: AnswerOption;
}

export interface AssessmentItem {
  id: string;
  type: 'latihan' | 'ujian';
  mode: 'bulk' | 'pdf_ljk';
  title: string;
  jenjang: Jenjang;
  mataPelajaran: string;
  description?: string;
  // Mode 1: Bulk parsed questions
  questions?: QuestionItem[];
  // Mode 2: PDF + Digital LJK
  pdfUrl?: string;
  questionCount?: number;
  optionCount?: 4 | 5;
  answerKeys?: Record<number, AnswerOption>;
  // Scheduling (for type === 'ujian')
  startAt?: string; // ISO datetime string
  endAt?: string; // ISO datetime string
  durationMinutes?: number;
  createdAt: string;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  assessmentType: 'latihan' | 'ujian';
  assessmentMode: 'bulk' | 'pdf_ljk';
  jenjang: Jenjang;
  mataPelajaran: string;
  studentId: string;
  studentName: string;
  answers: Record<number, string>;
  correctCount: number;
  totalQuestions: number;
  score: number;
  submittedAt: string;
  durationSeconds: number;
}

export interface StudyLog {
  id: string;
  studentId: string;
  materialId: string;
  materialTitle: string;
  mataPelajaran: string;
  jenjang: Jenjang;
  jenis: 'PDF' | 'Video';
  durationSeconds: number;
  updatedAt: string;
}

export interface AuthConfig {
  adminToken: string;
  guruToken: string;
}

export interface PageBgSetting {
  image?: StoredFileRef | null;
  opacity: number; // 0-100
  blur: number; // 0-24 px
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  badge?: string;
  image: StoredFileRef;
  showOnLogin: boolean;
  showOnDashboard: boolean;
}

export interface CmsMenuLabels {
  siswaProfil: string;
  siswaRuangBelajar: string;
  adminMonitoring: string;
  adminAkun: string;
  adminBiodata: string;
  adminNilai: string;
  adminMateri: string;
  adminSoal: string;
  adminToken: string;
  adminCms: string;
  guruMateri: string;
}

export interface CmsColors {
  primary: string;
  secondary: string;
  accent: string;
  success: string;
  background: string;
  text: string;
  mutedText?: string;
  gradFrom: string;
  gradTo: string;
  sidebarBg?: string;
  headerBg?: string;
  cardBg?: string;
  insetBg?: string;
  borderColor?: string;
  menuBoxBg?: string;
  menuBoxText?: string;
  menuActiveBg?: string;
  menuActiveText?: string;
  inputBg?: string;
  inputText?: string;
  inputBorder?: string;
  buttonText?: string;
}

export interface StudentDashboardCms {
  // Welcome Banner
  showWelcomeBanner: boolean;
  curriculumBadgePrefix: string;
  greetingPrefix: string;
  welcomeSubtitle: string;
  bannerFromColor: string;
  bannerToColor: string;
  bannerTextColor: string;
  // Pengumuman Khusus Siswa
  announcementEnabled: boolean;
  announcementTitle: string;
  announcementText: string;
  announcementBg: string;
  announcementTextColor: string;
  // 4 Submenu Tabs Ruang Belajar
  tabStatistikLabel: string;
  tabMateriLabel: string;
  tabLatihanLabel: string;
  tabUjianLabel: string;
  showTabStatistik: boolean;
  showTabLatihan: boolean;
  showTabUjian: boolean;
  // 3 Kartu Statistik Durasi & Aktivitas Belajar
  statPdfTitle: string;
  statPdfDesc: string;
  statPdfIconBg: string;
  statVideoTitle: string;
  statVideoDesc: string;
  statVideoIconBg: string;
  statTotalTitle: string;
  statTotalIconBg: string;
  activityHeading: string;
  activityCtaLabel: string;
  activityEmptyTitle: string;
  activityEmptyDesc: string;
  // Bagian Informasi & Galeri PKBM YBTI
  showGallerySection: boolean;
  gallerySectionTitle: string;
  gallerySectionSubtitle: string;
  // Profil & Biodata Siswa
  profilTitle: string;
  profilSubtitle: string;
  // Teks Submenu Materi, Latihan, & Ujian
  materiSearchPlaceholder: string;
  materiEmptyTitle: string;
  materiEmptyDesc: string;
  latihanEmptyTitle: string;
  latihanEmptyDesc: string;
  ujianEmptyTitle: string;
  ujianEmptyDesc: string;
}

export interface CmsConfig {
  title: string;
  subtitle: string;
  welcomeText: string;
  footerText: string;
  logo?: StoredFileRef | null;
  menuLabels: CmsMenuLabels;
  colors: CmsColors;
  studentDashboard?: StudentDashboardCms;
  backgrounds: {
    login: PageBgSetting;
    siswa: PageBgSetting;
    admin: PageBgSetting;
    guru: PageBgSetting;
  };
  gallery: GalleryItem[];
}

export interface AuthSession {
  role: UserRole;
  studentId?: string;
  loggedInAt: string;
}

export interface LmsDatabase {
  version: number;
  authConfig: AuthConfig;
  cmsConfig: CmsConfig;
  students: StudentAccount[];
  materials: MaterialItem[];
  assessments: AssessmentItem[];
  attempts: AssessmentAttempt[];
  studyLogs: StudyLog[];
}

export interface WilayahRegion {
  id: string;
  name: string;
}
