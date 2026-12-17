import React, { useMemo, useState } from 'react';
import {
  Cloud,
  FileText,
  Link2,
  Plus,
  Search,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import type { Jenjang, MaterialItem } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import { SUBJECTS_BY_JENJANG } from '../../utils/formatters';
import { convertMediaUrl } from '../../services/mediaConverter';
import {
  MaterialHoverTrigger,
  MaterialVisualCard,
  MediaViewerModal,
} from './MediaViewerModal';
import { StopMotionEmptyState } from './StopMotionUI';

interface MaterialManagerProps {
  actorRole: 'admin' | 'guru';
}

const DEFAULT_MATERI_TENTANG = 'Soal dan Pembahasan';

export const MaterialManager: React.FC<MaterialManagerProps> = ({ actorRole }) => {
  const { db, syncStatus, addMaterial, updateMaterial, deleteMaterial, pushToast } = useLms();

  const [jenjang, setJenjang] = useState<Jenjang>('Paket C');
  const [mataPelajaran, setMataPelajaran] = useState<string>(SUBJECTS_BY_JENJANG['Paket C'][0]);
  const [customMapel, setCustomMapel] = useState('');
  const [materiTentang, setMateriTentang] = useState<string>(DEFAULT_MATERI_TENTANG);
  const [jenis, setJenis] = useState<'PDF' | 'Video'>('PDF');
  const [rawUrl, setRawUrl] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Filter & Preview state
  const [filterJenjang, setFilterJenjang] = useState<'Semua' | Jenjang>('Semua');
  const [filterJenis, setFilterJenis] = useState<'Semua' | 'PDF' | 'Video'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePreview, setActivePreview] = useState<MaterialItem | null>(null);

  const liveConversion = useMemo(
    () => (rawUrl.trim() ? convertMediaUrl(rawUrl, jenis) : null),
    [rawUrl, jenis]
  );

  const subjectList = SUBJECTS_BY_JENJANG[jenjang];

  const handleJenjangChange = (next: Jenjang) => {
    setJenjang(next);
    if (!SUBJECTS_BY_JENJANG[next].includes(mataPelajaran) && mataPelajaran !== '__custom__') {
      setMataPelajaran(SUBJECTS_BY_JENJANG[next][0]);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setMateriTentang(DEFAULT_MATERI_TENTANG);
    setRawUrl('');
    setCustomMapel('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalMapel =
      mataPelajaran === '__custom__' ? customMapel.trim() : mataPelajaran.trim();
    const finalTopic = materiTentang.trim() || DEFAULT_MATERI_TENTANG;
    const finalUrl = rawUrl.trim();

    if (!finalMapel) {
      pushToast({ type: 'error', title: 'Mata pelajaran wajib diisi.' });
      return;
    }
    if (!finalUrl) {
      pushToast({
        type: 'error',
        title: 'Link URL materi wajib diisi (Google Drive, YouTube, atau link PDF/Video).',
      });
      return;
    }

    if (editingId) {
      updateMaterial(editingId, {
        jenjang,
        mataPelajaran: finalMapel,
        materiTentang: finalTopic,
        jenis,
        rawUrl: finalUrl,
      });
      pushToast({
        type: 'success',
        title: 'Materi diperbarui & disinkronkan ke Cloud',
        description: `${jenjang} • ${finalMapel} — ${finalTopic}`,
      });
    } else {
      addMaterial({
        jenjang,
        mataPelajaran: finalMapel,
        materiTentang: finalTopic,
        jenis,
        rawUrl: finalUrl,
        createdBy: actorRole,
      });
      pushToast({
        type: 'success',
        title: 'Materi dipublikasikan ke Cloud Supabase',
        description: `Otomatis muncul di Dashboard Siswa ${jenjang} • ${finalMapel} (${jenis})`,
      });
    }
    resetForm();
  };

  const handleStartEdit = (item: MaterialItem) => {
    setEditingId(item.id);
    setJenjang(item.jenjang);
    if (SUBJECTS_BY_JENJANG[item.jenjang].includes(item.mataPelajaran)) {
      setMataPelajaran(item.mataPelajaran);
      setCustomMapel('');
    } else {
      setMataPelajaran('__custom__');
      setCustomMapel(item.mataPelajaran);
    }
    setMateriTentang(item.materiTentang);
    setJenis(item.jenis);
    setRawUrl(item.rawUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (item: MaterialItem) => {
    if (!window.confirm(`Hapus materi "${item.materiTentang}" (${item.mataPelajaran})?`)) return;
    deleteMaterial(item.id);
    pushToast({ type: 'info', title: 'Materi telah dihapus dari Cloud.' });
  };

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.materials.filter((m) => {
      if (filterJenjang !== 'Semua' && m.jenjang !== filterJenjang) return false;
      if (filterJenis !== 'Semua' && m.jenis !== filterJenis) return false;
      if (
        q &&
        !m.mataPelajaran.toLowerCase().includes(q) &&
        !m.materiTentang.toLowerCase().includes(q) &&
        !m.jenjang.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.materials, filterJenjang, filterJenis, searchQuery]);

  return (
    <div className="space-y-6 animate-stop-motion-enter">
      {/* Form Tambah / Edit Materi */}
      <form onSubmit={handleSubmit} className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="hero-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                {editingId ? 'Edit Materi Pembelajaran' : 'Tambah Materi PDF / Video (Berbasis Link)'}
              </h2>
              <p className="text-xs text-slate-500">
                Link Google Drive (/view) & YouTube (watch?v= / youtu.be/) otomatis dikonversi & tersinkron ke semua siswa.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold ${
                syncStatus === 'synced'
                  ? 'bg-emerald-50 text-emerald-700'
                  : syncStatus === 'syncing'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
              }`}
            >
              <Cloud className="h-3.5 w-3.5" />
              {syncStatus === 'synced'
                ? 'Cloud Aktif'
                : syncStatus === 'syncing'
                  ? 'Menyinkronkan...'
                  : 'Mode Offline'}
            </span>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="emboss-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600"
              >
                <X className="h-3.5 w-3.5" /> Batal Edit
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Jenjang */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Jenjang Paket <span className="text-rose-600">*</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Paket A', 'Paket B', 'Paket C'] as Jenjang[]).map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => handleJenjangChange(j)}
                  className={`rounded-xl py-2 text-xs font-bold transition-all ${
                    jenjang === j
                      ? 'hero-gradient text-white shadow-md'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {j}
                </button>
              ))}
            </div>
          </div>

          {/* Jenis */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Jenis Media <span className="text-rose-600">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['PDF', 'Video'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setJenis(t)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                    jenis === t
                      ? t === 'Video'
                        ? 'emboss-btn-accent'
                        : 'emboss-btn-primary'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t === 'Video' ? <Video className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Mata Pelajaran */}
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Mata Pelajaran <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={mataPelajaran}
                onChange={(e) => setMataPelajaran(e.target.value)}
                className="emboss-input flex-1 rounded-xl px-3.5 py-2.5 text-sm font-medium"
              >
                {subjectList.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                <option value="__custom__">+ Tulis Mata Pelajaran Lain...</option>
              </select>
              {mataPelajaran === '__custom__' && (
                <input
                  type="text"
                  value={customMapel}
                  onChange={(e) => setCustomMapel(e.target.value)}
                  placeholder="Nama mata pelajaran..."
                  className="emboss-input flex-1 rounded-xl px-3.5 py-2.5 text-sm"
                />
              )}
            </div>
          </div>

          {/* Materi Tentang (default "Soal dan Pembahasan") */}
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Materi Tentang <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={materiTentang}
              onChange={(e) => setMateriTentang(e.target.value)}
              placeholder="Soal dan Pembahasan"
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Link URL */}
          <div className="md:col-span-2">
            <label className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700">
              <span>
                Link URL ({jenis === 'PDF' ? 'Google Drive / Link PDF' : 'YouTube / Google Drive / Video'})
                <span className="text-rose-600"> *</span>
              </span>
              <span className="text-[11px] font-medium text-slate-400">Hanya menerima tautan URL</span>
            </label>
            <div className="relative">
              <Link2 className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={rawUrl}
                onChange={(e) => setRawUrl(e.target.value)}
                placeholder={
                  jenis === 'PDF'
                    ? 'https://drive.google.com/file/d/.../view?usp=sharing'
                    : 'https://www.youtube.com/watch?v=... atau https://youtu.be/...'
                }
                className="emboss-input w-full rounded-xl py-2.5 pr-3.5 pl-10 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Live Auto-Converter Feedback Pill */}
        {liveConversion && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200/70 bg-indigo-50/70 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-indigo-900">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
              <span className="font-bold">{liveConversion.conversionNote}:</span>
              <code className="max-w-md truncate rounded bg-white/80 px-2 py-0.5 text-[11px] text-indigo-800">
                {liveConversion.embedUrl}
              </code>
            </div>
            <MaterialHoverTrigger
              material={{
                id: 'preview_temp',
                jenjang,
                mataPelajaran:
                  mataPelajaran === '__custom__' ? customMapel || 'Preview' : mataPelajaran,
                materiTentang: materiTentang || DEFAULT_MATERI_TENTANG,
                jenis,
                rawUrl,
                createdBy: actorRole,
                createdAt: new Date().toISOString(),
              }}
              onOpen={setActivePreview}
              className="inline-flex cursor-pointer font-bold text-indigo-700 underline hover:text-indigo-900"
            >
              Uji Preview Inline
            </MaterialHoverTrigger>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
            <button
              type="button"
              onClick={() => {
                setJenis('PDF');
                setRawUrl('https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs/view?usp=sharing');
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 hover:border-indigo-300 hover:text-indigo-700"
            >
              Contoh Link Google Drive (/view → /preview)
            </button>
            <button
              type="button"
              onClick={() => {
                setJenis('Video');
                setRawUrl('https://youtu.be/M7lc1UVf-VE');
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 hover:border-amber-300 hover:text-amber-700"
            >
              Contoh Link YouTube (youtu.be → /embed/)
            </button>
          </div>

          <button
            type="submit"
            className="emboss-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-extrabold"
          >
            <Plus className="h-4 w-4" />
            {editingId ? 'Simpan Perubahan Materi' : 'Publikasikan Materi'}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="emboss-card flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(['Semua', 'Paket A', 'Paket B', 'Paket C'] as const).map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => setFilterJenjang(j)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                filterJenjang === j
                  ? 'hero-gradient text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {j}
            </button>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:inline-block" />
          {(['Semua', 'PDF', 'Video'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterJenis(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                filterJenis === t
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t === 'Semua' ? 'Semua Jenis' : t}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari mapel atau judul materi..."
            className="emboss-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
          />
        </div>
      </div>

      {/* Visual Cards Gallery */}
      {filteredMaterials.length === 0 ? (
        <StopMotionEmptyState
          variant="books"
          title="Belum ada materi yang sesuai filter"
          description="Tambahkan materi PDF atau Video baru di formulir atas, atau ubah filter jenjang dan kata kunci pencarian."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredMaterials.map((item) => (
            <MaterialVisualCard
              key={item.id}
              material={item}
              onOpen={setActivePreview}
              onEdit={handleStartEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Inline Media Preview Modal */}
      <MediaViewerModal
        material={activePreview}
        onClose={() => setActivePreview(null)}
        trackStudy={false}
      />
    </div>
  );
};
