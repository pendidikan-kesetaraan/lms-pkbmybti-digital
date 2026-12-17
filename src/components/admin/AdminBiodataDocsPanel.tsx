import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  Edit3,
  FolderArchive,
  Search,
  User,
  X,
} from 'lucide-react';
import type { Jenjang, StudentAccount } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import {
  calculateAgeDetailed,
  computeProfileCompleteness,
  DOCUMENT_META,
  formatDateDDMMYYYY,
} from '../../utils/formatters';
import { downloadStudentDocumentsZip } from '../../services/zipService';
import { DocumentHoverPreview } from '../shared/DocumentHoverPreview';
import { StudentBiodataForm } from '../shared/StudentBiodataForm';
import { ResolvedImage, StopMotionEmptyState } from '../shared/StopMotionUI';

export const AdminBiodataDocsPanel: React.FC = () => {
  const { db, updateStudent, pushToast } = useLms();
  const [filterJenjang, setFilterJenjang] = useState<'Semua' | Jenjang>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingStudent, setEditingStudent] = useState<StudentAccount | null>(null);
  const [zippingId, setZippingId] = useState<string | null>(null);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.students.filter((s) => {
      if (filterJenjang !== 'Semua' && s.biodata.jenjang !== filterJenjang) return false;
      if (
        q &&
        !s.biodata.namaLengkap.toLowerCase().includes(q) &&
        !s.username.toLowerCase().includes(q) &&
        !s.biodata.nik.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.students, filterJenjang, searchQuery]);

  const handleZipDownload = async (student: StudentAccount) => {
    setZippingId(student.id);
    try {
      const res = await downloadStudentDocumentsZip(student);
      pushToast({
        type: 'success',
        title: `Berhasil mengunduh ZIP ${student.biodata.namaLengkap || student.username}`,
        description: res.message,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal membuat file ZIP dokumen.',
      });
    } finally {
      setZippingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-stop-motion-enter">
      {/* Filter & Search Header */}
      <div className="emboss-card flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(['Semua', 'Paket A', 'Paket B', 'Paket C'] as const).map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => setFilterJenjang(j)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                filterJenjang === j
                  ? 'emboss-btn-primary text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {j}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama siswa, username, atau NIK..."
            className="emboss-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
          />
        </div>
      </div>

      {/* Student Biodata & Document Table / Cards */}
      {filteredStudents.length === 0 ? (
        <StopMotionEmptyState
          variant="folder"
          title="Tidak ada data siswa yang cocok"
          description="Coba ubah filter jenjang atau kata kunci pencarian nama/NIK siswa."
        />
      ) : (
        <div className="space-y-4">
          {filteredStudents.map((s) => {
            const b = s.biodata;
            const age = calculateAgeDetailed(b.tanggalLahir);
            const completeness = computeProfileCompleteness(s);
            const uploadedDocs = DOCUMENT_META.filter((m) => Boolean(s.documents?.[m.key]));

            return (
              <article key={s.id} className="emboss-card rounded-3xl p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  {/* Identity */}
                  <div className="flex items-start gap-3.5">
                    <div className="emboss-inset flex h-16 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white">
                      <ResolvedImage
                        fileRef={s.avatar || s.documents?.pasFoto3x4}
                        alt={b.namaLengkap || s.username}
                        className="h-full w-full object-cover"
                        fallback={<User className="h-6 w-6 text-slate-400" />}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900">
                          {b.namaLengkap || '(Nama belum diisi)'}
                        </h3>
                        <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-extrabold text-indigo-700">
                          {b.jenjang || 'Belum pilih jenjang'}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            s.status === 'published'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>

                      <div className="mt-1.5 grid grid-cols-1 gap-x-6 gap-y-1 text-xs text-slate-600 sm:grid-cols-2">
                        <p>
                          <span className="font-semibold text-slate-400">NIK:</span>{' '}
                          <span className="font-mono font-semibold">{b.nik || '-'}</span>
                        </p>
                        <p>
                          <span className="font-semibold text-slate-400">TTL:</span>{' '}
                          {b.tempatLahir || '-'}, {formatDateDDMMYYYY(b.tanggalLahir)}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-400">Umur (Live):</span>{' '}
                          <span className="font-mono font-bold text-indigo-800">{age}</span>
                        </p>
                        <p>
                          <span className="font-semibold text-slate-400">Ibu Kandung:</span>{' '}
                          {b.namaIbuKandung || '-'}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-400">WA / Email:</span>{' '}
                          {b.nomorWhatsapp || '-'} • {b.email || '-'}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-400">Ijazah Terakhir:</span>{' '}
                          {b.ijazahTerakhir || '-'} ({b.tahunLulus || '-'})
                        </p>
                        <p className="sm:col-span-2">
                          <span className="font-semibold text-slate-400">Alamat:</span>{' '}
                          {[
                            b.alamatLengkap,
                            b.kelurahanNama,
                            b.kecamatanNama,
                            b.kotaNama,
                            b.provinsiNama,
                          ]
                            .filter(Boolean)
                            .join(', ') || '-'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span
                      className={`rounded-xl px-2.5 py-1.5 font-mono text-xs font-extrabold ${
                        completeness.percent === 100
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      Lengkap {completeness.percent}%
                    </span>

                    <button
                      type="button"
                      onClick={() => setEditingStudent(s)}
                      className="emboss-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-indigo-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit Biodata
                    </button>

                    <button
                      type="button"
                      disabled={zippingId === s.id}
                      onClick={() => handleZipDownload(s)}
                      className="emboss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold disabled:opacity-60"
                    >
                      <FolderArchive className="h-4 w-4" />
                      {zippingId === s.id ? 'Menyiapkan ZIP...' : 'Download Semua (.ZIP)'}
                    </button>
                  </div>
                </div>

                {/* Uploaded Documents Strip with Auto Hover Preview + Download Satuan */}
                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Archive className="h-3.5 w-3.5 text-indigo-600" />
                      Berkas Persyaratan ({uploadedDocs.length}/{DOCUMENT_META.length} terunggah — Hover untuk preview, klik ikon unduh untuk satuan)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {DOCUMENT_META.map((doc) => {
                      const ref = s.documents?.[doc.key];
                      if (!ref) {
                        return (
                          <span
                            key={doc.key}
                            className="inline-flex items-center gap-1 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-400"
                          >
                            {doc.label}: Kosong
                          </span>
                        );
                      }
                      return (
                        <DocumentHoverPreview
                          key={doc.key}
                          fileRef={ref}
                          label={doc.label}
                          compact
                          allowDownload
                        />
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Edit Biodata Siswa — Portaled to document.body */}
      {editingStudent &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/70 p-2 sm:p-4 backdrop-blur-sm"
            onClick={() => setEditingStudent(null)}
          >
            <div
              className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-slate-50 p-4 shadow-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-slate-900">
                  Edit Biodata & Dokumen: {editingStudent.biodata.namaLengkap || editingStudent.username}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="emboss-btn-soft rounded-xl p-2 text-slate-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <StudentBiodataForm
                student={editingStudent}
                isAdminMode={true}
                title={`Mode Admin — Edit Profil @${editingStudent.username}`}
                subtitle="Perubahan langsung tersimpan pada akun peserta didik."
                onSave={(updated) => {
                  updateStudent(editingStudent.id, () => updated);
                  pushToast({
                    type: 'success',
                    title: 'Biodata siswa berhasil diperbarui!',
                  });
                  setEditingStudent(null);
                }}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
