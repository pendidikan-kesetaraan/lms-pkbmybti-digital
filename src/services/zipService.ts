import JSZip from 'jszip';
import type { StoredFileRef, StudentAccount } from '../types/lms';
import {
  calculateAgeDetailed,
  DOCUMENT_META,
  formatDateDDMMYYYY,
} from '../utils/formatters';
import { fetchFileBytes, resolveFileUrl } from './storage/indexedDb';

function sanitizeFileName(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadSingleDocument(
  ref: StoredFileRef,
  suggestedName?: string
): Promise<boolean> {
  try {
    const bytes = await fetchFileBytes(ref);
    if (bytes) {
      const blob = new Blob([bytes.buffer as ArrayBuffer], {
        type: ref.mimeType || 'application/octet-stream',
      });
      triggerBlobDownload(blob, suggestedName || ref.name);
      return true;
    }
    const url = await resolveFileUrl(ref);
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = suggestedName || ref.name;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function downloadStudentDocumentsZip(student: StudentAccount): Promise<{
  ok: boolean;
  fileCount: number;
  message?: string;
}> {
  const zip = new JSZip();
  const safeStudentName = sanitizeFileName(
    student.biodata.namaLengkap || student.username || 'Siswa'
  );
  const folderName = `${safeStudentName}_${sanitizeFileName(student.biodata.jenjang || 'Umum')}`;
  const folder = zip.folder(folderName) || zip;

  // Sertakan ringkasan biodata teks di dalam arsip ZIP
  const b = student.biodata;
  const biodataSummary = [
    '====================================================',
    'REKAP BIODATA PESERTA DIDIK — LMS PKBM YBTI',
    '====================================================',
    `Username          : ${student.username}`,
    `Status Akun       : ${student.status.toUpperCase()}`,
    `Nama Lengkap      : ${b.namaLengkap || '-'}`,
    `Gender            : ${b.gender === 'L' ? 'Laki-laki' : b.gender === 'P' ? 'Perempuan' : '-'}`,
    `Jenjang Paket     : ${b.jenjang || '-'}`,
    `Tempat, Tgl Lahir : ${b.tempatLahir || '-'}, ${formatDateDDMMYYYY(b.tanggalLahir)}`,
    `Umur (Saat Unduh) : ${calculateAgeDetailed(b.tanggalLahir)}`,
    `NIK               : ${b.nik || '-'}`,
    `Nama Ibu Kandung  : ${b.namaIbuKandung || '-'}`,
    `Ijazah Terakhir   : ${b.ijazahTerakhir || '-'} (Tahun Lulus: ${b.tahunLulus || '-'})`,
    `Alamat Lengkap    : ${b.alamatLengkap || '-'}`,
    `Kelurahan / Desa  : ${b.kelurahanNama || '-'}`,
    `Kecamatan         : ${b.kecamatanNama || '-'}`,
    `Kota / Kabupaten  : ${b.kotaNama || '-'}`,
    `Provinsi          : ${b.provinsiNama || '-'}`,
    `Nomor WhatsApp    : ${b.nomorWhatsapp || '-'}`,
    `Email             : ${b.email || '-'}`,
    `Diunduh Pada      : ${new Date().toLocaleString('id-ID')}`,
  ].join('\n');

  folder.file(`Biodata_${safeStudentName}.txt`, biodataSummary);

  let fileCount = 0;

  // Foto profil (jika berbeda dari Pas Foto 3x4)
  if (student.avatar) {
    const bytes = await fetchFileBytes(student.avatar);
    if (bytes) {
      const ext = student.avatar.name.split('.').pop() || 'png';
      folder.file(`00_Foto_Profil_${safeStudentName}.${ext}`, bytes);
      fileCount += 1;
    }
  }

  for (let i = 0; i < DOCUMENT_META.length; i++) {
    const meta = DOCUMENT_META[i];
    const ref = student.documents?.[meta.key];
    if (!ref) continue;
    const bytes = await fetchFileBytes(ref);
    if (bytes) {
      const ext = ref.name.split('.').pop() || (ref.mimeType.includes('pdf') ? 'pdf' : 'jpg');
      const labelSlug = sanitizeFileName(meta.label);
      folder.file(`0${i + 1}_${labelSlug}_${safeStudentName}.${ext}`, bytes);
      fileCount += 1;
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `${folderName}_Berkas.zip`);

  return {
    ok: true,
    fileCount,
    message:
      fileCount > 0
        ? `Berhasil mengunduh ${fileCount} berkas + ringkasan biodata dalam 1 file ZIP.`
        : 'Siswa belum mengunggah berkas; file ZIP berisi ringkasan biodata.',
  };
}
