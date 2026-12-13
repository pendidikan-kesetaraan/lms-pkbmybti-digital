import type { DocumentKey, Jenjang, StudentAccount } from '../types/lms';

/**
 * Menghitung umur akurat dalam format "X Tahun Y Bulan Z Hari"
 * secara real-time mengikuti tanggal hari saat ini.
 */
export function calculateAgeDetailed(birthDateIso: string, referenceDate: Date = new Date()): string {
  if (!birthDateIso) return '-';
  const parts = birthDateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '-';

  const [birthYear, birthMonth, birthDay] = parts;
  const birth = new Date(birthYear, birthMonth - 1, birthDay);
  const now = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());

  if (birth > now) return '0 Tahun 0 Bulan 0 Hari';

  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();

  if (days < 0) {
    // Jumlah hari di bulan sebelum bulan saat ini
    const prevMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return `${years} Tahun ${months} Bulan ${days} Hari`;
}

/**
 * Format ISO YYYY-MM-DD ke dd/mm/yyyy
 */
export function formatDateDDMMYYYY(isoDate?: string): string {
  if (!isoDate) return '-';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Format timestamp ISO ke format lokal Indonesia yang jelas
 */
export function formatDateTimeID(isoString?: string): string {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

/**
 * Format detik ke "X Jam Y Menit Z Detik"
 */
export function formatDurationHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return `${hours} Jam ${minutes} Menit ${seconds} Detik`;
}

/**
 * Format detik ringkas "00:12:34"
 */
export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Format countdown jarak waktu ke jadwal ujian (Hari / Jam / Menit / Detik)
 */
export function formatCountdownMs(ms: number): string {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) {
    return `${days} Hari ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const GRADUATION_YEARS: string[] = Array.from(
  { length: 2026 - 1990 + 1 },
  (_, idx) => String(2026 - idx)
);

export const DOCUMENT_META: {
  key: DocumentKey;
  label: string;
  accept: string;
  hint: string;
}[] = [
  {
    key: 'akteKelahiran',
    label: 'Akte Kelahiran',
    accept: 'image/*,.pdf,application/pdf',
    hint: 'Format JPG, PNG, atau PDF',
  },
  {
    key: 'kartuKeluarga',
    label: 'Kartu Keluarga (KK)',
    accept: 'image/*,.pdf,application/pdf',
    hint: 'Format JPG, PNG, atau PDF',
  },
  {
    key: 'ijazahSD',
    label: 'Ijazah SD / Paket A',
    accept: 'image/*,.pdf,application/pdf',
    hint: 'Otomatis WAJIB untuk Paket B & Paket C',
  },
  {
    key: 'ijazahSMP',
    label: 'Ijazah SMP / Paket B',
    accept: 'image/*,.pdf,application/pdf',
    hint: 'Otomatis WAJIB khusus untuk Paket C',
  },
  {
    key: 'pasFoto3x4',
    label: 'Pas Foto 3x4',
    accept: 'image/*',
    hint: 'Wajib — Foto formal latar merah/biru (JPG/PNG)',
  },
];

/**
 * Validasi kondisional syarat wajib dokumen berdasarkan Jenjang Paket
 */
export function isDocumentRequired(key: DocumentKey, jenjang: '' | Jenjang): boolean {
  if (key === 'pasFoto3x4') return true;
  if (key === 'ijazahSD') return jenjang === 'Paket B' || jenjang === 'Paket C';
  if (key === 'ijazahSMP') return jenjang === 'Paket C';
  return false;
}

/**
 * Menghitung persentase kelengkapan biodata & dokumen wajib seorang siswa
 */
export function computeProfileCompleteness(student: StudentAccount): {
  percent: number;
  missingFields: string[];
  missingDocs: string[];
} {
  const b = student.biodata;
  const requiredFields: [string, boolean][] = [
    ['Nama Lengkap', Boolean(b.namaLengkap.trim())],
    ['Tempat Lahir', Boolean(b.tempatLahir.trim())],
    ['Tanggal Lahir', Boolean(b.tanggalLahir)],
    ['Alamat Lengkap', Boolean(b.alamatLengkap.trim())],
    ['Provinsi', Boolean(b.provinsiNama)],
    ['Kota/Kabupaten', Boolean(b.kotaNama)],
    ['Kecamatan', Boolean(b.kecamatanNama)],
    ['Kelurahan/Desa', Boolean(b.kelurahanNama)],
    ['NIK (16 digit)', /^\d{16}$/.test(b.nik.trim())],
    ['Nama Ibu Kandung', Boolean(b.namaIbuKandung.trim())],
    ['Ijazah Terakhir', Boolean(b.ijazahTerakhir)],
    ['Tahun Lulus', Boolean(b.tahunLulus)],
    ['Nomor WhatsApp', Boolean(b.nomorWhatsapp.trim())],
    ['Email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())],
  ];

  const missingFields = requiredFields.filter(([, ok]) => !ok).map(([label]) => label);
  const requiredDocs = DOCUMENT_META.filter((d) => isDocumentRequired(d.key, b.jenjang));
  const missingDocs = requiredDocs
    .filter((d) => !student.documents?.[d.key])
    .map((d) => d.label);

  const totalItems = requiredFields.length + requiredDocs.length;
  const completedItems = totalItems - missingFields.length - missingDocs.length;
  const percent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 100;

  return { percent, missingFields, missingDocs };
}

export const SUBJECTS_BY_JENJANG: Record<Jenjang, string[]> = {
  'Paket A': [
    'Matematika',
    'Bahasa Indonesia',
    'Ilmu Pengetahuan Alam (IPA)',
    'Ilmu Pengetahuan Sosial (IPS)',
    'Pendidikan Pancasila & Kewarganegaraan (PPKn)',
    'Pendidikan Agama & Budi Pekerti',
    'Seni Budaya & Prakarya',
  ],
  'Paket B': [
    'Matematika',
    'Bahasa Indonesia',
    'Bahasa Inggris',
    'Ilmu Pengetahuan Alam (IPA)',
    'Ilmu Pengetahuan Sosial (IPS)',
    'Pendidikan Pancasila & Kewarganegaraan (PPKn)',
    'Informatika & Keterampilan Digital',
    'Pendidikan Agama & Budi Pekerti',
  ],
  'Paket C': [
    'Matematika Wajib',
    'Bahasa Indonesia',
    'Bahasa Inggris',
    'Ekonomi & Kewirausahaan',
    'Sosiologi',
    'Geografi',
    'Sejarah Indonesia',
    'Pendidikan Pancasila & Kewarganegaraan (PPKn)',
    'Informatika',
  ],
};

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getExamStatus(
  startAt?: string,
  endAt?: string,
  nowMs: number = Date.now()
): 'belum_dimulai' | 'sedang_berlangsung' | 'selesai' {
  if (!startAt || !endAt) return 'belum_dimulai';
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 'belum_dimulai';
  if (nowMs < start) return 'belum_dimulai';
  if (nowMs <= end) return 'sedang_berlangsung';
  return 'selesai';
}
