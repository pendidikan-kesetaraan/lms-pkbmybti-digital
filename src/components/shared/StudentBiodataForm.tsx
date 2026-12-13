import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Camera,
  CheckCircle2,
  FileUp,
  Info,
  MapPin,
  Save,
  Trash2,
  User,
} from 'lucide-react';
import type { DocumentKey, Jenjang, StudentAccount, WilayahRegion } from '../../types/lms';
import {
  calculateAgeDetailed,
  computeProfileCompleteness,
  DOCUMENT_META,
  formatDateDDMMYYYY,
  GRADUATION_YEARS,
  isDocumentRequired,
} from '../../utils/formatters';
import {
  getDistricts,
  getProvinces,
  getRegencies,
  getVillages,
} from '../../services/wilayahService';
import { saveFileToIndexedDb } from '../../services/storage/indexedDb';
import { DocumentHoverPreview } from './DocumentHoverPreview';
import { ResolvedImage } from './StopMotionUI';

interface StudentBiodataFormProps {
  student: StudentAccount;
  onSave: (updated: StudentAccount) => void;
  title?: string;
  subtitle?: string;
  isAdminMode?: boolean;
}

export const StudentBiodataForm: React.FC<StudentBiodataFormProps> = ({
  student,
  onSave,
  title = 'Profil & Biodata Peserta Didik',
  subtitle = 'Lengkapi seluruh data diri dan unggah dokumen persyaratan sesuai jenjang paket Anda.',
  isAdminMode = false,
}) => {
  const [draft, setDraft] = useState<StudentAccount>(() => structuredClone(student));
  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  const [provinces, setProvinces] = useState<WilayahRegion[]>([]);
  const [regencies, setRegencies] = useState<WilayahRegion[]>([]);
  const [districts, setDistricts] = useState<WilayahRegion[]>([]);
  const [villages, setVillages] = useState<WilayahRegion[]>([]);
  const [wilayahFallbackNotice, setWilayahFallbackNotice] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Sync draft when switching student in Admin edit modal
  useEffect(() => {
    setDraft(structuredClone(student));
    setValidationErrors([]);
  }, [student.id]);

  // Real-time update tanggal acuan umur otomatis (tiap 60 detik & saat tab aktif kembali)
  useEffect(() => {
    const syncNow = () => setNowDate(new Date());
    const interval = window.setInterval(syncNow, 60000);
    window.addEventListener('focus', syncNow);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncNow);
    };
  }, []);

  // Load Provinsi
  useEffect(() => {
    let active = true;
    getProvinces().then(({ data, fromFallback }) => {
      if (!active) return;
      setProvinces(data);
      if (fromFallback) setWilayahFallbackNotice(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Load Kota/Kabupaten saat Provinsi berubah
  useEffect(() => {
    let active = true;
    if (!draft.biodata.provinsiId) {
      setRegencies([]);
      return;
    }
    getRegencies(draft.biodata.provinsiId).then(({ data, fromFallback }) => {
      if (!active) return;
      setRegencies(data);
      if (fromFallback) setWilayahFallbackNotice(true);
    });
    return () => {
      active = false;
    };
  }, [draft.biodata.provinsiId]);

  // Load Kecamatan saat Kota berubah
  useEffect(() => {
    let active = true;
    if (!draft.biodata.kotaId) {
      setDistricts([]);
      return;
    }
    getDistricts(draft.biodata.kotaId).then(({ data, fromFallback }) => {
      if (!active) return;
      setDistricts(data);
      if (fromFallback) setWilayahFallbackNotice(true);
    });
    return () => {
      active = false;
    };
  }, [draft.biodata.kotaId]);

  // Load Kelurahan/Desa saat Kecamatan berubah
  useEffect(() => {
    let active = true;
    if (!draft.biodata.kecamatanId) {
      setVillages([]);
      return;
    }
    getVillages(draft.biodata.kecamatanId).then(({ data, fromFallback }) => {
      if (!active) return;
      setVillages(data);
      if (fromFallback) setWilayahFallbackNotice(true);
    });
    return () => {
      active = false;
    };
  }, [draft.biodata.kecamatanId]);

  const computedAge = useMemo(
    () => calculateAgeDetailed(draft.biodata.tanggalLahir, nowDate),
    [draft.biodata.tanggalLahir, nowDate]
  );

  const completeness = useMemo(() => computeProfileCompleteness(draft), [draft]);

  const setField = <K extends keyof StudentAccount['biodata']>(
    field: K,
    value: StudentAccount['biodata'][K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      biodata: {
        ...prev.biodata,
        [field]: value,
      },
    }));
  };

  const handleProvinceChange = (id: string) => {
    const found = provinces.find((p) => p.id === id);
    setDraft((prev) => ({
      ...prev,
      biodata: {
        ...prev.biodata,
        provinsiId: id,
        provinsiNama: found?.name || '',
        kotaId: '',
        kotaNama: '',
        kecamatanId: '',
        kecamatanNama: '',
        kelurahanId: '',
        kelurahanNama: '',
      },
    }));
  };

  const handleRegencyChange = (id: string) => {
    const found = regencies.find((r) => r.id === id);
    setDraft((prev) => ({
      ...prev,
      biodata: {
        ...prev.biodata,
        kotaId: id,
        kotaNama: found?.name || '',
        kecamatanId: '',
        kecamatanNama: '',
        kelurahanId: '',
        kelurahanNama: '',
      },
    }));
  };

  const handleDistrictChange = (id: string) => {
    const found = districts.find((d) => d.id === id);
    setDraft((prev) => ({
      ...prev,
      biodata: {
        ...prev.biodata,
        kecamatanId: id,
        kecamatanNama: found?.name || '',
        kelurahanId: '',
        kelurahanNama: '',
      },
    }));
  };

  const handleVillageChange = (id: string) => {
    const found = villages.find((v) => v.id === id);
    setDraft((prev) => ({
      ...prev,
      biodata: {
        ...prev.biodata,
        kelurahanId: id,
        kelurahanNama: found?.name || '',
      },
    }));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey('avatar');
    try {
      const ref = await saveFileToIndexedDb(file);
      setDraft((prev) => ({ ...prev, avatar: ref }));
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  const handleDocUpload = async (key: DocumentKey, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(key);
    try {
      const ref = await saveFileToIndexedDb(file);
      setDraft((prev) => ({
        ...prev,
        documents: {
          ...prev.documents,
          [key]: ref,
        },
        // Jika foto profil masih kosong dan siswa mengunggah Pas Foto 3x4, ikut tampilkan sebagai foto profil
        avatar: key === 'pasFoto3x4' && !prev.avatar ? ref : prev.avatar,
      }));
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  const handleRemoveDoc = (key: DocumentKey) => {
    setDraft((prev) => ({
      ...prev,
      documents: {
        ...prev.documents,
        [key]: null,
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { missingFields, missingDocs } = computeProfileCompleteness(draft);
    const errors: string[] = [];

    if (!isAdminMode) {
      if (missingFields.length > 0) {
        errors.push(`Field wajib belum lengkap/valid: ${missingFields.join(', ')}.`);
      }
      if (missingDocs.length > 0) {
        errors.push(`Dokumen wajib belum diunggah: ${missingDocs.join(', ')}.`);
      }
    } else {
      // Admin dapat menyimpan perubahan parsial, namun tetap validasi NIK jika diisi
      if (draft.biodata.nik.trim() && !/^\d{16}$/.test(draft.biodata.nik.trim())) {
        errors.push('NIK harus tepat 16 digit angka sesuai Kartu Keluarga.');
      }
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);
    onSave(draft);
  };

  const b = draft.biodata;
  const nikLength = b.nik.replace(/\D/g, '').length;

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-stop-motion-enter">
      {/* Header & Completeness Card */}
      <div className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {/* Avatar Upload / Preview */}
            <div className="relative shrink-0">
              <div className="emboss-inset flex h-24 w-20 items-center justify-center overflow-hidden rounded-2xl border-2 border-white shadow-md">
                <ResolvedImage
                  fileRef={draft.avatar}
                  alt="Foto Profil Formal"
                  className="h-full w-full object-cover"
                  fallback={<User className="h-9 w-9 text-slate-400" />}
                />
              </div>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="emboss-btn-accent absolute -right-2 -bottom-2 flex h-8 w-8 items-center justify-center rounded-xl"
                title="Ganti Foto Profil (Pas Foto Formal)"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
              />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">{title}</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{subtitle}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                  @{draft.username}
                </span>
                {b.jenjang && (
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                    {b.jenjang}
                  </span>
                )}
                {draft.avatar && (
                  <DocumentHoverPreview
                    fileRef={draft.avatar}
                    label="Preview Foto Profil"
                    compact
                    allowDownload={false}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Completeness Meter */}
          <div className="min-w-[200px] rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-600">Kelengkapan Profil</span>
              <span
                className={
                  completeness.percent === 100 ? 'text-emerald-600' : 'text-amber-600'
                }
              >
                {completeness.percent}%
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  completeness.percent === 100
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                    : 'hero-gradient'
                }`}
                style={{ width: `${completeness.percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {completeness.percent === 100
                ? 'Seluruh biodata & berkas wajib sudah lengkap.'
                : `${completeness.missingFields.length} biodata & ${completeness.missingDocs.length} dokumen wajib tersisa.`}
            </p>
          </div>
        </div>
      </div>

      {/* Validation Alert */}
      {validationErrors.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/95 p-4 text-sm text-rose-800 shadow-sm">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold">Mohon lengkapi data persyaratan sebelum menyimpan:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                {validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Section 1: Data Identitas Utama (Fields 1-6 & 12-17) */}
      <div className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <div className="hero-gradient flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm">
            <User className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Data Identitas & Pendidikan
            </h3>
            <p className="text-xs text-slate-500">
              Field bertanda <span className="font-bold text-rose-600">*</span> wajib diisi sesuai dokumen kependudukan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* 1. Nama Lengkap */}
          <div className="md:col-span-2 lg:col-span-1">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              1. Nama Lengkap <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={b.namaLengkap}
              onChange={(e) => setField('namaLengkap', e.target.value)}
              placeholder="Sesuai Akte Kelahiran / KK"
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* 2. Gender (Opsional) */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              2. Gender <span className="font-normal text-slate-400">(Opsional)</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['', 'Pilih'],
                  ['L', 'Laki-laki (L)'],
                  ['P', 'Perempuan (P)'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val || 'none'}
                  type="button"
                  onClick={() => setField('gender', val)}
                  className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition-all ${
                    b.gender === val
                      ? 'hero-gradient border-transparent text-white shadow-md'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Jenjang Paket (Opsional) */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              3. Jenjang Paket yang Dipilih{' '}
              <span className="font-normal text-slate-400">(Opsional)</span>
            </label>
            <select
              value={b.jenjang}
              onChange={(e) => setField('jenjang', e.target.value as '' | Jenjang)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold"
            >
              <option value="">-- Pilih Jenjang Paket --</option>
              <option value="Paket A">Paket A (Setara SD)</option>
              <option value="Paket B">Paket B (Setara SMP)</option>
              <option value="Paket C">Paket C (Setara SMA)</option>
            </select>
          </div>

          {/* 4. Tempat Lahir */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              4. Tempat Lahir <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={b.tempatLahir}
              onChange={(e) => setField('tempatLahir', e.target.value)}
              placeholder="Contoh: Bandung"
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* 5. Tanggal Lahir (Kalender + tampil dd/mm/yyyy) */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              5. Tanggal Lahir <span className="text-rose-600">*</span>
              {b.tanggalLahir && (
                <span className="ml-2 rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-indigo-700">
                  {formatDateDDMMYYYY(b.tanggalLahir)}
                </span>
              )}
            </label>
            <div className="relative">
              <input
                type="date"
                value={b.tanggalLahir}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setField('tanggalLahir', e.target.value)}
                className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Format tampil: <span className="font-mono font-semibold">{formatDateDDMMYYYY(b.tanggalLahir)}</span> (dd/mm/yyyy)
            </p>
          </div>

          {/* 6. Umur (Read-only, Real-Time) */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              6. Umur (Otomatis Real-Time)
              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
            </label>
            <input
              type="text"
              readOnly
              value={computedAge}
              aria-label="Umur terhitung otomatis"
              className="emboss-inset w-full cursor-not-allowed rounded-xl px-3.5 py-2.5 font-mono text-sm font-bold text-indigo-900"
            />
            <p className="mt-1 text-[11px] text-emerald-700">
              Terupdate otomatis mengikuti tanggal hari ini ({formatDateDDMMYYYY(nowDate.toISOString().slice(0, 10))}).
            </p>
          </div>

          {/* 12. NIK (16 digit) */}
          <div>
            <label className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700">
              <span>
                12. NIK (Sesuai KK) <span className="text-rose-600">*</span>
              </span>
              <span
                className={`font-mono text-[11px] ${
                  nikLength === 16 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {nikLength}/16 digit
              </span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={16}
              value={b.nik}
              onChange={(e) => setField('nik', e.target.value.replace(/\D/g, '').slice(0, 16))}
              placeholder="16 digit angka NIK"
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm tracking-wider"
            />
          </div>

          {/* 13. Nama Ibu Kandung */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              13. Nama Ibu Kandung (Sesuai KK) <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={b.namaIbuKandung}
              onChange={(e) => setField('namaIbuKandung', e.target.value)}
              placeholder="Nama lengkap ibu kandung"
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* 14. Ijazah Terakhir */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              14. Ijazah Terakhir <span className="text-rose-600">*</span>
            </label>
            <select
              value={b.ijazahTerakhir}
              onChange={(e) => setField('ijazahTerakhir', e.target.value as '' | 'SD' | 'SMP')}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium"
            >
              <option value="">-- Pilih Ijazah Terakhir --</option>
              <option value="SD">SD / Sederajat</option>
              <option value="SMP">SMP / Sederajat</option>
            </select>
          </div>

          {/* 15. Tahun Lulus (1990 - 2026) */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              15. Tahun Lulus (1990 – 2026) <span className="text-rose-600">*</span>
            </label>
            <select
              value={b.tahunLulus}
              onChange={(e) => setField('tahunLulus', e.target.value)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm font-medium"
            >
              <option value="">-- Pilih Tahun Lulus --</option>
              {GRADUATION_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* 16. Nomor WhatsApp */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              16. Nomor WhatsApp <span className="text-rose-600">*</span>
            </label>
            <input
              type="tel"
              value={b.nomorWhatsapp}
              onChange={(e) => setField('nomorWhatsapp', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
            />
          </div>

          {/* 17. Email */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              17. Email <span className="text-rose-600">*</span>
            </label>
            <input
              type="email"
              value={b.email}
              onChange={(e) => setField('email', e.target.value)}
              placeholder="nama@email.com"
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Alamat & Wilayah Indonesia Berjenjang (Fields 7-11) */}
      <div className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Alamat Domisili & Wilayah Indonesia
              </h3>
              <p className="text-xs text-slate-500">
                Dropdown berjenjang otomatis: Provinsi → Kota/Kabupaten → Kecamatan → Kelurahan/Desa.
              </p>
            </div>
          </div>
          {wilayahFallbackNotice && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              <Info className="h-3.5 w-3.5" /> Mode Data Wilayah Lokal (Offline Fallback)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* 7. Alamat Lengkap */}
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              7. Alamat Lengkap (Nomor Rumah / Jalan / Komplek) <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={2}
              value={b.alamatLengkap}
              onChange={(e) => setField('alamatLengkap', e.target.value)}
              placeholder="Contoh: Jl. Merdeka No. 12, Komplek Griya Indah Blok A3, RT 01/RW 04"
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* 8. Provinsi */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              8. Provinsi <span className="text-rose-600">*</span>
            </label>
            <select
              value={b.provinsiId}
              onChange={(e) => handleProvinceChange(e.target.value)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              <option value="">-- Pilih Provinsi --</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* 9. Kota/Kabupaten */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              9. Kota / Kabupaten <span className="text-rose-600">*</span>
            </label>
            <select
              value={b.kotaId}
              disabled={!b.provinsiId}
              onChange={(e) => handleRegencyChange(e.target.value)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">
                {b.provinsiId ? '-- Pilih Kota / Kabupaten --' : 'Pilih Provinsi terlebih dahulu'}
              </option>
              {regencies.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* 10. Kecamatan */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              10. Kecamatan <span className="text-rose-600">*</span>
            </label>
            <select
              value={b.kecamatanId}
              disabled={!b.kotaId}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">
                {b.kotaId ? '-- Pilih Kecamatan --' : 'Pilih Kota/Kabupaten terlebih dahulu'}
              </option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* 11. Kelurahan/Desa */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              11. Kelurahan / Desa <span className="text-rose-600">*</span>
            </label>
            <select
              value={b.kelurahanId}
              disabled={!b.kecamatanId}
              onChange={(e) => handleVillageChange(e.target.value)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">
                {b.kecamatanId ? '-- Pilih Kelurahan / Desa --' : 'Pilih Kecamatan terlebih dahulu'}
              </option>
              {villages.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Section 3: Upload Dokumen Persyaratan + Hover Preview Otomatis */}
      <div className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <FileUp className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Upload Dokumen Persyaratan
              </h3>
              <p className="text-xs text-slate-500">
                Arahkan kursor (hover) ke dokumen yang terunggah untuk preview otomatis, atau klik untuk layar penuh.
              </p>
            </div>
          </div>
          <span className="rounded-xl bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
            Aturan Jenjang Aktif: {b.jenjang || 'Belum dipilih'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {DOCUMENT_META.map((doc) => {
            const required = isDocumentRequired(doc.key, b.jenjang);
            const currentRef = draft.documents?.[doc.key] || null;
            const isUploading = uploadingKey === doc.key;

            return (
              <div
                key={doc.key}
                className={`rounded-2xl border p-4 transition-all ${
                  required && !currentRef
                    ? 'border-amber-300 bg-amber-50/45'
                    : currentRef
                      ? 'border-emerald-200 bg-emerald-50/35'
                      : 'border-slate-200/80 bg-slate-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-sm font-bold text-slate-900">{doc.label}</h4>
                      {required ? (
                        <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-rose-700">
                          WAJIB
                        </span>
                      ) : (
                        <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                          Opsional
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{doc.hint}</p>
                  </div>
                  {currentRef && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {currentRef ? (
                    <>
                      <DocumentHoverPreview
                        fileRef={currentRef}
                        label={doc.label}
                        className="flex-1 min-w-0"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDoc(doc.key)}
                        className="emboss-btn-soft rounded-xl p-2 text-rose-600"
                        title="Hapus berkas ini"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <span className="text-xs italic text-slate-400">Belum ada berkas terunggah</span>
                  )}

                  <label className="emboss-btn-soft inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-indigo-800">
                    <FileUp className="h-3.5 w-3.5" />
                    {isUploading
                      ? 'Mengunggah...'
                      : currentRef
                        ? 'Ganti File'
                        : 'Unggah File'}
                    <input
                      type="file"
                      accept={doc.accept}
                      className="hidden"
                      onChange={(e) => handleDocUpload(doc.key, e)}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sticky Save Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="submit"
          className="emboss-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
        >
          <Save className="h-4 w-4" />
          Simpan Profil, Biodata & Dokumen
        </button>
      </div>
    </form>
  );
};
